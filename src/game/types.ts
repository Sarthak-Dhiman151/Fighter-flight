// Shared type definitions for Akash Rakshak

export type GameMode = 'ENDLESS' | 'TIME' | 'HARDCORE' | 'TRAINING';
export type Screen = 'menu' | 'hangar' | 'game' | 'achievements' | 'settings';
export type TouchControlMode = 'joystick' | 'split' | 'follow';

export interface AircraftDef {
  id: string;
  name: string;
  tag: string;
  role: string;
  baseColor: string;
  accentColor: string;
  glowColor: string;
  maxSpeed: number;      // base top speed (px/s)
  accel: number;         // 0..1 approach factor
  turnRate: number;      // rad/s
  armor: number;         // hits survived
  boostPower: number;    // speed multiplier while boosting
  boostDrain: number;    // boost meter drain per second
  cost: number;          // unlock cost in coins
  abilityId: string;
  abilityName: string;
  abilityDesc: string;
  abilityCooldown: number; // seconds
  desc: string;
}

export interface UpgradeDef {
  id: string;
  name: string;
  icon: string;
  desc: string;
  maxLevel: number;
  baseCost: number;
  costGrowth: number;
}

export interface SkinDef {
  id: string;
  name: string;
  body: string;
  accent: string;
  glow: string;
  cost: number;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  icon: string;
  check: (stats: RunStats) => boolean;
}

export interface RunStats {
  survivalTime: number;      // seconds this run
  kills: number;             // cumulative lifetime kills
  coinsCollected: number;    // cumulative lifetime coins
  maxChain: number;          // best chain this run
  damageTaken: number;       // damage this run
  missionsPlayed: number;    // lifetime missions
  unlockedAircraft: number;  // aircraft unlocked
  maxUpgradeLevel: number;   // highest upgrade level owned
}

export interface UserData {
  version: number;
  coins: number;
  bestScore: number;
  bestTime: number;
  totalKills: number;
  totalCoins: number;
  missionsPlayed: number;
  bestPerMode: Record<GameMode, number>;
  unlockedAircraft: string[];
  selectedAircraft: string;
  upgrades: Record<string, number>;
  unlockedSkins: string[];
  selectedSkin: string;
  unlockedAchievements: string[];
  settings: {
    sfxVolume: number;
    musicVolume: number;
    quality: 'high' | 'low';
    touchControl: TouchControlMode;
    haptics: boolean;
  };
  muted: boolean;
}

export interface EngineStats {
  maxSpeed: number;
  accel: number;
  turnRate: number;
  armor: number;
  boostPower: number;
  boostDrain: number;
  coinBonus: number;
}
