// Vérifie depuis GitHub (accès internet) que chaque extrait et chaque pochette du catalogue répond vraiment.
// Écrit media-check.json : le bilan, la liste de ce qui ne répond pas, et ce que les hébergeurs autorisent (CORS, durée des liens).
import fs from 'fs';
import vm from 'vm';
const load = (f, k) => { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(f, 'utf8'), c); return c.window[k] || {}; };
const P = load('previews.js', 'PREVIEWS'), C = load('covers.js', 'COVERS'), S = new Map(load('songs.js', 'SONGS').map(s => [s.id, s]));
const pUrl = p => /^https?:/.test(p) ? p : `https://audio-ssl.itunes.apple.com/itunes-assets/${p}`;
const cUrl = c => c.startsWith('d:') ? `https://e-cdns-images.dzcdn.net/images/cover/${c.slice(2)}/500x500-000000-80-0-0.jpg` : c;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const cors = {}, tailles = [], durees = [];
async function probe(url, audio) {
  for (let k = 0; ; k++) {
    try {
      const r = await fetch(url, { headers: { Range: 'bytes=0-2047', Origin: 'https://pompelup.vercel.app' }, signal: AbortSignal.timeout(15000) });
      const buf = Buffer.from(await r.arrayBuffer()), type = r.headers.get('content-type') || '', host = new URL(url).host, total = +(r.headers.get('content-range') || '').split('/')[1] || +r.headers.get('content-length') || 0;
      if (r.ok && audio) { const a = r.headers.get('access-control-allow-origin') || 'aucun'; (cors[host] ||= {})[a] = (cors[host][a] || 0) + 1; tailles.push(total); }
      if ((r.status === 429 || r.status >= 500) && k < 2) { await sleep(3000 * (k + 1)); continue; }
      // un extrait fait plusieurs centaines de Ko ; en dessous, il est coupé ou vide
      return { ok: r.ok && (audio ? /audio|octet|mp4|mpeg/.test(type) && total > 120000 : /image/.test(type)), status: r.status, type, total };
    } catch (e) { if (k < 2) { await sleep(2000 * (k + 1)); continue; } return { ok: false, status: 0, error: String(e).slice(0, 120) }; }
  }
}
async function tous(ids, n, f) { const ko = {}; let i = 0, ok = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < ids.length) { const id = ids[i++], r = await f(id); if (r.ok) ok++; else ko[id] = { titre: `${S.get(id)?.title} · ${S.get(id)?.artist}`, ...r, ok: undefined }; } })); return { bilan: `${ok}/${ids.length}`, ko }; }
const itunes = Object.keys(P).filter(id => !P[id].startsWith('dz:')), dz = Object.keys(P).filter(id => P[id].startsWith('dz:'));
const A = await tous(itunes, 12, id => probe(pUrl(P[id]), true));
// Extraits Deezer : le morceau doit fournir un lien d'écoute, valable un certain temps
const D = await tous(dz, 3, async id => {
  const r = await fetch(`https://api.deezer.com/track/${P[id].slice(3)}`).then(x => x.json()).catch(() => null); await sleep(150);
  if (!r?.preview) return { ok: false, status: 0, error: r?.error ? JSON.stringify(r.error) : 'Deezer ne donne pas d’extrait' };
  const exp = +(/exp=(\d+)/.exec(r.preview) || [])[1]; if (exp) durees.push(Math.round(exp - Date.now() / 1000));
  return probe(r.preview, true);
});
const I = await tous(Object.keys(C), 12, id => probe(cUrl(C[id]), false));
tailles.sort((a, b) => a - b);
const out = {
  checkedAt: new Date().toISOString(),
  summary: { itunes: A.bilan, deezer: D.bilan, pochettes: I.bilan },
  cors, tailleAudio: { min: tailles[0], mediane: tailles[tailles.length >> 1], max: tailles.at(-1) }, lienDeezerSecondes: durees.length ? [Math.min(...durees), Math.max(...durees)] : null,
  extraitsMuets: { ...A.ko, ...D.ko }, pochettesMuettes: I.ko,
};
fs.writeFileSync('media-check.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify(out.summary), JSON.stringify(cors), out.lienDeezerSecondes);
