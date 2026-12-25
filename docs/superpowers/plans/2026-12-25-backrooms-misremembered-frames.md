# Misremembered Frames and the Tune Implementation Plan


> **Changed while building:** the tune is a recording of "Clair de lune" instead of Task 2's "Frère Jacques", so there is no wrong-key version, and five Renaissance paintings hang among the looks at the room. The spec has the final state.

**Goal:** Fill the empty frames in the offices with wrong pictures of the rented room, and make the music on the way down a tune everybody knows, remembered wrong until the hall.

**Architecture:** The page takes the pictures itself when it loads: it renders the rented room once per viewpoint into a texture, and a shader makes that picture wrong by a given amount. Nothing new to download, and the pictures always match the room. The tune is one stereo file: the wrong version on the left, the right one on the right, so both always run in step and the page only fades between them.

**Tech Stack:** Three.js, WebAudio, Node scripts, ffmpeg, `node --test`, `visit.mjs`

**Spec:** `docs/superpowers/specs/2026-12-25-backrooms-memory-room-design.md` (sections "Khung ảnh nhớ sai" and "Nhạc")

## Global Constraints

- Local commits on `feat/backrooms-3d` only. Never push or merge.
- Everything the page downloads stays under 6 MB (5.63 MB now).
- No recorded song and no copyrighted melody in the repository.
- No new bake: the light does not change.
- Sketches to compare with, on the owner's machine only: `private/nhap/y-tuong-khung-anh.jpg`, `nghe-thu-kia-con-buom-vang.mp3`, `nhac-mau.mjs`, `mock.mjs`, `mock.py`.

## Review Focus

1. Real photos turn up later: `hang()` must replace the remembered pictures, not fight with them on the same wall.
2. The WebGL picture is lost, or the visitor leaves while loading: the new textures are thrown away with the rest.
3. A phone: taking eight pictures at load must not be noticeable.
4. The visitor walks back up: the tune turns wrong again, without a click or a jump.
5. The song arrives late, while a television is on: it stays silent.

---

### Task 1: The frames remember the room, wrongly

**Files:**
- Modify: `scripts/backrooms/place.mjs` (frames), `src/backrooms/place-data.ts`, `src/backrooms/shaders.ts`, `src/backrooms/MemoryScene.ts`, `public/backrooms/scene.json` (data only)
- Test: `scripts/backrooms/place.test.mjs`, `scripts/backrooms/bake.test.mjs`, `scripts/backrooms/visit.mjs`

**Interfaces:**
- Produces: `Frame.view?: { from: Vec3; to: Vec3 }`, `Frame.wrong?: number` (1 = badly wrong, 0 = right), `Frame.mirror?: boolean`; `memoryFrag` in `shaders.ts`

Pictures, by the number each frame already has (`photo`):

| photo | Where it hangs | from | to | wrong | mirror |
|---|---|---|---|---|---|
| 0 | first wall, eye level | 41.2, 1.0, 28.95 | 41.95, 0.72, 30.6 (television) | 0.55 | yes |
| 1 | near the ceiling | 42.7, 0.9, 28.5 | 41.3, 2.25, 30.2 (loft) | 0.7 | |
| 2 | big as a door | 43.0, 1.35, 24.7 | 42.9, 1.3, 27.6 (the door of the room) | 0.45 | |
| 3 | ten in a row | 41.95, 0.85, 29.35 | 41.68, 0.03, 28.86 (box of marbles) | 1 at the first one met, 0 at the last | |
| 4 | tiny, by the floor | 41.74, 0.34, 29.06 | 41.62, 0.04, 28.86 (marbles) | 0.5 | |
| 5 | loose on the carpet | 42.1, 0.95, 29.7 | 42.0, 0.77, 30.5 (blue screen) | 0.5 | |
| 6 | upside down | 42.2, 1.05, 29.3 | 41.05, 0.25, 28.1 (bed) | 0.45 | yes |
| 7 | the corner at the end | 43.35, 1.05, 29.0 | 43.4, 1.35, 32.2 (light at the end of the passage) | 0.25 | |

The frames of the corridor and the wrong room stay empty: there the things themselves stand in the room.

- [ ] **Step 1: Write the failing tests**
  - `place.test.mjs`, "every frame in the offices remembers something of the rented room": each frame with `photo >= 0` has `view`; `to` lies inside `home` or in its doorway; `wrong` is 0 to 1; frames with `photo < 0` have no `view`.
  - `place.test.mjs`, "the ten in a row get clearer on the way in": sorted by x, `wrong` falls strictly from 1 to 0.
  - `bake.test.mjs`, "scene.json says what place.mjs says": `uses`, `bed`, `route`, `years`, `zones`, `solids`, `spawn` are equal, and `frames` are equal apart from `light` (rounded to 4 decimals).
