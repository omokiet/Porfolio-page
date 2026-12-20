# Handoff: Backrooms 3D Portfolio Sandbox

- **Branch:** `feat/backrooms-3d` (pushed to `origin/feat/backrooms-3d`, ahead of `main`)
- **Latest Code Commits:** `4008133` (Phase 1–2 + A-Sync arcades), `22a9c99` (HUD volume slider + Phase 3 audio plan)

## 1. Current State (Done & Verified)

- **Main Portfolio Integration (0 KB initial 3D bloat):**
  - Subtle clickable `[HINT]` in `src/components/Hero.tsx`.
  - Overscroll anomaly (`0% → 100%` + `[NOCLIP]` button + `IntersectionObserver` preload) in `src/components/NoclipTrigger.tsx` mounted in `src/components/Contact.tsx`.
  - Glitch transition (`src/components/NoclipTransition.tsx`) & lazy `#backrooms` routing in `src/App.tsx`.
- **Lazy 3D Backrooms World (`src/backrooms/`, A-Sync / Kane Pixels theme):**
  - **3 Levels (`src/backrooms/levels.ts`):** `level0` (15×13 Yellow Lobby), `level2` (17×7 Pipe Dreams with 3D overhead pipes & SRE Console), `level37` (13×13 Poolrooms with alcoves, coffered beams, scrolling water caustics, central island + steps, ladder, bobbing lifebuoy).
  - **3D Arcade Cabinets & Puzzles:** Standing `SNAKE.EXE` (`level0`), `KV31 PONG` + standalone Breaker Sync Station (`level2`), `POOL BREAKOUT` (`level37`), CRT DOS shell (`TerminalGame.tsx`), and 4 collectible VHS tapes (`TapeDrawer.tsx`).
  - **Audio & Controls:** Procedural Web Audio API (`audio.ts` — `lobby`/`pipes`/`pool` hum, footsteps/water splashes, chimes), `0%–100%` volume slider (`storage.ts` + `BackroomsHUD.tsx`), `[F]` flashlight, `[V]` VHS/A-Sync filter, `[TAB]` dynamic minimap, non-blocking `ESC` pill, click-to-relock pointer on modal close.
- **Verified Checks:**
  - Targeted ESLint (`src/App.tsx`, `src/constants/index.ts`, `src/components/Hero.tsx`, `Contact.tsx`, `NoclipTrigger.tsx`, `NoclipTransition.tsx`, `src/backrooms`): **PASS** (0 errors).
  - `npm run build` (`tsc -b && vite build`): **PASS** (`index-*.js` `345.91 kB`; lazy `BackroomsExperience-*.js` `646.60 kB`).
  - Collision assertions across `level0`, `level2`, `level37` (spawns, walls, prop colliders, arcades, tapes): **PASS**.

## 2. Pending / Next Tasks

1. **Live Browser QA (`npm run dev`):**
   - Test visually & interactively (automated Chrome DevTools was blocked because remote debugging `DevToolsActivePort` was off on host).
   - Check Level 0 / Level 2 / Level 37 brightness, flashlight contrast, `Snake` / `Pong` / `Breakout` playability, volume slider comfort, and `ESC` / Pointer Lock re-entry.
2. **Optional Phase 3 Asset Upgrade (see `docs/backrooms-3d-plan.md` §10):**
   - Source and drop CC0 `.webp` PBR textures (`public/backrooms/textures/`), compressed `<1 MB` `.glb` hero props (`public/backrooms/models/` via `GLTFLoader`), and real CC0 `.ogg`/`.mp3` audio loops/SFX (`public/backrooms/audio/`), keeping procedural canvas/Web Audio as fallback.
3. **Merge to `main`:**
   - Once visual/audio QA passes, merge `feat/backrooms-3d` into `main` (note: full-repo `npm run lint` still has 4 pre-existing errors in untouched files: `DecryptedText.tsx`, `TextType.tsx`, `Typewriter.tsx`, `LanguageContext.tsx`).
