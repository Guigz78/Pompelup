# Pompelup — app iOS / Android (Expo SDK 57)

L'app native embarque le jeu web du dépôt (`../index.html`, `quiz.js`, `quiz.css`…)
dans un seul fichier HTML, affiché en plein écran dans une WebView. L'appli s'ouvre
donc sans réseau, mais il en faut pour jouer : les extraits audio et les pochettes
viennent des plateformes musicales, les images des skins et du camping-car viennent du site
(gardées en mémoire après la première visite).

Le natif ajoute : les vibrations, l'écran de démarrage, l'icône, la couleur de la barre
d'état, « Enregistrer » et « Partager » pour la carte de score, la connexion Google / Apple
et l'affichage sur la télé.

## Tester sur iPhone avec Xcode

Il faut un Mac avec **Xcode 26 ou plus récent**, **Node.js 22 ou plus récent** et
**CocoaPods** (`brew install cocoapods`).

```bash
git clone https://github.com/Guigz78/Pompelup.git
cd Pompelup/mobile
npm run xcode        # installe tout, prépare le jeu, crée le projet iPhone et ouvre Xcode
```

Dans Xcode :

1. **Une seule fois** : clique sur **Pompelup** à gauche, puis *Signing & Capabilities*, et choisis ton
   équipe dans *Team* (un compte Apple gratuit suffit pour ton propre iPhone).
2. Branche l'iPhone et choisis-le en haut de la fenêtre (ou choisis un simulateur).
3. Appuie sur ▶︎ : l'appli complète s'installe et s'ouvre, puis elle marche sans le Mac.

La 1re fois, sur l'iPhone : *Réglages → Confidentialité et sécurité → Mode développeur*, puis
*Réglages → Général → VPN et gestion de l'appareil* → faire confiance au développeur.
Avec un compte Apple gratuit, l'appli expire au bout de 7 jours : il suffit de relancer ▶︎.

**Pour récupérer une nouvelle version du jeu** : `git pull`, puis `npm run xcode`, puis ▶︎.
L'équipe choisie dans Xcode est retrouvée toute seule.

Le dossier `ios/` est fabriqué par cette commande et effacé à chaque fois : on ne le modifie pas à
la main. Les réglages sont dans `app.json`, `app.config.js` et `plugins/`.

À chaque changement de l'appli, GitHub refait tout sur un Mac (workflow `ios-build`) : préparation,
compilation pour iPhone et pour le Simulateur, puis ouverture dans un vrai Simulateur. L'appli du
Simulateur et les captures d'écran sont à télécharger en bas de la page du workflow.

## Lancer en développement

```bash
cd mobile
npm install
npm run ios             # ou : npm run android (version de développement, avec son serveur)
```

`react-native-webview` contient du code natif : l'app ne tourne pas dans Expo Go,
il faut un build de développement (`npx expo run:ios`, ou `npx eas-cli@latest build --profile development`).

Chaque lancement régénère `assets/web/index.html` à partir du jeu web
(`npm run build:web`). Après une modification du jeu, relance simplement.

## Publier sur l'App Store

1. Compte Apple Developer (99 $/an) et compte Expo.
2. `npx eas-cli@latest login`
3. `npm run build:ios` — build signé dans le cloud (EAS gère certificats et profils).
4. `npm run submit:ios` — envoi vers App Store Connect / TestFlight.

Identifiant de l'app : `app.pompelup.game` (à changer dans `app.json` si besoin).

## Avant la mise en ligne

- **Licence musicale** : les extraits iTunes / Deezer ne sont pas autorisés en
  usage commercial. Il faut un catalogue sous licence avant publication.
- **Règle 4.2 d'Apple** : une app qui n'est qu'un site web peut être refusée.
  Pompelup embarque le jeu et ajoute vibrations, photos, partage et télé, ce qui aide ;
  ajouter les notifications de défi quotidien et Game Center renforcerait le dossier.
- **Paiement** : sur iPhone, Apple impose son propre paiement pour les skins et les jetons.
  Dans l'appli, tout s'achète donc en jetons ; les prix en euros n'existent que sur le site.

## Caster sur la télé (Google Cast + AirPlay)

Le bouton « Sur la télé » du multijoueur fonctionne comme Netflix :

- **Chromecast / Google TV** : liste des télés du réseau, la télé ouvre la vue géante de la salle.
- **Apple TV (AirPlay)** : « Recopie de l'écran » depuis le Centre de contrôle ; l'appli détecte
  l'écran AirPlay et y affiche la vue télé (le téléphone reste la manette).

### Activer Google Cast (une seule fois)

1. Créer un compte sur la [Google Cast SDK Developer Console](https://cast.google.com/publish) (5 $ une fois).
2. « Add new application » → **Custom Receiver**, URL : `https://pompelup.vercel.app/?tv&cast`.
3. Copier l'**Application ID** obtenu, puis :
   - dans `quiz.js`, mettre `const CAST_APP_ID = 'XXXXXXXX';` (bouton Cast du site dans Chrome) ;
   - dans `eas.json`, ajouter `"env": { "EXPO_PUBLIC_CAST_APP_ID": "XXXXXXXX" }` au profil de build.
4. Tant que l'appli n'est pas publiée dans la console, seuls les Chromecast enregistrés comme
   appareils de test la voient ; « Publish » la rend disponible pour tout le monde.
5. Refaire une version de l'appli (`npm run build:ios`) : Google Cast et l'écran externe
   sont des modules natifs, ils ne marchent pas dans Expo Go.
