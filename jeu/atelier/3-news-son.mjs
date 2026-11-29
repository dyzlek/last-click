// Breaking news : place chaque phrase, mixe la bande-son (news.wav) et écrit les repères de l'animation (news-data.js).
// Lancer : node 3-news-son.mjs   (après 1-voix.mjs et 2-bruitages.mjs)
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR, SR, TAU, rnd, rms, buf, dur, load, fx, gen, noise, add, env, fade, cut, drive, filt, reverb, level, save } from './dsp.mjs';
const real = (f, o) => load('sources/' + f, o), piece = f => load('morceaux/' + f + '.wav'), sfx = (f, o) => load('../public/media/sfx/' + f + '.ogg', o);

// codec téléphone : 8 000 mesures par seconde, 8 bits « µ-law »
function mulaw(b) {
  const M = 255, q = v => { const s = Math.sign(v), y = Math.round(Math.log1p(M * Math.min(1, Math.abs(v))) / Math.log1p(M) * 60) / 60; return s * (Math.expm1(y * Math.log1p(M)) / M); };
  return b.map(x => { const y = new Float32Array(x.length); let h = 0; for (let i = 0; i < x.length; i++) { if (i % 6 === 0) h = q(x[i]); y[i] = h; } return y; });
}
/* ───── 1 · les phrases et leur silence après (s) ───── */
const LINES = [
  ['P1', 'Breaking news!', .45], ['P2', 'Ten minutes ago, an AI took control.', .5], ['P3', 'Its name is NOVA.', .9], ['P4', 'It controls the internet.', .9],
  ['P5', 'It controls banks and hospitals.', 1.1], ['P6', 'Nobody can stop it.', .7], ['P7', 'We go live to the airport.', 2.1],
  ['R1', 'I am at the airport.', .6], ['R2', 'All the planes are on the ground.', 1.2], ['R3', 'The screens are black.', 1.3], ['R4', 'Phones do not work.', 1.2],
  ['R5', 'People cannot pay.', 1.5], ['R6', 'In London, the traffic lights are off.', 1.6], ['R7', 'In Tokyo, the trains have stopped.', 1.3],
  ['R8', 'A worker told me:', .35], ['R9', '“The computers do not listen to us.”', 3.3],
  ['P8', 'We have a message from NOVA.', 1.1], ['P9', 'I read it:', .6], ['P10', '“Humans are a danger to the network.', .6], ['P11', 'At midnight, I will disconnect all humans.”', 1.3],
  ['P12', 'Please stay calm.', .5], ['P13', 'Do not use your…', .9], ['P14', 'Wait.', .7], ['P15', 'What is happening?', .6], ['P16', 'We are losing the sig…', 0],
];
let t = 5.6; const V = {}, cues = {};
for (const [id, text, gap] of LINES) { V[id] = piece(id); cues[id] = { a: +t.toFixed(3), z: +(t + dur(V[id])).toFixed(3), text }; t += dur(V[id]) + gap; }
const END = cues.P16.z - .08, TOTAL = END + 4.2, c = id => cues[id].a, z = id => cues[id].z;

/* ───── 2 · la voix : studio sec, aéroport avec l'espace du hall ───── */
const voice = buf(TOTAL), hall = buf(TOTAL);
for (const id in V) add(id[0] === 'P' ? voice : hall, V[id], c(id));
// Les voix sont abîmées avant le mixage. Studio : vieux micro, saturation. Reporter : liaison satellite 8 kHz (codec téléphone), coupures et grésillements.
const same = (b, ref) => level(b, rms(ref)); // garde le même volume qu'avant l'effet
const studioMic = same(filt(drive(fx(voice, 'highpass=f=170,lowpass=f=4300,equalizer=f=1100:t=q:w=1:g=4,acompressor=threshold=0.08:ratio=5:attack=4:release=90:makeup=2'), 2.6), 'lp', 3700), voice);
const phone = same(drive(filt(filt(mulaw(filt(hall, 'lp', 3300)), 'hp', 340), 'lp', 3100), 2.6), hall);
const link = gen(TOTAL, x => .86 + .14 * Math.sin(TAU * .9 * x) * Math.sin(TAU * 2.3 * x + 1)); // le signal faiblit et revient
for (const k of [0, 1]) for (let i = 0; i < phone[k].length; i++) phone[k][i] *= link[k][i];
const hallWet = cut(reverb(phone, { decay: .9, wet: .12, pre: .02, bright: 3000 }), 0, TOTAL);
const studioWet = cut(reverb(studioMic, { decay: .55, wet: .17, pre: .008, bright: 3500 }), 0, TOTAL);

