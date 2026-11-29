// Victoire : NOVA s'éteint (début de nova-goodbye.mp3), puis la musique et les acclamations.
// Musique : sources/inspiring-teaser.mp3, « Inspiring Teaser » de Rafael Krux, CC BY 4.0 (voir ../CREDITS.txt). MODIFIÉE : coupée, volume changé, mélangée.
// Lancer : node 9-victoire.mjs   (après 2)
import { n, buf, dur, load, add, env, fade, cut, speed, reverb, norm, rms, level, save, SR } from './dsp.mjs';
import { media, big } from './briques.mjs';

const START = 6.1;   // seconde où la musique démarre, juste après l'extinction de NOVA
const FROM = 40.8;   // dans le morceau : il repart d'un coup après un quasi-silence (100 battements par minute)
const LOUD = 28.8;   // ensuite elle baisse, au début d'une partie (toutes les 9,6 s), pour pouvoir parler
const CALM = 60;     // fin douce du morceau, déjà calme

const track = load('sources/inspiring-teaser.mp3');
// attaque exacte : la plus forte montée entre deux tranches de 5 ms
const step = n(.005), power = k => { let e = 0; for (let j = k; j < k + step; j++) e += track[0][j] ** 2 + track[1][j] ** 2; return Math.sqrt(e / step); };
let i = 0, rise = 0; for (let k = n(FROM - .15); k < n(FROM + .15); k += step) { const up = power(k) - Math.max(power(k - step), power(k - 2 * step)); if (up > rise) { rise = up; i = k; } }
const from = i / SR - .004, music = cut(track, from); console.log(`attaque à ${(i / SR).toFixed(3)} s dans le morceau`);
const gain = 10 ** ((-15.5 - rms(cut(music, 0, LOUD))) / 20);
const ramp = (t, a, z) => { const x = Math.max(0, Math.min(1, (t - a) / (z - a))); return .5 - .5 * Math.cos(Math.PI * x); };
env(music, t => gain * (1 - .78 * ramp(t, LOUD, LOUD + 4.8) + .55 * ramp(t, CALM - 1.6, CALM)));

const claps = norm(load('sources/applaudissements.ogg', { t: 5.9 }), -3), yes = norm(fade(load('sources/applaudissements.ogg', { ss: 6.15, t: 1.75 }), .12, .3), -3), crowd = buf(8.5);
[.9, .95, 1, 1.04, 1.09, 1.14, .98, 1.06].forEach((v, k) => add(crowd, speed(claps, v), .2 + k * .11, .3, (k % 2 ? 1 : -1) * (.2 + k * .1)));
[.88, 1, 1.07, 1.15].forEach((v, k) => add(crowd, speed(yes, v), k * .09, .35, k * .5 - .75));

const b = buf(START + dur(music));
add(b, fade(cut(media('nova-goodbye.mp3'), 0, START), 0, .15), 0, 1);
add(b, big, START, .45);
add(b, fade(music, .003, 1.5), START);
add(b, fade(reverb(crowd, { decay: .9, wet: .2 }), .1, 2.5), START + .3, .5);
save(level(b, rms(b)), 'victoire.mp3', '192k'); // limiteur seulement : le volume est déjà réglé
