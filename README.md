# LAST CLICK

Projet d'anglais de Dylan et Maxens : un exposé sur l'intelligence artificielle qui se transforme en escape game.
Pendant l'exposé, une IA appelée **NOVA** prend le contrôle des ordinateurs. La classe a **17 minutes** pour l'arrêter, en anglais.

![NOVA envahit l'écran](docs/nova.jpg)
![La Résistance donne les règles](docs/resistance.jpg)

> Attention : ce dépôt contient les réponses des énigmes.

## Déroulé

Tout s'enchaîne automatiquement après le diaporama :

1. **Exposé**, puis faux plantage : NOVA se réveille
2. **Alarme** (20 s)
3. **Breaking news** : dessin animé sur une vieille télé
4. **NOVA** parle, des fenêtres de caméra envahissent l'écran
5. **La Résistance** pirate l'écran et donne les règles
6. **Le jeu** : mot de passe, questions, boîtes, phrase secrète. Après chaque niveau, une scène de NOVA (environ 30 s)
   arrête le chrono, avec une image différente sur chaque écran, une réponse commune (YES ou NO) et un message à dire ensemble
7. **La fin** : la Résistance fait la fête (kebab et saltos), suivie des crédits animés, ou NOVA supprime internet avant « NO SIGNAL »

## Les ordinateurs

| Rôle | Utilisation |
| --- | --- |
| Main screen | Projecteur et enceintes : tout le son du jeu sort de ce PC |
| Computer 1, 2, 3 | Énigmes (une seule équipe) |
| Light | PC d'ambiance (facultatif, plusieurs possibles) |
| `/control` | Game master : voit les écrans et les caméras, parle à la salle, contrôle le jeu |

## Lancer le jeu

Il faut [Node.js](https://nodejs.org), et Chrome ou Edge. Il n'y a rien d'autre à installer pour jouer sur un seul PC.

```powershell
node jeu/server.js
```

- Écran principal : http://localhost:8080
- Essayer seul, tout sur un seul écran (le bon écran s'affiche tout seul) : http://localhost:8080/solo
- Essayer seul, avec tous les écrans sur une page : http://localhost:8080/dev

Le code du game master est créé au premier lancement, dans `jeu/code.txt`.

**Sans rien installer (GitHub Pages) :** la version en ligne tourne entièrement dans le navigateur, sur un seul PC.
Elle est publiée à chaque envoi sur `main` (`.github/workflows/pages.yml`), à l'adresse `https://dyzlek.github.io/last-click/`.
Pour essayer : `solo.html`, tout sur un seul écran. Chaque écran peut aussi s'ouvrir dans un onglet du même navigateur : `index.html` (choix du rôle), `dev.html` (tous les écrans),
`remote.html` (télécommande), `control.html` (game master). Sans serveur, rien ne passe d'un PC à l'autre : ni caméras, ni micro,
et les réponses sont lisibles dans le code de la page. Pour la vraie partie sur plusieurs PC, garder `node jeu/server.js`.
Pour l'essayer en local : `node jeu/pages/construire.js`, puis ouvrir le dossier `_site` avec un petit serveur web.

**Plusieurs PC, réseaux différents :** installer [ngrok](https://ngrok.com), relier son compte, puis lancer `jeu/LANCER.bat`.

**Plusieurs PC, même réseau :** il faut un certificat HTTPS, sinon les navigateurs bloquent la caméra et le micro.
Il n'est pas dans le dépôt. Avec OpenSSL (dans Git Bash, par exemple), depuis la racine du projet :

```bash
mkdir -p jeu/cert
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=LAST CLICK" -keyout jeu/cert/key.pem -out jeu/cert/cert.pem
```

Lancer ensuite `jeu/LANCER-LOCAL.bat`. Toutes les étapes sont dans [MODE D'EMPLOI.txt](<jeu/MODE D'EMPLOI.txt>).

## Dossiers

| Dossier | Contenu |
| --- | --- |
| `diaporama/` | L'exposé et le réveil de NOVA |
| `jeu/server.js`, `jeu/ws.js`, `jeu/regles.js` | Le serveur, sans dépendance, et les règles de la partie (réponses, chrono) |
| `jeu/pages/` | La version GitHub Pages : le faux serveur dans le navigateur et le script qui fabrique le site |
| `jeu/public/` | Les écrans du jeu, les sons et les vidéos |
| `jeu/atelier/` | Les scripts qui fabriquent les sons et la vidéo (Node, ffmpeg et Chrome) |

Pour modifier les sons ou la vidéo, suivre [atelier/A LIRE.txt](<jeu/atelier/A LIRE.txt>), en commençant par `1-voix.mjs` :
les fichiers intermédiaires ne sont pas dans le dépôt.

## Vie privée et sécurité

- Les caméras et le son ne sont jamais enregistrés par le jeu. Demander l'accord du professeur et des élèves avant de les utiliser.
- Les rôles n'ont pas de code : ne donner le lien internet qu'aux PC du jeu.
- Prévenir la classe : le jeu contient des scènes qui font peur, des sons forts et des images qui bougent.
- Ne jamais publier `code.txt`, `lien.txt` ni le dossier `cert/` (déjà dans `.gitignore`).

## Crédits

Musique de la victoire : « Inspiring Teaser » de Rafael Krux ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), modifiée. Musique des crédits : « Color Your Night » (Persona 3 Reload, © ATLUS), absente du dépôt. Autres sons : [jeu/CREDITS.txt](jeu/CREDITS.txt). Photos : [diaporama/img/CREDITS.txt](diaporama/img/CREDITS.txt). Voix : ElevenLabs.
