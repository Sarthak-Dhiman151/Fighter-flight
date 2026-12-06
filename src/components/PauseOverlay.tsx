interface Props {
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
}

export const PauseOverlay: React.FC<Props> = ({ onResume, onRestart, onQuit }) => (
  <div className="fixed inset-0 z-50 bg-void/85 backdrop-blur flex items-center justify-center">
    <div className="text-center w-full max-w-xs">
      <h2 className="text-3xl font-black italic text-bone mb-1">PAUSED</h2>
      <p className="text-fog/50 text-xs mb-6 font-mono">Mission on hold</p>
      <div className="flex flex-col gap-2">
        <button onClick={onResume} className="btn-primary w-full py-3 rounded text-sm">
          RESUME
        </button>
        <button onClick={onRestart} className="btn-action w-full py-2.5 rounded text-xs">
          RESTART
        </button>
        <button onClick={onQuit} className="btn-danger w-full py-2.5 rounded text-xs">
          ABORT MISSION
        </button>
      </div>
      <div className="mt-5 text-[9px] text-fog/30 font-mono">P / ESC to resume</div>
    </div>
  </div>
);
