# Backrooms 3D Sandbox — Architecture Baseline & Phase 5 Review Plan

- **Branch:** `feat/backrooms-3d` · **Main Portfolio Impact:** `0 KB` (`index-*.js` fixed at `345.91 kB` / `107.59 kB` gzip)
- **Current State:** Phases 1–4 implemented & build-verified in working tree (see [backrooms-3d-report.md](./backrooms-3d-report.md)).
- **Review Scope:** **Phase 5 (`/100x` Polish & Gameplay Expansion)** — awaiting reviewer sign-off before coding.

---

## 1. Context & Non-Negotiable Invariants (Baseline: Phases 1–4)

A hidden, lazy-loaded Three.js world (`#backrooms`) triggered only when visitors intentionally overscroll `0% → 100%` past the portfolio footer or click `[NOCLIP]`.

| Layer / Invariant | Current Implementation (Verified) | Constraint for Phase 5 |
| :--- | :--- | :--- |
| **Code Isolation** | `React.lazy` chunk (`BackroomsExperience-*.js`, `801 kB` / `205 kB` gzip); 2D background loops unmounted while in 3D | **0 bytes** added to main portfolio entry bundle |
| **3D & Collision** | Raw `three` + 70-line 2D circle-vs-AABB grid solver (`src/backrooms/levels.ts`) + wall-occluded raycaster | Keep `<35` draw calls/level via `THREE.InstancedMesh`; no physics WASM |
| **VRAM & Subpath Safety** | `loadEpoch` token disposes stale async `.gltf`/textures on fast level switches; paths use `import.meta.env.BASE_URL` | All new `.glb` / audio loaders must check `loadEpoch` & `BASE_URL` (`/Porfolio-page/`) |
| **TypeScript 6 & A11y** | Strict `erasableSyntaxOnly` + `verbatimModuleSyntax` (`import type`, no `enum`); respects `prefers-reduced-motion` | `0` ESLint / `tsc -b` errors; non-jumpscare atmospheric tension; mobile D-pad safe |

### Delivered 3-Level Baseline (Already Working)

| Level | Architecture & Landmarks | Interactive Systems |
| :--- | :--- | :--- |
| **Level 0 — The Lobby** (`15×13`, `3.2m` tile) | Yellow hall, `metal_office_desk` + `desk_lamp_arm_01` (`About`/CVs), `Skills` server rack, 9 `Project` frames, `Certificates` board, `Television_01` CRT cart + **Kane Pixels Lore Wall**, `SNAKE.EXE` arcade, `EXIT` door | CRT DOS shell, **8-track Hybrid Radio** (*Kane Parsons* ×3, *The Caretaker* ×5 via Local MP3 → YouTube IFrame → Web Audio synth), 2 VHS tapes |
| **Level 2 — Pipe Dreams** (`17×7`, `3.0m` tile) | `concrete_wall_009` + `rusty_metal_04` PBR, 4-tier wall pipe racks, 90° elbows, red valves, pressure gauges, steel ribs, wet puddles, steam plumes, `industrial_caged_sconce_a`, `utility_box_02` Breaker, `SRE Console`, `KV31 PONG` | 3-switch Breaker puzzle (stabilizes Level 0 flickering lights), `[V]` `AMBER TUNNEL` ↔ `RED LOCKDOWN`, 1 VHS tape |
| **Level 37 — Poolrooms** (`13×13`, `4.5m` ceiling) | White-cyan glazed porcelain PBR (`pool_*.jpg`) + `RoomEnvironment` reflections, 24-seg round columns, vaulted arches, cobalt-trimmed dry walkways (`y = 0.34m`) vs. 4 sunken pools (`y = -0.12m`, water `y = 0.18m`), solid 3-step stairs, `lifebuoy`, 360° dual-sided kiosk, `POOL BREAKOUT` | Smooth stair elevation `lerp`, dry-tile vs. water-splash footsteps, `[V]` `SUBLIMITY` ↔ `DREAMCORE`, 1 VHS tape |

---

## 2. Phase 5 Plan (For Review)

```mermaid
flowchart LR
    L0Kit["2.1 Level 0 Modular PBR Kit\n(Chevron + Plaster Normal, 3D Baseboards, 2.32m Lintels, Troffers)"]
    PA["2.2 Mall PA Spatial Audio\n(3D Ceiling Speakers + 320-3100Hz Bandpass + 2.2s Hall Convolver)"]
    Props["2.3 Sketchfab .glb Props\n(Caveman Intercom, Arcade, A-Sync Logo, Bacteria + CC0 CCTV)"]
    Hunt["2.4 'Motion Detected' Hunt\n(4-Cam CCTV Monitor -> Locate & Tag Bacteria 3/3 -> 1990 Report)"]
    L0Kit --- PA --- Props --- Hunt
```

### 2.1 Level 0 Native Modular PBR Kit Rebuild

