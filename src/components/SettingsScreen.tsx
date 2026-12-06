import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Gauge,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { audio } from '../game/audio';
import { haptics } from '../game/platform';
import { JoystickSide, UserData } from '../game/types';

interface Props {
  userData: UserData;
  onUpdate: (d: UserData) => void;
  onReset: () => void;
  onBack: () => void;
}

const STICK_LAYOUTS: { id: JoystickSide; label: string; desc: string }[] = [
  {
    id: 'left',
    label: 'Left Stick · Right Deck',
    desc: 'Fixed flight stick on the left; Boost, Flare, Special & Brake arc on the right.',
  },
  {
    id: 'right',
    label: 'Right Stick · Left Deck',
    desc: 'Mirrored cockpit: fixed flight stick on the right; action buttons on the left.',
  },
];

function LayoutPreview({ side, active }: { side: JoystickSide; active: boolean }) {
  const stickLeft = side === 'left';
  return (
    <div
      className={`w-full h-14 rounded-lg border flex items-end justify-between px-3 pb-2 relative overflow-hidden ${
        active ? 'bg-slate-950/90 border-sky-400/35' : 'bg-slate-950/60 border-white/8'
      }`}
    >
      {/* Left side */}
      {stickLeft ? (
        <div className="w-7 h-7 rounded-full border-2 border-sky-400/80 flex items-center justify-center">
          <div className="w-2.5 h-2.5 rounded-full bg-sky-300" />
        </div>
      ) : (
        <div className="flex items-end gap-1">
          <div className="w-4 h-4 rounded-full bg-amber-400/70" />
          <div className="w-5 h-5 rounded-full bg-sky-400/80" />
        </div>
      )}

      <span className="text-[9px] font-mono text-fog/60 self-center">HUD</span>

      {/* Right side */}
      {stickLeft ? (
        <div className="flex items-end gap-1">
          <div className="w-4 h-4 rounded-full bg-amber-400/70" />
          <div className="w-5 h-5 rounded-full bg-sky-400/80" />
        </div>
      ) : (
        <div className="w-7 h-7 rounded-full border-2 border-sky-400/80 flex items-center justify-center">
          <div className="w-2.5 h-2.5 rounded-full bg-sky-300" />
        </div>
      )}
    </div>
  );
}

function Slider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs">
        <span className="text-ash font-medium">{label}</span>
        <span className="text-sky-300 font-mono font-bold">{Math.round(value * 100)}%</span>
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
}

