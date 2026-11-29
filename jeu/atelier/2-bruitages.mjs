// Bruitages du jeu : vrais enregistrements (dossier sources/, voir CREDITS.txt) mélangés à des couches de type cinéma.
// Lancer : node 2-bruitages.mjs   (après 1-voix.mjs)
import { existsSync } from 'node:fs';
import path from 'node:path';
import { DIR, TAU, rnd, n, buf, dur, load, fx, gen, noise, add, env, fade, cut, drive, speed, filt, reverb, norm, level, loop, wrap, save, SR } from './dsp.mjs';

const real = (f, o) => load('sources/' + f, o);
const ease = (a, b, x) => a + (b - a) * Math.min(1, Math.max(0, x));
const piece = f => load('morceaux/' + f + '.wav');
/* oscillateur dont la hauteur peut varier sans craquement */
const osc = (s, f, shape = Math.sin) => { let p = rnd() * TAU; return gen(s, t => { p += TAU * (typeof f === 'function' ? f(t) : f) / SR; return shape(p); }); };
const saw = p => 2 * ((p / TAU) % 1) - 1;

/* ───── briques ───── */
// coup grave de cinéma : choc, basse qui descend, vraie explosion ralentie, grande salle
function boom(power = 1, decay = 2.6) {
  const b = buf(2.4);
  let p = 0; add(b, gen(2.2, t => { p += TAU * (34 + 80 * Math.exp(-t * 16)) / SR; return Math.sin(p) * Math.exp(-t * 2.1) * Math.min(1, t * 400); }), 0, .95 * power);
  add(b, fade(filt(speed(real('explosion.ogg', { ss: .58, t: .9 }), .42), 'lp', t => 1800 * Math.exp(-t * 1.6) + 120), .002, .5), 0, .9 * power);
  add(b, env(filt(noise(.12), 'lp', 2600), t => Math.exp(-t * 55)), 0, .8 * power);
  return reverb(drive(b, 1.5), { decay, wet: .28, bright: 2600, dark: 300 });
}
// décharge électrique : vrai émetteur à étincelles si disponible, sinon craquements
function zap(s, bright = 1) {
  const f = ['etincelle.ogg', 'etincelle.wav'].find(x => existsSync(path.join(DIR, 'sources', x)));
  const b = buf(s);
  if (f) add(b, filt(norm(real(f, { ss: [.22, 1.5, 2.33, 3.02, 4.66, 5.94][Math.floor(rnd() * 6)], t: s }), -2), 'hp', 300), 0, .7);
  let v = 0; add(b, filt(gen(s, t => { if (rnd() < .012) v = (rnd() * 2 - 1); v *= .86; return v; }), 'hp', 900 * bright), 0, 1.1);
  return b;
}
// données corrompues : un son découpé en tranches répétées, ralenties, inversées, avec des trous
function corrupt(src, s) {
  const out = buf(s); let t = 0;
  while (t < s - .03) {
    const len = [.018, .03, .045, .07, .11][Math.floor(rnd() * 5)], at = rnd() * (dur(src) - .13), reps = 1 + Math.floor(rnd() * 4);
    let g = fade(cut(src, at, at + len), .0015, .0015); if (rnd() < .4) g = speed(g, .5 + rnd() * 1.6); if (rnd() < .25) g = g.map(c => c.slice().reverse());
    for (let r = 0; r < reps && t < s - .03; r++) { add(out, g, t, .5 + rnd() * .5, rnd() * 1.4 - .7); t += dur(g); }
    t += rnd() < .35 ? rnd() * .09 : 0;
  }
  return out;
}
const texture = () => { // matière première des bugs : voix de NOVA, étincelles, clavier, bruit
  const b = buf(6); add(b, piece('N3'), 0, .9); add(b, speed(piece('N6'), .6), 2, .7); add(b, zap(6), 0, .7);
  add(b, real('clavier.ogg', { t: 6 }), 0, 1.5); add(b, env(filt(noise(6), 'bp', t => 900 + 700 * Math.sin(t * 9), 2), t => (Math.sin(t * 23) > .2 ? .5 : 0)), 0, .6);
  return b.map(c => c.map(x => Math.round(x * 14) / 14)); // son écrasé
};
const TEX = texture();
const glitch = s => { const b = buf(s + .1); add(b, corrupt(TEX, s), 0, .9); return fade(b, .002, .06); };
// montée de tension
const riser = s => {
  const b = buf(s);
  add(b, env(filt(noise(s), 'bp', t => 250 * (26 ** (t / s)), 1.6), t => (t / s) ** 2.2), 0, .9);
  for (const [k, det] of [[1, -.4], [1, .5], [1.5, .2], [2.01, 0]]) add(b, env(filt(osc(s, t => (55 + det) * k * 2 ** (1.6 * (t / s) ** 1.5), saw), 'lp', t => 200 + 3200 * (t / s) ** 2), t => (t / s) ** 1.7), 0, .14, det);
  return b;
};
// machine qui s'éteint
const powerDown = s => {
  const b = buf(s), f = t => 320 * Math.exp(-t * 2.4 / s * 1.4) + 18;
  add(b, env(filt(osc(s, f, saw), 'lp', t => 2600 * Math.exp(-t * 3 / s) + 90), (t, d) => Math.min(1, t * 60) * (1 - t / d) ** 1.1), 0, .5);
  add(b, env(osc(s, t => f(t) / 2), (t, d) => (1 - t / d)), 0, .6);
  add(b, env(osc(s, t => f(t) * 3.02, saw), (t, d) => (1 - t / d) ** 3 * .25 * (.7 + .3 * Math.sin(t * 60))), 0, .5);
  return b;
};

