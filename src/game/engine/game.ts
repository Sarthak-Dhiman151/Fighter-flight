import { AIRCRAFT_MAP, FORMAT, GAME_CONFIG, SKIN_MAP, TIME_MODE_DURATION } from '../constants';
import { GameMode, UserData } from '../types';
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
}

export interface RunResult {
  score: number;
  time: number;
  kills: number;
  coins: number;
  maxChain: number;
  damageTaken: number;
  best: boolean;
  mode: GameMode;
  completed: boolean;
}

interface Pickup { x: number; y: number; life: number; vx: number; vy: number; kind: 'coin' | 'health'; }
interface Flare { x: number; y: number; vx: number; vy: number; life: number; heat: number; }
interface Popup { x: number; y: number; text: string; color: string; life: number; vy: number; }

const MODE_CONFIG: Record<GameMode, { label: string; speedMult: number; spawnMult: number; coinMult: number; invincible: boolean; duration: number }> = {
  ENDLESS: { label: 'ENDLESS SURVIVAL', speedMult: 1, spawnMult: 1, coinMult: 1, invincible: false, duration: Infinity },
  TIME: { label: 'TIME CHALLENGE', speedMult: 1, spawnMult: 1.15, coinMult: 1.2, invincible: false, duration: TIME_MODE_DURATION },
  HARDCORE: { label: 'HARDCORE', speedMult: 1.35, spawnMult: 1.3, coinMult: 2, invincible: false, duration: Infinity },
  TRAINING: { label: 'TRAINING', speedMult: 0.65, spawnMult: 0.65, coinMult: 0.5, invincible: true, duration: Infinity },
};

export class GameEngine {
  private ctx: CanvasRenderingContext2D;
  private mode: GameMode;
  private userData: UserData;
  private onHud: (h: HudState) => void;
  private onGameOver: (r: RunResult) => void;

  private player: Player;
  private missiles: Missile[] = [];
  private pickups: Pickup[] = [];
  private flares: Flare[] = [];
  private popups: Popup[] = [];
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

