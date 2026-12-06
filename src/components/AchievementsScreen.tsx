import React from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Coins,
  Crown,
  Flame,
  Lock,
  Medal,
  Plane,
  Shield,
  Star,
  Target,
  Trophy,
  Wrench,
} from 'lucide-react';
import { ACHIEVEMENTS, FORMAT } from '../game/constants';
import { UserData } from '../game/types';

interface Props {
  userData: UserData;
  onBack: () => void;
}

const MEDAL_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  first_sortie: Plane,
  century: Target,
  ace: Star,
  legend: Crown,
  wealthy: Coins,
  chain: Flame,
  untouchable: Shield,
  veteran: Medal,
  collector: Award,
  maxed: Wrench,
};

export const AchievementsScreen: React.FC<Props> = ({ userData, onBack }) => {
  const unlocked = new Set(userData.unlockedAchievements);
  const progressPct = Math.round((unlocked.size / ACHIEVEMENTS.length) * 100);

  return (
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <header className="safe-header bar-material flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost min-h-[44px] px-3.5 py-2 rounded-lg text-sm inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display text-xl font-bold text-bone leading-none">
            Service record &amp; medals
          </h1>
        </div>

        <span className="badge badge-amber text-xs px-3 py-1.5">
          <Trophy className="w-3.5 h-3.5" />
          <span>{unlocked.size} / {ACHIEVEMENTS.length}</span>
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4 space-y-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Career Telemetry Strip (Single container, hairline dividers, no nested cards) */}
          <section aria-label="Career statistics" className="panel rounded-xl p-4 sm:p-5 space-y-4">
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:divide-x sm:divide-white/10">
              <div className="sm:pr-3">
                <dt className="text-xs text-fog">Best score</dt>
                <dd className="font-mono text-xl font-bold text-bone mt-0.5">
                  {userData.bestScore.toLocaleString()}
                </dd>
              </div>
              <div className="sm:px-4">
                <dt className="text-xs text-fog">Longest sortie</dt>
                <dd className="font-mono text-xl font-bold text-sky-300 mt-0.5">
                  {FORMAT.time(userData.bestTime)}
                </dd>
              </div>
              <div className="sm:px-4">
                <dt className="text-xs text-fog">Missiles downed</dt>
                <dd className="font-mono text-xl font-bold text-amber-300 mt-0.5">
                  {userData.totalKills.toLocaleString()}
                </dd>
              </div>
              <div className="sm:pl-4">
                <dt className="text-xs text-fog">Sorties flown</dt>
                <dd className="font-mono text-xl font-bold text-emerald-300 mt-0.5">
                  {userData.missionsPlayed.toLocaleString()}
                </dd>
              </div>
            </dl>

            <div className="space-y-1.5 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between text-xs">
                <span className="text-ash">Medals earned</span>
                <span className="font-mono text-amber-300 font-bold">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full stat-bar-bg overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* Medals List */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ACHIEVEMENTS.map((a) => {
              const isUnlocked = unlocked.has(a.id);
              const Icon = MEDAL_ICONS[a.id] || Award;
              return (
                <div
                  key={a.id}
                  className={`rounded-xl border p-4 ${
                    isUnlocked
                      ? 'panel border-amber-400/40'
                      : 'panel-subtle opacity-70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Icon
                        className={`w-4 h-4 flex-shrink-0 ${
                          isUnlocked ? 'text-amber-300' : 'text-fog'
                        }`}
                      />
                      <span className={`font-display font-bold text-sm truncate ${isUnlocked ? 'text-bone' : 'text-ash'}`}>
                        {a.name}
                      </span>
                    </div>

                    {isUnlocked ? (
                      <span className="badge badge-ok">
                        <Check className="w-3 h-3" />
                        <span>Earned</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-mono text-fog">
                        <Lock className="w-3 h-3" />
                        <span>Locked</span>
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-ash mt-2 leading-relaxed">{a.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
