# Backrooms Level 0 — 3D Sandbox (`NOCLIP` Mode)

- **Branch:** `feat/backrooms-3d`
- **Status:** Phase 1 + 100x Polish + Phase 2 Expansion (A-Sync rebrand, CRT Terminal/Arcade Cabinets in Level 0/2/37, Breaker Puzzle, 4 VHS Tapes, HUD Volume Slider) implemented, committed (`4008133`, `22a9c99`), and pushed to `origin/feat/backrooms-3d`. Phase 3 (external CC0 textures/models/audio) and live browser QA tracked in [HANDOFF.md](../HANDOFF.md).
- **Signature Moment (60s Morning Test):** Scrolling past the floor of the serious portfolio triggers a VHS glitch fall (`NOCLIP`) straight into a damp, humming fluorescent Level 0 corridor — where your flashlight sweeps bump-mapped yellow wallpaper and reveals a 1996 A-Sync workstation holding your live CVs, projects, and tech stack.

---

## 1. Design Principles

1. **Zero Impact on Serious Portfolio:** All Three.js and Backrooms code lives in a `React.lazy` chunk synced to `#backrooms`. Main entry bundle stays unchanged (`345.71 kB` / `107.52 kB` gzip); 3D preloads silently only when the user nears the footer (`Contact`) or visits `#backrooms`.
2. **Single Source of Truth:** Reuses `getTranslations(lang)`, `CONTACT_DATA`, project screenshots, and CV PDFs (`cv-devops.pdf`, `cv-backend.pdf`) from [src/constants/index.ts](../src/constants/index.ts) and `public/`. Bilingual `VI`/`EN` stays synchronized across both worlds.
3. **Zero Accidental Traps:** Reaching the bottom of the page never auto-triggers noclip. Users must either intentionally overscroll past the floor (`0% → 100%` charge with `900ms` idle decay) or click `[NOCLIP]`.
4. **Liminal Atmosphere, No Jumpscares:** 60/120 Hz fluorescent hum, subtle light flicker, warm-murky fog, drifting dust motes, and mild VHS static in one dead-end alcove — never blocks reading or exploring.
5. **GitHub Pages Safe:** Hash routing (`#backrooms`) works cleanly under `base: '/Porfolio-page/'` with zero router dependency.

---

## 2. Tech Stack & Asset Strategy

### Minimal Stack

| Layer | Implementation | Rationale |
| :--- | :--- | :--- |
| **3D Engine** | Raw `three` + `@types/three` | Single runtime dependency; zero React 19 / Vite 8 / TS 6 peer-dep friction; direct FPS loop & strict GPU `dispose()`. |
| **Collision** | Custom 2D tile-grid circle-vs-AABB ([src/backrooms/map.ts](../src/backrooms/map.ts)) | Smooth wall/pillar/prop sliding in ~70 lines; avoids multi-MB physics WASM. |
| **Audio** | Procedural Web Audio API ([src/backrooms/audio.ts](../src/backrooms/audio.ts)) | Synthesizes 60/120 Hz fluorescent buzz, head-bob-synced damp carpet footsteps, and dead-end static blip (0 audio asset downloads). |
| **Code Split** | `React.lazy` + `#backrooms` hash ([src/App.tsx](../src/App.tsx)) | Isolates `BackroomsExperience` into its own `597.99 kB` (`150.84 kB` gzip) lazy chunk. |

### Two-Phase Asset Strategy (Drop-in Phase 1 → Phase 2)

- **Phase 1 (Implemented — Procedural PBR + Existing Repo Assets):**
  - Procedural `<canvas>` color + `bumpMap` textures (`wallpaper` + `wallpaperBump`, `carpet` + `carpetBump`, `ceiling` + `ceilingBump`), plus `fluorescent`, `exitSign`, `hazardTape`, diegetic wayfinding stencils, and retro terminal plaques ([src/backrooms/textures.ts](../src/backrooms/textures.ts)).
  - Existing 6 project screenshots in `public/` loaded via `THREE.TextureLoader` onto wall surveillance frames; 3 internal projects render crisp green/amber terminal plaques.
  - Multi-part Three.js props wrapped in isolated `THREE.Group` containers (`userData.interactTarget`).
