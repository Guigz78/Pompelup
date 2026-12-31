/* ============================================
   Pompelup — les créatures mythiques
   Même corps trapu, mêmes grosses mains et même lumière que les autres personnages (people3d.js),
   avec une tête et des matières à part. Le visage reste minuscule : c'est ce qui les rend drôles.
   ============================================ */
(() => {
'use strict';
const K = window.PompeSculpt, H = window.PompePeople; if (!K || !H) return;
const { T, smin, smax, ball, egg, brick, block, rod, ring, cord, join, carve, meet, twin, puff, shell, bump, move, spin, noise, clamp, mix, step, clay, KINDS, lin } = K;
const { M, CAST, AFTER, peopleParts, faceParts, glassParts, phoneParts, frontZ, around, poly, patch, cells, tone, dark, pale, HATS, HAIR, PROPS, EY } = H;
const abs = Math.abs, sin = Math.sin, cos = Math.cos, sq = Math.sqrt, max = Math.max, min = Math.min, PI = Math.PI, atan2 = Math.atan2;

/* ---------- matières spéciales ---------- */
const PARS = 'uniform vec3 uAlt; uniform vec4 uMot;\n', U = o => ({ uAlt: { value: lin(o.alt || '#ffffff') }, uMot: { value: new T.Vector4(...(o.mot || [0, 0, 0, 0])) } });
Object.assign(KINDS, {
  // miroirs de boule à facettes : chaque carreau a sa propre inclinaison (mot : demi-tailles de la boule)
  mirror: { uniforms: U, pars: PARS, detail: `vec3 md = normalize(vO / uMot.xyz); float la = asin(clamp(md.y, -1., 1.)) / 3.14159 + .5, lr = floor(la * 15.), lc = (lr + .5) / 15., nk = max(5., floor(sin(lc * 3.14159) * 30.)), lo = atan(md.x, md.z) / 6.28319 + .5, li = floor(lo * nk), r1 = h3(vec3(lr, li, 1.)), r2 = h3(vec3(lr, li, 5.));
    vec2 mf = vec2(fract(lo * nk), fract(la * 15.)); float gap = smoothstep(.0, .07, min(min(mf.x, 1. - mf.x), min(mf.y, 1. - mf.y))); float ph = (li + .5) / nk * 6.28319 - 3.14159, th = (lc - .5) * 3.14159; vec3 mc = vec3(sin(ph) * cos(th), sin(th), cos(ph) * cos(th)) / uMot.xyz;
    N = normalize(mix(N, normalize(toView(mc) + (vec3(r1, r2, .5) - .5) * .28), gap)); alb = mix(alb * .16, alb * (.82 + .35 * r1) * mix(vec3(1.), mix(vec3(1., .72, .9), vec3(.72, .86, 1.), r2), .4), gap); rough = mix(.6, .07, gap);`,
    extra: 'float mt = pow(max(0., sin(uTime * (.8 + r1) + r2 * 50. + dot(V, vec3(8., 6., 3.)) * 4.)), 18.); col += vec3(1.5, 1.4, 1.5) * mt * gap;' },
  // galaxie : nébuleuses et étoiles qui scintillent
  galaxy: { uniforms: U, pars: PARS, detail: `vec3 gp = vO * 1.5 + vec3(0., uTime * .025, 0.); float g1 = n3(gp) + .5 * n3(gp * 2.1 + 4.) + .25 * n3(gp * 4.3), g2 = n3(gp * 1.3 + 9.) + .5 * n3(gp * 2.7 + 2.);
    vec3 neb = mix(vec3(.022, .012, .085), vec3(.22, .035, .42), smoothstep(-.35, .7, g1)); neb = mix(neb, vec3(.62, .08, .42), smoothstep(.25, 1.1, g2) * .85); neb = mix(neb, vec3(.05, .34, .62), smoothstep(.35, 1.05, -g2 + g1 * .4) * .8); alb = neb * uAlt * 1.5;`,
    extra: `for (int q = 0; q < 2; q++) { vec3 sp = vO * (q == 0 ? 9. : 17.), sc = floor(sp), sf = fract(sp) - .5; float sr = h3(sc + float(q) * 31.); if (sr > .72) { vec3 so = (vec3(h3(sc + 1.), h3(sc + 2.), h3(sc + 3.)) - .5) * .6; float sd = length(sf - so); col += vec3(1., .94, 1.1) * smoothstep(.17, .0, sd) * (.55 + .45 * sin(uTime * (1. + sr * 3.) + sr * 60.)) * (q == 0 ? 1.7 : .9); } } col += neb * .55 * uAlt;` },
  // roche fissurée : la 4e composante de la teinte dit où la lave affleure
  lava: { uniforms: U, pars: PARS, extra: 'float lv = 1. - clamp(vTint.w, 0., 1.); vec3 hot = mix(vec3(1.5, .16, .01), vec3(2.6, 1.25, .22), smoothstep(.45, 1., lv)); col = mix(col, hot * (.86 + .22 * sin(uTime * 2.2 + n3(vO * 3.) * 6.)), smoothstep(.06, .5, lv)); col += vec3(.42, .05, .0) * smoothstep(.0, .3, lv) * .5;' },
  // flammes : du jaune au rouge vers la pointe (mot.x : base, mot.y : hauteur)
  flame: { uniforms: U, pars: PARS, extra: 'float fh = clamp((vO.y - uMot.x) / uMot.y + n3(vec3(vO.xz * 5., vO.y * 4. - uTime * 2.6)) * .16, 0., 1.); vec3 fc = mix(vec3(2.6, 1.7, .4), vec3(2.2, .52, .04), smoothstep(.05, .5, fh)); fc = mix(fc, vec3(1.15, .09, .03), smoothstep(.5, 1., fh)); col = fc * (.72 + .4 * nv);' },
  // écran à diodes : mot.x = visage (0 content, 1 ravi, 2 triste, 3 surpris), mot.y = taille d'une diode, mot.z = 1 pour une visière (égaliseur seul)
  led: { uniforms: U, pars: PARS, extra: `vec2 lp = vec2(uMot.z > .5 ? atan(vO.x, vO.z + .35) * .82 : vO.x, vO.y - uMot.w) / uMot.y, lc2 = floor(lp + .5), lf = lp - lc2; float dot_ = smoothstep(.46, .34, max(abs(lf.x), abs(lf.y))), on = 0.; float ax = abs(lc2.x), ly = lc2.y;
    float eq = floor(2.6 + 2.6 * sin(uTime * 5. + lc2.x * 1.7) * sin(uTime * 3.1 + lc2.x * .9)); vec3 lcol = vec3(.12, 1.25, 1.1);
    if (uMot.z > .5) { on = step(ax, 15.) * step(abs(ly), max(1., eq - 1.)); lcol = mix(vec3(.1, 1.3, .5), vec3(1.4, .2, .5), step(2.5, abs(ly))); }
    else { float ex = abs(ax - 5.); if (uMot.x < .5) on = step(ex, 1.) * step(abs(ly - 3.), 2.); else if (uMot.x < 1.5) on = step(ex, 2.) * step(abs(ly - (4. - ex)), .5); else if (uMot.x < 2.5) on = step(ex, 2.) * step(abs(ly - (2. + (ax - 5.) * -.5)), .6); else on = step(ex, 1.5) * step(abs(ly - 3.), 3.); if (ly < -1.5) { on = step(ax, 7.) * step(-7.5, ly) * step(ly + 7., eq); lcol = mix(vec3(1.3, .28, .55), vec3(1.4, .95, .15), step(-4.5, ly)); } }
    col = vec3(.012, .012, .02) + col * .5 + lcol * on * dot_ + vec3(.03, .035, .05) * dot_;` },
  // écossais : bandes croisées
  tartan: { uniforms: U, pars: PARS, detail: `vec2 tq = vec2(atan(vO.x, vO.z + .001) * uMot.x, vO.y * uMot.y); vec2 t1 = smoothstep(.0, .03, abs(fract(tq) - .5) - .2), t2 = 1. - smoothstep(.02, .05, abs(fract(tq + .5) - .5)); float tw = .5 + .5 * sin((tq.x + tq.y) * 60.); alb = mix(uAlt, alb, .25 + .375 * (t1.x + t1.y)); alb = mix(alb, vec3(.95, .82, .3), max(t2.x, t2.y) * .75); alb *= .92 + .1 * tw;` },
  // diamant : chaque facette renvoie sa propre couleur, avec un arc-en-ciel discret
  gem: { uniforms: U, pars: PARS, detail: 'rough = .05;', extra: `vec3 gr = refract(-V, N, .66), gq = vO * uMot.x + normalize(transpose(normalMatrix) * gr) * 1.5; vec3 g3 = abs(fract(vec3(dot(gq, vec3(.92, .38, .1)), dot(gq, vec3(-.46, .81, .36)), dot(gq, vec3(.08, -.62, .78)))) - .5) * 2.;
    float gt = step(g3.x, g3.y) * .5 + step(g3.y, g3.z) * .32 + step(g3.z, g3.x) * .18, gf = h3(floor(normalize(transpose(normalMatrix) * N) * 7. + .5)), gu = dot(gr, up); vec3 inn = mix(vec3(.09, .24, .52), vec3(.92, 1.05, 1.22), clamp(gt * .85 + (gf - .45) * .75 + .16 * gu, 0., 1.)); inn = mix(inn, .55 + .55 * cos(6.283 * (vec3(0., .33, .67) + g3.x * .5 + gf)), .16);
    float gs = pow(max(0., sin(gf * 60. + uTime * 1.1 + dot(V, vec3(5., 4., 2.)))), 30.) * gt; col = inn * (.66 + .42 * ao) * uAlt * (.75 + .3 * smoothstep(-.4, .9, nu)) + shine(R, ru, .04) * (.12 + .75 * pow(1. - nv, 3.)) + vec3(1.5) * gs;` },
  candy: { uniforms: U, pars: PARS, detail: 'alb = mix(alb, uAlt, smoothstep(-.06, .06, sin(vO.z * uMot.x + atan(vO.x + .075, vO.y + .2) )));' },
});

/* ---------- outils ---------- */
const base = (sk, opts, look) => { const L = Object.assign({ id: sk.id, pose: sk.pose, headless: true, acc: {} }, look); return peopleParts(L, Object.assign({}, opts, { accs: L.acc })); };
const moodsOf = o => o.moods || [o.mood || 'happy'];
// Tête : f, et { a, b, c } pour que chapeaux, casques et visages sachent où se poser
const headOf = (f, a, b, c) => Object.assign((x, y, z) => f(x, y, z), { a, b, c });
const HB = [-1.35, -.95, -1.1, 1.35, 1.05, 1.5];
// Fissures : écart entre les deux grains les plus proches (0 sur la fissure)
function cracks(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9, e = 9;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const X = i + a, Y = j + b, Z = k + c, u = X + K.hash(X, Y, Z) - x, v = Y + K.hash(X + 57, Y, Z) - y, w = Z + K.hash(X, Y + 91, Z) - z, q = u * u + v * v + w * w; if (q < d) { e = d; d = q; } else if (q < e) e = q; }
  return sq(e) - sq(d);
}
// Petits objets qui flottent autour du personnage (étincelles, notes, flocons, diamants)
function aura(g, R, { n = 9, geo, mat, r = [1.35, 1.75], y = [.5, 3], size = [.05, .1], spinK = 1, seed = 3 }) {
  const G = new T.Group(), L = []; G.userData.fx = true; R.aura = R.aura || new T.Group(); if (!R.aura.parent) { R.aura.userData.fx = true; g.add(R.aura); } R.aura.add(G); let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; rnd();
  for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, Array.isArray(mat) ? mat[i % mat.length] : mat), a = (i + rnd() * .7) / n * PI * 2, rr = mix(r[0], r[1], rnd()), yy = mix(y[0], y[1], rnd()), k = mix(size[0], size[1], rnd()); m.scale.setScalar(k); m.userData.fx = m.userData.noAo = true; G.add(m); L.push([m, a, rr, yy, k, rnd() * 6]); }
  R.tick.push(t => { for (const [m, a, rr, yy, k, p] of L) { const q = a + t * .12 * spinK; m.position.set(sin(q) * rr, yy + .07 * sin(t * 1.3 + p), cos(q) * rr * .6 - .25); m.rotation.set(.2 * sin(t + p), t * .9 * spinK + p, .3 * sin(t * .8 + p)); m.scale.setScalar(k * (.72 + .28 * sin(t * 2.4 + p * 3))); } });
}
function sparkGeo() { const s = new T.Shape(), n = 8; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * PI * 2, r = i % 4 === 0 ? 1 : i % 2 === 0 ? .26 : .2; i ? s.lineTo(cos(a) * r, sin(a) * r) : s.moveTo(r, 0); } return new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .05, bevelThickness: .08, bevelSegments: 1 }).translate(0, 0, -.08); }
function noteGeo() { return K.sculpt(join(.06, egg(-.38, -.7, 0, .42, .32, .18), rod(-.02, -.6, 0, -.02, .82, 0, .09, .09), rod(-.02, .82, 0, .55, .42, 0, .12, .07)), [-1, -1.2, -.4, .9, 1.1, .4], .09); }
const glowMat = (c, k = 1.2) => clay(c, { kind: 'neon', rough: .4, glow: k });

