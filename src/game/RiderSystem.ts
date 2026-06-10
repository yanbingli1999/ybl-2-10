import { PlayerState, ExperienceGain, ReputationLevel, LevelBenefit, Order, WeatherType, VehicleState } from './types';
import {
  LEVEL_EXP_TABLE,
  MAX_LEVEL,
  LEVEL_BENEFITS,
  EXP_BASE_DELIVERY,
  EXP_DISTANCE_MULTIPLIER,
  EXP_ON_TIME_BONUS,
  EXP_PERFECT_BONUS,
  EXP_CONSECUTIVE_BONUS_PER,
  EXP_CONSECUTIVE_BONUS_MAX,
  EXP_RAIN_BONUS,
  EXP_HEAVY_RAIN_BONUS,
  EXP_STORM_BONUS,
  EXP_LOW_BATTERY_BONUS,
  EXP_LOW_BATTERY_THRESHOLD,
  REP_ON_TIME_GAIN,
  REP_PERFECT_GAIN,
  REP_LATE_PENALTY,
  REP_VERY_LATE_PENALTY,
  REP_ABANDON_PENALTY,
  REP_LOW_RATING_PENALTY,
  REP_GOOD_RATING_GAIN,
  INITIAL_MAX_STAMINA,
  INITIAL_REPUTATION,
  MAX_REPUTATION,
  MIN_REPUTATION,
  REPUTATION_LEVELS,
} from './constants';

export function createInitialPlayerState(): Pick<PlayerState, 'level' | 'experience' | 'reputation' | 'consecutiveCompleted' | 'maxStamina'> {
  return {
    level: 1,
    experience: 0,
    reputation: INITIAL_REPUTATION,
    consecutiveCompleted: 0,
    maxStamina: INITIAL_MAX_STAMINA,
  };
}

export function getExpForLevel(level: number): number {
  if (level <= 1) return 0;
  if (level > MAX_LEVEL) return LEVEL_EXP_TABLE[MAX_LEVEL - 1] || 999999;
  return LEVEL_EXP_TABLE[level - 1] || 999999;
}

export function getExpProgress(player: PlayerState): { current: number; needed: number; percent: number } {
  const currentLevelExp = getExpForLevel(player.level);
  const nextLevelExp = getExpForLevel(player.level + 1);
  const needed = nextLevelExp - currentLevelExp;
  const current = player.experience - currentLevelExp;
  const percent = needed > 0 ? Math.min(100, (current / needed) * 100) : 0;
  return { current, needed, percent };
}

export function getLevelBenefits(level: number): LevelBenefit[] {
  return LEVEL_BENEFITS.filter((b) => b.level <= level);
}

export function getCurrentLevelBenefit(level: number): LevelBenefit | undefined {
  const applicable = LEVEL_BENEFITS.filter((b) => b.level <= level);
  return applicable[applicable.length - 1];
}

export function getUnlockedBenefits(level: number): LevelBenefit[] {
  return LEVEL_BENEFITS.filter((b) => b.level <= level);
}

export function getPendingBenefits(level: number): LevelBenefit[] {
  return LEVEL_BENEFITS.filter((b) => b.level > level);
}

export function calculateTotalMaxStamina(level: number): number {
  const benefits = getLevelBenefits(level);
  const bonus = benefits.reduce((acc, b) => acc + (b.effect.maxStaminaBonus || 0), 0);
  return INITIAL_MAX_STAMINA + bonus;
}

export function getRepairDiscount(level: number): number {
  const benefits = getLevelBenefits(level);
  const discounts = benefits.map((b) => b.effect.repairDiscount || 0);
  return discounts.length > 0 ? Math.max(...discounts) : 0;
}

export function getChargeDiscount(level: number): number {
  const benefits = getLevelBenefits(level);
  return benefits.reduce((acc, b) => acc + (b.effect.chargingDiscount || 0), 0);
}

export function getOrderBonusMultiplier(level: number): number {
  const benefits = getLevelBenefits(level);
  const multipliers = benefits.map((b) => b.effect.orderBonusMultiplier || 0);
  return multipliers.length > 0 ? Math.max(...multipliers) : 0;
}

export function hasHighValueOrderFilter(level: number): boolean {
  return getLevelBenefits(level).some((b) => b.effect.highValueOrderFilter);
}

