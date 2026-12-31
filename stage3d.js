/* ============================================
   Pompelup — mise en scène des personnages
   Images fixes (avatars, boutique), file d'attente et cache, et personnage vivant (3D en direct).
   La sculpture des formes se fait en arrière-plan : l'écran ne se fige jamais.
   ============================================ */
(() => {
'use strict';
const T = window.THREE, K = window.PompeSculpt, P = window.PompePeople;
let ok = !!(T && K && P), shots = true, still = null;   // ok : la 3D marche ; shots : on sait aussi en tirer des images
const { ENV, clay, step, mix, daylight, occlusion } = K || {};
const IW = 400, IH = 440;   // proportions des images en pied

/* ---------- rendu ---------- */
// Une matière refusée par la puce graphique du téléphone rendrait le personnage invisible : dans ce cas on garde les images prêtes
const broken = r => !!r.info.programs?.some(p => p.diagnostics && p.diagnostics.runnable === false);
function setup(r) { r.outputEncoding = T.LinearEncoding; r.toneMapping = T.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; return r; }   // nos matières font leur propre lumière et leurs couleurs
function getRenderer() {
  if (still || !ok) return still;
  try { still = setup(new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })); still.setPixelRatio(1); } catch (e) { ok = false; still = null; }
  return still;
}
function sunFor(scene, L, res) {
  const s = new T.DirectionalLight(0xffffff, 1); s.position.set(...L.dir).multiplyScalar(7).add(new T.Vector3(0, 1.4, 0)); s.target.position.set(0, 1.4, 0); s.castShadow = true;
  s.shadow.mapSize.set(res, res); s.shadow.bias = -.0012; s.shadow.normalBias = .02; Object.assign(s.shadow.camera, { left: -2.3, right: 2.3, top: 2.6, bottom: -2.2, near: .5, far: 15 }); scene.add(s, s.target); return s;
}
// Ombre douce au sol, plus dense sous chaque pied
let blobTex = null;
function groundShadow(w = 2.5, d = 1.25, a = .34) {
  if (!blobTex) {   // tache douce, calculée point par point (pas de toile 2D : certains Safari la relisent mal)
    const S = 64, d = new Uint8Array(S * S * 4), at = [[0, 1], [.35, .72], [.7, .2], [1, 0]];
    for (let k = 0; k < S * S; k++) { const q = Math.min(1, Math.hypot(k % S - S / 2 + .5, Math.floor(k / S) - S / 2 + .5) / (S / 2 - 1)), n = Math.max(1, at.findIndex(s => s[0] >= q)), [p0, a0] = at[n - 1], [p1, a1] = at[n]; d.set([38, 28, 50, Math.round(255 * (a0 + (a1 - a0) * (q - p0) / (p1 - p0)))], k * 4); }
    blobTex = new T.DataTexture(d, S, S, T.RGBAFormat); blobTex.minFilter = blobTex.magFilter = T.LinearFilter; blobTex.needsUpdate = true;
  }
  const g = new T.Group(), put = (sx, sz, x, z, o) => { const m = new T.Mesh(new T.PlaneGeometry(sx, sz), new T.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.userData.noAo = m.userData.fx = true; g.add(m); };
  put(w, d, 0, .05, a); put(.8, .95, -.3, .1, a * 1.25); put(.8, .95, .3, .1, a * 1.25); g.userData.fx = true; return g;
}
function boxOf(o, box = new T.Box3()) {
  if (o.userData.fx || !o.visible) return box;
  if (o.isMesh && o.geometry) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); }
  o.children.forEach(k => boxOf(k, box)); return box;
}
// Cadre commun à tous : même échelle pour chacun, les pieds toujours à la même hauteur (les très grands chapeaux reculent un peu la caméra)
const FOV = 20, TAN = Math.tan(FOV / 2 * Math.PI / 180);
function frameFull(ch) {
  const b = boxOf(ch), hx = Math.max(1.4, Math.max(-b.min.x, b.max.x) - .02), top = Math.max(3.05, b.max.y);
  return { cx: 0, cy: top / 2, h: Math.max(top * 1.085, hx * 2 * 1.04 * IH / IW), aspect: IW / IH };
}
function aim(cam, F, up = .06) { const d = F.h / 2 / TAN + .75; cam.fov = FOV; cam.aspect = F.aspect; cam.near = .1; cam.far = 60; cam.position.set(F.cx, F.cy + F.h * up, d); cam.lookAt(F.cx, F.cy, 0); cam.updateProjectionMatrix(); }

/* L'image dessinée, lue directement dans la mémoire graphique puis réduite ici (ss × ss points par pixel, bords très lisses).
   Recopier une toile 3D dans une toile 2D échoue dans certains Safari. */
function grab(r, W, H, ss) {
  const g = r.getContext(), px = new Uint8Array(W * H * ss * ss * 4); g.readPixels(0, 0, W * ss, H * ss, g.RGBA, g.UNSIGNED_BYTE, px);
  const out = document.createElement('canvas'); out.width = W; out.height = H; const x = out.getContext('2d', { willReadFrequently: true }), im = x.createImageData(W, H), d = im.data, n = ss * ss; let seen = 0;
  for (let y = 0, o = 0; y < H; y++) for (let i = 0; i < W; i++, o += 4) {
    let R = 0, G = 0, B = 0, A = 0; for (let v = 0; v < ss; v++) for (let u = 0, q = (((H - 1 - y) * ss + v) * W * ss + i * ss) * 4; u < ss; u++, q += 4) { R += px[q]; G += px[q + 1]; B += px[q + 2]; A += px[q + 3]; }
    if (A) { d[o] = R * 255 / A; d[o + 1] = G * 255 / A; d[o + 2] = B * 255 / A; d[o + 3] = A / n; seen++; }   // la carte graphique rend des couleurs déjà multipliées par la transparence
  }
  if (seen < W * H * .04) return null; x.putImageData(im, 0, 0); return out;
}
/* Photo d'un personnage déjà monté. head : le visage, cadré au plus près. ss : suréchantillonnage (bords très lisses) */
function snap(ch, sk, o = {}) {
  const r = getRenderer(); if (!r) return null;
  const head = !!o.head, q = o.q || (head ? .7 : 1.3), W = Math.round(IW * q), H = Math.round((head ? IW : IH) * q), ss = o.ss || 1, R = ch.userData.rig, scene = new T.Scene(), piv = new T.Group(), hour = ENV.now;
  const L = daylight(o.heure || 'jour'); ENV.uTime.value = o.time ?? 3.1; ENV.uSoft.value = 6;
  R.apply(P.POSES.neutral); R.tick.forEach(f => f(ENV.uTime.value, 6.2, 0));
  piv.add(ch); scene.add(piv); if (!ch.userData.shaded) { occlusion(r, piv, { n: o.rays || 48 }); ch.userData.shaded = true; }
  const mood = o.mood || 'happy'; Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === mood; });
  const pose = mood === 'sad' && !R.hold ? 'down' : o.pose || (o.sit ? 'sit' : sk.pose) || 'stand';
  R.apply(head ? Object.assign({}, P.POSES.neutral, sk.headPose || {}) : P.keepHold(R, o.dance ? P.DANCES[o.dance](o.beat || 0) : P.POSES[pose] || P.POSES.stand, 0));
  piv.rotation.y = o.turn ?? sk.turn ?? (head ? -.16 : -.2); sunFor(scene, L, 2048); piv.updateMatrixWorld(true); if (R.aura) R.aura.visible = false;   // les étincelles n'existent qu'en mouvement
  let F; if (head) { // visage : la tête entière avec sa coiffure ou son chapeau, sans jamais la faire trop petite
    const b = boxOf(R.spots.head), top = Math.min(b.max.y, 3.75) + .07, h = Math.min(2.95, Math.max(2.42, top - 1.13, 2.04 * Math.min(1.42, Math.max(-b.min.x, b.max.x)))), f = Object.assign({ w: h, y: Math.max(2.17, top - h / 2) }, sk.headFrame || {}); F = { cx: 0, cy: f.y, h: f.w, aspect: 1 }; } else { F = frameFull(piv); if (!o.sit) scene.add(groundShadow()); }
  const cam = new T.PerspectiveCamera(); aim(cam, F, head ? .035 : .06);
  r.setSize(W * ss, H * ss, false); r.setClearColor(0, 0); r.render(scene, cam);
  const out = broken(r) ? null : grab(r, W, H, ss), url = out ? out.toDataURL('image/webp', o.quality || .9) : '';
  piv.remove(ch); drop(scene, r); if (hour && hour !== 'jour') daylight(hour); if (LV.cur) ENV.uSoft.value = LV.soft;
  if (url.length < 500) { shots = false; throw new Error('image impossible sur cet appareil'); }   // on garde alors les images prêtes
  return { url };
}
// Les programmes graphiques compilés sont gardés d'une image à l'autre (sinon chaque rendu recompile tout)
const kept = new Set();
function drop(ch, r) {
  ch.traverse(o => { if (o.isLight && o.shadow?.map) { o.shadow.map.dispose(); o.shadow.map = null; } if (!o.isMesh && !o.isPoints) return; o.geometry?.dispose(); [].concat(o.material || []).forEach(m => { try { const ps = r?.properties.get(m).programs; ps?.forEach?.(p => { if (!kept.has(p)) { kept.add(p); p.usedTimes++; } }); } catch (e) {} m.dispose(); }); });
}
function render(sk, o = {}) { const ch = P.build(sk, Object.assign({ mood: 'happy' }, o)); try { return snap(ch, sk, o); } finally { drop(ch, still); } }
// Plusieurs photos du même personnage (humeurs, visage) : il n'est sculpté qu'une fois
function shoot(sk, list, o = {}) { const ch = P.build(sk, Object.assign({ mood: 'happy', moods: [...new Set(list.map(l => l.mood || 'happy'))] }, o)), urls = l => snap(ch, sk, Object.assign({}, o, l)).url; try { return list.map(urls); } finally { drop(ch, still); } }

