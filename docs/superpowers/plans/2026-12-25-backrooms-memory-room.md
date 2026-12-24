# Backrooms Memory Room Implementation Plan


**Goal:** Replace the contents of the `#backrooms` sandbox with one continuous walk, from yellow offices down to a lit rented room, that looks like draft 1.

**Architecture:** A Node script bakes light for a hand-authored layout into static files under `public/backrooms/`. The lazy React chunk loads those files, draws them with unlit shaders through a camcorder post chain, and adds walking, sound, two YouTube televisions, and a bed that ends the visit. Pure rules (walking, depth, years, photo sealing) live in modules that both the browser and `node --test` import.

**Tech Stack:** React 19, TypeScript 6 (`erasableSyntaxOnly`, `verbatimModuleSyntax`), three 0.187, Vite 8, Node 22 (runs `.ts` directly), Web Audio, WebCrypto. Authoring only: `three-mesh-bvh` (devDependency), Python + Pillow, ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-25-backrooms-memory-room-design.md`

## Global Constraints

- Near the surface is present and wrong; deeper is older and right. In the rented room everything is in place, true to size, clean.
- No text panels, quests, score, collectibles, map, monsters or jump scares. Exactly three usable things: lost TV, home TV, folding bed.
- The people in photos are never altered. Photo files: at most 400 px, metadata stripped, sealed before they enter `public/`.
- No recorded song is stored in the repo. YouTube loads only after the visitor uses a TV, is never playing while hidden, and is at least 480 x 270 on desktop, never under 200 x 200.
- Initial portfolio JS must not grow: today `index` 345.91 kB + `LanguageContext` 50.19 kB. All 3D data together at most 6 MB.
- Every URL works under `/Porfolio-page/` (`import.meta.env.BASE_URL`).
- Keep `App.tsx`, `NoclipTrigger.tsx`, `NoclipTransition.tsx`, `#backrooms`, the Hero hint, scroll restore, the WebGL error screen, and `BackroomsExperience({ onExit })`.
- Respect `prefers-reduced-motion`: no sway, no glitch, no fall. Menu strings in Vietnamese and English.
- Family details stay out of committed files. Commit locally, never push.

## Review Focus

1. Phone photos carry an EXIF rotation: they must hang upright and uncropped (Task 6).
2. YouTube is blocked or offline: the TV keeps showing snow, says so in one line, and the visitor can leave (Task 5).
3. The visitor leaves early (browser Back, Esc, exit during loading or while a video plays): nothing keeps playing or rendering (Tasks 3, 5).
4. A slow or failed download: progress is visible, and failure ends in the error screen with a way back (Task 3).
5. The window is resized, or a phone rotates, while watching a TV: the player stays on the screen and above the minimum size (Task 5).

## Files

| File | Responsibility |
|---|---|
| `scripts/backrooms/place.mjs` | The layout: walls, lights, things, marbles, frames, route, year stops |
| `scripts/backrooms/shapes.mjs` | Things built in code: ladder, loft, folding bed, amplifier, speaker, box, iron door, breeze blocks |
| `scripts/backrooms/models.mjs` | Reads `.gltf`/`.glb`, places and subdivides geometry |
| `scripts/backrooms/bake.mjs`, `bake-worker.mjs` | Ray-traced light, writes `public/backrooms/` |
| `scripts/backrooms/bolero.mjs` | Synthesises the instrumental loop |
| `scripts/backrooms/photos.mjs` | Shrinks, wears and seals `private/photos/*` |
| `scripts/backrooms/*.test.mjs` | `node --test` checks |
| `scripts/backrooms/visit.mjs` | Drives an installed browser through the whole visit |
| `src/backrooms/walk.ts` | Collision, depth along the route, year at a depth |
| `src/backrooms/place-data.ts` | Types and loader for the baked files |
| `src/backrooms/surfaces.ts`, `shaders.ts`, `camcorder.ts` | Drawn textures, GLSL, post chain |
| `src/backrooms/MemoryScene.ts` | Scene, input, movement, aiming, camera moves |
| `src/backrooms/sound.ts` | Hum, steps, bolero that clears with depth |
| `src/backrooms/tracks.ts`, `TvPlayer.tsx` | Channel lists, the visible player |
| `src/backrooms/photos.ts` | Seal/open, load photo textures |
| `src/backrooms/text.ts` | Menu strings and credits |
| `src/backrooms/BackroomsExperience.tsx` | Loading, menu, hint, TV overlay, ending |

---

### Task 1: The place and the rules of walking it