export const SettingsScreen: React.FC<Props> = ({ userData, onUpdate, onReset, onBack }) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const set = (patch: Partial<UserData['settings']>) => {
    const next = { ...userData, settings: { ...userData.settings, ...patch } };
    haptics.enabled = next.settings.haptics;
    onUpdate(next);
    audio.setVolumes(next.settings.sfxVolume, next.settings.musicVolume);
  };

  const activeSide = userData.settings.joystickSide || 'left';
  const activeSideDesc = STICK_LAYOUTS.find((l) => l.id === activeSide)?.desc || '';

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
              System Configuration
            </h1>
            <p className="text-[11px] text-fog hidden sm:block mt-0.5">
              Audio levels, mobile cockpit ergonomics, graphics, and save data
            </p>
          </div>
        </div>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Audio */}
          <section className="panel rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-400" />
                <h2 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                  Audio Mix
                </h2>
              </div>
              <button
                onClick={() => {
                  audio.unlock();
                  audio.uiClick();
                  haptics.ui();
                }}
                className="btn-ghost text-[11px] px-3 py-1 rounded-lg"
              >
                TEST TONE
              </button>
            </div>

            <Slider
              label="Sound Effects"
              value={userData.settings.sfxVolume}
              onChange={(v) => set({ sfxVolume: v })}
            />
            <Slider
              label="Background Music"
              value={userData.settings.musicVolume}
              onChange={(v) => set({ musicVolume: v })}
            />
          </section>

          {/* Cockpit Layout & Haptics */}
          <section className="panel rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                  Mobile Cockpit Layout
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {STICK_LAYOUTS.map((layout) => {
                  const isActive = activeSide === layout.id;
                  return (
                    <button
                      key={layout.id}
                      onClick={() => {
                        set({ joystickSide: layout.id });
                        audio.uiClick();
                        haptics.ui();
                      }}
                      className={`p-3 rounded-xl text-left border transition-all cursor-pointer space-y-2 ${
                        isActive
                          ? 'bg-sky-500/15 border-sky-400/55 shadow-[0_0_18px_-6px_rgba(56,189,248,0.4)]'
                          : 'panel-subtle panel-hover'
                      }`}
                    >
                      <LayoutPreview side={layout.id} active={isActive} />
                      <div className={`font-display text-xs font-bold ${isActive ? 'text-sky-200' : 'text-bone'}`}>
                        {layout.label}
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-fog">{activeSideDesc}</p>
            </div>

            <div className="section-line" />

            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="font-display text-sm font-bold text-bone">Tactile Haptics</div>
                <div className="text-xs text-fog">Vibration feedback on hits, flares &amp; missile chains.</div>
              </div>
              <button
                onClick={() => {
                  const next = !userData.settings.haptics;
                  set({ haptics: next });
                  audio.uiClick();
                  if (next) haptics.ui();
                }}
                className={`px-4 py-2 rounded-lg font-display text-xs font-bold transition-all cursor-pointer ${
                  userData.settings.haptics
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/45'
                    : 'btn-ghost'
                }`}
              >
                {userData.settings.haptics ? 'ENABLED' : 'OFF'}
              </button>
            </div>
          </section>

          {/* Graphics Quality */}
          <section className="panel rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                Visual Quality
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {(['high', 'low'] as const).map((q) => {
                const isActive = userData.settings.quality === q;
                return (
                  <button
                    key={q}
                    onClick={() => {
                      set({ quality: q });
                      audio.uiClick();
                      haptics.ui();
                    }}
                    className={`py-2.5 px-4 rounded-xl font-display text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      isActive
                        ? 'bg-sky-500/20 text-sky-200 border border-sky-400/50'
                        : 'panel-subtle panel-hover text-ash'
                    }`}
                  >
                    {q === 'high' ? 'High Fidelity' : 'Battery Saver'}
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-fog">
              Battery Saver reduces heavy smoke particles and weather effects on older devices.
            </p>
          </section>

          {/* Danger Zone */}
          <section className="panel rounded-2xl p-4 sm:p-5 border-red-500/25 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <h2 className="font-display text-xs font-bold text-red-300 uppercase tracking-[0.18em]">
                Danger Zone
              </h2>
            </div>
            <p className="text-xs text-ash/80">
              Permanently wipes coins, unlocked fighters, liveries, upgrades, and career records.
            </p>

            {!confirmReset ? (
              <button
                onClick={() => setConfirmReset(true)}
                className="btn-danger text-xs px-4 py-2.5 rounded-lg"
              >
                RESET SAVE DATA
              </button>
            ) : (
              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <button
                  onClick={() => {
                    setConfirmReset(false);
                    onReset();
                  }}
                  className="btn-danger text-xs px-4 py-2.5 rounded-lg"
                >
                  CONFIRM PERMANENT WIPE
                </button>
                <button
                  onClick={() => setConfirmReset(false)}
                  className="btn-ghost text-xs px-4 py-2.5 rounded-lg"
                >
                  CANCEL
                </button>
              </div>
            )}
          </section>

          <footer className="text-[11px] text-fog/65 leading-relaxed text-center pb-2">
            <span className="font-display font-bold text-ash">AKASH RAKSHAK</span> &mdash; Original arcade missile-evasion flight game inspired by Indian Air Force squadrons.
          </footer>
        </div>
      </div>
    </div>
  );
};
