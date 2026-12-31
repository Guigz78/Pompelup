// Fabrique les images de tous les skins (assets/skins) à partir du moteur 3D du jeu.
// À relancer après un changement de sculpt.js, people3d.js, creatures3d.js, stage3d.js ou character.js :
//   node scripts/render-skins.cjs            (tous)      node scripts/render-skins.cjs id1,id2   (quelques-uns)      … --poses, --cab, --danse, --bord   (une seule famille)
// Besoin de Playwright (npm i playwright). Les joueurs n'ont ainsi aucun calcul 3D à faire pour afficher la boutique.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..'), OUT = path.join(ROOT, 'assets/skins'), FILES = ['vendor/three.min.js', 'sculpt.js', 'people3d.js', 'costumes3d.js', 'creatures3d.js', 'stage3d.js', 'character.js'];
(async () => {
  const args = process.argv.slice(2), part = (args.find(a => a.startsWith('--')) || '').slice(2), sel = args.find(a => !a.startsWith('--')), only = sel ? sel.split(',') : null, W = 4, doit = k => !part || part === k;   // --poses, --cab : une seule famille d'images
  const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], b = await chromium.launch({ args: ARGS });
  const open = async (br = b) => { const p = await br.newPage(); await p.setContent('<body></body>'); await p.evaluate(() => { try { localStorage; } catch (e) {} }); for (const f of FILES) await p.addScriptTag({ path: path.join(ROOT, f) }); return p; };
  const p0 = await open(), all = await p0.evaluate(() => PompeChar.SKINS.map(s => s.id)); await p0.close();
  const ids = all.filter(i => !only || only.includes(i)); fs.mkdirSync(OUT, { recursive: true });
  await Promise.all(Array.from({ length: W }, async (_, w) => {
    const br = await chromium.launch({ args: ARGS }), p = await open(br), mine = ids.filter((_, i) => i % W === w);   // un navigateur par file : vrai travail en parallèle
    for (const id of mine) {
      if (doit('poses')) {
        const list = [['happy', ''], ['grin', 'g'], ['sad', 's']].flatMap(([mood, x]) => [[x, { mood, q: 1.6, quality: .9 }], ['h' + x, { mood, head: true, q: .8, quality: .88 }]]);
        const r = await p.evaluate(([id, list]) => { const s = PompeChar.byId(id); return Pompe3D.shoot(s, list, { accs: s.acc || {}, ss: 2, rays: 96 }); }, [id, list.map(l => l[1])]);
        r.forEach((u, k) => fs.writeFileSync(path.join(OUT, `${id}${list[k][0] ? '-' + list[k][0] : ''}.webp`), Buffer.from(u.split(',')[1], 'base64')));
      }
      // au volant : content, ravi (il nous regarde), triste, le doigt sur la radio
      if (doit('cab')) { const C = [['c', {}], ['cg', { mood: 'grin', look: 1 }], ['cs', { mood: 'sad' }], ['cp', { press: 1 }]], q = await p.evaluate(([id, l]) => { const s = PompeChar.byId(id); return Pompe3D.shootCab(s, l, { accs: s.acc || {}, ss: 2, rays: 72, w: 440, quality: .84 }); }, [id, C.map(l => l[1])]);
      q.forEach((u, k) => fs.writeFileSync(path.join(OUT, `${id}-${C[k][0]}.webp`), Buffer.from(u.split(',')[1], 'base64'))); }
    }
    // assis à bord, dans le salon du multijoueur : content, puis prêt (le pouce levé)
    if (doit('bord')) for (const id of mine) (await p.evaluate(id => { const s = PompeChar.byId(id); return Pompe3D.shootSeat(s, ['happy', 'grin'], { accs: s.acc || {}, ss: 2, rays: 80, quality: .84 }); }, id)).forEach((u, k) => fs.writeFileSync(path.join(OUT, `${id}-${['a', 'ag'][k]}.webp`), Buffer.from(u.split(',')[1], 'base64')));
    // planche de danse, et l'auto-stoppeur au bord de la route (deux images qui alternent)
    if (doit('danse')) for (const id of mine) {
      const [d, t] = await p.evaluate(id => { const s = PompeChar.byId(id), l = { mood: 'grin', dance: 'stop', turn: -.34, q: 1.05, quality: .84 }; return [Pompe3D.danceSheet(s, { quality: .8, rays: 64 }), Pompe3D.shoot(s, [Object.assign({ beat: 0 }, l), Object.assign({ beat: .5 }, l)], { accs: s.acc || {}, ss: 2, rays: 72, free: true, hands: ['thumb', 'relax'] })]; }, id);
      [['d', d], ['t', t[0]], ['u', t[1]]].forEach(([k, u]) => fs.writeFileSync(path.join(OUT, `${id}-${k}.webp`), Buffer.from(u.split(',')[1], 'base64')));
    }
    // accessoires, sur un mannequin
    const accs = (await p.evaluate(() => PompeChar.ACCESSORIES.map(a => a.id))).filter((_, i) => !only && doit('poses') && i % W === w);
    for (const id of accs) { const u = await p.evaluate(id => { const a = PompeChar.accById(id), s = Object.assign({}, PompeChar.SKINS[0], { acc: {}, freckles: false, headFrame: a.slot === 'neck' ? { w: 2.05, y: 1.72 } : undefined }); return Pompe3D.shoot(s, [{ head: true, q: .8, quality: .88 }], { accs: { [a.slot]: a }, ss: 2, rays: 80 })[0]; }, id); fs.writeFileSync(path.join(OUT, `acc-${id}.webp`), Buffer.from(u.split(',')[1], 'base64')); }
    await br.close();
  }));
  const pa = await open(); if (doit('cab')) fs.writeFileSync(path.join(OUT, 'cab.webp'), Buffer.from((await pa.evaluate(() => Pompe3D.emptyCab({ ss: 2, rays: 72, w: 440, quality: .84 }))).split(',')[1], 'base64'));   // cabine vide (boutique)
  const accs = (await pa.evaluate(() => PompeChar.ACCESSORIES.map(a => a.id))).filter(i => fs.existsSync(path.join(OUT, `acc-${i}.webp`)));
  await b.close();
  // version : change dès que le moteur ou un skin change (les navigateurs rechargent alors les images)
  const v = crypto.createHash('sha1').update(FILES.slice(1).map(f => fs.readFileSync(path.join(ROOT, f))).join('')).digest('hex').slice(0, 8);
  const have = all.filter(i => ['', '-g', '-s', '-h', '-hg', '-hs', '-c', '-cg', '-cs', '-cp', '-d', '-t', '-u', '-a', '-ag'].every(x => fs.existsSync(path.join(OUT, `${i}${x}.webp`))));
  fs.writeFileSync(path.join(ROOT, 'skins.js'), `// Généré par scripts/render-skins.cjs : images des skins déjà prêtes\nwindow.PompeSkins = { v: '${v}', dir: 'assets/skins/', ids: ${JSON.stringify(have)}, acc: ${JSON.stringify(accs)} };\n`);
  const kb = fs.readdirSync(OUT).reduce((a, f) => a + fs.statSync(path.join(OUT, f)).size, 0) / 1024;
  console.log(`${ids.length} skins rendus, ${have.length} au total, ${Math.round(kb)} Ko, version ${v}`);
})();
