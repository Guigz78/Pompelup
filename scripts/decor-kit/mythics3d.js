/* ============================================
   Pompelup — skins « mythiques »
   Créatures et stars impossibles : silhouettes à part, matières animées, effets.
   Tout est modelé en code avec les outils de blobs3d.js (aucun fichier à télécharger).
   ============================================ */
(() => {
'use strict';
const P3 = window.Pompe3D, K = P3 && P3.kit;
if (!K) return;
const { T, lin, keep, mesh, sph, gloss, matte, clay, fabric, skinMat, hairMat, capsule, taper, star, finishMat, studioMat, sequinMat, glowMat, patch, STUDIO, TIME, BEAT, VIEWH, joint, skeleton, swayJoint, stretchArm, holdProp, headGeo, headZ, decal, ellipse, grooved, torsoRing, hand, mix, shade, smooth, HC, HS, si, hit } = K;
const PI = Math.PI, V3 = (x, y, z) => new T.Vector3(x, y, z);
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---------- outils ---------- */
// Boîte aux bords ronds
function rbox(w, h, d, r = .08, seg = 5) {
  const s = new T.Shape(), x = w / 2 - r, y = h / 2 - r, q = Math.max(.001, Math.min(r * 1.4, x, y));
  s.moveTo(-x + q, -y); s.lineTo(x - q, -y); s.quadraticCurveTo(x, -y, x, -y + q); s.lineTo(x, y - q); s.quadraticCurveTo(x, y, x - q, y); s.lineTo(-x + q, y); s.quadraticCurveTo(-x, y, -x, y - q); s.lineTo(-x, -y + q); s.quadraticCurveTo(-x, -y, -x + q, -y);
  const bt = Math.min(r, d * .48), dp = Math.max(.001, d - 2 * bt), g = new T.ExtrudeGeometry(s, { depth: dp, bevelEnabled: true, bevelThickness: bt, bevelSize: r, bevelSegments: seg, curveSegments: 8 });
  g.translate(0, 0, -dp / 2);
  return g;
}
const cyl = (r0, r1, h, seg = 32, open = false) => new T.CylinderGeometry(r0, r1, h, seg, 1, open);
const tor = (r, t, a = 12, b = 40, arc) => new T.TorusGeometry(r, t, a, b, arc);
const lathe = (pts, seg = 48) => new T.LatheGeometry((pts[0][1] > pts[pts.length - 1][1] ? [...pts].reverse() : pts).map(([x, y]) => new T.Vector2(x, y)), seg);
const metal = c => finishMat(c, 'metal');
const GOLD = '#FFC53A';
// Vinyle miniature (pendentif, disque lancé…)
function record(r, col = '#FFC21A', d = .03) {
  const g = new T.Group(), v = patch(keep(new T.MeshStandardMaterial({ color: lin('#17131F'), roughness: .35 })), 'record', { frag: `
    float rr = length(vObj.xz), aa = atan(vObj.x, vObj.z); outgoingLight += vec3(.5,.46,.75) * (pow(abs(cos(aa + .6)), 18.) * .55 + .04) * (.6 + .4 * sin(rr * 260.));` });
  g.add(mesh(cyl(r, r, d, 48), v), mesh(cyl(r * .4, r * .4, d * 1.25, 32), gloss(col, .3)), mesh(cyl(r * .06, r * .06, d * 1.4, 12), clay('#FFFFFF', .5)));
  return g;
}
// Corps générique : jambes, bassin, buste, bras élastiques, mains (chaque matière est libre)
function figure(o = {}) {
  const g = new T.Group(), R = skeleton(g, o.rig), B = R.body.in, H = R.head.in, hx = o.rig?.hip ?? .21, sx = o.rig?.shoulder ?? .5, sy = o.rig?.armY ?? 1.34;
  [-1, 1].forEach((s, i) => {
    const F = R.legs[i].in, L = R.shins[i].in;
    if (o.leg !== null) L.add(capsule(o.legR ?? .15, o.leg, [hx * s, .2, 0], [hx * s, .56, 0]));
    if (o.foot) o.foot(F, s, hx * s, L); else shoe(F, hx * s, o.shoe || clay('#2B2B33', .5), o.sole || clay('#E9E3D8', .7));
    if (o.arm !== null) {
      const from = [sx * s, sy, 0], to = [(sx + .2) * s, sy - .48, .06], A = stretchArm(R.arms[i], o.armR ?? .14, o.arm || o.torso, from, to);
      const W = R.arms[i].wrist = joint(A, (sx + .23) * s, sy - .6, .1);
      if (o.cuff) { const c = mesh(tor(.142, .036, 10, 28), o.cuff, to); c.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(to[0] - from[0], to[1] - from[1], to[2]).normalize()); A.add(c); }
      if (o.handFn) o.handFn(W.in, s, [(sx + .23) * s, sy - .6, .1]); else hand(W.in, s, o.hand || o.torso, [(sx + .23) * s, sy - .6, .1], [0, 0, s * .12]);
    }
  });
  if (o.pelvis !== null) B.add(mesh(sph(.5, 32, 20), o.pelvis || o.leg, [0, .6, 0], null, [1.02, .44, .8]));
  let torso = null;
  if (o.torso && !o.noTorso) { torso = mesh(sph(.57, 48, 32), o.torso, [0, 1.02, 0], null, [1.02, 1, .82]); B.add(torso); }
  return { g, R, B, H, torso };
}
function shoe(F, x, mat, sole, stripe) {
  F.add(mesh(sph(.2, 24, 16), mat, [x, .13, .08], null, [1, .62, 1.45]), mesh(sph(.215, 24, 12), sole, [x, .055, .09], null, [1.04, .26, 1.5]), mesh(sph(.125, 18, 12), sole, [x, .1, .26], null, [1.25, .55, .8]));
  if (stripe) [-1, 1].forEach(s => F.add(mesh(sph(.07, 14, 10), stripe, [x + .175 * s, .14, .08], [0, 0, 0], [.25, .7, 1.5])));
}
// Œil de dessin animé : globe, iris peint, reflets. Renvoie le groupe (il cligne tout seul)
function toonEye(o) {
  const e = new T.Group(), r = o.r ?? .2; e.position.set(...o.at); if (o.rot) e.rotation.set(...o.rot);
  e.add(mesh(sph(r, 32, 24), keep(new T.MeshPhysicalMaterial({ color: lin(o.white || '#FFFDF8'), roughness: .18, clearcoat: .8, clearcoatRoughness: .1 })), null, null, [1, o.tall ?? 1.12, .62]));
  const ix = o.look?.[0] ?? 0, iy = o.look?.[1] ?? 0, ir = r * (o.iris ?? .6);
  e.add(mesh(sph(ir, 28, 20), gloss(o.color || '#3B2A20', .15), [ix, iy, r * .42], null, [1, 1.08, .42]));
  e.add(mesh(sph(ir * .58, 24, 16), gloss('#0B0710', .1), [ix, iy, r * .57], null, [o.slit ? .5 : 1, 1.12, .52]));
  const wh = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF }));
  e.add(mesh(sph(r * .17, 12, 8), wh, [ix + r * .2, iy + r * .25, r * .7]), mesh(sph(r * .08, 10, 6), wh, [ix - r * .18, iy - r * .2, r * .72]));
  if (o.lid) { const l = new T.Group(); l.rotation.z = o.lidTilt || 0; l.add(mesh(new T.SphereGeometry(r * 1.09, 32, 16, 0, PI * 2, 0, PI * o.lid), o.lidMat, null, [.12, 0, 0], [1, (o.tall ?? 1.12), .68])); e.add(l); }
  if (o.lashes) [0, 1, 2].forEach(k => { const a = .25 + k * .32, s = o.lashes; e.add(mesh(taper([[Math.cos(a) * r * s, Math.sin(a) * r * 1.1, r * .3], [Math.cos(a) * r * 1.35 * s, Math.sin(a) * r * 1.45, r * .32]], r * .085, r * .03, 8, 6), clay('#1B1226', .5))); });
  return e;
}
// Arc (œil fermé, sourire) dans le plan de face
const arc = (cx, cy, z, w, h, r, mat, n = 9) => { const p = []; for (let k = 0; k < n; k++) { const t = k / (n - 1) * 2 - 1; p.push([cx + t * w, cy + h * (1 - t * t), z - Math.abs(t) * w * .12]); } return mesh(taper(p, r, r, 26, 10, .45), mat); };
// Expressions : une version par humeur, on n'en montre qu'une
function moods(R, H, cur, fn) { ['happy', 'grin', 'wow', 'sad'].forEach(m => { const g = new T.Group(); fn(g, m); g.visible = m === cur; R.moods[m] = g; H.add(g); }); if (!R.moods[cur]) { R.moods[cur] = R.moods.happy; R.moods.happy.visible = true; } }
// Chaîne d'articulations (queue, tuyau) qui ondule
function chain(parent, pts, radii, mat, o = {}) {
  const js = []; let par = parent;
  pts.slice(0, -1).forEach((p, k) => {
    const j = joint(par, ...p), q = pts[k + 1], d = V3(...q).sub(V3(...p)), c = mesh(cyl(radii[k + 1], radii[k], d.length(), 22), mat);
    c.position.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); c.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize());
    j.in.add(c, mesh(sph(radii[k], 22, 16), mat, p)); if (o.each) o.each(j.in, p, q, k, radii[k]);
    js.push(j); par = j.in;
  });
  par.add(mesh(sph(radii[radii.length - 1], 18, 12), mat, pts[pts.length - 1]));
  return js;
}

