# Backrooms 3D Sandbox — Self-Contained Brief (For Review & Content Pivot)

> **Purpose:** Standalone context file to paste/attach into another chat. Summarizes what is **already built & verified** (Phases 1–4 on branch `feat/backrooms-3d`), the **hard technical invariants**, the **clean extension seams** where content can be redesigned, and the **current Phase 5 draft** (open for changes while keeping the 3D Backrooms concept).

---

## 1. Project Snapshot & Hard Technical Invariants

- **Repo / Branch:** `Porfolio-page` (React 19 + Vite 8 + TypeScript 6 + Tailwind + raw `three`), branch `feat/backrooms-3d`.
- **Core Concept:** A serious DevOps/Backend developer portfolio (`index-*.js` = `345.91 kB` / `107.59 kB` gzip). Scrolling past the bottom floor charges a `0% → 100%` anomaly (`NoclipTrigger.tsx`) or clicking `[NOCLIP]` triggers a 1.05s VHS glitch (`NoclipTransition.tsx`), lazy-loading a hidden `#backrooms` Three.js sandbox (`BackroomsExperience-*.js` = `801.27 kB` / `205.70 kB` gzip).

### Do-Not-Break Constraints
1. **Zero Main-Bundle Bloat:** Keep all Three.js and Backrooms logic strictly inside `src/backrooms/` (lazy chunk) and `public/backrooms/`. Main portfolio entry must stay `~346 kB`.
2. **GitHub Pages Safe (`base: '/Porfolio-page/'`):** Hash routing (`#backrooms`) only; all `public/backrooms/` URLs must resolve via `import.meta.env.BASE_URL` (`backroomsAssetUrl()` in `src/backrooms/assets.ts`).
3. **VRAM & Async Race Safety:** `BackroomsScene` separates shared vs. per-level resources and increments `loadEpoch` on every `clearLevel()` / `dispose()` to discard stale async `.gltf`/texture loads.
4. **Performance & Collision:** Raw `three` + 2D tile-grid Circle-vs-AABB solver (`resolveLevelCollision()` in `src/backrooms/levels.ts`) — no WASM physics engine. Batch repeated geometry with `THREE.InstancedMesh` (`<35` draw calls/level).
5. **TypeScript 6 Strictness & A11y:** `erasableSyntaxOnly` + `verbatimModuleSyntax` (`import type`, no `enum`, no constructor parameter properties). Respect `prefers-reduced-motion`, keep mobile D-pad functional, no cheap jumpscares or player soft-locks.

---

## 2. What Is Already Built & Verified (Phases 1–4 Working Baseline)

| Area | Current State (Live in Working Tree) | Key Files |
| :--- | :--- | :--- |
| **Portfolio Triggers** | Subtle `[HINT]` in Hero, bottom overscroll detector + `[NOCLIP]` button, `#backrooms` lazy routing, scroll save/restore | `Hero.tsx`, `Contact.tsx`, `NoclipTrigger.tsx`, `NoclipTransition.tsx`, `App.tsx` |
| **Level 0 — The Lobby** (`15×13`, `3.2m` tile) | Mono-yellow pillared hall + `metal_office_desk` & `desk_lamp_arm_01` (`About`/CVs), `Skills` server rack, 9 `Project` wall frames, `Certificates` corkboard, `SNAKE.EXE` arcade, `Television_01` CRT cart + **Kane Pixels Lore Wall**, `EXIT` door, 2 VHS tapes, portal to Level 2 | `levels.ts`, `BackroomsScene.ts`, `textures.ts` |
| **Level 2 — Pipe Dreams** (`17×7`, `3.0m` tile) | `concrete_wall_009` + `rusty_metal_04` PBR, 4-tier wall pipe racks, 90° elbows, red valves, pressure gauges, steel ribs, wet puddles, steam plumes, `industrial_caged_sconce_a`, `utility_box_02` Breaker station, `SRE Console`, `KV31 PONG` arcade, 1 VHS tape, portals to L0 & L37 | `levels.ts`, `BackroomsScene.ts` |
| **Level 37 — Poolrooms** (`13×13`, `4.5m` ceiling) | White-cyan glazed porcelain PBR (`pool_*.jpg`) + `RoomEnvironment` reflections, 24-seg round tiled columns, vaulted arches, cobalt-trimmed dry walkways (`y = 0.34m`) vs. 4 sunken pools (`y = -0.12m`, water `y = 0.18m`), solid 3-step stairs + smooth elevation `lerp`, water-edge pool ladders, horizontal `lifebuoy`, 360° dual-sided kiosk, `boombox`, `POOL BREAKOUT` arcade, 1 VHS tape, `EXIT` door | `levels.ts`, `BackroomsScene.ts`, `scripts/fetch-backrooms-assets.mjs` |
| **Mini-Games & Collectibles** | Standing Arcades (`SNAKE.EXE`, `KV31 PONG`, `POOL BREAKOUT`), CRT DOS shell (`help`, `ls`, `whoami`, `cat cv`, `level 0|2|37`, `snake`), 3-switch Breaker puzzle (stabilizes L0 lights), 4 VHS tapes drawer | `TerminalGame.tsx`, `ArcadeGames.tsx`, `BreakerPuzzle.tsx`, `TapeDrawer.tsx`, `InspectModal.tsx` |
| **8-Track Hybrid Radio & Lore** | `Television_01` + `RetroTvLoreModal.tsx` (3 *Kane Parsons* + 5 *The Caretaker* tracks via local MP3 override → persistent YouTube IFrame → Web Audio tape synth), seek bar, loop toggle, independent music volume, `[R]` HUD Mini-Radio, 60Hz hum ducking to 20%, bilingual Lore Shrine (`Personal Note`, `2019–2026 History`, `A-Sync/KV31`) | `musicTracks.ts`, `BackroomsRadioEngine.tsx`, `RetroTvLoreModal.tsx`, `audio.ts`, `storage.ts`, `constants/index.ts` |
| **HUD & Controls** | `[WASD]` + Pointer Lock (drag fallback) + mobile D-pad, `[F]` flashlight, `[V]` 3-level atmosphere toggle, `[TAB]` dynamic minimap, `[M]` mute + ambient slider, `[R]` radio, non-blocking `ESC` pill | `BackroomsHUD.tsx`, `BackroomsExperience.tsx`, `types.ts` |

