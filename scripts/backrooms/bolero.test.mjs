import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import test from 'node:test';
import { wear } from '../../src/backrooms/walk.ts';

const SONG = 'public/backrooms/bolero.mp3';

test('the song is worn at the surface and whole at home', () => {
  assert.deepEqual([wear(1).rate, wear(1).wet, wear(1).crackle], [1, 0.08, 0]);
  const top = wear(0);
  assert.ok(top.rate <= 0.8 && top.cutoff <= 500 && top.wet >= 0.7 && top.crackle > 0);
  assert.ok(wear(1).cutoff >= 6000);
});

test('the deeper, the clearer: nothing about the song goes back and forth', () => {
  for (const key of ['rate', 'cutoff', 'level']) for (let d = 0; d < 1; d += 0.02) assert.ok(wear(d + 0.02)[key] >= wear(d)[key], `${key} at ${d}`);
  for (const key of ['wet', 'crackle']) for (let d = 0; d < 1; d += 0.02) assert.ok(wear(d + 0.02)[key] <= wear(d)[key], `${key} at ${d}`);
});

test('the loop is 60 to 75 seconds, neither clipped nor silent, and small', () => {
  const out = spawnSync('ffmpeg', ['-hide_banner', '-i', SONG, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const [, h, m, s] = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const seconds = Number(h) * 3600 + Number(m) * 60 + Number(s);
  assert.ok(seconds >= 60 && seconds <= 75, `${seconds} s`);
  const max = Number(out.match(/max_volume: (-?[\d.]+) dB/)[1]);
  const mean = Number(out.match(/mean_volume: (-?[\d.]+) dB/)[1]);
  assert.ok(max <= -0.5, `peaks at ${max} dB`);
  assert.ok(mean > -30 && mean < -12, `mean ${mean} dB`);
  assert.ok(statSync(SONG).size < 1.5 * 1024 * 1024);
});
