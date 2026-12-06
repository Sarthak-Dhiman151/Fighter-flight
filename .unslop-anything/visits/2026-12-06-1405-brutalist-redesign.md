# Visit — 2026-12-06 — Minimalist Brutalist Redesign (`app`)

## Direction
User requested a **minimal and brutalism-inspired** redesign of the cluttered homepage (`MenuScreen`) and asked for the **entire UI across the app** to follow the same **Minimalist Brutalist** aesthetic.

## Structural & Visual Changes
1. **Design Tokens & Primitives (`src/index.css`)**
   - Replaced cockpit slate/blue cards and rounded radii with a strict **Minimalist Brutalist** palette: `#08080a` obsidian canvas with a `48px` hairline coordinate grid (`.brutal-bg`), `#f2efe9` bone ink, `2px solid #2e2e38` architectural borders, `0px` corner radii across all panels/buttons/tags/inputs, rectangular slider thumbs, and a single `#ff4d00` International Orange signal accent.
   - Mechanical hard offset shadows (`4px 4px 0px #f2efe9` on `.btn-launch`, `4px 4px 0px #000000` on `.panel-strong`, snapping `(2px, 2px)` on press) give tactile physical feedback without soft blurs or neon glows.
2. **Homepage (`src/components/MenuScreen.tsx`)**
   - Stripped all homepage clutter: removed the `<canvas>` particle layer, decorative radial sky backdrop, multi-column stat bars, lore paragraph, ability callout card, and icon badges.
   - Built a clean single-column (`max-w-xl`) brutalist poster: quiet top bar (`₹` balance, `HI` score, `?`, Settings), left-ruled monumental `AKASH RAKSHAK` masthead, clean active-fighter stage (`01/05` index + SVG silhouette + `<` `>` cycling), 4-cell shared-border (`gap-[2px] bg-[#2e2e38]`) mode matrix (`01`–`04`) with high-contrast inverted (`bg-[#f2efe9] text-[#08080a]`) active state, full-width `#ff4d00` `Launch` slab, and 2-cell `Hangar` / `Records` footer row.
3. **Hangar (`src/components/HangarScreen.tsx`)**
   - Eliminated the 16-card desktop wall by unifying around a clean single-column layout (`max-w-3xl`): active jet block + 4-cell shared-border `<dl>` telemetry ledger (`Max speed`, `Turn rate`, `Afterburner`, `Armor`) + 3-tab brutalist switcher (`Jets`, `Upgrades`, `Liveries`) with inverted active tab and shared-border grids.
4. **Records (`src/components/AchievementsScreen.tsx`)**
   - Rebuilt around a 4-cell `<dl>` ledger (`Sorties`, `Destroyed`, `Best chain`, `Flight time`), sharp rectangular completion bar, and 2-column shared-border medal index (`01`–`10`).
5. **Settings (`src/components/SettingsScreen.tsx`)**
   - Rebuilt with rectangular brutalist range faders (`Audio`), sharp architectural SVG cockpit layout diagrams (`Left stick` vs `Right stick`), inverted toggle buttons (`On`/`Off`), and inline brutalist reset confirmation.
6. **In-Flight HUD Controls & Overlays (`GameCanvas.tsx`, `PauseOverlay.tsx`, `GameOverOverlay.tsx`, `App.tsx`)**
   - Updated the Pause button to a sharp square keycap, harmonized the mobile flight stick and radial action cluster to `#08080a` / `#f2efe9` / `#ff4d00`, and converted `PauseOverlay`, `GameOverOverlay` (6-cell shared-border debrief ledger), and `App.tsx` toast to matching brutalist slabs.

## Verification
- `npx tsc --noEmit`: 0 errors.
- `unslop-anything` `scripts/detect.js` (`universal`, `mobile`, `web`): `0` findings.
- `npm run cap:sync`: Vite single-file bundle + Capacitor Android sync clean.
