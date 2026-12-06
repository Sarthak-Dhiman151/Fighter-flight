import { audio } from '../game/audio';
import { UserData } from '../game/types';

interface Props {
  userData: UserData;
  onUpdate: (d: UserData) => void;
  onReset: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<Props> = ({ userData, onUpdate, onReset, onBack }) => {
  const set = (patch: Partial<UserData['settings']>) => {
    const next = { ...userData, settings: { ...userData.settings, ...patch } };
    onUpdate(next);
    audio.setVolumes(next.settings.sfxVolume, next.settings.musicVolume);
  };

  const Slider = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <div className="mb-4">
      <div className="flex justify-between text-[11px] mb-1">
        <span className="text-fog">{label}</span>
        <span className="text-fog/50 font-mono">{Math.round(value * 100)}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full"
      />
    </div>
  );

  return (
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-steel-blue/10 bg-void-light/80">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-ghost px-4 py-1.5 rounded text-xs">BACK</button>
          <h1 className="text-lg font-bold tracking-wider text-bone uppercase">Config</h1>
        </div>
        <div className="w-10" />
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        <div className="max-w-md mx-auto space-y-5">
          {/* Audio */}
          <div className="panel rounded-lg p-4 space-y-1">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-3 bg-amber-dim rounded-sm" />
              <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Audio</h2>
            </div>
            <Slider label="Sound Effects" value={userData.settings.sfxVolume} onChange={(v) => set({ sfxVolume: v })} />
            <Slider label="Music" value={userData.settings.musicVolume} onChange={(v) => set({ musicVolume: v })} />
            <button
              onClick={() => { audio.unlock(); audio.uiClick(); }}
              className="text-[10px] text-ice/60 hover:text-ice underline transition-colors"
            >
              Test sound
            </button>
          </div>

          {/* Performance */}
          <div className="panel rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-1 h-3 bg-amber-dim rounded-sm" />
              <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Performance</h2>
            </div>
            <div className="flex gap-2">
              {(['high', 'low'] as const).map((q) => (
                <button
                  key={q}
                  onClick={() => set({ quality: q })}
                  className={`px-4 py-2 rounded text-xs font-bold transition-all ${
                    userData.settings.quality === q ? 'bg-ice/20 text-ice border border-ice/20' : 'bg-slate-dark text-fog border border-steel-blue/10 hover:bg-void-light'
                  }`}
                >
                  {q === 'high' ? 'High' : 'Low'}
                </button>
              ))}
            </div>
            <p className="text-[10px] text-fog/50 mt-2">Low mode limits particles and rain for weaker devices.</p>
          </div>

          {/* Danger */}
          <div className="panel rounded-lg p-4 border-danger/15">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-1 h-3 bg-danger rounded-sm" />
              <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Danger Zone</h2>
            </div>
            <p className="text-[10px] text-fog/60 mb-3">Erases all progress: coins, unlocks, upgrades and records.</p>
            <button
              onClick={() => { if (confirm('Reset ALL progress? This cannot be undone.')) onReset(); }}
              className="btn-danger text-xs px-4 py-2 rounded"
            >
              RESET SAVE DATA
            </button>
          </div>

          <div className="text-[9px] text-fog/30 leading-relaxed">
            <span className="text-fog/50 font-bold">AKASH RAKSHAK</span> &mdash; fan-made arcade game.
            <br />
            An original homage to the mobile missile-dodge genre, themed around Indian Air Force fighters.
            All aircraft are original fictional designs with no copyrighted assets, code, or branding.
          </div>
        </div>
      </div>
    </div>
  );
};