- **Problem:** Phase 3's `applyPbrUpgrade(wallMat, 'wall')` overwrote `wallMat.map` with plain painted plaster (`wall_diff.jpg`), erasing Level 0's iconic mono-yellow chevron wallpaper, and wall blocks lack architectural trim/headers.
- **Why Native Over Sketchfab Kit (`73f245d99c334825916f2145fe1ed02c`):** Sketchfab API audit showed Joeysco's kit has `pbrType: null` (1 flat texture, 0 normal/roughness maps) and non-grid Blender palette dimensions.
- **Solution (`InstancedMesh`, `<8` extra draw calls):**
  1. **Hybrid Chevron PBR:** Upgrade `drawWallpaperCanvas()` to `1024×1024` damp mono-yellow chevron wallpaper (vertical seams + bottom water stains) kept as `wallMat.map`, paired with Poly Haven `wall_nor.jpg` + `wall_rough.jpg` for real flashlight surface relief.
  2. **3D Baseboards (`0.13m × 0.035m`):** Dark walnut/vinyl skirting along every exposed `#` wall edge and `'P'` pillar.
  3. **Dropped Doorway Lintels (`y = 2.32m → 3.0m`):** Overhead partition headers at interior room openings (`(5,3)`, `(3,5)`, `(2,9)`, `(13,7)`) so transitions read as framed HobbyTown doorways (`> 1.65m` eye height).
  4. **3D Recessed Ceiling Troffers & Wall Fixtures:** Metallic bezel frames around ceiling light panels + 1990s ivory wall outlets (`y = 0.32m`) and switches (`y = 1.18m`).

---

### 2.2 Mall PA Ceiling Speaker & Caveman Intercom Spatial Audio

- **Constraint:** Copyrighted MP3s (*Kane Parsons* / *The Caretaker*) cannot be auto-ripped into a public GitHub repo (DMCA / ~50 MB bloat), and browser CORS blocks Web Audio EQ nodes on cross-origin YouTube `<iframe>` streams.
- **3-Mode Spatial Switch (`MALL PA` default | `3D SPEAKER` | `WALKMAN`):**
  1. **True Web Audio Mall PA DSP (Local `public/backrooms/music/*.mp3` + New In-Browser `[LOAD LOCAL MP3]` File Picker + Synth):**
     - `MediaElementAudioSourceNode` → `Highpass 320 Hz` → `Lowpass 3.1 kHz` (plastic ceiling cone) → `45%` dry + `55%` wet `ConvolverNode` (`2.2s` synthetic stereo hall impulse response) → `StereoPannerNode` & Ceiling PA distance curve.
  2. **2 Built-in CC0 Mallsoft / Ballroom `.ogg` Channels (`CH 09–10`, `<450 KB` each):** Synthesized via `ffmpeg` into `public/backrooms/audio/` so GitHub Pages visitors hear genuine `ConvolverNode` Mall PA echo with zero external files.
  3. **YouTube (`CH 01–08`) Multi-Speaker Distance Curve:** Modulates `ytPlayer.setVolume()` every `100ms` by distance to nearest **3D Ceiling PA Speaker / Caveman Intercom** (`85%` under cone → `20%` in remote corners/tunnels) + parallel Web Audio PA horn crackle.

---

### 2.3 Audited 3D Props & Licensing (`public/backrooms/models/`)

| Asset | Source & Author | Polycount | License | Action & Fallback |
| :--- | :--- | :--- | :--- | :--- |
| `Original Backrooms` (`e5c6b30995ff...`) | Sketchfab · Huuxloc | `6,514` verts | `CC-BY 4.0` | **REJECT** — baked single-room mesh conflicts with `15×13` grid & minimap |
| `The Backrooms Building Kit` (`73f245d99c33...`) | Sketchfab · Joeysco | `2,349` verts | `CC-BY 4.0` | **REJECT** — `pbrType: null` (no normal/roughness); replaced by §2.1 Native PBR Kit |
| **`bacteria.glb`** (`0d481d63f87d...`) | Sketchfab · Vhsvince | `3,558` verts | `CC-BY 4.0` | **APPROVE** (`custom/bacteria.glb`) — `2.35m` entity + twisted black-wire fallback |
| **`async_logo.glb`** (`dd3ac0d5a161...`) | Sketchfab · Pytho | `2,044` verts | `CC-BY 4.0` | **APPROVE** (`custom/async_logo.glb`) — backlit 3D wall emblem + 3-ring fallback |
| **`arcade.glb`** (`69409b165c2c...`) | Sketchfab · Erdem Dağdelen | `4,561` verts | `CC-BY 4.0` | **APPROVE** (`custom/arcade.glb`, ×3) + sculpted 1980s `ExtrudeGeometry` fallback |
| **`caveman_cutout.glb`** (`584da9920091...`) | Sketchfab · Larpsolete Gaming | `2,546` verts | **`CC BY-NC 4.0`** | **APPROVE** (`custom/caveman_cutout.glb`, `1.76m` on L37 island, **deletes `boombox/` saving ~400 KB**) + cardboard-intercom fallback |
| **`security_camera_01`** | Poly Haven (auto-fetched) | `1k glTF` (`512px`) | `CC0 1.0` | **APPROVE** — 4 wall-mounted CCTV cameras whose heads pan smoothly toward player |

