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
      <div className="flex items-center justify-between text-xs">
        <span className="text-fog">{label}</span>
        {display && <span className="text-bone font-mono font-bold">{display}</span>}
      </div>
      <div className="h-1.5 stat-bar-bg rounded-full overflow-hidden">
        <div
          className="h-full rounded-full"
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

  // Exact physics formulas matching src/game/engine/player.ts
  const effSpeed = Math.round(
    selected.maxSpeed *
      (1 + 0.08 * (userData.upgrades.engine || 0) + (selected.abilityId === 'topend' ? 0.18 : 0))
  );
  const effTurn = (selected.turnRate * (1 + 0.09 * (userData.upgrades.agility || 0))).toFixed(1);
  const effBoost = (selected.boostPower * (1 + 0.12 * (userData.upgrades.boost || 0))).toFixed(2);
  const effArmor = selected.armor + (userData.upgrades.armor || 0);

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
            Hangar
          </h1>
        </div>

        <span className="badge badge-amber text-xs px-3 py-1.5">
          &#x20b9; {userData.coins.toLocaleString()}
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-4 space-y-5">
        <div className="max-w-6xl mx-auto space-y-5">
          {/* Equipped Fighter Summary (Flat strip, no nested cards) */}
          <section
            aria-label="Equipped aircraft summary"
            className="panel rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center gap-4"
          >
            <div className="flex items-center gap-4">
              <AircraftIcon
                aircraftId={selected.id}
                skinId={userData.selectedSkin}
                size={104}
                animated
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-bone">
                    {selected.name}
                  </h2>
                  <span className="badge badge-ice">{selected.tag}</span>
                </div>
                <p className="text-xs text-fog mt-0.5">
                  {selected.role} &middot; {selectedSkin.name}
                </p>
                <p className="text-xs sm:text-sm text-ash mt-1.5">{selected.desc}</p>
                <p className="text-xs text-ash mt-1.5">
                  <strong className="font-display text-sky-300">{selected.abilityName}:</strong>{' '}
                  {selected.abilityDesc}
                </p>
              </div>
            </div>

            <div className="md:w-72 lg:w-80 md:ml-auto grid grid-cols-2 gap-3 pt-3 md:pt-0 border-t md:border-t-0 border-white/10">
              <StatBar label="Speed" value={effSpeed} max={520} color="#38bdf8" display={`${effSpeed}`} />
              <StatBar label="Turn rate" value={parseFloat(effTurn)} max={4.8} color="#22c55e" display={`${effTurn} rad/s`} />
              <StatBar label="Boost" value={parseFloat(effBoost)} max={2.5} color="#f59e0b" display={`${effBoost}x`} />
              <StatBar label="Armor" value={effArmor} max={8} color="#ef4444" display={`${effArmor} HP`} />
            </div>
          </section>

          {/* Mobile Tab Bar */}
          <div
            role="tablist"
            aria-label="Hangar sections"
            className="grid grid-cols-3 gap-2 lg:hidden panel-subtle p-1 rounded-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'aircraft'}
              onClick={() => setTab('aircraft')}
              className={`min-h-[44px] px-3 py-2 rounded-lg font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'aircraft' ? 'bg-[#152540] text-sky-200 border border-sky-400/50' : 'text-ash'
              }`}
            >
              <Plane className="w-4 h-4" />
              <span>Jets</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'upgrades'}
              onClick={() => setTab('upgrades')}
              className={`min-h-[44px] px-3 py-2 rounded-lg font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'upgrades' ? 'bg-[#152540] text-amber-200 border border-amber-400/50' : 'text-ash'
              }`}
            >
              <Wrench className="w-4 h-4" />
              <span>Upgrades</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'skins'}
              onClick={() => setTab('skins')}
              className={`min-h-[44px] px-3 py-2 rounded-lg font-display text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                tab === 'skins' ? 'bg-[#152540] text-emerald-200 border border-emerald-400/50' : 'text-ash'
              }`}
            >
              <Paintbrush className="w-4 h-4" />
              <span>Liveries</span>
            </button>
          </div>

          {/* Main Two-Column Hangar Content */}
          <div className="grid lg:grid-cols-12 gap-5">
            {/* Left Column: Aircraft List */}
            <section
              aria-labelledby="airframes-heading"
              className={`lg:col-span-7 space-y-3 ${tab === 'aircraft' ? 'block' : 'hidden lg:block'}`}
            >
              <div className="flex items-baseline justify-between px-0.5">
                <h3 id="airframes-heading" className="font-display text-base font-bold text-bone">
                  Squadron airframes
                </h3>
                <span className="text-xs font-mono text-fog">
                  {userData.unlockedAircraft.length} of {AIRCRAFT.length} unlocked
                </span>
              </div>

              <div className="space-y-2.5">
                {AIRCRAFT.map((a) => {
                  const unlocked = userData.unlockedAircraft.includes(a.id);
                  const isSel = a.id === userData.selectedAircraft;
                  const canAfford = userData.coins >= a.cost;
                  return (
                    <div
                      key={a.id}
                      className={`rounded-xl border p-4 ${
                        isSel ? 'bg-[#132036] border-sky-400' : 'panel-subtle'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <div className="pt-1 flex-shrink-0">
                          <AircraftIcon
                            aircraftId={a.id}
                            skinId={isSel ? userData.selectedSkin : undefined}
                            size={82}
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div>
                              <span className="font-display font-bold text-base text-bone">
                                {a.name}
                              </span>
                              <span className="text-xs font-mono text-fog ml-2">{a.tag}</span>
                              <div className="text-xs text-fog">{a.role}</div>
                            </div>

                            {unlocked ? (
                              <button
                                type="button"
                                onClick={() => onSelectAircraft(a.id)}
                                disabled={isSel}
                                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 ${
                                  isSel
                                    ? 'badge badge-ice cursor-default'
                                    : 'btn-action'
                                }`}
                              >
                                {isSel && <Check className="w-3.5 h-3.5" />}
                                <span>{isSel ? 'Equipped' : `Equip ${a.name}`}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUnlockAircraft(a.id)}
                                disabled={!canAfford}
                                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 font-mono ${
                                  canAfford
                                    ? 'btn-primary'
                                    : 'bg-void-light border border-white/10 text-fog/60 cursor-not-allowed'
                                }`}
                              >
                                <Lock className="w-3.5 h-3.5" />
                                <span>Unlock &middot; &#x20b9; {a.cost.toLocaleString()}</span>
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-3">
                            <StatBar label="Speed" value={a.maxSpeed} max={430} color="#38bdf8" />
                            <StatBar label="Turn" value={a.turnRate} max={3.6} color="#22c55e" />
                            <StatBar label="Boost" value={a.boostPower} max={1.8} color="#f59e0b" />
                            <StatBar label="Armor" value={a.armor} max={4} color="#ef4444" />
                          </div>

                          <p className="mt-2.5 text-xs text-ash">
                            <strong className="font-display text-sky-300">{a.abilityName}:</strong>{' '}
                            {a.abilityDesc}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Column: Engineering Upgrades & Paint Schemes */}
            <div className="lg:col-span-5 space-y-5">
              {/* Engineering Upgrades */}
              <section
                aria-labelledby="upgrades-heading"
                className={`space-y-3 ${tab === 'upgrades' ? 'block' : 'hidden lg:block'}`}
              >
                <h3 id="upgrades-heading" className="font-display text-base font-bold text-bone px-0.5">
                  Engineering upgrades
                </h3>

                <div className="panel-subtle rounded-xl divide-y divide-white/10">
                  {UPGRADES.map((u) => {
                    const level = userData.upgrades[u.id] || 0;
                    const maxed = level >= u.maxLevel;
                    const cost = upgradeCost(u.id, level);
                    const affordable = userData.coins >= cost;
                    const Icon = UPGRADE_ICONS[u.id] || Wrench;

                    return (
                      <div key={u.id} className="p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <Icon className="w-4 h-4 text-sky-300 flex-shrink-0" />
                              <span className="font-display font-bold text-sm text-bone">{u.name}</span>
                              <span className="font-mono text-xs text-fog">
                                {level}/{u.maxLevel}
                              </span>
                            </div>
                            <p className="text-xs text-ash mt-0.5">{u.desc}</p>
                          </div>

                          <div className="flex-shrink-0">
                            {maxed ? (
                              <span className="badge badge-ok">
                                <Check className="w-3 h-3" />
                                <span>Maxed</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onUpgrade(u.id)}
                                disabled={!affordable}
                                className={`min-h-[44px] px-3.5 py-2 rounded-lg text-xs font-mono ${
                                  affordable
                                    ? 'btn-primary'
                                    : 'bg-void-light border border-white/10 text-fog/60 cursor-not-allowed'
                                }`}
                              >
                                Upgrade &middot; &#x20b9; {cost.toLocaleString()}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Segmented level bar */}
                        <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                          {Array.from({ length: u.maxLevel }).map((_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 rounded-full ${
                                i < level ? 'bg-emerald-400' : 'bg-slate-800'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Squadron Liveries */}
              <section
                aria-labelledby="liveries-heading"
                className={`space-y-3 ${tab === 'skins' ? 'block' : 'hidden lg:block'}`}
              >
                <h3 id="liveries-heading" className="font-display text-base font-bold text-bone px-0.5">
                  Squadron liveries
                </h3>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2.5">
                  {SKINS.map((s) => {
                    const unlocked = userData.unlockedSkins.includes(s.id);
                    const isSel = s.id === userData.selectedSkin;
                    const canAfford = userData.coins >= s.cost;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => (unlocked ? onSelectSkin(s.id) : onUnlockSkin(s.id))}
                        disabled={!unlocked && !canAfford}
                        className={`min-h-[44px] rounded-xl border p-3 text-left cursor-pointer ${
                          isSel
                            ? 'bg-[#132036] border-sky-400'
                            : unlocked
                              ? 'panel-subtle panel-hover'
                              : canAfford
                                ? 'panel-subtle border-amber-400/45'
                                : 'panel-subtle opacity-55 cursor-not-allowed'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <AircraftIcon aircraftId={selected.id} skinId={s.id} size={54} />
                          {isSel ? (
                            <span className="badge badge-ice">
                              <Check className="w-3 h-3" />
                              <span>Active</span>
                            </span>
                          ) : unlocked ? (
                            <span className="text-xs font-mono text-ash">Apply</span>
                          ) : (
                            <span className="text-xs font-mono text-amber-300">
                              &#x20b9; {s.cost}
                            </span>
                          )}
                        </div>
                        <div className="font-display font-bold text-xs text-bone">{s.name}</div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
