// Garde-fou : aucun personnage ne doit jamais avoir un bras tendu levé (rien qui ressemble à un salut nazi).
//   node scripts/check-arms.cjs
// Passe en revue toutes les poses et toutes les danses, instant par instant, plus les passages de l'une à l'autre.
// Interdit : bras presque droit (coude ouvert à plus de 138°) dont la main est plus haute que l'épaule moins 25 cm « à l'échelle ».
// Seule exception : une main qui tient un objet (micro, guitare, baguette) devant le corps, et encore, coude plié.
const { chromium } = require('playwright'), path = require('path'), ROOT = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
  p.on('pageerror', e => { console.log('ERREUR', e.message); process.exitCode = 1; });
  await p.setContent('<body></body>'); for (const f of ['vendor/three.min.js', 'sculpt.js', 'people3d.js', 'costumes3d.js', 'stage3d.js', 'character.js']) if (require('fs').existsSync(path.join(ROOT, f))) await p.addScriptTag({ path: path.join(ROOT, f) });
  const r = await p.evaluate(() => {
    const P = window.PompePeople, T = THREE, g = new T.Group(), R = P.rigOf(g, {}), bad = [], v = n => new T.Vector3(...n); let n = 0, worst = 0;
    const look = (name, pose) => {
      R.apply(pose); g.updateMatrixWorld(true); n++;
      R.arms.forEach((A, i) => {
        const S = A.getWorldPosition(v([0, 0, 0])), E = A.el.getWorldPosition(v([0, 0, 0])), H = R.spots[i ? 'handR' : 'handL'].localToWorld(v([0, -.2, 0]));
        const open = S.clone().sub(E).angleTo(H.clone().sub(E)) * 180 / Math.PI, high = H.y - S.y, reach = H.distanceTo(S);
        if (high > -.25) worst = Math.max(worst, open);
        if (high > -.25 && open > 138) bad.push(`${name} ${i ? 'droite' : 'gauche'} : coude ${Math.round(open)}°, main ${high.toFixed(2)}, portée ${reach.toFixed(2)}`);
      });
    };
    const D = Object.assign({}, P.DANCES || {}), Z = Object.entries(P.POSES); Z.forEach(([k, q]) => look('pose ' + k, q));
    const mix = P.lerpPose; if (mix) for (const [a, x] of Z) for (const [c, y] of Z) for (const t of [.25, .5, .75]) look(`passage ${a} → ${c} ${t}`, mix(x, y, t));
    const L = Object.entries(D); for (const [k, f] of L) for (let t = 0; t < 16; t += 1 / 16) look(`danse ${k} à ${t.toFixed(2)}`, f(t));
    if (mix) for (const [k, f] of L) for (const [c, y] of L) for (const t of [.25, .5, .75]) for (const q of [0, .5, 1.3]) look(`passage ${k} → ${c} ${t}`, mix(f(q), y(0), t));
    for (const h of ['mic', 'guitar', 'baton', 'pipes', 'deck']) { R.hold = h; for (const [k, f] of L) for (let t = 0; t < 8; t += 1 / 8) look(`${h} en ${k} à ${t.toFixed(2)}`, P.keepHold(R, f(t), t)); for (const [k, q] of Z) look(`${h}, pose ${k}`, P.keepHold(R, q, 0)); } R.hold = null;
    for (const [k] of Z) { const f = P.idleOf({ pose: k }); for (let t = 0; t < 16; t += 1 / 8) look(`repos ${k} à ${t.toFixed(2)}`, f(t)); }
    return { n, bad: bad.length, list: [...new Set(bad.map(x => x.split(' à ')[0]))].slice(0, 30), sample: bad.slice(0, 8), worst: Math.round(worst), danses: L.length, poses: Z.length };
  });
  console.log(`${r.n} positions vérifiées (${r.poses} poses, ${r.danses} danses) ; coude le plus ouvert bras levé : ${r.worst}°`);
  if (r.bad) { console.log(`✗ ${r.bad} positions interdites :\n  ` + r.sample.join('\n  ') + '\n  concerne : ' + r.list.join(' | ')); process.exitCode = 1; } else console.log('✓ aucun bras tendu levé');
  await b.close();
})();