---

### 2.4 Gameplay Loop: "A-Sync Motion Detected" CCTV & Bacteria Hunt

1. **4-Channel CCTV Monitor (`CctvMonitorModal.tsx` via `[C]` hotkey, Level 0 Security Desk, or Level 2 `SRE Console`):** Cycles `CAM 01–04` phosphor feeds across Levels 0, 2, and 37. Three feeds show `NOMINAL`; whichever camera covers the Bacteria's active hiding spot (1 of 5 blind spots) flashes **`[! MOTION DETECTED — BIO-SIGNATURE !]`** with a dark silhouette.
2. **3D Tracking & Specimen Logging (`1/3 → 3/3`):** Approaching within `8.5m` ramps up VHS scanline distortion & Geiger static around the micro-twitching `Bacteria Lifeform`. Aiming within `6.5m` and pressing `[E / CLICK]` flash-captures the specimen and relocates it to a new blind spot (no cheap jumpscare or player death/soft-lock).
3. **Completion Reward:** Logging `3/3` unlocks the classified **`1990 A-SYNC MOTION DETECTED REPORT`** inside the Lore/CCTV terminal.

---

## 3. File Touch Map & `/100x` Cut Seams

- **`[NEW]`** `src/backrooms/bacteriaHunt.ts` — 5 blind-spot coordinates, camera mapping, `ENABLE_BACTERIA_HUNT = true` cut seam.
- **`[NEW]`** `src/backrooms/CctvMonitorModal.tsx` — 4-channel phosphor surveillance UI + 1990 unlocked report.
- **`[MODIFY]`** `scripts/fetch-backrooms-assets.mjs` & `public/backrooms/ATTRIBUTION.md` — remove `boombox`, fetch `security_camera_01`, synthesize 2 CC0 `.ogg` Mallsoft loops, optional `SKETCHFAB_TOKEN` downloader, full `CC-BY` / `CC BY-NC` credits.
- **`[MODIFY]`** `src/backrooms/assets.ts` & `src/backrooms/textures.ts` — `loadCustomGlbModel()` (`Box3` auto-scale/align + `loadEpoch` guard) & `1024×1024` chevron wallpaper canvas.
- **`[MODIFY]`** `src/backrooms/audio.ts`, `musicTracks.ts`, `BackroomsRadioEngine.tsx`, `RetroTvLoreModal.tsx` — `AudioSpaceMode`, Web Audio Mall PA convolver/bandpass graph, `[LOAD LOCAL MP3]` picker, `CH 09–10`, YouTube ceiling-speaker attenuation.
- **`[MODIFY]`** `src/backrooms/levels.ts`, `BackroomsScene.ts`, `BackroomsHUD.tsx`, `BackroomsExperience.tsx`, `src/constants/index.ts` — Level 0 modular kit, Ceiling PA grilles, tracking `security_camera_01`, 4 custom `.glb` slots + fallbacks, `[C]` CCTV hotkey, bilingual strings.

---

## 4. Risks, Edge Cases & Reviewer Checklist

1. **License Check (`CC BY-NC 4.0` on `caveman_cutout.glb`):** Valid for a personal non-commercial portfolio with attribution (`Larpsolete Gaming`). Isolated behind `custom/caveman_cutout.glb` so commercial forks can remove 1 file.
2. **Web Audio `InvalidStateError` Guard:** `ctx.createMediaElementSource(audioEl)` must be bound **once** per `<audio>` element lifetime (`WeakMap`/ref) and switched via parallel dry/wet `GainNode`s when toggling `MALL PA ↔ WALKMAN`.
3. **Sketchfab Manual Drop-In Resilience:** Because Sketchfab blocks anonymous CLI downloads without a user token, all 4 custom props **must** ship with polished procedural fallbacks so `npm run build` and live preview look complete even before `.glb` files are dropped into `public/backrooms/models/custom/`.
4. **Headroom & Raycast Occlusion:** Level 0 doorway lintels stay at `y ≥ 2.32m` (`> 1.65m` eye height); Bacteria raycast range (`6.5m`) remains wall-occluded by `occluderMeshes` so it cannot be tagged through walls.

---

## 5. Verification Gate

- `node scripts/fetch-backrooms-assets.mjs` — `boombox/` deleted, `security_camera_01` + `CH 09–10` `.ogg` generated, `ATTRIBUTION.md` updated.
- `npx eslint src/App.tsx src/constants/index.ts src/components/Hero.tsx src/components/Contact.tsx src/components/NoclipTrigger.tsx src/components/NoclipTransition.tsx src/backrooms scripts/fetch-backrooms-assets.mjs` — `0` errors.
- `npm run build` — `tsc -b && vite build` passes; `index-*.js` stays `~345.9 kB`.
- `npx tsx` automated assertions — Level 0 lintel clearance, `Caveman Cutout` island collider, all 5 `BACTERIA_SPAWNS` walkability, and Ceiling PA attenuation `[0.18..1.0]`.
