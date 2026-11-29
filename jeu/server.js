// LAST CLICK : serveur du site commun (Node.js, aucune dépendance).
// LANCER.bat : node server.js --internet  → un lien https public (ngrok), les PC peuvent être sur des réseaux différents.
// LANCER-LOCAL.bat : sans internet, tous les PC sur le même réseau (https://<adresse>:8443).
// Les caméras, le son et les écrans passent par ce serveur (WebSocket), donc un seul lien suffit.
const http = require('http'), https = require('https'), fs = require('fs'), path = require('path'), os = require('os');
const { randomInt } = require('crypto'), { spawn } = require('child_process'), ws = require('./ws');

const PORT = Number(process.env.PORT) || 8080, SPORT = Number(process.env.SPORT) || 8443;
const INTERNET = process.argv.includes('--internet');
// code du game master : tiré au hasard une fois (code.txt), car le lien peut être ouvert depuis internet
function loadCode() {
  if (process.env.CODE) return process.env.CODE;
  const file = path.join(__dirname, 'code.txt');
  try { const c = fs.readFileSync(file, 'utf8').trim(); if (c) return c; } catch {}
  const c = String(randomInt(100000, 1000000)); fs.writeFileSync(file, c + '\n'); return c;
}
const CODE = loadCode();
const GAME_MS = 17 * 60 * 1000, LOCK_MS = 10000;
const PUB = path.join(__dirname, 'public'), DIA = path.join(__dirname, '..', 'diaporama');

