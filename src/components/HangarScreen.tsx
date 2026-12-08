import React, { useState } from 'react';
import { ArrowLeft, Check, Lock } from 'lucide-react';
import { AIRCRAFT, MOD_MAP, MODS, SKIN_MAP, SKINS, UPGRADES } from '../game/constants';
import { upgradeCost } from '../game/storage';
import { TacticalModId, UserData } from '../game/types';
import { AircraftIcon } from './AircraftIcon';

interface Props {
  userData: UserData;
  onSelectAircraft: (id: string) => void;
  onUnlockAircraft: (id: string) => void;
  onSelectMod: (id: TacticalModId) => void;
  onUnlockMod: (id: TacticalModId) => void;
  onSelectSkin: (id: string) => void;
  onUnlockSkin: (id: string) => void;
  onUpgrade: (id: string) => void;
  onBack: () => void;
}

type HangarTab = 'aircraft' | 'upgrades' | 'mods' | 'skins';

export const HangarScreen: React.FC<Props> = ({
  userData,
  onSelectAircraft,
  onUnlockAircraft,
  onSelectMod,
  onUnlockMod,
  onSelectSkin,
  onUnlockSkin,
  onUpgrade,
  onBack,
}) => {
  const [tab, setTab] = useState<HangarTab>('aircraft');
  const selected = AIRCRAFT.find((a) => a.id === userData.selectedAircraft) || AIRCRAFT[0];
  const selectedSkin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;
  const selectedMod = MOD_MAP[userData.selectedMod] || MOD_MAP.wingtip_dynamo;

  const effSpeed = Math.round(
    selected.maxSpeed *
      (1 + 0.08 * (userData.upgrades.engine || 0) + (selected.abilityId === 'topend' ? 0.18 : 0))
  );
  const effTurn = (selected.turnRate * (1 + 0.09 * (userData.upgrades.agility || 0))).toFixed(1);
  const effBoost = (selected.boostPower * (1 + 0.12 * (userData.upgrades.boost || 0))).toFixed(2);
  const effArmor = selected.armor + (userData.upgrades.armor || 0);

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
            Hangar
          </h1>
        </div>

        <span className="badge badge-amber text-xs px-3 py-1.5">
          &#x20b9; {userData.coins.toLocaleString()}
        </span>
      </header>

      <div className="safe-body flex-1 overflow-y-auto pt-5">
        <div className="max-w-3xl mx-auto space-y-5">
          {/* Active Fighter Spec Block */}
          <section aria-label="Equipped aircraft" className="panel">
            <div className="p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="font-mono text-xs text-fog">
                  {selected.tag} // {selectedSkin.name} // {selectedMod.name}
                </div>
                <h2 className="font-display text-2xl font-bold text-bone mt-0.5">
                  {selected.name}
                </h2>
                <p className="text-xs text-ash mt-1.5">
                  <strong className="font-display text-[#ff4d00]">{selected.abilityName}:</strong>{' '}
                  {selected.abilityDesc}
                </p>
              </div>
              <AircraftIcon
                aircraftId={selected.id}
                skinId={userData.selectedSkin}
                size={98}
                animated
              />
            </div>

            {/* 4-Cell Brutalist Spec Ledger */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 bg-[#2e2e38] border-t-2 border-[#2e2e38] gap-[2px] font-mono">
              <div className="bg-[#0b0b0f] px-3.5 py-2.5">
                <dt className="text-[11px] text-fog">Speed</dt>
                <dd className="text-sm font-bold text-bone mt-0.5">{effSpeed}</dd>
              </div>
              <div className="bg-[#0b0b0f] px-3.5 py-2.5">
                <dt className="text-[11px] text-fog">Turn</dt>
                <dd className="text-sm font-bold text-bone mt-0.5">{effTurn} rad/s</dd>
              </div>
              <div className="bg-[#0b0b0f] px-3.5 py-2.5">
                <dt className="text-[11px] text-fog">Boost</dt>
                <dd className="text-sm font-bold text-bone mt-0.5">{effBoost}x</dd>
              </div>
              <div className="bg-[#0b0b0f] px-3.5 py-2.5">
                <dt className="text-[11px] text-fog">Armor</dt>
                <dd className="text-sm font-bold text-bone mt-0.5">{effArmor} HP</dd>
              </div>
            </dl>
          </section>

          {/* 4-Cell Shared-Border Brutalist Tab Bar */}
          <div
            role="tablist"
            aria-label="Hangar sections"
            className="grid grid-cols-2 sm:grid-cols-4 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
          >
            {(
              [
                { id: 'aircraft', label: `Jets (${userData.unlockedAircraft.length}/${AIRCRAFT.length})` },
                { id: 'upgrades', label: 'Upgrades' },
                { id: 'mods', label: `Mods (${userData.unlockedMods.length}/${MODS.length})` },
                { id: 'skins', label: `Liveries (${userData.unlockedSkins.length}/${SKINS.length})` },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.id)}
                  className={`min-h-[46px] px-3 py-2 font-display text-sm font-bold cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#f2efe9] text-[#08080a]'
                      : 'bg-[#0e0e12] text-ash hover:bg-[#16161d]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: Jets */}
          {tab === 'aircraft' && (
            <section aria-label="Fighter airframes" className="bg-[#2e2e38] border-2 border-[#2e2e38] grid gap-[2px]">
              {AIRCRAFT.map((a) => {
                const unlocked = userData.unlockedAircraft.includes(a.id);
                const isSel = a.id === userData.selectedAircraft;
                const canAfford = userData.coins >= a.cost;
                return (
                  <div
                    key={a.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSel
                        ? 'bg-[#14141b] border-l-4 border-l-[#ff4d00]'
                        : 'bg-[#0e0e12]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <AircraftIcon
                        aircraftId={a.id}
                        skinId={isSel ? userData.selectedSkin : undefined}
                        size={78}
                      />
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2 flex-wrap">
                          <span className="font-display font-bold text-lg text-bone">
                            {a.name}
                          </span>
                          <span className="font-mono text-xs text-fog">{a.tag}</span>
                        </div>
                        <div className="font-mono text-xs text-ash mt-1">
                          SPD {a.maxSpeed} &middot; TRN {a.turnRate.toFixed(1)} &middot; ARM {a.armor}
                        </div>
                        <div className="text-xs text-fog mt-1">
                          <strong className="text-bone">{a.abilityName}:</strong> {a.abilityDesc}
                        </div>
                      </div>
                    </div>

                    <div className="flex-shrink-0">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectAircraft(a.id)}
                          disabled={isSel}
                          className={`min-h-[44px] w-full sm:w-auto px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 ${
                            isSel ? 'badge badge-ice cursor-default' : 'btn-action'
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
                          className={`min-h-[44px] w-full sm:w-auto px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 font-mono ${
                            canAfford
                              ? 'btn-primary'
                              : 'bg-[#0b0b0f] border-2 border-[#262630] text-fog cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>&#x20b9; {a.cost.toLocaleString()}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Tab 2: Engineering Upgrades */}
          {tab === 'upgrades' && (
            <section aria-label="Engineering upgrades" className="bg-[#2e2e38] border-2 border-[#2e2e38] grid gap-[2px]">
              {UPGRADES.map((u) => {
                const level = userData.upgrades[u.id] || 0;
                const maxed = level >= u.maxLevel;
                const cost = upgradeCost(u.id, level);
                const affordable = userData.coins >= cost;

                return (
                  <div key={u.id} className="bg-[#0e0e12] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-display font-bold text-base text-bone">{u.name}</span>
                          <span className="font-mono text-xs text-fog">
                            {level}/{u.maxLevel}
                          </span>
                        </div>
                        <p className="text-xs text-ash mt-0.5">{u.desc}</p>
                      </div>

                      <div className="flex-shrink-0">
                        {maxed ? (
                          <span className="badge badge-ice">Max</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpgrade(u.id)}
                            disabled={!affordable}
                            className={`min-h-[44px] px-4 py-2 text-xs font-mono ${
                              affordable
                                ? 'btn-primary'
                                : 'bg-[#0b0b0f] border-2 border-[#262630] text-fog cursor-not-allowed'
                            }`}
                          >
                            +1 // &#x20b9; {cost.toLocaleString()}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Sharp Rectangular Brutalist Level Blocks */}
                    <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
                      {Array.from({ length: u.maxLevel }).map((_, i) => (
                        <div
                          key={i}
                          className={`h-2 ${
                            i < level ? 'bg-[#ff4d00]' : 'bg-[#1c1c24]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Tab 3: Tactical Tech Modules */}
          {tab === 'mods' && (
            <section aria-label="Tactical tech modules" className="bg-[#2e2e38] border-2 border-[#2e2e38] grid gap-[2px]">
              {MODS.map((mod) => {
                const unlocked = userData.unlockedMods.includes(mod.id);
                const isSel = mod.id === userData.selectedMod;
                const canAfford = userData.coins >= mod.cost;
                return (
                  <div
                    key={mod.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                      isSel
                        ? 'bg-[#14141b] border-l-4 border-l-[#ff4d00]'
                        : 'bg-[#0e0e12]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-[#ff4d00] font-bold">
                          {mod.slot}
                        </span>
                        <span className="font-display font-bold text-base text-bone">
                          {mod.name}
                        </span>
                      </div>
                      <p className="text-xs text-ash leading-relaxed">{mod.desc}</p>
                    </div>

                    <div className="flex-shrink-0">
                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => onSelectMod(mod.id)}
                          disabled={isSel}
                          className={`min-h-[44px] w-full sm:w-auto px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 ${
                            isSel ? 'badge badge-ice cursor-default' : 'btn-action'
                          }`}
                        >
                          {isSel && <Check className="w-3.5 h-3.5" />}
                          <span>{isSel ? 'Active' : 'Equip'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockMod(mod.id)}
                          disabled={!canAfford}
                          className={`min-h-[44px] w-full sm:w-auto px-4 py-2 text-xs inline-flex items-center justify-center gap-1.5 font-mono ${
                            canAfford
                              ? 'btn-primary'
                              : 'bg-[#0b0b0f] border-2 border-[#262630] text-fog cursor-not-allowed'
                          }`}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>&#x20b9; {mod.cost.toLocaleString()}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Tab 4: Liveries */}
          {tab === 'skins' && (
            <section
              aria-label="Squadron liveries"
              className="grid sm:grid-cols-2 bg-[#2e2e38] border-2 border-[#2e2e38] gap-[2px]"
            >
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
                    className={`min-h-[76px] p-4 text-left flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSel
                        ? 'bg-[#14141b] border-l-4 border-l-[#ff4d00]'
                        : unlocked
                          ? 'bg-[#0e0e12] hover:bg-[#16161d]'
                          : canAfford
                            ? 'bg-[#0e0e12] hover:bg-[#16161d]'
                            : 'bg-[#0b0b0f] opacity-55 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <AircraftIcon aircraftId={selected.id} skinId={s.id} size={58} />
                      <div className="min-w-0">
                        <div className="font-display font-bold text-sm text-bone truncate">
                          {s.name}
                        </div>
                        <div className="font-mono text-xs text-fog mt-0.5">
                          {unlocked ? (isSel ? 'Active' : 'Unlocked') : `\u20b9 ${s.cost}`}
                        </div>
                      </div>
                    </div>

                    {isSel ? (
                      <span className="badge badge-ice">Active</span>
                    ) : unlocked ? (
                      <span className="font-mono text-xs text-bone underline">Apply</span>
                    ) : (
                      <span className="badge badge-amber">&#x20b9; {s.cost}</span>
                    )}
                  </button>
                );
              })}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
