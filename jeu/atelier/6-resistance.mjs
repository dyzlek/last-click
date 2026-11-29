// Son de la scène de la Résistance (horaires : ../public/resistance.js, voix : briques.mjs).
// Lancer : node 6-resistance.mjs   (après 1 et 2)
import { rnd, n, buf, dur, gen, noise, add, env, fade, filt, norm, level, reverb, save, SR } from './dsp.mjs';
import { R, media, osc, saw, hit, big, reverse, resistance, countdown, PRE } from './briques.mjs';

const beep = (f, s = .07) => fade(osc(s, f), .003, .01);
const glitches = [1, 2, 3].map(i => media(`sfx/glitch${i}.ogg`));
const L = R.end + .2, bed = buf(L), talk = buf(L), fxs = buf(L), dark = buf(L);

/* NOVA possède encore l'ordinateur, puis le signal pirate arrive */
add(fxs, big, 0, .9); add(fxs, glitches[2], 0, .6);
add(bed, env(filt(osc(R.signal + .6, 46, saw), 'lp', 190), (t, d) => Math.min(1, t * 2) * Math.min(1, (d - t) * 2)), 0, .5);
for (const t of [R.signal - .9, R.signal - .4]) add(fxs, glitches[0], t, .35);
const hiss = (s, g) => fade(env(filt(filt(noise(s), 'hp', 500), 'lp', 5200), t => g * (.75 + .25 * Math.sin(t * 5))), .03, .15);
const tune = R.hack - R.signal; // on cherche la fréquence
add(fxs, hiss(tune + .3, .4), R.signal, 1);
add(fxs, fade(osc(tune, t => 900 + 700 * Math.sin(t * 2.6) + 250 * Math.sin(t * 9)), .1, .2), R.signal, .12);
for (const t of [.5, .62, .74, 1.15, 1.45, 1.57]) add(fxs, beep(1180, .06), R.signal + t, .3);
add(fxs, big, R.hack, .7); add(fxs, glitches[1], R.hack - .1, .5);

/* rythme tendu : 96 battements par minute, plus fort pour les niveaux ; NOVA le coupe net */
const beat = 60 / 96, kick = hit(58, .32), tick = env(filt(noise(.05), 'hp', 5200), t => Math.exp(-t * 90)), from = R.hack + .6, levels = R.lines.find(l => l.text.startsWith('Level one')).at;
for (let i = 0, t = from; t < R.nova - .05; i++, t = from + i * beat / 2) {
  const strong = t > levels;
  if (i % 4 === 0 || (strong && i % 8 === 7)) add(bed, kick, t, .8);
  add(bed, tick, t, i % 2 ? .22 : .1, i % 2 ? .4 : -.4);
  const note = [55, 55, 65.4, 55, 82.4, 55, 73.4, 49][i % 8]; // basse électronique
  add(bed, fade(filt(osc(beat / 2 * .8, note * (strong ? 2 : 1), saw), 'lp', x => (strong ? 900 : 480) * Math.exp(-x * 7) + 130), .004, .04), t, .34);
}
const pad = R.nova - R.hack;
for (const [f, p] of [[110, -.5], [110.6, .5], [164.8, .2], [130.8, -.2]]) add(bed, fade(filt(osc(pad, f, saw), 'lp', t => 260 + 420 * t / pad), 2, .01), R.hack, .06, p);
add(bed, hiss(pad, .035), R.hack);

/* dialogues : bip de radio, souffle du micro ouvert, voix, clic de fin. La musique baisse pendant qu'ils parlent. */
const spoken = [];
for (const l of resistance()) {
  const s = dur(l.voice), at = l.at + .05;
  add(fxs, beep(l.who === 'A' ? 1500 : 1180, .05), l.at - .08, .2);
  add(talk, hiss(s + .1, .07), at); add(talk, l.voice, at, 1, l.who === 'A' ? -.18 : .18);
  add(fxs, hiss(.09, .45), at + s + .02, .5); spoken.push([at, at + s]);
  console.log(`  ${l.who} ${at.toFixed(2).padStart(5)} → ${(at + s).toFixed(2).padStart(5)} s (phrase suivante ${(l.at + l.len).toFixed(2)})  ${l.text}`);
}
{ let g = 1; for (let i = 0; i < bed[0].length; i++) { const t = i / SR, on = spoken.some(([a, z]) => t > a - .08 && t < z); g += ((on ? .35 : 1) - g) * (on ? .0006 : .00015); bed[0][i] *= g; bed[1][i] *= g; } }

