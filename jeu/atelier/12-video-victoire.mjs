// Filme victoire.html image par image (60 par seconde) : NOVA s'éteint, la fête et les crédits. À refaire si une image, un texte ou un horaire change.
// Lancer (après 9 et 11) : node 12-video-victoire.mjs            → les 3 vidéos (long)
//                          node 12-video-victoire.mjs --test 9,34.8,100 dossier   → quelques images seulement
// Résultat, dans ../public/media : victoire.mp4 (1080p, écran principal) et victoire-mini.mp4 (720p, autres PC : économise ngrok), muettes : le jeu joue
// victoire.mp3 et generique.mp3. Dans ../prive : victoire-complete.mp4, avec le son. Elle contient la musique d'ATLUS : ne pas la mettre en ligne.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync, existsSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { DIR, MEDIA } from './dsp.mjs';

const W = createRequire(import.meta.url)('../public/ending.js').win, TOTAL = W.end + W.credits.over;
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', PORT = 9348, FPS = 60, BROWSERS = 4, TABS = 2; // plusieurs Chrome : chacun a son propre moteur de dessin
const tmp = mkdtempSync(path.join(os.tmpdir(), 'victoire-')), sleep = ms => new Promise(r => setTimeout(r, ms)), all = [];
async function browser(n) {
  all.push(spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT + n}`, `--user-data-dir=${path.join(tmp, 'profil' + n)}`, '--allow-file-access-from-files', '--hide-scrollbars', '--no-first-run',
    '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows', 'about:blank'], { stdio: 'ignore' }));
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT + n}/json/version`); return; } catch { await sleep(200); } }
}
async function page(n = 0) {
  const t = await (await fetch(`http://127.0.0.1:${PORT + n}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const wait = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { wait.get(m.id)(m); wait.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(path.join(DIR, 'victoire.html')).href }); await sleep(1500);
  return async (t, file) => {
    const r = await send('Runtime.evaluate', { expression: `renderAt(${t}); new Promise(r => { requestAnimationFrame(() => r(1)); setTimeout(() => r(1), 300); })`, awaitPromise: true });
    if (r.result.exceptionDetails) throw new Error(`t=${t} : ${r.result.exceptionDetails.exception?.description}`);
    const s = await send('Page.captureScreenshot', { format: 'jpeg', quality: 94 });
    writeFileSync(file, Buffer.from(s.result.data, 'base64'));
  };
}
try {
  const i = process.argv.indexOf('--test');
  if (i > 0) {
    const out = process.argv[i + 2]; mkdirSync(out, { recursive: true }); await browser(0); const shoot = await page();
    for (const t of process.argv[i + 1].split(',')) { const a = Date.now(); await shoot(+t, path.join(out, `t${t}.jpg`)); console.log(t, Date.now() - a, 'ms'); }
  } else {
    const count = Math.ceil(TOTAL * FPS), start = Date.now(); let next = 0, done = 0;
    for (let n = 0; n < BROWSERS; n++) await browser(n);
    await Promise.all(Array.from({ length: BROWSERS * TABS }, async (_, w) => {
      let shoot = await page(w % BROWSERS);
      while (next < count) {
        const f = next++, file = path.join(tmp, `f${String(f).padStart(5, '0')}.jpg`);
        for (let tries = 1; ; tries++) { // un onglet peut se figer : on recommence dans un nouvel onglet
          const ok = await Promise.race([shoot((f / FPS).toFixed(5), file).then(() => true), sleep(15000).then(() => false)]);
          if (ok) break;
          if (tries === 4) throw new Error(`image ${f} impossible à capturer`);
          console.log(`image ${f} : onglet figé, nouvel essai`); shoot = await page(w % BROWSERS);
        }
        if (++done % 1000 === 0) console.log(`${done}/${count} images, ${Math.round((Date.now() - start) / 1000)} s`);
      }
    }));
    console.log('images prêtes, montage…');
    const ff = (...a) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...a]), film = ['-framerate', String(FPS), '-i', path.join(tmp, 'f%05d.jpg')], opt = ['-pix_fmt', 'yuv420p', '-movflags', '+faststart'];
    const big = path.join(MEDIA, 'victoire.mp4'), mini = path.join(MEDIA, 'victoire-mini.mp4'), PRIVATE = path.join(DIR, '..', 'prive'), song = path.join(PRIVATE, 'generique.mp3'), full = path.join(PRIVATE, 'victoire-complete.mp4');
    // moins de 100 Mo (limite de GitHub) ; une image clé par seconde pour reprendre au bon endroit si la page est rechargée
    ff(...film, '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '20', '-maxrate', '3800k', '-bufsize', '7600k', '-g', '60', ...opt, '-an', big);
    ff(...film, '-vf', 'fps=30,scale=1280:720:flags=area', '-c:v', 'libx264', '-preset', 'slow', '-tune', 'animation', '-crf', '27', '-maxrate', '800k', '-bufsize', '1600k', '-g', '60', ...opt, '-an', mini);
    if (existsSync(song)) { // version à regarder en dehors du jeu : qualité plus haute, avec les deux sons
      mkdirSync(PRIVATE, { recursive: true });
      ff(...film, '-i', path.join(MEDIA, 'victoire.mp3'), '-i', song, '-filter_complex', `[2:a]adelay=${Math.round(W.lead * 1000)}:all=1[m];[1:a][m]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95:level=0[a]`,
        '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-tune', 'animation', '-crf', '17', '-g', '120', ...opt, '-c:a', 'aac', '-b:a', '224k', '-ar', '48000', '-t', TOTAL.toFixed(3), full);
    } else console.log('../prive/generique.mp3 absent : pas de version complète avec le son');
    for (const f of [big, mini, full]) if (existsSync(f)) console.log(`${path.basename(f)} : ${(statSync(f).size / 1e6).toFixed(1)} Mo`);
    console.log('prêt,', Math.round((Date.now() - start) / 1000), 's');
  }
} finally { all.forEach(c => c.kill()); await sleep(1200); try { rmSync(tmp, { recursive: true, force: true }); } catch {} }
process.exit(0);