- **Phase 2 (Optional Upgrade — Zero Refactor):**
  - Drop CC0 `.webp` PBR maps (albedo/normal/roughness) into `public/backrooms/textures/` and swap loader sources inside `textures.ts` (procedural stays as fallback).
  - Drop compressed `.glb` props (<1 MB each: desk, CRT, server rack, exit door) into `public/backrooms/models/` using `three`'s built-in `GLTFLoader` inside each landmark's `THREE.Group` — map, collision, raycaster, HUD, and modals stay untouched.

---

## 3. Experience Flow

```mermaid
flowchart TD
    A["Serious Portfolio (App.tsx)"] -->|Footer enters viewport| B["Silent Preload Backrooms Chunk"]
    A -->|Overscroll 100% at bottom OR click NOCLIP| C["NoclipTransition (~1.05s glitch)"]
    C -->|Push #backrooms & unmount 2D loops| D["BackroomsExperience (Lazy Chunk)"]
    E["Direct URL .../#backrooms"] --> D
    D --> F["BackroomsScene (Three.js + Grid Collision + Raycaster)"]
    D --> G["BackroomsAudio (Web Audio Hum + Footsteps)"]
    D --> H["BackroomsHUD (VHS + Minimap + Controls) & InspectModal"]
    H -->|EXIT Door / ESC Return| I["Dispose WebGL & Audio -> Restore Portfolio & ScrollY"]
```

---

## 4. Level 0 Layout (`15 × 13` Grid, `3.2m` Tile, `3.0m` Ceiling)

Matches `LEVEL0_GRID`, `SPAWN_POSE`, `LANDMARK_POSITIONS`, and `PROJECT_ANCHORS` in [src/backrooms/map.ts](../src/backrooms/map.ts):

```text
col: 0 1 2 3 4 5 6 7 8 9 0 1 2 3 4
r00: # # # # # # # # # # # # # # #   North Wall (row 0, facing +Z): Projects #1–#4
r01: # . . . . # . . . . . . . . #
r02: # . S A . # . . P . . P . . X   S: Spawn (1.75, 2.5) facing +X -> A: About Desk (3.35, 2.5)
r03: # . . . . . . . . . . . . . #   X: Green EXIT Door on East Wall (14.0, 2.5)
r04: # . . . . # . . P . . P # # #   P: Yellow Level 0 Pillars (0.92m × 0.92m collider)
r05: # # # . # # . . . . . . # . #
r06: # . . . . . . . . . . . # . #
r07: # K . . . # . . . . . . . . #   K: ASYNC Server Rack (1.38, 7.5)
r08: # . . . . # . . . . . . # ? #   ?: Dead-end VHS static alcove (13, 8)
r09: # # . # # # . . . . . . # # #
r10: # . . . . . . . P . . P . . #
r11: # . . . . . . . . . . . . . #   C: Certificates Pinboard on South Wall (3.0, 12.0)
r12: # # # # # # # # # # # # # # #   South Wall (row 12, facing -Z): Projects #5–#9
```

### Interactive Landmarks (`E` or Click within `4.6m`, Wall-Occluded Raycast)

| Zone | 3D Prop | Modal Content (`InspectModal`) |
| :--- | :--- | :--- |
| **About & CV** (`about`) | A-Sync Workstation (legs, drawer, CRT, keyboard, manila folders, green banker lamp) | Bio, HCMUE education, GPA, direct downloads for `cv-devops.pdf` & `cv-backend.pdf`. |
| **Skills & Tech** (`skills`) | ASYNC Server Rack (4 blades, blinking LEDs, floor hazard tape) | Full `SKILLS_DATA` & `TECH_STACK` diagnostics. |
| **Projects** (`project:1..9`) | 9 wall surveillance frames (conduit pipe + green/amber status LED) | Screenshot or terminal metadata, status badge, description, tags, GitHub & live links. |
| **Certificates** (`certificates`) | Wood-framed corkboard archive | Full `CERTIFICATES_DATA` list. |
| **Contact & Exit** (`exit`) | Recessed exit door with metallic panic push-bar & glowing green `EXIT` lightbox | GitHub, LinkedIn, Email + **Return to Portfolio** action. |

---

## 5. Controls, Taste Forks & Cut Seams (`100x`)

