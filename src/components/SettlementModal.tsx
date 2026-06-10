import { useGameStore } from '../store/gameStore';
import { formatMoney, getRatingStars } from '../game/EconomySystem';
import { X, Star, TrendingUp, TrendingDown, Award, Sparkles, Zap } from 'lucide-react';
import { useMemo } from 'react';

export default function SettlementModal() {
  const dispatch = useGameStore((state) => state.dispatch);
  const showSettlement = useGameStore((state) => state.showSettlement);
  const lastSettlement = useGameStore((state) => state.lastSettlement);

  const { details, expDetails, repDetails } = useMemo(() => {
    if (!lastSettlement) return { details: [], expDetails: [], repDetails: [] };
    const allDetails = lastSettlement.details.split(' | ');
    const expD: string[] = [];
    const repD: string[] = [];
    if (lastSettlement.experienceGained > 0) {
      expD.push(`经验: +${lastSettlement.experienceGained}`);
    }
    if (lastSettlement.reputationChange !== 0) {
      const sign = lastSettlement.reputationChange > 0 ? '+' : '';
      repD.push(`信誉: ${sign}${lastSettlement.reputationChange}`);
    }
    return { details: allDetails, expDetails: expD, repDetails: repD };
  }, [lastSettlement]);

  if (!showSettlement || !lastSettlement) return null;

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50">
      <div className="game-card p-6 w-96 animate-[fadeIn_0.3s_ease-out]">
        <div className="flex justify-between items-start mb-4">
          <h3 className="font-pixel text-lg text-game-neon glow-text">订单结算</h3>
          <button
            onClick={() => dispatch({ type: 'CLOSE_SETTLEMENT' })}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {lastSettlement.leveledUp && (
          <div className="mb-4 p-3 rounded bg-gradient-to-r from-game-neon/30 to-game-success/30 border border-game-neon/50 text-center animate-pulse">
            <div className="flex items-center justify-center gap-2">
              <Sparkles size={18} className="text-game-neon" />
              <span className="font-pixel text-sm text-game-neon glow-text">升级啦！</span>
              <Sparkles size={18} className="text-game-success" />
            </div>
            <p className="font-retro text-xs text-game-success mt-1">权益已更新，请查看状态面板</p>
          </div>
        )}

        <div className="text-center mb-6">
          <div className="flex justify-center gap-1 mb-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                size={32}
                className={star <= lastSettlement.rating ? 'text-game-streetLight fill-game-streetLight' : 'text-gray-600'}
              />
            ))}
          </div>
          <p className="font-retro text-2xl text-game-streetLight">
            {getRatingStars(lastSettlement.rating)}
          </p>
        </div>

        <div className="space-y-2 mb-4 max-h-48 overflow-y-auto">
          {details.map((detail, index) => {
            const isPositive = detail.includes('+') || detail.includes('奖励') || detail.includes('基础') || detail.includes('加成');
            const isNegative = detail.includes('-') || detail.includes('扣款') || detail.includes('迟到') || detail.includes('透支') || detail.includes('不足');
            const isRating = detail.includes('评分') || detail.includes('⭐');

            return (
              <div
                key={index}
                className={`flex justify-between items-center p-2 rounded ${
                  isRating
                    ? 'bg-game-streetLight/10'
                    : isPositive
                    ? 'bg-game-success/10'
                    : isNegative
                    ? 'bg-game-danger/10'
                    : 'bg-game-night/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  {isPositive && !isRating && <TrendingUp size={16} className="text-game-success" />}
                  {isNegative && <TrendingDown size={16} className="text-game-danger" />}
                  {isRating && <Star size={16} className="text-game-streetLight" />}
                  <span className="font-retro text-sm text-gray-300">
                    {detail.split(':')[0]}
                  </span>
                </div>
                <span className={`font-retro text-sm ${
                  isRating
                    ? 'text-game-streetLight'
                    : isPositive
                    ? 'text-game-success'
                    : isNegative
                    ? 'text-game-danger'
                    : 'text-gray-300'
                }`}>
                  {detail.split(':').slice(1).join(':').trim()}
                </span>
              </div>
            );
          })}
        </div>

        {(expDetails.length > 0 || repDetails.length > 0) && (
          <div className="space-y-2 mb-4 py-3 border-y border-game-neon/30">
            {expDetails.map((ed, idx) => (
              <div key={`e-${idx}`} className="flex justify-between items-center p-2 rounded bg-game-neon/10">
                <div className="flex items-center gap-2">
                  <Zap size={16} className="text-game-neon" />
                  <span className="font-retro text-sm text-gray-300">获得经验</span>
                </div>
                <span className="font-retro text-sm text-game-neon glow-text">{ed}</span>
              </div>
            ))}
            {repDetails.map((rd, idx) => {
              const isPositive = rd.includes('+');
              return (
                <div
                  key={`r-${idx}`}
                  className={`flex justify-between items-center p-2 rounded ${
                    isPositive ? 'bg-game-success/10' : 'bg-game-danger/10'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Award size={16} className={isPositive ? 'text-game-success' : 'text-game-danger'} />
                    <span className="font-retro text-sm text-gray-300">信誉变化</span>
                  </div>
                  <span className={`font-retro text-sm ${isPositive ? 'text-game-success' : 'text-game-danger'}`}>
                    {rd}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div className="border-t border-game-neon/30 pt-4">
          <div className="flex justify-between items-center mb-4">
            <span className="font-pixel text-sm text-gray-400">实际收入</span>
            <span className="font-pixel text-2xl text-game-streetLight glow-text">
              {formatMoney(lastSettlement.finalAmount)}
            </span>
          </div>

          <button
            onClick={() => dispatch({ type: 'CLOSE_SETTLEMENT' })}
            className="pixel-btn w-full flex items-center justify-center gap-2"
          >
            <Award size={16} />
            继续接单
          </button>
        </div>
      </div>
    </div>
  );
}