/* ================= MC CROCO ================= */
CAST.croco = (sk, o) => {
  const G = '#4C9A4E', L = '#C9D98E', out = base(sk, o, { skin: G, top: '#C22A34', shirt: L, pants: '#3A4256', shoes: '#F4F1EA', wear: { type: 'jacket', deep: .7, noCollar: true, prop: 'mic', propColor: '#E8B93A', sneakers: '#C22A34', sleevePattern: { rough: .92, sheen: .5 }, buttons: null }, acc: { neck: { type: 'chain', color: '#E8B93A' } } });
  const skull = block(0, .0, -.16, .92, .52, .62, 3.4, 3), snout = block(0, -.17, .56, .7, .285, .72, 3.2, 3.4), brow = twin(egg(.43, .47, .16, .25, .24, .26)), nos = twin(egg(.27, .1, 1.14, .15, .1, .13));
  const lump = (x, y, z) => .022 * (.62 - cells(x * 6.5, y * 6.5, z * 6.5)) * step(-.1, .1, y) * step(.34, .2, abs(y - .47) < .3 && abs(abs(x) - .43) < .28 && z > 0 ? 1 : 0), F0 = join(.13, join(.2, skull, snout), brow, nos), F = bump(F0, lump);
  const line = (x, z) => -.215 + .045 * sin(z * 6.2 + .6) * step(-.1, .4, z) + .1 * step(.1, -.5, z), S = headOf(skull, .92, .52, .46);
  const two = (x, y, z) => { const n = .06 * noise(x * 5, y * 5, z * 5), k = step(-.12 + n, -.24 + n, y); return [mix(1, 2.1, k), mix(1, 1.3, k), mix(1, 1.45, k)]; }, skin = clay(G, { rough: .62, spec: .9, sheen: .25, grain: [9, .05, .02], sss: .35 });
  out.push({ at: 'head', f: meet(.035, F, (x, y, z) => line(x, z) - y), box: [-1.1, -.55, -.95, 1.1, .85, 1.45], h: .034, mat: skin, paint: two });
  out.push({ at: 'head', f: meet(.04, puff(join(.18, skull, move(snout, 0, -.02, -.05)), -.02), (x, y, z) => y - line(x, z) + .02), box: [-1.1, -.8, -.95, 1.1, .1, 1.4], h: .034, mat: skin, paint: (x, y, z) => [2.1, 1.3, 1.45] });
  // dents tout autour du museau, dont une en or
  const teeth = [], gold = []; for (let i = -5; i <= 5; i++) { const an = i * .29, y = -.2; let r = 1.4; for (let q = 0; q < 60; q++) { const d = snout(sin(an) * r, y, .45 + cos(an) * r); if (d < .002) break; r -= max(d * .7, .003); } const x = sin(an) * (r - .035), z = .45 + cos(an) * (r - .035), ty = line(x, z) + .03; (i === 2 ? gold : teeth).push(rod(x, ty, z, x * 1.01, ty - .12, z, .052, .014)); }
  out.push({ at: 'head', f: join(.005, ...teeth), box: [-.85, -.5, .1, .85, .05, 1.4], h: .018, mat: clay('#FBF6E6', { rough: .3, spec: 1.2 }) }, { at: 'head', f: gold[0], box: [.2, -.45, .6, .75, .05, 1.35], h: .016, mat: M.metal('#E8B93A', .2) });
  out.push({ at: 'head', f: twin(egg(.27, .135, 1.24, .05, .035, .05)), box: [-.4, .05, 1.1, .4, .22, 1.35], h: .014, mat: clay('#1F4A2A', { rough: .7 }) });
  // crête d'écailles et queue
  out.push({ at: 'head', f: join(.03, ...[0, 1, 2].map(i => twin(rod(.14, .1 - i * .22, -.72 + i * .02, .15, .16 - i * .22, -.86, .1, .03)))), box: [-.4, -.6, -1.0, .4, .4, -.5], h: .03, mat: skin });
  if (!o.head) out.push({ at: 'body', f: join(.04, cord([[0, .6, -.42, .27], [.18, .36, -.8, .22], [.55, .2, -1.05, .16], [1.0, .24, -1.08, .09], [1.28, .42, -1.0, .03]], .08), ...[0, 1, 2, 3, 4].map(i => rod(.1 + i * .22, .56 - i * .06 + (i > 3 ? .1 : 0), -.68 - i * .1, .1 + i * .23, .7 - i * .07 + (i > 3 ? .1 : 0), -.72 - i * .1, .07, .02))), box: [-.4, -.02, -1.35, 1.45, .95, -.1], h: .036, mat: skin });
  moodsOf(o).forEach(m => faceParts({ skin: G, hairColor: '#2C5F33', eyes: { gap: 1.55, up: .3, r: 1.15, lids: .3, tilt: .5, color: '#E8A81E' }, brow: 'none', noMouth: true }, S, F, m, out, { skin }));
  HATS.cap(headOf(block(0, .05, -.2, .88, .52, .6, 3.4, 3), .88, .52, .4), '#6B2FB8').forEach(p => out.push(Object.assign({ at: 'head' }, p)));
  return out;
};

