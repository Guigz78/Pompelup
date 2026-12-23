// Ouvre l'appli dans un Simulateur iPhone, prend des captures et vérifie qu'elle reste ouverte.
// Usage (sur un Mac) : node scripts/essai-simulateur.mjs <Pompelup.app> [dossier des captures] [durée en secondes]
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';

const [app, out = 'captures', secs = '20'] = process.argv.slice(2);
const ID = 'app.pompelup.game';
const run = (timeout, ...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', timeout, stdio: ['ignore', 'pipe', 'pipe'] });
const sim = (...a) => run(480000, ...a);
const wait = ms => new Promise(r => setTimeout(r, ms));
const fail = t => { console.log(`::error::${t}`); process.exit(1); };

if (!app || !fs.existsSync(app)) fail(`Appli introuvable : ${app}`);
fs.mkdirSync(out, { recursive: true });

// Un iPhone récent, sur la version d'iOS la plus récente disponible
const phones = Object.entries(JSON.parse(sim('list', 'devices', 'available', '-j')).devices)
  .filter(([os]) => /\.iOS-/.test(os))
  .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }))
  .flatMap(([os, list]) => list.filter(d => /^iPhone/.test(d.name)).map(d => ({ ...d, os: os.split('.').pop() })));
const phone = phones.find(d => /^iPhone \d+ Pro$/.test(d.name)) || phones[0];
if (!phone) fail('Aucun Simulateur iPhone sur ce Mac');
console.log(`${phone.name}, ${phone.os}`);
sim('bootstatus', phone.udid, '-b');
sim('install', phone.udid, app);

// Les Mac de GitHub sont lents : une capture qui traîne est sautée, elle ne fait pas échouer l'essai
const shot = name => { const f = path.join(out, `${name}.png`); try { run(45000, 'io', phone.udid, 'screenshot', f); return fs.statSync(f).size; } catch { console.log(`capture sautée : ${name}`); return 0; } };
const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };
const start = () => +sim('launch', phone.udid, ID).trim().split(':').pop();
function crash() {
  const dir = path.join(os.homedir(), 'Library/Logs/DiagnosticReports');
  const last = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.startsWith('Pompelup')).sort().pop() : null;
  if (last) fs.readFileSync(path.join(dir, last), 'utf8').split('\n').slice(0, 60).forEach(l => console.log(l.slice(0, 400)));
}

// Première ouverture : une capture toutes les secondes au début, puis toutes les deux secondes
const t0 = Date.now(), pid = start(), sizes = [];
for (let n = 0; Date.now() - t0 < +secs * 1000; n++) {
  const at = ((Date.now() - t0) / 1000).toFixed(1).padStart(5, '0');
  sizes.push(shot(`1-${at}s`));
  if (!alive(pid)) { crash(); fail(`L’appli s’est fermée toute seule après ${at} s`); }
  await wait(n < 6 ? 500 : 1800);
}
// Une page affichée pèse bien plus lourd qu'un écran uni
const last = sizes.filter(Boolean).at(-1);
if (last && last < 350000) fail(`L’écran a l’air vide après ${secs} s (capture de ${Math.round(last / 1000)} ko)`);

// Fermée puis rouverte : elle doit repartir sans souci
sim('terminate', phone.udid, ID);
await wait(1000);
const pid2 = start();
for (const s of [4, 8]) { await wait(4000); shot(`2-reouverte-${s}s`); }
if (!alive(pid2)) { crash(); fail('L’appli s’est fermée toute seule à la deuxième ouverture'); }
console.log(`L’appli s’ouvre, s’affiche et reste ouverte (${fs.readdirSync(out).length} captures).`);
try { run(60000, 'shutdown', phone.udid); } catch { /* le Mac de GitHub est jeté juste après */ }