/* NOVA coupe tout, puis la Résistance fuit */
add(fxs, big, R.nova, 1.1); add(fxs, glitches[2], R.nova, .7);
add(bed, env(filt(osc(R.found - R.nova, t => 41 + t * 1.5, saw), 'lp', 260), (t, d) => Math.min(1, t * 3) * Math.min(1, (d - t) * 8)), R.nova, .55);
add(dark, norm(media('nova-taunt1.mp3'), -2), R.nova + .6);
add(fxs, glitches[0], R.found - .12, .6);
for (let t = R.found; t < R.count - .2; t += .5) { add(fxs, fade(filt(osc(.22, 740, p => Math.sign(Math.sin(p))), 'lp', 2200), .004, .03), t, .16); add(bed, kick, t, .8); add(bed, kick, t + .25, .4); }
add(bed, hiss(R.count - R.found, .1), R.found);

/* 3, 2, 1 : c'est NOVA qui compte. Cœur qui accélère, cordes qui montent et grincent, coups de plus en plus lourds */
const say = countdown(), heart = norm(fade(media('sfx/coeur.ogg'), .004, .1), -2), N = 3 * R.step;
[3, 2, 1].forEach((k, i) => {
  const at = R.count + i * R.step;
  add(dark, say[k], at - PRE + .12, .95); add(fxs, big, at, .85 + i * .15);
  add(fxs, reverse(fade(env(filt(noise(.5), 'bp', 1800 + i * 900, 1.2), t => Math.exp(-t * 7)), .002, .02)), at - .5, .35 + i * .12);
});
for (let t = 0, gap = .78; t < N - .1; t += gap, gap *= .87) add(fxs, heart, R.count + t, .5);
for (const [f, p] of [[311, -.7], [329.6, .7], [349.2, -.3], [370, .3], [466, 0]]) add(fxs, env(filt(osc(N, t => f * (1 + .9 * (t / N) ** 2) * (1 + .012 * Math.sin(t * 37 + f)), saw), 'bp', t => 900 + 2600 * t / N, .8), (t, d) => .03 + .2 * (t / d) ** 2), R.count, .5, p);
add(fxs, env(filt(osc(N, t => 33 + 22 * t / N, saw), 'lp', 320), (t, d) => t / d), R.count, .7);
for (const c of [bed, fxs, dark]) for (const ch of c) for (let i = n(R.count + N - .16); i < n(R.count + N); i++) ch[i] *= Math.max(0, 1 - (i - n(R.count + N - .16)) / n(.03)); // silence net juste avant GO
const go = R.count + N;
add(fxs, big, go, 1.5); add(fxs, reverb(hit(44, 1.4), { decay: 3, wet: .5, dark: 250 }), go, 1.2); add(fxs, glitches[2], go, .8);
add(fxs, fade(env(filt(osc(1.3, t => 1500 * Math.exp(-t * 1.1) + 160, saw), 'bp', 1500, .7), t => Math.exp(-t * 2.4)), .002, .2), go, .4);
const goVoice = fade(gen(dur(say[0]) - PRE, (t, i) => [say[0][0][n(PRE) + i] || 0, say[0][1][n(PRE) + i] || 0]), .004, .1);
add(dark, goVoice, go + .04, 1);

const out = buf(L); add(out, bed, 0, .5); add(out, talk, 0, 1.05); add(out, fxs, 0, .55); add(out, dark, 0, .95);
save(level(fade(out, .002, .25), -17), 'resistance.mp3', '128k');
