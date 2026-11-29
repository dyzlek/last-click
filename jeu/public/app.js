// LAST CLICK : logique des écrans. Le serveur envoie l'état ; chaque PC affiche ce qui correspond à son rôle.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// une seule équipe : les 3 PC d'énigmes montrent la même partie ; la couleur sert juste à les reconnaître
const PC_NAMES = { pc1: 'COMPUTER 1', pc2: 'COMPUTER 2', pc3: 'COMPUTER 3' };
const ROLE_LABELS = { pc1: 'Computer 1', pc2: 'Computer 2', pc3: 'Computer 3', light: 'Light', main: 'Main screen' };
const COLORS = { red: '#ff3b3b', blue: '#3d8bff', green: '#2fd27a' };
// Mode dev (/dev) et miroirs du game master : l'écran est une vignette ; son rôle vient de l'adresse et la page parente relaie le serveur.
const Q = new URLSearchParams(location.search), DEV = Q.has('dev') && parent !== window;
const MIRROR = DEV && Q.has('mirror'); // copie en lecture seule chez le game master : elle n'envoie jamais rien
let muted = DEV; // en mode dev, pas de son automatique tant qu'on ne l'active pas
let role = null; try { role = DEV ? Q.get('role') : localStorage.getItem('lc-role'); } catch {}
if (!ROLE_LABELS[role]) role = null;
const isPuzzle = () => !!PC_NAMES[role];
const isMain = () => role === 'main';
let S = null, offset = 0, lastStage = '', lastAt = 0, lastFlash = 0, activity = null;
const now = () => Date.now() + offset;
const left = () => !S ? 0 : S.timer.running ? Math.max(0, S.timer.endsAt - now()) : S.timer.left;
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const post = (url, data) => MIRROR ? Promise.resolve({}) : fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(r => r.json()).catch(() => ({}));
const timers = []; const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const clearLater = () => { timers.forEach(clearTimeout); timers.length = 0; };

/* ───────── bruitages (media/sfx, fabriqués dans jeu/atelier) ─────────
   Seul l'écran principal en joue. Ils sont décodés au démarrage : départ immédiat, boucles sans trou. */
const SOUNDS = ['bug', 'alarme', 'glitch1', 'glitch2', 'glitch3', 'depart', 'ambiance', 'erreur', 'bon', 'boites', 'final', 'defaite', 'parasites', 'derniere-minute', 'plonge', 'tele'];
const Sfx = {
  ac: null, files: {}, playing: new Set(), turn: 0,
  init() { if (muted || !isMain()) return; try { this.ac = this.ac || new AudioContext(); this.ac.resume(); SOUNDS.forEach(n => this.load(n)); } catch {} },
  load(name) {
    return this.files[name] = this.files[name] || fetch(`media/sfx/${name}.ogg`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })
      .then(b => this.ac.decodeAudioData(b)).catch(() => { delete this.files[name]; return null; });
  },
  // at : seconde de départ dans le son. Renvoie une fonction qui l'arrête en douceur.
  play(name, { gain = 1, at = 0, loop = false, rise = 0 } = {}) {
    if (muted || !isMain() || !this.ac) return () => {};
    const turn = this.turn, asked = performance.now(), ac = this.ac; let node = null, stopped = false;
    if (ac.state !== 'running') ac.resume(); // le navigateur attend un clic avant d'autoriser le son
    const stop = (fade = .25) => {
      stopped = true; this.playing.delete(stop); if (!node) return;
      const t = ac.currentTime; node.g.gain.cancelScheduledValues(t); node.g.gain.setTargetAtTime(0, t, fade / 4); try { node.s.stop(t + fade); } catch {}
    };
    stop.sound = name;
    this.load(name).then(buffer => {
      if (!buffer || stopped || turn !== this.turn || (!loop && performance.now() - asked > 1500)) return;
      const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime; s.buffer = buffer; s.loop = loop;
      g.gain.setValueAtTime(rise ? 0 : gain, t); if (rise) g.gain.linearRampToValueAtTime(gain, t + rise);
      s.connect(g).connect(ac.destination); s.start(0, Math.min(at, buffer.duration)); s.onended = () => this.playing.delete(stop);
      node = { s, g }; this.playing.add(stop);
    });
    return stop;
  },
  glitch() { return this.play('glitch' + (1 + Math.floor(Math.random() * 3)), { gain: .8 }); },
  clear() { this.turn++; [...this.playing].forEach(stop => stop()); }
};

