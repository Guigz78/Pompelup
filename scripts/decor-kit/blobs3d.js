/* ============================================
   Pompelup — personnages « blob velours » en 3D (Three.js)
   Formes douces modelées, matière velours floqué (reflet de bord + duvet), visages
   minimalistes et accessoires en volume. Chaque combinaison est rendue
   une fois en image puis mise en cache (et gardée d'une session à l'autre).
   ============================================ */
(() => {
'use strict';
const T = window.THREE;
let renderer = null, ok = !!T;
function getRenderer() {
  if (renderer || !ok) return renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = CFG.tm === 'aces' ? T.ACESFilmicToneMapping : T.NoToneMapping;
    renderer.toneMappingExposure = CFG.exp;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
  } catch (e) { ok = false; renderer = null; }
  return renderer;
}

const lin = c => new T.Color(c).convertSRGBToLinear();
// Éclairage doux sans tone mapping : couleurs franches et saturées comme la réf « dots »
const CFG = { tm: 'none', exp: 1, hemi: .4, key: .8, back: .55, fill: .12, rimPow: 2.4, rimMix: .6, rimL: .4 };
const trash = [];
const keep = o => (trash.push(o), o);

// Micro-relief du tissu : bruit très fin, à peine perceptible (fait « vibrer » le reflet)
let grainTex = null;
function grain() {
  if (grainTex) return grainTex;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), d = x.createImageData(N, N);
  for (let i = 0; i < N * N; i++) { const v = 128 + (Math.random() - .5) * 90; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; }
  x.putImageData(d, 0, 0);
  grainTex = new T.CanvasTexture(c);
  grainTex.wrapS = grainTex.wrapT = T.RepeatWrapping;
  grainTex.repeat.set(2.6, 1.3);
  return grainTex;
}
// Velours floqué : mat, couleur profonde de face, bords qui s'éclaircissent (duvet qui accroche la lumière)
function velvet(color) {
  const hsl = {}; new T.Color(color).getHSL(hsl);
  const rim = new T.Color().setHSL(hsl.h, Math.min(1, hsl.s * .85), Math.min(.92, hsl.l + (1 - hsl.l) * CFG.rimL)).convertSRGBToLinear();
  const m = keep(new T.MeshStandardMaterial({ color: lin(color), roughness: 1, metalness: 0, bumpMap: grain(), bumpScale: .006 }));
  m.userData.velvet = true;
  m.onBeforeCompile = sh => {
    sh.uniforms.uRim = { value: rim };
    sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      float up = clamp(normal.y * .5 + .5, 0.0, 1.0);
      float fres = pow(1.0 - nv, ${CFG.rimPow.toFixed(2)}) * (.45 + .55 * up);
      outgoingLight = mix(outgoingLight, uRim * (.6 + .5 * up), clamp(fres * ${CFG.rimMix.toFixed(2)}, 0.0, 1.0));
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  return m;
}
const gloss = (c, r = .25) => keep(new T.MeshPhysicalMaterial({ color: lin(c), roughness: r, clearcoat: .6, clearcoatRoughness: .2 }));
const matte = c => keep(new T.MeshStandardMaterial({ color: lin(c), roughness: .55 }));
function mesh(geo, mat, p, r, s) { keep(geo); const m = new T.Mesh(geo, mat); if (p) m.position.set(...p); if (r) m.rotation.set(...r); if (s) m.scale.set(...s); return m; }
const sph = (r, a = 64, b = 48) => new T.SphereGeometry(r, a, b);

/* ---------- corps ---------- */
// Sphère déformée : f(x,y,z) → nouveau point ; base aplatie pour poser au sol
function blobGeo(fn) {
  const g = new T.SphereGeometry(1, 96, 72), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); if (v.y < -.72) v.y = -.72 - (v.y + .72) * .08; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}
// Rayon de la courbe de cœur selon l'angle (normalisé, creux et pointe adoucis)
const heartR = (() => {
  const n = 720, R = new Float32Array(n);
  for (let k = 0; k < 4000; k++) {
    const t = k / 4000 * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5;
    const b = Math.floor((Math.atan2(y, x) + Math.PI) / (2 * Math.PI) * n) % n;
    R[b] = Math.max(R[b], Math.hypot(x, y));
  }
  for (let b = 0; b < n; b++) if (!R[b]) R[b] = (R[(b + n - 1) % n] + R[(b + 1) % n]) / 2 || 15;
  const mean = R.reduce((a, v) => a + v, 0) / n;
  const S = R.map((v, b) => { let a = 0; for (let o = -6; o <= 6; o++) a += R[(b + o + n) % n]; return 1 + (a / 13 / mean - 1) * .72; });
  return th => S[Math.floor((th + Math.PI) / (2 * Math.PI) * n) % n];
})();
const SHAPES = {
  // Dôme rond (la « tête d'œuf »)
  dome: () => blobGeo(v => { v.y *= 1.05; v.x *= 1.02; }),
  // Haricot large aux bords ondulés
  bean: () => blobGeo(v => { v.x *= 1.18; v.y *= .82; v.z *= .95; const a = Math.atan2(v.z, v.x); const w = 1 + .08 * Math.sin(a * 4 + .6) * Math.max(0, 1 - Math.abs(v.y)); v.x *= w; v.z *= w; }),
  // Goutte : sommet en pointe douce
  peak: () => blobGeo(v => { if (v.y > 0) { const t = v.y; v.x *= 1 - .62 * t * t; v.z *= 1 - .62 * t * t; v.y = t * 1.45; } v.x *= 1.08; }),
  // Grenouille : dôme bas, bosses des yeux ajoutées à part
  frog: () => blobGeo(v => { v.x *= 1.12; v.y *= .88; }),
  // Cœur : section en cœur (courbe classique adoucie), volume bombé
  heart: () => blobGeo(v => { const th = Math.atan2(v.y, v.x), rho = Math.hypot(v.x, v.y), R = heartR(th); v.x = Math.cos(th) * rho * R * 1.02; v.y = Math.sin(th) * rho * R + .12; v.z *= .8; }),
  // Nuage : bosses tout autour
  cloud: () => blobGeo(v => { const a = Math.atan2(v.y, v.x); const b = 1 + .09 * Math.max(0, Math.sin(a * 6)) * Math.max(0, v.y + .3); v.x *= 1.2 * b; v.y *= .95 * b; v.z *= b; }),
};
// Hauteur du sommet de chaque forme (pour poser les chapeaux)
const TOP = { dome: 1.05, bean: .82, peak: 1.45, frog: .88, heart: 1.05, cloud: 1.25 };
const WIDTH = { dome: 1.02, bean: 1.18, peak: 1.08, frog: 1.12, heart: 1.17, cloud: 1.2 };
const EYE_Y = { dome: .22, bean: .12, peak: .1, frog: .18, heart: .2, cloud: .18 };

/* ---------- surface réelle du corps ---------- */
// Des rayons trouvent la peau du personnage : yeux, lunettes et bijoux s'y posent quelle que soit la forme
const rc = ok ? new T.Raycaster() : null;
let S = null;
function surface(parts) {
  parts.forEach(p => p.updateMatrixWorld(true));
  const hit = (o, d) => { rc.set(o, d); const h = rc.intersectObjects(parts, false)[0]; return h ? h.point : null; };
  return {
    z: (x, y) => { const p = hit(new T.Vector3(x, y, 5), new T.Vector3(0, 0, -1)); return p ? p.z : .9; },
    x: y => { const p = hit(new T.Vector3(5, y, 0), new T.Vector3(-1, 0, 0)); return p ? p.x : 1; },
  };
}

/* ---------- visage ---------- */
function eyes(g, sk, mood, shape) {
  const ink = matte('#15101C'), y = EYE_Y[shape], sx = shape === 'bean' ? .34 : .3;
  if (shape === 'frog') {
    // Yeux de grenouille : bosses velours + globes blancs
    const body = velvet(sk.color);
    [-1, 1].forEach(s => {
      g.add(mesh(sph(.34), body, [.4 * s, .72, .22]));
      if (mood === 'grin' || mood === 'sad') { g.add(mesh(new T.TorusGeometry(.12, .025, 12, 32, Math.PI), ink, [.4 * s, .78, .54], [0, 0, mood === 'sad' ? Math.PI : 0])); return; }
      g.add(mesh(sph(.22), gloss('#FFFFFF', .15), [.4 * s, .76, .44]));
      g.add(mesh(sph(.11), gloss('#15101C', .1), [.4 * s + .02 * s, .76, .63]));
      g.add(mesh(sph(.035), matte('#FFFFFF'), [.4 * s + .06 * s, .81, .72]));
    });
    return;
  }
  [-1, 1].forEach(s => {
    const x = sx * s;
    const closed = mood === 'grin' ? 'up' : mood === 'sad' ? 'down' : (mood === 'wink' && s > 0) ? 'up' : null;
    const z = S.z(x, y);
    if (closed) {
      g.add(mesh(new T.TorusGeometry(.12, .026, 12, 32, Math.PI), ink, [x, y + (closed === 'up' ? -.02 : .05), z + .005], [0, 0, closed === 'up' ? 0 : Math.PI]));
      return;
    }
    const big = mood === 'wow';
    const eye = mesh(sph(big ? .13 : .11, 32, 24), gloss('#15101C', .12), [x, y, z - .015], null, [.82, big ? 1.45 : 1.3, .42]);
    g.add(eye);
    g.add(mesh(sph(.028, 12, 8), matte('#FFFFFF'), [x + .035, y + .07, z + .03]));
    if (mood === 'smirk') g.add(mesh(new T.CylinderGeometry(.1, .1, .03, 24, 1, false, 0, Math.PI), velvet(sk.color), [x, y + .06, z + .005], [Math.PI / 2, 0, 0]));
  });
  if (mood === 'talk' || mood === 'wow') g.add(mesh(sph(.06, 24, 16), matte('#3B0F1E'), [0, y - .2, S.z(0, y - .2) - .01], null, [1, mood === 'wow' ? 1.3 : .8, .4]));
  if (sk.blush) [-1, 1].forEach(s => g.add(mesh(sph(.07, 24, 16), (() => { const m = keep(new T.MeshStandardMaterial({ color: lin('#FF7A9C'), roughness: 1, transparent: true, opacity: .35 })); m.userData.noMask = true; return m; })(), [sx * s * 1.55, y - .14, S.z(sx * s * 1.55, y - .14) - .02], null, [1, .55, .3])));
}

