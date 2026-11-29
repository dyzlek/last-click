// Dernière minute du chrono et sons de transition. Lancer : node 7-tension.mjs   (après 1 et 2)
import { rnd, n, buf, dur, load, gen, noise, add, env, fade, cut, drive, speed, filt, reverb, norm, level, save, SR } from './dsp.mjs';
import { media, osc, saw, hit, big, reverse, countdown, PRE } from './briques.mjs';

/* ───── dernière minute (60 s, calée sur le chrono) ─────
   60 : cœur lent, tic-tac, souffle · 40 : respiration et murmures à l'envers · 30 : cordes qui grincent, sirène au loin
   10 : NOVA compte, un coup par seconde · 0,5 s avant la fin : silence total */
{
  const L = 60, b = buf(L + 3), voice = buf(L + 3), rest = t => 60 - t, k = t => t / L; // rest : secondes restantes
  add(b, big, 0, 1); add(b, media('sfx/glitch3.ogg'), 0, .5);
  // cœur : de 62 à 165 battements par minute
  const heart = norm(fade(media('sfx/coeur.ogg'), .004, .12), -2);
  for (let t = .3; t < L - .6;) { add(b, heart, t, .42 + .4 * k(t)); t += 60 / (62 + 103 * k(t) ** 1.7); }
  // réveil : chaque seconde, puis deux fois par seconde à partir de 30
  const tick = fade(norm(load('sources/ticking.ogg', { ss: .6, t: .12, af: 'highpass=f=900' }), -3), .001, .05), tock = speed(tick, .82);
  for (let t = 0, i = 0; t < L - .6; t += rest(t) > 30 ? 1 : .5, i++) add(b, i % 2 ? tock : tick, t, .2 + .25 * k(t), i % 2 ? .35 : -.35);
  // basses désaccordées qui montent sans arrêt
  for (const [f, p] of [[32.7, -.6], [33.4, .6], [34.65, 0], [49, .2]]) add(b, env(filt(osc(L, t => f * 2 ** (1.1 * k(t) ** 2), saw), 'lp', t => 110 + 520 * k(t) ** 2), t => .1 + .9 * k(t) ** 1.4), 0, .2, p);
  // cordes : grappe de notes trop proches, qui tremble et glisse vers l'aigu
  for (const [f, p] of [[293.7, -.8], [311.1, .8], [329.6, -.4], [349.2, .4], [370, -.1], [392, .1]]) add(b, env(filt(osc(30, t => f * 2 ** (1.5 * (t / 30) ** 2.2) * (1 + .01 * Math.sin(t * (24 + f / 40))), saw), 'bp', t => 700 + 2300 * (t / 30) ** 2, .8), t => Math.min(1, t / 6) * (.1 + .9 * (t / 30) ** 2)), 30, .17, p);
  // coups d'archet secs, de plus en plus rapprochés
  const stab = f => fade(filt(drive((() => { const s = buf(.2); for (const d of [1, 1.06, 1.122]) add(s, osc(.2, f * d, saw), 0, .3); return s; })(), 2), 'bp', f * 2.2, .7), .004, .12);
  for (let t = 42, i = 0; t < 59.2; i++) { add(b, stab(i % 4 === 3 ? 988 : 880), t, .1 + .16 * k(t), i % 2 ? .5 : -.5); t += t < 50 ? 1 : .5; }
  // respiration tout près
  const breath = (s, up) => env(filt(noise(s), 'bp', t => up ? 700 + 900 * t / s : 1300 - 700 * t / s, 1.1), (t, d) => Math.sin(Math.PI * t / d) ** 1.4);
  for (let t = 18; t < 49; t += 2.9 - 1.5 * k(t)) { add(b, breath(.8, true), t, .22 + .25 * k(t), -.4); add(b, breath(.9, false), t + .9, .18 + .25 * k(t), .4); }
  // métal qui grince au loin, sirène étouffée, murmures de NOVA à l'envers
  const lock = norm(load('sources/serrure.wav', { ss: .315, t: .5 }), -2), far = buf(L + 3);
  for (const [t, r, p] of [[7, .2, -.7], [15.5, .14, .7], [23, .17, -.2], [33, .12, .6], [41, .15, -.6], [47, .11, .3]]) add(far, fade(filt(speed(lock, r), 'lp', 1600), .02, .3), t, .7, p);
  add(far, env(filt(load('sources/sirene.ogg', { ss: 13.6, t: 20 }), 'lp', 750), (t, d) => Math.min(1, t / 5, (d - t) / 2)), 29, .32);
  const whisper = ['nova-taunt2.mp3', 'nova-taunt6.mp3', 'nova-taunt7.mp3', 'nova-taunt1.mp3'].map(f => filt(speed(reverse(media(f)), .8), 'hp', 500));
  [[21, 0, -.8], [27, 1, .8], [34.5, 2, -.5], [40, 3, .6], [44.5, 1, -.8], [46.5, 0, .8]].forEach(([t, i, p]) => add(far, fade(whisper[i], .3, .3), t, .28, p));
  add(b, cut(reverb(far, { decay: 4, wet: .9, pre: .05, bright: 2400, dark: 350 }), 0, L), 0, .55);
  add(b, big, 30, 1.1); add(b, media('sfx/glitch2.ogg'), 29.95, .5); // 30 secondes
  add(b, big, 45, .8);
  // 10 dernières secondes
  const say = countdown();
  add(b, norm(media('sfx/dix-secondes.ogg'), -3), 50, .4);
  for (let s = 10; s >= 1; s--) {
    const at = L - s, w = (10 - s) / 9;
    add(voice, say[s], at - PRE + .03, .75 + .25 * w); add(b, big, at, .65 + .6 * w); if (s < 6) add(b, media(`sfx/glitch${1 + s % 3}.ogg`), at, .22 + .25 * w);
  }
  const out = buf(L + .1); add(out, b, 0, .5); add(out, voice, 0, .85);
  save(env(level(cut(out, 0, L), -15.5, -1.2), t => t < 59.5 ? 1 : Math.max(0, 1 - (t - 59.5) / .04)), 'sfx/derniere-minute.ogg');
}

