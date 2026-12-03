// LAST CLICK : fabrique la version GitHub Pages (sans serveur) dans le dossier _site, à la racine du projet.
//   node jeu/pages/construire.js [dossier]
// Les pages du jeu sont copiées telles quelles, avec hors-ligne.js (qui remplace le serveur) et quelques chemins adaptés.
// Le site est publié par .github/workflows/pages.yml à chaque envoi sur main.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), JEU = path.join(ROOT, 'jeu'), PUB = path.join(JEU, 'public');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '_site'));

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(PUB, OUT, { recursive: true });
fs.cpSync(path.join(ROOT, 'diaporama'), path.join(OUT, 'diaporama'), { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

// les règles, les horaires des scènes et le faux serveur, dans un seul fichier (et leur propre portée : pas de doublon avec les pages)
const read = f => fs.readFileSync(f, 'utf8');
fs.writeFileSync(path.join(OUT, 'hors-ligne.js'), '(() => {\n' +
  [path.join(PUB, 'interludes.js'), path.join(PUB, 'resistance.js'), path.join(JEU, 'regles.js'), path.join(__dirname, 'hors-ligne.js')].map(read).join('\n') + '\n})();\n');

// Même adresses qu'avec le serveur, avec .html : /remote → remote.html, /control → control.html, /dev → dev.html, /solo → solo.html
fs.renameSync(path.join(OUT, 'control.html'), path.join(OUT, 'remote.html'));
fs.renameSync(path.join(OUT, 'gm.html'), path.join(OUT, 'control.html'));
fs.copyFileSync(path.join(JEU, 'dev.html'), path.join(OUT, 'dev.html'));
fs.copyFileSync(path.join(JEU, 'solo.html'), path.join(OUT, 'solo.html'));

// Chaque remplacement doit trouver son texte : si une page change, la construction s'arrête au lieu de publier un site cassé.
function edit(file, pairs) {
  const f = path.join(OUT, file); let s = read(f);
  for (const [from, to] of pairs) {
    if (!s.includes(from)) { console.error(`construire.js : « ${from} » introuvable dans ${file}`); process.exit(1); }
    s = s.split(from).join(to);
  }
  fs.writeFileSync(f, s);
}
const LINK = ['<script src="link.js"></script>', '<script src="hors-ligne.js"></script>\n<script src="link.js"></script>'];
edit('index.html', [LINK,
  ['<title>AI presentation</title>', '<title>LAST CLICK</title>'],
  ['    <button data-role="main"><span>Main screen</span><small>Projector and speakers</small></button>\n  </div>',
    '    <button data-role="main"><span>Main screen</span><small>Projector and speakers</small></button>\n  </div>\n' +
    '  <style>#join a { color: inherit; }</style>\n' +
    '  <p style="font-size:15px;margin-top:28px"><a href="solo.html"><b>Try it on one screen</b></a> · <a href="dev.html">All screens on one page</a> · <a href="remote.html">Remote control</a> · <a href="control.html">Game master</a></p>\n' +
    '  <p style="font-size:13px;color:#9a9083;max-width:620px;margin:8px auto 0">Online version: one computer only. Open each screen in a tab or window of the same browser.</p>']]);
edit('remote.html', [LINK]);
edit('control.html', [LINK,
  ['src="/?dev=1&mirror=1&role=', 'src="index.html?dev=1&mirror=1&role='],
  ["'/remote?dev=1'", "'remote.html?dev=1'"]]);
edit('dev.html', [
  ['<script src="/link.js"></script>', '<script src="hors-ligne.js"></script>\n<script src="link.js"></script>'],
  ['Télécommande (code __CODE__)', 'Télécommande'],
  ["const code = '__CODE__';", "const code = 'hors-ligne';"],
  ['src="/?dev=1&role=', 'src="index.html?dev=1&role='],
  ["'/remote?dev=1'", "'remote.html?dev=1'"],
  ['Pour essayer les vraies caméras et la voix : <a href="/control" target="_blank">game master</a> et <a href="/" target="_blank">un PC de la salle</a> dans deux onglets.',
    'Chaque écran peut aussi s\'ouvrir dans son propre onglet : <a href="control.html" target="_blank">game master</a>, <a href="index.html" target="_blank">un PC de la salle</a>. Sans le serveur, rien ne passe d\'un PC à un autre.']]);
edit('solo.html', [
  ['<script src="/link.js"></script>', '<script src="hors-ligne.js"></script>\n<script src="link.js"></script>'],
  ['<script src="/interludes.js"></script>', '<script src="interludes.js"></script>'],
  ["const code = '__CODE__';", "const code = 'hors-ligne';"],
  ["fMain.src = '/?dev=1&role=main'; fPc.src = '/?dev=1&role=pc1';", "fMain.src = 'index.html?dev=1&role=main'; fPc.src = 'index.html?dev=1&role=pc1';"]]);
edit('app.js', [["'/diaporama/index.html?embed=1'", "'diaporama/index.html?embed=1'"]]);
edit('diaporama/index.html', [[": '/media/'", ": '../media/'"]]);

const size = d => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(d, e.name)) : fs.statSync(path.join(d, e.name)).size), 0);
console.log(`Site prêt : ${OUT} (${Math.round(size(OUT) / 1e6)} Mo)`);
