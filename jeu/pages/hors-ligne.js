// LAST CLICK, version GitHub Pages : pas de serveur, la partie tourne dans le navigateur.
// Ce fichier remplace le serveur : il intercepte fetch('/api/…') et les WebSocket '/ws' des pages du jeu.
// Tous les onglets et fenêtres du même navigateur, sur le même PC, partagent la même partie (BroadcastChannel) :
// un seul onglet la fait tourner (verrou Web Locks), les autres lui envoient leurs demandes. S'il est fermé, un autre reprend.
// Hors ligne, rien ne passe d'un PC à un autre : ni caméras, ni micro, ni voix du game master.
// Regles, INTERLUDES et RESISTANCE sont ajoutés avant ce code par construire.js.
const chan = new BroadcastChannel('last-click'), KEY = 'lc-partie', tab = Math.random().toString(36).slice(2);
const socks = new Set(); // connexions de cet onglet
let game = null; // seulement dans l'onglet qui fait tourner la partie
try { if (!localStorage.getItem('lc-code')) localStorage.setItem('lc-code', 'hors-ligne'); } catch {} // pas de code à taper

/* ───────── l'onglet qui fait tourner la partie ───────── */
const tabs = new Map(); // onglet -> { at, socks: [{ n, role, activity }] }
let lastPresence = '';
function presence() {
  const list = [...tabs.values()].flatMap(t => t.socks), roles = {};
  list.forEach(c => roles[c.role] = (roles[c.role] || 0) + 1);
  return { roles, stations: list.filter(c => /^(main|light|pc[123])$/.test(c.role)) };
}
function snapshot() {
  const S = game.state;
  return { ...S, vm: S.stage === 'game' && S.team.level === 1 ? S.vm : null, now: Date.now(), roles: presence().roles };
}
function save() { try { localStorage.setItem(KEY, JSON.stringify({ savedAt: Date.now(), S: game.state })); } catch {} }
function publish() { save(); share({ t: 'state', data: snapshot() }); }
function lead() {
  game = Regles.create({ interludes: INTERLUDES, resistanceEnd: RESISTANCE.end, cmd: data => share({ t: 'cmd', data }) });
  // reprend la partie si l'onglet précédent vient de se fermer ou de se recharger ; sinon, nouvelle partie
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && Date.now() - s.savedAt < 120000) game.load(s.S); } catch {}
  here();
  setInterval(() => { if (game.tick()) publish(); }, 100);
  setInterval(() => {
    save();
    tabs.forEach((t, id) => { if (id !== tab && Date.now() - t.at > 4000) tabs.delete(id); });
    const p = presence(), key = JSON.stringify(p);
    if (key !== lastPresence) { lastPresence = key; publish(); share({ t: 'stations', data: p.stations }); }
  }, 1000);
  publish();
}
function handle(api, b) {
  let r = { ok: false };
  if (api === 'answer') r = game.answer(b.value);
  if (api === 'voicemail') r = { ok: game.voicemail(b.i) };
  if (api === 'vote') r = { ok: game.vote(b.pc, b.v) };
  if (api === 'auto') { game.auto(b.event, b.key); r = { ok: true }; }
  if (api === 'control') r = { ok: b.action === 'check' || game.control(b.action, b) }; // pas de code : tout reste sur ce PC
  publish();
  return r;
}
if (navigator.locks) navigator.locks.request('last-click-partie', () => new Promise(lead)); // garde le verrou tant que l'onglet est ouvert
else lead();

/* ───────── messages entre onglets ───────── */
function share(msg) { chan.postMessage(msg); deliver(msg); }
function deliver({ t, data, n }) {
  socks.forEach(s => {
    if (!s.joined) return;
    if (t === 'state' || t === 'cmd') s.emit(t, data);
    if (s.role === 'gm' && t === 'stations') s.emit('stations', data);
    if (s.role === 'gm' && t === 'activity') s.emit('activity', { n, data });
  });
}
function here() {
  const msg = { t: 'here', tab, socks: [...socks].filter(s => s.joined).map(s => ({ n: s.n, role: s.role, activity: s.activity })) };
  if (game) tabs.set(tab, { at: Date.now(), socks: msg.socks }); else chan.postMessage(msg);
}
setInterval(here, 1000);
addEventListener('pagehide', () => { socks.clear(); here(); });

const pending = new Map();
chan.onmessage = ({ data: m }) => {
  if (m.t === 'res' && m.to === tab) { pending.get(m.id)?.(m.data); pending.delete(m.id); return; }
  if (game) {
    if (m.t === 'req') chan.postMessage({ t: 'res', id: m.id, to: m.tab, data: handle(m.api, m.body) });
    if (m.t === 'want') { publish(); share({ t: 'stations', data: presence().stations }); }
    if (m.t === 'here') tabs.set(m.tab, { at: Date.now(), socks: m.socks });
  }
  deliver(m);
};
function request(api, body) {
  if (game) return Promise.resolve(handle(api, body));
  const id = Math.random().toString(36).slice(2);
  return new Promise(done => {
    pending.set(id, done); chan.postMessage({ t: 'req', id, tab, api, body });
    setTimeout(() => { if (pending.delete(id)) done({}); }, 3000);
  });
}

/* ───────── faux serveur : fetch et WebSocket ───────── */
const realFetch = fetch.bind(window);
window.fetch = (input, opts = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, location.href), api = url.pathname.match(/\/api\/(\w+)$/);
  if (!api) return realFetch(input, opts);
  let body = {}; try { body = JSON.parse(opts.body || '{}') || {}; } catch {}
  return request(api[1], body).then(r => new Response(JSON.stringify(r), { headers: { 'Content-Type': 'application/json' } }));
};

const RealSocket = WebSocket;
class LocalSocket {
  constructor(role) {
    Object.assign(this, { role, n: 1 + Math.floor(Math.random() * 65000), readyState: 0, bufferedAmount: 0, binaryType: 'blob', joined: false, activity: null });
    socks.add(this);
    setTimeout(() => { this.readyState = 1; this.onopen?.({}); if (role !== 'gm') this.join(); });
  }
  join() { // le game master attend d'avoir donné son code, comme avec le serveur
    if (this.joined) return; this.joined = true;
    this.emit('hello', { n: this.n });
    if (game) { this.emit('state', snapshot()); if (this.role === 'gm') this.emit('stations', presence().stations); }
    else chan.postMessage({ t: 'want' });
    here();
  }
  emit(ev, data) { if (this.readyState === 1) this.onmessage?.({ data: JSON.stringify({ ev, data }) }); }
  send(d) {
    if (typeof d !== 'string') return; // images et son : rien ne passe sans serveur
    let m; try { m = JSON.parse(d); } catch { return; }
    if (m.t === 'auth') this.join();
    if (m.t === 'activity') { this.activity = m.data; share({ t: 'activity', n: this.n, data: m.data }); }
    // scènes où NOVA montre les caméras : l'écran principal montre sa propre caméra
    if (m.t === 'eyes' && this.role === 'main') this.emit('cams', m.on ? [{ n: this.n, name: 'ROOM', self: true }] : []);
  }
  close() { this.readyState = 3; socks.delete(this); here(); }
}
window.WebSocket = function (url, protocols) {
  const u = new URL(url, location.href);
  return u.pathname.endsWith('/ws') ? new LocalSocket(u.searchParams.get('role') || '?') : new RealSocket(url, protocols);
};