/* ---------- particules ---------- */
const SPR = {};
function sprite(kind) {
  if (SPR[kind]) return SPR[kind];
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.translate(32, 32); x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round';
  if (kind === 'dot' || kind === 'glow') { const g = x.createRadialGradient(0, 0, 0, 0, 0, 31); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(kind === 'dot' ? .45 : .12, `rgba(255,255,255,${kind === 'dot' ? 1 : .55})`); g.addColorStop(kind === 'dot' ? .62 : .4, `rgba(255,255,255,${kind === 'dot' ? .25 : .16})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-32, -32, 64, 64); }
  if (kind === 'spark') { x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4, r = k % 2 ? 6 : 30; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill(); }
  if (kind === 'note') { x.rotate(.1); x.beginPath(); x.ellipse(-10, 16, 11, 8, -.4, 0, 7); x.fill(); x.lineWidth = 5; x.beginPath(); x.moveTo(-1, 14); x.lineTo(-1, -22); x.stroke(); x.beginPath(); x.moveTo(-1, -24); x.quadraticCurveTo(6, -14, 18, -10); x.quadraticCurveTo(16, -4, 14, 2); x.quadraticCurveTo(10, -8, -1, -10); x.fill(); }
  if (kind === 'flake') { x.lineWidth = 4; for (let k = 0; k < 6; k++) { x.save(); x.rotate(k * PI / 3); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -26); x.moveTo(0, -16); x.lineTo(8, -23); x.moveTo(0, -16); x.lineTo(-8, -23); x.stroke(); x.restore(); } }
  if (kind === 'heart') { x.beginPath(); x.moveTo(0, 22); x.bezierCurveTo(-34, -2, -20, -28, 0, -10); x.bezierCurveTo(20, -28, 34, -2, 0, 22); x.fill(); }
  return SPR[kind] = new T.CanvasTexture(c);
}
// path : GLSL qui remplit p (position), a (opacité), k (taille), r (rotation) à partir de s (4 hasards) et uTime
function motes(G, o) {
  const n = o.n, rnd = rng(o.seed || 7), S4 = new Float32Array(n * 4), C = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) S4[i * 4 + k] = rnd(); const c = new T.Color(o.colors[i % o.colors.length]); C.set([c.r, c.g, c.b], i * 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSeed', new T.BufferAttribute(S4, 4)); g.setAttribute('aCol', new T.BufferAttribute(C, 3));
  const m = keep(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: TIME, uBeat: BEAT, uH: VIEWH, uMap: { value: sprite(o.sprite || 'dot') }, uSize: { value: o.size || .1 } },
    vertexShader: `attribute vec4 aSeed; attribute vec3 aCol; uniform float uTime, uBeat, uH, uSize; varying vec3 vC; varying float vA, vR;
      void main() { vec4 s = aSeed; vec3 p = vec3(0.); float a = 1., k = 1., r = 0.; ${o.path}
        vC = aCol; vA = a; vR = r; vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = max(1., uSize * k * projectionMatrix[1][1] * uH * .5 / -mv.z); }`,
    fragmentShader: `uniform sampler2D uMap; varying vec3 vC; varying float vA, vR;
      void main() { vec2 q = gl_PointCoord - .5; float c = cos(vR), s = sin(vR); vec4 t = texture2D(uMap, vec2(0., 1.) + vec2(1., -1.) * (mat2(c, -s, s, c) * q + .5)); float al = t.a * vA; if (al < .012) discard; gl_FragColor = vec4(vC, al); }` }));
  const pts = new T.Points(keep(g), m); pts.frustumCulled = false; pts.renderOrder = 5; G.add(pts);
  return pts;
}
// Halo de couleur derrière le personnage (toujours face à la caméra)
let haloTex = null;
function halo(G, col, r, y = 1.5, a = .5) {
  if (!haloTex) { // dégradé doux, légèrement bruité pour éviter les anneaux
    const N = 192, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), d = x.createImageData(N, N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = Math.min(1, Math.hypot(i - N / 2, j - N / 2) / (N / 2)), k = (j * N + i) * 4; d.data[k] = d.data[k + 1] = d.data[k + 2] = 255; d.data[k + 3] = Math.max(0, (1 - q) ** 2.2 * 235 * (q < .99 ? 1 : 0) + (Math.random() - .5) * 9 * (1 - q)); }
    x.putImageData(d, 0, 0); haloTex = new T.CanvasTexture(c);
  }
  const m = keep(new T.SpriteMaterial({ map: haloTex, toneMapped: false, color: new T.Color(col), transparent: true, opacity: a, depthWrite: false })), s = new T.Sprite(m);
  s.scale.set(r * 2, r * 2, 1); s.position.set(0, y, 0); s.renderOrder = -1; G.add(s);
  const q = V3(), d = V3(); s.onBeforeRender = (_, __, cam) => { q.setFromMatrixPosition(s.matrixWorld); d.setFromMatrixPosition(cam.matrixWorld).sub(q).setY(0).normalize(); s.matrixWorld.setPosition(q.addScaledVector(d, -1.5)); };
  return s;
}
function aura(g, R) { const A = new T.Group(); A.userData.fx = true; R.aura = A; g.add(A); return A; }
const headBox = (g, x, y0, y1, z = .8) => { g.userData.headBox = new T.Box3(V3(-x, y0, -z), V3(x, y1, z)); };

/* ================= MC CROCO : il croque tous les micros ================= */
P3.BUILD.croco = (sk, opts) => {
  const GR = '#3FBF5B', DK = '#1E8E4B', BL = '#FFE9A6', OR = '#FF7A2E', RED = '#E8332E', CREAM = '#FFF3DC';
  // peau à écailles : deux verts, rayures tigrées sur le dos
  const skin = patch(clay(GR, .55), 'croco', { uniforms: { uDk: { value: lin(DK) } }, pars: 'uniform vec3 uDk;', frag: `
    vec2 sc = vec2(atan(vObj.x, vObj.z) * 9., vObj.y * 13.); sc.x += mod(floor(sc.y), 2.) * .5; float cell = length(fract(sc) - .5);
    outgoingLight *= .93 + .12 * smoothstep(.5, .3, cell);` });
  const stripe = clay(DK, .6), belly = clay(BL, .65), claw = gloss('#FFF6E2', .25), jacket = gloss(RED, .4), sleeve = fabric(CREAM, .7), trim = fabric('#FFFFFF', .8), sp = clay(OR, .5);
  const { g, R, B, H } = figure({ rig: { hip: .27, shoulder: .43, armY: 1.26, neck: 1.48 }, leg: skin, legR: .19, torso: jacket, arm: sleeve, armR: .1, cuff: trim,
    foot: (F, s, x) => { F.add(mesh(sph(.24, 28, 18), skin, [x, .12, .1], null, [1, .5, 1.35])); [-.12, 0, .12].forEach(dx => F.add(mesh(new T.ConeGeometry(.055, .17, 14), claw, [x + dx, .08, .43 - Math.abs(dx) * .3], [PI / 2 + .15, 0, 0]))); },
    handFn: (W, s, [x, y, z]) => { W.add(mesh(sph(.1, 20, 14), skin, [x, y + .02, z])); [-.045, .045].forEach(d => W.add(mesh(new T.ConeGeometry(.034, .13, 12), claw, [x + d, y - .09, z + .02], [PI, 0, 0]))); } });
  R.arms.forEach((a, i) => { a.position.z = .2; a.rest[2] = .2; });
  // ventre clair dans la veste ouverte, bandes côtelées, lettre R
  B.add(mesh(sph(.57, 40, 28), belly, [0, .98, .07], null, [.62, .98, .82]));
  B.add(torsoRing(.64, .055, trim, .03));
  [-1, 1].forEach(s => B.add(mesh(taper([[.3 * s, 1.44, .3], [.36 * s, 1.2, .43], [.34 * s, .9, .47], [.27 * s, .66, .4]], .035, .035, 24, 10, .2), trim)));
  [-1, 1].forEach(s => [1.02, .86].forEach(y => B.add(mesh(sph(.028, 12, 8), metal(GOLD), [.43 * s, y, .37]))));
  // chaîne en or et vinyle pendentif, qui balance
  const gold = metal(GOLD), pts = []; for (let k = 0; k <= 20; k++) { const a = -PI * .5 + k / 20 * PI; pts.push(V3(Math.sin(a) * .42, 1.5 - Math.cos(a) * .4, .22 + Math.cos(a) * .34)); }
  const cu = new T.CatmullRomCurve3(pts); cu.getSpacedPoints(26).forEach((q, k) => B.add(mesh(tor(.036, .015, 8, 16), gold, [q.x, q.y, q.z], [k % 2 ? PI / 2 : 0, k % 2 ? 0 : PI / 2, 0])));
  const pend = swayJoint(R, B, 0, 1.12, .58, 80, 5, 1.5).in, rec = record(.19, GOLD, .045); rec.position.set(0, .95, .62); rec.rotation.set(PI / 2 - .1, 0, 0); pend.add(rec, mesh(tor(.19, .022, 10, 40), gold, [0, .95, .62], [-.1, 0, 0]));
  // queue qui ondule, avec ses plaques
  const plate = (P, x, y, z, s, rx = 0) => P.add(mesh(new T.ConeGeometry(.12 * s, .3 * s, 4), sp, [x, y, z], [rx, PI / 4, 0], [.55, 1, 1.25]));
  const tail = chain(B, [[0, .66, -.22], [0, .6, -.52], [.02, .54, -.8], [.06, .5, -1.05], [.12, .5, -1.28], [.2, .54, -1.48], [.3, .62, -1.63]], [.37, .31, .25, .19, .14, .09, .04], skin, { each: (J, p, q, k, r) => { if (k < 5) plate(J, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + r + .05, (p[2] + q[2]) / 2, 1 - k * .14, -.5); } });
  R.tick.push((t, b) => tail.forEach((j, k) => { j.rotation.y = Math.sin(t * 2.6 - k * .75) * (.09 + k * .035); j.rotation.x = Math.sin(t * 1.7 - k * .5) * .04; }));
  plate(B, 0, 1.42, -.46, 1.25, -.9); plate(B, 0, 1.08, -.54, 1.2, -1.2);
  // cou, crâne et museau
  B.add(mesh(cyl(.3, .36, .4, 28), skin, [0, 1.5, .02]));
  const skull = new T.SphereGeometry(1, 72, 54), p = skull.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const f = Math.max(0, v.z);
    v.x *= .8 * (1 - .3 * smooth(.25, 1, f)); v.y *= v.y > 0 ? .56 * (1 - .4 * smooth(.2, .95, f)) : .34; v.z = v.z > 0 ? v.z * 1.2 : v.z * .72;
    if (v.y > 0) v.y += .07 * smooth(.75, 1.0, f) * (1 - Math.abs(v.x)); p.setXYZ(i, v.x, v.y, v.z);
  }
  skull.computeVertexNormals();
  const head = mesh(skull, skin, [0, 2.22, 0]); H.add(head); g.userData.headMesh = head;
  [-1, 1].forEach(s => { H.add(mesh(sph(.055, 14, 10), gloss('#14532D', .3), [.17 * s, 2.36, 1.09], null, [.8, .7, .6])); [0, 1, 2].forEach(k => H.add(mesh(taper([[.52 * s, 2.62 - k * .02, -.22 - k * .17], [.7 * s, 2.44, -.2 - k * .17], [.76 * s, 2.22, -.16 - k * .15]], .045, .02, 16, 8, .5), stripe))); });
  // mâchoire articulée : elle rappe
  const jaw = joint(H, 0, 2.06, -.2), J = jaw.in, jg = new T.SphereGeometry(1, 56, 36), jp = jg.attributes.position;
  for (let i = 0; i < jp.count; i++) { v.fromBufferAttribute(jp, i); const f = Math.max(0, v.z); v.x *= .68 * (1 - .28 * smooth(.25, 1, f)); v.y *= v.y > 0 ? .05 : .27 * (1 - .35 * smooth(.3, 1, f)); v.z = v.z > 0 ? v.z * 1.06 : v.z * .6; jp.setXYZ(i, v.x, v.y, v.z); }
  jg.computeVertexNormals();
  J.add(mesh(jg, clay(mix(GR, BL, .55), .6), [0, 2.02, 0]), mesh(sph(1, 36, 20), clay('#5B1326', .8), [0, 2.055, .1], null, [.5, .05, .76]), mesh(sph(1, 28, 18), clay('#FF6F86', .5), [0, 2.07, .42], [.08, 0, 0], [.27, .06, .42]));
  H.add(mesh(sph(1, 36, 20), clay('#5B1326', .8), [0, 2.1, .1], null, [.56, .07, .84]));
  // dents, dont une en or
  const tooth = (P, a, y, up, gd) => { const x = Math.sin(a), z = Math.cos(a), w = up ? .5 : .44; P.add(mesh(new T.ConeGeometry(.052, .13, 12), gd ? gold : claw, [x * w * (1 - .18 * Math.max(0, z)), y, .06 + z * (up ? .96 : .86)], [up ? PI : 0, 0, 0])); };
  [-1.05, -.72, -.42, -.14, .14, .42, .72, 1.05].forEach((a, k) => tooth(H, a, 2.05, true, k === 5)); [-.86, -.56, -.27, 0, .27, .56, .86].forEach(a => tooth(J, a, 2.1, false));
  // yeux perchés, paupières « flow tranquille »
  const E = (P, m) => [-1, 1].forEach(s => {
    P.add(mesh(sph(.27, 32, 24), skin, [.36 * s, 2.62, .24]));
    if (m === 'grin') { P.add(arc(.38 * s, 2.64, .54, .15, .1, .032, clay('#14321F', .5))); return; }
    const e = toonEye({ at: [.38 * s, 2.67, .36], r: .23, color: '#F59E0B', slit: true, look: [-.02 * s, m === 'sad' ? -.04 : 0], rot: [-.08, .16 * s, 0], lid: m === 'wow' ? 0 : m === 'sad' ? .5 : .36, lidMat: skin, lidTilt: m === 'sad' ? -.3 * s : .16 * s }); P.add(e); R.eyes.push(e);
  });
  moods(R, H, opts.mood || 'happy', E);
  R.tick.push((t, b) => { const talk = R.moods.grin.visible || R.moods.wow.visible ? .26 : .1; jaw.rotation.x = .08 + talk * Math.max(0, Math.sin(b * PI * 2)) + .04 * Math.sin(t * 5.3); });
  // casquette à l'envers, étoile dorée devant
  const cap = new T.Group(), pur = clay('#7C3AED', .5), yl = gloss('#FFC21A', .35); cap.position.set(-.02, 2.7, -.3); cap.rotation.set(.1, .35, .06);
  cap.add(mesh(sph(.62, 44, 24), pur, null, null, [1, .8, .98]), mesh(tor(.6, .045, 12, 48), yl, [0, .02, 0], [PI / 2, 0, 0], [1, .98, 1]), mesh(sph(1, 40, 18), yl, [0, .0, -.72], [-.12, 0, 0], [.5, .055, .5]), mesh(sph(.065, 12, 8), yl, [0, .5, 0]));
  for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; cap.add(mesh(taper([[Math.sin(a) * .62, .04, Math.cos(a) * .61], [Math.sin(a) * .46, .34, Math.cos(a) * .45], [0, .5, 0]], .012, .012, 14, 6, .1), clay('#5B21B6', .6))); }
  cap.add(mesh(star(.15, .03), yl, [0, .25, .55], [-.5, 0, 0])); H.add(cap);
  [[2.34, -.74, 1.1], [2.02, -.66, 1]].forEach(([y, z, s]) => plate(H, 0, y, z, s, -1.2));
  holdProp(R, 1, W => { const mt = metal('#2A2A33'); W.add(mesh(cyl(.05, .035, .36, 16), mt, [.66, .74, .16], [-.25, 0, -.05]), mesh(sph(.12, 24, 18), gold, [.67, .95, .1]), mesh(tor(.12, .018, 8, 24), mt, [.67, .92, .11], [PI / 2 - .25, 0, 0])); });
  headBox(g, .95, 1.72, 3.12);
  return g;
};
/* ================= BIG AMPLI : ghetto-blaster vivant ================= */
// Écran à diodes : yeux et égaliseur en guise de bouche
function ledFace(w, h, mood, c1, c2) {
  const id = { happy: 0, grin: 1, wow: 2, sad: 3 }[mood] ?? 0;
  const m = keep(new T.ShaderMaterial({ uniforms: { uTime: TIME, uBeat: BEAT, uM: { value: id }, uA: { value: new T.Color(c1) }, uB: { value: new T.Color(c2) } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uBeat; uniform int uM; uniform vec3 uA, uB; varying vec2 vU;
      float box(vec2 q, vec2 c, vec2 s) { vec2 d = abs(q - c) - s; return step(max(d.x, d.y), 0.); }
      void main() { vec2 N = vec2(22., 14.), g = vU * N, id = floor(g), f = fract(g) - .5; float X = id.x - 10.5, Y = id.y, ax = abs(X), on = 0.; vec3 c = uA;
        float bl = step(.06, fract(uTime * .31 + .2));
        if (uM == 0) on = box(vec2(ax, Y), vec2(5.5, 9.5), vec2(1.1, 2.1)) * mix(step(abs(Y - 9.), .6), 1., bl);
        if (uM == 1) on = step(abs(Y - (11.4 - abs(ax - 5.5) * 1.05)), .75) * step(abs(ax - 5.5), 2.6);
        if (uM == 2) on = step(abs(length(vec2(ax - 5.5, Y - 9.5)) - 2.2), .75);
        if (uM == 3) on = step(abs(Y - (9. + (ax - 5.5) * -.45)), .8) * step(abs(ax - 5.5), 2.3);
        float amp = uM == 3 ? .9 : uM == 1 ? 6.4 : 5.;
        float hgt = floor(1. + amp * (.35 + .65 * abs(sin(id.x * 1.7 + uTime * 6.1) * sin(id.x * .63 - uTime * 3.7 + .8))) * (1. - ax * .055) * (.65 + .55 * uBeat));
        float bar = step(ax, 8.) * step(Y - 1., hgt) * step(1., Y) * step(mod(id.x, 2.), .5); if (uM == 2) bar = step(length(vec2(X, (Y - 3.5) * 1.1)), 2.6);
        if (bar > .5 && on < .5) { on = 1.; c = mix(uB, uA, clamp((Y - 1.) / 6., 0., 1.)); }
        float d = smoothstep(.46, .34, length(f)); vec3 bg = vec3(.035, .03, .075) + vec3(.05, .05, .1) * d;
        gl_FragColor = vec4(mix(bg, c * (1.05 + .25 * uBeat), on * d) + c * on * .1, 1.); }` }));
  return mesh(new T.PlaneGeometry(w, h), m);
}
P3.BUILD.ampli = (sk, opts) => {
  const RED = '#FF4D3D', CR = '#FFF1D8', DK = '#1C1730', YL = '#FFC21A', body = gloss(RED, .32), cream = gloss(CR, .35), dark = clay(DK, .5), chrome = metal('#E4E8F2'), yel = gloss(YL, .3);
  // tuyaux annelés pour les bras et les jambes
  const hose = patch(clay('#2C2645', .45), 'hose', { frag: 'float rb = .5 + .5 * cos(vObj.y * 52.); outgoingLight *= .55 + .75 * rb;' });
  const { g, R, B, H } = figure({ rig: { shoulder: .56, armY: 1.24, neck: 1.52 }, leg: hose, legR: .12, arm: hose, armR: .1, hand: clay('#FFFFFF', .6), cuff: cream, noTorso: true, torso: body, pelvis: null,
    foot: (F, s, x) => shoe(F, x, gloss('#3CC8F4', .35), clay('#FFFFFF', .6), yel) });
  // buste : lecteur de cassette
  B.add(mesh(rbox(1.14, .9, .74, .14), body, [0, 1.02, 0]), mesh(rbox(.86, .5, .1, .06), cream, [0, 1.06, .36]), mesh(rbox(.7, .34, .06, .05), dark, [0, 1.08, .4]), mesh(rbox(.96, .1, .8, .05), chrome, [0, .58, 0]));
  const reels = [-1, 1].map(s => { const w = new T.Group(); w.position.set(.17 * s, 1.08, .445); w.add(mesh(tor(.085, .026, 10, 28), cream), mesh(cyl(.045, .045, .03, 6), yel, null, [PI / 2, 0, 0])); for (let k = 0; k < 3; k++) w.add(mesh(new T.BoxGeometry(.018, .15, .02), cream, null, [0, 0, k * PI / 3])); B.add(w); return w; });
  B.add(mesh(new T.BoxGeometry(.2, .07, .01), clay('#7A4A2A', .6), [0, .97, .436]));
  [-.3, -.15, 0, .15, .3].forEach((x, k) => B.add(mesh(rbox(.1, .07, .06, .02), k === 2 ? yel : chrome, [x, .72, .38])));
  R.tick.push(t => reels.forEach(w => { w.rotation.z = -t * 3; }));
  B.add(mesh(cyl(.16, .2, .2, 24), chrome, [0, 1.52, 0]));
  // tête : gros poste avec deux haut-parleurs
  const head = mesh(rbox(2.3, 1.2, .92, .2, 8), body, [0, 2.2, 0]); H.add(head); g.userData.headMesh = head;
  H.add(mesh(rbox(2.16, 1.06, .1, .09), cream, [0, 2.2, .43]), mesh(rbox(1.0, .72, .06, .06), dark, [0, 2.23, .48]));
  const cones = [];
  [-1, 1].forEach(s => {
    const x = .77 * s, spk = new T.Group(); spk.position.set(x, 2.21, .48);
    spk.add(mesh(tor(.315, .05, 14, 48), chrome), mesh(cyl(.3, .3, .05, 40), dark, [0, 0, -.02], [PI / 2, 0, 0]));
    const cone = new T.Group(); cone.add(mesh(cyl(.27, .13, .1, 40, true), patch(clay('#3A3358', .6), 'cone', { frag: 'outgoingLight *= .8 + .3 * step(.5, fract(vObj.y * 26.));' }), [0, 0, .03], [PI / 2, 0, 0]), mesh(sph(.13, 28, 18), studioMat(gloss(YL, .25), .5, .7), [0, 0, .0], null, [1, 1, .55])); cone.children[0].material.side = T.DoubleSide;
    spk.add(cone, mesh(tor(.215, .028, 12, 40), clay('#0F0C1C', .5), [0, 0, .07])); H.add(spk); cones.push(cone);
    for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; H.add(mesh(sph(.028, 10, 8), chrome, [x + Math.cos(a) * .42, 2.21 + Math.sin(a) * .42, .49])); }
    // molettes et poignées
    H.add(mesh(cyl(.13, .13, .1, 28), chrome, [1.19 * s, 2.32, .05], [0, 0, PI / 2]), mesh(cyl(.1, .1, .1, 6), yel, [1.23 * s, 2.32, .05], [0, 0, PI / 2]));
  });
  R.tick.push((t, b) => { const k = Math.exp(-6 * (b % 1)); cones.forEach((c, i) => { c.position.z = .02 + .07 * k; c.scale.setScalar(1 + .07 * k); }); });
  // dos : grille d'aération, trappe à piles, plaque et prise jack
  H.add(mesh(rbox(1.9, .86, .08, .08), cream, [0, 2.2, -.44])); for (let k = 0; k < 7; k++) H.add(mesh(rbox(.86, .035, .05, .015), dark, [-.42, 2.46 - k * .085, -.48]));
  H.add(mesh(rbox(.72, .5, .05, .05), body, [.5, 2.22, -.48]), mesh(rbox(.18, .05, .05, .02), chrome, [.5, 2.42, -.505]), mesh(tor(.06, .02, 10, 24), chrome, [.5, 2.12, -.51])); B.add(mesh(rbox(.8, .5, .08, .07), cream, [0, 1.04, -.35])); [-.2, 0, .2].forEach((x, k) => B.add(mesh(cyl(.07, .07, .05, 24), k === 1 ? yel : chrome, [x, 1.04, -.4], [PI / 2, 0, 0])));
  // poignée, touches, antenne qui balance
  H.add(mesh(taper([[-.78, 2.76, -.05], [-.72, 3.05, -.05], [-.4, 3.14, -.05], [0, 3.15, -.05], [.4, 3.14, -.05], [.72, 3.05, -.05], [.78, 2.76, -.05]], .062, .062, 48, 14, .02), chrome), mesh(capsule2(.085, -.36, .36), dark, [0, 3.15, -.05]));
  [-.48, -.32, -.16, 0, .16, .32, .48].forEach((x, k) => H.add(mesh(rbox(.12, .1, .2, .03), k === 1 ? yel : k === 5 ? gloss('#3CC8F4', .3) : chrome, [x, 2.82, .2])));
  const ant = swayJoint(R, H, .92, 2.78, -.2, 120, 4, 1.4); ant.in.add(mesh(cyl(.014, .022, .85, 10), chrome, [1.03, 3.2, -.2], [0, 0, -.26]), mesh(sph(.06, 16, 12), glowMat('#FF5CA8'), [1.14, 3.61, -.2]));
  moods(R, H, opts.mood || 'happy', (G, m) => { const f = ledFace(.92, .64, m, '#5CF5FF', '#FF4FA3'); f.position.set(0, 2.23, .515); G.add(f); });
  if (sk.fx !== false) { const A = aura(g, R); motes(A, { n: 14, size: .2, sprite: 'note', colors: ['#FFC21A', '#FF4FA3', '#3CC8F4', '#7B5CFF'], seed: 5, path: `float u = fract(uTime * .28 + s.x), sd = s.y < .5 ? -1. : 1.; p = vec3(sd * (1.15 + u * .75), 2.1 + (s.z - .5) * .5 + u * 1.1 + sin(uTime * 2. + s.w * 6.) * .08, .25 + (s.w - .5) * .5); a = smoothstep(0., .15, u) * smoothstep(1., .6, u); k = .6 + .6 * u; r = sin(uTime * 2. + s.w * 9.) * .35;` }); }
  headBox(g, 1.28, 1.5, 3.05);
  return g;
};
// Capsule couchée (axe x)
function capsule2(r, x0, x1) { const pts = []; const L = 10; for (let k = 0; k <= L; k++) { const a = -PI / 2 + k / L * PI / 2; pts.push([Math.cos(a) * r, x0 + r + Math.sin(a) * r]); } for (let k = 0; k <= L; k++) { const a = k / L * PI / 2; pts.push([Math.cos(a) * r, x1 - r + Math.sin(a) * r]); } const g = lathe(pts, 24); g.rotateZ(-PI / 2); return g; }

