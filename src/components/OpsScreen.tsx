import React from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import {
  canClaimDailySupply,
  getRankInfo,
  nextSupplyReward,
  REROLL_COST,
  todayUtcKey,
} from '../game/progression';
import { UserData } from '../game/types';

interface Props {
  userData: UserData;
  onClaimSupply: () => void;
  onRerollDirective: (directiveId: string) => void;
  onBack: () => void;
}

export const OpsScreen: React.FC<Props> = ({
  userData,
  onClaimSupply,
  onRerollDirective,
  onBack,
}) => {
  const rank = getRankInfo(userData.xp);
  const supplyReady = canClaimDailySupply(userData.lastSupplyDate);
  const upcomingSupply = nextSupplyReward(userData.lastSupplyDate, userData.supplyStreak);
  const freeRerollAvailable = userData.lastFreeRerollDate !== todayUtcKey();
  const xpInTier = Math.max(0, userData.xp - rank.xpStart);
  const xpSpan = Math.max(1, rank.xpNext - rank.xpStart);
  const bonusPct = Math.round((rank.commandBonusMult - 1) * 100);

  return (
    <div className="w-full h-full brutal-bg flex flex-col">
      {/* Header */}
      <header
        style={{ paddingTop: 'calc(0.75rem + env(safe-area-inset-top, 0px))' }}
        className="flex-shrink-0 px-4 sm:px-6 pb-3 bg-[#08080a] border-b-2 border-[#2e2e38]"
      >
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              className="btn-ghost min-h-[44px] px-3.5 py-2 flex items-center gap-2 text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>
            <h1 className="font-hero text-lg sm:text-xl font-black text-bone">
              Ops
            </h1>
          </div>

          <div className="bg-[#111116] border-2 border-[#2e2e38] px-3.5 py-1.5 font-mono text-sm font-bold text-bone">
            &#x20b9; {userData.coins.toLocaleString()}
          </div>
        </div>
      </header>

      {/* Body */}
      <div
        style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
        className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5"
      >
        <div className="max-w-3xl mx-auto space-y-5">
          {/* 1. Pilot Commission & Rank Progression */}
          <section aria-label="Pilot rank" className="panel p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="border-l-4 border-[#ff4d00] pl-3">
                <div className="font-mono text-xs text-fog">
                  LV {String(rank.level).padStart(2, '0')} // {rank.code}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-bone leading-tight">
                  {rank.title}
                </h2>
              </div>

              <span className="badge badge-sky">
                Command {rank.commandBonusMult.toFixed(2)}x {bonusPct > 0 ? `(+${bonusPct} bonus)` : '(Base)'}
              </span>
            </div>

            <div className="space-y-1.5 font-mono text-xs">
              <div className="flex items-center justify-between text-fog">
                <span>
                  Rank XP: <strong className="text-bone">{xpInTier.toLocaleString()}</strong> / {xpSpan.toLocaleString()}
                </span>
                <span>Next promotion: +&#x20b9;{rank.nextRewardCoins}</span>
              </div>
              <div className="h-3 bg-[#1a1a22] border border-[#2e2e38] overflow-hidden">
                <div
                  className="h-full bg-[#ff4d00] transition-[width] duration-300"
                  style={{ width: `${Math.round(rank.progress * 100)}%` }}
                />
              </div>
            </div>
          </section>

          {/* 2. Daily Supply Dispatch */}
          <section
            aria-label="Daily supply dispatch"
            className="panel p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base font-bold text-bone">
                  Daily supply dispatch
                </h2>
                <span className="badge badge-amber">
                  Streak {supplyReady ? upcomingSupply.streak : Math.max(1, userData.supplyStreak)}d
                </span>
              </div>
              <p className="text-xs text-ash mt-1">
                {supplyReady
                  ? `Ready to claim: +₹${upcomingSupply.coins} and +${upcomingSupply.xp} XP.`
                  : 'Supply crate claimed today. Next drop unlocks at 00:00 UTC.'}
              </p>
            </div>

            <button
              type="button"
              disabled={!supplyReady}
              onClick={onClaimSupply}
              className={`min-h-[44px] px-4 py-2.5 text-xs flex-shrink-0 ${
                supplyReady ? 'btn-launch' : 'btn-ghost opacity-55 cursor-not-allowed'
              }`}
            >
              {supplyReady ? `Claim +₹${upcomingSupply.coins}` : 'Claimed'}
            </button>
          </section>

          {/* 3. Active Sortie Directives */}
          <section aria-label="Sortie directives" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-bone">
                  Sortie directives
                </h2>
                <p className="text-xs text-fog">
                  Complete objectives in flight to auto-claim coin bounties and rank XP.
                </p>
              </div>
              <span className="font-mono text-xs text-fog flex-shrink-0">
                Cleared: <strong className="text-bone">{userData.directivesCompleted}</strong>
              </span>
            </div>

            <div className="grid grid-cols-1 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]">
              {userData.directives.map((d, idx) => {
                const pct = Math.min(100, Math.round((d.progress / d.target) * 100));
                const canAffordReroll = freeRerollAvailable || userData.coins >= REROLL_COST;
                return (
                  <div
                    key={d.id}
                    className="bg-[#0e0e12] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-[#ff4d00] font-bold">
                            0{idx + 1}
                          </span>
                          <span className="font-display font-bold text-base text-bone">
                            {d.title}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-[#ff4d00] font-bold">
                          +&#x20b9;{d.rewardCoins} &middot; +{d.rewardXp} XP
                        </span>
                      </div>

                      <p className="text-xs text-ash leading-relaxed">{d.desc}</p>

                      <div className="space-y-1 font-mono text-[11px]">
                        <div className="flex items-center justify-between text-fog">
                          <span>Progress</span>
                          <span className="text-bone font-bold">
                            {d.progress} / {d.target}
                          </span>
                        </div>
                        <div className="h-2 bg-[#1a1a22] border border-[#2e2e38] overflow-hidden">
                          <div
                            className="h-full bg-[#f2efe9] transition-[width] duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canAffordReroll}
                      onClick={() => onRerollDirective(d.id)}
                      className={`min-h-[44px] px-3.5 py-2 text-xs flex items-center justify-center gap-1.5 flex-shrink-0 ${
                        canAffordReroll
                          ? 'btn-ghost'
                          : 'btn-ghost opacity-45 cursor-not-allowed'
                      }`}
                      aria-label={`Reroll ${d.title}`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{freeRerollAvailable ? 'Reroll (Free)' : `Reroll ₹${REROLL_COST}`}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
