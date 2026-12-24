import { createWriteStream, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { Readable } from 'node:stream';
import { finished } from 'node:stream/promises';

const ROOT = process.cwd();
const OUT_BASE = join(ROOT, 'public', 'backrooms');
const TEX_DIR = join(OUT_BASE, 'textures');
const MOD_DIR = join(OUT_BASE, 'models');
const AUD_DIR = join(OUT_BASE, 'audio');
const TMP_DIR = join(ROOT, '.tmp-backrooms-assets');

for (const dir of [TEX_DIR, MOD_DIR, AUD_DIR, TMP_DIR]) {
  mkdirSync(dir, { recursive: true });
}

async function downloadFile(url, dest) {
  mkdirSync(dirname(dest), { recursive: true });
  const res = await fetch(url, { headers: { 'User-Agent': 'PortfolioBackroomsFetcher/1.0' } });
  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const stream = createWriteStream(dest);
  await finished(Readable.fromWeb(res.body).pipe(stream));
}

async function fetchPolyHavenTextures() {
  const specs = [
    { slug: 'concrete_wall_009', prefix: 'concrete' },
    { slug: 'rusty_metal_04', prefix: 'metal' },
    { slug: 'dirty_carpet', prefix: 'carpet' },
    { slug: 'painted_plaster_wall', prefix: 'wall' },
  ];

  for (const spec of specs) {
    console.log(`[textures] Fetching Poly Haven ${spec.slug}...`);
    const meta = await fetch(`https://api.polyhaven.com/files/${spec.slug}`).then((r) => r.json());
    const diffUrl = meta?.Diffuse?.['1k']?.jpg?.url;
    const norUrl = meta?.nor_gl?.['1k']?.jpg?.url;
    const roughUrl = meta?.Rough?.['1k']?.jpg?.url;
    if (!diffUrl || !norUrl || !roughUrl) {
      throw new Error(`Missing 1k jpg maps for ${spec.slug}`);
    }
    await Promise.all([
      downloadFile(diffUrl, join(TEX_DIR, `${spec.prefix}_diff.jpg`)),
      downloadFile(norUrl, join(TEX_DIR, `${spec.prefix}_nor.jpg`)),
      downloadFile(roughUrl, join(TEX_DIR, `${spec.prefix}_rough.jpg`)),
    ]);
  }
}

async function fetchPolyHavenModels() {
  const slugs = [
    'industrial_caged_sconce',
    'utility_box_02',
    'lifebuoy',
    'metal_office_desk',
    'desk_lamp_arm_01',
    'Television_01',
    'boombox',
  ];

  for (const slug of slugs) {
    console.log(`[models] Fetching Poly Haven ${slug} (1k glTF)...`);
    const meta = await fetch(`https://api.polyhaven.com/files/${slug}`).then((r) => r.json());
    const gltfEntry = meta?.gltf?.['1k']?.gltf;
    if (!gltfEntry?.url) {
      throw new Error(`Missing 1k glTF for ${slug}`);
    }
    const modelDir = join(MOD_DIR, slug);
    mkdirSync(modelDir, { recursive: true });
    await downloadFile(gltfEntry.url, join(modelDir, `${slug}_1k.gltf`));
    const includes = gltfEntry.include || {};
    await Promise.all(
      Object.entries(includes).map(([relPath, info]) =>
        downloadFile(info.url, join(modelDir, relPath))
      )
    );
  }
}

function optimizeImagesAndBakePoolMaps() {
  console.log('[optimize] Downscaling JPGs to 512px, baking white ceramic pool PBR + water normal...');
  const pyScript = `
import math, os, glob, random
from PIL import Image

tex_dir = r"${TEX_DIR.replace(/\\/g, '\\\\')}"
mod_dir = r"${MOD_DIR.replace(/\\/g, '\\\\')}"

for path in glob.glob(os.path.join(tex_dir, "*.jpg")) + glob.glob(os.path.join(mod_dir, "**", "*.jpg"), recursive=True):
    name = os.path.basename(path)
    if name.startswith("pool_"):
        continue
    with Image.open(path) as im:
        im = im.convert("RGB")
        if max(im.size) > 512:
            im.thumbnail((512, 512), Image.Resampling.LANCZOS)
        im.save(path, "JPEG", quality=82, optimize=True)

# Crisp white/ice-cyan glazed square ceramic mosaic PBR maps for Level 37 Poolrooms (6x6 grid)
p_size = 512
cells = 6
cell_px = p_size / cells
grout_half = 3.0
rng = random.Random(37)
tile_tones = [
    (238 + rng.randint(-5, 5), 248 + rng.randint(-4, 4), 250 + rng.randint(-3, 3))
    for _ in range(cells * cells)
]

pool_diff = Image.new("RGB", (p_size, p_size))
pool_nor = Image.new("RGB", (p_size, p_size))
pool_rough = Image.new("RGB", (p_size, p_size))
pd = pool_diff.load()
pn = pool_nor.load()
pr = pool_rough.load()

for y in range(p_size):
    cy = int(y // cell_px) % cells
    ly = (y % cell_px)
    dy_edge = min(ly, cell_px - ly)
    for x in range(p_size):
        cx = int(x // cell_px) % cells
        lx = (x % cell_px)
        dx_edge = min(lx, cell_px - lx)
        is_grout = dx_edge < grout_half or dy_edge < grout_half

        if is_grout:
            n = rng.randint(-4, 4)
            pd[x, y] = (154 + n, 188 + n, 198 + n)
            pn[x, y] = (128, 128, 255)
            pr[x, y] = (212, 212, 212)
        else:
            br, bg, bb = tile_tones[cy * cells + cx]
            speck = rng.randint(-2, 2)
            pd[x, y] = (max(0, min(255, br + speck)), max(0, min(255, bg + speck)), max(0, min(255, bb + speck)))

            # Subtle pillowed tile edge bevel in normal map
            bevel = 7.0
            nx, ny = 0.0, 0.0
            if lx < grout_half + bevel:
                nx = -0.35 * (1.0 - (lx - grout_half) / bevel)
            elif lx > cell_px - grout_half - bevel:
                nx = 0.35 * (1.0 - (cell_px - grout_half - lx) / bevel)
            if ly < grout_half + bevel:
                ny = 0.35 * (1.0 - (ly - grout_half) / bevel)
            elif ly > cell_px - grout_half - bevel:
                ny = -0.35 * (1.0 - (cell_px - grout_half - ly) / bevel)
            nz = 1.0
            inv_l = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            pn[x, y] = (
                int((nx * inv_l * 0.5 + 0.5) * 255),
                int((ny * inv_l * 0.5 + 0.5) * 255),
                int((nz * inv_l * 0.5 + 0.5) * 255),
            )
            rough_v = 38 + rng.randint(-6, 6)
            pr[x, y] = (rough_v, rough_v, rough_v)

pool_diff.save(os.path.join(tex_dir, "pool_diff.jpg"), "JPEG", quality=90, optimize=True)
pool_nor.save(os.path.join(tex_dir, "pool_nor.jpg"), "JPEG", quality=90, optimize=True)
pool_rough.save(os.path.join(tex_dir, "pool_rough.jpg"), "JPEG", quality=90, optimize=True)

# Seamless 256x256 tileable water wave normal map
size = 256
norm_img = Image.new("RGB", (size, size))
px = norm_img.load()
for y in range(size):
    v = (y / size) * 2.0 * math.pi
    for x in range(size):
        u = (x / size) * 2.0 * math.pi
        dhdu = (
            0.35 * math.cos(2 * u + v) * 2
            + 0.22 * math.cos(3 * u - 2 * v) * 3
            + 0.14 * math.cos(5 * u + 4 * v) * 5
        )
        dhdv = (
            0.35 * math.cos(2 * u + v) * 1
            - 0.22 * math.cos(3 * u - 2 * v) * 2
            + 0.14 * math.cos(5 * u + 4 * v) * 4
        )
        nx, ny, nz = -dhdu * 0.28, -dhdv * 0.28, 1.0
        length = math.sqrt(nx * nx + ny * ny + nz * nz)
        r = max(0, min(255, int(((nx / length) * 0.5 + 0.5) * 255)))
        g = max(0, min(255, int(((ny / length) * 0.5 + 0.5) * 255)))
        b = max(0, min(255, int(((nz / length) * 0.5 + 0.5) * 255)))
        px[x, y] = (r, g, b)
norm_img.save(os.path.join(tex_dir, "water_nor.png"), "PNG", optimize=True)
print("Image optimization & pool mosaic bake complete.")
`;
  const pyFile = join(TMP_DIR, 'optimize.py');
  writeFileSync(pyFile, pyScript, 'utf8');
  execFileSync('python', [pyFile], { stdio: 'inherit' });
}

function generateAmbientOggLoops() {
  console.log('[audio] Generating layered OGG ambient loops & SFX via ffmpeg...');
  const ffmpeg = 'ffmpeg';
  const jobs = [
    [
      '-y',
      '-f', 'lavfi', '-i', 'sine=frequency=60:duration=6',
      '-f', 'lavfi', '-i', 'sine=frequency=120:duration=6',
      '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=6',
      '-filter_complex',
      '[0:a]volume=0.22[a0];[1:a]volume=0.14[a1];[2:a]bandpass=f=220:w=160,volume=0.08[a2];[a0][a1][a2]amix=inputs=3:normalize=0,afade=t=in:st=0:d=0.12,afade=t=out:st=5.88:d=0.12',
      '-c:a', 'libvorbis', '-q:a', '2',
      join(AUD_DIR, 'hum-lobby.ogg'),
    ],
    [
      '-y',
      '-f', 'lavfi', '-i', 'sine=frequency=46:duration=6',
      '-f', 'lavfi', '-i', 'anoisesrc=color=brown:duration=6',
      '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=6',
      '-filter_complex',
      '[0:a]volume=0.25[a0];[1:a]lowpass=f=180,volume=0.35[a1];[2:a]bandpass=f=2400:w=900,volume=0.04[a2];[a0][a1][a2]amix=inputs=3:normalize=0,afade=t=in:st=0:d=0.12,afade=t=out:st=5.88:d=0.12',
      '-c:a', 'libvorbis', '-q:a', '2',
      join(AUD_DIR, 'ambience-pipes.ogg'),
    ],
    [
      '-y',
      '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=6',
      '-f', 'lavfi', '-i', 'sine=frequency=110:duration=6',
      '-filter_complex',
      '[0:a]bandpass=f=540:w=360,aecho=0.8:0.75:65:0.4,volume=0.18[a0];[1:a]volume=0.04[a1];[a0][a1]amix=inputs=2:normalize=0,afade=t=in:st=0:d=0.12,afade=t=out:st=5.88:d=0.12',
      '-c:a', 'libvorbis', '-q:a', '2',
      join(AUD_DIR, 'ambience-pool.ogg'),
    ],
    [
      '-y',
      '-f', 'lavfi', '-i', 'anoisesrc=color=white:duration=0.14',
      '-filter_complex',
      'highpass=f=700,lowpass=f=2600,afade=t=out:st=0.02:d=0.12,volume=0.55',
      '-c:a', 'libvorbis', '-q:a', '2',
      join(AUD_DIR, 'step-tile.ogg'),
    ],
    [
      '-y',
      '-f', 'lavfi', '-i', 'anoisesrc=color=pink:duration=0.22',
      '-filter_complex',
      'bandpass=f=980:w=520,aecho=0.6:0.5:35:0.3,afade=t=out:st=0.04:d=0.18,volume=0.65',
      '-c:a', 'libvorbis', '-q:a', '2',
      join(AUD_DIR, 'step-water.ogg'),
    ],
  ];

  for (const args of jobs) {
    execFileSync(ffmpeg, args, { stdio: 'ignore' });
  }
}

function writeAttributionManifest() {
  const md = `# Backrooms 3D CC0 Asset Attribution

All textures, 3D props, and synthesized audio files under \`public/backrooms/\` are **CC0 1.0 Public Domain**:

## PBR Textures (\`public/backrooms/textures/\`)
- \`pool_diff.jpg\`, \`pool_nor.jpg\`, \`pool_rough.jpg\` — Procedurally baked white/cyan glazed porcelain mosaic PBR maps (CC0)
- \`concrete_diff.jpg\`, \`concrete_nor.jpg\`, \`concrete_rough.jpg\` — Poly Haven \`concrete_wall_009\` (CC0)
- \`metal_diff.jpg\`, \`metal_nor.jpg\`, \`metal_rough.jpg\` — Poly Haven \`rusty_metal_04\` (CC0)
- \`carpet_diff.jpg\`, \`carpet_nor.jpg\`, \`carpet_rough.jpg\` — Poly Haven \`dirty_carpet\` (CC0)
- \`wall_diff.jpg\`, \`wall_nor.jpg\`, \`wall_rough.jpg\` — Poly Haven \`painted_plaster_wall\` (CC0)
- \`water_nor.png\` — Procedurally generated seamless wave normal map (CC0)

## 3D Models (\`public/backrooms/models/\`)
- \`industrial_caged_sconce/\` — Poly Haven \`industrial_caged_sconce\` (CC0)
- \`utility_box_02/\` — Poly Haven \`utility_box_02\` (CC0)
- \`lifebuoy/\` — Poly Haven \`lifebuoy\` (CC0)
- \`metal_office_desk/\` — Poly Haven \`metal_office_desk\` (CC0)
- \`desk_lamp_arm_01/\` — Poly Haven \`desk_lamp_arm_01\` (CC0)
- \`Television_01/\` — Poly Haven \`Television_01\` (CC0)
- \`boombox/\` — Poly Haven \`boombox\` (CC0)

## Audio (\`public/backrooms/audio/\`)
- \`hum-lobby.ogg\`, \`ambience-pipes.ogg\`, \`ambience-pool.ogg\`, \`step-tile.ogg\`, \`step-water.ogg\` — Synthesized locally via \`ffmpeg\` (CC0)
`;
  writeFileSync(join(OUT_BASE, 'ATTRIBUTION-CC0.md'), md, 'utf8');
}

async function main() {
  await fetchPolyHavenTextures();
  await fetchPolyHavenModels();
  optimizeImagesAndBakePoolMaps();
  generateAmbientOggLoops();
  writeAttributionManifest();

  if (existsSync(TMP_DIR)) {
    rmSync(TMP_DIR, { recursive: true, force: true });
  }
  console.log('Done! Assets ready under public/backrooms/');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
