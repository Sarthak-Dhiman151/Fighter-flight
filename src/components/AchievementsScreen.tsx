import React from 'react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { ACHIEVEMENTS, FORMAT } from '../game/constants';
import { UserData } from '../game/types';

interface Props {
  userData: UserData;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<Props> = ({ userData, onBack }) => {
  const unlocked = new Set(userData.unlockedAchievements);
  const progressPct = Math.round((unlocked.size / ACHIEVEMENTS.length) * 100);

  return (
    <div className="w-full h-full brutal-bg flex flex-col">
      {/* Header */}
      <header className="safe-header bar-material flex items-center justify-between border-b-2 border-[#2e2e38]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost min-h-[44px] px-3.5 py-2 text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display text-xl font-bold text-bone leading-none">
            Records
          </h1>
        </div>

        <span className="badge badge-ice text-xs px-3 py-1.5">
          {unlocked.size} / {ACHIEVEMENTS.length}
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-5">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* 6-Cell Brutalist Career Ledger */}
          <section aria-label="Career statistics" className="panel">
            <dl className="grid grid-cols-2 sm:grid-cols-3 bg-[#2e2e38] gap-[2px] font-mono">
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Best score</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {userData.bestScore.toLocaleString()}
                </dd>
              </div>
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Best time</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {FORMAT.time(userData.bestTime)}
                </dd>
              </div>
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Destroyed</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {userData.totalKills.toLocaleString()}
                </dd>
              </div>
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Near-misses</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {userData.totalNearMisses.toLocaleString()}
                </dd>
              </div>
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Recon sectors</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {userData.totalReconSectors.toLocaleString()}
                </dd>
              </div>
              <div className="bg-[#0e0e12] p-4">
                <dt className="text-xs text-fog">Sorties</dt>
                <dd className="text-xl font-bold text-bone mt-1">
                  {userData.missionsPlayed.toLocaleString()}
                </dd>
              </div>
            </dl>

            <div className="p-4 border-t-2 border-[#2e2e38] space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-fog">Medal completion</span>
                <span className="text-bone font-bold">{progressPct}%</span>
              </div>
              <div className="h-2.5 bg-[#16161d] border border-[#2e2e38]">
                <div
                  className="h-full bg-[#ff4d00]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* Shared-Border Medal Ledger */}
          <section
            aria-label="Medals"
            className="grid sm:grid-cols-2 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
          >
            {ACHIEVEMENTS.map((a, idx) => {
              const isUnlocked = unlocked.has(a.id);
              return (
                <div
                  key={a.id}
                  className={`p-4 flex flex-col justify-between gap-2 ${
                    isUnlocked
                      ? 'bg-[#131319] border-l-4 border-l-[#ff4d00]'
                      : 'bg-[#0b0b0f] opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span className="font-mono text-xs text-fog">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span className="font-display font-bold text-base text-bone truncate">
                        {a.name}
                      </span>
                    </div>

                    {isUnlocked ? (
                      <span className="badge badge-amber">
                        <Check className="w-3 h-3 stroke-[2.5]" />
                        <span>Earned</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-fog">
                        <Lock className="w-3 h-3" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ash leading-relaxed">{a.desc}</p>
                </div>
              );
            })}
          </section>
        </div>
      </div>
    </div>
  );
};
