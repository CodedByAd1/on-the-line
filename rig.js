// The rules of the game. No 3D in here, so `node rig.test.js` can check it.
import en from './en.js';
import hi from './hi.js';

export const WORDS = { en, hi };

export const start = (scam = 0) => ({ scam, phase: 'look', found: [] });

export function next(s, action) {
  const { signs } = en.scams[s.scam]; // both languages have the same parts
  if (s.phase === 'look' && action in signs && !s.found.includes(action)) {
    const found = [...s.found, action];
    return { ...s, phase: found.length === Object.keys(signs).length ? 'cut' : 'look', found };
  }
  if (s.phase === 'look' && action === 'bait') return { ...s, phase: 'hooked' };
  if (s.phase === 'hooked' && action === 'retry') return { ...s, phase: 'look' };
  if (s.phase === 'cut' && action === 'cut') return { ...s, phase: 'free' };
  if (s.phase === 'free' && action === 'down' && s.scam + 1 < en.scams.length) return start(s.scam + 1);
  if (s.phase === 'free' && action === 'again') return start();
  return s;
}