/* ---------- sculpture en arrière-plan ----------
   Un « worker » recharge les mêmes scripts et renvoie les formes calculées. S'il n'est pas disponible, on sculpte ici, pièce par pièce. */
let crew = null, job = 0; const waits = new Map();
const NEEDS = ['vendor/three.min.js', 'sculpt.js', 'people3d.js', 'costumes3d.js', 'creatures3d.js'];
function shop() {
  self.onmessage = e => { const { id, sk, opts } = e.data; try { const out = self.PompePeople.partsOf(sk, opts).map(p => self.PompeSculpt.carveOut(p.f, p.box, p.h, p.paint)); self.postMessage({ id, out }, out.flatMap(a => [a.P.buffer, a.N.buffer, a.tint.buffer, a.I.buffer])); } catch (err) { self.postMessage({ id, err: String(err) }); } };
}
function hire() {
  if (crew !== null) return crew;
  try {
    const src = NEEDS.map(n => { const el = [...document.scripts].find(s => (s.dataset.src || s.getAttribute('src') || '').split('?')[0].endsWith(n)); return el.src ? `importScripts(${JSON.stringify(el.src)});` : el.textContent; }).join('\n;\n');
    crew = new Worker(URL.createObjectURL(new Blob([`self.window = self;\n${src}\n;(${shop})();`], { type: 'text/javascript' })));
    crew.onmessage = ({ data }) => { const w = waits.get(data.id); waits.delete(data.id); if (w) data.err ? w.ko(new Error(data.err)) : w.ok(data.out); };
    crew.onerror = () => { crew = false; const l = [...waits.values()]; waits.clear(); l.forEach(w => w.ko(new Error('atelier'))); };
  } catch (e) { crew = false; }
  return crew;
}
const breathe = () => new Promise(r => setTimeout(r, 0));
async function prepare(sk, opts) {
  const plain = { mood: opts.mood, moods: opts.moods, accs: opts.accs, pose: opts.pose, head: !!opts.head, sit: !!opts.sit, drive: !!opts.drive, hands: opts.hands }, parts = P.partsOf(sk, plain); let raw = null;
  if (hire()) { try { raw = await new Promise((ok, ko) => { const id = ++job; waits.set(id, { ok, ko }); crew.postMessage({ id, sk, opts: plain }); }); } catch (e) { raw = null; } }
  if (!raw) { raw = []; for (const p of parts) { raw.push(K.carveOut(p.f, p.box, p.h, p.paint)); await breathe(); } }
  return P.assemble(sk, parts, raw.map(K.solid), plain);
}

/* ---------- scène du vestiaire : un vinyle géant qui tourne ---------- */
Object.assign(K?.KINDS || {}, {
  vinyl: { pars: 'uniform vec3 uAlt; uniform vec4 uMot;\n', uniforms: o => ({ uAlt: { value: K.lin(o.alt || '#FFC21A') }, uMot: { value: new T.Vector4() } }),
    detail: 'float vr = length(vO.xz), va = atan(vO.x, vO.z), lab = 1. - smoothstep(.465, .475, vr); alb *= .8 + .35 * (.5 + .5 * sin(vr * 150.)) * (1. - lab); alb = mix(alb, uAlt * (.72 + .28 * step(.5, fract(va / 6.2832 * 6.))), lab); rough = mix(rough, .7, lab);',
    extra: 'col *= mix(.3, 1., lab); float vs = pow(abs(cos(va + uTime * 1.3)), 30.) + pow(abs(cos(va + uTime * 1.3 + 1.9)), 44.) * .6; col += vec3(.34, .32, .44) * vs * (.4 + .4 * sin(vr * 150.)) * (1. - lab) * step(vr, 1.39) * step(.5, nu);' },
  bulb: { pars: 'uniform vec4 uMot;\n', uniforms: o => ({ uMot: { value: new T.Vector4(...(o.mot || [0, 0, 0, 0])) } }), extra: 'col = mix(vec3(.62, .36, .14), vec3(1.9, 1.45, .8), step(.5, fract(floor(uTime * 1.9 + uMot.x) * .5)));' },
});
function vinylStage(col = '#FFC21A') {
  const g = new T.Group(), disc = new T.Group(), M = P.M, add = (to, geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; to.add(m); return m; };
  add(g, new T.CylinderGeometry(1.6, 1.7, .2, 80), M.suede('#7A4A2C'), 0, -.24, 0); const rim = add(g, new T.TorusGeometry(1.61, .04, 12, 96), M.metal(col, .28), 0, -.14, 0); rim.rotation.x = Math.PI / 2;
  const on = clay('#FFF3D9', { kind: 'bulb', mot: [0] }), off = clay('#FFF3D9', { kind: 'bulb', mot: [1] });
  for (let k = 0; k < 22; k++) { const a = k / 22 * Math.PI * 2; add(g, new T.SphereGeometry(.05, 14, 10), k % 2 ? on : off, Math.sin(a) * 1.67, -.25, Math.cos(a) * 1.67); }
  add(disc, new T.CylinderGeometry(1.42, 1.42, .1, 96, 1), clay('#1B1722', { kind: 'vinyl', alt: col, rough: .34, spec: 1.3 }), 0, -.055, 0); g.add(disc); g.userData.disc = disc; return g;
}

/* ---------- 3D en direct ----------
   Une seule scène vivante à la fois. Le canevas se pose sur l'image fixe avec exactement le même cadrage ; l'image reste
   dessous tant que la 3D n'est pas prête, et reprend la place si l'appareil rame. */
