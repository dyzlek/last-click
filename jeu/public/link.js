// LAST CLICK : liaison avec le serveur (WebSocket) et son en direct. Marche pareil en local ou par le lien internet.
const LC = (() => {
  // Se reconnecte tout seul. on.<événement>(données), on.binary(ArrayBuffer), on.open()
  function connect(role, on, code) {
    let sock;
    const open = () => {
      sock = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?role=${encodeURIComponent(role)}`);
      sock.binaryType = 'arraybuffer';
      sock.onopen = () => { if (code !== undefined) sock.send(JSON.stringify({ t: 'auth', code })); on.open?.(); };
      sock.onmessage = e => {
        if (typeof e.data !== 'string') return on.binary?.(e.data);
        const m = JSON.parse(e.data); on[m.ev]?.(m.data);
      };
      sock.onclose = () => setTimeout(open, 1500);
    };
    open();
    const ready = () => sock.readyState === 1;
    return {
      on,
      send: m => ready() && (sock.send(JSON.stringify(m)), true),
      binary: (type, data) => {
        if (!ready() || sock.bufferedAmount > 200000) return; // connexion lente : on saute
        const out = new Uint8Array(data.byteLength + 1); out[0] = type; out.set(new Uint8Array(data), 1); sock.send(out);
      },
    };
  }

  // Son compressé en « loi µ » (celle du téléphone) : 1 octet par mesure au lieu de 2
  function squeeze(pcm) {
    const out = new Uint8Array(pcm.length);
    for (let i = 0; i < pcm.length; i++) {
      const sign = pcm[i] < 0 ? 128 : 0, v = Math.min(32635, Math.abs(pcm[i])) + 132;
      const exp = 31 - Math.clz32(v) - 7;
      out[i] = ~(sign | (exp << 4) | ((v >> (exp + 3)) & 15));
    }
    return out.buffer;
  }
  const UNSQUEEZE = Float32Array.from({ length: 256 }, (_, i) => {
    const u = ~i & 255, v = ((((u & 15) << 3) + 132) << ((u >> 4) & 7)) - 132;
    return (u & 128 ? -v : v) / 32768;
  });

  // Micro -> petits paquets de son (16 000 mesures par seconde, mono)
  const WORKLET = `registerProcessor('lc-mic', class extends AudioWorkletProcessor {
    constructor() { super(); this.buf = new Int16Array(1024); this.n = 0; }
    process(inputs) {
      for (const v of inputs[0][0] || []) {
        this.buf[this.n++] = Math.max(-1, Math.min(1, v)) * 32767;
        if (this.n === this.buf.length) { this.port.postMessage(this.buf.buffer.slice(0)); this.n = 0; }
      }
      return true;
    }
  });`;
  async function capture(stream, onChunk) {
    const ac = new AudioContext({ sampleRate: 16000 });
    await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' })));
    const node = new AudioWorkletNode(ac, 'lc-mic'), silent = ac.createGain(); silent.gain.value = 0;
    node.port.onmessage = e => onChunk(squeeze(new Int16Array(e.data)));
    ac.createMediaStreamSource(stream).connect(node).connect(silent).connect(ac.destination);
    ac.resume();
  }

  // Joue les paquets reçus à la suite, avec une petite avance pour absorber les à-coups du réseau
  function player() {
    const ac = new AudioContext(); let next = 0;
    return {
      ac, last: 0, level: 0,
      push(chunk) {
        const bytes = new Uint8Array(chunk); if (!bytes.length) return;
        if (ac.state !== 'running') ac.resume();
        const b = ac.createBuffer(1, bytes.length, 16000), d = b.getChannelData(0);
        let max = 0; for (let i = 0; i < bytes.length; i++) { d[i] = UNSQUEEZE[bytes[i]]; max = Math.max(max, Math.abs(d[i])); }
        const t = ac.currentTime;
        if (next < t + .02 || next > t + 1.2) next = t + .2; // trop de retard : on repart à zéro
        const s = ac.createBufferSource(); s.buffer = b; s.connect(ac.destination); s.start(next); next += b.duration;
        this.last = Date.now(); this.level = max;
      },
    };
  }
  return { connect, capture, player };
})();
