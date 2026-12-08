import { ActiveDirective, DirectiveMetric, GameMode } from './types';

export interface RankInfo {
  level: number;
  code: string;
  title: string;
  xpStart: number;
  xpNext: number;
  progress: number;       // 0..1 within current rank
  nextRewardCoins: number;
  commandBonusMult: number; // score & coin multiplier from rank (1.00+)
}

interface RankStep {
  code: string;
  title: string;
  xpRequired: number;
  rewardCoins: number;
}

const RANK_LADDER: RankStep[] = [
  { code: 'FG OFF', title: 'Flying Officer', xpRequired: 0, rewardCoins: 0 },
  { code: 'FLT LT', title: 'Flight Lieutenant', xpRequired: 280, rewardCoins: 200 },
  { code: 'SQN LDR', title: 'Squadron Leader', xpRequired: 720, rewardCoins: 300 },
  { code: 'WG CDR', title: 'Wing Commander', xpRequired: 1400, rewardCoins: 450 },
  { code: 'GP CAPT', title: 'Group Captain', xpRequired: 2400, rewardCoins: 600 },
  { code: 'AIR CMDE', title: 'Air Commodore', xpRequired: 3800, rewardCoins: 800 },
  { code: 'AVM', title: 'Air Vice Marshal', xpRequired: 5600, rewardCoins: 1000 },
  { code: 'MARSHAL', title: 'Marshal of the Air Force', xpRequired: 8000, rewardCoins: 1500 },
];

const PRESTIGE_STEP_XP = 3000;
const PRESTIGE_REWARD_COINS = 500;

export function getRankInfo(xpRaw: number): RankInfo {
  const xp = Math.max(0, Math.floor(xpRaw));
  const topLadder = RANK_LADDER[RANK_LADDER.length - 1];

  if (xp >= topLadder.xpRequired) {
    const extraLevels = Math.floor((xp - topLadder.xpRequired) / PRESTIGE_STEP_XP);
    const level = RANK_LADDER.length + extraLevels;
    const xpStart = topLadder.xpRequired + extraLevels * PRESTIGE_STEP_XP;
    const xpNext = xpStart + PRESTIGE_STEP_XP;
    return {
      level,
      code: extraLevels > 0 ? `MARSHAL +${extraLevels}` : topLadder.code,
      title: extraLevels > 0 ? `Marshal Tier ${extraLevels + 1}` : topLadder.title,
      xpStart,
      xpNext,
      progress: Math.max(0, Math.min(1, (xp - xpStart) / PRESTIGE_STEP_XP)),
      nextRewardCoins: PRESTIGE_REWARD_COINS,
      commandBonusMult: 1 + Math.min(0.36, (level - 1) * 0.03),
    };
  }

  let idx = 0;
  for (let i = RANK_LADDER.length - 1; i >= 0; i--) {
    if (xp >= RANK_LADDER[i].xpRequired) {
      idx = i;
      break;
    }
  }

  const cur = RANK_LADDER[idx];
  const next = RANK_LADDER[idx + 1];
  const span = Math.max(1, next.xpRequired - cur.xpRequired);
  return {
    level: idx + 1,
    code: cur.code,
    title: cur.title,
    xpStart: cur.xpRequired,
    xpNext: next.xpRequired,
    progress: Math.max(0, Math.min(1, (xp - cur.xpRequired) / span)),
    nextRewardCoins: next.rewardCoins,
    commandBonusMult: 1 + (idx * 0.03),
  };
}

/** Calculate total promotion coin bonus earned when advancing from oldXp to newXp. */
export function computePromotionReward(oldXp: number, newXp: number): {
  promoted: boolean;
  newRank: RankInfo;
  bonusCoins: number;
} {
  const prev = getRankInfo(oldXp);
  const next = getRankInfo(newXp);
  if (next.level <= prev.level) {
    return { promoted: false, newRank: next, bonusCoins: 0 };
  }
  let bonusCoins = 0;
  for (let lv = prev.level + 1; lv <= next.level; lv++) {
    if (lv <= RANK_LADDER.length) {
      bonusCoins += RANK_LADDER[lv - 1].rewardCoins;
    } else {
      bonusCoins += PRESTIGE_REWARD_COINS;
    }
  }
  return { promoted: true, newRank: next, bonusCoins };
}

export interface SortieMetrics {
  mode: GameMode;
  score: number;
  time: number;
  kills: number;
  coins: number;
  maxChain: number;
  nearMisses: number;
  reconCompleted: number;
  flareIntercepts: number;
  podsCollected: number;
  damageTaken: number;
}