| Feature | Controls / Default | Seam / How to Cut or Flip |
| :--- | :--- | :--- |
| **Movement & Look** | `WASD` / Arrows, `Shift` sprint, Mouse Pointer Lock (drag-look fallback), Touch D-pad on mobile | Core (`BackroomsScene.ts`) |
| **Camcorder Flashlight** | `[F]` or HUD button (**ON** by default) | Set `flashlightOn` default to `false` or remove `buildFlashlight()` in `BackroomsScene.ts`. |
| **Camcorder Filter (Taste Fork)** | `[V]` or HUD button: `VHS 1996` (default warm fog) ↔ `ASYNC NIGHT` (cool CRT teal) | Single `CamcorderMode` union in `types.ts` + `setCamcorderMode()`. |
| **A-Sync Floor Minimap** | `[TAB]` or HUD button (**ON** on desktop, hidden on mobile) | Toggle default `showMinimap` in `BackroomsExperience.tsx` or remove minimap block in `BackroomsHUD.tsx`. |
| **Discovery Counter** | `DISCOVERED: X/13` in top HUD | Driven by `discoveredKeys` state in `BackroomsExperience.tsx`. |
| **Audio** | `[M]` or HUD button (low-volume 60/120 Hz hum + footsteps on entry) | Set `muted` default `true` in `BackroomsAudio` / `BackroomsExperience.tsx`. |
| **Drifting Dust** | Subtle `THREE.Points` motes (auto-disabled on `prefers-reduced-motion`) | Remove `buildDust()` call in `BackroomsScene.ts`. |

---

## 6. File Map

### Modified Files
- [package.json](../package.json) — `three`, `@types/three`.
- [src/constants/index.ts](../src/constants/index.ts) — bilingual `BACKROOMS` translations in `getTranslations(lang)` (including Hero scroll hint & multi-level labels).
- [src/components/Hero.tsx](../src/components/Hero.tsx) — subtle `[HINT]` line in terminal panel pointing visitors toward the bottom-of-page 3D surprise.
- [src/components/Contact.tsx](../src/components/Contact.tsx) — mounts `<NoclipTrigger />` below copyright row.
- [src/App.tsx](../src/App.tsx) — `'portfolio' | 'transitioning' | 'backrooms'` state, `#backrooms` sync, `React.lazy`, scroll save/restore.

### New Files — Main Bundle (Lightweight)
- [src/components/NoclipTrigger.tsx](../src/components/NoclipTrigger.tsx) — bottom overscroll detector (`0→100%` + idle decay), `[NOCLIP]` button, `IntersectionObserver` preloader.
- [src/components/NoclipTransition.tsx](../src/components/NoclipTransition.tsx) — ~1.05s glitch/scanline overlay respecting `prefers-reduced-motion`.

### New Files — Lazy 3D Chunk (`src/backrooms/`)
- [src/backrooms/types.ts](../src/backrooms/types.ts) — `CamcorderMode`, `PlayerPose`, `InteractTarget`, `MobileInputState`.
- [src/backrooms/map.ts](../src/backrooms/map.ts) — `15×13` grid, coordinates, prop colliders, `isDeadEndZone()`, `resolveGridCollision()`.
- [src/backrooms/textures.ts](../src/backrooms/textures.ts) — procedural PBR color + bump textures, wayfinding signs, terminal plaques, `disposeAll()`.
- [src/backrooms/audio.ts](../src/backrooms/audio.ts) — Web Audio hum, footsteps, static blip, `setMuted()`, `dispose()`.
- [src/backrooms/BackroomsScene.ts](../src/backrooms/BackroomsScene.ts) — Three.js world, `InstancedMesh` geometry, lighting/flicker, flashlight, dust, upgraded props, FPS controls, occluded raycaster, full GPU cleanup.
- [src/backrooms/BackroomsHUD.tsx](../src/backrooms/BackroomsHUD.tsx) — VHS HUD, minimap, reticle, pause overlay, audio/theme/language toggles, touch D-pad.
- [src/backrooms/InspectModal.tsx](../src/backrooms/InspectModal.tsx) — A-Sync terminal overlay for all 5 landmark types.
- [src/backrooms/BackroomsExperience.tsx](../src/backrooms/BackroomsExperience.tsx) — lazy default entry point + WebGL error fallback.

---

## 7. Edge Cases Handled

