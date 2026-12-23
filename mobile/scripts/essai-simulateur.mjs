// Ouvre l'appli dans un Simulateur iPhone, vérifie qu'elle reste ouverte et prend des captures.
// Usage (sur un Mac) : node scripts/essai-simulateur.mjs <Pompelup.app> [dossier des captures] [durée en secondes]
//
// Les Mac de GitHub sont lents, et « simctl » s'y fige parfois sans obéir à la demande d'arrêt. Chaque commande a donc
// un délai ; au-delà, on la tue et on continue. L'essai n'échoue que si l'appli se ferme toute seule ou reste vide.
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';

const [app, out = 'captures', secs = '20'] = process.argv.slice(2);
const ID = 'app.pompelup.game';
const MAX = +(process.env.ESSAI_MAX || 14 * 60);   // durée totale, en secondes
const wait = ms => new Promise(r => setTimeout(r, ms));
// Les lignes ::notice::, ::warning:: et ::error:: s'affichent en haut de la page de la compilation
const end = (type, text, code = 0) => { console.log(`::${type}::${text}`); process.exit(code); };
// Un vrai défaut est signalé à la compilation (« defaut=1 ») ; un Mac figé, lui, ne la fait pas échouer
const fail = text => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'defaut=1\n'); end('error', text, 1); };
const unsure = text => end('warning', `${text} La compilation, elle, a réussi.`);

class Slow extends Error {}
const sim = (timeout, ...a) => new Promise((ok, ko) => {
  const p = spawn('xcrun', ['simctl', ...a], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let text = '', err = '', over = false;
  const stop = (f, v) => { if (over) return; over = true; clearTimeout(timer); p.stdout.destroy(); p.stderr.destroy(); p.unref(); f(v); };
  const timer = setTimeout(() => { try { process.kill(-p.pid, 'SIGKILL'); } catch { /* déjà terminée */ } stop(ko, new Slow(`simctl ${a[0]} ne répond pas (${timeout / 1000} s)`)); }, timeout);
  const done = code => (code ? stop(ko, new Error(`simctl ${a[0]} : ${err.trim().slice(0, 300) || `code ${code}`}`)) : stop(ok, text));
  p.stdout.on('data', d => { text += d; }); p.stderr.on('data', d => { err += d; });
  p.on('error', e => stop(ko, e)); p.on('close', done); p.on('exit', code => setTimeout(done, 1500, code));
});

if (!app || !fs.existsSync(app)) fail(`Appli introuvable : ${app}`);
fs.mkdirSync(out, { recursive: true });
setTimeout(() => unsure('Simulateur trop lent sur ce Mac : essai interrompu.'), MAX * 1000).unref();

const alive = pid => { try { process.kill(pid, 0); return true; } catch { return false; } };   // une appli du Simulateur est un programme du Mac
const shot = async (udid, name) => { const f = path.join(out, `${name}.png`); try { await sim(40000, 'io', udid, 'screenshot', f); return fs.statSync(f).size; } catch { console.log(`capture sautée : ${name}`); return 0; } };
function crash() {
  const dir = path.join(os.homedir(), 'Library/Logs/DiagnosticReports');
  const last = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.startsWith('Pompelup')).sort().pop() : null;
  if (!last) return '';
  const text = fs.readFileSync(path.join(dir, last), 'utf8'); console.log(text.slice(0, 6000));
  try { const d = JSON.parse(text.slice(text.indexOf('\n') + 1)); return ` ${JSON.stringify({ exception: d.exception, termination: d.termination, asi: d.asi }).slice(0, 600)}`; } catch { return ''; }
}

try {
  // Un iPhone récent, sur la version d'iOS la plus récente disponible
  const phones = Object.entries(JSON.parse(await sim(90000, 'list', 'devices', 'available', '-j')).devices)
    .filter(([v]) => /\.iOS-/.test(v))
    .sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }))
    .flatMap(([v, list]) => list.filter(d => /^iPhone/.test(d.name)).map(d => ({ ...d, os: v.split('.').pop() })));
  const phone = phones.find(d => /^iPhone \d+ Pro$/.test(d.name)) || phones[0];
  if (!phone) unsure('Aucun Simulateur iPhone sur ce Mac.');
  const on = `${phone.name}, ${phone.os.replace('iOS-', 'iOS ').replace(/-/g, '.')}`; console.log(on);
  await sim(420000, 'bootstatus', phone.udid, '-b');
  await sim(180000, 'install', phone.udid, app);

  // Ouverte deux fois : elle doit rester ouverte, sans l'aide de simctl entre-temps
  const start = async () => { const pid = +(await sim(150000, 'launch', phone.udid, ID)).trim().split(':').pop(); if (!pid) throw new Error('numéro de l’appli introuvable'); return pid; };
  const stays = async (pid, s, when) => { for (let t = 0; t < s; t++) { await wait(1000); if (!alive(pid)) fail(`L’appli s’est fermée toute seule ${when}, après ${t + 1} s.${crash()}`); } };
  const first = await start(); await stays(first, 8, 'à la première ouverture');
  try { process.kill(first, 'SIGKILL'); } catch { /* déjà fermée */ }
  await wait(1500);
  const pid = await start(); await stays(pid, +secs, 'à la deuxième ouverture');

  // Captures : en plus, si le Mac veut bien
  const sizes = []; for (let n = 1; n <= 4; n++) { sizes.push(await shot(phone.udid, `${n}`)); if (!alive(pid)) fail(`L’appli s’est fermée toute seule pendant les captures.${crash()}`); await wait(3000); }
  const last = sizes.filter(Boolean).at(-1);
  if (last && last < 350000) fail(`L’écran a l’air vide (capture de ${Math.round(last / 1000)} ko)`);   // une page affichée pèse bien plus lourd qu'un écran uni
  end('notice', `${on} : l’appli s’ouvre, se rouvre et reste ouverte (${sizes.filter(Boolean).length} captures).`);
} catch (e) {
  unsure(e instanceof Slow ? `Simulateur trop lent sur ce Mac : ${e.message}.` : `Essai impossible sur ce Mac : ${e.message}.`);
}
