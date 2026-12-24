# Implementation Report: Backrooms 3D Sandbox (`feat/backrooms-3d`)

- **Branch:** `feat/backrooms-3d`
- **Scope:** Add a lazy-loaded, interactive 3D Backrooms sandbox alongside the serious portfolio without impacting initial load performance or recruiter UX.
- **Plan Reference:** [backrooms-3d-plan.md](./backrooms-3d-plan.md)

---

## 1. Delivered Features

### Serious Portfolio Integration (Main Bundle)
- **Subtle Discovery Hint ([Hero.tsx](../src/components/Hero.tsx)):** Added a `[HINT]` line inside the Hero terminal window pointing visitors to scroll past the bottom floor for the 3D mode.
- **Boundary Anomaly Trigger ([NoclipTrigger.tsx](../src/components/NoclipTrigger.tsx), [Contact.tsx](../src/components/Contact.tsx)):** Tracks intentional downward overscroll at document bottom (`0% → 100%` with `900ms` idle decay) plus a clickable `[NOCLIP]` button; preloads the 3D chunk silently when the footer enters view.
- **Glitch Transition & Lazy Routing ([NoclipTransition.tsx](../src/components/NoclipTransition.tsx), [App.tsx](../src/App.tsx)):** 1.05s VHS/scanline transition (respecting `prefers-reduced-motion`), synced with `#backrooms` hash, unmounts heavy 2D background loops while in 3D, and restores saved scroll position on return.

### 3D Backrooms World (`src/backrooms/` — Lazy Chunk)
- **3 Playable Levels ([levels.ts](../src/backrooms/levels.ts), [map.ts](../src/backrooms/map.ts)):**
  - **Level 0 (The Lobby):** `15×13` mono-yellow pillared hall with A-Sync workstation (`metal_office_desk` + forward-aimed `desk_lamp_arm_01` snapped flush via `deskSurfaceGroup`), A-Sync server rack (`Skills & Tech` tucked flush against West wall), 9 project surveillance displays, certificates corkboard, **South-West VHS Lounge (`Television_01` 3D Rolling CRT TV with live phosphor track screen + illuminated Backrooms & Kane Pixels Lore Shrine `loreWall`)**, green `EXIT` door, dead-end VHS static alcove, 2 VHS tapes, **standing `SNAKE.EXE` Arcade Cabinet**, and threshold portal to Level 2.
  - **Level 2 (Pipe Dreams):** `17×7` industrial maintenance tunnel upgraded with `concrete_wall_009` + `rusty_metal_04` CC0 PBR maps, wall-hugging `InstancedMesh` multi-tier pipe racks (fixed Row 3 South wall alignment + 90° elbows + analog pressure gauges), structural steel ribs, floor drainage grates, wet puddles, rising steam plumes, single-node `industrial_caged_sconce_a` bulkhead lights, SRE Telemetry Console, `KV31 PONG` cabinet, Breaker Sync Station (`utility_box_02` oriented `rotY: 0` with face snapped flush to `box.max.z`), and `[V]` `AMBER TUNNEL` ↔ `RED LOCKDOWN` mood toggle.
  - **Level 37 (The Poolrooms):** `13×13` (`4.5m` height) Jared Pike-inspired cathedral atrium with baked pure white/ice-cyan glazed porcelain mosaic PBR maps (`pool_diff/nor/rough.jpg`, replacing `Tiles074` checkerboard) + world-space UV scaling, `RoomEnvironment` specular reflections, 24-segment round tiled columns with plinths/capitals sitting cleanly on `3.58/9.42` dry decks, `ExtrudeGeometry` vaulted semicircular archways, cobalt-trimmed raised dry walkways (`y = 0.34m`) vs. 4 sunken turquoise water basins (`y = -0.12m` floor, `y = 0.18m` water with normal ripples & caustics), solid contiguous 3-step submerged tiled stairs (`0.38m` meter treads + smooth ramp interpolation), water-coping stainless steel pool ladders, flat-floating `lifebuoy` `.gltf` (`rotX: -Math.PI/2`), 360° dual-sided central terminal kiosk, synced Poolside `boombox` `.gltf`, `POOL BREAKOUT` cabinet, `EXIT` door, and `[V]` `SUBLIMITY` ↔ `DREAMCORE` mood toggle.