AFTER.croco = (g, R) => { R.mic = [.5, 1.06, 1.12, -.2, 1, .1, 1]; };   // le museau est long : le micro vient devant

/* ================= BIG AMPLI ================= */
CAST.ampli = (sk, o) => {
  const out = base(sk, o, { skin: '#F4F1EA', top: '#E0492E', pants: '#2A2E3C', shoes: '#F4F1EA', wear: { type: 'sweat', zip: '#F4F1EA', collar: '#F4F1EA', gloves: '#F4F1EA', sneakers: '#1FB6C9', sleeveStripes: '#F4F1EA' } });
  const box_ = brick(0, .04, -.04, 1.16, .62, .5, .15), S = headOf(box_, 1.16, .62, .46), at = 'head', P = (f, box, h, mat, x) => out.push(Object.assign({ at, f, box, h, mat }, x));
  P(carve(.03, box_, brick(0, .02, .52, 1.0, .47, .13, .1)), [-1.25, -.65, -.62, 1.25, .75, .55], .032, clay('#E0492E', { rough: .42, spec: 1.2, grain: [12, .03, .01] }));
  P(brick(0, .02, .3, 1.02, .49, .1, .06), [-1.1, -.55, .15, 1.1, .6, .45], .03, clay('#F1E9DA', { rough: .6, grain: [20, .03, .01] }));
  [[.63, .37], [.63, .3]].forEach(([x, r], i) => P(ring(0, 0, 0, r, i ? .03 : .045), [-.5, -.1, -.5, .5, .1, .5], .02, i ? M.metal('#C9CED6', .28) : M.plastic('#1D1A24', .4), { spin: [PI / 2, 0, 0], pos: [x, -.02, i ? .42 : .4], mirror: true }));
  P((x, y, z) => { const r = sq(x * x + z * z); return smax(abs(y - (.02 + r * r * .9 - .1)) - .02, r - .32, .02); }, [-.4, -.2, -.4, .4, .2, .4], .02, clay('#2A2630', { rough: .75, sheen: .5 }), { spin: [PI / 2, 0, 0], pos: [.63, -.02, .42], mirror: true });
  P(egg(.63, -.02, .4, .13, .13, .09), [.45, -.2, .25, .8, .16, .55], .017, M.metal('#E8B93A', .22), { mirror: true, key: 'cône' });
  P(brick(0, .1, .39, .245, .27, .04, .05), [-.3, -.22, .3, .3, .42, .48], .018, M.plastic('#0C0B12', .15));
  moodsOf(o).forEach(m => P(brick(0, .1, .425, .215, .24, .012, .02), [-.27, -.2, .39, .27, .4, .46], .016, clay('#050508', { kind: 'led', mot: [{ grin: 1, sad: 2, wow: 3 }[m] || 0, .0245, 0, .1], rough: .2 }), { mood: m, noAo: true }));
  // touches, poignée, antenne
  ['#E8B93A', '#F4F1EA', '#1FB6C9', '#F4F1EA', '#D93B78'].forEach((c, i) => P(brick(-.36 + i * .18, .68, .05, .07, .055, .12, .03), [-.46 + i * .18, .58, -.12, -.26 + i * .18, .78, .22], .018, M.plastic(c, .4)));
  P(join(.05, cord([[-.86, .6, -.05, .055], [-.84, .9, -.05, .06], [.84, .9, -.05, .06], [.86, .6, -.05, .055]], .05), rod(-.42, .9, -.05, .42, .9, -.05, .078, .078)), [-1.05, .5, -.2, 1.05, 1.05, .1], .026, M.plastic('#1D1A24', .5));
  P(cord([[.98, .6, -.3, .022], [1.3, 1.36, -.34, .013]], .01), [.9, .5, -.42, 1.4, 1.45, -.22], .014, M.metal('#C9CED6', .25)); P(ball(1.31, 1.39, -.34, .05), [1.2, 1.28, -.45, 1.42, 1.5, -.25], .016, M.plastic('#D93B78', .3));
  P(brick(0, -.36, .4, .24, .07, .05, .03), [-.3, -.48, .3, .3, -.24, .5], .018, M.plastic('#C9CED6', .4));
  return out;
};
AFTER.ampli = (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'cône') L.push([m, m.position.z]); }); R.tick.push((t, b) => { const k = Math.exp(-5 * (((b % 1) + 1) % 1)); L.forEach(([m, z]) => { m.position.z = z + .05 * k; }); }); };

/* ================= LADY FACETTE ================= */
CAST.facette = (sk, o) => {
  const D = [.98, .86, .84], F = block(0, .06, 0, ...D, 2.7, 2.5), S = headOf(F, .98, .86, .84), out = base(sk, o, { skin: '#D9DDE6', top: '#DB2C86', pants: '#B01E70', shoes: '#DB2C86', wear: { type: 'dress', finish: 'sequin', leggings: true, boots: true, shoeFinish: 'metal', belt: '#E8B93A', beltFinish: 'metal', gem: '#F4F1EA', gloves: '#F6F2EA', bigCuff: true, cuff: '#F29AC8', cuffFinish: 'wool' } });
  const P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  P(move(F, 0, 0, 0), [-1.1, -.95, -1, 1.1, 1.05, 1], .04, clay('#E3E8F0', { kind: 'mirror', metal: 1, rough: .1, mot: [...D, 0] }));
  P(join(.02, brick(0, .95, 0, .17, .07, .17, .05), ring(0, 1.02, 0, .13, .03)), [-.25, .82, -.25, .25, 1.12, .25], .02, M.metal('#E8B93A', .2)); P(ring(0, 0, 0, .1, .032), [-.15, -.05, -.15, .15, .05, .15], .014, M.metal('#E8B93A', .2), { spin: [PI / 2, 0, 0], pos: [0, 1.15, 0] });
  glassParts({ type: 'stars', color: '#E83A96', lens: '#5A1048' }, S, F, out);
  moodsOf(o).forEach(m => faceParts({ skin: '#D9DDE6', lips: '#E0287E', brow: 'none', mouthY: -.26 }, S, F, m, out, { skin: M.metal('#D9DDE6', .3), shaded: true }));
  P((x, y, z) => { x -= 1.06; y += .3; const q = sq(y * y + z * z) - .12; return sq(q * q + x * x) - .024; }, [.9, -.5, -.2, 1.2, -.1, .2], .016, M.metal('#E8B93A', .22), { mirror: true, sway: [1.06, -.18, 0, 90, 5, 1.6] });
  return out;
};
AFTER.facette = (g, R) => aura(g, R, { n: 11, geo: sparkGeo(), mat: ['#FFE3F3', '#FFD36B', '#BFE6FF'].map(c => glowMat(c, .9)), size: [.04, .1] });

