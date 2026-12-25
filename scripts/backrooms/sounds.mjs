// Cuts the two recordings the page plays by itself into public/backrooms. Needs ffmpeg.
//   node scripts/backrooms/sounds.mjs
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const COMMONS = 'https://upload.wikimedia.org/wikipedia/commons';

async function cut(url, name, args, filter, quality) {
  const recording = `private/${name}.ogg`;
  if (!existsSync(recording)) {
    const res = await fetch(url, { headers: { 'User-Agent': 'sound-fetch/1.0' } });
    if (!res.ok) throw new Error(`${res.status} for ${url}`);
    mkdirSync('private', { recursive: true });
    writeFileSync(recording, Buffer.from(await res.arrayBuffer()));
  }
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...args, '-i', recording, '-af', filter, '-map_metadata', '-1', '-ac', '1', ...quality, `public/backrooms/${name}.mp3`], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
}

// The pianist lets everything ring out 97 seconds in, so the loop turns over there, in silence.
// The piece is marked very soft; levelling keeps its beginning audible through the walls of the offices.
await cut(`${COMMONS}/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg`, 'clair-de-lune', ['-ss', '0.8', '-t', '97.3'],
  'dynaudnorm=f=500:g=31:m=6,loudnorm=I=-17:TP=-1.5:LRA=11,afade=t=in:st=0.5:d=0.3,afade=t=out:st=95.2:d=0.5', ['-ar', '32000', '-b:a', '64k']);
// Somebody turns a tap on and off, five times. It is only ever heard through a door, so a small file will do.
await cut(`${COMMONS}/1/19/Faucet_water_into_sink.ogg`, 'tap', [], 'highpass=f=90,volume=9dB,alimiter=limit=0.9', ['-ar', '16000', '-b:a', '24k']);
