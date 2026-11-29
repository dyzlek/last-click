// Outils communs à 6-resistance.mjs et 7-tension.mjs : sons de base, voix des résistants, décompte de NOVA.
// Voix : fichiers ElevenLabs s'ils existent dans voix/ (resistant-a.mp3, resistant-b.mp3, decompte.mp3), sinon la voix
// anglaise de Windows (Zira), déguisée. Une phrase par ligne, une vraie pause entre les phrases.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { DIR, SR, TAU, rnd, n, buf, dur, load, fx, gen, noise, add, env, fade, cut, drive, filt, reverb, norm, level } from './dsp.mjs';

export const R = createRequire(import.meta.url)('../public/resistance.js');
export const media = f => load('../public/media/' + f);
export const osc = (s, f, shape = Math.sin) => { let p = rnd() * TAU; return gen(s, t => { p += TAU * (typeof f === 'function' ? f(t) : f) / SR; return shape(p); }); };
export const saw = p => 2 * ((p / TAU) % 1) - 1;
export const hit = (f = 70, s = .5) => { let p = 0; return gen(s, t => { p += TAU * (f * .55 + f * 1.6 * Math.exp(-t * 28)) / SR; return Math.sin(p) * Math.exp(-t * 8) * Math.min(1, t * 500); }); };
export const big = reverb(drive((() => { const b = buf(1.6); add(b, hit(62, 1.6), 0, 1); add(b, env(filt(noise(.4), 'lp', 1500), t => Math.exp(-t * 16)), 0, .7); return b; })(), 1.6), { decay: 2.2, wet: .35, bright: 2600, dark: 300 });
export const reverse = b => b.map(c => c.slice().reverse());

/* ───── trouver les phrases ───── */
function trim(b, th = .012) { // enlève le silence au début et à la fin
  const w = n(.01), loud = i => { for (let j = i; j < Math.min(i + w, b[0].length); j++) if (Math.abs(b[0][j]) > th) return true; return false; };
  let a = 0, z = b[0].length - w; while (a < z && !loud(a)) a += w; while (z > a && !loud(z)) z -= w;
  return fade(cut(b, Math.max(0, a / SR - .03), Math.min(dur(b), (z + w) / SR + .1)), .01, .05);
}
// Coupe un enregistrement en phrases. ElevenLabs raccourcit les pauses (parfois plus courtes qu'à l'intérieur d'une phrase) :
// parmi toutes les coupes possibles, on garde celle où la durée de chaque morceau colle le mieux à la longueur de son texte,
// avec une préférence pour les longues pauses.
export function split(b, texts) {
  b = norm(b, -2);
  const w = n(.01), len = b[0].length, count = texts.length, gaps = []; let start = -1, seen = false;
  for (let i = 0; i + w <= len; i += w) {
    let m = 0; for (let j = i; j < i + w; j++) m = Math.max(m, Math.abs(b[0][j]));
    if (m < .012) { if (start < 0) start = i; } else { if (seen && start >= 0 && i - start >= n(.12)) gaps.push([start, i]); start = -1; seen = true; }
  }
  if (gaps.length < count - 1) throw new Error(`${count} phrases attendues, seulement ${gaps.length + 1} trouvées : il faut une pause entre les phrases.`);
  const whole = trim(b), voiced = dur(whole) - gaps.reduce((t, [x, y]) => t + (y - x) / SR, 0), size = texts.map(t => t.replace(/[^a-z]/gi, '').length + 2);
  const rate = voiced / size.reduce((x, y) => x + y, 0), mid = gaps.map(([x, y]) => (x + y) / 2 / SR), from = [0, ...gaps.map(g => g[1] / SR)], to = [...gaps.map(g => g[0] / SR), dur(b)];
  const speech = (i, j) => { let t = 0; for (let k = i; k <= j; k++) t += to[k] - from[k]; return t; }; // sans les pauses internes
  const typical = gaps.map(([x, y]) => (y - x) / SR).sort((x, y) => y - x)[Math.floor((count - 1) / 2)];
  let best = { cost: Infinity }, second = Infinity;
  const search = (k, first, cost, ends) => { // k : phrase en cours, first : premier morceau
    if (cost >= second) return;
    const fit = j => Math.log(speech(first, j) / (rate * size[k])) ** 2;
    if (k === count - 1) { cost += fit(gaps.length); if (cost < best.cost) { second = best.cost; best = { cost, ends }; } else second = Math.min(second, cost); return; }
    for (let j = first; gaps.length - j >= count - 1 - k; j++) search(k + 1, j + 1, cost + fit(j) - .12 * Math.log((gaps[j][1] - gaps[j][0]) / SR / typical), [...ends, j]);
  };
  search(0, 0, 0, []);
  if (second - best.cost < .15) console.log(`!! Deux coupes possibles se ressemblent (écart ${(second - best.cost).toFixed(2)}) : écouter le résultat`);
  const edges = [0, ...best.ends.map(j => mid[j]), dur(b)];
  const parts = texts.map((_, i) => trim(cut(b, edges[i], edges[i + 1])));
  if (process.env.COUPES) texts.forEach((t, i) => console.log(`   ${edges[i].toFixed(2).padStart(5)} → ${edges[i + 1].toFixed(2).padStart(5)}  (${dur(parts[i]).toFixed(2)} s)  ${t}`), console.log(`   écart avec la deuxième meilleure coupe : ${(second - best.cost).toFixed(2)}`));
  return parts;
}
function windows(texts) { // voix de Windows, enregistrée dans des fichiers temporaires
  const dir = path.join(DIR, 'morceaux', 'windows'); mkdirSync(dir, { recursive: true });
  const list = path.join(dir, 'textes.txt'), script = path.join(dir, 'lire.ps1'); writeFileSync(list, '﻿' + texts.join('\r\n'));
  writeFileSync(script, '﻿' + `Add-Type -AssemblyName System.Speech
$s = New-Object System.Speech.Synthesis.SpeechSynthesizer
$s.SelectVoiceByHints('Female', 'Adult', 0, [Globalization.CultureInfo]'en-US')
$i = 0
Get-Content -LiteralPath (Join-Path $PSScriptRoot 'textes.txt') -Encoding UTF8 | ForEach-Object { $s.SetOutputToWaveFile((Join-Path $PSScriptRoot "$i.wav")); $s.Speak($_); $i++ }
$s.SetOutputToNull(); $s.Dispose()`);
  execFileSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script]);
  const out = texts.map((_, i) => trim(norm(load(`morceaux/windows/${i}.wav`), -2)));
  rmSync(dir, { recursive: true });
  return out;
}
function speak(file, texts) { // [phrases, true si vraie voix ElevenLabs]
  const real = existsSync(path.join(DIR, 'voix', file));
  console.log(`${file} : ${real ? 'voix ElevenLabs' : 'absent, voix de Windows déguisée'}`);
  return [real ? split(load('voix/' + file), texts) : windows(texts), real];
}