/* ================= STELLA NOVA ================= */
CAST.stella = (sk, o) => {
  const gal = (k = 1) => clay('#6A4BD8', { kind: 'galaxy', alt: k > 1 ? '#FFFFFF' : '#D8D0FF', rough: .5, sss: .3, sheen: .4 }), skin = gal(), out = base(sk, o, { skin: '#6A4BD8', skinMat: skin, top: '#6A4BD8', topMat: gal(2), pants: '#2A1B66', shoes: '#E8B93A', wear: { type: 'dress', leggings: true, boots: true, shoeFinish: 'metal', belt: '#E8B93A', beltFinish: 'metal', gem: '#8FE3FF', pin: '#E8B93A', sleeves: 'none' } });
  const S = H.skullOf({ head: { w: .94, jaw: .02 } }), F = H.headParts({ skin: '#6A4BD8', head: { w: .94, jaw: .02 }, blush: 0 }, S, out, { skin }), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  moodsOf(o).forEach(m => faceParts({ skin: '#6A4BD8', lips: '#FF8FD0', brow: 'none', eyes: { r: 1.2, lids: .1 }, eyeMat: glowMat('#DFF6FF', 1.3), lashes: true }, S, F, m, out, { skin }));
  // chevelure : langues de poussière d'étoiles
  const tongues = [[-.75, .5, .3, -1.1, .95, .2, .25], [-.42, .6, .34, -.62, 1.2, .3, .27], [-.05, .62, .36, .0, 1.38, .22, .29], [.34, .6, .34, .62, 1.18, .22, .26], [.72, .5, .26, 1.18, .86, .1, .24], [-.6, .5, -.25, -1.0, 1.0, -.45, .28], [.1, .6, -.3, .2, 1.3, -.5, .3], [.65, .5, -.25, 1.08, .98, -.45, .27]];
  P(bump(join(.1, meet(.07, puff(S, .1), (x, y, z) => (.36 + .5 * step(1.0, 1.4, abs(atan2(x, z))) * -.8 - y) * .8), ...tongues.map(([a, b, c, d, e, f, r]) => cord([[a, b, c, r], [(a + d) / 2 + .06, (b + e) / 2, (c + f) / 2, r * .8], [d, e, f, .03]], .06))), (x, y, z) => .025 * sin(x * 9 + y * 7 + z * 8)), [-1.45, -.7, -1.0, 1.45, 1.6, .95], .038, clay('#B23CC8', { kind: 'galaxy', alt: '#FFC8F0', rough: .5 }));
  // anneau de planète, un peu penché
  P((x, y, z) => { const r = sq(x * x + (z * 1.08) ** 2); return max(abs(r - 1.55) - .17, abs(y) - .018); }, [-1.8, -.08, -1.7, 1.8, .08, 1.7], .03, clay('#F0B765', { kind: 'stripe', rough: .45, alt: '#D8699A', mot: [1, .5, 0, 0], glow: .15 }), { spin: [.17, 0, -.16], pos: [0, -.33, 0], key: 'anneau' });
  return out;
};
AFTER.stella = (g, R) => { aura(g, R, { n: 12, geo: sparkGeo(), mat: ['#FFF3C8', '#C8F0FF', '#FFC8F0'].map(c => glowMat(c, 1)), size: [.035, .085], y: [.2, 3.3] }); const p = new T.Mesh(new T.SphereGeometry(.13, 28, 20), M.plastic('#F08A4A', .6)), o = new T.Group(); p.userData.noAo = p.userData.fx = true; o.userData.fx = true; o.add(p); o.rotation.set(.17, 0, -.16); o.position.y = -.33; R.spots.head.add(o); R.tick.push(t => { p.position.set(cos(t * .7) * 1.55, 0, sin(t * .7) * 1.45); }); };

/* ================= ROC STAR ================= */
CAST.rocstar = (sk, o) => {
  const C = '#5B4E52', out0 = base(sk, o, { skin: C, top: C, pants: C, shoes: '#1E1A22', wear: { type: 'bare', prop: 'flyingv', belt: '#1E1A22', buckle: '#C9CED6' } }), rock = clay(C, { kind: 'lava', rough: .86, grain: [6, .16, .06] });
  // toute la « peau » devient roche : gros blocs, fissures où la lave affleure
  const off = { upL: 3, foreL: 5, upR: 7, foreR: 9, shin: 11, body: 0, head: 13 }, hard = (p, s = 2.35) => { const q = off[p.at] || 0, g = (x, y, z) => cracks(x * s + q, y * s + q, z * s); return Object.assign({}, p, { h: max(p.h, .03), mat: rock, f: bump(p.f, (x, y, z) => { const c = g(x, y, z); return .06 * step(0, .26, c) - .045 + .02 * noise(x * 4 + q, y * 4, z * 4); }), paint: (x, y, z) => { const c = g(x, y, z), n = .82 + .3 * noise(x * 2.5 + q, y * 2.5, z * 2.5); const calmF = p.at === 'head' ? Math.exp(-(((abs(x) - .28) / .19) ** 2 + ((y - .19) / .17) ** 2)) + Math.exp(-((x / .28) ** 2 + ((y + .2) / .14) ** 2)) : 0; return [n, n, n, clamp(step(.0, p.at === 'head' ? .1 : .075, c) + calmF * 1.6)]; } }); };
  const out = out0.map(p => p.key === 'peau' || p.skin ? hard(p) : p), S = H.skullOf({ head: { w: .98, jaw: .06, n: 6, m: 5 } }), F = join(.08, S, egg(0, .07, S.c + .02, .15, .12, .12), twin(egg(.3, .3, S.c - .02, .3, .08, .12))), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  out.push(hard({ at: 'head', f: F, box: [-1.25, -.85, -.95, 1.25, .85, 1.05], h: .032 }, 1.9));
  moodsOf(o).forEach(m => faceParts({ skin: C, brow: 'none', eyes: { r: 1.25, lids: 0 }, eyeMat: glowMat('#FFC23A', 1.4), mouthMat: glowMat('#FF7A1E', 1.2) }, S, puff(F, .03), m, out, { skin: rock }));
  const fl = [[-.72, .42, .1, -1.02, 1.05, .05, .24], [-.42, .52, .25, -.56, 1.32, .2, .27], [-.08, .55, .3, -.02, 1.6, .15, .3], [.3, .55, .25, .46, 1.38, .15, .27], [.68, .45, .12, 1.0, 1.1, .02, .24], [-.5, .5, -.3, -.7, 1.2, -.4, .27], [0, .55, -.3, .1, 1.45, -.45, .3], [.5, .5, -.3, .74, 1.22, -.42, .27]];
  P(join(.09, egg(0, .45, 0, .92, .28, .6), ...fl.map(([a, b, c, d, e, f, r]) => cord([[a, b, c, r], [(a + d) / 2 + (a < 0 ? .08 : -.06), (b + e) / 2, (c + f) / 2, r * .75], [d, e, f, .02]], .05))), [-1.3, .1, -.95, 1.3, 1.75, .85], .036, clay('#FF7A1E', { kind: 'flame', mot: [.45, 1.05, 0, 0], rough: .8 }), { noAo: true });
  return out;
};
// Guitare en V, noire et métal
PROPS.flyingv = () => {
  const at = 'body', q = [.06, .8, .82], tilt = f => spin((x, y, z) => f(x - q[0], y - q[1], z - q[2]), -.05, -.24, -.4, q), B = [-1.8, -.35, .4, 1.2, 2.0, 1.3], v = (x, y) => { const d = poly([[-.34, .12], [.62, .5], [.74, .3], [.18, 0], [.74, -.3], [.62, -.5], [-.34, -.12]])(x, y); return d - .035; };
  return [{ at, f: tilt((x, y, z) => smax(v(x, y), abs(z) - .06, .03)), box: B, h: .026, mat: clay('#1A161E', { rough: .22, spec: 1.6 }) }, { at, f: tilt((x, y, z) => smax(abs(v(x, y) + .03) - .018, abs(z - .05) - .03, .012)), box: B, h: .018, mat: M.metal('#E0492E', .25) }, { at, f: tilt(join(.01, brick(-.86, 0, .045, .52, .05, .04, .03), brick(-1.46, .02, .04, .16, .09, .035, .03))), box: B, h: .022, mat: M.suede('#3B2A24') }, { at, f: tilt(join(.004, brick(0, 0, .08, .035, .12, .022, .012), brick(.26, 0, .075, .04, .13, .028, .012))), box: B, h: .016, mat: M.metal('#C9CED6', .25) }];
};
AFTER.rocstar = (g, R) => aura(g, R, { n: 10, geo: new T.IcosahedronGeometry(1, 0), mat: [glowMat('#FF7A1E', 1.4), glowMat('#FFC23A', 1.3)], size: [.018, .045], y: [.3, 3.3], spinK: 1.6 });

