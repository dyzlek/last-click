// LAST CLICK : dessin des deux fins (horaires et textes : ending.js, personnages : hack.js).
// Victoire : la Résistance fait la fête. Défaite : dernier message de NOVA, puis NO SIGNAL.
// Tout dépend du temps écoulé : une page rechargée reprend au bon endroit.
const Final = (() => {
  const root = document.getElementById('final'), lost = document.getElementById('lose'), W = ENDING.win, D = ENDING.lose, P = Hack.parts;
  const AX = 350, AY = 56, BX = 1010; // place de Dylan (A) et de Maxens (B)

  /* ───── dessin ───── */
  // mêmes personnages que la Résistance : identifiants à part, sourire ou bouche triste, bras remplacés
  const own = s => s.replaceAll('url(#hp)', 'url(#fp)');
  const mouth = s => s.replace(/<ellipse cy="66"[^>]*\/>/, '<path class="fnHappy" d="M-34,54Q0,66 34,54Q28,92 0,92Q-28,92 -34,54z" fill="#3a0f12" stroke="#7d4634" stroke-width="4"/><path class="fnSad" d="M-26,80Q0,54 26,80" fill="none" stroke="#3a0f12" stroke-width="8" stroke-linecap="round"/>');
  const arm = (id, color, w) => `<path id="${id}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hand = (id, r, skin, prop = '') => `<g id="${id}">${prop}<circle r="${r}" fill="${skin}" stroke="rgba(0,0,0,.3)" stroke-width="2"/></g>`;
  const knife = '<g id="fnKnife"><path d="M-7,-18L-9,-150Q6,-160 10,-138L8,-18z" fill="#dfe6e8" stroke="#8b9496" stroke-width="2"/><rect x="-8" y="-20" width="16" height="46" rx="6" fill="#3b2a20"/></g>';
  const sign = '<g id="fnSign"><rect x="-5" y="-40" width="10" height="60" fill="#8a6038"/><rect x="-62" y="-118" width="124" height="84" rx="8" fill="#fff7e0" stroke="#e0a52e" stroke-width="6"/><text y="-56" text-anchor="middle" font-size="58" fill="#c8102e">10</text></g>';
  const hat = '<g id="fnHat"><path d="M-66,0V-34C-110,-40 -104,-92 -58,-86C-40,-120 40,-120 58,-86C104,-92 110,-40 66,-34V0z" fill="#fff" stroke="#c9cfd2" stroke-width="4"/><path d="M-66,-10H66M-30,-40V-66M0,-40V-72M30,-40V-66" stroke="#c9cfd2" stroke-width="4"/></g>';
  const shades = '<g id="fnShades"><path d="M-52,0H52" stroke="#0b0d12" stroke-width="6"/><path d="M-50,-9H-5V5Q-9,19 -27,19T-50,5zM5,-9H50V5Q46,19 27,19T5,5z" fill="#0b0d12"/><path d="M-43,-3L-30,10M12,-3L25,10" stroke="#7ee0ff" stroke-width="4" opacity=".8"/></g>';
  const food = `<g id="fnFood"><mask id="fnBite"><rect x="-90" y="-100" width="180" height="200" fill="#fff"/>${[[-32, -40, 24], [6, -48, 27], [38, -34, 25]].map(([x, y, r]) => `<circle class="fnBite" cx="${x}" cy="${y}" r="${r}" fill="#000"/>`).join('')}</mask><g mask="url(#fnBite)">
      <path d="M-68,0Q-58,-40 0,-44Q58,-40 68,0z" fill="#c98f4a" stroke="#8d5d2a" stroke-width="3"/>
      ${[[-34, -24], [30, -26], [-6, -32], [-20, -14], [18, -12], [42, -10]].map(([x, y]) => `<path class="fnMeatBit" d="M${x - 20},${y}q14,-15 38,-5q-5,19 -30,16z" fill="#8f4220" stroke="#5c2611" stroke-width="2"/>`).join('')}
      <path class="fnVeg" d="M-54,-12q8,-20 18,-5q8,-21 19,-3q10,-19 19,1q9,-19 20,1q11,-15 18,7z" fill="#63a844" stroke="#3c7526" stroke-width="2"/>
      <g class="fnVeg" fill="#e2412d" stroke="#97200f" stroke-width="3"><circle cx="-30" cy="-12" r="13"/><circle cx="26" cy="-14" r="13"/></g>
      <g class="fnVeg" fill="none" stroke="#b663b4" stroke-width="5"><ellipse cx="-2" cy="-18" rx="17" ry="10"/><ellipse cx="40" cy="-8" rx="12" ry="8"/></g>
      <path id="fnSauce" d="M-46,-22Q-34,-4 -22,-22T2,-22T26,-22T46,-20" fill="none" stroke="#fffdf0" stroke-width="8" stroke-linecap="round" pathLength="1" stroke-dasharray="1"/>
      <path d="M-72,-8Q-66,60 0,64Q66,60 72,-8Q0,14 -72,-8z" fill="#e4b574" stroke="#8d5d2a" stroke-width="3"/><path d="M-50,10l14,16M-28,14l12,14M22,14l12,-2M44,8l8,8" stroke="#a8692f" stroke-width="5" stroke-linecap="round"/>
      <path d="M-62,26L-34,34 -8,24 20,36 64,20Q50,62 0,66Q-48,62 -62,26z" fill="#d5dcde" stroke="#98a2a6" stroke-width="2"/><path d="M-34,34L-24,56M20,36L10,60M-8,24L-6,48" stroke="#98a2a6" stroke-width="2"/></g></g>`;
  const bottle = '<g id="fnBottle"><path d="M-5,0L5,0L10,-28H-10z" fill="#d8402c"/><rect x="-26" y="-138" width="52" height="112" rx="14" fill="#fffdf0" stroke="#c9b79a" stroke-width="3"/><rect x="-26" y="-104" width="52" height="42" fill="#d8402c"/><text y="-76" text-anchor="middle" font-size="14" fill="#fff">SAUCE</text></g><path id="fnJet" d="M418,424Q406,436 398,452" fill="none" stroke="#fffdf0" stroke-width="9" stroke-linecap="round"/>';
  const toppings = [
    '<path d="M-30,8q4,-26 20,-16q10,-20 24,0q18,-4 16,18q-28,16 -60,-2z" fill="#63a844" stroke="#3c7526" stroke-width="3"/>',
    '<circle r="24" fill="#e2412d" stroke="#97200f" stroke-width="5"/><path d="M0,-15V15M-13,-8L13,8M13,-8L-13,8" stroke="#ffb09c" stroke-width="5"/>',
    '<ellipse rx="26" ry="18" fill="none" stroke="#b663b4" stroke-width="9"/><ellipse rx="13" ry="8" fill="none" stroke="#e5b9e3" stroke-width="5"/>',
  ].map(x => `<g class="fnFall">${x}</g>`).join('');
  const bulbs = Array.from({ length: 17 }, (_, i) => { const x = 20 + i * 77.5, y = 52 + 34 * Math.abs(Math.sin(i * Math.PI / 4)); return `<circle class="fnBulb" style="--i:${i}" cx="${x}" cy="${y.toFixed(0)}" r="10" fill="${['#ffd166', '#37f5a0', '#ff7a6b', '#6bc7ff'][i % 4]}"/>`; }).join('');
  const ball = `<g transform="translate(716 92)"><path d="M0,-120V-46" stroke="#0a1112" stroke-width="5"/><clipPath id="fnBall"><circle r="48"/></clipPath><circle r="48" fill="#8fa6ad"/><g clip-path="url(#fnBall)"><g class="fnTiles">${Array.from({ length: 84 }, (_, i) => `<rect x="${-96 + (i % 12) * 16}" y="${-56 + Math.floor(i / 12) * 16}" width="14" height="14" fill="${['#eaf6fa', '#b9cfd6', '#7f979f'][(i % 12 % 3 + Math.floor(i / 12)) % 3]}"/>`).join('')}</g></g><circle r="48" fill="none" stroke="#31464c" stroke-width="4"/></g>`;
  const spots = ['#ffd166', '#37f5a0', '#ff7a6b', '#6bc7ff', '#d58bff', '#ffd166'].map((c, i) => `<ellipse class="fnSpot" style="--i:${i}" cx="${110 + i * 215}" cy="${180 + (i % 2) * 190}" rx="76" ry="54" fill="${c}" opacity=".22"/>`).join('');
  const tv = `<g transform="translate(716 384) scale(.82)"><g filter="url(#fp)"><path d="M-20,-158L-92,-230M20,-158L86,-232" stroke="#8b9496" stroke-width="6"/><rect x="-196" y="-160" width="392" height="296" rx="26" fill="#4a3a2c"/><rect x="-176" y="-140" width="352" height="232" rx="30" fill="#17110c"/></g>
      <rect x="-164" y="-128" width="328" height="208" rx="34" fill="#02180f"/><g id="fnShow"></g>${Array.from({ length: 26 }, (_, i) => `<rect x="-164" y="${-128 + i * 8}" width="328" height="3" fill="#000" opacity=".25"/>`).join('')}<circle cx="140" cy="114" r="11" fill="#c9b79a"/><circle cx="106" cy="114" r="11" fill="#c9b79a"/></g>`;

  root.innerHTML = `<div class="fnStage"><svg viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" font-family="Arial Black, Bahnschrift, sans-serif" font-weight="900">
    <defs><filter id="fp" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="3" dy="6" stdDeviation="4" flood-opacity=".6"/></filter></defs>
    <g id="fnCam">${own(P.wall())}<rect class="fnWarm" width="1280" height="720" fill="#ff9d45" opacity=".16"/>${own(P.poster(1180, 200, 4, P.map))}
    <g class="fnParty">${spots}<g id="fnBeams">${['#ffd166', '#37f5a0', '#ff7a6b', '#6bc7ff', '#d58bff'].map(c => `<path d="M40,-6L1300,-110V110L40,6z" fill="${c}"/>`).join('')}</g><path d="M20,52${Array.from({ length: 8 }, (_, i) => `Q${20 + i * 155 + 77.5},${i % 2 ? 96 : 112} ${20 + (i + 1) * 155},58`).join('')}" fill="none" stroke="#0a1112" stroke-width="5"/>${bulbs}${ball}</g>
    <g filter="url(#fp)"><rect x="500" y="494" width="400" height="28" fill="#6b4a30"/><rect x="520" y="520" width="30" height="210" fill="#4b3321"/><rect x="840" y="520" width="30" height="210" fill="#4b3321"/></g>
    ${tv}<g class="fnParty" id="fnSpit">${own(P.kebab())}<g id="fnSmoke" fill="#e8e2d2">${'<circle r="16"/>'.repeat(4)}</g></g>
    <g id="fnA">${mouth(own(P.tallBody('')))}${hat}${arm('fnAL', '#264d39', 44)}${arm('fnAR', '#264d39', 44)}${hand('fnALh', 25, '#d29b6b', knife + sign)}</g>
    <g id="fnTrail"></g>
    <g id="fnB">${arm('fnBL', '#2b3b5e', 21)}${arm('fnBR', '#2b3b5e', 21)}${mouth(own(P.smallBody('')))}${shades}${hand('fnBRh', 13, '#f6d3bd')}</g>
    <g id="fnCrate" transform="translate(${BX} 0)">${own(P.crate)}<g id="fnHole"><path d="M-92,562L-70,588 -44,568 -22,594 4,566 30,592 52,570 74,590 92,562z" fill="#1d130b"/></g></g>
    <g id="fnWood" fill="#a5764a" stroke="#4b3321" stroke-width="3">${'<rect x="-30" y="-7" width="60" height="14"/>'.repeat(8)}</g>
    <g id="fnSlices" fill="#a9552a" stroke="#5c2611" stroke-width="3">${'<path d="M-22,0q16,-16 44,-4q-6,20 -34,17z"/>'.repeat(3)}</g>
    ${food}${hand('fnARh', 25, '#d29b6b')}${hand('fnBLh', 13, '#f6d3bd')}${toppings}${bottle}<g id="fnFx"></g></g>
    <g class="fnBars">${Array.from({ length: 11 }, (_, i) => `<path d="M${64 + i * 116},0V720" stroke="#ff3340" stroke-width="5"/><path d="M${64 + i * 116},0V720" stroke="#ff3340" stroke-width="18" opacity=".22"/>`).join('')}</g>
    </svg><canvas class="fnConfetti"></canvas></div>
    <div class="fnCaption">THE RESISTANCE + YOU</div>
    <div class="fnTop"><span><i></i>NOVA CAMERA</span><span>2 PRISONERS</span></div>
    <div class="fnEye"><div class="eye"><i></i></div></div>
    <div class="fnWipe"><h2>DELETING THE INTERNET</h2>${D.gone.map(([name]) => `<div><span>${name}</span><b><i></i></b><em></em></div>`).join('')}</div>
    <div class="hkLine"></div><div class="fnFlash"></div>`;
  const q = s => root.querySelector(s), all = s => [...root.querySelectorAll(s)], show = q('#fnShow'), line = q('.hkLine'), flash = q('.fnFlash');
  const el = {}; for (const e of all('[id]')) el[e.id] = e;
  const bits = all('.fnMeatBit'), tops = all('.fnVeg').slice(0, 3), holes = all('.fnBite'), falls = all('.fnFall'), rows = all('.fnWipe > div');
  const conf = q('.fnConfetti'), cx = conf.getContext('2d'); conf.width = 1920; conf.height = 1080;

  /* ───── outils de mouvement ───── */
  const { sin, cos, abs, max, min, exp, PI } = Math;
  const k = (t, a, b) => max(0, min(1, (t - a) / (b - a))), soft = x => x * x * x * (x * (6 * x - 15) + 10), mix = (a, b, x) => a.map((v, i) => v + (b[i] - v) * x);
  const over = (x, s = 1.5) => x <= 0 ? 0 : x >= 1 ? 1 : 1 + (s + 1) * (x - 1) ** 3 + s * (x - 1) ** 2; // dépasse un peu, puis revient
  const kick = (t, at, f = 2.6, d = 6) => t < at ? 0 : exp(-d * (t - at)) * sin(2 * PI * f * (t - at)); // secousse qui se calme
  const thump = (t, at, f = 2.6, d = 7) => t < at ? 0 : soft(k(t, at, at + .085)) * exp(-d * (t - at)) * cos(2 * PI * f * (t - at)); // écrasement, puis rebond
  const during = (t, a, b, f = .4) => soft(k(t, a - f, a)) * (1 - soft(k(t, b, b + f))); // 1 entre a et b, avec une montée et une descente
  const pose = (t, a, b, f = .5) => over(soft(k(t, a - f, a))) * (1 - soft(k(t, b, b + f))); // pareil, mais le geste dépasse un peu
  const arc = x => 4 * x * (1 - x), put = (e, s) => e.setAttribute('transform', s), see = (e, on) => { e.style.display = on ? '' : 'none'; }, f1 = v => v.toFixed(2);
  // bras souple, plié au coude pour que la main arrive à l'endroit voulu ; renvoie la vraie place de la main
  function reach(path, [sx, sy], [tx, ty], l1, l2, bend) {
    const d = max(abs(l1 - l2) + 1, min(l1 + l2 - 1, Math.hypot(tx - sx, ty - sy))), a = Math.atan2(ty - sy, tx - sx), b = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)) * bend;
    const hx = sx + d * cos(a), hy = sy + d * sin(a), ex = sx + l1 * cos(a + b), ey = sy + l1 * sin(a + b), p = (x, y) => `${f1(x)},${f1(y)}`;
    path.setAttribute('d', `M${p(sx, sy)}C${p(sx + (ex - sx) * .75, sy + (ey - sy) * .75)} ${p(hx + (ex - hx) * .75, hy + (ey - hy) * .75)} ${p(hx, hy)}`);
    return [hx, hy];
  }
  // tête, regard, clignement et bouche d'un personnage
  const parts = e => ({ head: e.querySelector('.hkHead'), pupils: e.querySelector('.hkPupils'), lids: e.querySelector('.hkLids'), mouth: e.querySelector('.fnHappy') });
  const FA = parts(el.fnA), FB = parts(el.fnB), spin = q('.hkSpin'), tiles = q('.fnTiles'), grill = all('.hkGrill'), lamps = all('.fnBulb'), lights = all('.fnSpot'), stage = q('.fnStage'), caption = q('.fnCaption');
  function face(F, y, scale, t, { turn = 0, x = 0, dy = 0, look = [0, 0], talk = 0, blink = 0, joy = 0 }) {
    put(F.head, `translate(${f1(x)} ${f1(y + dy)}) rotate(${f1(turn)}) scale(${scale})`);
    put(F.pupils, `translate(${f1(look[0] * 15)} ${f1(look[1] * 17)})`);
    const b = (t + blink) % 3.9; F.lids.style.transform = `scaleY(${f1(max(0, 1 - abs(b - .11) / .11))})`;
    put(F.mouth, `translate(0 54) scale(${f1(1 + joy * .12 - talk * .16)} ${f1(.4 + joy * .35 + talk * 1.05)}) translate(0 -54)`);
  }
  // ouverture de la bouche : volume de la vraie voix, 30 valeurs par seconde (voices.js, fabriqué par 9-victoire.mjs)
  function voice(t, who) {
    const l = W.lines.findLast(x => t >= x.at), v = l && l.who === who && typeof VOICES !== 'undefined' && VOICES[l.at]; if (!v) return 0;
    const p = (t - l.at) * 30, i = Math.floor(p), g = n => parseInt(v[n] || '0', 36) / 35; // phrase finie : 0 (parseInt(undefined, 36) est énorme et faisait disparaître la bouche)
    return g(i) + (g(i + 1) - g(i)) * (p - i);
  }
  /* caméra : [heure, centre x, centre y, zoom] ; mouvement doux d'un plan à l'autre */
  const SHOTS = [[6.1, 700, 360, 1.5], [8.4, 640, 360, 1.03], [11.3, 640, 360, 1.05], [12.5, 400, 330, 1.3], [15.2, 410, 330, 1.36], [16.3, 930, 430, 1.38], [19, 940, 430, 1.45], [20.2, 390, 320, 1.25], [23.2, 380, 310, 1.34],
    [24.3, 380, 290, 1.2], [25.4, 370, 300, 1.2], [26.8, 290, 420, 1.5], [28, 310, 430, 1.55], [29.2, 900, 430, 1.3], [30.6, 930, 440, 1.4], [31.5, 1000, 430, 1.75], [32.7, 1000, 440, 1.8], [33.6, 900, 360, 1.12], [35.5, 910, 360, 1.15],
    [36.3, 910, 370, 1.18], [37.8, 350, 330, 1.35], [39.6, 350, 330, 1.44], [40.6, 940, 430, 1.4], [42.2, 960, 440, 1.5], [42.9, 900, 360, 1.06], [44.5, 910, 360, 1.12], [45.1, 960, 470, 1.4], [46.4, 960, 480, 1.45], [47.2, 560, 400, 1.06],
    [48.8, 560, 400, 1.1], [49.6, 990, 490, 1.6], [51.5, 990, 490, 1.68], [52.2, 900, 400, 1.12], [53.1, 860, 400, 1.12], [54.1, 430, 440, 1.6], [56.9, 430, 450, 1.72], [57.9, 900, 420, 1.28], [59.2, 900, 420, 1.34], [60, 440, 430, 1.65],
    [62, 440, 440, 1.82], [62.9, 520, 380, 1.12], [64.5, 480, 380, 1.18], [65.5, 700, 340, 1.15], [66.5, 930, 420, 1.4], [67.4, 980, 460, 1.75], [70.9, 990, 465, 1.9], [72, 950, 440, 1.5], [75.2, 950, 440, 1.58], [76.4, 390, 320, 1.28],
    [79.2, 390, 320, 1.36], [80.3, 940, 430, 1.36], [82.2, 940, 430, 1.44], [83.4, 640, 360, 1.08], [89.6, 640, 360, 1.02]];
  function camera(t) {
    const i = max(0, SHOTS.findLastIndex(s => t >= s[0])), a = SHOTS[i], b = SHOTS[min(i + 1, SHOTS.length - 1)];
    let [, x, y, z] = mix(a, b, soft(k(t, a[0], max(b[0], a[0] + .01))));
    z *= 1 + .05 * thump(t, W.flipEnd, 2, 5) + .06 * thump(t, W.doubleEnd + .18, 2, 5) + .03 * thump(t, W.caught, 2, 6); // coup de zoom
    x += 9 * sin(t * .7) / z; y += 5 * sin(t * .93 + 1) / z; // caméra à la main, très légère
    x += 12 * kick(t, W.doubleEnd + .18, 9, 5); y += 16 * kick(t, W.doubleEnd + .18, 8, 5) + 8 * kick(t, W.flipEnd, 7, 6);
    z = max(1.015, z); x = max(640 / z, min(1280 - 640 / z, x)); y = max(360 / z, min(720 - 360 / z, y));
    put(el.fnCam, `translate(640 360) scale(${z.toFixed(4)}) translate(${f1(-x)} ${f1(-y)})`);
  }
  /* petits effets, redessinés à chaque image */
  const STAR = Array.from({ length: 24 }, (_, i) => { const a = i * PI / 12, d = i % 2 ? 62 : 100 - (i * 5) % 14; return `${(sin(a) * d * 1.3).toFixed(0)},${(-cos(a) * d).toFixed(0)}`; }).join(' ');
  const SMALL = Array.from({ length: 10 }, (_, i) => `${(sin(i * PI / 5) * (i % 2 ? 5 : 12)).toFixed(1)},${(-cos(i * PI / 5) * (i % 2 ? 5 : 12)).toFixed(1)}`).join(' ');
  const word = (t, at, len, x, y, text, color, size = 1) => { // onomatopée de BD
    if (t < at || t > at + len) return ''; const s = over(k(t, at, at + .28), 2.4) * (1 - soft(k(t, at + len - .22, at + len))) * size;
    return `<g transform="translate(${x} ${f1(y - 14 * k(t, at, at + len))}) rotate(${f1(-7 + 9 * kick(t, at, 3, 5))}) scale(${s.toFixed(3)})"><polygon points="${STAR}" fill="${color}" stroke="#14171c" stroke-width="6"/><text y="15" text-anchor="middle" font-size="${min(46, 250 / text.length)}" fill="#fff" stroke="#14171c" stroke-width="9" paint-order="stroke">${text}</text></g>`;
  };
  const dust = (t, at, x, y, n = 9) => { // poussière qui s'écarte
    const p = k(t, at, at + .85); if (p <= 0 || p >= 1) return ''; const e = 1 - (1 - p) ** 3;
    return Array.from({ length: n }, (_, i) => { const d = (i / (n - 1) - .5) * 2; return `<circle cx="${f1(x + d * 150 * e)}" cy="${f1(y - (14 + (i * 7) % 26) * e * (1 - abs(d) * .5))}" r="${f1((9 + (i * 5) % 11) * (.5 + e))}" fill="#d9cfb8" opacity="${f1(.55 * (1 - p))}"/>`; }).join('');
  };

  /* ───── la fête ───── */
  const FLIPS = [[W.flip, W.flipEnd, 1, 235], [W.double, W.doubleEnd, 2, 262]], STEP = 1.21; // [départ, arrivée, tours, hauteur] ; temps entre deux tranches
  const jump = (t, [a, b, turns, high]) => { const x = k(t, a, b); return [-high * arc(x), -360 * turns * (.45 * x + .55 * soft(x))]; };
  const foodFly = (f, to) => { const p = mix([AX + 196, AY + 240], to, f); return [p[0], p[1] - 210 * arc(f)]; };
  function party(t) {
    // musique : 100 battements par minute. « low » vaut 1 sur le temps ; la tête et les mains suivent le corps avec un petit retard
    const beat = (t - W.party) / .6, end = soft(k(t, 85.4, 86.5)), power = (1 - .65 * soft(k(t, 64, 68))) * (1 - end), low = .5 + .5 * cos(2 * PI * beat);
    const sway = late => sin(PI * (beat - late) / 2), wave = sway(.35), bounce = late => .5 - .5 * cos(2 * PI * (beat - late));

    /* Dylan : danse, découpe, note sur 10, garnit, lance */
    const cooking = during(t, W.cook, W.cooked, .6), scoring = pose(t, W.ten, W.ten + 2.6), holds = t >= W.cook - .5 && t < W.throw, calm = 1 - .6 * cooking;
    const phase = ((t - W.cook) / STEP % 1 + 1) % 1, cutY = cos(2 * PI * phase), filling = during(t, 53.9, 62.2, .6), wind = during(t, W.throw - .75, W.throw - .3, .45), thrown = pose(t, W.throw + .2, W.throw + .8, .42);
    const ax = AX + 7 * sway(0) * power * calm - 10 * wind + 16 * thrown, ay = AY - 13 * bounce(0) * power * calm + 16 * wind - 10 * thrown;
    const lean = sway(0) * 2 * power * calm + 4 * during(t, 45.5, 51, .6) - 3.5 * wind + 5 * thrown - 1.2 * cooking, flat = .022 * low * power * calm + .04 * wind - .03 * thrown + .03 * thump(t, W.hat + .62, 3, 8);
    put(el.fnA, `translate(${f1(ax)} ${f1(ay)}) rotate(${lean.toFixed(3)} 0 660) translate(0 720) scale(${(1 + flat).toFixed(4)} ${(1 - flat).toFixed(4)}) translate(0 -720)`);
    let L = [-190 - 8 * wave * power, 262 + 56 * wave * power], R = [192 - 8 * wave * power, 262 - 56 * wave * power];
    L = mix(L, [-134 + 12 * sin(2 * PI * phase), 332 + 70 * cutY], cooking); L = mix(L, [-168, 258 + 12 * wave], scoring);
    L = mix(L, [-176, 468 + 5 * wave], during(t, W.cooked + .6, W.throw + .4, .6)); L = mix(L, [-186, 350], wind); L = mix(L, [-192, 236 + 6 * sin(t * 5)], end);
    R = mix(R, [46, 462 + 5 * cutY * cooking + 10 * thump(t, W.fill[0] + .7, 3, 8) + 10 * thump(t, W.fill[1] + .7, 3, 8) + 10 * thump(t, W.fill[2] + .7, 3, 8)], during(t, W.cook, W.throw - .3, .5));
    R = mix(R, [112, 530], wind); R = mix(R, [200, 246], thrown); R[0] += 90 * arc(min(1, thrown)) * (t < W.throw + .5 ? 1 : 0); // la main passe au large de l'épaule R = mix(R, [192, 236 - 6 * sin(t * 5)], end);
    const hl = reach(el.fnAL, [-106, 366], L, 104, 98, -1), hr = reach(el.fnAR, [106, 366], R, 104, 98, 1), th = lean * PI / 180, hx = hr[0] * (1 + flat), hy = 720 - (720 - hr[1]) * (1 - flat) - 660;
    const ra = [ax + hx * cos(th) - hy * sin(th), ay + 660 + hx * sin(th) + hy * cos(th)]; // sa main droite, dans le décor
    put(el.fnALh, `translate(${f1(hl[0])} ${f1(hl[1])}) rotate(${f1(scoring > .5 ? 7 * wave + 14 * kick(t, W.ten, 2.5, 4) : -10 + 14 * sin(2 * PI * phase) * cooking)})`);
    put(el.fnARh, `translate(${f1(ra[0])} ${f1(ra[1])})`);
    see(el.fnSign, scoring > .5); see(el.fnKnife, cooking > .3 && scoring <= .5);
    // regard : la broche, le kebab, Maxens
    const toB = max(during(t, 29.6, 36.8, .5), during(t, 40.2, 51.8, .5), during(t, 57.4, 59.4, .4), during(t, W.throw - 1.4, 75, .5), during(t, 79.8, 82, .4)), cut = cooking * (1 - toB) * (1 - scoring);
    const headA = { turn: -sway(.22) * 3.2 * power * calm - 5 * cut + 3.5 * toB + 2 * filling * (1 - toB) + 5 * kick(t, W.hat + .62, 3, 5), x: 5 * sway(.2) * power - 5 * cut + 7 * toB, dy: -6 * bounce(.2) * power + 6 * cut + 7 * filling * (1 - toB) + 14 * thump(t, W.hat + .62, 3, 8) };
    face(FA, 186, .8, t, { ...headA, look: [-.95 * cut + .95 * toB + .5 * filling * (1 - toB), .5 * cut + .95 * filling * (1 - toB) - .7 * during(t, W.flip + .1, W.flipEnd, .3) - .7 * during(t, W.double + .1, W.doubleEnd, .3)], talk: voice(t, 'A'), joy: 1, blink: .4 });
    const h = k(t, W.hat, W.hat + .62); see(el.fnHat, h > 0);
    put(el.fnHat, `translate(${f1(headA.x)} ${f1(headA.dy)}) rotate(${f1(headA.turn)} 0 186) translate(0 ${f1(62 - 320 * (1 - h * h))}) rotate(${f1((1 - h) * 50 - 4 - 4 * sway(.6) * power + 12 * kick(t, W.hat + .62, 2.4, 4))}) scale(1 ${f1(1 - .25 * thump(t, W.hat + .62, 3, 7))})`);

    /* Maxens : danse, salto, double salto raté (il finit dans la caisse), ressort, mange */
    const flying = FLIPS.find(([a, b]) => t > a && t < b), land = W.doubleEnd + .18, fallen = t >= W.doubleEnd && t < W.out, o = k(t, W.out, W.out + .75), grooves = power * (1 - during(t, W.flip - .6, W.flipEnd + .1, .3)) * (1 - during(t, W.double - .7, W.out + .8, .3));
    let y = -(16 + 36 * (1 - soft(k(t, 10.4, 11.6)))) * bounce(0) * grooves, turn = 0, crouch = 0, dx = 5 * sway(.1) * grooves;
    for (const [a] of FLIPS) crouch += soft(k(t, a - .65, a - .25)) * (1 - soft(k(t, a - .16, a + .04))) - .7 * soft(k(t, a - .06, a + .12)) * (1 - soft(k(t, a + .14, a + .4))); // il s'accroupit, puis s'étire
    crouch += 1.1 * thump(t, W.flipEnd, 2.6, 6) + .8 * thump(t, W.out + .75, 2.8, 7) + .9 * low * grooves * .16 + .5 * thump(t, W.caught, 3, 7) + (fallen ? .5 * thump(t, land, 3, 5) + .7 * during(t, W.out - .2, W.out - .18, .18) : 0);
    if (flying) [y, turn] = jump(t, flying);
    if (fallen) y = 104 * k(t, W.doubleEnd, land) + 8 * thump(t, land, 2.2, 4) * (t > land ? 1 : 0) + 4 * sin(t * 3) * soft(k(t, 46, 47)) * (1 - soft(k(t, 51, 51.8))) + 14 * during(t, W.out - .2, W.out - .18, .18);
    if (t >= W.out && o < 1) { y = 104 * (1 - o) - 130 * arc(o); turn = 10 * sin(PI * o * 2); }
    const dizzy = fallen ? during(t, 45.6, 50.6, .6) : 0, sx = 1 + crouch * .13, sy = 1 - crouch * .2, tilt = turn + sway(.1) * 3.4 * grooves + 7 * dizzy * sin(t * 2.6);
    const bodyB = (yy, tt) => `translate(${f1(BX + dx)} ${f1(yy)}) rotate(${f1(tt)} 0 446) translate(0 562) scale(${sx.toFixed(4)} ${sy.toFixed(4)}) translate(0 -562)`;
    put(el.fnB, bodyB(y, tilt));
    let bl = [-100, 446 + 26 * wave * grooves], br = [100, 446 - 26 * wave * grooves];
    for (const [a, b] of FLIPS) { // élan des bras, groupé en l'air, bras ouverts à l'arrivée
      const back = during(t, a - .3, a + .1, .4), up = during(t, a + .1, a + .2, .34), tuck = during(t, a + .5, b - .42, .34), wide = 44 * arc(up) + 40 * arc(tuck); // la main passe au large de l'épaule
      for (const [h0, side] of [[bl, -1], [br, 1]]) { const p = mix(mix(mix(h0, [84 * side, 540], back), [70 * side, 404], up), [44 * side, 532], tuck); h0[0] = p[0] + wide * side; h0[1] = p[1]; }
    }
    const tada = pose(t, W.flipEnd + .25, W.flipEnd + 1.5); bl = mix(bl, [-104, 420], tada); br = mix(br, [104, 420], tada);
    const ready = during(t, W.throw - .8, W.caught, .5), eat = t > W.caught ? max(...W.bites.map(b => during(t, b - .12, b + .16, .32))) : 0; bl = mix(bl, [-104, 434], ready);
    if (t > W.caught) bl = mix(mix(mix([-104, 434], [-100, 468 + 6 * wave], soft(k(t, W.caught, W.caught + .5))), [-20, 494], eat), [-100, 438], end);
    bl[1] += 14 * thump(t, W.caught, 2.6, 6);
    br = mix(br, [100, 428 + 5 * sin(t * 5 + 1)], end);
    const hbl = reach(el.fnBL, [-46, 484], bl, 44, 40, 1), hbr = reach(el.fnBR, [46, 484], br, 44, 40, -1), tr = tilt * PI / 180, px = hbl[0] * sx, py = 562 - (562 - hbl[1]) * sy - 446;
    put(el.fnBRh, `translate(${f1(hbr[0])} ${f1(hbr[1])})`);
    const lb = [BX + dx + px * cos(tr) - py * sin(tr), 446 + y + px * sin(tr) + py * cos(tr)]; // sa main gauche, dans le décor
    put(el.fnBLh, `translate(${f1(lb[0])} ${f1(lb[1])}) rotate(${f1(tilt)})`); see(el.fnBLh, !fallen);
    const fly = k(t, W.throw, W.caught), chew = t > W.bites[0] && t < 71.4 ? .35 + .35 * sin(t * 17) : 0, toA = max(during(t, 12, 15, .4), during(t, 20, 27, .4), during(t, 37.2, 39.6, .4), during(t, 46.8, 49, .4), during(t, 53.4, 57, .4), during(t, 60, 63.6, .4), during(t, 76, 79.4, .4));
    const headB = { turn: -sway(.3) * 4 * grooves - 3.5 * toA + 9 * dizzy * sin(t * 2.6 + 1) + 4 * eat, x: 3 * sway(.28) * grooves - 2.5 * toA, dy: -4 * bounce(.25) * grooves + 5 * eat - 3 * ready };
    face(FB, 398, .56, t, { ...headB, look: [-.9 * toA - .9 * ready * (1 - fly * .4), -.8 * ready * arc(fly)], talk: max(voice(t, 'B'), chew), joy: 1 - .6 * dizzy - .5 * eat, blink: 2.1 });
    const g = k(t, W.glasses, W.glasses + .7); see(el.fnShades, g > 0);
    put(el.fnShades, `translate(${f1(headB.x)} ${f1(headB.dy)}) rotate(${f1(headB.turn)} 0 398) translate(0 ${f1(380 - 360 * (1 - g * g) - 10 * kick(t, W.glasses + .7, 3, 6))}) rotate(${f1((1 - g) * -320 + 8 * kick(t, W.glasses + .7, 3, 5) + 9 * thump(t, land, 2, 2) * (fallen ? 1 : 0))})`);
    // traînées derrière ses pieds et sa tête pendant les saltos
    let trail = '';
    for (const [a, b2] of FLIPS) for (const [r, color, wide] of [[104, '#6bc7ff', 20], [-118, '#ffd166', 15], [-66, '#ffffff', 8]]) {
      const pts = []; for (let i = 0; i <= 14; i++) { const at0 = t - i * .016; if (at0 > a && at0 < b2) { const [jy, jt] = jump(at0, [a, b2, ...FLIPS.find(x => x[0] === a).slice(2)]), v = jt * PI / 180; pts.push([BX - r * sin(v), 446 + jy + r * cos(v), i]); } }
      for (let i = 1; i < pts.length; i++) { const [x1, y1, n1] = pts[i - 1], [x2, y2] = pts[i], f = 1 - n1 / 15; trail += `<path d="M${f1(x1)},${f1(y1)}L${f1(x2)},${f1(y2)}" stroke="${color}" stroke-width="${f1(wide * f)}" stroke-linecap="round" opacity="${f1(.62 * f)}"/>`; }
    }
    el.fnTrail.innerHTML = trail;

    /* la caisse casse, les morceaux volent */
    put(el.fnCrate, `translate(${f1(BX + 9 * kick(t, land, 7, 5))} 0) rotate(${f1(3.5 * kick(t, land, 5, 4) + 1.6 * kick(t, W.flipEnd, 5, 6) + 2.5 * kick(t, W.out, 4, 5))} 0 732)`);
    see(el.fnHole, t >= land); const w = k(t, land, land + 1.5); see(el.fnWood, w > 0 && w < 1);
    [...el.fnWood.children].forEach((e, i) => put(e, `translate(${f1(BX + (i - 3.5) * 84 * w)} ${f1(562 - (190 + 60 * (i % 3)) * arc(w) + 220 * w * w)}) rotate(${f1((i % 2 ? 1 : -1) * (360 + i * 40) * w)}) scale(${f1(.6 + (i % 3) * .25)})`));

    /* la viande vole du couteau au pain, puis la garniture et la sauce */
    const since = t - W.cook, slices = Math.floor(since / STEP), cutting = since > 0 && t < W.cooked && scoring < .1;
    [...el.fnSlices.children].forEach((e, i) => { const f = ((since / STEP - .5 - i * .07 + 1) % 1) / .62, on = cutting && f > 0 && f < 1; see(e, on); if (on) put(e, `translate(${f1(206 + (ra[0] - 206) * f)} ${f1(400 + (ra[1] - 44 - 400) * f - (120 + 34 * i) * arc(f))}) rotate(${f1(f * (300 + i * 120))}) scale(${f1(.85 + .25 * sin(PI * f))})`); });
    bits.forEach((e, i) => see(e, slices > i * 3)); tops.forEach((e, i) => see(e, t >= W.fill[i] + .7));
    falls.forEach((e, i) => { const f = k(t, W.fill[i] - .1, W.fill[i] + .7), x = 590 - 60 * i; see(e, f > 0 && f < 1); put(e, `translate(${f1(x + (ra[0] - x) * f)} ${f1(-60 + (ra[1] + 6) * f * f)}) rotate(${f1(f * 460)}) scale(${f1(1 - .2 * f)} ${f1(1 + .18 * f)})`); });
    const b = pose(t, W.sauce, W.sauceEnd, .6), jet = t > W.sauce && t < W.sauceEnd, shake = sin(t * 13), bx = ra[0] + 24 + 15 * cos(t * 5), by = ra[1] - 98; see(el.fnBottle, b > .01); see(el.fnJet, jet);
    put(el.fnBottle, `translate(${f1(bx)} ${f1(by - 560 * (1 - b))}) rotate(${f1(24 + 5 * cos(t * 5))})${jet ? ` scale(${f1(1 - .07 * shake)} ${f1(1 + .05 * shake)})` : ''}`);
    el.fnJet.setAttribute('d', `M${f1(bx)},${f1(by)}Q${f1(bx - 8)},${f1(by + 22)} ${f1(bx - 18 + 4 * shake)},${f1(ra[1] - 42)}`); el.fnJet.setAttribute('stroke-width', f1(9 + 2 * shake));
    el.fnSauce.style.strokeDashoffset = 1 - soft(k(t, W.sauce + .1, W.sauceEnd)); see(el.fnSauce, t > W.sauce + .1);

    /* le kebab : dans la main de Dylan, en l'air, puis dans celle de Maxens */
    see(el.fnFood, t >= W.cook - .5); see(el.fnARh, true);
    let at = [ra[0], ra[1] - 22], spinF = 3 * wave - 12 * wind, size = over(k(t, W.cook - .5, W.cook), 2), fat = 0;
    if (!holds && t >= W.throw) { const to = [lb[0], lb[1] - 18]; at = mix([ra[0], ra[1] - 22], foodFly(fly, to), soft(k(t, W.throw, W.throw + .2))); spinF = fly < 1 ? 720 * soft(fly) * .5 + 360 * fly : 4 * wave + 12 * eat; size = 1 - .16 * fly; fat = .16 * thump(t, W.caught, 3, 7); }
    fat += .07 * W.fill.reduce((s, x) => s + thump(t, x + .7, 3.4, 9), 0);
    put(el.fnFood, `translate(${f1(at[0])} ${f1(at[1])}) rotate(${f1(spinF)}) scale(${(size * (1 + fat)).toFixed(3)} ${(size * (1 - fat)).toFixed(3)})`);
    holes.forEach((e, i) => see(e, t >= W.bites[i]));

    /* effets */
    let fx = dust(t, W.flip, BX, 566, 7) + dust(t, W.flipEnd, BX, 566) + dust(t, W.double, BX, 566, 7) + dust(t, land, BX, 560, 13) + dust(t, W.out + .75, BX, 566, 7);
    if (fly > 0 && fly < 1) for (let i = 1; i < 8; i++) { const f = fly - i * .035; if (f > 0) { const p = foodFly(f, [lb[0], lb[1] - 18]); fx += `<circle cx="${f1(p[0])}" cy="${f1(p[1] + i * 3)}" r="${f1(11 - i)}" fill="#fffdf0" opacity="${f1(.75 - i * .09)}"/>`; } }
    if (dizzy) for (let i = 0; i < 5; i++) { const a = t * 3.4 + i * PI * .4; fx += `<polygon points="${SMALL}" transform="translate(${f1(BX + dx + 84 * cos(a))} ${f1(y + 318 + 20 * sin(a))}) rotate(${f1(t * 120)}) scale(${f1((1.1 + .35 * sin(a)) * dizzy)})" fill="#ffd166" stroke="#14171c" stroke-width="2"/>`; }
    for (const at0 of W.bites) { const p = k(t, at0, at0 + .7); if (p > 0 && p < 1) for (let i = 0; i < 7; i++) fx += `<circle cx="${f1(BX - 20 + (i - 3) * 24 * p)}" cy="${f1(462 - (40 + (i * 13) % 34) * arc(p) + 90 * p * p)}" r="${3 + i % 3}" fill="${['#e4b574', '#63a844', '#e2412d'][i % 3]}" opacity="${f1(1 - p)}"/>`; }
    fx += word(t, W.flip + .02, .9, 860, 500, 'HOP!', '#1f8fff', .8) + word(t, W.flipEnd + .05, 1.4, 830, 250, 'WOW!', '#ffb000') + word(t, land, 1.5, 830, 470, 'CRASH!', '#e5152b', 1.15) + word(t, W.caught, 1, 850, 330, 'NICE!', '#00b866', .85)
      + W.bites.map((x, i) => word(t, x, .85, [880, 1150, 890][i], [330, 380, 400][i], 'NOM!', ['#ff8a00', '#e5152b', '#6a1bff'][i], .72)).join('')
      + [26.9, 28.1].map((x, i) => word(t, x, .75, 120, [330, 470][i], 'CHOP!', '#ff8a00', .6)).join('') + word(t, W.sauce + .2, 1.3, 550, 340, 'PSSSH!', '#19a9d8', .7);
    el.fnFx.innerHTML = fx;

    /* décor : broche, fumée, guirlande, boule et lumières */
    spin.setAttribute('d', P.marks(t)); put(tiles, `translate(${f1((t * 18) % 48)} 0)`);
    grill.forEach((e, i) => { e.style.fill = `hsl(${f1(17 + 6 * sin(t * 2.2 + i))} 100% ${f1(54 + 8 * sin(t * 2.2 + i))}%)`; });
    lamps.forEach((e, i) => { e.style.opacity = f1(.68 + .32 * sin(t * 2.4 - i * 1.55)); });
    lights.forEach((e, i) => put(e, `translate(${f1(95 * sin(t * .62 + i * 1.9))} ${f1(70 * sin(t * .81 + i * 1.2))})`));
    [...el.fnBeams.children].forEach((e, i) => { const a = 90 + 62 * sin(t * .5 + i * 1.26); put(e, `translate(716 92) rotate(${f1(a)})`); e.style.opacity = f1(.1 + .05 * sin(t * 1.3 + i)); });
    [...el.fnSmoke.children].forEach((e, i) => { const f = (t * .2 + i / 4) % 1; put(e, `translate(${f1(130 + 26 * sin(f * 6 + i) * f)} ${f1(190 - 190 * f)}) scale(${f1(.5 + f * 1.9)})`); e.style.opacity = (.24 * arc(f) * (1 - f * .4)).toFixed(3); });
    confetti(t, min(1, max(during(t, W.party, 14, 2), during(t, W.flipEnd, W.flipEnd + 4, .5), during(t, W.caught, W.caught + 3, .5), during(t, 86.5, 999, 1))));
    camera(t);
  }
  // ouverture de la scène, puis photo : la scène se fige et devient une carte
  function frame(t) {
    const p = k(t, W.party, W.party + .75), shot = t >= W.photo, z = over(k(t, W.photo, W.photo + 1.1), 1.2), h = soft(k(p, 0, .4)), v = soft(k(p, .4, 1)), in_ = over(k(t, W.photo + .9, W.photo + 1.5), 1.8);
    stage.style.clipPath = p < 1 ? `inset(${f1(49.7 * (1 - v))}% ${f1(49 * (1 - h))}%)` : 'none';
    stage.style.transform = shot ? `scale(${(1.3 - .3 * z + .006 * max(0, t - W.photo - 1)).toFixed(4)}) rotate(${(-2 * z - .12 * max(0, t - W.photo - 1)).toFixed(3)}deg)` : '';
    caption.style.transform = `translateY(${f1(18 * (1 - in_))}vh) rotate(${f1(4 * (1 - in_))}deg)`;
  }
  function confetti(t, power) {
    cx.clearRect(0, 0, 1920, 1080); if (power <= 0) return; cx.globalAlpha = power;
    for (let i = 0; i < 130; i++) { // chaque papier tombe, se balance et tourne sur lui-même ; les plus gros sont plus près
      const near = .7 + (i % 4) * .28, v = (60 + (i * 37) % 70) * near, x = (i * 173.3) % 1920 + 46 * sin(t * 1.4 + i), y = (t * v * 2 + i * 197) % 1200 - 60;
      cx.save(); cx.translate(x, y); cx.rotate(.6 * sin(t * 1.9 + i * 2)); cx.scale(cos(t * (2 + i % 3) + i), 1); cx.fillStyle = ['#ffd166', '#37f5a0', '#ff7a6b', '#6bc7ff', '#fff'][i % 5];
      cx.fillRect(-11 * near, -15 * near, 22 * near, 30 * near); cx.restore();
    }
  }

  /* ───── la prison : ils sont tristes, sans kebab ───── */
  function jail(t) {
    const shake = Math.sin(t * 2.2);
    for (const id of ['fnHat', 'fnKnife', 'fnSign', 'fnShades', 'fnHole', 'fnWood', 'fnSlices', 'fnBottle', 'fnJet', 'fnFood']) see(el[id], false);
    falls.forEach(e => see(e, false)); confetti(0, 0); el.fnTrail.innerHTML = el.fnFx.innerHTML = ''; stage.style.clipPath = 'none'; stage.style.transform = '';
    put(el.fnCam, 'translate(0 0)'); put(el.fnCrate, `translate(${BX} 0)`); FA.lids.style.transform = FB.lids.style.transform = '';
    put(FA.head, 'translate(0 186) scale(.8)'); put(FB.head, 'translate(0 398) scale(.56)'); put(FA.pupils, ''); put(FB.pupils, '');
    put(el.fnA, `translate(${AX} ${AY + 22}) rotate(${(shake * .8).toFixed(2)} 0 660)`); put(el.fnB, `translate(${BX} 4) rotate(${(-shake).toFixed(2)} 0 562)`);
    const l = reach(el.fnAL, [-106, 366], [-128, 500], 104, 98, -1), r = reach(el.fnAR, [106, 366], [128, 500], 104, 98, 1);
    put(el.fnALh, `translate(${l[0]} ${l[1]})`); put(el.fnARh, `translate(${AX + r[0]} ${AY + 22 + r[1]})`);
    const bl = reach(el.fnBL, [-46, 484], [-62, 540], 44, 40, 1), br = reach(el.fnBR, [46, 484], [62, 540], 44, 40, -1);
    put(el.fnBLh, `translate(${BX + bl[0]} ${4 + bl[1]})`); put(el.fnBRh, `translate(${br[0]} ${br[1]})`); see(el.fnBLh, true);
  }

  /* ───── déroulé ───── */
  let lastLook = null, lastLine = -1, timer = 0;
  const lookAt = (m, t) => m === 'win' ? (t < W.party || t > W.end + 1 ? '' : t < W.photo ? 'party' : 'party photo') // ensuite : credits.js
    : t < D.eye || t >= D.off ? '' : t < D.jail ? 'nova' : t < D.free ? 'jail' : t < D.wipe ? 'nova' : t < D.close ? 'wipe' : 'nova close';
  function draw(m, t) {
    lost.classList.toggle('wait', m === 'lose' && t < D.off); // écran noir : NO SIGNAL attend la fin du message
    const look = lookAt(m, t); if (look !== lastLook) { lastLook = look; root.className = look ? 'on ' + look : ''; }
    if (!look) return;
    if (m === 'win') { party(Math.min(t, W.photo)); frame(t); } else if (look === 'jail') jail(t);
    flash.style.opacity = m === 'win' && t >= W.photo ? (.7 * (1 - k(t, W.photo, W.photo + 1.5))).toFixed(2) : 0; // un seul flash, doux
    if (look === 'wipe') rows.forEach((e, i) => {
      const [, at] = D.gone[i], kept = i === rows.length - 1, p = k(t, at, at + 1.8);
      e.classList.toggle('on', t > at - .2); e.classList.toggle('kept', kept && p > .5); e.classList.toggle('done', !kept && p >= 1);
      e.querySelector('i').style.transform = `scaleX(${kept ? Math.min(p, .5) : p})`; e.querySelector('em').textContent = kept ? (p > .5 ? 'KEEP IT :)' : '') : p >= 1 ? 'DELETED' : '';
    });
    const lines = ENDING[m].lines, i = lines.findLastIndex(l => t >= l.at), l = lines[i], talking = !!l && t < l.at + l.len - .5;
    for (const [w, e] of [['A', el.fnA], ['B', el.fnB]]) e.classList.toggle('talk', m === 'lose' && talking && l.who === w); // dans la fête, la bouche suit la vraie voix
    if (m === 'win' && l) { const s = over(k(t, l.at, l.at + .35), 2); put(show, `scale(${(.4 + .6 * s).toFixed(3)})`); } else put(show, '');
    q('.fnEye').classList.toggle('talk', talking && l.who === 'N');
    if (!l || t > l.at + l.len + .6) { line.textContent = ''; line.dataset.who = ''; } else { line.textContent = l.text.slice(0, Math.max(1, Math.floor((t - l.at) / .045))); line.dataset.who = l.who; }
    if (i !== lastLine) {
      lastLine = i; const parts = l && l.show ? l.show.split('|') : [], n = parts.length;
      show.innerHTML = parts.map((p, j) => `<text text-anchor="middle" y="${[0, 4, [-32, 48][j], [-64, 0, 64][j]][n]}" font-size="${Math.min(n === 3 ? 52 : 84, Math.floor(390 / Math.max(2, p.length)))}" fill="${m === 'lose' ? '#ff3340' : ['#37f5a0', '#ffd166', '#ff9d8f'][j]}">${p}</text>`).join('');
      show.classList.remove('pop'); show.getBoundingClientRect(); show.classList.toggle('pop', m === 'lose');
    }
  }
  return {
    parts: { own, mouth, hat, shades, knife, food }, // dessins réutilisés par les crédits (credits.js)
    renderAt(t) { draw('win', t); }, // une seule image, pour la vidéo (atelier/12-video-victoire.mjs)
    start(m, elapsed) { this.stop(); let on = true; timer = () => { on = false; }; const f = () => { if (!on) return; draw(m, elapsed()); setTimeout(() => requestAnimationFrame(f), 8); }; f(); }, // elapsed() : secondes depuis WIN ou LOSE
    stop() { if (timer) timer(); timer = 0; lastLook = null; lastLine = -1; root.className = ''; line.textContent = ''; show.innerHTML = ''; lost.classList.remove('wait'); },
  };
})();
