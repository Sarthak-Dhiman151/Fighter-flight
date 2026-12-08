import { useCallback, useEffect, useRef, useState } from 'react';
import { GameCanvas } from './game/GameCanvas';
import { RunResult } from './game/engine/game';
import { ACHIEVEMENTS, AIRCRAFT_MAP, MOD_MAP } from './game/constants';
import {
  canClaimDailySupply,
  computePromotionReward,
  computeSortieXp,
  evaluateSortieDirectives,
  getRankInfo,
  nextSupplyReward,
  pickFreshDirective,
  REROLL_COST,
  todayUtcKey,
} from './game/progression';
import {
  aircraftCost,
  hydrateNativeData,
  loadData,
  modCost,
  resetData,
  saveData,
  skinCost,
  upgradeCost,
} from './game/storage';
import { GameMode, RunStats, Screen, TacticalModId, UserData } from './game/types';
import { audio } from './game/audio';
import { haptics, initNativeShell, registerNativeLifecycle } from './game/platform';
import { MenuScreen } from './components/MenuScreen';
import { OpsScreen } from './components/OpsScreen';
import { HangarScreen } from './components/HangarScreen';
import { AchievementsScreen } from './components/AchievementsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { GameOverOverlay, SortieRewardsSummary } from './components/GameOverOverlay';
import { PauseOverlay } from './components/PauseOverlay';

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [userData, setUserData] = useState<UserData>(() => loadData());
  const [mode, setMode] = useState<GameMode>('ENDLESS');
  const [runKey, setRunKey] = useState(0);
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [sortieRewards, setSortieRewards] = useState<SortieRewardsSummary | null>(null);
  const [newAchievements, setNewAchievements] = useState<string[]>([]);
  const [paused, setPaused] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  // keep refs in sync with engine & native lifecycle listeners
  const dataRef = useRef(userData);
  dataRef.current = userData;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const runResultRef = useRef(runResult);
  runResultRef.current = runResult;

  const persist = useCallback((next: UserData) => {
    setUserData(next);
    saveData(next);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    audio.setVolumes(userData.settings.sfxVolume, userData.settings.musicVolume);
    haptics.enabled = userData.settings.haptics;
  }, [userData.settings.sfxVolume, userData.settings.musicVolume, userData.settings.haptics]);

  // Native shell setup, SharedPreferences hydration, and Android back/lifecycle hooks
  useEffect(() => {
    void initNativeShell();
    void hydrateNativeData().then((nativeData) => {
      if (nativeData) {
        setUserData(nativeData);
      }
    });

    const unregister = registerNativeLifecycle({
      onBack: () => {
        const curScreen = screenRef.current;
        if (
          curScreen === 'ops' ||
          curScreen === 'hangar' ||
          curScreen === 'achievements' ||
          curScreen === 'settings'
        ) {
          audio.uiClick();
          haptics.ui();
          setScreen('menu');
          return true;
        }
        if (curScreen === 'game') {
          if (runResultRef.current) {
            audio.uiClick();
            haptics.ui();
            setPaused(false);
            setScreen('menu');
            return true;
          }
          if (pausedRef.current) {
            audio.uiClick();
            haptics.ui();
            setPaused(false);
            return true;
          }
          setPaused(true);
          return true;
        }
        // On main menu: allow Android to exit app cleanly
        return false;
      },
      onBackground: () => {
        if (screenRef.current === 'game' && !runResultRef.current) {
          setPaused(true);
        }
        audio.suspend();
      },
      onForeground: () => {
        audio.resumeContext();
      },
    });

    return unregister;
  }, []);

  // ---------- game flow ----------
  const startGame = useCallback(() => {
    audio.unlock();
    audio.uiClick();
    haptics.ui();
    setRunResult(null);
    setSortieRewards(null);
    setNewAchievements([]);
    setPaused(false);
    setRunKey((k) => k + 1);
    setScreen('game');
  }, []);

  const handleGameOver = useCallback((result: RunResult) => {
    const current = dataRef.current;
    const missionsPlayed = current.missionsPlayed || 0;
    const maxUpgrade = Math.max(0, ...Object.values(current.upgrades));

    const metrics = {
      mode: result.mode,
      score: result.score,
      time: result.time,
      kills: result.kills,
      coins: result.coins,
      maxChain: result.maxChain,
      nearMisses: result.nearMisses,
      reconCompleted: result.reconCompleted,
      flareIntercepts: result.flareIntercepts,
      podsCollected: result.podsCollected,
      damageTaken: result.damageTaken,
    };

    const baseXp = computeSortieXp(metrics);
    const directiveRes = evaluateSortieDirectives(current.directives, metrics);
    const xpEarned = baseXp + directiveRes.bonusXp;
    const nextXp = current.xp + xpEarned;
    const promo = computePromotionReward(current.xp, nextXp);

    const totalEarnedCoins =
      result.coins + directiveRes.bonusCoins + promo.bonusCoins;

    const next: UserData = {
      ...current,
      coins: current.coins + totalEarnedCoins,
      xp: nextXp,
      bestScore: Math.max(current.bestScore, result.score),
      bestTime: Math.max(current.bestTime, result.time),
      totalKills: current.totalKills + result.kills,
      totalCoins: current.totalCoins + totalEarnedCoins,
      totalNearMisses: current.totalNearMisses + result.nearMisses,
      totalReconSectors: current.totalReconSectors + result.reconCompleted,
      directivesCompleted:
        current.directivesCompleted + directiveRes.completedDirectives.length,
      bestPerMode: {
        ...current.bestPerMode,
        [result.mode]: Math.max(current.bestPerMode[result.mode], result.score),
      },
      missionsPlayed: missionsPlayed + 1,
      directives: directiveRes.updatedDirectives,
    };

    const rankLevel = getRankInfo(next.xp).level;
    const stats: RunStats = {
      survivalTime: result.time,
      kills: next.totalKills,
      coinsCollected: next.totalCoins,
      maxChain: result.maxChain,
      damageTaken: result.damageTaken,
      missionsPlayed: next.missionsPlayed,
      unlockedAircraft: next.unlockedAircraft.length,
      maxUpgradeLevel: maxUpgrade,
      nearMisses: result.nearMisses,
      reconCompleted: result.reconCompleted,
      directivesCompleted: next.directivesCompleted,
      rankLevel,
    };

    const earned: string[] = [];
    for (const a of ACHIEVEMENTS) {
      if (!next.unlockedAchievements.includes(a.id) && a.check(stats)) {
        next.unlockedAchievements = [...next.unlockedAchievements, a.id];
        earned.push(a.name);
      }
    }

    saveData(next);
    setUserData(next);
    setRunResult(result);
    setSortieRewards({
      xpEarned,
      directiveBonusCoins: directiveRes.bonusCoins,
      promotionBonusCoins: promo.bonusCoins,
      promotedToTitle: promo.promoted ? promo.newRank.title : null,
      completedDirectives: directiveRes.completedDirectives,
    });
    setNewAchievements(earned);
    if (earned.length > 0 || promo.promoted || directiveRes.completedDirectives.length > 0) {
      audio.unlockSound();
    }
    audio.gameOver();
  }, []);

  // ---------- ops actions ----------
  const claimSupply = () => {
    const d = dataRef.current;
    if (!canClaimDailySupply(d.lastSupplyDate)) return;
    const reward = nextSupplyReward(d.lastSupplyDate, d.supplyStreak);
    const nextXp = d.xp + reward.xp;
    const promo = computePromotionReward(d.xp, nextXp);
    const coinsAdded = reward.coins + promo.bonusCoins;

    const next: UserData = {
      ...d,
      coins: d.coins + coinsAdded,
      totalCoins: d.totalCoins + coinsAdded,
      xp: nextXp,
      lastSupplyDate: todayUtcKey(),
      supplyStreak: reward.streak,
    };

    // Check if promotion or coin milestone unlocked any medal
    const stats: RunStats = {
      survivalTime: 0,
      kills: next.totalKills,
      coinsCollected: next.totalCoins,
      maxChain: 0,
      damageTaken: 0,
      missionsPlayed: next.missionsPlayed,
      unlockedAircraft: next.unlockedAircraft.length,
      maxUpgradeLevel: Math.max(0, ...Object.values(next.upgrades)),
      nearMisses: 0,
      reconCompleted: 0,
      directivesCompleted: next.directivesCompleted,
      rankLevel: getRankInfo(next.xp).level,
    };
    for (const a of ACHIEVEMENTS) {
      if (!next.unlockedAchievements.includes(a.id) && a.check(stats)) {
        next.unlockedAchievements = [...next.unlockedAchievements, a.id];
      }
    }

    persist(next);
    audio.unlockSound();
    haptics.chain();
    showToast(
      promo.promoted
        ? `Supply +₹${coinsAdded} · Promoted to ${promo.newRank.title}!`
        : `Daily supply claimed: +₹${reward.coins} · +${reward.xp} XP`,
    );
  };

  const rerollDirective = (directiveId: string) => {
    const d = dataRef.current;
    const today = todayUtcKey();
    const isFree = d.lastFreeRerollDate !== today;
    if (!isFree && d.coins < REROLL_COST) return;

    const existingTemplates = d.directives.map((item) => item.templateId);
    const updated = d.directives.map((item) =>
      item.id === directiveId ? pickFreshDirective(existingTemplates) : item,
    );

    persist({
      ...d,
      coins: isFree ? d.coins : d.coins - REROLL_COST,
      lastFreeRerollDate: isFree ? today : d.lastFreeRerollDate,
      directives: updated,
    });
    audio.uiClick();
    haptics.ui();
    showToast('Directive rotated.');
  };

  // ---------- hangar actions ----------
  const selectAircraft = (id: string) => {
    haptics.ui();
    persist({ ...dataRef.current, selectedAircraft: id });
  };
  const unlockAircraft = (id: string) => {
    const d = dataRef.current;
    const cost = aircraftCost(id);
    if (d.coins >= cost && !d.unlockedAircraft.includes(id)) {
      const next: UserData = {
        ...d,
        coins: d.coins - cost,
        unlockedAircraft: [...d.unlockedAircraft, id],
        selectedAircraft: id,
      };
      persist(next);
      audio.unlockSound();
      haptics.chain();
      showToast(`${AIRCRAFT_MAP[id].name} unlocked!`);
    }
  };
  const selectMod = (id: TacticalModId) => {
    haptics.ui();
    persist({ ...dataRef.current, selectedMod: id });
  };
  const unlockMod = (id: TacticalModId) => {
    const d = dataRef.current;
    const cost = modCost(id);
    if (d.coins >= cost && !d.unlockedMods.includes(id)) {
      persist({
        ...d,
        coins: d.coins - cost,
        unlockedMods: [...d.unlockedMods, id],
        selectedMod: id,
      });
      audio.unlockSound();
      haptics.ability();
      showToast(`${MOD_MAP[id].name} equipped!`);
    }
  };
  const selectSkin = (id: string) => {
    haptics.ui();
    persist({ ...dataRef.current, selectedSkin: id });
  };
  const unlockSkin = (id: string) => {
    const d = dataRef.current;
    const cost = skinCost(id);
    if (d.coins >= cost && !d.unlockedSkins.includes(id)) {
      persist({
        ...d,
        coins: d.coins - cost,
        unlockedSkins: [...d.unlockedSkins, id],
        selectedSkin: id,
      });
      audio.unlockSound();
      haptics.chain();
      showToast('Livery unlocked!');
    }
  };
  const upgrade = (id: string) => {
    const d = dataRef.current;
    const level = d.upgrades[id] || 0;
    const cost = upgradeCost(id, level);
    if (d.coins >= cost && level < 5) {
      persist({
        ...d,
        coins: d.coins - cost,
        upgrades: { ...d.upgrades, [id]: level + 1 },
      });
      audio.unlockSound();
      haptics.ability();
      showToast('Upgrade installed!');
    }
  };

  const doReset = () => {
    const fresh = resetData();
    setUserData(fresh);
    setScreen('menu');
    showToast('Save data wiped.');
  };

  const quitToMenu = () => {
    audio.uiClick();
    haptics.ui();
    setPaused(false);
    setScreen('menu');
  };

  // ---------- render ----------
  return (
    <div className="w-screen h-screen overflow-hidden bg-void text-bone">
      {screen === 'menu' && (
        <MenuScreen
          userData={userData}
          mode={mode}
          onModeChange={(m) => { setMode(m); audio.uiClick(); haptics.ui(); }}
          onSelectAircraft={selectAircraft}
          onPlay={startGame}
          onOps={() => { setScreen('ops'); audio.uiClick(); haptics.ui(); }}
          onHangar={() => { setScreen('hangar'); audio.uiClick(); haptics.ui(); }}
          onAchievements={() => { setScreen('achievements'); audio.uiClick(); haptics.ui(); }}
          onSettings={() => { setScreen('settings'); audio.uiClick(); haptics.ui(); }}
        />
      )}

      {screen === 'ops' && (
        <OpsScreen
          userData={userData}
          onClaimSupply={claimSupply}
          onRerollDirective={rerollDirective}
          onBack={() => { setScreen('menu'); audio.uiClick(); haptics.ui(); }}
        />
      )}

      {screen === 'hangar' && (
        <HangarScreen
          userData={userData}
          onSelectAircraft={selectAircraft}
          onUnlockAircraft={unlockAircraft}
          onSelectMod={selectMod}
          onUnlockMod={unlockMod}
          onSelectSkin={selectSkin}
          onUnlockSkin={unlockSkin}
          onUpgrade={upgrade}
          onBack={() => { setScreen('menu'); audio.uiClick(); haptics.ui(); }}
        />
      )}

      {screen === 'achievements' && (
        <AchievementsScreen
          userData={userData}
          onBack={() => { setScreen('menu'); audio.uiClick(); haptics.ui(); }}
        />
      )}

      {screen === 'settings' && (
        <SettingsScreen
          userData={userData}
          onUpdate={persist}
          onReset={doReset}
          onBack={() => { setScreen('menu'); audio.uiClick(); haptics.ui(); }}
        />
      )}

      {screen === 'game' && (
        <div className="w-full h-full">
          <GameCanvas
            key={runKey}
            mode={mode}
            userData={userData}
            paused={paused}
            onGameOver={handleGameOver}
            onPause={() => setPaused(true)}
          />
          {paused && !runResult && (
            <PauseOverlay
              onResume={() => { haptics.ui(); setPaused(false); }}
              onRestart={() => { setPaused(false); startGame(); }}
              onQuit={quitToMenu}
            />
          )}
          {runResult && (
            <GameOverOverlay
              result={runResult}
              rewards={sortieRewards}
              userData={userData}
              newAchievements={newAchievements}
              onRetry={() => { setPaused(false); startGame(); }}
              onMenu={quitToMenu}
              onHangar={() => { haptics.ui(); setPaused(false); setScreen('hangar'); }}
              onOps={() => { haptics.ui(); setPaused(false); setScreen('ops'); }}
            />
          )}
        </div>
      )}

      {/* toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[100] panel-strong text-bone font-mono font-bold text-xs px-4 py-2.5 toast-enter pointer-events-none"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