// Les réponses restent ici, côté serveur : impossible de les lire dans le code de la page.
// Niveau 2 : une réponse courte ou une phrase. near : petites fautes acceptées (ressemblance d'au moins 85 %).
// Pas pour les dates ni les mots très courts : 1951 ou « no » passeraient.
const L2 = [
  { is: ['1950', 'nineteen fifty'], words: ['NOVA', 'MACHINES'] },
  { is: ['deep blue'], near: true, words: ['RETURN', 'CONTROL', 'NEVER'] },
  { is: ['go'], words: [] },
];
const NEAR = .85;
function typos(a, b) { // nombre de fautes : lettre en trop, oubliée, changée, ou deux lettres inversées
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
function matches(text, { is, near }) { // cherche la réponse dans le texte, avec ou sans espaces
  const words = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(Boolean);
  return is.some(a => {
    const want = a.replace(/ /g, ''), most = a.split(' ').length + 1;
    for (let i = 0; i < words.length; i++) for (let k = 1; k <= most && i + k <= words.length; k++) {
      const got = words.slice(i, i + k).join('');
      if (got === want || (near && 1 - typos(got, want) / Math.max(got.length, want.length) >= NEAR)) return true;
    }
    return false;
  });
}
const QUESTIONS = ['When did Alan Turing ask: “Can machines think?”', 'Which computer won against the chess champion in 1997?', 'In 2016, a computer won against a champion. Which game was it?'];
const SENTENCE = 'NOVA RETURN CONTROL TO HUMANS';

// Une seule équipe : toute la classe, sur 3 PC qui avancent ensemble.
let S;
function reset() {
  S = { stage: 'join', talk: 0, at: Date.now(), began: 0, boxOpen: false, flash: null, vm: null, scene: null,
    timer: { running: false, endsAt: 0, left: GAME_MS },
    team: { level: 1, q: 0, words: [], lockUntil: 0, log: [] } };
}
reset();

const timeLeft = () => S.timer.running ? Math.max(0, S.timer.endsAt - Date.now()) : S.timer.left;
const clients = new Map(); // numéro -> { n, role, sock, activity }
let nextN = 1;
const all = () => [...clients.values()];
const masters = () => all().filter(c => c.role === 'gm');
const stations = () => all().filter(c => /^(main|light|pc[123])$/.test(c.role));
function snapshot() {
  const roles = {};
  clients.forEach(c => roles[c.role] = (roles[c.role] || 0) + 1);
  return { ...S, vm: S.stage === 'game' && S.team.level === 1 ? S.vm : null, now: Date.now(), roles };
}
const send = (c, ev, data) => c.sock.text(JSON.stringify({ ev, data }));
function broadcast() { const s = snapshot(); clients.forEach(c => send(c, 'state', s)); }
function cmd(data) { clients.forEach(c => send(c, 'cmd', data)); }
function presence() { // qui est là : les PC vers le game master, et le game master vers les PC
  const list = stations().map(c => ({ n: c.n, role: c.role, activity: c.activity }));
  masters().forEach(c => send(c, 'stations', list));
  pickCams();
}

// Scènes où NOVA montre les caméras : seulement sur l'écran principal ouvert en localhost sur ce PC.
// Le rôle « main » n'a pas de code : par le lien internet ou le réseau, il ne reçoit jamais d'image.
const watching = () => all().filter(c => c.eyes && c.local && c.role === 'main');
// 8 caméras au maximum, tirées au hasard parmi les PC qui ont autorisé la leur (PC lumière compris). Case vide = null.
let cast = Array(8).fill(null);
function canShow(c) {
  if (c.activity?.cam !== 'ok') return false;
  if (c.role === 'main') return c.local && c.eyes;
  if (c.role === 'light') return true; // plusieurs PC lumière possibles
  return /^pc[123]$/.test(c.role) && stations().filter(x => x.role === c.role).length === 1; // rôle pris deux fois : on n'affiche ni l'un ni l'autre
}
function pickCams(rotate) {
  const eyes = watching(), pool = eyes.length ? stations().filter(canShow) : [];
  cast = cast.map(c => pool.includes(c) ? c : null);
  const free = pool.filter(c => !cast.includes(c)).sort(() => Math.random() - .5);
  if (rotate && free.length && !cast.includes(null)) cast[Math.floor(Math.random() * cast.length)] = free.pop();
  cast = cast.map(c => c || free.pop() || null);
  // caméra et micro ne sont envoyés que si quelqu'un regarde ; un PC lumière, seulement s'il est tiré au sort
  stations().forEach(c => {
    const n = (c.role === 'light' ? 0 : masters().length) + (cast.includes(c) ? 1 : 0);
    if (c.watch !== n) { c.watch = n; send(c, 'watchers', n); }
  });
  const lights = stations().filter(c => c.role === 'light');
  const name = c => c.role === 'main' ? 'ROOM' : `COMPUTER ${c.role === 'light' ? 4 + lights.indexOf(c) : c.role[2]}`;
  eyes.forEach(e => send(e, 'cams', cast.map(c => c && { n: c.n, name: name(c), self: c === e })));
}
setInterval(() => watching().length && pickCams(true), 3000); // plus de 8 caméras : on en change une

// Images et son : [type, ...] depuis un PC, renvoyé [type, numéro du PC, ...] au destinataire. 1 = image, 2 = son.
function relay(from, data) {
  const type = data[0];
  if (type !== 1 && type !== 2) return;
  const out = Buffer.concat([Buffer.from([type, from.n >> 8, from.n & 255]), data.subarray(1)]);
  let to = [];
  if (from.role === 'gm') { if (type === 2) to = stations().filter(c => c.role === 'main'); } // la voix : seulement le PC principal
  else if (type === 1) {
    if (from.role !== 'light') to = masters(); // le game master n'affiche pas les PC lumière
    if (cast.includes(from)) to = to.concat(watching().filter(c => c !== from));
  }
  else if (from.role === 'main') to = masters().filter(c => c.listen !== false);
  to.forEach(c => { if (c.sock.pending() < 400 * 1024) c.sock.binary(out); }); // connexion lente : on saute plutôt que d'accumuler du retard
}

// 8 codes faux depuis la même adresse = 1 minute d'attente
// (le forfait ngrok gratuit est limité à 1 Go par mois : images petites, et son de la salle envoyé seulement si on l'écoute)
const fails = new Map();
function codeOk(req, code) {
  // derrière le lien internet, tout arrive de 127.0.0.1 : l'adresse du visiteur est dans les en-têtes
  const forwarded = loopback(req) && (req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim());
  const ip = forwarded || req.socket.remoteAddress, f = fails.get(ip) || { n: 0, until: 0 };
  if (f.until > Date.now()) return false;
  if (String(code) === CODE) { fails.delete(ip); return true; }
  if (++f.n >= 8) { f.n = 0; f.until = Date.now() + 60000; }
  fails.set(ip, f); return false;
}

function upgrade(req, socket) {
  const u = new URL(req.url, 'http://x'), role = u.searchParams.get('role') || '?';
  let origin = ''; try { origin = new URL(req.headers.origin).host; } catch {}
  if (u.pathname !== '/ws' || (req.headers.origin && origin !== req.headers.host) || clients.size >= 40) return socket.destroy();
  let c = null;
  const join = () => { c = { n: nextN++ % 65536, role, sock, activity: null, local: isLocal(req), eyes: false }; clients.set(c.n, c); send(c, 'hello', { n: c.n }); broadcast(); presence(); };
  const sock = ws.accept(req, socket, {
    message(data, isBinary) {
      if (isBinary) return c && relay(c, data);
      const m = JSON.parse(data);
      if (!c) { // le game master donne son code avant de recevoir quoi que ce soit
        if (m.t === 'auth' && codeOk(req, m.code)) return join();
        sock.text(JSON.stringify({ ev: 'denied', data: {} })); return sock.close();
      }
      if (m.t === 'listen' && c.role === 'gm') c.listen = !!m.on;
      if (m.t === 'eyes' && c.role === 'main' && c.local && c.eyes !== !!m.on) { c.eyes = !!m.on; presence(); }
      if (m.t === 'activity') { const cam = c.activity?.cam; c.activity = m.data; if (c.activity?.cam !== cam) pickCams(); masters().forEach(g => send(g, 'activity', { n: c.n, data: c.activity })); }
    },
    close() { if (c) { clients.delete(c.n); broadcast(); presence(); } },
  });
  if (sock && role !== 'gm') join();
}

// Scène de NOVA après un niveau réussi : le chrono est arrêté, puis repart tout seul (sauf s'il était déjà en pause).
const INTERLUDES = require('./public/interludes.js');
function startScene(n) {
  const at = Date.now();
  S.vm = null; S.scene = { n, id: at, at, run: S.timer.running, vote: null }; // id ne change pas ; at avance quand la classe répond
  S.timer.left = timeLeft(); S.timer.running = false;
}
function stopScene() {
  const c = S.scene; if (!c) return;
  S.scene = null;
  if (S.team.level >= 3) S.boxOpen = true; // un seul groupe : personne à attendre, le niveau des boîtes s'ouvre tout seul
  if (c.run) { S.timer.running = true; S.timer.endsAt = Date.now() + S.timer.left; }
}
function endScene() { stopScene(); if (S.team.level >= 5) setStage('sayit'); }

function setStage(st) {
  stopScene();
  if (st !== 'join' && !S.began) S.began = Date.now(); // durée totale affichée au game master
  S.stage = st; S.at = Date.now(); S.vm = null;
  if (st === 'game' && !S.timer.running) { S.timer.running = true; S.timer.endsAt = Date.now() + S.timer.left; }
  if (['win', 'lose'].includes(st) && S.timer.running) { S.timer.left = timeLeft(); S.timer.running = false; }
}
function startQuestions() {
  const T = S.team;
  if (!T.log.length) T.log.push({ n: 'I do not trust you. Answer my questions.' }, { n: QUESTIONS[0] });
}
function grantUpTo(level) {
  // fait avancer le groupe en lui donnant les mots qu'il aurait gagnés
  const T = S.team;
  while (T.level < level) {
    if (T.level === 2) { while (T.q < 3) { T.words.push(...L2[T.q].words); T.q++; } }
    if (T.level === 3) T.words.push('TO', 'HUMANS', 'FOREVER');
    T.level++;
    if (T.level === 2) startQuestions();
  }
  T.words = [...new Set(T.words)];
}
const flash = type => { S.flash = { type, at: Date.now() }; };

function answer(value) {
  const T = S.team, now = Date.now();
  if (S.stage !== 'game' || S.scene) return { ok: false, msg: 'Not now.' };
  if (T.lockUntil > now) return { ok: false, locked: true, msg: 'Locked.' };
  const wrong = msg => { T.lockUntil = now + LOCK_MS; flash('error'); return { ok: false, locked: true, msg }; };
  const good = msg => { flash('ok'); return { ok: true, msg }; };
  const v = String(value || '').trim().slice(0, 200);

  if (T.level === 1) {
    if (v.toUpperCase().replace(/[^A-Z]/g, '') === 'TURING') { T.level = 2; startQuestions(); startScene(1); return good('Access granted.'); }
    return wrong('Wrong password.');
  }
  if (T.level === 2) {
    if (!/[a-z0-9]/i.test(v)) return { ok: false, msg: 'Write an answer.' };
    T.log.push({ u: v });
    if (!matches(v, L2[T.q])) { const r = wrong('Wrong answer. I do not trust you.'); T.log.push({ n: r.msg }, { n: QUESTIONS[T.q] }); return r; }
    T.words.push(...L2[T.q].words); T.q++;
    if (T.q >= 3) { T.level = 3; startScene(2); return good('Correct.'); }
    T.log.push({ n: QUESTIONS[T.q] });
    return good('Correct.');
  }
  if (T.level === 3) {
    if (!S.boxOpen) return { ok: false, msg: 'Not now.' };
    if (v.toUpperCase().replace(/[^A-Z]/g, '') === 'FREE') { T.words.push('TO', 'HUMANS', 'FOREVER'); T.level = 4; startScene(3); return good('Words received.'); }
    return wrong('Wrong password.');
  }
  if (T.level === 4) {
    const s = (Array.isArray(value) ? value.join(' ') : v).toUpperCase().replace(/[^A-Z ]/g, '').replace(/\s+/g, ' ').trim();
    if (s === SENTENCE) { T.level = 5; startScene(4); return good('Command ready.'); }
    return wrong('Command refused.');
  }
  return { ok: false, msg: 'Done.' };
}

function control(a, body) {
  switch (a) {
    case 'stage': setStage(body.stage); break;
    case 'next': S.talk++; cmd({ cmd: 'next' }); break;
    case 'prev': S.talk = Math.max(0, S.talk - 1); cmd({ cmd: 'prev' }); break;
    case 'start': setStage('game'); break;
    case 'pause':
      if (S.scene) S.scene.run = !S.scene.run; // le chrono est déjà arrêté : repartira-t-il après la scène ?
      else if (S.timer.running) { S.timer.left = timeLeft(); S.timer.running = false; }
      else { S.timer.running = true; S.timer.endsAt = Date.now() + S.timer.left; }
      break;
    case 'addmin':
      if (S.timer.running) S.timer.endsAt += 60000; else S.timer.left += 60000; break;
    case 'submin':
      if (S.timer.running) S.timer.endsAt = Math.max(Date.now() + 5000, S.timer.endsAt - 60000); else S.timer.left = Math.max(5000, S.timer.left - 60000); break;
    case 'box': S.boxOpen = true; if (S.team.level < 3) { stopScene(); grantUpTo(3); } break;
    case 'skip': { // pendant une scène : la passe ; sinon : niveau suivant, avec sa scène
      if (S.scene) { endScene(); break; }
      const n = S.team.level;
      S.team.lockUntil = 0; grantUpTo(Math.min(5, n + 1));
      if (S.team.level >= 3 && (n >= 3 || S.stage !== 'game')) S.boxOpen = true; // sinon : à la fin de la scène 2
      if (S.stage === 'game' && n <= 4) startScene(n); else if (S.team.level >= 5) setStage('sayit');
      break;
    }
    case 'unlock': S.team.lockUntil = 0; break;
    case 'reset': reset(); break; // les pages ne se rechargent pas : caméra et son restent branchés
    default: return false;
  }
  return true;
}

// Fin du chrono = défaite. Les news se lancent 20 s après l'alarme, et le jeu à la fin de la scène de la Résistance.
const ALARM_MS = 20000, RESISTANCE_MS = require('./public/resistance.js').end * 1000;
setInterval(() => {
  if (S.timer.running && ['game', 'sayit'].includes(S.stage) && timeLeft() <= 0) { S.timer.left = 0; S.timer.running = false; setStage('lose'); broadcast(); }
  if (S.stage === 'alarm' && Date.now() - S.at >= ALARM_MS) { setStage('news'); broadcast(); }
  if (S.stage === 'arrival' && Date.now() - S.at >= RESISTANCE_MS) { setStage('game'); broadcast(); }
  if (S.scene && Date.now() - S.scene.at >= INTERLUDES.all[S.scene.n].end * 1000) { endScene(); broadcast(); }
}, 100);

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };

function serveFile(req, res, base, rel) {
  let file; try { file = path.normalize(path.join(base, decodeURIComponent(rel))); } catch { file = ''; }
  if (!file.startsWith(base + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    const type = TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    const range = req.headers.range;
    if (range && /^bytes=/.test(range)) { // nécessaire pour avancer dans les vidéos
      const [s, e] = range.slice(6).split('-'); const start = +s || 0, end = e ? Math.min(+e, st.size - 1) : st.size - 1;
      if (start > end) { res.writeHead(416); return res.end(); }
      res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}
function readJSON(req) {
  return new Promise(r => { let b = ''; req.on('data', d => { b += d; if (b.length > 1e5) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(b || '{}') || {}); } catch { r({}); } }); });
}
const json = (res, code, data) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(data)); };

let tls = null;
try { tls = { key: fs.readFileSync(path.join(__dirname, 'cert', 'key.pem')), cert: fs.readFileSync(path.join(__dirname, 'cert', 'cert.pem')) }; } catch {}
// Les visiteurs venus du lien internet arrivent aussi par 127.0.0.1 : on les reconnaît à leur adresse et aux en-têtes.
const loopback = req => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
const isLocal = req => loopback(req) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '')
  && !req.headers['x-forwarded-for'] && !req.headers['cf-connecting-ip'];

