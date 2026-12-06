# Chart

Stack: React 19, TypeScript, Vite 7, Tailwind CSS 4, Capacitor 9
Platforms: Android (Capacitor), Web (desktop and mobile)
Visits: on

## Top tasks
1. Pick a mission mode and launch a sortie (`MenuScreen`)
2. Switch or unlock fighter jets, install upgrades, and equip squadron liveries (`HangarScreen`)
3. Fly and evade homing missiles using touch stick + radial action buttons or keyboard (`GameCanvas`)

## Users and context
Arcade flight players in short sessions — two-thumb landscape/portrait on Android phones or keyboard at a desk. Launch and loadout actions must be immediate, minimal, uncluttered, and readable at a glance.

## Brand
- Color: Obsidian void `#08080a` with subtle `48px` architectural hairline grid, raw bone ink `#f2efe9`, `2px` `#2e2e38` structural borders, and single International Orange `#ff4d00` signal accent.
- Type: `Orbitron` for the monumental `AKASH RAKSHAK` display masthead and headers, `Chakra Petch` for aircraft/mode titles, `Space Grotesk` for body copy, `JetBrains Mono` (`tabular-nums`) for telemetry, indices (`01`–`04`), timers, and `₹` values.
- Keep: Minimalist Brutalist theme across every screen (`0px` sharp corners, exposed `2px` shared-border grids, inverted `#f2efe9`/`#08080a` active cells, hard mechanical offset shadows `4px 4px 0px #f2efe9` that snap `(2px, 2px)` on `:active`); distinct top-down fighter silhouettes; `.lucide { stroke-width: 2; }`.
- Style: minimalist-brutalist

## Accepted
- `default-lucide`: Lucide icons use a global house stroke width (`stroke-width: 2` on `.lucide` in `src/index.css`) and minimal directional/utility icons only (2026-12-06).
- `unverified-claim` (`src/game/constants.ts:110`): "60% faster" describes the deterministic MiG-29 `fastregen` game-engine multiplier (`+0.6` boost regen in `src/game/engine/player.ts:45`), not a marketing claim (2026-12-06).

## Off limits
- Core flight physics, missile collision math, and save-data schema (`akash_rakshak_save_v1`).