/* ================= ROCK'N'OS ================= */
CAST.rocknos = (sk, o) => {
  const B = '#EFE7D2', bone = clay(B, { rough: .7, sheen: .3, grain: [9, .05, .02] }), out = base(sk, o, { skin: B, skinMat: bone, top: '#1C1A22', shirt: '#23212B', pants: '#23212B', shoes: '#1C1A22', wear: { type: 'jacket', finish: 'leather', noCollar: true, deep: .7, boots: true, belt: '#1C1A22', buckle: '#C9CED6', pin: '#4FF0A8', beltFinish: 'leather' } });
  const S = H.skullOf({ head: { w: .96, h: 1.06, jaw: -.1, top: -.05, n: 3.8, m: 3.2 } }), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  const sock = twin(spin(egg(.36, .1, S.c + .04, .245, .225, .26), 0, 0, -.12, [.36, .1, S.c])), nose = join(.02, twin(egg(.055, -.13, S.c + .03, .05, .085, .12)));
  const F = carve(.05, join(.12, S, twin(egg(.62, -.14, S.c - .22, .24, .12, .2)), egg(0, .34, S.c - .1, .6, .1, .14)), sock, nose, twin(egg(.86, -.34, .1, .16, .2, .34)));
  P(bump(F, (x, y, z) => .006 * noise(x * 9, y * 9, z * 9)), [-1.2, -.85, -.9, 1.2, .85, 1.0], .031, bone);
  P(twin(egg(.36, .1, S.c - .16, .23, .21, .06)), [-.7, -.2, S.c - .35, .7, .4, S.c + .05], .026, clay('#120E16', { rough: .9 }));
  // sourire tout en dents
  const tz = x => frontZ(S, x, -.42) - .012; P(join(.004, ...[-4.5, -3.5, -2.5, -1.5, -.5, .5, 1.5, 2.5, 3.5, 4.5].flatMap(i => { const x = i * .092; return [brick(x, -.36, tz(x), .038, .06, .05, .022), brick(x, -.485, tz(x), .036, .052, .046, .02)]; })), [-.55, -.6, S.c - .4, .55, -.25, S.c + .12], .0155, clay('#FBF6E6', { rough: .35, spec: 1.2 }));
  P((x, y, z) => max(abs(y + .423) - .013, S(x, y, z) - .012, abs(x) - .47, -z), [-.55, -.5, S.c - .4, .55, -.35, S.c + .1], .014, clay('#2A1E1E', { rough: .9 }));
  moodsOf(o).forEach(m => { const r = m === 'wow' ? .1 : .078, gl = glowMat('#4FF0A8', 1.4), z = S.c - .1; out.push({ at: 'head', mood: m, key: 'yeux', noAo: true, f: twin(m === 'grin' ? cord([-1, 0, 1].map(t => [.36 + t * .1, .07 + (1 - t * t) * .07, z, .028]), .02) : m === 'sad' ? meet(.02, ball(.36, .09, z, .085), (x, y) => y - .1 - (x - .36) * -.4) : ball(.36, .1, z, r)), box: [-.55, -.05, z - .15, .55, .28, z + .15], h: .016, mat: gl }); });
  HAIR.mohawk(S).forEach(f => P(f, [-.4, -.3, -1.5, .4, 1.55, 1.1], .034, M.hair('#E0338F', .55)));
  // côtes imprimées sur le t-shirt, clous sur le blouson
  const tr = H.trunkOf({}); if (!o.head || 1) out.push({ at: 'body', f: join(.006, patch(tr, .012, .014, (x, y) => max(abs(x) - .028, abs(y - 1.06) - .34), .01), ...[1.3, 1.17, 1.04, .91].map((y0, i) => patch(tr, .012, .014, (x, y) => max(abs(y - y0 + abs(x) * .22) - .028, abs(x) - .27 + i * .02), .01))), box: [-.35, .65, .2, .35, 1.45, .8], h: .017, mat: clay(B, { rough: .8 }) });
  out.push({ at: 'body', mirror: true, f: join(.003, ...[0, 1, 2, 3, 4].map(i => { const x = .5 + i * .035, y = 1.42 - i * .09; return egg(x, y, frontZ(tr, x, y) + .085, .024, .024, .022); })), box: [.4, .95, .0, .75, 1.5, .75], h: .011, mat: M.metal('#C9CED6', .22) });
  return out;
};
AFTER.rocknos = (g, R) => aura(g, R, { n: 7, geo: noteGeo(), mat: [glowMat('#4FF0A8', .9), glowMat('#E0338F', .9)], size: [.07, .12] });

/* ================= TOUTANKAMIX ================= */
CAST.pharaon = (sk, o) => {
  const or_ = (r = .36) => M.metal('#E2A92E', r), skin = clay('#D9A032', { metal: .72, rough: .42, grain: [8, .05, .01] }), BL = '#1F4FA8', out = base(sk, o, { skin: '#D9A032', skinMat: skin, top: '#D9A032', topMat: skin, pants: '#F1EADA', shoes: '#E2A92E', wear: { type: 'bare', skirt: '#F1EADA', belt: BL, beltFinish: 'satin', buckle: '#E2A92E', gem: '#C8262E', shoeFinish: 'metal', bracelets: BL } });
  const S = H.skullOf({ head: { w: .93, jaw: .0 } }), F = H.headParts({ skin: '#D9A032', head: { w: .93, jaw: .0 }, blush: 0 }, S, out, { skin }), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  moodsOf(o).forEach(m => faceParts({ skin: '#D9A032', hairColor: '#12224A', brow: 'thick', lips: '#B57A1E', eyes: { r: 1.1, lids: .12, color: '#12A08C' }, kohl: true }, S, F, m, out, { skin }));
  // némès rayé : coiffe et deux pans qui tombent sur les épaules
  const cloth = clay('#E2A92E', { kind: 'stripe', alt: BL, mot: [8.4, .46, 0, .2], rough: .5, metal: .25, sheen: .4 }), hood = meet(.06, puff(S, .13), (x, y, z) => { const a = abs(atan2(x, z)); return ((a < .95 ? .36 : mix(.36, -.9, step(.95, 1.25, a))) - y) * .8; });
  P(join(.06, hood, twin(cord([[1.0, .35, .1, .13], [1.16, -.1, .12, .16], [1.08, -.45, .24, .16]], .12)), block(0, -.1, -.42, 1.08, .72, .42, 3, 2.6), twin((x, y, z) => smax(max(abs(x - .9 - (y + .7) * .06) - .235, abs(y + .72) - .5), abs(z - .4 - (y + .5) * -.3) - .075, .06))), [-1.55, -1.45, -1.05, 1.55, .95, .95], .036, cloth);
  P(meet(.03, puff(S, .165), (x, y, z) => max(abs(y - .4) - .075, -z - .1)), [-1.25, .2, -.2, 1.25, .6, 1.0], .026, or_(.26));
  P(join(.03, cord([[0, .44, .84, .05], [0, .66, .92, .06], [0, .8, .86, .09], [0, .76, 1.0, .05]], .04)), [-.2, .3, .7, .2, .98, 1.15], .02, or_(.24)); P(twin(egg(.05, .8, .97, .022, .022, .022)), [-.1, .75, .9, .1, .86, 1.02], .009, M.plastic('#C8262E', .15));
  P(cord([[0, -.52, S.c + .0, .1], [0, -.82, S.c + .1, .085], [0, -1.0, S.c + .2, .1]], .05), [-.2, -1.15, .5, .2, -.38, 1.15], .024, clay(BL, { kind: 'stripe', alt: '#E2A92E', mot: [9, .3, 0, 0], rough: .4 }));
  phoneParts({ color: '#16A89A' }, headOf(S, 1.06, S.b, S.c), out, puff(S, .13));
  // grand collier
  const tr = H.trunkOf({}); [[.06, '#E2A92E'], [.075, BL], [.06, '#16A89A'], [.075, '#E2A92E']].forEach(([th, c], i) => out.push({ at: 'body', f: meet(.012, shell(tr, .05 + i * .004, .022), (x, y, z) => { const r = sq(x * x * .8 + (1.6 - y) ** 2 + (z < 0 ? .0 : 0)), r0 = .28 + i * .1; return abs(r - r0) - .043; }), box: [-1, .85, -.75, 1, 1.75, .9], h: .024, mat: i % 2 || i === 2 ? clay(c, { rough: .35, spec: 1.3 }) : or_(.3) }));
  return out;
};
AFTER.pharaon = (g, R) => aura(g, R, { n: 8, geo: noteGeo(), mat: [M.metal('#E8B93A', .2), clay('#16A89A', { rough: .3 })], size: [.07, .12] });

