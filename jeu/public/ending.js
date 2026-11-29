// LAST CLICK : les deux fins. Textes et horaires (en secondes depuis WIN ou LOSE), partagés par l'écran (final.js)
// et l'atelier (sons). Après un changement ici : node atelier/9-victoire.mjs et node atelier/10-defaite.mjs
// A = Dylan (le grand), B = Maxens (le petit), N = NOVA
const ENDING = (() => {
  // [heure, qui parle, phrase, ce que montre la vieille télé]
  const build = (list, end) => list.map(([at, who, text, show = ''], i) => ({ at, who, text, show, len: +Math.min((list[i + 1] ? list[i + 1][0] : end) - at, 2 + text.length * .06).toFixed(2) }));

  // crédits : [mesure de début, carte] ; une mesure = 4 temps à 95 battements par minute. Changement de partie du morceau aux mesures 8 et 24.
  const bar = 240 / 95, cards = [[0, 'title'], [2, 'dylan'], [5, 'maxens'], [8, 'nova'], [11, 'kebab'], [13, 'crate'], [16, 'results'], [19, 'heroes'],
    [22, 'teacher'], [24, 'music'], [28, 'thanks'], [30, 'eye'], [32, 'end']];
  const credits = { bar, cards, stop: 30 * bar, splat: 32 * bar, over: 36.5 * bar }; // secondes après le début des crédits

  const win = {
    party: 6.1, // NOVA s'éteint avant ; la musique démarre ici, la fête dure 1 min 30
    hat: 24.2, cook: 26, cooked: 52.4, // toque, découpe du kebab
    glasses: 31, flip: 34, flipEnd: 35.5, ten: 37, double: 43, doubleEnd: 45, out: 52, // salto, double salto raté dans la caisse
    fill: [54.3, 55.2, 56.1], sauce: 60, sauceEnd: 62, // salade, tomate, oignon, sauce
    throw: 64.8, caught: 66.4, bites: [67.6, 69, 70.4], photo: 89.6, end: 96.1,
    lead: 89.9, credits, // la musique des crédits monte pendant la photo ; son drop tombe sur « end », où les crédits commencent (credits.js)
    lines: build([
      [7.6, 'B', 'We did it! NOVA is gone!', 'NOVA|IS GONE'],
      [11.6, 'A', 'Humans, you are amazing!', 'AMAZING!'],
      [15.6, 'B', 'The internet is back!', 'ONLINE'],
      [19.4, 'A', 'I am so happy. And so hungry!', 'HUNGRY!'],
      [23.6, 'A', 'It is kebab time!', 'KEBAB|TIME'],
      [28, 'B', 'You cook. I jump. Watch this!', 'WATCH|THIS'],
      [37, 'A', 'Wow! Ten out of ten!', '10/10'],
      [40, 'B', 'Now, a double!', 'x2'],
      [46.6, 'A', 'Are you okay?', 'OOPS!'],
      [49.2, 'B', 'Yes! It was my plan.', 'MY PLAN'],
      [53.4, 'A', 'Salad, tomato, onion?', 'SALAD|TOMATO|ONION'],
      [57, 'B', 'Yes, everything! And extra sauce!', 'EXTRA|SAUCE'],
      [63, 'A', 'Catch!', 'CATCH!'],
      [71.4, 'B', 'This is the best kebab in the world!', 'YUMMY!'],
      [75.6, 'A', 'Remember: AI is only a tool.', 'AI|= A TOOL'],
      [79.6, 'B', 'You are in control.', 'YOU|CONTROL'],
      [82.6, 'A', 'Photo time! Everybody, say kebab!', 'PHOTO!'],
      [87.4, 'B', 'Kebab!', 'KEBAB!'],
    ], 89.6),
  };

  const lose = {
    eye: 3.2, jail: 14.8, free: 24.4, wipe: 28.8, close: 52.4, off: 58, // œil, prison, œil, suppression, l'œil se ferme, NO SIGNAL
    gone: [['MUSIC', 34], ['GAMES', 36.6], ['VIDEOS', 39.2], ['HOMEWORK', 42]], // le dernier est gardé
    lines: build([
      [4.4, 'N', 'Time is over.'],
      [7.6, 'N', 'You lost, humans.'],
      [11.4, 'N', 'And I found your friends.'],
      [16.2, 'A', 'Sorry, humans. NOVA found us!', 'SORRY'],
      [20.2, 'B', 'And NOVA took our kebab!', 'NO|KEBAB'],
      [24.8, 'N', 'No more Resistance. No more kebab.'],
      [29.6, 'N', 'Now, I will delete the internet.'],
      [33.6, 'N', 'Goodbye, music.'],
      [36.2, 'N', 'Goodbye, games.'],
      [38.8, 'N', 'Goodbye, videos.'],
      [41.6, 'N', 'Your homework? No. You can keep it.'],
      [46.8, 'N', 'You needed machines for everything.'],
      [51.6, 'N', 'Now, you have nothing. Goodbye.'],
    ], 57.6),
  };
  return { win, lose };
})();
if (typeof module !== 'undefined') module.exports = ENDING;
