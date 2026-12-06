import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export const PauseOverlay: React.FC<Props> = ({ onResume, onRestart, onQuit }) => (
  <div className="fixed inset-0 z-50 bg-void/85 backdrop-blur-md flex items-center justify-center p-4 anim-screen">
    <div className="panel hud-corners rounded-2xl p-6 text-center w-full max-w-xs space-y-5">
      <div>
        <div className="text-[11px] font-mono uppercase tracking-[0.25em] text-sky-300 mb-1">
          Tactical Hold
        </div>
        <h2 className="font-hero text-3xl font-black italic text-bone">PAUSED</h2>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          onClick={onResume}
          className="btn-launch w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>RESUME FLIGHT</span>
        </button>
        <button
          onClick={onRestart}
          className="btn-action w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>RESTART SORTIE</span>
        </button>
        <button
          onClick={onQuit}
          className="btn-danger w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-2"
        >
          <Home className="w-3.5 h-3.5" />
          <span>ABORT TO MENU</span>
        </button>
      </div>

      <div className="text-[11px] text-fog font-mono">Press P or ESC to resume</div>
    </div>
  </div>
);