const LV = { r: null, cur: null, slow: false, dead: false, soft: 3.2 };
const FORCE = /[?&]live3d\b/.test(location.search);
const calm = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function liveRenderer() {
  if (LV.r) return LV.r;
  try {
    const r = setup(new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })), c = r.domElement;
    c.className = 'live3d'; c.setAttribute('aria-hidden', 'true'); c.addEventListener('webglcontextlost', e => { e.preventDefault(); LV.dead = true; stopLive(); }); c.addEventListener('webglcontextrestored', () => { LV.dead = false; }); LV.r = r;
  } catch (e) { LV.dead = true; }
  return LV.r;
}
function stopLive() {
  const L = LV.cur; if (!L) return; LV.cur = null;
  cancelAnimationFrame(L.raf); L.ro?.disconnect(); L.io?.disconnect(); L.host.classList.remove('is-live'); if (LV.r.domElement.parentNode === L.host) LV.r.domElement.remove(); L.off.forEach(f => f()); if (L.scene) drop(L.scene, LV.r);
}
// Place de l'image fixe dans son cadre (object-fit: contain + transformations CSS), en fractions du cadre
function imageSpot(host) {
  const h = host.getBoundingClientRect(), img = host.querySelector(':scope > .char'); if (!img || !h.width) return null;
  const i = img.getBoundingClientRect(), cs = getComputedStyle(img), k = Math.min(i.width / IW, i.height / IH) || 1, w = IW * k, t = IH * k, pos = (cs.objectPosition || '50% 50%').split(' ').map(v => parseFloat(v) / 100);
  return { x: (i.left - h.left + (i.width - w) * (pos[0] ?? .5)) / h.width, y: (i.top - h.top + (i.height - t) * (pos[1] ?? .5)) / h.height, w: w / h.width, h: t / h.height };
}
// Le personnage est-il vraiment à l'écran ? Quelques points du corps doivent être peints (à appeler juste après le rendu)
function drawn(r, cam) {
  const g = r.getContext(), c = r.domElement, px = new Uint8Array(4), v = new T.Vector3();
  for (const y of [1.2, .9, 1.6, 2, 2.4]) { v.set(0, y, 0).project(cam); g.readPixels(Math.round((v.x * .5 + .5) * c.width), Math.round((v.y * .5 + .5) * c.height), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (px[3] > 200) return true; }
  return false;
}
function live(host, sk, opts = {}) {
  stopLive();
  if (!ok || !host || LV.dead || (LV.slow && !FORCE) || (calm() && !FORCE)) return null;
  const r = liveRenderer(); if (!r) return null;
  const L = LV.cur = { host, sk, opts, raf: 0, off: [], t: 0, last: 0, yaw: 0, vyaw: 0, hold: 0, dance: 'idle', b0: 0, until: 0, from: null, mix: 1, pose: null, blink: 1.2, n: 0, sum: 0, dpr: Math.min(window.devicePixelRatio || 1, 2), mood: opts.mood || 'happy', shown: true, todo: null };
  const H = { play: (n, b) => { L.todo = [n, b]; }, mood: m => { L.mood = m; }, stop: () => { if (LV.cur === L) stopLive(); }, host, sk, get on() { return LV.cur === L; }, get dance() { return L.dance; } }; L.api = H;
  if (opts.dance) L.todo = [opts.dance, opts.beats || 8];
  const moods = [...new Set([L.mood, 'happy', 'grin', 'wow'])];
  prepare(sk, { mood: L.mood, moods, accs: opts.accs, pose: opts.pose }).then(ch => { if (LV.cur !== L) return drop(ch); begin(L, ch, r); }).catch(e => { console.warn('stage3d', e); if (LV.cur === L) stopLive(); });
  return H;
}
function begin(L, ch, r) {
  const { host, sk, opts } = L, R = ch.userData.rig, scene = L.scene = new T.Scene(), turn = new T.Group(), rest = opts.turn ?? sk.turn ?? -.2, day = daylight(opts.heure), H = L.api; ENV.now = opts.heure || 'jour';
  turn.add(ch); scene.add(turn); R.apply(P.POSES.neutral); occlusion(r, turn, { n: 40 }); ch.userData.shaded = true; const sun = sunFor(scene, day, 1024), fire = opts.heure === 'nuit' ? ENV.uFill.value.clone() : null; ENV.uSoft.value = LV.soft;
  const idle = P.idleOf(opts.pose ? Object.assign({}, sk, { pose: opts.pose }) : sk), base = P.keepHold(R, idle(0), 0); R.apply(base); turn.rotation.y = rest; turn.updateMatrixWorld(true);
  const F = frameFull(turn), stage = opts.stage ? vinylStage(typeof opts.stage === 'string' ? opts.stage : undefined) : null;
  if (stage) { const k = sk.podium || .84; stage.scale.set(k, 1, k); scene.add(stage); } else scene.add(groundShadow());
  const cam = new T.PerspectiveCamera(), cv = r.domElement, m = Object.assign({ x: .4, top: .34, bottom: stage ? .2 : .06 }, opts.room);
  Object.assign(cv.style, { position: 'absolute', left: `${-m.x * 100}%`, top: `${-m.top * 100}%`, width: `${(1 + 2 * m.x) * 100}%`, height: `${(1 + m.top + m.bottom) * 100}%`, maxWidth: 'none', touchAction: 'pan-y' });
  const size = () => {
    const W = host.clientWidth, h = host.clientHeight; if (!W || !h) return;
    r.setPixelRatio(L.dpr); r.setSize(W * (1 + 2 * m.x), h * (1 + m.top + m.bottom), false);
    // pile sur l'image fixe : on ne voit pas le passage de l'une à l'autre
    const s = imageSpot(host) || (() => { const k = Math.min(W / IW, h / IH), w = IW * k / W, t = IH * k / h; return { x: (1 - w) / 2, y: 1 - t, w, h: t }; })(), iw = s.w * W, ih = s.h * h;
    aim(cam, F); cam.setViewOffset(iw, ih, -(s.x + m.x) * W, -(s.y + m.top) * h, W * (1 + 2 * m.x), h * (1 + m.top + m.bottom));
  };
  const bpm = opts.bpm || 112, sig = R.hold === 'guitar' ? 'strum' : sk.dance || 'groove', danceOf = n => R.hold === 'guitar' && n !== 'idle' && n !== 'sad' ? 'strum' : P.DANCES[n] ? n : 'groove';
  const setMood = md => { if (!R.moods[md]) return; Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === md; }); L.mood = md; };
  const play = (name, beats = 8) => { const n = danceOf(name); if (L.dance !== n) { L.from = L.pose; L.mix = 0; } L.dance = n; L.b0 = L.t * bpm / 60; L.until = L.t + beats * 60 / bpm; setMood(n === 'idle' || n === 'wave' ? (opts.mood || 'happy') : n === 'sad' ? 'sad' : 'grin'); };
  setMood(L.mood); H.play = play; H.mood = setMood;
  let next = opts.auto === false ? Infinity : 3.2;   // première danse après quelques secondes, puis de temps en temps
  const frame = now => {
    if (LV.cur !== L) return; L.raf = requestAnimationFrame(frame);
    if (!L.shown || !host.isConnected || !host.offsetParent) { L.last = 0; if (!host.isConnected) stopLive(); return; }
    const raw = L.last ? now - L.last : 16, dt = Math.min(.05, raw / 1000); L.last = now; L.t += dt; const b = L.t * bpm / 60;
    ENV.uTime.value = L.t; if (L.todo) { const [n, k] = L.todo; L.todo = null; play(n, k); }
    if (L.dance !== 'idle' && L.t > L.until && opts.loop !== L.dance) { play('idle', 1e6); next = L.t + 6 + Math.random() * 5; }
    if (L.dance === 'idle' && L.t > next) play(sig, 8);
    let ps = L.dance === 'idle' ? idle(b) : P.DANCES[L.dance](b - L.b0 + .0001);
    if (L.mix < 1) { L.mix = Math.min(1, L.mix + dt / .3); if (L.from) ps = P.lerpPose(L.from, ps, step(0, 1, L.mix)); }
    ps = P.keepHold(R, ps, b); if (R.pose3d) ps = R.pose3d(ps, b) || ps;
    // rotation au doigt, avec élan ; revient de face tout seul
    if (!L.drag) { L.yaw += L.vyaw * dt; L.vyaw *= Math.exp(-2.4 * dt); L.hold -= dt; if (L.hold < 0) { const full = Math.round(L.yaw / (Math.PI * 2)) * Math.PI * 2; L.yaw += (full - L.yaw) * Math.min(1, dt * 3.2); } }
    turn.rotation.y = rest + L.yaw; R.apply(ps);
    // pièces souples : elles suivent avec un temps de retard
    const Z = [0, 0, 0], o = L.pose || ps, q = Math.max(dt, .008), v = (p, k) => p[k] || 0, a3 = (p, k) => p[k] || Z, vx = (v(ps, 'x') + v(ps, 'hip') - v(o, 'x') - v(o, 'hip')) / q, vy = (v(ps, 'y') - v(ps, 'dip') - v(o, 'y') + v(o, 'dip')) / q, vt = Math.min(9, Math.abs((v(ps, 'turn') - v(o, 'turn')) / q) + Math.abs(L.vyaw)), vr = (a3(ps, 'body')[2] + a3(ps, 'head')[2] - a3(o, 'body')[2] - a3(o, 'head')[2]) / q; L.pose = ps;
    for (const s of R.sway) { const tx = Math.max(-.5, Math.min(1, (vy * .16 + vt * .07) * s.gain)) + .03 * Math.sin(L.t * 2.1 + s.k), tz = Math.max(-.7, Math.min(.7, (vx * -.3 - vr * .12) * s.gain)); s.vx += ((tx - s.ax) * s.k - s.vx * s.d) * dt; s.vz += ((tz - s.az) * s.k - s.vz * s.d) * dt; s.ax = Math.max(s.min ?? -.6, s.ax + s.vx * dt); s.az += s.vz * dt; s.j.rotation.x = s.ax; s.j.rotation.z = s.az; }
    L.blink -= dt; const cl = L.blink < 0 ? Math.max(.06, Math.abs(L.blink + .07) / .07) : 1; if (L.blink < -.14) L.blink = 1.6 + Math.random() * 3.2; R.eyes.forEach(e => { e.scale.y = Math.min(1, cl); });
    if (stage) stage.userData.disc.rotation.y = -L.t * 1.1; R.tick.forEach(f => f(L.t, b, dt)); if (fire) ENV.uFill.value.copy(fire).multiplyScalar(1 + .12 * Math.sin(L.t * 9) + .08 * Math.sin(L.t * 23 + 1));   // le feu vacille
    if (opts.onFrame) opts.onFrame(L.t, b); r.setClearColor(0, 0); r.render(scene, cam);
    // la toute première image 3D se prépare lentement : on attend qu'elle soit vraiment dessinée, puis affichée, avant d'effacer l'image fixe
    if (L.n === 0) { const g = r.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); } if (L.n === 2) { if (broken(r) || !drawn(r, cam)) { LV.dead = true; stopLive(); return; } host.classList.add('is-live'); opts.onReady?.(); }
    // qualité adaptée à l'appareil : on baisse la finesse, puis les ombres, puis on repasse en image fixe
    L.n++; if (L.n > 3) { L.sum += raw; if ((L.n - 3) % 40 === 0 || (L.n === 11 && L.sum / 8 > 160)) { const avg = L.sum / ((L.n - 3) % 40 || 40); L.sum = 0; if (!FORCE) { if (avg > 150) { LV.slow = true; stopLive(); return; } if (avg > 24) { if (L.dpr > 1) { L.dpr = Math.max(1, L.dpr - .4); size(); } else if (sun.castShadow) sun.castShadow = false; else if (avg > 70) { LV.slow = true; stopLive(); return; } } } } }
  };
  // le doigt : glisser = tourner, taper = danser
  const down = e => { L.drag = { x: e.clientX, y: e.clientY, t: performance.now(), moved: false, lx: e.clientX, lt: performance.now() }; L.vyaw = 0; };
  const move = e => { const d = L.drag; if (!d) return; const dx = e.clientX - d.lx, now = performance.now(); if (Math.abs(e.clientX - d.x) > 6) { d.moved = true; if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (er) {} } } if (d.moved) { L.yaw += dx * .012; L.vyaw = L.vyaw * .5 + dx * .012 / Math.max(.008, (now - d.lt) / 1000) * .5; } d.lx = e.clientX; d.lt = now; };
  const up = e => { const d = L.drag; L.drag = null; L.hold = 1.6; if (!d) return; if (!d.moved && e.type === 'pointerup' && performance.now() - d.t < 500) { const q = host.getBoundingClientRect(); opts.onTap ? opts.onTap(H, { x: (e.clientX - q.left) / q.width, y: (e.clientY - q.top) / q.height }) : play(sig, 8); } };
  if (opts.touch !== false) { [['pointerdown', down], ['pointermove', move], ['pointerup', up], ['pointercancel', up]].forEach(([n, f]) => { cv.addEventListener(n, f); L.off.push(() => cv.removeEventListener(n, f)); }); cv.style.pointerEvents = 'auto'; cv.style.cursor = 'grab'; } else cv.style.pointerEvents = 'none';
  if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
  host.appendChild(cv); size();
  if (window.ResizeObserver) { L.ro = new ResizeObserver(size); L.ro.observe(host); }
  if (window.IntersectionObserver) { L.io = new IntersectionObserver(es => { L.shown = es[es.length - 1].isIntersecting; }); L.io.observe(host); }
  L.raf = requestAnimationFrame(frame);
}

