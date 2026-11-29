// Victoire : NOVA s'éteint (début de nova-goodbye.mp3), puis la fête de la Résistance (horaires et textes : ../public/ending.js).
// Musique : sources/inspiring-teaser.mp3, « Inspiring Teaser » de Rafael Krux, CC BY 4.0 (voir ../CREDITS.txt). MODIFIÉE : coupée, volume changé, mélangée.
// Voix : voix/resistant-a2.mp3 et resistant-b2.mp3 (ElevenLabs) si elles existent, sinon la voix de Windows.
// Lancer : node 9-victoire.mjs   (après 2)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR, n, buf, dur, load, add, env, fade, cut, speed, filt, noise, reverb, norm, rms, level, save, SR } from './dsp.mjs';
import { media, big, hit, osc, E, finale } from './briques.mjs';

const W = E.win, START = W.party; // la musique démarre avec la fête
const FROM = 40.8; // dans le morceau : il repart d'un coup après un quasi-silence (100 battements par minute) ; sa fin est calme (66 s après WIN)

const track = load('sources/inspiring-teaser.mp3');
// attaque exacte : la plus forte montée entre deux tranches de 5 ms
const step = n(.005), power = k => { let e = 0; for (let j = k; j < k + step; j++) e += track[0][j] ** 2 + track[1][j] ** 2; return Math.sqrt(e / step); };
let i = 0, rise = 0; for (let k = n(FROM - .15); k < n(FROM + .15); k += step) { const up = power(k) - Math.max(power(k - step), power(k - 2 * step)); if (up > rise) { rise = up; i = k; } }
const music = cut(track, i / SR - .004), gain = 10 ** ((-17 - rms(cut(music, 0, 28))) / 20); console.log(`attaque à ${(i / SR).toFixed(3)} s dans le morceau, musique : ${dur(music).toFixed(1)} s`);

const L = W.end + .3, b = buf(L), bed = buf(L), talk = buf(L), fxs = buf(L);
add(bed, fade(cut(music, 0, W.photo + 1.2 - START), .003, 1.6), START, gain); // elle laisse la place à la musique des crédits

/* voix : la musique baisse pendant qu'ils parlent */
const spoken = [];
const mouths = {}; // ouverture des bouches : volume de chaque voix, 30 valeurs par seconde (0 à z)
for (const l of finale('win')) {
  const v = l.voice, w = n(1 / 30), lead = n(.05), raw = []; // la voix commence .05 s après le texte
  for (let k = -lead; k < v[0].length; k += w) { let e = 0; for (let j = Math.max(0, k); j < Math.min(v[0].length, k + w); j++) e += v[0][j] ** 2; raw.push(Math.sqrt(e / w)); }
  const top = [...raw].sort((x, y) => y - x)[Math.floor(raw.length * .08)] || 1;
  mouths[l.at] = raw.map((x, k) => Math.round(35 * Math.min(1, ((raw[k - 1] || 0) + 2 * x + (raw[k + 1] || 0)) / 4 / top) ** .8).toString(36)).join('') + '0';
  add(talk, l.voice, l.at + .05, 1, l.who === 'A' ? -.2 : .2); spoken.push([l.at, l.at + .05 + dur(l.voice)]);
}
writeFileSync(path.join(DIR, '../public/voices.js'), `// Fabriqué par atelier/9-victoire.mjs : ouverture des bouches pendant la fête (heure de la phrase → 30 valeurs par seconde, de 0 à z)\nconst VOICES = ${JSON.stringify(mouths, null, 1)};\n`);
{ let g = 1; for (let k = 0; k < bed[0].length; k++) { const t = k / SR, on = spoken.some(([x, z]) => t > x - .12 && t < z); g += ((on ? .34 : 1) - g) * (on ? .0005 : .00008); bed[0][k] *= g; bed[1][k] *= g; } }