/* ================= LICORNEMUSE ================= */
CAST.licorne = (sk, o) => {
  const W = '#F6F1EC', skin = clay(W, { rough: .75, sheen: .9, sss: .45, grain: [16, .02, .02] }), tart = (k = 1) => clay('#B3202E', { kind: 'tartan', alt: '#1D4A3A', mot: [2.2 * k, 3.4 * k, 0, 0], rough: .92, sheen: .5 }), out = base(sk, o, { skin: W, skinMat: skin, top: W, topMat: clay(W, { rough: .85, sheen: 1, grain: [14, .02, .05] }), pants: W, shoes: '#E8B93A', wear: { type: 'bare', skirt: '#B3202E', skirtMat: tart(), belt: '#3A2A22', buckle: '#E8B93A', shoeFinish: 'metal', prop: 'pipes' } });
  const skull = block(0, .06, -.1, .84, .6, .6, 3.4, 3), muz = block(0, -.22, .44, .64, .36, .5, 3.2, 3), F = join(.07, join(.2, skull, muz), twin(egg(.52, -.1, .3, .3, .28, .3))), S = headOf(skull, .84, .6, .5), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  P(join(.05, F, twin(carve(.03, spin(egg(.6, .74, -.12, .14, .27, .1), 0, 0, -.35, [.6, .6, -.12]), spin(egg(.6, .74, -.03, .075, .19, .07), 0, 0, -.35, [.6, .6, -.12])))), [-1.1, -.7, -.85, 1.1, 1.15, 1.1], .033, skin, { paint: (x, y, z) => { const k = step(.5, .82, z + (y < .05 ? .1 : 0)) * step(.12, -.1, y); return [mix(1, 1.0, k), mix(1, .74, k), mix(1, .78, k)]; } });
  P(twin(egg(.24, -.1, .945, .05, .036, .04)), [-.35, -.18, .85, .35, -.02, 1.02], .013, clay('#A8566A', { rough: .7 }));
  moodsOf(o).forEach(m => faceParts({ skin: '#F0B9BE', lashes: true, brow: 'none', eyes: { gap: 1.85, up: -.02, r: 1.2, lids: .08, color: '#9A4FF0' }, mouthY: -.36, mouthW: .9 }, headOf(F, .84, .6, .92), F, m, out, { skin, sings: true }));
  // corne torsadée et crinière arc-en-ciel
  P(bump(rod(0, .52, .42, 0, 1.36, .66, .15, .02), (x, y, z) => .022 * abs(sin(atan2(x, z - .42 - (y - .5) * .28) + y * 17))), [-.25, .4, .2, .25, 1.45, .85], .022, M.metal('#E8B93A', .24));
  [['#E8486E', -.5], ['#F29A3A', -.25], ['#F2CF3A', 0], ['#4FBF6E', .25], ['#3E9FE0', .5], ['#8E5BD8', .72]].forEach(([c, t], i) => { const s = i % 2 ? 1 : -1, x = t * .72; P(bump(join(.07, cord([[x * .8, .56, .3 - abs(t) * .2, .15], [x * 1.15, .84, .02, .19], [x * 1.45 + .1, .74, -.4, .2], [x * 1.6 + .2, .2, -.72, .19], [x * 1.7 + .26, -.4, -.78, .15], [x * 1.8 + .34, -.85, -.7, .05]], .1)), (a, b, d) => .014 * sin(a * 22 + d * 14)), [-1.5, -1.05, -1.1, 1.75, 1.15, .6], .036, M.hair(c, .55)); });
  P(cord([[-.12, .62, .4, .12], [-.42, .66, .5, .13], [-.62, .42, .52, .1], [-.68, .22, .5, .03]], .06), [-.9, .1, .2, .1, .9, .75], .026, M.hair('#E8486E', .55));
  return out;
};
// Cornemuse : outre écossaise sous le bras, bourdons vers le ciel, tuyau jusqu'à la bouche
PROPS.pipes = () => { const at = 'body', tart = clay('#1D4A3A', { kind: 'tartan', alt: '#B3202E', mot: [3, 6, 0, 0], rough: .9, sheen: .5 }), wood = M.suede('#3A241A'), or_ = M.metal('#E8B93A', .25);
  return [{ at, f: bump(join(.12, egg(-.42, .98, .74, .36, .27, .22), egg(-.12, .92, .8, .2, .16, .15)), (x, y, z) => .012 * noise(x * 6, y * 6, z * 6)), box: [-.95, .6, .4, .25, 1.4, 1.1], h: .026, mat: tart },
    { at, f: join(.01, rod(-.5, 1.1, .72, -1.02, 2.0, .95, .045, .055), rod(-.36, 1.14, .8, -.78, 1.72, 1.04, .042, .05), rod(.0, .86, .86, .3, .42, .98, .042, .06), cord([[-.2, 1.1, .86, .032], [-.06, 1.4, 1.04, .03], [.0, 1.76, 1.02, .034]], .02)), box: [-1.2, .3, .55, .45, 2.15, 1.25], h: .02, mat: wood },
    { at, f: join(.006, ball(-1.03, 2.02, .955, .075), ball(-.79, 1.74, 1.045, .07), ball(-.72, 1.48, .82, .062), ball(-.56, 1.42, .92, .058), egg(.31, .4, .985, .08, .03, .08)), box: [-1.2, .3, .7, .45, 2.15, 1.15], h: .018, mat: or_ }]; };
AFTER.licorne = (g, R) => aura(g, R, { n: 8, geo: noteGeo(), mat: ['#E8486E', '#F2CF3A', '#3E9FE0', '#8E5BD8'].map(c => M.plastic(c, .4)), size: [.07, .12] });

