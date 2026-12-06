import React from 'react';

interface Props {
  body: string;
  accent: string;
  size?: number;
  mirrored?: boolean;
}

/** Original stylized top-down fighter jet silhouette (no copyrighted art). */
export const AircraftIcon: React.FC<Props> = ({ body, accent, size = 120, mirrored = false }) => (
  <svg
    width={size}
    height={size * 0.78}
    viewBox="0 0 120 78"
    style={{ transform: mirrored ? 'scaleX(-1)' : undefined }}
  >
    {/* dynamic shadow */}
    <ellipse cx="63" cy="44" rx="52" ry="17" fill="rgba(0,0,0,0.25)" />
    {/* wings */}
    <path d="M42 36 L8 56 L12 52 L34 34 Z" fill={body} stroke={accent} strokeWidth="1" />
    <path d="M42 42 L8 62 L12 58 L34 44 Z" fill={body} stroke={accent} strokeWidth="1" />
    <path d="M78 36 L112 56 L108 52 L86 34 Z" fill={body} stroke={accent} strokeWidth="1" />
    <path d="M78 42 L112 62 L108 58 L86 44 Z" fill={body} stroke={accent} strokeWidth="1" />
    {/* tail fins */}
    <path d="M40 42 L24 68 L30 66 L44 48 Z" fill={accent} />
    <path d="M80 42 L96 68 L90 66 L76 48 Z" fill={accent} />
    {/* fuselage */}
    <path d="M60 14 C62 14 64 30 64 40 L64 58 C64 64 56 64 56 58 L56 40 C56 30 58 14 60 14 Z" fill={body} stroke={accent} strokeWidth="1.5" />
    {/* nose */}
    <path d="M60 14 L57 22 L63 22 Z" fill={body} stroke={accent} strokeWidth="1" />
    {/* cockpit */}
    <ellipse cx="60" cy="32" rx="4.5" ry="8" fill="#aee6ff" />
    {/* roundel */}
    <circle cx="60" cy="50" r="4.5" fill="#0a7d3a" />
    <circle cx="60" cy="50" r="2.4" fill="#ff7f00" />
    {/* engine glow */}
    <ellipse cx="60" cy="61" rx="7" ry="2.4" fill={accent} opacity="0.8" />
  </svg>
);