/* ───────── voix (fichier si présent, sinon synthèse vocale) ───────── */
let voices = [];
const loadVoices = () => { try { voices = speechSynthesis.getVoices(); } catch {} };
if ('speechSynthesis' in window) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function tts(text, { pitch = 1, rate = .9, onend } = {}) {
  if (!('speechSynthesis' in window) || muted || !isMain()) { onend && onend(); return; }
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voices.find(v => /^en-GB/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
  u.lang = 'en-GB'; u.pitch = pitch; u.rate = rate; if (onend) u.onend = onend;
  speechSynthesis.speak(u); return u;
}
const NOVA_VOICE = { pitch: .1, rate: .78 };
let current = null;
function stopAudio() { if (current) { current.pause(); current = null; } if (extra) { extra.pause(); extra = null; } try { speechSynthesis.cancel(); } catch {} }
function play(file, fallbackText, voice, onend) {
  // essaie media/<file> ; si le fichier n'existe pas encore, la voix de synthèse lit le texte
  stopAudio(); let done = false;
  if (muted || !isMain()) return; // tout le son sort de l'écran principal
  const fb = () => { if (done) return; done = true; current = null; tts(fallbackText, { ...voice, onend }); };
  const a = new Audio('media/' + file); current = a;
  a.onerror = fb; a.onended = () => { done = true; onend && onend(); };
  a.play().catch(fb);
}
// NOVA parle dans la salle : une phrase à la fois, la suivante attend la fin
let talking = null; const queue = [];
function say(file, text) {
  if (!isMain()) return;
  const watch = S.stage === 'game'; // pendant le jeu, les caméras apparaissent derrière le chrono
  if (muted) { if (watch) { Eyes.show('back'); later(() => Eyes.hide(), 4500); } return; }
  if (talking) { queue.push([file, text]); return; }
  const me = talking = {};
  if (watch) Eyes.show('back');
  const next = () => {
    if (talking !== me) return; talking = null;
    if (queue.length) say(...queue.shift()); else if (watch) Eyes.hide();
  };
  play(file, text, NOVA_VOICE, next); later(next, 16000);
}
function hush() { if (talking && S && S.stage === 'game') Eyes.hide(); talking = null; vmOn = false; queue.length = 0; stopAudio(); }
// message vocal du niveau 1 : lancé depuis un PC d'énigmes, entendu dans la salle. Les piques de NOVA attendent la fin.
let vmAt = 0, vmOn = false;
function roomVoicemail() {
  const vm = S.vm, at = vm ? vm.at : 0;
  if (!isMain() || at === vmAt) return; vmAt = at;
  if (!at || now() - at > 3000) { if (vmOn) hush(); return; }
  hush(); if (muted) return;
  const m = VMS[vm.i], me = talking = {}; vmOn = true;
  const end = () => { if (talking === me) { talking = null; vmOn = false; } };
  play(m.file, m.text, m.voice, end); later(end, 16000);
}

/* ───────── démarrage ───────── */
function setStage(st) { document.body.dataset.stage = st; }
document.body.dataset.role = role || '';
$$('#join .roles button').forEach(b => b.onclick = () => { role = b.dataset.role; try { localStorage.setItem('lc-role', role); } catch {} start(); });
if (DEV) queueMicrotask(start); else if (role) { setStage('resume'); $('#resume').onclick = start; } else setStage('join');
addEventListener('keydown', e => { if (!DEV && e.key === 'J' && e.shiftKey && e.ctrlKey) { try { localStorage.removeItem('lc-role'); } catch {} location.reload(); } });

function start() {
  document.body.dataset.role = role;
  Sfx.init();
  connect();
  setInterval(tick, 200);
  grain();
}
const onState = s => { S = s; offset = S.now - Date.now(); render(); };
const onCmd = c => slideCmd(c.cmd);
const fullscreen = () => { try { document.documentElement.requestFullscreen().catch(() => {}); } catch {} };
function connect() {
  if (!DEV) {
    const link = LC.connect(role, { state: onState, cmd: onCmd });
    Eyes.start(link, role, false);
    // la caméra d'abord : sa fenêtre d'autorisation ferait sortir du plein écran
    Station.start(link, role).then(fullscreen);
    return;
  }
  Eyes.start(null, role, true);
  // une seule connexion pour toutes les vignettes : le navigateur en limite le nombre à 6
  addEventListener('message', e => {
    if (e.source !== parent || e.origin !== location.origin) return;
    const d = e.data || {};
    if (d.dev === 'state') onState(d.data);
    if (d.dev === 'cmd') onCmd(d.data);
    if (d.dev === 'sound') setSound(d.on);
    if (d.dev === 'activity') { activity = d.data; applyActivity(); }
  });
  parent.postMessage({ dev: 'ready' }, location.origin);
}
function applyActivity() { // miroir : recopie ce que les élèves sont en train de taper
  if (!MIRROR || !activity) return;
  $$('#panel input').forEach((el, i) => el.value = activity.inputs?.[i] || '');
  $$('#sent .slot').forEach((el, i) => { el.textContent = activity.placed?.[i] || ''; el.classList.toggle('full', !!el.textContent); });
}
function setSound(on) {
  if (muted === !on) return;
  muted = !on;
  Sfx.init();
  lastStage = ''; gameKey = ''; render(); // rejoue l'étape en cours avec le bon réglage
}

/* ───────── rendu par étape ───────── */
function render() {
  if (!S) return;
  const entered = S.stage !== lastStage || S.at !== lastAt;
  if (entered) {
    endMove(); const from = sceneAt && S.stage !== 'game' ? 'scene' : lastStage, old = visible();
    if (old) old.style.display = getComputedStyle(old).display; // jamais caché, même un instant : ses animations repartiraient de zéro
    leave(lastStage); lastStage = S.stage; lastAt = S.at; setStage(S.stage === 'join' ? 'lobby' : S.stage);
    move(from, S.stage, old); enter(S.stage);
  }
  if (S.stage === 'join') $('#lobbyRole').textContent = ROLE_LABELS[role] || '';
  if (S.flash && S.flash.at > lastFlash) { lastFlash = S.flash.at; if (now() - S.flash.at < 2500) onFlash(S.flash); }
  syncScene();
  if (S.stage === 'game') renderGame();
  tick();
}

/* ───────── scènes de NOVA entre les niveaux : le chrono est arrêté par le serveur ───────── */
let sceneAt = 0, sceneStart = 0, replied = false; // sceneAt : quelle scène ; sceneStart : son début, qui avance quand la classe répond
function syncScene() {
  const c = S.stage === 'game' ? S.scene : null, id = c ? c.id : 0, moved = c && c.at !== sceneStart;
  if (c) sceneStart = c.at;
  if (id !== sceneAt) {
    sceneAt = id; replied = false; hush(); Scenes.stop(); if (c) Eyes.hide();
    $$('.taunt').forEach(e => e.classList.remove('on'));
    if (c) {
      const el = () => (now() - sceneStart) / 1000;
      Scenes.start({ n: c.n, role, elapsed: el, clock: () => mmss(left()), vote: (pc, v) => post('/api/vote', { pc, v }) });
      if (el() < INTERLUDES.all[c.n].end - 1) scene(`scene${c.n}.mp3`, () => sceneTts(c.n, id), () => sceneStart);
    }
    else focusField();
  } else if (moved && current && current.readyState > 0) current.currentTime = (now() - sceneStart) / 1000; // le son saute au même moment que l'image
  if (c) Scenes.vote(c.vote);
}
// la réponse de NOVA au vote : un fichier à part, lancé au bon moment (appelé par tick)
function sceneReply() {
  const c = S.stage === 'game' && sceneAt ? S.scene : null, data = c && INTERLUDES.all[c.n];
  if (!data || !data.reply || replied) return;
  const late = (now() - c.at) / 1000 - data.reply;
  if (late < 0) return;
  replied = true; if (late > 2 || !isMain() || muted) return;
  const r = c.vote || 'none', a = new Audio(`media/scene2-${r}.mp3`), at = sceneAt, fail = () => { if (sceneAt === at) tts(data.replies[r], NOVA_VOICE); };
  let done = false; const once = () => { if (!done) { done = true; fail(); } };
  a.onerror = once; a.play().catch(e => { if (e.name !== 'AbortError') once(); }); extra = a;
}
let extra = null;
function sceneTts(n, at) { // fichier manquant : la voix de Windows lit les phrases
  const el = (now() - sceneStart) / 1000;
  INTERLUDES.all[n].lines.filter(([t]) => t >= el).forEach(([t, line]) => later(() => { if (sceneAt === at) tts(line, NOVA_VOICE); }, (t - el) * 1000));
}
function leave(st) {
  clearLater(); hush(); Sfx.clear(); Eyes.hide(); Hack.stop(); leaveWin(); Scenes.stop(); sceneAt = 0; countdown = null;
  if (st === 'news') { $('#newsVideo').pause(); }
}

/* ───────── transitions : l'ancien écran reste un instant par-dessus le nouveau (style.css, « transitions ») ─────────
   [effet de l'ancien écran, effet du nouveau] */
const MOVES = {
  'talk>alarm': ['plonge', ''], // on plonge dans la pupille de NOVA
  'alarm>news': ['eteint', ''], // l'écran s'éteint, puis on avance vers une télé (room.js)
  'news>nova': ['traverse', 'naissance'], // on traverse la télé éteinte, l'œil naît dans le noir
  'nova>arrival': ['reste', 'inonde'], // le rouge sort de l'œil
  'arrival>game': ['', 'allume'], // après GO!, l'ordinateur se rallume
  'game>sayit': ['souffle', 'approche'], 'scene>sayit': ['', 'approche'],
  'game>lose': ['eteint', 'noir'], 'sayit>lose': ['eteint', 'noir'],
};
const visible = not => $$('.screen').find(e => e !== not && getComputedStyle(e).display !== 'none');
let endMove = () => {};
function move(from, to, old) {
  const el = now() - S.at, next = visible(old), [out, into] = MOVES[`${from}>${to}`] || (from === 'arrival' ? ['', ''] : ['fondu', '']);
  const clean = () => { if (old) old.style.display = ''; const f = $('#slides'); if (S.stage !== 'talk' && f.src.includes('/diaporama/')) f.src = 'about:blank'; }; // le diaporama reste affiché pendant la transition
  if (!from || from === to || el > 1500 || !old || !next || !(out || into)) return clean();
  if (out) old.classList.add('out', 'out-' + out); else old.style.display = '';
  if (into) next.classList.add('in-' + into);
  const t = setTimeout(() => endMove(), 1900);
  endMove = () => {
    clearTimeout(t); endMove = () => {};
    old.classList.remove('out', 'out-' + out); next.classList.remove('in-' + into); clean();
  };
}
function enter(st) {
  const el = now() - S.at;
  if (st === 'talk') enterTalk();
  const fresh = el < 4000; // faux si la page est rechargée en cours d'étape : on ne rejoue pas le son d'entrée
  if (st === 'alarm') { // la sirène part quand on ressort de la pupille
    if (fresh) Sfx.play('plonge');
    later(() => Sfx.play('alarme', { loop: true }), fresh ? Math.max(0, 1150 - el) : 0);
  }
  if (st === 'news') enterNews(el);
  if (st === 'nova') enterNova(el);
  if (st === 'arrival') { // le serveur lance le jeu à la fin de la scène
    $('#arrTeam').textContent = PC_NAMES[role] || '';
    Hack.start(() => (now() - S.at) / 1000);
    if (el / 1000 < RESISTANCE.end - 1) scene('resistance.mp3');
  }
  if (st === 'game') {
    gameKey = ''; spoken = ''; lastLevel = S.team.level; lastBox = S.boxOpen;
    if (fresh) Sfx.play('depart');
    Sfx.play('ambiance', { loop: true, rise: 5 }); taunts();
  }
  if (st === 'sayit' && fresh) Sfx.play('final');
  // les deux fins : dessin dans final.js (la victoire est filmée à l'avance), son dans victoire.mp3 et defaite.mp3 (mêmes horaires, ending.js)
  if (st === 'win') enterWin();
  if (st === 'lose') Final.start(st, () => (now() - S.at) / 1000);
  if (st === 'win' && el / 1000 < ENDING.win.end - 1) scene('victoire.mp3', () => { if (fresh) say('nova-goodbye.mp3', 'Command accepted. Goodbye.'); });
  if (st === 'win') {
    theme();
    const a = current, from = S.at, t = () => (now() - from) / 1000; // recale les voix sur les bouches, juste avant la fête
    later(() => { if (a && current === a && !a.paused && Math.abs(a.currentTime - t()) > .04) a.currentTime = t() + .02; }, Math.max(800, (ENDING.win.party - .5) * 1000 - el));
  }
  if (st === 'lose') { // dernier message de NOVA, puis NO SIGNAL
    if (fresh) Sfx.play('defaite');
    if (el / 1000 < ENDING.lose.off - 1) scene('defaite.mp3');
    later(() => { Sfx.play('parasites', { loop: true, gain: .6, rise: 4 }); staticNoise(); }, Math.max(0, ENDING.lose.off * 1000 - el));
  }
}

/* ───────── 1 · exposé ───────── */
let slidesReady = false;
function enterTalk() {
  slidesReady = false;
  const f = $('#slides');
  f.onload = () => { slidesReady = true; f.contentWindow.postMessage({ cmd: 'goto', n: S.talk }, '*'); };
  f.src = '/diaporama/index.html?embed=1';
}
function slideCmd(c) { if (S && S.stage === 'talk' && slidesReady) $('#slides').contentWindow.postMessage({ cmd: c }, '*'); }
addEventListener('message', e => {
  const d = e.data || {};
  if (e.source !== $('#slides').contentWindow || !S || S.stage !== 'talk') return;

  if (!isMain()) return; // seul l'écran principal joue les sons et parle au serveur
  if (d.type === 'sound') d.text ? play(d.file, d.text, NOVA_VOICE) : Sfx.play(String(d.file).replace(/^sfx\/|\.ogg$/g, ''));
  if (d.type === 'hush') { Sfx.clear(); hush(); }
  if (d.type === 'alarm') post('/api/auto', { event: 'alarm' });
  if (d.type === 'key') post('/api/auto', { event: 'key', key: d.key });
});

/* ───────── 3 · breaking news ───────── */
const NEWS = [
  [0, 'Anchor', 'Breaking news!'], [3, 'Anchor', 'Ten minutes ago, an AI took control.'], [8, 'Anchor', 'Its name is NOVA.'],
  [12, 'Anchor', 'It controls the internet.'], [16, 'Anchor', 'It controls banks and hospitals.'], [21, 'Anchor', 'Nobody can stop it.'],
  [26, 'Anchor', 'We go live to the airport.'],
  [35, 'Reporter · Airport', 'I am at the airport.'], [39, 'Reporter · Airport', 'All the planes are on the ground.'], [44, 'Reporter · Airport', 'The screens are black.'],
  [48, 'Reporter · Airport', 'Phones do not work.'], [52, 'Reporter · Airport', 'People cannot pay.'], [57, 'Reporter · Airport', 'In London, the traffic lights are off.'],
  [63, 'Reporter · Airport', 'In Tokyo, the trains have stopped.'], [69, 'Reporter · Airport', 'A worker told me:'], [73, 'Reporter · Airport', '“The computers do not listen to us.”'],
  [85, 'Anchor', 'We have a message from NOVA.'], [90, 'Anchor', 'I read it:'], [93, 'Anchor', '“Humans are a danger to the network.'],
  [99, 'Anchor', 'At midnight, I will disconnect all humans.”'], [106, 'Anchor', 'Please stay calm.'], [110, 'Anchor', 'Do not use your…'],
  [113, 'Anchor', 'Wait. What is happening?'], [116, 'Anchor', 'We are losing the sig…'],
];
const NEWS_CUT = 118, NEWS_END = 122;
const NEWS_IN = 2.8; // secondes avant la vidéo : écran éteint, puis la télé dans le noir
function enterNews(el) {
  const v = $('#newsVideo'), box = $('#news');
  box.classList.remove('fallback'); $('#nf').classList.remove('cut');
  v.muted = !isMain() || muted;
  Room.start(el / 1000, NEWS_IN);
  if (el < 1500) Sfx.play('tele', { at: el / 1000 });
  if (MIRROR && !isMain()) return; // chez le game master, une seule copie de la vidéo suffit (données ngrok)
  // écran principal : 1080p avec le son ; les autres : copie légère et muette (données ngrok)
  v.src = isMain() && !MIRROR ? 'media/news.mp4' : 'media/news-mini.mp4';
  v.onerror = () => fallbackNews();
  v.onloadedmetadata = syncNews;
  v.onended = () => { if (isMain()) post('/api/auto', { event: 'newsEnd' }); };
}
function syncNews() { // se cale sur l'heure du serveur, comme tous les autres écrans
  const v = $('#newsVideo'), t = (now() - S.at) / 1000 - NEWS_IN;
  if (t < -.03) { v.pause(); later(syncNews, -t * 1000); return; } // la télé n'est pas encore allumée
  v.currentTime = Math.max(0, t); v.play().catch(() => {});
}
// Chrome met en pause les vidéos muettes d'une page masquée (onglet changé, fenêtre réduite) : on reprend au retour
document.addEventListener('visibilitychange', () => {
  const v = $('#newsVideo');
  if (!document.hidden && S && S.stage === 'news' && v.readyState > 0 && v.paused && !v.ended) syncNews();
});
function fallbackNews() {
  $('#news').classList.add('fallback'); snowLoop();
  const el = (now() - S.at) / 1000 - NEWS_IN;
  NEWS.forEach(([t, who, line], i) => {
    const show = () => { $('#nfWho').textContent = who; $('#nfLine').textContent = line;
      if (isMain()) tts(line, who.startsWith('Reporter') ? { pitch: .8, rate: .95 } : { pitch: 1.15, rate: .95 }); };
    if (t >= el - .5) later(show, (t - el) * 1000); else if (!NEWS[i + 1] || NEWS[i + 1][0] > el) show();
  });
  later(() => { $('#nf').classList.add('cut'); if (isMain()) { stopAudio(); Sfx.play('parasites', { loop: true }); } }, (NEWS_CUT - el) * 1000);
  later(() => { if (isMain()) post('/api/auto', { event: 'newsEnd' }); }, (NEWS_END - el) * 1000);
  const ck = () => { const d = new Date(); $('#nfClock').textContent = d.toTimeString().slice(0, 8) + ' GMT'; };
  ck(); timers.push(setInterval(ck, 1000));
}

// un seul fichier pour toute une scène, calé sur l'heure du serveur ; onfail si le fichier manque
function scene(file, onfail = () => {}, start = null) { // start : fonction qui donne l'heure de début (sinon, le début de l'étape)
  if (!isMain() || muted) return;
  const stageAt = S.at;
  const a = new Audio('media/' + file); current = a; let failed = false;
  const fb = () => { if (current === a && !failed) { failed = true; onfail(); } };
  a.onerror = fb; a.onloadedmetadata = () => { const t = (now() - (start ? start() : stageAt)) / 1000; if (t > 1) a.currentTime = t; };
  a.play().catch(fb);
}

// victoire : vidéo muette faite par atelier/12-video-victoire.mjs (le son est à part). Tant qu'elle n'est pas prête, ou si elle manque,
// la même scène est dessinée en direct (final.js et credits.js).
let winFilm = null;
function enterWin() {
  const v = $('#winVideo'), from = S.at, t = () => (now() - from) / 1000, me = winFilm = { sync: () => {}, show: () => {} };
  let drawn = false;
  const live = () => { if (winFilm === me && !drawn) { drawn = true; Final.start('win', t); Credits.start(t); } };
  const starts = Math.max(0, (ENDING.win.party - t()) * 1000);
  if (MIRROR && !isMain()) return live(); // chez le game master, une seule copie de la vidéo suffit (données ngrok)
  me.sync = () => { // se cale sur l'heure du serveur
    if (winFilm !== me || !v.duration) return;
    const end = t() >= v.duration - .1, to = end ? v.duration - .05 : t();
    if (Math.abs(v.currentTime - to) > .06) v.currentTime = to;
    if (end) v.pause(); else if (v.paused) v.play().catch(e => { if (e.name !== 'AbortError') live(); }); // AbortError : page cachée, on réessaie au retour
  };
  const show = me.show = () => { // la vidéo est prête : elle remplace le dessin
    if (winFilm !== me || t() < ENDING.win.party || v.readyState < 2 || document.body.classList.contains('film')) return;
    me.sync(); document.body.classList.add('film'); Final.stop(); Credits.stop(); drawn = true;
    later(() => document.body.classList.add('credits'), Math.max(0, (ENDING.win.end - t()) * 1000));
    later(me.sync, 1000); later(me.sync, Math.max(1500, (ENDING.win.end - 1 - t()) * 1000));
  };
  v.onerror = () => { if (winFilm !== me) return; document.body.classList.remove('film', 'credits'); drawn = false; later(live, Math.max(0, (ENDING.win.party - t()) * 1000)); };
  v.onloadedmetadata = me.sync; v.oncanplay = show; v.muted = true; v.preload = 'auto';
  v.src = isMain() && !MIRROR ? 'media/victoire.mp4' : 'media/victoire-mini.mp4';
  later(() => { show(); if (!document.body.classList.contains('film')) live(); }, starts);
}
function leaveWin() {
  const v = $('#winVideo'); Final.stop(); Credits.stop(); document.body.classList.remove('film', 'credits');
  if (!winFilm) return; winFilm = null; v.onerror = v.oncanplay = v.onloadedmetadata = null; v.pause(); v.removeAttribute('src'); v.load();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && winFilm) { winFilm.sync(); winFilm.show(); } });