const lockFile = ['serrure.wav', 'serrure.ogg'].find(x => existsSync(path.join(DIR, 'sources', x)));
const lock = () => lockFile ? norm(fade(real(lockFile, { ss: .315, t: .5 }), .002, .25), -2) : env(filt(noise(.3), 'bp', 1400, 3), t => Math.exp(-t * 30));

/* ───── alarme : vraie sirène + klaxon industriel dans un grand hall (boucle de 12 s) ───── */
{
  const L = 12, b = buf(L);
  const s = loop(real('sirene.ogg', { ss: 13.6, t: L + 1.2, af: 'highpass=f=180,lowpass=f=6500' }), 1.2);
  add(b, norm(s, -3), 0, .62);
  const horn = () => {
    const h = buf(1.25), f = t => 178 + 38 * (1 - Math.exp(-t * 16)) - 70 * Math.max(0, t - 1) ** 1.2;
    for (const [k, d, p, g] of [[1, -1.1, -.5, 1], [1, 1.3, .5, 1], [1.189, .4, 0, .8], [.5, 0, 0, .9]]) add(h, osc(1.25, t => f(t) * k + d, saw), 0, .3 * g, p);
    let x = drive(env(h, t => Math.min(1, t * 35) * (.86 + .14 * Math.sin(TAU * 31 * t))), 2.6);
    const body = buf(1.25); // résonances du pavillon métallique
    for (const [fq, q, g] of [[420, 2.5, 1], [980, 3, 1.1], [1750, 4, .8], [2900, 4, .35]]) add(body, filt(x, 'bp', fq, q), 0, g);
    add(body, filt(x, 'lp', 260), 0, .55);
    return fade(drive(body, 1.6), .012, .13);
  };
  const horns = buf(L), H = horn();
  for (let k = 0; k < 6; k++) add(horns, H, k * 2, .5);
  const hits = buf(L), B = fade(filt(boom(.6, 1.2), 'lp', 400), 0, .2);
  for (let k = 0; k < 6; k++) add(hits, B, k * 2, .28);
  const mix = buf(L); add(mix, b); add(mix, horns); add(mix, hits);
  save(level(wrap(reverb(mix, { decay: 2.2, wet: .42, pre: .035, bright: 4200, dark: 800 }), L), -13.5, -1.2), 'sfx/alarme.ogg');
}