/* ================= LADY FACETTE : la boule à facettes ================= */
// Petits miroirs posés sur une sphère : chacun a sa propre inclinaison
function mirrorBall(r, tile, seed = 3) {
  const P = [], N = [], rnd = rng(seed), rows = Math.round(PI * r / tile);
  for (let i = 0; i < rows; i++) {
    const th = (i + .5) / rows * PI, rr = Math.sin(th) * r, n = Math.max(3, Math.round(2 * PI * rr / tile)), hy = PI / rows * .47, hx = PI / n * .94;
    for (let j = 0; j < n; j++) {
      const ph = (j + (i % 2) * .5) / n * PI * 2, pt = (a, b) => V3(Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)).multiplyScalar(r);
      const a = pt(th - hy, ph - hx), b = pt(th - hy, ph + hx), c = pt(th + hy, ph + hx), d = pt(th + hy, ph - hx), nn = V3(Math.sin(th) * Math.sin(ph) + (rnd() - .5) * .16, Math.cos(th) + (rnd() - .5) * .16, Math.sin(th) * Math.cos(ph) + (rnd() - .5) * .16).normalize();
      for (const q of [a, d, c, a, c, b]) { P.push(q.x, q.y, q.z); N.push(nn.x, nn.y, nn.z); }
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3));
  return g;
}
// Miroir éclairé par trois projecteurs de couleur qui tournent
const discoMat = tint => patch(keep(new T.MeshStandardMaterial({ color: lin(tint), roughness: .3 })), 'disco', { pars: STUDIO, frag: `
  vec3 sV = normalize(vViewPosition), sR = reflect(-sV, normal); float t = uTime * .9;
  vec3 e = studio(sR) * .95 * (diffuseColor.rgb * .5 + .5);
  e += vec3(1.6, .25, .9) * pow(max(dot(sR, normalize(vec3(sin(t) * 1.2, .35, cos(t)))), 0.), 14.);
  e += vec3(.2, .9, 1.7) * pow(max(dot(sR, normalize(vec3(sin(t + 2.1) * 1.2, .1, cos(t + 2.1)))), 0.), 14.);
  e += vec3(1.7, 1.2, .3) * pow(max(dot(sR, normalize(vec3(sin(t + 4.2) * 1.2, -.2, cos(t + 4.2)))), 0.), 14.);
  outgoingLight = e;` });
P3.BUILD.facette = (sk, opts) => {
  const PK = '#FF3D9A', VI = '#8B3DFF', gold = metal(GOLD), suit = sequinMat(keep(new T.MeshPhysicalMaterial({ color: lin(PK), metalness: .5, roughness: .4 })), PK), suit2 = sequinMat(keep(new T.MeshPhysicalMaterial({ color: lin(VI), metalness: .5, roughness: .4 })), VI), white = gloss('#FFFFFF', .3);
  suit.side = suit2.side = T.DoubleSide;
  const { g, R, B, H } = figure({ rig: { shoulder: .47 }, leg: suit, torso: suit, pelvis: suit, arm: suit, hand: discoMat('#DDE3F2'), 
    foot: (F, s, x, L) => { F.add(mesh(rbox(.32, .16, .56, .06), gold, [x, .08, .1]), mesh(sph(.17, 24, 16), suit2, [x, .2, .12], null, [1, .7, 1.4])); L.add(mesh(lathe([[.145, .62], [.15, .46], [.19, .34], [.29, .2], [.36, .12]], 40), suit2, [x, 0, 0])); } });
  // manches évasées
  [-1, 1].forEach((s, i) => { const A = R.arms[i].fore, c = mesh(lathe([[.13, .22], [.15, .1], [.21, 0], [.28, -.06]], 32), suit2, [.7 * s, .86, .06]); c.quaternion.setFromUnitVectors(V3(0, -1, 0), V3(.2 * s, -.48, .06).normalize()); A.add(c); });
  // grand col, décolleté argenté, ceinture étoile
  B.add(mesh(sph(.55, 32, 24), discoMat('#DDE3F2'), [0, 1.08, .06], null, [.36, .86, .82]));
  [-1, 1].forEach(s => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.3, .12, .52, .02); sh.quadraticCurveTo(.4, -.14, .3, -.36); sh.quadraticCurveTo(.12, -.24, 0, 0); const c = mesh(new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3 }), white, [.08 * s, 1.5, .34], [-.38, s * .42, s * .12]); if (s < 0) { c.scale.x = -1; c.material = keep(white.clone()); c.material.side = T.DoubleSide; } B.add(c); });
  B.add(torsoRing(.68, .06, gold, .03), mesh(star(.17, .05), gold, [0, .68, .47]), mesh(sph(.05, 16, 12), gloss(PK, .1), [0, .68, .55]));
  // tête : boule à facettes avec son attache
  const ball = new T.Group(); ball.position.set(0, 2.22, 0); H.add(ball);
  const core = mesh(sph(.915, 48, 36), clay('#3A3550', .5)); ball.add(core, mesh(mirrorBall(.935, .118), discoMat('#EEF1FA'))); g.userData.headMesh = core;
  ball.add(mesh(cyl(.17, .2, .12, 28), gold, [0, .96, 0]), mesh(tor(.1, .028, 10, 28), gold, [0, 1.1, 0]));
  // boucles d'oreilles : mini boules
  [-1, 1].forEach(s => { const j = swayJoint(R, H, .96 * s, 2.02, .1, 90, 4, 1.8).in; j.add(mesh(cyl(.008, .008, .2, 6), gold, [.97 * s, 1.93, .1]), mesh(mirrorBall(.12, .05, 9), discoMat('#EEF1FA'), [.97 * s, 1.74, .1]), mesh(sph(.112, 20, 14), clay('#3A3550', .5), [.97 * s, 1.74, .1])); });
  // lunettes étoiles serties et lèvres brillantes
  const frame = gloss(PK, .15), lens = studioMat(gloss('#2A0B3F', .1), .55, .8);
  const big = (r, d) => { const sh = new T.Shape(); for (let k = 0; k < 10; k++) { const a = PI / 2 + k * PI / 5, q = k % 2 ? r * .56 : r; k ? sh.lineTo(Math.cos(a) * q, Math.sin(a) * q) : sh.moveTo(Math.cos(a) * q, Math.sin(a) * q); } sh.closePath(); return new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: .03, bevelSize: .035, bevelSegments: 4 }); };
  [-1, 1].forEach(s => { const L = new T.Group(); L.position.set(.4 * s, 2.36, .84); L.rotation.set(-.12, .36 * s, -.1 * s); L.add(mesh(big(.37, .06), frame), mesh(big(.24, .03), lens, [0, 0, .075])); for (let k = 0; k < 5; k++) { const a = PI / 2 + k * PI * 2 / 5; L.add(mesh(sph(.032, 12, 8), studioMat(gloss('#FFFFFF', .05), 1, .5), [Math.cos(a) * .335, Math.sin(a) * .335, .1])); } H.add(L); });
  H.add(mesh(taper([[-.1, 2.38, .97], [0, 2.42, 1.0], [.1, 2.38, .97]], .035, .035, 14, 8, .1), frame));
  const lipM = gloss('#FF1F6B', .12), dz = (x, y) => Math.sqrt(Math.max(.01, .95 * .95 - x * x - (y - 2.22) ** 2));
  const curve = (pts, r0, r1, rd = .5, mt = lipM, up = .02) => mesh(taper(pts.map(([x, y]) => [x, y, dz(x, y) + up]), r0, r1, 30, 12, rd), mt);
  moods(R, H, opts.mood || 'happy', (G, m) => {
    if (m === 'happy') G.add(curve([[-.25, 1.86], [-.1, 1.8], [0, 1.815], [.1, 1.8], [.25, 1.86]], .045, .045), curve([[-.24, 1.85], [-.1, 1.765], [0, 1.75], [.1, 1.765], [.24, 1.85]], .055, .055));
    if (m === 'grin') G.add(mesh(sph(1, 32, 20), clay('#5B1030', .7), [0, 1.8, dz(0, 1.8) - .03], [.42, 0, 0], [.25, .11, .06]), mesh(rbox(.36, .07, .04, .02), clay('#FFFFFF', .3), [0, 1.85, dz(0, 1.85) + .015], [.36, 0, 0]), curve([[-.3, 1.91], [-.14, 1.89], [0, 1.9], [.14, 1.89], [.3, 1.91]], .04, .04), curve([[-.3, 1.91], [-.17, 1.74], [0, 1.68], [.17, 1.74], [.3, 1.91]], .052, .052));
    if (m === 'wow') { const p = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * PI * 2; p.push([Math.cos(a) * .1, 1.8 + Math.sin(a) * .115]); } G.add(mesh(sph(1, 24, 16), clay('#5B1030', .7), [0, 1.8, dz(0, 1.8) - .03], [.42, 0, 0], [.1, .11, .05]), curve(p, .045, .045, 0)); }
    if (m === 'sad') G.add(curve([[-.2, 1.74], [-.08, 1.83], [0, 1.82], [.08, 1.83], [.2, 1.74]], .045, .045), curve([[-.18, 1.73], [0, 1.77], [.18, 1.73]], .045, .045));
  });
  // reflets qui tournent autour d'elle
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#FF7AC3', 2.3, 1.9, .5); motes(A, { n: 46, size: .16, sprite: 'dot', colors: ['#FF6FB5', '#6FE3FF', '#FFD65C', '#C9A0FF', '#FFFFFF'], path: `float an = s.x * 6.283 + uTime * (.35 + s.w * .2), y = .1 + s.y * 3.1, rr = 1.25 + s.z * .75; p = vec3(sin(an) * rr, y, cos(an) * rr * .7 - .25); a = (.35 + .55 * step(.5, s.w)) * smoothstep(-1.2, .2, p.z + 1.); k = .5 + .7 * s.w;` });
    motes(A, { n: 12, size: .3, sprite: 'spark', colors: ['#FFFFFF', '#FFF0B8'], seed: 21, path: `float u = fract(uTime * .55 + s.x); float an = s.y * 6.283; p = vec3(sin(an) * .95, 2.22 + (s.z - .5) * 1.6, abs(cos(an)) * .95 + .1); a = sin(u * 3.1416); k = .4 + a * .8; r = u * 1.2;` }); }
  headBox(g, 1.12, 1.5, 3.2);
  return g;
};

/* ---------- bruits communs aux matières cosmiques, de lave et de glace ---------- */
const NOISE = `
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { return n3(p) * .5 + n3(p * 2.03 + 7.) * .27 + n3(p * 4.1 + 3.) * .15 + n3(p * 8.2) * .08; }
float fb2(vec3 p) { return n3(p) * .62 + n3(p * 2.6 + 7.) * .38; }`;

/* ================= STELLA NOVA : fille de l'espace ================= */
// Le corps est une fenêtre sur la galaxie : le décor reste immobile pendant qu'elle bouge
const galaxyMat = (rim = '#8FE9FF', wob = 0) => patch(keep(new T.MeshStandardMaterial({ color: 0x000000, roughness: .5 })), 'galaxy' + (wob ? 'w' : ''), { uniforms: { uRimC: { value: lin(rim) } },
  vert: wob ? `float wk = smoothstep(.0, 1., uv.x); transformed += vec3(sin(uTime * 2.2 + position.y * 2.4 + position.x * 3.), cos(uTime * 1.7 + position.x * 2.5) * .6, cos(uTime * 2. + position.y * 2.)) * .11 * wk;` : '',
  pars: 'uniform vec3 uRimC;\n' + NOISE, frag: `
  vec3 sV = normalize(vViewPosition); float nv = clamp(dot(normal, sV), 0., 1.);
  vec2 w = -vViewPosition.xy; vec3 q = vec3(w * .95 + normal.xy * .16, uTime * .06);
  float f = fbm(q * 1.5), g = fb2(q * 2.4 + 5.), e = fb2(q * 1.9 + 11.);
  vec3 c = mix(vec3(.018,.008,.075), vec3(.20,.035,.52), smoothstep(.34,.66,f));
  c = mix(c, vec3(.95,.10,.52), smoothstep(.50,.80,g) * .75);
  c = mix(c, vec3(.03,.42,.95), smoothstep(.50,.82,e) * .75);
  c += vec3(1.,.6,.45) * pow(smoothstep(.55,.95,f * g * 2.4), 3.) * .35;
  for (int k = 0; k < 2; k++) { float sc = k == 0 ? 15. : 31.; vec2 s = w * sc + float(k) * 9.; vec2 id = floor(s), u = fract(s) - .5; float h = h3(vec3(id, 2. + float(k))), h2 = h3(vec3(id, 5.));
    float d = length(u - (vec2(h2, fract(h2 * 7.)) - .5) * .5); c += vec3(1.,.95,1.2) * step(.72, h) * smoothstep(.16 * (h - .5) * 2.2, .0, d) * (.55 + .45 * sin(uTime * (2. + h2 * 4.) + h2 * 40.)) * 1.5; }
  outgoingLight = c * 1.05 + uRimC * (pow(1. - nv, 3.4) * 1.15) + vec3(.55,.2,.95) * pow(1. - nv, 1.6) * .16;` });
