import React from 'react';
import { Home, Play, RotateCcw } from 'lucide-react';

interface Props {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export const PauseOverlay: React.FC<Props> = ({ onResume, onRestart, onQuit }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-title"
    className="fixed inset-0 z-50 bar-material flex items-center justify-center p-4"
  >
    <div className="panel rounded-xl p-6 text-center w-full max-w-xs space-y-5">
      <div>
        <h2 id="pause-title" className="font-hero text-3xl font-black italic text-bone">
          PAUSED
        </h2>
        <p className="text-xs text-fog mt-1">Sortie on hold</p>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="btn-launch min-h-[48px] w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>Resume flight</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="btn-action min-h-[44px] w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Restart sortie</span>
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="btn-danger min-h-[44px] w-full py-2.5 rounded-xl text-xs flex items-center justify-center gap-2"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Abort to menu</span>
        </button>
      </div>

      <div className="text-xs text-fog font-mono">Press P or Esc to resume</div>
    </div>
  </div>
);
