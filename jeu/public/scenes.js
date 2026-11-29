// LAST CLICK : scènes de NOVA après chaque niveau (textes et horaires : interludes.js). Chaque écran montre autre chose.
// Tout dépend du temps écoulé : une page rechargée reprend au bon endroit.
const Scenes = (() => {
  const root = document.getElementById('inter'), I = INTERLUDES, PCS = { pc1: 'COMPUTER 1', pc2: 'COMPUTER 2', pc3: 'COMPUTER 3' };
  const beat = 'h60l12,-14 12,14h22l10,18 16,-92 18,112 12,-38h24l16,-22 18,22h60';
  root.innerHTML = `
    <div class="scWin"><div class="scRing"></div><div class="scRing two"></div>
      <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><path d="M34,62L53,81 88,42"/></svg>
      <h2></h2><p></p></div>
    <div class="scNova">
      <svg class="scEcg" viewBox="0 0 1200 200" preserveAspectRatio="none"><path pathLength="100" d="M0,110${beat.repeat(5)}"/></svg>
      <div class="eye"><i></i></div>
      <svg class="scCrack" viewBox="-100 -100 200 200">${['M0,-4L-16,-26 -7,-48 -30,-72 -24,-98', 'M2,0L27,-13 38,-36 66,-45 96,-70', 'M0,3L22,24 17,46 41,66 39,98', 'M-3,2L-27,12 -46,4 -67,28 -98,34', 'M-16,-26L-42,-34 -58,-60', 'M22,24L52,27 78,16'].map(d => `<path pathLength="100" d="${d}"/>`).join('')}</svg>
      <div class="scBig"></div><div class="scInfo"></div>
      <div class="scVote"><button data-v="yes">YES</button><button data-v="no">NO</button></div>
      <div class="scCards">${Object.entries(PCS).map(([k, n]) => `<div data-pc="${k}"><small>${n}</small><b></b></div>`).join('')}</div>
      <div class="scBar"><i></i></div></div>
    <div class="scLine"></div>
    <div class="scClock"><b></b><span></span></div>`;
  const q = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)];
  const ui = { eye: q('.eye'), big: q('.scBig'), info: q('.scInfo'), line: q('.scLine'), bar: q('.scBar i') };
  let timer = 0, key = '', cur = null, votes = {}, role = '', mine = '';
  const text = (el, v) => { if (el.textContent !== v) el.textContent = v; };
  all('.scVote button').forEach(b => b.onclick = () => { if (!cur || !PCS[role]) return; mine = b.dataset.v; cur.vote(role, mine); draw(); });

  // ce que cet écran montre : eye (taille, 0 = caché), big, info, tone, vote, cards, ecg, crack
  function view(n, t) {
    const c = I.all[n], pc = !!PCS[role], main = role === 'main', v = { eye: 1, big: '', info: '', tone: 'red', cards: null };
    if (n === 1) {
      const jump = c.jumps.filter(j => t >= j[0]).at(-1)?.[1];
      if (jump === 'all') v.eye = 2;
      else if (jump) { v.eye = jump === role ? 1.7 : 0; if (main && !v.eye) v.info = 'WHERE IS NOVA?'; }
      else if (t >= c.lines[1][0] + 1.4) v.eye = 0; // elle disparaît avant de sauter
    }
    if (n === 2) {
      const open = t >= c.vote[0] && t < c.vote[1], done = t >= c.vote[1];
      if (open) {
        v.eye = .75;
        if (pc) { v.vote = true; v.info = votes[role] ? 'YOU CAN CHANGE YOUR ANSWER' : 'ANSWER NOVA'; } else if (main) v.info = 'TALK TOGETHER AND VOTE!';
        v.bar = 1 - (t - c.vote[0]) / (c.vote[1] - c.vote[0]);
      }
      if (main && t >= c.vote[0]) v.cards = k => (votes[k] || (done ? '-' : '?')).toUpperCase();
      if (done) { v.eye = 1.1; v.ecg = true; if (pc) v.big = (votes[role] || 'NO ANSWER').toUpperCase(); }
    }
    if (n === 3) {
      const flip = t >= c.flip, w = c.words[role], first = Math.min(...Object.values(c.words).map(x => x[0]));
      if (t >= first - .6) {
        v.eye = pc || flip ? 0 : 1;
        if (pc && t >= w[0]) v.big = flip ? w[2] : w[1];
        if (main) { v.info = flip ? 'THE RESISTANCE CHANGED THE MESSAGE' : 'LOOK AT THE THREE COMPUTERS'; if (flip) v.big = 'YOU CAN WIN'; }
        if (role === 'light' && flip) v.big = 'YOU CAN WIN';
        if (flip) v.tone = 'green'; v.loud = !flip && t >= c.lines[3][0];
      }
    }
    if (n === 4) {
      const o = c.offers[role], broken = t >= c.crack;
      if (pc && t >= o[0] && !broken) { v.eye = .6; v.big = o[1]; v.info = 'DO NOT TRUST NOVA'; } else v.eye = broken ? 1.8 : 1.1;
      v.crack = broken; v.beg = !broken;
    }
    return v;
  }
  function draw() {
    if (!cur) return;
    const n = cur.n, c = I.all[n], t = cur.elapsed(), won = t < I.win;
    root.style.opacity = Math.max(0, Math.min(1, (c.end - t) / .5)).toFixed(2); // fondu de fin
    const v = won ? null : view(n, t), restart = n < 4 && t >= c.end - 3;
    // classes et textes : seulement quand quelque chose change, sinon les animations repartiraient de zéro
    const cls = ['on', 's' + n, won ? 'won' : 'nova', v?.tone || '', v?.vote ? 'vote' : '', v?.cards ? 'cards' : '', v?.ecg ? 'ecg' : '', v?.crack ? 'crack' : '', v?.beg ? 'beg' : '', v?.loud ? 'loud' : '', v?.bar ? 'bar' : '', restart ? 'restart' : ''].filter(Boolean).join(' ');
    if (cls !== key) { key = cls; root.className = cls; }
    text(q('.scClock b'), cur.clock()); text(q('.scClock span'), restart ? 'THE CLOCK STARTS AGAIN' : 'CLOCK STOPPED');
    if (won) { text(ui.line, ''); return; }
    ui.eye.style.setProperty('--z', v.eye); root.style.setProperty('--z', v.eye);
    if (ui.big.textContent !== v.big) { ui.big.textContent = v.big; ui.big.style.setProperty('--n', Math.max(3, v.big.length)); ui.big.classList.remove('pop'); void ui.big.offsetWidth; ui.big.classList.add('pop'); }
    text(ui.info, v.info);
    ui.bar.style.transform = `scaleX(${Math.max(0, v.bar || 0).toFixed(3)})`;
    const chosen = votes[role] || mine;
    all('.scVote button').forEach(b => b.classList.toggle('sel', b.dataset.v === chosen));
    if (v.cards) all('.scCards div').forEach(d => { const x = v.cards(d.dataset.pc); text(d.querySelector('b'), x); d.className = /YES|NO/.test(x) ? 'set' : ''; });
    const said = [...c.lines, ...(c.reply ? [[c.reply, c.replies[I.result(votes)]]] : [])].filter(l => t >= l[0]).at(-1);
    const away = n === 1 && t >= c.jumps[0][0] && !v.eye; // scène 1 : la phrase ne s'affiche que là où se trouve NOVA
    text(ui.line, said && !away && t < c.end - 1 ? said[1].slice(0, Math.max(1, Math.floor((t - said[0]) / .05))) : '');
  }
  return {
    // o : { n, role, elapsed(), clock(), vote(pc, réponse) }
    start(o) {
      this.stop(); cur = o; role = o.role; votes = {}; mine = ''; document.activeElement?.blur?.();
      text(q('.scWin h2'), `LEVEL ${o.n} COMPLETE`); text(q('.scWin p'), ['', 'You found the password!', 'You know a lot about AI!', 'You opened the boxes!', 'You found the sentence!'][o.n]);
      draw(); timer = setInterval(draw, 50);
    },
    votes(v) { votes = v || {}; draw(); },
    stop() { clearInterval(timer); cur = null; key = ''; root.className = ''; root.style.opacity = ''; ui.big.textContent = ui.info.textContent = ui.line.textContent = ''; },
  };
})();
