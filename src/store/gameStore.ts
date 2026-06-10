import { create } from 'zustand';
import type { GameState, GameAction, GameSave, Order } from '../game/types';
import { generateMapData, findPath } from '../game/mapData';
import { generateOrder, updateOrderDeadlines, isAtLocation, canAcceptOrder } from '../game/OrderSystem';
import { updateWeather, createInitialWeather } from '../game/WeatherSystem';
import {
  moveVehicle,
  createInitialVehicle,
  chargeVehicle,
  repairVehicle,
  restPlayer,
  isNearChargingStation,
  isNearRepairShop,
} from '../game/VehicleSystem';
import { calculateSettlement } from '../game/EconomySystem';
import { saveGame, loadGame } from '../game/Storage';
import {
  calculateExperienceAndReputation,
  applyExperience,
  createInitialPlayerState,
  getRepairDiscount,
  getChargeDiscount,
  getOrderBonusMultiplier,
} from '../game/RiderSystem';
import {
  PLAYER_START,
  MAX_AVAILABLE_ORDERS,
  ORDER_GENERATION_INTERVAL,
} from '../game/constants';

export function createInitialState(): GameState {
  const map = generateMapData();
  const initialPlayerExtras = createInitialPlayerState();
  return {
    player: {
      id: 'player-1',
      name: '送货员',
      money: 100,
      stamina: initialPlayerExtras.maxStamina,
      maxStamina: initialPlayerExtras.maxStamina,
      position: { ...PLAYER_START },
      currentOrderId: null,
      completedOrders: 0,
      totalRating: 0,
      level: initialPlayerExtras.level,
      experience: initialPlayerExtras.experience,
      reputation: initialPlayerExtras.reputation,
      consecutiveCompleted: initialPlayerExtras.consecutiveCompleted,
    },
    vehicle: createInitialVehicle(),
    weather: createInitialWeather(),
    orders: [],
    incomeRecords: [],
    map,
    gameTime: 0,
    isPaused: false,
    isGameOver: false,
    showSettlement: false,
    lastSettlement: null,
    plannedPath: [],
    isCharging: false,
    isRepairing: false,
    isResting: false,
  };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'MOVE': {
      if (state.isPaused || state.isGameOver || state.isCharging || state.isRepairing || state.isResting) {
        return state;
      }

      const { vehicle, moved, staminaDrain } = moveVehicle(
        state.vehicle,
        action.direction,
        state.weather,
        1 / 60,
        state.map.roads,
        state.player.stamina
      );

      if (!moved) return state;

      const newPlayer = {
        ...state.player,
        position: vehicle.position,
        stamina: Math.max(0, state.player.stamina - staminaDrain),
      };
      let newPlannedPath = state.plannedPath;

      if (newPlannedPath.length > 0) {
        const nextPoint = newPlannedPath[0];
        if (isAtLocation(vehicle.position, nextPoint, 20)) {
          newPlannedPath = newPlannedPath.slice(1);
        }
      }

      return {
        ...state,
        player: newPlayer,
        vehicle,
        plannedPath: newPlannedPath,
      };
    }

    case 'ACCEPT_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || !canAcceptOrder(order, state.player)) return state;

      const path = findPath(
        state.vehicle.position.x,
        state.vehicle.position.y,
        order.pickupLocation.x,
        order.pickupLocation.y,
        state.map.roads,
        state.map.gridSize
      );

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.orderId ? { ...o, status: 'accepted' as const } : o
        ),
        player: { ...state.player, currentOrderId: action.orderId },
        plannedPath: path,
      };
    }

    case 'PICKUP_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || order.status !== 'accepted') return state;

      if (!isAtLocation(state.player.position, order.pickupLocation, 50)) return state;

      const path = findPath(
        state.vehicle.position.x,
        state.vehicle.position.y,
        order.deliveryLocation.x,
        order.deliveryLocation.y,
        state.map.roads,
        state.map.gridSize
      );

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.orderId ? { ...o, status: 'pickedup' as const } : o
        ),
        plannedPath: path,
      };
    }

    case 'DELIVER_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || (order.status !== 'pickedup' && order.status !== 'delivering')) return state;

      if (!isAtLocation(state.player.position, order.deliveryLocation, 50)) return state;

      const orderBonusMultiplier = getOrderBonusMultiplier(state.player.level);
      const settlement = calculateSettlement(order, state.player.stamina, orderBonusMultiplier);

      const gain = calculateExperienceAndReputation(
        order,
        state.player,
        state.vehicle,
        state.weather.type,
        settlement.rating,
        true
      );

      const { player: updatedPlayer, leveledUp } = applyExperience(state.player, gain);

      const incomeRecord = {
        ...settlement.record,
        experienceGained: gain.totalExp,
        reputationChange: gain.reputationChange,
        leveledUp,
      };

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.orderId ? { ...o, status: 'completed' as const } : o
        ),
        player: {
          ...updatedPlayer,
          money: updatedPlayer.money + incomeRecord.finalAmount,
          currentOrderId: null,
          completedOrders: updatedPlayer.completedOrders + 1,
          totalRating: updatedPlayer.totalRating + settlement.rating,
        },
        incomeRecords: [...state.incomeRecords, incomeRecord],
        showSettlement: true,
        lastSettlement: incomeRecord,
        plannedPath: [],
      };
    }

    case 'ABANDON_ORDER': {
      const order = state.orders.find((o) => o.id === action.orderId);
      if (!order || order.status === 'completed' || order.status === 'failed') return state;
      if (state.player.currentOrderId !== action.orderId) return state;

      const gain = calculateExperienceAndReputation(
        order,
        state.player,
        state.vehicle,
        state.weather.type,
        1,
        false
      );

      const { player: updatedPlayer } = applyExperience(state.player, gain);

      return {
        ...state,
        orders: state.orders.map((o) =>
          o.id === action.orderId ? { ...o, status: 'failed' as const } : o
        ),
        player: {
          ...updatedPlayer,
          currentOrderId: null,
        },
        plannedPath: [],
      };
    }

    case 'START_CHARGING': {
      if (!isNearChargingStation(state.player.position, state.map.chargingStations)) return state;
      return { ...state, isCharging: true, isRepairing: false, isResting: false };
    }

    case 'STOP_CHARGING': {
      return { ...state, isCharging: false };
    }

    case 'START_REPAIRING': {
      if (!isNearRepairShop(state.player.position, state.map.repairShops)) return state;
      return { ...state, isRepairing: true, isCharging: false, isResting: false };
    }

    case 'STOP_REPAIRING': {
      return { ...state, isRepairing: false };
    }

    case 'START_RESTING': {
      return { ...state, isResting: true, isCharging: false, isRepairing: false };
    }

    case 'STOP_RESTING': {
      return { ...state, isResting: false };
    }

    case 'GENERATE_ORDERS': {
      const availableOrders = state.orders.filter((o) => o.status === 'available');
      if (availableOrders.length >= MAX_AVAILABLE_ORDERS) return state;

      const newOrder = generateOrder(
        state.map,
        state.player.position,
        state.gameTime,
        state.orders,
        state.player.reputation,
        state.player.level
      );

      if (!newOrder) return state;

      return { ...state, orders: [...state.orders, newOrder] };
    }

    case 'TICK': {
      if (state.isPaused || state.isGameOver) return state;

      let newState = {
        ...state,
        gameTime: state.gameTime + action.deltaTime,
      };

      const previousOrders = [...newState.orders];
      newState.orders = updateOrderDeadlines(newState.orders, action.deltaTime);

      const newlyFailedOrders = newState.orders.filter((o, idx) => {
        const prev = previousOrders[idx];
        return prev && prev.status !== 'failed' && o.status === 'failed';
      });

      if (newlyFailedOrders.length > 0) {
        for (const failedOrder of newlyFailedOrders) {
          if (newState.player.currentOrderId === failedOrder.id) {
            const gain = calculateExperienceAndReputation(
              failedOrder,
              newState.player,
              newState.vehicle,
              newState.weather.type,
              1,
              false
            );
            const { player: updatedPlayer } = applyExperience(newState.player, gain);
            newState.player = updatedPlayer;
            newState.player.currentOrderId = null;
            newState.plannedPath = [];
          }
        }
      }

      newState.weather = updateWeather(newState.weather, action.deltaTime);

      if (newState.isCharging) {
        const chargeDiscount = getChargeDiscount(newState.player.level);
        const { vehicle, cost } = chargeVehicle(newState.vehicle, action.deltaTime, chargeDiscount);
        newState.vehicle = vehicle;
        newState.player = {
          ...newState.player,
          money: Math.max(0, newState.player.money - cost),
        };
        if (vehicle.battery >= vehicle.maxBattery) {
          newState.isCharging = false;
        }
      }

      if (newState.isRepairing) {
        const repairDiscount = getRepairDiscount(newState.player.level);
        const { vehicle, cost } = repairVehicle(newState.vehicle, action.deltaTime, repairDiscount);
        newState.vehicle = vehicle;
        newState.player = {
          ...newState.player,
          money: Math.max(0, newState.player.money - cost),
        };
        if (vehicle.durability >= vehicle.maxDurability) {
          newState.isRepairing = false;
        }
      }

      if (newState.isResting) {
        const { stamina, cost } = restPlayer(
          newState.player.stamina,
          newState.player.maxStamina,
          action.deltaTime
        );
        newState.player = {
          ...newState.player,
          stamina,
          money: Math.max(0, newState.player.money - cost),
        };
        if (stamina >= newState.player.maxStamina) {
          newState.isResting = false;
        }
      }

      const currentOrder = newState.orders.find((o) => o.id === newState.player.currentOrderId);
      if (currentOrder && currentOrder.status === 'accepted') {
        if (isAtLocation(newState.player.position, currentOrder.pickupLocation, 50)) {
          newState = gameReducer(newState, { type: 'PICKUP_ORDER', orderId: currentOrder.id });
        }
      }
      if (currentOrder && (currentOrder.status === 'pickedup' || currentOrder.status === 'delivering')) {
        if (isAtLocation(newState.player.position, currentOrder.deliveryLocation, 50)) {
          const orderForDelivery = newState.orders.find((o) => o.id === currentOrder.id);
          if (orderForDelivery && (orderForDelivery.status === 'pickedup' || orderForDelivery.status === 'delivering')) {
            const orderBonusMultiplier = getOrderBonusMultiplier(newState.player.level);
            const settlement = calculateSettlement(orderForDelivery, newState.player.stamina, orderBonusMultiplier);

            const gain = calculateExperienceAndReputation(
              orderForDelivery,
              newState.player,
              newState.vehicle,
              newState.weather.type,
              settlement.rating,
              true
            );

            const { player: updatedPlayer, leveledUp } = applyExperience(newState.player, gain);

            const incomeRecord = {
              ...settlement.record,
              experienceGained: gain.totalExp,
              reputationChange: gain.reputationChange,
              leveledUp,
            };

            newState.orders = newState.orders.map((o) =>
              o.id === orderForDelivery.id ? { ...o, status: 'completed' as const } : o
            );
            newState.player = {
              ...updatedPlayer,
              money: updatedPlayer.money + incomeRecord.finalAmount,
              currentOrderId: null,
              completedOrders: updatedPlayer.completedOrders + 1,
              totalRating: updatedPlayer.totalRating + settlement.rating,
            };
            newState.incomeRecords = [...newState.incomeRecords, incomeRecord];
            newState.showSettlement = true;
            newState.lastSettlement = incomeRecord;
            newState.plannedPath = [];
          }
        }
      }

      if (newState.player.money < 0 && newState.player.stamina < 10 && newState.vehicle.battery < 10) {
        newState.isGameOver = true;
      }

      return newState;
    }

    case 'TOGGLE_PAUSE': {
      return { ...state, isPaused: !state.isPaused };
    }

    case 'CLOSE_SETTLEMENT': {
      return { ...state, showSettlement: false };
    }

    case 'PLAN_PATH': {
      return { ...state, plannedPath: action.path };
    }

    case 'CLEAR_PATH': {
      return { ...state, plannedPath: [] };
    }

    case 'NEW_GAME': {
      const newState = createInitialState();
      const initialOrders: typeof newState.orders = [];
      for (let i = 0; i < 3; i++) {
        const order = generateOrder(
          newState.map,
          newState.player.position,
          0,
          initialOrders,
          newState.player.reputation,
          newState.player.level
        );
        if (order) initialOrders.push(order);
      }
      return { ...newState, orders: initialOrders };
    }

    case 'LOAD_GAME': {
      const save = action.save;
      const initial = createInitialState();
      const loadedPlayer = {
        level: save.player.level ?? initial.player.level,
        experience: save.player.experience ?? initial.player.experience,
        reputation: save.player.reputation ?? initial.player.reputation,
        consecutiveCompleted: save.player.consecutiveCompleted ?? initial.player.consecutiveCompleted,
      };
      return {
        ...createInitialState(),
        player: {
          ...save.player,
          ...loadedPlayer,
        },
        vehicle: save.vehicle,
        weather: save.weather,
        orders: save.orders,
        incomeRecords: save.incomeRecords,
        gameTime: save.gameTime,
        map: save.map,
      };
    }

    case 'GAME_OVER': {
      return { ...state, isGameOver: true };
    }

    case 'LEVEL_UP': {
      return state;
    }

    default:
      return state;
  }
}

