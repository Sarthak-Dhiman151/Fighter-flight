import { audio } from '../game/audio';
import { haptics } from '../game/platform';
import { TouchControlMode, UserData } from '../game/types';

interface Props {
  userData: UserData;
  onUpdate: (d: UserData) => void;
  onReset: () => void;
  onBack: () => void;
}

const TOUCH_MODES: { id: TouchControlMode; label: string; desc: string }[] = [
  { id: 'joystick', label: 'Joystick', desc: 'Floating virtual thumbstick on the left side.' },
  { id: 'split', label: 'Bank Buttons', desc: 'Dedicated left / right banking buttons.' },
  { id: 'follow', label: 'Touch Follow', desc: 'Jet banks smoothly toward your touch position.' },
];

export const SettingsScreen: React.FC<Props> = ({ userData, onUpdate, onReset, onBack }) => {
  const set = (patch: Partial<UserData['settings']>) => {
    const next = { ...userData, settings: { ...userData.settings, ...patch } };
    haptics.enabled = next.settings.haptics;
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

  const activeTouch = userData.settings.touchControl || 'joystick';
  const activeTouchDesc = TOUCH_MODES.find((m) => m.id === activeTouch)?.desc || '';

  return (
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <div className="safe-header flex items-center justify-between border-b border-steel-blue/10 bg-void-light/80">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="btn-ghost px-4 py-1.5 rounded text-xs">BACK</button>
          <h1 className="text-lg font-bold tracking-wider text-bone uppercase">Config</h1>
        </div>
        <div className="w-10" />
      </div>

      <div className="safe-body flex-1 overflow-y-auto pt-5">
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
              onClick={() => { audio.unlock(); audio.uiClick(); haptics.ui(); }}
              className="text-[10px] text-ice/60 hover:text-ice underline transition-colors"
            >
              Test sound
            </button>
          </div>

          {/* Touch & Haptics */}
          <div className="panel rounded-lg p-4 space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1 h-3 bg-amber-dim rounded-sm" />
                <h2 className="text-[10px] font-bold text-fog uppercase tracking-[0.2em] font-mono">Flight Controls (Touch)</h2>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {TOUCH_MODES.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => { set({ touchControl: m.id }); audio.uiClick(); haptics.ui(); }}
                    className={`px-2 py-2 rounded text-xs font-bold transition-all ${
                      activeTouch === m.id
                        ? 'bg-ice/20 text-ice border border-ice/30'
                        : 'bg-slate-dark text-fog border border-steel-blue/10 hover:bg-void-light'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-fog/50 mt-2">{activeTouchDesc}</p>
            </div>

            <div className="section-line" />

            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-bone">Tactile Haptics</div>
                <div className="text-[10px] text-fog/50">Vibration feedback on hits, flares &amp; chains.</div>
              </div>
              <button
                onClick={() => {
                  const next = !userData.settings.haptics;
                  set({ haptics: next });
                  audio.uiClick();
                  if (next) haptics.ui();
                }}
                className={`px-4 py-1.5 rounded text-xs font-bold transition-all ${
                  userData.settings.haptics
                    ? 'bg-ok/20 text-green-400 border border-ok/40'
                    : 'bg-slate-dark text-fog border border-steel-blue/10'
                }`}
              >
                {userData.settings.haptics ? 'ON' : 'OFF'}
              </button>
            </div>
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
                  onClick={() => { set({ quality: q }); audio.uiClick(); haptics.ui(); }}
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
