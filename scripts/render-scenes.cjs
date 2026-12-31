// Fabrique les décors « camping-car » (assets/scenes) à partir de scripts/scenes3d.js.
//   node scripts/render-scenes.cjs              tout
//   node scripts/render-scenes.cjs camp bus     seulement ces familles (camp, hiver, gare, bus, salon, pays, route)
//   node scripts/render-scenes.cjs bus:requin   un seul élément
// Besoin de Playwright. Lumière calculée en moyennant beaucoup de rendus : compter quelques minutes.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/scenes');
const args = process.argv.slice(2), want = (fam, id) => !args.length || args.includes(fam) || args.includes(`${fam}:${id}`);
const BUS = ['classic', 'sunset', 'requin', 'retro', 'club', 'aurora', 'flammes', 'safari', 'burger', 'galaxie', 'or', 'noel'], LAND = ['foret', 'canyon', 'neige', 'plage', 'ville', 'lune'];
const jobs = [];
// Accueil : vallée (fond), premier plan (avant) et chaque camping-car à part, pour montrer celui du joueur
['jour', 'soir', 'nuit'].forEach(m => {
  [['camp', false], ['hiver', true]].forEach(([fam, hiver]) => want(fam, m) && ['fond', 'avant'].forEach(couche => jobs.push([`${fam}-${m}-${couche}.webp`, 'camp', { mode: m, couche, hiver, N: +process.env.N || 30 }])));
  BUS.forEach(b => (want('gare', m) || (args.includes(`gare:${b}`))) && jobs.push([`gare-${m}-${b}.webp`, 'camp', { mode: m, couche: 'bus', paint: b, N: +process.env.N || 26 }]));
});
BUS.forEach(b => want('bus', b) && jobs.push([`bus-${b}.webp`, 'bus', { paint: b, N: 30 }], [`roue-${b}.webp`, 'roue', { paint: b, N: 24 }]));
// Le salon du multijoueur, vu de l'intérieur : téléphone et télé. Un seul rendu donne plusieurs images (fond, rangées, porte)
BUS.forEach(b => want('salon', b) && [['tel', 3, 20], ['tele', 1, 18]].forEach(([vue, scale, N]) => jobs.push([`salon-${vue}-${b}-%.webp`, 'salon', { vue, paint: b, scale, N: +process.env.N || N }])));
LAND.forEach(l => want('pays', l) && jobs.push([`${l}-pres.webp`, 'pres', { decor: l, N: 24 }], [`${l}-loin.webp`, 'loin', { decor: l, N: 20 }]));
if (want('route', '')) jobs.push(['route.webp', 'route', { N: 24 }]);
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // petit serveur local : la police du panneau en bois doit venir de la même origine
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.setHeader('content-type', 'text/html'); r.end('<body></body>'); return; } fs.createReadStream(f).pipe(r); }).listen(0);
  const base = `http://localhost:${srv.address().port}/`;
  let i = 0, kb = 0; const t0 = Date.now();
  await Promise.all(Array.from({ length: Math.min(3, jobs.length) }, async () => {
    const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();   // un navigateur par file : les rendus avancent vraiment en parallèle
    p.on('pageerror', e => console.log('ERREUR', e.message.slice(0, 300)));
    await p.goto(base + 'page'); await p.setContent('<style>@font-face{font-family:"Sansita Swashed";font-weight:900;src:url(/fonts/sansita.woff2)}</style><body><span style="font:900 20px Sansita Swashed">a</span></body>');
    for (const f of ['vendor/three.min.js', 'scripts/decor-kit/blobs3d.js', 'scripts/decor-kit/mythics3d.js', 'scripts/scenes3d.js', 'lobby.js', 'scripts/salon3d.js']) await p.addScriptTag({ path: path.join(ROOT, f) });
    await p.evaluate(() => document.fonts.load('900 88px "Sansita Swashed"'));
    for (;;) { const j = jobs[i++]; if (!j) break; const u = await p.evaluate(([n, o]) => Scenes.SHOTS[n](o), [j[1], j[2]]); for (const [k, w] of Object.entries(typeof u === 'string' ? { '': u } : u)) { const buf = Buffer.from(w.split(',')[1], 'base64'), nom = j[0].replace('%', k); fs.writeFileSync(path.join(OUT, nom), buf); kb += buf.length / 1024; console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s  ${nom}  ${Math.round(buf.length / 1024)} Ko`); } }
    await b.close();
  }));
  srv.close(); console.log(`Terminé : ${jobs.length} images, ${Math.round(kb)} Ko`);
})();
