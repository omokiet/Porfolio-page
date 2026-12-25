import assert from 'node:assert/strict';
import test from 'node:test';
import { FONT, STAMP } from '../../src/backrooms/surfaces.ts';
import { HOME_TITLE } from '../../src/backrooms/text.ts';

test('the camcorder can write the title of the rented room', () => {
  assert.equal(HOME_TITLE, 'My first ever home');
  for (const ch of HOME_TITLE.replaceAll(' ', '')) assert.ok(FONT[ch]?.length === 5 && FONT[ch].some(Boolean), `no letter ${ch}`);
  assert.ok(HOME_TITLE.length * 12 + 3 <= STAMP.width, 'it fits in one line');
  assert.ok(3 * 20 + 3 <= STAMP.height, 'above the date and the time');
});
