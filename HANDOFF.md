# Handoff: the Backrooms memory room (`feat/backrooms-3d`)

- **Design:** [docs/superpowers/specs/2026-12-25-backrooms-memory-room-design.md](./docs/superpowers/specs/2026-12-25-backrooms-memory-room-design.md)
- **Plan:** [docs/superpowers/plans/2026-12-25-backrooms-memory-room.md](./docs/superpowers/plans/2026-12-25-backrooms-memory-room.md)
- **State:** built and tested on this branch, pushed, not merged into `main`. The version before it is commit `1094369`.

## What it is

One walk, about two minutes: yellow offices, a corridor and a room that remember wrong, a dark hall, and a small rented room where everything is right. Rule for every change: near the surface is present and wrong, deeper is older and right. No labels, no quests, no monsters.

## Still needed from the owner, before merging to `main`

**A listen and a look.** The sound has only been measured, never heard. Guesses about the room are listed in the design under "Đang đoán".

The frames show the rented room and five Renaissance paintings, remembered wrong; the page takes the looks at the room itself when it loads. Real photos are optional and replace the ones in the offices: put them in `private/photos/` (git ignores `private/`) and run `node scripts/backrooms/photos.mjs`. Name them `1.jpg`, `2.jpg`... to choose the order: 1 hangs at eye level, 3 is as big as a door, 4 repeats ten times. An iPhone `.heic` is skipped and named; export it as JPG.

## Models

The televisions, the amplifier, the cassette deck and the bed are Sketchfab downloads in `private/models/`, under the names they came with; `public/backrooms/ATTRIBUTION.md` has the links, and `bake.mjs` stops with the name of any file that is missing. How each one is turned, sized and trimmed is in `SLOTS` in `scripts/backrooms/models.mjs`. Heavy models are made light by the baker. Everything the page downloads must stay under 6 MB, and `npm test` checks that.

## Working on it

| To change | Edit | Then run |
|---|---|---|
| Layout, light, where things stand | `scripts/backrooms/place.mjs` | `node scripts/backrooms/bake.mjs` (about 5 minutes; `0.3` for a quick look) |
| Things built in code | `scripts/backrooms/shapes.mjs` | the same |
| The recordings: the piano, the tap | `scripts/backrooms/sounds.mjs` | itself (needs ffmpeg) |
| When lamps go out behind the visitor | `ruler`, `lampsOut`, `frontOf` in `src/backrooms/walk.ts` | nothing |
| The title over the rented room | `HOME_TITLE` in `src/backrooms/text.ts`; new letters go into `FONT` in `surfaces.ts` | nothing |
| What hangs in the frames | `scripts/backrooms/place.mjs` (`view`, `art`, `wrong`) | the bake |
| Songs on the televisions | `src/backrooms/tracks.ts` | nothing |
| Surfaces, camera look | `src/backrooms/surfaces.ts`, `shaders.ts` | nothing |

Checks: `npm test`, then `node scripts/backrooms/visit.mjs` (add `--shots some-folder` for pictures). Browsers open the sealed photos only over https or on localhost, so a phone visiting the dev server over Wi-Fi does not see them. Baking and photos need Python with Pillow. Baked files are committed, so GitHub Actions never bakes; bake at full quality before committing, and not often, because each bake adds about 4 MB to the history.
