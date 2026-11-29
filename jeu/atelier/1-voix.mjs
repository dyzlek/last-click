// Découpe des voix ElevenLabs (dossier voix/) et traitement : messagerie téléphonique, voix d'IA de NOVA.
// Lancer : node 1-voix.mjs
import { mkdirSync } from 'node:fs';
import { load, cut, fade, level, save, buf, add, fx, filt, reverb, env, gen, noise, dur, TAU, speed, drive, rnd } from './dsp.mjs';
import { nova } from './briques.mjs';
import path from 'node:path';
import { DIR } from './dsp.mjs';

const OUT = path.join(DIR, 'morceaux'); mkdirSync(OUT, { recursive: true });
const src = {};
const part = (f, a, z) => fade(cut(src[f] ||= load(`voix/${f}.mp3`), Math.max(0, a - .05), z + .12), .02, .06);

/* ───── les news : phrase par phrase, niveaux égaux ───── */
const CUTS = {
  P: ['presentateur', [[0, 1.06], [1.31, 3.80], [4.15, 5.43], [5.83, 7.11], [7.37, 9.21], [9.54, 10.79], [11.19, 12.45], [12.73, 14.07], [14.48, 15.06], [15.47, 17.47], [17.83, 20.42], [20.79, 21.67], [22.00, 22.85], [23.34, 23.64], [24.04, 24.64], [25.02, 25.95]]],
  R: ['reporter', [[0, 1.16], [1.57, 3.05], [3.49, 4.51], [4.88, 6.10], [6.56, 7.55], [8.15, 10.07], [10.56, 12.52], [13.06, 13.89], [14.26, 16.15]]],
};
const CLEAN = 'highpass=f=75,acompressor=threshold=-20dB:ratio=3:attack=6:release=120:makeup=1.5';
for (const [k, [f, list]] of Object.entries(CUTS)) list.forEach(([a, z], i) => save(level(fx(part(f, a, z), CLEAN), -17), path.join(OUT, `${k}${i + 1}.wav`)));

/* ───── messagerie : bip, voix dans un téléphone, léger souffle, clic de fin ───── */
function voicemail(b, name) {
  const phone = level(fx(b, 'highpass=f=260,highpass=f=220,lowpass=f=4300,acompressor=threshold=-22dB:ratio=4:attack=4:release=90:makeup=2'), -17);
  const out = buf(dur(phone) + 1.55), beep = fade(gen(.38, t => .16 * Math.sin(TAU * 1000 * t) + .02 * Math.sin(TAU * 2000 * t)), .008, .012);
  add(out, beep, .12); add(out, phone, .85);
  add(out, env(filt(filt(noise(dur(out) - .3), 'hp', 400), 'lp', 3200), (t, d) => .006 * Math.min(1, t * 8, (d - t) * 20)), .1);
  add(out, fade(filt(noise(.03), 'bp', 1700, 2), .001, .025), dur(phone) + 1.1, .35);
  save(out, name);
}
voicemail(part('tom', 0, 9.3), 'msg-tom-2332.mp3');
voicemail(part('maya', 0, 4.35), 'msg-maya-2337.mp3');
voicemail(part('maya', 4.86, 10.9), 'msg-maya-2341.mp3');

/* ───── NOVA : effet commun dans briques.mjs ───── */
const N1 = [[0, 1.01], [1.31, 2.25], [2.73, 4.41], [4.85, 6.14], [6.60, 8.11], [8.63, 10.79], [11.30, 11.76]];
N1.forEach(([a, z], i) => save(nova(part('nova1', a, z)), path.join(OUT, `N${i + 1}.wav`)));
save(nova(part('nova1', 12.27, 14.14)), path.join(OUT, 'N-bye.wav'));
save(nova(part('nova1', 22.24, 26.75)), path.join(OUT, 'N-intro.wav'));
voicemail(nova(part('nova1', 14.60, 21.97), false), 'msg-nova-2329.mp3');
const N2 = { 'nova-q1': [0, 3.41], 'nova-q2': [4.06, 7.96], 'nova-q3': [8.51, 13.27], 'nova-taunt1': [13.96, 14.94], 'nova-taunt2': [15.36, 16.68], 'nova-taunt3': [17.10, 18.81],
  'nova-taunt4': [19.23, 20.69], 'nova-taunt5': [21.20, 22.31], 'nova-taunt6': [22.79, 23.96], 'nova-taunt7': [24.43, 25.8] };
for (const [name, [a, z]] of Object.entries(N2)) save(nova(part('nova2', a, z)), name + '.mp3');