/* ---------- au volant ----------
   La cabine vue par la vitre du camping-car. Même caméra que l'image du bus (scripts/scenes3d.js) : tout tombe pile dans la vitre.
   Repère du conducteur : z vers la route, x négatif du côté du joueur ; 1 unité = CAB.s unité du camping-car. */
const CAB = { W: 1100, H: 990, u: 118, cx: -.06, y0: -.12, dist: 60, s: .605, x: 1.44, y: 2.555, z: .45, box: [59.6, 46.3, 22.1, 20.8], turn: -.24, face: -.42, sun: [.3, .62, .85] };   // turn : buste vers nous ; face : visage encore un peu plus
const WHEEL = (a => ({ c: [-.02, 1.16, .84], r: .4, x: [Math.cos(a), 0, -Math.sin(a)], up: [.5 * Math.sin(a), .866, .5 * Math.cos(a)], n: [-.866 * Math.sin(a), .5, -.866 * Math.cos(a)] }))(.62), RADIO = { at: [-.5, 1.0, 1.5], ry: .95, rx: -.1 };   // volant un peu tourné vers nous, sinon on ne verrait que sa tranche
function cabCam() {
  const c = new T.PerspectiveCamera(1, CAB.W / CAB.H, 1, 400), hh = CAB.H / CAB.u, k = 1 / CAB.s, px = v => [(v[0] - CAB.x) * k, (v[1] - CAB.y) * k, (v[2] - CAB.z) * k];
  c.fov = 2 * Math.atan(hh / 2 / CAB.dist) * 180 / Math.PI; c.position.set(...px([CAB.cx, CAB.y0 + hh / 2 + CAB.dist * .055, CAB.dist])); c.lookAt(...px([CAB.cx, CAB.y0 + hh / 2, 0]));
  const [l, t, w, h] = CAB.box; c.setViewOffset(CAB.W, CAB.H, l / 100 * CAB.W, t / 100 * CAB.H, w / 100 * CAB.W, h / 100 * CAB.H); c.updateProjectionMatrix(); return c;
}
let cabGeo = null;   // siège, volant, tableau de bord et radio : sculptés une seule fois
function cabProps() {
  const { M } = P, { brick, block, rod, ring, egg, ball, cord, join, meet, puff, carve, bump, spin } = K;
  if (!cabGeo) {
    const S = (f, box, h, paint) => K.sculpt(f, box, h, paint), rad = (f, b, h, p) => S(f, b, h, p), R = WHEEL.r;
    cabGeo = {
      seat: S(bump(join(.12, block(0, 1.0, -.7, .66, .95, .17, 3.4, 3), block(0, .3, -.2, .66, .2, .6, 3.4, 3)), (x) => .02 * Math.abs(Math.sin(x * 9.5)) ** .5), [-.85, 0, -1.05, .85, 2.1, .5], .04),
      dash: S(join(.12, block(0, .38, 1.86, 1.7, .48, .62, 4, 2.6), egg(.05, .86, 1.3, .4, .14, .2)), [-1.85, -.2, 1.0, 1.85, 1.15, 2.6], .045),
      rim: S(join(.03, ring(0, 0, 0, R, .046), rod(-R, 0, 0, R, 0, 0, .03), rod(0, 0, 0, 0, 0, R, .03)), [-.5, -.1, -.5, .5, .1, .5], .018), hub: S(egg(0, .02, 0, .115, .05, .115), [-.15, -.06, -.15, .15, .1, .15], .014), col: S(rod(0, 0, 0, 0, -.6, 0, .055, .07), [-.12, -.7, -.12, .12, .1, .12], .03),
      box: rad(brick(0, 0, 0, .34, .2, .13, .05), [-.42, -.28, -.2, .42, .28, .2], .02), face: rad(brick(0, 0, .125, .3, .16, .02, .03), [-.36, -.22, .08, .36, .22, .17], .014), dial: rad(brick(-.05, .055, .146, .19, .06, .012, .02), [-.28, -.03, .12, .18, .14, .17], .01),
      knob: rad(join(.0, K.egg(.225, .055, .15, .055, .055, .035), K.egg(.225, -.085, .15, .035, .035, .03)), [.14, -.15, .1, .3, .13, .2], .01), keys: rad(join(0, ...[-.21, -.1, .01, .12].map(x => brick(x, -.085, .15, .043, .033, .02, .012))), [-.28, -.14, .11, .18, -.03, .19], .009), needle: rad(brick(0, .055, .162, .008, .05, .006, .004), [-.03, -.01, .14, .03, .12, .18], .006),
      string: rod, dice: [0, 1].map(i => S(bump(brick(0, 0, 0, .135, .135, .135, .05), (x, y, z) => .02 * (.62 - P.cells(x * 13 + i, y * 13, z * 13))), [-.2, -.2, -.2, .2, .2, .2], .018, (x, y, z) => { const a = [Math.abs(x), Math.abs(y), Math.abs(z)], m = Math.max(...a), [u, v] = a[0] === m ? [y, z] : a[1] === m ? [x, z] : [x, y], n = a[0] === m ? 5 : a[1] === m ? 1 : 2 + i, pts = { 1: [[0, 0]], 2: [[-.055, .055], [.055, -.055]], 3: [[-.06, .06], [0, 0], [.06, -.06]], 5: [[-.06, .06], [.06, .06], [0, 0], [-.06, -.06], [.06, -.06]] }[n]; return pts.some(([p, q]) => Math.hypot(u - p, v - q) < .03) ? [.05, .03, .08] : [1, 1, 1]; })),
    };
  }
  const g = new T.Group(), add = (geo, mat, to = g, x) => { if (geo.attributes.ao) geo.deleteAttribute('ao');   // formes partagées : l'ancienne ombre des creux ne doit pas rester dans la carte graphique
    const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; if (x) Object.assign(m.userData, x); to.add(m); return m; }, C = cabGeo;
  add(C.seat, M.suede('#D9622B')); add(C.dash, M.leather('#43355C'));
  // fond de la cabine : paroi avec une vraie vitre, on voit défiler le paysage à travers
  const w = new T.Shape(); w.moveTo(-2.2, -.4); w.lineTo(3.2, -.4); w.lineTo(3.2, 4.4); w.lineTo(-2.2, 4.4); w.closePath(); const hole = (x0, y0, x1, y1, r) => { const p = new T.Path(); p.moveTo(x0 + r, y0); p.lineTo(x1 - r, y0); p.quadraticCurveTo(x1, y0, x1, y0 + r); p.lineTo(x1, y1 - r); p.quadraticCurveTo(x1, y1, x1 - r, y1); p.lineTo(x0 + r, y1); p.quadraticCurveTo(x0, y1, x0, y1 - r); p.lineTo(x0, y0 + r); p.quadraticCurveTo(x0, y0, x0 + r, y0); return p; };
  w.holes.push(hole(-.5, 1.28, 2.1, 2.72, .3)); const wall = add(new T.ShapeGeometry(w, 10), clay('#C99A6C', { rough: .85, grain: [5, .05, .03] })); wall.rotation.y = -Math.PI / 2; wall.position.x = 2.3; wall.castShadow = false;
  const f = new T.Shape(hole(-.6, 1.18, 2.2, 2.82, .38).getPoints(12)); f.holes.push(hole(-.5, 1.28, 2.1, 2.72, .3)); const fr = add(new T.ExtrudeGeometry(f, { depth: .06, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, curveSegments: 10 }), M.plastic('#FFF6E6', .45)); fr.rotation.y = -Math.PI / 2; fr.position.x = 2.27; fr.castShadow = false;
  // volant : axe incliné vers le conducteur
  const wh = new T.Group(), sp = new T.Group(); wh.position.set(...WHEEL.c); wh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...WHEEL.x), new T.Vector3(...WHEEL.n), new T.Vector3(...WHEEL.up))); wh.add(sp); g.add(wh); add(C.rim, M.plastic('#FFF1D8', .32), sp); add(C.hub, M.plastic('#FF4F8B', .25), sp); add(C.col, M.plastic('#2A2233', .5), wh);
  // autoradio : cadran qui s'allume, aiguille, quatre touches
  const r = new T.Group(); r.position.set(...RADIO.at); r.rotation.set(RADIO.rx, Math.PI + RADIO.ry, 0, 'YXZ'); g.add(r); add(C.box, M.plastic('#22C6B8', .35), r); add(C.face, M.metal('#E9EDF2', .3), r); const dial = add(C.dial, clay('#FFC44D', { kind: 'neon', rough: .4 }), r, { noAo: true }); add(C.knob, M.plastic('#FFF6E6', .3), r); const keys = add(C.keys, M.plastic('#FF4F8B', .25), r), needle = add(C.needle, M.plastic('#C8102E', .4), r, { noAo: true });
  // dés en peluche pendus au pare-soleil
  const hang = new T.Group(); hang.position.set(.12, 3.0, 1.36); g.add(hang); const st = M.cloth('#FFF6E6'), still_ = m => { m.castShadow = false; return m; }; C.dice.forEach((d, i) => { const l = .62 + i * .17, s = add(new T.CylinderGeometry(.011, .011, l, 6).translate(0, -l / 2, 0), st, hang, { noAo: true }); s.position.x = i * .16 - .08; s.rotation.x = .1 * (i ? 1 : -1); still_(s); const q = still_(add(d, P.M.wool(i ? '#FF6FB0' : '#FFF6EA'), hang)); q.position.set(i * .16 - .08, -l - .1, (i ? -1 : 1) * -l * .1); q.rotation.set(.3 + i, .5 - i * .9, .2); });
  return Object.assign(g, { parts: { spin: sp, needle, dial, keys, hang, radio: r } });
}
// Point de la jante à l'angle a (0 : à droite, π/2 : en haut), volant tourné de t ; puis le sens de la jante
const onRim = (a, t) => { const c = Math.cos(a + t), s = Math.sin(a + t), { x, up, c: C, r } = WHEEL; return [C.map((v, i) => v + r * (c * x[i] + s * up[i])), C.map((_, i) => c * up[i] - s * x[i])]; };
/* Le conducteur monté dans sa cabine. set({ steer, press 0→1, look, nod… }) place tout pour l'image en cours */
// Cabine sans personne (aperçu d'un camping-car dans la boutique)
function emptyCab(o = {}) { const r = getRenderer(), ss = o.ss || 1, W = Math.round(o.w || 420), H = Math.round(W * CAB.box[3] * CAB.H / (CAB.box[2] * CAB.W)), sc = new T.Scene(), g = new T.Group(), p = cabProps(); daylight('jour'); g.rotation.y = Math.PI / 2; g.add(p); sc.add(g); occlusion(r, g, { n: o.rays || 48 }); sunFor(sc, { dir: CAB.sun }, 2048); r.setSize(W * ss, H * ss, false); r.setClearColor(0, 0); r.render(sc, cabCam()); return grab(r, W, H, ss).toDataURL('image/webp', o.quality || .88); }
function cabOf(ch, sk) {
  const g = new T.Group(), D = new T.Group(), C = new T.Group(), props = cabProps(), R = ch.userData.rig, A = props.parts; D.rotation.y = Math.PI / 2; C.rotation.y = CAB.turn; C.add(ch); D.add(props, C); g.add(D); if (R.aura) R.aura.visible = false;
  const fist = [], tip = []; ch.traverse(m => { if (m.userData.hand === 'poing') fist.push(m); if (m.userData.hand === 'doigt') tip.push(m); });
  const v = () => new T.Vector3(), inv = new T.Matrix4(), G = v(), t = v(), S = v(), E = v(), F = v(), X = v(), B = v(), key = v(), tmp = new T.Matrix4();
  // main sur la jante : le poignet se place derrière le point tenu
  const hold = (i, a, steer) => { const [p, d] = onRim(a, steer), s = i ? 1 : -1, sh = R.arms[i].position; G.set(...p).applyMatrix4(inv); t.set(...d).transformDirection(inv); if (t.y < 0) t.negate(); S.copy(sh); E.set(sh.x + .26 * s, sh.y - .42, sh.z + .16); F.copy(G).sub(E).normalize(); X.copy(t).addScaledVector(F, -t.dot(F)).normalize(); B.crossVectors(F, X).multiplyScalar(-1); return [G.x - F.x * .24 + B.x * .09 * s, G.y - F.y * .24 + B.y * .09 * s, G.z - F.z * .24 + B.z * .09 * s, X.x, X.y, X.z, 1]; };
  // index sur la touche : k = distance au bouton
  const poke = k => { A.radio.updateMatrix(); key.set(.12 - .115, -.085, .175 + k).applyMatrix4(A.radio.matrix).applyMatrix4(inv); const sh = R.arms[0].position; E.set(sh.x - .3, sh.y - .5, sh.z + .2); F.copy(key).sub(E).normalize(); X.set(0, 1, -.15).addScaledVector(F, -F.y).normalize(); return [key.x - F.x * .5 - X.x * .14, key.y - F.y * .5 - X.y * .14, key.z - F.z * .5 - X.z * .14, X.x, X.y, X.z, 1]; };
  const set = o => {
    const st = o.steer || 0, p = o.press || 0, base = { hip: 0, dip: (o.dip || 0), body: [.02 + (o.lean || 0) + .13 * step(0, 1, p), (o.twist || 0) + .3 * step(0, 1, p), (o.roll || 0)], head: [(o.nod || 0) + .05 * step(0, 1, p), CAB.face - (o.look || 0) * .62 + (o.yaw || 0) - .12 * step(0, 1, p), (o.tilt || 0)] };
    R.apply(base); g.updateMatrixWorld(true); inv.copy(R.spots.body.matrixWorld).invert().multiply(tmp.copy(D.matrixWorld)); R.arms[0].position; const L0 = hold(0, 3.5, st), R0 = hold(1, .8, st);
    if (p > 0) { const L1 = poke(p < 1 ? .1 * Math.sin(p * Math.PI) + .02 * (1 - p) : 0), k = step(0, 1, p); base.hL = L0.map((a, i) => a + (L1[i] - a) * k); } else base.hL = L0;
    base.hR = R0; R.apply(base); const fin = p > .3; fist.forEach(m => { m.visible = !fin || !tip.length; }); tip.forEach(m => { m.visible = fin; }); A.spin.rotation.y = -st; if (o.needle != null) A.needle.position.x = -.05 + .17 * o.needle; A.keys.position.z = p > .97 ? -.012 : 0; A.hang.rotation.set(o.sway || 0, 0, (o.sway || 0) * .4);
  };
  return { g, R, set, A };
}
// Image fixe du conducteur (repli, et partout où la 3D ne vit pas). o : mood, press, w (largeur en points), ss
function cabShot(ch, sk, o = {}) {
  const r = getRenderer(); if (!r) return null; const ss = o.ss || 1, W = Math.round(o.w || 420), H = Math.round(W * CAB.box[3] * CAB.H / (CAB.box[2] * CAB.W)), hour = ENV.now, L = Object.assign({}, daylight('jour'), { dir: CAB.sun }), sc = new T.Scene(), cab = ch.userData.cab || (ch.userData.cab = cabOf(ch, sk)), R = cab.R;
  ENV.uTime.value = 3.1; ENV.uSoft.value = 5; Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === (o.mood || 'happy'); }); R.tick.forEach(f => f(3.1, 6.2, 0)); if (R.aura) R.aura.visible = false; sc.add(cab.g); cab.set({ steer: 0, press: 0, needle: -.4 }); if (!ch.userData.shaded) { occlusion(r, cab.g, { n: o.rays || 48 }); ch.userData.shaded = true; }
  cab.set({ steer: o.steer ?? .06, press: o.press || 0, look: o.look || 0, nod: o.mood === 'sad' ? .14 : 0, needle: o.press ? .5 : -.4, tilt: o.mood === 'grin' ? .05 : 0 }); sunFor(sc, L, 2048); const cam = cabCam(); r.setSize(W * ss, H * ss, false); r.setClearColor(0, 0); r.render(sc, cam);
  const out = broken(r) ? null : grab(r, W, H, ss), url = out ? out.toDataURL('image/webp', o.quality || .88) : ''; sc.remove(cab.g); if (hour && hour !== 'jour') daylight(hour); if (LV.cur) ENV.uSoft.value = LV.soft; if (url.length < 500) { shots = false; throw new Error('image impossible sur cet appareil'); } return { url };
}
function shootCab(sk, list, o = {}) { const ch = P.build(sk, Object.assign({ mood: 'happy', drive: true, sit: true, moods: [...new Set(list.map(l => l.mood || 'happy'))] }, o)); try { return list.map(l => cabShot(ch, sk, Object.assign({}, o, l)).url); } finally { drop(ch, still); } }

