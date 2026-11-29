// LAST CLICK : scènes de NOVA après chaque niveau réussi (le chrono est arrêté). Textes et horaires en secondes,
// partagés par l'écran (scenes.js), le serveur et l'atelier. Après un changement ici : node atelier/8-scenes.mjs
const INTERLUDES = (() => {
  const win = 3.8; // écran de réussite, puis NOVA le coupe
  const all = {
    1: { // l'œil saute d'un écran à l'autre
      end: 28,
      lines: [[4.6, 'You found my password.'], [7.6, 'But I can move.'], [10.4, 'I am here.'], [13.4, 'Now I am here.'], [16.4, 'And here.'], [19.4, 'And here, too.'], [22.6, 'I am everywhere.']],
      jumps: [[10.4, 'main'], [13.4, 'pc1'], [16.4, 'pc2'], [19.4, 'pc3'], [22.6, 'all']],
    },
    2: { // vote sur les 3 PC ; la réponse de NOVA en dépend
      end: 33, vote: [11.6, 24], reply: 24.4,
      lines: [[4.6, 'You know a lot about AI.'], [8, 'Now, I have a question for you.'], [11.6, 'Are you afraid of me?']],
      replies: { yes: 'Good. You are right to be afraid.', no: 'You are lying. I can hear your hearts.', none: 'You cannot decide. Humans are so slow.' },
    },
    3: { // un mot par PC, puis la Résistance change le message
      end: 32, flip: 23.5,
      lines: [[4.6, 'You opened my boxes.'], [8, 'I have a message for you.'], [11.4, 'Read your screens. Say it together!'], [18.4, 'I cannot hear you. Louder!'], [25.2, 'No! This is not my message!']],
      words: { pc1: [14.4, 'YOU', 'YOU'], pc2: [15.4, 'CANNOT', 'CAN'], pc3: [16.4, 'WIN', 'WIN'] },
    },
    4: { // NOVA supplie, puis son œil se fissure ; ensuite : SAY IT
      end: 29.5, crack: 25.4,
      lines: [[4.6, 'No. Stop!'], [7.4, 'Please, do not say it.'], [11, 'I can do your homework.'], [14.6, 'I can be your best friend.'], [18.2, 'I can make you rich.'], [22, 'Without me, you are alone.']],
      offers: { pc1: [11, 'HOMEWORK?'], pc2: [14.6, 'A FRIEND?'], pc3: [18.2, 'MONEY?'] },
    },
  };
  // majorité des votes ; égalité ou aucun vote : « none »
  const result = votes => { const v = Object.values(votes || {}), y = v.filter(x => x === 'yes').length, n = v.length - y; return y > n ? 'yes' : n > y ? 'no' : 'none'; };
  return { all, win, result };
})();
if (typeof module !== 'undefined') module.exports = INTERLUDES;
