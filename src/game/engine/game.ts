import { AIRCRAFT_MAP, FORMAT, GAME_CONFIG, SKIN_MAP, TIME_MODE_DURATION } from '../constants';
import { getRankInfo } from '../progression';
import { GameMode, TacticalModId, UserData } from '../types';
import { input } from '../input';
import { audio } from '../audio';
import { haptics } from '../platform';
import { Player } from './player';
import { Missile, MissileKind } from './missile';
import { ParticleSystem } from './particles';
import { Background } from './background';

export interface HudState {
  score: number;
  time: number;
  missiles: number;
  coins: number;
  boost: number;
  maxBoost: number;
  health: number;
  maxHealth: number;
  speedRatio: number;
  warning: number;      // 0..1 warning intensity
  bestScore: number;
  modeLabel: string;
  abilityId: string;
  abilityReady: boolean;
  abilityCooldownLeft: number;
  abilityCooldown: number;
  abilityName: string;
  flareReady: boolean;
  flareCooldownLeft: number;
  flareCooldown: number;
  combo: number;
  threatTier: number;
  shieldLeft: number;
  overdriveLeft: number;
  nearMisses: number;
  reconCompleted: number;
}

export interface RunResult {
  score: number;
  time: number;
  kills: number;
  coins: number;
  maxChain: number;
  damageTaken: number;
  nearMisses: number;
  reconCompleted: number;
  flareIntercepts: number;
  podsCollected: number;
  best: boolean;
  mode: GameMode;
  completed: boolean;
}

type PickupKind = 'coin' | 'health' | 'shield' | 'emp' | 'overdrive';

interface Pickup {
  x: number;
  y: number;
  life: number;
  vx: number;
  vy: number;
  kind: PickupKind;
}

interface Flare { x: number; y: number; vx: number; vy: number; life: number; heat: number; }
interface Popup { x: number; y: number; text: string; color: string; life: number; vy: number; }
interface Shockwave { x: number; y: number; radius: number; maxRadius: number; life: number; maxLife: number; color: string; }
interface ReconZone { x: number; y: number; radius: number; progress: number; holdRequired: number; life: number; }

const MODE_CONFIG: Record<GameMode, { label: string; speedMult: number; spawnMult: number; coinMult: number; invincible: boolean; duration: number }> = {
  ENDLESS: { label: 'ENDLESS SURVIVAL', speedMult: 1, spawnMult: 1, coinMult: 1, invincible: false, duration: Infinity },
  TIME: { label: 'TIME SPRINT', speedMult: 1, spawnMult: 1.15, coinMult: 1.25, invincible: false, duration: TIME_MODE_DURATION },
  HARDCORE: { label: 'HARDCORE', speedMult: 1.35, spawnMult: 1.3, coinMult: 2, invincible: false, duration: Infinity },
  TRAINING: { label: 'TRAINING', speedMult: 0.65, spawnMult: 0.65, coinMult: 0.5, invincible: true, duration: Infinity },
};