interface GameStore extends GameState {
  dispatch: (action: GameAction) => void;
  save: () => boolean;
  load: () => boolean;
  orderGenerationTimer: number;
}

export const useGameStore = create<GameStore>((set, get) => {
  const initialState = createInitialState();
  let orderGenTimer = 0;

  const initialOrders: typeof initialState.orders = [];
  for (let i = 0; i < 3; i++) {
    const order = generateOrder(
      initialState.map,
      initialState.player.position,
      0,
      initialOrders,
      initialState.player.reputation,
      initialState.player.level
    );
    if (order) initialOrders.push(order);
  }

  return {
    ...initialState,
    orders: initialOrders,
    orderGenerationTimer: 0,

    dispatch: (action) => {
      set((state) => gameReducer(state, action));
    },

    save: () => {
      const state = get();
      return saveGame(
        state.player,
        state.vehicle,
        state.weather,
        state.orders,
        state.incomeRecords,
        state.gameTime,
        state.map
      );
    },

    load: () => {
      const save = loadGame();
      if (save) {
        set((state) => gameReducer(state, { type: 'LOAD_GAME', save }));
        return true;
      }
      return false;
    },
  };
});

export const selectCurrentOrder = (state: GameState): Order | null => {
  if (!state.player.currentOrderId) return null;
  return state.orders.find((o) => o.id === state.player.currentOrderId) || null;
};

export const selectAvailableOrders = (state: GameState): Order[] => {
  return state.orders.filter((o) => o.status === 'available');
};

export const selectIsNearCharging = (state: GameState): boolean => {
  return isNearChargingStation(state.player.position, state.map.chargingStations);
};

export const selectIsNearRepair = (state: GameState): boolean => {
  return isNearRepairShop(state.player.position, state.map.repairShops);
};

export function useCurrentOrder(): Order | null {
  return useGameStore(selectCurrentOrder);
}

export function useAvailableOrders(): Order[] {
  return useGameStore(selectAvailableOrders);
}

export function useIsNearCharging(): boolean {
  return useGameStore(selectIsNearCharging);
}

export function useIsNearRepair(): boolean {
  return useGameStore(selectIsNearRepair);
}
