# Chart

Stack: React 19, TypeScript, Vite 7, Tailwind CSS 4, Capacitor 9
Platforms: Android (Capacitor), Web (desktop and mobile)
Visits: on

## Top tasks
1. Pick a mission mode and launch a sortie (`MenuScreen`)
2. Switch or unlock fighter jets, install upgrades, and equip squadron liveries (`HangarScreen`)
3. Fly and evade homing missiles using touch stick + radial action buttons or keyboard (`GameCanvas`)

## Users and context
Arcade flight players in short sessions — two-thumb landscape/portrait on Android phones or keyboard at a desk. Launch and loadout actions must be immediate, readable at a glance, and free of extra taps or duplicate controls.

## Brand
- Color: Midnight radar `#060911`, cockpit slate `#0e1626`, sky cyan `#38bdf8` for active selection and telemetry, saffron amber `#f59e0b` / `#ea580c` for the primary launch action and coin economy, IAF tricolour fin-flash (`#FF9933`, `#FFFFFF`, `#138808`).
- Type: `Orbitron` for the `AKASH RAKSHAK` wordmark and sortie-end banners, `Chakra Petch` for aircraft/mode titles and buttons, `Space Grotesk` for body copy and labels, `JetBrains Mono` (`tabular-nums`) for scores, timers, and `₹` values.
- Keep: Dark cockpit-instrument theme (game has no light theme by design); distinct top-down fighter silhouettes with IAF wing roundels; Lucide icons styled globally via `.lucide { stroke-width: 1.75; }`.
- Style: none

## Accepted
- `default-lucide`: Lucide icons use a global house stroke width (`stroke-width: 1.75` on `.lucide` in `src/index.css`) and action-specific icons rather than stock SaaS feature tiles (2026-12-06).
- `unverified-claim` (`src/game/constants.ts:110`): "60% faster" describes the deterministic MiG-29 `fastregen` game-engine multiplier (`+0.6` boost regen in `src/game/engine/player.ts:45`), not a marketing claim (2026-12-06).

## Off limits
- Core flight physics, missile collision math, and save-data schema (`akash_rakshak_save_v1`).