/* ───── la Résistance : voix masquée dans un talkie-walkie, mais qu'on comprend ───── */
const RADIO = 'highpass=f=260,highpass=f=220,lowpass=f=3900,equalizer=f=2300:t=q:w=1:g=4,acompressor=threshold=-24dB:ratio=5:attack=3:release=80:makeup=3';
export function resistance() {
  const out = [];
  for (const who of ['A', 'B']) {
    const lines = R.lines.filter(l => l.who === who), [parts, real] = speak(`resistant-${who.toLowerCase()}.mp3`, lines.map(l => l.text.replace(/[“”]/g, '').replace('’', "'")));
    lines.forEach((line, i) => {
      let v = parts[i];
      // ElevenLabs : les deux voix ont la même hauteur (140 Hz), on les écarte un peu ; Windows : A grave, B presque naturelle
      v = fx(v, `rubberband=pitch=${real ? (who === 'A' ? .91 : 1.08) : (who === 'A' ? .74 : .94)}:pitchq=quality`);
      const room = line.len - .4; // la phrase doit finir avant la suivante
      if (dur(v) > room) { const k = dur(v) / room; v = fx(v, `rubberband=tempo=${k.toFixed(3)}:pitchq=quality`); console.log(`   accélérée × ${k.toFixed(2)} : ${line.text}`); }
      v = drive(fx(v, RADIO), 1.5);
      if (who === 'B' && !real) { const ring = env(filt(v.map(c => c.slice()), 'hp', 700), t => Math.sin(TAU * 48 * t)); v = add(v, ring, 0, .3); } // petit effet robot
      out.push({ ...line, voice: level(v, -18) });
    });
  }
  return out.sort((a, b) => a.at - b.at);
}

/* ───── NOVA compte : voix très grave, précédée d'un souffle à l'envers ───── */
const WORDS = ['Ten.', 'Nine.', 'Eight.', 'Seven.', 'Six.', 'Five.', 'Four.', 'Three.', 'Two.', 'One.', 'Go.'];
export function countdown() { // { 10: son, …, 1: son, 0: « Go » } ; la voix commence à PRE secondes
  const [parts] = speak('decompte.mp3', WORDS), out = {};
  parts.forEach((p, i) => {
    const v = fx(p, 'rubberband=pitch=0.66:pitchq=quality'), low = fx(p, 'rubberband=pitch=0.46:pitchq=quality'), b = buf(dur(v) + .1);
    add(b, v, 0, 1); add(b, drive(low, 2.4), .008, .75); add(b, low, .03, .35, -.8); add(b, low, .042, .35, .8);
    add(b, env(filt(v.map(c => c.slice()), 'hp', 500), t => Math.sin(TAU * 37 * t)), 0, .4);
    const wet = reverb(fx(b, 'highpass=f=45,equalizer=f=2600:t=q:w=1.2:g=6,acompressor=threshold=-20dB:ratio=4:attack=4:release=90:makeup=2'), { decay: 2, wet: .3, bright: 4200, dark: 500 });
    const ghost = reverse(reverb(cut(b, 0, Math.min(.3, dur(b))), { decay: .9, wet: 1.3 })), k = Math.min(PRE, dur(ghost)), whole = buf(PRE + dur(wet));
    add(whole, fade(cut(ghost, dur(ghost) - k), .25, .02), PRE - k, .4); add(whole, wet, PRE, 1);
    out[10 - i] = norm(whole, -2);
  });
  return out;
}
export const PRE = .45;