1. **Accidental Footer Trigger:** Overscroll only counts when `scrollY + innerHeight >= scrollHeight - 4`, requires ~450px cumulative downward wheel delta, and decays back to `0%` after `900ms` idle.
2. **Pointer Lock Cooldown / Unsupported Browsers:** Catches Chrome's ~1.3s `SecurityError` after `ESC` and falls back smoothly to click-drag look.
3. **Mobile / Coarse Pointer:** Renders translucent on-screen D-pad, touch-drag look, and tap-to-inspect button; hides desktop minimap to save viewport space.
4. **WebGL Failure / Context Loss:** `try/catch` + `webglcontextlost` handler renders terminal fallback screen with **Return to Portfolio**.
5. **GPU & Audio Leaks:** `dispose()` cancels `requestAnimationFrame`, removes all listeners, exits Pointer Lock, closes `AudioContext`, and disposes all geometries, materials, textures, and `WebGLRenderer`.
6. **2D Background CPU Contention:** Unmounts `LetterGlitch` (60ms loop) and `ClickSpark` while in `'backrooms'` mode; restores saved `scrollY` on exit.
7. **Wall Occlusion on Raycast:** Intersects interactive targets together with wall/pillar `InstancedMesh` occluders so objects cannot be clicked through walls.
8. **TypeScript 6 Strictness:** Compatible with `erasableSyntaxOnly`, `verbatimModuleSyntax`, and `noUnusedLocals` (`import type`, no `enum`, no constructor parameter properties).
9. **Reduced Motion:** Disables screen-tear transition, head-bob, spawn drop, and dust drift when `prefers-reduced-motion: reduce`.

---

## 8. Verification & Remaining Checklist

### Completed Automated Checks
- `npx eslint src/App.tsx src/constants/index.ts src/components/Hero.tsx src/components/Contact.tsx src/components/NoclipTrigger.tsx src/components/NoclipTransition.tsx src/backrooms` — **PASS** (0 errors, 0 warnings).
- `npm run build` (`tsc -b && vite build`) — **PASS** (`index-*.js` 346 kB; lazy `BackroomsExperience-*.js` ~634 kB).
- `levels.ts` collision & tape assertions — **PASS** (`POOLROOMS_&_TAPES_OK`: spawn clear, wall clamp, prop colliders, tape accessibility across `level0`, `level2`, `level37`).
- Pointer UX refinement: replaced blocking `ESC` pause modal with non-blocking bottom pill; closing modals or warping via mouse click now synchronously re-locks Pointer Lock (`ESC` close remains subject to browser security gesture rules).

### Pending Before Merging to `main`
- [ ] **Live Browser QA (`npm run dev`):** Visually inspect brightness/flashlight contrast, bump-map wallpaper feel, Pointer Lock & drag fallback, audio hum/footstep volume balance, all 13 interactive targets, `[TAB]` minimap alignment, `[V]` theme switch, and clean exit back to portfolio.
- [ ] **Phase 2 Expansion (Planned below):** Interactive mini-games + Multi-Level Backrooms (`Level 0`, `Level 2`, `Level 37`) — awaiting approval to implement.
- [ ] **Optional External Assets:** Decide after visual QA whether to drop CC0 `.webp` PBR textures or `.glb` props into `public/backrooms/`.
- [ ] **Git Commit & Merge:** Commit `feat/backrooms-3d` (and optionally fix the 4 pre-existing ESLint errors in untouched files in a separate commit).

---

## 9. Phase 2 Expansion Plan: Mini-Games & Multi-Level Backrooms

> **Status:** Implemented & verified (lint, build, 3-level collision checks passed; awaiting live browser QA). All code lives strictly inside the lazy `src/backrooms/` chunk (**0 KB** added to main portfolio).

### 9.1 Signature Moment & Goal
Turn the 3D sandbox from a single walkthrough room into a replayable Backrooms playground: hack a working 1996 CRT terminal (`snake`, shell commands), stabilize Level 0's flickering power at the DevOps breaker rack, hunt hidden VHS tapes, and cross thresholds into **Level 2 (Pipe Dreams)** and **Level 37 (The Poolrooms)**.

### 9.2 Part A — Mini-Games, Arcades & Interactive Actions

