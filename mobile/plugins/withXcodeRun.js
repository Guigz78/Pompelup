// Dans Xcode, le bouton ▶︎ doit donner l'appli complète, jeu inclus.
// Par défaut il lance la version « Debug », qui attend un serveur de développement (écran rouge
// « No script URL provided » sans lui). On règle donc ▶︎ sur « Release » ; « npm run ios » reste en Debug.
const { withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

module.exports = config =>
  withDangerousMod(config, ['ios', cfg => {
    const root = cfg.modRequest.platformProjectRoot;
    const project = fs.readdirSync(root).find(f => f.endsWith('.xcodeproj'));
    const dir = project && path.join(root, project, 'xcshareddata', 'xcschemes');
    if (!dir || !fs.existsSync(dir)) throw new Error('withXcodeRun : schéma Xcode introuvable');
    for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.xcscheme'))) {
      const file = path.join(dir, f), xml = fs.readFileSync(file, 'utf8');
      const out = xml.replace(/(<LaunchAction\s[^>]*?buildConfiguration = ")Debug(")/, '$1Release$2');
      if (!/<LaunchAction\s[^>]*?buildConfiguration = "Release"/.test(out)) throw new Error('withXcodeRun : LaunchAction introuvable');
      fs.writeFileSync(file, out);
    }
    return cfg;
  }]);
