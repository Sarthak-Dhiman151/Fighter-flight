import { useCallback, useEffect, useRef, useState } from 'react';
import { AIRCRAFT_MAP } from './constants';
import { GameEngine, HudState, RunResult } from './engine/game';
import { GameMode, UserData } from './types';
import { input } from './input';
import { haptics, isNativeApp } from './platform';

interface Props {
  mode: GameMode;
  userData: UserData;
  paused: boolean;
  onGameOver: (result: RunResult) => void;
  onPause: () => void;
}

const MIN_LOGICAL_SHORT_SIDE = 600;
const JOY_MAX_RADIUS = 44;
const JOY_DEADZONE = 7;

function detectTouchCapable(): boolean {
  if (isNativeApp()) return true;
  if (typeof window === 'undefined') return false;
  return (
    'ontouchstart' in window ||
    navigator.maxTouchPoints > 0 ||
    window.matchMedia?.('(pointer: coarse)').matches === true
  );
}

function AbilityGlyph({ abilityId }: { abilityId: string }) {
  switch (abilityId) {
    case 'surge':
      return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M13 2L4.5 13.5h6L9.5 22 19.5 10.5h-6L13 2z" />
        </svg>
      );
    case 'barrage':
      return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="7.5" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
          <path d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22" strokeLinecap="round" />
        </svg>
      );
    case 'jammer':
      return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
          <path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13" />
        </svg>
      );
    case 'flares':
      return (
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2l2.1 5.4L19.5 9l-4.8 3.3 1.6 5.7L12 14.8 7.7 18l1.6-5.7L4.5 9l5.4-1.6L12 2z" />
        </svg>
      );
    default:
      return (
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8-4.3-4.1 5.9-.9L12 3z" />
        </svg>
      );
  }
}

function shortAbilityTag(abilityId: string): string {
  switch (abilityId) {
    case 'surge': return 'SURGE';
    case 'barrage': return 'SALVO';
    case 'jammer': return 'ECM';
    case 'flares': return 'DECOY';
    default: return 'AUTO';
  }
}

