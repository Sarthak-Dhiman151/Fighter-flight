import { AIRCRAFT, MODS, SKINS, UPGRADES } from './constants';
import { nativeStorage } from './platform';
import { ensureThreeDirectives } from './progression';
import { JoystickSide, TacticalModId, UserData } from './types';

const KEY = 'akash_rakshak_save_v1';

export const DEFAULT_DATA: UserData = {
  version: 1,
  coins: 0,
  xp: 0,
  bestScore: 0,
  bestTime: 0,
  totalKills: 0,
  totalCoins: 0,
  totalNearMisses: 0,
  totalReconSectors: 0,
  directivesCompleted: 0,
  missionsPlayed: 0,
  bestPerMode: { ENDLESS: 0, TIME: 0, HARDCORE: 0, TRAINING: 0 },
  unlockedAircraft: ['tejas'],
  selectedAircraft: 'tejas',
  upgrades: { engine: 0, agility: 0, boost: 0, armor: 0, salvage: 0 },
  unlockedMods: ['wingtip_dynamo'],
  selectedMod: 'wingtip_dynamo',
  unlockedSkins: ['default'],
  selectedSkin: 'default',
  unlockedAchievements: [],
  directives: [],
  lastSupplyDate: '',
  supplyStreak: 0,
  lastFreeRerollDate: '',
  settings: {
    sfxVolume: 0.8,
    musicVolume: 0.5,
    quality: 'high',
    joystickSide: 'left',
    haptics: true,
  },
  muted: false,
};

function sanitizeParsed(parsed: Partial<UserData>): UserData {
  const merged: UserData = {
    ...DEFAULT_DATA,
    ...parsed,
    upgrades: { ...DEFAULT_DATA.upgrades, ...(parsed.upgrades || {}) },
    settings: { ...DEFAULT_DATA.settings, ...(parsed.settings || {}) },
    bestPerMode: { ...DEFAULT_DATA.bestPerMode, ...(parsed.bestPerMode || {}) },
  };
  // Old or manually edited saves should never be able to poison the game loop.
  merged.coins = finiteAtLeast(merged.coins, 0);
  merged.xp = finiteAtLeast(merged.xp, 0);
  merged.bestScore = finiteAtLeast(merged.bestScore, 0);
  merged.bestTime = finiteAtLeast(merged.bestTime, 0);
  merged.totalKills = finiteAtLeast(merged.totalKills, 0);
  merged.totalCoins = finiteAtLeast(merged.totalCoins, 0);
  merged.totalNearMisses = finiteAtLeast(merged.totalNearMisses, 0);
  merged.totalReconSectors = finiteAtLeast(merged.totalReconSectors, 0);
  merged.directivesCompleted = finiteAtLeast(merged.directivesCompleted, 0);
  merged.missionsPlayed = finiteAtLeast(merged.missionsPlayed, 0);

  const aircraftIds = new Set(AIRCRAFT.map((aircraft) => aircraft.id));
  const skinIds = new Set(SKINS.map((skin) => skin.id));
  const modIds = new Set<TacticalModId>(MODS.map((mod) => mod.id));

  merged.unlockedAircraft = validStringArray(merged.unlockedAircraft, DEFAULT_DATA.unlockedAircraft).filter((id) => aircraftIds.has(id));
  merged.unlockedSkins = validStringArray(merged.unlockedSkins, DEFAULT_DATA.unlockedSkins).filter((id) => skinIds.has(id));
  merged.unlockedMods = validStringArray(merged.unlockedMods, DEFAULT_DATA.unlockedMods).filter((id): id is TacticalModId => modIds.has(id as TacticalModId));

  if (!merged.unlockedAircraft.includes('tejas')) merged.unlockedAircraft.unshift('tejas');
  if (!merged.unlockedSkins.includes('default')) merged.unlockedSkins.unshift('default');
  if (!merged.unlockedMods.includes('wingtip_dynamo')) merged.unlockedMods.unshift('wingtip_dynamo');

  merged.unlockedAchievements = validStringArray(merged.unlockedAchievements, []);
  merged.selectedAircraft =
    merged.unlockedAircraft.includes(merged.selectedAircraft) && aircraftIds.has(merged.selectedAircraft)
      ? merged.selectedAircraft
      : 'tejas';
  merged.selectedSkin =
    merged.unlockedSkins.includes(merged.selectedSkin) && skinIds.has(merged.selectedSkin)
      ? merged.selectedSkin
      : 'default';
  merged.selectedMod =
    merged.unlockedMods.includes(merged.selectedMod) && modIds.has(merged.selectedMod)
      ? merged.selectedMod
      : 'wingtip_dynamo';

  merged.directives = ensureThreeDirectives(parsed.directives);
  merged.lastSupplyDate = typeof merged.lastSupplyDate === 'string' ? merged.lastSupplyDate : '';
  merged.supplyStreak = Math.floor(finiteAtLeast(merged.supplyStreak, 0));
  merged.lastFreeRerollDate = typeof merged.lastFreeRerollDate === 'string' ? merged.lastFreeRerollDate : '';

  for (const key of Object.keys(DEFAULT_DATA.upgrades)) {
    const level = Number(merged.upgrades[key]);
    merged.upgrades[key] = Number.isFinite(level) ? Math.max(0, Math.min(5, Math.floor(level))) : 0;
  }
  merged.settings.sfxVolume = clamp01(merged.settings.sfxVolume);
  merged.settings.musicVolume = clamp01(merged.settings.musicVolume);
  merged.settings.quality = merged.settings.quality === 'low' ? 'low' : 'high';
  merged.settings.joystickSide = validJoystickSide(merged.settings.joystickSide);
  merged.settings.haptics = typeof merged.settings.haptics === 'boolean' ? merged.settings.haptics : true;
  for (const key of Object.keys(DEFAULT_DATA.bestPerMode)) {
    merged.bestPerMode[key as keyof UserData['bestPerMode']] = finiteAtLeast(
      merged.bestPerMode[key as keyof UserData['bestPerMode']],
      0,
    );
  }
  return merged;
}

