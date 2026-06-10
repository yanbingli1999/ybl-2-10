import { useShallow } from 'zustand/react/shallow';
import { useGameStore } from '../store/gameStore';
import { WEATHER_NAMES, WEATHER_COLORS, MAX_REPUTATION } from '../game/constants';
import { calculateTotalRating, formatMoney } from '../game/EconomySystem';
import { Zap, Heart, Wrench, DollarSign, Cloud, Clock, Star, Trophy, Award, Flame, Shield, TrendingUp, ChevronRight } from 'lucide-react';
import { getExpProgress, getReputationLevelInfo, getUnlockedBenefits, getPendingBenefits, getCurrentLevelBenefit } from '../game/RiderSystem';
import { isHighValueOrder } from '../game/OrderSystem';
import { useState } from 'react';

export default function StatusPanel() {
  const player = useGameStore((state) => state.player);
  const vehicle = useGameStore((state) => state.vehicle);
  const weather = useGameStore((state) => state.weather);
  const gameTime = useGameStore((state) => state.gameTime);
  const incomeRecords = useGameStore(useShallow((state) => state.incomeRecords));
  const isCharging = useGameStore((state) => state.isCharging);
  const isRepairing = useGameStore((state) => state.isRepairing);
  const isResting = useGameStore((state) => state.isResting);
  const [showBenefits, setShowBenefits] = useState(false);

  const avgRating = calculateTotalRating(incomeRecords);
  const expProgress = getExpProgress(player);
  const repInfo = getReputationLevelInfo(player.reputation);
  const repPercent = Math.max(0, Math.min(100, (player.reputation / MAX_REPUTATION) * 100));
  const unlockedBenefits = getUnlockedBenefits(player.level);
  const pendingBenefits = getPendingBenefits(player.level);
  const currentTitle = getCurrentLevelBenefit(player.level);
  const nextBenefit = pendingBenefits.length > 0 ? pendingBenefits[0] : null;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressClass = (value: number) => {
    if (value < 20) return 'danger';
    if (value < 50) return 'warning';
    return '';
  };

  const getRepProgressClass = (value: number) => {
    if (value < 30) return 'danger';
    if (value < 60) return 'warning';
    return '';
  };

  const weatherIcon = {
    sunny: '☀️',
    cloudy: '⛅',
    rainy: '🌧️',
    heavy_rain: '⛈️',
    storm: '🌪️',
  }[weather.type];

  return (
    <div className="game-card p-4 w-72 space-y-3">
      <h3 className="font-pixel text-sm text-game-neon glow-text">状态面板</h3>

      <div className="bg-gradient-to-r from-game-neon/20 to-game-success/20 border border-game-neon/40 rounded p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Trophy size={18} className="text-game-streetLight" />
            <span className="font-pixel text-lg text-game-streetLight">Lv.{player.level}</span>
          </div>
          <span className="font-retro text-xs text-gray-300">
            {currentTitle?.name || '新手骑手'}
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between items-center text-xs">
            <span className="font-retro text-gray-400">经验值</span>
            <span className="font-retro text-game-neon">
              {Math.floor(expProgress.current)}/{expProgress.needed > 0 ? expProgress.needed : 'MAX'}
            </span>
          </div>
          <div className="progress-bar">
            <div
              className="progress-bar-fill"
              style={{
                width: `${expProgress.percent}%`,
                background: 'linear-gradient(90deg, #00d2d3 0%, #54a0ff 100%)',
              }}
            />
          </div>
          {nextBenefit && (
            <div className="flex items-center justify-between text-xs mt-1">
              <span className="font-retro text-gray-500">下一级解锁: Lv.{nextBenefit.level}</span>
              <span className="font-retro text-game-success truncate ml-2">
                {nextBenefit.name}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="bg-gradient-to-r from-game-streetLight/15 to-game-danger/15 border border-game-streetLight/30 rounded p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Shield size={16} style={{ color: repInfo.color }} />
            <span className="font-retro text-sm" style={{ color: repInfo.color }}>
              {repInfo.name}
            </span>
          </div>
          <span className="font-retro text-lg" style={{ color: repInfo.color }}>
            {player.reputation}
          </span>
        </div>
        <div className="progress-bar">
          <div
            className={`progress-bar-fill ${getRepProgressClass(repPercent)}`}
            style={{
              width: `${repPercent}%`,
              background: `linear-gradient(90deg, ${repInfo.color} 0%, ${repInfo.color}aa 100%)`,
            }}
          />
        </div>
      </div>

      {player.consecutiveCompleted > 0 && (
        <div className="flex items-center gap-2 bg-game-danger/10 border border-game-danger/30 rounded px-3 py-2">
          <Flame size={16} className="text-game-danger animate-pulse" />
          <span className="font-retro text-xs text-game-danger">
            连送 {player.consecutiveCompleted} 单！额外 +{Math.min(player.consecutiveCompleted * 2, 10)} 经验
          </span>
        </div>
      )}

      <div className="flex items-center gap-2">
        <DollarSign size={18} className="text-game-streetLight" />
        <span className="font-retro text-2xl text-game-streetLight">{formatMoney(player.money)}</span>
      </div>

      <div className="space-y-2">
        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <Zap size={14} className="text-game-neon" />
              <span className="font-retro text-sm">电量</span>
            </div>
            <span className={`font-retro text-sm ${vehicle.battery < 20 ? 'text-game-danger animate-pulse' : ''}`}>
              {Math.floor(vehicle.battery)}%
              {isCharging && <span className="text-game-success ml-1">⚡充电中</span>}
            </span>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-bar-fill ${getProgressClass(vehicle.battery)}`}
              style={{ width: `${vehicle.battery}%` }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <Heart size={14} className="text-game-danger" />
              <span className="font-retro text-sm">体力</span>
            </div>
            <span className={`font-retro text-sm ${player.stamina < 20 ? 'text-game-danger animate-pulse' : ''}`}>
              {Math.floor(player.stamina)}%
              {isResting && <span className="text-game-success ml-1">💤休息中</span>}
            </span>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-bar-fill ${getProgressClass(player.stamina)}`}
              style={{ width: `${player.stamina}%`, background: 'linear-gradient(90deg, #ff4757 0%, #ff6b81 100%)' }}
            />
          </div>
        </div>

        <div className="space-y-1">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-1">
              <Wrench size={14} className="text-game-streetLight" />
              <span className="font-retro text-sm">耐久度</span>
            </div>
            <span className={`font-retro text-sm ${vehicle.durability < 20 ? 'text-game-danger animate-pulse' : ''}`}>
              {Math.floor(vehicle.durability)}%
              {isRepairing && <span className="text-game-success ml-1">🔧维修中</span>}
            </span>
          </div>
          <div className="progress-bar">
            <div
              className={`progress-bar-fill ${getProgressClass(vehicle.durability)}`}
              style={{ width: `${vehicle.durability}%`, background: 'linear-gradient(90deg, #ffcc4d 0%, #ffda79 100%)' }}
            />
          </div>
        </div>
      </div>

      <button
        onClick={() => setShowBenefits(!showBenefits)}
        className="w-full flex items-center justify-between px-3 py-2 rounded border border-game-neon/30 bg-game-neon/5 hover:bg-game-neon/10 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Award size={14} className="text-game-neon" />
          <span className="font-retro text-xs text-game-neon">骑手权益</span>
          <span className="font-retro text-xs text-gray-500">({unlockedBenefits.length}项)</span>
        </div>
        <ChevronRight size={14} className={`text-gray-500 transition-transform ${showBenefits ? 'rotate-90' : ''}`} />
      </button>

      {showBenefits && (
        <div className="space-y-2 border-t border-game-neon/30 pt-3">
          <div className="font-retro text-xs text-gray-500 mb-1">已解锁权益：</div>
          {unlockedBenefits.filter(b => b.description && b.description !== '初始等级').map((benefit, idx) => (
            <div key={idx} className="flex items-start gap-2 p-2 rounded bg-game-success/10 border border-game-success/20">
              <TrendingUp size={12} className="text-game-success mt-0.5" />
              <div className="flex-1">
                <span className="font-retro text-xs text-game-success">Lv.{benefit.level} {benefit.name}</span>
                <p className="font-retro text-xs text-gray-400 mt-0.5">{benefit.description}</p>
              </div>
            </div>
          ))}
          {unlockedBenefits.filter(b => b.description && b.description !== '初始等级').length === 0 && (
            <p className="font-retro text-xs text-gray-600 italic">升级以解锁更多权益</p>
          )}
          {pendingBenefits.slice(0, 3).map((benefit, idx) => (
            <div key={`p-${idx}`} className="flex items-start gap-2 p-2 rounded bg-gray-800/50 border border-gray-700">
              <div className="w-3 h-3 rounded-full border-2 border-gray-600 mt-0.5" />
              <div className="flex-1">
                <span className="font-retro text-xs text-gray-500">Lv.{benefit.level} {benefit.name}</span>
                <p className="font-retro text-xs text-gray-600 mt-0.5">{benefit.description}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="border-t border-game-neon/30 pt-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Cloud size={16} style={{ color: WEATHER_COLORS[weather.type] }} />
            <span className="font-retro text-lg">{weatherIcon}</span>
          </div>
          <span className="font-retro text-sm" style={{ color: WEATHER_COLORS[weather.type] }}>
            {WEATHER_NAMES[weather.type]}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <Clock size={14} className="text-gray-400" />
          <span className="font-retro text-sm text-gray-300">{formatTime(gameTime)}</span>
        </div>

        <div className="flex items-center justify-between">
          <Star size={14} className="text-game-streetLight" />
          <span className="font-retro text-sm text-game-streetLight">
            评分: {avgRating > 0 ? avgRating.toFixed(1) : '-'}/5.0
          </span>
        </div>

        <div className="flex items-center justify-between">
          <span className="font-retro text-sm text-gray-400">完成订单</span>
          <span className="font-retro text-sm text-game-success">{player.completedOrders}</span>
        </div>
      </div>

      {(isCharging || isRepairing || isResting) && (
        <div className="bg-game-neon/10 border border-game-neon/50 rounded p-2 text-center">
          <span className="font-retro text-xs text-game-neon">
            {isCharging && '正在充电中...'}
            {isRepairing && '正在维修中...'}
            {isResting && '正在休息中...'}
          </span>
        </div>
      )}
    </div>
  );
}