/* ---------- accessoires ---------- */
// Hauteur où un chapeau tient (la pointe de la goutte est trop fine)
const HAT = { peak: 1.2 };
// Les formes larges portent des chapeaux plus larges
const HAT_W = { bean: 1.2, cloud: 1.12, heart: 1.06 };
function headAcc(g, a, top, shape) {
  const c = a.color, t = a.type, y = (HAT[shape] ?? top) - .05;
  // les humains portent du vrai tissu ; les créatures en velours gardent le velours
  const soft = col => shape === 'human' ? fabric(col, .95) : velvet(col);
  if (t === 'beret') {
    const m = soft(c), b = new T.Group();
    b.add(mesh(sph(1), m, null, null, [.98, .3, .92]));
    b.add(mesh(new T.CylinderGeometry(.035, .05, .16, 12), m, [0, .32, 0]));
    b.add(mesh(sph(.065, 16, 12), m, [0, .41, 0]));
    b.position.set(-.16, y - .08, -.04); b.rotation.set(-.12, 0, .3);
    g.add(b);
  }
  if (t === 'beanie') { const m = velvet(c); g.add(mesh(sph(.78, 64, 32), m, [0, y - .18, 0], null, [1, .85, 1])); g.add(mesh(new T.TorusGeometry(.7, .12, 16, 48), m, [0, y - .28, 0], [Math.PI / 2, 0, 0])); g.add(mesh(sph(.16), velvet('#FFFFFF'), [0, y + .52, 0])); }
  if (t === 'cap') { const m = matte(c); g.add(mesh(sph(.74, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), m, [0, y - .32, 0])); g.add(mesh(new T.CylinderGeometry(.62, .62, .05, 40, 1, false, -Math.PI / 2 - .9, 1.8), m, [0, y - .3, .38])); }
  if (t === 'bob') { const m = soft(c); m.side = T.DoubleSide; const pr = [[0, .42], [.3, .41], [.5, .37], [.6, .28], [.64, .14], [.65, .04], [.72, -.01], [.86, -.08], [.98, -.15], [1.01, -.18]].map(([u, v]) => new T.Vector2(u, v)); g.add(mesh(new T.LatheGeometry(pr, 64), m, [0, y - .22, 0])); }
  if (t === 'fedora') { const m = matte(c); g.add(mesh(new T.CylinderGeometry(1.05, 1.05, .05, 48), m, [0, y - .18, 0])); g.add(mesh(new T.CylinderGeometry(.5, .56, .45, 40), m, [0, y + .05, 0])); g.add(mesh(new T.CylinderGeometry(.565, .565, .1, 40), matte('#F5F5F5'), [0, y - .1, 0])); }
  if (t === 'crown') { const m = studioMat(gloss(c, .2), .8, .4); m.metalness = .6; g.add(mesh(new T.CylinderGeometry(.42, .38, .22, 40, 1, true), m, [0, y + .06, 0])); for (let k = 0; k < 5; k++) { const an = k / 5 * Math.PI * 2; g.add(mesh(new T.ConeGeometry(.1, .24, 16), m, [Math.cos(an) * .4, y + .28, Math.sin(an) * .4])); g.add(mesh(sph(.05, 12, 8), gloss(k % 2 ? '#EF4444' : '#38BDF8', .1), [Math.cos(an) * .41, y + .06, Math.sin(an) * .41])); } }
  if (t === 'halo') g.add(mesh(new T.TorusGeometry(.5, .06, 16, 48), keep(new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: .8 })), [0, y + .4, 0], [Math.PI / 2 - .2, 0, 0]));
  if (t === 'helmet') { const m = keep(new T.MeshPhysicalMaterial({ color: lin(c), transparent: true, opacity: .22, roughness: .05, clearcoat: 1 })); m.userData.noMask = true; g.add(mesh(sph(1.3), m, [0, .1, 0])); }
  if (t === 'robot') g.add(mesh(sph(1.12), gloss(c, .2), [0, .05, 0]));
}
function eyeAcc(g, a, shape) {
  const c = a.color, t = a.type, y = EYE_Y[shape], sx = shape === 'bean' ? .32 : .28, z = Math.max(S.z(-sx, y), S.z(sx, y), S.z(0, y + .02)) + .06;
  const wire = matte(t === 'round' ? '#15101C' : c);
  if (t === 'round') { [-1, 1].forEach(s => g.add(mesh(new T.TorusGeometry(.19, .018, 12, 48), wire, [sx * s, y, z]))); g.add(mesh(new T.TorusGeometry(.07, .015, 8, 24, Math.PI), wire, [0, y + .02, z + .01])); }
  if (t === 'shades') { [-1, 1].forEach(s => g.add(mesh(new T.CylinderGeometry(.16, .16, .05, 40), gloss(c, .1), [sx * s, y, z], [Math.PI / 2, 0, 0]))); g.add(mesh(new T.CylinderGeometry(.015, .015, .2, 8), matte('#15101C'), [0, y + .03, z], [0, 0, Math.PI / 2])); }
  if (t === 'hearts') [-1, 1].forEach(s => { const sh = new T.Shape(); sh.moveTo(0, -.14); sh.bezierCurveTo(-.22, 0, -.14, .17, 0, .06); sh.bezierCurveTo(.14, .17, .22, 0, 0, -.14); g.add(mesh(new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3 }), gloss(c, .2), [sx * s, y, S.z(sx * s, y) + .02])); });
  if (t === 'stars') [-1, 1].forEach(s => { const sh = new T.Shape(); for (let k = 0; k < 10; k++) { const an = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? .07 : .17; k ? sh.lineTo(Math.cos(an) * r, Math.sin(an) * r) : sh.moveTo(Math.cos(an) * r, Math.sin(an) * r); } g.add(mesh(new T.ExtrudeGeometry(sh, { depth: .04, bevelEnabled: true, bevelThickness: .015, bevelSize: .012, bevelSegments: 3 }), gloss(c, .2), [sx * s, y, S.z(sx * s, y) + .02])); });
  if (t === 'visor') g.add(mesh(new T.CylinderGeometry(1.0, 1.0, .24, 48, 1, true, -1.1, 2.2), (() => { const v = keep(new T.MeshPhysicalMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: .45, transparent: true, opacity: .5, side: T.DoubleSide, roughness: .1, clearcoat: 1, depthWrite: false })); v.userData.noMask = true; return v; })(), [0, y + .02, .02], null, [WIDTH[shape] + .04, .92, 1.06]));
}
function earAcc(g, a, top, shape) {
  const m = gloss(a.color, .3), pad = velvet('#2A2433'), w = WIDTH[shape], R = Math.max(w, top) + .02;
  g.add(mesh(new T.TorusGeometry(R, .07, 16, 48, Math.PI), m, [0, 0, 0], null, [1, (top + .05) / R, 1]));
  [-1, 1].forEach(s => { g.add(mesh(new T.CylinderGeometry(.26, .26, .2, 32), m, [(w + .02) * s, .05, 0], [0, 0, Math.PI / 2])); g.add(mesh(new T.CylinderGeometry(.21, .21, .06, 32), pad, [(w - .08) * s, .05, 0], [0, 0, Math.PI / 2])); });
  if (a.glow) [-1, 1].forEach(s => g.add(mesh(new T.TorusGeometry(.26, .03, 8, 32), keep(new T.MeshStandardMaterial({ color: lin(a.color), emissive: lin(a.color), emissiveIntensity: 1 })), [(w + .13) * s, .05, 0], [0, Math.PI / 2, 0])));
}
// Hauteur du cou de chaque forme
const NECK_Y = { dome: -.34, bean: -.5, peak: -.36, frog: -.42, heart: -.3, cloud: -.38 };
function neckAcc(g, a, shape) {
  const c = a.color, t = a.type, ny = NECK_Y[shape], nw = S.x(ny), nz = S.z(0, ny), sx = nw / .95;
  if (t === 'bowtie') { const m = velvet(c), z = S.z(0, ny + .04); [-1, 1].forEach(s => g.add(mesh(new T.ConeGeometry(.12, .24, 24), m, [.12 * s, ny + .04, z + .01], [0, 0, s * Math.PI / 2]))); g.add(mesh(sph(.06), m, [0, ny + .04, z + .05])); }
  if (t === 'scarf' || t === 'bandana') { const m = velvet(c); g.add(mesh(new T.TorusGeometry(1, .1, 16, 64), m, [0, ny, 0], [Math.PI / 2, 0, 0], [nw * .98, nz * .97, 1])); if (t === 'scarf') g.add(mesh(new T.BoxGeometry(.22, .36, .1), m, [.32 * sx, ny - .18, S.z(.32 * sx, ny - .18) + .03], [-.2, 0, .12])); }
  if (t === 'chain' || t === 'medal') {
    const m = studioMat(gloss(t === 'chain' ? c : '#FBBF24', .2), .8, .4); m.metalness = .7;
    const pts = []; for (let k = 0; k <= 24; k++) { const an = -Math.PI * .42 + k / 24 * Math.PI * .84, x = Math.sin(an) * .7 * sx, y = ny + .24 - Math.cos(an) * .26; pts.push(new T.Vector3(x, y, S.z(x, y) + .025)); }
    const curve = new T.CatmullRomCurve3(pts);
    g.add(mesh(new T.TubeGeometry(curve, 48, .012, 6), m));
    curve.getSpacedPoints(22).forEach(q => g.add(mesh(sph(.03, 12, 8), m, [q.x, q.y, q.z])));
    const mz = S.z(0, ny - .06) + .04;
    g.add(mesh(new T.CylinderGeometry(.13, .13, .045, 40), m, [0, ny - .06, mz], [Math.PI / 2 - .2, 0, 0]));
    if (t === 'medal') g.add(mesh(new T.CylinderGeometry(.075, .075, .05, 24), gloss(c, .2), [0, ny - .06, mz + .03], [Math.PI / 2 - .2, 0, 0]));
  }
}

/* ---------- scène ---------- */
const BUILD = {};   // autres familles de personnages (mythics3d.js)
function build(sk, opts) {
  if (BUILD[sk.kind]) return BUILD[sk.kind](sk, opts);
  if (sk.kind === 'human') return buildHuman(sk, opts);
  const g = new T.Group(), shape = sk.shape || 'dome';
  const body = mesh(SHAPES[shape](), velvet(sk.color)), parts = [body];
  g.add(body);
  if (shape === 'cloud') [[-.62, .5], [0, .78], [.62, .5]].forEach(([x, y]) => { const b = mesh(sph(.5), velvet(sk.color), [x, y, -.1]); parts.push(b); g.add(b); });
  S = surface(parts);
  const accs = opts.accs || {}, top = TOP[shape];
  eyes(g, sk, opts.mood || 'happy', shape);
  if (accs.neck) neckAcc(g, accs.neck, shape);
  if (accs.eyes) eyeAcc(g, accs.eyes, shape);
  if (accs.ears) earAcc(g, accs.ears, top, shape);
  if (accs.head) { const hg = new T.Group(), hw = HAT_W[shape] || 1; headAcc(hg, accs.head, top, shape); hg.scale.set(hw, 1, hw); if (shape === 'frog') { hg.scale.setScalar(.8); hg.position.set(0, .32, -.25); } g.add(hg); }
  return g;
}

/* ---------- squelette ----------
   Chaque articulation = un groupe posé sur son pivot + un groupe intérieur décalé d'autant.
   Les pièces s'ajoutent dans « .in » avec leurs coordonnées au repos, sans rien recalculer. */
function joint(parent, x, y, z) {
  const j = new T.Group(), i = new T.Group();
  j.position.set(x, y, z); i.position.set(-x, -y, -z);
  j.add(i); parent.add(j); j.in = i; j.rest = [x, y, z];
  return j;
}
// Bras élastique : la manche s'allonge et la main s'éloigne d'autant (k = 1 au repos)
function stretchArm(A, r, mat, from, to) {
  const a = new T.Vector3(...from), d = new T.Vector3(...to).sub(a), L = d.length(), dir = d.clone().normalize(), g = new T.Group(), fore = new T.Group();
  g.position.copy(a); g.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir);
  const cyl = mesh(new T.CylinderGeometry(r, r, 1, 20), mat), end = mesh(sph(r, 20, 14), mat);
  g.add(mesh(sph(r, 20, 14), mat), cyl, end); A.in.add(g, fore);
  A.fore = fore; A.dir = dir;
  A.ext = k => { const l = L * k; cyl.scale.y = l; cyl.position.y = -l / 2; end.position.y = -l; fore.position.copy(dir).multiplyScalar(L * (k - 1)); };
  A.ext(1);
  return fore;
}
const HIP = .58;
function skeleton(g, o = {}) {
  const root = joint(g, 0, 0, 0), body = joint(root.in, 0, o.hipY ?? HIP, 0), hx = o.hip ?? .21, sx = o.shoulder ?? .5, sy = o.armY ?? 1.34;
  const R = { root, body, head: joint(body.in, 0, o.neck ?? 1.5, 0), legs: [], shins: [], arms: [], eyes: [], sway: [], tick: [], moods: {}, hipY: o.hipY ?? HIP };
  [-1, 1].forEach(s => { const l = joint(root.in, hx * s, 0, 0); R.legs.push(l); R.shins.push(joint(l.in, hx * s, .12, 0)); R.arms.push(joint(body.in, sx * s, sy, o.armZ ?? 0)); });
  g.userData.rig = R;
  return R;
}
// Pièce souple (cape, queue de cheval, antenne…) : elle suit le mouvement avec un temps de retard
const swayJoint = (R, parent, x, y, z, k = 60, d = 7, gain = 1) => { const j = joint(parent, x, y, z); R.sway.push({ j, k, d, gain, ax: 0, az: 0, vx: 0, vz: 0 }); return j; };
/* Une pose : y/x (saut, pas de côté), turn (tour), dip (genoux pliés), hip (bassin de côté),
   body/head [avant, tour, côté], L/R bras [écarté, vers l'avant, vrille], fl/fr (pied levé) */
const POSE0 = { y: 0, x: 0, turn: 0, dip: 0, hip: 0, body: [0, 0, 0], head: [0, 0, 0], L: [0, 0, 0], R: [0, 0, 0], fl: 0, fr: 0 };
// Règle absolue : ces bras n'ont pas de coude, donc ils restent sous l'horizontale. Jamais de bras tendu levé, dans aucune pose ni danse.
// (Un bras qui tient un micro peut venir devant le visage.)
const lowArm = (a, holds) => { const up = a[0] > .5 ? .5 + (a[0] - .5) * .22 : a[0], fw = holds || a[1] < .6 ? a[1] : .6 + (a[1] - .6) * .2; return [up, fw, a[2] || 0]; };
function setPose(R, p) {
  p = Object.assign({}, POSE0, p);
  p.L = lowArm(p.L, R.arms[0].wrist?.prop); p.R = lowArm(p.R, R.arms[1].wrist?.prop);
  R.root.position.set(p.x, p.y, 0); R.root.rotation.y = p.turn;
  R.body.position.set(p.hip, R.hipY - p.dip, 0); R.body.rotation.set(...p.body); R.head.rotation.set(...p.head);
  [p.L, p.R].forEach((a, i) => { const s = i ? 1 : -1; R.arms[i].rotation.set(-a[1], -(a[2] || 0) * s, a[0] * s); R.arms[i].ext?.(1 + .85 * smooth(1.05, 1.95, a[0]) + .32 * smooth(.8, 1.6, a[1])); const w = R.arms[i].wrist; if (w && w.prop) w.rotation.set(a[1] * .98, 0, -a[0] * s * .62); });
  [p.fl, p.fr].forEach((f, i) => { R.legs[i].position.y = f; R.shins[i].scale.y = Math.max(.35, 1 - (p.dip + f * .6) / .46); R.shins[i].rotation.z = -Math.asin(Math.max(-.6, Math.min(.6, p.hip / .46))); });
}
function lerpPose(a, b, t) {
  const o = {};
  for (const k in POSE0) { const x = a[k] ?? POSE0[k], y = b[k] ?? POSE0[k]; o[k] = Array.isArray(POSE0[k]) ? x.map((v, i) => v + ((y[i] || 0) - v) * t) : x + (y - x) * t; }
  return o;
}
// Poses des images fixes : personne ne reste planté comme un piquet
const POSES = {
  stand: { hip: .025, body: [0, .05, -.03], head: [0, -.04, .05], L: [.12, .1, 0], R: [.08, -.06, 0] },
  hey: { hip: -.03, body: [0, 0, .05], head: [0, .05, -.07], L: [.1, 0, 0], R: [1.92, .15, 0] },
  mic: { hip: .03, body: [-.04, .1, -.05], head: [-.03, .1, .07], L: [.55, .1, 0], R: [-.5, 1.66, 0] },
  rock: { hip: .05, body: [-.08, 0, -.06], head: [-.1, 0, .1], L: [1.95, .1, 0], R: [.35, .2, 0] },
  cool: { hip: .04, body: [-.05, .12, -.06], head: [.02, -.1, .08], L: [.3, .3, 0], R: [.18, -.2, 0] },
  point: { hip: -.05, body: [0, -.1, .07], head: [-.06, .1, -.08], L: [.35, .3, 0], R: [1.98, .1, 0] },
  sing: { hip: .03, body: [-.06, .08, -.04], head: [-.12, .08, .06], L: [1.6, .3, 0], R: [-.5, 1.66, 0] },
  air: { y: .3, body: [-.04, .06, .05], head: [-.05, .06, -.06], L: [.95, .15, 0], R: [1.25, .1, 0] },
  shred: { hip: .04, body: [-.08, .08, -.05], head: [.02, .06, .08], L: [.55, .95, 0], R: [.1, .75, 0] },
  regal: { hip: .03, body: [-.05, .05, -.03], head: [-.03, 0, .05], L: [.5, .45, 0], R: [.62, .7, 0] },
  pipes: { hip: .03, body: [-.03, .06, -.04], head: [-.02, .02, .06], L: [.42, .5, 0], R: [-.35, .95, 0] },
  deck: { hip: .04, body: [.02, .05, -.04], head: [0, 0, .06], L: [.3, .1, 0], R: [.12, .15, 0] },
  down: { dip: .04, body: [.1, 0, .02], head: [.2, .06, .05], L: [.05, .12, 0], R: [.05, .12, 0] },
  maestro: { hip: .03, body: [-.05, .05, -.04], head: [-.05, 0, .06], L: [1.35, .35, 0], R: [1.75, .3, 0] },
  neutral: {},
};

/* ---------- humains façon « RV There Yet? », version détaillée ----------
   Gros visage large et peau d'argile douce, mais des détails partout : yeux vivants
   (iris peint, pupille, reflets, paupière), sourcils effilés, bouche modelée (dents,
   langue), joues roses, cheveux sculptés en mèches qui épousent le crâne, mains avec
   doigts et pouce, cols, poignets, semelles, tissu tissé. Le sol est à y = 0. */
