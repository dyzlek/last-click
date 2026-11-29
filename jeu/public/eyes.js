// LAST CLICK : « NOVA vous regarde ». Pendant que NOVA parle (après les news), des fenêtres de caméra envahissent l'écran.
// Écran principal : jusqu'à 8 caméras que le serveur tire au hasard parmi les PC qui ont autorisé la leur (il ne les envoie
// qu'à l'écran principal ouvert en localhost, et seulement pendant la scène). Les autres PC ne montrent que leur propre caméra.
// Les fenêtres montrent les mêmes caméras avec des cadrages et des retards différents. Les 2 dernières secondes restent en mémoire
// pendant la scène, puis sont effacées. Rien n'est enregistré. Sans caméra : l'œil de NOVA dans les parasites.
const Eyes = (() => {
  // [centre x en %, centre y en %, largeur en vw], dans l'ordre d'apparition
  const PLACES = [[30, 34, 27], [76, 60, 33], [60, 18, 11], [13, 70, 22], [88, 20, 21], [44, 66, 8], [20, 14, 17], [64, 86, 15], [94, 82, 17], [38, 16, 12],
    [7, 40, 14], [70, 34, 25], [34, 84, 24], [53, 33, 8], [90, 48, 10], [24, 52, 32], [80, 8, 14], [58, 58, 12], [6, 92, 20], [48, 9, 15],
    [50, 46, 58], [15, 30, 13], [84, 70, 24], [66, 20, 8], [33, 60, 10], [92, 35, 15], [72, 78, 9], [5, 12, 16], [40, 26, 7], [23, 88, 11]];
  const FPS = 12, KEEP = 24, box = document.getElementById('eyes'), wins = [];
  let link = null, role = '', dev = false, armed = false, clock = 0, tickN = 0, feeds = [];
  const any = (a, b) => a + Math.random() * (b - a), video = document.createElement('video'), noise = document.createElement('canvas'), nx = noise.getContext('2d');
  video.muted = true; video.playsInline = true; noise.width = 96; noise.height = 54; const grain = nx.createImageData(96, 54);

  // sa propre caméra ; en mode dev, la webcam activée sur la page /dev
  const own = () => { if (!dev) return Station.video(); try { return parent.lcCam || null; } catch { return null; } };

  function build() {
    if (wins.length) return;
    PLACES.forEach(([x, y, w], i) => {
      const el = document.createElement('figure'), tall = i % 7 === 4, c = document.createElement('canvas');
      el.className = `cam ${['', 'pale', '', '', 'neg', ''][i % 6]} ${w < 14 ? 'small' : ''}`;
      c.width = w > 24 ? 480 : 240; c.height = Math.round(c.width * (tall ? 1.1 : 9 / 16));
      for (const [k, v] of [['--x', x + '%'], ['--y', y + '%'], ['--w', w + 'vw'], ['--a', tall ? '1 / 1.1' : '16 / 9'], ['--i', i], ['--r', (i % 5 === 3 ? any(-5, 5) : 0).toFixed(1) + 'deg']]) el.style.setProperty(k, v);
      el.innerHTML = `<figcaption><span>CAM ${String(i + 1).padStart(2, '0')}</span><span class="time"></span></figcaption>${i % 3 === 0 ? '<div class="target"></div>' : ''}`;
      el.prepend(c); box.append(el);
      wins.push({ el, x, y, w, ctx: c.getContext('2d'), label: el.querySelector('figcaption span'), time: el.querySelector('.time'), feed: i, next: 0 });
    });
  }
  const makeFeed = (n, name, self) => ({ n, name, self, pics: [], at: 0 });
  // range une image dans la mémoire courte de la caméra (les plus vieilles sont réutilisées)
  function keep(feed, pic, w, h, max, mirror) {
    const c = feed.pics.length >= max ? feed.pics.shift() : document.createElement('canvas');
    if (c.width !== w) { c.width = w; c.height = h; }
    const x = c.getContext('2d'), pw = pic.videoWidth || pic.width, ph = pic.videoHeight || pic.height, k = Math.max(w / pw, h / ph);
    x.setTransform(mirror ? -1 : 1, 0, 0, 1, mirror ? w : 0, 0); x.drawImage(pic, (w - pw * k) / 2, (h - ph * k) / 2, pw * k, ph * k); x.setTransform(1, 0, 0, 1, 0, 0);
    feed.pics.push(c); feed.at = Date.now();
  }
  function shuffle(w, t) { // nouveau cadrage, autre caméra ou autre retard
    w.zoom = Math.random() < .35 ? 1.05 : any(1.3, 3); w.px = any(.2, .8); w.py = any(.15, .6); w.late = Math.random() < .4 ? 0 : any(0, 1); w.feed = Math.floor(any(0, 64)); w.next = t + any(1.2, 4.5);
    w.stuck = Math.random() < .12 ? t + any(.5, 1.4) : 0;
  }
  function nobody(ctx, W, H, i, t) { // pas de caméra : l'œil de NOVA dans les parasites
    ctx.imageSmoothingEnabled = false; ctx.drawImage(noise, (i * 13) % 40, (i * 7) % 20, 50, 30, 0, 0, W, H); ctx.imageSmoothingEnabled = true;
    const r = H * (.2 + .13 * ((i * 5) % 4)), x = W * (.5 + .17 * Math.sin(t * 1.3 + i * 2)), y = H * (.5 + .1 * Math.sin(t * .9 + i));
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 1.7);
    [[0, '#000'], [.16, '#000'], [.18, '#fff'], [.42, '#a8a8a8'], [.56, '#1a1a1a'], [1, 'rgba(0,0,0,0)']].forEach(([s, c]) => g.addColorStop(s, c));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function draw() {
    const t = performance.now() / 1000, stream = role !== 'main' || dev || feeds.some(f => f.self) ? own() : null; tickN++;
    if (video.srcObject !== stream) { video.srcObject = stream; if (stream) video.play().catch(() => {}); }
    if (role !== 'main' || dev) feeds = stream ? [feeds.find(f => f.self) || makeFeed(0, dev ? 'THIS ROOM' : 'THIS COMPUTER', true)] : [];
    const mine = feeds.find(f => f.self);
    if (mine && stream && video.videoWidth) keep(mine, video, 384, 216, KEEP, true);
    if (!box.classList.contains('on')) return;
    const live = feeds.filter(f => f.pics.length && Date.now() - f.at < 2500), clockText = new Date().toTimeString().slice(0, 8);
    if (!live.length || tickN % 2) { const d = grain.data; for (let i = 0; i < d.length; i += 4) { d[i] = d[i + 1] = d[i + 2] = Math.random() * 105; d[i + 3] = 255; } nx.putImageData(grain, 0, 0); }
    wins.forEach((w, i) => {
      if (!w.el.classList.contains('on')) return;
      if (t > w.next) {
        shuffle(w, t);
        if (Math.random() < .3 && w.w < 26) { // une petite fenêtre saute ailleurs
          w.el.classList.add('move'); w.el.style.setProperty('--x', (w.x + any(-9, 9)).toFixed(1) + '%'); w.el.style.setProperty('--y', (w.y + any(-9, 9)).toFixed(1) + '%');
        }
      }
      if (t < w.stuck) return; // image bloquée
      const { ctx } = w, W = ctx.canvas.width, H = ctx.canvas.height, f = live[(w.feed + i) % live.length];
      w.time.textContent = clockText; w.label.textContent = `CAM ${String(i + 1).padStart(2, '0')} · ${f ? f.name : 'NOVA'}`;
      if (!f) return nobody(ctx, W, H, i, t);
      const pic = f.pics[Math.round((f.pics.length - 1) * (1 - w.late))];
      const z = Math.max(W / pic.width, H / pic.height) * w.zoom, cw = W / z, ch = H / z;
      ctx.drawImage(pic, (pic.width - cw) * w.px, (pic.height - ch) * w.py, cw, ch, 0, 0, W, H);
      if (w.zoom < 1.2 || (i + tickN) % 40 < 2) { ctx.globalAlpha = .16; ctx.drawImage(noise, 0, 0, W, H); ctx.globalAlpha = 1; }
    });
  }
  function arm(on) {
    if (armed === on) return; armed = on;
    clearInterval(clock);
    if (on) { build(); clock = setInterval(draw, 1000 / FPS); }
    else { feeds.forEach(f => f.pics.forEach(c => { c.width = 1; })); feeds = []; video.srcObject = null; wins.forEach(w => w.ctx.clearRect(0, 0, 999, 999)); } // plus aucune image gardée
    if (link && role === 'main') link.send({ t: 'eyes', on });
  }

  return {
    start(l, r, isDev) {
      link = l; role = r; dev = isDev;
      if (!link) return;
      link.on.cams = list => { if (armed && role === 'main') feeds = list.filter(Boolean).map(c => feeds.find(f => f.n === c.n) || makeFeed(c.n, c.name, c.self)); };
      const open = link.on.open; link.on.open = () => { open?.(); if (armed && role === 'main') link.send({ t: 'eyes', on: true }); };
    },
    arm,
    // mode : « full » (invasion de l'écran) ou « back » (derrière le chrono) ; n : nombre de fenêtres
    show(mode, n = 9) {
      arm(true); box.className = 'on ' + mode; document.body.classList.toggle('watched', mode === 'full');
      const t = performance.now() / 1000; let wait = 0;
      wins.forEach((w, i) => {
        if (i >= n) return w.el.classList.remove('on');
        if (w.el.classList.contains('on')) return;
        shuffle(w, t); const turn = w.turn = {};
        setTimeout(() => { if (w.turn === turn && armed) w.el.classList.add('on'); }, wait); wait += 130; // l'une après l'autre
      });
    },
    hide() { box.className = ''; document.body.classList.remove('watched'); wins.forEach(w => { w.turn = null; w.el.classList.remove('on', 'move'); }); arm(false); },
    // image reçue : [1, numéro du PC sur 2 octets, jpeg]
    async frame(buffer) {
      if (!armed || role !== 'main') return;
      const h = new Uint8Array(buffer, 0, 3), n = h[1] * 256 + h[2]; if (!feeds.some(f => f.n === n)) return;
      try {
        const pic = await createImageBitmap(new Blob([buffer.slice(3)], { type: 'image/jpeg' })), feed = feeds.find(f => f.n === n);
        if (armed && feed) keep(feed, pic, 256, 144, 6, false);
        pic.close();
      } catch {}
    },
  };
})();
