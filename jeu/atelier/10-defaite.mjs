// Défaite : dernier message de NOVA, avant NO SIGNAL (horaires et textes : ../public/ending.js).
// Voix : voix/nova4.mp3, resistant-a2.mp3 et resistant-b2.mp3 (ElevenLabs) si elles existent, sinon la voix de Windows.
// Lancer : node 10-defaite.mjs   (après 1 et 2)
import { buf, dur, add, env, fade, fx, filt, norm, reverb, level, save, SR } from './dsp.mjs';
import { media, big, hit, osc, saw, reverse, speak, nova, E, finale } from './briques.mjs';

const D = E.lose, L = D.off + .1, bed = buf(L), talk = buf(L), fxs = buf(L), out = buf(L);
const glitches = [1, 2, 3].map(i => media(`sfx/glitch${i}.ogg`)), heart = norm(fade(media('sfx/coeur.ogg'), .004, .1), -2);

/* ambiance : basse grinçante qui monte, cœur */
for (const [f, p] of [[41, -.5], [41.5, .5], [61.5, 0], [87, .3]]) add(bed, env(filt(osc(L - D.eye, t => f * (1 + .25 * t / L), saw), 'lp', t => 150 + 5 * t), (t, d) => Math.min(1, t / 3) * Math.min(1, (d - t) * 4)), D.eye, .17, p);
for (let t = D.eye + 1; t < D.off - 1.2; t += t < D.wipe ? 1.5 : 1.1) add(bed, heart, t, .3);

/* voix : chaque phrase finit avant la suivante, l'ambiance baisse pendant ce temps */
const lines = D.lines.filter(l => l.who === 'N'), [parts] = speak('nova4.mp3', lines.map(l => l.text)), spoken = [];
lines.forEach((l, i) => {
  let v = parts[i]; const tempo = dur(v) / (l.len - .4);
  if (tempo > 1) { v = fx(v, `rubberband=tempo=${tempo.toFixed(3)}:pitchq=quality`); console.log(`   accélérée × ${tempo.toFixed(2)} : ${l.text}`); }
  add(talk, nova(v), l.at + .05, 1); spoken.push([l.at, l.at + dur(v) + .1]);
});
for (const l of finale('lose')) { add(talk, l.voice, l.at + .05, .95, l.who === 'A' ? -.2 : .2); spoken.push([l.at, l.at + dur(l.voice) + .1]); }
{ let g = 1; for (let i = 0; i < bed[0].length; i++) { const t = i / SR, on = spoken.some(([a, z]) => t > a - .1 && t < z); g += ((on ? .5 : 1) - g) * .0003; bed[0][i] *= g; bed[1][i] *= g; } }

/* bruitages : changements d'image, barreaux, suppression */
const swell = fade(reverse(reverb(hit(60, .6), { decay: 1.2, wet: .8 })), .2, .02);
for (const t of [D.eye, D.free, D.wipe, D.close]) { add(fxs, big, t, .85); add(fxs, swell, Math.max(0, t - dur(swell)), .5); }
add(fxs, glitches[1], D.jail - .1, .7); add(fxs, glitches[0], D.free - .1, .6); add(fxs, glitches[2], D.wipe, .6);
for (const [t, g] of [[.25, 1], [.5, .7]]) for (const f of [310, 467, 733, 1180]) add(fxs, env(osc(1.6, f), x => Math.exp(-x * 4.5) * Math.min(1, x * 400)), D.jail + t, .13 * g); // barreaux en métal
D.gone.forEach(([, at], i) => {
  const kept = i === D.gone.length - 1, s = kept ? .9 : 1.8;
  for (let t = 0; t < s; t += .12) add(fxs, fade(osc(.05, 500 + 420 * t), .003, .02), at + t, .16);
  if (kept) [880, 1320].forEach((f, k) => add(fxs, env(osc(.5, f), x => Math.exp(-x * 8) * Math.min(1, x * 400)), at + s + k * .13, .4)); // petit « ding » moqueur
  else { add(fxs, glitches[i % 3], at + s, .55); add(fxs, env(osc(.7, t => 700 * Math.exp(-t * 5) + 45, saw), x => Math.exp(-x * 5)), at + s, .22); }
});
// l'œil se ferme, tout s'arrête net
add(fxs, env(filt(osc(1.6, t => 420 * Math.exp(-t * 2) + 35, saw), 'lp', 900), (t, d) => Math.min(1, t * 6) * Math.min(1, (d - t) * 12)), D.off - 1.7, .55);

add(out, bed, 0, .8); add(out, talk, 0, 1.1); add(out, fxs, 0, .6);
save(level(fade(out, .01, .04), -18), 'defaite.mp3', '128k');