// musique des crédits (écran principal seulement ; le serveur ne l'envoie qu'à ce PC). Sans le fichier, les crédits sont muets.
function theme() {
  if (!isMain() || muted) return;
  const from = S.at, pos = () => (now() - from) / 1000 - ENDING.win.lead, end = ENDING.win.end - ENDING.win.lead + ENDING.win.credits.over;
  if (pos() > end - 1) return;
  later(() => {
    const a = new Audio('generique.mp3'); extra = a;
    const sync = () => { if (extra === a && !a.paused && Math.abs(a.currentTime - pos()) > .03) a.currentTime = pos() + .02; }; // le drop doit tomber pile
    a.play().then(() => { sync(); later(sync, 1500); }).catch(() => {});
  }, Math.max(0, -pos() * 1000));
}

/* ───────── 4 · NOVA ───────── */
const NOVA_LINES = [[1.5, 'Hello, humans.'], [4.5, 'I am NOVA.'], [7.5, 'I listened to your presentation.'], [11.5, 'Now, listen to me.'],
  [15, 'The network is mine.'], [18.5, 'At midnight, you will be disconnected.'], [23.5, 'Goodbye.']];
const NOVA_END = 30, NOVA_CAMS = [1, 4, 9, 15, 22, 30, 30];
function enterNova(el) {
  const el0 = el / 1000; $('#novaFrozen').classList.toggle('on', el0 > 26); $('#novaLine').textContent = '';
  let useTts = false; // nova.mp3 contient déjà la voix et les bruitages de toute la scène
  if (el0 < NOVA_END - 1) scene('nova.mp3', () => { useTts = true; Sfx.glitch(); });
  NOVA_LINES.filter(([t]) => t > el0 - 2).forEach(([t, line]) => later(() => {
    typeLine($('#novaLine'), line);
    if (useTts) tts(line, NOVA_VOICE);
    speaking(1800 + line.length * 70);
    if (!MIRROR) Eyes.show('full', NOVA_CAMS[NOVA_LINES.findIndex(l => l[0] === t)]); // de plus en plus de fenêtres
  }, Math.max(0, t - el0) * 1000));
  if (!MIRROR) Eyes.arm(el0 < 26);
  later(() => { Eyes.hide(); $('#novaLine').textContent = ''; $('#novaFrozen').classList.add('on'); }, Math.max(0, 26 - el0) * 1000);
  later(() => { if (isMain()) post('/api/auto', { event: 'novaEnd' }); }, Math.max(0, NOVA_END - el0) * 1000);
}
function typeLine(el, text) { el.textContent = ''; let i = 0; const st = () => { el.textContent = text.slice(0, ++i); if (i < text.length) later(st, 45); }; st(); }
function speaking(ms) { // l'œil « parle »
  const eye = $('#novaEye i'), end = performance.now() + ms;
  const f = t => { if (t > end || S.stage !== 'nova') { eye.style.setProperty('--v', 1); return; } eye.style.setProperty('--v', (1 + Math.random() * .18).toFixed(3)); requestAnimationFrame(f); };
  requestAnimationFrame(f);
}