/* Le conducteur en direct, derrière la vitre (« host » a exactement la taille de la vitre).
   opts.speed() : vitesse du camping-car ; opts.bpm() : tempo de la musique, 0 sans musique */
function drive(host, sk, opts = {}) {
  stopLive();
  if (!ok || !host || LV.dead || (LV.slow && !FORCE) || (calm() && !FORCE)) return null;
  const r = liveRenderer(); if (!r) return null;
  const L = LV.cur = { host, sk, opts, raf: 0, off: [], t: 0, last: 0, n: 0, sum: 0, dpr: Math.min(3.4, (window.devicePixelRatio || 1) * 1.7), shown: true, mood: 'happy', look: 0, lookTo: 0, lookEnd: 0, next: 5, press: -1, cb: null, blink: 2, cry: 0, b: 0, st: 0, needle: -.4, needleTo: -.4, bump: 0, vb: 0 };
  const H = L.api = { host, sk, driver: true, get on() { return LV.cur === L; }, get ready() { return L.n > 2; }, stop: () => { if (LV.cur === L) stopLive(); },
    mood: (m, ms) => { L.mood = m; L.wait = 0; if (m === 'grin') { L.lookTo = 1; L.lookEnd = L.t + (ms || 1.5); } if (m === 'sad') { L.cry = 1; L.lookTo = 0; } L.dirty = true; },
    look: (ms = 1) => { L.lookTo = 1; L.lookEnd = L.t + ms; },
    press: cb => { if (L.n <= 2) return false; L.press = 0; L.cb = cb || null; L.lookTo = 0; return true; } };
  prepare(sk, { mood: 'happy', moods: ['happy', 'grin', 'sad'], accs: opts.accs, drive: true, sit: true }).then(ch => { if (LV.cur !== L) return drop(ch); driving(L, ch, r); }).catch(e => { console.warn('stage3d', e); if (LV.cur === L) stopLive(); });
  return H;
}
function driving(L, ch, r) {
  const { host, sk, opts } = L, scene = L.scene = new T.Scene(), day = daylight('jour'), cab = cabOf(ch, sk), R = cab.R, cv = r.domElement; ENV.now = 'jour'; ENV.uSoft.value = LV.soft;
  scene.add(cab.g); cab.set({}); occlusion(r, cab.g, { n: 36 }); const sun = sunFor(scene, { dir: CAB.sun }, 1024), cam = cabCam(), IN = .26, HOLD = .17, OUT = .32;
  Object.assign(cv.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', maxWidth: 'none', pointerEvents: 'none' });
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; r.setPixelRatio(L.dpr); r.setSize(w, h, false); };
  const setMood = m => Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === (R.moods[m] ? m : 'happy'); }); setMood(L.mood);
  const frame = now => {
    if (LV.cur !== L) return; L.raf = requestAnimationFrame(frame);
    if (!L.shown || !host.isConnected || !host.offsetParent) { L.last = 0; if (!host.isConnected) stopLive(); return; }
    const raw = L.last ? now - L.last : 16, dt = Math.min(.05, raw / 1000); L.last = now; L.t += dt; const t = L.t, v = Math.min(3, opts.speed ? opts.speed() : 1), bpm = opts.bpm ? opts.bpm() : 0; L.b += dt * (bpm || 60) / 60; ENV.uTime.value = t;
    if (L.dirty) { setMood(L.mood); L.dirty = false; }
    // cahots de la route : un petit ressort
    if (Math.random() < dt * 2.2 * v) L.vb -= .35 + .3 * Math.random(); L.vb += (-L.bump * 190 - L.vb * 11) * dt; L.bump += L.vb * dt;
    L.st += ((.13 * Math.sin(t * .62) + .07 * Math.sin(t * 1.7 + 1)) * Math.min(1.3, v) - L.st) * Math.min(1, dt * 4);
    // regard : la route, et de temps en temps un clin d'œil au joueur
    if (L.lookTo && t > L.lookEnd) { L.lookTo = 0; if (L.mood === 'grin') { L.mood = 'happy'; setMood('happy'); } } if (t > L.next) { L.next = t + 6 + Math.random() * 6; if (L.mood === 'happy' && L.press < 0) { L.lookTo = 1; L.lookEnd = t + .8; } } L.look += (L.lookTo - L.look) * Math.min(1, dt * 9);
    // la radio
    let p = 0; if (L.press >= 0) { const was = L.press; L.press += dt; const q = L.press; p = q < IN ? step(0, 1, q / IN) : q < IN + HOLD ? 1 : 1 - step(0, 1, (q - IN - HOLD) / OUT); if (was < IN && q >= IN) { L.needleTo = -1 + 2 * Math.random(); cab.A.dial.material.uniforms.uGlow.value = 1.6; const cb = L.cb; L.cb = null; cb?.(); } if (q > IN + HOLD + OUT) L.press = -1; }
    const D = cab.A.dial.material.uniforms.uGlow; D.value += (0 - D.value) * Math.min(1, dt * 3); L.needle += (L.needleTo - L.needle) * Math.min(1, dt * 7); L.cry = Math.max(0, L.cry - dt * .5);
    const hit = bpm ? P.hit(L.b) : 0, sd = L.mood === 'sad' ? 1 : 0, go = 1 - p;
    cab.set({ steer: L.st, press: p, look: L.look, dip: -L.bump * .6 + .012 * hit, nod: .05 * hit * go + .13 * sd - .04 * L.look, yaw: .16 * L.cry * Math.sin(t * 11), tilt: (bpm ? .05 * P.si(L.b / 2) : .015 * Math.sin(t)) * go + .06 * L.look, roll: -L.st * .16, needle: L.needle, sway: -L.bump * 1.6 + .1 * Math.sin(t * 2.6) * Math.min(1, v) });
    for (const s of R.sway) { const tx = .05 * Math.sin(t * 2.1 + s.k) - L.bump * 2 * s.gain, tz = .03 * Math.sin(t * 1.7 + s.k); s.vx += ((tx - s.ax) * s.k - s.vx * s.d) * dt; s.vz += ((tz - s.az) * s.k - s.vz * s.d) * dt; s.ax = Math.max(s.min ?? -.6, s.ax + s.vx * dt); s.az += s.vz * dt; s.j.rotation.x = s.ax; s.j.rotation.z = s.az; }
    L.blink -= dt; const cl = L.blink < 0 ? Math.max(.06, Math.abs(L.blink + .07) / .07) : 1; if (L.blink < -.14) L.blink = 1.6 + Math.random() * 3; R.eyes.forEach(e => { e.scale.y = Math.min(1, cl); }); R.tick.forEach(f => f(t, L.b, dt));
    r.setClearColor(0, 0); r.render(scene, cam);
    if (L.n === 0) r.getContext().readPixels(0, 0, 1, 1, r.getContext().RGBA, r.getContext().UNSIGNED_BYTE, new Uint8Array(4)); if (L.n === 2) { const g = r.getContext(), px = new Uint8Array(4); g.readPixels(Math.round(cv.width * .36), Math.round(cv.height * .62), 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); if (broken(r) || px[3] < 200) { LV.dead = true; stopLive(); return; } host.classList.add('is-live'); opts.onReady?.(); }
    L.n++; if (L.n > 3) { L.sum += raw; if ((L.n - 3) % 40 === 0) { const avg = L.sum / 40; L.sum = 0; if (!FORCE && avg > 26) { if (L.dpr > 1.5) { L.dpr = Math.max(1.5, L.dpr - .7); size(); } else if (sun.castShadow) sun.castShadow = false; else if (avg > 60) { LV.slow = true; stopLive(); } } } }
  };
  host.appendChild(cv); size(); if (window.ResizeObserver) { L.ro = new ResizeObserver(size); L.ro.observe(host); }
  L.raf = requestAnimationFrame(frame);
}

