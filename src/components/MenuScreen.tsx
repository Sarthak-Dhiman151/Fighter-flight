import React, { useEffect, useMemo, useRef } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  Infinity as InfinityIcon,
  Keyboard,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Timer,
  Trophy,
  Wrench,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, AIRCRAFT, AIRCRAFT_MAP, FORMAT, SKIN_MAP, SKINS, UPGRADES } from '../game/constants';
import { upgradeCost } from '../game/storage';
import { GameMode, UserData } from '../game/types';
import { audio } from '../game/audio';
import { haptics } from '../game/platform';
import { AircraftIcon } from './AircraftIcon';

interface Props {
  userData: UserData;
  mode: GameMode;
  onModeChange: (m: GameMode) => void;
  onSelectAircraft: (id: string) => void;
  onPlay: () => void;
  onHangar: () => void;
  onAchievements: () => void;
  onSettings: () => void;
}

interface ModeMeta {
  id: GameMode;
  name: string;
  desc: string;
  rule: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const MODES: ModeMeta[] = [
  {
    id: 'ENDLESS',
    name: 'Endless',
    desc: 'Outlast escalating missile waves for as long as you can.',
    rule: 'Standard payout',
    Icon: InfinityIcon,
  },
  {
    id: 'TIME',
    name: 'Time Attack',
    desc: 'Hold the sky through a 60-second intercept sprint.',
    rule: '60s target',
    Icon: Timer,
  },
  {
    id: 'HARDCORE',
    name: 'Hardcore',
    desc: 'Faster homing missiles with double coin rewards.',
    rule: '2× coins',
    Icon: Flame,
  },
  {
    id: 'TRAINING',
    name: 'Training',
    desc: 'Invincible flight deck to practice turns and chain blasts.',
    rule: 'No damage',
    Icon: ShieldCheck,
  },
];

function countAffordableHangarItems(userData: UserData): number {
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

function StatRow({
  label,
  valueText,
  pct,
  color,
}: {
  label: string;
  valueText: string;
  pct: number;
  color: string;
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-fog">{label}</span>
        <span className="font-mono font-bold text-bone">{valueText}</span>
      </div>
      <div className="h-1.5 rounded-full stat-bar-bg overflow-hidden">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.min(100, Math.max(8, pct))}%`, background: color }}
        />
      </div>
    </div>
  );
}

export const MenuScreen: React.FC<Props> = ({
  userData,
  mode,
  onModeChange,
  onSelectAircraft,
  onPlay,
  onHangar,
  onAchievements,
  onSettings,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const def = AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas;
  const activeSkin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;
  const activeModeMeta = MODES.find((m) => m.id === mode) || MODES[0];

  const unlockedList = useMemo(
    () => AIRCRAFT.filter((a) => userData.unlockedAircraft.includes(a.id)),
    [userData.unlockedAircraft]
  );

  const affordableCount = useMemo(() => countAffordableHangarItems(userData), [userData]);

  // Exact effective stats matching Player constructor in src/game/engine/player.ts
  const engineLvl = userData.upgrades.engine || 0;
  const agilityLvl = userData.upgrades.agility || 0;
  const armorLvl = userData.upgrades.armor || 0;
  const effSpeed = Math.round(
    def.maxSpeed * (1 + engineLvl * 0.08 + (def.abilityId === 'topend' ? 0.18 : 0))
  );
  const effTurn = def.turnRate * (1 + agilityLvl * 0.09);
  const effArmor = def.armor + armorLvl;

  const openBriefing = () => {
    audio.uiClick();
    haptics.ui();
    dialogRef.current?.showModal();
  };

  const closeBriefing = () => {
    audio.uiClick();
    dialogRef.current?.close();
  };

  const cycleAircraft = (dir: -1 | 1) => {
    if (unlockedList.length <= 1) return;
    const idx = unlockedList.findIndex((a) => a.id === def.id);
    const nextIdx = (idx + dir + unlockedList.length) % unlockedList.length;
    audio.uiClick();
    onSelectAircraft(unlockedList[nextIdx].id);
  };

  // Keyboard quick-launch (Enter) when no dialog or button holds focus
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (dialogRef.current?.open) return;
      if (
        e.target instanceof HTMLButtonElement ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLAnchorElement
      ) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay]);

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col bg-void">
      {/* Tactical chart artwork backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-cover bg-center pointer-events-none opacity-45"
        style={{
          backgroundImage: `url('${import.meta.env.BASE_URL}images/menu-hero.jpg')`,
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 9, 17, 0.82) 0%, rgba(6, 9, 17, 0.72) 45%, rgba(6, 9, 17, 0.96) 100%)',
        }}
      />

      <div className="safe-screen relative z-10 h-full w-full overflow-y-auto">
        <div className="min-h-full w-full max-w-5xl mx-auto flex flex-col justify-between gap-4 py-1">
          {/* 1. Header: Brand Identity + Real Career Telemetry + Utility Controls */}
          <header className="flex items-center justify-between gap-3 flex-wrap border-b border-white/10 pb-3">
            <div className="flex items-center gap-3">
              {/* Signature IAF Tricolour Fin-Flash */}
              <span
                aria-hidden="true"
                className="inline-flex h-8 w-2 rounded-sm overflow-hidden flex-col flex-shrink-0"
              >
                <span className="flex-1 bg-[#FF9933]" />
                <span className="flex-1 bg-white" />
                <span className="flex-1 bg-[#138808]" />
              </span>
              <div>
                <h1 className="font-hero text-2xl sm:text-3xl font-black italic leading-none text-bone">
                  AKASH <span className="text-sky-300">RAKSHAK</span>
                </h1>
                <p className="text-xs text-ash mt-1">
                  Indian Air Force arcade missile evasion
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 ml-auto">
              <div className="panel-subtle rounded-lg px-3 py-2 flex items-center gap-3 text-xs font-mono">
                <span className="text-amber-300 font-bold" title="War chest coins">
                  &#x20b9; {userData.coins.toLocaleString()}
                </span>
                <span className="text-white/20" aria-hidden="true">|</span>
                <span className="text-ash">
                  Best <strong className="text-bone">{userData.bestScore.toLocaleString()}</strong>
                </span>
                <span className="hidden sm:inline text-fog">
                  ({FORMAT.time(userData.bestTime)})
                </span>
              </div>

              <button
                type="button"
                onClick={openBriefing}
                className="icon-btn px-3 gap-1.5"
                aria-label="Flight controls and tactics"
              >
                <HelpCircle className="w-4 h-4 text-sky-300" />
                <span className="hidden sm:inline text-xs">Controls</span>
              </button>

              <button
                type="button"
                onClick={onSettings}
                className="icon-btn"
                aria-label="Settings"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* 2. Core Workspace: Active Fighter Bay + Mission Mode Picker */}
          <main className="grid lg:grid-cols-12 gap-4 items-stretch my-auto">
            {/* Active Fighter Bay */}
            <section
              aria-label="Equipped fighter"
              className="lg:col-span-5 panel rounded-xl p-4 flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-bone leading-tight">
                    {def.name}
                  </h2>
                  <p className="text-xs text-fog mt-0.5">
                    {def.tag} &middot; {def.role} &middot; {activeSkin.name}
                  </p>
                </div>
                <span className="text-xs font-mono text-fog">
                  {unlockedList.length}/{AIRCRAFT.length} jets
                </span>
              </div>

              {/* Fighter Silhouette Stage */}
              <div className="rounded-lg bg-void-light border border-white/10 py-3 px-2 flex items-center justify-between">
                {unlockedList.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => cycleAircraft(-1)}
                    className="icon-btn"
                    aria-label="Previous unlocked fighter"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="w-11" aria-hidden="true" />
                )}

                <AircraftIcon
                  aircraftId={def.id}
                  skinId={userData.selectedSkin}
                  size={116}
                  animated
                />

                {unlockedList.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => cycleAircraft(1)}
                    className="icon-btn"
                    aria-label="Next unlocked fighter"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="w-11" aria-hidden="true" />
                )}
              </div>

              {/* Real Physics Readouts */}
              <div className="space-y-2.5">
                <StatRow
                  label="Top speed"
                  valueText={`${effSpeed}`}
                  pct={(effSpeed / 520) * 100}
                  color="#38bdf8"
                />
                <StatRow
                  label="Turn rate"
                  valueText={`${effTurn.toFixed(1)} rad/s`}
                  pct={(effTurn / 4.8) * 100}
                  color="#22c55e"
                />
                <StatRow
                  label="Hull armor"
                  valueText={`${effArmor} HP`}
                  pct={(effArmor / 8) * 100}
                  color="#f59e0b"
                />
              </div>

              <div className="pt-2 border-t border-white/10 text-xs text-ash leading-relaxed">
                <strong className="font-display text-sky-300">{def.abilityName}:</strong>{' '}
                {def.abilityDesc}
              </div>
            </section>

            {/* Mission Mode Picker */}
            <section
              aria-labelledby="mission-mode-heading"
              className="lg:col-span-7 flex flex-col justify-between gap-3"
            >
              <div className="flex items-baseline justify-between px-0.5">
                <h2 id="mission-mode-heading" className="font-display text-base font-bold text-bone">
                  Mission mode
                </h2>
                <span className="text-xs text-fog">
                  Bait missiles into each other for chain-blast combos
                </span>
              </div>

              <div
                role="radiogroup"
                aria-labelledby="mission-mode-heading"
                className="grid sm:grid-cols-2 gap-3 flex-1"
              >
                {MODES.map((m) => {
                  const active = mode === m.id;
                  const Icon = m.Icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onModeChange(m.id)}
                      className={`rounded-xl p-4 text-left border flex flex-col justify-between gap-3 cursor-pointer ${
                        active
                          ? 'bg-[#132036] border-sky-400'
                          : 'panel-subtle panel-hover'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 font-display text-base font-bold text-bone">
                            <Icon className={`w-4 h-4 ${active ? 'text-sky-300' : 'text-fog'}`} />
                            <span>{m.name}</span>
                          </span>

                          {active ? (
                            <span className="badge badge-ice">
                              <Check className="w-3 h-3" />
                              <span>Selected</span>
                            </span>
                          ) : (
                            <span className="text-xs font-mono text-fog">{m.rule}</span>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-ash leading-snug">{m.desc}</p>
                      </div>

                      <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-mono">
                        <span className="text-fog">{active ? m.rule : 'Mode best'}</span>
                        <span className={active ? 'text-sky-300 font-bold' : 'text-bone'}>
                          {active
                            ? `Best ${userData.bestPerMode[m.id].toLocaleString()}`
                            : userData.bestPerMode[m.id].toLocaleString()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </main>

          {/* 3. Primary Launch Action + Single-Purpose Peer Destinations */}
          <footer className="grid sm:grid-cols-12 gap-2.5 pt-1">
            <button
              type="button"
              onClick={onPlay}
              className="sm:col-span-6 btn-launch min-h-[52px] px-5 py-3.5 rounded-xl flex items-center justify-center gap-2.5 text-base sm:text-lg"
            >
              <Play className="w-5 h-5 fill-current flex-shrink-0" />
              <span>
                Launch {activeModeMeta.name} &mdash; {def.name}
              </span>
            </button>

            <button
              type="button"
              onClick={onHangar}
              className="sm:col-span-3 btn-action min-h-[52px] px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <Wrench className="w-4 h-4 flex-shrink-0" />
              <span>Hangar</span>
              {affordableCount > 0 && (
                <span className="badge badge-amber">+{affordableCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={onAchievements}
              className="sm:col-span-3 btn-ghost min-h-[52px] px-4 py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
            >
              <Trophy className="w-4 h-4 text-amber-300 flex-shrink-0" />
              <span>Medals</span>
              <span className="font-mono text-xs text-fog">
                {userData.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </button>
          </footer>
        </div>
      </div>

      {/* Native Accessible Flight Guide Dialog */}
      <dialog
        ref={dialogRef}
        className="flight-dialog"
        aria-labelledby="briefing-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeBriefing();
        }}
      >
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
            <div>
              <h2 id="briefing-title" className="font-display text-lg font-bold text-bone">
                Flight controls &amp; tactics
              </h2>
              <p className="text-xs text-fog mt-0.5">
                How to evade missiles and trigger chain-blast combos
              </p>
            </div>
            <button
              type="button"
              onClick={closeBriefing}
              className="icon-btn"
              aria-label="Close flight guide"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="panel-subtle rounded-lg p-3.5 text-xs sm:text-sm text-ash leading-relaxed">
            <strong className="font-display text-amber-300">Bait mid-air collisions:</strong>{' '}
            Cut across incoming missiles at the last moment so they collide with each other. Missile-to-missile blasts detonate nearby rockets in a chain reaction for bonus score and coins without damaging your aircraft.
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="panel-subtle rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-bone">
                <Smartphone className="w-4 h-4 text-sky-300" />
                <span>Touch cockpit</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ash">
                <li><strong className="text-bone">Flight stick:</strong> Drag in any direction to steer.</li>
                <li><strong className="text-bone">Boost / Brake:</strong> Hold Boost to sprint or Brake for tight turns.</li>
                <li><strong className="text-bone">Flare / Special:</strong> Tap to decoy missiles or trigger your jet&apos;s ability.</li>
              </ul>
            </div>

            <div className="panel-subtle rounded-lg p-3.5 space-y-2">
              <div className="flex items-center gap-2 font-display text-sm font-bold text-bone">
                <Keyboard className="w-4 h-4 text-amber-300" />
                <span>Keyboard</span>
              </div>
              <ul className="space-y-1.5 text-xs text-ash font-mono">
                <li><strong className="text-bone">A / D</strong> or <strong className="text-bone">&larr; / &rarr;</strong> &mdash; Steer</li>
                <li><strong className="text-bone">Space / W</strong> &mdash; Afterburner</li>
                <li><strong className="text-bone">S / &darr;</strong> &mdash; Airbrake</li>
                <li><strong className="text-bone">F / X</strong> &mdash; Flares</li>
                <li><strong className="text-bone">E</strong> &mdash; Special ability</li>
              </ul>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-fog">
              Left/Right stick hand layout can be mirrored in Settings.
            </span>
            <button
              type="button"
              onClick={closeBriefing}
              className="btn-primary min-h-[44px] px-5 py-2 rounded-lg text-sm"
            >
              Close guide
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
};