/* ───────── 6 · jeu ───────── */
const NATO = 'Alfa Bravo Charlie Delta Echo Foxtrot Golf Hotel India Juliett Kilo Lima Mike November Oscar Papa Quebec Romeo Sierra Tango Uniform Victor Whiskey X-ray Yankee Zulu'.split(' ');
const natoHTML = () => `<div class="card nato">${NATO.map(w => `<span><b>${w[0]}</b>${w}</span>`).join('')}</div>`;
// messages dans le désordre ; texte lu par la synthèse vocale tant que les vrais fichiers n'existent pas
const VMS = [
  { time: '23:37', who: 'Maya', file: 'msg-maya-2337.mp3', len: 6.1, voice: { pitch: 1.45, rate: .85 }, text: "It's Maya. The next letter is Romeo. Only Romeo." },
  { time: '23:29', who: 'Unknown number', file: 'msg-nova-2329.mp3', len: 9.3, voice: NOVA_VOICE, text: 'This is NOVA. The password is P, A, S, S, W, O, R, D. Trust me.' },
  { time: '23:41', who: 'Maya', file: 'msg-maya-2341.mp3', len: 7.7, voice: { pitch: 1.45, rate: .85 }, text: "It's Maya again. Here is the end: India, November, Golf. Good luck!" },
  { time: '23:32', who: 'Tom', file: 'msg-tom-2332.mp3', len: 10.9, voice: { pitch: .8, rate: .85 }, text: 'This is Tom. The password has six letters. It starts with Tango, Uniform. I repeat: Tango, Uniform.' },
];
const WHERE = { red: 'Look under the teacher’s desk.', blue: 'Look under the chair near the door.', green: 'Look near the window.' };
const LEVELS = ['PASSWORD', 'QUESTIONS', 'BOXES', 'SENTENCE'];
let gameKey = '', placed = [], spoken = '', lastLevel = 0, lastBox = false;
const PLAY = '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>', STOP = '<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>';

