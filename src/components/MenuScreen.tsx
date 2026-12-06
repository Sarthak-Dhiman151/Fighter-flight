import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Flame,
  HelpCircle,
  Infinity as InfinityIcon,
  Keyboard,
  Plane,
  Rocket,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Timer,
  Trophy,
  Wind,
  Wrench,
  X,
  Zap,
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
  pill: string;
  accentText: string;
  activeBorder: string;
  activeBg: string;
  pillClass: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const MODES: ModeMeta[] = [
  {
    id: 'ENDLESS',
    name: 'Endless',
    desc: 'Outlast escalating missile waves for maximum score.',
    pill: 'STANDARD',
    accentText: 'text-sky-300',
    activeBorder: 'border-sky-400/65 shadow-[0_0_24px_-6px_rgba(56,189,248,0.45)]',
    activeBg: 'bg-gradient-to-b from-sky-950/65 to-slate-950/85',
    pillClass: 'bg-sky-500/15 text-sky-300 border-sky-400/35',
    Icon: InfinityIcon,
  },
  {
    id: 'TIME',
    name: 'Time Attack',
    desc: 'Survive a high-intensity 60-second intercept sprint.',
    pill: '60S SPRINT',
    accentText: 'text-amber-300',
    activeBorder: 'border-amber-400/65 shadow-[0_0_24px_-6px_rgba(245,158,11,0.45)]',
    activeBg: 'bg-gradient-to-b from-amber-950/55 to-slate-950/85',
    pillClass: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    Icon: Timer,
  },
  {
    id: 'HARDCORE',
    name: 'Hardcore',
    desc: 'Faster missiles and tighter turns with double coin payout.',
    pill: '2× COINS',
    accentText: 'text-orange-300',
    activeBorder: 'border-orange-400/70 shadow-[0_0_24px_-6px_rgba(249,115,22,0.48)]',
    activeBg: 'bg-gradient-to-b from-orange-950/60 to-slate-950/85',
    pillClass: 'bg-orange-500/15 text-orange-300 border-orange-400/35',
    Icon: Flame,
  },
  {
    id: 'TRAINING',
    name: 'Training',
    desc: 'Invincible flight deck to master maneuvers and chains.',
    pill: 'PRACTICE',
    accentText: 'text-emerald-300',
    activeBorder: 'border-emerald-400/65 shadow-[0_0_24px_-6px_rgba(34,197,94,0.42)]',
    activeBg: 'bg-gradient-to-b from-emerald-950/55 to-slate-950/85',
    pillClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    Icon: ShieldCheck,
  },
];

