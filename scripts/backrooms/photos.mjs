// Turns private photos into the small, worn, sealed copies the page hangs on its walls.
//   node scripts/backrooms/photos.mjs [from] [to]        default: private/photos -> public/backrooms/photos
// They hang in the order of their file names: the first one at eye level, the third as big as a door,
// the fourth ten times in a row. There are eight places; more photos than that stay unused.
// The originals are only read. private/ is ignored by git, so they never leave this machine.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { seal } from '../../src/backrooms/photos.ts';

const [from = 'private/photos', to = 'public/backrooms/photos'] = process.argv.slice(2);
const PLACES = 8;
const names = existsSync(from) ? readdirSync(from).filter((f) => /\.(jpe?g|png|webp|bmp|heic|heif)$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en', { numeric: true })) : [];

// Upright first (phones store pictures sideways and leave a note), then small, soft, a little faded and grainy.
// Saving fresh pixels leaves behind everything else the file knew: place, time, phone.
const WEAR = `
import sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
try:
    im = Image.open(sys.argv[1])
    im = ImageOps.exif_transpose(im).convert('RGB')
except Exception as e:
    sys.exit(str(e) + '\\nExport it as JPG and try again.')
im.thumbnail((400, 400), Image.LANCZOS)
y, cb, cr = im.filter(ImageFilter.GaussianBlur(0.5)).convert('YCbCr').split()
im = Image.merge('YCbCr', (y, cb.filter(ImageFilter.GaussianBlur(2.2)), cr.filter(ImageFilter.GaussianBlur(2.2)))).convert('RGB')
im = ImageEnhance.Contrast(im).enhance(0.92)
grain = Image.effect_noise(im.size, 26).convert('RGB')
im = Image.blend(im, grain, 0.06)
clean = Image.new('RGB', im.size)
clean.paste(im)
clean.save(sys.argv[2], 'JPEG', quality=80, optimize=True)
print(im.width, im.height)
`;

mkdirSync(to, { recursive: true });
for (const f of readdirSync(to)) if (f.endsWith('.bin')) rmSync(join(to, f));
const tmp = mkdtempSync(join(tmpdir(), 'backrooms-photo-'));
const list = [];
try {
  for (const name of names) {
    const worn = join(tmp, 'worn.jpg');
    const python = spawnSync('python', ['-I', '-c', WEAR, join(from, name), worn], { encoding: 'utf8' });
    if (python.error) throw python.error;
    if (python.status !== 0) {
      console.error(`${name} skipped: ${python.stderr.trim()}`);
      process.exitCode = 1;
      continue;
    }
    const [w, h] = python.stdout.trim().split(' ').map(Number);
    const file = `${list.length + 1}.bin`;
    writeFileSync(join(to, file), await seal(new Uint8Array(readFileSync(worn))));
    list.push({ file, w, h });
    console.log(`${name} -> ${file} (${w} x ${h})`);
  }
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
writeFileSync(join(to, 'list.json'), JSON.stringify(list));
console.log(names.length ? `${list.length} photos sealed` : `no photos in ${from}; the frames will hang empty`);
if (list.length > PLACES) console.log(`only the first ${PLACES} have a place on the walls`);
