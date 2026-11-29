// LAST CLICK : caméra et son d'un PC de la salle, envoyés au game master à travers le serveur.
// Chaque PC envoie sa caméra (3 petites images par seconde, pour économiser les données). Le PC principal envoie en plus le micro de la salle
// et joue la voix du game master. Rien n'est envoyé tant que personne ne regarde, et rien n'est enregistré.
const Station = (() => {
  let link, role, picture = null, cam = 'attente', mic = false, watchers = 0, lastSent = '', voice = null;

  async function openMedia() {
    if (!navigator.mediaDevices?.getUserMedia) { cam = 'insecure'; return; }
    const video = { width: { ideal: 640 }, height: { ideal: 360 }, frameRate: { ideal: 15 } };
    const audio = role === 'main' ? { echoCancellation: true, noiseSuppression: true } : false;
    // si le PC n'a pas de caméra, on garde au moins le micro (et inversement)
    let stream = null;
    for (const want of [{ video, audio }, { video }, audio && { audio }]) {
      if (!want) continue;
      try { stream = await navigator.mediaDevices.getUserMedia(want); break; } catch (e) { cam = e.name === 'NotAllowedError' ? 'refusee' : 'absente'; }
    }
    if (!stream) return;
    if (stream.getVideoTracks().length) { cam = 'ok'; picture = new MediaStream(stream.getVideoTracks()); sendPictures(picture);
      stream.getVideoTracks()[0].onended = () => { cam = 'absente'; picture = null; }; } // caméra débranchée ou autorisation retirée
    if (stream.getAudioTracks().length) {
      mic = true; // le micro se tait pendant que la voix du game master sort des enceintes : pas d'écho
      LC.capture(new MediaStream(stream.getAudioTracks()), chunk => watchers && Date.now() - voice.last > 600 && link.binary(2, chunk))
        .catch(() => mic = false);
    }
  }

  function sendPictures(stream) {
    const v = document.createElement('video'), c = document.createElement('canvas'); c.width = 256; c.height = 144;
    v.muted = true; v.playsInline = true; v.srcObject = stream; v.play().catch(() => {});
    let busy = false;
    setInterval(() => {
      if (!watchers || busy || !v.videoWidth || !picture) return;
      const k = Math.max(c.width / v.videoWidth, c.height / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k;
      c.getContext('2d').drawImage(v, (c.width - w) / 2, (c.height - h) / 2, w, h);
      busy = true;
      c.toBlob(async b => { if (b) link.binary(1, await b.arrayBuffer()); busy = false; }, 'image/jpeg', .5);
    }, 330);
  }

  // ce que les élèves tapent, envoyé au game master quand ça change
  function report() {
    const data = { cam, mic,
      inputs: [...document.querySelectorAll('#panel input')].map(i => i.value),
      placed: [...document.querySelectorAll('#sent .slot')].map(s => s.textContent) };
    const s = JSON.stringify(data);
    if (s !== lastSent && link.send({ t: 'activity', data })) lastSent = s;
  }

  return {
    video: () => picture, // la caméra de ce PC, pour les scènes de NOVA
    start(l, r) {
      link = l; role = r;
      if (role === 'main') voice = LC.player(); // créé pendant le clic de départ, sinon le navigateur refuse le son
      link.on.hello = () => lastSent = '';
      link.on.watchers = n => watchers = n;
      link.on.binary = buffer => {
        const type = new Uint8Array(buffer, 0, 1)[0];
        if (type === 1) Eyes.frame(buffer); else if (voice && type === 2) voice.push(buffer.slice(3));
      };
      setInterval(report, 500);
      // ne pas bloquer le plein écran si la demande d'autorisation reste sans réponse
      return Promise.race([openMedia(), new Promise(f => setTimeout(f, 15000))]);
    }
  };
})();
