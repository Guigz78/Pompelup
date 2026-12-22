// Fabrique les images de tous les skins (assets/skins) à partir du moteur 3D du jeu.
// À relancer après un changement de blobs3d.js, mythics3d.js ou character.js :
//   node scripts/render-skins.cjs            (tous)      node scripts/render-skins.cjs id1,id2   (quelques-uns)
// Besoin de Playwright (npm i playwright). Les joueurs n'ont ainsi aucun calcul 3D à faire pour afficher la boutique.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/skins'), FILES = ['vendor/three.min.js', 'blobs3d.js', 'mythics3d.js', 'character.js'];
(async () => {
  const only = process.argv[2] ? process.argv[2].split(',') : null, W = 4;
  const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], b = await chromium.launch({ args: ARGS });
  const open = async (br = b) => { const p = await br.newPage(); await p.setContent('<body></body>'); await p.evaluate(() => { try { localStorage; } catch (e) {} }); for (const f of FILES) await p.addScriptTag({ path: path.join(ROOT, f) }); return p; };
  const p0 = await open(), all = await p0.evaluate(() => PompeChar.SKINS.map(s => s.id)); await p0.close();
  const ids = all.filter(i => !only || only.includes(i)); fs.mkdirSync(OUT, { recursive: true });
  await Promise.all(Array.from({ length: W }, async (_, w) => {
    const br = await chromium.launch({ args: ARGS }), p = await open(br), mine = ids.filter((_, i) => i % W === w);   // un navigateur par file : vrai travail en parallèle
    for (const id of mine) for (const [mood, x] of [['happy', ''], ['grin', 'g'], ['sad', 's']]) {
      const r = await p.evaluate(([id, mood]) => { const s = PompeChar.byId(id), o = { accs: s.acc || {}, mood }; return [Pompe3D.render(s, Object.assign({ quality: .88 }, o)).url, Pompe3D.render(s, Object.assign({ head: true, q: .7, quality: .86 }, o)).url]; }, [id, mood]);
      r.forEach((u, k) => { const n = (k ? 'h' : '') + x; fs.writeFileSync(path.join(OUT, `${id}${n ? '-' + n : ''}.webp`), Buffer.from(u.split(',')[1], 'base64')); });
    }
    await br.close();
  }));
  await b.close();
  // version : change dès que le moteur ou un skin change (les navigateurs rechargent alors les images)
  const v = crypto.createHash('sha1').update(FILES.slice(1).map(f => fs.readFileSync(path.join(ROOT, f))).join('')).digest('hex').slice(0, 8);
  const have = all.filter(i => ['', '-g', '-s', '-h', '-hg', '-hs'].every(x => fs.existsSync(path.join(OUT, `${i}${x}.webp`))));
  fs.writeFileSync(path.join(ROOT, 'skins.js'), `// Généré par scripts/render-skins.cjs : images des skins déjà prêtes\nwindow.PompeSkins = { v: '${v}', dir: 'assets/skins/', ids: ${JSON.stringify(have)} };\n`);
  const kb = fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
  console.log(`${ids.length} skins rendus, ${have.length} au total, ${Math.round(kb)} Ko, version ${v}`);
})();
