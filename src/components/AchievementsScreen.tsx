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
    <div className="w-full h-full bg-void flex flex-col anim-screen">
      {/* Header */}
      <header className="safe-header flex items-center justify-between border-b border-sky-400/15 bg-void-light/90 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="btn-ghost px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>MENU</span>
          </button>
          <div>
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-wider text-bone uppercase leading-none">
              Service Record &amp; Medals
            </h1>
            <p className="text-[11px] text-fog hidden sm:block mt-0.5">
              Career combat statistics and operational commendations
            </p>
          </div>
        </div>

        <span className="badge badge-amber text-xs px-3 py-1.5">
          <Trophy className="w-3.5 h-3.5" />
          <span>{unlocked.size} / {ACHIEVEMENTS.length}</span>
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4 space-y-5">
        <div className="max-w-5xl mx-auto space-y-5">
          {/* Career Telemetry Summary */}
          <section className="panel hud-corners rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="panel-subtle rounded-xl p-3">
                <div className="text-[10px] font-mono uppercase text-fog">Best Score</div>
                <div className="font-mono text-xl font-bold text-bone mt-0.5">
                  {userData.bestScore.toLocaleString()}
                </div>
              </div>
              <div className="panel-subtle rounded-xl p-3">
                <div className="text-[10px] font-mono uppercase text-fog">Longest Sortie</div>
                <div className="font-mono text-xl font-bold text-sky-300 mt-0.5">
                  {FORMAT.time(userData.bestTime)}
                </div>
              </div>
              <div className="panel-subtle rounded-xl p-3">
                <div className="text-[10px] font-mono uppercase text-fog">Missiles Downed</div>
                <div className="font-mono text-xl font-bold text-amber-300 mt-0.5">
                  {userData.totalKills.toLocaleString()}
                </div>
              </div>
              <div className="panel-subtle rounded-xl p-3">
                <div className="text-[10px] font-mono uppercase text-fog">Sorties Flown</div>
                <div className="font-mono text-xl font-bold text-emerald-300 mt-0.5">
                  {userData.missionsPlayed.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-ash">COMMENDATION COMPLETION</span>
                <span className="text-amber-300 font-bold">{progressPct}%</span>
              </div>
              <div className="h-2 rounded-full stat-bar-bg overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </section>

          {/* Medals Grid */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {ACHIEVEMENTS.map((a) => {
              const isUnlocked = unlocked.has(a.id);
              const Icon = MEDAL_ICONS[a.id] || Award;
              return (
                <div
                  key={a.id}
                  className={`rounded-xl border p-4 transition-all ${
                    isUnlocked
                      ? 'panel border-amber-400/35 shadow-[0_0_20px_-8px_rgba(245,158,11,0.35)]'
                      : 'panel-subtle opacity-65'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 border ${
                        isUnlocked
                          ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                          : 'bg-slate-900/90 border-slate-800 text-fog/50'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className={`font-display font-bold text-sm ${isUnlocked ? 'text-bone' : 'text-ash/75'}`}>
                          {a.name}
                        </div>
                        {isUnlocked ? (
                          <span className="badge badge-ok text-[9px] px-2 py-0.5">
                            <Check className="w-2.5 h-2.5" />
                            <span>EARNED</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono text-fog/60">
                            <Lock className="w-2.5 h-2.5" />
                            <span>LOCKED</span>
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-ash/85 mt-1 leading-relaxed">{a.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