/** Calculate Pilot XP earned in a single sortie. */
export function computeSortieXp(m: SortieMetrics): number {
  if (m.mode === 'TRAINING') {
    return Math.max(5, Math.round(m.time * 0.6 + m.kills * 1.2 + m.nearMisses * 3));
  }
  const modeMult = m.mode === 'HARDCORE' ? 1.4 : m.mode === 'TIME' ? 1.15 : 1.0;
  const raw =
    m.time * 1.6 +
    m.kills * 3.5 +
    m.nearMisses * 8 +
    m.reconCompleted * 45 +
    Math.max(0, m.maxChain - 1) * 6;
  return Math.max(12, Math.round(raw * modeMult));
}

// ==================== SORTIE DIRECTIVES (CONTRACTS) ====================

interface DirectiveTemplate {
  templateId: string;
  title: string;
  desc: string;
  metric: DirectiveMetric;
  target: number;
  rewardCoins: number;
  rewardXp: number;
}

const DIRECTIVE_TEMPLATES: DirectiveTemplate[] = [
  {
    templateId: 'chain_4',
    title: 'Chain Detonation',
    desc: 'Trigger a 4x missile chain in a single sortie.',
    metric: 'run_chain',
    target: 4,
    rewardCoins: 150,
    rewardXp: 120,
  },
  {
    templateId: 'graze_5',
    title: 'Razor Wing',
    desc: 'Pull off 5 near-misses in a single sortie.',
    metric: 'run_near_miss',
    target: 5,
    rewardCoins: 165,
    rewardXp: 130,
  },
  {
    templateId: 'recon_1',
    title: 'Sector Sweep',
    desc: 'Secure 1 Recon Sector during a sortie.',
    metric: 'run_recon',
    target: 1,
    rewardCoins: 160,
    rewardXp: 130,
  },
  {
    templateId: 'kills_24',
    title: 'Scrap Harvest',
    desc: 'Destroy 24 missiles across sorties.',
    metric: 'total_kills',
    target: 24,
    rewardCoins: 150,
    rewardXp: 120,
  },
  {
    templateId: 'survive_70',
    title: 'Combat Patrol',
    desc: 'Survive 70s in Endless or Hardcore mode.',
    metric: 'run_survive',
    target: 70,
    rewardCoins: 180,
    rewardXp: 145,
  },
  {
    templateId: 'flares_4',
    title: 'Decoy Screen',
    desc: 'Intercept 4 missiles with Flares across sorties.',
    metric: 'total_flares',
    target: 4,
    rewardCoins: 140,
    rewardXp: 115,
  },
  {
    templateId: 'pods_2',
    title: 'Field Resupply',
    desc: 'Collect 2 tactical pods (Shield, EMP, or Overdrive).',
    metric: 'total_pods',
    target: 2,
    rewardCoins: 155,
    rewardXp: 125,
  },
  {
    templateId: 'clean_45',
    title: 'Clean Hull',
    desc: 'Fly 45s without taking damage (non-Training).',
    metric: 'run_no_hit_time',
    target: 45,
    rewardCoins: 190,
    rewardXp: 155,
  },
  {
    templateId: 'hardcore_900',
    title: 'Redline Sortie',
    desc: 'Score 900+ points in Hardcore mode.',
    metric: 'run_hardcore_score',
    target: 900,
    rewardCoins: 230,
    rewardXp: 175,
  },
  {
    templateId: 'coins_55',
    title: 'Salvage Quota',
    desc: 'Collect 55 coins across sorties.',
    metric: 'total_coins',
    target: 55,
    rewardCoins: 145,
    rewardXp: 115,
  },
];

let uidCounter = 0;
function makeDirectiveId(templateId: string): string {
  uidCounter = (uidCounter + 1) % 100000;
  return `${templateId}_${Date.now().toString(36)}_${uidCounter}`;
}

export function pickFreshDirective(excludeTemplateIds: string[], seedIndex = 0): ActiveDirective {
  const excluded = new Set(excludeTemplateIds);
  const pool = DIRECTIVE_TEMPLATES.filter((t) => !excluded.has(t.templateId));
  const candidates = pool.length > 0 ? pool : DIRECTIVE_TEMPLATES;
  const chosen = candidates[(Math.floor(Math.random() * candidates.length) + seedIndex) % candidates.length];
  return {
    id: makeDirectiveId(chosen.templateId),
    templateId: chosen.templateId,
    title: chosen.title,
    desc: chosen.desc,
    metric: chosen.metric,
    target: chosen.target,
    progress: 0,
    rewardCoins: chosen.rewardCoins,
    rewardXp: chosen.rewardXp,
  };
}