/* ───── exposé → alarme : on plonge dans la pupille (1,4 s) ───── */
{
  const s = 1.25, b = buf(2.6);
  add(b, env(filt(noise(s), 'bp', t => 180 * 22 ** (t / s), 1.1), t => (t / s) ** 2), 0, .9);
  add(b, env(filt(osc(s, t => 240 * 2 ** (-2.4 * t / s), saw), 'lp', 900), t => .3 + .7 * t / s), 0, .5);
  add(b, reverse(fade(cut(big, 0, 1.1), .002, .4)), .12, .8);
  add(b, big, s, 1.1);
  save(level(fade(b, .01, .3), -16), 'sfx/plonge.ogg');
}

/* ───── alarme → news : l'écran s'éteint, pièce noire, la télé va s'allumer (2,8 s : NEWS_IN dans app.js) ───── */
{
  const b = buf(3.2), thunk = () => { const x = buf(.4); add(x, hit(95, .3), 0, 1); add(x, env(filt(noise(.05), 'bp', 1500, 2), t => Math.exp(-t * 120)), 0, 1.5); return x; };
  add(b, env(osc(.75, t => 15000 * Math.exp(-t * 8) + 45), t => Math.exp(-t * 5)), 0, .3); // tube qui s'éteint
  add(b, thunk(), .02, .8); add(b, reverb(thunk(), { decay: 1.6, wet: .7, dark: 400 }), .5, .25);
  let v = 0; add(b, env(filt(gen(1.4, () => { if (rnd() < .0016) v = rnd() * 2 - 1; v *= .8; return v; }), 'hp', 1500), t => Math.exp(-t * 2)), .35, .7); // électricité statique
  add(b, env(filt(noise(2.6), 'lp', 260), (t, d) => Math.min(1, t, (d - t) * 3)), .5, .35); // la pièce vide
  const tick = fade(norm(load('sources/ticking.ogg', { ss: .6, t: .12, af: 'highpass=f=900' }), -3), .001, .05);
  for (const t of [1, 1.5, 2, 2.5]) add(b, reverb(tick, { decay: .7, wet: .4 }), t, .16, .3);
  add(b, thunk(), 2.72, .7); add(b, env(osc(.42, t => 58 + 4 * Math.sin(t * 60), saw), t => Math.exp(-t * 7)), 2.76, .3); // bouton, puis tube qui chauffe
  save(level(fade(b, .002, .2), -20, -2), 'sfx/tele.ogg');
}
