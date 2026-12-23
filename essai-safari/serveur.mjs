// Branche d'essai : le jeu ouvert dans le vrai Safari (celui du Mac, et celui d'un iPhone simulé).
// La page dessine tous les personnages et renvoie ici les images et le diagnostic. node serveur.mjs mac|ios|local
import http from 'http'; import zlib from 'zlib'; import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath } from 'url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..'), OUT = path.join(HERE, 'sortie'), PORT = 8123, QUOI = process.argv[2] || 'mac', local = QUOI === 'local';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.webmanifest': 'application/json' };
const T0 = Date.now(), fini = new Set(), note = (ou, t) => { const l = `${((Date.now() - T0) / 1000).toFixed(1)} s · ${t}`; console.log(`[${ou}] ${l}`); fs.mkdirSync(path.join(OUT, ou), { recursive: true }); fs.appendFileSync(path.join(OUT, ou, 'notes.txt'), l + '\n'); };
http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), ou = (u.searchParams.get('ou') || 'inconnu').replace(/\W/g, '');
  if (q.method === 'POST') { const b = []; q.on('data', d => b.push(d)); q.on('end', () => { const t = Buffer.concat(b).toString(); r.end('ok');
    if (u.pathname === '/note') note(ou, t.slice(0, 3000)); if (u.pathname === '/fin') { note(ou, 'FINI'); fini.add(ou); }
    if (u.pathname === '/brut') { fs.mkdirSync(path.join(OUT, ou), { recursive: true }); fs.writeFileSync(path.join(OUT, ou, `${u.searchParams.get('n').replace(/[^\w-]/g, '')}.${+u.searchParams.get('w')}x${+u.searchParams.get('h')}.rgba.gz`), zlib.gzipSync(Buffer.concat(b))); }
    if (u.pathname === '/image') { const m = t.match(/^data:image\/(\w+);base64,(.*)$/s), n = u.searchParams.get('n').replace(/[^\w-]/g, ''); if (m) { fs.mkdirSync(path.join(OUT, ou), { recursive: true }); fs.writeFileSync(path.join(OUT, ou, `${n}.${m[1]}`), Buffer.from(m[2], 'base64')); } else note(ou, `image illisible ${n} ${t.slice(0, 60)}`); } }); return; }
  let f = path.join(ROOT, decodeURIComponent(u.pathname)); if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  r.setHeader('content-type', MIME[path.extname(f)] || 'application/octet-stream'); if (!f.endsWith('index.html')) return fs.createReadStream(f).pipe(r);
  const p = fs.readFileSync(path.join(HERE, 'pilote.js'), 'utf8'), [avant, apres] = p.split('/* APRÈS THREE */'); let h = fs.readFileSync(f, 'utf8'); h = h.replace('<head>', () => `<head><script>${avant}</script>`).replace(/<script[^>]*src="vendor\/three\.min\.js[^>]*><\/script>/, m => `${m}<script>${apres}</script>`); r.end(h);
}).listen(PORT);
const lien = ou => `http://localhost:${PORT}/?debug&noauto&live3d&ou=${ou}${process.env.IDS ? `&ids=${process.env.IDS}` : ''}`;
const cmd = (ms, c, ...a) => new Promise(ok => { const p = spawn(c, a, { detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); let t = '', fin = false; const end = v => { if (!fin) { fin = true; clearTimeout(k); p.stdout.destroy(); p.stderr.destroy(); p.unref(); ok(v); } }, k = setTimeout(() => { try { process.kill(-p.pid, 'SIGKILL'); } catch {} end({ lent: true, t }); }, ms); p.stdout.on('data', d => { t += d; }); p.stderr.on('data', d => { t += d; }); p.on('error', e => end({ code: 1, t: e.message })); p.on('close', code => end({ code, t })); });
const attendre = async (ou, s) => { for (let k = 0; k < s && !fini.has(ou); k++) await new Promise(r => setTimeout(r, 1000)); return fini.has(ou); };
if (local) { console.log(lien('local')); await attendre('local', 100); process.exit(fini.has('local') ? 0 : 1); }
// Safari du Mac
if (QUOI.startsWith('mac')) {
  note(QUOI, (await cmd(20000, 'sw_vers')).t.replace(/\s+/g, ' ')); const o = await cmd(40000, 'open', '-a', 'Safari', lien(QUOI)); note(QUOI, `ouverture ${JSON.stringify(o)}`);
  await attendre(QUOI, 330);
}
// Safari d'un iPhone simulé
if (QUOI === 'ios') {
  const l = JSON.parse((await cmd(90000, 'xcrun', 'simctl', 'list', 'devices', 'available', '-j')).t || '{"devices":{}}').devices, tel = Object.entries(l).filter(([v]) => /\.iOS-/.test(v)).sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true })).flatMap(([v, d]) => d.filter(x => /^iPhone \d+ Pro$/.test(x.name)).map(x => ({ ...x, v })))[0];
  if (!tel) { note('ios', 'aucun iPhone simulé'); process.exit(0); } note('ios', `${tel.name} ${tel.v}`);
  const b = await cmd(300000, 'xcrun', 'simctl', 'bootstatus', tel.udid, '-b'); note('ios', `démarré ${b.lent ? 'TROP LENT' : b.code}`);
  await new Promise(r => setTimeout(r, 8000));
  for (let k = 0; k < 2; k++) { const e = await cmd(60000, 'xcrun', 'simctl', 'openurl', tel.udid, lien('ios')); note('ios', `adresse ouverte ${e.lent ? 'TROP LENT' : e.code} ${e.t.slice(0, 200)}`); if (!e.lent && !e.code) break; }
  await attendre('ios', 240);
}
console.log('terminés :', [...fini].join(', ') || 'aucun'); process.exit(0);