/* ───── plantage du diaporama, comme un vrai PC figé ─────
   0 erreurs en cascade · 0,6 son bloqué en boucle, l'image fond · 4,4 écran bleu · 5,7 coupure, disque et ventilateurs
   9,9 le PC s'éteint · silence · 11,7 il se rallume tout seul : un bip */
const diskClick = (g = 1) => { const b = buf(.16), x = env(noise(.03), t => Math.exp(-t * 230));
  for (const [f, q, v] of [[820, 5, 1], [2350, 7, 1.3], [4700, 6, .7]]) add(b, filt(x, 'bp', f, q), 0, v * 3 * g);
  add(b, env(osc(.09, t => 170 * Math.exp(-t * 18) + 60), t => Math.exp(-t * 55)), 0, .35 * g); return b; };
const seek = s => { const b = buf(s); for (let t = 0; t < s - .1; t += .011 + rnd() * .03) add(b, diskClick(.16 + rnd() * .22), t); return b; }; // la tête cherche
const fan = (s, speedAt) => { // ventilateur : souffle et sifflement des pales, suivent la vitesse
  const b = buf(s);
  add(b, env(filt(filt(noise(s), 'lp', t => 350 + 1500 * speedAt(t)), 'hp', 90), t => .75 * speedAt(t) ** 1.6));
  for (const [k, g] of [[1, .12], [2, .07], [3.01, .03]]) add(b, env(osc(s, t => 235 * k * speedAt(t) + 12), t => g * speedAt(t) ** 1.5));
  return b;
};
// le tampon de la carte son tourne en boucle : aucun fondu entre les répétitions, c'est ce qui fait le « BRRRR »
const stuck = (src, at, size, s) => { const L = n(size), o = n(at), out = buf(s);
  for (const c of [0, 1]) for (let i = 0; i < out[c].length; i++) out[c][i] = src[c][o + i % L]; return out; };
{
  const b = buf(12.4), ding = reverb((() => { const d = buf(.9); for (const [f, g] of [[466.2, 1], [587.3, .8], [932.3, .3], [1864, .08]]) add(d, env(osc(.9, f), t => g * Math.exp(-t * 6) * Math.min(1, t * 700)), 0, .3); return d; })(), { decay: .5, wet: .15 });
  const errors = buf(2.4); // les fenêtres d'erreur s'empilent, de plus en plus vite
  [0, .24, .38, .46, .52, .565, .6].forEach((t, i) => add(errors, ding, t, .8 + i * .03, i % 2 ? .25 : -.25));
  add(errors, piece('N3'), .2, .8); add(errors, zap(.5), .25, .35);
  add(b, fade(cut(errors, 0, .62), .001, .001), 0, .95);
  const jam = [[.62, .46, .058, 1.15], [1.77, .55, .033, .7], [2.47, .4, .085, .85], [3.32, .5, .021, .5], [3.82, .56, .012, .58]]; // [début, endroit copié, taille, durée]
  for (const [t, at, size, s] of jam) add(b, fade(stuck(norm(errors, -2), at, size, s), .0005, .0005), t, 1.15);
  add(b, env(seek(3.7), t => Math.min(1, t)), .7, .75); for (const t of [1.1, 1.95, 2.8, 3.1, 3.4]) add(b, diskClick(1.1), t);
  add(b, env(riser(1.7), t => t / 1.7), 2.7, .3);
  // écran bleu : claquement des enceintes, tampon bloqué plus grave, puis coupure nette
  add(b, env(noise(.02), t => Math.exp(-t * 260)), 4.4, 1.2); add(b, boom(1, 1.2), 4.4, .75);
  const crash = drive(stuck(norm(errors, -1), .5, .0465, 1.3), 1.9); add(b, fade(crash, .0005, .0005), 4.42, .7);
  add(b, env(noise(.012), t => Math.exp(-t * 400)), 5.72, 1);
  // plus que la machine : le disque claque, les ventilateurs s'emballent, le courant ronfle, puis tout s'arrête
  add(b, fan(6.3, t => t < 5.5 ? ease(.35, 1.05, t / 4.6) : 1.05 * Math.exp(-(t - 5.5) * 5)), 4.4, .62);
  const hum = fx(real('secteur.ogg', { t: 5 }), 'highpass=f=40,lowpass=f=500'); add(b, fade(cut(norm(hum, -6), 0, 4.2), .05, .02), 5.7, .2);
  for (const t of [6, 6.62, 7.24, 7.4, 8.02, 8.64, 8.8, 9.3, 9.46, 9.62]) { add(b, diskClick(1.7), t); add(b, seek(.22), t + .05, .8); }
  add(b, env(filt(osc(3.6, t => 8200 + 900 * Math.sin(t * 7)), 'bp', 8200, 3), (t, d) => .05 * t / d), 6.2, .8); // sifflement électrique
  add(b, lock(), 9.88, .8); add(b, powerDown(1.1), 9.9, .6);
  add(b, env(osc(.5, t => 15000 * Math.exp(-t * 9) + 40), t => Math.exp(-t * 9)), 9.93, .12); // l'écran se vide
  add(b, diskClick(1.1), 11.45); add(b, fan(.95, t => Math.min(.45, t * .7)), 11.45, .5);
  add(b, fade(filt(osc(.19, 1000, p => Math.sin(p) > 0 ? .5 : -.5), 'lp', 4200), .001, .003), 11.75, .4); // bip de démarrage
  save(level(fade(b, .001, .12), -15.5), 'sfx/bug.ogg');
}

