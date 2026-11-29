// Bruitages de réussite et sons des scènes de NOVA (horaires et textes : ../public/interludes.js).
// Lancer : node 8-scenes.mjs   (après 1 et 2)
import { createRequire } from 'node:module';
import { rnd, n, buf, dur, load, fx, gen, noise, add, env, fade, cut, drive, speed, filt, reverb, norm, level, save, SR } from './dsp.mjs';
import { media, osc, saw, hit, big, reverse, speak, nova } from './briques.mjs';
const I = createRequire(import.meta.url)('../public/interludes.js');

const lock = norm(fade(load('sources/serrure.wav', { ss: .315, t: .5 }), .002, .25), -2);
const glitches = [1, 2, 3].map(i => media(`sfx/glitch${i}.ogg`));
const heart = norm(fade(media('sfx/coeur.ogg'), .004, .1), -2);
const tick = fade(norm(load('sources/ticking.ogg', { ss: .6, t: .12, af: 'highpass=f=900' }), -3), .001, .05);
const bell = (f, s = 1.4, g = 1) => { const b = buf(s); for (const [k, v, d] of [[1, 1, 3.4], [2.01, .4, 5], [3.02, .22, 8], [5.4, .1, 14]]) add(b, env(osc(s, f * k), t => v * Math.exp(-t * d) * Math.min(1, t * 600)), 0, .3 * g); return b; };
const brass = (f, s, power = 1) => { // cuivres de synthèse : désaccordés, le son s'ouvre puis se referme
  const b = buf(s); for (const [d, p] of [[-.006, -.6], [-.002, .3], [.003, -.2], [.007, .6]]) add(b, osc(s, t => f * (1 + d) * (1 - .02 * Math.exp(-t * 28)), saw), 0, .2, p);
  return env(filt(b, 'lp', t => 300 + 3600 * power * Math.min(1, t * 12) * Math.exp(-t * 1.5)), (t, d) => Math.min(1, t * 45) * Math.min(1, (d - t) * 5));
};
const sparkle = (s, base) => { const b = buf(s + 1.2); for (let t = 0; t < s; t += .035 + rnd() * .05) add(b, bell(base * [1, 1.25, 1.5, 2, 2.5, 3][Math.floor(rnd() * 6)], .9, .5), t, .28 * (1 - t / s), rnd() * 1.6 - .8); return b; };

/* ───── bonne réponse (une question du niveau 2) : verrou, deux notes franches, éclats ───── */
{
  const b = buf(2.4); add(b, lock, 0, .8); add(b, hit(90, .4), .06, .7);
  [[392, .06], [587.3, .2]].forEach(([f, t]) => { add(b, brass(f, .42, .9), t, .5); add(b, brass(f / 2, .42, .6), t, .4); add(b, bell(f * 2), t, .7); });
  add(b, sparkle(.5, 1174.7), .3, .8);
  save(level(reverb(b, { decay: 1.3, wet: .24 }), -17.5), 'sfx/bon.ogg');
}

