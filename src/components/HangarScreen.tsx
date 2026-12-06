import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Compass,
  Flame,
  Gauge,
  Lock,
  Paintbrush,
  Plane,
  Shield,
  Wrench,
  Zap,
} from 'lucide-react';
import { AIRCRAFT, SKIN_MAP, SKINS, UPGRADES } from '../game/constants';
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

type HangarTab = 'aircraft' | 'upgrades' | 'skins';

const UPGRADE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  engine: Gauge,
  agility: Compass,
  boost: Flame,
  armor: Shield,
  salvage: Coins,
};

function StatBar({
  label,
  value,
  max,
  color,
  display,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
  display?: string;
}) {
  const pct = Math.min(100, Math.max(6, (value / max) * 100));
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[10px] font-mono">
        <span className="text-fog uppercase tracking-wider">{label}</span>
        {display && <span className="text-bone font-bold">{display}</span>}
      </div>
      <div className="h-1.5 stat-bar-bg rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  );
}

export const HangarScreen: React.FC<Props> = ({
  userData,
  onSelectAircraft,
  onUnlockAircraft,
  onSelectSkin,
  onUnlockSkin,
  onUpgrade,
  onBack,
}) => {
  const [tab, setTab] = useState<HangarTab>('aircraft');
  const selected = AIRCRAFT.find((a) => a.id === userData.selectedAircraft) || AIRCRAFT[0];
  const selectedSkin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;

  const effSpeed = Math.round(selected.maxSpeed * (1 + 0.08 * (userData.upgrades.engine || 0)));
  const effTurn = (selected.turnRate * (1 + 0.09 * (userData.upgrades.agility || 0))).toFixed(1);
  const effBoost = (selected.boostPower * (1 + 0.12 * (userData.upgrades.boost || 0))).toFixed(2);
  const effArmor = selected.armor + (userData.upgrades.armor || 0);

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
              Tactical Hangar
            </h1>
            <p className="text-[11px] text-fog hidden sm:block mt-0.5">
              Unlock airframes, install performance upgrades, and equip squadron liveries
            </p>
          </div>
        </div>

        <span className="badge badge-amber text-xs px-3.5 py-1.5">
          &#x20b9; {userData.coins.toLocaleString()}
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4 space-y-4">
        <div className="max-w-6xl mx-auto space-y-4">
          {/* Active Fighter Inspection Banner */}
          <section className="panel hud-corners rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="w-28 h-22 sm:w-32 sm:h-24 rounded-xl bg-slate-950/75 border border-sky-400/20 flex items-center justify-center flex-shrink-0">
                  <AircraftIcon
                    aircraftId={selected.id}
                    skinId={userData.selectedSkin}
                    size={98}
                    animated
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="badge badge-ok text-[10px]">ACTIVE LOADOUT</span>
                    <span className="badge badge-ice text-[10px]">{selected.tag}</span>
                  </div>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-bone uppercase mt-1">
                    {selected.name}
                  </h2>
                  <p className="text-xs text-ash mt-0.5">{selected.desc}</p>
                  <div className="mt-2 inline-flex items-center gap-1.5 text-xs text-sky-200 bg-sky-500/10 border border-sky-400/20 rounded-lg px-2.5 py-1">
                    <Zap className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                    <span className="font-display font-bold uppercase">{selected.abilityName}:</span>
                    <span className="text-ash">{selected.abilityDesc}</span>
                  </div>
                </div>
              </div>

              <div className="md:w-72 lg:w-80 md:ml-auto grid grid-cols-2 gap-3 pt-2 md:pt-0 border-t md:border-t-0 border-white/8">
                <StatBar label="Speed" value={effSpeed} max={520} color="#38bdf8" display={`${effSpeed}`} />
                <StatBar label="Agility" value={parseFloat(effTurn)} max={4.8} color="#22c55e" display={`${effTurn} rad/s`} />
                <StatBar label="Boost" value={parseFloat(effBoost)} max={2.5} color="#f59e0b" display={`${effBoost}x`} />
                <StatBar label="Armor" value={effArmor} max={8} color="#ef4444" display={`${effArmor} HP`} />
                <div className="col-span-2 text-[11px] font-mono text-fog flex items-center justify-between pt-0.5">
                  <span>LIVERY</span>
                  <span className="text-ash font-semibold">{selectedSkin.name}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Mobile Segmented Switcher */}
          <div className="grid grid-cols-3 gap-2 lg:hidden panel-subtle p-1.5 rounded-xl">
            <button
              onClick={() => setTab('aircraft')}
              className={`py-2 rounded-lg font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'aircraft' ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40' : 'text-ash'
              }`}
            >
              <Plane className="w-3.5 h-3.5" />
              <span>Jets</span>
            </button>
            <button
              onClick={() => setTab('upgrades')}
              className={`py-2 rounded-lg font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'upgrades' ? 'bg-amber-500/25 text-amber-200 border border-amber-400/40' : 'text-ash'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>Upgrades</span>
            </button>
            <button
              onClick={() => setTab('skins')}
              className={`py-2 rounded-lg font-display text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'skins' ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40' : 'text-ash'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" />
              <span>Liveries</span>
            </button>
          </div>

          {/* Main Grid (2-column on desktop, tabbed on mobile) */}
          <div className="grid lg:grid-cols-12 gap-5">
            {/* Left Column: Aircraft Hangar */}
            <div className={`lg:col-span-7 space-y-3 ${tab === 'aircraft' ? 'block' : 'hidden lg:block'}`}>
              <div className="flex items-center justify-between px-0.5">
                <div className="flex items-center gap-2">
                  <Plane className="w-4 h-4 text-sky-400" />
                  <h3 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                    Squadron Airframes ({userData.unlockedAircraft.length}/{AIRCRAFT.length})
                  </h3>
                </div>
              </div>

              <div className="space-y-2.5">
                {AIRCRAFT.map((a) => {
                  const unlocked = userData.unlockedAircraft.includes(a.id);
                  const isSel = a.id === userData.selectedAircraft;
                  const canAfford = userData.coins >= a.cost;
                  return (
                    <div
                      key={a.id}
                      onClick={() => {
                        if (unlocked && !isSel) onSelectAircraft(a.id);
                      }}
                      className={`rounded-xl border p-3.5 transition-all ${
                        isSel
                          ? 'panel border-sky-400/55 shadow-[0_0_24px_-8px_rgba(56,189,248,0.4)]'
                          : unlocked
                            ? 'panel-subtle panel-hover cursor-pointer'
                            : 'panel-subtle opacity-90'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="w-22 h-18 rounded-lg bg-slate-950/70 border border-white/8 flex items-center justify-center flex-shrink-0">
                          <AircraftIcon
                            aircraftId={a.id}
                            skinId={isSel ? userData.selectedSkin : undefined}
                            size={78}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-2">
                              <span className="font-display font-bold text-base text-bone">
                                {a.name}
                              </span>
                              <span className="text-[10px] font-mono text-fog">{a.tag}</span>
                            </div>

                            {unlocked ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectAircraft(a.id);
                                }}
                                disabled={isSel}
                                className={`text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1 ${
                                  isSel
                                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 font-display font-bold cursor-default'
                                    : 'btn-action'
                                }`}
                              >
                                {isSel && <Check className="w-3.5 h-3.5" />}
                                <span>{isSel ? 'EQUIPPED' : 'EQUIP'}</span>
                              </button>
                            ) : (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onUnlockAircraft(a.id);
                                }}
                                disabled={!canAfford}
                                className={`text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 font-mono ${
                                  canAfford
                                    ? 'btn-primary'
                                    : 'bg-slate-900/80 border border-slate-800 text-fog/55 cursor-not-allowed'
                                }`}
                              >
                                <Lock className="w-3 h-3" />
                                <span>&#x20b9; {a.cost.toLocaleString()}</span>
                              </button>
                            )}
                          </div>

                          <div className="text-xs text-fog mt-0.5">{a.role}</div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-2.5">
                            <StatBar label="SPD" value={a.maxSpeed} max={430} color="#38bdf8" />
                            <StatBar label="AGL" value={a.turnRate} max={3.6} color="#22c55e" />
                            <StatBar label="BST" value={a.boostPower} max={1.8} color="#f59e0b" />
                            <StatBar label="ARM" value={a.armor} max={4} color="#ef4444" />
                          </div>

                          <div className="mt-2 text-xs text-ash">
                            <span className="text-sky-300 font-display font-semibold">{a.abilityName}:</span>{' '}
                            {a.abilityDesc}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Engineering Upgrades & Paint Schemes */}
            <div className="lg:col-span-5 space-y-5">
              {/* Engineering Upgrades */}
              <div className={`space-y-3 ${tab === 'upgrades' ? 'block' : 'hidden lg:block'}`}>
                <div className="flex items-center gap-2 px-0.5">
                  <Wrench className="w-4 h-4 text-amber-400" />
                  <h3 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                    Engineering Upgrades
                  </h3>
                </div>

                <div className="space-y-2.5">
                  {UPGRADES.map((u) => {
                    const level = userData.upgrades[u.id] || 0;
                    const maxed = level >= u.maxLevel;
                    const cost = upgradeCost(u.id, level);
                    const affordable = userData.coins >= cost;
                    const Icon = UPGRADE_ICONS[u.id] || Wrench;

                    return (
                      <div key={u.id} className="panel-subtle rounded-xl p-3.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-lg bg-slate-900/90 border border-sky-400/20 flex items-center justify-center text-sky-300 flex-shrink-0">
                              <Icon className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-display font-bold text-sm text-bone">{u.name}</span>
                                <span className="font-mono text-[10px] text-fog">
                                  LVL {level}/{u.maxLevel}
                                </span>
                              </div>
                              <div className="text-xs text-ash/85 truncate">{u.desc}</div>
                            </div>
                          </div>

                          <div className="flex-shrink-0">
                            {maxed ? (
                              <span className="badge badge-ok">MAXED</span>
                            ) : (
                              <button
                                onClick={() => onUpgrade(u.id)}
                                disabled={!affordable}
                                className={`text-xs px-3 py-1.5 rounded-lg font-mono ${
                                  affordable
                                    ? 'btn-primary'
                                    : 'bg-slate-900/80 border border-slate-800 text-fog/55 cursor-not-allowed'
                                }`}
                              >
                                &#x20b9; {cost.toLocaleString()}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Segmented level bar */}
                        <div className="grid grid-cols-5 gap-1.5 mt-3">
                          {Array.from({ length: u.maxLevel }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 rounded-full transition-colors ${
                                i < level
                                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(34,197,94,0.45)]'
                                  : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Paint Schemes / Liveries */}
              <div className={`space-y-3 ${tab === 'skins' ? 'block' : 'hidden lg:block'}`}>
                <div className="flex items-center gap-2 px-0.5">
                  <Paintbrush className="w-4 h-4 text-emerald-400" />
                  <h3 className="font-display text-xs font-bold text-ash uppercase tracking-[0.18em]">
                    Squadron Liveries
                  </h3>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  {SKINS.map((s) => {
                    const unlocked = userData.unlockedSkins.includes(s.id);
                    const isSel = s.id === userData.selectedSkin;
                    const canAfford = userData.coins >= s.cost;
                    return (
                      <button
                        key={s.id}
                        onClick={() => (unlocked ? onSelectSkin(s.id) : onUnlockSkin(s.id))}
                        disabled={!unlocked && !canAfford}
                        className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                          isSel
                            ? 'panel border-sky-400/55 shadow-[0_0_18px_-6px_rgba(56,189,248,0.4)]'
                            : unlocked
                              ? 'panel-subtle panel-hover'
                              : canAfford
                                ? 'panel-subtle border-amber-400/35 hover:border-amber-400/60'
                                : 'panel-subtle opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <AircraftIcon aircraftId={selected.id} skinId={s.id} size={52} />
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${
                              isSel
                                ? 'bg-sky-500/20 text-sky-300'
                                : unlocked
                                  ? 'bg-slate-800 text-ash'
                                  : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {unlocked ? (isSel ? 'ACTIVE' : 'EQUIP') : `\u20b9 ${s.cost}`}
                          </span>
                        </div>
                        <div className="font-display font-bold text-xs text-bone">{s.name}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
