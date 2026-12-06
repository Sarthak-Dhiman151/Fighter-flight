import { AIRCRAFT_MAP, FORMAT } from '../game/constants';
import { GameMode, UserData } from '../game/types';
import { AircraftIcon } from './AircraftIcon';

interface Props {
  userData: UserData;
  mode: GameMode;
  onModeChange: (m: GameMode) => void;
  onPlay: () => void;
  onHangar: () => void;
  onAchievements: () => void;
  onSettings: () => void;
}

const MODES: { id: GameMode; name: string; desc: string; tag: string }[] = [
  { id: 'ENDLESS', name: 'Endless', desc: 'Survive as long as possible', tag: 'DEF' },
  { id: 'TIME', name: 'Time Attack', desc: 'Survive 60 seconds', tag: 'TAC' },
  { id: 'HARDCORE', name: 'Hardcore', desc: 'Higher speed, double coins', tag: 'HRD' },
  { id: 'TRAINING', name: 'Training', desc: 'Invincible practice mode', tag: 'TRN' },
];

export const MenuScreen: React.FC<Props> = ({ userData, mode, onModeChange, onPlay, onHangar, onAchievements, onSettings }) => {
  const def = AIRCRAFT_MAP[userData.selectedAircraft];

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col bg-void">
      {/* background layer */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${import.meta.env.BASE_URL}images/menu-hero.jpg'), linear-gradient(180deg, #080810 0%, #0a0c18 100%)` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-void/80 via-void/50 to-void" />

      <div className="safe-screen relative z-10 h-full flex flex-col items-center justify-between overflow-y-auto">
        {/* Top bar */}
        <div className="w-full max-w-4xl flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <div className="w-1.5 h-5 bg-amber-dim rounded-sm" />
            <span className="text-[10px] tracking-[0.35em] text-fog uppercase font-mono">IAF Simulation</span>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-amber-dim">SCORE {userData.bestScore.toLocaleString()}</span>
            <span className="text-fog">|</span>
            <span className="text-ash">{FORMAT.time(userData.bestTime)}</span>
          </div>
        </div>

        {/* Title block */}
        <div className="text-center mt-8 md:mt-4">
          <h1 className="text-4xl md:text-6xl font-black italic tracking-tight text-bone">
            AKASH <span className="text-ice">RAKSHAK</span>
          </h1>
          <div className="mt-2 flex items-center justify-center gap-3">
            <div className="section-line w-12" />
            <p className="text-[11px] tracking-[0.25em] uppercase text-fog font-mono">Sky Sentinel</p>
            <div className="section-line w-12" />
          </div>
        </div>

        {/* Aircraft card */}
        <div className="panel-subtle rounded-lg px-4 py-3 flex items-center gap-4 animate-[fadeIn_0.6s_ease]">
          <AircraftIcon body={def.baseColor} accent={def.accentColor} size={64} />
          <div>
            <div className="text-sm font-bold text-bone">{def.name} <span className="text-fog text-[10px] font-mono font-normal ml-1">{def.tag}</span></div>
            <div className="text-[11px] text-ash">{def.role}</div>
          </div>
          <div className="ml-auto">
            <span className="badge badge-amber">&#x20b9; {userData.coins}</span>
          </div>
        </div>

        {/* Mode selector */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 w-full max-w-3xl animate-[fadeIn_0.8s_ease]">
          {MODES.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                onClick={() => onModeChange(m.id)}
                className={`rounded-lg p-4 text-left border transition-all ${
                  active
                    ? 'panel-subtle border-ice/30'
                    : 'panel-subtle border-steel-blue/10 panel-hover'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`font-bold text-sm ${active ? 'text-ice' : 'text-bone'}`}>{m.name}</span>
                  <span className="badge badge-ice text-[9px]">{m.tag}</span>
                </div>
                <div className="text-[10px] text-fog mb-2">{m.desc}</div>
                <div className="text-[9px] text-fog/60 font-mono">
                  BEST {userData.bestPerMode[m.id].toLocaleString()}
                </div>
              </button>
            );
          })}
        </div>

        {/* Action buttons */}
        <div className="w-full max-w-3xl space-y-3 animate-[fadeIn_1s_ease]">
          <button
            onClick={onPlay}
            className="btn-primary w-full py-4 rounded-lg text-base"
          >
            START MISSION
          </button>
          <div className="flex gap-3">
            <button onClick={onHangar} className="btn-action flex-1 py-3 rounded-lg text-sm">
              HANGAR
            </button>
            <button onClick={onAchievements} className="btn-action flex-1 py-3 rounded-lg text-sm">
              AWARDS
            </button>
            <button onClick={onSettings} className="btn-ghost px-5 py-3 rounded-lg text-sm">
              CONFIG
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-[9px] text-fog/45 font-mono text-center pb-1">
          STICK / WASD STEER &nbsp;&middot;&nbsp; BOOST &nbsp;&middot;&nbsp; FLARE &nbsp;&middot;&nbsp; SPECIAL &nbsp;&middot;&nbsp; AIRBRAKE
        </div>
      </div>
    </div>
  );
};