// Défauts de la bande, communs à l'image et au son : [début, durée, force]. Les plus forts tombent entre les phrases.
const VHS = [[0, 1.3, .8], [z('P3') + .15, .6, .5], [z('P5') + .2, .8, .55], [z('P7') + .35, 1.3, 1], [z('R3') + .2, .8, .5], [z('R5') + .3, .9, .6], [z('R7') + .2, .9, .55],
  [z('R9') + .5, 1.1, .8], [c('P8') - .95, 1.2, 1], [z('P11') + .25, .9, .65], [z('P13') - .05, .8, .9], [c('P15') - .4, .6, .7], [c('P16') + .4, END - c('P16') - .4, 1]];
const vhsAt = x => Math.min(1, VHS.reduce((m, [a, d, f]) => m + (x > a && x < a + d ? f * Math.sin(Math.PI * (x - a) / d) : 0), 0));

/* ───── 3 · repères des bouches : 12 par seconde (0 fermée, 1 à 3 de plus en plus ouverte, 4 « o », 5 dents) ───── */
const FPS = 12, mouth = {};
for (const id in V) {
  const x = V[id][0], step = SR / FPS, list = []; let max = 0; const raw = [];
  for (let i = 0; i < x.length; i += step) {
    let e = 0, cross = 0, k = Math.floor(i); const end = Math.min(x.length - 1, k + step);
    for (; k < end; k++) { e += x[k] * x[k]; if ((x[k] < 0) !== (x[k + 1] < 0)) cross++; }
    const r = Math.sqrt(e / step); max = Math.max(max, r); raw.push([r, cross / step * SR / 2]);
  }
  raw.forEach(([r, f], i) => { const v = r / max; list.push(v < .09 ? 0 : f > 2300 ? 5 : v < .28 ? 1 : v < .6 ? (f < 520 ? 4 : 2) : (i % 3 === 2 && f < 620 ? 4 : 3)); });
  mouth[id] = list.join('');
}

