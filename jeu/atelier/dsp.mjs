// Petits outils audio (48 kHz, stéréo) : charger, mélanger, filtrer, réverbérer, enregistrer. ffmpeg lit et écrit les fichiers.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
export const DIR = path.dirname(fileURLToPath(import.meta.url)), SR = 48000;
export const MEDIA = path.join(DIR, '..', 'public', 'media');
export const TAU = Math.PI * 2;
let seed = 1234567;
export const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
export const n = s => Math.max(0, Math.round(s * SR));
export const buf = s => [new Float32Array(n(s)), new Float32Array(n(s))];
export const dur = b => b[0].length / SR;
export const db = x => 10 ** (x / 20);

function unpack(o) {
  const f = new Float32Array(o.buffer.slice(o.byteOffset, o.byteOffset + o.byteLength)), b = [new Float32Array(f.length >> 1), new Float32Array(f.length >> 1)];
  for (let i = 0; i < b[0].length; i++) { b[0][i] = f[2 * i]; b[1][i] = f[2 * i + 1]; }
  return b;
}
function raw(b) {
  const f = new Float32Array(b[0].length * 2);
  for (let i = 0; i < b[0].length; i++) { f[2 * i] = b[0][i]; f[2 * i + 1] = b[1][i]; }
  return Buffer.from(f.buffer);
}
const PCM = ['-ac', '2', '-ar', String(SR), '-f', 'f32le'];
export function load(file, { ss = 0, t, af } = {}) {
  const a = ['-v', 'error', '-i', path.join(DIR, file), '-ss', String(ss)];
  if (t) a.push('-t', String(t));
  if (af) a.push('-af', af);
  return unpack(execFileSync('ffmpeg', [...a, ...PCM, '-'], { maxBuffer: 2 ** 30 }));
}
export function fx(b, af) { // passe un son dans un filtre ffmpeg
  return unpack(execFileSync('ffmpeg', ['-v', 'error', '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-i', '-', '-af', af, ...PCM, '-'], { input: raw(b), maxBuffer: 2 ** 30 }));
}

