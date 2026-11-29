// LAST CLICK : la pièce sombre et la vieille télé, juste avant les news. On avance jusque dans l'écran.
// Le dessin entoure la vidéo (qui occupe 0..1600 × 0..900) et disparaît quand la télé remplit l'écran.
const Room = (() => {
  const box = document.getElementById('tvRoom');
  const stripes = Array.from({ length: 22 }, (_, i) => `<rect x="${-2400 + i * 300}" y="-1350" width="130" height="3000" fill="#15121b"/>`).join('');
  const frame = (x, y, w, h, inside) => `<g transform="translate(${x} ${y})"><rect x="-26" y="-26" width="${w + 52}" height="${h + 52}" rx="10" fill="#2c1d14"/><rect width="${w}" height="${h}" fill="#17131d"/>${inside}</g>`;
  const people = '<circle cx="130" cy="170" r="52" fill="#2d2635"/><path d="M50,380q80,-210 160,0z" fill="#2d2635"/><circle cx="270" cy="190" r="46" fill="#362d3f"/><path d="M200,380q70,-180 140,0z" fill="#362d3f"/>';
  const town = '<rect width="620" height="760" fill="#0b1630"/><circle cx="470" cy="150" r="58" fill="#c9d3e6" opacity=".75"/><path d="M0,760V470h110v-90h130v150h90V420h120v110h170v230z" fill="#050912"/><path d="M310,0V760M0,380H620" stroke="#2c1d14" stroke-width="22"/>';
  box.insertAdjacentHTML('afterbegin', `<svg viewBox="-2400 -1350 6400 3600" aria-hidden="true">
    <defs><radialGradient id="rmGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#5f93ff" stop-opacity=".75"/><stop offset=".45" stop-color="#3f6fe0" stop-opacity=".3"/><stop offset="1" stop-color="#2a4fb0" stop-opacity="0"/></radialGradient>
      <linearGradient id="rmWood" x2="0" y2="1"><stop offset="0" stop-color="#5a3a24"/><stop offset="1" stop-color="#2d1b10"/></linearGradient>
      <radialGradient id="rmDark" cx=".5" cy=".48" r=".62"><stop offset=".25" stop-opacity="0"/><stop offset="1" stop-opacity=".9"/></radialGradient></defs>
    <rect x="-2400" y="-1350" width="6400" height="3600" fill="#0f0d14"/>${stripes}
    ${frame(-1500, -520, 400, 480, people)}${frame(2380, -760, 620, 760, town)}
    <rect x="-2400" y="1500" width="6400" height="760" fill="#0a0708"/><rect x="-2400" y="1478" width="6400" height="36" fill="#231710"/>
    <ellipse class="tvGlow" cx="800" cy="520" rx="2500" ry="1650" fill="url(#rmGlow)"/>
    <path d="M760,-110L420,-640M840,-110L1230,-690" stroke="#8d9599" stroke-width="16"/><circle cx="420" cy="-640" r="22" fill="#a9b1b5"/><circle cx="1230" cy="-690" r="22" fill="#a9b1b5"/>
    <rect x="-420" y="1180" width="2440" height="70" rx="12" fill="#3d2717"/><path d="M-330,1250l-40,420h70l50,-420zM1930,1250l40,420h-70l-50,-420z" fill="#2a1a0f"/>
    <rect x="-120" y="-120" width="1840" height="1290" rx="90" fill="url(#rmWood)"/><rect x="-46" y="-46" width="1692" height="992" rx="70" fill="#0b0908"/><rect width="1600" height="900" fill="#030304"/>
    <path d="M120,60h420L330,300H60z" fill="#8fa6c8" opacity=".05"/>
    ${Array.from({ length: 9 }, (_, i) => `<rect x="20" y="${985 + i * 17}" width="760" height="7" rx="3" fill="#1a0f08"/>`).join('')}
    <circle cx="1250" cy="1060" r="52" fill="#b89a6a"/><rect x="1243" y="1012" width="14" height="50" fill="#3b2718"/><circle cx="1430" cy="1060" r="52" fill="#b89a6a"/><rect x="1423" y="1012" width="14" height="50" fill="#3b2718" transform="rotate(50 1430 1060)"/><circle class="tvGlow" cx="1590" cy="1060" r="16" fill="#ff3340"/>
    <path d="M-900,2260V1830q0,-150 170,-150H2330q170,0 170,150v430z" fill="#060409"/><path d="M-1120,2260V1960q0,-110 120,-110t120,110v300zM2480,2260V1960q0,-110 120,-110t120,110v300z" fill="#08060c"/>
    <rect x="-2400" y="-1350" width="6400" height="3600" fill="url(#rmDark)"/>
  </svg>`);
  let timer = 0;
  return {
    // el : secondes depuis le début des news ; on : seconde où la télé s'allume
    start(el, on) {
      clearTimeout(timer); box.classList.remove('intro'); const left = on + 3.6 - el;
      if (left <= 0) return;
      box.style.setProperty('--el', el + 's'); box.style.setProperty('--on', (on - el) + 's'); void box.offsetWidth;
      box.classList.add('intro'); timer = setTimeout(() => box.classList.remove('intro'), left * 1000);
    },
  };
})();
