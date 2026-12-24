# Handoff: Backrooms 3D Sandbox (`feat/backrooms-3d`)

- **Branch:** `feat/backrooms-3d` (uncommitted Phase 3–4 changes in working tree — `eslint` & `npm run build` PASS; main bundle `index-*.js` unchanged at `345.91 kB`).
- **Compacted Plan for Review (~150 lines):** [docs/backrooms-3d-plan.md](./docs/backrooms-3d-plan.md)
- **Delivered Phases 1–4 Report:** [docs/backrooms-3d-report.md](./docs/backrooms-3d-report.md)

## 1. Completed Baseline (Phases 1–4)
- **3 Playable PBR Levels:** Level 0 (Lobby + `Television_01` CRT Jukebox + Kane Pixels Lore Wall), Level 2 (Pipe Dreams 4-tier pipe racks, `industrial_caged_sconce_a`, `utility_box_02` Breaker), Level 37 (White-cyan porcelain Poolrooms, round columns, vaulted arches, sunken pools, contiguous stairs, `lifebuoy`, 360° kiosk).
- **8-Track Hybrid Radio & Controls:** 3 *Kane Parsons* + 5 *The Caretaker* tracks (`RetroTvLoreModal.tsx` + `BackroomsRadioEngine.tsx`) with seek bar, persisted music volume, loop toggle, `[R]` HUD Mini-Radio, and 60Hz hum ducking.

## 2. Next Step — Execute Phase 5 After Plan Review ([docs/backrooms-3d-plan.md](./docs/backrooms-3d-plan.md) §2–§5)
1. **§2.1 Level 0 Native Modular PBR Kit:** Restore `1024×1024` chevron wallpaper + Poly Haven plaster normal/roughness, `InstancedMesh` 3D baseboards, `2.32m` doorway lintels, recessed ceiling troffers, wall outlets/switches.
2. **§2.2 Mall PA Spatial Audio:** `MALL PA | 3D SPEAKER | WALKMAN` modes (`320–3100Hz` bandpass + `2.2s ConvolverNode` hall reverb for local/file-picked MP3s & 2 built-in CC0 `.ogg` channels `CH 09–10`; ceiling-speaker distance curve for YouTube `CH 01–08`).
3. **§2.3 Custom Sketchfab `.glb` Slots + `security_camera_01`:** Remove `boombox/`, auto-fetch Poly Haven `security_camera_01`, wire `public/backrooms/models/custom/{bacteria,async_logo,arcade,caveman_cutout}.glb` with sculpted fallbacks & `CC-BY` / `CC BY-NC` credits.
4. **§2.4 "Motion Detected" CCTV Bacteria Hunt:** 4 pivoting CCTV cameras (`[C]` monitor) flagging `[! MOTION DETECTED !]` → track & flash-log `Bacteria Lifeform` (`3/3`) across 5 blind spots → unlock 1990 A-Sync report.
5. **Final QA & Merge:** Run `npm run dev` visual/audio QA, commit `feat/backrooms-3d`, and merge to `main`.