/* bruitages */
const yes = norm(fade(load('sources/applaudissements.ogg', { ss: 6.15, t: 1.75 }), .12, .3), -3), clap = norm(load('sources/applaudissements.ogg', { t: 5.9 }), -3);
const cheer = s => { // acclamations, 6 secondes au plus
  const c = buf(s + 1); [.9, .95, 1, 1.04, 1.09, 1.14].forEach((v, k) => add(c, speed(clap, v), .15 + k * .11, .3, (k % 2 ? 1 : -1) * (.2 + k * .1)));
  [.88, 1, 1.07, 1.15].forEach((v, k) => add(c, speed(yes, v), k * .09, .35, k * .5 - .75));
  return fade(reverb(cut(c, 0, s), { decay: .9, wet: .2 }), .1, s * .4);
};
const whoosh = s => env(filt(noise(s), 'bp', t => 500 + 2600 * Math.sin(Math.PI * t / s), 1.2), (t, d) => Math.sin(Math.PI * t / d) ** 2);
const wood = (() => { const c = buf(1); add(c, hit(95, .5), 0, 1); for (const t of [0, .05, .11, .19, .3]) add(c, env(filt(noise(.12), 'bp', 700 + 2500 * t, 2), x => Math.exp(-x * 45)), t, 1.2 - t * 2, t * 4 - .5); return reverb(c, { decay: .8, wet: .25 }); })();
const pop = f => fade(osc(.14, t => f * (1 + 3 * t)), .003, .09);
const munch = () => { const c = buf(.5); for (const t of [0, .07, .16, .25]) add(c, env(filt(noise(.07), 'bp', 900 + 700 * t, 1.5), x => Math.exp(-x * 40)), t, 1); return c; };
const click = (s, f) => env(filt(noise(s), 'hp', f), x => Math.exp(-x * 75));

add(fxs, big, START, .55); add(fxs, cheer(6), START + .3, .55);
add(fxs, pop(500), W.hat + .6, .4);
for (let t = W.cook + .1; t < W.cooked - .5; t += 1.21) if (t < W.ten - .3 || t > W.ten + 2.6) { // couteau, puis la tranche tombe dans le pain
  add(fxs, env(filt(noise(.34), 'hp', 3800), (x, d) => Math.sin(Math.PI * x / d) ** 2), t, .13, -.5); add(fxs, pop(240), t + .95, .16, -.2);
}
add(fxs, pop(700), W.glasses + .7, .4);
for (const [from, to] of [[W.flip, W.flipEnd], [W.double, W.doubleEnd]]) { // roulement de tambour, puis envol
  for (let t = from - 1.3; t < from - .1; t += .055) add(fxs, env(filt(noise(.05), 'bp', 1700, .8), x => Math.exp(-x * 60)), t, .14 + .3 * (t - from + 1.3), .3);
  add(fxs, whoosh(to - from), from, .8, .5);
}
add(fxs, hit(80, .4), W.flipEnd, .9, .4); add(fxs, cheer(4.5), W.flipEnd + .1, .5);
add(fxs, wood, W.doubleEnd, 1.1, .4); add(fxs, pop(300), W.out, .5, .4); add(fxs, hit(90, .3), W.out + .7, .5, .4);
W.fill.forEach((t, k) => add(fxs, pop(420 + k * 110), t + .65, .5));
add(fxs, env(filt(noise(W.sauceEnd - W.sauce), 'bp', t => 650 + 250 * Math.sin(t * 24), 2.5), (t, d) => Math.min(1, t * 8) * Math.min(1, (d - t) * 6) * (.6 + .4 * Math.sin(t * 24))), W.sauce, .6);
add(fxs, whoosh(W.caught - W.throw), W.throw, .9); add(fxs, hit(150, .18), W.caught, .7, .4); add(fxs, cheer(4), W.caught + .1, .4);
for (const t of W.bites) add(fxs, munch(), t - .1, .5, .4);
add(fxs, click(.05, 2500), W.photo, .8); add(fxs, click(.06, 1800), W.photo + .11, .7); add(fxs, cheer(6), W.photo + .3, .6); // appareil photo

add(b, fade(cut(media('nova-goodbye.mp3'), 0, START), 0, .15), 0, 1);
add(b, bed, 0, 1); add(b, talk, 0, 1.05); add(b, fxs, 0, .62);
save(level(fade(b, 0, .4), rms(b)), 'victoire.mp3', '192k'); // limiteur seulement : le volume est déjà réglé