**Files:** Create `scripts/backrooms/place.mjs`, `scripts/backrooms/place.test.mjs`, `src/backrooms/walk.ts`. Modify `package.json` (`"test": "node --test scripts/backrooms/"`).

**Interfaces — produces:**

```ts
// walk.ts
export type Rect = readonly [x0: number, x1: number, z0: number, z1: number];
export type Point = readonly [x: number, z: number];
export const RADIUS = 0.28;
export function collide(x: number, z: number, solids: readonly Rect[]): { x: number; z: number };
export function depthAt(x: number, z: number, route: readonly Point[]): number;            // 0 at spawn, 1 at the end of the route
export function yearAt(depth: number, stops: readonly (readonly [depth: number, year: number])[]): number;
```

`place.mjs` exports `M, ALBEDO, H, HALL_H, ROOM, quads, solids, emitters, panels, tubes, sun, things, marbles, frames, screens, uses, route, years, spawn, bed`.
`marbles: {x,y,z,r,hue}[]`, `frames: {o,u,v,photo}[]` (`photo: -1` = always empty), `uses: {id: 'lost'|'home'|'bed', x, y, z, reach}[]`.

- [ ] **Step 1: Failing tests** in `place.test.mjs`

```js
test('a visitor can walk the whole route', () => {
  let p = { x: spawn.x, z: spawn.z };
  for (const [x, z] of route) {
    for (let i = 0; i < 4000 && Math.hypot(x - p.x, z - p.z) > 0.15; i++) {
      const d = Math.hypot(x - p.x, z - p.z);
      p = collide(p.x + ((x - p.x) / d) * 0.04, p.z + ((z - p.z) / d) * 0.04, solids);
    }
    assert.ok(Math.hypot(x - p.x, z - p.z) <= 0.15, `stuck before ${x},${z}`);
  }
});
test('running at a wall never gets through it', () => { /* 400 random starts on the route, 200 steps of 0.12 m in one direction; end point is never inside any solid */ });
test('depth grows along the route and ends at 1', () => { /* depthAt at each route point is non-decreasing; first 0, last 1 */ });
test('years run back from now to the rented room', () => {
  assert.equal(yearAt(0, years), 2026);
  assert.equal(yearAt(1, years), 2007);
  for (let d = 0; d < 1; d += 0.01) assert.ok(yearAt(d + 0.01, years) <= yearAt(d, years));
});
test('from each marble you can see the next', () => { /* consecutive marbles: <= 9 m apart, straight line crosses no solid; first visible from spawn */ });
test('marbles start wrong and end true to size', () => { assert.ok(marbles[0].r >= 0.035); assert.ok(marbles.some((m) => m.r >= 0.75)); assert.ok(marbles.at(-1).r <= 0.011); });
test('photos hang only near the surface', () => { /* frames with photo >= 0 all have depthAt < 0.35 and there are at least 14 of them, of which one photo appears 10 times; empty frames exist deeper */ });
test('every usable thing can be reached', () => { /* for each use there is a point within reach that collide() leaves unmoved */ });
```

- [ ] **Step 2:** `npm test` fails (modules missing).
- [ ] **Step 3:** Implement. Start from draft 1's `scene.mjs` (offices 24 x 18 m, corridor, 12 x 12 m room, hall 40 x 37.7 x 8 m). Drop chair, clock, cabinet, day bed, school desk and fans. Rented room per spec: inside 3.6 x 4.6 m at `x 40.2..43.8, z 27.6..32.2`, `h 3.6`, loft underside 2.05 m over the TV half, door `x 42.35..43.65` with the west leaf shut and barred, passage `x 43.0..43.8` beside the TV wall ending in breeze blocks, WC door shut. Years: `[0, 2026], [0.3, 2023], [0.62, 2012], [0.8, 2010], [1, 2007]`.
- [ ] **Step 4:** `npm test` passes. **Step 5:** Commit.

### Task 2: Things and baked light

**Files:** Create `shapes.mjs`, `models.mjs`, `bake.mjs`, `bake-worker.mjs`, `bake.test.mjs`; output `public/backrooms/{scene.json,geometry.bin,lightmap.png,tex-*.jpg}`. Modify `package.json` (devDependency `three-mesh-bvh`), `.gitignore` (`private/`).

**Interfaces — consumes** Task 1's `place.mjs`. **Produces** `scene.json` typed in Task 3 as `Place`; `loadModel(slot)` that prefers `private/models/<slot>.glb` for slots `tv`, `amp`, `bed` and otherwise falls back to a stand-in (`tv`: Poly Haven `television_02`; `amp`, `bed`: built in `shapes.mjs`).

- [ ] **Step 1: Failing tests** in `bake.test.mjs`

