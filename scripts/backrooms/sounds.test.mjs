import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { statSync } from 'node:fs';
import test from 'node:test';
import { depthAt, wear } from '../../src/backrooms/walk.ts';
import { route } from './place.mjs';

const SONG = 'public/backrooms/clair-de-lune.mp3';

test('the song is worn at the surface and whole at home', () => {
  assert.deepEqual([wear(1).rate, wear(1).wet, wear(1).crackle], [1, 0.08, 0]);
  const top = wear(0);
  assert.ok(top.rate <= 0.8 && top.cutoff <= 500 && top.wet >= 0.7 && top.crackle > 0);
  assert.ok(wear(1).cutoff >= 6000);
});

test('the tune can be followed well before the end of the walk', () => {
  const depth = (x, z) => depthAt(x, z, route);
  const leavingOffices = wear(depth(24, 8.7)), wrongRoom = wear(depth(39.1, 12)), hall = wear(depth(39.1, 17));
  assert.ok(wear(0).level >= 0.5, 'the piano is soft enough by itself');
  assert.ok(leavingOffices.cutoff >= 1000 && leavingOffices.wet <= 0.6, `out of the offices: ${JSON.stringify(leavingOffices)}`);
  assert.ok(wrongRoom.cutoff >= 2300 && wrongRoom.wet <= 0.4 && wrongRoom.level >= 0.65, `in the wrong room: ${JSON.stringify(wrongRoom)}`);
  assert.ok(hall.rate >= 0.93, `at the hall it is no longer a slowed-down song: ${JSON.stringify(hall)}`);
});

test('the deeper, the clearer: nothing about the song goes back and forth', () => {
  for (const key of ['rate', 'cutoff', 'level']) for (let d = 0; d < 1; d += 0.02) assert.ok(wear(d + 0.02)[key] >= wear(d)[key], `${key} at ${d}`);
  for (const key of ['wet', 'crackle']) for (let d = 0; d < 1; d += 0.02) assert.ok(wear(d + 0.02)[key] <= wear(d)[key], `${key} at ${d}`);
});

test('the loop is about a minute and a half, neither clipped nor silent, and small', () => {
  const out = spawnSync('ffmpeg', ['-hide_banner', '-i', SONG, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const [, h, m, s] = out.match(/Duration: (\d+):(\d+):([\d.]+)/);
  const seconds = Number(h) * 3600 + Number(m) * 60 + Number(s);
  assert.ok(seconds >= 96.5 && seconds <= 99, `${seconds} s`);
  const max = Number(out.match(/max_volume: (-?[\d.]+) dB/)[1]);
  const mean = Number(out.match(/mean_volume: (-?[\d.]+) dB/)[1]);
  assert.ok(max <= -0.5, `peaks at ${max} dB`);
  assert.ok(mean > -26 && mean < -12, `mean ${mean} dB`);
  assert.ok(statSync(SONG).size < 1.5 * 1024 * 1024);
});

test('the loop turns over in silence', () => {
  for (const at of [0.5, 96.5]) {
    const out = spawnSync('ffmpeg', ['-hide_banner', '-ss', String(at - 0.15), '-t', '0.3', '-i', SONG, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const max = Number(out.match(/max_volume: (-?[\d.]+) dB/)[1]);
    assert.ok(max < -30, `${max} dB at ${at} s`);
  }
});

test('the tap is turned on and off by somebody, and begins and ends turned off', () => {
  const out = spawnSync('ffmpeg', ['-hide_banner', '-i', 'public/backrooms/tap.mp3', '-af', 'silencedetect=noise=-42dB:d=1', '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const pauses = [...out.matchAll(/silence_duration: ([\d.]+)/g)].map((m) => Number(m[1]));
  assert.ok(pauses.length >= 3, `${pauses.length} pauses`);
  const [, m, s] = out.match(/Duration: \d+:(\d+):([\d.]+)/);
  const end = Number(m) * 60 + Number(s), last = Number([...out.matchAll(/silence_start: ([\d.]+)/g)].at(-1)[1]);
  assert.ok(end > 45 && end < 60 && end - last > 1, `ends at ${end}, last silence from ${last}`);
});
