# How the room under the page is built

One walk: yellow offices, a corridor and a room that remember wrong, a dark hall, and a small rented room where everything is right. The rule for every change: near the surface is present and wrong, deeper is older and right.

These scripts run on the author's machine and write into `public/backrooms`. The results are committed, so GitHub Actions never runs them. The page that shows them is `src/backrooms`.

| To change | Edit | Then run |
|---|---|---|
| Layout, light, where things stand, what hangs in the frames | `place.mjs` | `node scripts/backrooms/bake.mjs` (about 3 minutes; `0.1` for a quick look) |
| Things built in code | `shapes.mjs` | the same |
| How a model is turned, sized and trimmed | `SLOTS` in `models.mjs` | the same |
| The recordings: the piano, the tap | `sounds.mjs` | itself |
| Channels on the televisions | `src/backrooms/text.ts` | nothing |
| When lamps go out behind the visitor | `src/backrooms/walk.ts` | nothing |
| The title over the rented room | `src/backrooms/text.ts`; new letters go into `FONT` in `stamp.ts` | nothing |
| Surfaces, camera look | `src/backrooms/surfaces.ts`, `shaders.ts` | nothing |
| What the broken tile on the page shows | `src/assets/below.webp`: the offices from 8.4 m above (11.5, 12.1), looking straight down, 66 degrees, with everything above 2.5 m cut away | nothing |

**Needs:** Node 22.18 or newer, ffmpeg, and Python with Pillow.

**Models** are downloaded by hand from the links in [ATTRIBUTION.md](../../public/backrooms/ATTRIBUTION.md) into `private/models`, which git ignores. The baker stops with the name of any file that is missing, and makes heavy models light.

**Photos** of real people are optional. Put them in `private/photos` and run `photos.mjs`: it shrinks them, strips everything the file knew, and seals them. They replace what hangs in the offices. Browsers open them only over https or on localhost.

**Checks:** `npm test`, then `node scripts/backrooms/visit.mjs`, which reads the page and walks through the place in a hidden browser: Playwright's if it is there, else Chrome or Edge. It never touches the real mouse (`--only walk,tv` for some of it, `--shots folder` for pictures). Everything the page downloads must stay under 6 MB.
