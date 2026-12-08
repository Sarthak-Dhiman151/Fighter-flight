import { AchievementDef, AircraftDef, ModDef, SkinDef, TacticalModId, UpgradeDef } from './types';

export const GAME_CONFIG = {
  MAX_MISSILES: 100,
  MISSILE_SPAWN_INTERVAL_START: 1.5,   // seconds
  MISSILE_SPAWN_INTERVAL_MIN: 0.32,
  MISSILE_LIFETIME_NORMAL: 10,          // seconds before automatic detonation
  MISSILE_LIFETIME_FAST: 7,
  MISSILE_LIFETIME_SPLITTER: 8.5,
  MISSILE_LIFETIME_STEALTH: 9.5,
  SPLITTER_FUSE_TIME: 4.1,              // seconds before MIRV splits into 3 mini seekers
  NEAR_MISS_RADIUS: 40,                 // close-shave graze threshold (px)
  FLARE_COUNT: 3,
  FLARE_SPEED: 120,
  FLARE_LIFETIME: 4.5,
  FLARE_COOLDOWN: 3.2,
  FLARE_ATTRACTION_RADIUS: 780,
  DIFFICULTY_RAMP: 0.018,               // per second
  SALVO_INTERVAL: 36,                   // seconds between wave events
  SALVO_SIZE: 5,
  RECON_SPAWN_INTERVAL: 23,             // seconds between airspace recon objectives
  RECON_RADIUS: 135,
  RECON_HOLD_TIME: 3.4,                 // seconds inside sector to secure uplink
  RECON_LIFETIME: 22,
  POD_SPAWN_INTERVAL_MIN: 16,           // tactical field pod spawn window
  POD_SPAWN_INTERVAL_MAX: 25,
  POD_LIFETIME: 14,
  SHIELD_DURATION: 12,
  OVERDRIVE_DURATION: 6,
  EMP_RADIUS: 420,
  MAX_PARTICLES: 900,
  PLAYER_RADIUS: 12,
  COIN_MAGNET_RADIUS: 140,
  COIN_LIFETIME: 9,
  PICKUP_CHANCE: 0.34,
  HEALTH_PICKUP_LIFETIME: 12,           // seconds before a health pickup fades
  HEALTH_SPAWN_INTERVAL_MIN: 22,        // rare timed spawn window
  HEALTH_SPAWN_INTERVAL_MAX: 38,
  HEALTH_DROP_CHANCE: 0.025,            // rare chance from destroyed missiles
  BOOST_REGEN: 14,                      // per second
};