const EMBERS = [
  { left: '10%', bottom: '8%', size: 4, delay: '0s', dur: '7.5s', dx: '52px', dy: '-220px' },
  { left: '22%', bottom: '14%', size: 3, delay: '1.4s', dur: '6.8s', dx: '38px', dy: '-190px' },
  { left: '36%', bottom: '6%', size: 5, delay: '2.8s', dur: '8.2s', dx: '64px', dy: '-250px' },
  { left: '49%', bottom: '12%', size: 3, delay: '0.8s', dur: '7.1s', dx: '45px', dy: '-210px' },
  { left: '63%', bottom: '9%', size: 4, delay: '3.4s', dur: '7.9s', dx: '56px', dy: '-230px' },
  { left: '76%', bottom: '16%', size: 3, delay: '1.9s', dur: '6.5s', dx: '34px', dy: '-185px' },
  { left: '88%', bottom: '10%', size: 5, delay: '4.1s', dur: '8.4s', dx: '48px', dy: '-240px' },
  { left: '16%', bottom: '32%', size: 3, delay: '2.2s', dur: '6.9s', dx: '42px', dy: '-175px' },
  { left: '82%', bottom: '36%', size: 3.5, delay: '0.4s', dur: '7.3s', dx: '40px', dy: '-180px' },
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

function MiniStat({ label, pct, color }: { label: string; pct: number; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono text-ash/85">
        <span>{label}</span>
        <span className="text-bone font-bold">{Math.round(pct)}%</span>
      </div>
      <div className="h-1.5 rounded-full stat-bar-bg overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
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
  const [showBriefing, setShowBriefing] = useState(false);

  const def = AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas;
  const activeSkin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;
  const activeModeMeta = MODES.find((m) => m.id === mode) || MODES[0];

  const unlockedList = useMemo(
    () => AIRCRAFT.filter((a) => userData.unlockedAircraft.includes(a.id)),
    [userData.unlockedAircraft]
  );

  const affordableCount = useMemo(() => countAffordableHangarItems(userData), [userData]);

  // Effective stats factoring engineering upgrades so progress feels tangible on the home screen
  const speedPct = ((def.maxSpeed * (1 + 0.08 * (userData.upgrades.engine || 0))) / 520) * 100;
  const agilityPct = ((def.turnRate * (1 + 0.09 * (userData.upgrades.agility || 0))) / 4.6) * 100;
  const totalArmor = def.armor + (userData.upgrades.armor || 0);
  const armorPct = (totalArmor / 8) * 100;

  const cycleAircraft = (dir: -1 | 1) => {
    if (unlockedList.length <= 1) {
      onHangar();
      return;
    }
    const idx = unlockedList.findIndex((a) => a.id === def.id);
    const nextIdx = (idx + dir + unlockedList.length) % unlockedList.length;
    audio.uiClick();
    onSelectAircraft(unlockedList[nextIdx].id);
  };

  // Keyboard quick-launch (Enter / Space) when modal is closed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showBriefing) {
        if (e.key === 'Escape') setShowBriefing(false);
        return;
      }
      if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLInputElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onPlay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onPlay, showBriefing]);

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col bg-void">
      {/* 1. Living Tactical Airspace Background */}
      <div
        className="absolute inset-0 bg-cover bg-center will-change-transform pointer-events-none"
        style={{
          backgroundImage: `url('${import.meta.env.BASE_URL}images/menu-hero.jpg'), linear-gradient(180deg, #060911 0%, #0b1324 100%)`,
          animation: 'heroDrift 22s ease-in-out infinite alternate',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 24%, rgba(14, 25, 45, 0.42) 0%, rgba(6, 9, 17, 0.84) 68%, rgba(6, 9, 17, 0.96) 100%)',
        }}
      />

      {/* Ambient Rotating Radar Reticle */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[560px] md:w-[740px] md:h-[740px] pointer-events-none opacity-25">
        <svg viewBox="0 0 400 400" className="w-full h-full">
          <circle cx="200" cy="200" r="185" fill="none" stroke="rgba(56,189,248,0.22)" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="200" cy="200" r="132" fill="none" stroke="rgba(56,189,248,0.16)" strokeWidth="1" />
          <circle cx="200" cy="200" r="78" fill="none" stroke="rgba(245,158,11,0.16)" strokeWidth="1" strokeDasharray="2 5" />
          <line x1="200" y1="8" x2="200" y2="392" stroke="rgba(56,189,248,0.1)" strokeWidth="1" />
          <line x1="8" y1="200" x2="392" y2="200" stroke="rgba(56,189,248,0.1)" strokeWidth="1" />
        </svg>
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, transparent 0deg, rgba(56, 189, 248, 0.14) 42deg, transparent 48deg)',
            animation: 'radarSweep 11s linear infinite',
          }}
        />
      </div>

      {/* Floating Afterburner Embers */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {EMBERS.map((e, i) => (
          <span
            key={i}
            style={
              {
                left: e.left,
                bottom: e.bottom,
                width: `${e.size}px`,
                height: `${e.size}px`,
                animation: `emberRise ${e.dur} ease-out ${e.delay} infinite`,
                '--ember-dx': e.dx,
                '--ember-dy': e.dy,
              } as React.CSSProperties
            }
            className="absolute rounded-full bg-amber-400 shadow-[0_0_8px_#f97316]"
          />
        ))}
      </div>

      {/* 2. Foreground Command Interface */}
      <div className="safe-screen relative z-10 h-full w-full overflow-y-auto">
        <div className="min-h-full w-full max-w-4xl mx-auto flex flex-col justify-between gap-3.5 md:gap-4 py-1">
          {/* Top Telemetry & Utility Bar */}
          <header className="anim-rise-1 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 panel-subtle rounded-full px-3.5 py-1.5">
              {/* IAF Tricolour Fin Flash */}
              <span className="inline-flex h-3.5 w-1.5 rounded-full overflow-hidden flex-col">
                <span className="flex-1 bg-[#FF9933]" />
                <span className="flex-1 bg-white" />
                <span className="flex-1 bg-[#138808]" />
              </span>
              <span
                className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#22c55e]"
                style={{ animation: 'pulseBeacon 2.2s ease-in-out infinite' }}
              />
              <span className="font-display text-[11px] font-bold tracking-[0.18em] uppercase text-ash">
                IAF Air Defense
              </span>
            </div>

            <div className="flex items-center gap-2 ml-auto">
              {/* Clickable War Chest Coin Pill */}
              <button
                onClick={onHangar}
                title="Open Hangar & Upgrades"
                className="badge badge-amber px-3 py-1.5 text-xs hover:brightness-110 active:scale-95 transition cursor-pointer"
              >
                <span>&#x20b9; {userData.coins.toLocaleString()}</span>
              </button>

              {/* Best Record Pill */}
              <div className="hidden sm:flex items-center gap-2.5 panel-subtle rounded-full px-3.5 py-1.5 text-xs font-mono">
                <span className="text-fog">BEST</span>
                <span className="font-bold text-bone">{userData.bestScore.toLocaleString()}</span>
                <span className="text-slate-600">&bull;</span>
                <span className="text-sky-300">{FORMAT.time(userData.bestTime)}</span>
              </div>

              <button
                onClick={() => {
                  audio.uiClick();
                  haptics.ui();
                  setShowBriefing(true);
                }}
                className="icon-btn"
                title="How to Fly & Tactical Guide"
                aria-label="How to Fly"
              >
                <HelpCircle className="w-4 h-4" />
              </button>

              <button
                onClick={onSettings}
                className="icon-btn"
                title="Settings & Cockpit Layout"
                aria-label="Settings"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* Hero Wordmark Block */}
          <section className="anim-rise-2 text-center pt-1 md:pt-2">
            <div className="inline-flex items-center gap-2 px-3 py-0.5 rounded-full bg-sky-500/10 border border-sky-400/25 text-[11px] font-display font-semibold tracking-[0.24em] uppercase text-sky-300 mb-2">
              <Crosshair className="w-3.5 h-3.5 text-amber-400" />
              <span>Sky Sentinel &bull; Tactical Evasion</span>
            </div>

            <h1 className="font-hero text-3xl sm:text-5xl md:text-6xl font-black italic tracking-wider leading-none select-none drop-shadow-[0_6px_24px_rgba(0,0,0,0.75)]">
              <span className="bg-gradient-to-b from-white via-slate-100 to-slate-300 bg-clip-text text-transparent">
                AKASH
              </span>{' '}
              <span className="bg-gradient-to-r from-sky-300 via-cyan-200 to-amber-300 bg-clip-text text-transparent">
                RAKSHAK
              </span>
            </h1>

            <p className="mt-2 text-xs sm:text-sm text-ash/90 max-w-lg mx-auto leading-relaxed">
              Outfly incoming missile swarms, bait rockets into mid-air chain collisions, and command legendary IAF fighters.
            </p>
          </section>

          {/* Active Fighter Showcase & Quick-Switch Deck */}
          <section className="anim-rise-3 panel hud-corners rounded-2xl p-3.5 sm:p-4">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              {/* Left: Animated Fighter Bay + Quick Switcher */}
              <div className="flex items-center justify-between md:justify-start gap-2 sm:gap-3">
                <button
                  onClick={() => cycleAircraft(-1)}
                  className="icon-btn w-9 h-9 rounded-lg flex-shrink-0"
                  title={unlockedList.length > 1 ? 'Previous unlocked fighter' : 'Unlock more fighters in Hangar'}
                  aria-label="Previous aircraft"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <div
                  onClick={onHangar}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') onHangar(); }}
                  title="Inspect & customize in Hangar"
                  className="relative w-28 h-22 sm:w-32 sm:h-24 rounded-xl bg-slate-950/70 border border-sky-400/20 flex items-center justify-center cursor-pointer group overflow-hidden"
                >
                  <div className="absolute inset-2 rounded-full border border-dashed border-sky-400/15 group-hover:border-sky-400/35 transition-colors" />
                  <AircraftIcon
                    aircraftId={def.id}
                    skinId={userData.selectedSkin}
                    size={96}
                    animated
                  />
                </div>

                <button
                  onClick={() => cycleAircraft(1)}
                  className="icon-btn w-9 h-9 rounded-lg flex-shrink-0"
                  title={unlockedList.length > 1 ? 'Next unlocked fighter' : 'Unlock more fighters in Hangar'}
                  aria-label="Next aircraft"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>

                {/* Compact title shown inline on mobile next to preview */}
                <div className="md:hidden flex-1 min-w-0 pl-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-display text-lg font-bold text-bone leading-tight truncate">
                      {def.name}
                    </span>
                    <span className="badge badge-ice text-[10px] py-0.5 px-2">{def.tag}</span>
                  </div>
                  <div className="text-xs text-ash truncate">
                    {def.role} &bull; <span className="text-fog">{activeSkin.name}</span>
                  </div>
                </div>
              </div>

              {/* Center: Fighter Specs & Special Ability */}
              <div className="flex-1 min-w-0 space-y-2.5">
                <div className="hidden md:flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2 className="font-display text-xl font-bold tracking-wide text-bone uppercase">
                      {def.name}
                    </h2>
                    <span className="badge badge-ice text-[10px]">{def.tag}</span>
                    <span className="text-xs text-fog">
                      {def.role} &bull; {activeSkin.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-fog">
                    {unlockedList.length}/{AIRCRAFT.length} JETS
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <MiniStat label="SPEED" pct={speedPct} color="#38bdf8" />
                  <MiniStat label="AGILITY" pct={agilityPct} color="#22c55e" />
                  <MiniStat label={`ARMOR (${totalArmor})`} pct={armorPct} color="#f59e0b" />
                </div>

                <div className="flex items-center justify-between gap-2 pt-0.5 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 text-xs text-sky-200/90 bg-sky-500/10 border border-sky-400/20 rounded-lg px-2.5 py-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span className="font-display font-bold uppercase tracking-wide text-[11px]">
                      {def.abilityName}:
                    </span>
                    <span className="text-ash text-[11px]">{def.abilityDesc}</span>
                  </div>

                  <button
                    onClick={onHangar}
                    className="btn-action text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 ml-auto"
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>CUSTOMIZE</span>
                    {affordableCount > 0 && (
                      <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-bold">
                        {affordableCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Mission Mode Selector */}
          <section className="anim-rise-4 space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-ash">
                Select Mission Profile
              </span>
              <span className="sm:hidden text-[11px] font-mono text-fog">
                BEST {userData.bestScore.toLocaleString()}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              {MODES.map((m) => {
                const active = mode === m.id;
                const Icon = m.Icon;
                return (
                  <button
                    key={m.id}
                    onClick={() => onModeChange(m.id)}
                    className={`relative rounded-xl p-3.5 text-left border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                      active
                        ? `${m.activeBg} ${m.activeBorder} -translate-y-0.5`
                        : 'panel-subtle panel-hover'
                    }`}
                  >
                    {/* Active top indicator bar */}
                    {active && (
                      <span className="absolute top-0 left-4 right-4 h-[2px] rounded-full bg-gradient-to-r from-transparent via-current to-transparent opacity-80 text-sky-300" />
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-1.5 mb-2">
                        <div
                          className={`w-8 h-8 rounded-lg flex items-center justify-center border ${
                            active
                              ? m.pillClass
                              : 'bg-slate-900/80 border-slate-700/60 text-ash'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </div>
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${m.pillClass}`}
                        >
                          {m.pill}
                        </span>
                      </div>

                      <div className={`font-display text-base font-bold tracking-wide ${active ? 'text-white' : 'text-bone'}`}>
                        {m.name}
                      </div>
                      <p className="text-xs text-ash/85 mt-0.5 leading-snug line-clamp-2">
                        {m.desc}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-white/8 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-fog">RECORD</span>
                      <span className={active ? `font-bold ${m.accentText}` : 'text-ash font-semibold'}>
                        {userData.bestPerMode[m.id].toLocaleString()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Primary Launch CTA + Navigation Dock */}
          <section className="anim-rise-5 space-y-2.5 pb-1">
            <button
              onClick={onPlay}
              className="btn-launch w-full py-3.5 sm:py-4 px-6 rounded-xl flex items-center justify-center gap-3 text-base sm:text-lg"
            >
              <Rocket className="w-5 h-5 flex-shrink-0" />
              <span>LAUNCH SORTIE</span>
              <span className="hidden sm:inline-block text-xs font-mono font-semibold px-2.5 py-0.5 rounded-full bg-black/25 text-amber-100 tracking-normal">
                {def.name.toUpperCase()} &bull; {activeModeMeta.name.toUpperCase()}
              </span>
            </button>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <button
                onClick={onHangar}
                className="btn-action py-3 px-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm relative"
              >
                <Plane className="w-4 h-4 flex-shrink-0 text-sky-300" />
                <span>HANGAR</span>
                {affordableCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-950 font-mono text-[10px] font-bold">
                    {affordableCount}
                  </span>
                )}
              </button>

              <button
                onClick={onAchievements}
                className="btn-action py-3 px-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm"
              >
                <Trophy className="w-4 h-4 flex-shrink-0 text-amber-300" />
                <span>MEDALS</span>
                <span className="hidden sm:inline font-mono text-[11px] text-ash">
                  {userData.unlockedAchievements.length}/{ACHIEVEMENTS.length}
                </span>
              </button>

              <button
                onClick={() => {
                  audio.uiClick();
                  haptics.ui();
                  setShowBriefing(true);
                }}
                className="btn-ghost py-3 px-3 rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm"
              >
                <HelpCircle className="w-4 h-4 flex-shrink-0 text-sky-300" />
                <span>HOW TO FLY</span>
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* 3. Interactive Flight Briefing & Controls Modal */}
      {showBriefing && (
        <div
          className="fixed inset-0 z-50 bg-void/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto anim-screen"
          onClick={() => setShowBriefing(false)}
        >
          <div
            className="panel hud-corners rounded-2xl max-w-xl w-full p-5 sm:p-6 space-y-4 my-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold uppercase tracking-wide text-bone">
                    Tactical Flight Briefing
                  </h2>
                  <p className="text-xs text-fog">Master evasion, countermeasures, and missile chains</p>
                </div>
              </div>
              <button
                onClick={() => setShowBriefing(false)}
                className="icon-btn w-8 h-8"
                aria-label="Close briefing"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Core Tactic Highlight */}
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/30 p-3.5 flex items-start gap-3">
              <Flame className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs sm:text-sm text-ash leading-relaxed">
                <span className="font-display font-bold text-amber-300 uppercase tracking-wide">
                  Pro Tactic — Bait Missile Collisions:{' '}
                </span>
                Turn sharply at the last moment so pursuing missiles slam into each other! Mid-air missile collisions trigger{' '}
                <span className="text-bone font-semibold">chain-reaction blasts</span> for massive combo scores and coins without hurting your jet.
              </div>
            </div>

            {/* Touch vs Keyboard Controls Grid */}
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="panel-subtle rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-sky-300">
                  <Smartphone className="w-4 h-4" />
                  <span>Touch Cockpit</span>
                </div>
                <ul className="space-y-1.5 text-xs text-ash">
                  <li><span className="text-bone font-semibold">Fixed Flight Stick:</span> Drag smoothly in any direction to bank and steer.</li>
                  <li><span className="text-bone font-semibold">BOOST / BRAKE:</span> Hold Boost for speed bursts or Brake for tight high-G turns.</li>
                  <li><span className="text-bone font-semibold">FLARE &amp; SPECIAL:</span> Tap to decoy locked missiles or trigger your jet&apos;s ability.</li>
                </ul>
              </div>

              <div className="panel-subtle rounded-xl p-3.5 space-y-2">
                <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                  <Keyboard className="w-4 h-4" />
                  <span>Desktop Controls</span>
                </div>
                <ul className="space-y-1.5 text-xs text-ash font-mono">
                  <li><span className="text-bone font-bold">A / D</span> or <span className="text-bone font-bold">&larr; / &rarr;</span> &mdash; Steer</li>
                  <li><span className="text-bone font-bold">SPACE / W</span> &mdash; Afterburner</li>
                  <li><span className="text-bone font-bold">S / &darr;</span> &mdash; Airbrake Turn</li>
                  <li><span className="text-bone font-bold">F / X</span> &mdash; Deploy Flares</li>
                  <li><span className="text-bone font-bold">E</span> &mdash; Special Ability</li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-fog flex items-center gap-1.5">
                <Wind className="w-3.5 h-3.5 text-sky-400" />
                Left/Right stick hand layout can be swapped in Config.
              </span>
              <button
                onClick={() => setShowBriefing(false)}
                className="btn-primary px-5 py-2 rounded-lg text-xs"
              >
                GOT IT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