export function ensureThreeDirectives(existing: ActiveDirective[] | undefined): ActiveDirective[] {
  const validMetrics = new Set<DirectiveMetric>(DIRECTIVE_TEMPLATES.map((t) => t.metric));
  const cleaned: ActiveDirective[] = [];
  if (Array.isArray(existing)) {
    for (const d of existing) {
      if (
        d &&
        typeof d.id === 'string' &&
        typeof d.templateId === 'string' &&
        typeof d.title === 'string' &&
        typeof d.desc === 'string' &&
        validMetrics.has(d.metric) &&
        Number.isFinite(d.target) &&
        d.target > 0
      ) {
        cleaned.push({
          ...d,
          progress: Math.max(0, Math.min(d.target, Math.floor(Number(d.progress) || 0))),
          rewardCoins: Math.max(10, Math.floor(Number(d.rewardCoins) || 120)),
          rewardXp: Math.max(10, Math.floor(Number(d.rewardXp) || 100)),
        });
      }
      if (cleaned.length === 3) break;
    }
  }

  // Deterministic starter trio on brand-new save so new pilots get an approachable set
  if (cleaned.length === 0) {
    const starterIds = ['kills_24', 'graze_5', 'recon_1'];
    return starterIds.map((tid) => {
      const t = DIRECTIVE_TEMPLATES.find((x) => x.templateId === tid) || DIRECTIVE_TEMPLATES[0];
      return {
        id: makeDirectiveId(t.templateId),
        templateId: t.templateId,
        title: t.title,
        desc: t.desc,
        metric: t.metric,
        target: t.target,
        progress: 0,
        rewardCoins: t.rewardCoins,
        rewardXp: t.rewardXp,
      };
    });
  }

  while (cleaned.length < 3) {
    cleaned.push(pickFreshDirective(cleaned.map((c) => c.templateId), cleaned.length));
  }
  return cleaned;
}

export interface DirectiveResolution {
  updatedDirectives: ActiveDirective[];
  completedDirectives: ActiveDirective[];
  bonusCoins: number;
  bonusXp: number;
}

/** Update all 3 active directives after a sortie, auto-payout completed ones, and rotate fresh contracts in. */
export function evaluateSortieDirectives(
  directives: ActiveDirective[],
  m: SortieMetrics,
): DirectiveResolution {
  const completed: ActiveDirective[] = [];
  let bonusCoins = 0;
  let bonusXp = 0;

  const progressed = directives.map((d) => {
    let nextProgress = d.progress;
    switch (d.metric) {
      case 'run_chain':
        nextProgress = Math.max(d.progress, m.maxChain);
        break;
      case 'run_near_miss':
        nextProgress = Math.max(d.progress, m.nearMisses);
        break;
      case 'run_recon':
        nextProgress = Math.max(d.progress, m.reconCompleted);
        break;
      case 'run_survive':
        if (m.mode === 'ENDLESS' || m.mode === 'HARDCORE') {
          nextProgress = Math.max(d.progress, Math.floor(m.time));
        }
        break;
      case 'run_no_hit_time':
        if (m.mode !== 'TRAINING' && m.damageTaken === 0) {
          nextProgress = Math.max(d.progress, Math.floor(m.time));
        }
        break;
      case 'run_hardcore_score':
        if (m.mode === 'HARDCORE') {
          nextProgress = Math.max(d.progress, Math.floor(m.score));
        }
        break;
      case 'total_kills':
        nextProgress = d.progress + m.kills;
        break;
      case 'total_flares':
        nextProgress = d.progress + m.flareIntercepts;
        break;
      case 'total_pods':
        nextProgress = d.progress + m.podsCollected;
        break;
      case 'total_coins':
        nextProgress = d.progress + m.coins;
        break;
      case 'total_recon':
        nextProgress = d.progress + m.reconCompleted;
        break;
    }
    return { ...d, progress: Math.min(d.target, nextProgress) };
  });

  const activeTemplateIds = progressed
    .filter((d) => d.progress < d.target)
    .map((d) => d.templateId);

  const updatedDirectives = progressed.map((d, idx) => {
    if (d.progress >= d.target) {
      completed.push(d);
      bonusCoins += d.rewardCoins;
      bonusXp += d.rewardXp;
      const replacement = pickFreshDirective([...activeTemplateIds, d.templateId], idx);
      activeTemplateIds.push(replacement.templateId);
      return replacement;
    }
    return d;
  });

  return {
    updatedDirectives,
    completedDirectives: completed,
    bonusCoins,
    bonusXp,
  };
}

// ==================== DAILY SUPPLY DISPATCH ====================

export function todayUtcKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function yesterdayUtcKey(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function canClaimDailySupply(lastSupplyDate: string): boolean {
  return lastSupplyDate !== todayUtcKey();
}

export function nextSupplyReward(lastSupplyDate: string, currentStreak: number): {
  streak: number;
  coins: number;
  xp: number;
} {
  const continuing = lastSupplyDate === yesterdayUtcKey();
  const streak = continuing ? Math.min(7, Math.max(1, currentStreak) + 1) : 1;
  return {
    streak,
    coins: 110 + streak * 35,
    xp: 90 + streak * 15,
  };
}

export const REROLL_COST = 40;
