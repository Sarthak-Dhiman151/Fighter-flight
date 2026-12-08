import React from 'react';
import { ArrowRight } from 'lucide-react';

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
    className="fixed inset-0 z-50 bg-[#040406]/85 flex items-center justify-center p-3 sm:p-4"
  >
    <div className="panel-strong p-4 sm:p-6 w-full max-w-xs max-h-[calc(100dvh-1.5rem)] overflow-y-auto space-y-3.5 sm:space-y-5">
      <div className="border-l-4 border-[#ff4d00] pl-3">
        <h2 id="pause-title" className="font-hero text-2xl sm:text-3xl font-black text-bone leading-none">
          PAUSED
        </h2>
        <p className="font-mono text-xs text-fog mt-1">P or Esc to resume</p>
      </div>

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onResume}
          className="btn-launch min-h-[46px] w-full px-4 py-2.5 text-sm flex items-center justify-between"
        >
          <span>Resume</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="btn-action min-h-[44px] w-full px-4 py-2 text-xs text-left"
        >
          Restart
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="btn-danger min-h-[44px] w-full px-4 py-2 text-xs text-left"
        >
          Abort to menu
        </button>
      </div>
    </div>
  </div>
);
