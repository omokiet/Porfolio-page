// Plays an original sixteen-bar bolero into public/backrooms/bolero.mp3. Needs ffmpeg.
//   node scripts/backrooms/bolero.mjs
// The file holds one second of the loop's end before it and one second of its beginning after it,
// so a player can loop any stretch of exactly LOOP seconds without a seam.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

const SR = 44100;
const BEAT = 60 / 54;
const N = Math.round(16 * 4 * BEAT * SR); // one loop, in samples
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);

let seed = 5;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const guitar = new Float64Array(N), lead = new Float64Array(N), drums = new Float64Array(N);
const at = (bar, beat) => Math.round((bar * 4 + beat) * BEAT * SR);

// A plucked string: a burst of noise going round and round a short delay.
function pluck(track, start, midi, seconds, loud, bright) {
  const period = SR / hz(midi);
  const len = Math.floor(period);
  const frac = period - len;
  const line = new Float64Array(len + 1);
  let low = 0;
  for (let i = 0; i <= len; i++) { low += ((rnd() * 2 - 1) - low) * bright; line[i] = low; }
  const pick = Math.max(1, Math.floor(len * 0.17));
  const shaped = line.map((v, i) => v - line[(i + pick) % line.length] * 0.7);
  let p = 0, last = 0;
  const total = Math.floor(seconds * SR);
  const loss = 0.9965 - Math.min(0.004, hz(midi) / 180000);
  for (let i = 0; i < total; i++) {
    const a = shaped[p % shaped.length], b = shaped[(p + 1) % shaped.length];
    const v = a * (1 - frac) + b * frac;
    const next = (v * 0.55 + last * 0.45) * loss;
    last = v;
    shaped[p % shaped.length] = next;
    p++;
    const fade = i > total - 2000 ? (total - i) / 2000 : 1;
    track[(start + i) % N] += v * loud * fade;
  }
}

// ---------------------------------------------------------------- accompaniment
const CHORDS = {
  Am: { bass: [45, 52], tones: [57, 60, 64, 69] }, Dm: { bass: [50, 45], tones: [57, 62, 65, 69] }, E7: { bass: [40, 47], tones: [56, 59, 62, 68] },
  G: { bass: [43, 50], tones: [55, 59, 62, 67] }, C: { bass: [48, 43], tones: [55, 60, 64, 67] }, F: { bass: [41, 48], tones: [57, 60, 65, 69] },
};
const BARS = ['Am', 'Dm', 'Am', 'E7', 'Am', 'Dm', 'G', 'C', 'F', 'G', 'C', 'Am', 'Dm', 'Am', 'E7', 'Am'];
BARS.forEach((name, bar) => {
  const { bass, tones } = CHORDS[name];
  const human = () => (rnd() - 0.5) * 0.02;
  const strum = (beat, loud) => tones.slice(1).forEach((m, i) => pluck(guitar, at(bar, beat + i * 0.018 + 0.01) + Math.floor(human() * SR * 0.2), m, 1.5, loud * (0.85 + rnd() * 0.3), 0.42));
  pluck(guitar, at(bar, 0), bass[0], 2.6, 0.62, 0.2);
  strum(0.5, 0.15);
  strum(1, 0.2); strum(1.27, 0.12); strum(1.5, 0.17);
  pluck(guitar, at(bar, 2), bass[1], 1.6, 0.46, 0.2);
  strum(2.5, 0.16);
  pluck(guitar, at(bar, 3), bass[0], 1.4, 0.42, 0.2);
  strum(3, 0.17); strum(3.5, 0.15);
});

