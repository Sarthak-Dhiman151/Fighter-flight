import { AIRCRAFT, SKINS, UPGRADES } from '../game/constants';
import { upgradeCost } from '../game/storage';
import { UserData } from '../game/types';
import { AircraftIcon } from './AircraftIcon';

interface Props {
  userData: UserData;
  onSelectAircraft: (id: string) => void;
  onUnlockAircraft: (id: string) => void;
  onSelectSkin: (id: string) => void;
  onUnlockSkin: (id: string) => void;
  onUpgrade: (id: string) => void;
  onBack: () => void;
}

function StatBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] w-14 text-fog/70 uppercase tracking-wide font-mono">{label}</span>
      <div className="flex-1 h-1.5 stat-bar-bg rounded overflow-hidden">
        <div className="h-full rounded-sm" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

export const HangarScreen: React.FC<Props> = ({ userData, onSelectAircraft, onUnlockAircraft, onSelectSkin, onUnlockSkin, onUpgrade, onBack }) => {
  const selected = AIRCRAFT.find((a) => a.id === userData.selectedAircraft)!;

  return (
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <div className="safe-header flex items-center justify-between border-b border-steel-blue/10 bg-void-light/80">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-ghost px-4 py-1.5 rounded text-xs">
            BACK
          </button>
          <h1 className="text-lg font-bold tracking-wider text-bone uppercase">Hangar</h1>
        </div>
        <span className="badge badge-amber">&#x20b9; {userData.coins.toLocaleString()}</span>
      </div>

      <div className="safe-body flex-1 overflow-y-auto pt-4 md:pt-5">
        <div className="grid lg:grid-cols-2 gap-5 max-w-6xl mx-auto">
          {/* Left: aircraft */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1 h-3 bg-amber-dim rounded-sm" />
              <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Aircraft</h2>
            </div>

            {AIRCRAFT.map((a) => {
              const unlocked = userData.unlockedAircraft.includes(a.id);
              const isSel = a.id === userData.selectedAircraft;
              return (
                <div
                  key={a.id}
                  className={`rounded-lg border p-3 transition-all ${isSel ? 'panel border-ice/25' : 'panel panel-hover'}`}
                >
                  <div className="flex items-start gap-3">
                    <div className="pt-1">
                      <AircraftIcon body={a.baseColor} accent={a.accentColor} size={76} mirrored />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-bone">{a.name}</span>
                        <span className="text-[9px] text-fog font-mono">{a.tag}</span>
                      </div>
                      <div className="text-[11px] text-fog mt-0.5">{a.role}</div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1 mt-2">
                        <StatBar label="SPD" value={a.maxSpeed} max={430} color="var(--color-ice)" />
                        <StatBar label="AGL" value={a.turnRate} max={3.6} color="#3a9050" />
                        <StatBar label="BST" value={a.boostPower} max={1.8} color="var(--color-amber-dim)" />
                        <StatBar label="HUL" value={a.armor} max={4} color="#b04040" />
                      </div>
                      <div className="mt-1.5 text-[10px] text-ice/70">
                        {a.abilityName} <span className="text-fog/70">&mdash; {a.abilityDesc}</span>
                      </div>
                    </div>
                    <div className="flex-shrink-0 mt-1">
                      {unlocked ? (
                        <button
                          onClick={() => onSelectAircraft(a.id)}
                          disabled={isSel}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded transition-all ${
                            isSel ? 'bg-ice/20 text-ice cursor-default' : 'btn-action text-[10px] px-3 py-1.5 rounded'
                          }`}
                        >
                          {isSel ? 'READY' : 'SELECT'}
                        </button>
                      ) : (
                        <button
                          onClick={() => onUnlockAircraft(a.id)}
                          disabled={userData.coins < a.cost}
                          className={`text-[10px] font-bold px-3 py-1.5 rounded transition-all ${
                            userData.coins >= a.cost ? 'btn-primary text-[10px] px-3 py-1.5 rounded' : 'text-fog/40 cursor-not-allowed'
                          }`}
                        >
                          &#x20b9; {a.cost}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Paint schemes */}
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-3 bg-amber-dim rounded-sm" />
                <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Paint Schemes</h2>
              </div>
              <div className="flex gap-2 flex-wrap">
                {SKINS.map((s) => {
                  const unlocked = userData.unlockedSkins.includes(s.id);
                  const isSel = s.id === userData.selectedSkin;
                  return (
                    <button
                      key={s.id}
                      onClick={() => (unlocked ? onSelectSkin(s.id) : onUnlockSkin(s.id))}
                      className={`w-20 rounded-md border p-2 text-center transition-all ${
                        isSel ? 'border-ice/30 bg-void-light' : 'panel panel-hover'
                      }`}
                    >
                      {s.id !== 'default' ? (
                        <div className="h-6 w-full rounded-sm mb-1.5 border border-black/50" style={{ background: s.body }} />
                      ) : (
                        <div className="h-6 w-full rounded-sm mb-1.5 border border-black/50 bg-slate-dark flex items-center justify-center text-[8px] text-fog/60 font-mono">STD</div>
                      )}
                      <div className="text-[9px] font-bold text-bone leading-tight">{s.name}</div>
                      <div className="text-[8px] mt-0.5 font-mono text-fog/60">
                        {unlocked ? (isSel ? 'ACTIVE' : 'USE') : `${s.cost}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: upgrades */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-1 h-3 bg-amber-dim rounded-sm" />
              <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Engineering</h2>
            </div>

            {UPGRADES.map((u) => {
              const level = userData.upgrades[u.id] || 0;
              const maxed = level >= u.maxLevel;
              const cost = upgradeCost(u.id, level);
              const affordable = userData.coins >= cost;
              return (
                <div key={u.id} className="panel rounded-lg p-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-ash font-mono w-8 text-center">{u.icon}</span>
                      <div>
                        <div className="font-bold text-sm text-bone">{u.name}</div>
                        <div className="text-[10px] text-fog">{u.desc}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <div className="flex gap-0.5">
                        {Array.from({ length: u.maxLevel }).map((_, i) => (
                          <span key={i} className={`w-1.5 h-1.5 rounded-full ${i < level ? 'bg-ok' : 'bg-slate-dark'}`} />
                        ))}
                      </div>
                      {maxed ? (
                        <span className="text-[10px] font-bold text-ok font-mono">MAX</span>
                      ) : (
                        <button
                          onClick={() => onUpgrade(u.id)}
                          disabled={!affordable}
                          className={`text-[10px] font-bold px-2.5 py-1 rounded transition-all ${
                            affordable ? 'btn-primary text-[10px] px-2.5 py-1 rounded' : 'text-fog/40 cursor-not-allowed'
                          }`}
                        >
                          &#x20b9; {cost}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Selected aircraft detail */}
            <div className="mt-2 panel rounded-lg border-ice/10 p-4">
              <div className="flex items-center gap-3">
                <AircraftIcon body={selected.baseColor} accent={selected.accentColor} size={84} mirrored />
                <div>
                  <div className="text-base font-bold text-bone">{selected.name} <span className="text-xs text-fog font-mono font-normal">{selected.tag}</span></div>
                  <div className="text-[11px] text-fog">{selected.desc}</div>
                  <div className="mt-1 text-[11px] text-ice/80">{selected.abilityName}</div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-fog font-mono">
                <div>Speed <span className="text-ice">{selected.maxSpeed}</span></div>
                <div>Agility <span className="text-ok">{selected.turnRate.toFixed(1)}</span></div>
                <div>Boost <span className="text-amber-dim">{selected.boostPower.toFixed(2)}x</span></div>
                <div>Hull <span className="text-danger">{'O'.repeat(selected.armor)}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
