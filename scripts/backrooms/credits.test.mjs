import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const scene = JSON.parse(readFileSync('public/backrooms/scene.json', 'utf8'));
const thanks = () => readFileSync('public/backrooms/ATTRIBUTION.md', 'utf8');

test('everyone whose model is used is thanked, with licence and link', () => {
  const borrowed = scene.props.groups.some((g) => g.tex?.startsWith('tex-'));
  assert.equal(scene.credits.length > 0, borrowed);
  for (const c of scene.credits) {
    assert.ok(/^(CC0|CC-BY-[34]\.0)/.test(c.license), `${c.title}: ${c.license} may not be redistributed here`);
    for (const word of [c.title, c.source, c.author.replace(/ \(.*/, ''), c.license.replace(/ \(.*/, '')]) assert.ok(thanks().includes(word), `ATTRIBUTION.md does not mention ${word}`);
  }
});

test('nothing lies in public/backrooms that the page does not use', () => {
  const known = new Set(['scene.json', 'ATTRIBUTION.md', 'clair-de-lune.mp3', 'tap.mp3', 'photos', ...Object.keys(scene.files)]);
  assert.deepEqual(readdirSync('public/backrooms').filter((f) => !known.has(f)), []);
  const list = JSON.parse(readFileSync('public/backrooms/photos/list.json', 'utf8'));
  assert.deepEqual(readdirSync('public/backrooms/photos').sort(), ['list.json', ...list.map((p) => p.file)].sort());
});

test('the pianist is thanked', () => {
  assert.ok(scene.credits.some((c) => /Goedhart/.test(c.author)));
  assert.match(thanks(), /Goedhart/);
});
