import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { seal, unseal } from '../../src/backrooms/photos.ts';

const python = (code, ...args) => execFileSync('python', ['-I', '-c', code, ...args], { encoding: 'utf8' });
const bytes = (...v) => Uint8Array.from(v);

test('a sealed photo opens to the same bytes, and tampering is refused', async () => {
  const photo = Uint8Array.from({ length: 5000 }, (_, i) => (i * 31) % 256);
  const sealed = await seal(photo);
  assert.deepEqual(await unseal(sealed), photo);
  sealed[200] ^= 1;
  await assert.rejects(unseal(sealed));
});

test('sealed files do not look like pictures, and never twice the same', async () => {
  const jpeg = bytes(0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8);
  const [a, b] = [await seal(jpeg), await seal(jpeg)];
  assert.notDeepEqual([...a.slice(0, 3)], [0xff, 0xd8, 0xff]);
  assert.notDeepEqual(a, b);
  assert.equal(Buffer.from(a).includes(Buffer.from([0xff, 0xd8, 0xff])), false);
});

test('a sideways phone photo comes out upright, small and anonymous', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'backrooms-photos-'));
  try {
    // 1200 x 800 pixels, stored sideways (EXIF 6), with a place in it. Seen the right way up it is 800 x 1200: red on top, blue at the bottom.
    python(`
import sys
from PIL import Image
im = Image.new('RGB', (1200, 800), (128, 128, 128))
im.paste((230, 20, 20), (0, 0, 300, 800))
im.paste((20, 20, 230), (900, 0, 1200, 800))
ex = Image.Exif()
ex[0x0112] = 6
ex[0x010f] = 'PhoneMaker'
g = ex.get_ifd(0x8825)
g[1] = 'N'; g[2] = (10.0, 46.0, 30.0)
im.save(sys.argv[1], quality=95, exif=ex)
`, join(dir, 'IMG 0001.JPG'));
    writeFileSync(join(dir, 'notes.txt'), 'not a photo');
    const out = join(dir, 'out');
    execFileSync(process.execPath, ['scripts/backrooms/photos.mjs', dir, out]);
    const list = JSON.parse(readFileSync(join(out, 'list.json'), 'utf8'));
    assert.equal(list.length, 1);
    assert.deepEqual([list[0].w, list[0].h], [267, 400]);
    assert.doesNotMatch(readdirSync(out).join() + JSON.stringify(list), /IMG/, 'original file names stay private');
    const plain = Buffer.from(await unseal(new Uint8Array(readFileSync(join(out, list[0].file)))));
    assert.equal(plain.includes('Exif'), false);
    assert.equal(plain.includes('PhoneMaker'), false);
    writeFileSync(join(dir, 'plain.jpg'), plain);
    const [w, h, top, bottom] = JSON.parse(python(`
import sys, json
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGB')
mean = lambda b: [sum(c) / len(c) for c in zip(*im.crop(b).getdata())]
print(json.dumps([im.width, im.height, mean((60, 10, 200, 60)), mean((60, 340, 200, 390))]))
`, join(dir, 'plain.jpg')));
    assert.deepEqual([w, h], [267, 400]);
    assert.ok(top[0] > top[2] + 80, `red on top, got ${top}`);
    assert.ok(bottom[2] > bottom[0] + 80, `blue at the bottom, got ${bottom}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a photo that cannot be read is named and skipped, and the others are still sealed', () => {
  const dir = mkdtempSync(join(tmpdir(), 'backrooms-photos-'));
  try {
    writeFileSync(join(dir, '1.heic'), 'what an iPhone sends when nobody converts it');
    python(`
import sys
from PIL import Image
Image.new('RGB', (900, 600), (120, 90, 40)).save(sys.argv[1])
`, join(dir, '2.jpg'));
    const out = join(dir, 'out');
    const r = spawnSync(process.execPath, ['scripts/backrooms/photos.mjs', dir, out], { encoding: 'utf8' });
    assert.equal(r.status, 1, 'something is still to be done');
    assert.match(r.stderr, /1\.heic[^]*JPG/);
    assert.doesNotMatch(r.stderr, /photos\.mjs:\d/, 'no stack trace to dig through');
    assert.deepEqual(JSON.parse(readFileSync(join(out, 'list.json'), 'utf8')), [{ file: '1.bin', w: 400, h: 267 }]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
