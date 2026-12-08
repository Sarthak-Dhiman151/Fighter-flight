import React, { useEffect, useMemo, useRef } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, AIRCRAFT, AIRCRAFT_MAP, MOD_MAP, MODS, SKINS, UPGRADES } from '../game/constants';
import { canClaimDailySupply, getRankInfo } from '../game/progression';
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
  onOps: () => void;
  onHangar: () => void;
  onAchievements: () => void;
  onSettings: () => void;
}

const MODES: { id: GameMode; name: string; sub: string }[] = [
  { id: 'ENDLESS', name: 'Endless', sub: 'Survival' },
  { id: 'TIME', name: 'Time', sub: '60s sprint' },
  { id: 'HARDCORE', name: 'Hardcore', sub: '2× coins' },
  { id: 'TRAINING', name: 'Training', sub: 'No damage' },
];

export function countAffordableHangarItems(userData: UserData): number {
  let count = 0;
  for (const u of UPGRADES) {
    const lvl = userData.upgrades[u.id] || 0;
    if (lvl < u.maxLevel && userData.coins >= upgradeCost(u.id, lvl)) count++;
  }
  for (const a of AIRCRAFT) {
    if (!userData.unlockedAircraft.includes(a.id) && userData.coins >= a.cost) count++;
  }
  for (const m of MODS) {
    if (!userData.unlockedMods.includes(m.id) && userData.coins >= m.cost) count++;
  }
  for (const s of SKINS) {
    if (!userData.unlockedSkins.includes(s.id) && userData.coins >= s.cost) count++;
  }
  return count;
}

