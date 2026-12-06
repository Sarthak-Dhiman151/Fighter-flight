import React, { useState } from 'react';
import { ArrowLeft, Check } from 'lucide-react';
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
    label: 'Left stick',
    desc: 'Flight stick on left; Boost, Flare, Special & Brake on right.',
  },
  {
    id: 'right',
    label: 'Right stick',
    desc: 'Flight stick on right; Boost, Flare, Special & Brake on left.',
  },
];

function CockpitDiagram({ side, active }: { side: JoystickSide; active: boolean }) {
  const stickX = side === 'left' ? 28 : 132;
  const btnPrimaryX = side === 'left' ? 132 : 28;
  const btnArcX = side === 'left' ? 112 : 48;
  const ink = active ? '#08080a' : '#f2efe9';
  const sub = active ? '#08080a' : '#7d7a73';
  return (
    <svg
      viewBox="0 0 160 44"
      aria-hidden="true"
      className={`w-full h-11 border ${
        active ? 'border-[#08080a]/30 bg-[#e5e2dc]' : 'border-[#2e2e38] bg-[#08080a]'
      }`}
    >
      <circle cx={stickX} cy="22" r="12" fill="none" stroke={ink} strokeWidth="2" />
      <rect x={stickX - 3} y="19" width="6" height="6" fill="#ff4d00" />

      <rect x={btnPrimaryX - 7} y="16" width="14" height="14" fill="none" stroke={ink} strokeWidth="2" />
      <rect x={btnArcX - 5} y="20" width="10" height="10" fill="none" stroke={sub} strokeWidth="1.5" />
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
      <div className="flex justify-between text-xs font-mono">
        <label htmlFor={id} className="text-ash">
          {label}
        </label>
        <span className="text-bone font-bold">{Math.round(value * 100)}%</span>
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
    <div className="w-full h-full brutal-bg flex flex-col">
      {/* Header */}
      <header className="safe-header bar-material flex items-center justify-between border-b-2 border-[#2e2e38]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="btn-ghost min-h-[44px] px-3.5 py-2 text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h1 className="font-display text-xl font-bold text-bone leading-none">
            Settings
          </h1>
        </div>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-5">
        <div className="max-w-lg mx-auto space-y-5">
          {/* Audio */}
          <section aria-labelledby="audio-heading" className="panel p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-[#2e2e38] pb-2.5">
              <h2 id="audio-heading" className="font-display text-base font-bold text-bone">
                Audio
              </h2>
              <button
                type="button"
                onClick={() => {
                  audio.unlock();
                  audio.uiClick();
                  haptics.ui();
                }}
                className="btn-ghost min-h-[38px] text-xs px-3 py-1"
              >
                Test tone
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
              label="Music"
              value={userData.settings.musicVolume}
              onChange={(v) => set({ musicVolume: v })}
            />
          </section>

          {/* Touch Cockpit & Haptics */}
          <section aria-labelledby="cockpit-heading" className="panel p-4 space-y-4">
            <h2 id="cockpit-heading" className="font-display text-base font-bold text-bone border-b border-[#2e2e38] pb-2.5">
              Touch cockpit
            </h2>

            <div
              role="radiogroup"
              aria-labelledby="cockpit-heading"
              className="grid grid-cols-2 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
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
                    className={`min-h-[44px] p-3 text-left cursor-pointer space-y-2 transition-colors ${
                      isActive
                        ? 'bg-[#f2efe9] text-[#08080a]'
                        : 'bg-[#0e0e12] text-bone hover:bg-[#16161d]'
                    }`}
                  >
                    <CockpitDiagram side={layout.id} active={isActive} />
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold">{layout.label}</span>
                      {isActive && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-fog">{activeSideDesc}</p>

            <div className="flex items-center justify-between gap-4 pt-3 border-t border-[#2e2e38]">
              <div>
                <div className="font-display text-sm font-bold text-bone">Haptic vibration</div>
                <div className="text-xs text-fog">Feedback on hits, flares, and chains</div>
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
                className={`min-h-[44px] min-w-[72px] px-4 py-2 font-mono text-xs font-bold cursor-pointer ${
                  userData.settings.haptics
                    ? 'bg-[#f2efe9] text-[#08080a] border-2 border-[#f2efe9]'
                    : 'btn-ghost'
                }`}
              >
                {userData.settings.haptics ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* Graphics Quality */}
          <section aria-labelledby="quality-heading" className="panel p-4 space-y-3">
            <h2 id="quality-heading" className="font-display text-base font-bold text-bone border-b border-[#2e2e38] pb-2.5">
              Graphics
            </h2>

            <div
              role="radiogroup"
              aria-labelledby="quality-heading"
              className="grid grid-cols-2 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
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
                    className={`min-h-[44px] py-2.5 px-4 font-display text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[#f2efe9] text-[#08080a]'
                        : 'bg-[#0e0e12] text-ash hover:bg-[#16161d]'
                    }`}
                  >
                    {isActive && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    <span>{q === 'high' ? 'High' : 'Low'}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Save Data */}
          <section aria-labelledby="save-heading" className="panel p-4 border-red-500/60 space-y-3">
            <h2 id="save-heading" className="font-display text-base font-bold text-red-300">
              Save data
            </h2>
            <p className="text-xs text-ash">
              Erases coins, unlocked fighters, liveries, upgrades, and records permanently.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="btn-danger min-h-[44px] text-xs px-4 py-2"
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
                  className="btn-danger min-h-[44px] text-xs px-4 py-2"
                >
                  Erase all progress
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="btn-ghost min-h-[44px] text-xs px-4 py-2"
                >
                  Keep data
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