- **Retro CRT TV Jukebox, Hybrid Radio & Lore Shrine ([musicTracks.ts](../src/backrooms/musicTracks.ts), [BackroomsRadioEngine.tsx](../src/backrooms/BackroomsRadioEngine.tsx), [RetroTvLoreModal.tsx](../src/backrooms/RetroTvLoreModal.tsx)):**
  - Plays 8 curated tracks (*Kane Parsons*: `Handprint`, `Old Home (Not Yet Built)`, `Still Life`; *The Caretaker*: `All that follows is true`, `All you are going to want to do is get back there`, `Back there Benjamin`, `Drifting time misplaced`, `Camaraderie at arms length`) via 3-tier Hybrid engine (local `public/backrooms/music/*.mp3` override → persistent YouTube IFrame stream inside CRT TV bezel / background across levels → Web Audio hauntological tape synth fallback), auto-ducking room hum to 20%.
  - Persistent HUD Mini-Radio bar (`[R]` shortcut, `Prev / Play / Next`) + bilingual (`VI`/`EN`) Personal Tribute, 2019–2026 History, and A-Sync/KV31 Chronicle tabs.
- **Mini-Games & Collectibles:**
  - **3D Arcade Cabinets ([ArcadeGames.tsx](../src/backrooms/ArcadeGames.tsx), [TerminalGame.tsx](../src/backrooms/TerminalGame.tsx)):** Directly visible in Level 0 (`SNAKE.EXE`), Level 2 (`KV31 PONG`), and Level 37 (`POOL BREAKOUT`), plus accessible via the About Desk `[CRT TERMINAL // SNAKE]` tab (`help`, `ls`, `whoami`, `cat cv`, `level 0|2|37`, `snake`, `clear`, `exit`).
  - **Breaker Power Puzzle ([BreakerPuzzle.tsx](../src/backrooms/BreakerPuzzle.tsx)):** Accessible from both the Level 2 wall Breaker Station and the Level 0 Skills Rack `[BREAKER]` tab; stabilizes flickering Level 0 lights.
  - **VHS Tape Scavenger Hunt ([TapeDrawer.tsx](../src/backrooms/TapeDrawer.tsx)):** 4 collectible glowing cassettes across all 3 levels unlocking behind-the-scenes A-Sync dev logs.
- **Procedural Assets, Audio & Controls:**
  - **Textures ([textures.ts](../src/backrooms/textures.ts)):** 100% procedural `<canvas>` color + `bumpMap` textures (wallpaper, carpet, ceiling, concrete, ceramic pool tiles, scrolling water caustics, hazard tape, wayfinding signs, terminal plaques).
  - **External CC0 Assets & Audio (`assets.ts`, `fetch-backrooms-assets.mjs`, `audio.ts`):** Verified CC0 files under `public/backrooms/` fetched/baked via `scripts/fetch-backrooms-assets.mjs` (Poly Haven textures & `512px`-downscaled `.gltf` props including `Television_01` & `boombox`, baked white-cyan porcelain mosaic `pool_*.jpg`, seamless wave normal map, and `ffmpeg`-synthesized `.ogg` ambient loops + dry/water footstep SFX), guarded by `loadEpoch`, `import.meta.env.BASE_URL`, `subNodeName` kit extraction, and `ENABLE_EXTERNAL_ASSETS` cut seam with instant procedural fallback.
  - **HUD & Polish ([BackroomsHUD.tsx](../src/backrooms/BackroomsHUD.tsx), [InspectModal.tsx](../src/backrooms/InspectModal.tsx), [BackroomsScene.ts](../src/backrooms/BackroomsScene.ts)):** Flashlight (`[F]`), 3-level camcorder mood switch (`[V]`), dynamic-aspect minimap (`[TAB]`), level switcher (`L0|L2|L37`), discovery counter, mobile D-pad, and full GPU/`RoomEnvironment`/audio disposal on exit/level swap.

