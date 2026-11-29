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
  function person(id, x, hood, dark, skin, scarf, look, extra) {
    return `<g transform="translate(${x} 470)"><g class="hkPerson" id="hk${id}">
      <g filter="url(#hp)"><path d="M-150,210C-150,90 -90,52 0,52S150,90 150,210z" fill="${hood}"/><path d="M-6,70L-8,210M8,70L10,210" stroke="${dark}" stroke-width="5"/><path d="M-30,84v52M30,84v46" stroke="#e8e2d2" stroke-width="5" stroke-linecap="round"/></g>
      <g class="hkHead"><g filter="url(#hp)"><path d="M-142,-24C-150,-150 -70,-196 0,-200S150,-150 142,-24C138,62 72,88 0,88S-138,62 -142,-24z" fill="${hood}"/></g>
        <path d="M-112,-30C-116,-120 -60,-146 0,-146S116,-120 112,-30C108,42 60,66 0,66S-108,42 -112,-30z" fill="${dark}"/><ellipse cy="-30" rx="102" ry="96" fill="${skin}"/>
        ${eyes(skin, look)}
        <g class="hkScarf" filter="url(#hp)"><path d="M-110,2C-70,20 70,20 110,2C112,52 62,84 0,112C-62,84 -112,52 -110,2z" fill="${scarf}"/><text y="72" text-anchor="middle" font-size="46" fill="${dark}">R</text></g>${extra}</g></g></g>`;
  }
  const headset = '<path d="M-128,-44C-128,-222 128,-222 128,-44" fill="none" stroke="#15181d" stroke-width="15"/><rect x="-156" y="-72" width="42" height="74" rx="17" fill="#15181d"/><rect x="114" y="-72" width="42" height="74" rx="17" fill="#15181d"/><circle cx="-135" cy="-35" r="9" fill="#37f5a0"/>';
  const brows = '<path d="M-88,-100L-18,-84M88,-100L18,-84" stroke="#2c1a10" stroke-width="13" stroke-linecap="round"/>';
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
    <g class="hkCam">${wall()}${poster(118, 190, -5, stop)}${poster(1168, 176, 4, map)}
    <path d="M0,60C220,130 420,30 560,110M1280,40C1080,140 900,40 720,108" fill="none" stroke="#0a1112" stroke-width="9"/>
    <g filter="url(#hp)"><rect x="380" y="508" width="520" height="30" fill="#6b4a30"/><rect x="410" y="536" width="30" height="190" fill="#4b3321"/><rect x="840" y="536" width="30" height="190" fill="#4b3321"/></g>
    <g class="hkLamp"><path d="M640,-40V36" stroke="#0a1112" stroke-width="6"/><path d="M590,62L616,30h48l26,32z" fill="#22302f"/><ellipse cx="640" cy="64" rx="24" ry="9" fill="#eafff3"/><path d="M600,64L250,720H1030L680,64z" fill="url(#hkLight)"/></g>
    ${screen()}
    ${person('A', 262, '#2f5d45', '#12271d', '#d9a577', '#e8e2d2', 8, brows)}${person('B', 1018, '#34466e', '#141c30', '#8a5a3c', '#e0a52e', -8, headset)}
    </g></svg>
    <div class="hkTop"><span><i></i>PIRATE SIGNAL</span><span>THE RESISTANCE</span></div>
    <div class="hkLine"></div><canvas class="hkSnow"></canvas>
    <div class="hkWait">INCOMING SIGNAL...</div>
    <div class="hkNova"><div class="eye"><i></i></div><p></p></div>
    <div class="hkCount"><div class="eye"><i></i></div><b></b></div>`;
  const q = s => root.querySelector(s), show = q('#hkShow'), line = q('.hkLine'), snow = q('.hkSnow'), count = q('.hkCount b'), nova = q('.hkNova p');
  snow.width = 240; snow.height = 135; const sx = snow.getContext('2d'), dots = sx.createImageData(240, 135);
  let lastPhase = '', lastLine = -1, lastCount = '', timer = 0, frame = 0;

  const phaseAt = t => t < R.signal ? '' : t < R.hack ? 'wait' : t < R.nova ? 'live' : t < R.found ? 'nova' : t < R.count ? 'live panic' : 'count';
  // force des parasites : à chaque changement de scène, et un peu au hasard
  const snowAt = t => Math.max(t > R.signal && t < R.hack ? .85 : 0, ...[R.signal, R.hack, R.nova, R.found, R.count].map(x => 1 - Math.abs(t - x) / .35), t > R.found && t < R.count ? .22 : 0, t > R.hack && t < R.nova ? .05 : 0);
  function draw(t) {
    const phase = phaseAt(t);
    if (phase !== lastPhase) { lastPhase = phase; root.className = phase ? 'on ' + phase : ''; }
    if (!phase) return;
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
    start(elapsed) { this.stop(); const f = () => draw(elapsed()); f(); timer = setInterval(f, 50); }, // elapsed() : secondes depuis le début de la scène
    stop() { clearInterval(timer); lastPhase = ''; lastLine = -1; lastCount = ''; root.className = ''; line.textContent = count.textContent = nova.textContent = ''; show.innerHTML = ''; },
  };
})();
