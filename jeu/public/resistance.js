// LAST CLICK : scène de la Résistance, après NOVA. Textes et horaires (en secondes), partagés par l'écran, le serveur
// (qui lance le jeu à la fin) et l'atelier (qui fabrique resistance.mp3). Après un changement ici : node atelier/6-resistance.mjs
const RESISTANCE = (() => {
  // [qui parle, phrase, ce que montre la vieille télé]
  const script = [
    ['A', 'Listen! We do not have much time.', 'LISTEN'],
    ['B', 'We are the Resistance.', 'R'],
    ['A', 'NOVA controls the world.', 'NOVA'],
    ['B', 'But you can stop it.', 'STOP IT'],
    ['A', 'One team, three computers.', '1 TEAM|3 PCs'],
    ['B', 'You have seventeen minutes.', '17:00'],
    ['A', 'Level one: find the password.', '1|PASSWORD'],
    ['B', 'Level two: answer NOVA’s questions.', '2|QUESTIONS'],
    ['A', 'Level three: open the boxes and the safe.', '3|BOXES'],
    ['B', 'Level four: find the secret sentence.', '4|SENTENCE'],
    ['A', 'Remember our presentation. It helps!', 'REMEMBER'],
    ['B', 'Problem? Say: “We need help!”', 'HELP!'],
    ['A', 'Ready?', 'READY?'],
  ];
  const signal = 3.6, hack = 6.4; // parasites, puis l'image de la Résistance
  let t = hack + 1.2;
  const lines = script.map(([who, text, show]) => { const line = { who, text, show, at: +t.toFixed(2), len: +(1.75 + text.length * .052).toFixed(2) }; t += line.len; return line; });
  const nova = +t.toFixed(2), found = +(nova + 4).toFixed(2); // NOVA les repère, puis ils reviennent une dernière fois
  lines.push({ who: 'B', text: 'NOVA found us! Be quick!', show: 'RUN!', at: found, len: 2.8 });
  const count = +(found + 3.2).toFixed(2), step = 1.3; // NOVA compte : 3, 2, 1 (step secondes chacun), puis GO!
  return { lines, signal, hack, nova, found, count, step, end: +(count + 3 * step + 1.5).toFixed(2) };
})();
if (typeof module !== 'undefined') module.exports = RESISTANCE;