/* ================= DJ OCTOBASSE ================= */
CAST.octo = (sk, o) => {
  const C = '#7A3FD0', skin = clay(C, { sss: .7, rough: .42, spec: 1.2, sheen: .4, grain: [8, .05, .01] }), P = (at, f, box, h, mat, x) => out.push(Object.assign({ at, f, box, h, mat }, x)), out = [];
  const F0 = join(.2, block(0, .16, -.02, 1.06, .82, .78, 2.8, 2.6), block(0, -.42, .02, .86, .3, .62, 3, 2.6)), F = join(.09, F0, egg(0, .06, .8, .1, .075, .08)), S = headOf(F0, 1.06, .82, .76), spots = [[-.72, .55, .13], [-.5, .74, .09], [-.86, .3, .08], [.62, .66, .12], [.84, .42, .08], [.4, .84, .07]];
  P('head', F, [-1.25, -.85, -.95, 1.25, 1.1, 1.0], .036, skin, { paint: (x, y, z) => { let k = 0; if (z > 0) for (const [a, b, r] of spots) k = max(k, 1 - step(r * .7, r, sq((x - a) ** 2 + (y - b) ** 2))); const c = Math.exp(-(((abs(x) - .56) / .2) ** 2 + ((y + .08) / .13) ** 2)) * step(.3, .6, z) * .6; return [mix(1, 1.55, k) + c * .9, mix(1, 1.6, k) * mix(1, .9, c), mix(1, 1.2, k) * mix(1, .8, c)]; } });
  moodsOf(o).forEach(m => faceParts({ skin: C, brow: 'none', eyes: { r: 1.35, up: .06, gap: 1.15, lids: .12, color: '#1FB8D8' }, mouthY: -.2, blush: 0 }, S, F, m, out, { skin }));
  // casquette de capitaine, posée de travers
  const tip = f => spin(f, 0, 0, -.14, [0, .9, 0]);
  P('head', tip(join(.03, egg(.12, 1.12, 0, .62, .16, .52), brick(.12, .98, 0, .5, .07, .42, .06))), [-.8, .75, -.75, 1.0, 1.4, .75], .03, M.cloth('#F6F2EA')); P('head', tip(meet(.01, puff(brick(.12, .96, 0, .5, .05, .42, .05), .014), (x, y) => abs(y - .955) - .045)), [-.8, .75, -.75, 1.0, 1.2, .75], .02, M.satin('#1B2340')); P('head', tip((x, y, z) => { const r = sq(((x - .12) / .46) ** 2 + (max(0, z - .3) / .34) ** 2); return smax(abs(y - (.92 - (z - .3) * .25)) - .02, max((r - 1) * .4, .25 - z), .02); }), [-.6, .6, .1, .85, 1.1, .85], .022, M.plastic('#1B2340', .25)); P('head', tip(egg(.12, 1.06, .44, .09, .07, .04)), [-.2, .85, .3, .4, 1.25, .6], .014, M.metal('#E8B93A', .22));
  phoneParts({ color: '#E8B93A' }, headOf(F0, 1.02, .82, .76), out, F0, .05);
  if (o.head) return out;
  // tentacules : six au sol, deux aux platines ; ventouses roses
  const arm8 = (s, l) => l.map(([x, y, z, r]) => [x * s, y, z, r]), leg = [[[.36, .5, .15, .24], [.95, .16, .42, .2], [1.5, .13, .3, .145], [1.8, .36, .16, .1], [1.66, .66, .1, .07], [1.44, .6, .16, .04]], [[.2, .46, .32, .24], [.5, .17, .82, .2], [.86, .13, 1.14, .14], [1.16, .3, 1.12, .1], [1.1, .54, 1.0, .066], [.92, .5, .98, .04]], [[.34, .5, -.2, .23], [.8, .16, -.5, .18], [1.3, .13, -.62, .13], [1.55, .36, -.6, .08], [1.45, .6, -.55, .045]]], legs = [-1, 1].flatMap(s => leg.map(l => arm8(s, l)));
  P('body', join(.14, egg(0, 1.0, 0, .62, .72, .5), egg(0, .55, .02, .6, .32, .48)), [-.85, .1, -.7, .85, 1.85, .7], .036, skin);
  P('root', join(.05, ...legs.map(l => cord(l, .09))), [-2.0, -.06, -.95, 2.0, .85, 1.4], .036, skin);
  P('root', join(.004, ...legs.filter((_, i) => i % 3 < 2).flatMap(l => [.6, 1.1, 1.6, 2.1, 2.6, 3.1, 3.6, 4.1].map(t => { const i = Math.floor(t), k = t - i, a = l[i], b = l[i + 1]; if (!b) return () => 1; const r = mix(a[3], b[3], k); return egg(mix(a[0], b[0], k), max(.05, mix(a[1], b[1], k) - r * .1), mix(a[2], b[2], k) + r * .95, .3 * r + .012, .3 * r + .012, .025); }))), [-1.95, -.05, 0, 1.95, .8, 1.45], .018, clay('#EDB4DC', { rough: .5, sss: .5 }));
  ['L', 'R'].forEach(k => { P('up' + k, rod(0, .02, 0, 0, -H.LU, 0, .2, .17), [-.3, -.7, -.3, .3, .3, .3], .03, skin); P('fore' + k, join(.05, cord([[0, .02, 0, .17], [0, -.2, .0, .14], [.02, -.4, .03, .11], [-.02, -.56, .06, .085], [-.1, -.62, .12, .05]], .06)), [-.35, -.8, -.3, .3, .25, .35], .026, skin); });
  if (o.drive) return out;
  // platines, inclinées vers le public
  const dk = f => spin(f, .52, 0, 0, [0, .96, .8]), D = (f, box, h, mat) => P('body', dk(f), box, h, mat), BD = [-1, .5, .3, 1, 1.45, 1.4];
  D(brick(0, .96, .8, .88, .07, .36, .05), BD, .026, clay('#1A1722', { rough: .4, spec: 1.2 })); D(shell(brick(0, .95, .8, .9, .05, .38, .045), .004, .014), BD, .024, M.metal('#E8B93A', .28));
  [-1, 1].forEach((s, i) => { const b = [.48 * s - .38, .6, .4, .48 * s + .38, 1.4, 1.25], disc = (r, y, t) => (x, Y, z) => smax(abs(Y - y) - t, sq((x - .48 * s) ** 2 + (z - .8) ** 2) - r, .008); D(disc(.29, 1.045, .02), b, .02, clay('#0F0D14', { rough: .3, spec: 1.4 })); D(disc(.12, 1.066, .012), b, .013, M.plastic(i ? '#16A89A' : '#E83A96', .4)); });
  D(join(.004, ...[-.1, 0, .1].flatMap(x => [brick(x, 1.05, .66, .022, .035, .022, .01), brick(x, 1.045, .92 + x * .3, .02, .025, .045, .01)])), [-.18, .6, .5, .18, 1.35, 1.2], .013, M.plastic('#F2CF3A', .35));
  return out;
};
AFTER.octo = (g, R) => { R.deck = true; aura(g, R, { n: 7, geo: noteGeo(), mat: [M.plastic('#E83A96', .4), M.plastic('#16A89A', .4), M.plastic('#F2CF3A', .4)], size: [.07, .12] }); };