P3.BUILD.stella = (sk, opts) => {
  const gal = galaxyMat(), gold = metal('#FFD166'), glow = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF, toneMapped: false })), cy = glowMat('#8FF3FF');
  const g = new T.Group(), R = skeleton(g, { shoulder: .43, armY: 1.3, neck: 1.5 }), B = R.body.in, H = R.head.in;
  // pas de jambes : une traîne de comète qui ondule
  const tail = chain(B, [[0, .78, 0], [0, .52, .02], [.04, .28, .06], [.12, .06, .1], [.24, -.12, .1], [.38, -.22, .04]], [.36, .31, .23, .16, .09, .03], gal);
  R.tick.push(t => tail.forEach((j, k) => { j.rotation.z = Math.sin(t * 2.2 - k * .8) * (.05 + k * .05); j.rotation.x = Math.cos(t * 1.7 - k * .7) * (.03 + k * .03); }));
  B.add(mesh(sph(.5, 48, 32), gal, [0, 1.04, 0], null, [.92, 1.02, .78]));
  // jupe-anneau de poussière d'étoiles et ceinture d'or
  B.add(mesh(lathe([[.36, .84], [.5, .76], [.68, .6], [.8, .46]], 56), (() => { const m = galaxyMat('#FFB3EC'); m.side = T.DoubleSide; return m; })()), mesh(tor(.8, .02, 10, 72), gold, [0, .46, 0], [PI / 2, 0, 0]));
  B.add(mesh(tor(.4, .045, 12, 48), gold, [0, .84, 0], [PI / 2, 0, 0], [1, .85, 1]), mesh(star(.13, .04), gold, [0, .84, .36]), mesh(sph(.04, 14, 10), cy, [0, .84, .43]));
  // épaulettes et collier en or
  [-1, 1].forEach((s, i) => {
    const A = stretchArm(R.arms[i], .105, gal, [.43 * s, 1.3, 0], [.62 * s, .84, .06]), W = R.arms[i].wrist = joint(A, .65 * s, .74, .1);
    const c = mesh(tor(.115, .032, 10, 28), gold, [.62 * s, .84, .06], [PI / 2 - .2, s * .35, 0]); A.add(c); hand(W.in, s, gal, [.65 * s, .73, .1], [0, 0, s * .12]);
    R.arms[i].in.add(mesh(new T.SphereGeometry(.2, 32, 18, 0, PI * 2, 0, PI * .5), gold, [.45 * s, 1.33, 0], [0, 0, -s * .5]), mesh(star(.07, .02), cy, [.56 * s, 1.44, .12], [-.2, s * .5, 0]));
  });
  B.add(mesh(tor(.27, .035, 12, 44), gold, [0, 1.5, .02], [PI / 2 - .1, 0, 0]), mesh(star(.09, .03), cy, [0, 1.38, .36], [-.2, 0, 0]));
  // tête ronde, yeux de lumière
  const head = mesh(sph(.86, 72, 54), gal, [0, 2.2, 0], null, [1.02, .94, .92]); H.add(head); g.userData.headMesh = head;
  B.add(mesh(cyl(.17, .22, .3, 24), gal, [0, 1.5, 0]));
  const fz = (x, y) => Math.sqrt(Math.max(.02, 1 - (x / .877) ** 2 - ((y - 2.2) / .81) ** 2)) * .79;
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => { const x = .31 * s, y = 2.2, z = fz(x, y);
      if (m === 'grin') { G.add(arc(x, y, z + .02, .13, .11, .034, glow)); return; }
      const e = new T.Group(); e.position.set(x, y, z); e.rotation.y = x * .8; const big = m === 'wow' ? 1.2 : 1;
      e.add(mesh(sph(.13 * big, 28, 20), glow, null, null, [.82, m === 'sad' ? .8 : 1.35, .35]), mesh(sph(.05, 14, 10), glowMat('#4CC9FF'), [.0, m === 'sad' ? -.03 : .02, .035], null, [1, 1.3, .5])); G.add(e); R.eyes.push(e);
      [0, 1].forEach(k => G.add(mesh(taper([[x + s * .11, y + .12 - k * .05, z], [x + s * (.19 + k * .01), y + .17 - k * .07, z - .03]], .017, .006, 8, 6), glow))); });
    [-1, 1].forEach(s => [0, 1, 2].forEach(k => { const x = (.44 + k * .07) * s, y = 2.03 + (k % 2) * .045; G.add(mesh(star(.03, .006), glowMat('#FF9BE8'), [x, y, fz(x, y) + .01], [0, x * .9, .3 * k])); }));
    if (m === 'happy') G.add(arc(0, 1.98, fz(0, 1.98) + .01, .12, -.05, .022, glow));
    if (m === 'grin') { const sh = new T.Shape(); sh.moveTo(-.17, .03); sh.quadraticCurveTo(0, -.03, .17, .03); sh.quadraticCurveTo(.13, -.15, 0, -.15); sh.quadraticCurveTo(-.13, -.15, -.17, .03); G.add(mesh(new T.ExtrudeGeometry(sh, { depth: .01, bevelEnabled: false }), glow, [0, 1.99, fz(0, 1.94) + .005], [.12, 0, 0])); }
    if (m === 'wow') G.add(mesh(sph(.065, 20, 14), glow, [0, 1.92, fz(0, 1.92)], null, [1, 1.25, .3]));
    if (m === 'sad') G.add(arc(0, 1.9, fz(0, 1.9) + .01, .1, .045, .022, glow));
  });
  // chevelure de nébuleuse : grandes mèches qui flottent
  const hair = galaxyMat('#FF9BE8', 1), roots = [[-.55, 2.72, .1, -1.35, 2.75, -1.55, 2.2], [-.42, 2.88, -.05, -1.1, 3.25, -1.5, 3.05], [-.15, 3.0, -.1, -.55, 3.5, -1.0, 3.62], [.18, 3.0, -.1, .3, 3.55, -.15, 3.85], [.45, 2.86, -.1, .95, 3.35, .85, 3.7], [.62, 2.66, -.05, 1.35, 2.95, 1.55, 3.3], [.74, 2.42, -.15, 1.4, 2.35, 1.72, 2.6], [-.74, 2.42, -.15, -1.25, 2.1, -1.35, 1.6]];
  const hg = new T.Group(); H.add(hg);
  roots.forEach(([x, y, z, x2, y2, x3, y3], k) => hg.add(mesh(taper([[x * .75, y - .12, z], [x, y, z - .06], [x2 * .92, y2, z - .22], [x3 * .92, y3, z - .3]], .3, .035, 40, 16, .5), hair)));
  hg.add(mesh(sph(.84, 56, 40), hair, [0, 2.3, -.24], null, [1.07, .98, .86]));
  [[[-.05, 2.98, .35], [-.4, 2.86, .66], [-.72, 2.56, .56], [-.88, 2.16, .3], [-.92, 1.86, .12]], [[-.05, 2.98, .35], [.3, 2.88, .68], [.62, 2.62, .62], [.84, 2.32, .38], [.94, 2.02, .16]], [[-.1, 2.98, .3], [-.12, 2.86, .72], [.12, 2.7, .82], [.4, 2.62, .78]]].forEach((q, k) => hg.add(mesh(taper(q, k === 2 ? .13 : .2, .05, 34, 14, .5), hair)));
  R.tick.push((t, b) => { hg.children.forEach((m, k) => { if (k < 8) m.rotation.z = Math.sin(t * 1.4 + k) * .035; }); });
  hg.position.z = -.02;
  // anneau de Saturne et petites planètes
  const sat = new T.Group(); sat.userData.fx = true; sat.position.set(0, 2.3, 0); sat.rotation.set(.34, 0, -.2); H.add(sat);
  const ringM = patch(keep(new T.MeshStandardMaterial({ color: lin('#FFD9A0'), transparent: true, side: T.DoubleSide, roughness: .5, depthWrite: false })), 'saturne', { pars: NOISE, frag: 'float rr = length(vObj.xy); float bd = .55 + .45 * sin(rr * 95.) * n3(vec3(rr * 30., 1., 1.)); outgoingLight = mix(vec3(1.2,.62,.95), vec3(.6,.8,1.5), smoothstep(1.12, 1.5, rr)) * (.55 + .5 * bd); diffuseColor.a = bd * smoothstep(1.1, 1.16, rr) * smoothstep(1.52, 1.4, rr) * .85;' });
  sat.add(mesh(new T.RingGeometry(1.1, 1.52, 128, 1), ringM, null, [PI / 2, 0, 0]));
  const orb = (r, col, d, sp, ph, ty) => { const o = mesh(sph(r, 28, 20), gloss(col, .4), null); const G = new T.Group(); G.add(o); if (ty) G.add(mesh(tor(r * 1.5, r * .16, 8, 36), gloss('#FFE3A3', .4), null, [1.2, .3, 0])); sat.add(G); R.tick.push(t => { const a = t * sp + ph; G.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); }); };
  orb(.12, '#FF7AB8', 1.36, .8, .5); orb(.085, '#5BE0FF', 1.5, 1.15, 2.6); orb(.15, '#FFB14A', 1.52, .55, 4.1, true);
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#7A5CFF', 2.5, 1.7, .55); motes(A, { n: 44, size: .15, sprite: 'spark', colors: ['#7A5CFF', '#FF7AD9', '#4CC9FF', '#FFFFFF'], path: `float an = s.x * 6.283 + uTime * .22; float u = fract(s.y + uTime * .05); p = vec3(sin(an) * (1. + s.z * .85), u * 3.8 - .2, cos(an) * (1. + s.z * .85) * .7 - .2); a = sin(u * 3.1416) * (.45 + .55 * sin(uTime * 3. + s.w * 30.)); k = .4 + .8 * s.w; r = uTime * .4 + s.w * 6.;` }); }
  headBox(g, 1.12, 1.45, 3.15);
  return g;
};

/* ================= ROC STAR : star du hard rock, en vraie roche ================= */
// Caillou taillé : icosaèdre bosselé, à facettes, avec de la lave dans les fissures
function rockGeo(sx, sy, sz, seed = 1, det = 3, rough = .16) {
  const g = new T.IcosahedronGeometry(1, det), p = g.attributes.position, v = V3(), f = (x, y, z) => Math.sin(x * 2.3 + seed) * Math.cos(y * 2.7 + seed * 1.7) + Math.sin(z * 3.1 + seed * .6 + x) * .6 + Math.sin((x + y) * 5.1 + seed) * .35;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + rough * f(v.x, v.y, v.z) * .5; p.setXYZ(i, v.x * k * sx, v.y * k * sy, v.z * k * sz); }
  g.computeVertexNormals();
  return g;
}
const lavaMat = (scale = 3.2, heat = 1) => { const m = patch(keep(new T.MeshStandardMaterial({ color: lin('#3B2F3A'), roughness: .85, flatShading: true })), 'lave', { uniforms: { uSc: { value: scale }, uHt: { value: heat } }, pars: 'uniform float uSc, uHt;\n' + NOISE + `
  vec2 voro(vec3 x) { vec3 n = floor(x), f = fract(x); float d1 = 8., d2 = 8.; for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 g = vec3(float(i), float(j), float(k)); vec3 o = vec3(h3(n + g), h3(n + g + 17.), h3(n + g + 31.)); float d = length(g + o - f); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } return vec2(d1, d2); }`, frag: `
  vec3 q = vObj * uSc; q += (vec3(n3(q * 1.3), n3(q * 1.3 + 9.), n3(q * 1.3 + 21.)) - .5) * .7; vec2 vo = voro(q); float ed = vo.y - vo.x;
  float pulse = .72 + .28 * sin(uTime * 2.2 + vObj.y * 3. + n3(q * .6) * 6.) + uBeat * .35;
  float cr = smoothstep(.10, .015, ed), gl = smoothstep(.36, .0, ed);
  vec3 hot = mix(vec3(1.1,.07,.005), vec3(1.7,.62,.07), smoothstep(.45, 1., cr * pulse));
  outgoingLight = outgoingLight * (1. - cr) * (.85 + .3 * n3(q * 5.)) + vec3(.8,.09,.01) * gl * gl * .42 * uHt + hot * cr * pulse * uHt;` }); return m; };
// Flammes modelées : dégradé du jaune au rouge, la pointe danse
const flameMat = (a = '#FFF3A6', b = '#FF8A1E', c = '#FF2E1F') => patch(keep(new T.MeshStandardMaterial({ color: 0x000000, roughness: 1 })), 'flamme', { uniforms: { uF0: { value: lin(a) }, uF1: { value: lin(b) }, uF2: { value: lin(c) } },
  vert: 'float fk = smoothstep(0., 1., uv.x); transformed += vec3(sin(uTime * 7. + position.x * 5. + position.z * 4.) * .10 + sin(uTime * 11.3 + position.y * 6.) * .05, (sin(uTime * 9. + position.x * 8.) * .5 + .5) * .12, cos(uTime * 6.1 + position.y * 4.) * .07) * fk; vObj = vec3(uv, 0.);',
  pars: 'uniform vec3 uF0, uF1, uF2;', frag: 'float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); float h = vObj.x + (1. - nv) * .22; outgoingLight = mix(mix(uF0 * 1.5, uF1 * 1.6, smoothstep(.0, .5, h)), uF2 * 1.5, smoothstep(.42, .98, h));' });
P3.BUILD.rocstar = (sk, opts) => {
  const rock = lavaMat(), rockB = lavaMat(2.6, 1.15), dark = clay('#201821', .8), chrome = metal('#D8DEE9'), fl = flameMat(), hot = keep(new T.MeshBasicMaterial({ color: new T.Color('#FFE27A'), toneMapped: false }));
  dark.flatShading = true;
  const g = new T.Group(), R = skeleton(g, { hip: .27, shoulder: .62, armY: 1.38, neck: 1.62 }), B = R.body.in, H = R.head.in;
  [-1, 1].forEach((s, i) => {
    R.shins[i].in.add(mesh(rockGeo(.21, .3, .21, 3 + i, 2), rock, [.27 * s, .4, 0])); R.legs[i].in.add(mesh(rockGeo(.27, .17, .36, 8 + i, 2), rockB, [.28 * s, .14, .08]));
    const A = new T.Group(), arm = R.arms[i]; arm.in.add(mesh(rockGeo(.24, .24, .24, 12 + i, 2), rockB, [.66 * s, 1.42, 0]), mesh(rockGeo(.15, .28, .15, 15 + i, 2), rock, [.76 * s, 1.14, .03])); arm.in.add(A);
    const W = arm.wrist = joint(A, .84 * s, .86, .08); W.in.add(mesh(rockGeo(.25, .25, .25, 21 + i, 2), rockB, [.84 * s, .84, .08]), mesh(tor(.17, .045, 10, 26), chrome, [.8 * s, 1.04, .05], [PI / 2 - .1, s * .25, 0])); [0, 1, 2, 3, 4].forEach(k => { const a = k / 5 * PI * 2; W.in.add(mesh(new T.ConeGeometry(.035, .1, 6), chrome, [.8 * s + Math.cos(a) * .22, 1.04, .05 + Math.sin(a) * .22], [Math.sin(a) * PI / 2, 0, -Math.cos(a) * PI / 2])); });
    arm.ext = k => A.position.set(.12 * s * (k - 1), -.38 * (k - 1), 0);
  });
  B.add(mesh(rockGeo(.48, .28, .38, 5, 3), rock, [0, .62, 0]), mesh(rockGeo(.7, .52, .5, 6, 3), rockB, [0, 1.14, 0]), mesh(rockGeo(.34, .2, .3, 44, 2), rock, [0, 1.58, 0]));
  const belt = mesh(tor(.46, .07, 6, 14), dark, [0, .74, 0], [PI / 2, 0, 0], [1.04, .86, 1]); B.add(belt, mesh(star(.15, .05), chrome, [0, .74, .42]));
  // tête : bloc à grosse arcade, mâchoire carrée
  const head = mesh(rockGeo(.86, .7, .74, 9, 4, .12), rock, [0, 2.24, 0]); H.add(head); g.userData.headMesh = head;
  H.add(mesh(rockGeo(.72, .15, .24, 31, 3, .22), rockB, [0, 2.44, .58], [.12, 0, 0]), mesh(rockGeo(.62, .22, .3, 27, 3, .14), rockB, [0, 1.76, .42]), mesh(rockGeo(.13, .12, .14, 40, 2), rockB, [0, 2.14, .76]));
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => { const e = new T.Group(); e.position.set(.3 * s, 2.24, .7); e.rotation.set(0, .3 * s, 0); G.add(e);
      if (m === 'grin') { e.add(arc(0, -.02, .03, .13, .1, .036, hot)); return; }
      e.add(mesh(sph(.13, 20, 14), clay('#0E0710', .9), [0, 0, -.03], null, [1.25, 1, .5]), mesh(sph(m === 'wow' ? .1 : .085, 20, 14), hot, [0, m === 'sad' ? -.03 : 0, .02], null, [1.15, m === 'happy' ? .78 : 1, .5])); R.eyes.push(e); });
    const bk = keep(new T.MeshBasicMaterial({ color: new T.Color('#FF7A1A'), toneMapped: false })), M = (pts, r = .036) => G.add(mesh(taper(pts.map(([x, y]) => [x, y, .72 - Math.abs(x) * .22]), r, r, 26, 8, .4), hot));
    if (m === 'happy') { M([[-.33, 2.0], [-.22, 1.9], [-.08, 1.86], [.06, 1.85], [.2, 1.89], [.33, 2.02]], .04); [-.2, .2].forEach(x => G.add(mesh(new T.ConeGeometry(.045, .11, 5), rockB, [x, 1.95, .7], [PI, 0, 0]))); }
    if (m === 'grin') { const sh = new T.Shape(); [[-.36, .1], [-.22, .05], [0, .07], [.22, .05], [.36, .1], [.27, -.1], [.12, -.15], [0, -.12], [-.12, -.15], [-.27, -.1]].forEach(([x, y], k) => k ? sh.lineTo(x, y) : sh.moveTo(x, y)); G.add(mesh(new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: false }), bk, [0, 1.86, .7], [.08, 0, 0])); [-.24, -.12, 0, .12, .24].forEach((x, k) => { G.add(mesh(rockGeo(.05, .05, .04, 50 + k, 1), rockB, [x, 1.92, .725])); if (k % 2) G.add(mesh(rockGeo(.05, .045, .04, 60 + k, 1), rockB, [x, 1.76, .725])); }); }
    if (m === 'wow') G.add(mesh(sph(.12, 20, 14), hot, [0, 1.84, .69], null, [1, 1.15, .4]));
    if (m === 'sad') M([[-.22, 1.8], [-.1, 1.88], [0, 1.86], [.1, 1.88], [.22, 1.8]]);
  });
  // crinière de flammes
  const F = new T.Group(); H.add(F);
  [[-.5, 2.62, 0, -.95, 3.05, -1.02, 3.4, .2], [-.28, 2.78, .1, -.5, 3.35, -.72, 3.85, .25], [0, 2.84, .12, .02, 3.5, -.1, 4.15, .29], [.28, 2.78, .1, .52, 3.35, .5, 3.88, .25], [.5, 2.62, 0, .95, 3.05, 1.15, 3.35, .2], [-.18, 2.72, -.35, -.2, 3.3, -.4, 3.7, .24], [.2, 2.72, -.35, .25, 3.3, .3, 3.75, .24], [-.62, 2.4, -.25, -1.1, 2.7, -1.35, 2.95, .18], [.62, 2.4, -.25, 1.1, 2.7, 1.4, 2.9, .18], [0, 2.8, .4, .12, 3.1, .08, 3.42, .16]].forEach(([x, y, z, x2, y2, x3, y3, r]) => F.add(mesh(taper([[x * .8, y - .18, z], [x, y + .05, z], [x2, y2, z - .06], [x3, y3, z - .12]], r, .02, 34, 14, .42), fl)));
  R.tick.push((t, b) => { const k = Math.exp(-5 * (b % 1)); F.scale.set(1 + .02 * Math.sin(t * 9), 1 + .1 * k, 1); F.position.y = -.27 * k; });
  // guitare en V, cordes de lave
  const G = new T.Group(), gm = studioMat(gloss('#1A1220', .2), .35, 1), ed = glowMat('#FF6A1A'), sh = new T.Shape();
  [[0, .16], [.1, .1], [.5, -.62], [.3, -.66], [0, -.22], [-.3, -.66], [-.5, -.62], [-.1, .1]].forEach(([x, y], k) => k ? sh.lineTo(x, y) : sh.moveTo(x, y)); sh.closePath();
  G.add(mesh(new T.ExtrudeGeometry(sh, { depth: .1, bevelEnabled: true, bevelThickness: .03, bevelSize: .035, bevelSegments: 3 }), gm, [0, 0, -.05]), mesh(new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .055, bevelSegments: 1 }), ed, [0, 0, -.012]));
  G.add(mesh(new T.BoxGeometry(.1, 1.0, .06), clay('#3B2430', .5), [0, .62, .03]), mesh(rbox(.2, .26, .06, .03), gm, [0, 1.22, .03], [0, 0, .2]));
  [-.03, -.01, .01, .03].forEach(x => G.add(mesh(cyl(.005, .005, 1.45, 5), ed, [x, .45, .085]))); [-.1, -.02].forEach(y => G.add(mesh(rbox(.17, .05, .04, .015), chrome, [0, y, .08])));
  for (let k = 0; k < 3; k++) [-1, 1].forEach(s => G.add(mesh(sph(.024, 10, 8), chrome, [.12 * s, 1.15 + k * .07, .04])));
  G.position.set(-.06, .98, .62); G.rotation.set(-.05, -.08, -1.0); G.scale.setScalar(1.12); B.add(G);
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#FF5A1F', 2.4, 1.9, .5); motes(A, { n: 42, size: .1, sprite: 'dot', colors: ['#FF7A1A', '#FFC23A', '#FF3B1F', '#FFE27A'], path: `float u = fract(uTime * (.22 + s.w * .2) + s.x); float an = s.y * 6.283; p = vec3(sin(an) * (.55 + s.z * .9) + sin(uTime * 2. + s.w * 9.) * .12, u * 4.3, cos(an) * (.5 + s.z * .5)); a = smoothstep(0., .1, u) * smoothstep(1., .45, u); k = (1.3 - u) * (.5 + s.w);` }); }
  headBox(g, 1.0, 1.5, 3.35);
  return g;
};