```js
test('baked files exist and stay within 6 MB together', () => { /* every file scene.json names exists; sum of public/backrooms <= 6 * 1024 * 1024 */ });
test('slices stay inside geometry.bin', () => { /* each [offset, length] pair fits its typed array */ });
test('light arrives where the story needs it', () => {
  // light = mean green channel, decoded, of the named floor probes stored in scene.json
  const { office, hall, home } = scene.probes;
  assert.ok(office > 0.5 && home > 0.5, 'offices and home are lit');
  assert.ok(hall < office / 8, 'the hall is dark');
});
test('a .glb with embedded textures can stand in for a slot', () => { /* readModel on a tiny .glb built in the test: 1 triangle, 1 embedded png; returns 1 part with 3 vertices and an image buffer */ });
```

- [ ] **Step 2:** Fails. **Step 3:** Implement from draft 1's baker (4 bounces, smoothing of bounced light, hole filling). Also store per-point light for marbles and frames, and `probes`. Light: tube on the loft edge facing the door, pale blue dawn through the breeze blocks, amplifier lamp, TV glow. No sun.
- [ ] **Step 4:** `node scripts/backrooms/bake.mjs` then `npm test` pass. **Step 5:** Commit.

### Task 3: Walking through it from the portfolio

**Files:** Create `place-data.ts`, `surfaces.ts`, `shaders.ts`, `camcorder.ts`, `MemoryScene.ts`, `text.ts`, `scripts/backrooms/visit.mjs`. Rewrite `BackroomsExperience.tsx`. Trim `BACKROOMS` in `src/constants/index.ts` to `anomalyTag, heroHint, anomalyMsg, noclipBtn, chargeLabel, fallingText`. Delete every other old file in `src/backrooms/`.

**Interfaces — produces:**

```ts
// place-data.ts
export async function loadPlace(onProgress: (done: number) => void, signal: AbortSignal): Promise<Place>;
// MemoryScene.ts
export type UseId = 'lost' | 'home' | 'bed';
export interface MemoryEvents { aim(id: UseId | null): void; use(id: UseId): void; menu(): void; lost(): void; step(): void; move(depth: number, zone: 'office' | 'wrong' | 'hall' | 'home'): void }
export class MemoryScene {
  constructor(canvas: HTMLCanvasElement, place: Place, events: MemoryEvents, calm: boolean);
  setPlaying(on: boolean): void; lock(): void; setTape(on: boolean): void; setWalking(on: boolean): void; use(): void;
  watch(id: 'lost' | 'home'): void; screenRect(): DOMRect | null; leaveTv(): void;
  lieDown(): Promise<void>; dispose(): void;
}
```

- [ ] **Step 1: Failing check** `visit.mjs <url>`: opens the portfolio in installed Edge or Chrome over CDP, clicks NOCLIP, waits for the menu, starts, walks the route with real key events (steering through the dev-only `window.backrooms`), asserts it arrives, asserts the menu offers the way back, exits, asserts the portfolio is back at the same scroll position, the canvas is gone, and the console is clean. Also: abort `geometry.bin` once and assert the error screen with a working way back; go Back during loading and assert no canvas remains.
- [ ] **Step 2:** Fails. **Step 3:** Implement from draft 1's page. Reads and writes volume under `backrooms_audio_volume`. Quality drops from 720 lines with 4x MSAA to 540 lines without when the mean frame takes over 26 ms for 2 s.
- [ ] **Step 4:** `npm run build`, `npx eslint src/backrooms src/constants src/App.tsx`, `visit.mjs` pass; initial JS is not larger than before. **Step 5:** Commit.

### Task 4: Sound

**Files:** Create `bolero.mjs`, `bolero.test.mjs`, `sound.ts`; output `public/backrooms/bolero.mp3`.

**Interfaces — produces:**

```ts
export function wear(depth: number): { rate: number; cutoff: number; wet: number; crackle: number; level: number }; // in walk.ts
export class Sound { start(): Promise<void>; setVolume(v: number): void; place(depth: number, zone: string): void; duck(on: boolean): void; step(): void; fadeOut(seconds: number): void; dispose(): void }
```

- [ ] **Step 1: Failing tests**

```js
test('the song is worn at the surface and whole at home', () => {
  assert.deepEqual([wear(1).rate, wear(1).wet, wear(1).crackle], [1, 0.08, 0]);
  assert.ok(wear(0).rate <= 0.8 && wear(0).cutoff <= 500 && wear(0).wet >= 0.7);
  // every field moves in one direction over depth
});
test('the loop is 60-75 s, not clipped, not silent, under 1.5 MB', () => { /* ffprobe duration; volumedetect max <= -0.5 dB, mean between -30 and -12 dB */ });
```