async function handle(req, res) {
  const u = new URL(req.url, 'http://x'), p = u.pathname;
  // depuis un autre PC du réseau en http, on envoie vers https pour que la caméra et le micro marchent
  if (tls && !req.socket.encrypted && !loopback(req) && ['/', '/control'].includes(p)) {
    const host = String(req.headers.host || '').split(':')[0];
    res.writeHead(302, { Location: `https://${host}:${SPORT}${p}` }); return res.end();
  }
  if (req.method === 'POST' && p === '/api/answer') {
    const b = await readJSON(req); const r = answer(b.value); broadcast(); return json(res, 200, r);
  }

  if (req.method === 'POST' && p === '/api/voicemail') { // un PC d'énigmes lance ou arrête un message : il est joué par l'écran principal
    const b = await readJSON(req), ok = S.stage === 'game' && !S.scene && S.team.level === 1 && [-1, 0, 1, 2, 3].includes(b.i);
    if (ok) { S.vm = b.i < 0 ? null : { i: b.i, at: Date.now() }; broadcast(); }
    return json(res, 200, { ok });
  }
  if (req.method === 'POST' && p === '/api/vote') { // scène 2 : le premier clic répond pour toute la classe, et la scène continue
    const b = await readJSON(req), c = S.scene, t = c ? (Date.now() - c.at) / 1000 : 0, v = c && INTERLUDES.all[c.n].vote;
    const ok = !!v && !c.vote && t >= v[0] && t < v[1] && ['pc1', 'pc2', 'pc3'].includes(b.pc) && ['yes', 'no'].includes(b.v);
    if (ok) { c.vote = b.v; c.at = Date.now() - v[1] * 1000; broadcast(); }
    return json(res, 200, { ok });
  }
  if (req.method === 'POST' && p === '/api/auto') { // envoyé par l'écran principal quand le diaporama lance l'alarme
    const b = await readJSON(req);
    if (b.event === 'alarm' && S.stage === 'talk') { setStage('alarm'); broadcast(); }
    if (b.event === 'newsEnd' && S.stage === 'news') { setStage('nova'); broadcast(); }
    if (b.event === 'novaEnd' && S.stage === 'nova') { setStage('arrival'); broadcast(); }
    if (b.event === 'key' && S.stage === 'talk' && ['next', 'prev'].includes(b.key)) { control(b.key, b); broadcast(); }
    return json(res, 200, { ok: true });
  }
  if (req.method === 'POST' && p === '/api/control') {
    const b = await readJSON(req);
    if (!codeOk(req, b.code)) return json(res, 403, { ok: false, msg: 'Bad code' });
    const ok = b.action === 'check' || control(b.action, b); broadcast(); return json(res, 200, { ok });
  }
  if (p === '/generique.mp3') { // musique commerciale des crédits : jamais par le lien internet ni sur le réseau
    if (!isLocal(req)) { res.writeHead(404); return res.end('Not found'); }
    return serveFile(req, res, path.join(__dirname, 'prive'), 'generique.mp3');
  }
  if (p.startsWith('/diaporama/')) return serveFile(req, res, DIA, p.slice('/diaporama/'.length) || 'index.html');
  if (p === '/control') return serveFile(req, res, PUB, 'gm.html');
  if (p === '/remote') return serveFile(req, res, PUB, 'control.html');
  if (p === '/dev') { // tous les écrans sur une page : réservé au PC qui fait tourner le serveur
    if (!isLocal(req)) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES['.html'], 'Cache-Control': 'no-store' });
    return res.end(fs.readFileSync(path.join(__dirname, 'dev.html'), 'utf8').replaceAll('__CODE__', CODE.replace(/[^\w-]/g, '')));
  }
  return serveFile(req, res, PUB, p === '/' ? 'index.html' : p.slice(1));
}