/* ================= ROCK'N'OS : squelette de concert ================= */
P3.BUILD.rocknos = (sk, opts) => {
  const NE = '#39FF9C', PK = '#FF3DAE', bone = patch(clay('#F6F1E4', .55), 'os', { uniforms: { uG: { value: lin(NE) } }, pars: 'uniform vec3 uG;', frag: 'float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += uG * pow(1. - nv, 1.7) * (.85 + .6 * uBeat);' });
  const neon = keep(new T.MeshBasicMaterial({ color: new T.Color(NE), toneMapped: false })), pink = keep(new T.MeshBasicMaterial({ color: new T.Color(PK), toneMapped: false })), dark = clay('#0B0912', .85), leather = finishMat('#1C1826', 'leather'), chrome = metal('#DCE2EE'), jean = fabric('#241F33', .9);
  const { g, R, B, H } = figure({ rig: { shoulder: .5 }, leg: jean, torso: leather, arm: leather, hand: bone, cuff: chrome,
    foot: (F, s, x, L) => { shoe(F, x, finishMat('#17131F', 'leather'), clay('#2F2A3F', .6)); F.add(mesh(cyl(.19, .2, .2, 28), leather, [x, .26, .02]), mesh(tor(.195, .022, 8, 28), chrome, [x, .3, .02], [PI / 2, 0, 0])); L.add(mesh(sph(.09, 18, 12), bone, [x, .46, .14], null, [1, .8, .6]), mesh(tor(.1, .02, 8, 22), jean, [x, .46, .13], null, [1.15, .9, .6])); } });
  // cage thoracique visible dans le blouson ouvert
  B.add(mesh(sph(.57, 36, 26), dark, [0, 1.0, .06], null, [.62, .95, .8]), mesh(capsule3(.045, [0, .74, .5], [0, 1.4, .46]), bone));
  [1.32, 1.19, 1.06, .93].forEach((y, k) => [-1, 1].forEach(s => B.add(mesh(taper([[.03 * s, y, .53 - Math.abs(1.05 - y) * .12], [.17 * s, y + .03, .51], [.29 * s, y - .02, .43], [.35 * s, y - .07, .33]], .04, .03, 18, 10, .3), bone))));
  [-1, 1].forEach(s => { B.add(mesh(taper([[.27 * s, 1.5, .28], [.37 * s, 1.3, .42], [.36 * s, 1.0, .47], [.3 * s, .7, .42]], .05, .045, 24, 10, .2), leather)); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(.24, .1); sh.lineTo(.2, -.16); sh.lineTo(0, -.36); sh.closePath(); const lp = mesh(new T.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 }), leather, [.2 * s, 1.46, .42], [-.3, s * .5, s * .1]); if (s < 0) { lp.scale.x = -1; lp.material = keep(leather.clone()); lp.material.side = T.DoubleSide; lp.material.onBeforeCompile = leather.onBeforeCompile; lp.material.customProgramCacheKey = leather.customProgramCacheKey; } B.add(lp);
    [0, 1, 2, 3].forEach(k => B.add(mesh(new T.ConeGeometry(.032, .09, 8), chrome, [(.36 + k * .05) * s, 1.58 - k * .035, .12 - k * .06], [0, 0, -s * .5])));   // clous
    [0, 1, 2].forEach(k => B.add(mesh(sph(.018, 8, 6), chrome, [.47 * s, .84 + k * .12, .34]))); });
  B.add(torsoRing(.67, .055, leather, .03), mesh(rbox(.26, .18, .06, .03), chrome, [0, .67, .49]), mesh(sph(.055, 16, 12), bone, [0, .685, .53], null, [1, .95, .6]), mesh(rbox(.06, .035, .03, .01), bone, [0, .635, .535]));
  // crâne : front bombé, pommettes creusées, mâchoire articulée
  const sg = new T.SphereGeometry(1, 80, 60), p = sg.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const lo = smooth(.05, -.75, v.y), f = Math.max(0, v.z); const ex = Math.abs(v.x), hole = Math.exp(-(((ex - .4) / .24) ** 2) - (((v.y + .02) / .25) ** 2)) * smooth(.15, .5, f), cheek = Math.exp(-(((ex - .62) / .16) ** 2) - (((v.y + .36) / .12) ** 2)) * smooth(.1, .4, f), brow = Math.exp(-(((ex - .36) / .26) ** 2) - (((v.y - .3) / .09) ** 2)) * smooth(.2, .5, f); let k = 1 - hole * .24 + cheek * .1 + brow * .07 - Math.exp(-((v.x / .1) ** 2) - (((v.y + .33) / .12) ** 2)) * .13 * smooth(.2, .6, f); p.setXYZ(i, v.x * .9 * k * (1 - .42 * lo), v.y * .8 * (v.y < 0 ? .86 : 1) * (k > .9 ? 1 : 1), v.z * .84 * k * (1 - .06 * lo)); }
  sg.computeVertexNormals();
  const head = mesh(sg, bone, [0, 2.28, 0]); H.add(head); g.userData.headMesh = head;
  B.add(...[0, 1, 2].map(k => mesh(tor(.1, .055, 10, 24), bone, [0, 1.5 + k * .09, 0], [PI / 2, 0, 0])));
  [-1, 1].forEach(s => H.add(mesh(sph(1, 36, 26), dark, [.335 * s, 2.265, .52], [.03, .34 * s, -.16 * s], [.262, .235, .17])));
  H.add(mesh(taper([[0, 2.1, .745], [-.05, 1.99, .74]], .035, .05, 10, 8, .5), dark), mesh(taper([[0, 2.1, .745], [.05, 1.99, .74]], .035, .05, 10, 8, .5), dark));
  const tooth = (P, x, y, z, h) => P.add(mesh(rbox(.085, h, .06, .025, 3), clay('#FFFDF4', .35), [x, y, z], [0, x * .9, 0]));
  [-.25, -.15, -.05, .05, .15, .25].forEach(x => tooth(H, x, 1.8, .6 - x * x * 1.2, .13));
  const jaw = joint(H, 0, 1.92, -.05), J = jaw.in; J.add(mesh(taper([[-.52, 2.0, .1], [-.47, 1.72, .28], [-.27, 1.6, .55], [0, 1.57, .62], [.27, 1.6, .55], [.47, 1.72, .28], [.52, 2.0, .1]], .1, .1, 44, 14, .2), bone)); [-.2, -.1, 0, .1, .2].forEach(x => tooth(J, x, 1.695, .59 - x * x * 1.2, .1));
  R.tick.push((t, b) => { jaw.rotation.x = .03 + (R.moods.grin.visible ? .24 : R.moods.wow.visible ? .3 : .03) * Math.max(0, Math.sin(b * PI * 2)); });
  // pupilles au néon, sourcils peints
  moods(R, H, opts.mood || 'happy', (G, m) => [-1, 1].forEach(s => {
    const e = new T.Group(); e.position.set(.335 * s, 2.255, .705); e.rotation.y = .3 * s; G.add(e);
    if (m === 'grin') e.add(arc(0, -.02, .01, .11, .1, .034, neon)); else { e.add(mesh(sph(m === 'wow' ? .1 : .082, 24, 18), neon, [0, m === 'sad' ? -.05 : 0, 0], null, [1, 1.1, .4]), mesh(sph(.03, 10, 8), keep(new T.MeshBasicMaterial({ color: 0xFFFFFF })), [.025, .035, .035])); R.eyes.push(e); }
    const t = m === 'sad' ? -.1 : m === 'wow' ? 0 : .07; G.add(mesh(taper([[.13 * s, 2.55 - t, .8], [.33 * s, 2.62 + t * .3, .755], [.54 * s, 2.55 + t * .5, .62]], .036, .018, 18, 8, .4), pink));
  }));
  // crête de flammes au néon
  const fl = flameMat('#FFF0FB', PK, '#8B2BFF'), F = new T.Group(); H.add(F);
  for (let k = 0; k < 8; k++) { const z = .52 - k * .17, y = 2.28 + Math.sqrt(Math.max(.05, 1 - (z / .86) ** 2)) * .76, h = .62 + .34 * Math.sin((k + 1.2) / 8 * PI); F.add(mesh(taper([[0, y - .12, z], [.02, y + h * .4, z - .02], [.0, y + h, z - .16 - k * .02]], .19, .02, 26, 14, .4), fl)); }
  R.tick.push((t, b) => { const k = Math.exp(-5 * (b % 1)); F.scale.y = 1 + .07 * k; F.position.y = -.2 * k; });
  // guitare étoile en bandoulière dans le dos, manche en os
  const gt = new T.Group(), gb = studioMat(gloss('#8B2BFF', .2), .4, 1), stg = new T.Shape(); for (let k = 0; k < 10; k++) { const a = PI / 2 + k * PI / 5, r = k % 2 ? .23 : .5; k ? stg.lineTo(Math.cos(a) * r, Math.sin(a) * r) : stg.moveTo(Math.cos(a) * r, Math.sin(a) * r); } stg.closePath();
  gt.add(mesh(new T.ExtrudeGeometry(stg, { depth: .09, bevelEnabled: true, bevelThickness: .03, bevelSize: .035, bevelSegments: 3 }), gb, [0, -.5, -.05]), mesh(new T.ExtrudeGeometry(stg, { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .06, bevelSegments: 1 }), neon, [0, -.5, -.01]), mesh(capsule3(.055, [0, -.3, 0], [0, .72, 0]), bone), mesh(rbox(.2, .24, .08, .03), bone, [0, .84, 0])); for (let k = 0; k < 4; k++) gt.add(mesh(cyl(.005, .005, 1.3, 5), neon, [-.03 + k * .02, .1, -.07]));
  gt.position.set(.02, 1.18, -.6); gt.rotation.set(0, 0, .85); B.add(gt, mesh(taper([[.46, 1.46, .16], [.2, 1.2, .5], [-.12, .9, .52], [-.42, .7, .3]], .035, .035, 30, 10, .1), gb));
  if (sk.fx !== false) { const A = aura(g, R); halo(A, NE, 2.3, 1.8, .42); motes(A, { n: 26, size: .15, sprite: 'spark', colors: [NE, PK, '#8B5CFF'], path: 'float u = fract(uTime * (.25 + s.w * .15) + s.x); float an = s.y * 6.283; p = vec3(sin(an) * (1. + s.z * .7), .2 + u * 3.6, cos(an) * .7 - .1); a = sin(u * 3.1416); k = .4 + .9 * s.w; r = uTime + s.w * 6.;' }); }
  headBox(g, 1.02, 1.5, 3.4);
  return g;
};
// Capsule entre deux points, en une seule géométrie simple
function capsule3(r, a, b) { const c = new T.CatmullRomCurve3([V3(...a), V3((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), V3(...b)]); const g = new T.TubeGeometry(c, 12, r, 14, false); return g; }

/* ================= TOUTANKAMIX : pharaon des platines ================= */
P3.BUILD.pharaon = (sk, opts) => {
  const gold = studioMat(keep(new T.MeshPhysicalMaterial({ color: lin('#FFB72B'), metalness: .6, roughness: .3, clearcoat: .6 })), .78, .5), blue = gloss('#1E40C8', .25), turq = gloss('#14C6C0', .25), red = gloss('#E0332B', .3), linen = fabric('#FFF6E4', .85), kohl = clay('#16265C', .5);
  // coiffe rayée or et bleu
  const nemes = patch(keep(new T.MeshPhysicalMaterial({ color: lin('#FFB72B'), metalness: .35, roughness: .38, clearcoat: .5, side: T.DoubleSide })), 'nemes', { uniforms: { uB2: { value: lin('#1B3BC4') } }, pars: 'uniform vec3 uB2;\n' + STUDIO, frag: `
    float st = step(.52, fract(vObj.y * 6.2 + abs(vObj.x) * .9)); vec3 sV = normalize(vViewPosition); vec3 en = studio(reflect(-sV, normal));
    vec3 lum = outgoingLight / max(diffuseColor.rgb, vec3(.04)); vec3 bl = uB2 * min(lum, vec3(1.6)) + en * vec3(.10,.14,.3);
    outgoingLight = mix(outgoingLight * .55 + en * diffuseColor.rgb * .8, bl, st);` });
  const { g, R, B, H, torso } = figure({ rig: { shoulder: .5 }, leg: gold, legR: .14, torso: gold, pelvis: linen, arm: gold, hand: gold,
    foot: (F, s, x) => { F.add(mesh(sph(.17, 22, 14), gold, [x, .11, .06], null, [1, .55, 1.4]), mesh(rbox(.32, .05, .52, .02), clay('#8A5A2B', .6), [x, .03, .08]), mesh(taper([[x - .13, .1, .16], [x, .19, .2], [x + .13, .1, .16]], .025, .025, 14, 8, .1), turq)); } });
  // pagne plissé, ceinture, tablier
  const kilt = lathe([[.43, .84], [.52, .7], [.6, .5], [.62, .36]], 72), kp = kilt.attributes.position; for (let i = 0; i < kp.count; i++) { const x = kp.getX(i), z = kp.getZ(i), a = Math.atan2(x, z), y = kp.getY(i), k = 1 + .035 * Math.sin(a * 26) * smooth(.84, .45, y); kp.setXYZ(i, x * k, y, z * k * .9); } kilt.computeVertexNormals(); linen.side = T.DoubleSide;
  B.add(mesh(kilt, linen), mesh(tor(.45, .055, 12, 48), blue, [0, .82, 0], [PI / 2, 0, 0], [1.1, .92, 1]), mesh(tor(.62, .022, 8, 60), gold, [0, .37, 0], [PI / 2, 0, 0], [1, .9, 1]));
  [[0, gold, .17], [1, blue, .12], [2, red, .07]].forEach(([k, m, w]) => { const sh = new T.Shape(); sh.moveTo(-w * .8, 0); sh.lineTo(w * .8, 0); sh.lineTo(w * 1.25, -.5 + k * .04); sh.lineTo(-w * 1.25, -.5 + k * .04); sh.closePath(); B.add(mesh(new T.ExtrudeGeometry(sh, { depth: .012, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1 }), m, [0, .84, .455 + k * .02], [-.22, 0, 0])); });
  const rec = record(.13, '#FF4D3D', .03); rec.position.set(0, .8, .52); rec.rotation.x = PI / 2 - .1; B.add(rec);
  // large collier à étages
  [[.62, 1.2, turq], [.54, 1.27, red], [.46, 1.33, blue], [.38, 1.39, gold], [.3, 1.44, turq]].forEach(([r, y, m]) => B.add(mesh(tor(r, .048, 12, 64), m, [0, y, .02], [PI / 2 - .12, 0, 0], [1, .84, .8])));
  for (let k = 0; k < 15; k++) { const a = -1.5 + k / 14 * 3; B.add(mesh(sph(.036, 12, 10), gold, [Math.sin(a) * .66, 1.12 + Math.abs(a) * .015, .02 + Math.cos(a) * .555], null, [1, 1.5, 1])); }
  [-1, 1].forEach((s, i) => { const F = R.arms[i].fore; [[.0, turq], [.09, blue]].forEach(([d, m]) => { const c = mesh(tor(.145, .034, 10, 30), m, [(.7 - d * .4) * s, .86 + d, .06]); c.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(.2 * s, -.48, .06).normalize()); F.add(c); }); R.arms[i].in.add(mesh(tor(.148, .03, 10, 30), turq, [.545 * s, 1.2, .01], [PI / 2, .4 * s, 0])); });
  // masque d'or
  const head = mesh(headGeo(), gold, HC, null, HS); H.add(head); g.userData.headMesh = head;
  B.add(mesh(cyl(.24, .3, .3, 24), gold, [0, 1.5, 0]));
  // némès : calotte + ailes sur les côtés + pans sur le buste + queue dans le dos
  const ng = headGeo(120, 90), q = ng.attributes.position, nn = ng.attributes.normal, v = V3(), n = V3(), hm = new Float32Array(q.count), d = V3();
  for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); n.fromBufferAttribute(nn, i); d.copy(v).normalize(); const phi = Math.abs(Math.atan2(d.x, d.z)), front = .52 - 2.1 * smooth(.95, 1.35, phi); hm[i] = d.y - front; v.addScaledVector(n, .085 + .22 * smooth(1.0, 1.9, phi) * smooth(.55, -.35, d.y) * smooth(2.9, 2.2, phi)); q.setXYZ(i, v.x, v.y, v.z); }
  ng.computeVertexNormals(); const kd = ng.index.array, keepI = []; for (let i = 0; i < kd.length; i += 3) if (Math.min(hm[kd[i]], hm[kd[i + 1]], hm[kd[i + 2]]) > -.03) keepI.push(kd[i], kd[i + 1], kd[i + 2]); ng.setIndex(keepI);
  H.add(mesh(ng, nemes, HC, null, HS), mesh(taper([[-.86, 2.36, .3], [-.62, 2.56, .5], [0, 2.6, .66], [.62, 2.56, .5], [.86, 2.36, .3]], .05, .05, 40, 12, .15), gold));
  [-1, 1].forEach(s => { const pan = new T.Group(); const sg = mesh(taper([[.84 * s, 2.1, .1], [.8 * s, 1.72, .24], [.62 * s, 1.42, .42], [.52 * s, 1.14, .52], [.5 * s, .98, .54]], .2, .17, 36, 16, .12), nemes); sg.scale.set(1, 1, 1); pan.add(sg, mesh(tor(.16, .035, 10, 26), gold, [.5 * s, .985, .54], [PI / 2, 0, 0], [1, 1, 1])); H.add(pan); });
  // uræus : cobra et disque solaire… en vinyle
  H.add(mesh(taper([[0, 2.52, .7], [0, 2.7, .84], [0, 2.86, .78], [0, 2.99, .86]], .055, .05, 26, 12, .25), gold), mesh(sph(.1, 20, 14), gold, [0, 2.84, .8], null, [1.25, 1.15, .4]), mesh(sph(.06, 14, 10), gold, [0, 3.0, .9], null, [.9, .7, 1.2])); [-1, 1].forEach(s => H.add(mesh(sph(.016, 8, 6), red, [.035 * s, 3.02, .95])));
  const sun = record(.22, '#FF4D3D', .035); sun.position.set(0, 3.2, .68); sun.rotation.x = PI / 2 - .15; H.add(sun); const sunR = mesh(tor(.23, .03, 10, 44), gold, [0, 3.2, .68], [-.15, 0, 0]); H.add(sunR); R.tick.push(t => { sun.rotation.y = -t * 2; });
  // casque de DJ
  const eg = new T.Group(); eg.position.set(0, 2.14, .06); K.earAcc(eg, { color: '#14C6C0', glow: true }, .92, 'human'); eg.scale.set(1.2, 1.05, 1.1); H.add(eg);
  // barbe tressée
  H.add(mesh(taper([[0, 1.62, .66], [0, 1.42, .74], [0, 1.2, .76], [0, 1.06, .84]], .095, .075, 30, 14, .15), blue)); for (let k = 0; k < 5; k++) H.add(mesh(tor(.09 - k * .004, .018, 8, 22), gold, [0, 1.52 - k * .095, .71 + k * .016], [PI / 2 - .12, 0, 0]));
  // visage : khôl, yeux d'obsidienne, lèvres
  const hz = (x, y, u = .01) => [x, y, headZ(x, y) + u];
  H.add(mesh(sph(.12, 28, 20), gold, [0, 2.03, headZ(0, 2.03) - .05], null, [.95, 1.0, .9]), mesh(taper([hz(0, 2.32, -.01), hz(0, 2.12, .02)], .05, .07, 14, 10, .3), gold));
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => {
      const x = .33 * s, y = 2.18;
      G.add(mesh(taper([hz(.13 * s, y - .02), hz(.22 * s, y + .1), hz(.36 * s, y + .125), hz(.5 * s, y + .03), hz(.68 * s, y + .06, .015)], .02, .028, 30, 10, .3), kohl), mesh(taper([hz(.13 * s, y - .02), hz(.24 * s, y - .1), hz(.38 * s, y - .1), hz(.52 * s, y - .02), hz(.6 * s, y - .13, .015)], .016, .02, 30, 8, .3), kohl), mesh(taper([hz(.12 * s, y + .19), hz(.32 * s, y + .27), hz(.62 * s, y + .2)], .026, .018, 22, 8, .35), kohl));
      if (m === 'grin') { G.add(mesh(taper([[-1, 0], [-.5, .06], [0, .08], [.5, .06], [1, 0]].map(([a, b]) => hz(x + a * .12, y - .03 + b, .02)), .024, .024, 20, 8, .4), kohl)); return; }
      const e = new T.Group(); e.position.set(x, y, headZ(x, y)); e.rotation.y = x * .5; e.add(mesh(sph(1, 30, 20), gloss('#FFFDF6', .15), null, null, [.15, m === 'wow' ? .12 : m === 'sad' ? .07 : .095, .04]), mesh(sph(.078, 24, 18), gloss('#1B0F08', .08), [0, 0, .012], null, [1, m === 'sad' ? .85 : 1.08, .5]), mesh(sph(.02, 10, 8), keep(new T.MeshBasicMaterial({ color: 0xFFFFFF })), [.025, .03, .05])); G.add(e); R.eyes.push(e);
    });
    const lip = studioMat(gloss('#D98A12', .3), .5, .7), L = (pts, r) => G.add(mesh(taper(pts.map(([a, b]) => hz(a, b, .012)), r, r, 26, 10, .4), lip));
    if (m === 'grin') { G.add(mesh(sph(1, 28, 16), clay('#5B1B10', .8), [0, 1.835, headZ(0, 1.835) - .02], null, [.19, .075, .05]), mesh(rbox(.28, .05, .03, .012), clay('#FFFFFF', .3), hz(0, 1.866, .02))); L([[-.21, 1.88], [0, 1.885], [.21, 1.88]], .024); L([[-.21, 1.88], [-.1, 1.775], [0, 1.755], [.1, 1.775], [.21, 1.88]], .028); }
    else if (m === 'wow') { const pts = []; for (let k = 0; k <= 14; k++) { const a = k / 14 * PI * 2; pts.push([Math.cos(a) * .075, 1.835 + Math.sin(a) * .09]); } G.add(mesh(sph(1, 20, 14), clay('#5B1B10', .8), [0, 1.835, headZ(0, 1.835) - .02], null, [.075, .09, .05])); L(pts, .026); }
    else { const u = m === 'sad' ? -1 : 1; L([[-.17, 1.845 + .03 * u], [-.06, 1.855], [0, 1.845], [.06, 1.855], [.17, 1.845 + .03 * u]], .026); L([[-.13, 1.83 + .02 * u], [0, 1.795], [.13, 1.83 + .02 * u]], .03); }
  });
  // crosse rayée dans une main, micro-sceptre dans l'autre
  holdProp(R, 0, W => { const pts = [[-.73, .3, .2], [-.73, .8, .2], [-.73, 1.35, .2], [-.72, 1.6, .2], [-.6, 1.74, .2], [-.46, 1.68, .2], [-.44, 1.54, .2]], cr = mesh(taper(pts, .045, .045, 60, 12, .1), patch(gloss('#FFB72B', .25), 'crosse', { uniforms: { uB2: { value: lin('#1B3BC4') } }, pars: 'uniform vec3 uB2;', vert: 'vObj = vec3(uv, 0.);', frag: 'float lm = dot(outgoingLight, vec3(.33)) / max(.05, dot(diffuseColor.rgb, vec3(.33))); outgoingLight = mix(outgoingLight, uB2 * min(lm, 1.7) + vec3(.03), step(.5, fract(vObj.x * 15.)));' })); W.add(cr); });
  holdProp(R, 1, W => { W.add(mesh(cyl(.045, .035, .62, 16), blue, [.72, .82, .22], [-.25, 0, 0]), mesh(sph(.13, 26, 18), gold, [.72, 1.17, .13]), mesh(tor(.13, .022, 8, 26), turq, [.72, 1.13, .14], [PI / 2 - .25, 0, 0])); [-1, 1].forEach(s => W.add(mesh(sph(.1, 20, 12), turq, [.72 + .14 * s, 1.0, .17], [0, 0, .5 * s], [1.2, .28, .4]))); });
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#FFB72B', 2.4, 1.9, .5); motes(A, { n: 34, size: .1, sprite: 'dot', colors: ['#FFC94A', '#FFE9A8', '#FF9F1C'], path: 'float an = s.x * 6.283 + uTime * (.5 + s.w * .5); float u = fract(s.y + uTime * .12); p = vec3(sin(an) * (.9 + s.z * .7), u * 3.6, cos(an) * (.9 + s.z * .5) * .75); a = sin(u * 3.1416) * .9; k = .3 + .8 * s.w;' }); motes(A, { n: 9, size: .26, sprite: 'note', colors: ['#14C6C0', '#FFB72B', '#1E40C8'], seed: 31, path: 'float an = s.x * 6.283 + uTime * .6; p = vec3(sin(an) * 1.45, 1.1 + s.y * 1.9 + sin(uTime * 1.5 + s.z * 6.) * .1, cos(an) * 1.0); a = smoothstep(-.6, .3, cos(an)); r = sin(uTime + s.w * 6.) * .3; k = .7 + .4 * s.w;' }); }
  headBox(g, 1.16, 1.45, 3.5);
  return g;
};