// ---------------------------------------------------------------- the voice: one string that slides between notes
// [bar, beat, beats, note]
const TUNE = [
  [0, 0.5, 0.5, 69], [0, 1, 1.5, 76], [0, 2.5, 0.5, 74], [0, 3, 1, 72], [1, 0, 2.5, 74], [1, 2.5, 0.5, 72], [1, 3, 1, 69],
  [2, 0, 1.5, 72], [2, 1.5, 0.5, 71], [2, 2, 2, 69], [3, 0, 0.5, 71], [3, 0.5, 0.5, 72], [3, 1, 2.6, 71],
  [4, 0.5, 0.5, 69], [4, 1, 1.5, 76], [4, 2.5, 0.5, 77], [4, 3, 1, 76], [5, 0, 1.5, 74], [5, 1.5, 0.5, 76], [5, 2, 2, 77],
  [6, 0, 1, 76], [6, 1, 0.5, 74], [6, 1.5, 0.5, 72], [6, 2, 2, 74], [7, 0, 2.6, 76], [7, 3, 0.5, 74], [7, 3.5, 0.5, 72],
  [8, 0, 2, 69], [8, 2, 1, 72], [8, 3, 1, 77], [9, 0, 1.5, 76], [9, 1.5, 0.5, 74], [9, 2, 2, 71],
  [10, 0, 1.5, 72], [10, 1.5, 0.5, 74], [10, 2, 2, 76], [11, 0, 2.7, 69], [11, 3, 0.5, 71], [11, 3.5, 0.5, 72],
  [12, 0, 1.5, 74], [12, 1.5, 0.5, 72], [12, 2, 1, 69], [12, 3, 1, 65], [13, 0, 2, 64], [13, 2, 1, 69], [13, 3, 1, 72],
  [14, 0, 1.5, 71], [14, 1.5, 0.5, 72], [14, 2, 1, 71], [14, 3, 1, 68], [15, 0, 3.4, 69],
];
let phase = 0, before = 69;
for (const [bar, beat, beats, midi] of TUNE) {
  const start = at(bar, beat), total = Math.floor(beats * BEAT * SR * 1.06);
  for (let i = 0; i < total; i++) {
    const t = i / SR;
    const slide = Math.min(1, t / 0.11);
    const note = before + (midi - before) * slide * slide * (3 - 2 * slide);
    const shake = Math.sin(t * Math.PI * 2 * 5.3) * 0.24 * Math.min(1, Math.max(0, t - 0.3) / 0.5);
    phase += (hz(note + shake) / SR) * Math.PI * 2;
    const env = Math.min(1, t / 0.03) * Math.exp(-t * 0.75) * Math.min(1, (total - i) / (0.07 * SR));
    lead[(start + i) % N] += (Math.sin(phase) + 0.34 * Math.sin(phase * 2 + 0.4) + 0.13 * Math.sin(phase * 3) + 0.05 * Math.sin(phase * 5)) * env * 0.22;
  }
  before = midi;
}

// ---------------------------------------------------------------- brushed percussion
for (let bar = 0; bar < 16; bar++) {
  for (let e = 0; e < 8; e++) {
    const s = at(bar, e / 2), loud = (e % 2 ? 0.05 : 0.026) * (0.8 + rnd() * 0.4);
    let hp = 0;
    for (let i = 0; i < 0.07 * SR; i++) { const n = rnd() * 2 - 1; hp += (n - hp) * 0.45; drums[(s + i) % N] += (n - hp) * loud * Math.exp(-i / (0.016 * SR)); }
  }
  for (const [beat, f, loud] of [[1.5, 210, 0.13], [3, 160, 0.15], [3.5, 215, 0.1]]) {
    const s = at(bar, beat);
    let ph = 0;
    for (let i = 0; i < 0.22 * SR; i++) { ph += ((f * (1 + 0.5 * Math.exp(-i / (0.012 * SR)))) / SR) * Math.PI * 2; drums[(s + i) % N] += Math.sin(ph) * loud * Math.exp(-i / (0.055 * SR)); }
  }
}

// ---------------------------------------------------------------- a small room around it, run twice so the tail wraps
const dry = Float64Array.from({ length: N }, (_, i) => guitar[i] * 1.0 + lead[i] * 0.8 + drums[i]);
const wet = new Float64Array(N);
for (const [ms, g] of [[29.7, 0.77], [37.1, 0.75], [41.1, 0.73], [43.7, 0.71]]) {
  const d = Math.round((ms / 1000) * SR), line = new Float64Array(d);
  let lp = 0;
  for (let i = 0; i < N * 2; i++) { const v = line[i % d]; lp += (v - lp) * 0.5; line[i % d] = dry[i % N] + lp * g; if (i >= N) wet[i - N] += v; }
}
const mix = dry.map((v, i) => Math.tanh((v + wet[i] * 0.055) * 1.25));
const peak = mix.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
const PAD = SR;
const pcm = Buffer.alloc((N + PAD * 2) * 2);
for (let i = 0; i < N + PAD * 2; i++) pcm.writeInt16LE(Math.round((mix[(i - PAD + N) % N] / peak) * 0.82 * 32767), i * 2);

const out = join('public', 'backrooms', 'bolero.mp3');
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', out], { input: pcm });
if (r.status !== 0) throw new Error(`ffmpeg: ${r.stderr}`);
console.log(`${out}: loop of ${(N / SR).toFixed(3)} s`);