/* ================= PÈRE NOËLECTRO ================= */
CAST.noel = (sk, o) => {
  const skinC = '#F0C6B2', out = base(sk, o, { skin: skinC, top: '#B81E2C', pants: '#B81E2C', shoes: '#1B1A20', wear: { type: 'sweat', furTrim: '#F6F2EA', belt: '#1B1A20', buckle: '#E8B93A', gloves: '#2C7A46', cuff: '#F6F2EA', cuffFinish: 'wool', bigCuff: true, boots: true, prop: 'candy' } });
  const S = H.skullOf({}), skin = M.skin(skinC), F = H.headParts({ skin: skinC, blush: 1.3, nose: { r: 1.15 } }, S, out, { skin }), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x)), fluff = (k, s) => (x, y, z) => k * (.62 - cells(x * s, y * s, z * s));
  moodsOf(o).forEach(m => faceParts({ skin: skinC, hairColor: '#F6F2EA', brow: 'none', mouthY: -.24 }, S, F, m, out, { skin, shaded: true, sings: true }));
  const white = clay('#F6F2EA', { rough: .92, sheen: 1, grain: [18, .02, .04] }), mz = x => frontZ(F, x, -.12) + .02;
  // barbe en grosses boucles, moustache, sourcils
  P(bump(join(.12, meet(.06, puff(S, .13), (x, y, z) => y - (-.16 + .34 * step(.6, .95, abs(x)) - .1 * Math.exp(-((x / .2) ** 2))), (x, y, z) => -.1 - z, (x, y, z) => -egg(0, -.25, S.c + .1, .13, .06, .3)(x, y, z)), egg(0, -.72, S.c - .12, .62, .34, .3), egg(0, -.98, S.c - .1, .34, .22, .2)), fluff(.085, 5)), [-1.35, -1.4, -.4, 1.35, .4, 1.15], .036, white);
  P(bump(twin(cord([[.02, -.1, mz(.02), .075], [.2, -.1, mz(.2), .1], [.38, -.04, mz(.38), .07], [.5, .06, mz(.5), .03]], .04)), fluff(.03, 9)), [-.7, -.3, .4, .7, .2, 1.05], .022, white);
  P(bump(twin(cord([[.14, .38, mz(.14) - .02, .045], [.3, .43, mz(.3) - .02, .06], [.46, .38, mz(.46) - .04, .03]], .03)), fluff(.02, 12)), [-.6, .25, .4, .6, .56, 1.0], .018, white);
  // bonnet
  P(join(.08, meet(.05, puff(S, .09), (x, y, z) => .4 - y), cord([[0, .55, -.05, .72], [.28, .92, -.05, .46], [.7, 1.2, -.02, .3], [1.12, 1.1, .05, .18], [1.32, .82, .1, .12]], .16)), [-1.25, .2, -1.0, 1.55, 1.7, .95], .038, M.wool('#B81E2C'));
  P(bump(meet(.06, puff(S, .17), (x, y, z) => abs(y - .5) - .12), fluff(.06, 6.5)), [-1.35, .25, -1.05, 1.35, .8, 1.05], .034, white); P(bump(ball(1.36, .66, .12, .19), fluff(.05, 9)), [1.05, .35, -.2, 1.7, .98, .45], .026, white);
  // visière à diodes
  const vis = meet(.03, shell(S, .075, .035), (x, y, z) => max(abs(y - .2) - .13, .05 - z)); P(vis, [-1.2, 0, -.05, 1.2, .4, S.c + .3], .024, clay('#0B0A10', { kind: 'led', mot: [0, .032, 1, .2], rough: .15 }), { noAo: true }); P(meet(.02, shell(S, .078, .046), (x, y, z) => max(min(abs(y - .345), abs(y - .055)) - .026, -.3 - z)), [-1.25, 0, -.45, 1.25, .42, S.c + .3], .022, M.plastic('#F6F2EA', .35));
  phoneParts({ color: '#2C7A46' }, headOf(S, 1.06, S.b, S.c), out, () => 1);
  // hotte pleine de vinyles
  if (!o.head) { out.push({ at: 'body', f: bump(join(.12, egg(.42, 1.0, -.78, .6, .66, .46), egg(.62, 1.6, -.62, .3, .16, .26)), (x, y, z) => .03 * noise(x * 4, y * 4, z * 4)), box: [-.4, .2, -1.4, 1.25, 1.95, -.2], h: .038, mat: M.suede('#7A4A2C') }); [['#E83A96', -.18, .1], ['#F2CF3A', .02, -.12], ['#16A89A', .2, .16]].forEach(([c, dx, tw]) => { const q = [.72 + dx, 1.92, -.62], f = spin((x, y, z) => smax(sq((x - q[0]) ** 2 + (y - q[1]) ** 2) - .3, abs(z - q[2]) - .018, .012), .1, tw * 2, tw, q); out.push({ at: 'body', f, box: [.2, 1.5, -1.0, 1.35, 2.35, -.25], h: .024, mat: clay('#17131F', { rough: .34, spec: 1.3 }) }, { at: 'body', f: spin((x, y, z) => smax(sq((x - q[0]) ** 2 + (y - q[1]) ** 2) - .11, abs(z - q[2]) - .026, .008), .1, tw * 2, tw, q), box: [.35, 1.7, -.9, 1.2, 2.15, -.35], h: .015, mat: M.plastic(c, .4) }); }); }
  return out;
};
// Micro en sucre d'orge
PROPS.candy = () => [{ f: rod(-.075, -.2, -.16, -.075, -.2, .26, .058, .058), box: [-.2, -.35, -.27, .05, -.05, .36], h: .018, mat: clay('#F6F2EA', { kind: 'candy', alt: '#C8262E', mot: [26, 0, 0, 0], rough: .25, spec: 1.4 }) }, { f: bump(ball(-.075, -.2, .37, .135), (x, y, z) => .006 * sin(x * 90) * sin(y * 90) * sin(z * 90)), box: [-.25, -.38, .2, .1, -.03, .56], h: .015, mat: M.metal('#C9CED6', .35) }, { f: ring(0, 0, 0, .125, .022), spin: [PI / 2, 0, 0], pos: [-.075, -.2, .3], box: [-.2, -.05, -.2, .2, .05, .2], h: .014, mat: M.metal('#2C7A46', .3) }];
AFTER.noel = (g, R) => aura(g, R, { n: 14, geo: sparkGeo(), mat: clay('#FFFFFF', { rough: .6, glow: .35 }), size: [.03, .07], y: [.3, 3.4], spinK: .7 });

/* ================= CARAT-OKÉ ================= */
CAST.carat = (sk, o) => {
  // diamant taillé : une table, une couronne de facettes, une pointe large
  const N = []; for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * PI * 2; N.push([sin(a) * .74, .67, cos(a) * .74, .72], [sin(a) * .8, -.6, cos(a) * .8, .7]); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; N.push([sin(a) * .93, .36, cos(a) * .93, .8], [sin(a) * .95, -.3, cos(a) * .95, .8]); } N.push([0, 1, 0, .6], [0, -1, 0, .66]);
  const cut = (x, y, z) => { x /= 1.18; z /= .95; let d = -9; for (const [a, b, c, e] of N) { const q = (x * a + y * b + z * c) / sq(a * a + b * b + c * c) - e; if (q > d) d = q; } return d * .95 - .012; }, F = move(cut, 0, .05, 0), S = headOf(F, 1.0, .62, .78), P = (f, box, h, mat, x) => out.push(Object.assign({ at: 'head', f, box, h, mat }, x));
  const out = base(sk, o, { skin: '#DCEBFA', top: '#F1F3F8', shirt: '#2B3350', pants: '#F1F3F8', shoes: '#C9D4E4', wear: { type: 'tux', finish: 'sequin', lapels: '#AFC6E4', lapelFinish: 'metal', buttons: '#DCEBFA', gloves: '#F6F2EA', prop: 'mic', propColor: '#E8B93A', belt: '#E8B93A', beltFinish: 'metal', gem: '#8FD4FF', shoeFinish: 'metal' }, acc: { neck: { type: 'bowtie', color: '#E8B93A' } } });
  P(F, [-1.2, -.75, -1.0, 1.2, .8, 1.0], .03, clay('#CFE4FA', { kind: 'gem', alt: '#F2F8FF', mot: [1.7, 0, 0, 0], rough: .05, spec: 1.6 }));
  const ink = { skin: '#A9C6E8', brow: 'thin', hairColor: '#2B3350', eyes: { r: 1.15, lids: 0, up: -.02, color: '#2F7FF0' }, mouthY: -.2 }; moodsOf(o).forEach(m => faceParts(ink, S, F, m, out, { skin: clay('#BFD8F2', { rough: .2 }), sings: true }));
  HATS.crown(S, '#E8B93A').forEach(p => out.push(Object.assign({ at: 'head' }, p, { f: move(p.f, 0, -.02, 0) })));
  phoneParts({ color: '#E8B93A' }, headOf(S, 1.04, S.b, S.c), out, F, .1);
  return out;
};
AFTER.carat = (g, R) => { const d = new T.CylinderGeometry(.55, 1, .5, 8, 1), c = new T.ConeGeometry(1, 1.1, 8, 1).rotateX(PI).translate(0, -.8, 0), m = clay('#CFE4FA', { kind: 'gem', alt: '#F2F8FF', mot: [1.7, 0, 0, 0], rough: .05, spec: 1.6 }); aura(g, R, { n: 6, geo: d, mat: m, size: [.05, .09], seed: 5 }); aura(g, R, { n: 6, geo: sparkGeo(), mat: glowMat('#DFF2FF', 1), size: [.04, .09], seed: 11 }); };
})();
