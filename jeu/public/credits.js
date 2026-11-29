// LAST CLICK : crédits de fin, après la photo de la victoire. Tout est calé sur la musique (mesures : ending.js, son : atelier/11-generique.mjs).
// Dessins originaux, personnages de hack.js et final.js. Une page rechargée reprend à la bonne carte.
const Credits = (() => {
  const W = ENDING.win, C = W.credits, P = Hack.parts, F = Final.parts;
  const root = document.createElement('div'); root.id = 'credits'; document.getElementById('final').after(root);

  /* ───── lettres découpées ───── */
  const FONTS = ['Impact', 'Arial Black', 'Georgia', 'Bahnschrift', 'Impact'];
  // x, y : début et milieu de la ligne ; width : largeur maximale
  function cut(text, x, y, size, width, from = 0) {
    const s = Math.min(size, width / (text.length * .78)), step = s * .78;
    return [...text].map((ch, i) => {
      if (ch === ' ') return '';
      const n = i + from, k = (n * 7 + text.length) % 5, w = s * .41, h = s * .56, j = v => (((n * 37 + v * 53) % 17) - 8) / 8 * s * .05;
      const [back, ink] = [['#fff', '#0b0b12'], ['#0b0b12', '#fff'], ['var(--c)', '#0b0b12'], ['#fff', 'var(--a)'], ['#0b0b12', 'var(--c)']][k];
      return `<g transform="translate(${(x + step * (i + .5)).toFixed(1)} ${(y + j(3)).toFixed(1)}) rotate(${((n * 29) % 15) - 7})"><g class="crLet" style="--i:${n}">
        <path d="M${-w + j(1)},${-h + j(2)}L${w + j(4)},${-h + j(5)}L${w + j(6)},${h + j(7)}L${-w + j(8)},${h + j(9)}z" fill="${back}" stroke="#0b0b12" stroke-width="3"/>
        <text y="${s * .34}" text-anchor="middle" font-family="${FONTS[(n + text.length) % 5]}" font-weight="900" font-size="${s * (k === 2 ? .82 : .92)}" fill="${ink}" textLength="${s * (ch === 'I' || ch === '!' || ch === '1' ? .26 : .6)}" lengthAdjust="spacingAndGlyphs">${ch}</text></g></g>`;
    }).join('');
  }
  const strip = (text, x, y, size, delay = 4) => { const w = text.length * size * .6 + 70; return `<g class="crStrip" style="--i:${delay}"><path d="M${x},${y + 6}L${x + 14},${y - size * .8}L${x + w},${y - size * .95}L${x + w - 20},${y + size * .62}L${x + 6},${y + size * .5}z" fill="#0b0b12"/><path d="M${x + 4},${y + size * .62}L${x + w - 34},${y + size * .72}" stroke="var(--c)" stroke-width="7"/><text x="${x + 34}" y="${y + size * .2}" font-size="${size}" fill="#fff" textLength="${w - 84}" lengthAdjust="spacingAndGlyphs">${text}</text></g>`; };
  const bubble = (text, x, y, w) => `<g class="crBubble"><path d="M${x},${y - 38}L${x + w * .42},${y - 46}L${x + w * .6},${y - 40}L${x + w + 22},${y - 52}L${x + w},${y - 4}L${x + w + 14},${y + 34}L${x + w * .5},${y + 28}L${x + w * .3},${y + 40}L${x - 18},${y + 30}L${x + 4},${y}z" fill="#fff" stroke="#0b0b12" stroke-width="7"/><text x="${x + w / 2}" y="${y + 9}" text-anchor="middle" font-size="31" fill="#0b0b12" textLength="${Math.min(w - 46, text.length * 18)}" lengthAdjust="spacingAndGlyphs">${text}</text></g>`;
  const stats = list => list.map(([name, value, label = value], i) => { const y = 402 + i * 62; return `<g class="crStat" style="--i:${i}"><text x="82" y="${y + 12}" font-size="32" fill="#fff" stroke="#0b0b12" stroke-width="8" paint-order="stroke">${name}</text><path d="M310,${y - 18}H600L586,${y + 18}H296z" fill="#0b0b12"/><path class="crFill" style="--v:${value / 100}" d="M316,${y - 11}H590L580,${y + 11}H306z" fill="var(--c)"/><text x="620" y="${y + 13}" font-size="36" fill="#fff" stroke="#0b0b12" stroke-width="9" paint-order="stroke">${label}</text></g>`; }).join('');
  const svg = (inside, cls = 'crText', box = '0 0 1280 720') => `<svg class="${cls}" viewBox="${box}" preserveAspectRatio="xMidYMid meet" font-family="Arial Black, Bahnschrift, sans-serif" font-weight="900">${inside}</svg>`;

  /* ───── dessins ───── */
  // identifiants à part : les mêmes dessins existent déjà dans la fête, qui est cachée à ce moment-là
  const ids = s => s.replace(/<circle class="fnBite"[^>]*>/g, '').replaceAll('url(#fp)', 'url(#cp)').replaceAll('id="fn', 'id="cr').replaceAll('url(#fn', 'url(#cr'); // kebab entier
  const shadow = '<defs><filter id="cp" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="3" dy="5" stdDeviation="3" flood-opacity=".5"/></filter></defs>';
  const limb = (d, color, w) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const at = (x, y, what, more = '') => `<g transform="translate(${x} ${y}) ${more}">${what}</g>`, fist = (r, skin) => `<circle r="${r}" fill="${skin}" stroke="rgba(0,0,0,.3)" stroke-width="2"/>`;
  const tall = `<g>${F.mouth(F.own(P.tallBody('')))}${at(0, 62, F.hat, 'rotate(-5)')}${limb('M-106,366L-196,400L-176,262', '#264d39', 44)}${limb('M106,366L176,448L66,486', '#264d39', 44)}${at(-176, 256, F.knife + fist(25, '#d29b6b'), 'rotate(-14)')}${at(52, 462, F.food)}${at(58, 488, fist(25, '#d29b6b'))}</g>`;
  const small = `<g>${limb('M-46,484L-86,474L-96,424', '#2b3b5e', 21)}${limb('M46,484L86,474L96,424', '#2b3b5e', 21)}${F.mouth(F.own(P.smallBody('')))}${at(0, 380, F.shades)}${at(-96, 422, fist(13, '#f6d3bd'))}${at(96, 422, fist(13, '#f6d3bd'))}</g>`;
  const hero = {
    tall: () => svg(ids(shadow + tall), 'crHero', '-290 -70 580 720'),
    small: () => svg(ids(shadow + small), 'crHero crFlip', '-190 276 380 330'),
    both: () => svg(ids(shadow + at(-150, 0, tall) + at(190, 180, small)), 'crHero', '-470 -70 830 790'),
    nova: () => `<div class="crHero crNova"><div class="eye"><i></i></div>${svg('<path d="M0,0C-40,-44 -96,-20 -150,-64C-138,30 -54,62 0,18C54,62 138,30 150,-64C96,-20 40,-44 0,0z" fill="#0b0b12" stroke="#fff" stroke-width="6"/>', 'crBeard', '-160 -80 320 140')}${svg('<path d="M0,-150L-64,30Q0,52 64,30z" fill="#ffd400" stroke="#0b0b12" stroke-width="7"/><path d="M-34,-52L24,-84M-50,-8L46,-34" stroke="#ff2e88" stroke-width="16"/><circle cy="-152" r="20" fill="#19c8ff" stroke="#0b0b12" stroke-width="6"/>', 'crHat', '-100 -180 200 240')}</div>`,
    kebab: () => svg(ids(shadow) + at(-96, 0, ids(F.own(P.kebab()))) + at(190, 470, ids(F.food), 'scale(1.5) rotate(8)'), 'crHero', '-120 110 440 590'),
    crate: () => svg(ids(shadow + P.crate.replaceAll('url(#hp)', 'url(#cp)')) + `<path d="M-92,562L-70,588 -44,568 -22,594 4,566 30,592 52,570 74,590 92,562z" fill="#1d130b"/>
      <g stroke="#0b0b12" stroke-width="3"><circle cx="-30" cy="636" r="22" fill="#fff"/><circle cx="32" cy="636" r="22" fill="#fff"/></g><circle cx="-24" cy="644" r="7"/><circle cx="26" cy="644" r="7"/><path d="M-26,694Q0,668 26,694" fill="none" stroke="#0b0b12" stroke-width="7" stroke-linecap="round"/><path class="crTear" d="M46,660q-11,18 0,22q11,-4 0,-22z" fill="#6bd5ff"/>
      <g transform="translate(-58 606) rotate(-32)"><rect x="-34" y="-11" width="68" height="22" rx="10" fill="#f3c79b" stroke="#a8713f" stroke-width="2"/><rect x="-12" y="-11" width="24" height="22" fill="#ffe4c4"/></g>`, 'crHero', '-150 520 300 240'),
    crowd: () => svg(Array.from({ length: 9 }, (_, i) => { const x = 80 + i * 140, h = 60 * ((i * 5) % 4) / 4, c = ['#0b0b12', '#fff', 'var(--c)'][i % 3]; return `<g class="crFan" style="--i:${i}"><g fill="${c}" stroke="#0b0b12" stroke-width="6"><path d="M${x - 46},${560 - h}L${x - 84},${440 - h}L${x - 62},${432 - h}L${x - 16},${540 - h}zM${x + 46},${560 - h}L${x + 84},${440 - h}L${x + 62},${432 - h}L${x + 16},${540 - h}z"/><path d="M${x - 62},760V${580 - h}Q${x},${510 - h} ${x + 62},${580 - h}V760z"/><circle cx="${x}" cy="${496 - h}" r="42"/></g></g>`; }).join(''), 'crCrowd'),
    paper: () => svg('<g transform="rotate(7)"><rect x="-170" y="-230" width="340" height="460" fill="#fff" stroke="#0b0b12" stroke-width="8"/><path d="M-130,-70H130M-130,-20H130M-130,30H80M-130,80H110" stroke="#b9c2dd" stroke-width="9"/><text x="-128" y="-128" font-size="44" fill="#0b0b12">ENGLISH</text><g class="crStamp"><ellipse cx="18" cy="128" rx="142" ry="74" fill="none" stroke="#e5152b" stroke-width="12"/><text x="18" y="156" text-anchor="middle" font-size="78" fill="#e5152b">20/20</text></g></g>', 'crHero', '-250 -290 500 580'),
  };

  // le kebab lancé sur NOVA, et ce qui en sort : salade, tomate, oignon, sauce (les 12 premiers retombent autour de l'étoile)
  const flying = () => `<g class="crKeb">${ids(shadow + F.food)}</g>`, BITS = 30;
  const VEG = ['<path d="M-30,8q4,-26 20,-16q10,-20 24,0q18,-4 16,18q-28,16 -60,-2z" fill="#63a844"/>', '<circle r="24" fill="#e2412d"/><path d="M0,-13V13M-12,-7L12,7M12,-7L-12,7" stroke="#ffb09c" stroke-width="4"/>',
    '<circle r="17" fill="#fffdf0"/>', '<ellipse rx="27" ry="19" fill="#e9c6ea"/><ellipse rx="14" ry="9" fill="#b663b4"/>'];

  /* ───── cartes ───── */
  // fiche d'un personnage : nom, rôle, blague, notes, dessin
  const cast = (n, name, role, joke, list, pic) => () => pic() + svg(`<text x="78" y="78" font-size="30" fill="#fff" stroke="#0b0b12" stroke-width="8" paint-order="stroke">CAST No. ${n}</text>${cut(name, 66, 178, 150, 660)}${strip(role, 60, 306, 44)}${stats(list)}${bubble(joke, 82, 648, 650)}`);
  const rows = (list, y0, gap) => list.map(([a, b], i) => `<g class="crStat" style="--i:${i}"><path d="M70,${y0 + i * gap - 34}H${650 + (i % 2) * 30}L${630 + (i % 2) * 30},${y0 + i * gap + 18}H56z" fill="#0b0b12"/><text x="92" y="${y0 + i * gap + 4}" font-size="32" fill="#fff">${a}</text><text x="612" y="${y0 + i * gap + 6}" text-anchor="end" font-size="38" fill="var(--c)">${b}</text></g>`).join('');
  const legal = list => list.map(([a, b, c = ''], i) => { const y = 176 + i * 104; return `<g class="crStat" style="--i:${i}"><text x="74" y="${y}" font-size="23" fill="var(--c)">${a}</text><text x="74" y="${y + 36}" font-size="34" fill="#fff">${b}</text><text x="74" y="${y + 62}" font-size="19" font-family="Bahnschrift, sans-serif" fill="#cfe0ff">${c}</text></g>`; }).join('');
  // [fond, couleur vive, deuxième couleur]
  const CARDS = {
    title: [['#1238ff', '#19e0ff', '#1238ff'], () => hero.both() + svg(cut('LAST', 60, 190, 190, 620) + cut('CLICK', 90, 370, 190, 700, 4) + strip('THE CREDITS', 66, 520, 58) + bubble('Stay here. It is very serious.', 92, 640, 560))],
    dylan: [['#e5152b', '#ffd400', '#e5152b'], cast(1, 'DYLAN', 'THE VERY TALL GUY', 'I can see your house from here.', [['HEIGHT', 100, '999'], ['KEBAB', 100, 'MAX'], ['SALAD', 4, '1']], hero.tall)],
    maxens: [['#0a8cff', '#fff200', '#0a5cff'], cast(2, 'MAXENS', 'THE BACKFLIP KING', 'The crate attacked me first!', [['HEIGHT', 12, '12'], ['BACKFLIP', 50, '50%'], ['HAIR', 22, 'LOADING...']], hero.small)],
    nova: [['#3a0712', '#ff3340', '#e5152b'], cast(3, 'NOVA', 'THE BAD AI', 'I lost. Because of a kebab.', [['EVIL', 100, '100'], ['FRIENDS', 0, '0'], ['HUMOUR', 3, 'ERROR 404']], hero.nova)],
    kebab: [['#ff8a00', '#fff3c4', '#d8402c'], cast(4, 'KEBAB', 'AS ITSELF', 'No onion cried in this scene.', [['MEAT', 100, '100'], ['SAUCE', 100, 'EXTRA'], ['DIET', 0, 'NO']], hero.kebab)],
    crate: [['#6a1bff', '#c9ff3d', '#6a1bff'], cast(5, 'CRATE', 'THE REAL VICTIM', 'I only wanted to be a box.', [['PAIN', 100, 'OUCH'], ['LUCK', 0, '0'], ['MONEY', 0, '0 EUR']], hero.crate)],
    results: [['#ffd400', '#19e0ff', '#e5152b'], () => svg(`${cut('RESULTS', 60, 112, 130, 640)}${rows([['INTERNET SAVED', '1'], ['BACKFLIPS', '1.5'], ['CRATES BROKEN', '1'], ['KEBABS', '1'], ['HOMEWORK DONE', '0']], 252, 78)}${bubble('S is for SAUCE.', 110, 658, 420)}<g transform="translate(960 330)"><g class="crStamp"><path d="${star(16, 290, 230)}" fill="#0b0b12"/><path d="${star(16, 256, 204)}" fill="#e5152b"/><text y="-122" text-anchor="middle" font-size="48" fill="#fff">RANK</text><text y="146" text-anchor="middle" font-family="Impact" font-size="270" fill="#fff" stroke="#0b0b12" stroke-width="14" paint-order="stroke">S</text></g></g>`)],
    heroes: [['#00b866', '#fff200', '#00894c'], () => hero.crowd() + svg(`${cut('YOU!', 330, 178, 240, 640)}${strip('OUR CLASS: THE REAL HEROES', 190, 352, 46)}${bubble('Brain: 100. Teamwork: 100. Volume: TOO LOUD.', 250, 652, 780)}`)],
    teacher: [['#ff2e88', '#fff200', '#e0106a'], () => hero.paper() + svg(`${cut('SPECIAL', 60, 130, 130, 640)}${cut('THANKS', 90, 262, 130, 640, 7)}${strip('TO OUR TEACHER', 60, 404, 54)}${bubble('20/20, please? We have kebab.', 92, 560, 600)}`)],
    music: [['#07103d', '#19e0ff', '#1238ff'], () => hero.both() + svg(`${cut('MADE BY', 60, 84, 84, 480)}${legal([
      ['GAME AND PRESENTATION', 'Dylan and Maxens', 'Voices made with ElevenLabs'],
      ['THIS SONG', 'Color Your Night', 'Persona 3 Reload. Lotus Juice, Azumi Takahashi, ATLUS Sound Team. © ATLUS'],
      ['PARTY MUSIC', 'Inspiring Teaser, Rafael Krux', 'CC BY 4.0, edited'],
      ['SOUNDS', 'Glaneur de sons, Djringjr, Gravity Sound', 'CC BY 3.0 and CC BY 4.0, edited. More sounds: Wikimedia Commons'],
    ])}<text x="74" y="626" font-size="20" font-family="Bahnschrift, sans-serif" fill="#cfe0ff">School project. Not made or approved by ATLUS. No kebab was wasted.</text>`)],
    thanks: [['#1238ff', '#fff200', '#1238ff'], () => hero.both() + svg(cut('THANK', 60, 132, 160, 680) + cut('YOU!', 130, 330, 180, 620, 5) + strip('FOR PLAYING', 66, 506, 56) + bubble('It is over. You can go home now.', 92, 636, 600))],
    eye: [['#050001', '#ff3340', '#e5152b'], () => `<div class="crBack"><div class="eye"><i></i></div></div><p class="crSee"></p>${svg(`<path class="crStreak" fill="#fffdf0" opacity=".3"/>${flying()}`)}`],
    end: [['#e5152b', '#ffd400', '#e5152b'], () => svg(`<path class="crBoom" d="${star(16, 560, 330)}" fill="#ffd400"/><path class="crFlood" fill="#f0d98c"/><path class="crFlood" fill="#fffdf0"/>
      <path class="crStar" d="${star(14, 430, 250)}" fill="#fffdf0" stroke="#0b0b12" stroke-width="8"/>${Array.from({ length: BITS }, (_, i) => `<g class="crBit" stroke="#0b0b12" stroke-width="5" stroke-linejoin="round">${VEG[i % VEG.length]}</g>`).join('')}
      <g class="crPow">${cut('SPLAT!', 400, 590, 120, 480)}</g>${flying()}${cut('THE END', 270, 318, 190, 740)}${strip('FOR REAL THIS TIME', 360, 486, 46)}${bubble('KEBAB 1 - 0 NOVA', 420, 640, 440)}`)],
  };
  function star(n, R, r) { return Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n, d = i % 2 ? r : R * (1 - ((i * 5) % 7) / 40); return `${i ? 'L' : 'M'}${(Math.sin(a) * d).toFixed(1)},${(-Math.cos(a) * d).toFixed(1)}`; }).join('') + 'z'; }
  const burst = `<svg class="crBurst" viewBox="-500 -500 1000 1000"><path d="${Array.from({ length: 14 }, (_, i) => { const a = i * Math.PI / 7, b = a + Math.PI / 14; return `M0,0L${(Math.cos(a) * 700).toFixed(0)},${(Math.sin(a) * 700).toFixed(0)}L${(Math.cos(b) * 700).toFixed(0)},${(Math.sin(b) * 700).toFixed(0)}z`; }).join('')}" fill="var(--c)" opacity=".2"/></svg>`;
  const words = { eye: '', end: 'KEBAB WINS', kebab: 'EXTRA SAUCE', crate: 'SORRY CRATE', teacher: '20/20 PLEASE', heroes: 'LOUDER, HUMANS', nova: 'GAME OVER NOVA' };

  /* ───── déroulé : une carte à la fois, la nouvelle recouvre l'ancienne ───── */
  let stopped = () => {}, last = -2, pulses = [], spits = [], lids = [];
  function make(i) {
    const [, name] = C.cards[i], [[bg, c, a], inside] = CARDS[name], card = document.createElement('div'), text = words[name] ?? 'LAST CLICK';
    card.className = `crCard in${['eye', 'end'].includes(name) ? 'Cut' : i % 3} k-${name}`; card.style.cssText = `--bg:${bg};--c:${c};--a:${a}`;
    card.innerHTML = (name === 'eye' ? '' : `${burst}<div class="crDots"></div><div class="crSlab"></div><div class="crTick"><span>${`${text} ★ `.repeat(16)}</span></div>`) + inside();
    root.append(card); pulses = [...card.querySelectorAll('.crHero, .crBurst')];
    // dessinés à chaque image, comme dans la fête : marques de la broche, paupières
    spits = [...card.querySelectorAll('.hkSpin')]; lids = [...card.querySelectorAll('.hkLids')];
    return card;
  }
  function show(i) {
    make(i); const old = [...root.children].slice(0, -1);
    setTimeout(() => old.forEach(e => e.remove()), C.cards[i][1] === 'eye' ? 0 : C.cards[i][1] === 'end' ? 1000 : 650);
  }
  // une seule image, pour la vidéo : les cartes utiles sont recréées et leurs animations mises à la bonne heure
  let key = '', film = [];
  function still(t) {
    const c = t - W.end, from = i => C.cards[i][0] * C.bar;
    if (c < 0) { key = ''; film = []; root.className = root.innerHTML = ''; return; }
    root.classList.add('on');
    const i = C.cards.findLastIndex((_, j) => c >= from(j)), both = i > 0 && c - from(i) < (C.cards[i][1] === 'end' ? 1 : .6) && C.cards[i][1] !== 'eye', want = both ? [i - 1, i] : [i];
    if (key !== want.join()) { key = want.join(); root.innerHTML = ''; film = want.map(j => [make(j), j]); }
    for (const [card, j] of film) for (const a of card.getAnimations({ subtree: true })) { a.pause(); a.currentTime = (c - from(j)) * 1000; }
    move(c, i);
  }
  function draw(t) {
    const c = t - W.end, on = c >= 0;
    root.classList.toggle('on', on); document.body.classList.toggle('credits', on);
    if (!on) return;
    const bar = c / C.bar, i = C.cards.findLastIndex(([b]) => bar >= b);
    if (i !== last) { last = i; show(i); }
    move(c, i);
  }
  function move(c, i) {
    const bar = c / C.bar, name = C.cards[i][1], blink = Math.max(0, 1 - Math.abs(c % 3.1 - .11) / .11), p = Math.exp(-((bar * 4) % 1) * 5); // petit coup à chaque temps
    if (c < C.stop) pulses.forEach((e, k) => { e.style.scale = (1 + p * (k ? .035 : .02)).toFixed(4); });
    spits.forEach(e => e.setAttribute('d', P.marks(c))); lids.forEach(e => { e.style.transform = `scaleY(${blink.toFixed(2)})`; });
    if (name === 'eye' || name === 'end') impact(c - C.splat, c - C.stop);
  }

  /* ───── le kebab, la sauce, puis THE END ───── */
  // Pas de contour noir pendant l'explosion : l'image ne fait que s'éclaircir (2 flashs par seconde au plus, à mesurer après un changement).
  // u : secondes depuis l'impact, calé sur la reprise de la musique. La sauce recouvre tout en un temps, puis devient l'étoile de THE END au temps suivant.
  const BEAT = C.bar / 4, HIT = [640, 310], { exp, sin, cos, PI } = Math;
  const part = (t, a, b) => Math.min(1, Math.max(0, (t - a) / (b - a))), soft = x => x * x * (3 - 2 * x), out = x => 1 - (1 - x) ** 3, mix = (a, b, x) => a + (b - a) * x;
  // place du kebab : x, y, rotation, largeur, hauteur. Les morceaux se rejoignent, il ne saute jamais.
  function kebab(u) {
    if (u < -.16) { const p = part(u, -.75, -.16), e = 1 - (1 - p) ** 2, s = mix(.9, 1.9, e); return [mix(-200, 430, e), mix(660, 215, e) - 150 * sin(PI * e) * .6, mix(-640, -50, e), s, s]; } // il arrive
    if (u < 0) { const e = part(u, -.16, 0) ** 2, s = mix(1.9, 3, e); return [mix(430, HIT[0], e), mix(215, HIT[1] - 20, e), mix(-50, 0, e), s, s]; } // il fonce sur l'œil
    if (u < BEAT) { const w = part(u, 0, .03) * exp(-u * 7) * cos(u * 24); return [HIT[0], HIT[1] - 20, 7 * exp(-u * 5) * sin(u * 26), 3 * (1 + .24 * w), 3 * (1 - .3 * w)]; } // il s'écrase
    const p = part(u, BEAT, 2 * BEAT), e = soft(p), v = Math.max(0, u - 2 * BEAT), w = part(v, 0, .04) * exp(-v * 6) * cos(v * 20), s = mix(3, 1.25, e);
    return [HIT[0], mix(HIT[1] - 20, 118, e) - 45 * sin(PI * p) - 12 * part(v, .5, 1) * Math.abs(sin(PI * u / BEAT)), 360 * e, s * (1 + .2 * w), s * (1 - .24 * w)]; // il saute au-dessus du titre, puis suit la musique
  }
  const place = ([x, y, r, w, h]) => `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${w.toFixed(3)} ${h.toFixed(3)}) translate(0 -10)`;
  const put = (e, on, transform) => { e.style.display = on ? '' : 'none'; if (on && transform) e.setAttribute('transform', transform); };
  function flood(u, dy) { // flaque qui éclate, puis envahit l'écran ; bords arrondis et irréguliers
    const R = 430 * out(part(u, 0, .16)) + 1500 * part(u, .1, BEAT - .05) ** 2, n = 22;
    const pts = Array.from({ length: n }, (_, k) => { const a = k * 2 * PI / n, d = R * ((k % 2 ? .66 : .92) + .1 * sin(k * 2.7) + .03 * sin(u * 9 + k)); return [HIT[0] + cos(a) * d * 1.15, HIT[1] + dy + sin(a) * d]; });
    const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)},${((a[1] + b[1]) / 2).toFixed(1)}`;
    return `M${mid(pts[n - 1], pts[0])}${pts.map((q, k) => `Q${q[0].toFixed(1)},${q[1].toFixed(1)} ${mid(q, pts[(k + 1) % n])}`).join('')}z`;
  }
  function bit(i, u) {
    const a = i * 2.4, t = u - .02;
    if (i < 12) { // retombe autour de l'étoile
      const d = 300 + (i % 4) * 58, e = out(part(t, 0, 2 * BEAT)), s = .8 + (i % 3) * .25 + 1.5 * sin(PI * part(t, 0, 2 * BEAT));
      return [true, `translate(${(640 + cos(a) * d * 1.3 * e).toFixed(1)} ${(mix(HIT[1], 340, e) + sin(a) * d * .75 * e).toFixed(1)}) rotate(${(i * 40 - 500 * (1 - e)).toFixed(1)}) scale(${s.toFixed(3)})`];
    }
    const v = 650 + (i % 5) * 170; // traverse l'écran en grossissant, puis sort
    return [t < 1.9, `translate(${(HIT[0] + cos(a) * v * t).toFixed(1)} ${(HIT[1] + sin(a) * v * .8 * t - 260 * t + 900 * t * t).toFixed(1)}) rotate(${(i * 50 + (i % 2 ? 420 : -420) * t).toFixed(1)}) scale(${(.7 + (1 + i % 3 * .5) * t).toFixed(3)})`];
  }
  function impact(u, s) {
    const eye = root.querySelector('.k-eye'), end = root.querySelector('.k-end');
    if (eye) {
      const seen = soft(part(u, -1.3, -1)), near = soft(part(u, -.3, 0)), fear = soft(part(u, -.9, -.2)), hit = part(u, 0, .04), look = seen * (1 - near), back = eye.querySelector('.crBack');
      eye.querySelector('.crSee').textContent = u < -1.25 ? 'I can see you.'.slice(0, Math.max(0, Math.floor((s - 1.3) / .07))) : 'Is that a... kebab?'.slice(0, Math.max(0, Math.floor((u + 1.25) / .045)));
      back.style.translate = `${(-5 * look + .22 * fear * (1 - hit) * sin(u * 45)).toFixed(3)}vw ${(5 * look).toFixed(3)}vh`; // l'œil regarde le kebab, rétrécit et tremble
      back.style.scale = `${(mix(1 - .25 * fear, 1.3, hit)).toFixed(3)} ${(mix(1 - .25 * fear, .6, hit)).toFixed(3)}`;
      const now = kebab(u), old = kebab(Math.max(-.75, u - .09)), dx = now[0] - old[0], dy = now[1] - old[1], l = Math.hypot(dx, dy) || 1, w = now[3] * 46, streak = eye.querySelector('.crStreak');
      put(eye.querySelector('.crKeb'), u >= -.75 && u < 0, place(now)); put(streak, u >= -.75 && u < 0 && l > 20);
      streak.setAttribute('d', `M${(now[0] - dy / l * w).toFixed(1)},${(now[1] + dx / l * w).toFixed(1)}L${(old[0] - dx).toFixed(1)},${(old[1] - dy).toFixed(1)}L${(now[0] + dy / l * w).toFixed(1)},${(now[1] - dx / l * w).toFixed(1)}z`);
    }
    if (end) {
      const open = u >= BEAT, boom = out(part(u, 0, .12)), p = part(u, BEAT, 2 * BEAT - .1), e = out(p);
      end.classList.toggle('open', open); // l'écran est couvert de sauce : le fond de THE END apparaît derrière
      end.querySelector('.crTick').style.translate = `0 ${(6 * (1 - e)).toFixed(2)}vw`;
      put(end.querySelector('.crBoom'), !open, `translate(${HIT.join(' ')}) scale(${(.2 + boom).toFixed(3)})`);
      end.querySelectorAll('.crFlood').forEach((f, k) => { put(f, !open); if (!open) f.setAttribute('d', flood(u, k ? 0 : 16)); });
      put(end.querySelector('.crStar'), open, `translate(640 340) rotate(${(-40 * (1 - e)).toFixed(2)}) scale(${(1 + 3.8 * (1 - e) - .1 * sin(PI * p) * p).toFixed(4)})`);
      end.querySelectorAll('.crBit').forEach((b, i) => put(b, ...bit(i, u)));
      const pow = soft(part(u, .1, .22)) * (1 - soft(part(u, BEAT, BEAT + .14))), over = 1 + .25 * sin(PI * part(u, .14, .34));
      put(end.querySelector('.crPow'), pow > .01, `translate(640 590) rotate(-5) scale(${(pow * over).toFixed(3)}) translate(-640 -590)`);
      put(end.querySelector('.crKeb'), true, place(kebab(Math.max(0, u))));
    }
  }
  return {
    renderAt: still,
    start(elapsed) { this.stop(); let go = true; stopped = () => { go = false; }; const f = () => { if (!go) return; draw(elapsed()); requestAnimationFrame(f); }; f(); }, // elapsed() : secondes depuis WIN
    stop() { stopped(); last = -2; pulses = []; root.className = ''; root.innerHTML = ''; document.body.classList.remove('credits'); },
  };
})();
