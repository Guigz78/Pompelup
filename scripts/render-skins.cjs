// Fabrique les images de tous les skins (assets/skins) à partir du moteur 3D du jeu.
// À relancer après un changement de sculpt.js, people3d.js, creatures3d.js, stage3d.js ou character.js :
//   node scripts/render-skins.cjs            (tous)      node scripts/render-skins.cjs id1,id2   (quelques-uns)
// Besoin de Playwright (npm i playwright). Les joueurs n'ont ainsi aucun calcul 3D à faire pour afficher la boutique.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/skins'), FILES = ['vendor/three.min.js', 'sculpt.js', 'people3d.js', 'costumes3d.js', 'creatures3d.js', 'stage3d.js', 'character.js'];
(async () => {
  const only = process.argv[2] ? process.argv[2].split(',') : null, W = 4;
  const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], b = await chromium.launch({ args: ARGS });
  const open = async (br = b) => { const p = await br.newPage(); await p.setContent('<body></body>'); await p.evaluate(() => { try { localStorage; } catch (e) {} }); for (const f of FILES) await p.addScriptTag({ path: path.join(ROOT, f) }); return p; };
  const p0 = await open(), all = await p0.evaluate(() => PompeChar.SKINS.map(s => s.id)); await p0.close();
  const ids = all.filter(i => !only || only.includes(i)); fs.mkdirSync(OUT, { recursive: true });
  await Promise.all(Array.from({ length: W }, async (_, w) => {
    const br = await chromium.launch({ args: ARGS }), p = await open(br), mine = ids.filter((_, i) => i % W === w);   // un navigateur par file : vrai travail en parallèle
    for (const id of mine) {
      const list = [['happy', ''], ['grin', 'g'], ['sad', 's']].flatMap(([mood, x]) => [[x, { mood, q: 1.6, quality: .9 }], ['h' + x, { mood, head: true, q: .8, quality: .88 }]]);
      const r = await p.evaluate(([id, list]) => { const s = PompeChar.byId(id); return Pompe3D.shoot(s, list, { accs: s.acc || {}, ss: 2, rays: 96 }); }, [id, list.map(l => l[1])]);
      r.forEach((u, k) => fs.writeFileSync(path.join(OUT, `${id}${list[k][0] ? '-' + list[k][0] : ''}.webp`), Buffer.from(u.split(',')[1], 'base64')));
    }
    // accessoires, sur un mannequin
    const accs = (await p.evaluate(() => PompeChar.ACCESSORIES.map(a => a.id))).filter((_, i) => !only && i % W === w);
    for (const id of accs) { const u = await p.evaluate(id => { const a = PompeChar.accById(id), s = Object.assign({}, PompeChar.SKINS[0], { acc: {}, freckles: false, headFrame: a.slot === 'neck' ? { w: 2.05, y: 1.72 } : undefined }); return Pompe3D.shoot(s, [{ head: true, q: .8, quality: .88 }], { accs: { [a.slot]: a }, ss: 2, rays: 80 })[0]; }, id); fs.writeFileSync(path.join(OUT, `acc-${id}.webp`), Buffer.from(u.split(',')[1], 'base64')); }
    await br.close();
  }));
  const pa = await open(), accs = (await pa.evaluate(() => PompeChar.ACCESSORIES.map(a => a.id))).filter(i => fs.existsSync(path.join(OUT, `acc-${i}.webp`)));
  await b.close();
  // version : change dès que le moteur ou un skin change (les navigateurs rechargent alors les images)
  const v = crypto.createHash('sha1').update(FILES.slice(1).map(f => fs.readFileSync(path.join(ROOT, f))).join('')).digest('hex').slice(0, 8);
  const have = all.filter(i => ['', '-g', '-s', '-h', '-hg', '-hs'].every(x => fs.existsSync(path.join(OUT, `${i}${x}.webp`))));
  fs.writeFileSync(path.join(ROOT, 'skins.js'), `// Généré par scripts/render-skins.cjs : images des skins déjà prêtes\nwindow.PompeSkins = { v: '${v}', dir: 'assets/skins/', ids: ${JSON.stringify(have)}, acc: ${JSON.stringify(accs)} };\n`);
  const kb = fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
  console.log(`${ids.length} skins rendus, ${have.length} au total, ${Math.round(kb)} Ko, version ${v}`);
})();