export const AIRCRAFT: AircraftDef[] = [
  {
    id: 'tejas',
    name: 'Tejas',
    tag: 'LCA MK-1',
    role: 'Light Combat',
    baseColor: '#c7ccd1',
    accentColor: '#e11d2e',
    glowColor: '#ffb347',
    maxSpeed: 360,
    accel: 0.85,
    turnRate: 3.4,
    armor: 2,
    boostPower: 1.65,
    boostDrain: 26,
    cost: 0,
    abilityId: 'surge',
    abilityName: 'Afterburner Surge',
    abilityDesc: 'Boost power doubled for 3 seconds.',
    abilityCooldown: 14,
    desc: 'The agile light combat aircraft of the IAF. Excellent turn rate and a fiery afterburner.',
  },
  {
    id: 'su30',
    name: 'Su-30MKI',
    tag: 'Super Flanker',
    role: 'Air Superiority',
    baseColor: '#5b6b7c',
    accentColor: '#f5a623',
    glowColor: '#ff6b35',
    maxSpeed: 395,
    accel: 0.62,
    turnRate: 2.6,
    armor: 3,
    boostPower: 1.5,
    boostDrain: 30,
    cost: 600,
    abilityId: 'barrage',
    abilityName: 'BrahMos Barrage',
    abilityDesc: 'Destroy up to 6 nearby missiles instantly.',
    abilityCooldown: 26,
    desc: 'Heavy twin-engine air-superiority fighter. Built tough with a devastating missile barrage.',
  },
  {
    id: 'rafale',
    name: 'Rafale',
    tag: 'Omnirole',
    role: 'Multirole',
    baseColor: '#6e7b8b',
    accentColor: '#4a90d9',
    glowColor: '#5ac8fa',
    maxSpeed: 375,
    accel: 0.78,
    turnRate: 3.0,
    armor: 2,
    boostPower: 1.55,
    boostDrain: 27,
    cost: 1200,
    abilityId: 'jammer',
    abilityName: 'Spectra Jammer',
    abilityDesc: 'All missiles lose their lock for 4 seconds.',
    abilityCooldown: 30,
    desc: 'The omnirole spectre. Balanced in every stat with an electronic warfare jammer.',
  },
  {
    id: 'mig29',
    name: 'MiG-29',
    tag: 'Fulcrum',
    role: 'Interceptor',
    baseColor: '#8f9aa5',
    accentColor: '#34d399',
    glowColor: '#4ade80',
    maxSpeed: 385,
    accel: 0.95,
    turnRate: 2.9,
    armor: 2,
    boostPower: 1.6,
    boostDrain: 24,
    cost: 1800,
    abilityId: 'fastregen',
    abilityName: 'Raptor Fuel',
    // unslop-anything-ignore unverified-claim
    abilityDesc: 'Boost meter regenerates 60% faster, permanently.',
    abilityCooldown: 0,
    desc: 'Legendary interceptor with explosive acceleration and rapid boost recovery.',
  },
  {
    id: 'mirage',
    name: 'Mirage 2000',
    tag: 'Vajra',
    role: 'Interceptor',
    baseColor: '#aab4bd',
    accentColor: '#f43f5e',
    glowColor: '#fda4af',
    maxSpeed: 410,
    accel: 0.7,
    turnRate: 2.8,
    armor: 1,
    boostPower: 1.7,
    boostDrain: 28,
    cost: 2400,
    abilityId: 'topend',
    abilityName: 'Delta Dash',
    abilityDesc: 'Top speed permanently increased by 18%.',
    abilityCooldown: 0,
    desc: 'The Vajra interceptor. The fastest machine in the sky with a razor-sharp delta wing.',
  },
  {
    id: 'jaguar',
    name: 'Jaguar',
    tag: 'Shamsher',
    role: 'Strike',
    baseColor: '#6b7a4f',
    accentColor: '#eab308',
    glowColor: '#facc15',
    maxSpeed: 340,
    accel: 0.55,
    turnRate: 2.3,
    armor: 4,
    boostPower: 1.4,
    boostDrain: 30,
    cost: 3000,
    abilityId: 'flares',
    abilityName: 'Flare Screen',
    abilityDesc: 'Drop decoy flares that missiles chase for 4 seconds.',
    abilityCooldown: 18,
    desc: 'The heavyweight Shamsher strike jet. Soaks up hits and confuses missiles with flares.',
  },
];

export const AIRCRAFT_MAP: Record<string, AircraftDef> = Object.fromEntries(
  AIRCRAFT.map((a) => [a.id, a])
);

export const UPGRADES: UpgradeDef[] = [
  { id: 'engine', name: 'Engine', icon: 'E', desc: '+8% top speed & acceleration per level', maxLevel: 5, baseCost: 250, costGrowth: 1.7 },
  { id: 'agility', name: 'Agility', icon: 'A', desc: '+9% turn rate per level', maxLevel: 5, baseCost: 220, costGrowth: 1.7 },
  { id: 'boost', name: 'Boost Cells', icon: 'B', desc: '+12% boost power & regen per level', maxLevel: 5, baseCost: 300, costGrowth: 1.8 },
  { id: 'armor', name: 'Armor Plating', icon: 'P', desc: '+1 health per level', maxLevel: 5, baseCost: 350, costGrowth: 1.8 },
  { id: 'salvage', name: 'Salvage', icon: 'S', desc: '+25% coins earned per level', maxLevel: 5, baseCost: 400, costGrowth: 1.9 },
];

export const UPGRADE_MAP: Record<string, UpgradeDef> = Object.fromEntries(
  UPGRADES.map((u) => [u.id, u])
);

