import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine, HudState, RunResult } from './engine/game';
import { GameMode, UserData } from './types';
import { input } from './input';
import { isNativeApp } from './platform';

interface Props {
  mode: GameMode;
  userData: UserData;
  paused: boolean;
  onGameOver: (result: RunResult) => void;
  onPause: () => void;
}

function findTouch(list: React.TouchList, id: number): React.Touch | null {
  for (let i = 0; i < list.length; i++) {
    if (list[i].identifier === id) return list[i];
  }
  return null;
}

const MIN_LOGICAL_SHORT_SIDE = 600;

export const GameCanvas: React.FC<Props> = ({ mode, userData, paused, onGameOver, onPause }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [isTouch, setIsTouch] = useState(() => isNativeApp());
  const [hud, setHud] = useState<HudState | null>(null);
  const [boostActive, setBoostActive] = useState(false);
  const [bankState, setBankState] = useState<{ left: boolean; right: boolean }>({ left: false, right: false });

  // Multi-touch safe joystick / follow state
  const [joy, setJoy] = useState({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
  const joyOrigin = useRef({ x: 0, y: 0 });
  const joyTouchId = useRef<number | null>(null);

  const touchMode = userData.settings.touchControl || 'joystick';

  const handleGameOver = useCallback((result: RunResult) => {
    input.clearTouchControls();
    setBoostActive(false);
    setBankState({ left: false, right: false });
    onGameOver(result);
  }, [onGameOver]);

  const handlePause = useCallback(() => {
    input.clearTouchControls();
    joyTouchId.current = null;
    setJoy({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
    setBoostActive(false);
    setBankState({ left: false, right: false });
    engineRef.current?.pause();
    onPause();
  }, [onPause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isTouchDevice =
      isNativeApp() || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouch(isTouchDevice);

    const engine = new GameEngine(canvas, mode, { ...userData }, setHud, handleGameOver);
    engine.pauseCallback = handlePause;
    engineRef.current = engine;
    input.attach();

    const onResize = () => {
      const vw = Math.max(1, window.innerWidth);
      const vh = Math.max(1, window.innerHeight);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const renderScale = Math.min(1, Math.min(vw, vh) / MIN_LOGICAL_SHORT_SIDE);
      const logicalW = vw / renderScale;
      const logicalH = vh / renderScale;

      canvas.width = Math.floor(vw * dpr);
      canvas.height = Math.floor(vh * dpr);
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        const scale = dpr * renderScale;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
      }
      engine.setViewport(logicalW, logicalH, isTouchDevice);
    };
    onResize();

    engine.start();

    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);

    return () => {
      engine.destroy();
      input.detach();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, userData.selectedAircraft, userData.selectedSkin]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (paused) {
      input.clearTouchControls();
      joyTouchId.current = null;
      setJoy({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
      setBoostActive(false);
      setBankState({ left: false, right: false });
      engine.pause();
    } else {
      engine.resume();
    }
  }, [paused]);

  useEffect(() => {
    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden) {
        input.clearTouchControls();
        engine.pause();
      } else if (!paused) {
        engine.resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [paused]);

  // ---- Floating Joystick & Touch-Follow handlers (tracked by touch identifier) ----
  const updateFollowVector = (clientX: number, clientY: number) => {
    const cx = window.innerWidth * 0.5;
    const cy = window.innerHeight * 0.5;
    const dx = clientX - cx;
    const dy = clientY - cy;
    input.setJoystick(true, dx, dy, 8, 90);
    setJoy({ active: true, x: clientX, y: clientY, dx: 0, dy: 0 });
  };

  const onSteerTouchStart = (e: React.TouchEvent) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    if (touchMode === 'follow') {
      updateFollowVector(t.clientX, t.clientY);
    } else {
      joyOrigin.current = { x: t.clientX, y: t.clientY };
      input.setJoystick(true, 0, 0);
      setJoy({ active: true, x: t.clientX, y: t.clientY, dx: 0, dy: 0 });
    }
  };

  const onSteerTouchMove = (e: React.TouchEvent) => {
    if (joyTouchId.current === null) return;
    const t = findTouch(e.changedTouches, joyTouchId.current);
    if (!t) return;
    if (touchMode === 'follow') {
      updateFollowVector(t.clientX, t.clientY);
    } else {
      const rawDx = t.clientX - joyOrigin.current.x;
      const rawDy = t.clientY - joyOrigin.current.y;
      const mag = Math.hypot(rawDx, rawDy);
      const clampedMag = Math.min(mag, 64);
      const clampedDx = mag > 0 ? (rawDx / mag) * clampedMag : 0;
      const clampedDy = mag > 0 ? (rawDy / mag) * clampedMag : 0;
      input.setJoystick(true, rawDx, rawDy);
      setJoy({
        active: true,
        x: joyOrigin.current.x,
        y: joyOrigin.current.y,
        dx: clampedDx,
        dy: clampedDy,
      });
    }
  };

  const onSteerTouchEnd = (e: React.TouchEvent) => {
    if (joyTouchId.current === null) return;
    const ended = findTouch(e.changedTouches, joyTouchId.current);
    if (!ended) return;
    joyTouchId.current = null;
    input.clearJoystick();
    setJoy({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
  };

  const useAbility = () => {
    engineRef.current?.useAbilityPublic?.();
  };

  const fireFlare = () => {
    engineRef.current?.fireFlarePublic?.();
  };

  const setBoost = (held: boolean) => {
    input.boostHeld = held;
    setBoostActive(held);
  };

  const setBankLeft = (held: boolean) => {
    input.touchLeft = held;
    setBankState((s) => ({ ...s, left: held }));
  };

  const setBankRight = (held: boolean) => {
    input.touchRight = held;
    setBankState((s) => ({ ...s, right: held }));
  };

  // Cooldown progress helpers for mobile buttons
  const isPassiveAbility = hud ? hud.abilityCooldown === 0 : false;
  const abilityReady = hud ? hud.abilityReady : true;
  const abilityRatio = !hud || hud.abilityCooldown === 0
    ? 1
    : hud.abilityReady
      ? 1
      : Math.max(0, Math.min(1, 1 - hud.abilityCooldownLeft / hud.abilityCooldown));

  const flareReady = hud ? hud.flareReady : true;
  const flareRatio = !hud || hud.flareCooldown === 0
    ? 1
    : hud.flareReady
      ? 1
      : Math.max(0, Math.min(1, 1 - hud.flareCooldownLeft / hud.flareCooldown));

  const ringCircumference = 2 * Math.PI * 24;

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-slate-900 select-none"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* pause button */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); handlePause(); }}
        style={{
          top: 'calc(0.75rem + env(safe-area-inset-top, 0px))',
          right: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
        }}
        className="absolute z-20 w-10 h-10 rounded bg-void/70 backdrop-blur border border-steel-blue/25 text-ash font-bold text-sm hover:bg-void/85 hover:border-steel-blue/40 active:scale-95 transition flex items-center justify-center"
        aria-label="Pause"
      >
        &#x23f8;
      </button>

      {/* ability button with live radial cooldown ring */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); useAbility(); }}
        disabled={isPassiveAbility}
        style={{
          bottom: 'calc(6.5rem + env(safe-area-inset-bottom, 0px))',
          right: 'calc(1.25rem + env(safe-area-inset-right, 0px))',
        }}
        className={`absolute z-20 w-14 h-14 rounded-full bg-void/70 backdrop-blur transition flex items-center justify-center ${
          isPassiveAbility
            ? 'opacity-55 border border-steel-blue/25 text-fog cursor-default'
            : abilityReady
              ? 'border border-ok/50 text-ok shadow-[0_0_12px_rgba(74,222,128,0.2)] active:scale-95'
              : 'border border-steel-blue/30 text-ash/70 active:scale-95'
        }`}
        aria-label="Ability"
        title="Ability (E)"
      >
        <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 56 56">
          <circle cx="28" cy="28" r="24" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
          <circle
            cx="28"
            cy="28"
            r="24"
            fill="none"
            stroke={isPassiveAbility ? '#60a5fa' : abilityReady ? '#4ade80' : '#60a5fa'}
            strokeWidth="3"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringCircumference * (1 - abilityRatio)}
          />
        </svg>
        <span className="relative font-black text-[11px] font-mono">
          {isPassiveAbility
            ? 'PAS'
            : abilityReady
              ? 'AB'
              : `${Math.ceil(hud?.abilityCooldownLeft || 0)}s`}
        </span>
      </button>

      {/* flare / deploy button with live cooldown progress */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); fireFlare(); }}
        style={{
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
          right: 'calc(6.75rem + env(safe-area-inset-right, 0px))',
        }}
        className={`absolute z-20 w-20 h-14 rounded-xl bg-void/70 backdrop-blur border-2 font-bold text-[10px] tracking-widest active:scale-95 transition flex flex-col items-center justify-center overflow-hidden ${
          flareReady
            ? 'border-amber-dim/60 text-amber shadow-[0_0_10px_rgba(192,144,48,0.15)]'
            : 'border-amber-dim/25 text-fog/70'
        }`}
        aria-label="Deploy flares"
        title="Deploy defensive flares (F / X)"
      >
        <span>{flareReady ? 'FLARE' : `${(hud?.flareCooldownLeft || 0).toFixed(1)}s`}</span>
        <span className="mt-1 w-12 h-1 rounded-full bg-white/10 overflow-hidden">
          <span
            className="block h-full bg-amber transition-all duration-100"
            style={{ width: `${flareRatio * 100}%` }}
          />
        </span>
      </button>

      {/* boost button */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); setBoost(true); }}
        onPointerUp={() => setBoost(false)}
        onPointerLeave={() => setBoost(false)}
        onPointerCancel={() => setBoost(false)}
        style={{
          bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
          right: 'calc(1.25rem + env(safe-area-inset-right, 0px))',
        }}
        className={`absolute z-20 w-20 h-16 rounded-xl backdrop-blur border-2 font-bold text-[11px] tracking-widest active:scale-95 transition flex items-center justify-center ${
          boostActive
            ? 'bg-ice/25 border-ice text-bone shadow-[0_0_16px_rgba(90,138,191,0.35)]'
            : 'bg-void/70 border-ice/45 text-ice'
        }`}
        aria-label="Boost"
      >
        BOOST
      </button>

      {/* Left-hand touch steering controls */}
      {isTouch && touchMode === 'split' && (
        <div
          className="absolute z-20 flex gap-3"
          style={{
            bottom: 'calc(1.25rem + env(safe-area-inset-bottom, 0px))',
            left: 'calc(1.25rem + env(safe-area-inset-left, 0px))',
          }}
        >
          <button
            onPointerDown={(e) => { e.stopPropagation(); setBankLeft(true); }}
            onPointerUp={() => setBankLeft(false)}
            onPointerLeave={() => setBankLeft(false)}
            onPointerCancel={() => setBankLeft(false)}
            className={`w-18 h-16 rounded-xl backdrop-blur border-2 font-black text-lg transition flex items-center justify-center ${
              bankState.left
                ? 'bg-ice/25 border-ice text-bone'
                : 'bg-void/70 border-steel-blue/40 text-ash'
            }`}
            aria-label="Bank left"
          >
            &#x25C0;
          </button>
          <button
            onPointerDown={(e) => { e.stopPropagation(); setBankRight(true); }}
            onPointerUp={() => setBankRight(false)}
            onPointerLeave={() => setBankRight(false)}
            onPointerCancel={() => setBankRight(false)}
            className={`w-18 h-16 rounded-xl backdrop-blur border-2 font-black text-lg transition flex items-center justify-center ${
              bankState.right
                ? 'bg-ice/25 border-ice text-bone'
                : 'bg-void/70 border-steel-blue/40 text-ash'
            }`}
            aria-label="Bank right"
          >
            &#x25B6;
          </button>
        </div>
      )}

      {isTouch && touchMode !== 'split' && (
        <div
          className={`absolute left-0 bottom-0 top-0 z-10 ${touchMode === 'follow' ? 'w-[65%]' : 'w-1/2'}`}
          onTouchStart={onSteerTouchStart}
          onTouchMove={onSteerTouchMove}
          onTouchEnd={onSteerTouchEnd}
          onTouchCancel={onSteerTouchEnd}
        >
          {joy.active && touchMode === 'joystick' && (
            <div
              className="absolute w-28 h-28 rounded-full border border-ice/35 bg-void/35 pointer-events-none"
              style={{ left: joy.x - 56, top: joy.y - 56 }}
            >
              <div
                className="absolute w-12 h-12 rounded-full bg-ice/45 border border-ice/60 pointer-events-none"
                style={{ left: 56 + joy.dx * 0.72 - 24, top: 56 + joy.dy * 0.72 - 24 }}
              />
            </div>
          )}
          {joy.active && touchMode === 'follow' && (
            <div
              className="absolute w-12 h-12 rounded-full border-2 border-ice/60 bg-ice/15 pointer-events-none"
              style={{ left: joy.x - 24, top: joy.y - 24 }}
            />
          )}
        </div>
      )}

      {/* control hints (desktop) */}
      {!isTouch && (
        <div className="absolute top-16 right-3 z-10 text-right text-[9px] leading-relaxed text-fog/40 font-mono pointer-events-none">
          WASD / ARROWS FLY
          <br />
          SPACE BOOST
          <br />
          E ABILITY
          <br />
          F/X FLARES
          <br />
          P/ESC PAUSE
        </div>
      )}
    </div>
  );
};
