// The music and every sound are made here in code: there are no audio files to download.
const hz = (note) => 440 * 2 ** ((note - 69) / 12), any = (list) => list[Math.random() * list.length | 0];

// A bass note and what is held above it, six seconds each. Bright on the ice, darker as you sink, bright again in the light.
const BAR = 6, F = [41, 57, 60, 64, 67], C = [36, 55, 60, 62, 64], Dm = [38, 57, 60, 64, 65], Bb = [34, 53, 57, 60, 62], Gm = [43, 53, 57, 58, 62], A = [45, 55, 57, 62, 64];
const MOODS = [[F, C, Dm, Bb], [Dm, Bb, F, C], [Dm, Gm, Bb, A]], TUNE = [69, 72, 74, 76, 79, 81, 84]; // the tune fits every chord above

export function studio(ctx, out) {
  const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const run = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };

  const master = gain(0, out), squash = ctx.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 5; squash.connect(master);
  const rate = ctx.sampleRate, hiss = ctx.createBuffer(1, rate * 2, rate), hall = ctx.createBuffer(2, rate * 2.6, rate);
  hiss.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  for (const c of [0, 1]) hall.getChannelData(c).forEach((_, i, d) => { d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.5; });
  const room = ctx.createConvolver(); room.buffer = hall; room.connect(gain(.5, squash));
  const water = filter('lowpass', 9000, .4, squash); water.connect(room); // everything heard through the sea goes through here
  const music = gain(.9, water), fx = gain(.8, squash); fx.connect(gain(.35, room));
  const echo = ctx.createDelay(1); echo.delayTime.value = .56; echo.connect(gain(.36, echo)); echo.connect(gain(.4, music));

  const swell = (g, at, sec, vol, rise, held) => { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + rise); if (held) g.gain.linearRampToValueAtTime(0, at + sec); else g.gain.exponentialRampToValueAtTime(.0001, at + sec); }; // held: a chord that lasts until the next one has come up
  const tone = (at, sec, from, to, vol, { type = 'sine', into = fx, rise = .005, held } = {}) => {
    const o = ctx.createOscillator(), g = gain(0, into); o.type = type; o.frequency.setValueAtTime(from, at); if (to !== from) o.frequency.exponentialRampToValueAtTime(to, at + sec);
    swell(g, at, sec, vol, rise, held); o.connect(g); o.start(at); o.stop(at + sec + .02);
  };
  const burst = (at, sec, type, from, to, vol, q = .8) => {
    const s = ctx.createBufferSource(), g = gain(0, fx), f = filter(type, from, q, g); s.buffer = hiss; s.loop = true;
    f.frequency.setValueAtTime(from, at); f.frequency.exponentialRampToValueAtTime(to, at + sec);
    swell(g, at, sec, vol, Math.min(.02, sec / 5)); s.connect(f); s.start(at, Math.random()); s.stop(at + sec + .02);
  };
  const pluck = (at, note, vol, into = fx) => { const f = hz(note); tone(at, 1.7, f, f, vol, { into }); tone(at, .5, f * 2, f * 2, vol * .3, { into }); tone(at, .09, f * 5.4, f * 5.4, vol * .12, { into }); };
  const bubbles = (at, n, vol = .07) => { for (let i = 0; i < n; i++) { const f = 280 + Math.random() * 520, when = at + i * .07 + Math.random() * .08; tone(when, .09, f, f * 2.1, vol * (.4 + Math.random() * .6)); } };
  const tick = (at, vol = 1) => { const f = 1500 + Math.random() * 500; burst(at, .02, 'highpass', 3000, 3000, .16 * vol); tone(at, .03, f, f, .06 * vol); };

  const effects = {
    tick,
    wave(at) { for (let i = 0; i < 14; i++) tick(at + i * .06, .8); }, // a whole row of parts turning over
    turn(at) { burst(at, .3, 'bandpass', 500, 2200, .22, 1.2); burst(at + .26, .05, 'highpass', 2500, 2500, .14); [1180, 1910, 2790].forEach((f, i) => tone(at + .26, .2 - i * .04, f, f, .05)); }, // a tin plate goes round and lands
    found(at, n) { const [a, b] = [[69, 74], [72, 76], [74, 79], [76, 81]][n - 1]; pluck(at, a, .26); pluck(at + .12, b, .26); }, // higher for every part you find
    dull(at) { tone(at, .22, 150, 90, .4); burst(at, .08, 'lowpass', 500, 200, .25); },
    thud(at) { for (const [t, v] of [[.02, .4], [.35, 1], [.71, .4]]) { tone(at + t, .3, 125, 50, .5 * v); burst(at + t, .12, 'lowpass', 900, 150, .4 * v); } }, // both latches, then the lid
    splash(at) { burst(at, .9, 'lowpass', 6000, 350, .42, .3); burst(at + .06, .5, 'bandpass', 1900, 500, .22); bubbles(at + .25, 9); },
    bite(at) { burst(at, .06, 'highpass', 1800, 1800, .3); tone(at, .14, 900, 480, .14, { type: 'triangle' }); tone(at + .35, 1.35, 170, 760, .07, { type: 'triangle', rise: .5 }); for (let i = 0, t = at + .3; i < 36; i++) { tick(t, .7); t += .066 - i * .0014; } }, // the hook, then the reel
    cut(at) { burst(at, .03, 'highpass', 4500, 4500, .4); burst(at + .07, .04, 'highpass', 3500, 3500, .4); tone(at + .08, .9, 330, 110, .24, { type: 'triangle' }); burst(at + .25, 1.8, 'lowpass', 900, 90, .3); bubbles(at + .5, 12); }, // two blades, the line, and the bait going down
    rise(at) { burst(at + .5, 2.4, 'bandpass', 250, 2600, .9, .7); bubbles(at + .6, 18); },
    free(at, last) { (last ? [65, 69, 72, 76, 81, 84] : [69, 72, 76, 81]).forEach((n, i) => pluck(at + i * .14, n, .24)); },
  };

  // Always running, and turned up only where they belong.
  const loop = (to) => { const s = ctx.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(to); s.start(); };
  const windVol = gain(0, squash), windTone = filter('bandpass', 380, .7, windVol); loop(windTone);
  const seaVol = gain(0, squash); loop(filter('lowpass', 170, .5, seaVol));
  const ringVol = gain(0, water), trill = gain(.5, ringVol); run('sine', 22, gain(.5, trill.gain)); run('triangle', 988, gain(.5, trill)); run('triangle', 1245, gain(.4, trill));
  const voiceVol = gain(0, water), mouth = [[620, 7], [1250, 9]].map(([f, q]) => filter('bandpass', f, q, voiceVol)), throat = run('sawtooth', 130, mouth[0]); throat.connect(mouth[1]);

  const held = new Map(), aim = (param, v, sec) => { if (Math.abs((held.get(param) ?? 1e9) - v) < Math.abs(v) * .02 + 1e-5) return; held.set(param, v); param.setTargetAtTime(v, ctx.currentTime, sec); };
  let next = 0, bar = 0, step = 3;
  return {
    effects, master,
    // ice: above the water. deep: 0 at the surface, 1 at the last bait. ring and voice: how loud those two baits are being.
    tick({ time, ice, deep, light, ring, voice }) {
      aim(water.frequency, ice ? 9000 : 3200 - 1900 * deep, .4);
      aim(windVol.gain, ice ? .1 + .05 * Math.sin(time * .6) * Math.sin(time * .23) : 0, .5); aim(windTone.frequency, 380 + 140 * Math.sin(time * .37), .5);
      aim(seaVol.gain, ice ? 0 : .3 + .2 * deep, .6);
      aim(ringVol.gain, ring * .14, .015); aim(voiceVol.gain, voice * .32, .04);
      if (voice) { aim(throat.frequency, 118 + 60 * voice + 14 * Math.sin(time * 5.3), .05); mouth.forEach((m, i) => aim(m.frequency, i ? 1300 + 420 * Math.sin(time * 6.1) : 600 + 190 * Math.sin(time * 8.7), .05)); }

      if (next > ctx.currentTime + .3) return;
      const at = next = Math.max(next, ctx.currentTime + .05), [bass, ...notes] = MOODS[ice || light ? 0 : deep < .45 ? 1 : 2][bar++ % 4]; next += BAR;
      tone(at, BAR + 1.5, hz(bass), hz(bass), .11, { into: music, rise: 1.2, held: true }); tone(at, BAR + 1.5, hz(bass + 12), hz(bass + 12), .035, { type: 'triangle', into: music, rise: 1.2, held: true });
      for (const n of notes) for (const off of [.9975, 1.0025]) tone(at, BAR + 3, hz(n) * off, hz(n) * off, .02, { type: 'triangle', into: music, rise: 2.4, held: true });
      for (let i = 0; i < 8; i++) if (Math.random() < .5) { // the tune wanders one or two notes at a time
        step = Math.max(0, Math.min(TUNE.length - 1, step + any([-2, -1, -1, 1, 1, 2])));
        const pan = ctx.createStereoPanner(); pan.pan.value = Math.random() - .5; pan.connect(music); pan.connect(echo); pluck(at + i * BAR / 8 + Math.random() * .03, TUNE[step], .07 + Math.random() * .04, pan);
      }
      if (!ice) bubbles(at + Math.random() * 4, 3 + Math.random() * 4 | 0, .025);
    },
  };
}

let ctx, s, rest, on = false;
const settle = () => { // turned down at once, stopped only after a minute: some speakers take 8 seconds to start again
  const up = on && !document.hidden, { gain } = s.master; clearTimeout(rest);
  gain.cancelScheduledValues(ctx.currentTime); gain.setTargetAtTime(up ? .9 : 0, ctx.currentTime, up ? .3 : .08);
  if (up) ctx.resume(); else rest = setTimeout(() => ctx.suspend(), 6e4);
};
export const sound = {
  toggle() { // off until you ask for it, and browsers would not allow anything else
    if (!s) { ctx = new AudioContext(); s = studio(ctx, ctx.destination); document.addEventListener('visibilitychange', settle); }
    on = !on; settle(); return on;
  },
  play(name, n) { if (on) s.effects[name](ctx.currentTime + .01, n); },
  tick(now) { if (on) s.tick(now); },
};