- [ ] **Step 2: Run** `npm test`. Expected: the three new tests fail, the rest pass.
- [ ] **Step 3: Add `view`, `wrong`, `mirror` to the frames in `place.mjs`**, and copy them into `scene.json` with a one-off Node command that keeps every `light` and `version` as they are.
- [ ] **Step 4: Run** `npm test`. Expected: all pass.
- [ ] **Step 5: Write the failing check `frames` in `visit.mjs`**: photograph three frames through the page and read their pixels. The deepest of the ten has at least twice the contrast of the first; the first eye-level frame is not wallpaper; after `hang()` with one plain red picture, all of them are red.
- [ ] **Step 6: Run** `node scripts/backrooms/visit.mjs --only frames`. Expected: fails, the frames show wallpaper.
- [ ] **Step 7: Implement.** In `build()`, after the marbles: one `WebGLRenderTarget` (512 wide, half float, mipmaps) per different `view`, rendered once with a 57 degree camera of the frame's shape; `rectangle()` with `memoryFrag`. `hang()` swaps the material of the same mesh. `memoryFrag`: print rim 0.045 as in `photoFrag`; blur by 12 samples in a disc that grows with `wrong`, up to `exp2(5.0 * wrong) / 512.0`; radiance to paper with `1.0 - exp(-c * exposure)`; then towards yellow, from `vec3(0.05, 0.03, 0.005)` to `vec3(0.9, 0.72, 0.3)` by brightness, by `0.25 + 0.75 * wrong`. Tune `exposure` against `private/nhap/y-tuong-khung-anh.jpg`.
- [ ] **Step 8: Run** `node scripts/backrooms/visit.mjs --only frames,walk,phone,lostPicture --shots <dir>` and look at the pictures. Expected: all ok, no console problems.
- [ ] **Step 9: Commit** `feat: the frames remember the rented room, wrongly`

### Task 2: A tune everybody knows, wrong until the hall

**Files:**
- Modify: `scripts/backrooms/bolero.mjs`, `src/backrooms/walk.ts`, `src/backrooms/sound.ts`, `public/backrooms/bolero.mp3`
- Test: `scripts/backrooms/bolero.test.mjs`, `scripts/backrooms/visit.mjs` (`sound`)

**Interfaces:**
- Produces: `wear(depth).truth: number`, 0 up to depth 0.72 and 1 from 0.78; `LOOP` in `sound.ts` becomes `(8 * 4 * 60) / 54` seconds

The tune is "Frère Jacques" ("Kìa con bướm vàng"), traditional, in G over the same bolero guitar; the wrong version has B and E flat. Notes, chords, levels and the music box are those of `private/nhap/nhac-mau.mjs`.

- [ ] **Step 1: Write the failing tests** in `bolero.test.mjs`
  - "everybody knows this tune": decode the file with ffmpeg; the strongest notes at the first eight half-beats are G A B G G A B G on the right and G A Bb G G A Bb G on the left.
  - "the tune is wrong until the hall and right before the room": `truth` is 0 leaving the wrong room, 1 at (41.6, 23.5), and never falls on the way down.
  - The loop test expects 35 to 39 seconds, and still under 1.5 MB.
- [ ] **Step 2: Run** `npm test`. Expected: those three fail.
- [ ] **Step 3: Rewrite the tune in `bolero.mjs`** to write both versions into one stereo file (`-joint_stereo 0`, 128 kbit/s), add `truth` to `wear()`, and in `sound.ts` split the source into two gains, `1 - truth` and `truth`, before the low-pass.
- [ ] **Step 4: Run** `node scripts/backrooms/bolero.mjs`, then `npm test`. Expected: all pass.
- [ ] **Step 5: Extend the `sound` check**: standing at home, B (493.9 Hz) is at least 6 dB louder than B flat (466.2 Hz); in the offices it is the other way round. Run it. Expected: ok.
- [ ] **Step 6: Commit** `feat: a tune everybody knows, remembered wrong until the hall`

### Task 3: Notes and the whole run

- [ ] **Step 1:** `ATTRIBUTION.md` names the tune (traditional) and that the arrangement is this project's own. `HANDOFF.md`: frames, tune, and the ideas not taken up yet.
- [ ] **Step 2: Run** `npm test`, `npm run build`, ESLint on the touched files, and the whole of `node scripts/backrooms/visit.mjs --shots <dir>`. Expected: everything passes; total data under 6 MB.
- [ ] **Step 3: Commit** `docs: the frames and the tune`