/* ---------- planches de danse ----------
   Une grille d'images : la danse du skin en boucle parfaite (20 images), puis le coup de mou (4).
   Même échelle pour tous, les pieds toujours au même endroit : la feuille de style n'a plus qu'à faire défiler la planche. */
const SHEET = { cols: 6, rows: 4, w: 172, h: 194, unit: 44, foot: .3, dance: 20, sad: 4 }, LONG = { robot: 4, float: 4, egypt: 4, sing: 4, victory: 4, idle: 4, wave: 4 };
function sheetCam() { const h = SHEET.h / SHEET.unit, d = 95, c = new T.PerspectiveCamera(2 * Math.atan(h / 2 / d) * 180 / Math.PI, SHEET.w / SHEET.h, 20, 200), y = h / 2 - SHEET.foot; c.position.set(0, y + d * .055, d); c.lookAt(0, y, 0); c.updateProjectionMatrix(); return c; }
const danceOf = sk => { const h = sk.hold || P.HOLDS[sk.wear?.prop]; return h === 'guitar' ? 'strum' : P.DANCES[sk.dance] ? sk.dance : 'groove'; };
// Boucle sans couture : la fin se fond dans le début. De loin, il faut de grands gestes : tout est un peu exagéré, et on rebondit sur le temps
const loopPose = (f, b, L) => { const k = step(L - .55, L, b); return k > 0 ? P.lerpPose(f(b), f(b - L), k) : f(b); };
const louder = (p, b) => Object.assign({}, p, { y: p.y || .13 * Math.abs(P.si(b)), hip: (p.hip || 0) * 1.5, turn: (p.turn || 0) * 1.25, body: (p.body || [0, 0, 0]).map(v => v * 1.35), head: (p.head || [0, 0, 0]).map(v => v * 1.3) });
function danceSheet(sk, o = {}) {
  const r = getRenderer(), ss = o.ss || 2, { cols, rows, w, h } = SHEET, cv = document.createElement('canvas'); cv.width = cols * w; cv.height = rows * h; const x = cv.getContext('2d'), cam = sheetCam(), L = daylight('jour'); ENV.uSoft.value = 5;
  const ch = P.build(sk, { mood: 'grin', moods: ['grin', 'sad'], accs: o.accs || sk.acc || {} }), R = ch.userData.rig, sc = new T.Scene(), g = new T.Group(), n = danceOf(sk), Z = [0, 0, 0], v = (p, k) => p?.[k] || 0, a3 = (p, k) => p?.[k] || Z; g.add(ch); sc.add(g, groundShadow(2.3, 1.05, .4)); if (R.aura) R.aura.visible = false;
  R.apply(P.POSES.neutral); R.tick.forEach(f => f(3.1, 6.2, 0)); occlusion(r, g, { n: o.rays || 48 }); sunFor(sc, L, 2048); g.rotation.y = sk.turn ?? -.2; r.setSize(w * ss, h * ss, false); r.setClearColor(0, 0);
  for (const [f, beats, N, at, mood] of [[b => louder(P.DANCES[n](b), b), LONG[n] || 2, SHEET.dance, 0, 'grin'], [P.DANCES.sad, 4, SHEET.sad, SHEET.dance, 'sad']]) {
    Object.entries(R.moods).forEach(([k, m]) => { m.visible = k === mood; }); R.sway.forEach(s => { s.ax = s.az = s.vx = s.vz = 0; }); let was = null; const sub = 4, dt = beats * .536 / N / sub;
    for (let q = -N * sub; q < N * sub; q++) {   // un tour pour rien : les cheveux et les capes prennent leur élan
      const b = ((q / sub / N * beats) % beats + beats) % beats; let ps = loopPose(f, b, beats); ps = P.keepHold(R, ps, b); if (R.pose3d) ps = R.pose3d(ps, b) || ps; const l = was || ps;
      const vx = (v(ps, 'x') + v(ps, 'hip') - v(l, 'x') - v(l, 'hip')) / dt, vy = (v(ps, 'y') - v(ps, 'dip') - v(l, 'y') + v(l, 'dip')) / dt, vt = Math.min(9, Math.abs((v(ps, 'turn') - v(l, 'turn')) / dt)), vr = (a3(ps, 'body')[2] + a3(ps, 'head')[2] - a3(l, 'body')[2] - a3(l, 'head')[2]) / dt; was = ps;
      for (const s of R.sway) { const tx = Math.max(-.5, Math.min(1, (vy * .16 + vt * .07) * s.gain)), tz = Math.max(-.7, Math.min(.7, (vx * -.3 - vr * .12) * s.gain)); s.vx += ((tx - s.ax) * s.k - s.vx * s.d) * dt; s.vz += ((tz - s.az) * s.k - s.vz * s.d) * dt; s.ax = Math.max(s.min ?? -.6, s.ax + s.vx * dt); s.az += s.vz * dt; s.j.rotation.x = s.ax; s.j.rotation.z = s.az; }
      if (q < 0 || q % sub) continue;
      const k = at + q / sub; R.apply(ps); ENV.uTime.value = 3 + b * .536; R.tick.forEach(t => t(ENV.uTime.value, b, 0)); r.render(sc, cam); x.drawImage(grab(r, w, h, ss), (k % cols) * w, Math.floor(k / cols) * h);
    }
  }
  sc.remove(g); drop(sc, r); drop(ch, r); return cv.toDataURL('image/webp', o.quality || .8);
}