TOP.human = 2.78; WIDTH.human = .96; EYE_Y.human = 2.2; NECK_Y.human = 1.4; HAT.human = 2.68; HAT_W.human = 1.22;
const clay = (c, r = .8) => keep(new T.MeshStandardMaterial({ color: lin(c), roughness: r, metalness: 0 }));
// Teintes : mélange sRGB, plus sombre (t < 0) ou plus clair (t > 0)
const mix = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const shade = (c, t) => mix(c, t < 0 ? '#000000' : '#FFFFFF', Math.abs(t));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Tissu : armure toile très fine en relief (se voit de près, adoucit les aplats)
let weaveTex = null;
function weave() {
  if (weaveTex) return weaveTex;
  const N = 128, F = 32, c = document.createElement('canvas'); c.width = c.height = N;
  const x = c.getContext('2d'), d = x.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = Math.sin(i / N * Math.PI * 2 * F), v = Math.sin(j / N * Math.PI * 2 * F);
    const over = ((Math.floor(i / N * F) + Math.floor(j / N * F)) & 1) ? u : v;
    const k = (j * N + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 128 + over * 40 + (Math.random() - .5) * 26; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  weaveTex = new T.CanvasTexture(c); weaveTex.wrapS = weaveTex.wrapT = T.RepeatWrapping; weaveTex.repeat.set(4, 4);
  return weaveTex;
}
const fabric = (c, r = .88) => { const m = clay(c, r); m.bumpMap = weave(); m.bumpScale = .0035; return m; };
// Peau : argile douce, lumière qui « passe » sur les bords (effet de transparence chaude)
function skinMat(c, warm = 0) {
  const m = keep(new T.MeshStandardMaterial({ color: lin(warm ? mix(c, '#F2806E', warm) : c), roughness: .62 }));
  m.emissive = lin(c).multiplyScalar(.05);
  const rim = lin(mix(c, '#FF9C80', .45));
  m.onBeforeCompile = sh => {
    sh.uniforms.uRim = { value: rim };
    sh.fragmentShader = 'uniform vec3 uRim;\n' + sh.fragmentShader.replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
      float nv = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
      outgoingLight += uRim * pow(1.0 - nv, 2.6) * .3;
      gl_FragColor = vec4( outgoingLight, diffuseColor.a );`);
  };
  m.customProgramCacheKey = () => 'skin-rim';
  return m;
}
// Mèches fines en relief : rayures le long des méridiens (u), légèrement ondulées, densité irrégulière
let strandTex = null;
function strands() {
  if (strandTex) return strandTex;
  const W = 1024, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), d = x.createImageData(W, H), ph = [0, 1, 2, 3].map(() => Math.random() * 6.28);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = i / W * Math.PI * 2 + Math.sin(j / H * 9 + i * .002) * .012;
    const v = .5 * Math.sin(u * 140 + ph[0]) + .3 * Math.sin(u * 61 + ph[1]) + .2 * Math.sin(u * 233 + ph[2]) + .25 * Math.sin(u * 23 + ph[3]);
    const k = (j * W + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 128 + v * 70 + (Math.random() - .5) * 18; d.data[k + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  strandTex = new T.CanvasTexture(c); strandTex.wrapS = T.RepeatWrapping; strandTex.wrapT = T.ClampToEdgeWrapping;
  return strandTex;
}
// Cheveux : reflet brillant, mèches fines en relief
const hairMat = (c, curls) => { const m = keep(new T.MeshPhysicalMaterial({ color: lin(c), roughness: .46, metalness: 0, clearcoat: .3, clearcoatRoughness: .5 })); m.bumpMap = curls ? grain() : strands(); m.bumpScale = curls ? .012 : .009; return m; };
function capsule(r, mat, from, to, seg = 20) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), dir = b.clone().sub(a), g = new T.Group();
  const cyl = mesh(new T.CylinderGeometry(r, r, dir.length(), seg), mat);
  cyl.position.copy(a).add(b).multiplyScalar(.5);
  cyl.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  g.add(cyl, mesh(sph(r, seg, 14), mat, from), mesh(sph(r, seg, 14), mat, to));
  return g;
}
// Tube effilé le long d'une courbe (sourcils, cils, paupières, mèches), bouts arrondis
function taper(points, r0, r1, seg = 24, rad = 10, round = .35) {
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
  const g = new T.TubeGeometry(curve, seg, 1, rad, false), p = g.attributes.position, v = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, r = (r0 + (r1 - r0) * t) * Math.max(.18, Math.sin(Math.PI * (.03 + t * .94)) ** round);
    curve.getPointAt(t, c);
    for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  return g;
}
const HC = [0, 2.12, 0], HS = [.95, .78, .8];   // centre et échelle de la tête
// Tête « bloc arrondi » : sphère gonflée vers le cube (super-ellipsoïde), joues pleines en bas
function headGeo(ws = 64, hs = 48) {
  const g = new T.SphereGeometry(1, ws, hs), p = g.attributes.position, v = new T.Vector3(), e = .62;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    v.set(Math.sign(v.x) * Math.abs(v.x) ** e, Math.sign(v.y) * Math.abs(v.y) ** e, Math.sign(v.z) * Math.abs(v.z) ** e);
    v.multiplyScalar(.86);
    if (v.y < 0) { const k = 1 + .1 * Math.min(1, -v.y * 1.4); v.x *= k; v.z *= 1 + .05 * Math.min(1, -v.y); }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// Avant du visage, calculé avec la même formule que headGeo (exact et instantané)
function headZ(x, y) {
  const X = (x - HC[0]) / HS[0], Y = (y - HC[1]) / HS[1], e = .62;
  const k = Y < 0 ? 1 + .1 * Math.min(1, -Y * 1.4) : 1, kz = Y < 0 ? 1 + .05 * Math.min(1, -Y) : 1;
  const uy = Math.min(1, Math.abs(Y) / .86) ** (1 / e), ux = Math.min(1, Math.abs(X) / (.86 * k)) ** (1 / e);
  return HC[2] + .86 * Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)) ** e * kz * HS[2];
}
// Coupe chaque triangle en 4, n fois (une forme plate épouse ensuite bien la courbure)
function subdiv(geo, n) {
  let g = geo.index ? geo.toNonIndexed() : geo;
  for (let it = 0; it < n; it++) {
    const a = g.attributes.position.array, out = new Float32Array(a.length * 4), P = k => [a[k], a[k + 1], a[k + 2]];
    let o = 0;
    for (let i = 0; i < a.length; i += 9) {
      const A = P(i), B = P(i + 3), C = P(i + 6), m = (u, w) => [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2, (u[2] + w[2]) / 2], ab = m(A, B), bc = m(B, C), ca = m(C, A);
      for (const tri of [[A, ab, ca], [ab, B, bc], [ca, bc, C], [ab, bc, ca]]) for (const q of tri) { out[o++] = q[0]; out[o++] = q[1]; out[o++] = q[2]; }
    }
    g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(out, 3));
  }
  return g;
}
// Décalcomanie : forme 2D posée sur la peau du visage (bouche, dents, joues, taches de rousseur)
function decal(shape, cx, cy, mat, dz = .004, seg = 14) {
  const geo = subdiv(new T.ShapeGeometry(shape, seg), 3), p = geo.attributes.position, nr = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) + cx, y = p.getY(i) + cy; p.setXYZ(i, x, y, headZ(x, y) + dz); nr[i * 3 + 2] = 1; }
  geo.setAttribute('normal', new T.BufferAttribute(nr, 3));
  return mesh(geo, mat);
}
const ellipse = (rx, ry) => { const s = new T.Shape(); s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0); return s; };

/* ----- yeux ----- */
// Iris peint : dégradé, rayons, anneau sombre, pupille
const irisCache = new Map();
function irisTex(c) {
  if (irisCache.has(c)) return irisCache.get(c);
  const N = 128, R = N / 2, cv = document.createElement('canvas'); cv.width = cv.height = N;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(R, R * .9, 0, R, R, R);
  gr.addColorStop(0, shade(c, -.5)); gr.addColorStop(.38, shade(c, .18)); gr.addColorStop(.74, c); gr.addColorStop(.9, shade(c, -.4)); gr.addColorStop(1, shade(c, -.75));
  x.fillStyle = shade(c, -.75); x.fillRect(0, 0, N, N);
  x.fillStyle = gr; x.beginPath(); x.arc(R, R, R, 0, 7); x.fill();
  x.strokeStyle = shade(c, .55); x.lineWidth = 1.3; x.globalAlpha = .22;
  for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2; x.beginPath(); x.moveTo(R + Math.cos(a) * R * .4, R + Math.sin(a) * R * .4); x.lineTo(R + Math.cos(a + .05) * R * .84, R + Math.sin(a + .05) * R * .84); x.stroke(); }
  x.globalAlpha = 1; x.fillStyle = '#0A0710'; x.beginPath(); x.arc(R, R, R * .42, 0, 7); x.fill();
  const t = new T.CanvasTexture(cv); t.encoding = T.sRGBEncoding;
  irisCache.set(c, t);
  return t;
}
// Sphère dont la face avant reçoit une image plaquée à plat (iris)
function frontMapped(seg = 32) {
  const g = new T.SphereGeometry(1, seg, seg * .75), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) * .5, .5 + p.getY(i) * .5);
  return g;
}
const EYE = { rx: .118, ry: .148, rz: .055 };
// Point de la courbe du bord de l'œil (angle a), posé juste sur le blanc de l'œil
function eyeRim(a, k = 1, lift = .008) {
  const x = Math.cos(a) * EYE.rx * k, y = Math.sin(a) * EYE.ry * k;
  return [x, y, -.02 + EYE.rz * Math.sqrt(Math.max(0, 1 - (x / EYE.rx) ** 2 - (y / EYE.ry) ** 2)) + lift];
}
function humanEye(g, s, sk, mood, ink) {
  const x = .29 * s, y = EYE_Y.human, z = headZ(x, y), e = new T.Group();
  e.position.set(x, y, z); e.rotation.set(-.04, x * .55, 0);
  g.add(e);
  const closed = mood === 'grin' || (mood === 'wink' && s > 0);
  if (closed) {
    // œil fermé qui sourit : arc épais, cils au coin extérieur
    const pts = [-1, -.5, 0, .5, 1].map(t => [t * .118, .045 - Math.abs(t) ** 1.7 * .075 + .02, .03]);
    e.add(mesh(taper(pts, .02, .02, 20, 8, .5), ink));
    if (sk.lashes) e.add(mesh(taper([[.108 * s, -.01, .03], [.15 * s, .02, .035], [.17 * s, .06, .04]], .012, .005, 10, 6), ink));
    return null;
  }
  const wow = mood === 'wow', big = wow ? 1.12 : 1;
  const sclera = keep(new T.MeshPhysicalMaterial({ color: lin('#FBF8F4'), roughness: .2, clearcoat: .8, clearcoatRoughness: .1 }));
  e.add(mesh(sph(1, 32, 24), sclera, [0, 0, -.02], null, [EYE.rx * big, EYE.ry * big, EYE.rz]));
  // iris : sphère plus petite qui affleure (regard légèrement vers le centre)
  const irisM = keep(new T.MeshPhysicalMaterial({ map: irisTex(sk.eyeColor || '#6B4428'), roughness: .25, clearcoat: 1, clearcoatRoughness: .06 }));
  const ir = wow ? .068 : .088, look = -s * .008;
  e.add(mesh(frontMapped(), irisM, [look, -.004, -.004], null, [ir, ir * 1.1, .05]));
  // reflets : un grand, un petit
  const shine = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF }));
  e.add(mesh(sph(.024, 12, 8), shine, [look + .03, .045, .044]));
  e.add(mesh(sph(.012, 10, 6), shine, [look - .03, -.035, .043]));
  // paupière : trait sombre sur le haut de l'œil, plus épais vers l'extérieur
  const lidDrop = mood === 'sad' ? .5 : mood === 'smirk' ? .32 : 0;
  if (lidDrop) {
    // paupière de peau qui couvre le haut de l'œil (penchée vers l'extérieur si triste)
    const lid = new T.Group(), tilt = mood === 'sad' ? -.32 * s : .12 * s;
    lid.rotation.z = tilt;
    const th = Math.acos(1 - lidDrop * 1.6) ;
    lid.add(mesh(new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, th), skinMat(sk.skin || '#F5D2BE'), [0, 0, -.02], null, [EYE.rx * 1.07, EYE.ry * 1.07, EYE.rz * 1.18]));
    const ly = Math.cos(th) * EYE.ry * 1.07;
    lid.add(mesh(taper([-1, -.5, 0, .5, 1].map(t => [t * EYE.rx * Math.sqrt(1 - (ly / (EYE.ry * 1.07)) ** 2) * 1.02, ly, .03]), .012, .012, 16, 6, .6), ink));
    e.add(lid);
  } else {
    const rim = [];
    for (let k = 0; k <= 8; k++) rim.push(eyeRim(Math.PI * (.96 - k / 8 * .92), 1.04 * big));
    if (s < 0) rim.reverse();   // toujours du coin intérieur vers le coin extérieur
    e.add(mesh(taper(rim, .009, .018, 24, 8, .45), ink));
  }
  if (sk.lashes) [.0, .22, .44].forEach((a, k) => {
    const [px, py, pz] = eyeRim(a + .12, 1.04 * big), ox = Math.cos(a + .1), oy = Math.sin(a + .1) + .4;
    const sx = s > 0 ? 1 : -1;
    e.add(mesh(taper([[px * sx, py, pz], [(px + ox * .03) * sx, py + oy * .03, pz + .004], [(px + ox * .055) * sx, py + oy * .06 + .006, pz + .006]], .009, .004, 8, 5), ink));
  });
  return e;
}
function humanBrow(g, s, sk, mood, mat) {
  const x0 = .14 * s, x1 = .43 * s, y = EYE_Y.human + .205;
  let lift = [0, .02, 0], inner = 0;
  if (mood === 'wow') lift = [.05, .07, .045];
  else if (mood === 'sad') { lift = [.05, .02, -.03]; }
  else if (mood === 'smirk') lift = s > 0 ? [.04, .07, .05] : [-.01, .0, -.01];
  else if (mood === 'grin') lift = [.02, .04, .02];
  else if (mood === 'talk') lift = [.01, .03, .01];
  const pts = [[x0, y + .014 + lift[0] + inner], [(x0 + x1) / 2, y + .036 + lift[1]], [x1, y + .004 + lift[2]]].map(([px, py]) => [px, py, headZ(px, py) + .012]);
  g.add(mesh(taper(pts, sk.brow === 'thin' ? .02 : .028, sk.brow === 'thin' ? .011 : .016, 20, 8, .5), mat));
}
// Bouche selon l'humeur : sourire ouvert (langue, dents pour les grands sourires), trait, « O »
function humanMouth(g, sk, mood) {
  const my = 1.845, lipC = sk.lips || mix(sk.skin || '#F5D2BE', '#7A2434', .62);
  const cav = keep(new T.MeshStandardMaterial({ color: lin('#4A1622'), roughness: .9 })), lip = clay(lipC, .55);
  const teeth = keep(new T.MeshStandardMaterial({ color: lin('#FFFDF8'), roughness: .35 })), tongue = keep(new T.MeshStandardMaterial({ color: lin('#E86A7E'), roughness: .55 }));
  const line = (pts, r0, r1, rnd = .5) => g.add(mesh(taper(pts.map(([px, py]) => [px, py, headZ(px, py) + .008]), r0, r1, 22, 8, rnd), lip));
  if (mood === 'sad') { line([-1, -.5, 0, .5, 1].map(t => [t * .11, my - .03 + (1 - Math.abs(t) ** 1.6) * .035]), .017, .017); return; }
  if (mood === 'smirk') { line([-1, -.5, 0, .5, 1].map(t => [t * .12 + .03, my + .005 + (t + 1) ** 2 * .012 - (1 - Math.abs(t)) * .01]), .016, .016); return; }
  const poly = pts => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)));
  if (mood === 'wow') {
    const ox = .07, oy = .088, edge = x => Math.sqrt(Math.max(0, 1 - (x / ox) ** 2)) * oy;
    g.add(decal(ellipse(ox, oy), 0, my, cav, .003));
    const tw = ox * .55, top = [], bot = [];
    for (let k = 0; k <= 10; k++) { const x = -tw + 2 * tw * k / 10; top.push([x, edge(x) - .006]); bot.unshift([x * .94, edge(x) - .04]); }
    g.add(decal(poly([...top, ...bot]), 0, my, teeth, .005));
    g.add(decal(ellipse(ox * .62, oy * .36), 0, my - oy * .55, tongue, .0045));
    const ring = []; for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2; ring.push([Math.cos(a) * ox * 1.08, my + Math.sin(a) * oy * 1.06]); }
    line(ring, .015, .015, 0);
    return;
  }
  // sourire ouvert : bord du haut un peu creusé, fond arrondi
  const big = mood === 'grin', w = big ? .175 : mood === 'talk' ? .115 : .135, top = big ? .03 : .022, bot = big ? -.1 : mood === 'talk' ? -.065 : -.07;
  const edge = x => top - .026 * (1 - (x / w) ** 2);
  const sh = new T.Shape();
  sh.moveTo(-w, top); sh.quadraticCurveTo(0, top - .052, w, top);
  sh.bezierCurveTo(w * .9, bot * .9, -w * .9, bot * .9, -w, top);
  g.add(decal(sh, 0, my, cav, .003));
  // dents du haut, sans toucher les coins (grand sourire et parole)
  if (big || mood === 'talk') {
    const tw = w * .62, h = big ? .038 : .03, tp = [], bp = [];
    for (let k = 0; k <= 12; k++) { const x = -tw + 2 * tw * k / 12; tp.push([x, edge(x) - .004]); bp.unshift([x * .95, edge(x) - h]); }
    g.add(decal(poly([...tp, ...bp]), 0, my, teeth, .005));
  }
  g.add(decal(ellipse(w * .5, (top - bot) * .26), 0, my + bot * .6, tongue, .0045));
  // lèvre du haut et petites fossettes aux coins
  const lp = []; for (let k = 0; k <= 16; k++) { const x = -w + 2 * w * k / 16; lp.push([x, my + edge(x) + .003]); }
  line(lp, .012, .012);
  [-1, 1].forEach(s => line([[s * (w + .004), my + top - .022], [s * (w + .024), my + top + .004], [s * (w + .018), my + top + .028]], .009, .006));
}
function humanMood(g, sk, mood, R) {
  const ink = clay('#24181C', .5), browM = hairMat(shade(sk.hairColor || '#3B2A20', sk.hair === 'bald' ? -.1 : -.12)), m = new T.Group();
  [-1, 1].forEach(s => { const e = humanEye(m, s, sk, mood, ink); if (e && R) R.eyes.push(e); humanBrow(m, s, sk, mood, browM); });
  if (sk.face !== 'beard' || mood === 'wow' || mood === 'talk') humanMouth(m, sk, mood);
  g.add(m);
  if (R) R.moods[mood] = m;
  return m;
}
function humanFace(g, sk) {
  const skinC = sk.skin || '#F5D2BE', beard = sk.face === 'beard';
  // nez arrondi, un peu plus rosé
  g.add(mesh(sph(.12, 28, 20), skinMat(skinC, .14), [0, 2.035, headZ(0, 2.035) - .055], null, [1.18, .9, .86]));
  // joues roses
  const blush = keep(new T.MeshStandardMaterial({ color: lin('#FF6F8F'), roughness: 1, transparent: true, opacity: .26, depthWrite: false }));
  [-1, 1].forEach(s => g.add(decal(ellipse(.105, .062), .47 * s, 1.985, blush, .003, 16)));
  // taches de rousseur
  if (sk.freckles) { const fm = keep(new T.MeshStandardMaterial({ color: lin(shade(mix(skinC, '#8A4A2A', .5), -.05)), roughness: 1, transparent: true, opacity: .75, depthWrite: false }));
    [-1, 1].forEach(s => [[.36, 2.06], [.43, 2.02], [.5, 2.07], [.4, 1.97], [.55, 2.0], [.47, 1.95]].forEach(([fx, fy], k) => g.add(decal(ellipse(.014 - (k % 2) * .004, .012), fx * s, fy, fm, .004, 6)))); }
  const hair = hairMat(sk.hairColor || '#3B2A20');
  // moustache en deux mèches recourbées
  if (sk.face === 'mustache' || beard) [-1, 1].forEach(s => {
    const pts = [[.0, 1.93], [.08 * s, 1.925], [.16 * s, 1.9], [.21 * s, 1.92]].map(([px, py]) => [px, py, headZ(px, py) + .02]);
    g.add(mesh(taper(pts, .05, .022, 20, 10, .5), hair));
  });
  if (beard) {
    // barbe : coque autour de la mâchoire, rainurée comme les cheveux
    const bg = new T.SphereGeometry(1, 56, 28, 0, Math.PI * 2, Math.PI * .58, Math.PI * .42), p = bg.attributes.position, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z); v.multiplyScalar(1 + .025 * Math.abs(Math.sin(a * 14))); p.setXYZ(i, v.x, v.y, v.z); }
    bg.computeVertexNormals();
    g.add(mesh(bg, hair, HC, [.2, 0, 0], [.88, .75, .81]));
  }
}

/* ----- cheveux sculptés : coque qui épouse le crâne, mèches en relief ----- */
// Ligne d'implantation H(φ) : devant / côtés / derrière (φ = 0 devant, ±π derrière)
const hairline = (front, side, back) => { const a1 = (front - back) / 2, m = (front + back) / 2, a0 = (m + side) / 2, a2 = (m - side) / 2; return phi => a0 + a1 * Math.cos(phi) + a2 * Math.cos(2 * phi); };
// Mèches qui retombent sur le front (festons), favoris devant les oreilles
const fringe = (phi, n, depth, span) => Math.abs(phi) > span ? 0 : depth * (.5 + .5 * Math.cos(n * phi)) * Math.cos(phi / span * Math.PI / 2);
const burns = (phi, depth) => depth * Math.exp(-(((Math.abs(phi) - 1.3) / .1) ** 2));
const HAIR = {
  short: { T: .055, f: (d, phi) => d.y - (hairline(.6, .16, -.4)(phi) - fringe(phi, 9, .1, .95) - burns(phi, .3)) },
  spiky: { T: .05, f: (d, phi) => d.y - (hairline(.62, .2, -.35)(phi) - burns(phi, .25)) },
  curly: { T: .13, curls: .06, round: [.98, 1.0, .95], f: (d, phi) => d.y - hairline(.56, .12, -.38)(phi) },
  afro: { T: .3, curls: .07, round: [1.24, 1.2, 1.16], f: (d, phi) => d.y - hairline(.54, .08, -.4)(phi) },
  bowl: { T: .095, groove: 1.3, f: (d, phi) => d.y - hairline(.36, .02, -.32)(phi) },
  long: { T: .07, f: (d, phi) => d.y - (.62 - .14 * Math.exp(-(((Math.abs(phi) - .42) / .2) ** 2)) - .85 * smooth(.62, 1.15, Math.abs(phi)) - .5 * smooth(1.3, 1.8, Math.abs(phi))) },
  ponytail: { T: .05, f: (d, phi) => d.y - hairline(.6, .15, -.25)(phi) },
  bun: { T: .05, f: (d, phi) => d.y - hairline(.6, .14, -.3)(phi) },
  braids: { T: .05, f: (d, phi) => d.y - hairline(.6, .1, -.3)(phi) },
  pompadour: { T: .05, f: (d, phi) => d.y - (hairline(.7, .3, -.35)(phi) - burns(phi, .35)) },
  mohawk: { T: .05, groove: .6, f: d => Math.min(d.y - .05, .2 - Math.abs(d.x)) },
};
// Matériau qui cache la coque hors de la zone de cheveux (attribut « hm »)
function maskMat(m) {
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute float hm;\nvarying float vHm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vHm = hm;');
    sh.fragmentShader = 'varying float vHm;\n' + sh.fragmentShader.replace('void main() {', 'void main() {\n  if (vHm < 0.0) discard;');
  };
  m.customProgramCacheKey = () => 'hair-mask';
  return m;
}
const CURL = (k => Array.from({ length: 12 }, () => { const r = () => (k = (k * 16807) % 2147483647) / 2147483647, a = r() * 6.28, b = Math.acos(r() * 2 - 1), f = 34 + r() * 14; return [Math.cos(a) * Math.sin(b) * f, Math.cos(b) * f, Math.sin(a) * Math.sin(b) * f, r() * 6.28]; }))(11);
function hairShell(spec, mat) {
  const g = headGeo(160, 110), p = g.attributes.position, n = g.attributes.normal, N = p.count, hm = new Float32Array(N), col = new Float32Array(N * 3).fill(1);
  const v = new T.Vector3(), nn = new T.Vector3(), d = new T.Vector3(), amp = .034 * (spec.groove ?? 1);
  for (let i = 0; i < N; i++) {
    v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); d.copy(v).normalize();
    const phi = Math.atan2(d.x, d.z), f = spec.f(d, phi);
    hm[i] = f;   // signé : la limite (f = 0) reste lisse une fois interpolée
    if (f < -.08) continue;
    // mèches : sillons qui partent du sommet, plus marqués loin du sommet ; bord arrondi qui rejoint la peau
    const pc = Math.atan2(d.x, d.z + .3), ridge = Math.abs(Math.sin(pc * 15 + Math.sin(pc * 3) * .6)) ** .6 * .65 + Math.abs(Math.sin(pc * 6 + 1.3)) ** 1.4 * .35;
    const deep = smooth(.05, .5, 1 - d.y) * smooth(0, .12, f);
    let off = .004 + (spec.T - .004) * smooth(0, spec.curls ? .3 : .16, f), sh;
    if (spec.curls) {
      // boucles : bosses serrées (somme d'ondes dans plusieurs directions), creux assombris
      let nz = 0; for (const [kx, ky, kz, ph] of CURL) nz += Math.sin(kx * d.x + ky * d.y + kz * d.z + ph);
      const curl = smooth(-.15, .65, nz / CURL.length * 2.4);
      off += spec.curls * (curl - .5) * smooth(0, .2, f);
      sh = .66 + .34 * curl;
    } else { off += amp * (ridge - .5) * deep; sh = 1 - .3 * (1 - ridge) * deep; }
    v.addScaledVector(nn, Math.max(.003, off));
    if (spec.round) {
      // volume arrondi (afro) : on tire la coque vers un ellipsoïde autour de la tête
      const [rx, ry, rz] = spec.round, R = .86 / Math.sqrt((d.x / rx) ** 2 + (d.y / ry) ** 2 + (d.z / rz) ** 2), w = smooth(0, .3, f);
      if (R > v.length()) v.lerp(d.clone().multiplyScalar(R + (off - spec.T)), w);
    }
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = sh;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('hm', new T.BufferAttribute(hm, 1));
  g.setAttribute('color', new T.BufferAttribute(col, 3));
  g.computeVertexNormals();
  mat.vertexColors = true;
  const m = mesh(g, maskMat(mat), HC, null, HS);
  const dm = keep(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); maskMat(dm); m.customDepthMaterial = dm;
  return m;
}
// Volume rainuré (queue de cheval, chignon, tresses, banane) : sillons autour de l'axe, torsade possible
function grooved(n = 12, amp = .06, twist = 0, ws = 48, hs = 32) {
  const g = new T.SphereGeometry(1, ws, hs), p = g.attributes.position, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x) + v.y * twist; v.multiplyScalar(1 + amp * (Math.abs(Math.sin(a * n / 2)) ** .8 - .5) * (1 - Math.abs(v.y) ** 4)); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals();
  return g;
}
function humanHair(g, sk, R) {
  const t = sk.hair || 'short', c = sk.hairColor || '#3B2A20', m = hairMat(c);
  if (t === 'bald') return;
  if (HAIR[t]) g.add(hairShell(HAIR[t], hairMat(c, !!HAIR[t].curls)));
  if (t === 'long') {
    // longueurs derrière et mèches qui encadrent le visage
    g.add(mesh(grooved(26, .07, 0, 48, 32), m, [0, 1.78, -.32], null, [.92, .82, .5]));
    [-1, 1].forEach(s => g.add(mesh(taper([[.6 * s, 2.56, .3], [.84 * s, 2.3, .26], [.93 * s, 1.9, .12], [.9 * s, 1.42, -.02]], .12, .085, 28, 14, .35), m)));
  }
  if (t === 'bun') { g.add(mesh(grooved(10, .14, 2.4, 32, 24), m, [0, 2.92, -.26], null, [.27, .24, .27])); g.add(mesh(new T.TorusGeometry(.2, .035, 10, 32), clay('#8B6BB0', .5), [0, 2.82, -.24], [Math.PI / 2 - .3, 0, 0])); }
  if (t === 'mohawk') for (let k = 0; k < 7; k++) g.add(mesh(new T.ConeGeometry(.1, .36, 14), m, [0, 2.86 - Math.abs(k - 3) * .03, .5 - k * .17], [-.25 + k * .06, 0, 0]));
  if (t === 'pompadour') {
    g.add(mesh(grooved(16, .1, .3, 40, 28), m, [0, 2.84, .2], [.35, 0, Math.PI / 2], [.36, .64, .58]));
    g.add(mesh(grooved(14, .1, .3, 32, 24), m, [0, 2.97, .42], [.6, 0, Math.PI / 2], [.22, .44, .34]));
  }
  if (t === 'ponytail') {
    g.add(mesh(new T.TorusGeometry(.12, .045, 10, 28), clay('#FF4FA3', .5), [0, 2.74, -.64], [.35, 0, 0]));
    (R ? swayJoint(R, g, 0, 2.74, -.64, 55, 5, 1.8).in : g).add(mesh(taper([[0, 2.74, -.66], [0, 2.62, -.95], [0, 2.25, -1.02], [0, 1.95, -.9]], .17, .1, 28, 16, .3), m));
  }
  if (t === 'braids') [-1, 1].forEach(s => {
    const b = R ? swayJoint(R, g, .8 * s, 2.34, -.2, 70, 5, 1.4).in : g;
    for (let k = 0; k < 6; k++) b.add(mesh(grooved(6, .16, 0, 18, 12), m, [.8 * s, 2.28 - k * .15, -.2 + k * .015], [0, 0, (k % 2 ? .5 : -.5)], [.105, .11, .1]));
    b.add(mesh(sph(.065, 14, 10), gloss('#FBBF24', .2), [.8 * s, 1.36, -.12]));
  });
  if (t === 'spiky') for (let k = 0; k < 11; k++) {
    const a = (k / 10 - .5) * 2.3;
    g.add(mesh(new T.ConeGeometry(.13, .46, 12), m, [Math.sin(a) * .6, 2.8 - Math.abs(a) * .1, -.1 + Math.cos(a) * .22], [-.3, 0, -a * .55]));
  }
}
// Couvre-chefs taillés pour la grosse tête (calotte qui épouse le crâne)
function humanHat(g, a) {
  const c = a.color, t = a.type;
  if (t === 'cap' || t === 'beanie') {
    // coque du chapeau : même principe que les cheveux, côtes pour le bonnet
    const knit = t === 'beanie', hg = headGeo(96, 72), p = hg.attributes.position, n = hg.attributes.normal, hm = new Float32Array(p.count);
    const v = new T.Vector3(), nn = new T.Vector3(), d = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); d.copy(v).normalize();
      const phi = Math.atan2(d.x, d.z), f = d.y - (knit ? hairline(.5, .22, .05)(phi) : hairline(.56, .32, .18)(phi));
      hm[i] = f;
      if (f < -.08) continue;
      const rib = knit ? (Math.abs(Math.sin(phi * 22)) ** .6 - .5) * .03 : 0, cuff = knit ? .05 * (1 - smooth(.04, .12, f)) : 0;
      v.addScaledVector(nn, ((knit ? .1 : .085) + rib + cuff) * smooth(-.02, .04, f) + .004);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    hg.setAttribute('hm', new T.BufferAttribute(hm, 1));
    hg.computeVertexNormals();
    const m = knit ? fabric(c, .95) : clay(c, .55), hat = mesh(hg, maskMat(m), HC, null, HS);
    const dm = keep(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking })); maskMat(dm); hat.customDepthMaterial = dm;
    g.add(hat);
    if (knit) g.add(mesh(grooved(16, .25, 0, 24, 18), clay('#FFFFFF', 1), [0, 3.0, -.1], null, [.2, .2, .2]));
    else {
      g.add(mesh(sph(1, 40, 20), clay(c, .55), [0, 2.62, -.8], [.32, 0, 0], [.5, .05, .42]));        // visière à l'envers
      g.add(mesh(sph(.06, 14, 10), clay(shade(c, -.2), .5), [0, 2.84, -.05]));
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; g.add(mesh(sph(.018, 8, 6), clay(shade(c, -.35), .6), [Math.sin(a) * .5, 2.63, Math.cos(a) * .42 - .02])); }   // œillets
    }
  }
  if (t === 'robot' || t === 'helmet') {
    const m = t === 'robot' ? gloss(c, .15) : keep(new T.MeshPhysicalMaterial({ color: lin(c), transparent: true, opacity: .25, roughness: .05, clearcoat: 1 }));
    if (t === 'robot') { m.metalness = .6; studioMat(m, .85, .4); }
    g.add(mesh(headGeo(), m, [0, 2.14, 0], null, [1.04, .86, .88]));
    if (t === 'robot') g.add(mesh(sph(1, 40, 20), gloss('#15101C', .08), [0, 2.16, .36], null, [.8, .26, .5]));
  }
}
// Main : paume, quatre doigts un peu repliés, pouce vers l'avant (s = côté)
function hand(g, s, mat, at, rot = [0, 0, 0]) {
  const h = new T.Group();
  h.position.set(...at); h.rotation.set(...rot);
  h.add(mesh(sph(.14, 24, 18), mat, [0, 0, 0], null, [.82, 1.02, 1]));
  [-.072, -.024, .024, .072].forEach((fz, k) => {
    const len = k === 0 || k === 3 ? .08 : .1;
    h.add(capsule(.042, mat, [-.012 * s, -.09, fz], [-.035 * s, -.09 - len, fz * 1.05 + .01], 12));
  });
  h.add(capsule(.046, mat, [-.03 * s, -.01, .1], [-.075 * s, -.075, .16], 12));
  g.add(h);
  return h;
}
function buildHuman(sk, opts) {
  const g = new T.Group(), R = skeleton(g), B = R.body.in, HD = R.head.in, skinC = sk.skin || '#F5D2BE', skin = skinMat(skinC);
  const topC = sk.top || '#E07A3A', shirtC = sk.shirt || '#F4F1EA', pantsC = sk.pants || '#3F4A63', shoeC = sk.shoes || '#2B2B33';
  const top = sk.fit?.finish ? finishMat(topC, sk.fit.finish) : fabric(topC), shirt = fabric(shirtC), pants = fabric(pantsC, .9), shoes = clay(shoeC, .5);
  const trim = fabric(shade(topC, -.16)), cuffPants = fabric(shade(pantsC, -.12), .9);
  const sneak = sk.fit?.sneakers, sole = clay(sneak ? '#FFFFFF' : shade(shoeC, shoeC === '#F8F7F2' || shoeC === '#F4F1EA' ? -.15 : .35), .7);
  // jambes et chaussures (assis : cuisses vers l'avant, mollets qui tombent)
  const sit = !!opts.sit;
  [-1, 1].forEach((s, i) => {
    const fx = (sit ? .23 : .21) * s, fz = sit ? .68 : .08, F = R.legs[i].in, L = R.shins[i].in;
    if (sit) {
      L.add(capsule(.155, pants, [.21 * s, .52, 0], [.23 * s, .5, .5]));
      L.add(capsule(.145, pants, [.23 * s, .5, .5], [.23 * s, .2, .58]));
      L.add(mesh(new T.TorusGeometry(.15, .03, 10, 28), cuffPants, [.23 * s, .22, .58], [Math.PI / 2, 0, 0]));
    } else {
      L.add(capsule(.15, pants, [.21 * s, .2, 0], [.21 * s, .56, 0]));
      L.add(mesh(new T.TorusGeometry(.152, .032, 10, 28), cuffPants, [.21 * s, .21, 0], [Math.PI / 2, 0, 0]));   // revers
    }
    // chaussure : tige, semelle, bout renforcé, lacets
    F.add(mesh(sph(.19, 24, 16), shoes, [fx, .11, fz], null, [1, .56, 1.45]));
    F.add(mesh(sph(.2, 24, 12), sole, [fx, .045, fz + .01], null, [1.04, .2, 1.52]));
    F.add(mesh(sph(.12, 18, 12), clay(shade(shoeC, .12), .4), [fx, .085, fz + .17], null, [1.2, .5, .8]));
    if (sneak) [0, 1, 2].forEach(k => F.add(mesh(new T.CylinderGeometry(.012, .012, .13, 6), clay('#FFFFFF', .6), [fx, .19 - k * .012, fz + .02 + k * .055], [0, 0, Math.PI / 2])));
  });
  B.add(mesh(sph(.5, 32, 20), pants, [0, .6, 0], null, [1.02, .44, .8]));
  // torse trapu (veste + chemise au milieu), bande du bas, col
  const torso = mesh(sph(.57, 48, 32), top, [0, 1.02, 0], null, [1.02, 1, .82]);
  B.add(torso);
  let shirtMesh = null;
  const open = shirtC !== topC;
  if (open) {
    shirtMesh = mesh(sph(.57, 32, 24), shirt, [0, 1.0, .05], null, [.34, .95, .8]); B.add(shirtMesh);
    // col de chemise en pointes sous le menton
    [-1, 1].forEach(s => B.add(mesh(new T.ConeGeometry(.09, .2, 3), shirt, [.09 * s, 1.47, .33], [-.5, 0, s * 2.6], [1, 1, .35])));
  } else B.add(torsoRing(.66, .045, trim, .015));   // bande côtelée du bas
  // cou : comble l'espace quand la tête bouge
  B.add(mesh(new T.CylinderGeometry(.24, .3, .3, 24), skin, [0, 1.5, 0]));
  // bras, poignets et mains
  [-1, 1].forEach((s, i) => {
    const from = [.5 * s, 1.34, 0], to = sit ? [.56 * s, .88, .3] : [.7 * s, .86, .06];
    const A = stretchArm(R.arms[i], .14, top, from, to);
    const dir = new T.Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
    const cuff = mesh(new T.TorusGeometry(.142, .034, 10, 28), trim, [to[0] + dir.x * .02, to[1] + dir.y * .02, to[2] + dir.z * .02]);
    cuff.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir);
    A.add(cuff);
    const gl = sk.fit?.gloves ? clay(sk.fit.gloves, .6) : skin;
    if (sit) hand(A, s, gl, [.5 * s, .74, .42], [-.9, 0, 0]);
    else { const W = R.arms[i].wrist = joint(A, .73 * s, .74, .1); hand(W.in, s, gl, [.73 * s, .74, .1], [0, 0, s * .12]); }
  });
  // grosse tête large, oreilles avec creux
  const head = mesh(headGeo(), skin, HC, null, HS);
  HD.add(head);
  g.userData.headMesh = head;
  const longHair = sk.hair === 'long';
  if (!longHair) [-1, 1].forEach(s => {
    HD.add(mesh(sph(.17, 20, 16), skin, [.93 * s, 2.06, -.02], null, [.5, 1, .7]));
    HD.add(mesh(sph(.1, 16, 12), skinMat(skinC, .25), [.975 * s, 2.05, .01], null, [.32, .72, .45]));
  });
  S = surface([head]);
  const mood = opts.mood || 'happy';
  humanFace(HD, sk);
  humanMood(HD, sk, mood, R);
  if (opts.live) ['happy', 'grin', 'wow'].forEach(m => { if (!R.moods[m]) humanMood(HD, sk, m, R).visible = false; });
  const accs = opts.accs || {};
  // sous une casquette ou un bonnet, les longueurs restent visibles (pas les gros volumes du dessus)
  const capped = accs.head && ['beanie', 'robot', 'cap'].includes(accs.head.type);
  if (!capped || (accs.head.type !== 'robot' && ['short', 'long', 'bowl', 'ponytail', 'braids'].includes(sk.hair || 'short'))) humanHair(HD, sk, R);
  if (accs.eyes) eyeAcc(HD, accs.eyes, 'human');
  if (accs.ears) { const eg = new T.Group(); eg.position.set(...HC); earAcc(eg, accs.ears, .72, 'human'); HD.add(eg); }
  const ht = accs.head && accs.head.type;
  if (['cap', 'beanie', 'robot', 'helmet'].includes(ht)) { humanHat(HD, accs.head); }
  else if (accs.head) {
    const h = new T.Group(), t = accs.head.type;
    headAcc(h, accs.head, TOP.human, 'human');
    const lift = { beret: .06, halo: .05, bob: .08, fedora: .04 }[t] || 0, w = HAT_W.human;
    h.scale.set(w, 1, w);
    h.position.y = lift;
    HD.add(h);
  }
  if (accs.neck) { S = surface([torso]); neckAcc(B, accs.neck, 'human'); }
  if (sk.fit) outfit(B, sk, torso, shirtMesh, R);
  else if (open) { S = surface([torso, shirtMesh]); [0.9, 1.06, 1.22].forEach(y => B.add(mesh(sph(.028, 12, 8), clay(shade(shirtC, -.25), .4), [0, y, S.z(0, y) + .008]))); }
  g.userData.human = true;
  return g;
}

/* ---------- matières « spectacle » ----------
   Horloge partagée par toutes les matières animées, et reflets de studio calculés dans le
   shader (boîtes à lumière + touches roses et bleues) : or, chrome et miroirs sans texture. */
const TIME = { value: 0 }, BEAT = { value: 0 }, VIEWH = { value: 600 };   // VIEWH : hauteur de l'image en pixels (taille des particules)
const LIT = 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );';
function patch(m, key, o) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uTime: TIME, uBeat: BEAT }, o.uniforms || {});
    const base = 'uniform float uTime;\nuniform float uBeat;\nvarying vec3 vObj;\n', ref = '#include <begin_vertex>';
    sh.vertexShader = base + (o.vpars || '') + '\n' + sh.vertexShader.replace(ref, ref + '\n  vObj = position;\n' + (o.vert || ''));
    sh.fragmentShader = base + (o.pars || '') + '\n' + sh.fragmentShader.replace(LIT, (o.frag || '') + '\n  ' + LIT);
  };
  m.customProgramCacheKey = () => key;
  return m;
}
const STUDIO = `
vec3 studio(vec3 d) {
  vec3 c = mix(vec3(.13,.09,.19), vec3(.52,.57,.80), smoothstep(-.3, .95, d.y));
  c = mix(c, vec3(.36,.23,.17), smoothstep(-.1, -.85, d.y));
  c += vec3(2.4) * smoothstep(.07, .0, abs(d.x + .55) - .16) * smoothstep(.09, .0, abs(d.y - .34) - .34);
  c += vec3(1.15,1.05,1.35) * smoothstep(.08, .0, abs(d.x - .74) - .07) * smoothstep(.1, .0, abs(d.y - .15) - .5);
  c += vec3(1.7) * smoothstep(.16, .0, length(d.xz * vec2(.7, 1.)) - .22) * step(.5, d.y);
  c += vec3(1.,.22,.62) * .55 * smoothstep(.45, .0, length(d - vec3(.86,-.32,-.4)) - .12);
  c += vec3(.12,.6,1.) * .55 * smoothstep(.45, .0, length(d - vec3(-.88,-.2,-.42)) - .12);
  return c;
}`;
// Ajoute les reflets de studio à une matière (k : force, own : part de la couleur propre gardée)
const studioMat = (m, k = 1, own = .45) => patch(m, 'studio', { uniforms: { uK: { value: k }, uOwn: { value: own } }, pars: 'uniform float uK;\nuniform float uOwn;\n' + STUDIO, frag: `
  vec3 sV = normalize(vViewPosition); float sF = pow(1. - clamp(dot(normal, sV), 0., 1.), 4.);
  outgoingLight = outgoingLight * uOwn + studio(reflect(-sV, normal)) * mix(diffuseColor.rgb * 1.25, vec3(1.), sF * .55) * uK;` });
// Matières de veste : paillettes, métal, cuir
function finishMat(c, f) {
  if (f === 'leather') return studioMat(gloss(c, .32), .16, 1);
  const m = keep(new T.MeshPhysicalMaterial({ color: lin(c), metalness: f === 'metal' ? .75 : .55, roughness: f === 'metal' ? .28 : .38, clearcoat: .5, clearcoatRoughness: .3 }));
  if (f === 'sequin') return sequinMat(m, c);
  return studioMat(m, .82, .42);
}
// Paillettes : petites écailles qui s'allument chacune à son tour quand le personnage bouge
const sequinMat = (m, c) => patch(m, 'sequin', { uniforms: { uSpark: { value: lin(mix(c, '#FFFFFF', .72)) } }, pars: 'uniform vec3 uSpark;\n' + STUDIO + `
float h31(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`, frag: `
  vec2 q = vec2(atan(vObj.x, vObj.z) * 13., vObj.y * 34.); q.x += mod(floor(q.y), 2.) * .5;
  vec2 id = floor(q), f = fract(q) - .5; float disk = smoothstep(.52, .36, length(f));
  float r1 = h31(vec3(id, 1.)), r2 = h31(vec3(id, 7.));
  vec3 nn = normalize(normal + (vec3(r1, r2, .5) - .5) * .75), sV = normalize(vViewPosition);
  vec3 env = studio(reflect(-sV, nn));
  float tw = pow(max(0., sin(uTime * (1.2 + r1 * 2.) + r2 * 40.)), 14.);
  outgoingLight = outgoingLight * mix(.55, .8, disk) + diffuseColor.rgb * env * 1.05 * disk + uSpark * (smoothstep(1.4, 2.6, env.g) * .9 + tw * .8) * disk;` });
const glowMat = c => keep(new T.MeshStandardMaterial({ color: lin(c), emissive: lin(c), emissiveIntensity: .9 }));
// Anneau ajusté au torse (sphère r .57 centrée en y 1.02, échelle 1.02 × .82)
function torsoRing(y, tube, mat, pad = .012) {
  const r = Math.sqrt(Math.max(.01, .57 * .57 - (y - 1.02) ** 2));
  return mesh(new T.TorusGeometry(1, tube, 12, 64), mat, [0, y, 0], [Math.PI / 2, 0, 0], [r * 1.02 + pad, r * .82 + pad, 1]);
}
function star(r, depth) {
  const sh = new T.Shape();
  for (let k = 0; k < 10; k++) { const an = Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * .45 : r; k ? sh.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : sh.moveTo(Math.cos(an) * rr, Math.sin(an) * rr); }
  return new T.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: .01, bevelSize: .01, bevelSegments: 2 });
}
// Objet tenu en main : il reste droit quand le bras se lève
function holdProp(R, i, fn) { const A = R.arms[i]; if (A.wrist) { A.wrist.prop = true; fn(A.wrist.in); } else fn(A.fore || A.in); }
// Micro de scène tenu dans la main droite (il suit le bras)
function micProp(A, c) {
  const metal = finishMat(c || '#2A2A33', 'metal');
  A.add(mesh(new T.CylinderGeometry(.065, .042, .46, 16), metal, [.72, .9, .24], [-.4, 0, -.1]));
  A.add(mesh(sph(.15, 28, 20), studioMat(keep(new T.MeshPhysicalMaterial({ color: lin('#C9CED6'), metalness: .9, roughness: .35, bumpMap: grain(), bumpScale: .03 })), .7, .5), [.75, 1.16, .33]));
  A.add(mesh(new T.TorusGeometry(.15, .02, 8, 28), metal, [.75, 1.1, .32], [Math.PI / 2 - .4, 0, 0]));
}
// Détails de tenue des skins haut de gamme (g : le buste ; les pièces des membres suivent leur articulation)
function outfit(g, sk, torso, shirtMesh, R) {
  const f = sk.fit, parts = [torso]; if (shirtMesh) parts.push(shirtMesh);
  S = surface(parts);
  if (f.lapels) {
    const m = f.lapelFinish ? finishMat(f.lapels, f.lapelFinish) : gloss(f.lapels, .3);
    [-1, 1].forEach(s => { const x = .17 * s, y = 1.27; g.add(mesh(new T.BoxGeometry(.11, .46, .04), m, [x, y, S.z(x, y) + .005], [-.25, s * .1, -s * .38])); });
  }
  if (f.buttons) [0.86, 1.02, 1.18].forEach(y => g.add(mesh(sph(.035, 12, 8), gloss(f.buttons, .2), [0, y, S.z(0, y) + .01])));
  if (f.stripes) { const m = clay(f.stripes, .7); [.92, 1.08].forEach(y => g.add(torsoRing(y, .028, m))); [-1, 1].forEach((s, i) => R.arms[i].in.add(capsule(.032, m, [.55 * s, 1.36, .1], [.74 * s, .9, .17]))); }
  if (f.belt) {
    const m = f.beltFinish === 'leather' ? gloss(f.belt, .35) : finishMat(f.belt, 'metal');
    g.add(torsoRing(.66, .055, m, .02));
    const z = S.z(0, .66) + .05;
    g.add(mesh(new T.BoxGeometry(.24, .16, .05), finishMat(f.buckle || '#FBBF24', 'metal'), [0, .66, z]));
    if (f.buckleGem) g.add(mesh(sph(.045, 16, 12), gloss(f.buckleGem, .05), [0, .66, z + .035]));
  }
  if (f.trim) { const m = f.trimGlow === false ? finishMat(f.trim, 'metal') : glowMat(f.trim); g.add(torsoRing(1.47, .025, m, .01)); g.add(torsoRing(.6, .025, m, .03)); [-1, 1].forEach((s, i) => (R.arms[i].fore || R.arms[i].in).add(mesh(new T.TorusGeometry(.15, .022, 8, 24), m, [.7 * s, .87, .06], [Math.PI / 2 - .3, 0, s * .3]))); }
  if (f.pin) { const y = 1.3, x = -.27; g.add(mesh(star(.09, .025), finishMat(f.pin, 'metal'), [x, y, S.z(x, y) + .01])); }
  if (f.earrings) { const m = finishMat(f.earrings, 'metal'); [-1, 1].forEach(s => { const j = swayJoint(R, R.head.in, .95 * s, 1.91, .02, 90, 5, 1.6); j.in.add(mesh(new T.TorusGeometry(.07, .016, 8, 24), m, [.95 * s, 1.84, .02], [0, Math.PI / 2, 0])); }); }
  if (f.sneakers) [-1, 1].forEach((s, i) => R.legs[i].in.add(mesh(sph(.06, 16, 10), clay(f.sneakers, .5), [.21 * s + .175 * s, .12, .1], null, [.25, .7, 1.6])));   // bande sur le côté
  if (f.cape) {
    const m = velvet(f.cape), C = swayJoint(R, g, 0, 1.55, -.2, 42, 6, 1.5).in; m.side = T.DoubleSide;
    C.add(mesh(new T.CylinderGeometry(.6, .95, 1.25, 40, 1, true, Math.PI / 2 + .25, Math.PI - .5), m, [0, .9, -.08]));
    g.add(mesh(new T.CylinderGeometry(.56, .62, .22, 40, 1, true, Math.PI / 2 - .05, Math.PI + .1), m, [0, 1.6, -.06]));   // col montant
    if (f.capeTrim) C.add(mesh(new T.TorusGeometry(.95, .03, 8, 48, Math.PI - .5), finishMat(f.capeTrim, 'metal'), [0, .28, -.08], [Math.PI / 2, 0, Math.PI + .25]));
  }
  if (f.prop === 'mic') holdProp(R, 1, W => micProp(W, f.propColor));
  if (f.prop === 'guitar') {
    const wood = gloss(f.propColor || '#C2410C', .25), gtr = new T.Group();
    gtr.add(mesh(sph(.3, 32, 20), wood, [0, 0, 0], null, [1, 1.1, .32]));
    gtr.add(mesh(sph(.24, 32, 20), wood, [0, .34, 0], null, [1, 1, .32]));
    gtr.add(mesh(new T.CylinderGeometry(.08, .08, .02, 24), matte('#1E1A22'), [0, .18, .1], [Math.PI / 2, 0, 0]));
    gtr.add(mesh(new T.BoxGeometry(.09, .9, .05), matte('#3B2A20'), [0, .95, .02]));
    gtr.add(mesh(new T.BoxGeometry(.13, .2, .05), matte('#1E1A22'), [0, 1.48, .02]));
    gtr.scale.setScalar(1.3); gtr.position.set(-.12, .74, .66); gtr.rotation.set(.1, 0, -1.05);
    g.add(gtr);
    g.add(capsule(.03, clay(f.strap || '#1E1A22', .6), [.45, 1.45, .3], [-.42, .72, .45]));
  }
}
// Boîte englobante, sans les effets (étincelles, halos…) qui débordent volontairement
function boxOf(o, box = new T.Box3()) {
  if (o.userData.fx || !o.visible) return box;
  if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
  o.children.forEach(k => boxOf(k, box));
  return box;
}
// Cadre la caméra sur une boîte (personnage entier, tête seule…)
function fitCamera(cam, box, pad, up = .04, padY = pad) {
  const size = box.getSize(new T.Vector3()), c = box.getCenter(new T.Vector3());
  const t = Math.tan(T.MathUtils.degToRad(cam.fov / 2));
  const dist = Math.max(size.y / (2 * t) * padY, size.x / (2 * t * cam.aspect) * pad) + size.z / 2;
  cam.position.set(c.x, c.y + size.y * up, c.z + dist);
  cam.lookAt(c.x, c.y, c.z);
  cam.updateProjectionMatrix();
}
// Lumières communes aux images fixes et à la 3D en direct (réglées pour garder des couleurs franches)
const EXPO = .77;
// jour (par défaut), soir ou nuit : mêmes lampes, autres couleurs. La nuit, l'appoint devient le feu de camp
const LUM = {
  jour: { hemi: [0xDDEBFF, 0xE2CDB6, .45], key: [0xFFF1E0, 1.14, -3, 5, 5], fill: [0xFFFFFF, .22, 3, 1.5, 4], rim: [0xFFFFFF, .45], rim2: [0xE4DCFF, .3] },
  soir: { hemi: [0xFFD9BC, 0xC99A86, .42], key: [0xFFD0A0, 1.12, -4, 3.4, 4.4], fill: [0xFFA25C, .34, 3, .8, 4], rim: [0xFFB27A, .7], rim2: [0xB79BE8, .5] },
  nuit: { hemi: [0x9FB2FF, 0x6A5A8A, .4], key: [0xC9D6FF, .66, -2.4, 5, 5], fill: [0xFF9A48, .74, 3.4, .6, 3.4], rim: [0xFFCB8A, .85], rim2: [0x8FA6FF, .6] },
};
function lights(scene, res, heure) {
  const L = LUM[heure] || LUM.jour;
  scene.add(new T.HemisphereLight(...L.hemi));
  const key = new T.DirectionalLight(L.key[0], L.key[1]); key.position.set(...L.key.slice(2));
  key.castShadow = true; key.shadow.mapSize.set(res, res); key.shadow.bias = -.0003; key.shadow.normalBias = .02; key.shadow.radius = 3;
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4, bottom: -1, near: .5, far: 20 });
  scene.add(key);
  const fill = new T.DirectionalLight(L.fill[0], L.fill[1]); fill.position.set(...L.fill.slice(2)); scene.add(fill);
  const rim = new T.DirectionalLight(...L.rim); rim.position.set(1, 3, -4); scene.add(rim);
  const rim2 = new T.DirectionalLight(...L.rim2); rim2.position.set(-3.5, 2.5, -2); scene.add(rim2);   // contre-jour froid : reflets sur les cheveux
  key.userData.feu = heure === 'nuit' ? fill : null;
  return key;
}
const castAll = ch => ch.traverse(o => { if (!o.isMesh) return; let q = o, fx = false; while (q && q !== ch) { if (q.userData.fx) { fx = true; break; } q = q.parent; } o.castShadow = o.receiveShadow = !fx && !o.material.transparent; });
let softTex = null;
function softShadow(w = 2.6, d = 1.3, a = .35) {
  if (!softTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(40,30,60,1)'); gr.addColorStop(1, 'rgba(40,30,60,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    softTex = new T.CanvasTexture(c);
  }
  return mesh(new T.PlaneGeometry(w, d), keep(new T.MeshBasicMaterial({ map: softTex, transparent: true, opacity: a, depthWrite: false })), [0, .005, 0], [-Math.PI / 2, 0, 0]);
}
// Les programmes graphiques compilés sont gardés d'une image à l'autre (sinon chaque rendu recompile tout)
const kept = new Set();
function clean(r, list) {
  for (const o of list) {
    try { if (o.isMaterial) { const ps = r.properties.get(o).programs; if (ps && ps.forEach) ps.forEach(pr => { if (!kept.has(pr)) { kept.add(pr); pr.usedTimes++; } }); } o.dispose(); } catch (e) {}
  }
  list.length = 0;
}
function headFrame(ch) {
  // Cadre sur le visage : la largeur de la tête, et en hauteur jusqu'au sommet du chapeau
  const box = ch.userData.headBox ? ch.userData.headBox.clone().applyMatrix4(ch.matrixWorld) : new T.Box3().setFromObject(ch.userData.headMesh);
  if (ch.userData.headBox) return box;
  let topY = box.max.y;
  ch.traverse(o => { if (o.isMesh) { const b = new T.Box3().setFromObject(o); if (b.min.y > 1.3) topY = Math.max(topY, b.max.y); } });
  box.max.y = Math.min(topY, box.max.y + .45);
  box.min.y += .15;
  return box;
}
function renderHuman(r, sk, opts, W, H) {
  const head = !!opts.head, lying = !!opts.lying;
  const scene = new T.Scene();
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = EXPO;
  lights(scene, 2048);
  TIME.value = opts.time ?? 3.1; BEAT.value = .6; VIEWH.value = H;
  const ch = build(sk, opts), R = ch.userData.rig;
  if (R && !head && !lying && !opts.sit) setPose(R, opts.dance ? DANCES[opts.dance](opts.beat || 0) : POSES[opts.pose || (opts.mood === 'sad' ? 'down' : sk.pose) || 'stand'] || POSE0);
  if (R) R.tick.forEach(f => f(TIME.value, 6.2, 0));
  const pivot = new T.Group(); pivot.add(ch);
  if (lying) { ch.position.y = -1.4; pivot.rotation.set(.35, 0, Math.PI / 2 - .06); }
  else ch.rotation.set(0, opts.turn ?? (head ? -.22 : sk.turn ?? -.22), 0);
  castAll(ch);
  scene.add(pivot);
  pivot.updateMatrixWorld(true);
  if (head && R && R.aura) R.aura.visible = false;   // petit avatar : le visage seul
  const box = head ? headFrame(ch) : boxOf(pivot);
  if (!head && !lying && !opts.sit) { scene.add(softShadow()); box.min.y = Math.min(box.min.y, 0); if (R) { const mx = Math.max(-box.min.x, box.max.x); box.min.x = -mx; box.max.x = mx; } }
  const cam = new T.PerspectiveCamera(22, W / H, .1, 60);
  fitCamera(cam, box, head ? 1.02 : 1.1);
  r.setClearColor(0, 0);
  r.render(scene, cam);
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  out.getContext('2d').drawImage(r.domElement, 0, 0);
  clean(r, trash);
  r.toneMapping = CFG.tm === 'aces' ? T.ACESFilmicToneMapping : T.NoToneMapping; r.toneMappingExposure = CFG.exp;
  return { url: out.toDataURL('image/webp', opts.quality || .92) };
}

/* ---------- danses (b : temps musical, en battements) ---------- */
const si = x => Math.sin(x * Math.PI), hit = b => 1 - Math.abs(si(b));   // hit : 1 pile sur le temps
const snap = (x, n = 1) => { const k = Math.floor(x * n), f = x * n - k; return (k + smooth(0, .35, f)) / n; };   // mouvement par à-coups
const flip = b => { const k = Math.floor(b), f = smooth(0, .4, b - k); return (k % 2 ? 1 : -1) * (2 * f - 1); };   // va-et-vient sec de -1 à 1
const DANCES = {
  idle: b => { const s = si(b / 2), k = hit(b); return { dip: .012 + .022 * k, hip: .035 * s, body: [0, .06 * s, -.04 * s], head: [.05 * k - .02, .08 * si(b / 4), .06 * s], L: [.13 + .05 * k, .1 * s, 0], R: [.13 + .05 * k, -.1 * s, 0] }; },
  groove: b => { const s = flip(b), k = hit(b); return { x: .13 * s, dip: .05 * k, hip: .05 * s, turn: .16 * s, body: [.03, .1 * s, -.09 * s], head: [.12 * k - .05, -.1 * s, .1 * s], L: [.35 + .25 * k, .75 * s, 0], R: [.35 + .25 * k, -.75 * s, 0], fl: s > 0 ? .06 * (1 - k) : 0, fr: s < 0 ? .06 * (1 - k) : 0 }; },
  disco: b => { const up = flip(b), k = hit(b), sp = smooth(6, 7.6, b % 8); return { dip: .04 * k, hip: -.09 * up, turn: sp * Math.PI * 2, body: [-.04, -.18 * up, .1 * up], head: [-.1 * Math.max(0, up), .15 * up, -.1 * up], L: [.5 + .1 * k, .2, 0], R: [1.15 + .85 * up, .4 - .3 * up, 0] }; },
  robot: b => { const q = snap(b, 1), a = Math.floor(q) % 4, f = smooth(0, 1, q % 1), P = [[1.2, .1, 0], [.2, 1.55, 0], [1.95, .1, 0], [.15, 0, 0]], m = (i, o) => P[(i + o) % 4].map((v, k) => v + (P[(i + o + 1) % 4][k] - v) * f); return { dip: .03 * hit(b), body: [0, .28 * si(q / 2), 0], head: [0, -.42 * si(q / 2 + .25), .08 * si(q)], L: m(a, 0), R: m(a, 2), fl: a % 2 ? .05 * (1 - f) : 0, fr: a % 2 ? 0 : .05 * (1 - f) }; },
  headbang: b => { const k = hit(b), s = si(b / 4); return { dip: .07 * k, hip: .06 * s, body: [.18 * k - .1, .08 * s, -.05 * s], head: [.5 * k - .22, 0, .1 * s], L: [1.85 + .15 * k, .15, 0], R: [.5, .9 + .35 * k, .2], fl: .03 * k }; },
  jump: b => { const u = Math.abs(si(b)), k = hit(b); return { y: .42 * u, dip: .16 * Math.max(0, k - .55) / .45, body: [-.05 * u, 0, .05 * si(b / 2)], head: [-.12 * u, 0, .06 * si(b / 2)], L: [1.05 + .95 * u, .05, 0], R: [1.05 + .95 * u, .05, 0], fl: .05 * u, fr: .05 * u }; },
  twist: b => { const s = si(b), k = Math.abs(si(b / 4)); return { dip: .05 + .1 * k, turn: .38 * s, body: [.06, -.55 * s, 0], head: [-.05, .3 * s, .05 * s], L: [.5, .9 + .5 * s, 0], R: [.5, .9 - .5 * s, 0], hip: .04 * s }; },
  float: b => ({ y: .2 + .07 * si(b / 3), hip: 0, turn: .12 * si(b / 5), body: [-.05 + .04 * si(b / 3 + .4), .08 * si(b / 4), .05 * si(b / 4)], head: [-.06 + .05 * si(b / 3), .12 * si(b / 5), .06 * si(b / 4 + .3)], L: [.85 + .2 * si(b / 3 + .2), .15, 0], R: [.85 + .2 * si(b / 3 + .5), .15, 0], fl: .03 + .03 * si(b / 3), fr: .03 - .03 * si(b / 3) }),
  egypt: b => { const s = flip(b / 2), k = hit(b); return { x: .1 * s, dip: .03 * k, turn: .5 * s, body: [0, .12 * s, 0], head: [0, -.35 * s, .03], L: s > 0 ? [.25, 1.6 + .15 * k, .9] : [.5, -.7, 0], R: s > 0 ? [.5, -.7, 0] : [.25, 1.6 + .15 * k, .9], fl: s > 0 ? .07 * (1 - k) : 0, fr: s < 0 ? .07 * (1 - k) : 0 }; },
  rap: b => { const s = flip(b), k = hit(b); return { dip: .06 + .06 * k, hip: .06 * s, turn: .22 * s, body: [.12 * k, .14 * s, -.06 * s], head: [.16 * k - .06, -.12 * s, .08 * s], L: [.4, 1.1 + .5 * s, .3], R: [-.45, 1.6, 0], fl: s > 0 ? .05 * (1 - k) : 0, fr: s < 0 ? .05 * (1 - k) : 0 }; },
  wave: b => { const k = hit(b); return { dip: .02 * k, hip: -.04, body: [0, 0, .07], head: [0, .08, -.1 + .03 * si(b)], L: [.15, .05, 0], R: [1.8 + .26 * si(b * 2), .15, 0] }; },
  sing: b => { const s = si(b / 2), k = hit(b); return { dip: .03 * k, hip: .05 * s, body: [-.08 - .05 * k, .1 * s, -.06 * s], head: [-.14 + .08 * k, .06, .1 * s], L: [1.3 + .55 * si(b / 4), .3, 0], R: [-.5, 1.66, 0] }; },
  scratch: b => { const s = si(b * 2), k = hit(b); return { dip: .04 * k, body: [.12, .06 * si(b / 2), 0], head: [.14 * k, .1 * si(b / 2), -.1], L: [.25, 1.25 + .16 * s, 0], R: [.2 + .15 * si(b), 1.2 - .1 * s, 0] }; },
  victory: b => { const u = Math.abs(si(b)), k = hit(b), sp = smooth(1, 2, b % 4); return { y: .5 * u, dip: .17 * Math.max(0, k - .55) / .45, turn: sp * Math.PI * 2, body: [-.08 * u, 0, 0], head: [-.16 * u, 0, 0], L: [1.98, .05, 0], R: [1.98, .05, 0] }; },
  sad: b => ({ dip: .05, body: [.12, 0, .02 * si(b / 4)], head: [.24 + .03 * si(b / 4), .1 * si(b / 6), .05], L: [.04, .12, 0], R: [.04, .12, 0] }),
};

/* ---------- scène : vinyle géant qui tourne ---------- */
function vinylStage(col = '#FFC21A') {
  const g = new T.Group(), disc = new T.Group(), base = gloss('#3B2296', .35);
  g.add(mesh(new T.CylinderGeometry(1.52, 1.6, .16, 72), base, [0, -.24, 0]));
  g.add(mesh(new T.TorusGeometry(1.53, .035, 12, 90), glowMat(col), [0, -.16, 0], [Math.PI / 2, 0, 0]));
  // ampoules de scène autour du socle : elles s'allument une sur deux, au tempo
  const on = patch(keep(new T.MeshStandardMaterial({ color: lin('#FFF3D9'), roughness: .4 })), 'bulb', { pars: '', frag: 'outgoingLight = mix(vec3(.55,.32,.12), vec3(1.6,1.25,.7), step(.5, fract(floor(uTime * 1.9 + vObj.x * 0.) * .5)));' });
  const off = patch(keep(new T.MeshStandardMaterial({ color: lin('#FFF3D9'), roughness: .4 })), 'bulb2', { pars: '', frag: 'outgoingLight = mix(vec3(1.6,1.25,.7), vec3(.55,.32,.12), step(.5, fract(floor(uTime * 1.9 + vObj.x * 0.) * .5)));' });
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; g.add(mesh(sph(.045, 12, 8), k % 2 ? on : off, [Math.sin(a) * 1.575, -.255, Math.cos(a) * 1.575])); }
  // disque : sillons et reflets tournants, étiquette de couleur
  const vin = patch(keep(new T.MeshStandardMaterial({ color: lin('#17131F'), roughness: .42 })), 'vinyl', { uniforms: { uCol: { value: lin(col) } }, pars: 'uniform vec3 uCol;', frag: `
    float r = length(vObj.xz), an = atan(vObj.x, vObj.z);
    float gr = .5 + .5 * sin(r * 150.), lab = 1. - step(.47, r);
    float sh = pow(abs(cos(an * 1. + uTime * 1.6)), 26.) + pow(abs(cos(an * 1. + uTime * 1.6 + 1.9)), 40.) * .6;
    outgoingLight = outgoingLight * (.75 + .3 * gr) + vec3(.42,.38,.62) * sh * (.35 + .4 * gr) * (1. - lab) * step(r, 1.4);
    outgoingLight = mix(outgoingLight, uCol * (.62 + .35 * step(.5, fract(an / 6.2832 * 6.))) , lab);` });
  disc.add(mesh(new T.CylinderGeometry(1.42, 1.42, .1, 96, 1), vin, [0, -.055, 0]));
  g.add(disc);
  g.userData.disc = disc;
  return g;
}

/* ---------- 3D en direct ----------
   Une seule scène vivante à la fois : le canevas se pose par-dessus l'image fixe, qui reste
   dessous tant que la première image n'est pas prête (et reprend la place si l'appareil rame). */
const LV = { r: null, cur: null, slow: false, dead: false };
const FORCE = /[?&]live3d\b/.test(location.search);
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function liveRenderer() {
  if (LV.r) return LV.r;
  try {
    const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.outputEncoding = T.sRGBEncoding; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = EXPO;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    r.domElement.className = 'live3d'; r.domElement.setAttribute('aria-hidden', 'true');
    r.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); LV.dead = true; stopLive(); });
    r.domElement.addEventListener('webglcontextrestored', () => { LV.dead = false; });
    LV.r = r;
  } catch (e) { LV.dead = true; }
  return LV.r;
}
function stopLive() {
  const L = LV.cur; if (!L) return;
  LV.cur = null;
  cancelAnimationFrame(L.raf); L.ro?.disconnect(); L.io?.disconnect();
  L.host.classList.remove('is-live'); LV.r.domElement.remove();
  L.off.forEach(f => f());
  clean(LV.r, L.res);
}
function live(host, sk, opts = {}) {
  stopLive();
  if (!ok || !host || LV.dead || (LV.slow && !FORCE) || (calm() && !FORCE)) return null;
  const r = liveRenderer(); if (!r) return null;
  const n0 = trash.length, scene = new T.Scene(), turn = new T.Group(), rest = opts.turn ?? sk.turn ?? -.22;
  let ch, stage = null;
  const key = lights(scene, 1024, opts.heure), feu = key.userData.feu;
  try {
    ch = build(sk, Object.assign({}, opts, { live: true, head: false, sit: false, lying: false }));
    if (opts.stage) { stage = vinylStage(typeof opts.stage === 'string' ? opts.stage : undefined); const k = sk.podium || .85; stage.scale.set(k, 1, k); }
    else scene.add(softShadow());
  } catch (e) { console.warn('blobs3d', e); clean(r, trash.splice(n0)); return null; }
  const R = ch.userData.rig; if (!R) { clean(r, trash.splice(n0)); return null; }
  castAll(ch); turn.add(ch); turn.rotation.y = rest; scene.add(turn);
  if (stage) { stage.traverse(o => { if (o.isMesh) o.receiveShadow = true; }); scene.add(stage); }
  // même cadrage que l'image fixe, avec de la marge autour pour sauter et lever les bras
  setPose(R, POSES[opts.pose || sk.pose || 'stand']); scene.updateMatrixWorld(true);
  const box = boxOf(turn), mx = Math.max(-box.min.x, box.max.x); box.min.x = -mx; box.max.x = mx; box.min.y = 0; if (stage) boxOf(stage, box);
  const cam = new T.PerspectiveCamera(22, 1, .1, 60), m = Object.assign({ x: .4, top: .34, bottom: .06 }, opts.room);
  const cv = r.domElement; Object.assign(cv.style, { position: 'absolute', left: `${-m.x * 100}%`, top: `${-m.top * 100}%`, width: `${(1 + 2 * m.x) * 100}%`, height: `${(1 + m.top + m.bottom) * 100}%`, maxWidth: 'none', touchAction: 'pan-y' });
  const L = LV.cur = { host, sk, opts, raf: 0, res: trash.splice(n0), off: [], t: 0, last: 0, yaw: 0, vyaw: 0, hold: 0, dance: 'idle', until: 0, prev: null, mix: 1, pose: null, blink: 1.2, n: 0, sum: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), mood: opts.mood || 'happy', shown: true, m: {} };
  const bpm = opts.bpm || 112, sig = sk.dance || 'groove';
  const size = () => {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    r.setPixelRatio(L.dpr); r.setSize(W * (1 + 2 * m.x), H * (1 + m.top + m.bottom), false);
    cam.aspect = W / H; fitCamera(cam, box, opts.pad || 1.1, opts.up ?? (stage ? .22 : .04), opts.padY);
    let dy = 0; if (opts.feet) { cam.clearViewOffset(); cam.updateMatrixWorld(); dy = ((1 - new T.Vector3(0, 0, 0).project(cam).y) / 2 - opts.feet) * H; }   // pieds posés toujours à la même hauteur
    cam.setViewOffset(W, H, -W * m.x, -H * m.top + dy, W * (1 + 2 * m.x), H * (1 + m.top + m.bottom));
  };
  const setMood = md => { if (L.mood === md || !R.moods[md]) return; Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === md; }); L.mood = md; };
  const play = (name, beats = 8) => { const n = DANCES[name] ? name : 'groove'; if (L.dance !== n) { L.prev = L.pose; L.mix = 0; } L.dance = n; L.b0 = L.t * bpm / 60; L.until = L.t + beats * 60 / bpm; setMood(n === 'idle' || n === 'wave' ? (opts.mood || 'happy') : n === 'sad' ? 'sad' : 'grin'); };
  let nextShow = opts.auto === false ? Infinity : 2.2;   // première danse après 2 s, puis de temps en temps
  const frame = now => {
    if (LV.cur !== L) return;
    L.raf = requestAnimationFrame(frame);
    if (!L.shown || !host.isConnected || !host.offsetParent) { L.last = 0; if (!host.isConnected) stopLive(); return; }
    const raw = L.last ? now - L.last : 16, dt = Math.min(.05, raw / 1000); L.last = now; L.t += dt;
    const b = L.t * bpm / 60;
    TIME.value = L.t; BEAT.value = Math.exp(-5 * (b % 1)); VIEWH.value = cv.height;
    if (L.dance !== 'idle' && L.t > L.until && opts.loop !== L.dance) { play('idle', 1e6); nextShow = L.t + 5 + Math.random() * 5; }
    if (L.dance === 'idle' && L.t > nextShow) { play(sig, 8); }
    let ps = DANCES[L.dance](L.dance === 'idle' ? b : b - L.b0 + .0001);
    if (sk.float && L.dance === 'idle') ps = lerpPose(ps, DANCES.float(b), .75);
    if (L.mix < 1) { L.mix = Math.min(1, L.mix + dt / .28); if (L.prev) ps = lerpPose(L.prev, ps, smooth(0, 1, L.mix)); }
    if (sk.pose3d) ps = sk.pose3d(ps, b) || ps;
    // rotation au doigt, avec élan ; revient de face tout seul
    if (!L.drag) { L.yaw += L.vyaw * dt; L.vyaw *= Math.exp(-2.4 * dt); L.hold -= dt; if (L.hold < 0) { const full = Math.round(L.yaw / (Math.PI * 2)) * Math.PI * 2; L.yaw += (full - L.yaw) * Math.min(1, dt * 3.2); } }
    turn.rotation.y = rest + L.yaw;
    setPose(R, ps);
    const o = L.pose || ps, q = Math.max(dt, .008), vx = (ps.x + ps.hip - o.x - o.hip) / q, vy = (ps.y - ps.dip - o.y + o.dip) / q, vt = Math.min(9, Math.abs((ps.turn - o.turn) / q) + Math.abs(L.vyaw)), vr = (ps.body[2] + ps.head[2] - o.body[2] - o.head[2]) / q;
    L.pose = ps;
    for (const s of R.sway) {
      const tx = Math.max(-.5, Math.min(1, (vy * .16 + vt * .07) * s.gain)) + .03 * Math.sin(L.t * 2.1 + s.k), tz = Math.max(-.7, Math.min(.7, (vx * -.3 - vr * .12) * s.gain));
      s.vx += ((tx - s.ax) * s.k - s.vx * s.d) * dt; s.vz += ((tz - s.az) * s.k - s.vz * s.d) * dt;
      s.ax = Math.max(s.min ?? -.6, s.ax + s.vx * dt); s.az += s.vz * dt;
      s.j.rotation.x = s.ax; s.j.rotation.z = s.az;
    }
    // clignement des yeux
    L.blink -= dt; const cl = L.blink < 0 ? Math.max(.06, Math.abs(L.blink + .07) / .07) : 1; if (L.blink < -.14) L.blink = 1.6 + Math.random() * 3.2;
    R.eyes.forEach(e => { e.scale.y = Math.min(1, cl); });
    if (stage) stage.userData.disc.rotation.y = -L.t * 1.1;
    R.tick.forEach(f => f(L.t, b, dt));
    if (feu) feu.intensity = .74 + .1 * Math.sin(L.t * 9) + .07 * Math.sin(L.t * 23 + 1);   // le feu vacille
    if (opts.onFrame) opts.onFrame(L.t, b);
    r.render(scene, cam);
    // La toute première image 3D se prépare lentement : on attend qu'elle soit vraiment dessinée, puis affichée, avant d'effacer l'image fixe
    if (L.n === 0) { const g = r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); }
    if (L.n === 2) { host.classList.add('is-live'); opts.onReady?.(); }
    // qualité adaptée à l'appareil : on baisse la finesse, puis les ombres, puis on repasse en image fixe
    L.n++; if (L.n > 3) { L.sum += raw; if ((L.n - 3) % 40 === 0 || (L.n === 11 && L.sum / 8 > 160)) { const avg = L.sum / ((L.n - 3) % 40 || 40); L.sum = 0; if (!FORCE) { if (avg > 150) { LV.slow = true; stopLive(); return; } if (avg > 24) { if (L.dpr > 1) { L.dpr = Math.max(1, L.dpr - .4); size(); } else if (key.castShadow) { key.castShadow = false; } else if (avg > 70) { LV.slow = true; stopLive(); return; } } } } }
  };
  // le doigt : glisser = tourner, taper = danser
  const down = e => { L.drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, lx: e.clientX, lt: performance.now() }; L.vyaw = 0; };
  const move = e => { const d = L.drag; if (!d) return; const dx = e.clientX - d.lx, now = performance.now(); if (Math.abs(e.clientX - d.x) > 6) { d.moved = true; if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (er) {} } } if (d.moved) { L.yaw += dx * .012; L.vyaw = L.vyaw * .5 + dx * .012 / Math.max(.008, (now - d.lt) / 1000) * .5; } d.lx = e.clientX; d.lt = now; };
  const up = e => { const d = L.drag; L.drag = null; L.hold = 1.6; if (!d) return; if (!d.moved && e.type === 'pointerup' && performance.now() - d.t < 500) { const q = host.getBoundingClientRect(); opts.onTap ? opts.onTap(H, { x: (e.clientX - q.left) / q.width, y: (e.clientY - q.top) / q.height }) : play(sig, 8); } };
  if (opts.touch !== false) { [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]].forEach(([n, f]) => { cv.addEventListener(n, f); L.off.push(() => cv.removeEventListener(n, f)); }); cv.style.pointerEvents = 'auto'; cv.style.cursor = 'grab'; }
  else cv.style.pointerEvents = 'none';
  const H = { play, mood: setMood, stop: () => { if (LV.cur === L) stopLive(); }, host, sk, get on() { return LV.cur === L; }, get dance() { return L.dance; } };
  L.api = H;
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.appendChild(cv); size();
  if (window.ResizeObserver) { L.ro = new ResizeObserver(size); L.ro.observe(host); }
  if (window.IntersectionObserver) { L.io = new IntersectionObserver(es => { L.shown = es[es.length - 1].isIntersecting; }); L.io.observe(host); }
  if (opts.dance) play(opts.dance, opts.beats || 8);
  L.raf = requestAnimationFrame(frame);
  return H;
}

function render(sk, opts = {}) {
  const r = getRenderer();
  if (!r) return null;
  const head = !!opts.head, lying = !!opts.lying;
  const rig = sk.kind === 'human' || !!BUILD[sk.kind], Q = opts.q || (rig ? 1.3 : 1), W = Math.round((lying ? 520 : 400) * Q), H = Math.round((lying ? 300 : head ? 400 : 440) * Q);
  r.setSize(W, H, false);
  if (rig) return renderHuman(r, sk, opts, W, H);
  const scene = new T.Scene();
  scene.add(new T.HemisphereLight(0xFFFFFF, 0x6B5A7A, CFG.hemi));
  const key = new T.DirectionalLight(0xFFF1E4, CFG.key); key.position.set(-2.5, 3.5, 4);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: .5, far: 12 });
  scene.add(key);
  const rim = new T.DirectionalLight(0xDCCBFF, CFG.back); rim.position.set(3, 2, -3); scene.add(rim);
  const fill = new T.DirectionalLight(0xFFFFFF, CFG.fill); fill.position.set(2, -1, 3); scene.add(fill);
  const ch = build(sk, opts);
  if (lying) { ch.scale.set(1.35, .72, 1); ch.rotation.set(0, -.15, 0); }
  else ch.rotation.set(.08, opts.turn ?? -.28, 0);
  ch.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(ch);
  // ombre de contact douce
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(20,10,30,.45)'); gr.addColorStop(1, 'rgba(20,10,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const st = keep(new T.CanvasTexture(c));
  if (!head) { const sm = keep(new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false })); sm.userData.noMask = true; scene.add(mesh(new T.PlaneGeometry(3.2, 1.3), sm, [0, lying ? -.52 : -.73, 0], [-Math.PI / 2, 0, 0])); }
  const cam = new T.PerspectiveCamera(head ? 26 : 30, W / H, .1, 50);
  if (lying) { cam.position.set(0, .5, 4.3); cam.lookAt(0, -.05, 0); }
  else if (head) { cam.position.set(0, .45, 5.4); cam.lookAt(0, .25, 0); }
  else { cam.position.set(0, .7, 6.4); cam.lookAt(0, .25, 0); }
  r.setClearColor(0, 0);
  r.render(scene, cam);
  const gl = r.getContext(), px = new Uint8Array(W * H * 4), mp = new Uint8Array(W * H * 4);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, px);
  // Passe masque : blanc = velours, noir = le reste (yeux, lunettes, métal…)
  const white = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF, toneMapped: false }));
  const black = keep(new T.MeshBasicMaterial({ color: 0x000000, toneMapped: false }));
  scene.traverse(o => { if (!o.isMesh) return; if (o.material.userData.noMask) o.visible = false; else o.material = o.material.userData.velvet ? white : black; });
  r.render(scene, cam);
  gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, mp);
  clean(r, trash);
  const out = document.createElement('canvas'); out.width = W; out.height = H;
  const ox = out.getContext('2d'), img = ox.createImageData(W, H), d = img.data, mk = new Uint8Array(W * H);
  // WebGL lit de bas en haut, en alpha prémultiplié
  for (let y = 0; y < H; y++) {
    for (let x = 0, s = (H - 1 - y) * W * 4, i = y * W; x < W; x++, s += 4, i++) {
      const a = px[s + 3];
      mk[i] = mp[s];
      if (!a) continue;
      const u = 255 / a, j = i * 4;
      d[j] = px[s] * u; d[j + 1] = px[s + 1] * u; d[j + 2] = px[s + 2] * u; d[j + 3] = a;
    }
  }
  flock(d, mk, W, H, W / 400);
  ox.putImageData(img, 0, 0);
  // Safari n'encode pas le WebP : il renvoie alors directement du PNG
  return { url: out.toDataURL('image/webp', .93) };
}

/* ---------- matière floquée (post-traitement au pixel, sans API de tracé) ---------- */
// Mélange « source-over » d'un pixel (RGBA non prémultiplié) ; clip = masque optionnel
function over(d, W, H, x, y, r, g, b, sa, clip) {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = y * W + x;
  if (clip) sa *= clip[i] / 255;
  if (sa <= .004) return;
  if (sa > 1) sa = 1;
  const j = i * 4, da = d[j + 3] / 255, oa = sa + da * (1 - sa), k = da * (1 - sa);
  d[j] = (r * sa + d[j] * k) / oa; d[j + 1] = (g * sa + d[j + 1] * k) / oa; d[j + 2] = (b * sa + d[j + 2] * k) / oa; d[j + 3] = oa * 255;
}
// Brin anti-aliasé : échantillons tous les .7 px répartis sur 4 pixels, pointe effilée
function strand(d, W, H, x, y, an, len, w, r, g, b, a, clip) {
  const cx = Math.cos(an), cy = Math.sin(an), n = Math.max(2, Math.ceil(len / .7)), q = a * Math.min(1, w) * .7;
  for (let s = 0; s <= n; s++) {
    const t = s / n, px = x + cx * len * t, py = y + cy * len * t, x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0, al = q * (1 - .55 * t);
    over(d, W, H, x0, y0, r, g, b, al * (1 - fx) * (1 - fy), clip);
    over(d, W, H, x0 + 1, y0, r, g, b, al * fx * (1 - fy), clip);
    over(d, W, H, x0, y0 + 1, r, g, b, al * (1 - fx) * fy, clip);
    over(d, W, H, x0 + 1, y0 + 1, r, g, b, al * fx * fy, clip);
  }
}
function flock(d, mk, W, H, k) {
  const N = W * H, A0 = new Uint8Array(N), edge = [];
  // Grain de velours : poudre très fine, sans taches
  for (let i = 0, j = 0; i < N; i++, j += 4) {
    A0[i] = d[j + 3];
    const m = mk[i] / 255;
    if (m < .08 || d[j + 3] < 40) continue;
    const f = 1 + (Math.random() - .5) * .07 * m;
    d[j] *= f; d[j + 1] *= f; d[j + 2] *= f;
  }
  // Pixels de bord du velours (voisin transparent)
  const A = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : A0[y * W + x];
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x;
    if (mk[i] < 128 || A0[i] < 150) continue;
    if (A0[i - 1] > 60 && A0[i + 1] > 60 && A0[i - W] > 60 && A0[i + W] > 60) continue;
    edge.push(i);
  }
  // Duvet : poils très courts et serrés, plus clairs que le tissu, qui adoucissent la silhouette
  for (const i of edge) {
    const x = i % W, y = (i / W) | 0;
    let nx = A(x - 1, y) - A(x + 1, y), ny = A(x, y - 1) - A(x, y + 1);
    const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
    if (ny > .55 && Math.random() < .9) continue; // pas de duvet côté sol
    const j = i * 4, r0 = d[j], g0 = d[j + 1], b0 = d[j + 2];
    for (let c = 0; c < 2; c++) {
      const an = Math.atan2(ny, nx) + (Math.random() - .5) * 1.4, len = (.6 + Math.random() * 1.1) * k, t = .1 + Math.random() * .2;
      strand(d, W, H, x - nx * .8 * k, y - ny * .8 * k, an, len + .8 * k, 1,
        r0 + (255 - r0) * t, g0 + (255 - g0) * t, b0 + (255 - b0) * t, .22 + Math.random() * .25);
    }
  }
}

/* ---------- cache + file de rendu ---------- */
// BUDGET (en caractères) : laisse toujours de la place à la sauvegarde de la partie
const STORE = 'pompelup_blob3d_v7', KEEP = 16, BUDGET = 1.4e6;
const cache = new Map();
try { ['pompelup_blob3d_v1', 'pompelup_blob3d_v2', 'pompelup_blob3d_v3', 'pompelup_blob3d_v4', 'pompelup_blob3d_v5', 'pompelup_blob3d_v6'].forEach(k => localStorage.removeItem(k)); JSON.parse(localStorage.getItem(STORE) || '[]').forEach(([k, v]) => cache.set(k, v)); } catch (e) {}
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const recent = [];
    let size = 0;
    for (const e of [...cache].reverse()) { size += e[1].url.length; if (recent.length >= KEEP || size > BUDGET) break; recent.unshift(e); }
    for (let n = recent.length; n > 0; n--) { try { localStorage.setItem(STORE, JSON.stringify(recent.slice(-n))); return; } catch (e) {} }
    try { localStorage.removeItem(STORE); } catch (e) {}
  }, 800);
}
const queue = new Map();
let pumping = false;
const BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
const hashKey = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'b' + h.toString(36); };
// Écran d'ouverture : on laisse les lettres du titre s'animer avant de lancer les calculs 3D
let holdUntil = 0;
function pump() {
  pumping = false;
  const t0 = performance.now();
  if (t0 < holdUntil) { pumping = true; setTimeout(pump, holdUntil - t0 + 5); return; }
  for (const [k, job] of queue) {
    queue.delete(k);
    let res = null;
    try { res = render(job.sk, job.opts); } catch (e) { console.warn('blobs3d', e); }
    const imgs = document.querySelectorAll(`img[data-ck="${k}"]`);
    if (!res) { const flat = window.PompeChar.flatURL(job.sk, job.opts); imgs.forEach(img => { img.src = flat; img.classList.add('is-ready'); }); continue; }
    cache.set(k, res); persist();
    imgs.forEach(img => { img.src = res.url; img.classList.add('is-ready'); });
    if (performance.now() - t0 > 28) break;
  }
  if (queue.size && !pumping) { pumping = true; requestAnimationFrame(pump); }
}
function html(sk, opts, rawKey) {
  const k = hashKey(rawKey), alt = String(sk.name || '').replace(/"/g, '&quot;');
  const cls = `char char3d${opts.head ? ' char-head' : ''}${opts.lying ? ' char-lying' : ''}${opts.sit ? ' char-sit' : ''}`;
  if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return `<img class="${cls} is-ready" src="${v.url}" alt="${alt}" draggable="false">`; }
  if (!queue.has(k)) queue.set(k, { sk, opts });
  if (!pumping) { pumping = true; requestAnimationFrame(pump); }
  return `<img class="${cls}" data-ck="${k}" src="${BLANK}" alt="${alt}" draggable="false">`;
}
window.Pompe3D = { ok: () => ok && !!getRenderer(), html, render, live, stopLive, BUILD, get liveNow() { return LV.cur?.api || null; }, hold: ms => { holdUntil = performance.now() + ms; } };
if (ok) window.Pompe3D.kit = { T, lin, keep, mesh, sph, gloss, matte, clay, fabric, velvet, skinMat, hairMat, capsule, taper, star, finishMat, studioMat, sequinMat, glowMat, patch, STUDIO, TIME, BEAT, VIEWH, joint, skeleton, swayJoint, stretchArm, holdProp, buildHuman, headGeo, headZ, headAcc, earAcc, eyeAcc, neckAcc, decal, ellipse, subdiv, grooved, torsoRing, micProp, hand, mix, shade, smooth, grain, HC, HS, surface, setS: s => { S = s; }, si, hit, flip };
})();
