// Passe le dessin animé propre (news-propre.mp4) sur une vieille télé (tele.html), puis ajoute le son.
// Résultat : news.mp4 (1080p avec le son, écran principal) et news-mini.mp4 (720p muet, autres PC : économise ngrok).
// Lancer : node 5-tele.mjs            → vidéos complètes
//          node 5-tele.mjs --test 6,12,30 dossier   → quelques images seulement
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readdirSync, rmSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIR, MEDIA } from './dsp.mjs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9346, FPS = 24;
const CLEAN = path.join(DIR, 'news-propre.mp4'), tmp = mkdtempSync(path.join(os.tmpdir(), 'tele-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]);
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(tmp, 'profil')}`, '--allow-file-access-from-files', '--no-first-run',
  '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }

async function page() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Page.navigate', { url: pathToFileURL(path.join(DIR, 'tele.html')).href }); await sleep(1500);
  return async (src, t, frame, out) => {
    const call = send('Runtime.evaluate', { expression: `tele(${JSON.stringify(pathToFileURL(src).href)}, ${t}, ${frame})`, awaitPromise: true, returnByValue: true });
    const r = await Promise.race([call, sleep(15000).then(() => null)]);
    if (!r) throw new Error(`image ${frame} : le navigateur ne répond plus`);
    if (r.result.exceptionDetails) throw new Error(`image ${frame} : ${r.result.exceptionDetails.exception?.description}`);
    writeFileSync(out, Buffer.from(r.result.result.value.split(',')[1], 'base64'));
  };
}
try {
  const i = process.argv.indexOf('--test');
  if (i > 0) {
    const out = process.argv[i + 2]; mkdirSync(out, { recursive: true }); const draw = await page();
    for (const t of process.argv[i + 1].split(',')) {
      const f = path.join(tmp, `p${t}.png`), a = Date.now(); ff('-ss', t, '-i', CLEAN, '-frames:v', '1', f);
      const b = Date.now(); await draw(f, +t, Math.round(t * FPS), path.join(out, `v${t}.jpg`)); console.log(t, b - a, '+', Date.now() - b, 'ms');
    }
  } else {
    const start = Date.now(); ff('-i', CLEAN, '-q:v', '2', path.join(tmp, 'p%05d.jpg'));
    const list = readdirSync(tmp).filter(f => /^p\d+\.jpg$/.test(f)).sort(); let next = 0, done = 0;
    await Promise.all([0, 1, 2].map(async () => {
      let draw = await page();
      while (next < list.length) {
        const f = next++, out = path.join(tmp, `v${String(f).padStart(5, '0')}.jpg`);
        for (let tries = 1; ; tries++) {
          try { await draw(path.join(tmp, list[f]), (f / FPS).toFixed(5), f, out); break; }
          catch (e) { if (tries === 3) throw e; console.log(e.message, '→ nouvel essai'); draw = await page(); }
        }
        if (++done % 300 === 0) console.log(`${done}/${list.length} images, ${Math.round((Date.now() - start) / 1000)} s`);
      }
    }));
    console.log('images prêtes, montage…');
    const v = ['-framerate', String(FPS), '-i', path.join(tmp, 'v%05d.jpg')], x = ['-pix_fmt', 'yuv420p', '-g', '48', '-movflags', '+faststart'];
    ff(...v, '-i', path.join(DIR, 'news.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '23', '-maxrate', '5000k', '-bufsize', '10000k', ...x, '-c:a', 'aac', '-b:a', '160k', '-ar', '48000', '-shortest', path.join(MEDIA, 'news.mp4'));
    ff(...v, '-vf', 'scale=1280:720:flags=area', '-c:v', 'libx264', '-preset', 'medium', '-crf', '28', '-maxrate', '900k', '-bufsize', '1800k', ...x, '-an', path.join(MEDIA, 'news-mini.mp4'));
    ff('-ss', '6.5', '-i', path.join(MEDIA, 'news.mp4'), '-frames:v', '1', '-vf', 'scale=1280:-1', '-q:v', '5', path.join(MEDIA, 'news.jpg'));
    console.log('vidéos prêtes,', Math.round((Date.now() - start) / 1000), 's');
  }
} finally { chrome.kill(); await sleep(800); try { rmSync(tmp, { recursive: true, force: true }); } catch {} }
process.exit(0);
