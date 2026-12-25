import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORDS, start, next } from './rig.js';

const { en, hi } = WORDS, SCAMS = en.scams;

SCAMS.forEach((scam, i) => {
  const play = (...actions) => actions.reduce(next, start(i)), all = Object.keys(scam.signs), [one] = all, last = i === SCAMS.length - 1;
  assert.equal(play(...all).phase, 'cut', 'finding every sign lets you cut the line');
  assert.equal(play(...all.slice(1)).phase, 'look', 'one missing sign keeps you looking');
  assert.deepEqual(play(one, one).found, [one], 'the same sign counts once');
  assert.equal(play('decoy').found.length, 0, 'the decoy is not a sign');
  assert.equal(play('cut').phase, 'look', 'you cannot cut early');
  assert.equal(play('down').scam, i, 'you cannot go on before you are free');
  assert.equal(play('bait').phase, 'hooked');
  assert.deepEqual(play(one, 'bait', 'retry'), { scam: i, phase: 'look', found: [one] }, 'a retry keeps what you found, at the same bait');
  assert.equal(play(...all, 'bait').phase, 'cut', 'once every sign is found you no longer bite');
  assert.deepEqual(play(...all, 'cut', 'down'), last ? { scam: i, phase: 'free', found: all } : start(i + 1), 'the line goes on until the last bait');
  assert.deepEqual(play(...all, 'cut', 'again'), start());
});

// Nothing may be said in one language only.
const shape = (v, k) => Array.isArray(v) ? k === 'words' || k === 'rows' ? 'layout' : v.map((x) => shape(x)) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((n) => [n, shape(v[n], n)])) : typeof v;
assert.deepEqual(shape(hi.scams), shape(en.scams), 'both languages have the same scams, signs and advice');
assert.deepEqual(Object.keys(hi.ui), Object.keys(en.ui));
const placed = (l) => l.scams.map((s) => s.rows.map(([id]) => id).sort());
assert.deepEqual(placed(hi), placed(en), 'every part of a message has its place in both layouts');
const page = [...readFileSync(new URL('index.html', import.meta.url), 'utf8').matchAll(/data-w="(\w+)"/g)].map((m) => m[1]);
assert.deepEqual(page.sort(), Object.keys(hi.page).sort(), 'every plain text of the page is in Hindi too');
console.log('rig rules ok, both languages complete');