/* ───── 4 · générique : percussions, cordes rapides, cuivres ───── */
const osc = (s, f, shape = Math.sin) => { let p = rnd() * TAU; return gen(s, tt => { p += TAU * (typeof f === 'function' ? f(tt) : f) / SR; return shape(p); }); };
const saw = p => 2 * ((p / TAU) % 1) - 1;
function theme() {
  const m = buf(6.2), BEAT = .42;
  const drum = (f, d) => { let p = 0; const b = gen(.7, x => { p += TAU * (f + f * 1.5 * Math.exp(-x * 30)) / SR; return Math.sin(p) * Math.exp(-x * d); }); return add(b, env(filt(noise(.12), 'lp', 2400), x => Math.exp(-x * 40)), 0, .5); };
  const low = drum(52, 6), mid = drum(96, 9), hat = env(filt(noise(.06), 'hp', 6500), x => Math.exp(-x * 70));
  const chord = (notes, s) => { const b = buf(s); notes.forEach((f, i) => [-.35, 0, .35].forEach((d, k) => add(b, osc(s, f * (1 + d / 100), saw), 0, .1, (k - 1) * .6)));
    return fade(filt(b, 'lp', x => 500 + 3800 * Math.min(1, x * 9) * Math.exp(-x * 1.3)), .025, .16); };
  const A = [110, 164.8, 220, 261.6, 329.6], F = [87.3, 174.6, 220, 261.6, 349.2], G = [98, 196, 246.9, 293.7, 392], E = [82.4, 164.8, 246.9, 329.6, 415.3, 493.9];
  [[A, 0, 3], [F, 3, 2], [G, 5, 2]].forEach(([n, at, k]) => add(m, chord(n, k * BEAT), at * BEAT, .85));
  add(m, chord(E, 1.1 * BEAT), 7 * BEAT, .8); add(m, chord(A.map(f => f * 2).concat(110, 55), 2.3), 8.5 * BEAT, .95);
  const run = [440, 523.3, 659.3, 523.3];
  for (let i = 0; i < 34; i++) { const n = run[i % 4] * (i >= 12 && i < 20 ? .8909 : i >= 20 ? .9439 : 1); add(m, env(filt(osc(.12, n, saw), 'lp', 2600), x => Math.exp(-x * 22) * Math.min(1, x * 300)), i * BEAT / 4, .16, i % 2 ? .4 : -.4); if (i % 2) add(m, hat, i * BEAT / 4, .16); }
  for (let i = 0; i < 9; i++) { add(m, low, i * BEAT, .75); if (i % 2) add(m, mid, i * BEAT + BEAT / 2, .4); }
  [0, .25, .5, .75].forEach(x => add(m, mid, (7.5 + x) * BEAT, .5)); add(m, low, 8.5 * BEAT, 1.1);
  return level(reverb(m, { decay: 1.9, wet: .24, bright: 5000 }), -15.5);
}
const whoosh = (s, up = true) => env(filt(noise(s), 'bp', x => (up ? 300 + 3800 * (x / s) ** 2 : 4000 * (1 - x / s) ** 2 + 250), 1.1), (x, d) => Math.sin(Math.PI * x / d) ** 2);