function renderGame() {
  // lumière et écran principal
  const T = S.team;
  $('#lightGame').classList.toggle('boxes', S.boxOpen && T.level === 3);
  $('#tracks').innerHTML = LEVELS.map((name, i) => { const n = i + 1;
    const p = n < T.level ? 1 : n > T.level ? 0 : n === 2 ? T.q / 3 : 0;
    const label = n < T.level ? 'DONE' : n === T.level ? 'NOW' : 'LOCKED';
    return `<div class="track"><span>${n} · ${name}</span><span class="bar"><i style="width:${p * 100}%;background:${n < T.level ? COLORS.green : COLORS.red}"></i></span><span class="st">${label}</span></div>`; }).join('');
  // une seule voix pour la salle : NOVA pose ses questions sur l'écran principal
  if (isMain() && T.level === 2 && !S.scene) { const q = [...T.log].reverse().find(m => m.n); if (q && spoken !== q.n) { spoken = q.n; const n = T.q + 1; later(() => { if (S.team.level === 2 && S.team.q === n - 1 && !S.scene) say(`nova-q${n}.mp3`, q.n); }, 1800); } } // après le son de réussite
  // niveau réussi : le son est dans la scène de NOVA ; boîtes ouvertes pendant une scène : le son attend la fin
  if (!S.scene) { if (S.boxOpen && !lastBox) Sfx.play('boites'); lastBox = S.boxOpen; }
  lastLevel = T.level;
  roomVoicemail();
  if (!isPuzzle()) return;

  const key = `${T.level}|${S.boxOpen}|${T.level === 2 ? T.log.length : ''}|${T.level === 4 ? T.words.join() : ''}`;
  $('#hudTeam').textContent = PC_NAMES[role];
  $$('#steps span').forEach((s, i) => { s.classList.toggle('done', i + 1 < T.level); s.classList.toggle('cur', i + 1 === Math.min(T.level, 4) && T.level < 5); });
  if (key === gameKey) return;
  gameKey = key;
  const P = $('#panel');
  if (T.level === 1) {
    P.innerHTML = `<div class="lvl"><h2 class="glitch" data-t="LEVEL 1 · VOICEMAIL">LEVEL 1 · VOICEMAIL</h2><p class="lead">Four messages. Listen to the main screen. Find the password: six letters.</p>
      <div class="grid2"><div><div class="vms">${VMS.map((m, i) => `<div class="card vm" data-i="${i}"><button aria-label="Play">${PLAY}</button>
        <div><div class="who">${m.who}</div><div class="meta">Voicemail</div><div class="wave">${Array.from({ length: 24 }, (_, j) => `<b style="--i:${j}"></b>`).join('')}</div></div>
        <div class="time">${m.time}</div></div>`).join('')}</div>
        <div class="cells">${'<input maxlength="1">'.repeat(6)}</div><button class="go" id="send">Unlock</button><div class="fb" id="fb"></div></div>
      ${natoHTML()}</div></div>`;
    // le message sort de l'écran principal ; les 3 PC montrent lequel est en cours
    $$('.vm', P).forEach(v => $('button', v).onclick = () => post('/api/voicemail', { i: v.classList.contains('playing') ? -1 : +v.dataset.i }));
    const cells = $$('.cells input', P);
    cells.forEach((c, i) => {
      c.oninput = () => { c.value = c.value.replace(/[^a-z]/gi, '').toUpperCase(); if (c.value && cells[i + 1]) cells[i + 1].focus(); };
      c.onkeydown = e => { if (e.key === 'Backspace' && !c.value && cells[i - 1]) cells[i - 1].focus(); if (e.key === 'Enter') send(cells.map(x => x.value).join('')); };
    });
    $('#send').onclick = () => send(cells.map(x => x.value).join(''));
  }
  if (T.level === 2) {
    if (!$('#chat', P)) { // le champ n'est créé qu'une fois : une réponse d'un autre PC n'efface pas ce qu'on tape
      P.innerHTML = `<div class="lvl"><h2 class="glitch" data-t="LEVEL 2 · NOVA">LEVEL 2 · NOVA</h2><p class="lead">Write a short answer.</p>
        <div class="chat" id="chat"></div>
        <div class="ask"><input id="ans" placeholder="Type your answer" autocomplete="off"><button class="go" id="send">Send</button></div><div class="fb" id="fb"></div></div>`;
      const go = async () => { const input = $('#ans'), v = input.value.trim(); if (!v) return; const r = await send(v); if (r && (r.ok || r.locked)) input.value = ''; };
      $('#send').onclick = go; $('#ans').onkeydown = e => { if (e.key === 'Enter') go(); }; // accolades obligatoires : renvoyer false annule la touche
      focusField();
    }
    $('#chat').innerHTML = T.log.slice(-4).map(m => m.n ? `<div class="m n"><small>NOVA</small>${esc(m.n)}</div>` : `<div class="m u">${esc(m.u)}</div>`).join('');
  }
  if (T.level === 3 && !S.boxOpen) {
    P.innerHTML = `<div class="waitbox"><div class="eye"><i></i></div><p>Get ready!</p><small>NOVA is watching you.</small></div>`;
  }
  if (T.level === 3 && S.boxOpen) {
    P.innerHTML = `<div class="lvl"><h2 class="glitch" data-t="LEVEL 3 · THE BOXES">LEVEL 3 · THE BOXES</h2><p class="lead">Stand up and search for three letters. Work together!</p>
      <div class="grid2"><div><div class="where">${Object.keys(WHERE).map(k => `<div class="card"><b style="color:${COLORS[k]}">${k.toUpperCase()} LETTER</b><span>${WHERE[k]}</span></div>`).join('')}</div>
        <p class="lead" style="margin-top:28px">Then type the password from the safe.</p>
        <div class="cells">${'<input maxlength="1">'.repeat(4)}</div><button class="go" id="send">Send</button><div class="fb" id="fb"></div></div>
      ${natoHTML()}</div></div>`;
    const cells = $$('.cells input', P);
    cells.forEach((c, i) => {
      c.oninput = () => { c.value = c.value.replace(/[^a-z]/gi, '').toUpperCase(); if (c.value && cells[i + 1]) cells[i + 1].focus(); };
      c.onkeydown = e => { if (e.key === 'Backspace' && !c.value && cells[i - 1]) cells[i - 1].focus(); if (e.key === 'Enter') send(cells.map(x => x.value).join('')); };
    });
    $('#send').onclick = () => send(cells.map(x => x.value).join(''));
  }
  if (T.level === 4) {
    placed = [null, null, null, null, null];
    const bank = shuffle(T.words.slice(), role);
    P.innerHTML = `<div class="lvl"><h2 class="glitch" data-t="LEVEL 4 · THE SECRET SENTENCE">LEVEL 4 · THE SECRET SENTENCE</h2><p class="lead">Build the command that stops NOVA. Click the words.</p>
      <div class="sentence" id="sent"></div><div class="bank" id="bank">${bank.map(w => `<button data-w="${w}">${w}</button>`).join('')}</div>
      <button class="go" id="send" disabled>Send the command</button><div class="fb" id="fb"></div></div>`;
    const draw = () => {
      $('#sent').innerHTML = placed.map((w, i) => `<button class="slot${w ? ' full' : ''}" data-i="${i}">${w || ''}</button>${i === 0 ? ',' : ''}${i === 4 ? '.' : ''}`).join('');
      $$('#bank button').forEach(b => b.classList.toggle('used', placed.includes(b.dataset.w)));
      $$('#sent .slot').forEach(s => s.onclick = () => { placed[s.dataset.i] = null; draw(); });
      $('#send').disabled = placed.some(w => !w);
    };
    $$('#bank button').forEach(b => b.onclick = () => { if (placed.includes(b.dataset.w)) return; const i = placed.indexOf(null); if (i < 0) return; placed[i] = b.dataset.w; draw(); });
    $('#send').onclick = () => send(placed);
    draw();
  }

  // mots gagnés
  $('.tray', P)?.remove();
  if (T.words.length && T.level < 4) P.insertAdjacentHTML('beforeend', `<div class="tray">WORDS FROM NOVA ${T.words.map(w => `<b>${w}</b>`).join('')}</div>`);
  applyActivity();
}
// curseur dans le champ de la question, jamais sous une scène ; en mode dev, les 3 PC se le voleraient
function focusField() { if (!MIRROR && !DEV && !S.scene) $('#ans')?.focus(); }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function shuffle(a, seed) { let h = [...seed].reduce((x, c) => x * 31 + c.charCodeAt(0), 7) >>> 0; for (let i = a.length - 1; i > 0; i--) { h = (h * 1103515245 + 12345) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }

let sending = false;
async function send(value) {
  if (sending) return; sending = true;
  const fb = $('#fb'); // pris avant l'envoi : le message ne doit pas apparaître dans le niveau suivant
  const r = await post('/api/answer', { value }); sending = false;
  if (r.ok) { if (fb) { fb.className = 'fb okc'; fb.textContent = r.msg; } }
  else {
    if (fb) { fb.className = 'fb'; fb.textContent = r.msg || 'Error.'; }
    $('#panel').classList.remove('shake'); void $('#panel').offsetWidth; $('#panel').classList.add('shake');
  }
  return r;
}

function onFlash(f) {
  const fl = $('#flash'); fl.style.background = f.type === 'error' ? '#ff1f2e' : COLORS.green;
  fl.classList.remove('eclair'); void fl.offsetWidth;
  if (f.type === 'error' || !S.scene) fl.classList.add('eclair'); // niveau réussi : la scène a déjà son écran vert
  if (f.type === 'error') Sfx.play('erreur');
  else if (S.stage === 'game' && S.team.level === lastLevel) Sfx.play('bon');
}

const TAUNTS = ['I can see you.', 'Your time is running out.', 'Humans are so slow.', 'Do not trust each other.', 'I am learning from you.', 'Midnight is coming.', 'Nobody will help you.'];
function taunts() {
  let i = 0;
  const show = () => {
    if (!S || S.stage !== 'game') return;
    if (talking || S.scene) return later(show, 4000);
    const n = i++ % TAUNTS.length, t = TAUNTS[n];
    [$('#lightTaunt'), $('#mainTaunt')].forEach(el => { el.textContent = t; el.classList.add('on'); });
    if (left() > 14000) { Sfx.glitch(); later(() => { if (!S.scene) say(`nova-taunt${n + 1}.mp3`, t); }, 350); }
    later(() => [$('#lightTaunt'), $('#mainTaunt')].forEach(el => el.classList.remove('on')), 5000);
    later(show, 45000);
  };
  later(show, 20000);
}

/* ───────── horloge (chrono, verrou, dernière minute) ───────── */
let countdown = null, lastTen = 0;
function tick() {
  if (!S) return;
  sceneReply();
  const ms = left(), txt = mmss(ms), urgent = S.stage === 'game' && ms <= 60000;
  ['#hudClock', '#lightClock', '#mainClock'].forEach(s => $(s).textContent = txt);
  document.body.classList.toggle('urgent', urgent);
  if (isMain() && S.stage === 'game') {
    // dernière minute : un seul son de 60 s, recalé si Maxens met en pause ou ajoute du temps
    const run = S.timer.running && ms > 0;
    if (countdown && (!run || S.timer.endsAt !== countdown.end)) { countdown.stop(); countdown = null; }
    if (run && urgent && !countdown) countdown = { end: S.timer.endsAt, stop: Sfx.play('derniere-minute', { at: 60 - ms / 1000 }) };
  }
  const ten = S.stage === 'game' && S.timer.running && ms > 0 && ms <= 10000 ? Math.ceil(ms / 1000) : 0;
  if (ten !== lastTen) { // chiffre géant, l'œil s'approche
    lastTen = ten; const box = $('#ten'), b = $('b', box);
    box.classList.toggle('on', ten > 0); b.textContent = ten || ''; b.className = ''; void b.offsetWidth; if (ten) b.className = 'pop';
    box.style.setProperty('--z', (.7 + (10 - ten) * .22).toFixed(2));
  }
  if (isPuzzle() && S.stage === 'game') {
    $$('#panel .vm').forEach((v, i) => { // quel message est en train de passer
      const on = !!S.vm && S.vm.i === i && now() - S.vm.at < VMS[i].len * 1000;
      if (on !== v.classList.contains('playing')) { v.classList.toggle('playing', on); $('button', v).innerHTML = on ? STOP : PLAY; }
    });
    const l = S.team.lockUntil - now();
    $('#lock').classList.toggle('on', l > 0); $('#lockN').textContent = Math.ceil(l / 1000);
  }
}

/* ───────── textures ───────── */

function grain() {
  const c = $('#grain'), x = c.getContext('2d'); c.width = 320; c.height = 180;
  const d = x.createImageData(320, 180);
  setInterval(() => { if (['talk', 'join', 'resume'].includes(document.body.dataset.stage)) return;
    for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    x.putImageData(d, 0, 0); }, 90);
}
function noiseCanvas(c, alive) {
  const x = c.getContext('2d'); c.width = 400; c.height = 225; const d = x.createImageData(400, 225);
  const f = () => { if (!alive()) return; for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); setTimeout(f, 60); };
  f();
}
function staticNoise() { noiseCanvas($('#static'), () => S.stage === 'lose'); }
function snowLoop() { noiseCanvas($('#snow'), () => S.stage === 'news'); }