| Feature | Where | Behavior | Cut Seam |
| :--- | :--- | :--- | :--- |
| **3D Arcade Cabinets (3 Games)** | Physical glowing cabinets in **Level 0** (`SNAKE.EXE`), **Level 2** (`KV31 PONG`), and **Level 37** (`POOL BREAKOUT`) | Walk up and press `E`/Click to play directly (`TerminalGame` / `ArcadeGames.tsx`, keyboard + mobile controls). | Remove `arcades` entries in `levels.ts` or delete `ArcadeGames.tsx`. |
| **CRT Mini-Shell** | `InspectModal` (`about` desk `[TERMINAL]` tab) | Default `[DOSSIER]` tab keeps bio/CVs 1-click accessible. `[TERMINAL]` tab provides commands (`help`, `ls`, `whoami`, `cat cv`, `level 0\|2\|37`, `snake`, `clear`, `exit`). | Remove `[TERMINAL]` tab in `InspectModal.tsx` + delete `TerminalGame.tsx`. |
| **A-Sync Breaker Puzzle** | Level 2 standalone wall station + `InspectModal` (`skills` rack `[BREAKER]` tab) | 3-switch voltage-balancing mini-puzzle (~10s, zero frustration). Solving it **stabilizes Level 0's flickering lights** permanently with an audio chime. | Remove `[BREAKER]` tab / Level 2 `breakerPanel` + delete `BreakerPuzzle.tsx`. |
| **VHS Tape Scavenger Hunt (4 Tapes)** | Physical glowing cassette props across Levels 0 (×2), 2 (×1), 37 (×1) | Pick up with `E`/Click → plays static blip + unlocks short behind-the-scenes dev logs viewable via `[TAPES X/4]` HUD drawer. | Remove `tapes` array from `levels.ts` + delete `TapeDrawer.tsx`. |

### 9.3 Part B — Multi-Level Architecture (`Level 0 → Level 2 → Level 37`)

Refactor `map.ts` into a data-driven `LevelDefinition` registry (`src/backrooms/levels.ts`):

1. **Level 0 — The Lobby (`15 × 13`, existing):**
   - Mono-yellow damp wallpaper, beige carpet, 60/120 Hz fluorescent hum, all 13 portfolio landmarks, 2 VHS tapes.
   - Dead-end alcove `(13, 8)` hosts a glowing **Threshold Breach** portal to **Level 2** (intensifies when breaker puzzle is solved, always enterable).
2. **Level 2 — Pipe Dreams (`17 × 7`, DevOps Maintenance Corridor):**
   - Dark weathered concrete walls + bump map, overhead 3D metallic industrial pipes (`CylinderGeometry`), dim amber bulkhead lights, deeper low-frequency pipe-drone audio.
   - Interactive **SRE Metrics Console** (live-style mock Prometheus/K8s cluster telemetry referencing your real projects), 1 VHS tape, portal forward to **Level 37**, and door back to **Level 0**.
3. **Level 37 — The Poolrooms (`13 × 13`, Sublimity):**
   - Procedural white/cyan ceramic tile walls & columns (+ tile-grout bump map) with symmetrical corner alcoves, coffered ceiling cross-beams, animated scrolling water caustics, elevated central island + tiled steps, stainless steel pool ladder, bobbing lifebuoy ring, airy reverb ambiance, and water-splash footsteps.
   - Interactive **Poolside Archive Pedestal** (completion summary + secret thank-you note), 1 final VHS tape, and portals back to **Level 0** or **Portfolio (Reality)**.
4. **Seamless Level Travel:**
   - Walk through in-world portals (`E`/Click), type `level 0|2|37` in CRT terminal, or click the compact HUD level switcher (`L0 | L2 | L37`) so no visitor is ever soft-locked.

### 9.4 Planned File Changes (Phase 2)

- **New:** `src/backrooms/levels.ts` — `LevelId` (`'level0' | 'level2' | 'level37'`), `LevelDefinition` grids, spawns, portals, VHS tape spawns, and generalized `resolveLevelCollision(level, x, z, radius)`.
- **New:** `src/backrooms/TerminalGame.tsx` — retro CRT shell + canvas `snake` game (keyboard + touch D-pad).
- **New:** `src/backrooms/BreakerPuzzle.tsx` — 3-switch power stabilization puzzle for the ASYNC Server Rack.
- **New:** `src/backrooms/TapeDrawer.tsx` — compact VHS lore-log overlay (`0/4` collected).
- **Modify:** `src/backrooms/types.ts` — extend `InteractTarget` with `portal`, `tape`, `sreConsole`, `poolPedestal`; add `LevelId` & `EnvironmentAudioMode`.
- **Modify:** `src/backrooms/textures.ts` — add procedural concrete + pipe metallic + poolroom ceramic tile textures/bump maps + VHS tape label texture.
- **Modify:** `src/backrooms/audio.ts` — add `setEnvironment('lobby' | 'pipes' | 'pool')`, water-splash footstep synthesis, and power-up/pickup chimes.
- **Modify:** `src/backrooms/BackroomsScene.ts` — split disposables into `shared` vs `level` (`loadLevel(levelId)` + `clearLevel()`), render Level 2 pipes & Level 37 water floor, add VHS tape props & portals, support `setLightsStabilized(bool)`, and fix keyboard guard when paused/typing.
- **Modify:** `src/backrooms/BackroomsHUD.tsx`, `InspectModal.tsx`, `BackroomsExperience.tsx`, `src/constants/index.ts` — wire level switcher, dynamic-aspect minimap, tape counter, and bilingual VI/EN copy.