/* ───── niveau réussi : montée, gros accord, cloches, vraies acclamations ; un ton plus haut à chaque niveau ───── */
function success(level_) {
  const k = 2 ** ((level_ - 1) / 6), b = buf(5.5), at = .5;
  add(b, lock, 0, 1); add(b, speed(lock, .6), .16, .9);
  add(b, env(filt(noise(at), 'bp', t => 500 * 14 ** (t / at), 1.2), t => (t / at) ** 2), 0, .6);
  [261.6, 329.6, 392].forEach((f, i) => add(b, brass(f * k, .2, .7), .12 + i * .12, .5)); // trois notes qui montent
  add(b, big, at, 1); add(b, hit(55, 1.2), at, .9);
  for (const [f, g] of [[65.4, .9], [130.8, .9], [196, .7], [261.6, .8], [329.6, .7], [392, .7], [523.3, .6]]) add(b, brass(f * k, 2.9, 1.2), at, g * .6);
  [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => add(b, bell(f * k, 2), at + .12 + i * .1, .8, (i % 2 ? .4 : -.4)));
  add(b, sparkle(1.9, 1046.5 * k), at + .3, 1);
  const yes = norm(fade(load('sources/applaudissements.ogg', { ss: 6.15, t: 1.75 }), .12, .3), -3), claps = norm(load('sources/applaudissements.ogg', { t: 3.4 }), -3), crowd = buf(4.6);
  [.9, 1, 1.07, 1.14].forEach((v, i) => add(crowd, speed(yes, v), i * .08, .4, i * .5 - .75));
  [.92, 1, 1.06, 1.12, .97, 1.09].forEach((v, i) => add(crowd, speed(claps, v), .15 + i * .09, .28, (i % 2 ? 1 : -1) * (.25 + i * .1)));
  add(b, reverb(crowd, { decay: .9, wet: .2 }), at + .25, .55);
  return reverb(b, { decay: 2, wet: .25 });
}
// NOVA attrape le son et l'arrête, comme une cassette qui ralentit
const CATCH = I.win - .75;
const opening = level_ => { const s = norm(success(level_), -2), b = buf(I.win + 1.6);
  const slow = speed(cut(s, CATCH), t => Math.max(.04, 1 - t / .72));
  add(b, cut(s, 0, CATCH), 0); add(b, fade(cut(slow, 0, Math.min(dur(slow), .85)), 0, .1), CATCH);
  add(b, big, I.win, 1); add(b, glitches[level_ % 3], I.win - .05, .6); add(b, glitches[0], CATCH + .2, .25);
  add(b, env(osc(1.1, t => 900 * Math.exp(-t * 3.2) + 40), t => Math.exp(-t * 3)), I.win, .22); // le chrono se fige
  return b; };

/* ───── voix de NOVA : voix/nova3.mp3 (ElevenLabs) si elle existe, sinon la voix de Windows avec l'effet NOVA ───── */
const text = []; // toutes les phrases, dans l'ordre de VOIX A FAIRE.txt
for (const k of [1, 2, 3, 4]) { const s = I.all[k]; text.push(...s.lines.map(l => l[1])); if (s.replies) text.push(s.replies.yes, s.replies.no, s.replies.none); }
const [parts] = speak('nova3.mp3', text), voice = new Map(text.map((t, i) => [t, nova(parts[i])]));

const TAIL = 2; // écho ajouté par l'effet de NOVA après chaque phrase
const thud = (() => { const b = buf(1); add(b, hit(75, .6), 0, 1); add(b, env(filt(noise(.2), 'lp', 900), t => Math.exp(-t * 20)), 0, .7); return reverb(b, { decay: 1.3, wet: .35, dark: 300 }); })();
const whoosh = (s, up = true) => env(filt(noise(s), 'bp', t => (up ? 300 * 12 ** (t / s) : 3600 * 12 ** (-t / s)), 1.2), (t, d) => Math.sin(Math.PI * t / d) ** 2);
const drone = (s, f, rise = 0) => { const b = buf(s); for (const [k, p] of [[1, -.5], [1.011, .5], [1.5, 0], [2.02, .2]]) add(b, env(filt(osc(s, t => f * k * 2 ** (rise * t / s), saw), 'lp', t => 160 + 260 * t / s), (t, d) => Math.min(1, t / 2) * Math.min(1, (d - t) / .6)), 0, .16, p); return b; };