/* ───── petits sons ───── */
for (const i of [1, 2, 3]) save(level(reverb(glitch(.45 + i * .12), { decay: .7, wet: .22 }), -19), `sfx/glitch${i}.ogg`);

{ // mauvaise réponse : vrai buzzer, porte blindée qui se verrouille
  const b = buf(1.2), f = ['buzzer.wav', 'buzzer.ogg'].find(x => existsSync(path.join(DIR, 'sources', x)));
  if (f) add(b, fade(norm(cut(real(f), 0, .75), -3), .004, .08), 0, .5);
  for (const [fq, p] of [[92, -.4], [97.5, .4], [184.6, 0]]) add(b, fade(filt(osc(.7, fq, saw), 'lp', 1500), .004, .09), 0, .34, p);
  add(b, boom(.8, 1), 0, .6);
  save(level(reverb(drive(b, 1.5), { decay: 1, wet: .22, bright: 3500 }), -17), 'sfx/erreur.ogg');
}

const chime = (notes, gap, len = 1.6) => { // carillon doux, proche d'un vibraphone
  const b = buf(gap * notes.length + len);
  notes.forEach((f, i) => { for (const [k, g, d] of [[1, 1, 3], [2, .25, 5], [3.93, .18, 11], [9.2, .05, 25]]) add(b, env(osc(len, f * k), t => g * Math.exp(-t * d) * Math.min(1, t * 500)), i * gap, .3, (i % 2 ? .25 : -.25)); });
  return b;
};
{ const b = buf(2.4); add(b, lock(), 0, .8); add(b, chime([659.3, 987.8], .13), .1, .7); save(level(reverb(b, { decay: 1.4, wet: .25 }), -19), 'sfx/bon.ogg'); }
{ const b = buf(4); add(b, lock(), 0, .9); add(b, filt(boom(.7, 1.6), 'lp', 900), .25, .6); add(b, chime([523.3, 659.3, 784, 1046.5], .12, 2), .3, .75); save(level(reverb(b, { decay: 2.2, wet: .3 }), -17.5), 'sfx/niveau.ogg'); }
{ // les boîtes : gros verrou et porte lourde
  const b = buf(3.6), l = lock(); add(b, l, 0, .9); add(b, speed(l, .55), .25, 1); add(b, speed(l, .4), .9, .8); add(b, boom(1, 2.6), 1.25, .9);
  save(level(reverb(b, { decay: 2.8, wet: .38, bright: 3500 }), -16.5), 'sfx/boites.ogg');
}
{ const b = buf(6); add(b, riser(1.5), 0, .6); add(b, boom(1.1, 3), 1.5, 1); add(b, glitch(.5), 1.5, .35); save(level(b, -15.5), 'sfx/depart.ogg'); }
{ // dernière minute : un vrai battement de cœur et le tic-tac d'un vrai réveil, joué chaque seconde
  const b = buf(.95), h = fx(real('coeur.ogg', { ss: .05, t: .7 }), 'lowpass=f=420,highpass=f=28');
  add(b, fade(norm(h, -3), .01, .1), 0, 1);
  let p = 0; const thump = gen(.22, t => { p += TAU * (44 + 34 * Math.exp(-t * 30)) / SR; return Math.sin(p) * Math.exp(-t * 17) * Math.min(1, t * 250); });
  add(b, thump, 0, .9); add(b, thump, .27, .6);
  const tick = fade(norm(real('ticking.ogg', { ss: .6, t: .12, af: 'highpass=f=900' }), -3), .001, .05); add(b, tick, .0, .3, .3); add(b, tick, .5, .2, -.3);
  save(level(fade(reverb(b, { decay: .6, wet: .18 }), .004, .2), -17), 'sfx/coeur.ogg');
}
{ const b = buf(14); add(b, riser(10), 0, .8); add(b, boom(1.2, 3), 10, 1); save(level(b, -16.5), 'sfx/dix-secondes.ogg'); }
{ const b = buf(7); add(b, riser(2.6), 0, .75); add(b, boom(1.2, 3.4), 2.6, 1); save(level(b, -15.5), 'sfx/final.ogg'); }

