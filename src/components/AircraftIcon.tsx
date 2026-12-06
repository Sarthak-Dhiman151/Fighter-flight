import React from 'react';
import { AIRCRAFT_MAP, SKIN_MAP } from '../game/constants';

export interface AircraftPalette {
  body: string;
  accent: string;
  glow: string;
}

export function resolveAircraftPalette(aircraftId: string, skinId?: string): AircraftPalette {
  const def = AIRCRAFT_MAP[aircraftId] || AIRCRAFT_MAP.tejas;
  const skin = skinId ? SKIN_MAP[skinId] : undefined;
  if (skin && skin.id !== 'default' && skin.body) {
    return {
      body: skin.body,
      accent: skin.accent || def.accentColor,
      glow: skin.glow || def.glowColor,
    };
  }
  return {
    body: def.baseColor,
    accent: def.accentColor,
    glow: def.glowColor,
  };
}

interface Props {
  body?: string;
  accent?: string;
  glow?: string;
  aircraftId?: string;
  skinId?: string;
  size?: number;
  mirrored?: boolean;
  animated?: boolean;
  className?: string;
}

/**
 * Stylized original top-down fighter silhouettes per airframe class,
 * with active livery support and optional live afterburner animation.
 */
export const AircraftIcon: React.FC<Props> = ({
  body,
  accent,
  glow,
  aircraftId = 'tejas',
  skinId,
  size = 120,
  mirrored = false,
  animated = false,
  className = '',
}) => {
  const palette = resolveAircraftPalette(aircraftId, skinId);
  const fillBody = body || palette.body;
  const fillAccent = accent || palette.accent;
  const fillGlow = glow || palette.glow;
  const uid = React.useId().replace(/:/g, '');

  const twinEngine = aircraftId === 'su30' || aircraftId === 'rafale' || aircraftId === 'mig29' || aircraftId === 'jaguar';

  const renderAirframe = () => {
    switch (aircraftId) {
      case 'su30': // Twin-fin canard heavy air-superiority fighter
        return (
          <>
            {/* Canards */}
            <path d="M52 29 L38 35 L41 37 L53 33 Z" fill={fillAccent} />
            <path d="M68 29 L82 35 L79 37 L67 33 Z" fill={fillAccent} />
            {/* Swept main wings */}
            <path d="M53 34 L12 56 L15 61 L51 52 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            <path d="M67 34 L108 56 L105 61 L69 52 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            {/* Horizontal stabilizers */}
            <path d="M49 55 L30 68 L36 70 L52 62 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1" />
            <path d="M71 55 L90 68 L84 70 L68 62 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1" />
            {/* Twin vertical tails */}
            <path d="M49 50 L44 68 L48 68 L52 54 Z" fill={fillAccent} />
            <path d="M71 50 L76 68 L72 68 L68 54 Z" fill={fillAccent} />
            {/* Twin-boom fuselage */}
            <path d="M60 9 C63 14 66 26 67 42 L67 64 L62 64 L60 59 L58 64 L53 64 L53 42 C54 26 57 14 60 9 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
      case 'rafale': // Omnirole close-coupled canard delta
        return (
          <>
            {/* Close-coupled canards */}
            <path d="M53 28 L36 34 L39 38 L54 34 Z" fill={fillAccent} />
            <path d="M67 28 L84 34 L81 38 L66 34 Z" fill={fillAccent} />
            {/* Cropped delta wings */}
            <path d="M54 35 L14 58 L17 62 L54 58 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            <path d="M66 35 L106 58 L103 62 L66 58 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            {/* Wingtip rails */}
            <rect x="12.5" y="55" width="2.4" height="9" rx="1" fill={fillAccent} />
            <rect x="105.1" y="55" width="2.4" height="9" rx="1" fill={fillAccent} />
            {/* Blended twin-engine fuselage */}
            <path d="M60 11 C63 16 66 28 66 44 L66 63 L54 63 L54 44 C54 28 57 16 60 11 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
      case 'mig29': // Swept-wing twin-tail interceptor
        return (
          <>
            {/* LERX + swept wings */}
            <path d="M53 31 L16 53 L20 58 L52 50 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            <path d="M67 31 L104 53 L100 58 L68 50 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.2" />
            {/* Tailplanes */}
            <path d="M50 54 L33 66 L39 68 L53 60 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1" />
            <path d="M70 54 L87 66 L81 68 L67 60 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1" />
            {/* Twin fins */}
            <path d="M50 49 L46 66 L50 66 L53 53 Z" fill={fillAccent} />
            <path d="M70 49 L74 66 L70 66 L67 53 Z" fill={fillAccent} />
            {/* Fuselage */}
            <path d="M60 10 C63 15 66 28 66 43 L66 63 L61.5 63 L60 58 L58.5 63 L54 63 L54 43 C54 28 57 15 60 10 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
      case 'mirage': // Pure razor-sharp tailless delta interceptor
        return (
          <>
            {/* Pure razor delta */}
            <path d="M55 28 L13 61 L16 64 L56 59 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.25" />
            <path d="M65 28 L107 61 L104 64 L64 59 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.25" />
            {/* Delta strake accents */}
            <path d="M55 34 L26 59 L33 59 L55 41 Z" fill={fillAccent} opacity="0.78" />
            <path d="M65 34 L94 59 L87 59 L65 41 Z" fill={fillAccent} opacity="0.78" />
            {/* Needle-nose single-engine fuselage */}
            <path d="M60 8 C62.5 14 64.5 28 64.5 43 L64.5 63 L55.5 63 L55.5 43 C55.5 28 57.5 14 60 8 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
      case 'jaguar': // High-mounted swept-wing strike aircraft
        return (
          <>
            {/* Sturdy swept strike wings */}
            <path d="M53 33 L16 49 L19 55 L53 47 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
            <path d="M67 33 L104 49 L101 55 L67 47 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
            {/* Underwing ordnance pylons */}
            <rect x="33" y="40" width="2.4" height="11" rx="1" fill={fillAccent} />
            <rect x="84.6" y="40" width="2.4" height="11" rx="1" fill={fillAccent} />
            {/* Swept tailplane */}
            <path d="M53 54 L35 65 L39 68 L54 61 Z" fill={fillAccent} />
            <path d="M67 54 L85 65 L81 68 L66 61 Z" fill={fillAccent} />
            {/* Chisel-nose strike fuselage */}
            <path d="M60 11 L65 23 L66 45 L65 63 L55 63 L54 45 L55 23 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
      case 'tejas':
      default: // Compound tailless delta LCA
        return (
          <>
            {/* Compound cranked delta wings */}
            <path d="M55 29 L44 37 L15 58 L18 62 L55 58 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.25" />
            <path d="M65 29 L76 37 L105 58 L102 62 L65 58 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.25" />
            {/* Leading-edge chevron trim */}
            <path d="M55 34 L25 57 L31 58 L55 40 Z" fill={fillAccent} opacity="0.82" />
            <path d="M65 34 L95 57 L89 58 L65 40 Z" fill={fillAccent} opacity="0.82" />
            {/* Wingtip rails */}
            <rect x="13.5" y="55" width="2.2" height="8.5" rx="1" fill={fillAccent} />
            <rect x="104.3" y="55" width="2.2" height="8.5" rx="1" fill={fillAccent} />
            {/* Compact fuselage */}
            <path d="M60 11 C62.5 15 64.5 28 64.5 42 L64.5 62 L55.5 62 L55.5 42 C55.5 28 57.5 15 60 11 Z" fill={fillBody} stroke={fillAccent} strokeWidth="1.3" />
          </>
        );
    }
  };

  return (
    <div
      className={`inline-flex items-center justify-center select-none ${className}`}
      style={{
        transform: mirrored ? 'scaleX(-1)' : undefined,
      }}
    >
      <svg
        width={size}
        height={size * 0.78}
        viewBox="0 0 120 84"
        style={animated ? { animation: 'jetFloat 3.6s ease-in-out infinite' } : undefined}
        className="overflow-visible"
      >
        <defs>
          <radialGradient id={`glow-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={fillGlow} stopOpacity="0.45" />
            <stop offset="100%" stopColor={fillGlow} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`canopy-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#e0f2fe" />
            <stop offset="55%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#0c4a6e" />
          </linearGradient>
          <linearGradient id={`plume-${uid}`} x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="35%" stopColor={fillGlow} />
            <stop offset="100%" stopColor={fillAccent} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Ambient under-glow */}
        <ellipse cx="60" cy="46" rx="44" ry="26" fill={`url(#glow-${uid})`} />

        {/* Dynamic ground/air shadow */}
        <ellipse cx="63" cy="49" rx="44" ry="15" fill="rgba(0,0,0,0.34)" />

        {/* Afterburner exhaust plumes */}
        <g
          style={
            animated
              ? { transformOrigin: '60px 63px', animation: 'burnerFlicker 0.24s ease-in-out infinite' }
              : undefined
          }
        >
          {twinEngine ? (
            <>
              <path d="M54.5 62 L57.2 78 L60 62 Z" fill={`url(#plume-${uid})`} />
              <path d="M60 62 L62.8 78 L65.5 62 Z" fill={`url(#plume-${uid})`} />
              <ellipse cx="57.2" cy="63.5" rx="2.3" ry="1.6" fill="#fff7ed" />
              <ellipse cx="62.8" cy="63.5" rx="2.3" ry="1.6" fill="#fff7ed" />
            </>
          ) : (
            <>
              <path d="M56 61.5 L60 80 L64 61.5 Z" fill={`url(#plume-${uid})`} />
              <ellipse cx="60" cy="62.5" rx="3.2" ry="1.8" fill="#fff7ed" />
            </>
          )}
        </g>

        {/* Airframe geometry */}
        {renderAirframe()}

        {/* Wing IAF-inspired roundels */}
        <g opacity="0.92">
          <circle cx="34" cy="52" r="3.4" fill="#ff9933" />
          <circle cx="34" cy="52" r="2.2" fill="#ffffff" />
          <circle cx="34" cy="52" r="1.15" fill="#138808" />

          <circle cx="86" cy="52" r="3.4" fill="#ff9933" />
          <circle cx="86" cy="52" r="2.2" fill="#ffffff" />
          <circle cx="86" cy="52" r="1.15" fill="#138808" />
        </g>

        {/* Spine accent & nose pitot */}
        <line x1="60" y1="6" x2="60" y2="12" stroke={fillAccent} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="60" y1="36" x2="60" y2="57" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />

        {/* Bubble canopy with specular glint */}
        <ellipse cx="60" cy="27.5" rx="3.8" ry="7.8" fill={`url(#canopy-${uid})`} stroke="rgba(255,255,255,0.45)" strokeWidth="0.7" />
        <path d="M58.5 22.5 C57.8 25 57.8 28 58.6 30.5" stroke="rgba(255,255,255,0.75)" strokeWidth="0.9" fill="none" strokeLinecap="round" />
      </svg>
    </div>
  );
};
