// Cuts the opening of a recording of Clair de lune into public/backrooms/clair-de-lune.mp3. Needs ffmpeg.
//   node scripts/backrooms/song.mjs
// The pianist lets everything ring out 97 seconds in, so the loop turns over there, in silence.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';

const FROM = 'https://upload.wikimedia.org/wikipedia/commons/b/be/Clair_de_lune_%28Claude_Debussy%29_Suite_bergamasque.ogg';
const recording = 'private/clair-de-lune.ogg';
if (!existsSync(recording)) {
  const res = await fetch(FROM, { headers: { 'User-Agent': 'song-fetch/1.0' } });
  if (!res.ok) throw new Error(`${res.status} for ${FROM}`);
  mkdirSync('private', { recursive: true });
  writeFileSync(recording, Buffer.from(await res.arrayBuffer()));
}
// The piece is marked very soft; levelling keeps its beginning audible through the walls of the offices.
const level = 'dynaudnorm=f=500:g=31:m=6,loudnorm=I=-17:TP=-1.5:LRA=11';
const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-ss', '0.8', '-t', '97.3', '-i', recording, '-af', `${level},afade=t=in:st=0.5:d=0.3,afade=t=out:st=95.2:d=0.5`,
  '-map_metadata', '-1', '-ac', '1', '-ar', '32000', '-b:a', '64k', 'public/backrooms/clair-de-lune.mp3'], { encoding: 'utf8' });
if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
