import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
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
    label: 'Left stick · Right buttons',
    desc: 'Flight stick on the left; Boost, Flare, Special & Brake arc on the right.',
  },
  {
    id: 'right',
    label: 'Right stick · Left buttons',
    desc: 'Mirrored cockpit: flight stick on the right; action buttons on the left.',
  },
];

function CockpitDiagram({ side }: { side: JoystickSide }) {
  const stickX = side === 'left' ? 28 : 132;
  const btnPrimaryX = side === 'left' ? 134 : 26;
  const btnArcX = side === 'left' ? 114 : 46;
  return (
    <svg
      viewBox="0 0 160 48"
      aria-hidden="true"
      className="w-full h-12 rounded-lg bg-void-light border border-white/10"
    >
      {/* Flight stick ring + knob */}
      <circle cx={stickX} cy="26" r="13" fill="none" stroke="#38bdf8" strokeWidth="1.6" />
      <circle cx={stickX} cy="26" r="4.5" fill="#7dd3fc" />

      {/* Action cluster */}
      <circle cx={btnPrimaryX} cy="28" r="8" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="1.4" />
      <circle cx={btnArcX} cy="30" r="5.5" fill="#3b2610" stroke="#f59e0b" strokeWidth="1.3" />
      <circle cx={btnArcX + (side === 'left' ? 5 : -5)} cy="16" r="5" fill="#143326" stroke="#22c55e" strokeWidth="1.2" />
    </svg>
  );
}

function SliderField({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between text-xs">
        <label htmlFor={id} className="text-ash font-medium">
          {label}
        </label>
        <span className="text-sky-300 font-mono font-bold">{Math.round(value * 100)}%</span>
      </div>
      <input
        id={id}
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
    <div className="w-full h-full bg-void flex flex-col">
      {/* Header */}
      <header className="safe-header bar-material flex items-center justify-between border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost min-h-[44px] px-3.5 py-2 rounded-lg text-sm inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display text-xl font-bold text-bone leading-none">
            Settings
          </h1>
        </div>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4">
        <div className="max-w-lg mx-auto space-y-4">
          {/* Audio */}
          <section aria-labelledby="audio-heading" className="panel rounded-xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-300" />
                <h2 id="audio-heading" className="font-display text-base font-bold text-bone">
                  Audio
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.uiClick();
                  haptics.ui();
                }}
                className="btn-ghost min-h-[40px] text-xs px-3 py-1.5 rounded-lg"
              >
                Play test tone
              </button>
            </div>

            <SliderField
              id="sfx-volume"
              label="Sound effects"
              value={userData.settings.sfxVolume}
              onChange={(v) => set({ sfxVolume: v })}
            />
            <SliderField
              id="music-volume"
              label="Background music"
              value={userData.settings.musicVolume}
              onChange={(v) => set({ musicVolume: v })}
            />
          </section>

          {/* Cockpit Layout & Haptics */}
          <section aria-labelledby="cockpit-heading" className="panel rounded-xl p-4 sm:p-5 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-300" />
                <h2 id="cockpit-heading" className="font-display text-base font-bold text-bone">
                  Touch cockpit
                </h2>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="cockpit-heading"
                className="grid sm:grid-cols-2 gap-3"
              >
                {STICK_LAYOUTS.map((layout) => {
                  const isActive = activeSide === layout.id;
                  return (
                    <button
                      key={layout.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => {
                        set({ joystickSide: layout.id });
                        audio.uiClick();
                        haptics.ui();
                      }}
                      className={`min-h-[44px] p-3 rounded-xl text-left border cursor-pointer space-y-2 ${
                        isActive
                          ? 'bg-[#132036] border-sky-400'
                          : 'panel-subtle panel-hover'
                      }`}
                    >
                      <CockpitDiagram side={layout.id} />
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-display text-xs font-bold text-bone">
                          {layout.label}
                        </span>
                        {isActive && <Check className="w-3.5 h-3.5 text-sky-300 flex-shrink-0" />}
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
                <div className="font-display text-sm font-bold text-bone">Haptic vibration</div>
                <div className="text-xs text-fog">Feedback on hits, flares, and missile chains.</div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={userData.settings.haptics}
                onClick={() => {
                  const next = !userData.settings.haptics;
                  set({ haptics: next });
                  audio.uiClick();
                  if (next) haptics.ui();
                }}
                className={`min-h-[44px] px-4 py-2 rounded-lg font-display text-xs font-bold cursor-pointer ${
                  userData.settings.haptics
                    ? 'badge badge-ok text-xs px-4 py-2'
                    : 'btn-ghost'
                }`}
              >
                {userData.settings.haptics ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* Visual Quality */}
          <section aria-labelledby="quality-heading" className="panel rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Gauge className="w-4 h-4 text-emerald-300" />
              <h2 id="quality-heading" className="font-display text-base font-bold text-bone">
                Graphics quality
              </h2>
            </div>

            <div
              role="radiogroup"
              aria-labelledby="quality-heading"
              className="grid grid-cols-2 gap-2.5"
            >
              {(['high', 'low'] as const).map((q) => {
                const isActive = userData.settings.quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    onClick={() => {
                      set({ quality: q });
                      audio.uiClick();
                      haptics.ui();
                    }}
                    className={`min-h-[44px] py-2.5 px-4 rounded-xl font-display text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'bg-[#132036] text-sky-200 border border-sky-400'
                        : 'panel-subtle panel-hover text-ash'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5 text-sky-300" />}
                    <span>{q === 'high' ? 'High' : 'Battery saver'}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-xs text-fog">
              Battery saver lowers particle density and rain effects on older phones.
            </p>
          </section>

          {/* Save Data */}
          <section aria-labelledby="save-heading" className="panel rounded-xl p-4 sm:p-5 border-red-500/30 space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <h2 id="save-heading" className="font-display text-base font-bold text-red-200">
                Save data
              </h2>
            </div>
            <p className="text-xs text-ash">
              Erases coins, unlocked fighters, liveries, upgrades, and career records permanently.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-danger min-h-[44px] text-xs px-4 py-2.5 rounded-lg"
              >
                Reset save data
              </button>
            ) : (
              <div className="flex items-center gap-2.5 flex-wrap pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmReset(false);
                    onReset();
                  }}
                  className="btn-danger min-h-[44px] text-xs px-4 py-2.5 rounded-lg"
                >
                  Erase all progress
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-ghost min-h-[44px] text-xs px-4 py-2.5 rounded-lg"
                >
                  Keep data
                </button>
              </div>
            )}
          </section>

          <footer className="text-xs text-fog leading-relaxed text-center pb-2">
            <strong className="font-display text-ash">Akash Rakshak</strong> &mdash; Original arcade missile-evasion flight game inspired by Indian Air Force squadrons.
          </footer>
        </div>
      </div>
    </div>
  );
};