---

## 2. UX & Bug Fixes Resolved During Testing

1. **Over-Sensitive `ESC` Pause Overlay:** Replaced the blocking center `SIGNAL PAUSED / RETURN TO PORTFOLIO` modal with a small non-blocking bottom pill so pressing `ESC` closes modals or frees the mouse cleanly without nagging to exit. Added `ESC` closing to `TapeDrawer.tsx`.
2. **Mouse Pointer Lock Loss After Closing Modals:** Closing `InspectModal`, `TapeDrawer`, or switching levels via mouse click now synchronously calls `setPaused(false)` and `requestPointerLock()` inside the click gesture so the crosshair resumes tracking immediately (note: closing via `ESC` remains browser-restricted from auto-locking until the next canvas click).
3. **Terminal Typing Hotkey Conflict:** Guarded global `F`/`V`/`M`/`Tab` scene shortcuts in `BackroomsScene.ts` whenever paused or typing in an `<input>`/`<textarea>`.
5. **Phase 4 Visual & `.gltf` Orientation Fixes (All 8 Issues Resolved):** Fixed Level 0 reversed `desk_lamp_arm_01` & floating `metal_office_desk` items (`deskSurfaceGroup` snap), fixed Level 2 `utility_box_02` 90° rotation & Z-clipping, extracted single `industrial_caged_sconce_a` node (removing multi-node kitbash floating parts) and relocated floating Sconce #4 + buried Row 3 pipe rack, rotated `lifebuoy` horizontally (`rotX: -Math.PI/2`), replaced black checkerboard `Tiles074` with pure white-cyan porcelain maps, replaced floating Poolrooms stairs & dry-bridge ladder with solid meter-unit `0.38m` steps + water-edge ladders, and added a 360° dual-sided terminal kiosk on Level 37's central pedestal.

---

## 3. Verification Summary

| Check | Result | Notes |
| :--- | :--- | :--- |
| Targeted ESLint (all modified/new files + fetch script) | **PASS** | 0 errors, 0 warnings |
| Production Build (`npm run build`) | **PASS** | `index-*.js` `345.91 kB` (`107.59 kB` gzip); lazy `BackroomsExperience-*.js` `801.27 kB` (`205.70 kB` gzip) |
| Multi-Level Collision, Stair Ramp, Music & Asset Assertions | **PASS** | `PHASE4_VERIFIED`: spawns, portals, tapes, Level 37 stair ramp (`0.34m → -0.12m`), 8 curated music tracks, and all `.gltf`/texture/audio files verified |
| Full-Repo `npm run lint` | **Pre-existing fails** | 4 pre-existing errors in untouched files (`DecryptedText.tsx`, `TextType.tsx`, `Typewriter.tsx`, `LanguageContext.tsx`) |
| Live Browser QA | **Pending owner check** | Run `npm run dev` to visually inspect fixed props, white ceramic Poolrooms, CRT TV channels, and hybrid radio playback |

---

## 4. Files Inventory

- **Added:** `scripts/fetch-backrooms-assets.mjs`, `public/backrooms/{ATTRIBUTION-CC0.md,textures/,models/,audio/}`, `docs/backrooms-3d-plan.md`, `docs/backrooms-3d-report.md`, `src/components/NoclipTrigger.tsx`, `src/components/NoclipTransition.tsx`, `src/backrooms/{types.ts,assets.ts,musicTracks.ts,BackroomsRadioEngine.tsx,RetroTvLoreModal.tsx,levels.ts,map.ts,textures.ts,audio.ts,storage.ts,BackroomsScene.ts,BackroomsHUD.tsx,InspectModal.tsx,TerminalGame.tsx,ArcadeGames.tsx,BreakerPuzzle.tsx,TapeDrawer.tsx,BackroomsExperience.tsx}`
- **Modified:** `README.md`, `package.json`, `package-lock.json`, `src/App.tsx`, `src/components/Hero.tsx`, `src/components/Contact.tsx`, `src/constants/index.ts`