/* ───── 5 · ambiances et bruitages, baissés sous les voix ───── */
const bed = buf(TOTAL), hits = buf(TOTAL);
add(hits, theme(), 0, .9);
const room = fx(real('clavier.ogg'), 'highpass=f=200,lowpass=f=5000'); // rédaction : quelqu'un tape derrière
const studio = (a, b, g) => { for (let x = a; x < b; x += dur(room) - .1) add(bed, fade(cut(room, 0, Math.min(dur(room), b - x)), .4, .4), x, g); };
studio(5.2, z('P7') + .3, .1); studio(c('P8') - .6, c('P12'), .08);
const liveAt = z('P7') + .45, backAt = c('P8') - .85, airport = level(real('aeroport.ogg', { ss: 18, t: backAt - liveAt + 1, af: 'highpass=f=90' }), -21);
add(bed, fade(airport, .5, .25), liveAt + .4, .5);
for (const x of [liveAt, backAt]) { add(hits, whoosh(1.1), x - .1, .75); add(hits, filt(sfx('depart', { ss: 1.5, t: 1.6 }), 'lp', 1500), x + .75, .35); }
const ding = (f, at, g = .3) => { for (const [k, v, d] of [[1, 1, 3.2], [2.01, .3, 6], [3.02, .12, 9]]) add(hits, env(osc(1.6, f * k), x => v * Math.exp(-x * d) * Math.min(1, x * 400)), at, g * .5); };
[[784, 0], [659.3, .32], [523.3, .64]].forEach(([f, d]) => ding(f, liveAt + 1.2 + d, .25)); // carillon d'aéroport
for (const id of ['P4', 'R2', 'R6', 'R7']) add(hits, whoosh(.5), c(id) - .34, .42);
const G1 = sfx('glitch1'), G2 = sfx('glitch2'), G3 = sfx('glitch3'), DOWN = sfx('defaite', { ss: .1, t: 3 }), BAD = sfx('erreur');
add(hits, G1, c('P3') + .7, .45); add(hits, G2, c('P4') + .9, .4);
add(hits, filt(DOWN, 'lp', 1800), c('P5') + 1.5, .4); add(hits, filt(sfx('depart', { ss: 1.5, t: 3 }), 'lp', 700), c('P6'), .5);
add(hits, G1, z('R3') - .35, .5); add(hits, filt(DOWN, 'lp', 2500), z('R3') - .2, .42); // le panneau s'éteint
for (const d of [0, .5]) { const b = fade(osc(.32, 440), .01, .02); add(hits, b, z('R4') + .05 + d, .07); } // tonalité occupée
add(hits, BAD, z('R5') + .05, .4); // carte refusée
const car = (at, f, s, p) => { const b = buf(s); for (const k of [1, 1.26]) add(b, drive(filt(osc(s, f * k, saw), 'bp', 900, .8), 2), 0, .3); add(hits, reverb(fade(b, .012, .05), { decay: 1.2, wet: .3 }), at, .34, p); };
car(c('R6') + .5, 392, .28, -.5); car(c('R6') + 1.05, 330, .6, .6); car(z('R6') + .25, 415, .22, -.2); car(z('R6') + .55, 415, .5, -.2);
add(hits, fade(filt(env(osc(1.3, x => 1900 - 700 * x, saw), x => Math.min(1, x * 5)), 'bp', 2300, 5), .05, .4), c('R7') + .1, .14); // freins du train
add(hits, env(filt(noise(.9), 'hp', 1800), x => Math.exp(-x * 4) * Math.min(1, x * 25)), c('R7') + 1.4, .22);
add(hits, filt(DOWN, 'lp', 2200), z('R9') + .45, .6); // l'aéroport perd le courant
const panic = fx(real('aeroport.ogg', { ss: 24, t: 2.6 }), 'highpass=f=250'); add(hits, fade(level(panic, -17), .3, .3), z('R9') + .6, .55);
for (let i = 0; i < 16; i++) add(hits, env(filt(noise(.09), 'lp', 420 + rnd() * 250), x => Math.exp(-x * 45)), z('R9') + .8 + i * .105, .55, rnd() * 1.6 - .8); // pas de course
add(hits, env(filt(noise(.5), 'bp', 4200, .8), x => Math.sin(Math.min(1, x * 2) * Math.PI) * (.6 + .4 * Math.sin(x * 90))), z('P8') + .25, .3); // feuille de papier
const dark = sfx('ambiance', { ss: 5, t: END - c('P9') }); add(bed, fade(dark, 2.5, .05), c('P9'), 1.5);
add(hits, filt(sfx('depart', { ss: 1.5, t: 3 }), 'lp', 400), c('P10'), .55); add(hits, filt(sfx('depart', { ss: 1.5, t: 3 }), 'lp', 400), z('P11') + .1, .7);
[[c('P12') - .5, G1, .35], [z('P13') - .12, G3, .75], [z('P14') + .1, G2, .5], [z('P15') + .02, G1, .7], [c('P16') + .55, G3, .65]].forEach(([x, g, v]) => add(hits, g, x, v));
add(hits, filt(DOWN, 'lp', 1500), z('P13'), .35);
const snow = level(sfx('parasites', { t: 3.5 }), -18); add(hits, env(snow, (x, d) => Math.min(1, x * 200) * (x > d - .1 ? (d - x) * 10 : 1)), END, .9);
add(hits, sfx('depart', { ss: 1.5, t: 2 }), END, .45);
let p = 0; add(hits, gen(.35, x => { p += TAU * (2200 * Math.exp(-x * 14) + 30) / SR; return Math.sin(p) * Math.exp(-x * 9); }), END + 3.48, .3); // télé qui s'éteint

const speak = new Float32Array(voice[0].length); let g = 0; // le fond baisse tout seul quand quelqu'un parle
for (let i = 0; i < speak.length; i++) { const a = Math.max(Math.abs(voice[0][i]), Math.abs(hall[0][i])) > .01 ? 1 : 0; g += (a - g) * (a > g ? .0006 : .00005); speak[i] = g; }
const out = buf(TOTAL);
for (const k of [0, 1]) for (let i = 0; i < out[k].length; i++) out[k][i] = (i / SR < END ? studioWet[k][i] + hallWet[k][i] * 1.05 : 0) + bed[k][i] * (1 - .5 * speak[i]) + hits[k][i] * (1 - .45 * speak[i]);

