// Filme news.html image par image (Chrome sans fenêtre) : news-propre.mp4, sans son ni effet. Ensuite : node 5-tele.mjs
// Lancer : node 4-video.mjs            → vidéo complète
//          node 4-video.mjs --test 6,12,30 dossier   → quelques images seulement
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIR } from './dsp.mjs';

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9344, FPS = 24, WORKERS = 5;
const tmp = mkdtempSync(path.join(os.tmpdir(), 'news-')), sleep = ms => new Promise(r => setTimeout(r, ms));
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${path.join(tmp, 'profil')}`, '--allow-file-access-from-files', '--hide-scrollbars', '--no-first-run',
  '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' });
for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/json/version`); break; } catch { await sleep(200); } }

async function page() {
  const t = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.join(DIR, 'news.html')).href + '?t=0' }); await sleep(1500);
  return async (t, file) => {
    const r = await send('Runtime.evaluate', { expression: `renderAt(${t}); new Promise(r => { requestAnimationFrame(() => r(1)); setTimeout(() => r(1), 300); })`, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(`t=${t} : ${r.result.exceptionDetails.exception?.description}`);
    const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 95 });
    writeFileSync(file, Buffer.from(s.result.data, 'base64'));
  };
}
try {
  const i = process.argv.indexOf('--test');
  if (i > 0) {
    const out = process.argv[i + 2]; mkdirSync(out, { recursive: true }); const shoot = await page();
    for (const t of process.argv[i + 1].split(',')) { const a = Date.now(); await shoot(+t, path.join(out, `t${t}.jpg`)); console.log(t, Date.now() - a, 'ms'); }
  } else {
    const total = JSON.parse(readFileSync(path.join(DIR, 'news-data.js'), 'utf8').replace(/^window\.NEWS = /, '').replace(/;\s*$/, '')).total, count = Math.ceil(total * FPS);
    let next = 0, done = 0; const start = Date.now();
    await Promise.all(Array.from({ length: WORKERS }, async () => {
      let shoot = await page();
      while (next < count) {
        const f = next++, file = path.join(tmp, `f${String(f).padStart(5, '0')}.jpg`);
        for (let tries = 1; ; tries++) { // un onglet en arrière-plan peut se figer : on recommence dans un nouvel onglet
          const ok = await Promise.race([shoot((f / FPS).toFixed(5), file).then(() => true), sleep(8000).then(() => false)]);
          if (ok) break;
          if (tries === 4) throw new Error(`image ${f} impossible à capturer`);
          console.log(`image ${f} : onglet figé, nouvel essai`); shoot = await page();
        }
        if (++done % 200 === 0) console.log(`${done}/${count} images, ${Math.round((Date.now() - start) / 1000)} s`); }
    }));
    console.log('images prêtes, montage…');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(tmp, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', '-g', '24', path.join(DIR, 'news-propre.mp4')]);
    console.log('news-propre.mp4 prêt,', Math.round((Date.now() - start) / 1000), 's');
  }
} finally { chrome.kill(); await sleep(800); try { rmSync(tmp, { recursive: true, force: true }); } catch {} }
process.exit(0);