{ // ambiance du jeu : courant électrique réel, basses, vent dans un bunker, métal lointain (boucle de 40 s)
  const L = 40, X = 4, b = buf(L + X);
  const hum = loop(fx(real('secteur.ogg'), 'highpass=f=40,lowpass=f=500'), .5);
  for (let t = 0; t < L + X; t += dur(hum)) add(b, norm(hum, -6), t, .1);
  for (const [f, p, r] of [[36.7, -.5, .031], [36.95, .5, .043], [55.2, 0, .057], [73.6, .3, .023]]) add(b, env(filt(osc(L + X, f, saw), 'lp', t => 150 + 70 * Math.sin(t * .37 + f)), t => .6 + .4 * Math.sin(TAU * r * t + f)), 0, .2, p);
  add(b, env(filt(noise(L + X), 'bp', t => 330 + 170 * Math.sin(t * .31) + 60 * Math.sin(t * .83), 2.2), t => .55 + .45 * Math.sin(t * .23)), 0, .3);
  const far = buf(L + X), l = lock();
  for (const [t, r, p] of [[6, .23, -.7], [15.5, .16, .6], [24, .2, .2], [33, .14, -.5]]) add(far, fade(filt(speed(l, r), 'lp', 1300), .02, .3), t, .55, p);
  for (const [t, p] of [[11, .7], [28, -.7]]) add(far, env(filt(glitch(.5), 'bp', 1200, 1), () => .35), t, .5, p);
  const wet = cut(reverb(far, { decay: 5, wet: .9, pre: .06, bright: 2200, dark: 400 }), 0, L + X); add(b, wet, 0, .5);
  save(level(loop(b, X), -25, -4), 'sfx/ambiance.ogg', 4);
}

