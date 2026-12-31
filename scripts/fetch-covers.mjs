// Récupère la vraie pochette (Deezer, puis iTunes) et l'extrait audio (iTunes, liens stables)
// de chaque chanson, et écrit covers.js + previews.js embarqués dans l'app :
// plus aucune recherche côté navigateur.
// Usage : node scripts/fetch-covers.mjs   (tourne dans la GitHub Action « covers »)
import fs from 'fs';
import vm from 'vm';

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('songs.js', 'utf8'), ctx);
const SONGS = ctx.window.SONGS;
const OUT = 'covers.js';
const prev = (() => { try { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(OUT, 'utf8'), c); return c.window.COVERS || {}; } catch (e) { return {}; } })();

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/\(.*?\)|\[.*?\]|\s-\s.*$/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Renvoie null si le service n'a pas répondu (blocage, panne) : ce n'est PAS « introuvable ».
let throttled = false;
async function getJSON(url, tries = 3) {
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Pompelup covers (github.com/Guigz78/Pompelup)' } });
      // iTunes répond 403/429 quand il limite le débit : on souffle une minute avant de réessayer
      if (r.status === 403 || r.status === 429) { throttled = true; await sleep(60000); continue; }
      if (r.status >= 500) { await sleep(2000 * (k + 1)); continue; }
      if (!r.ok) return null;
      const j = await r.json();
      if (j && j.error) { await sleep(5000 * (k + 1)); continue; }   // Deezer : quota dépassé
      throttled = false;
      return j;
    } catch (e) { await sleep(1000 * (k + 1)); }
  }
  return null;
}
// Correspondance stricte : même titre ET même artiste principal, jamais une reprise / karaoké
function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  let prev = Array.from({ length: a.length + 1 }, (_, j) => j);
  for (let i = 1; i <= b.length; i++) {
    const cur = [i];
    for (let j = 1; j <= a.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (b[i - 1] === a[j - 1] ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[a.length] / Math.max(a.length, b.length);
}
const BAD = /karaoke|tribute|cover|in the style|made famous|originally performed|instrumental|lullaby|8 bit|piano version|workout|re recorded|as made|sing along|backing track/;
const parts = a => norm(a).replace(/^the /, '').split(/ (?:feat|ft|featuring|and|x|et|with|vs) /).map(x => x.trim()).filter(Boolean);
function artistOk(cand, song) {
  const want = parts(song.artist)[0] || norm(song.artist), got = parts(cand), whole = ` ${norm(cand).replace(/^the /, '')} `;
  return got.includes(want) || similarity(got[0] || '', want) >= .88 || (want.length >= 4 && whole.includes(` ${want} `));
}
const ttl = s => norm(s).replace(/^the /, '');
// Même titre, ou variante officielle : « …, Pt. 2 », titre alternatif entre parenthèses
function titleOk(cand, song) {
  const a = ttl(cand), b = ttl(song.title);
  if (a === b || similarity(a, b) >= .85) return true;
  if (b.length >= 6 && a.startsWith(`${b} `) && a.length - b.length <= 8) return true;
  return [...String(cand).matchAll(/\(([^)]+)\)/g)].some(m => { const x = ttl(m[1]); return x === b || similarity(x, b) >= .9; });
}
function best(list, song, title, artist, extra = () => '') {
  const ok = list.filter(x => titleOk(title(x), song) && artistOk(artist(x), song) && !BAD.test(norm(`${title(x)} ${artist(x)} ${extra(x)}`)));
  const rank = x => (ttl(title(x)) === ttl(song.title) ? 2 : 0) + (/live|remix|edit|version|acoustic|demo|karaoke/i.test(`${title(x)} ${extra(x)}`) ? 0 : 1);
  return ok.sort((p, q) => rank(q) - rank(p))[0] || null;
}
// Films, jeux vidéo, dessins animés : on cherche les morceaux listés dans « q » ([titre, interprète, mot obligatoire]).
// « * » = interprète libre : le titre du morceau ou de l'album doit alors citer l'œuvre (ou le mot obligatoire).
const BAD_THEME = /karaoke|tribute|in the style|made famous|originally performed|8 bit|workout|sing along|backing track|ringtone|music box|for kids|lofi|lo fi|trap remix|sped up|slowed|nightcore|hardstyle|epic rework|reprise des|epic version|hits studio|chillhop|jazz version|metal version|meditation|\bsleep\b/;
const STOP = new Set(['les', 'des', 'une', 'the', 'and', 'dans', 'pour', 'avec', 'sur', 'qui', 'serie', 'tele', 'dessin', 'anime', 'film']);
function themeOk(track, artist, album, [want, who, must], song) {
  const text = ` ${norm2(track)} ${norm2(album)} `, a = ` ${norm2(track)} `, b = norm2(want);
  if (BAD_THEME.test(text + norm2(artist))) return 0;
  const exact = ttl(track) === ttl(want) || similarity(ttl(track), ttl(want)) >= .88;
  if (!exact && !a.includes(` ${b} `)) return 0;
  if (must && !text.includes(must)) return 0;
  if (who === '*') {
    const words = norm2(song.title).split(' ').filter(w => w.length > 2 && !STOP.has(w));
    const cites = words.length && words.filter(w => text.includes(w)).length >= Math.ceil(words.length * .6);
    if (!must && !cites && b.split(' ').length < 3) return 0;
  } else if (!artistOk(artist, { artist: who }) && !norm2(artist).includes(norm2(who))) return 0;
  return (exact ? 4 : 1) + (/live|remix|rework|hardstyle|edit|version|acoustic|demo|cover|piano|instrumental|reprise|\bmix\b/i.test(`${track} ${album}`) ? 0 : 2) + (/soundtrack|bande originale|motion picture|generique/i.test(norm2(album)) ? 1 : 0);
}
const norm2 = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const bestTheme = (list, song, q, track, artist, album) => list.map(x => [themeOk(track(x), artist(x), album(x), q, song), x]).filter(x => x[0]).sort((p, q2) => q2[0] - p[0])[0]?.[1] || null;
const themeTerm = (song, [want, who, must]) => who === '*' ? (norm2(want).includes(norm2(song.title)) ? want : `${want} ${must || song.title}`) : `${want} ${who}${must ? ` ${must}` : ''}`;
async function deezerTheme(song) {
  for (const q of song.q) {
    const d = await getJSON(`https://api.deezer.com/search?q=${encodeURIComponent(themeTerm(song, q).replace(/[^\p{L}\p{N} '&-]/gu, ' '))}&limit=25`);
    if (!d) return { error: true };
    const t = bestTheme((d.data || []).filter(x => x.preview), song, q, x => x.title, x => x.artist?.name || '', x => x.album?.title || '');
    if (t?.album?.md5_image) return t;
    await sleep(120);
  }
  return null;
}
// Renvoie le morceau Deezer vérifié, null si introuvable, { error: true } si Deezer n'a pas répondu
async function deezerMatch(song) {
  if (song.q) return deezerTheme(song);
  for (const q of [`artist:"${song.artist}" track:"${song.title}"`, `${song.title} ${song.artist}`]) {
    const d = await getJSON(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=15`);
    if (!d) return { error: true };
    const t = best(d.data || [], song, x => x.title, x => x.artist?.name || '', x => x.album?.title || '');
    if (t?.album?.md5_image) return t;
    await sleep(120);
  }
  return null;
}
const itCache = new Map();
// Essais : « titre artiste » en FR puis US, puis titre seul en FR (l'artiste reste toujours vérifié).
// Renvoie { track } (trouvé), { track: null } (vraiment introuvable) ou { error: true } (iTunes n'a pas répondu).
async function itunesTrack(song) {
  if (itCache.has(song.id)) return itCache.get(song.id);
  const clean = song.title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
  const queries = song.q ? song.q.map(q => ['fr', themeTerm(song, q), q]) : [['fr', `${clean} ${song.artist}`], ['us', `${clean} ${song.artist}`], ['fr', clean]];
  let t = null, failed = false;
  for (const [country, term, q] of queries) {
    const d = await getJSON(`https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=25&country=${country}`);
    await sleep(3500);   // ~17 requêtes/min, sous la limite d'iTunes
    if (!d) { failed = true; break; }
    const list = (d.results || []).filter(x => x.previewUrl);
    t = q ? bestTheme(list, song, q, x => x.trackName, x => x.artistName || '', x => x.collectionName || '') : best(list, song, x => x.trackName, x => x.artistName || '', x => x.collectionName || '');
    if (t) break;
  }
  const res = t ? { track: t } : failed ? { error: true } : { track: null };
  if (!res.error) itCache.set(song.id, res);
  return res;
}

// Méta : ce qui a été vérifié (artiste et titre trouvés) ; tout ce qui n'y est pas est re-vérifié
const MOUT = 'media-meta.json';
const meta = (() => { try { return JSON.parse(fs.readFileSync(MOUT, 'utf8')); } catch (e) { return { covers: {}, previews: {} }; } })();
const writeM = () => fs.writeFileSync(MOUT, JSON.stringify(meta, null, 0).replace(/},"/g, '},\n"'));

const out = { ...prev };
const todo = SONGS.filter(s => !meta.covers[s.id] || (!meta.covers[s.id].none && !('dz' in meta.covers[s.id])));
console.log(`${SONGS.length} chansons, ${todo.length} pochettes à vérifier`);
let found = 0, i = 0;
const coverMiss = new Set();
async function worker() {
  while (i < todo.length) {
    const s = todo[i++];
    const d = await deezerMatch(s);
    if (d?.error) { await sleep(300); continue; }   // pas de réponse : on retentera au prochain passage
    if (d) { out[s.id] = `d:${d.album.md5_image}`; meta.covers[s.id] = { a: d.artist?.name, t: d.title, src: 'deezer', dz: d.id, pv: !!d.preview, ...(s.q && { al: d.album?.title }) }; found++; }
    else coverMiss.add(s.id);
    await sleep(150);
  }
}
await Promise.all([worker(), worker(), worker()]);
const writeC = () => {
  const keys = SONGS.map(s => s.id).filter(id => out[id]);
  const body = keys.map(id => `${JSON.stringify(id)}:${JSON.stringify(out[id])}`).join(',\n');
  fs.writeFileSync(OUT, `/* Pompelup — vraies pochettes d'album (généré par scripts/fetch-covers.mjs, ne pas éditer) */\n/* « d:<md5> » = pochette Deezer, sinon URL iTunes. ${keys.length}/${SONGS.length} titres. */\nwindow.COVERS = {\n${body}\n};\n`);
};
writeC(); writeM();
console.log(`pochettes Deezer vérifiées : +${found}, ${coverMiss.size} à chercher sur iTunes`);

// ---------- Extraits audio (iTunes : ~20 requêtes/min, on reprend là où on s'est arrêté) ----------
const POUT = 'previews.js', PREFIX = 'https://audio-ssl.itunes.apple.com/itunes-assets/';
const pprev = (() => { try { const c = { window: {} }; vm.createContext(c); vm.runInContext(fs.readFileSync(POUT, 'utf8'), c); return c.window.PREVIEWS || {}; } catch (e) { return {}; } })();
const pout = { ...pprev };
// D'abord les titres jamais vérifiés, puis les pochettes manquantes
const ptodo = SONGS.filter(s => !meta.previews[s.id]);
console.log(`${ptodo.length} extraits à vérifier`);
const writeP = () => {
  const ks = SONGS.map(s => s.id).filter(id => pout[id]);
  fs.writeFileSync(POUT, `/* Pompelup — extraits audio iTunes (généré par scripts/fetch-covers.mjs, ne pas éditer) */\n/* Chemin relatif à ${PREFIX} sauf URL complète. ${ks.length}/${SONGS.length} titres. */\nwindow.PREVIEWS = {\n${ks.map(id => `${JSON.stringify(id)}:${JSON.stringify(pout[id])}`).join(',\n')}\n};\n`);
};
const deadline = Date.now() + 80 * 60 * 1000;
let pn = 0, removed = 0, k = 0, fails = 0;
for (const s of ptodo) {
  if (Date.now() > deadline) { console.log('temps écoulé : la suite au prochain passage'); break; }
  let r = await itunesTrack(s);
  if (r.error) { await sleep(120000); r = await itunesTrack(s); }
  if (r.error) {
    // iTunes ne répond plus : on ne touche à rien, la suite au prochain passage
    if (++fails >= 3) { console.log('iTunes bloque les requêtes : arrêt, la suite au prochain passage'); break; }
    continue;
  }
  fails = 0;
  const t = r.track;
  if (t?.previewUrl) {
    pout[s.id] = t.previewUrl.startsWith(PREFIX) ? t.previewUrl.slice(PREFIX.length) : t.previewUrl;
    meta.previews[s.id] = { a: t.artistName, t: t.trackName, ...(s.q && { al: t.collectionName }) };
    pn++;
    // Un thème garde la pochette du disque qu'on entend
    if (s.q && t.artworkUrl100) { out[s.id] = t.artworkUrl100.replace('100x100bb', '600x600bb'); coverMiss.delete(s.id); if (!meta.covers[s.id]?.dz) meta.covers[s.id] = { a: t.artistName, t: t.trackName, src: 'itunes' }; }
    if (coverMiss.has(s.id) && t.artworkUrl100) { out[s.id] = t.artworkUrl100.replace('100x100bb', '600x600bb'); meta.covers[s.id] = { a: t.artistName, t: t.trackName, src: 'itunes' }; coverMiss.delete(s.id); }
  } else if (meta.covers[s.id]?.dz && meta.covers[s.id].pv) {
    // iTunes ne l'a pas, Deezer oui : on garde l'identifiant du morceau vérifié, l'appli
    // demande un lien d'écoute frais au moment de jouer (les liens Deezer expirent)
    pout[s.id] = `dz:${meta.covers[s.id].dz}`;
    meta.previews[s.id] = { a: meta.covers[s.id].a, t: meta.covers[s.id].t, src: 'deezer' };
    pn++;
  } else {
    // Introuvable avec le bon artiste : on retire l'extrait douteux plutôt que de jouer une autre chanson
    if (pout[s.id]) removed++;
    delete pout[s.id];
    meta.previews[s.id] = { none: true };
    console.log('pas d’extrait vérifié :', s.id, s.title, '—', s.artist);
  }
  if (coverMiss.has(s.id)) { delete out[s.id]; meta.covers[s.id] = { none: true }; coverMiss.delete(s.id); }
  if (++k % 40 === 0) { writeP(); writeC(); writeM(); }
}
writeP(); writeC(); writeM();
console.log(`extraits vérifiés : +${pn}, retirés : ${removed} · total ${Object.keys(pout).length}/${SONGS.length}`);