**Verified Checks:** Targeted ESLint (`0` errors), `npm run build` (`PASS`), 3-level collision / stair-ramp (`0.34m → -0.12m`) / asset assertions (`PHASE4_VERIFIED`).

---

## 3. Content & Architecture Seams (Where to Pivot Content Easily)

If you want to **change the story, theme, props, music, or activities** while keeping the Backrooms 3D engine:

- **All Text, Bilingual Lore & Portfolio Mapping (`VI`/`EN`):** `src/constants/index.ts` (`BACKROOMS` object)
- **Level Grids, Landmarks, Colliders, Portals & Tapes:** `src/backrooms/levels.ts` (`LEVELS`, `LEVEL0_GRID`, `LEVEL2_GRID`, `LEVEL37_GRID`, `PROJECT_ANCHORS`)
- **3D Meshes, Lighting, Shaders & Atmospheric Moods:** `src/backrooms/BackroomsScene.ts` (`buildLevel0Landmarks`, `buildLevel2Landmarks`, `buildLevel37Landmarks`, `applySceneAtmosphere`)
- **Interactive Target Types & Modals:** `src/backrooms/types.ts` (`InteractTarget`), `src/backrooms/InspectModal.tsx`, `src/backrooms/RetroTvLoreModal.tsx`
- **Music Playlist & Audio Engine:** `src/backrooms/musicTracks.ts`, `src/backrooms/BackroomsRadioEngine.tsx`, `src/backrooms/audio.ts`
- **External CC0 Assets & GLTF Loader:** `scripts/fetch-backrooms-assets.mjs`, `src/backrooms/assets.ts`, `public/backrooms/` (`textures/`, `models/`, `audio/`)

---

## 4. Current Drafted Next Phase (Phase 5 — Optional / Open to Redesign)

The following Phase 5 items were drafted in `docs/backrooms-3d-plan.md` §2–§5, **not yet coded** (available to keep, modify, or replace):

1. **Level 0 Native Modular PBR Kit:** Restore `1024×1024` damp yellow chevron wallpaper as `wallMat.map` paired with Poly Haven `wall_nor` / `wall_rough` (fixing Phase 3's plain plaster overwrite) + `InstancedMesh` 3D baseboards, `2.32m` doorway lintels, recessed ceiling troffers, and wall outlets/switches. *(Note: Sketchfab `Original Backrooms` `e5c6b309...` and `Backrooms Building Kit` `73f245d9...` were audited and rejected due to single-mesh collision conflict / `pbrType: null`.)*
2. **Mall PA Ceiling Speaker Audio (`MALL PA | 3D SPEAKER | WALKMAN`):** Web Audio `320Hz–3.1kHz` bandpass + `2.2s ConvolverNode` hall reverb + `StereoPannerNode` for local MP3s, an in-browser `[LOAD LOCAL MP3]` file picker, and 2 built-in CC0 Mallsoft `.ogg` channels; plus multi-speaker ceiling distance attenuation for YouTube channels.
3. **Audited Sketchfab Drop-In Props (`public/backrooms/models/custom/` + Poly Haven `security_camera_01`):**
   - `arcade.glb` (`Erdem Dağdelen`, `4,561` verts, `CC-BY 4.0`) — replace 3 blocky arcades
   - `async_logo.glb` (`Pytho`, `2,044` verts, `CC-BY 4.0`) — backlit 3D wall logos
   - `bacteria.glb` (`Vhsvince`, `3,558` verts, `CC-BY 4.0`) — huntable entity
   - `caveman_cutout.glb` (`Larpsolete Gaming`, `2,546` verts, `CC BY-NC 4.0`) — standing chest-intercom cutout on Level 37 island replacing `boombox/`
4. **`[A3 + Bacteria]` "Motion Detected" CCTV Hunt:** 4 player-tracking `security_camera_01` units + `[C]` 4-channel CCTV monitor flagging `[! MOTION DETECTED !]` where `Bacteria` lurks (5 blind spots) → walk there, log `3/3` specimens → unlock 1990 report.

---

## 5. Prompt Hint for the New Chat

When starting the new chat with this file, specify:
1. **What Backrooms vibe/content direction you want to pivot to** (e.g., replacing portfolio landmarks with pure Backrooms story/puzzles, changing the lore/theme of Levels 0/2/37, adding new entities/activities, or keeping portfolio items as hidden Easter eggs).
2. **Which parts of the Phase 5 draft above you want to keep, drop, or redesign.**