export function loadData(): UserData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return cloneDefault();
    return sanitizeParsed(JSON.parse(raw) as Partial<UserData>);
  } catch {
    return cloneDefault();
  }
}

/**
 * Hydrate save data from Capacitor native SharedPreferences on Android.
 * Protects player progression if Android clears WebView cache storage.
 */
export async function hydrateNativeData(): Promise<UserData | null> {
  const nativeRaw = await nativeStorage.read(KEY);
  if (nativeRaw) {
    try {
      const hydrated = sanitizeParsed(JSON.parse(nativeRaw) as Partial<UserData>);
      try {
        localStorage.setItem(KEY, JSON.stringify(hydrated));
      } catch {
        // ignore WebView storage failure
      }
      return hydrated;
    } catch {
      return null;
    }
  }
  // Seed native preferences from existing localStorage if present
  try {
    const localRaw = localStorage.getItem(KEY);
    if (localRaw) {
      await nativeStorage.write(KEY, localRaw);
    }
  } catch {
    // ignore
  }
  return null;
}

function cloneDefault(): UserData {
  return sanitizeParsed({});
}

function validJoystickSide(value: unknown): JoystickSide {
  return value === 'right' ? 'right' : 'left';
}

function finiteAtLeast(value: unknown, fallback: number): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(fallback, numeric) : fallback;
}

function clamp01(value: unknown): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? Math.max(0, Math.min(1, numeric)) : 0;
}

function validStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const result = value.filter((item): item is string => typeof item === 'string');
  return result.length > 0 ? [...new Set(result)] : [...fallback];
}

export function saveData(data: UserData) {
  const serialized = JSON.stringify(data);
  try {
    localStorage.setItem(KEY, serialized);
  } catch {
    // storage unavailable (private mode) — ignore
  }
  void nativeStorage.write(KEY, serialized);
}

export function resetData(): UserData {
  const fresh = cloneDefault();
  saveData(fresh);
  return fresh;
}

export function upgradeCost(id: string, level: number): number {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  return Math.round(def.baseCost * Math.pow(def.costGrowth, level));
}

export function aircraftCost(id: string): number {
  const def = AIRCRAFT.find((a) => a.id === id);
  return def ? def.cost : 0;
}

export function skinCost(id: string): number {
  const def = SKINS.find((s) => s.id === id);
  return def ? def.cost : 0;
}

export function modCost(id: TacticalModId): number {
  const def = MODS.find((m) => m.id === id);
  return def ? def.cost : 0;
}