- [ ] **Step 2:** Fails. **Step 3:** `bolero.mjs` renders an original 16-bar slow bolero in A minor at 54 bpm (plucked guitar, bass, brushed percussion, one gliding lead voice). `sound.ts` plays the one file through rate, low-pass, generated echo and crackle set by `wear`. **Step 4:** Pass. **Step 5:** Commit.

### Task 5: The two televisions

**Files:** Create `tracks.ts`, `TvPlayer.tsx`. Modify `BackroomsExperience.tsx`, `visit.mjs`.

**Interfaces — produces** `LOST_TRACKS` (the 8 existing entries: id, title, artist, youtubeId) and `HOME_TRACKS`: "Những đồi hoa sim" (Phương Dung, `wyWZow8Kj74`), "24 giờ phép" (Hương Lan, `5drKn1jLvEU`); `TvPlayer({ tracks, getRect, lang, onLeave })`.

- [ ] **Step 1: Failing checks** in `visit.mjs`: no request to any YouTube host before a TV is used; after using it, one iframe exists, at least 480 x 270 and inside the window, bolero ducked; next channel changes the video; resize keeps it inside the window and above the minimum; leaving removes the iframe; with YouTube hosts blocked, no iframe, the "no signal" line shows, leaving works; exiting to the portfolio mid-video removes the iframe.
- [ ] **Step 2:** Fails. **Step 3:** Implement with a plain `youtube-nocookie.com/embed` iframe (`referrerPolicy="strict-origin-when-cross-origin"`), created only after a `no-cors` probe succeeds. Nothing is drawn over the player. **Step 4:** Pass. **Step 5:** Commit.

### Task 6: Friends' photos

**Files:** Create `photos.ts`, `photos.mjs`, `photos.test.mjs`; output `public/backrooms/photos/list.json` (starts as `[]`). Modify `MemoryScene.ts`.

**Interfaces — produces:**

```ts
export async function seal(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>>; // AES-GCM, random 12-byte IV in front
export async function unseal(bytes: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>>;
export async function loadPhotos(signal: AbortSignal): Promise<ImageBitmap[]>;
```

- [ ] **Step 1: Failing tests**

```js
test('a sealed photo opens to the same bytes, and tampering is refused', async () => { /* round trip equal; flipping one byte rejects */ });
test('sealed files do not look like pictures', async () => { /* no FF D8 FF at the start; sealing twice gives different bytes */ });
test('a sideways phone photo comes out upright, small and anonymous', () => {
  // make a 1200x800 jpeg with EXIF orientation 6 and GPS; run the script on a temp folder
  // unsealed result: 267x400, no EXIF block, left/right/top markers where the eye expects them
});
```

- [ ] **Step 2:** Fails. **Step 3:** Implement. Photos fit whole inside their frame on a white print border; frame `photo` indexes wrap around the number of photos available; none available means empty frames. **Step 4:** Pass, plus a run with generated test pictures checked by eye, then removed. **Step 5:** Commit.

### Task 7: Lying down

**Files:** Modify `MemoryScene.ts`, `BackroomsExperience.tsx`, `visit.mjs`.

- [ ] **Step 1: Failing check:** at the bed, the hint reads "Nằm xuống"; using it ends at the portfolio within 9 s at the saved scroll position with no canvas, audio or iframe left. **Step 2:** Fails. **Step 3:** Camera eases down onto the bed over 2.6 s, looks up into the dark, picture and sound fade over 3 s, then `onExit()`. With reduced motion: a 0.6 s fade. **Step 4:** Pass. **Step 5:** Commit.

### Task 8: Clean up and hand over

**Files:** Delete `scripts/fetch-backrooms-assets.mjs`, old folders in `public/backrooms/`, `docs/backrooms-3d-{plan,report,brief}.md`. Move `public/backrooms/models/custom/*` to `private/models/unused/`. Create `public/backrooms/ATTRIBUTION.md`, `credits.test.mjs`. Rewrite `HANDOFF.md`; update `README.md` and the spec where reality differs.

- [ ] **Step 1: Failing test:** every texture and model named in `scene.json` has a line in `ATTRIBUTION.md` with author, licence and link, and the same authors appear in `text.ts` credits. **Step 2:** Fails. **Step 3:** Implement. **Step 4:** Full pass of `npm test`, `npm run build`, ESLint on touched files, `visit.mjs` on the dev server and on `vite preview`, desktop and phone sizes; pictures of every zone looked at. **Step 5:** Commit.
