import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { FORMAT } from '../game/constants';
import { RunResult } from '../game/engine/game';
import { getRankInfo } from '../game/progression';
import { ActiveDirective, UserData } from '../game/types';
import { countAffordableHangarItems } from './MenuScreen';

export interface SortieRewardsSummary {
  xpEarned: number;
  directiveBonusCoins: number;
  promotionBonusCoins: number;
  promotedToTitle: string | null;
  completedDirectives: ActiveDirective[];
}

interface Props {
  result: RunResult;
  rewards: SortieRewardsSummary | null;
  userData: UserData;
  newAchievements: string[];
  onRetry: () => void;
  onMenu: () => void;
  onHangar: () => void;
  onOps: () => void;
}

export const GameOverOverlay: React.FC<Props> = ({
  result,
  rewards,
  userData,
  newAchievements,
  onRetry,
  onMenu,
  onHangar,
  onOps,
}) => {
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const target = result.score;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (target <= 0 || reduced) {
      setDisplayScore(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 500;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayScore(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [result.score]);

  const affordable = countAffordableHangarItems(userData);
  const rank = getRankInfo(userData.xp);
  const totalCoinsThisRun =
    result.coins + (rewards?.directiveBonusCoins || 0) + (rewards?.promotionBonusCoins || 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="debrief-title"
      className="fixed inset-0 z-50 bg-[#040406]/88 flex items-center justify-center p-3 sm:p-4"
    >
      <div className="panel-strong debrief-panel p-4 sm:p-6 w-full">
        <div className="debrief-grid">
          {/* Left / Upper Column: Status + 6-Cell Telemetry Ledger */}
          <div className="space-y-3.5">
            <div
              className={`border-l-4 pl-3 flex items-center justify-between gap-2 flex-wrap ${
                result.completed ? 'border-emerald-400' : 'border-[#ff4d00]'
              }`}
            >
              <h2
                id="debrief-title"
                className={`font-hero text-2xl sm:text-3xl font-black leading-none ${
                  result.completed ? 'text-emerald-400' : 'text-bone'
                }`}
              >
                {result.completed ? 'MISSION COMPLETE' : 'SHOT DOWN'}
              </h2>

              {result.best && <span className="badge badge-amber">New record</span>}
            </div>

            <dl className="grid grid-cols-3 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px] font-mono">
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Score</dt>
                <dd className="text-base sm:text-lg font-bold text-bone mt-0.5">
                  {displayScore.toLocaleString()}
                </dd>
              </div>
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Time</dt>
                <dd className="text-sm sm:text-base font-bold text-bone mt-0.5">
                  {FORMAT.time(result.time)}
                </dd>
              </div>
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Destroyed</dt>
                <dd className="text-sm sm:text-base font-bold text-bone mt-0.5">
                  {result.kills}
                </dd>
              </div>
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Coins</dt>
                <dd className="text-sm sm:text-base font-bold text-[#ff4d00] mt-0.5">
                  +&#x20b9;{totalCoinsThisRun}
                </dd>
              </div>
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Near-miss</dt>
                <dd className="text-sm sm:text-base font-bold text-bone mt-0.5">
                  {result.nearMisses}
                </dd>
              </div>
              <div className="bg-[#0b0b0f] p-2.5 sm:p-3">
                <dt className="text-[11px] text-fog">Recon / Chain</dt>
                <dd className="text-sm sm:text-base font-bold text-ash mt-0.5">
                  {result.reconCompleted} / x{result.maxChain}
                </dd>
              </div>
            </dl>
          </div>

          {/* Right / Lower Column: Rank XP + Rewards + Actions */}
          <div className="space-y-3">
            <div className="bg-[#0b0b0f] border-2 border-[#2e2e38] p-2.5 sm:p-3 space-y-1.5 font-mono text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-bone font-bold">
                  LV{rank.level} // {rank.code}
                </span>
                {rewards && (
                  <span className="text-[#ff4d00] font-bold">
                    +{rewards.xpEarned} XP
                  </span>
                )}
              </div>
              <div className="h-2 bg-[#1a1a22] border border-[#2e2e38] overflow-hidden">
                <div
                  className="h-full bg-[#ff4d00]"
                  style={{ width: `${Math.round(rank.progress * 100)}%` }}
                />
              </div>
            </div>

            {(rewards?.promotedToTitle ||
              (rewards && rewards.completedDirectives.length > 0) ||
              newAchievements.length > 0) && (
              <div className="space-y-1.5 max-h-[110px] overflow-y-auto">
                {rewards?.promotedToTitle && (
                  <div className="bg-[#14141b] border-2 border-emerald-400 px-3 py-1.5 font-mono text-xs font-bold text-emerald-300">
                    Promoted // {rewards.promotedToTitle} (+&#x20b9;{rewards.promotionBonusCoins})
                  </div>
                )}
                {rewards?.completedDirectives.map((d) => (
                  <div
                    key={d.id}
                    className="bg-[#14141b] border-2 border-[#ff4d00] px-3 py-1.5 font-mono text-xs font-bold text-bone flex items-center justify-between gap-2"
                  >
                    <span className="truncate">Directive // {d.title}</span>
                    <span className="text-[#ff4d00] flex-shrink-0">+&#x20b9;{d.rewardCoins}</span>
                  </div>
                ))}
                {newAchievements.map((name) => (
                  <div
                    key={name}
                    className="bg-[#14141b] border-2 border-[#f2efe9] px-3 py-1.5 font-mono text-xs font-bold text-bone"
                  >
                    Medal earned // {name}
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <button
                type="button"
                onClick={onRetry}
                className="btn-launch min-h-[48px] w-full px-4 py-2.5 text-base flex items-center justify-between"
              >
                <span>Play again</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={onOps}
                  className="btn-ghost min-h-[44px] px-2.5 py-2 text-xs flex items-center justify-center"
                >
                  <span>Ops</span>
                </button>
                <button
                  type="button"
                  onClick={onHangar}
                  className="btn-action min-h-[44px] px-2.5 py-2 text-xs flex items-center justify-between gap-1"
                >
                  <span>Hangar</span>
                  {affordable > 0 && <span className="badge badge-amber">+{affordable}</span>}
                </button>
                <button
                  type="button"
                  onClick={onMenu}
                  className="btn-ghost min-h-[44px] px-2.5 py-2 text-xs flex items-center justify-center"
                >
                  <span>Menu</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