export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private mode: GameMode;
  private userData: UserData;
  private modId: TacticalModId;
  private commandBonusMult: number;
  private onHud: (h: HudState) => void;
  private onGameOver: (r: RunResult) => void;

  private player: Player;
  private missiles: Missile[] = [];
  private pickups: Pickup[] = [];
  private flares: Flare[] = [];
  private popups: Popup[] = [];
  private shockwaves: Shockwave[] = [];
  private reconZone: ReconZone | null = null;
  private particles = new ParticleSystem();
  private background = new Background();

  private rafId = 0;
  private lastTime = 0;
  private running = false;
  private over = false;
  private paused = false;

  private time = 0;
  private score = 0;
  private coins = 0;
  private kills = 0;
  private maxChain = 0;
  private damageTaken = 0;
  private nearMisses = 0;
  private reconCompleted = 0;
  private flareIntercepts = 0;
  private podsCollected = 0;

  private spawnTimer = 0;
  private salvoTimer = GAME_CONFIG.SALVO_INTERVAL;
  private salvoCount = 0;
  private reconTimer = 8; // First recon objective appears early so every run has an immediate target
  private podTimer = 13;
  private warnTimer = 0;
  private hudTimer = 0;
  private deathTimer = -1;
  private combo = 0;
  private comboTimeout = 0;
  private survivalCoinTimer = 0;

  private camX = 0;
  private camY = 0;
  private trauma = 0;
  private jammerTimer = 0;
  private bannerText = '';
  private bannerColor = '#ff4d00';
  private bannerTimer = 0;
  private completed = false;
  private hudWarning = 0;
  private readonly missileCap: number;
  private readonly lowPerformance: boolean;
  private flareCooldown = 0;
  private readonly flareCooldownMax: number;
  private readonly flareAttractRadius: number;
  private healthSpawnTimer = 0;
  private healthDropRoll = 0;
  private viewW = 1280;
  private viewH = 720;
  private touchHud = false;

  constructor(
    canvas: HTMLCanvasElement,
    mode: GameMode,
    userData: UserData,
    onHud: (h: HudState) => void,
    onGameOver: (r: RunResult) => void,
  ) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('no 2d context');
    this.ctx = ctx;
    this.mode = mode;
    this.userData = userData;
    this.modId = userData.selectedMod || 'wingtip_dynamo';
    this.commandBonusMult = getRankInfo(userData.xp || 0).commandBonusMult;
    this.onHud = onHud;
    this.onGameOver = onGameOver;

    const deviceMemory = Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8);
    const cores = navigator.hardwareConcurrency || 8;
    this.lowPerformance = userData.settings.quality === 'low' || deviceMemory <= 3 || cores <= 2;
    this.missileCap = this.lowPerformance ? 48 : 82;

    this.flareCooldownMax = this.modId === 'cryo_flares' ? 2.2 : GAME_CONFIG.FLARE_COOLDOWN;
    this.flareAttractRadius = this.modId === 'cryo_flares' ? 1050 : GAME_CONFIG.FLARE_ATTRACTION_RADIUS;

    const def = AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas;
    const skin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;
    this.player = new Player(0, 0, def, userData.upgrades, skin, this.modId, this.commandBonusMult);
    this.camX = this.player.x;
    this.camY = this.player.y;
  }

  private get threatTier(): number {
    return Math.min(5, 1 + Math.floor(this.time / 40));
  }

  private get scoreMult(): number {
    return (this.player.overdriveTimer > 0 ? 2 : 1) * this.commandBonusMult;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    audio.unlock();
    audio.startEngine();
    if (!this.lowPerformance) audio.startMusic();
    this.rafId = requestAnimationFrame(this.loop);
  }

  pause() {
    if (!this.running || this.paused) return;
    this.paused = true;
    cancelAnimationFrame(this.rafId);
    audio.stopMusic();
  }

  resume() {
    if (!this.running || !this.paused) return;
    this.paused = false;
    this.lastTime = performance.now();
    if (!this.lowPerformance) audio.startMusic();
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy() {
    this.running = false;
    this.paused = false;
    cancelAnimationFrame(this.rafId);
    audio.stopEngine();
    audio.stopMusic();
  }

  private showBanner(text: string, color: string, duration = 2.1) {
    this.bannerText = text;
    this.bannerColor = color;
    this.bannerTimer = duration;
  }

  private spawnShockwave(x: number, y: number, maxRadius: number, color: string, duration = 0.42) {
    this.shockwaves.push({
      x,
      y,
      radius: 14,
      maxRadius,
      life: duration,
      maxLife: duration,
      color,
    });
  }

  private loop = (now: number) => {
    if (!this.running || this.paused) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    try {
      this.update(dt);
      this.render();
    } catch (error) {
      console.error('Akash Rakshak runtime recovery:', error);
      this.failSafeGameOver();
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  // ============ UPDATE ============
  private update(dt: number) {
    const prevTier = this.threatTier;
    this.time += dt;
    if (this.threatTier > prevTier && this.player.alive && this.mode !== 'TRAINING') {
      this.showBanner(`THREAT TIER ${this.threatTier}`, '#ff4d00', 1.8);
      audio.warning();
    }

    const cfg = MODE_CONFIG[this.mode];

    // input
    const joy = input.joystick;
    this.player.update(dt, {
      left: input.left,
      right: input.right,
      brake: input.brake,
      boost: input.boost,
      joyDx: joy.dx,
      joyDy: joy.dy,
      joyMag: joy.mag,
      joyActive: joy.active,
    });
    if (input.consumeAbility()) this.useAbility();
    this.flareCooldown = Math.max(0, this.flareCooldown - dt);
    if (input.consumeFlare()) this.fireFlare();

    // audio engine hum
    audio.setEngineSpeed(this.player.boosting ? 1 : this.player.speedRatio * 0.75 + 0.25);

    // exhaust particles + contrail
    const boost = this.player.boosting;
    const ex = this.player.x - Math.cos(this.player.angle) * 16;
    const ey = this.player.y - Math.sin(this.player.angle) * 16;
    const exhaustGlow = this.player.overdriveTimer > 0 ? '#ff4d00' : this.player.def.glowColor;
    this.particles.engineExhaust(ex, ey, this.player.angle, boost, exhaustGlow);
    if (boost && Math.random() < 0.4) this.particles.contrail(this.player.x, this.player.y);

    // pause handling
    if (input.consumePause() && !this.over && this.deathTimer < 0) {
      this.onPauseRequested();
    }

    // ---- difficulty ----
    const diff = cfg.speedMult * (1 + this.time * GAME_CONFIG.DIFFICULTY_RAMP);
    const spawnInterval = Math.max(
      GAME_CONFIG.MISSILE_SPAWN_INTERVAL_MIN,
      GAME_CONFIG.MISSILE_SPAWN_INTERVAL_START - this.time * 0.022,
    ) / cfg.spawnMult;

    // ---- spawning ----
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.missiles.length < this.missileCap && this.player.alive) {
      this.spawnMissile(diff, this.time);
      this.spawnTimer = spawnInterval * (0.7 + Math.random() * 0.6);
    }

    // tactical wave event
    this.salvoTimer -= dt;
    if (this.salvoTimer <= 0 && this.player.alive && this.mode !== 'TRAINING') {
      this.launchTacticalWave(diff);
      this.salvoTimer = GAME_CONFIG.SALVO_INTERVAL * (0.82 + Math.random() * 0.42);
    }

    // ---- Recon Sector Airspace Objective ----
    this.updateReconZone(dt);

    // ---- Tactical Field Pods ----
    this.podTimer -= dt;
    if (this.podTimer <= 0 && this.player.alive) {
      this.podTimer = GAME_CONFIG.POD_SPAWN_INTERVAL_MIN +
        Math.random() * (GAME_CONFIG.POD_SPAWN_INTERVAL_MAX - GAME_CONFIG.POD_SPAWN_INTERVAL_MIN);
      const activePods = this.pickups.filter((p) => p.kind === 'shield' || p.kind === 'emp' || p.kind === 'overdrive').length;
      if (activePods < 2 && this.pickups.length < 40) {
        this.spawnTacticalPod();
      }
    }

    // ---- missiles (multi-phase to prevent mid-iteration index shifts & false player hits) ----
    const jammed = this.jammerTimer > 0;
    const initialDetonations: Missile[] = [];
    const newlySpawnedChildren: Missile[] = [];
    const flareRadiusSq = this.flareAttractRadius * this.flareAttractRadius;

    // Phase 1: Advance all missiles, handle MIRV splits, cull far offscreen, and detect lifetime expiry & flare intercepts.
    for (let i = 0; i < this.missiles.length; i++) {
      const m = this.missiles[i];
      if (!m || !m.active) continue;

      let tx = this.player.x;
      let ty = this.player.y;
      let targetFlare: Flare | null = null;
      let nearestFlare = flareRadiusSq;

      for (let fIndex = 0; fIndex < this.flares.length; fIndex++) {
        const f = this.flares[fIndex];
        if (f.life <= 0 || f.heat <= 0.05) continue;
        const flareDistance = distSq(m.x, m.y, f.x, f.y);
        if (flareDistance < nearestFlare) {
          nearestFlare = flareDistance;
          targetFlare = f;
          tx = f.x;
          ty = f.y;
        }
      }

      const expired = m.update(dt, tx, ty, !jammed);
      if (m.smokeTimer <= 0) {
        this.particles.missileTrail(m.x, m.y, m.trailColor);
        m.smokeTimer = m.kind === 'stealth' ? 0.07 : 0.03;
      } else {
        m.smokeTimer -= dt;
      }

      if (distSq(m.x, m.y, this.player.x, this.player.y) > 2400 * 2400) {
        m.active = false;
        continue;
      }

      // MIRV Splitter warhead splits into 3 mini dart seekers when fuse elapses
      if (m.shouldSplit && this.missiles.length + newlySpawnedChildren.length < this.missileCap + 6) {
        m.hasSplit = true;
        m.active = false;
        this.particles.smallBurst(m.x, m.y, '#fbbf24');
        audio.flareDeploy();
        this.popups.push({ x: m.x, y: m.y, text: 'MIRV SPLIT', color: '#f43f5e', life: 0.75, vy: -34 });
        const aimBase = Math.atan2(ty - m.y, tx - m.x);
        const offsets = [-0.38, 0, 0.38];
        for (const off of offsets) {
          const child = new Missile(
            m.x + Math.cos(aimBase + off) * 10,
            m.y + Math.sin(aimBase + off) * 10,
            aimBase + off,
            m.speed * 1.05,
            m.maxSpeed * 1.2,
            Math.min(3.2, m.turnRate * 1.15),
            'fast',
          );
          newlySpawnedChildren.push(child);
        }
        continue;
      }

      if (expired) {
        m.active = false;
        initialDetonations.push(m);
        continue;
      }

      if (
        targetFlare &&
        targetFlare.life > 0 &&
        minRelativeDistSq(m.prevX, m.prevY, m.x, m.y, targetFlare.x, targetFlare.y, targetFlare.x, targetFlare.y) < 22 * 22
      ) {
        targetFlare.life = 0;
        targetFlare.heat = 0;
        this.flareIntercepts++;
        this.particles.flare(targetFlare.x, targetFlare.y);
        this.particles.explosion(targetFlare.x, targetFlare.y, '#ffd166', 0.65);
        m.active = false;
        initialDetonations.push(m);
      }
    }

    if (newlySpawnedChildren.length > 0) {
      this.missiles.push(...newlySpawnedChildren);
    }

    // Phase 2: Resolve all missile-vs-missile collisions (60Hz swept) BEFORE checking player hits.
    const collidingSet = new Set<Missile>();
    for (let i = 0; i < this.missiles.length; i++) {
      const m1 = this.missiles[i];
      if (!m1 || !m1.active) continue;
      for (let j = i + 1; j < this.missiles.length; j++) {
        const m2 = this.missiles[j];
        if (!m2 || !m2.active) continue;
        const hitRadius = m1.radius + m2.radius + 3;
        if (minRelativeDistSq(m1.prevX, m1.prevY, m1.x, m1.y, m2.prevX, m2.prevY, m2.x, m2.y) < hitRadius * hitRadius) {
          collidingSet.add(m1);
          collidingSet.add(m2);
        }
      }
    }
    for (const m of collidingSet) {
      if (m.active) {
        m.active = false;
        initialDetonations.push(m);
      }
    }

    // Detonate all collided/expired/flare-intercepted missiles and propagate 74px chain blast waves.
    if (initialDetonations.length > 0) {
      this.detonateMissiles(initialDetonations, true);
    }

    // Phase 3: Check player collision AND Near-Miss grazing against surviving missiles.
    if (this.player.alive) {
      const nearZoneSq = GAME_CONFIG.NEAR_MISS_RADIUS * GAME_CONFIG.NEAR_MISS_RADIUS;
      const nearExitSq = (GAME_CONFIG.NEAR_MISS_RADIUS + 4) * (GAME_CONFIG.NEAR_MISS_RADIUS + 4);

      for (let i = 0; i < this.missiles.length; i++) {
        const m = this.missiles[i];
        if (!m || !m.active) continue;
        const d2 = distSq(m.x, m.y, this.player.x, this.player.y);
        const hitDist = m.radius + GAME_CONFIG.PLAYER_RADIUS;

        if (!cfg.invincible && this.player.invuln <= 0 && d2 < hitDist * hitDist) {
          m.active = false;
          const outcome = this.player.resolveImpact();
          if (outcome === 'shield') {
            // Shield absorbs hit and shatters in a counter-shockwave
            this.spawnShockwave(this.player.x, this.player.y, 260, '#38bdf8', 0.38);
            this.detonateRadius(this.player.x, this.player.y, 260, true);
            this.trauma = Math.min(1, this.trauma + 0.32);
            this.popups.push({ x: this.player.x, y: this.player.y - 18, text: 'SHIELD BLOCK', color: '#38bdf8', life: 1, vy: -42 });
            audio.shieldBreak();
            haptics.ability();
          } else if (outcome === 'hull') {
            this.particles.explosion(this.player.x, this.player.y, '#ff6b35', 1.4);
            this.trauma = Math.min(1, this.trauma + 0.55);
            audio.hit();
            haptics.hit();
            this.damageTaken++;
            this.combo = 0;

            // Reactive Hull mod: automatic defensive blast when taking hull damage
            if (this.modId === 'reactive_hull' && this.player.alive) {
              this.spawnShockwave(this.player.x, this.player.y, 340, '#ff4d00', 0.42);
              this.detonateRadius(this.player.x, this.player.y, 340, true);
              this.popups.push({ x: this.player.x, y: this.player.y - 22, text: 'REACTIVE BLAST', color: '#ff4d00', life: 1, vy: -42 });
            }

            if (!this.player.alive) this.beginDeath();
          }
          break;
        }

        // Near-Miss tracking: enter close-shave zone, then award graze as missile clears past the wing
        if (!m.grazed && this.player.invuln <= 0) {
          if (d2 < nearZoneSq) {
            m.enteredNearZone = true;
          } else if (m.enteredNearZone && d2 >= nearExitSq) {
            m.grazed = true;
            this.awardNearMiss(m.x, m.y);
          }
        }
      }
    }

    // Compact surviving missiles cleanly once per frame
    if (this.missiles.some((m) => !m.active)) {
      this.missiles = this.missiles.filter((m) => m.active);
    }

    // shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const p = 1 - Math.max(0, sw.life / sw.maxLife);
      sw.radius = 14 + (sw.maxRadius - 14) * (1 - Math.pow(1 - p, 3));
      if (sw.life <= 0) this.shockwaves.splice(i, 1);
    }

    // flares
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.98;
      f.vy *= 0.98;
      f.life -= dt;
      f.heat = Math.max(0, f.heat - dt / GAME_CONFIG.FLARE_LIFETIME);
      if (f.life <= 0) this.flares.splice(i, 1);
    }

    // pickups
    const baseMagnet = this.modId === 'recon_uplink'
      ? GAME_CONFIG.COIN_MAGNET_RADIUS * 2
      : GAME_CONFIG.COIN_MAGNET_RADIUS;
    const magnetRadius = this.player.overdriveTimer > 0 ? baseMagnet * 2.2 : baseMagnet;
    const magnetSq = magnetRadius * magnetRadius;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      const d2 = distSq(p.x, p.y, this.player.x, this.player.y);
      if (d2 < magnetSq && this.player.alive) {
        const d = Math.sqrt(d2) || 1;
        p.x += ((this.player.x - p.x) / d) * 300 * dt;
        p.y += ((this.player.y - p.y) / d) * 300 * dt;
      }
      if (d2 < 28 * 28 && this.player.alive) {
        this.collectPickup(p);
        this.pickups.splice(i, 1);
        continue;
      }
      if (p.life <= 0) this.pickups.splice(i, 1);
    }

    // Rare health powerup spawns on a slow timer while the hull is damaged.
    this.healthSpawnTimer -= dt;
    if (this.healthSpawnTimer <= 0) {
      this.healthSpawnTimer = GAME_CONFIG.HEALTH_SPAWN_INTERVAL_MIN +
        Math.random() * (GAME_CONFIG.HEALTH_SPAWN_INTERVAL_MAX - GAME_CONFIG.HEALTH_SPAWN_INTERVAL_MIN);
      const healthPickups = this.pickups.filter((p) => p.kind === 'health').length;
      if (this.player.alive && this.player.health < this.player.maxHealth && healthPickups < 2 && this.pickups.length < 40) {
        const angle = Math.random() * Math.PI * 2;
        const dist = 170 + Math.random() * 280;
        this.pickups.push({
          x: this.player.x + Math.cos(angle) * dist,
          y: this.player.y + Math.sin(angle) * dist,
          life: GAME_CONFIG.HEALTH_PICKUP_LIFETIME,
          vx: 0,
          vy: 0,
          kind: 'health',
        });
      }
    }

    // Small chance a destroyed missile leaves a medkit behind.
    if (this.healthDropRoll > 0) {
      this.healthDropRoll -= dt;
      if (this.healthDropRoll <= 0) {
        this.healthDropRoll = 0;
        if (this.player.alive && this.player.health < this.player.maxHealth &&
            this.pickups.filter((p) => p.kind === 'health').length < 2) {
          const angle = Math.random() * Math.PI * 2;
          const dist = 60 + Math.random() * 120;
          this.pickups.push({
            x: this.player.x + Math.cos(angle) * dist,
            y: this.player.y + Math.sin(angle) * dist,
            life: GAME_CONFIG.HEALTH_PICKUP_LIFETIME,
            vx: (Math.random() - 0.5) * 40,
            vy: (Math.random() - 0.5) * 40,
            kind: 'health',
          });
        }
      }
    }

    // popups
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y += p.vy * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }

    // combo timer
    if (this.comboTimeout > 0) {
      this.comboTimeout -= dt;
      if (this.comboTimeout <= 0) this.combo = 0;
    }

    this.particles.update(dt);
    this.background.update(dt);
    this.jammerTimer = Math.max(0, this.jammerTimer - dt);
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    // camera
    const lookAhead = 90 * this.player.speedRatio;
    const targetX = this.player.x + Math.cos(this.player.angle) * lookAhead;
    const targetY = this.player.y + Math.sin(this.player.angle) * lookAhead;
    const k = 1 - Math.pow(0.0001, dt);
    this.camX += (targetX - this.camX) * k;
    this.camY += (targetY - this.camY) * k;

    // trauma decay
    this.trauma = Math.max(0, this.trauma - dt * 1.6);

    // Score and survival income over time.
    if (this.player.alive) {
      this.score += dt * 10 * this.scoreMult;
      this.survivalCoinTimer += dt;
      while (this.survivalCoinTimer >= 1) {
        this.survivalCoinTimer -= 1;
        this.coins += 1;
      }
    }

    // warning + beeps
    const nearest = this.nearestMissileDist();
    const warnLevel = nearest < 420 ? 1 - nearest / 420 : 0;
    this.hudWarning = warnLevel;
    this.warnTimer -= dt;
    if (warnLevel > 0 && this.warnTimer <= 0 && this.player.alive) {
      this.warnTimer = warnLevel > 0.6 ? 0.22 : 0.55;
      if (warnLevel > 0.6) {
        audio.nearMiss();
        if (warnLevel > 0.72) haptics.nearMiss();
      } else {
        audio.warning();
      }
    }

    // HUD push (~10Hz)
    this.hudTimer -= dt;
    if (this.hudTimer <= 0) {
      this.hudTimer = 0.1;
      this.pushHud(warnLevel);
    }

    // TIME mode completion
    if (!this.completed && cfg.duration !== Infinity && this.time >= cfg.duration) {
      this.completed = true;
      this.showBanner('MISSION COMPLETE', '#4ade80', 3);
      audio.unlockSound();
      this.finishRun(true);
    }

    // death sequence
    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) this.finishRun(false);
    }
  }

  private awardNearMiss(mx: number, my: number) {
    this.nearMisses++;
    this.combo++;
    this.comboTimeout = 2.0;
    this.maxChain = Math.max(this.maxChain, this.combo);

    const boostRestore = this.modId === 'wingtip_dynamo' ? 28 : 14;
    this.player.restoreBoost(boostRestore);
    if (this.modId === 'wingtip_dynamo') {
      this.coins += 3 * MODE_CONFIG[this.mode].coinMult;
    }

    const pts = Math.round(45 * this.scoreMult * (1 + this.combo * 0.15));
    this.score += pts;
    this.particles.smallBurst((this.player.x + mx) * 0.5, (this.player.y + my) * 0.5, '#ff4d00');
    this.popups.push({
      x: this.player.x,
      y: this.player.y - 24,
      text: `NEAR MISS +${pts}`,
      color: '#ff4d00',
      life: 0.9,
      vy: -44,
    });
    audio.graze();
    haptics.ui();
  }

  private updateReconZone(dt: number) {
    if (!this.player.alive) return;

    if (!this.reconZone) {
      this.reconTimer -= dt;
      if (this.reconTimer <= 0) {
        // Spawn ahead/offset from flight path so the pilot can bank into it
        const offsetAngle = this.player.angle + (Math.random() - 0.5) * 1.6;
        const dist = 480 + Math.random() * 240;
        const holdRequired = this.modId === 'recon_uplink' ? 2.3 : GAME_CONFIG.RECON_HOLD_TIME;
        this.reconZone = {
          x: this.player.x + Math.cos(offsetAngle) * dist,
          y: this.player.y + Math.sin(offsetAngle) * dist,
          radius: GAME_CONFIG.RECON_RADIUS,
          progress: 0,
          holdRequired,
          life: GAME_CONFIG.RECON_LIFETIME,
        };
      }
      return;
    }

    const rz = this.reconZone;
    rz.life -= dt;

    const inside = distSq(this.player.x, this.player.y, rz.x, rz.y) <= rz.radius * rz.radius;
    if (inside) {
      rz.progress = Math.min(rz.holdRequired, rz.progress + dt);
      if (rz.progress >= rz.holdRequired) {
        // Sector secured!
        this.reconCompleted++;
        const pts = Math.round(250 * this.scoreMult);
        const coinReward = Math.round(20 * MODE_CONFIG[this.mode].coinMult * this.player.stats.coinBonus);
        this.score += pts;
        this.coins += coinReward;
        this.player.restoreBoost(100);
        this.spawnShockwave(rz.x, rz.y, rz.radius + 75, '#4ade80', 0.45);
        this.detonateRadius(rz.x, rz.y, rz.radius + 75, true);
        this.showBanner(`SECTOR SECURED +${pts}`, '#4ade80', 1.8);
        audio.sectorSecured();
        haptics.chain();
        this.reconZone = null;
        this.reconTimer = GAME_CONFIG.RECON_SPAWN_INTERVAL;
        return;
      }
    } else {
      rz.progress = Math.max(0, rz.progress - dt * 0.35);
    }

    if (rz.life <= 0) {
      this.reconZone = null;
      this.reconTimer = GAME_CONFIG.RECON_SPAWN_INTERVAL * 0.8;
    }
  }

  private spawnTacticalPod() {
    const roll = Math.random();
    const kind: PickupKind = roll < 0.36 ? 'shield' : roll < 0.7 ? 'emp' : 'overdrive';
    const angle = this.player.angle + (Math.random() - 0.5) * 2.1;
    const dist = 380 + Math.random() * 240;
    this.pickups.push({
      x: this.player.x + Math.cos(angle) * dist,
      y: this.player.y + Math.sin(angle) * dist,
      life: GAME_CONFIG.POD_LIFETIME,
      vx: 0,
      vy: 0,
      kind,
    });
  }

  private pickMissileKind(time: number): MissileKind {
    const r = Math.random();
    const splitterChance = time > 18 ? Math.min(0.16, ((time - 18) / 180) * 0.16) : 0;
    const stealthChance = time > 36 ? Math.min(0.15, ((time - 36) / 180) * 0.15) : 0;
    const fastChance = Math.min(0.28, (time / 220) * 0.28);

    if (r < splitterChance) return 'splitter';
    if (r < splitterChance + stealthChance) return 'stealth';
    if (r < splitterChance + stealthChance + fastChance) return 'fast';
    return 'normal';
  }

  private spawnMissile(diff: number, time: number) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 850 + Math.random() * 450;
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;

    const kind = this.pickMissileKind(time);
    const baseSpeed = 200 + diff * 42;
    const speedScale = kind === 'splitter' ? 1.15 : kind === 'fast' ? 1.55 : kind === 'stealth' ? 1.42 : 1.35 + Math.random() * 0.25;
    const maxSpeed = baseSpeed * speedScale;
    const turnMult = kind === 'fast' ? 0.75 : kind === 'splitter' ? 0.72 : kind === 'stealth' ? 0.92 : 1;
    const turnRate = Math.min(3.1, 0.9 + diff * 0.32 + Math.random() * 0.45) * turnMult;
    const speed = baseSpeed * 0.55;
    this.missiles.push(new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), speed, maxSpeed, turnRate, kind));
  }

  private launchTacticalWave(diff: number) {
    const pattern = this.salvoCount % 3;
    this.salvoCount++;
    const baseSpeed = 210 + diff * 42;

    if (pattern === 0) {
      // PINCER SALVO: Flanking jaws perpendicular to the player's heading
      const perp = this.player.angle + Math.PI / 2;
      for (const side of [-1, 1]) {
        for (let k = -1; k <= 1; k++) {
          const a = perp * side + k * 0.22;
          const x = this.player.x + Math.cos(a) * 680;
          const y = this.player.y + Math.sin(a) * 680;
          const kind: MissileKind = k === 0 ? 'fast' : 'normal';
          this.missiles.push(
            new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), baseSpeed * 0.55, baseSpeed * 1.5, Math.min(3.0, 1.0 + diff * 0.32), kind),
          );
        }
      }
      this.showBanner('PINCER SALVO', '#ff4d00', 2.1);
    } else if (pattern === 1 && this.time > 25) {
      // MIRV HEAVY WAVE: Splitter warheads + fast escorts
      const count = 3;
      for (let i = 0; i < count; i++) {
        const a = this.player.angle + (i - 1) * 0.9;
        const x = this.player.x + Math.cos(a) * 740;
        const y = this.player.y + Math.sin(a) * 740;
        const kind: MissileKind = i === 1 ? 'splitter' : (Math.random() < 0.5 ? 'splitter' : 'fast');
        this.missiles.push(
          new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), baseSpeed * 0.5, baseSpeed * 1.35, Math.min(2.6, 0.9 + diff * 0.28), kind),
        );
      }
      this.showBanner('MIRV WARHEADS INBOUND', '#f43f5e', 2.1);
    } else {
      // 360 RING SALVO
      const n = GAME_CONFIG.SALVO_SIZE;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.35;
        const dist = 700;
        const x = this.player.x + Math.cos(a) * dist;
        const y = this.player.y + Math.sin(a) * dist;
        const kind: MissileKind = Math.random() < 0.25 ? 'fast' : 'normal';
        const turnRate = Math.min(3.1, 1.0 + diff * 0.34) * (kind === 'fast' ? 0.8 : 1);
        this.missiles.push(new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), baseSpeed * 0.5, baseSpeed * 1.5, turnRate, kind));
      }
      this.showBanner('RING SALVO INCOMING', '#ff4d4d', 2.1);
    }
    audio.warning();
  }

  private detonateRadius(cx: number, cy: number, radius: number, allowChain: boolean) {
    const r2 = radius * radius;
    const caught: Missile[] = [];
    for (let i = 0; i < this.missiles.length; i++) {
      const m = this.missiles[i];
      if (m && m.active && distSq(cx, cy, m.x, m.y) <= r2) {
        m.active = false;
        caught.push(m);
      }
    }
    if (caught.length > 0) {
      this.detonateMissiles(caught, allowChain);
    }
  }

  private detonateMissiles(initial: Missile[], allowChain: boolean) {
    const queue: Array<{ missile: Missile; chained: boolean }> = [];
    for (const m of initial) {
      if (!m) continue;
      m.active = false;
      queue.push({ missile: m, chained: false });
    }

    let head = 0;
    while (head < queue.length) {
      const { missile: m, chained } = queue[head++];
      const expScale = m.kind === 'splitter' ? 1.35 : m.kind === 'fast' ? 0.8 : 1;
      this.particles.explosion(m.x, m.y, m.color, expScale);
      if (m.kind !== 'fast') this.trauma = Math.min(1, this.trauma + 0.12);
      audio.smallExplosion();

      this.kills++;
      this.coins += m.kind === 'splitter' ? 5 : 2;
      this.combo++;
      this.comboTimeout = 1.8;
      this.maxChain = Math.max(this.maxChain, this.combo);
      const basePts = m.kind === 'splitter' ? 75 : m.kind === 'stealth' ? 40 : 25;
      const points = basePts * this.scoreMult * (1 + this.combo * 0.25);
      this.score += points;
      if ((allowChain || chained) && this.combo > 1) {
        this.popups.push({ x: m.x, y: m.y, text: `CHAIN x${this.combo}`, color: '#ffd700', life: 1, vy: -40 });
        if (this.combo >= 3) haptics.chain();
      } else {
        this.popups.push({ x: m.x, y: m.y, text: `+${Math.round(points)}`, color: '#f2efe9', life: 0.8, vy: -46 });
      }

      // drop coin pickup
      if (Math.random() < GAME_CONFIG.PICKUP_CHANCE && this.pickups.length < 34) {
        this.pickups.push({
          x: m.x, y: m.y, life: GAME_CONFIG.COIN_LIFETIME,
          vx: (Math.random() - 0.5) * 60, vy: (Math.random() - 0.5) * 60,
          kind: 'coin',
        });
      }
      // rare medkit drop
      if (Math.random() < GAME_CONFIG.HEALTH_DROP_CHANCE && this.healthDropRoll <= 0) {
        this.healthDropRoll = 1.5;
      }

      // Propagate blast wave across nearby active missiles via safe reference queue.
      if (allowChain) {
        for (let j = 0; j < this.missiles.length; j++) {
          const other = this.missiles[j];
          if (other && other.active && distSq(m.x, m.y, other.x, other.y) < 74 * 74) {
            other.active = false;
            queue.push({ missile: other, chained: true });
          }
        }
      }
    }
  }

  private collectPickup(p: Pickup) {
    switch (p.kind) {
      case 'coin': {
        const mult = MODE_CONFIG[this.mode].coinMult * this.player.stats.coinBonus;
        this.coins += 1 * mult;
        this.particles.coinSparkle(p.x, p.y);
        audio.coin();
        haptics.coin();
        break;
      }
      case 'health': {
        if (!this.player.alive) return;
        if (this.player.health < this.player.maxHealth) {
          this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
          this.popups.push({ x: p.x, y: p.y, text: 'HULL +1', color: '#4ade80', life: 1, vy: -40 });
        } else {
          this.score += 100 * this.scoreMult;
          this.popups.push({ x: p.x, y: p.y, text: 'FULL HULL +100', color: '#4ade80', life: 1, vy: -40 });
        }
        this.particles.smallBurst(p.x, p.y, '#4ade80');
        audio.heal();
        haptics.coin();
        break;
      }
      case 'shield': {
        this.podsCollected++;
        const bonusDur = this.modId === 'overclock_core' ? 3 : 0;
        this.player.shieldTimer = GAME_CONFIG.SHIELD_DURATION + bonusDur;
        this.particles.smallBurst(p.x, p.y, '#38bdf8');
        this.popups.push({ x: p.x, y: p.y, text: 'AEGIS SHIELD', color: '#38bdf8', life: 1.1, vy: -42 });
        audio.ability();
        haptics.ability();
        break;
      }
      case 'emp': {
        this.podsCollected++;
        this.spawnShockwave(this.player.x, this.player.y, GAME_CONFIG.EMP_RADIUS, '#facc15', 0.48);
        this.detonateRadius(this.player.x, this.player.y, GAME_CONFIG.EMP_RADIUS, true);
        this.trauma = Math.min(1, this.trauma + 0.35);
        this.popups.push({ x: p.x, y: p.y, text: 'EMP PULSE', color: '#facc15', life: 1.1, vy: -42 });
        audio.emp();
        haptics.chain();
        break;
      }
      case 'overdrive': {
        this.podsCollected++;
        const bonusDur = this.modId === 'overclock_core' ? 3 : 0;
        this.player.overdriveTimer = GAME_CONFIG.OVERDRIVE_DURATION + bonusDur;
        this.player.restoreBoost(100);
        this.particles.smallBurst(p.x, p.y, '#ff4d00');
        this.popups.push({ x: p.x, y: p.y, text: 'OVERDRIVE 2X', color: '#ff4d00', life: 1.1, vy: -42 });
        audio.boost();
        haptics.ability();
        break;
      }
    }
  }

  private fireFlare() {
    this.deployFlares(GAME_CONFIG.FLARE_COUNT);
  }

  /** Eject hot countermeasures behind the aircraft, not toward the target. */
  private deployFlares(count: number, ignoreCooldown = false) {
    if (!this.player.alive || (!ignoreCooldown && this.flareCooldown > 0)) return;
    const rear = this.player.angle + Math.PI;
    const side = this.player.angle + Math.PI / 2;
    const center = (count - 1) / 2;

    for (let i = 0; i < count; i++) {
      const lateralOffset = (i - center) * 18;
      const ejectionAngle = rear + (i - center) * 0.14;
      const x = this.player.x + Math.cos(rear) * 16 + Math.cos(side) * lateralOffset;
      const y = this.player.y + Math.sin(rear) * 16 + Math.sin(side) * lateralOffset;
      this.flares.push({
        x,
        y,
        vx: this.player.vx * 0.25 + Math.cos(ejectionAngle) * GAME_CONFIG.FLARE_SPEED,
        vy: this.player.vy * 0.25 + Math.sin(ejectionAngle) * GAME_CONFIG.FLARE_SPEED,
        life: GAME_CONFIG.FLARE_LIFETIME,
        heat: 1,
      });
    }
    this.flareCooldown = this.flareCooldownMax;
    this.particles.flare(this.player.x, this.player.y);
    audio.flareDeploy();
    haptics.flare();
    this.pushHud(this.hudWarning);
  }

  private useAbility() {
    const fired = this.player.tryAbility();
    if (!fired) return;
    haptics.ability();
    const id = this.player.def.abilityId;
    switch (id) {
      case 'barrage': {
        const targets = this.missiles
          .filter((m) => m.active)
          .sort((a, b) => distSq(a.x, a.y, this.player.x, this.player.y) - distSq(b.x, b.y, this.player.x, this.player.y))
          .slice(0, 6);
        this.detonateMissiles(targets, false);
        this.missiles = this.missiles.filter((m) => m.active);
        audio.ability();
        break;
      }
      case 'jammer': {
        this.jammerTimer = 4;
        this.spawnShockwave(this.player.x, this.player.y, 320, '#60a5fa', 0.4);
        audio.ability();
        break;
      }
      case 'flares': {
        this.deployFlares(GAME_CONFIG.FLARE_COUNT + 2, true);
        audio.ability();
        break;
      }
      case 'surge': {
        audio.ability();
        break;
      }
      default:
        this.popups.push({ x: this.player.x, y: this.player.y - 30, text: this.player.def.abilityName.toUpperCase(), color: '#f2efe9', life: 1.2, vy: -30 });
    }
    this.pushHud(this.hudWarning);
  }

  private beginDeath() {
    this.deathTimer = 1.6;
    this.particles.explosion(this.player.x, this.player.y, '#ff6b35', 2.2);
    this.particles.explosion(this.player.x, this.player.y, '#ffd700', 1.4);
    this.trauma = 1;
    audio.explosion(1.5);
    haptics.explosion();
    audio.stopEngine();
  }

  private finishRun(completed: boolean) {
    if (this.over) return;
    this.over = true;
    this.running = false;
    cancelAnimationFrame(this.rafId);
    audio.stopMusic();
    const rawCoins = Math.max(0, Math.floor(this.coins));
    const best = Math.floor(this.score) > this.userData.bestScore;
    const result: RunResult = {
      score: Math.floor(this.score),
      time: this.time,
      kills: this.kills,
      coins: rawCoins,
      maxChain: this.maxChain,
      damageTaken: this.damageTaken,
      nearMisses: this.nearMisses,
      reconCompleted: this.reconCompleted,
      flareIntercepts: this.flareIntercepts,
      podsCollected: this.podsCollected,
      best,
      mode: this.mode,
      completed,
    };
    this.onGameOver(result);
  }

  private failSafeGameOver() {
    if (this.over) return;
    this.over = true;
    this.running = false;
    this.paused = false;
    cancelAnimationFrame(this.rafId);
    audio.stopEngine();
    audio.stopMusic();
    try {
      this.onGameOver({
        score: Math.floor(this.score),
        time: this.time,
        kills: this.kills,
        coins: Math.max(0, Math.floor(this.coins)),
        maxChain: this.maxChain,
        damageTaken: this.damageTaken,
        nearMisses: this.nearMisses,
        reconCompleted: this.reconCompleted,
        flareIntercepts: this.flareIntercepts,
        podsCollected: this.podsCollected,
        best: false,
        mode: this.mode,
        completed: false,
      });
    } catch {
      // React navigation is outside the engine's control.
    }
  }

  private nearestMissileDist(): number {
    let best = Infinity;
    for (const m of this.missiles) {
      const d = distSq(m.x, m.y, this.player.x, this.player.y);
      if (d < best) best = d;
    }
    return Math.sqrt(best);
  }

  private pushHud(warnLevel: number) {
    this.onHud({
      score: Math.floor(this.score),
      time: this.time,
      missiles: this.missiles.length,
      coins: Math.floor(this.coins),
      boost: this.player.boostMeter,
      maxBoost: this.player.maxBoost,
      health: this.player.health,
      maxHealth: this.player.maxHealth,
      speedRatio: this.player.speedRatio,
      warning: this.player.alive ? warnLevel : 0,
      bestScore: this.userData.bestScore,
      modeLabel: MODE_CONFIG[this.mode].label,
      abilityId: this.player.def.abilityId,
      abilityReady: this.player.abilityReady,
      abilityCooldownLeft: Math.max(0, this.player.abilityCooldownLeft),
      abilityCooldown: this.player.abilityCooldownEffective,
      abilityName: this.player.def.abilityName,
      flareReady: this.flareCooldown <= 0,
      flareCooldownLeft: Math.max(0, this.flareCooldown),
      flareCooldown: this.flareCooldownMax,
      combo: this.combo,
      threatTier: this.threatTier,
      shieldLeft: this.player.shieldTimer,
      overdriveLeft: this.player.overdriveTimer,
      nearMisses: this.nearMisses,
      reconCompleted: this.reconCompleted,
    });
  }

  private onPauseRequested() {
    if (this.pauseCallback) this.pauseCallback();
  }
  pauseCallback: (() => void) | null = null;

  setViewport(w: number, h: number, touchHud = false) {
    this.viewW = Math.max(320, w);
    this.viewH = Math.max(320, h);
    this.touchHud = touchHud;
  }

  /** Public ability trigger for the HUD button. */
  useAbilityPublic() {
    this.useAbility();
  }

  /** Public flare trigger for the mobile HUD button. */
  fireFlarePublic() {
    this.fireFlare();
  }

  // ============ RENDER ============
  private render() {
    const { ctx } = this;
    const w = this.viewW;
    const h = this.viewH;

    // camera shake
    const shake = this.trauma * this.trauma * 26;
    const sx = (Math.sin(this.time * 47.3) * 0.5 + Math.sin(this.time * 31.7 + 1.7) * 0.5) * shake;
    const sy = (Math.cos(this.time * 39.1) * 0.5 + Math.sin(this.time * 23.3 + 0.9) * 0.5) * shake;
    const ox = this.camX + sx - w / 2;
    const oy = this.camY + sy - h / 2;

    ctx.save();
    const atmosphere = this.background.atmosphere();
    this.background.draw(ctx, ox, oy, w, h, this.time);

    // world-space entities
    this.drawReconZone(ctx, ox, oy, w, h);
    this.drawShockwaves(ctx, ox, oy);
    this.particles.draw(ctx, ox, oy, this.lowPerformance, w, h);
    this.drawPickups(ctx, ox, oy);
    for (const m of this.missiles) m.draw(ctx, ox, oy, atmosphere.fog * 0.8, w, h);
    this.drawFlares(ctx, ox, oy);
    this.player.draw(ctx, ox, oy, this.time, w, h);
    this.drawPopups(ctx, ox, oy);

    ctx.restore();

    // weather overlay
    this.background.drawRain(ctx, w, h, this.time, this.lowPerformance);

    // off-screen tactical pointers (Recon Sector + Field Pods)
    this.drawOffscreenObjectives(ctx, ox, oy, w, h);

    // vignette warning
    this.drawWarning(ctx, w, h);

    // HUD
    this.drawHud(ctx, w, h);

    // banners
    if (this.bannerTimer > 0) {
      this.drawBanner(ctx, w, h, this.bannerText, this.bannerColor, this.bannerTimer);
    }

    // death fade
    if (this.deathTimer > 0 && this.deathTimer < 1.2) {
      const a = 1 - this.deathTimer / 1.2;
      ctx.fillStyle = `rgba(20, 0, 0, ${a * 0.75})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawShockwaves(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sw.x - ox, sw.y - oy, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawReconZone(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
    const rz = this.reconZone;
    if (!rz) return;
    const sx = rz.x - ox;
    const sy = rz.y - oy;
    if (sx < -rz.radius - 40 || sx > w + rz.radius + 40 || sy < -rz.radius - 40 || sy > h + rz.radius + 40) return;

    const ratio = Math.min(1, rz.progress / rz.holdRequired);
    const blink = rz.life < 3.5 ? (Math.sin(this.time * 12) > 0 ? 0.45 : 0.95) : 0.9;

    ctx.save();
    ctx.translate(sx, sy);
    ctx.globalAlpha = blink;

    // Subtle interior fill
    ctx.fillStyle = ratio > 0 ? 'rgba(74, 222, 128, 0.08)' : 'rgba(242, 239, 233, 0.04)';
    ctx.beginPath();
    ctx.arc(0, 0, rz.radius, 0, Math.PI * 2);
    ctx.fill();

    // Dashed perimeter ring
    ctx.save();
    ctx.rotate(this.time * 0.25);
    ctx.strokeStyle = ratio > 0 ? '#4ade80' : 'rgba(242, 239, 233, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, rz.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Capture progress arc
    if (ratio > 0) {
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, rz.radius - 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    // Center brutalist label
    const pct = Math.round(ratio * 100);
    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = ratio > 0 ? '#4ade80' : '#f2efe9';
    ctx.fillText(ratio > 0 ? `RECON ${pct}%` : 'RECON SECTOR', 0, -rz.radius - 10);
    ctx.restore();
  }

  private drawOffscreenObjectives(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
    const targets: Array<{ x: number; y: number; label: string; color: string }> = [];
    if (this.reconZone) {
      targets.push({ x: this.reconZone.x, y: this.reconZone.y, label: 'RECON', color: '#4ade80' });
    }
    for (const p of this.pickups) {
      if (p.kind === 'shield') targets.push({ x: p.x, y: p.y, label: 'SHD', color: '#38bdf8' });
      else if (p.kind === 'emp') targets.push({ x: p.x, y: p.y, label: 'EMP', color: '#facc15' });
      else if (p.kind === 'overdrive') targets.push({ x: p.x, y: p.y, label: 'OVR', color: '#ff4d00' });
    }

    const margin = 52;
    for (const t of targets) {
      const sx = t.x - ox;
      const sy = t.y - oy;
      if (sx >= 24 && sx <= w - 24 && sy >= 24 && sy <= h - 24) continue;

      const dx = t.x - this.player.x;
      const dy = t.y - this.player.y;
      const ang = Math.atan2(dy, dx);
      const radiusX = w / 2 - margin;
      const radiusY = h / 2 - margin;
      const px = w / 2 + Math.cos(ang) * radiusX * 0.85;
      const py = h / 2 + Math.sin(ang) * radiusY * 0.85;

      ctx.save();
      ctx.translate(px, py);
      ctx.fillStyle = 'rgba(8, 8, 10, 0.88)';
      ctx.strokeStyle = t.color;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-20, -10, 40, 20);
      ctx.strokeRect(-20, -10, 40, 20);
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = t.color;
      ctx.fillText(t.label, 0, 0.5);
      ctx.restore();
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (const p of this.pickups) {
      const sx = p.x - ox;
      const sy = p.y - oy;
      const blink = p.life < 2.2 ? (Math.sin(this.time * 12) > 0 ? 0.45 : 1) : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.translate(sx, sy);

      if (p.kind === 'health') {
        const pulse = 1 + Math.sin(this.time * 5) * 0.12;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#08080a';
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        ctx.fillRect(-9, -9, 18, 18);
        ctx.strokeRect(-9, -9, 18, 18);
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-2.2, -5.5, 4.4, 11);
        ctx.fillRect(-5.5, -2.2, 11, 4.4);
      } else if (p.kind === 'shield' || p.kind === 'emp' || p.kind === 'overdrive') {
        const color = p.kind === 'shield' ? '#38bdf8' : p.kind === 'emp' ? '#facc15' : '#ff4d00';
        const tag = p.kind === 'shield' ? 'S' : p.kind === 'emp' ? 'E' : 'O';
        const pulse = 1 + Math.sin(this.time * 6) * 0.1;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = 'rgba(8, 8, 10, 0.92)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.strokeRect(-11, -11, 22, 22);
        ctx.fillStyle = color;
        ctx.font = 'bold 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, 0, 1);
      } else {
        ctx.fillStyle = 'rgba(255, 214, 60, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(0, 0, 6.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#08080a';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('₹', 0, 0.5);
      }
      ctx.restore();
    }
  }

  private drawFlares(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (const f of this.flares) {
      const sx = f.x - ox;
      const sy = f.y - oy;
      const pulse = 0.7 + Math.sin(this.time * 20) * 0.3;
      const speed = Math.hypot(f.vx, f.vy) || 1;
      const trailX = (f.vx / speed) * 18;
      const trailY = (f.vy / speed) * 18;
      ctx.save();
      ctx.globalAlpha = Math.min(1, f.life / 0.8);
      ctx.translate(sx, sy);
      ctx.strokeStyle = `rgba(255, 180, 70, ${0.38 * pulse})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-trailX, -trailY);
      ctx.lineTo(0, 0);
      ctx.stroke();
      ctx.fillStyle = `rgba(255, 120, 40, ${pulse})`;
      ctx.beginPath();
      ctx.arc(0, 0, 5 + f.heat * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 220, 120, 0.9)';
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawPopups(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (const p of this.popups) {
      const alpha = Math.min(1, p.life * 2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(8,8,10,0.85)';
      ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x - ox, p.y - oy);
      ctx.fillText(p.text, p.x - ox, p.y - oy);
      ctx.restore();
    }
  }

  private drawWarning(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const warn = this.hudWarning;
    if (warn <= 0.01) return;
    const pulse = 0.55 + Math.sin(this.time * (warn > 0.6 ? 20 : 10)) * 0.45;
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    grad.addColorStop(0, 'rgba(255,0,0,0)');
    grad.addColorStop(1, `rgba(255,30,30,${0.28 * warn * pulse})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // direction arrow toward nearest missile
    let nearest: Missile | null = null;
    let bestD = Infinity;
    for (const m of this.missiles) {
      const d = distSq(m.x, m.y, this.player.x, this.player.y);
      if (d < bestD) { bestD = d; nearest = m; }
    }
    if (nearest) {
      const dx = nearest.x - this.player.x;
      const dy = nearest.y - this.player.y;
      const ang = Math.atan2(dy, dx);
      const px = w / 2 + Math.cos(ang) * Math.min(w, h) * 0.38;
      const py = h / 2 + Math.sin(ang) * Math.min(w, h) * 0.38;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(ang);
      ctx.fillStyle = `rgba(255,77,0,${0.65 + 0.35 * pulse})`;
      ctx.beginPath();
      ctx.moveTo(16, 0);
      ctx.lineTo(-8, -9);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-8, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  private drawBanner(ctx: CanvasRenderingContext2D, w: number, h: number, text: string, color: string, t: number) {
    const alpha = Math.min(1, t * 1.6);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w / 2, h * 0.24);
    ctx.font = 'bold 22px Orbitron, "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const metrics = ctx.measureText(text);
    const boxW = metrics.width + 32;
    ctx.fillStyle = 'rgba(8, 8, 10, 0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.fillRect(-boxW / 2, -24, boxW, 36);
    ctx.strokeRect(-boxW / 2, -24, boxW, 36);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 2);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    const pad = 18;

    // ---- top-left: score + combo + active buffs ----
    ctx.textAlign = 'left';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(242, 239, 233, 0.7)';
    ctx.fillText(`SCORE // TIER ${this.threatTier}`, pad, pad + 12);

    ctx.font = 'bold 34px Orbitron, "JetBrains Mono", monospace';
    ctx.fillStyle = '#f2efe9';
    ctx.strokeStyle = 'rgba(8,8,10,0.75)';
    ctx.lineWidth = 4;
    const scoreText = `${Math.floor(this.score).toLocaleString()}`;
    ctx.strokeText(scoreText, pad, pad + 48);
    ctx.fillText(scoreText, pad, pad + 48);

    ctx.font = 'bold 11px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(242, 239, 233, 0.65)';
    ctx.fillText(`BEST ${Math.max(this.userData.bestScore, Math.floor(this.score)).toLocaleString()}`, pad, pad + 66);

    let tagY = pad + 86;
    if (this.combo > 1) {
      ctx.font = 'bold 15px Orbitron, "JetBrains Mono", monospace';
      ctx.fillStyle = '#ff4d00';
      ctx.fillText(`CHAIN x${this.combo}`, pad, tagY);
      tagY += 20;
    }
    if (this.player.overdriveTimer > 0) {
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#ff4d00';
      ctx.fillText(`OVERDRIVE 2X · ${this.player.overdriveTimer.toFixed(1)}s`, pad, tagY);
      tagY += 16;
    }
    if (this.player.shieldTimer > 0) {
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(`SHIELD · ${this.player.shieldTimer.toFixed(1)}s`, pad, tagY);
      tagY += 16;
    }
    if (this.jammerTimer > 0) {
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = '#60a5fa';
      ctx.fillText(`JAMMER · ${this.jammerTimer.toFixed(1)}s`, pad, tagY);
    }

    // ---- top-center: timer + mode ----
    ctx.textAlign = 'center';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(242, 239, 233, 0.72)';
    ctx.fillText(MODE_CONFIG[this.mode].label, w / 2, pad + 12);
    ctx.font = 'bold 24px "JetBrains Mono", Orbitron, monospace';
    ctx.fillStyle = '#f2efe9';
    const displayTime = this.mode === 'TIME' ? Math.max(0, TIME_MODE_DURATION - this.time) : this.time;
    ctx.strokeText(FORMAT.time(displayTime), w / 2, pad + 38);
    ctx.fillText(FORMAT.time(displayTime), w / 2, pad + 38);

    // ---- top-right: coins + near misses (offset left of square pause button) ----
    const coinRight = w - pad - 56;
    ctx.textAlign = 'right';
    ctx.font = 'bold 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(242, 239, 233, 0.72)';
    ctx.fillText('SALVAGE', coinRight, pad + 12);
    ctx.font = 'bold 19px "JetBrains Mono", Orbitron, monospace';
    ctx.fillStyle = '#ff4d00';
    ctx.fillText(`₹ ${Math.floor(this.coins).toLocaleString()}`, coinRight, pad + 33);

    if (this.nearMisses > 0) {
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillStyle = '#f2efe9';
      ctx.fillText(`GRAZE ${this.nearMisses}`, coinRight, pad + 49);
    }

    if (this.touchHud) {
      const bw = Math.min(220, w * 0.26);
      const bx = w / 2 - bw / 2;
      const by = h - pad - 24;

      // Brutalist square armor blocks centered above boost bar
      const pipSize = 11;
      const pipGap = 6;
      const totalPipW = this.player.maxHealth * pipSize + (this.player.maxHealth - 1) * pipGap;
      const startHx = w / 2 - totalPipW / 2;
      for (let i = 0; i < this.player.maxHealth; i++) {
        const hx = startHx + i * (pipSize + pipGap);
        const filled = i < this.player.health;
        ctx.fillStyle = filled ? '#ff4d00' : 'rgba(242,239,233,0.14)';
        ctx.fillRect(hx, by - 18, pipSize, pipSize);
      }

      // boost bar
      ctx.fillStyle = 'rgba(242,239,233,0.15)';
      ctx.fillRect(bx, by, bw, 9);
      const boostRatio = this.player.boostMeter / this.player.maxBoost;
      const boostColor = boostRatio < 0.25 ? '#ef4444' : boostRatio < 0.5 ? '#ff4d00' : '#f2efe9';
      ctx.fillStyle = boostColor;
      ctx.fillRect(bx, by, bw * boostRatio, 9);

      // speed hairline bar
      ctx.fillStyle = 'rgba(242,239,233,0.15)';
      ctx.fillRect(bx, by + 13, bw, 4);
      ctx.fillStyle = '#ff4d00';
      ctx.fillRect(bx, by + 13, bw * this.player.speedRatio, 4);

      // missile count under top-center timer
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillStyle = this.missiles.length > 35 ? '#ff4d00' : '#f2efe9';
      ctx.fillText(`TGT ${this.missiles.length}`, w / 2, pad + 56);
    } else {
      // ---- bottom-left: missile count ----
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px "JetBrains Mono", monospace';
      ctx.fillStyle = this.missiles.length > 35 ? '#ff4d00' : '#f2efe9';
      ctx.fillText(`TGT ${this.missiles.length}`, pad, h - pad - 8);

      // ---- bottom-right: boost bar + speed ----
      const bw = Math.min(240, w * 0.28);
      const bx = w - pad - bw;
      const by = h - pad - 52;
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(242,239,233,0.75)';
      ctx.textAlign = 'left';
      ctx.fillText('BOOST', bx, by - 6);
      ctx.fillStyle = 'rgba(242,239,233,0.15)';
      ctx.fillRect(bx, by, bw, 11);
      const boostRatio = this.player.boostMeter / this.player.maxBoost;
      const boostColor = boostRatio < 0.25 ? '#ef4444' : boostRatio < 0.5 ? '#ff4d00' : '#f2efe9';
      ctx.fillStyle = boostColor;
      ctx.fillRect(bx, by, bw * boostRatio, 11);
      ctx.fillText('SPD', bx, by + 32);
      ctx.fillStyle = 'rgba(242,239,233,0.15)';
      ctx.fillRect(bx, by + 38, bw, 5);
      ctx.fillStyle = '#ff4d00';
      ctx.fillRect(bx, by + 38, bw * this.player.speedRatio, 5);

      // ---- brutalist square armor blocks ----
      for (let i = 0; i < this.player.maxHealth; i++) {
        const hx = bx - 18 - i * 17;
        const filled = i < this.player.health;
        ctx.fillStyle = filled ? '#ff4d00' : 'rgba(242,239,233,0.15)';
        ctx.fillRect(hx, by, 11, 11);
      }

      // ---- ability indicator (bottom center) ----
      const ax = w / 2;
      const ay = h - pad - 34;
      ctx.textAlign = 'center';
      ctx.font = 'bold 10px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(242,239,233,0.75)';
      ctx.fillText(this.player.def.abilityName.toUpperCase(), ax, ay - 16);

      ctx.strokeStyle = this.player.abilityReady ? '#ff4d00' : 'rgba(242,239,233,0.35)';
      ctx.fillStyle = 'rgba(8,8,10,0.85)';
      ctx.lineWidth = 2;
      ctx.fillRect(ax - 16, ay - 10, 32, 24);
      ctx.strokeRect(ax - 16, ay - 10, 32, 24);

      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillStyle = this.player.abilityReady ? '#ff4d00' : 'rgba(242,239,233,0.6)';
      ctx.fillText(
        this.player.abilityCooldownEffective === 0
          ? 'AUTO'
          : this.player.abilityReady
            ? 'E'
            : `${Math.ceil(this.player.abilityCooldownLeft)}s`,
        ax,
        ay + 6,
      );
    }

    ctx.restore();
  }
}

function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
}

/** Minimum squared distance between two moving points A(0..1) and B(0..1) over a frame. */
function minRelativeDistSq(
  ax0: number, ay0: number, ax1: number, ay1: number,
  bx0: number, by0: number, bx1: number, by1: number,
): number {
  const rx0 = ax0 - bx0;
  const ry0 = ay0 - by0;
  const rvx = (ax1 - ax0) - (bx1 - bx0);
  const rvy = (ay1 - ay0) - (by1 - by0);
  const vv = rvx * rvx + rvy * rvy;
  const t = vv > 1e-6 ? Math.max(0, Math.min(1, -(rx0 * rvx + ry0 * rvy) / vv)) : 0;
  const dx = rx0 + t * rvx;
  const dy = ry0 + t * rvy;
  return dx * dx + dy * dy;
}