// Réunit plusieurs géométries en une seule (positions, normales, uv)
function merge(list) {
  const gs = list.map(g => g.index ? g.toNonIndexed() : g), n = gs.reduce((a, g) => a + g.attributes.position.count, 0), out = new T.BufferGeometry();
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of gs) { if (g.attributes[k]) a.set(g.attributes[k].array, o); o += g.attributes.position.count * s; } out.setAttribute(k, new T.BufferAttribute(a, s)); }
  return out;
}
const setUV = (g, u, v) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u === null ? a.getX(i) : u, v); return g; };

/* ================= LICORNEMUSE : licorne écossaise à cornemuse ================= */
const RAINBOW = ['#FF4F7B', '#FF9838', '#FFD93B', '#3ED37F', '#35B5FF', '#9B6BFF'];
const tartan = () => patch(fabric('#C81E3A', .85), 'tartan', { frag: `
  float a = atan(vObj.x, vObj.z) * 5.1, b = vObj.y * 9.5; vec2 f = fract(vec2(a, b)); vec3 lum = outgoingLight / max(diffuseColor.rgb, vec3(.03));
  vec3 tc = vec3(.52,.015,.045); vec2 w = step(.52, f) * step(f, vec2(.86)); tc = mix(tc, vec3(.012,.12,.075), (w.x + w.y) * .5);
  vec2 l = step(abs(f - .28), vec2(.022)); tc = mix(tc, vec3(1.,.72,.1), max(l.x, l.y) * .85); vec2 l2 = step(abs(f - .69), vec2(.02)); tc = mix(tc, vec3(.75,.85,1.), max(l2.x, l2.y) * .6);
  outgoingLight = lum * tc;` });
P3.BUILD.licorne = (sk, opts) => {
  const pearl = patch(clay('#FFF4F8', .5), 'perle', { frag: 'float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.02,.82,1.05) + vec3(.13,.02,.20), smoothstep(.75, .1, nv)) + vec3(.35,.55,.9) * pow(1. - nv, 4.) * .35;' }), gold = metal(GOLD), pink = clay('#FFB3CC', .5), tt = tartan(), wood = gloss('#3A1D14', .25), ivory = gloss('#FFF7E6', .3), rb = RAINBOW.map(x => hairMat(x));
  tt.side = T.DoubleSide;
  const { g, R, B, H } = figure({ rig: { hip: .23, shoulder: .48 }, leg: pearl, torso: pearl, pelvis: pearl, arm: pearl, armR: .13,
    foot: (F, s, x, L) => { F.add(mesh(lathe([[0, .2], [.14, .2], [.19, .02], [0, 0]], 28), gold, [x, 0, .04], null, [1, 1, 1.12])); for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2; F.add(mesh(taper([[x + Math.sin(a) * .11, .3, .04 + Math.cos(a) * .11], [x + Math.sin(a) * .22, .2, .04 + Math.cos(a) * .22], [x + Math.sin(a) * .25, .07, .04 + Math.cos(a) * .25]], .055, .015, 10, 8, .4), pearl)); } },
    handFn: (W, s, [x, y, z]) => W.add(mesh(sph(.145, 24, 18), pearl, [x, y + .06, z]), mesh(cyl(.115, .14, .12, 24), gold, [x, y - .05, z])) });
  // kilt plissé, ceinturon, sporran
  const kg = lathe([[.46, .86], [.55, .7], [.64, .48], [.67, .34]], 84), kp = kg.attributes.position; for (let i = 0; i < kp.count; i++) { const x = kp.getX(i), z = kp.getZ(i), y = kp.getY(i), a = Math.atan2(x, z), k = 1 + .03 * Math.sin(a * 24) * smooth(.86, .5, y); kp.setXYZ(i, x * k, y, z * k * .92); } kg.computeVertexNormals();
  B.add(mesh(kg, tt), mesh(tor(.475, .055, 12, 48), gloss('#1E1420', .3), [0, .85, 0], [PI / 2, 0, 0], [1.08, .92, 1]), mesh(rbox(.2, .15, .05, .03), gold, [0, .85, .46]));
  B.add(mesh(sph(.15, 26, 20), hairMat('#FFFFFF'), [0, .56, .6], null, [1, 1.05, .55]), mesh(rbox(.24, .09, .1, .035), gold, [0, .69, .6]), ...[-.06, 0, .06].map(x => mesh(taper([[x, .47, .68], [x * 1.2, .38, .7]], .028, .012, 8, 6), clay('#1E1420', .8))));
  // écharpe de clan en travers du buste
  const sash = mesh(taper([[-.36, 1.46, .14], [-.24, 1.3, .42], [.02, 1.1, .5], [.28, .92, .42], [.44, .82, .2]], .1, .1, 40, 14, .12), tt); B.add(sash, mesh(star(.085, .03), gold, [-.3, 1.4, .37], [-.4, -.4, 0]));
  // tête : crâne rond, museau rose
  const hg = new T.SphereGeometry(1, 72, 54), p = hg.attributes.position, v = V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const f = Math.max(0, v.z), lo = smooth(.25, -.35, v.y) * smooth(.2, .85, f); p.setXYZ(i, v.x * .82 * (1 - .1 * lo), v.y * .72, v.z * (.76 + .4 * lo)); }
  hg.computeVertexNormals(); const head = mesh(hg, pearl, [0, 2.24, 0]); H.add(head); g.userData.headMesh = head;
  B.add(mesh(cyl(.27, .32, .34, 26), pearl, [0, 1.5, 0]));
  H.add(mesh(sph(1, 40, 28), pink, [0, 1.98, .72], [.1, 0, 0], [.38, .25, .33])); [-1, 1].forEach(s => H.add(mesh(sph(.045, 14, 10), clay('#D9698F', .6), [.14 * s, 2.08, 1.0], null, [.8, 1, .5])));
  [-1, 1].forEach(s => { H.add(mesh(new T.ConeGeometry(.17, .42, 24), pearl, [.56 * s, 2.92, -.08], [-.1, 0, -.35 * s], [1, 1, .6]), mesh(new T.ConeGeometry(.1, .28, 20), pink, [.565 * s, 2.9, .0], [-.1, 0, -.35 * s], [1, 1, .5])); });
  // corne d'or torsadée
  const cg = new T.CylinderGeometry(.012, .15, .85, 40, 60), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), a = Math.atan2(z, x), k = 1 + .16 * Math.sin(a + y * 26); cp.setXYZ(i, x * k, y, z * k); } cg.computeVertexNormals();
  H.add(mesh(cg, studioMat(gloss('#FFC94A', .2), .75, .75), [0, 3.24, .46], [.34, 0, 0]));
  // crinière arc-en-ciel : grosses boucles sur le dessus, derrière et sur un côté
  const M = new T.Group(); H.add(M);
  RAINBOW.forEach((_, k) => { const u = k / 5; M.add(mesh(taper([[.05 - u * .12, 2.92 - u * .02, .42 - u * .75], [-.3 - u * .05, 3.18 - u * .12, .36 - u * .85], [-.72 - u * .06, 2.95 - u * .24, .3 - u * .85], [-.98, 2.5 - u * .2, .3 - u * .8], [-.84 - u * .03, 2.1 - u * .12, .42 - u * .85], [-.98, 1.78 - u * .1, .36 - u * .8]], .16, .035, 46, 16, .35), rb[k]), mesh(taper([[.05 - u * .1, 2.92, .3 - u * .7], [.26, 3.12 - u * .1, .22 - u * .8], [.56, 3.0 - u * .15, .12 - u * .8], [.74, 2.72 - u * .1, .06 - u * .75]], .14, .04, 30, 14, .35), rb[(k + 2) % 6])); });
  RAINBOW.forEach((_, k) => { const x = (k - 2.5) * .135; M.add(mesh(taper([[x * .7, 2.92, -.12], [x * 1.1, 2.86, -.62], [x * 1.45, 2.42, -.92], [x * 1.55, 1.98, -.9], [x * 1.7, 1.55, -.82], [x * 1.95, 1.3, -.95]], .13, .04, 44, 14, .3), rb[k])); });
  M.add(mesh(taper([[0, 2.95, .5], [.16, 2.98, .74], [.3, 2.78, .84], [.2, 2.62, .88]], .12, .03, 24, 12, .35), rb[0]), mesh(taper([[-.02, 2.95, .5], [-.12, 3.0, .72], [-.04, 2.82, .87], [.08, 2.68, .9]], .1, .03, 24, 12, .35), rb[2]));
  // queue arc-en-ciel
  const tl = swayJoint(R, B, 0, .8, -.42, 34, 4, 2).in; RAINBOW.forEach((_, k) => { const x = (k - 2.5) * .07; tl.add(mesh(taper([[x * .3, .82, -.42], [x, .95, -.78], [x * 1.8, .62, -1.05], [x * 2.6, .28, -1.0], [x * 3, .2, -1.2]], .08, .025, 30, 10, .35), rb[k])); });
  // yeux immenses
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => { if (m === 'grin') { G.add(arc(.4 * s, 2.36, .7, .15, .12, .03, clay('#2A1B4D', .5))); return; } const e = toonEye({ at: [.4 * s, 2.36, .6], r: .235, tall: 1.28, color: '#8B5CF6', iris: .72, rot: [-.08, .42 * s, 0], look: [-.025 * s, m === 'sad' ? -.04 : 0], lashes: s, lid: m === 'sad' ? .42 : 0, lidMat: pearl, lidTilt: -.25 * s }); G.add(e); R.eyes.push(e); });
    [-1, 1].forEach(s => G.add(mesh(sph(.1, 18, 12), clay('#FF9EC2', .9), [.6 * s, 2.1, .55], [0, .7 * s, 0], [1, .6, .25])));
    const dk = clay('#7A2F52', .6), z0 = x => 1.03 - x * x * 1.5;
    if (m === 'grin' || m === 'wow') G.add(mesh(sph(1, 24, 16), dk, [0, 1.87, .98], [.3, 0, 0], m === 'wow' ? [.08, .1, .05] : [.16, .085, .06]), mesh(sph(1, 20, 12), clay('#FF6F8F', .5), [0, 1.835, 1.01], [.3, 0, 0], [.09, .035, .04])); else { const u = m === 'sad' ? -1 : 1; G.add(mesh(taper([-.16, -.08, 0, .08, .16].map(x => [x, 1.885 + u * (x * x * 2.4 - .03), z0(x) + .015]), .018, .018, 20, 8, .4), dk)); }
  });
  // cornemuse : poche sous le bras, trois bourdons, tuyau vers la bouche, chalumeau
  const bag = new T.Group(); bag.position.set(-.5, 1.08, .3); bag.add(mesh(sph(.33, 36, 26), tt, null, [0, 0, .5], [1.25, .85, .9]), mesh(tor(.1, .035, 10, 26), gold, [.36, .14, .12], [0, 1.2, 0])); B.add(bag); R.tick.push((t, b) => { const k = Math.exp(-4 * (b % 1)); bag.scale.set(1 + .06 * k, 1 - .09 * k, 1 + .05 * k); });
  [[-1.0, 2.5, -.12, .055], [-1.18, 2.22, .06, .045], [-.86, 2.12, -.3, .045]].forEach(([x, y, z, r]) => { const a = [-.62, 1.28, .12], at = t => a.map((q, i) => q + ([x, y, z][i] - q) * t); B.add(mesh(capsule3(r * .62, a, [x, y, z]), wood)); [.18, .52, .86].forEach((t, k) => { const c = mesh(cyl(r * (k === 2 ? 1.7 : 1.15), r * 1.05, .1, 20), k === 1 ? ivory : gold, at(t)); c.quaternion.setFromUnitVectors(V3(0, 1, 0), V3(x - a[0], y - a[1], z - a[2]).normalize()); B.add(c); }); });
  B.add(mesh(capsule3(.032, [-.2, 1.24, .5], [-.02, 1.82, 1.02]), wood), mesh(capsule3(.038, [-.14, 1.12, .55], [.26, .78, .78]), wood), mesh(sph(.07, 16, 12), gold, [.29, .755, .8]));
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#FF8FC8', 2.4, 1.9, .5); motes(A, { n: 34, size: .17, sprite: 'spark', colors: RAINBOW, path: 'float an = s.x * 6.283 + uTime * .4; float u = fract(s.y + uTime * .09); p = vec3(sin(an) * (1.1 + s.z * .7), u * 3.9, cos(an) * .9 - .2); a = sin(u * 3.1416); k = .4 + .8 * s.w; r = uTime * .8 + s.w * 6.;' }); motes(A, { n: 9, size: .24, sprite: 'note', colors: RAINBOW, seed: 13, path: 'float u = fract(uTime * .24 + s.x); p = vec3(-1.05 - u * .5 + sin(uTime * 2. + s.w * 6.) * .1, 2.3 + u * 1.5, -.1 + s.z * .4); a = smoothstep(0., .12, u) * smoothstep(1., .6, u); k = .6 + .5 * u; r = sin(uTime * 2. + s.w * 9.) * .3;' }); }
  headBox(g, 1.05, 1.5, 3.45);
  return g;
};