/* ---------- cache + file de rendu (tenues personnalisées) ---------- */
// BUDGET (en caractères) : laisse toujours de la place à la sauvegarde de la partie
const STORE = 'pompelup_blob3d_v9', KEEP = 16, BUDGET = 1.4e6, cache = new Map();
try { for (let v = 1; v < 9; v++) localStorage.removeItem(`pompelup_blob3d_v${v}`); JSON.parse(localStorage.getItem(STORE) || '[]').forEach(([k, v]) => cache.set(k, v)); } catch (e) {}
let saveT = null;
function persist() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const recent = []; let size = 0;
    for (const e of [...cache].reverse()) { size += e[1].url.length; if (recent.length >= KEEP || size > BUDGET) break; recent.unshift(e); }
    for (let n = recent.length; n > 0; n--) { try { localStorage.setItem(STORE, JSON.stringify(recent.slice(-n))); return; } catch (e) {} }
    try { localStorage.removeItem(STORE); } catch (e) {}
  }, 800);
}
const queue = new Map(), BLANK = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
let pumping = false, holdUntil = 0;   // écran d'ouverture : les lettres du titre s'animent avant les calculs 3D
const hashKey = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return 'b' + h.toString(36); };
async function pump() {
  while (queue.size) {
    const late = holdUntil - performance.now(); if (late > 0) { await new Promise(r => setTimeout(r, late + 5)); continue; }
    const [k, j] = queue.entries().next().value; queue.delete(k); let res = null;
    if (shots) try { const ch = await prepare(j.sk, Object.assign({ mood: 'happy' }, j.opts.seat ? seatOpts(j.opts) : null, j.opts)); try { res = j.opts.seat ? seatShot(ch, j.sk, j.opts) : j.opts.drive ? cabShot(ch, j.sk, { mood: j.opts.mood, press: j.opts.press ? 1 : 0 }) : snap(ch, j.sk, j.opts); } finally { drop(ch, still); } } catch (e) { console.warn('stage3d', e); }
    const imgs = document.querySelectorAll(`img[data-ck="${k}"]`), url = res ? res.url : window.PompeChar.planB(j.sk, j.opts); if (res) { cache.set(k, res); persist(); }
    imgs.forEach(i => { i.src = url; i.classList.remove('is-wait'); i.classList.add('is-ready'); }); await breathe();
  }
  pumping = false;
}
function html(sk, opts, rawKey) {
  const k = hashKey(rawKey), alt = String(sk.name || '').replace(/"/g, '&quot;'), cls = `char char3d${opts.head ? ' char-head' : ''}${opts.drive ? ' char-cab' : ''}`;
  if (cache.has(k)) { const v = cache.get(k); cache.delete(k); cache.set(k, v); return `<img class="${cls} is-ready" src="${v.url}" alt="${alt}" draggable="false">`; }
  if (!queue.has(k)) queue.set(k, { sk, opts }); if (!pumping) { pumping = true; requestAnimationFrame(pump); }
  // en attendant : le personnage dans sa tenue d'origine, plutôt qu'une place vide (sauf assis, la position n'est pas la même)
  const wait = opts.sit && !opts.drive && !opts.seat ? null : window.PompeChar.planB(sk, opts);
  return `<img class="${cls}${wait ? ' is-wait' : ''}" data-ck="${k}" src="${wait || BLANK}" alt="${alt}" draggable="false">`;
}
/* ---------- à bord ----------
   Assis dans le salon du multijoueur (lobby.js) : vu d'un peu haut, comme le décor. Même échelle pour tous, et le sol sous les
   hanches toujours au même point de l'image (x, y : fractions). Les ombres sur le siège font partie de l'image. */
const SEAT = { w: 408, h: 463, unit: 104, x: .5, y: .888, up: 20 };
function seatCam() {
  const a = SEAT.up * Math.PI / 180, w = SEAT.w / SEAT.unit, h = SEAT.h / SEAT.unit, c = new T.OrthographicCamera(-SEAT.x * w, (1 - SEAT.x) * w, SEAT.y * h, -(1 - SEAT.y) * h, 1, 80);
  c.position.set(0, Math.sin(a) * 40, Math.cos(a) * 40); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); return c;
}
function seatShade() {
  const g = new T.Group(), src = groundShadow(1, 1, 1).children[0].material.map, put = (w, h, a, x, y, z, rx) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: src, transparent: true, opacity: a, depthWrite: false })); m.position.set(x, y, z); m.rotation.x = rx; m.userData.noAo = m.userData.fx = true; g.add(m); };
  put(3.2, 3.0, .6, .08, 1.2, -.66, -.13); put(2.7, 2.0, .62, .04, .61, .05, -Math.PI / 2); put(1.8, 1.3, .5, 0, .02, .8, -Math.PI / 2); g.userData.fx = true; return g;
}
const seatOpts = (o = {}) => o.mood === 'grin' ? { sit: true, seat: true, mood: 'grin', hands: ['thumb', 'relax'] } : { sit: true, seat: true, mood: o.mood || 'happy' };
function seatShot(ch, sk, o = {}) {
  const r = getRenderer(); if (!r) return null; const ss = o.ss || 1, { w, h } = SEAT, R = ch.userData.rig, sc = new T.Scene(), piv = new T.Group(), hour = ENV.now, L = daylight('jour'), mood = o.mood || 'happy'; ENV.uTime.value = 3.1; ENV.uSoft.value = 5;
  R.apply(P.POSES.neutral); R.tick.forEach(f => f(3.1, 6.2, 0)); piv.add(ch); sc.add(piv, seatShade()); if (!ch.userData.shaded) { occlusion(r, piv, { n: o.rays || 40 }); ch.userData.shaded = true; }
  Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === mood; }); R.apply(P.keepHold(R, P.POSES[mood === 'grin' ? 'pret' : 'bord'], 0)); piv.rotation.y = -.1; if (R.aura) R.aura.visible = false; sunFor(sc, L, 2048);
  r.setSize(w * ss, h * ss, false); r.setClearColor(0, 0); r.render(sc, seatCam()); const out = broken(r) ? null : grab(r, w, h, ss), url = out ? out.toDataURL('image/webp', o.quality || .86) : '';
  piv.remove(ch); drop(sc, r); if (hour && hour !== 'jour') daylight(hour); if (LV.cur) ENV.uSoft.value = LV.soft; if (url.length < 500) { shots = false; throw new Error('image impossible sur cet appareil'); } return { url };
}
function shootSeat(sk, moods, o = {}) { return moods.map(mood => { const q = Object.assign({}, o, seatOpts({ mood })), ch = P.build(sk, q); try { return seatShot(ch, sk, q).url; } finally { drop(ch, still); } }); }

window.Pompe3D = { ok: () => ok && shots && !!getRenderer(), html, render, shoot, shootCab, shootSeat, SEAT, emptyCab, danceSheet, SHEET, CAB, snap, prepare, drop: ch => drop(ch, still), live, drive, stopLive, get liveNow() { return LV.cur?.api || null; }, hold: ms => { holdUntil = performance.now() + ms; } };
})();