export function calculateExperienceAndReputation(
  order: Order,
  player: PlayerState,
  vehicle: VehicleState,
  weatherType: WeatherType,
  rating: number,
  isCompleted: boolean = true
): ExperienceGain {
  if (!isCompleted) {
    return {
      baseExp: 0,
      onTimeBonus: 0,
      consecutiveBonus: 0,
      weatherBonus: 0,
      lowBatteryBonus: 0,
      totalExp: 0,
      reputationChange: -REP_ABANDON_PENALTY,
    };
  }

  const timeRatio = order.deadline / order.maxDeadline;

  const baseExp = Math.floor(EXP_BASE_DELIVERY + order.distance * EXP_DISTANCE_MULTIPLIER);

  let onTimeBonus = 0;
  if (timeRatio > 0.9) {
    onTimeBonus = EXP_ON_TIME_BONUS + EXP_PERFECT_BONUS;
  } else if (timeRatio > 0.7) {
    onTimeBonus = EXP_ON_TIME_BONUS;
  }

  const consecutiveBonus = Math.min(
    player.consecutiveCompleted * EXP_CONSECUTIVE_BONUS_PER,
    EXP_CONSECUTIVE_BONUS_MAX
  );

  let weatherBonus = 0;
  switch (weatherType) {
    case 'rainy':
      weatherBonus = EXP_RAIN_BONUS;
      break;
    case 'heavy_rain':
      weatherBonus = EXP_HEAVY_RAIN_BONUS;
      break;
    case 'storm':
      weatherBonus = EXP_STORM_BONUS;
      break;
  }

  let lowBatteryBonus = 0;
  if (vehicle.battery <= EXP_LOW_BATTERY_THRESHOLD) {
    lowBatteryBonus = EXP_LOW_BATTERY_BONUS;
  }

  const totalExp = baseExp + onTimeBonus + consecutiveBonus + weatherBonus + lowBatteryBonus;

  let reputationChange = 0;
  if (timeRatio > 0.9) {
    reputationChange += REP_PERFECT_GAIN;
  } else if (timeRatio > 0.7) {
    reputationChange += REP_ON_TIME_GAIN;
  } else if (timeRatio < 0.3) {
    reputationChange -= REP_VERY_LATE_PENALTY;
  } else if (timeRatio < 0.6) {
    reputationChange -= REP_LATE_PENALTY;
  }

  if (rating >= 4) {
    reputationChange += REP_GOOD_RATING_GAIN;
  } else if (rating <= 2) {
    reputationChange -= REP_LOW_RATING_PENALTY;
  }

  return {
    baseExp,
    onTimeBonus,
    consecutiveBonus,
    weatherBonus,
    lowBatteryBonus,
    totalExp,
    reputationChange,
  };
}

export function applyExperience(
  player: PlayerState,
  gain: ExperienceGain
): { player: PlayerState; leveledUp: boolean; newLevel: number } {
  let newExp = player.experience + gain.totalExp;
  let newLevel = player.level;
  let newReputation = Math.max(MIN_REPUTATION, Math.min(MAX_REPUTATION, player.reputation + gain.reputationChange));
  let leveledUp = false;
  let consecutiveCompleted = player.consecutiveCompleted;

  if (gain.totalExp > 0) {
    consecutiveCompleted = player.consecutiveCompleted + 1;
  } else if (gain.reputationChange < 0) {
    consecutiveCompleted = 0;
  }

  while (newLevel < MAX_LEVEL && newExp >= getExpForLevel(newLevel + 1)) {
    newLevel++;
    leveledUp = true;
  }

  const newMaxStamina = calculateTotalMaxStamina(newLevel);
  const staminaDiff = newMaxStamina - player.maxStamina;
  const newStamina = Math.min(newMaxStamina, player.stamina + Math.max(0, staminaDiff));

  return {
    player: {
      ...player,
      level: newLevel,
      experience: newExp,
      reputation: newReputation,
      consecutiveCompleted,
      maxStamina: newMaxStamina,
      stamina: leveledUp ? newStamina : player.stamina,
    },
    leveledUp,
    newLevel,
  };
}

export function getReputationLevel(reputation: number): ReputationLevel {
  if (reputation >= REPUTATION_LEVELS.elite.min) return 'elite';
  if (reputation >= REPUTATION_LEVELS.excellent.min) return 'excellent';
  if (reputation >= REPUTATION_LEVELS.good.min) return 'good';
  if (reputation >= REPUTATION_LEVELS.normal.min) return 'normal';
  if (reputation >= REPUTATION_LEVELS.poor.min) return 'poor';
  return 'critical';
}

export function getReputationLevelInfo(reputation: number) {
  const level = getReputationLevel(reputation);
  return REPUTATION_LEVELS[level];
}

export function getReputationPercent(reputation: number): number {
  return Math.max(0, Math.min(100, (reputation / MAX_REPUTATION) * 100));
}

export function getExperienceGainDescription(gain: ExperienceGain): string[] {
  const parts: string[] = [];
  if (gain.baseExp > 0) parts.push(`基础经验: +${gain.baseExp}`);
  if (gain.onTimeBonus > 0) parts.push(`准时奖励: +${gain.onTimeBonus}`);
  if (gain.consecutiveBonus > 0) parts.push(`连送奖励: +${gain.consecutiveBonus}`);
  if (gain.weatherBonus > 0) parts.push(`雨天加成: +${gain.weatherBonus}`);
  if (gain.lowBatteryBonus > 0) parts.push(`低电坚持: +${gain.lowBatteryBonus}`);
  if (gain.totalExp > 0) parts.push(`经验总计: +${gain.totalExp}`);
  if (gain.reputationChange !== 0) {
    const sign = gain.reputationChange > 0 ? '+' : '';
    parts.push(`信誉变化: ${sign}${gain.reputationChange}`);
  }
  return parts;
}