{ // écran sans signal (boucle)
  const b = buf(6.5), h = noise(6.5); add(b, filt(filt(h, 'hp', 350), 'lp', 7800), 0, .5);
  add(b, env(filt(noise(6.5), 'bp', 2400, 1.2), t => .5 + .5 * Math.sin(t * 5.1) * Math.sin(t * 1.7)), 0, .5);
  let v = 0; add(b, gen(6.5, () => { if (rnd() < .0007) v = rnd() * 2 - 1; v *= .93; return v; }), 0, .8);
  save(level(loop(b, .5), -25, -4), 'sfx/parasites.ogg', 4);
}
{ const b = buf(6); add(b, boom(1.2, 3), 0, .9); add(b, powerDown(3.2), .1, .9); add(b, glitch(.8), 0, .5); save(level(reverb(b, { decay: 2.5, wet: .25 }), -16), 'sfx/defaite.ogg'); }

/* ───── scènes complètes avec la voix de NOVA ───── */
{ // apparition (30 s) : textes aux mêmes instants que l'écran, chrono figé à 26 s
  const T = [1.5, 4.5, 7.5, 11.5, 15, 18.5, 23.5], b = buf(30), v = buf(30);
  add(b, boom(1.1, 3), 0, .75); add(b, glitch(.7), 0, .5);
  const bed = real('../../public/media/sfx/ambiance.ogg', { t: 26.4 }); add(b, fade(bed, 1.2, .25), 0, 1.2);
  T.forEach((t, i) => { add(v, piece('N' + (i + 1)), t - .05, 1); if (i) add(b, glitch(.16), t - .24, .22, i % 2 ? .5 : -.5); });
  for (const t of [4.4, 14.9, 18.4]) add(b, filt(boom(.7, 2), 'lp', 260), t, .5);
  const WINDOWS = [1, 4, 9, 15, 22, 30, 30]; // fenêtres de caméra ouvertes à chaque phrase (NOVA_CAMS dans app.js), une toutes les 0,13 s
  T.forEach((t, i) => { for (let k = 0; k < WINDOWS[i] - (WINDOWS[i - 1] || 0); k++) { const p = rnd() * 1.6 - .8; add(b, diskClick(.8), t + k * .13, .9, p); add(b, fade(osc(.035, 900 + rnd() * 1400), .002, .01), t + k * .13, .12, p); } });
  add(b, riser(2.6), 23.4, .32); add(b, boom(1.2, 3.2), 26, .95); add(b, powerDown(1.4), 25.95, .4);
  const out = buf(30); add(out, b, 0, .55); add(out, v, 0, 1.15);
  save(level(fade(out, .005, .8), -17.5), 'nova.mp3', '160k');
}
{ // NOVA se réveille (scène qui suit le plantage, 16 s) : texte à 1,1 / 1,8 / 2,5 / 3,2 / 4,1 s, œil à 5,4 s, petits yeux à 9 et 11,4 s, phrases à 6,6 / 9 / 11,4 s, son nom s'affiche à 12,75 s
  const b = buf(16), v = piece('N-intro'), bit = (a, z) => fade(cut(v, a, z), .004, .1), tick = env(filt(noise(.02), 'bp', 2600, 1.5), t => Math.exp(-t * 260));
  add(b, fade(fan(16, () => .42), .02, 1.5), 0, .3);
  for (const [t, k] of [[.35, 22], [1.1, 14], [1.8, 14], [2.5, 14], [3.2, 14], [4.1, 16]]) for (let i = 0; i < k; i++) add(b, tick, t + i * .028, .35 + rnd() * .25, rnd() * .6 - .3); // le texte s'écrit
  [1.3, 2, 2.7, 3.4].forEach((t, i) => { add(b, diskClick(1.4), t); add(b, filt(cut(glitch(.35), 0, .3), 'hp', 500), t, .5, [-.7, .7, -.7, .7][i]); add(b, filt(boom(.6, .8), 'lp', 260), t, .5); }); // NOVA prend le contrôle, ligne par ligne
  const lid = () => env(filt(noise(.16), 'bp', t => 500 + 5200 * t, 1.6), t => Math.min(1, t * 30) * Math.exp(-t * 22)); // une paupière s'ouvre
  for (const [t, k] of [[9, 17], [11.4, 26]]) for (let i = 0; i < k; i++) add(b, lid(), t + rnd() * .9, .5, rnd() * 1.8 - .9);
  const heart = k => real('coeur.ogg', { ss: .05, t: .9, af: 'lowpass=f=220' }), H = norm(heart(), -2);
  for (const t of [3.9, 4.9, 5.75, 6.5]) add(b, fade(H, .004, .1), t, .55);
  add(b, env(riser(1.6), t => t / 1.6), 4, .5); add(b, boom(1.1, 3), 5.4, .55);
  // respiration inversée avant chaque phrase
  for (const t of [6.6, 9, 11.4]) { const r = reverb(env(filt(noise(.3), 'bp', 900, .8), x => Math.exp(-x * 12)), { decay: 1, wet: 1.2 }); add(b, cut(r.map(c => c.slice().reverse()), dur(r) - .8, dur(r)), t - .82, .6); }
  add(b, bit(0, 1.58), 6.6, 2.3); add(b, bit(1.6, 3.06), 9, 2.3); add(b, fade(cut(v, 3.07), .004, .3), 11.4, 2.4);
  add(b, speed(v, .5).map(c => c.slice(n(3.2 * 2), n(4.6 * 2))), 13, .5); // son nom revient, deux fois plus grave
  add(b, boom(1.2, 3), 12.75, .7); add(b, glitch(.6), 12.7, .4);
  const bed = speed(real('../../public/media/sfx/ambiance.ogg', { ss: 3, t: 13 }), .72); add(b, fade(cut(bed, 0, 15.4), 2.5, 1.5), .5, 1.1);
  save(level(fade(b, .002, .5), -16.5), 'nova-intro.mp3', '160k');
}
{ // victoire : NOVA s'éteint, le courant revient, les téléphones sonnent, la foule applaudit
  const b = buf(15); add(b, glitch(.8), 0, .5); add(b, boom(.8, 2), 0, .5);
  add(b, speed(piece('N-bye'), t => t < 1.45 ? 1 : Math.max(.3, 1 - (t - 1.45) * .32)), 1.2, 1.1);
  add(b, powerDown(2.4), 3.1, .55); add(b, filt(boom(1, 2.4), 'lp', 500), 5.3, .7);
  add(b, reverb(chime([523.3, 659.3, 784, 1046.5, 1318.5], .11, 2.6), { decay: 2.4, wet: .4 }), 6.1, .6);
  for (const [t, f, p] of [[7.1, 1318.5, -.7], [7.35, 987.8, .6], [7.6, 1568, .1], [7.95, 1174.7, -.3], [8.2, 1760, .7], [8.6, 1318.5, -.6]]) add(b, chime([f, f * 1.335], .09, .5), t, .32, p);
  const f = ['applaudissements.ogg', 'applaudissements.oga'].find(x => existsSync(path.join(DIR, 'sources', x)));
  if (f) { // une seule personne enregistrée, superposée à des vitesses différentes : toute la classe
    const crowd = buf(8), claps = norm(real(f, { t: 5.9 }), -3), yes = norm(fade(real(f, { ss: 6.15, t: 1.75 }), .12, .3), -3);
    [.9, .95, 1, 1.04, 1.09, 1.14, .98, 1.06].forEach((v, i) => add(crowd, speed(claps, v), .25 + i * .11, .3, (i % 2 ? 1 : -1) * (.2 + i * .1)));
    [.88, 1, 1.07, 1.15].forEach((v, i) => add(crowd, speed(yes, v), i * .09, .35, i * .5 - .75));
    add(b, fade(reverb(crowd, { decay: .9, wet: .2 }), .1, 2), 6.9, .8);
  }
  save(level(fade(b, .003, 1.2), -17), 'nova-goodbye.mp3', '160k');
}
export { boom, glitch, riser, zap, powerDown, chime, piece, real, lock };
