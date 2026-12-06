import { useCallback, useEffect, useRef, useState } from 'react';
import { GameEngine, RunResult } from './engine/game';
import { GameMode, UserData } from './types';
import { input } from './input';

interface Props {
  mode: GameMode;
  userData: UserData;
  paused: boolean;
  onGameOver: (result: RunResult) => void;
  onPause: () => void;
}

export const GameCanvas: React.FC<Props> = ({ mode, userData, paused, onGameOver, onPause }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [isTouch, setIsTouch] = useState(false);

  // joystick state for React overlay rendering
  const [joy, setJoy] = useState({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
  const joyOrigin = useRef({ x: 0, y: 0 });

  const handleGameOver = useCallback((result: RunResult) => {
    onGameOver(result);
  }, [onGameOver]);

  const handlePause = useCallback(() => {
    engineRef.current?.pause();
    onPause();
  }, [onPause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    setIsTouch(isTouchDevice);

    const engine = new GameEngine(canvas, mode, { ...userData }, () => undefined, handleGameOver);
    engine.pauseCallback = handlePause;
    engineRef.current = engine;
    input.attach();

    const onResize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      const ctx = canvas.getContext('2d');
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    onResize();

    engine.start();

    window.addEventListener('resize', onResize);

    return () => {
      engine.destroy();
      input.detach();
      window.removeEventListener('resize', onResize);
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, userData.selectedAircraft, userData.selectedSkin]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (paused) engine.pause();
    else engine.resume();
  }, [paused]);

  useEffect(() => {
    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine) return;
      if (document.hidden) engine.pause();
      else if (!paused) engine.resume();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [paused]);

  const onJoyStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    joyOrigin.current = { x: t.clientX, y: t.clientY };
    input.setJoystick(true, 0, 0);
    setJoy({ active: true, x: t.clientX, y: t.clientY, dx: 0, dy: 0 });
  };
  const onJoyMove = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const dx = t.clientX - joyOrigin.current.x;
    const dy = t.clientY - joyOrigin.current.y;
    input.setJoystick(true, dx, dy);
    setJoy({ active: true, x: joyOrigin.current.x, y: joyOrigin.current.y, dx, dy });
  };
  const onJoyEnd = () => {
    input.clearJoystick();
    setJoy({ active: false, x: 0, y: 0, dx: 0, dy: 0 });
  };

  const useAbility = () => {
    engineRef.current?.useAbilityPublic?.();
  };

  const fireFlare = () => {
    engineRef.current?.fireFlarePublic?.();
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-900 select-none" style={{ touchAction: 'none' }}>
      <canvas ref={canvasRef} className="absolute inset-0" />

      {/* pause button */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); handlePause(); }}
        className="absolute top-3 right-3 z-20 w-10 h-10 rounded bg-void/60 backdrop-blur border border-steel-blue/20 text-ash font-bold text-sm hover:bg-void/80 hover:border-steel-blue/30 active:scale-95 transition flex items-center justify-center"
        aria-label="Pause"
      >
        &#x23f8;
      </button>

      {/* ability button */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); useAbility(); }}
        className="absolute bottom-28 right-5 z-20 w-14 h-14 rounded-full bg-void/60 backdrop-blur border-2 border-ok/40 text-ok/80 font-black text-xs hover:bg-void/80 active:scale-95 transition flex items-center justify-center"
        aria-label="Ability"
        title="Ability (E)"
      >
        AB
      </button>

      {/* flare / deploy button */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); fireFlare(); }}
        className="absolute bottom-5 right-[6.5rem] z-20 w-20 h-12 rounded-lg bg-void/60 backdrop-blur border-2 border-amber-dim/40 text-amber-dim/80 font-bold text-[10px] tracking-widest hover:bg-void/80 active:scale-95 transition flex items-center justify-center"
        aria-label="Deploy flares"
        title="Deploy defensive flares (F / X)"
      >
        FLARE
      </button>

      {/* boost button (mobile) */}
      <button
        onPointerDown={(e) => { e.stopPropagation(); input.boostHeld = true; }}
        onPointerUp={() => { input.boostHeld = false; }}
        onPointerLeave={() => { input.boostHeld = false; }}
        className="absolute bottom-5 right-5 z-20 w-20 h-16 rounded-lg bg-void/60 backdrop-blur border-2 border-ice/40 text-ice/80 font-bold text-[10px] tracking-widest hover:bg-void/80 active:scale-95 transition flex items-center justify-center"
        aria-label="Boost"
      >
        BOOST
      </button>

      {/* virtual joystick */}
      {isTouch && (
        <div
          className="absolute left-0 bottom-0 top-0 w-1/2 z-10"
          onTouchStart={onJoyStart}
          onTouchMove={onJoyMove}
          onTouchEnd={onJoyEnd}
          onTouchCancel={onJoyEnd}
        >
          {joy.active && (
            <div
              className="absolute w-28 h-28 rounded-full border border-steel-blue/30 bg-void/30 pointer-events-none"
              style={{ left: joy.x - 56, top: joy.y - 56 }}
            >
              <div
                className="absolute w-12 h-12 rounded-full bg-steel-blue/40 pointer-events-none"
                style={{ left: 24 + joy.dx * 0.8 - 24, top: 24 + joy.dy * 0.8 - 24 }}
              />
            </div>
          )}
        </div>
      )}

      {/* control hints (desktop) */}
      {!isTouch && (
        <div className="absolute top-14 right-3 z-10 text-right text-[9px] leading-relaxed text-fog/40 font-mono pointer-events-none">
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
