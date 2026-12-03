// LAST CLICK : règles de la partie (état, réponses, chrono, scènes). Aucune dépendance.
// Utilisé par server.js, et dans le navigateur par la version GitHub Pages (voir pages/construire.js).
// Ce fichier n'est pas dans public/ : avec le serveur, les réponses restent impossibles à lire depuis les PC.
const Regles = (() => {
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
  const GAME_MS = 17 * 60 * 1000, LOCK_MS = 10000, ALARM_MS = 20000;

  // interludes : public/interludes.js ; resistanceEnd : durée de la scène de la Résistance (public/resistance.js), en secondes
  // cmd(data) : envoyé à tous les écrans (diapo suivante ou précédente)
  function create({ interludes, resistanceEnd, cmd = () => {} }) {
    const RESISTANCE_MS = resistanceEnd * 1000;
    // Une seule équipe : toute la classe, sur 3 PC qui avancent ensemble.
    let S;
    function reset() {
      S = { stage: 'join', talk: 0, at: Date.now(), began: 0, boxOpen: false, flash: null, vm: null, scene: null,
        timer: { running: false, endsAt: 0, left: GAME_MS },
        team: { level: 1, q: 0, words: [], lockUntil: 0, log: [] } };
    }
    reset();
    const timeLeft = () => S.timer.running ? Math.max(0, S.timer.endsAt - Date.now()) : S.timer.left;

    // Scène de NOVA après un niveau réussi : le chrono est arrêté, puis repart tout seul (sauf s'il était déjà en pause).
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

    // Un PC d'énigmes lance ou arrête un message : il est joué par l'écran principal
    function voicemail(i) {
      const ok = S.stage === 'game' && !S.scene && S.team.level === 1 && [-1, 0, 1, 2, 3].includes(i);
      if (ok) S.vm = i < 0 ? null : { i, at: Date.now() };
      return ok;
    }
    // Scène 2 : le premier clic répond pour toute la classe, et la scène continue
    function vote(pc, v) {
      const c = S.scene, t = c ? (Date.now() - c.at) / 1000 : 0, w = c && interludes.all[c.n].vote;
      const ok = !!w && !c.vote && t >= w[0] && t < w[1] && ['pc1', 'pc2', 'pc3'].includes(pc) && ['yes', 'no'].includes(v);
      if (ok) { c.vote = v; c.at = Date.now() - w[1] * 1000; }
      return ok;
    }
    // Envoyé par l'écran principal : le diaporama lance l'alarme, fin des news, fin de NOVA, touches du diaporama
    function auto(event, key) {
      if (event === 'alarm' && S.stage === 'talk') { setStage('alarm'); return true; }
      if (event === 'newsEnd' && S.stage === 'news') { setStage('nova'); return true; }
      if (event === 'novaEnd' && S.stage === 'nova') { setStage('arrival'); return true; }
      if (event === 'key' && S.stage === 'talk' && ['next', 'prev'].includes(key)) return control(key, {});
      return false;
    }

    // À appeler souvent (10 fois par seconde). Renvoie true si l'état a changé.
    // Fin du chrono = défaite. Les news se lancent 20 s après l'alarme, et le jeu à la fin de la scène de la Résistance.
    function tick() {
      if (S.timer.running && ['game', 'sayit'].includes(S.stage) && timeLeft() <= 0) { S.timer.left = 0; S.timer.running = false; setStage('lose'); return true; }
      if (S.stage === 'alarm' && Date.now() - S.at >= ALARM_MS) { setStage('news'); return true; }
      if (S.stage === 'arrival' && Date.now() - S.at >= RESISTANCE_MS) { setStage('game'); return true; }
      if (S.scene && Date.now() - S.scene.at >= interludes.all[S.scene.n].end * 1000) { endScene(); return true; }
      return false;
    }

    return {
      get state() { return S; },
      load(saved) { if (saved && saved.team && saved.timer) S = saved; }, // reprise d'une partie enregistrée (version GitHub Pages)
      answer, control, voicemail, vote, auto, tick,
    };
  }
  return { create };
})();
if (typeof module !== 'undefined') module.exports = Regles;
