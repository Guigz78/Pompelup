// « npm run xcode » : prépare le jeu, génère le projet iPhone et ouvre Xcode, en une seule commande.
// Vérifie d'abord ce qu'il faut sur le Mac et explique en clair ce qui manque.
import fs from 'fs';
import path from 'path';
import { execFileSync, spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NO_OPEN = process.argv.includes('--sans-ouvrir');   // vérification automatique
const say = t => console.log(`\n\x1b[1m${t}\x1b[0m`);
const stop = t => { console.error(`\n\x1b[31m✗ ${t}\x1b[0m\n`); process.exit(1); };
const out = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return ''; } };
const run = (cmd, args, env = {}) => { const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, ...env } }); if (r.status !== 0) stop(`L’étape « ${cmd} ${args.join(' ')} » a échoué. Copie-moi les dernières lignes ci-dessus.`); };

if (process.platform !== 'darwin') stop('Cette commande se lance sur un Mac, avec Xcode installé.');
if (+process.versions.node.split('.')[0] < 22) stop(`Node.js 22 ou plus récent est nécessaire (ici : ${process.versions.node}). Installe-le depuis https://nodejs.org`);
const xc = out('xcodebuild', ['-version']), major = +(xc.match(/Xcode (\d+)/) || [])[1];
if (!major) stop('Xcode n’est pas prêt. Ouvre-le une fois pour terminer son installation, puis lance :\n  sudo xcode-select -s /Applications/Xcode.app');
if (major < 26) stop(`Xcode 26 ou plus récent est nécessaire (ici : ${xc.split('\n')[0]}). Mets-le à jour depuis l’App Store.`);
if (!out('which', ['pod'])) console.log('CocoaPods n’est pas installé : l’étape suivante va essayer de le faire. Si elle échoue : brew install cocoapods');
if (out('pgrep', ['-x', 'Xcode'])) console.log('Xcode est ouvert : si le projet se comporte bizarrement après cette commande, ferme-le et rouvre-le.');

// L'équipe Apple déjà choisie dans Xcode est effacée quand on régénère le projet : on la remet toute seule
function team() {
  if (process.env.APPLE_TEAM_ID) return process.env.APPLE_TEAM_ID;
  try { const t = fs.readFileSync(path.join(ROOT, 'ios/Pompelup.xcodeproj/project.pbxproj'), 'utf8').match(/DEVELOPMENT_TEAM = "?([A-Z0-9]{10})"?;/); if (t) return t[1]; } catch {}
  const pem = out('security', ['find-certificate', '-c', 'Apple Development', '-p']); if (!pem) return '';
  try { return (execFileSync('openssl', ['x509', '-noout', '-subject'], { input: pem, encoding: 'utf8' }).match(/OU ?= ?([A-Z0-9]{10})/) || [])[1] || ''; } catch { return ''; }
}
const T = team();

say('1/4  Installation des modules');
run('npm', ['ci', '--no-audit', '--no-fund']);   // « ci » : ne modifie aucun fichier du dépôt, « git pull » reste toujours possible
say('2/4  Préparation du jeu');
run('node', ['scripts/build-web.mjs']);
say('3/4  Création du projet iPhone (quelques minutes la première fois)');
run('npx', ['expo', 'prebuild', '-p', 'ios', '--clean'], T ? { APPLE_TEAM_ID: T } : {});
if (NO_OPEN) process.exit(0);
say('4/4  Ouverture de Xcode');
run('open', ['ios/Pompelup.xcworkspace']);
console.log(`
Dans Xcode :
${T ? '  1. Choisis ton iPhone (ou un simulateur) en haut de la fenêtre.\n  2. Appuie sur ▶︎.' : '  1. Clique sur « Pompelup » à gauche, puis « Signing & Capabilities », et choisis ton équipe dans « Team ».\n  2. Choisis ton iPhone (ou un simulateur) en haut de la fenêtre.\n  3. Appuie sur ▶︎.'}
`);