/* ================= DJ OCTOBASSE : huit bras, un seul groove ================= */
const octoMat = c => patch(gloss(c, .38), 'poulpe', { uniforms: { uUn: { value: lin('#FFB3D1') } },
  vert: 'float wv = uv.x * uv.x; float ph = uv.y; transformed += vec3(sin(uTime * 2.4 + ph - uv.x * 4.5) * .16, sin(uTime * 1.9 + ph * 1.7 - uv.x * 4.) * .09, cos(uTime * 2.1 + ph - uv.x * 4.) * .13) * wv;', pars: 'uniform vec3 uUn;',
  frag: 'float nv = clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += vec3(.75,.25,1.) * pow(1. - nv, 2.6) * .5;' });
P3.BUILD.octo = (sk, opts) => {
  const C = '#7C3BF2', skin = octoMat(C), under = octoMat('#FF9CC8'), spot = clay('#A97BFF', .55), gold = metal(GOLD), g = new T.Group(), R = skeleton(g, { shoulder: .52, armY: 1.42, neck: 1.36, hipY: .9 }), B = R.body.in, H = R.head.in;
  // six tentacules au sol
  const tubes = [], suck = [], leg = [[-1.25, .55], [-.62, 1.0], [.62, 1.0], [1.25, .55], [1.0, -.65], [-1.0, -.65]];
  leg.forEach(([x, z], k) => { const L = Math.hypot(x, z), ux = x / L, uz = z / L, ph = k * 1.31, pts = [[ux * .22, 1.28, uz * .2], [ux * .55, .86, uz * .5], [ux * .82, .32, uz * .78], [ux * 1.18, .13, uz * 1.08], [ux * 1.42, .22, uz * 1.28], [ux * 1.38, .46, uz * 1.24], [ux * 1.2, .46, uz * 1.08]];
    tubes.push(setUV(taper(pts, .31, .055, 56, 18, .1), null, ph)); const cu = new T.CatmullRomCurve3(pts.map(q => V3(...q))); for (let i = 0; i < 9; i++) { const t = .36 + i * .066, q = cu.getPointAt(t), r = (.31 + (.055 - .31) * t), tg = cu.getTangentAt(t), nn = V3(ux, 0, uz).cross(tg).cross(tg).normalize(), out = V3(-uz, 0, ux); [-1, 1].forEach(s => { const pt = q.clone().addScaledVector(out, s * r * .5).addScaledVector(V3(ux * .5, .35, uz * .5).normalize(), t > .72 ? -r * .75 : r * .72), sg = new T.SphereGeometry(r * .3, 12, 8); sg.scale(1, 1, 1); sg.translate(pt.x, pt.y, pt.z); suck.push(setUV(sg, t, ph)); }); } });
  R.root.in.add(mesh(merge(tubes), skin), mesh(merge(suck), under));
  // jupe entre les bras et tête en goutte
  B.add(mesh(sph(.58, 44, 30), skin, [0, 1.26, 0], null, [1.08, .72, 1]));
  const hg = new T.SphereGeometry(1, 80, 60), p = hg.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const up = Math.max(0, v.y); p.setXYZ(i, v.x * (.94 + .1 * up - .1 * Math.max(0, -v.y)), v.y * (v.y > 0 ? 1.05 : .74), v.z * .9 - up * up * .16); } hg.computeVertexNormals();
  setUV(hg, 0, 0); const head = mesh(hg, skin, [0, 2.14, 0]); H.add(head); g.userData.headMesh = head;
  [[-.42, 2.98, .28, .13], [-.62, 2.78, .2, .08], [.18, 3.1, .22, .09], [.62, 2.72, .3, .12], [.48, 2.92, .1, .07], [-.15, 3.14, -.05, .12]].forEach(([x, y, z, r]) => { const d = V3(x, y - 2.14, z).normalize(); H.add(mesh(sph(r, 22, 16), spot, [d.x * .93, 2.14 + d.y * 1.0, d.z * .84 - Math.max(0, d.y) ** 2 * .16], null, [1, .9, .6])); });
  // bras-tentacules : un vinyle, un micro
  [-1, 1].forEach((s, i) => { const A = R.arms[i], pts = [[.4 * s, 1.36, .05], [.72 * s, 1.16, .16], [.98 * s, 1.06, .22], [1.18 * s, 1.24, .24], [1.2 * s, 1.5, .24]], G = new T.Group(); A.in.add(G); G.add(mesh(setUV(taper(pts, .2, .075, 40, 16, .1), 0, 0), skin)); const cu = new T.CatmullRomCurve3(pts.map(q => V3(...q))); const sk2 = []; for (let k = 0; k < 7; k++) { const t = .42 + k * .085, q = cu.getPointAt(t), r = .2 - .125 * t; const sg = new T.SphereGeometry(r * .34, 12, 8); sg.translate(q.x - .02 * s, q.y + r * .55, q.z + r * .62); sk2.push(setUV(sg, 0, 0)); } G.add(mesh(merge(sk2), under)); const W = A.wrist = joint(G, 1.2 * s, 1.5, .24); W.prop = true;
    if (s < 0) { const r = record(.36, '#FFC21A', .035); r.position.set(-1.2, 1.78, .26); r.rotation.set(PI / 2 - .15, 0, 0); W.in.add(r); R.tick.push(t => { r.rotation.y = t * 3; }); } else { const m = metal('#2A2A33'); W.in.add(mesh(cyl(.058, .04, .42, 16), m, [1.2, 1.62, .26], [-.1, 0, 0]), mesh(sph(.14, 26, 18), studioMat(gloss('#DDE3EE', .3), .8, .5), [1.2, 1.88, .24]), mesh(tor(.14, .02, 8, 24), gold, [1.2, 1.83, .245], [PI / 2 - .1, 0, 0])); } });
  // platines devant lui
  const D = new T.Group(); D.position.set(0, .98, .98); D.rotation.x = .34; B.add(D); const deck = gloss('#1B1730', .3), chrome = metal('#DCE2EE');
  D.add(mesh(rbox(1.72, .16, .66, .06), deck), mesh(rbox(1.78, .05, .72, .02), gold, [0, -.09, 0])); [-1, 1].forEach(s => { const pl = record(.27, s < 0 ? '#FF4FA3' : '#35D0FF', .04); pl.position.set(.54 * s, .11, .0); D.add(mesh(cyl(.3, .3, .03, 40), chrome, [.54 * s, .09, 0]), pl, mesh(capsule3(.012, [.78 * s, .16, -.24], [.68 * s, .15, .1]), chrome)); R.tick.push((t, b) => { pl.rotation.y = -t * 2.6 + (s > 0 ? Math.sin(b * PI * 4) * .5 * (R.moods.grin.visible ? 1 : 0) : 0); }); });
  [-.12, 0, .12].forEach((x, k) => D.add(mesh(rbox(.025, .012, .34, .004), clay('#4B4470', .6), [x, .085, .05]), mesh(rbox(.07, .05, .045, .015), k === 1 ? gold : chrome, [x, .1, .05 + (k - 1) * .07]))); [[-.15, '#39FF9C'], [-.05, '#FFD93B'], [.05, '#FF4FA3'], [.15, '#35D0FF']].forEach(([x, col]) => D.add(mesh(sph(.028, 12, 8), glowMat(col), [x, .09, -.22])));
  // casque et casquette de capitaine
  const eg = new T.Group(); eg.position.set(0, 2.16, 0); K.earAcc(eg, { color: '#FFC21A', glow: true }, 1.08, 'human'); eg.scale.set(1.02, .98, 1.1); H.add(eg);
  const cap = new T.Group(), wh = clay('#FFFFFF', .6), nv = gloss('#1B2A6B', .3); cap.position.set(.08, 3.2, -.02); cap.rotation.set(-.12, .15, -.2); cap.scale.setScalar(1.05); cap.add(mesh(lathe([[0, .26], [.34, .25], [.5, .16], [.44, .04], [.38, 0]], 48), wh), mesh(cyl(.385, .4, .13, 44), nv, [0, -.03, 0]), mesh(tor(.395, .016, 8, 48), gold, [0, .035, 0], [PI / 2, 0, 0]), mesh(sph(1, 36, 16), nv, [0, -.09, .34], [.32, 0, 0], [.34, .035, .22])); const bd = record(.09, GOLD, .02); bd.position.set(0, .08, .43); bd.rotation.x = PI / 2 - .3; cap.add(bd); H.add(cap);
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => { if (m === 'grin') { G.add(arc(.36 * s, 2.2, .82, .17, .13, .036, clay('#1B1033', .5))); return; } const e = toonEye({ at: [.36 * s, 2.24, .68], r: .25, tall: 1.12, color: '#12B5A6', iris: .66, rot: [-.05, .3 * s, 0], look: [-.03 * s, m === 'sad' ? -.05 : 0], lid: m === 'sad' ? .45 : m === 'wow' ? 0 : .2, lidMat: skin, lidTilt: m === 'sad' ? -.28 * s : .1 * s }); G.add(e); R.eyes.push(e); G.add(mesh(sph(.1, 18, 12), clay('#FF7FB4', .9), [.6 * s, 1.95, .62], [0, .6 * s, 0], [1, .6, .25])); });
    const dk = clay('#3B0F4A', .7); if (m === 'grin') G.add(mesh(sph(1, 28, 18), dk, [0, 1.87, .8], [.2, 0, 0], [.2, .12, .06]), mesh(sph(1, 20, 12), clay('#FF6F8F', .5), [0, 1.82, .835], [.2, 0, 0], [.12, .05, .04])); else if (m === 'wow') G.add(mesh(sph(1, 24, 16), dk, [0, 1.87, .8], [.2, 0, 0], [.085, .11, .05])); else { const u = m === 'sad' ? -1 : 1; G.add(mesh(taper([-.16, -.08, 0, .08, .16].map(x => [x, 1.9 + u * (x * x * 2.6 - .035), .845 - x * x * .8]), .02, .02, 20, 8, .4), dk)); }
  });
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#8B5CFF', 2.4, 1.8, .5); motes(A, { n: 26, size: .16, sprite: 'dot', colors: ['#BFE9FF', '#FFFFFF', '#D9C4FF'], path: 'float u = fract(uTime * (.12 + s.w * .1) + s.x); float an = s.y * 6.283; p = vec3(sin(an) * (1.1 + s.z * .7) + sin(uTime * 1.6 + s.w * 9.) * .08, u * 4.1, cos(an) * .8 - .2); a = smoothstep(0., .1, u) * smoothstep(1., .85, u) * .55; k = .35 + .9 * s.w;' }); }
  headBox(g, 1.16, 1.4, 3.62);
  return g;
};