export const GameCanvas: React.FC<Props> = ({ mode, userData, paused, onGameOver, onPause }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [isTouch, setIsTouch] = useState(detectTouchCapable);
  const [hud, setHud] = useState<HudState | null>(null);
  const [boostActive, setBoostActive] = useState(false);
  const [brakeActive, setBrakeActive] = useState(false);

  // Fixed joystick state: always anchored at the bezel center, knob offset in px
  const [stick, setStick] = useState({ active: false, dx: 0, dy: 0, angle: -Math.PI / 2, mag: 0 });
  const joyPointerId = useRef<number | null>(null);
  const joyCenter = useRef({ x: 0, y: 0 });
  const boostPointerId = useRef<number | null>(null);
  const brakePointerId = useRef<number | null>(null);

  const stickOnRight = userData.settings.joystickSide === 'right';
  const defaultAbilityId = (AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas).abilityId;
  const defaultAbilityCooldown = (AIRCRAFT_MAP[userData.selectedAircraft] || AIRCRAFT_MAP.tejas).abilityCooldown;

  const resetControlsState = useCallback(() => {
    input.clearTouchControls();
    joyPointerId.current = null;
    boostPointerId.current = null;
    brakePointerId.current = null;
    setStick((prev) => (prev.active || prev.dx !== 0 || prev.dy !== 0 ? { active: false, dx: 0, dy: 0, angle: prev.angle, mag: 0 } : prev));
    setBoostActive(false);
    setBrakeActive(false);
  }, []);

  const handleGameOver = useCallback((result: RunResult) => {
    resetControlsState();
    onGameOver(result);
  }, [onGameOver, resetControlsState]);

  const handlePause = useCallback(() => {
    resetControlsState();
    engineRef.current?.pause();
    onPause();
  }, [onPause, resetControlsState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const touchCapable = detectTouchCapable();
    setIsTouch(touchCapable);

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
      engine.setViewport(logicalW, logicalH, touchCapable);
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
      resetControlsState();
      engine.pause();
    } else {
      engine.resume();
    }
  }, [paused, resetControlsState]);

  useEffect(() => {
    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden) {
        resetControlsState();
        engine.pause();
      } else if (!paused) {
        engine.resume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [paused, resetControlsState]);

  // ---- Fixed Analog Joystick pointer handlers ----
  const applyStickPosition = (clientX: number, clientY: number) => {
    const rawDx = clientX - joyCenter.current.x;
    const rawDy = clientY - joyCenter.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clamped = Math.min(dist, JOY_MAX_RADIUS);
    const visualDx = dist > 0.001 ? (rawDx / dist) * clamped : 0;
    const visualDy = dist > 0.001 ? (rawDy / dist) * clamped : 0;
    const angle = dist > JOY_DEADZONE ? Math.atan2(rawDy, rawDx) : stick.angle;
    const normMag = dist < JOY_DEADZONE ? 0 : (clamped - JOY_DEADZONE) / (JOY_MAX_RADIUS - JOY_DEADZONE);

    input.setJoystick(true, rawDx, rawDy, JOY_DEADZONE, JOY_MAX_RADIUS);
    setStick({ active: true, dx: visualDx, dy: visualDy, angle, mag: normMag });
  };

  const onJoyPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if synthetic event does not support pointer capture.
    }
    const rect = e.currentTarget.getBoundingClientRect();
    joyCenter.current = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
    joyPointerId.current = e.pointerId;
    haptics.ui();
    applyStickPosition(e.clientX, e.clientY);
  };

  const onJoyPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    applyStickPosition(e.clientX, e.clientY);
  };

  const onJoyPointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== joyPointerId.current) return;
    joyPointerId.current = null;
    input.clearJoystick();
    setStick((prev) => ({ active: false, dx: 0, dy: 0, angle: prev.angle, mag: 0 }));
  };

  // ---- Hold buttons (Boost & Airbrake) ----
  const onBoostDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (boostPointerId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    boostPointerId.current = e.pointerId;
    input.boostHeld = true;
    setBoostActive(true);
    haptics.ui();
  };

  const onBoostRelease = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== boostPointerId.current) return;
    boostPointerId.current = null;
    input.boostHeld = false;
    setBoostActive(false);
  };

  const onBrakeDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (brakePointerId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    brakePointerId.current = e.pointerId;
    input.brakeHeld = true;
    setBrakeActive(true);
    haptics.ui();
  };

  const onBrakeRelease = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== brakePointerId.current) return;
    brakePointerId.current = null;
    input.brakeHeld = false;
    setBrakeActive(false);
  };

  const useAbility = () => {
    engineRef.current?.useAbilityPublic?.();
  };

  const fireFlare = () => {
    engineRef.current?.fireFlarePublic?.();
  };

  // ---- HUD & ring calculations ----
  const abilityId = hud ? hud.abilityId : defaultAbilityId;
  const abilityCooldown = hud ? hud.abilityCooldown : defaultAbilityCooldown;
  const isPassiveAbility = abilityCooldown === 0;
  const abilityReady = hud ? hud.abilityReady : true;
  const abilityRatio = isPassiveAbility
    ? 1
    : abilityReady
      ? 1
      : Math.max(0, Math.min(1, 1 - (hud?.abilityCooldownLeft || 0) / Math.max(0.1, abilityCooldown)));

  const flareReady = hud ? hud.flareReady : true;
  const flareRatio = !hud || hud.flareCooldown === 0
    ? 1
    : flareReady
      ? 1
      : Math.max(0, Math.min(1, 1 - hud.flareCooldownLeft / hud.flareCooldown));

  const boostRatio = hud ? Math.max(0, Math.min(1, hud.boost / Math.max(1, hud.maxBoost))) : 1;
  const boostStroke = boostRatio < 0.25 ? '#ff4d4d' : boostRatio < 0.5 ? '#ffb347' : '#5ac8fa';

  const boostCircumference = 2 * Math.PI * 36;
  const medCircumference = 2 * Math.PI * 28;

  // Dynamic positioning helpers for Left-Stick vs Mirrored Right-Stick layouts
  const stickSideStyle: React.CSSProperties = stickOnRight
    ? {
        right: 'calc(0.5rem + env(safe-area-inset-right, 0px))',
        bottom: 'calc(0.35rem + env(safe-area-inset-bottom, 0px))',
      }
    : {
        left: 'calc(0.5rem + env(safe-area-inset-left, 0px))',
        bottom: 'calc(0.35rem + env(safe-area-inset-bottom, 0px))',
      };

  const actionPos = (offsetFromEdgeRem: number, bottomRem: number): React.CSSProperties =>
    stickOnRight
      ? {
          left: `calc(${offsetFromEdgeRem}rem + env(safe-area-inset-left, 0px))`,
          bottom: `calc(${bottomRem}rem + env(safe-area-inset-bottom, 0px))`,
          touchAction: 'none',
        }
      : {
          right: `calc(${offsetFromEdgeRem}rem + env(safe-area-inset-right, 0px))`,
          bottom: `calc(${bottomRem}rem + env(safe-area-inset-bottom, 0px))`,
          touchAction: 'none',
        };

  // Directional sector arc path on the fixed joystick bezel when engaged
  const headingDeg = (stick.angle * 180) / Math.PI;

  return (
    <div
      className="fixed inset-0 overflow-hidden bg-slate-900 select-none"
      style={{ touchAction: 'none', WebkitUserSelect: 'none' }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* Top-right Pause Button */}
      <button
        type="button"
        onPointerDown={(e) => { e.stopPropagation(); handlePause(); }}
        style={{
          top: 'calc(0.75rem + env(safe-area-inset-top, 0px))',
          right: 'calc(0.75rem + env(safe-area-inset-right, 0px))',
          touchAction: 'none',
        }}
        className="absolute z-30 w-11 h-11 rounded-lg bg-void/85 border border-steel-blue/40 text-bone/90 active:scale-95 transition-transform flex items-center justify-center shadow-lg"
        aria-label="Pause"
      >
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
          <rect x="6" y="5" width="4" height="14" rx="1" />
          <rect x="14" y="5" width="4" height="14" rx="1" />
        </svg>
      </button>

      {/* ==================== MOBILE FLIGHT DECK ==================== */}
      {isTouch && (
        <>
          {/* 1. FIXED ANALOG FLIGHT STICK (Always visible on steering side) */}
          <div
            onPointerDown={onJoyPointerDown}
            onPointerMove={onJoyPointerMove}
            onPointerUp={onJoyPointerRelease}
            onPointerCancel={onJoyPointerRelease}
            onLostPointerCapture={onJoyPointerRelease}
            style={{ ...stickSideStyle, touchAction: 'none' }}
            className="absolute z-20 w-44 h-44 flex items-center justify-center"
            aria-label="Aircraft flight stick"
          >
            {/* Visual 136px tactical compass housing */}
            <div className="relative w-[136px] h-[136px] rounded-full flex items-center justify-center shadow-lg">
              <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 136 136">
                {/* Outer armored bezel */}
                <circle
                  cx="68"
                  cy="68"
                  r="64"
                  fill="rgba(8, 12, 22, 0.66)"
                  stroke={stick.active ? 'rgba(110, 160, 212, 0.65)' : 'rgba(90, 138, 191, 0.28)'}
                  strokeWidth="1.8"
                />
                {/* Inner deadzone / guide ring */}
                <circle
                  cx="68"
                  cy="68"
                  r="44"
                  fill="none"
                  stroke="rgba(90, 138, 191, 0.14)"
                  strokeWidth="1"
                  strokeDasharray="3 4"
                />
                {/* Subtle HUD crosshair */}
                <line x1="68" y1="16" x2="68" y2="30" stroke="rgba(154,154,176,0.22)" strokeWidth="1.2" />
                <line x1="68" y1="106" x2="68" y2="120" stroke="rgba(154,154,176,0.22)" strokeWidth="1.2" />
                <line x1="16" y1="68" x2="30" y2="68" stroke="rgba(154,154,176,0.22)" strokeWidth="1.2" />
                <line x1="106" y1="68" x2="120" y2="68" stroke="rgba(154,154,176,0.22)" strokeWidth="1.2" />

                {/* Diagonal 45° compass ticks */}
                <line x1="27" y1="27" x2="32" y2="32" stroke="rgba(154,154,176,0.18)" strokeWidth="1.2" />
                <line x1="109" y1="27" x2="104" y2="32" stroke="rgba(154,154,176,0.18)" strokeWidth="1.2" />
                <line x1="27" y1="109" x2="32" y2="104" stroke="rgba(154,154,176,0.18)" strokeWidth="1.2" />
                <line x1="109" y1="109" x2="104" y2="104" stroke="rgba(154,154,176,0.18)" strokeWidth="1.2" />

                {/* Cardinal directional chevrons */}
                <path d="M68 8 L64 14 L72 14 Z" fill="rgba(110, 160, 212, 0.55)" />
                <path d="M128 68 L122 64 L122 72 Z" fill="rgba(110, 160, 212, 0.4)" />
                <path d="M68 128 L64 122 L72 122 Z" fill="rgba(110, 160, 212, 0.4)" />
                <path d="M8 68 L14 64 L14 72 Z" fill="rgba(110, 160, 212, 0.4)" />

                {/* Active heading indicator arc & vector line */}
                {stick.active && stick.mag > 0.05 && (
                  <>
                    <g transform={`rotate(${headingDeg} 68 68)`}>
                      <path
                        d="M 123.4 36 A 64 64 0 0 1 123.4 100"
                        fill="none"
                        stroke="#6ea0d4"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                      />
                    </g>
                    <line
                      x1="68"
                      y1="68"
                      x2={68 + stick.dx}
                      y2={68 + stick.dy}
                      stroke="rgba(110, 160, 212, 0.55)"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>

              {/* Idle label */}
              {!stick.active && (
                <span className="absolute bottom-3.5 text-[9px] font-mono font-bold text-ash/60 pointer-events-none">
                  Steer
                </span>
              )}

              {/* Spring-centered tactile thumbstick knob */}
              <div
                style={{
                  transform: `translate3d(${stick.dx}px, ${stick.dy}px, 0)`,
                  transition: stick.active ? 'none' : 'transform 140ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`relative w-[54px] h-[54px] rounded-full flex items-center justify-center pointer-events-none shadow-lg ${
                  stick.active
                    ? 'bg-steel-light border-2 border-ice-glow'
                    : 'bg-steel border border-ice/50'
                }`}
              >
                <svg className="w-7 h-7" viewBox="0 0 28 28" aria-hidden="true">
                  <circle cx="14" cy="14" r="12" fill="none" stroke="rgba(241,245,249,0.28)" strokeWidth="1.2" />
                  <circle cx="14" cy="14" r="3.2" fill={stick.active ? '#f1f5f9' : '#38bdf8'} />
                </svg>
              </div>
            </div>
          </div>

          {/* 2. ACTION CLUSTER (Opposite side ergonomic radial thumb arc) */}

          {/* PRIMARY ANCHOR: BOOST (Afterburner) */}
          <button
            type="button"
            onPointerDown={onBoostDown}
            onPointerUp={onBoostRelease}
            onPointerCancel={onBoostRelease}
            onLostPointerCapture={onBoostRelease}
            style={actionPos(1.15, 1.0)}
            className={`absolute z-20 w-[82px] h-[82px] rounded-full flex flex-col items-center justify-center transition-transform duration-75 shadow-lg ${
              boostActive ? 'scale-95 bg-[#162d4a]' : 'bg-void/85'
            }`}
            aria-label="Afterburner Boost"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 82 82">
              <circle cx="41" cy="41" r="36" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3.5" />
              <circle
                cx="41"
                cy="41"
                r="36"
                fill="none"
                stroke={boostStroke}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeDasharray={boostCircumference}
                strokeDashoffset={boostCircumference * (1 - boostRatio)}
              />
            </svg>
            <svg
              className={`w-6 h-6 transition-colors ${boostActive ? 'text-bone' : 'text-ice-glow'}`}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2C9.2 6.1 7 9.4 7 13.2A5 5 0 0 0 17 13.2C17 9.4 14.8 6.1 12 2zm0 16.2a2.6 2.6 0 0 1-2.6-2.6c0-1.9 1.1-3.5 2.6-5.6 1.5 2.1 2.6 3.7 2.6 5.6A2.6 2.6 0 0 1 12 18.2z" />
            </svg>
            <span className={`mt-0.5 text-[9px] font-bold font-mono ${boostActive ? 'text-bone' : 'text-ice-glow'}`}>
              Boost
            </span>
          </button>

          {/* ARC SLOT 1 (Horizontal neighbor): FLARE (IR Countermeasures) */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); fireFlare(); }}
            style={actionPos(7.35, 1.0)}
            className={`absolute z-20 w-16 h-16 rounded-full bg-void/85 flex flex-col items-center justify-center active:scale-95 transition-transform shadow-lg ${
              flareReady ? '' : 'opacity-80'
            }`}
            aria-label="Deploy defensive flares"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke={flareReady ? '#f59e0b' : 'rgba(245, 158, 11, 0.45)'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={medCircumference}
                strokeDashoffset={medCircumference * (1 - flareRatio)}
              />
            </svg>
            <svg
              className={`w-5 h-5 ${flareReady ? 'text-amber' : 'text-fog'}`}
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2l1.6 4.4L18 8l-4.4 1.6L12 14l-1.6-4.4L6 8l4.4-1.6L12 2zm6 11l.9 2.2L21 16l-2.1.8L18 19l-.9-2.2L15 16l2.1-.8L18 13zM6.5 14l1 2.5L10 17.5l-2.5 1-1 2.5-1-2.5L3 17.5l2.5-1 1-2.5z" />
            </svg>
            <span className={`mt-0.5 text-[9px] font-bold font-mono ${flareReady ? 'text-amber' : 'text-ash/75'}`}>
              {flareReady ? 'Flare' : `${(hud?.flareCooldownLeft || 0).toFixed(1)}s`}
            </span>
          </button>

          {/* ARC SLOT 2 (Diagonal upper): SPECIAL ABILITY */}
          <button
            type="button"
            onPointerDown={(e) => { e.stopPropagation(); useAbility(); }}
            disabled={isPassiveAbility}
            style={actionPos(6.55, 5.75)}
            className={`absolute z-20 w-16 h-16 rounded-full bg-void/85 flex flex-col items-center justify-center transition-transform shadow-lg ${
              isPassiveAbility
                ? 'opacity-55 cursor-default'
                : abilityReady
                  ? 'active:scale-95'
                  : 'opacity-80 active:scale-95'
            }`}
            aria-label="Aircraft Special Ability"
          >
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="3" />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                stroke={isPassiveAbility ? '#60a5fa' : abilityReady ? '#4ade80' : '#60a5fa'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={medCircumference}
                strokeDashoffset={medCircumference * (1 - abilityRatio)}
              />
            </svg>
            <span className={isPassiveAbility ? 'text-ice' : abilityReady ? 'text-green-400' : 'text-fog'}>
              <AbilityGlyph abilityId={abilityId} />
            </span>
            <span
              className={`mt-0.5 text-[9px] font-bold font-mono ${
                isPassiveAbility ? 'text-ice/80' : abilityReady ? 'text-green-400' : 'text-ash/75'
              }`}
            >
              {isPassiveAbility
                ? 'Auto'
                : abilityReady
                  ? shortAbilityTag(abilityId)
                  : `${Math.ceil(hud?.abilityCooldownLeft || 0)}s`}
            </span>
          </button>

          {/* ARC SLOT 3 (Above Boost): AIRBRAKE (High-G tight turn) */}
          <button
            type="button"
            onPointerDown={onBrakeDown}
            onPointerUp={onBrakeRelease}
            onPointerCancel={onBrakeRelease}
            onLostPointerCapture={onBrakeRelease}
            style={actionPos(1.45, 6.85)}
            className={`absolute z-20 w-[54px] h-[54px] rounded-full border flex flex-col items-center justify-center transition-transform duration-75 shadow-lg ${
              brakeActive
                ? 'scale-95 bg-[#3d1c10] border-ember-glow text-bone'
                : 'bg-void/85 border-steel-blue/40 text-ash'
            }`}
            aria-label="Airbrake"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M7 7l5 5 5-5" />
              <path d="M7 13l5 5 5-5" />
            </svg>
            <span className="text-[8px] font-bold font-mono">Brake</span>
          </button>
        </>
      )}

      {/* Desktop keyboard hints */}
      {!isTouch && (
        <div className="absolute top-16 right-3 z-10 text-right text-[9px] leading-relaxed text-fog/40 font-mono pointer-events-none">
          WASD / ARROWS FLY
          <br />
          SPACE BOOST &middot; S BRAKE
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
