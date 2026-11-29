// Musique des crédits : le drop tombe pile quand ils commencent (horaires : ../public/ending.js).
// Source : sources/color-your-night.mp3 (« Color Your Night », Persona 3 Reload, © ATLUS). Morceau commercial :
// la source et le résultat restent sur ce PC (.gitignore), et le serveur n'envoie le résultat qu'à ce PC.
// Lancer : node 11-generique.mjs   (après 1 et 2)
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DIR, n, buf, dur, load, add, env, fade, cut, speed, filt, noise, reverb, norm, rms, level, save } from './dsp.mjs';
import { media, big, hit, osc, saw, E } from './briques.mjs';

const W = E.win, C = W.credits, DROP = 40.935; // mesuré : début de mesure et changement le plus net, 95 battements par minute
const song = load('sources/color-your-night.mp3'), gain = 10 ** ((-16 - rms(cut(song, DROP, DROP + 40))) / 20);
const zero = W.end - W.lead, at = c => zero + c; // le fichier commence avec la photo ; at(0) = début des crédits
const out = buf(at(C.over) + .2);

/* montée pendant la photo, drop, puis la musique s'arrête comme une cassette quand l'œil revient */
const play = cut(song, DROP - zero, DROP + C.stop);
add(out, env(play, t => gain * Math.min(1, .12 + .88 * (t / zero) ** 2)), 0);
const tape = speed(cut(song, DROP + C.stop, DROP + C.stop + 1), t => Math.max(.04, 1 - t / .8));
add(out, fade(cut(tape, 0, Math.min(.85, dur(tape))), 0, .12), at(C.stop), gain);
add(out, big, at(0), .5);

/* l'œil de NOVA, puis le kebab */
const eye = at(C.stop), splat = at(C.splat), L = C.splat - C.stop;
add(out, env(filt(osc(L - 1, t => 40 + 4 * t, saw), 'lp', 240), (t, d) => Math.min(1, t * 2) * Math.min(1, (d - t) * 6)), eye + .9, .4);
add(out, norm(media('nova-taunt1.mp3'), -4), eye + 1.2, .8); // « I can see you. »
add(out, env(filt(noise(.75), 'bp', t => 500 + 3000 * t, 1.2), (t, d) => (t / d) ** 2), splat - .75, .6);
add(out, hit(85, .5), splat, .9); add(out, reverb(env(filt(noise(.5), 'bp', t => 1500 * Math.exp(-t * 5) + 250, .8), t => Math.exp(-t * 9)), { decay: .6, wet: .25 }), splat, 1);

/* THE END : le drop repart, puis s'éteint */
const last = C.over - C.splat;
add(out, env(cut(song, DROP, DROP + last), (t, d) => gain * Math.min(1, t * 300) * Math.min(1, (d - t) / 5)), splat);

mkdirSync(path.join(DIR, '..', 'prive'), { recursive: true });
save(level(out, rms(out)), '../../prive/generique.mp3', '192k'); // limiteur seulement
console.log(`  départ ${W.lead} s après WIN, drop à ${zero.toFixed(2)} s du fichier (${W.end} s après WIN), fin à ${(W.lead + dur(out)).toFixed(1)} s`);
