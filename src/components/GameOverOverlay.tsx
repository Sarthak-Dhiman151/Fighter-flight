import React, { useEffect, useState } from 'react';
import { Award, Home, Plane, RotateCcw, Sparkles } from 'lucide-react';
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
  const [visible, setVisible] = useState(false);
  const [displayScore, setDisplayScore] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 40);
    return () => clearTimeout(t);
  }, []);

  // Smooth score count-up animation
  useEffect(() => {
    const target = result.score;
    if (target <= 0) {
      setDisplayScore(0);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const duration = 650;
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
    <div className="fixed inset-0 z-50 bg-void/88 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`panel hud-corners rounded-2xl p-5 sm:p-6 w-full max-w-lg my-auto transition-all duration-500 ${
          visible ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-4 scale-95'
        }`}
      >
        {/* Mission Status Header */}
        <div className="text-center mb-5">
          <div
            className={`text-[11px] tracking-[0.26em] uppercase font-mono mb-1 ${
              result.completed ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {result.completed ? 'Objective Secured' : 'Sortie Terminated'}
          </div>
          <h2
            className={`font-hero text-3xl sm:text-4xl font-black italic ${
              result.completed ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {result.completed ? 'MISSION COMPLETE' : 'SHOT DOWN'}
          </h2>
          <p className="text-ash/85 mt-1 text-xs sm:text-sm">
            {result.completed
              ? 'Airspace cleared. Exceptional flying, Squadron Leader.'
              : 'Missile lock connected. Re-arm and scramble back into the sky.'}
          </p>
        </div>

        {result.best && (
          <div className="text-center mb-4">
            <span className="badge badge-amber px-4 py-1.5 text-xs">
              <Sparkles className="w-3.5 h-3.5" />
              <span>NEW PERSONAL RECORD</span>
            </span>
          </div>
        )}

        {/* Telemetry Grid */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <StatCard label="Score" value={displayScore.toLocaleString()} accent="text-bone" big />
          <StatCard label="Flight Time" value={FORMAT.time(result.time)} accent="text-sky-300" />
          <StatCard label="Missiles" value={`${result.kills}`} accent="text-bone" />
          <StatCard label="Coins Earned" value={`+\u20b9 ${result.coins}`} accent="text-amber-300" />
          <StatCard label="Best Chain" value={`x${result.maxChain}`} accent="text-orange-300" />
          <StatCard
            label="Mode Record"
            value={userData.bestPerMode[result.mode].toLocaleString()}
            accent="text-ash"
          />
        </div>

        {/* Newly Earned Medals */}
        {newAchievements.length > 0 && (
          <div className="mb-5 space-y-2">
            {newAchievements.map((name) => (
              <div
                key={name}
                className="rounded-xl bg-amber-500/12 border border-amber-400/35 px-4 py-2.5 flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4 text-amber-300" />
                <span className="font-display text-xs font-bold uppercase tracking-wider text-amber-200">
                  Medal Awarded &mdash; {name}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={onRetry}
            className="btn-launch w-full py-3.5 rounded-xl text-sm sm:text-base flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>SCRAMBLE AGAIN</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onHangar}
              className="btn-action py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2"
            >
              <Plane className="w-3.5 h-3.5 text-sky-300" />
              <span>HANGAR</span>
              {affordable > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-bold">
                  {affordable}
                </span>
              )}
            </button>
            <button
              onClick={onMenu}
              className="btn-ghost py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-2"
            >
              <Home className="w-3.5 h-3.5" />
              <span>COMMAND MENU</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function StatCard({
  label,
  value,
  accent = 'text-bone',
  big,
}: {
  label: string;
  value: string;
  accent?: string;
  big?: boolean;
}) {
  return (
    <div className="panel-subtle rounded-xl p-3 text-center">
      <div className="text-[10px] uppercase tracking-wider text-fog font-mono">{label}</div>
      <div className={`${big ? 'text-xl sm:text-2xl' : 'text-base'} font-bold font-mono mt-1 ${accent}`}>
        {value}
      </div>
    </div>
  );
}