  private spawnTimer = 0;
  private salvoTimer = GAME_CONFIG.SALVO_INTERVAL;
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
  private salvoBanner = 0;
  private completeBanner = 0;
  private completed = false;
  private hudWarning = 0;
  private readonly missileCap: number;
  private readonly lowPerformance: boolean;
  private flareCooldown = 0;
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
    this.onHud = onHud;
    this.onGameOver = onGameOver;
    const deviceMemory = Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8);
    const cores = navigator.hardwareConcurrency || 8;
    this.lowPerformance = userData.settings.quality === 'low' || deviceMemory <= 3 || cores <= 2;
    this.missileCap = this.lowPerformance ? 48 : 78;

    const def = AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas;
    const skin = SKIN_MAP[userData.selectedSkin] || SKIN_MAP.default;
    this.player = new Player(0, 0, def, userData.upgrades, skin);
    this.camX = this.player.x;
    this.camY = this.player.y;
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

  private loop = (now: number) => {
    if (!this.running || this.paused) return;
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    try {
      this.update(dt);
      this.render();
    } catch (error) {
      // A lost canvas/context or browser-specific API failure should end the
      // run cleanly instead of taking down the entire React app.
      console.error('Akash Rakshak runtime recovery:', error);
      this.failSafeGameOver();
      return;
    }
    this.rafId = requestAnimationFrame(this.loop);
  };

  // ============ UPDATE ============
  private update(dt: number) {
    this.time += dt;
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
    this.particles.engineExhaust(ex, ey, this.player.angle, boost, this.player.def.glowColor);
    if (boost && Math.random() < 0.4) this.particles.contrail(this.player.x, this.player.y);

    // pause handling
    if (input.consumePause() && !this.over && this.deathTimer < 0) {
      this.onPauseRequested();
    }

    // ---- difficulty ----
    const diff = cfg.speedMult * (1 + this.time * GAME_CONFIG.DIFFICULTY_RAMP);
    const spawnInterval = Math.max(GAME_CONFIG.MISSILE_SPAWN_INTERVAL_MIN, GAME_CONFIG.MISSILE_SPAWN_INTERVAL_START - this.time * 0.022) / cfg.spawnMult;

    // ---- spawning ----
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.missiles.length < this.missileCap && this.player.alive) {
      this.spawnMissile(diff, this.time);
      this.spawnTimer = spawnInterval * (0.7 + Math.random() * 0.6);
    }

    // salvo event
    this.salvoTimer -= dt;
    if (this.salvoTimer <= 0 && this.player.alive && this.mode !== 'TRAINING') {
      this.launchSalvo(diff);
      this.salvoTimer = GAME_CONFIG.SALVO_INTERVAL * (0.8 + Math.random() * 0.5);
    }

    // ---- missiles (multi-phase to prevent mid-iteration index shifts & false player hits) ----
    const jammed = this.jammerTimer > 0;
    const initialDetonations: Missile[] = [];

    // Phase 1: Advance all missiles, cull far offscreen, and detect lifetime expiry & flare intercepts.
    for (let i = 0; i < this.missiles.length; i++) {
      const m = this.missiles[i];
      if (!m || !m.active) continue;

      let tx = this.player.x;
      let ty = this.player.y;
      let targetFlare: Flare | null = null;
      let nearestFlare = GAME_CONFIG.FLARE_ATTRACTION_RADIUS ** 2;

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
        m.smokeTimer = 0.03;
      } else {
        m.smokeTimer -= dt;
      }

      if (distSq(m.x, m.y, this.player.x, this.player.y) > 2400 * 2400) {
        m.active = false;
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
        this.particles.flare(targetFlare.x, targetFlare.y);
        this.particles.explosion(targetFlare.x, targetFlare.y, '#ffd166', 0.65);
        m.active = false;
        initialDetonations.push(m);
      }
    }

    // Phase 2: Resolve all missile-vs-missile collisions (60Hz swept) BEFORE checking player hits.
    // This guarantees missiles colliding near/behind the aircraft destroy each other rather than hurting the player.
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

    // Phase 3: Check player collision ONLY against missiles still surviving after all missile-vs-missile blasts.
    if (!cfg.invincible && this.player.alive && this.player.invuln <= 0) {
      for (let i = 0; i < this.missiles.length; i++) {
        const m = this.missiles[i];
        if (!m || !m.active) continue;
        const hitDist = m.radius + GAME_CONFIG.PLAYER_RADIUS;
        if (distSq(m.x, m.y, this.player.x, this.player.y) < hitDist * hitDist) {
          m.active = false;
          this.particles.explosion(this.player.x, this.player.y, '#ff6b35', 1.4);
          this.trauma = Math.min(1, this.trauma + 0.55);
          audio.hit();
          haptics.hit();
          if (this.player.takeHit()) {
            this.damageTaken++;
            this.combo = 0;
            if (!this.player.alive) this.beginDeath();
          }
          break;
        }
      }
    }

    // Compact surviving missiles cleanly once per frame (never mutating array length mid-loop).
    if (this.missiles.some((m) => !m.active)) {
      this.missiles = this.missiles.filter((m) => m.active);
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
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      const d2 = distSq(p.x, p.y, this.player.x, this.player.y);
      if (d2 < GAME_CONFIG.COIN_MAGNET_RADIUS ** 2 && this.player.alive) {
        const d = Math.sqrt(d2) || 1;
        p.x += ((this.player.x - p.x) / d) * 260 * dt;
        p.y += ((this.player.y - p.y) / d) * 260 * dt;
      }
      if (d2 < 26 * 26 && this.player.alive) {
        if (p.kind === 'health') this.collectHealth(p.x, p.y);
        else this.collectCoin(p.x, p.y);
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
    this.salvoBanner = Math.max(0, this.salvoBanner - dt);
    this.completeBanner = Math.max(0, this.completeBanner - dt);

    // camera
    const lookAhead = 90 * (this.player.speedRatio);
    const targetX = this.player.x + Math.cos(this.player.angle) * lookAhead;
    const targetY = this.player.y + Math.sin(this.player.angle) * lookAhead;
    const k = 1 - Math.pow(0.0001, dt);
    this.camX += (targetX - this.camX) * k;
    this.camY += (targetY - this.camY) * k;

    // trauma decay
    this.trauma = Math.max(0, this.trauma - dt * 1.6);

    // Score and survival income over time.
    if (this.player.alive) {
      this.score += dt * 10;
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
      this.completeBanner = 3;
      audio.unlockSound();
      this.finishRun(true);
    }

    // death sequence
    if (this.deathTimer > 0) {
      this.deathTimer -= dt;
      if (this.deathTimer <= 0) this.finishRun(false);
    }
  }

  private spawnMissile(diff: number, time: number) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 850 + Math.random() * 450;
    const x = this.player.x + Math.cos(angle) * dist;
    const y = this.player.y + Math.sin(angle) * dist;

    const fastChance = Math.min(0.3, time / 240 * 0.3);
    const kind: MissileKind = Math.random() < fastChance ? 'fast' : 'normal';
    const baseSpeed = 200 + diff * 42;
    const maxSpeed = baseSpeed * (1.35 + Math.random() * 0.3);
    const turnRate = Math.min(3.1, 0.9 + diff * 0.32 + Math.random() * 0.45) * (kind === 'fast' ? 0.75 : 1);
    const speed = baseSpeed * 0.55;
    this.missiles.push(new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), speed, maxSpeed, turnRate, kind));
  }

  private launchSalvo(diff: number) {
    const n = GAME_CONFIG.SALVO_SIZE;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 700;
      const x = this.player.x + Math.cos(a) * dist;
      const y = this.player.y + Math.sin(a) * dist;
      const kind: MissileKind = Math.random() < 0.2 ? 'fast' : 'normal';
      const baseSpeed = 210 + diff * 42;
      const maxSpeed = baseSpeed * 1.5;
      const turnRate = Math.min(3.1, 1.0 + diff * 0.34) * (kind === 'fast' ? 0.8 : 1);
      this.missiles.push(new Missile(x, y, Math.atan2(this.player.y - y, this.player.x - x), baseSpeed * 0.5, maxSpeed, turnRate, kind));
    }
    this.salvoBanner = 2.2;
    audio.warning();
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
      this.particles.explosion(m.x, m.y, m.color, m.kind === 'fast' ? 0.8 : 1);
      if (m.kind !== 'fast') this.trauma = Math.min(1, this.trauma + 0.12);
      audio.smallExplosion();

      this.kills++;
      this.coins += 2;
      this.combo++;
      this.comboTimeout = 1.6;
      this.maxChain = Math.max(this.maxChain, this.combo);
      const points = 25 * (1 + this.combo * 0.25);
      this.score += points;
      if ((allowChain || chained) && this.combo > 1) {
        this.popups.push({ x: m.x, y: m.y, text: `CHAIN x${this.combo}`, color: '#ffd700', life: 1, vy: -40 });
        if (this.combo >= 3) haptics.chain();
      } else {
        this.popups.push({ x: m.x, y: m.y, text: `+${Math.round(points)}`, color: '#ffe9b0', life: 0.8, vy: -46 });
      }

      // drop coin pickup
      if (Math.random() < GAME_CONFIG.PICKUP_CHANCE && this.pickups.length < 30) {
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

  private collectCoin(x: number, y: number) {
    const mult = MODE_CONFIG[this.mode].coinMult * this.player.stats.coinBonus;
    this.coins += 1 * mult;
    this.particles.coinSparkle(x, y);
    audio.coin();
    haptics.coin();
  }

  private collectHealth(x: number, y: number) {
    if (!this.player.alive || this.player.health >= this.player.maxHealth) return;
    this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
    this.particles.smallBurst(x, y, '#4ade80');
    this.popups.push({ x, y, text: 'HULL +1', color: '#5ab058', life: 1, vy: -40 });
    audio.heal();
    haptics.coin();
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
    this.flareCooldown = GAME_CONFIG.FLARE_COOLDOWN;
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
        // destroy up to 6 nearest missiles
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
        // passive abilities: small confirmation popup
        this.popups.push({ x: this.player.x, y: this.player.y - 30, text: this.player.def.abilityName.toUpperCase(), color: '#9be7ff', life: 1.2, vy: -30 });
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
    if (best) this.userData.bestScore = Math.floor(this.score);
    if (this.time > this.userData.bestTime) this.userData.bestTime = this.time;
    this.userData.totalKills += this.kills;
    this.userData.totalCoins += rawCoins;
    if (Math.floor(this.score) > this.userData.bestPerMode[this.mode]) {
      this.userData.bestPerMode[this.mode] = Math.floor(this.score);
    }
    const result: RunResult = {
      score: Math.floor(this.score),
      time: this.time,
      kills: this.kills,
      coins: rawCoins,
      maxChain: this.maxChain,
      damageTaken: this.damageTaken,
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
      abilityCooldown: this.player.def.abilityCooldown,
      abilityName: this.player.def.abilityName,
      flareReady: this.flareCooldown <= 0,
      flareCooldownLeft: Math.max(0, this.flareCooldown),
      flareCooldown: GAME_CONFIG.FLARE_COOLDOWN,
      combo: this.combo,
    });
  }

  private onPauseRequested() {
    // overridden by React via callback below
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
    this.particles.draw(ctx, ox, oy, this.lowPerformance, w, h);
    this.drawPickups(ctx, ox, oy);
    for (const m of this.missiles) m.draw(ctx, ox, oy, atmosphere.fog * 0.8, w, h);
    this.drawFlares(ctx, ox, oy);
    this.player.draw(ctx, ox, oy, this.time, w, h);
    this.drawPopups(ctx, ox, oy);

    ctx.restore();

    // weather overlay
    this.background.drawRain(ctx, w, h, this.time, this.lowPerformance);

    // vignette warning
    this.drawWarning(ctx, w, h);

    // HUD
    this.drawHud(ctx, w, h);

    // banners
    if (this.salvoBanner > 0) this.drawBanner(ctx, w, h, '⚠ SALVO INCOMING ⚠', '#ff4d4d', this.salvoBanner);
    if (this.completeBanner > 0) this.drawBanner(ctx, w, h, 'MISSION COMPLETE', '#4ade80', this.completeBanner);

    // death fade
    if (this.deathTimer > 0 && this.deathTimer < 1.2) {
      const a = 1 - this.deathTimer / 1.2;
      ctx.fillStyle = `rgba(20, 0, 0, ${a * 0.75})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  private drawPickups(ctx: CanvasRenderingContext2D, ox: number, oy: number) {
    for (const p of this.pickups) {
      const sx = p.x - ox;
      const sy = p.y - oy;
      const blink = p.life < 2 ? (Math.sin(this.time * 12) > 0 ? 0.5 : 1) : 1;
      ctx.save();
      ctx.globalAlpha = blink;
      ctx.translate(sx, sy);
      if (p.kind === 'health') {
        // Rare medkit: pulsing green glow with a medical cross.
        const pulse = 1 + Math.sin(this.time * 5) * 0.15;
        ctx.fillStyle = 'rgba(74, 222, 128, 0.18)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.scale(pulse, pulse);
        ctx.fillStyle = '#16a34a';
        ctx.strokeStyle = 'rgba(220, 255, 230, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(-2.4, -5.5, 4.8, 11);
        ctx.fillRect(-5.5, -2.4, 11, 4.8);
      } else {
        // A flat glow is cheaper than allocating a radial gradient per pickup
        // on every frame, and reads the same at game speed.
        ctx.fillStyle = 'rgba(255, 214, 60, 0.16)';
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fill();
        // coin
        ctx.fillStyle = '#ffd700';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.fillStyle = '#b8860b';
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
      ctx.font = 'bold 15px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = p.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.65)';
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
      ctx.fillStyle = `rgba(255,60,60,${0.6 + 0.4 * pulse})`;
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
    const alpha = Math.min(1, t * 1.5);
    const scale = 1 + Math.max(0, t - 2) * 0.4;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w / 2, h * 0.3);
    ctx.scale(scale, scale);
    ctx.font = 'bold 32px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.lineWidth = 6;
    ctx.strokeText(text, 0, 0);
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  private drawHud(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    const pad = 18;

    // ---- top-left: score ----
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(200, 220, 255, 0.82)';
    ctx.fillText('SCORE', pad, pad + 14);
    ctx.font = 'bold 38px Orbitron, "JetBrains Mono", monospace';
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 4;
    const scoreText = `${Math.floor(this.score).toLocaleString()}`;
    ctx.strokeText(scoreText, pad, pad + 52);
    ctx.fillText(scoreText, pad, pad + 52);

    ctx.font = 'bold 12px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(255, 210, 90, 0.92)';
    ctx.fillText(`BEST ${Math.max(this.userData.bestScore, Math.floor(this.score)).toLocaleString()}`, pad, pad + 72);

    // combo
    if (this.combo > 1) {
      ctx.font = 'bold 18px Orbitron, "JetBrains Mono", monospace';
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`COMBO x${this.combo}`, pad, pad + 96);
    }

    // ---- top-center: timer + mode ----
    ctx.textAlign = 'center';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(200, 220, 255, 0.8)';
    ctx.fillText(MODE_CONFIG[this.mode].label, w / 2, pad + 12);
    ctx.font = 'bold 25px "JetBrains Mono", Orbitron, monospace';
    ctx.fillStyle = '#e6f1ff';
    ctx.strokeText(FORMAT.time(this.time), w / 2, pad + 40);
    ctx.fillText(FORMAT.time(this.time), w / 2, pad + 40);

    // ---- top-right: coins (offset left of pause button) ----
    const coinRight = w - pad - 56;
    ctx.textAlign = 'right';
    ctx.font = 'bold 11px "Chakra Petch", sans-serif';
    ctx.fillStyle = 'rgba(200, 220, 255, 0.8)';
    ctx.fillText('COINS', coinRight, pad + 14);
    ctx.font = 'bold 20px "JetBrains Mono", Orbitron, monospace';
    ctx.fillStyle = '#ffd700';
    ctx.fillText(`${Math.floor(this.coins).toLocaleString()}`, coinRight, pad + 34);

    if (this.touchHud) {
      // Touch cockpit layout: center boost/speed/hull at bottom-center so left & right thumb zones remain unobstructed
      const bw = Math.min(220, w * 0.26);
      const bx = w / 2 - bw / 2;
      const by = h - pad - 24;

      // health pips centered above boost bar
      const totalPipW = (this.player.maxHealth - 1) * 18;
      const startHx = w / 2 - totalPipW / 2;
      for (let i = 0; i < this.player.maxHealth; i++) {
        const hx = startHx + i * 18;
        const filled = i < this.player.health;
        ctx.fillStyle = filled ? '#ff5c5c' : 'rgba(255,255,255,0.16)';
        ctx.beginPath();
        ctx.arc(hx, by - 16, 6, 0, Math.PI * 2);
        ctx.fill();
        if (filled) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(hx - 1.5, by - 17.5, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // boost bar
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by, bw, 10);
      const boostRatio = this.player.boostMeter / this.player.maxBoost;
      const boostColor = boostRatio < 0.25 ? '#ff4d4d' : boostRatio < 0.5 ? '#ffb347' : '#4ade80';
      ctx.fillStyle = boostColor;
      ctx.fillRect(bx, by, bw * boostRatio, 10);

      // speed hairline bar
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by + 14, bw, 4);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(bx, by + 14, bw * this.player.speedRatio, 4);

      // missile count under top-center timer
      ctx.textAlign = 'center';
      ctx.font = 'bold 13px Orbitron, monospace';
      ctx.fillStyle = this.missiles.length > 40 ? '#ff6b6b' : '#aee6ff';
      ctx.fillText(`TGT ${this.missiles.length}`, w / 2, pad + 58);
    } else {
      // ---- bottom-left: missile count ----
      ctx.textAlign = 'left';
      ctx.font = 'bold 16px Orbitron, monospace';
      ctx.fillStyle = this.missiles.length > 40 ? '#ff6b6b' : '#aee6ff';
      ctx.fillText(`TGT ${this.missiles.length}`, pad, h - pad - 8);

      // ---- bottom-right: boost bar + speed ----
      const bw = Math.min(240, w * 0.28);
      const bx = w - pad - bw;
      const by = h - pad - 52;
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(200,220,255,0.8)';
      ctx.textAlign = 'left';
      ctx.fillText('BOOST', bx, by - 6);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by, bw, 12);
      const boostRatio = this.player.boostMeter / this.player.maxBoost;
      const boostColor = boostRatio < 0.25 ? '#ff4d4d' : boostRatio < 0.5 ? '#ffb347' : '#4ade80';
      ctx.fillStyle = boostColor;
      ctx.fillRect(bx, by, bw * boostRatio, 12);
      ctx.fillText('SPD', bx, by + 34);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by + 40, bw, 6);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(bx, by + 40, bw * this.player.speedRatio, 6);

      // ---- health pips ----
      for (let i = 0; i < this.player.maxHealth; i++) {
        const hx = bx - 12 - i * 18;
        const filled = i < this.player.health;
        ctx.fillStyle = filled ? '#ff5c5c' : 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.arc(hx, by + 6, 6, 0, Math.PI * 2);
        ctx.fill();
        if (filled) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(hx - 1.5, by + 4.5, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // ---- ability indicator (bottom center) ----
      const ax = w / 2;
      const ay = h - pad - 40;
      ctx.textAlign = 'center';
      ctx.font = 'bold 11px "Chakra Petch", sans-serif';
      ctx.fillStyle = 'rgba(200,220,255,0.8)';
      ctx.fillText(this.player.def.abilityName.toUpperCase(), ax, ay - 8);
      const cdRatio = this.player.abilityReady ? 1 : 1 - this.player.abilityCooldownLeft / this.player.def.abilityCooldown;
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ax, ay, 15, 0, Math.PI * 2);
      ctx.stroke();
      if (cdRatio > 0) {
        ctx.strokeStyle = this.player.abilityReady ? '#4ade80' : '#60a5fa';
        ctx.beginPath();
        ctx.arc(ax, ay, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * cdRatio);
        ctx.stroke();
      }
      ctx.font = 'bold 12px "JetBrains Mono", monospace';
      ctx.fillStyle = this.player.abilityReady ? '#4ade80' : 'rgba(255,255,255,0.5)';
      ctx.fillText(this.player.abilityReady ? 'E' : `${Math.ceil(this.player.abilityCooldownLeft)}`, ax, ay + 4);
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