export function gen(s, fn) {
  const b = buf(s);
  for (let i = 0; i < b[0].length; i++) { const v = fn(i / SR, i); if (Array.isArray(v)) { b[0][i] = v[0]; b[1][i] = v[1]; } else b[0][i] = b[1][i] = v; }
  return b;
}
export const noise = s => gen(s, () => [rnd() * 2 - 1, rnd() * 2 - 1]);
export function add(dst, src, at = 0, g = 1, pan = 0) {
  const o = n(at), gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan), m = Math.min(src[0].length, dst[0].length - o);
  for (let i = 0; i < m; i++) { dst[0][o + i] += src[0][i] * gl; dst[1][o + i] += src[1][i] * gr; }
  return dst;
}
export function env(b, fn) {
  const d = dur(b);
  for (let i = 0; i < b[0].length; i++) { const g = fn(i / SR, d); b[0][i] *= g; b[1][i] *= g; }
  return b;
}
export const fade = (b, a = .005, z = .02) => env(b, (t, d) => Math.min(1, a ? t / a : 1, z ? Math.max(0, d - t) / z : 1));
export const cut = (b, a, z) => b.map(c => c.slice(n(a), z === undefined ? undefined : n(z)));
export const drive = (b, g) => b.map(c => c.map(x => Math.tanh(x * g)));
export function speed(b, r) { // r < 1 : plus lent et plus grave ; r peut varier dans le temps
  const L = [], R = []; let p = 0, i = 0;
  while (p < b[0].length - 1) {
    const k = Math.floor(p), f = p - k;
    L.push(b[0][k] * (1 - f) + b[0][k + 1] * f); R.push(b[1][k] * (1 - f) + b[1][k + 1] * f);
    p += typeof r === 'function' ? Math.max(.02, r(i++ / SR)) : r;
  }
  return [Float32Array.from(L), Float32Array.from(R)];
}
export function filt(b, type, freq, q = .707) { // filtre passe-bas / passe-haut / passe-bande, fréquence fixe ou variable
  return b.map(x => {
    const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
    for (let i = 0; i < x.length; i++) {
      if (i === 0 || (i % 32 === 0 && typeof freq === 'function')) {
        const f = Math.min(SR * .45, Math.max(15, typeof freq === 'function' ? freq(i / SR) : freq));
        const w = TAU * f / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al;
        if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; }
        else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -1 - c; b2 = b0; }
        else { b0 = al; b1 = 0; b2 = -al; }
        b0 /= a0; b1 /= a0; b2 /= a0; a1 = -2 * c / a0; a2 = (1 - al) / a0;
      }
      const v = b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v;
    }
    return y;
  });
}
function fft(re, im, inv) {
  const N = re.length;
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let s = re[i]; re[i] = re[j]; re[j] = s; s = im[i]; im[i] = im[j]; im[j] = s; }
  }
  for (let len = 2; len <= N; len *= 2) {
    const h = len / 2, cs = new Float64Array(h), sn = new Float64Array(h);
    for (let k = 0; k < h; k++) { const a = TAU / len * k * (inv ? 1 : -1); cs[k] = Math.cos(a); sn[k] = Math.sin(a); }
    for (let i = 0; i < N; i += len) for (let k = 0; k < h; k++) {
      const a = i + k, c = a + h, r = re[c] * cs[k] - im[c] * sn[k], m = re[c] * sn[k] + im[c] * cs[k];
      re[c] = re[a] - r; im[c] = im[a] - m; re[a] += r; im[a] += m;
    }
  }
  if (inv) for (let i = 0; i < N; i++) { re[i] /= N; im[i] /= N; }
}
function convolve(x, h) {
  let N = 1; while (N < x.length + h.length) N *= 2;
  const a = new Float64Array(N), b = new Float64Array(N), c = new Float64Array(N), d = new Float64Array(N);
  a.set(x); c.set(h); fft(a, b); fft(c, d);
  for (let i = 0; i < N; i++) { const r = a[i] * c[i] - b[i] * d[i]; b[i] = a[i] * d[i] + b[i] * c[i]; a[i] = r; }
  fft(a, b, true);
  return Float32Array.from(a.subarray(0, x.length + h.length));
}
// réverbération : pièce simulée (premiers échos, puis une queue de plus en plus sourde)
export function reverb(b, { decay = 2, wet = .3, pre = .015, bright = 6000, dark = 900 } = {}) {
  let ir = gen(decay * 1.1 + pre, t => { if (t < pre) return 0; const e = 10 ** (-3 * (t - pre) / decay); return [(rnd() * 2 - 1) * e, (rnd() * 2 - 1) * e]; });
  ir = filt(filt(ir, 'lp', t => dark + (bright - dark) * Math.exp(-t * 4 / decay)), 'hp', 90);
  for (let k = 0; k < 9; k++) ir[k % 2][n(pre + .004 + rnd() * .06)] += (.9 - k * .08) * (rnd() < .5 ? -1 : 1);
  let e = 0; for (const v of ir[0]) e += v * v;
  const g = wet / Math.sqrt(e), out = buf(dur(b) + dur(ir));
  for (const c of [0, 1]) {
    const w = convolve(b[c], ir[c]);
    for (let i = 0; i < Math.min(w.length, out[c].length); i++) out[c][i] = w[i] * g;
    for (let i = 0; i < b[c].length; i++) out[c][i] += b[c][i];
  }
  return out;
}
export const peak = b => { let m = 1e-9; for (const c of b) for (const v of c) m = Math.max(m, Math.abs(v)); return m; };
export function norm(b, d = -1.5) { const g = db(d) / peak(b); return b.map(c => c.map(v => v * g)); }
export function rms(b) { // niveau moyen, sans compter les silences
  const w = n(.05); let s = 0, k = 0;
  for (let i = 0; i + w <= b[0].length; i += w) {
    let e = 0; for (let j = i; j < i + w; j++) e += (b[0][j] ** 2 + b[1][j] ** 2) / 2;
    e /= w; if (e > 1e-5) { s += e; k++; }
  }
  return 10 * Math.log10(s / Math.max(1, k) + 1e-12);
}
export function level(b, target = -19, ceil = -1.5) { // même volume perçu partout, limiteur doux contre la saturation
  const g = db(target - rms(b)), c = db(ceil), kn = c * .7;
  return b.map(x => x.map(v => { v *= g; const a = Math.abs(v); return a <= kn ? v : Math.sign(v) * (kn + (c - kn) * Math.tanh((a - kn) / (c - kn))); }));
}
export function loop(b, x) { // boucle sans coupure : la fin se fond dans le début
  const k = n(x), L = b[0].length - k;
  return b.map(c => { const o = c.slice(0, L); for (let i = 0; i < k; i++) { const a = i / k * Math.PI / 2; o[i] = c[i] * Math.sin(a) + c[L + i] * Math.cos(a); } return o; });
}
export function wrap(b, s) { // boucle : ce qui dépasse (réverbération) revient au début
  const L = n(s);
  return b.map(c => { const o = new Float32Array(L); for (let i = 0; i < c.length; i++) o[i % L] += c[i]; return o; });
}
export function save(b, name, q) {
  const file = path.isAbsolute(name) ? name : path.join(MEDIA, name), ext = path.extname(file);
  const enc = ext === '.ogg' ? ['-c:a', 'libvorbis', '-q:a', String(q || 5)] : ext === '.mp3' ? ['-c:a', 'libmp3lame', '-b:a', q || '128k'] : ['-c:a', 'pcm_s16le'];
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', String(SR), '-i', '-', '-map_metadata', '-1', ...enc, file], { input: raw(b) });
  console.log(`${path.basename(file).padEnd(24)} ${dur(b).toFixed(2).padStart(6)} s   crête ${(20 * Math.log10(peak(b))).toFixed(1)} dB   moyen ${rms(b).toFixed(1)} dB`);
}