// Lien internet : une adresse https publique vers ce serveur, tant que la fenêtre reste ouverte.
// ngrok (installé sur ce PC, passe par le port 443, ouvert presque partout) ; sinon cloudflared (port 7844, souvent bloqué).
function openTunnel() {
  const linkFile = path.join(__dirname, 'lien.txt'), local = path.join(__dirname, 'outils', 'cloudflared.exe');
  try { fs.unlinkSync(linkFile); } catch {}
  const tools = [];
  if (!process.argv.includes('--cloudflare')) tools.push({ name: 'ngrok', exe: 'ngrok', args: ['http', `127.0.0.1:${PORT}`, '--log', 'stdout', '--log-format', 'json'],
    url: /"url":"(https:\/\/[^"]+)"/ });
  if (fs.existsSync(local)) tools.push({ name: 'cloudflared', exe: local, args: ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${PORT}`],
    url: /(https:\/\/(?!api\.)[a-z0-9-]+\.trycloudflare\.com)/ });
  const start = i => {
    const tool = tools[i];
    if (!tool) return console.log('\n  Pas de lien internet. En attendant : LANCER-LOCAL.bat (tous les PC sur le même réseau).\n');
    console.log(`  Création du lien internet avec ${tool.name}…`);
    const t = spawn(tool.exe, tool.args); // même console que le serveur : fermer la fenêtre ferme aussi le lien
    let url = '', log = '', done = false;
    const fail = why => { if (done) return; done = true; clearTimeout(wait); t.kill(); console.log(`  ${tool.name} : ${why}`); start(i + 1); };
    // cloudflared affiche son lien même quand le réseau le bloque : on le donne seulement une fois connecté
    const wait = setTimeout(() => fail('pas de connexion au bout de 25 secondes (réseau bloqué ?).'), 25000);
    const read = d => {
      if (done) return;
      log = (log + d).slice(-6000);
      url = url || log.match(tool.url)?.[1] || '';
      if (!url || (tool.name === 'cloudflared' && !log.includes('Registered tunnel connection'))) return;
      done = true; clearTimeout(wait);
      const text = `PC d'énigmes : ${url}\nGame master  : ${url}/control\nCode         : ${CODE}\n`;
      fs.writeFileSync(linkFile, text);
      console.log(`\n  LIEN INTERNET PRÊT (aussi dans jeu\\lien.txt)\n\n  ${text.trim().split('\n').join('\n  ')}\n`);
      if (tool.name === 'ngrok') console.log('  Au premier passage, ngrok affiche une page d\'avertissement : cliquer sur "Visit Site".\n');
      t.on('exit', () => console.log('\n  Le lien internet s\'est fermé. Relance LANCER.bat.'));
    };
    t.stdout.on('data', read); t.stderr.on('data', read);
    t.on('error', () => fail('programme introuvable.'));
    t.on('exit', () => { const code = log.match(/ERR_NGROK_\d+/)?.[0];
      fail(code === 'ERR_NGROK_4018' ? 'compte non relié. Lance une fois : ngrok config add-authtoken <ton jeton>' : `arrêt immédiat${code ? ` (${code})` : ''}.`); });
    process.on('exit', () => t.kill());
  };
  ['SIGINT', 'SIGTERM', 'SIGHUP'].forEach(s => process.on(s, () => process.exit()));
  start(0);
}