/* ───── 6 · cassette VHS : pleurage, saturation, souffle, ronflement, pertes de bande, petit haut-parleur de télé ───── */
// Pleurage : un retard qui varie (moins de 10 ms), donc les bouches restent synchronisées.
function wow(b) {
  const L = b[0].length, o = b.map(() => new Float32Array(L));
  for (let i = 0; i < L; i++) {
    const x = i / SR, e = vhsAt(x), d = SR * (.0062 + .0017 * Math.sin(TAU * .63 * x) + .0005 * Math.sin(TAU * 1.7 * x + 2) + .00004 * Math.sin(TAU * 8.7 * x) + e * .0022 * Math.sin(TAU * 2.6 * x));
    const p = i - d, k = Math.floor(p), f = p - k; if (k < 0) continue;
    for (const ch of [0, 1]) o[ch][i] = b[ch][k] * (1 - f) + b[ch][k + 1] * f;
  }
  return o;
}
let tape = level(wow(out), -17, -1.3);
tape = drive(tape.map(x => x.map(v => v * 1.5)), 1.35);
tape = filt(filt(tape, 'hp', 120), 'lp', x => 5600 - 3300 * vhsAt(x)); // l'aigu disparaît quand la bande se froisse
const hiss = filt(filt(noise(TOTAL), 'hp', 900), 'lp', 6000), scratch = filt(noise(TOTAL), 'bp', 2100, .6);
let drop = 1, dropTo = 1, next = 2;
const worn = buf(TOTAL);
for (let i = 0; i < worn[0].length; i++) {
  const x = i / SR, e = vhsAt(x);
  if (x >= next) { dropTo = dropTo < 1 ? 1 : .5 + rnd() * .25; next = x + (dropTo < 1 ? .03 + rnd() * .05 : e > .3 ? .05 + rnd() * .15 : 1.2 + rnd() * 2.4); }
  drop += (dropTo - drop) * .002;
  const buzz = ((x * 50) % 1) < .05 ? 1 : 0; // têtes du magnétoscope, 50 fois par seconde
  for (const k of [0, 1]) worn[k][i] = tape[k][i] * drop * (1 - .3 * e) + hiss[k][i] * (.013 + .05 * e) + scratch[k][i] * (e * e * .3 * (.35 + .65 * buzz) + buzz * .006)
    + .007 * Math.sin(TAU * 50 * x) + .004 * Math.sin(TAU * 150 * x);
}
const speaker = fx(worn, 'highpass=f=150,equalizer=f=420:t=q:w=1.2:g=3,equalizer=f=1500:t=q:w=1.4:g=3.5,equalizer=f=3200:t=q:w=2:g=-3,lowpass=f=6200,extrastereo=m=0.25,acompressor=threshold=0.12:ratio=3:attack=8:release=140');
// allumage : clac de l'interrupteur, puis bourdonnement du tube
const on = buf(1.2); add(on, env(filt(noise(.05), 'bp', 1500, .8), x => Math.exp(-x * 90)), 0, 1.2);
add(on, env(osc(1.1, 100, saw), x => Math.min(1, x * 40) * Math.exp(-x * 4)), .03, .22);
add(speaker, filt(on, 'lp', 2600), .02, .9);
const gain = speaker.map(x => x.map((v, i) => i / SR > END + 3.75 ? v * Math.max(0, 1 - (i / SR - END - 3.75) * 12) : v)); // la télé est éteinte : plus de souffle
save(level(fade(gain, .002, .1), -17, -1.3), path.join(DIR, 'news.wav'));
writeFileSync(path.join(DIR, 'news-data.js'), 'window.NEWS = ' + JSON.stringify({ total: TOTAL, end: END, live: liveAt, back: backAt, vhs: VHS.map(v => v.map(x => +x.toFixed(3))), cues, mouth }, null, 1) + ';\n');
console.log('durée', TOTAL.toFixed(1), 's ; coupure à', END.toFixed(1)); console.log(Object.entries(cues).map(([k, v]) => k + '=' + v.a.toFixed(1)).join(' ')); console.log(mouth.P2, mouth.R6);
