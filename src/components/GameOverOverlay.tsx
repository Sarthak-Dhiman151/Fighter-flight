import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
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

  const affordable = countAffordable(userData);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="debrief-title"
      className="fixed inset-0 z-50 bg-[#040406]/88 flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="panel-strong p-5 sm:p-6 w-full max-w-md my-auto space-y-5">
        {/* Status */}
        <div
          className={`border-l-4 pl-3.5 ${
            result.completed ? 'border-emerald-400' : 'border-[#ff4d00]'
          }`}
        >
          <h2
            id="debrief-title"
            className={`font-hero text-3xl sm:text-4xl font-black leading-none ${
              result.completed ? 'text-emerald-400' : 'text-bone'
            }`}
          >
            {result.completed ? 'MISSION COMPLETE' : 'SHOT DOWN'}
          </h2>

          {result.best && (
            <div className="mt-2">
              <span className="badge badge-amber">New record</span>
            </div>
          )}
        </div>

        {/* 6-Cell Shared-Border Brutalist Telemetry Ledger */}
        <dl className="grid grid-cols-3 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px] font-mono">
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Score</dt>
            <dd className="text-lg sm:text-xl font-bold text-bone mt-0.5">
              {displayScore.toLocaleString()}
            </dd>
          </div>
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Time</dt>
            <dd className="text-base font-bold text-bone mt-1">
              {FORMAT.time(result.time)}
            </dd>
          </div>
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Destroyed</dt>
            <dd className="text-base font-bold text-bone mt-1">
              {result.kills}
            </dd>
          </div>
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Coins</dt>
            <dd className="text-base font-bold text-[#ff4d00] mt-0.5">
              +&#x20b9;{result.coins}
            </dd>
          </div>
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Chain</dt>
            <dd className="text-base font-bold text-bone mt-0.5">
              x{result.maxChain}
            </dd>
          </div>
          <div className="bg-[#0b0b0f] p-3">
            <dt className="text-[11px] text-fog">Best</dt>
            <dd className="text-base font-bold text-ash mt-0.5">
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
                className="bg-[#14141b] border-2 border-[#ff4d00] px-3.5 py-2 font-mono text-xs font-bold text-bone"
              >
                Medal earned // {name}
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="btn-launch min-h-[52px] w-full px-5 py-3 text-base flex items-center justify-between"
          >
            <span>Play again</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onHangar}
              className="btn-action min-h-[44px] px-3.5 py-2.5 text-xs flex items-center justify-between"
            >
              <span>Hangar</span>
              {affordable > 0 && <span className="badge badge-amber">+{affordable}</span>}
            </button>
            <button
              type="button"
              onClick={onMenu}
              className="btn-ghost min-h-[44px] px-3.5 py-2.5 text-xs flex items-center justify-between"
            >
              <span>Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
