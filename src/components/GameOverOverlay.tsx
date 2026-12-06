import { useEffect, useState } from 'react';
import { FORMAT } from '../game/constants';
import { RunResult } from '../game/engine/game';
import { UserData } from '../game/types';

interface Props {
  result: RunResult;
  userData: UserData;
  newAchievements: string[];
  onRetry: () => void;
  onMenu: () => void;
  onHangar: () => void;
}

export const GameOverOverlay: React.FC<Props> = ({ result, userData, newAchievements, onRetry, onMenu, onHangar }) => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="fixed inset-0 z-50 bg-void/90 backdrop-blur flex items-center justify-center p-4 overflow-y-auto">
      <div className={`w-full max-w-lg transition-all duration-500 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
        {/* Status block */}
        <div className="text-center mb-5">
          <div className={`text-[10px] tracking-[0.3em] uppercase font-mono mb-1 ${result.completed ? 'text-ok' : 'text-fog'}`}>
            {result.completed ? 'Objective Secured' : 'Mission Failed'}
          </div>
          <h2 className={`text-4xl font-black italic ${result.completed ? 'text-ok' : 'text-danger'}`}>
            {result.completed ? 'MISSION COMPLETE' : 'SHOT DOWN'}
          </h2>
          <p className="text-fog/60 mt-1 text-sm">
            {result.completed ? 'Outstanding flying, pilot.' : 'The swarm prevailed. Scramble again.'}
          </p>
        </div>

        {result.best && (
          <div className="text-center mb-4">
            <span className="inline-block bg-amber-dim/15 border border-amber-dim/30 text-amber font-bold px-5 py-1.5 rounded text-xs tracking-[0.15em]">
              NEW HIGH SCORE
            </span>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid grid-cols-3 gap-2 mb-5">
          <StatCard label="Score" value={result.score.toLocaleString()} big />
          <StatCard label="Time" value={FORMAT.time(result.time)} />
          <StatCard label="Missiles" value={`${result.kills}`} />
          <StatCard label="Coins" value={`${result.coins}`} />
          <StatCard label="Chain" value={`x${result.maxChain}`} />
          <StatCard label="Mode Best" value={userData.bestPerMode[result.mode].toLocaleString()} />
        </div>

        {/* Achievement notifications */}
        {newAchievements.length > 0 && (
          <div className="mb-5 space-y-2">
            {newAchievements.map((name) => (
              <div key={name} className="panel rounded border-amber-dim/20 px-4 py-2 text-center">
                <span className="text-amber-dim text-xs font-bold">AWARD EARNED &mdash; {name}</span>
              </div>
            ))}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button onClick={onRetry} className="btn-primary w-full py-3 rounded text-sm">
            SCRAMBLE AGAIN
          </button>
          <div className="flex gap-2">
            <button onClick={onHangar} className="btn-action flex-1 py-2.5 rounded text-xs">
              HANGAR
            </button>
            <button onClick={onMenu} className="btn-ghost flex-1 py-2.5 rounded text-xs">
              MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

function StatCard({ label, value, big }: { label: string; value: string; big?: boolean }) {
  return (
    <div className="panel rounded p-3 text-center">
      <div className="text-[8px] uppercase tracking-widest text-fog/50 font-mono">{label}</div>
      <div className={`${big ? 'text-2xl' : 'text-base'} font-black font-mono mt-1 text-bone`}>{value}</div>
    </div>
  );
}