/* ================= PÈRE NOËLECTRO : édition de Noël ================= */
P3.BUILD.noel = (sk, opts) => {
  const RED = '#D91E36', g = K.buildHuman({ kind: 'human', skin: '#F2B596', hair: 'bald', hairColor: '#FFFFFF', eyeColor: '#2F7FD1', top: RED, shirt: RED, pants: '#B3142B', shoes: '#17131F', fit: { finish: 'sequin', gloves: '#1FA35B' } }, Object.assign({}, opts, { accs: {} })), R = g.userData.rig, B = R.body.in, H = R.head.in, gold = metal(GOLD), red = fabric(RED, .9);
  // fourrure blanche : boudins bosselés
  const fur = clay('#FFFFFF', .95), fluff = (r, tb, n = 26) => { const q = tor(r, tb, 16, 110), p = q.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x), c = V3(Math.cos(a) * r, Math.sin(a) * r, 0), k = 1 + .2 * Math.sin(a * n) * Math.cos(v.z * 60 + a * 9) + .08 * Math.sin(a * n * 2.3 + 1); v.sub(c).multiplyScalar(k).add(c); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); return q; };
  B.add(mesh(fluff(1, .15, 22), fur, [0, .64, 0], [PI / 2, 0, 0], [.52, .43, .75]), mesh(fluff(1, .2, 18), fur, [0, 1.46, .02], [PI / 2 - .1, 0, 0], [.42, .38, .6]));
  B.add(mesh(tor(1, .13, 14, 60), finishMat('#17131F', 'leather'), [0, .82, 0], [PI / 2, 0, 0], [.565, .47, .75]), mesh(rbox(.3, .22, .06, .04), gold, [0, .82, .5]), mesh(rbox(.18, .11, .07, .025), finishMat('#17131F', 'leather'), [0, .82, .505]));
  R.arms.forEach((a, i) => { const s = i ? 1 : -1, c = mesh(fluff(.16, .062, 14), fur, [.69 * s, .88, .06]); c.quaternion.setFromUnitVectors(V3(0, 0, 1), V3(.2 * s, -.48, .06).normalize()); a.fore.add(c); });
  R.shins.forEach((l, i) => l.in.add(mesh(fluff(.17, .06, 14), fur, [.21 * (i ? 1 : -1), .27, 0], [PI / 2, 0, 0])));
  // guirlande lumineuse enroulée autour du buste
  const cols = ['#FF3B4E', '#39FF88', '#3CC8FF', '#FFD93B'], bulb = cols.map((col, k) => patch(glowMat(col), 'led' + k, { frag: `outgoingLight *= .45 + 1.5 * step(.5, fract(uTime * .95 + ${(k * .25).toFixed(2)}));` })), gp = [];
  for (let k = 0; k <= 44; k++) { const a = k / 44 * PI * 4.4 - .9, y = .94 + k / 44 * .42, r = Math.sqrt(Math.max(.02, .57 * .57 - (y - 1.02) ** 2)); gp.push([Math.sin(a) * (r * 1.02 + .035), y, Math.cos(a) * (r * .82 + .035)]); }
  B.add(mesh(new T.TubeGeometry(new T.CatmullRomCurve3(gp.map(q => V3(...q))), 140, .012, 6), clay('#0F5B34', .6))); gp.forEach((q, k) => { if (k % 2) B.add(mesh(sph(.04, 14, 10), bulb[(k >> 1) % 4], q)); });
  // grande barbe bouclée et moustache
  const bg = new T.SphereGeometry(1, 90, 60), p = bg.attributes.position, v = V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), cu = Math.sin(a * 13 + Math.sin(v.y * 7) * 1.6) * Math.cos(v.y * 11 + a * 2); v.multiplyScalar(1 + .075 * cu * smooth(.7, .1, Math.abs(v.y) - .2)); p.setXYZ(i, v.x, v.y, v.z); } bg.computeVertexNormals();
  const white = clay('#FFFFFF', .85); H.add(mesh(bg, white, [0, 1.62, .3], [.12, 0, 0], [.74, .52, .5])); [-1, 1].forEach(s => { H.add(mesh(taper([[0, 1.99, .8], [.18 * s, 1.97, .84], [.38 * s, 1.9, .74], [.52 * s, 1.98, .62]], .1, .03, 26, 14, .35), white), mesh(taper([[.86 * s, 2.2, .1], [.86 * s, 1.95, .24], [.7 * s, 1.7, .4]], .14, .16, 20, 14, .2), white)); });
  H.add(mesh(sph(.1, 24, 16), clay('#F08A78', .6), [0, 2.06, .8], null, [1.15, .9, .9]));
  // bonnet qui retombe, pompon lumineux
  H.add(mesh(fluff(1, .17, 30), fur, [0, 2.6, -.02], [PI / 2 - .1, 0, 0], [.9, .78, .9]), mesh(taper([[0, 2.55, -.02], [.02, 2.9, -.06], [.22, 3.22, -.1], [.62, 3.32, -.08]], .84, .2, 44, 30, .06), red));
  const pj = swayJoint(R, H, .66, 3.32, -.06, 46, 4, 2).in; pj.add(mesh(taper([[.55, 3.32, -.08], [.86, 3.24, -.02], [1.04, 2.96, .04]], .22, .09, 22, 18, .1), red), mesh(sph(.19, 26, 18), patch(glowMat('#FFF3C9'), 'pompon', { frag: 'outgoingLight *= .75 + .7 * uBeat;' }), [1.07, 2.78, .05]));
  // casque de DJ et lunettes de fête à diodes
  const eg = new T.Group(); eg.position.set(0, 2.2, 0); K.earAcc(eg, { color: '#39FF88', glow: true }, .98, 'human'); eg.scale.set(1.04, .92, 1); H.add(eg);
  const vis = ledVisor(); vis.position.set(0, 2.24, .02); H.add(vis);
  // hotte pleine de vinyles
  const sack = new T.Group(); sack.add(mesh(sph(.62, 44, 32), fabric('#8A5A33', .95), [.12, 1.0, -.72], [0, 0, .1], [1, 1.15, .8]), mesh(tor(.36, .07, 12, 40), gold, [.12, 1.62, -.86], [PI / 2 - .1, 0, 0])); [[-.14, 1.86, -.9, .32, '#FF4FA3'], [.16, 1.98, -1.0, .34, '#3CC8FF'], [.44, 1.84, -.92, .3, '#FFC21A']].forEach(([x, y, z, r, col], k) => { const q = record(r, col, .035); q.position.set(x, y, z); q.rotation.set(PI / 2 + .1, 0, (k - 1) * .35); sack.add(q); }); B.add(sack);
  // micro en sucre d'orge
  holdProp(R, 1, W => W.add(mesh(cyl(.062, .05, .5, 20), patch(gloss('#FFFFFF', .25), 'sucre', { frag: 'float st = step(.5, fract(vObj.y * 7. + atan(vObj.x, vObj.z) / 6.2832)); outgoingLight = mix(outgoingLight, outgoingLight * vec3(1.,.05,.1), st);' }), [.72, .9, .24], [-.3, 0, -.05]), mesh(sph(.155, 28, 20), studioMat(gloss('#FFFFFF', .2), .5, .8), [.735, 1.2, .15]), mesh(tor(.155, .026, 8, 28), gold, [.735, 1.14, .165], [PI / 2 - .3, 0, 0])));
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#9FE0FF', 2.4, 1.8, .4); motes(A, { n: 60, size: .16, sprite: 'flake', colors: ['#FFFFFF', '#D6F0FF', '#BFE3FF'], path: 'float u = fract(uTime * (.07 + s.w * .05) + s.x); p = vec3((s.y - .5) * 3.6 + sin(uTime * .9 + s.w * 9.) * .16, 4.2 - u * 4.3, (s.z - .5) * 2.2); a = smoothstep(0., .08, u) * smoothstep(1., .9, u); k = .35 + .8 * s.w; r = uTime * (s.w - .5) * 2.;' }); }
  headBox(g, 1.14, 1.4, 3.45);
  return g;
};
// Visière de fête : bandeau de diodes qui défilent
function ledVisor() {
  const m = keep(new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { uTime: TIME, uBeat: BEAT }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform float uTime, uBeat; varying vec2 vU; void main() { vec2 g = vec2(vU.x * 46., vU.y * 9.), id = floor(g), f = fract(g) - .5; float X = id.x - 22.5, Y = id.y - 4.; float w = step(abs(Y - floor(2.6 * sin(X * .42 + uTime * 5.) * (.55 + .45 * uBeat) + .5)), .6);
      vec3 c = .5 + .5 * cos(6.283 * (X * .035 + uTime * .22 + vec3(0., .33, .67))); float d = smoothstep(.46, .32, length(f)); float ed = smoothstep(0., .03, vU.x) * smoothstep(1., .97, vU.x); gl_FragColor = vec4(mix(vec3(.05,.04,.1), c * 1.15 + .15, w * d) + vec3(.07) * d, .97 * ed); }` }));
  const G = new T.Group(); G.add(mesh(new T.CylinderGeometry(1, 1, .3, 64, 1, true, -.92, 1.84), m, null, null, [.93, 1, .9])); const e = gloss('#FFFFFF', .2); [-.155, .155].forEach(y => { const pts = []; for (let k = 0; k <= 16; k++) { const a = -.94 + k / 16 * 1.88; pts.push([Math.sin(a) * .935, y, Math.cos(a) * .905]); } G.add(mesh(taper(pts, .024, .024, 40, 10, .05), e)); });
  return G;
}

/* ================= CARAT-OKÉ : disque de diamant ================= */
// Diamant : lumière cassée en facettes, avec un arc-en-ciel sur les bords (une réfraction par couleur)
const diamondMat = (tint = '#EAF6FF') => { const m = patch(keep(new T.MeshStandardMaterial({ color: lin(tint), roughness: .1, flatShading: true })), 'diamant', { pars: STUDIO + NOISE + `
  vec3 fc(vec3 d) { return normalize(floor(d * 5.5 + .5) / 5.5 + vec3(.013)); }`, frag: `
  vec3 sV = normalize(vViewPosition), N = normal; float F = pow(1. - clamp(dot(N, sV), 0., 1.), 3.);
  vec3 a = fc(refract(-sV, N, .60)), b = fc(refract(-sV, N, .645)), d = fc(refract(-sV, N, .69));
  vec3 K1 = N * 1.7; vec3 c = vec3(studio(reflect(a, fc(K1 + a)) * vec3(1.,1.,-1.)).r, studio(reflect(b, fc(K1 + b)) * vec3(1.,1.,-1.)).g, studio(reflect(d, fc(K1 + d)) * vec3(1.,1.,-1.)).b);
  vec3 cell = floor(vObj * 7.); float r1 = h3(cell + floor(N * 5.)); float tw = pow(max(0., sin(uTime * (1.4 + r1 * 2.4) + r1 * 50.)), 24.);
  vec3 fire = .5 + .5 * cos(6.2832 * (h3(fc(N) * 9.) * 1.7 + dot(N, sV) * 1.4 + vec3(0.,.33,.67)));
  outgoingLight = (pow(c, vec3(1.3)) * mix(vec3(.88,1.,1.16), fire * 1.5, .34) * .95 + vec3(.09,.14,.24)) * diffuseColor.rgb + studio(reflect(-sV, N)) * (.16 + F * .9) + vec3(1.5) * tw * step(.5, r1);` }); return m; };
P3.BUILD.carat = (sk, opts) => {
  const dia = diamondMat(), gold = metal(GOLD), coat = sequinMat(keep(new T.MeshPhysicalMaterial({ color: lin('#F4F6FF'), metalness: .4, roughness: .4 })), '#F4F6FF'), ink = gloss('#1B1033', .15);
  const { g, R, B, H } = figure({ leg: coat, torso: coat, arm: coat, cuff: gold, handFn: (W, s, [x, y, z]) => W.add(mesh(new T.IcosahedronGeometry(.16, 1), dia, [x, y, z], [s * .4, .3, 0], [.9, 1.05, 1])),
    foot: (F, s, x) => { shoe(F, x, gold, clay('#FFFFFF', .5)); } });
  // plastron, revers dorés, nœud, boutons en diamant
  B.add(mesh(sph(.57, 32, 24), gloss('#1B1033', .35), [0, 1.0, .05], null, [.36, .95, .8])); [-1, 1].forEach(s => B.add(mesh(taper([[.05 * s, 1.0, .53], [.19 * s, 1.24, .5], [.27 * s, 1.48, .33]], .04, .1, 22, 10, .2), gold), mesh(new T.ConeGeometry(.12, .24, 5), dia, [.13 * s, 1.44, .46], [0, 0, s * PI / 2]))); B.add(mesh(new T.IcosahedronGeometry(.065, 0), gold, [0, 1.44, .5]));
  [1.24, 1.08, .92].forEach(y => B.add(mesh(new T.OctahedronGeometry(.045, 0), dia, [0, y, .52 + .02 * (1.24 - y)]))); B.add(torsoRing(.66, .06, gold, .03), mesh(new T.CylinderGeometry(.11, .05, .06, 8), dia, [0, .67, .52], [PI / 2, .39, 0]));
  B.add(mesh(cyl(.13, .2, .24, 8), gold, [0, 1.56, 0]));
  // tête : taille brillant, vue comme l'icône du diamant
  const facets = () => { const n = 8, L = [[.56, 3.0, .5], [.86, 2.78, 0], [1.08, 2.5, .5], [1.08, 2.42, .5], [.62, 1.98, 0], [.16, 1.62, .5]], P = [], pt = (l, k) => { const a = (k + l[2]) / n * PI * 2 + PI / n; return [Math.sin(a) * l[0], l[1], Math.cos(a) * l[0] * .92]; }, tri = (a, b, c) => P.push(...a, ...b, ...c);
    for (let k = 0; k < n; k++) { tri([0, 3.0, 0], pt(L[0], k), pt(L[0], k + 1)); tri(pt(L[0], k), pt(L[1], k + 1), pt(L[0], k + 1)); tri(pt(L[0], k), pt(L[1], k), pt(L[1], k + 1)); tri(pt(L[1], k), pt(L[2], k), pt(L[1], k + 1)); tri(pt(L[1], k + 1), pt(L[2], k), pt(L[2], k + 1)); tri(pt(L[2], k), pt(L[3], k), pt(L[3], k + 1)); tri(pt(L[2], k), pt(L[3], k + 1), pt(L[2], k + 1)); tri(pt(L[3], k), pt(L[4], k), pt(L[4], k + 1)); tri(pt(L[3], k), pt(L[4], k + 1), pt(L[3], k + 1)); tri(pt(L[4], k), pt(L[5], k), pt(L[4], k + 1)); tri(pt(L[4], k + 1), pt(L[5], k), pt(L[5], k + 1)); }
    const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); q.computeVertexNormals(); return q; };
  const dm = dia; dm.side = T.DoubleSide; const head = mesh(facets(), dm); H.add(head); g.userData.headMesh = head;
  H.add(mesh(tor(1.0, .022, 8, 8), gold, [0, 2.46, 0], [PI / 2, 0, PI / 8 * 0], [1.1, 1.01, 1]));
  // couronne-micro et casque en or
  const cr = new T.Group(); cr.position.set(0, 3.08, 0); cr.add(mesh(cyl(.4, .37, .14, 40, true), gold), mesh(tor(.385, .03, 8, 40), gold, [0, -.06, 0], [PI / 2, 0, 0])); cr.children[0].material.side = T.DoubleSide; for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2 + PI / 6; cr.add(mesh(new T.ConeGeometry(.085, .24, 4), gold, [Math.sin(a) * .39, .17, Math.cos(a) * .39]), mesh(new T.OctahedronGeometry(.06, 0), k % 2 ? diamondMat('#FFB3DD') : diamondMat('#A9E8FF'), [Math.sin(a) * .39, .33, Math.cos(a) * .39])); } H.add(cr);
  const eg = new T.Group(); eg.position.set(0, 2.4, 0); K.earAcc(eg, { color: '#FFC53A' }, .78, 'human'); eg.scale.set(1.16, 1.02, 1); H.add(eg);
  // visage : grands yeux laqués, sourire
  const Z = (x, y) => (y > 2.42 ? 1.0 : 1.0 - (2.42 - y) * .98) - x * x * .22;
  moods(R, H, opts.mood || 'happy', (G, m) => {
    [-1, 1].forEach(s => { const x = .32 * s, y = 2.36; if (m === 'grin') { G.add(arc(x, y - .02, Z(x, y) + .04, .15, .12, .04, ink)); return; } const e = new T.Group(); e.position.set(x, y, Z(x, y) + .01); e.rotation.set(.25, x * .5, 0); const w = m === 'wow' ? 1.15 : 1; e.add(mesh(sph(.15 * w, 30, 22), ink, null, null, [.85, m === 'sad' ? .9 : 1.25, .4])); const wh = keep(new T.MeshBasicMaterial({ color: 0xFFFFFF, toneMapped: false })); e.add(mesh(star(.05, .004), wh, [.035, .07, .06]), mesh(sph(.02, 10, 8), wh, [-.04, -.05, .062])); [0, 1].forEach(k => e.add(mesh(taper([[s * .1, .1 + k * -.05, .03], [s * (.2 + k * .02), .17 - k * .07, .03]], .018, .007, 8, 6), ink))); G.add(e); R.eyes.push(e); });
    const y = 2.07, L = pts => G.add(mesh(taper(pts.map(([a, b]) => [a, b, Z(a, b) + .03]), .026, .026, 26, 10, .4), ink));
    if (m === 'grin') { const sh = new T.Shape(); sh.moveTo(-.2, .05); sh.quadraticCurveTo(0, .0, .2, .05); sh.quadraticCurveTo(.14, -.14, 0, -.14); sh.quadraticCurveTo(-.14, -.14, -.2, .05); G.add(mesh(new T.ExtrudeGeometry(sh, { depth: .02, bevelEnabled: true, bevelThickness: .01, bevelSize: .015, bevelSegments: 2 }), ink, [0, y, Z(0, y) + .03], [.75, 0, 0]), mesh(sph(1, 20, 12), clay('#FF6F8F', .5), [0, y - .07, Z(0, y - .07) + .035], [.75, 0, 0], [.09, .035, .03])); }
    else if (m === 'wow') G.add(mesh(sph(.085, 22, 16), ink, [0, y - .02, Z(0, y) + .02], [.7, 0, 0], [1, 1.2, .4])); else { const u = m === 'sad' ? -1 : 1; L([-.17, -.085, 0, .085, .17].map(x => [x, y + u * (x * x * 2.6 - .035)])); }
    [-1, 1].forEach(s => G.add(mesh(sph(.075, 18, 12), clay('#FF8FC0', .9), [.52 * s, 2.17, Z(.52, 2.17) + .02], [.5, .4 * s, 0], [1, .6, .25])));
  });
  holdProp(R, 1, W => W.add(mesh(cyl(.065, .042, .46, 16), gold, [.72, .9, .24], [-.4, 0, -.1]), mesh(new T.IcosahedronGeometry(.165, 1), dia, [.75, 1.17, .33]), mesh(tor(.15, .024, 8, 28), gold, [.75, 1.09, .32], [PI / 2 - .4, 0, 0])));
  // petits diamants en orbite
  const orb = new T.Group(); orb.userData.fx = true; H.add(orb); for (let k = 0; k < 5; k++) { const q = mesh(new T.OctahedronGeometry(.085, 0), diamondMat(['#EAF6FF', '#FFC2E4', '#B6EBFF', '#FFF0B8', '#D9C4FF'][k])); orb.add(q); R.tick.push(t => { const a = t * .7 + k * PI * .4; q.position.set(Math.sin(a) * 1.55, 2.3 + Math.sin(t * 1.4 + k * 2) * .35, Math.cos(a) * 1.2); q.rotation.set(t, t * 1.3, 0); }); }
  if (sk.fx !== false) { const A = aura(g, R); halo(A, '#9FD8FF', 2.5, 2.0, .55); motes(A, { n: 30, size: .26, sprite: 'spark', colors: ['#FFFFFF', '#CFEFFF', '#FFE3F4'], path: 'float u = fract(uTime * (.4 + s.w * .3) + s.x); float an = s.y * 6.283; p = vec3(sin(an) * (.7 + s.z * .8), .3 + s.w * 3.2, cos(an) * .7 + .35); a = sin(u * 3.1416); k = .3 + a * .9 * s.z; r = u * .8;' }); }
  headBox(g, 1.24, 1.55, 3.5);
  return g;
};

// Pièces réutilisées par les décors (scripts/scenes3d.js, hors ligne)
K.parts = { rbox, cyl, tor, lathe, record, capsule3, merge, chain, V3, rng, GOLD, metal };
})();
