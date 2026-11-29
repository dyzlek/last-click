// LAST CLICK : dessin et déroulé de la scène de la Résistance (style papier découpé, comme les news).
// Tout dépend du temps écoulé : une page rechargée reprend au bon endroit.
const Hack = (() => {
  const root = document.getElementById('hack'), R = RESISTANCE;

  let seed = 5; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function wall() { // mur de briques de la cachette
    let h = '<rect width="1280" height="720" fill="#142a2b"/>';
    for (let y = 0, row = 0; y < 560; y += 42, row++) for (let x = row % 2 ? -52 : 0; x < 1280; x += 104) h += `<rect x="${x + 2}" y="${y + 2}" width="98" height="36" rx="3" fill="${['#1d3b3a', '#1a3536', '#214341', '#183031'][Math.floor(r() * 4)]}"/>`;
    return h + '<rect y="560" width="1280" height="160" fill="#0c1718"/>';
  }
  const poster = (x, y, rot, inside) => `<g transform="translate(${x} ${y}) rotate(${rot})" filter="url(#hp)"><rect x="-70" y="-88" width="140" height="176" fill="#d9d0b4"/>${inside}<circle cy="-80" r="6" fill="#c8102e"/></g>`;
  const stop = '<circle r="20" cy="-12" fill="#b50f20"/><circle r="8" cy="-12" fill="#fff"/><circle cy="-12" r="48" fill="none" stroke="#14171c" stroke-width="10"/><path d="M-34,22L34,-46" stroke="#14171c" stroke-width="10"/><text y="72" text-anchor="middle" font-size="23" fill="#14171c">NO NOVA</text>';
  const map = '<path d="M-52,-50l30,-14 26,16 46,-10v92l-40,10 -28,-14 -34,12z" fill="#8fae7a"/><path d="M-40,20L-8,-22 18,6 40,-36" fill="none" stroke="#b50f20" stroke-width="5" stroke-dasharray="9 7"/><text x="32" y="-24" font-size="34" fill="#b50f20">x</text><text y="76" text-anchor="middle" font-size="22" fill="#14171c">PLAN</text>';
  const eyes = (dx, look) => `<g transform="translate(0 -34)"><ellipse cx="-42" rx="44" ry="48" fill="#fff"/><ellipse cx="42" rx="44" ry="48" fill="#fff"/><g class="hkPupils"><circle cx="${-30 + look}" cy="4" r="7.5" fill="#111"/><circle cx="${30 + look}" cy="4" r="7.5" fill="#111"/></g><g class="hkLids"><rect x="-90" y="-52" width="180" height="104" fill="${dx}"/></g></g>`;
  // tête commune (centre 0,0) : la coiffure, la barbe et les sourcils changent tout
  const head = (p) => `<g class="hkHead" transform="translate(0 ${p.y}) scale(${p.k})">
      <g filter="url(#hp)"><ellipse cx="-118" cy="-18" rx="20" ry="27" fill="${p.skin}"/><ellipse cx="118" cy="-18" rx="20" ry="27" fill="${p.skin}"/>
        <path d="M-120,-30C-120,-104 -72,-138 0,-138S120,-104 120,-30C120,62 70,112 0,112S-120,62 -120,-30z" fill="${p.skin}"/></g>
      ${p.beard || ''}<path d="${p.hairline}" fill="${p.hair}"/>${p.top || ''}
      ${eyes(p.skin, p.look)}<path d="M-9,28Q0,36 9,28" fill="none" stroke="${p.shade}" stroke-width="6" stroke-linecap="round"/>
      <path d="M-84,${p.brow}Q-50,${p.brow - 14} -20,${p.brow + 3}M84,${p.brow}Q50,${p.brow - 14} 20,${p.brow + 3}" fill="none" stroke="${p.hair}" stroke-width="${p.browW}" stroke-linecap="round"/>
      <g class="hkMouth"><ellipse cy="66" rx="27" ry="8" fill="#3a0f12" stroke="${p.shade}" stroke-width="4"/></g></g>`;
  const scarf = (y, w, fill, ink) => `<g filter="url(#hp)"><path d="M${-w},${y}Q0,${y + w * .42} ${w},${y}L${w * .92},${y + w * .4}Q0,${y + w * 1.5} ${-w * .92},${y + w * .4}z" fill="${fill}"/><text y="${y + w * .82}" text-anchor="middle" font-size="${w * .56}" fill="${ink}">R</text></g>`;
  // le grand : il touche presque la lampe
  const flag = '<g transform="translate(66 452)"><rect x="-36" y="-24" width="72" height="48" rx="4" fill="#e30a17" stroke="#f4f1ea" stroke-width="2.5"/><circle cx="-9" r="14" fill="#fff"/><circle cx="-5.2" r="11.2" fill="#e30a17"/><path d="M5,0L11.2,-2 11.2,-8.6 15.1,-3.3 21.3,-5.3 17.5,0 21.3,5.3 15.1,3.3 11.2,8.6 11.2,2z" fill="#fff"/></g>';
  // arms : les bras du corps (final.js les remplace par des bras qui bougent)
  const tallArms = '<path d="M-112,352C-150,470 -150,600 -140,760M112,352C150,470 150,600 140,760" fill="none" stroke="#264d39" stroke-width="46" stroke-linecap="round"/>';
  const tallBody = arms => `<g filter="url(#hp)">${arms}
        <path d="M-30,250h60v80h-60z" fill="#b98255"/><path d="M-124,370C-120,322 -70,306 0,306S120,322 124,370L116,760H-116z" fill="#2f5d45"/></g>
      <path d="M0,390V760" stroke="#12271d" stroke-width="5"/><path d="M-96,560h62M34,560h62" stroke="#12271d" stroke-width="5" stroke-linecap="round"/>${flag}${scarf(300, 78, '#e8e2d2', '#12271d')}
      ${head({ y: 186, k: .8, skin: '#d29b6b', shade: '#a56f45', hair: '#17110f', look: 8, brow: -97, browW: 15,
        hairline: 'M-126,-8C-160,-128 -104,-188 -30,-182C-6,-204 64,-200 86,-174C146,-154 148,-80 126,-8C120,-50 114,-82 92,-112C40,-100 -30,-128 -78,-108C-108,-88 -120,-48 -126,-8z',
        top: '<path d="M-82,-146C-50,-170 -10,-166 14,-150M32,-166C64,-168 90,-146 100,-122" fill="none" stroke="#3b2e2a" stroke-width="7" stroke-linecap="round"/>',
        beard: '<path d="M-120,-8C-116,70 -70,114 0,114S116,70 120,-8C110,22 92,42 62,44Q0,28 -62,44C-92,42 -110,22 -120,-8z" fill="#241a17"/>' })}`;
  // Maxens : tout petit, sur une caisse, les tempes dégarnies (« golfs »)
  const crate = '<g filter="url(#hp)"><rect x="-92" y="562" width="184" height="170" fill="#7a5635"/><path d="M-92,584H92M-30,562V732M34,562V732" stroke="#4b3321" stroke-width="5"/></g>';
  const smallArms = '<path d="M-50,478L-66,522M50,478L66,522" stroke="#2b3b5e" stroke-width="22" stroke-linecap="round"/>';
  const smallBody = arms => `<g filter="url(#hp)"><path d="M-21,528v26M21,528v26" stroke="#1c2233" stroke-width="27"/><path d="M-42,558h36M6,558h36" stroke="#eee8dc" stroke-width="12" stroke-linecap="round"/>
        ${arms}<path d="M-56,484C-54,460 -30,452 0,452S54,460 56,484L48,540H-48z" fill="#34466e"/></g>${scarf(448, 40, '#e0a52e', '#141c30')}
      ${head({ y: 398, k: .56, skin: '#f6d3bd', shade: '#d79f85', hair: '#8a6038', look: -8, brow: -84, browW: 8,
        // cheveux fins en forme de M : une pointe au milieu, les tempes creusées (à l'intérieur de la tête, sinon on voit le mur)
        hairline: 'M-124,-12C-146,-100 -92,-160 0,-162S146,-100 124,-12C121,-38 115,-54 107,-66C105,-98 86,-123 62,-123C42,-121 30,-100 0,-95C-30,-100 -42,-121 -62,-123C-86,-123 -105,-98 -107,-66C-115,-54 -121,-38 -124,-12z',
        top: '<path d="M-94,-90Q-86,-107 -68,-112M94,-90Q86,-107 68,-112" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".8"/>' })}`;
  const tall = `<g transform="translate(296 0)"><g class="hkPerson" id="hkA">${tallBody(tallArms)}</g></g>`;
  const small = `<g transform="translate(1010 0)">${crate}<g class="hkPerson" id="hkB">${smallBody(smallArms)}</g></g>`;
  // broche de kebab derrière le grand : tranches empilées (large en haut), gril qui rougeoie.
  // Les marques grillées tournent vraiment autour de la viande (marks) : aucune découpe, donc rien ne peut dépasser.
  const meatW = y => 80 - 30 * ((y + 190) / 380), grilled = Array.from({ length: 30 }, (_, i) => [(i % 5) * 1.257 + r() * .7, -166 + Math.floor(i / 5) * 62 + r() * 36, .13 + r() * .1]); // [angle, hauteur, demi-largeur]
  const marks = t => grilled.map(([a0, y, half]) => {
    const a = a0 + t * 1.1, w = meatW(y) - 3, x = v => (w * Math.sin(v)).toFixed(1), front = Math.cos(a) - .22; // visible devant seulement, plus étroite sur les bords
    return front <= 0 ? '' : `M${x(a - half)},${y.toFixed(1)}Q${x(a)},${(y + 9 * Math.min(1, front * 2)).toFixed(1)} ${x(a + half)},${(y + 1).toFixed(1)}`;
  }).join('') || 'M0,0';
  function kebab() {
    const w = meatW, meat = `M${-w(-190)},-190C-60,-204 60,-204 ${w(-190)},-190L${w(190)},190C34,202 -34,202 ${-w(190)},190z`;
    const layers = Array.from({ length: 13 }, (_, i) => { const y = -176 + i * 29, x = w(y) + (i % 2 ? 5 : 1); return `<path d="M${-x},${y}Q0,${y + 17} ${x},${y}L${x - 3},${y + 24}Q0,${y + 42} ${-x + 3},${y + 24}z" fill="${['#a9552a', '#8f4220', '#b8622f', '#9a4a25'][i % 4]}"/>`; }).join('');
    return `<g transform="translate(124 366) scale(.84)"><g filter="url(#hp)"><rect x="-112" y="222" width="196" height="18" rx="6" fill="#aab2b5"/><rect x="-70" y="240" width="140" height="130" fill="#6d777b"/></g>
      <g filter="url(#hp)"><rect x="-114" y="-226" width="26" height="450" rx="5" fill="#596368"/></g>${[0, 1, 2, 3].map(i => `<rect class="hkGrill" style="--i:${i}" x="-109" y="${-205 + i * 106}" width="16" height="88" rx="4" fill="#ff6a2a"/>`).join('')}
      <path d="M4,-246V232" stroke="#cfd6d8" stroke-width="8"/><ellipse cx="4" cy="208" rx="66" ry="13" fill="#c3cacc"/>
      <g transform="translate(4 0)"><g filter="url(#hp)"><path d="${meat}" fill="#8f4220"/>${layers}</g>
        <path class="hkSpin" d="${marks(0)}" fill="none" stroke="#4b1d0d" stroke-width="8" stroke-linecap="round" opacity=".75"/><path d="M-79,-188Q-62,-198 -44,-199L-28,197Q-40,196 -50,188z" fill="#ff8a3c" opacity=".3"/><path d="M79,-188Q62,-198 40,-199L25,197Q40,196 50,188z" fill="#1c0803" opacity=".35"/>
        <path d="M-17,-203Q0,-232 17,-203z" fill="#d8402c"/><circle cy="-224" r="6" fill="#4f8a3a"/></g></g>`;
  }
  function screen() { // vieille télé au milieu : elle montre le mot important
    return `<g transform="translate(640 372)"><g filter="url(#hp)"><path d="M-20,-158L-92,-250M20,-158L86,-256" stroke="#8b9496" stroke-width="6"/><circle cx="-92" cy="-250" r="8" fill="#b8c1c2"/><circle cx="86" cy="-256" r="8" fill="#b8c1c2"/>
      <rect x="-196" y="-160" width="392" height="296" rx="26" fill="#4a3a2c"/><rect x="-176" y="-140" width="352" height="232" rx="30" fill="#17110c"/></g>
      <rect x="-164" y="-128" width="328" height="208" rx="34" fill="#02180f"/><g id="hkShow"></g>
      ${Array.from({ length: 26 }, (_, i) => `<rect x="-164" y="${-128 + i * 8}" width="328" height="3" fill="#000" opacity=".28"/>`).join('')}
      <path d="M-140,-96C-110,-124 -20,-122 30,-120L-30,-60C-90,-58 -124,-40 -140,-10z" fill="#fff" opacity=".06"/>
      <circle cx="140" cy="114" r="11" fill="#c9b79a"/><circle cx="106" cy="114" r="11" fill="#c9b79a"/><circle class="hkLed" cx="-150" cy="114" r="6" fill="#37f5a0"/></g>`;
  }
  root.innerHTML = `<svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" font-family="Arial Black, Bahnschrift, sans-serif" font-weight="900">
    <defs><filter id="hp" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="3" dy="6" stdDeviation="4" flood-opacity=".6"/></filter>
      <radialGradient id="hkLight" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#d8ffe9" stop-opacity=".5"/><stop offset=".5" stop-color="#37f5a0" stop-opacity=".13"/><stop offset="1" stop-color="#37f5a0" stop-opacity="0"/></radialGradient></defs>
    <g class="hkCam">${wall()}${poster(968, 168, -5, stop)}${poster(1168, 176, 4, map)}
    <path d="M0,60C220,130 420,30 560,110M1280,40C1080,140 900,40 720,108" fill="none" stroke="#0a1112" stroke-width="9"/>
    <g filter="url(#hp)"><rect x="380" y="508" width="520" height="30" fill="#6b4a30"/><rect x="410" y="536" width="30" height="190" fill="#4b3321"/><rect x="840" y="536" width="30" height="190" fill="#4b3321"/></g>
    <g class="hkLamp"><path d="M640,-40V36" stroke="#0a1112" stroke-width="6"/><path d="M590,62L616,30h48l26,32z" fill="#22302f"/><ellipse cx="640" cy="64" rx="24" ry="9" fill="#eafff3"/><path d="M600,64L250,720H1030L680,64z" fill="url(#hkLight)"/></g>
    ${screen()}
    ${kebab()}${tall}${small}
    </g></svg>
    <div class="hkTop"><span><i></i>PIRATE SIGNAL</span><span>THE RESISTANCE</span></div>
    <div class="hkLine"></div><canvas class="hkSnow"></canvas>
    <div class="hkWait">INCOMING SIGNAL...</div>
    <div class="hkNova"><div class="eye"><i></i></div><p></p></div>
    <div class="hkCount"><div class="eye"><i></i></div><b></b></div>`;
  const q = s => root.querySelector(s), show = q('#hkShow'), line = q('.hkLine'), snow = q('.hkSnow'), count = q('.hkCount b'), nova = q('.hkNova p'), spin = q('.hkSpin');
  snow.width = 240; snow.height = 135; const sx = snow.getContext('2d'), dots = sx.createImageData(240, 135);
  let lastPhase = '', lastLine = -1, lastCount = '', timer = 0, frame = 0;

  const phaseAt = t => t < R.signal ? '' : t < R.hack ? 'wait' : t < R.nova ? 'live' : t < R.found ? 'nova' : t < R.count ? 'live panic' : 'count';
  // force des parasites : à chaque changement de scène, et un peu au hasard
  const snowAt = t => Math.max(t > R.signal && t < R.hack ? .85 : 0, ...[R.signal, R.hack, R.nova, R.found, R.count].map(x => 1 - Math.abs(t - x) / .35), t > R.found && t < R.count ? .22 : 0, t > R.hack && t < R.nova ? .05 : 0);
  function draw(t) {
    const phase = phaseAt(t);
    if (phase !== lastPhase) { lastPhase = phase; root.className = phase ? 'on ' + phase : ''; }
    if (!phase) return;
    if (phase.startsWith('live')) spin.setAttribute('d', marks(t));
    const s = snowAt(t); snow.style.opacity = s.toFixed(2);
    if (s > .02 && ++frame % 2) { const d = dots.data; for (let i = 0; i < d.length; i += 4) { const v = 25 + Math.random() * 85; d[i] = v * .75; d[i + 1] = v; d[i + 2] = v * .9; d[i + 3] = 255; } sx.putImageData(dots, 0, 0); }
    const i = R.lines.findLastIndex(l => t >= l.at), l = R.lines[i];
    if (l && phase.startsWith('live')) {
      if (i !== lastLine) {
        lastLine = i;
        const parts = l.show.split('|'), size = x => Math.min(88, Math.floor(390 / Math.max(2, x.length)));
        show.innerHTML = parts.map((p, k) => `<text text-anchor="middle" y="${parts.length > 1 ? (k ? 56 : -14) : 4}" font-size="${parts.length > 1 && !k && p.length < 3 ? 96 : size(p)}" fill="${p === 'NOVA' ? '#ff3340' : '#37f5a0'}">${p}</text>`).join('');
        show.classList.remove('pop'); void show.getBoundingClientRect(); show.classList.add('pop');
      }
      const talking = t < l.at + l.len - .7;
      ['A', 'B'].forEach(w => { q('#hk' + w).classList.toggle('talk', talking && w === l.who); q('#hk' + w).classList.toggle('quiet', w !== l.who); });
      line.textContent = l.text.slice(0, Math.max(1, Math.floor((t - l.at) / .05))); line.dataset.who = l.who;
    } else if (phase !== 'count') line.textContent = '';
    if (phase === 'nova') nova.textContent = 'I can see you.'.slice(0, Math.max(0, Math.floor((t - R.nova - .7) / .07)));
    const c = phase === 'count' ? ['3', '2', '1', 'GO!'][Math.min(3, Math.floor((t - R.count) / R.step))] : '';
    if (c !== lastCount) { // l'œil grossit à chaque chiffre ; GO! traverse l'écran
      lastCount = c; count.textContent = c; count.className = ''; void count.offsetWidth; if (c) count.className = c === 'GO!' ? 'rush' : 'pop';
      q('.hkCount .eye').style.setProperty('--z', { 3: .8, 2: 1.25, 1: 1.9, 'GO!': 3.6 }[c] || .4);
    }
  }
  return {
    parts: { wall, kebab, marks, tallBody, smallBody, crate, poster, map }, // dessins réutilisés par les deux fins (final.js)
    start(elapsed) { this.stop(); const f = () => draw(elapsed()); f(); timer = setInterval(f, 50); }, // elapsed() : secondes depuis le début de la scène
    stop() { clearInterval(timer); lastPhase = ''; lastLine = -1; lastCount = ''; root.className = ''; line.textContent = count.textContent = nova.textContent = ''; show.innerHTML = ''; },
  };
})();
