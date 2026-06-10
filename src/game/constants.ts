export const GRID_SIZE = 40;
export const MAP_WIDTH = 1200;
export const MAP_HEIGHT = 700;
export const COLS = Math.floor(MAP_WIDTH / GRID_SIZE);
export const ROWS = Math.floor(MAP_HEIGHT / GRID_SIZE);

export const PLAYER_START = { x: GRID_SIZE * 8 + GRID_SIZE / 2, y: GRID_SIZE * 6 + GRID_SIZE / 2 };

export const BASE_SPEED = 140;
export const BATTERY_DRAIN_RATE = 1.0;
export const DURABILITY_DRAIN_RATE = 0.25;
export const STAMINA_DRAIN_RATE = 0.6;
export const CHARGE_RATE = 15;
export const REPAIR_RATE = 10;
export const REST_RATE = 20;

export const WEATHER_SPEED_MODIFIERS: Record<string, number> = {
  sunny: 1.0,
  cloudy: 0.95,
  rainy: 0.75,
  heavy_rain: 0.55,
  storm: 0.35,
};

export const WEATHER_NAMES: Record<string, string> = {
  sunny: '晴天',
  cloudy: '多云',
  rainy: '小雨',
  heavy_rain: '大雨',
  storm: '暴雨',
};

export const WEATHER_COLORS: Record<string, string> = {
  sunny: '#ffcc4d',
  cloudy: '#b2bec3',
  rainy: '#4a6fa5',
  heavy_rain: '#2d3436',
  storm: '#1a1a2e',
};

export const LATE_PENALTY_RATE = 0.15;
export const EARLY_BONUS_RATE = 0.1;
export const URGENCY_BONUS_RATE = 0.08;

export const MIN_ORDER_REWARD = 30;
export const MAX_ORDER_REWARD = 150;
export const MIN_ORDER_DISTANCE = 2;
export const MAX_ORDER_DISTANCE = 15;

export const CHARGE_COST = 0.5;
export const REPAIR_COST = 1;

export const MAX_AVAILABLE_ORDERS = 5;
export const ORDER_GENERATION_INTERVAL = 15000;
export const WEATHER_CHANGE_INTERVAL = 30000;

export const STORAGE_KEY = 'city_delivery_game_save';
export const SAVE_VERSION = '1.1.0';

export const LOCATION_NAMES = [
  '幸福小区', '阳光花园', '城市广场', '中心医院', '科技大厦',
  '购物中心', '美食街', '火车站', '体育馆', '图书馆',
  '公园北门', '商业街', '写字楼A座', '公寓楼', '学校门口',
  '咖啡店', '花店', '超市', '餐厅', '银行',
];

export const BUILDING_NAMES = [
  '居民区', '商业中心', '工厂', '仓库', '办公楼',
  '酒店', '医院', '学校', '公园', '停车场',
];

export const MAX_LEVEL = 20;
export const INITIAL_MAX_STAMINA = 100;
export const INITIAL_REPUTATION = 100;
export const MAX_REPUTATION = 150;
export const MIN_REPUTATION = 0;

export const EXP_BASE_DELIVERY = 10;
export const EXP_DISTANCE_MULTIPLIER = 1.5;
export const EXP_ON_TIME_BONUS = 5;
export const EXP_PERFECT_BONUS = 10;
export const EXP_CONSECUTIVE_BONUS_PER = 2;
export const EXP_CONSECUTIVE_BONUS_MAX = 10;
export const EXP_RAIN_BONUS = 5;
export const EXP_HEAVY_RAIN_BONUS = 10;
export const EXP_STORM_BONUS = 20;
export const EXP_LOW_BATTERY_BONUS = 8;
export const EXP_LOW_BATTERY_THRESHOLD = 20;

export const REP_ON_TIME_GAIN = 2;
export const REP_PERFECT_GAIN = 3;
export const REP_LATE_PENALTY = 3;
export const REP_VERY_LATE_PENALTY = 6;
export const REP_ABANDON_PENALTY = 10;
export const REP_LOW_RATING_PENALTY = 2;
export const REP_GOOD_RATING_GAIN = 1;

export const REPUTATION_LEVELS = {
  elite: { min: 140, name: '精英骑手', color: '#ff6b6b' },
  excellent: { min: 120, name: '优秀骑手', color: '#feca57' },
  good: { min: 100, name: '良好骑手', color: '#1dd1a1' },
  normal: { min: 70, name: '普通骑手', color: '#54a0ff' },
  poor: { min: 40, name: '待提升', color: '#a29bfe' },
  critical: { min: 0, name: '信誉警告', color: '#ff4757' },
};

export const LEVEL_BENEFITS: Array<{
  level: number;
  name: string;
  description: string;
  effect: {
    highValueOrderFilter?: boolean;
    maxStaminaBonus?: number;
    repairDiscount?: number;
    orderBonusMultiplier?: number;
    chargingDiscount?: number;
  };
}> = [
  {
    level: 1,
    name: '新手骑手',
    description: '初始等级',
    effect: {},
  },
  {
    level: 3,
    name: '体力增强I',
    description: '体力上限提升 20',
    effect: { maxStaminaBonus: 20 },
  },
  {
    level: 5,
    name: '优质筛选',
    description: '解锁高价单筛选，优先显示高价订单',
    effect: { highValueOrderFilter: true },
  },
  {
    level: 7,
    name: '维修优惠',
    description: '维修费用降低 15%',
    effect: { repairDiscount: 0.15 },
  },
  {
    level: 10,
    name: '配送加成',
    description: '所有订单收入增加 5%',
    effect: { orderBonusMultiplier: 0.05 },
  },
  {
    level: 12,
    name: '体力增强II',
    description: '体力上限再提升 30',
    effect: { maxStaminaBonus: 30 },
  },
  {
    level: 15,
    name: '充电优惠',
    description: '充电费用降低 20%',
    effect: { chargingDiscount: 0.2 },
  },
  {
    level: 18,
    name: '高级维修',
    description: '维修费用降低 30%',
    effect: { repairDiscount: 0.3 },
  },
  {
    level: 20,
    name: '传奇骑手',
    description: '所有订单收入增加 10%',
    effect: { orderBonusMultiplier: 0.1 },
  },
];

export const LEVEL_EXP_TABLE: number[] = Array.from({ length: MAX_LEVEL }, (_, i) => {
  if (i === 0) return 0;
  return Math.floor(50 * Math.pow(1.35, i - 1));
});

export const HIGH_VALUE_ORDER_THRESHOLD = 90;
export const REPUTATION_ORDER_QUALITY_MODIFIER = 0.5;