const addresses = () => Object.values(os.networkInterfaces()).flat().filter(i => i && i.family === 'IPv4' && !i.internal).map(i => i.address);
const server = http.createServer(handle).on('upgrade', upgrade);
server.on('error', e => {
  console.log(e.code === 'EADDRINUSE' ? `\n  Un serveur tourne déjà (port ${PORT}). Ferme l'autre fenêtre puis relance.\n` : `\n  ${e.message}\n`);
  process.exit(1);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log('\n  LAST CLICK est lancé.\n');
  console.log(`  Ce PC (projecteur)  : http://localhost:${PORT}`);
  console.log(`  Code game master    : ${CODE}`);
  console.log(`  Mode dev            : http://localhost:${PORT}/dev   (sur ce PC seulement)\n`);
  if (INTERNET) return openTunnel();
  addresses().forEach(ip => {
    const base = tls ? `https://${ip}:${SPORT}` : `http://${ip}:${PORT}`;
    console.log(`  Même réseau, PC d'énigmes : ${base}`);
    console.log(`  Même réseau, game master  : ${base}/control`);
  });
  if (!tls) console.log('  ATTENTION : dossier cert/ absent, caméras et micros ne marcheront pas sur les autres PC.\n');
});
if (tls) https.createServer(tls, handle).on('upgrade', upgrade).listen(SPORT, '0.0.0.0');