export const MenuScreen: React.FC<Props> = ({
  userData,
  mode,
  onModeChange,
  onSelectAircraft,
  onPlay,
  onOps,
  onHangar,
  onAchievements,
  onSettings,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const def = AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas;
  const modDef = MOD_MAP[userData.selectedMod] || MOD_MAP.wingtip_dynamo;
  const rank = getRankInfo(userData.xp);
  const supplyReady = canClaimDailySupply(userData.lastSupplyDate);
  const activeMode = MODES.find((m) => m.id === mode) || MODES[0];

  const unlockedList = useMemo(
    () => AIRCRAFT.filter((a) => userData.unlockedAircraft.includes(a.id)),
    [userData.unlockedAircraft]
  );

  const affordableCount = useMemo(() => countAffordableHangarItems(userData), [userData]);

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
    <div className="w-full h-full brutal-bg flex flex-col">
      <div className="safe-screen h-full w-full overflow-y-auto">
        <div className="min-h-full w-full max-w-xl mx-auto flex flex-col justify-between gap-6 py-1">
          {/* Top Bar */}
          <header className="flex items-center justify-between gap-3 border-b-2 border-[#2e2e38] pb-3">
            <div className="flex items-center gap-2.5 font-mono text-xs min-w-0">
              <span
                aria-hidden="true"
                className="inline-flex h-4 w-3 overflow-hidden flex-col border border-white/20 flex-shrink-0"
              >
                <span className="flex-1 bg-[#FF9933]" />
                <span className="flex-1 bg-white" />
                <span className="flex-1 bg-[#138808]" />
              </span>
              <span className="text-[#ff4d00] font-bold flex-shrink-0">
                {rank.code}
              </span>
              <span className="text-[#2e2e38]" aria-hidden="true">/</span>
              <span className="text-bone font-bold flex-shrink-0">&#x20b9; {userData.coins.toLocaleString()}</span>
              <span className="text-[#2e2e38] hidden sm:inline" aria-hidden="true">/</span>
              <span className="text-fog hidden sm:inline truncate">
                HI <strong className="text-bone">{userData.bestScore.toLocaleString()}</strong>
              </span>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={openBriefing}
                className="icon-btn"
                aria-label="Controls and rules"
              >
                ?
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

          {/* Center Stack */}
          <main className="flex flex-col gap-5 my-auto">
            {/* Title */}
            <div className="border-l-4 border-[#ff4d00] pl-4">
              <h1 className="font-hero text-4xl sm:text-5xl font-black leading-[0.95] text-bone">
                AKASH
                <br />
                RAKSHAK
              </h1>
              <p className="font-mono text-xs text-fog mt-2">
                IAF missile-evasion arcade
              </p>
            </div>

            {/* Minimal Fighter Stage */}
            <section
              aria-label="Active fighter"
              className="panel px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-mono text-xs text-fog truncate">
                  {def.tag} // {modDef.name}
                </div>
                <div className="font-display text-2xl font-bold text-bone leading-tight truncate">
                  {def.name}
                </div>
                {unlockedList.length > 1 && (
                  <div className="flex items-center gap-1.5 mt-2.5">
                    <button
                      type="button"
                      onClick={() => cycleAircraft(-1)}
                      className="icon-btn"
                      aria-label="Previous fighter"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleAircraft(1)}
                      className="icon-btn"
                      aria-label="Next fighter"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              <AircraftIcon
                aircraftId={def.id}
                skinId={userData.selectedSkin}
                size={108}
                animated
              />
            </section>

            {/* Shared-Border 4-Cell Brutalist Mode Matrix */}
            <div
              role="radiogroup"
              aria-label="Mission mode"
              className="grid grid-cols-2 sm:grid-cols-4 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
            >
              {MODES.map((m) => {
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onModeChange(m.id)}
                    className={`min-h-[64px] p-3 text-left flex flex-col justify-between cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#f2efe9] text-[#08080a]'
                        : 'bg-[#0e0e12] text-bone hover:bg-[#16161d]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-display text-sm font-bold leading-none">
                        {m.name}
                      </span>
                      {active && <Check className="w-3.5 h-3.5 stroke-[2.5] flex-shrink-0" />}
                    </div>
                    <span className={`font-mono text-[11px] mt-2 ${active ? 'text-[#08080a]/75 font-bold' : 'text-fog'}`}>
                      {m.sub}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary Launch Block + 3-Cell Navigation */}
            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={onPlay}
                className="btn-launch w-full min-h-[58px] px-5 py-3.5 flex items-center justify-between gap-3"
              >
                <span className="font-display text-xl font-bold">Launch</span>
                <span className="inline-flex items-center gap-2 font-mono text-xs font-bold">
                  <span>{activeMode.name} // {def.name}</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </span>
              </button>

              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={onOps}
                  className="btn-ghost min-h-[48px] px-3 py-2.5 flex items-center justify-between gap-1.5 text-sm"
                >
                  <span>Ops</span>
                  {supplyReady ? (
                    <span className="badge badge-amber">!</span>
                  ) : (
                    <span className="font-mono text-xs text-fog">
                      LV{rank.level}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onHangar}
                  className="btn-action min-h-[48px] px-3 py-2.5 flex items-center justify-between gap-1.5 text-sm"
                >
                  <span>Hangar</span>
                  {affordableCount > 0 ? (
                    <span className="badge badge-amber">+{affordableCount}</span>
                  ) : (
                    <span className="font-mono text-xs opacity-60">
                      {unlockedList.length}/{AIRCRAFT.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onAchievements}
                  className="btn-ghost min-h-[48px] px-3 py-2.5 flex items-center justify-between gap-1.5 text-sm"
                >
                  <span>Records</span>
                  <span className="font-mono text-xs text-fog">
                    {userData.unlockedAchievements.length}/{ACHIEVEMENTS.length}
                  </span>
                </button>
              </div>
            </div>
          </main>

          {/* Minimal Footer */}
          <footer className="font-mono text-[11px] text-fog flex items-center justify-between pt-2 border-t border-[#2e2e38]/60">
            <span>Mode HI: {userData.bestPerMode[mode].toLocaleString()}</span>
            <span>Enter to launch</span>
          </footer>
        </div>
      </div>

      {/* Brutalist Flight Controls & Systems Dialog */}
      <dialog
        ref={dialogRef}
        className="flight-dialog"
        aria-labelledby="briefing-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) closeBriefing();
        }}
      >
        <div className="p-5 space-y-4">
          <div className="flex items-center justify-between border-b-2 border-[#2e2e38] pb-3">
            <h2 id="briefing-title" className="font-display text-lg font-bold text-bone">
              Controls &amp; systems
            </h2>
            <button
              type="button"
              onClick={closeBriefing}
              className="icon-btn"
              aria-label="Close dialog"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs text-ash leading-relaxed border-l-4 border-[#ff4d00] pl-3">
            <p>
              <strong className="text-bone">Chain blasts &amp; Near-Misses:</strong> Lure missiles into each other for chain explosions, or skim past missiles at close range to recharge boost.
            </p>
            <p>
              <strong className="text-bone">Recon Sectors &amp; Pods:</strong> Hold inside green Recon perimeters for supply payouts, and grab Shield (S), EMP (E), and Overdrive (O) pods.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px] text-xs">
            <div className="bg-[#0e0e12] p-3.5 space-y-1.5">
              <div className="font-display font-bold text-sm text-bone mb-2">Touch</div>
              <div className="text-ash"><strong className="text-bone">Stick:</strong> Steer aircraft</div>
              <div className="text-ash"><strong className="text-bone">Boost / Brake:</strong> Speed or tight turn</div>
              <div className="text-ash"><strong className="text-bone">Flare / Special:</strong> Countermeasures</div>
            </div>

            <div className="bg-[#0e0e12] p-3.5 space-y-1.5 font-mono">
              <div className="font-display font-bold text-sm text-bone mb-2">Keyboard</div>
              <div className="text-ash"><strong className="text-bone">A / D</strong> Steer</div>
              <div className="text-ash"><strong className="text-bone">Space</strong> Boost &middot; <strong className="text-bone">S</strong> Brake</div>
              <div className="text-ash"><strong className="text-bone">F</strong> Flares &middot; <strong className="text-bone">E</strong> Ability</div>
            </div>
          </div>

          <button
            type="button"
            onClick={closeBriefing}
            className="btn-action w-full min-h-[44px] py-2.5 text-sm"
          >
            Close
          </button>
        </div>
      </dialog>
    </div>
  );
};
