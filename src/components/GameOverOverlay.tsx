import React, { useEffect, useState } from 'react';
import { Award, Home, Plane, RotateCcw, Trophy } from 'lucide-react';
import { AIRCRAFT, FORMAT, SKINS, UPGRADES } from '../game/constants';
import { RunResult } from '../game/engine/game';
import { upgradeCost } from '../game/storage';
import { UserData } from '../game/types';

interface Props {
  result: RunResult;
  userData: UserData;
  newAchievements: string[];
  onRetry: () => void;
  onMenu: () => void;
  onHangar: () => void;
}

function countAffordable(userData: UserData): number {
  let count = 0;
  for (const u of UPGRADES) {
    const lvl = userData.upgrades[u.id] || 0;
    if (lvl < u.maxLevel && userData.coins >= upgradeCost(u.id, lvl)) count++;
  }
  for (const a of AIRCRAFT) {
    if (!userData.unlockedAircraft.includes(a.id) && userData.coins >= a.cost) count++;
  }
  for (const s of SKINS) {
    if (!userData.unlockedSkins.includes(s.id) && userData.coins >= s.cost) count++;
  }
  return count;
}

export const GameOverOverlay: React.FC<Props> = ({
  result,
  userData,
  newAchievements,
  onRetry,
  onMenu,
  onHangar,
}) => {
  const [displayScore, setDisplayScore] = useState(0);

  // Smooth score count-up (respects prefers-reduced-motion)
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
    const duration = 550;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayScore(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [result.score]);

  const affordable = countAffordable(userData);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="debrief-title"
      className="fixed inset-0 z-50 bar-material flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="panel rounded-xl p-5 sm:p-6 w-full max-w-lg my-auto space-y-5">
        {/* Sortie Status */}
        <div className="text-center">
          <h2
            id="debrief-title"
            className={`font-hero text-3xl sm:text-4xl font-black italic ${
              result.completed ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {result.completed ? 'MISSION COMPLETE' : 'SHOT DOWN'}
          </h2>
          <p className="text-ash mt-1 text-xs sm:text-sm">
            {result.completed
              ? 'Airspace cleared. Exceptional flying, Squadron Leader.'
              : 'Missile lock connected. Re-arm and launch again.'}
          </p>

          {result.best && (
            <div className="mt-3">
              <span className="badge badge-amber px-3.5 py-1 text-xs">
                <Trophy className="w-3.5 h-3.5" />
                <span>New personal record</span>
              </span>
            </div>
          )}
        </div>

        {/* Single-container Telemetry Strip (no nested cards) */}
        <dl className="panel-subtle rounded-xl p-4 grid grid-cols-3 gap-y-4 gap-x-3 text-center">
          <div>
            <dt className="text-xs text-fog">Score</dt>
            <dd className="text-xl sm:text-2xl font-bold font-mono text-bone mt-0.5">
              {displayScore.toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fog">Flight time</dt>
            <dd className="text-base sm:text-lg font-bold font-mono text-sky-300 mt-1">
              {FORMAT.time(result.time)}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-fog">Missiles</dt>
            <dd className="text-base sm:text-lg font-bold font-mono text-bone mt-1">
              {result.kills}
            </dd>
          </div>
          <div className="pt-3 border-t border-white/10">
            <dt className="text-xs text-fog">Coins earned</dt>
            <dd className="text-base font-bold font-mono text-amber-300 mt-0.5">
              +&#x20b9; {result.coins}
            </dd>
          </div>
          <div className="pt-3 border-t border-white/10">
            <dt className="text-xs text-fog">Best chain</dt>
            <dd className="text-base font-bold font-mono text-orange-300 mt-0.5">
              x{result.maxChain}
            </dd>
          </div>
          <div className="pt-3 border-t border-white/10">
            <dt className="text-xs text-fog">Mode best</dt>
            <dd className="text-base font-bold font-mono text-ash mt-0.5">
              {userData.bestPerMode[result.mode].toLocaleString()}
            </dd>
          </div>
        </dl>

        {/* Newly Earned Medals */}
        {newAchievements.length > 0 && (
          <div className="space-y-2">
            {newAchievements.map((name) => (
              <div
                key={name}
                className="rounded-lg bg-amber-500/15 border border-amber-400/40 px-4 py-2.5 flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4 text-amber-300" />
                <span className="font-display text-xs font-bold text-amber-200">
                  Medal earned &mdash; {name}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="btn-launch min-h-[50px] w-full py-3.5 rounded-xl text-sm sm:text-base flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Scramble again</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onHangar}
              className="btn-action min-h-[44px] py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2"
            >
              <Plane className="w-3.5 h-3.5 text-sky-300" />
              <span>Hangar</span>
              {affordable > 0 && (
                <span className="badge badge-amber">+{affordable}</span>
              )}
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="btn-ghost min-h-[44px] py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Main menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
