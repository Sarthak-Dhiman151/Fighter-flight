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
    className="fixed inset-0 z-50 bg-[#040406]/85 flex items-center justify-center p-4"
  >
    <div className="panel-strong p-6 w-full max-w-xs space-y-5">
      <div className="border-l-4 border-[#ff4d00] pl-3">
        <h2 id="pause-title" className="font-hero text-3xl font-black text-bone leading-none">
          PAUSED
        </h2>
        <p className="font-mono text-xs text-fog mt-1.5">P or Esc to resume</p>
      </div>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="btn-launch min-h-[48px] w-full px-4 py-3 text-sm flex items-center justify-between"
        >
          <span>Resume</span>
          <ArrowRight className="w-4 h-4 stroke-[2.5]" />
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="btn-action min-h-[44px] w-full px-4 py-2.5 text-xs text-left"
        >
          Restart
        </button>
        <button
          type="button"
          onClick={onQuit}
          className="btn-danger min-h-[44px] w-full px-4 py-2.5 text-xs text-left"
        >
          Abort to menu
        </button>
      </div>
    </div>
  </div>
);