### 9.5 Phase 2 Edge Cases (Pre-Implementation Audit)

1. **GPU Leak Across Level Switches:** Split `BackroomsScene` resource pools into `shared` (renderer, camera, flashlight) vs `level` (meshes, geometries, materials, level textures). Every `loadLevel()` calls `clearLevel()` first so switching `L0 → L2 → L37 → L0` 20× leaks 0 VRAM.
2. **Typing Conflict in CRT Terminal (`Bug Fix`):** Guard `BackroomsScene.handleKeyDown` when `this.paused` or `document.activeElement` is an input/textarea so typing `f`, `v`, `m`, `tab` in the terminal never triggers HUD hotkeys.
3. **Dynamic Minimap Aspect Ratio:** Level 0 (`15×13`), Level 2 (`17×7`), and Level 37 (`13×13`) have different dimensions — size the minimap container proportionally from `level.cols / level.rows` so tiles and player arrows stay geometrically accurate.
4. **Audio Overlap on Environment Switch:** Reuse existing `AudioContext` + oscillators and smoothly ramp filter frequency/gain via `setTargetAtTime` (no stacked oscillators or audio pops).
5. **No Soft-Locks:** Breaker puzzle rewards in-world light stabilization + portal charge visual, while HUD level jump & terminal commands stay unlocked anytime.
6. **Storage Fallback:** Wrap `localStorage` access (Snake high score / collected tapes) in `try/catch` for private-browsing safety.

### 9.6 Phase 2 Verification Plan

- Targeted ESLint (`0` errors) + `npm run build` (confirm main bundle stays `~345 kB`, all Phase 2 code inside lazy `BackroomsExperience` chunk).
- Node collision self-check across **all 3 levels** (`level0`, `level2`, `level37` spawn clear, outer wall clamp, pillar/prop collisions).
- Browser/manual walkthrough: CRT shell + Snake, Breaker puzzle stabilizing lights, picking up VHS tapes, traversing `L0 → L2 → L37 → L0 → Reality` with zero console errors or audio leaks.

---

## 10. Phase 3 (Optional Future Upgrade — External CC0 Assets)

> **Status:** Backlog / Optional. Current procedural PBR + canvas props run cleanly with zero external weight; upgrade only if higher visual fidelity is desired.

- **PBR Material Pack (`public/backrooms/textures/`):** Source lightweight CC0 `.webp` albedo + normal + roughness maps (e.g., Poly Haven / AmbientCG) for damp wallpaper, office carpet, industrial concrete, and pool tiles (`textures.ts` keeps procedural generation as instant fallback).
- **Compressed `.glb` Hero Props (`public/backrooms/models/`):** Replace procedural box/cylinder groups inside `BackroomsScene.ts` using Three.js's built-in `GLTFLoader` (target `<1 MB` per model, Draco/KTX2 compressed) for:
  - Retro 1990s CRT workstation + office chair (Level 0 About Desk)
  - Industrial server rack + breaker cabinet (Level 0 / Level 2)
  - Standing arcade cabinets (Level 0 / Level 2 / Level 37)
  - Heavy steel bulkhead exit door (Level 0 / Level 37)
- **Zero-Refactor Guarantee:** Collision boxes (`levels.ts`), raycast `userData.interactTarget`, audio, HUD, and modals remain 100% unchanged when swapping meshes inside landmark `THREE.Group` wrappers.
- **External CC0 Audio Pack (`public/backrooms/audio/`):** Source looping CC0 fluorescent hum (`.ogg`/`.mp3`), damp carpet / wet concrete / poolroom water-wading footsteps, electrical breaker switch clunk, and VHS static samples inside `audio.ts` (keeping Web Audio synthesis as instant zero-download fallback). Live HUD volume slider (`0%–100%`, persisted in `localStorage`) + `[M]` mute are already wired in `audio.ts` & `BackroomsHUD.tsx`.
