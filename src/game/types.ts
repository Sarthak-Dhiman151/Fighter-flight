// Shared type definitions for Akash Rakshak

export type GameMode = 'ENDLESS' | 'TIME' | 'HARDCORE' | 'TRAINING';
export type Screen = 'menu' | 'ops' | 'hangar' | 'game' | 'achievements' | 'settings';
export type JoystickSide = 'left' | 'right';

export type TacticalModId =
  | 'wingtip_dynamo'
  | 'reactive_hull'
  | 'cryo_flares'
  | 'recon_uplink'
  | 'overclock_core';

export interface ModDef {
  id: TacticalModId;
  name: string;
  slot: string;
  desc: string;
  cost: number;
}

export type DirectiveMetric =
  | 'run_chain'
  | 'run_near_miss'
  | 'run_recon'
  | 'run_survive'
  | 'run_no_hit_time'
  | 'run_hardcore_score'
  | 'total_kills'
  | 'total_flares'
  | 'total_pods'
  | 'total_coins'
  | 'total_recon';

export interface ActiveDirective {
  id: string;
  templateId: string;
  title: string;
  desc: string;
  metric: DirectiveMetric;
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
}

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
  nearMisses: number;        // near misses this run
  reconCompleted: number;    // recon sectors secured this run
  directivesCompleted: number; // lifetime directives completed
  rankLevel: number;         // current pilot rank level
}

export interface UserData {
  version: number;
  coins: number;
  xp: number;
  bestScore: number;
  bestTime: number;
  totalKills: number;
  totalCoins: number;
  totalNearMisses: number;
  totalReconSectors: number;
  directivesCompleted: number;
  missionsPlayed: number;
  bestPerMode: Record<GameMode, number>;
  unlockedAircraft: string[];
  selectedAircraft: string;
  upgrades: Record<string, number>;
  unlockedMods: TacticalModId[];
  selectedMod: TacticalModId;
  unlockedSkins: string[];
  selectedSkin: string;
  unlockedAchievements: string[];
  directives: ActiveDirective[];
  lastSupplyDate: string;
  supplyStreak: number;
  lastFreeRerollDate: string;
  settings: {
    sfxVolume: number;
    musicVolume: number;
    quality: 'high' | 'low';
    joystickSide: JoystickSide;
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