export const MODS: ModDef[] = [
  {
    id: 'wingtip_dynamo',
    name: 'Wingtip Dynamo',
    slot: 'MOD-01',
    desc: 'Near-misses restore +28 boost and award +3 bonus coins.',
    cost: 0,
  },
  {
    id: 'reactive_hull',
    name: 'Reactive Hull',
    slot: 'MOD-02',
    desc: 'Taking hull damage triggers a 340px shockwave that clears nearby missiles.',
    cost: 450,
  },
  {
    id: 'cryo_flares',
    name: 'IR Decoy Array',
    slot: 'MOD-03',
    desc: 'Flare cooldown shortened to 2.2s and lure range expanded to 1,050px.',
    cost: 650,
  },
  {
    id: 'recon_uplink',
    name: 'Recon Transponder',
    slot: 'MOD-04',
    desc: 'Pickup magnet range doubled to 280px and Recon Sectors capture in 2.3s.',
    cost: 850,
  },
  {
    id: 'overclock_core',
    name: 'Flux Overclock',
    slot: 'MOD-05',
    desc: 'Special ability cooldown multiplied by 0.75x and Shield/Overdrive last +3s.',
    cost: 1100,
  },
];

export const MOD_MAP: Record<TacticalModId, ModDef> = Object.fromEntries(
  MODS.map((m) => [m.id, m])
) as Record<TacticalModId, ModDef>;

export const SKINS: SkinDef[] = [
  { id: 'default', name: 'Squadron Standard', body: '', accent: '', glow: '', cost: 0 },
  { id: 'desert', name: 'Desert Storm', body: '#d8b37a', accent: '#8a5a2b', glow: '#ffd166', cost: 350 },
  { id: 'night', name: 'Night Hawk', body: '#3a4350', accent: '#1d2430', glow: '#8ab4ff', cost: 350 },
  { id: 'jungle', name: 'Jungle Camo', body: '#4c5b3a', accent: '#2e3823', glow: '#a3e635', cost: 350 },
  { id: 'digital', name: 'Digital Blue', body: '#4a6fa5', accent: '#23395d', glow: '#60a5fa', cost: 500 },
];

export const SKIN_MAP: Record<string, SkinDef> = Object.fromEntries(
  SKINS.map((s) => [s.id, s])
);

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_sortie', name: 'First Sortie', desc: 'Survive 30 seconds', icon: 'A', check: (s) => s.survivalTime >= 30 },
  { id: 'century', name: 'Century Club', desc: 'Destroy 100 missiles', icon: 'C', check: (s) => s.kills >= 100 },
  { id: 'ace', name: 'Fighter Ace', desc: 'Survive 2 minutes', icon: 'E', check: (s) => s.survivalTime >= 120 },
  { id: 'legend', name: 'Sky Legend', desc: 'Survive 5 minutes', icon: 'L', check: (s) => s.survivalTime >= 300 },
  { id: 'wealthy', name: 'War Chest', desc: 'Collect 250 total coins', icon: 'W', check: (s) => s.coinsCollected >= 250 },
  { id: 'chain', name: 'Chain Reaction', desc: 'Destroy 4 missiles in one chain', icon: 'R', check: (s) => s.maxChain >= 4 },
  { id: 'untouchable', name: 'Untouchable', desc: 'Survive 60s without damage', icon: 'U', check: (s) => s.survivalTime >= 60 && s.damageTaken === 0 },
  { id: 'veteran', name: 'Veteran Pilot', desc: 'Play 10 missions total', icon: 'V', check: (s) => s.missionsPlayed >= 10 },
  { id: 'collector', name: 'Collector', desc: 'Unlock 3 aircraft', icon: 'K', check: (s) => s.unlockedAircraft >= 3 },
  { id: 'maxed', name: 'Master Engineer', desc: 'Max out any upgrade', icon: 'M', check: (s) => s.maxUpgradeLevel >= 5 },
  { id: 'daredevil', name: 'Razor Wing', desc: 'Pull off 8 near-misses in one sortie', icon: 'N', check: (s) => s.nearMisses >= 8 },
  { id: 'recon_ace', name: 'Sector Control', desc: 'Secure 2 Recon Sectors in one sortie', icon: 'S', check: (s) => s.reconCompleted >= 2 },
  { id: 'contract_pro', name: 'Squadron Ops', desc: 'Complete 5 Sortie Directives', icon: 'D', check: (s) => s.directivesCompleted >= 5 },
  { id: 'officer', name: 'Wing Commander', desc: 'Reach Pilot Rank 4', icon: 'O', check: (s) => s.rankLevel >= 4 },
];

// Mission length for TIME mode (seconds)
export const TIME_MODE_DURATION = 60;

export const FORMAT = {
  time(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  },
};
