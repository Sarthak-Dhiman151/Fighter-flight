import { ACHIEVEMENTS } from '../game/constants';
import { UserData } from '../game/types';

interface Props {
  userData: UserData;
  onBack: () => void;
}

export const AchievementsScreen: React.FC<Props> = ({ userData, onBack }) => {
  const unlocked = new Set(userData.unlockedAchievements);
  return (
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <div className="safe-header flex items-center justify-between border-b border-steel-blue/10 bg-void-light/80">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-ghost px-4 py-1.5 rounded text-xs">BACK</button>
          <h1 className="text-lg font-bold tracking-wider text-bone uppercase">Awards</h1>
        </div>
        <span className="text-xs font-mono text-fog">{unlocked.size} / {ACHIEVEMENTS.length}</span>
      </div>

      <div className="safe-body flex-1 overflow-y-auto pt-5">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 max-w-5xl mx-auto">
          {ACHIEVEMENTS.map((a) => {
            const isUnlocked = unlocked.has(a.id);
            return (
              <div
                key={a.id}
                className={`rounded-lg border p-4 transition-all ${
                  isUnlocked
                    ? 'panel border-amber-dim/20'
                    : 'panel border-steel-blue/8 opacity-60'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-md flex items-center justify-center font-bold text-lg ${
                    isUnlocked
                      ? 'bg-amber-dim/15 text-amber'
                      : 'bg-slate-dark text-fog/30'
                  }`}>
                    {a.icon}
                  </div>
                  <div className="flex-1">
                    <div className={`font-bold text-sm ${isUnlocked ? 'text-amber-dim' : 'text-fog/60'}`}>{a.name}</div>
                    <div className="text-[10px] text-fog mt-0.5">{a.desc}</div>
                    <div className="text-[9px] font-mono mt-2">
                      {isUnlocked ? (
                        <span className="text-ok">EARNED</span>
                      ) : (
                        <span className="text-fog/40">LOCKED</span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