for (const k of [1, 2, 3, 4]) {
  const s = I.all[k], b = buf(s.end + .1), v = buf(s.end + .1), open = opening(k);
  const body = s.end - I.win;
  add(b, drone(body, [41, 43.65, 38.9, 36.7][k - 1], k === 4 ? .5 : .15), I.win, .8);
  const room = media('sfx/ambiance.ogg'), most = dur(room) - 2; // plus courte que la scène 2 : on la remet, en fondu
  for (let t = 0; t < body - 1; t += most - 1) add(b, fade(cut(room, 2, 2 + Math.min(most, body - t)), 1, t + most < body ? 1 : .6), I.win + t, .9);
  s.lines.forEach(([t, l], i) => {
    const next = s.lines[i + 1]?.[0] ?? (s.reply || s.end - .6), d = dur(voice.get(l));
    add(v, voice.get(l), t - .03); add(b, glitches[i % 3], t - .22, .13, i % 2 ? .5 : -.5);
    console.log(`  scène ${k}  ${t.toFixed(1).padStart(4)} → ${(t + d - TAIL).toFixed(1).padStart(4)} s${t + d - TAIL > next - .1 ? '  !! TROP LONG' : ''}  ${l}`);
  });
  if (k === 1) s.jumps.forEach(([t, who], i) => { // l'œil file d'un écran à l'autre : gauche, droite, puis partout
    const p = [0, -.8, 0, .8, 0][i]; add(b, whoosh(.55), t - .5, .9, p); add(b, thud, t, .75, p);
    if (who === 'all') { add(b, big, t, 1.2); add(b, glitches[2], t, .5); for (let j = 0; j < 5; j++) add(b, thud, t + .12 * j, .4, j * .4 - .8); }
  });
  if (k === 2) {
    const [a, z] = s.vote; let i = 0;
    for (let t = a + 1; t < z - .1; t += z - t < 4.2 ? .5 : 1) add(b, i++ % 2 ? speed(tick, .82) : tick, t, .55, i % 2 ? .3 : -.3);
    for (let t = a, gap = 1.05; t < z; t += gap, gap = Math.max(.55, gap * .98)) add(b, heart, t, .4);
    add(b, big, z, .9);
    for (let t = s.reply + 1.2; t < s.end - 3; t += .84) { add(b, heart, t, .75); add(b, fade(osc(.07, 960), .004, .02), t, .1); } // moniteur cardiaque
  }
  if (k === 3) {
    Object.values(s.words).forEach(([t], i) => { add(b, whoosh(.4), t - .4, .5); add(b, big, t, .85, [-.6, 0, .6][i]); });
    const loud = s.lines[3][0]; for (let t = loud + 1.6, j = 0; t < s.flip - .9; t += .55, j++) add(b, thud, t, .3 + j * .06); // la classe répète, la tension monte
    add(b, env(filt(filt(noise(1.3), 'hp', 500), 'lp', 5200), (t, d) => Math.min(1, t * 2) * Math.min(1, (d - t) * 6)), s.flip - 1.2, .5); // signal pirate
    for (const x of [.1, .22, .34, .7, .82]) add(b, fade(osc(.06, 1180), .003, .01), s.flip - 1.1 + x, .25);
    add(b, big, s.flip, .9); for (const f of [130.8, 196, 261.6, 329.6, 392]) add(b, brass(f, 1.7, 1.1), s.flip, .5); add(b, sparkle(.8, 1046.5), s.flip + .1, .8);
  }
  if (k === 4) {
    // boîte à musique fatiguée : elle ralentit et se désaccorde
    const tune = [659.3, 587.3, 523.3, 587.3, 659.3, 784, 659.3, 523.3, 493.9, 440]; let t = I.win + 2.2;
    for (let i = 0; t < s.crack - .6; i++) { add(b, fade(bell(tune[i % tune.length] * (1 - .0035 * i) * (1 + (rnd() - .5) * .012), 1.6), .002, .2), t, .42, rnd() * .6 - .3); t += .62 + .012 * i; }
    Object.values(s.offers).forEach(([x], i) => add(b, thud, x, .5, [-.7, 0, .7][i]));
    const glass = norm(load('sources/verre.wav', { t: 2.5 }), -2); // l'œil se fissure
    add(b, big, s.crack, 1.1); add(b, glass, s.crack, .75); add(b, speed(glass, .55), s.crack + .9, .5); add(b, glitches[2], s.crack, .7);
    add(b, env(filt(osc(2.6, t => 240 * Math.exp(-t * 1.1) + 24, saw), 'lp', 900), (x, d) => (1 - x / d)), s.crack + .7, .35);
  } else { // le chrono repart
    for (const x of [2.9, 2.2, 1.5, .8]) { add(b, tick, s.end - x, .9); } add(b, lock, s.end - .55, .6);
  }
  // la musique baisse sous la voix
  let g = 1; for (let i = 0; i < b[0].length; i++) { const t = i / SR, on = s.lines.some(([x, l]) => t > x - .1 && t < x + dur(voice.get(l)) - TAIL + .3) || (s.reply && t > s.reply && t < s.reply + 2.6); g += ((on ? .5 : 1) - g) * (on ? .0006 : .0002); b[0][i] *= g; b[1][i] *= g; }
  const out = buf(s.end + .1); add(out, b, 0, .5); add(out, open, 0, .85); add(out, v, 0, 1.05);
  save(level(fade(out, .002, .5), -17), `scene${k}.mp3`, '128k');
}
for (const r of ['yes', 'no', 'none']) save(level(voice.get(I.all[2].replies[r]), -16.5), `scene2-${r}.mp3`, '128k');
