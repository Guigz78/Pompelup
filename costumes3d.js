/* ============================================
   Pompelup — la garde-robe des jeux de mots
   Chaque skin est un calembour pris au pied de la lettre : Queen Bee est une abeille, Elvis Fraisley une fraise…
   Le corps, le visage et les vêtements viennent de people3d.js ; ici, on ajoute ce qui fait rire.
   Repères : tête centrée en 0 (±.92, ±.64, face à z = .66) ; buste de y = .5 à 1.55 ; objet tenu le long de z.
   ============================================ */
(() => {
'use strict';
const K = window.PompeSculpt, H = window.PompePeople; if (!K || !H) return;
const { T, smin, smax, ball, egg, brick, block, rod, ring, cord, join, carve, meet, twin, puff, shell, bump, move, spin, noise, hash, clamp, mix, step, clay, KINDS, lin } = K;
const { M, COSTUMES, AFTER, TRUNKS, SHOULDER, HIPS, PROPS, HOLDS, LEG, frontZ, around, slope, poly, patch, cells, wrinkle, hem, tone, dark, pale, EX, EY, MY } = H;
const abs = Math.abs, sin = Math.sin, cos = Math.cos, sq = Math.sqrt, max = Math.max, min = Math.min, PI = Math.PI, atan2 = Math.atan2, pow = Math.pow;

/* ---------- motifs ---------- */
const PARS = 'uniform vec3 uAlt; uniform vec4 uMot;\n', U = o => ({ uAlt: { value: lin(o.alt || '#ffffff') }, uMot: { value: new T.Vector4(...(o.mot || [1, 0, 0, 0])) } }), AN = 'float va = atan(vO.x, vO.z + .001);', AX = 'toView(vec3(cos(va), 0., -sin(va)))', AY = 'toView(vec3(0., 1., 0.))';
Object.assign(KINDS, {
  // duvet rayé (abeille) : mot = [fréquence, départ]
  bee: { uniforms: U, pars: PARS, detail: 'float bs = smoothstep(-.14, .14, sin((vO.y + n3(vO * 9.) * .012) * uMot.x + uMot.y)); alb = mix(uAlt * vTint.rgb, alb, bs); alb *= .86 + .2 * n3(vO * vec3(44., 60., 44.)); N = normalize(N + normalMatrix * vec3(n3(vO * 36. + 3.), n3(vO * 36. + 7.), n3(vO * 36. + 11.)) * .28);' },
  // taches de boue : visage, puis bras
  mud: { detail: `float mn = n3(vO * 8.) * .3 + n3(vO * 21.) * .12, mk = 0.;
#define MUD(X, Y, A, B) mk = max(mk, smoothstep(1.03, .97, length((vO.xy - vec2(X, Y)) / vec2(A, B)) + mn));
    if (vO.z > -.1) { MUD(-.62, -.2, .19, .13) MUD(-.4, -.36, .1, .065) MUD(.63, .0, .12, .17) MUD(.46, .36, .2, .07) MUD(-.18, .39, .1, .05) MUD(.32, -.47, .16, .06) MUD(.02, -.0, .06, .035) } alb = mix(alb, vec3(.17, .085, .035), mk * .86); rough = mix(rough, .82, mk);` },
  mudarm: { detail: 'float mk = smoothstep(.2, .27, n3(vO * 6.5 + 4.) + .25 * n3(vO * 17.)); alb = mix(alb, vec3(.17, .085, .035), mk * .86); rough = mix(rough, .82, mk);' },
  // clown : tour des yeux et de la bouche en blanc, pommettes rouges
  clown: { detail: 'if (vO.z > .2) { vec2 cp = vec2(abs(vO.x), vO.y); float cw = max(smoothstep(1.03, .97, length((cp - vec2(.285, .17)) / vec2(.15, .2))), smoothstep(1.03, .97, length((vO.xy - vec2(0., -.27)) / vec2(.32, .155)))); alb = mix(alb, vec3(.94, .9, .85), cw); alb = mix(alb, vec3(.9, .055, .06), smoothstep(1.04, .96, length((cp - vec2(.57, -.13)) / vec2(.135, .125)))); }' },
  // peinture de camouflage : deux traits de pinceau sous chaque œil
  war: { detail: 'if (vO.z > .1) { vec2 wp = vec2(abs(vO.x), vO.y) - vec2(.53, -.07); wp = mat2(.98, .2, -.2, .98) * wp; float wn = n3(vec3(vO.x * 30., vO.y * 6., 2.)) * .022; float w1 = smoothstep(.0, -.012, max(abs(wp.x) - .17 + wn * 2., abs(wp.y) - .036 + wn * .6)), w2 = smoothstep(.0, -.012, max(abs(wp.x + .01) - .15 - wn * 2., abs(wp.y + .1) - .034 - wn * .6)); alb = mix(alb, vec3(.045, .16, .03), w1 * .92); alb = mix(alb, vec3(.025, .03, .015), w2 * .92); }' },
  // mercurochrome : une tache rouge orangé sur la joue
  merc: { detail: 'if (vO.z > .1) { float rn = n3(vO * 11.) * .22, rk = smoothstep(1.1, .8, length((vO.xy - vec2(-.53, -.16)) / vec2(.2, .17)) + rn); alb = mix(alb, vec3(.86, .1, .03), rk * .78); }' },
  // plastique froissé (sac-poubelle) : mot.x = force des plis
  bag: { uniforms: U, pars: PARS, detail: 'vec3 pq = vO * vec3(5.2, 3.1, 5.2), pn = vec3(n3(pq + 1.), n3(pq + 5.), n3(pq + 9.)) + .55 * vec3(n3(pq * 2.4 + 2.), n3(pq * 2.4 + 6.), n3(pq * 2.4 + 4.)); N = normalize(N + normalMatrix * pn * uMot.x);' },
  // graines de fraise : mot = [autour, hauteur]
  seed: { uniforms: U, pars: PARS, detail: AN + `vec2 gq = vec2(va * uMot.x, vO.y * uMot.y); gq.x += mod(floor(gq.y), 2.) * .5; vec2 gf = fract(gq) - .5; float pit = smoothstep(.36, .16, length(gf * vec2(1.25, 1.))), sd = smoothstep(.17, .12, length(gf * vec2(1.7, 1.) + vec2(0., .04 * abs(gf.x)))); alb *= 1. - .34 * pit; N = normalize(N + (${AX} * gf.x + ${AY} * gf.y) * pit * (1. - sd) * 1.5); alb = mix(alb, uAlt, sd);` },
  // grains de maïs, bien rangés et bombés : mot = [autour, hauteur]
  corn: { uniforms: U, pars: PARS, detail: AN + `vec2 kq = vec2(va * uMot.x, vO.y * uMot.y); kq.y += mod(floor(kq.x), 2.) * .5; vec2 kf = fract(kq) - .5; float kd = pow(pow(abs(kf.x * 2.), 3.) + pow(abs(kf.y * 2.), 3.), .3333), kh = h3(vec3(floor(kq), 3.)); alb = mix(uAlt, alb * (.86 + .24 * kh), smoothstep(1.04, .74, kd)); N = normalize(N + (${AX} * kf.x + ${AY} * kf.y) * 1.5 * smoothstep(1.05, .5, kd)); rough = mix(.8, uRough, smoothstep(1.02, .8, kd));` },
  // petites stries en travers (carotte)
  carrot: { uniforms: U, pars: PARS, detail: AN + `float cy = vO.y * uMot.x + n3(vec3(va * 1.6, vO.y * 2., 4.)) * .35, ci = floor(cy), ck = step(.3, h3(vec3(ci, floor(va * 1.4 + h3(vec3(ci, 1., 1.)) * 6.), 2.))), cl = smoothstep(.09, .0, abs(fract(cy) - .5)) * ck; alb = mix(alb, uAlt, cl * .6); N = normalize(N + ${AY} * (fract(cy) - .5) * cl * 3.);` },
  // confiture : écorces et bulles dans la masse
  jam: { uniforms: U, pars: PARS, detail: 'float j1 = n3(vO * vec3(8., 15., 8.) + 3.), j2 = n3(vO * vec3(16., 9., 16.) + 9.); alb = mix(alb, uAlt, smoothstep(.2, .34, j1) * .75); alb = mix(alb, alb * 1.5 + .04, smoothstep(.34, .44, j2) * .6);' },
  // bandes tissées (poncho) : mot = [bandes par unité, zigzag]
  serape: { uniforms: U, pars: PARS, detail: AN + 'float zz = abs(fract(va * 5.1) - .5) * uMot.y, sy = vO.y * uMot.x + zz, si = floor(sy), sf = fract(sy), sm = mod(si, 6.); vec3 sc = sm < .5 ? vec3(.71, .035, .2) : sm < 1.5 ? vec3(.9, .25, .02) : sm < 2.5 ? vec3(.94, .58, .06) : sm < 3.5 ? vec3(.01, .42, .38) : sm < 4.5 ? vec3(.03, .1, .5) : vec3(.88, .84, .74); alb = mix(sc, vec3(.9, .86, .76), smoothstep(.06, .03, abs(sf - .5)) * .8); alb *= .88 + .14 * n3(vO * vec3(50., 90., 50.));' },
  // treillis : quatre teintes en taches (mot.x : taille)
  camo: { uniforms: U, pars: PARS, detail: 'vec3 mq = vO * uMot.x; float m1 = n3(mq) + .5 * n3(mq * 2.1 + 3.), m2 = n3(mq * 1.2 + 20.) + .5 * n3(mq * 2.3 + 9.), m3 = n3(mq * 1.4 + 40.); alb = mix(alb, uAlt, smoothstep(.02, .06, m1)); alb = mix(alb, vec3(.045, .05, .02), smoothstep(.3, .34, m2)); alb = mix(alb, vec3(.46, .4, .2), smoothstep(.32, .36, m3));' },
  // vichy : mot.x = taille des carreaux
  check: { uniforms: U, pars: PARS, detail: 'vec2 vq = (vO.y > uMot.y ? vO.xz : vec2(atan(vO.x, vO.z) * .97, vO.y * 1.35)) * uMot.x; float v1 = step(.5, fract(vq.x)), v2 = step(.5, fract(vq.y)); alb = mix(uAlt, alb, (v1 + v2) * .5); alb *= .93 + .09 * sin(vq.x * 40.) * sin(vq.y * 40.);' },
  // pois : mot = [autour, hauteur, rayon]
  dots: { uniforms: U, pars: PARS, detail: AN + 'vec2 dq = vec2(va * uMot.x, vO.y * uMot.y); dq.x += mod(floor(dq.y), 2.) * .5; float dd = length(fract(dq) - .5); alb = mix(alb, uAlt, smoothstep(uMot.z, uMot.z - .05, dd));' },
  // lames laquées et laçage (armure) : mot = [rangées par unité, lacets autour]
  lamel: { uniforms: U, pars: PARS, detail: AN + `float ly = vO.y * uMot.x, lf = fract(ly) - .5, lx = fract(va * uMot.y) - .5; float lace = smoothstep(.16, .1, abs(lx)) * smoothstep(.34, .28, abs(lf)), gap = smoothstep(.42, .5, abs(lf)); alb = mix(alb, uAlt, lace); alb *= 1. - .75 * gap; N = normalize(N + ${AY} * lf * .9); rough = mix(uRough, .75, lace);` },
});

/* ---------- outils ---------- */
const V = (x, y, z) => new T.Vector3(x, y, z);
// Boîte englobante de quelques points, avec de la marge
const bx = (pad, ...P) => { const b = [9, 9, 9, -9, -9, -9]; P.forEach(p => { for (let i = 0; i < 3; i++) { b[i] = min(b[i], p[i]); b[i + 3] = max(b[i + 3], p[i]); } }); return b.map((v, i) => i < 3 ? v - pad : v + pad); };
/* Feuille, pétale, aile, plume : part de o, file dans la direction u, à plat face à n. L : longueur, W : demi-largeur,
   peak : où elle est la plus large (0-1), curl : se courbe vers n, e : épaisseur */
function leaf(o, u, n, L, W, { e = .022, curl = 0, peak = .42, vein = .5, pow: pw = .85 } = {}) {
  const A = V(...u).normalize(), N = V(...n); N.addScaledVector(A, -N.dot(A)).normalize(); const B = V(0, 0, 0).crossVectors(A, N), q = Math.log(.5) / Math.log(peak);
  const f = (x, y, z) => { x -= o[0]; y -= o[1]; z -= o[2]; const a = (x * A.x + y * A.y + z * A.z) / L, b = x * B.x + y * B.y + z * B.z, t = clamp(a), c = x * N.x + y * N.y + z * N.z - curl * t * t * L, w = W * pow(max(0, sin(PI * pow(t, q))), pw);
    return smax(smax((abs(b) - w) * .72, abs(c - .25 * abs(b) * vein) - e * (1 - .45 * t), .014), max(-a - .01, a - 1) * L * .7, .012); };
  f.at = (x, y, z) => { x -= o[0]; y -= o[1]; z -= o[2]; return [(x * A.x + y * A.y + z * A.z) / L, (x * B.x + y * B.y + z * B.z) / W]; };
  f.wide = t => pow(max(0, sin(PI * pow(clamp(t), q))), pw);
  f.end = [o[0] + A.x * L + N.x * curl * L, o[1] + A.y * L + N.y * curl * L, o[2] + A.z * L + N.z * curl * L]; f.mid = [o[0] + A.x * L * .5 + N.x * curl * L * .25, o[1] + A.y * L * .5 + N.y * curl * L * .25, o[2] + A.z * L * .5 + N.z * curl * L * .25]; f.o = o; return f;
}
const boxOf = (list, pad) => bx(pad, ...list.flatMap(l => [l.o, l.mid, l.end]));
// Pièce tournée autour d'un axe : profil [[rayon, hauteur], …] de bas en haut, k : arrondi, sz : aplatie de l'avant vers l'arrière
const lathe = (o, pts, { k = .01, ax = 'y', sz = 1 } = {}) => { const P = poly([[-.4, pts[0][1]], ...pts, [-.4, pts[pts.length - 1][1]]]), [a, b, c] = o; return (x, y, z) => { x -= a; y -= b; z = (z - c) / (ax === 'y' ? sz : 1); return (ax === 'y' ? P(sq(x * x + z * z), y) : ax === 'z' ? P(sq(x * x + y * y), z) : P(sq(y * y + z * z), x)) * (ax === 'y' ? min(1, sz) : 1) - k; }; };
const rgb = c => { const q = lin(c); return [q.r, q.g, q.b]; };
const col = (a, b, t) => { const x = rgb(a), y = rgb(b); t = clamp(t); return [mix(x[0], y[0], t), mix(x[1], y[1], t), mix(x[2], y[2], t)]; };   // mélange de deux couleurs, pour « paint » sur une matière blanche
const WHITE = '#FFFFFF', wool = (c, r = .95) => clay(c, { rough: r, sheen: .9, grain: [18, .03, .04] }), fuzz = (k = .05, s = 8) => (x, y, z) => k * (.62 - cells(x * s, y * s, z * s));
const glass = (c, a = .5) => clay(c, { rough: .1, spec: 2, alpha: a, sheen: .3 }), gloss = (c, o = {}) => clay(c, Object.assign({ rough: .14, spec: 1.7, sss: .35 }, o));
const box2 = (w, h, r) => (x, y) => { x = abs(x) - w + r; y = abs(y) - h + r; const a = max(x, 0), b = max(y, 0); return sq(a * a + b * b) + min(max(x, y), 0) - r; };
const tilt2 = (f, cx, cy, a) => { const c = cos(a), s = sin(a); return (x, y) => { x -= cx; y -= cy; return f(x * c + y * s, y * c - x * s); }; };
const star2 = (r, n = 5, d = .45) => (x, y) => { const a = atan2(x, y), k = PI * 2 / n, b = abs(((a % k) + k * 1.5) % k - k / 2), q = sq(x * x + y * y), X = q * sin(b), Y = q * cos(b), p = [r * d * sin(k / 2), r * d * cos(k / 2)], e = [p[0], p[1] - r], l = sq(e[0] * e[0] + e[1] * e[1]); return ((X * -e[1] + (Y - r) * e[0]) / l) * -1 * -1; };
// Objets tenus au poing : l'axe suit z, le bout vient vers la bouche
const held = (name, make, like = 'mic') => { PROPS[name] = make; HOLDS[name] = like; };
const GX = -.075, GY = -.2, G = (pts, o) => lathe([GX, GY, 0], pts, Object.assign({ ax: 'z' }, o));
// Pansement : bande arrondie et coussinet, posé sur une forme
const plaster = (add, f, cx, cy, a, z0, L = .19, W = .062, off = .012) => { const b = [cx - L - .05, cy - L - .05, z0, cx + L + .05, cy + L + .05, 1.2]; add(patch(f, off, .014, tilt2(box2(L, W, W * .95), cx, cy, a), .01), b, .0125, clay('#F0BE94', { rough: .7, grain: [60, .05, .02] })); add(patch(f, off + .008, .014, tilt2(box2(L * .4, W * .86, .015), cx, cy, a), .01), b, .0125, clay('#F9DDC2', { rough: .75 })); };
const garment = p => p.key === 'haut' || p.key === 'ourlet', face_ = p => p.key === 'peau' && p.at === 'head';

/* ---------- silhouettes de costumes ---------- */
TRUNKS.carotte = (x, y, z) => { const t = clamp((y - .4) / 1.12), R = .27 + .39 * pow(t, .72); return smax((sq(x * x + (z * 1.1) ** 2) - R) * .84, abs(y - .98) - .58, .17); };
TRUNKS.bocal = lathe([0, 0, 0], [[.48, .5], [.59, .58], [.62, .8], [.62, 1.14], [.55, 1.32], [.46, 1.4], [.46, 1.56]], { k: .03, sz: .84 });
TRUNKS.pot = lathe([0, 0, 0], [[.42, .46], [.47, .5], [.57, 1.16], [.63, 1.17], [.67, 1.42], [.4, 1.44]], { k: .03, sz: .84 });
TRUNKS.appareil = brick(0, 1.05, 0, .68, .48, .42, .12);
TRUNKS.gateau = lathe([0, 0, 0], [[.72, .5], [.72, .9], [.57, .92], [.57, 1.42], [.46, 1.52]], { k: .035, sz: .86 });
TRUNKS.epi = lathe([0, 0, 0], [[.4, .5], [.53, .68], [.58, .95], [.54, 1.25], [.42, 1.52]], { k: .04, sz: .88 });
Object.assign(SHOULDER, { carotte: .55, bocal: .56, pot: .6, appareil: .66, gateau: .55, epi: .52 }); Object.assign(HIPS, { carotte: .66, bocal: 1, pot: .84, appareil: 1, gateau: 1, epi: .82 });

/* ================= JULIEN DORÉMI : le fan du quartier ================= */
COSTUMES.rookie = ({ head, S }) => {   // barrette en double croche
  const [x, y, z] = around(S, .44, .92, .13), f = spin(join(.012, egg(x - .055, y - .1, z, .058, .045, .035), egg(x + .1, y - .075, z, .058, .045, .035), rod(x - .008, y - .09, z, x - .008, y + .1, z, .015), rod(x + .147, y - .065, z, x + .147, y + .125, z, .015), rod(x - .008, y + .09, z, x + .147, y + .115, z, .026), rod(x - .008, y + .035, z, x + .147, y + .06, z, .018)), 0, .75, 0, [x, y, z]);
  head(f, [x - .3, y - .25, z - .3, x + .3, y + .25, z + .3], .0125, M.metal('#F5B921', .2));
};

/* ================= BOB MARMELADE : un pot de confiture maison ================= */
COSTUMES.crate = ({ trunk, body, head, drop, free, cut, S }) => {
  drop(p => p.key === 'ourlet');
  body(meet(.012, shell(trunk, .055, .026), hem(1.44, 1.53)), [-.75, 1.36, -.65, .75, 1.6, .65], .02, glass('#EAF6FF', .75));
  const lab = box2(.3, .2, .05), L0 = patch(trunk, .042, .012, (x, y) => lab(x, y - .98), .008);
  body(L0, [-.4, .7, .1, .4, 1.25, .8], .0125, clay(WHITE, { rough: .85 }), { paint: (x, y) => {   // étiquette : une orange et sa feuille
    const X = x, Y = y - .955, r = sq(X * X + Y * Y), a = atan2(X, Y); if (abs(lab(x, y - .98)) < .02) return rgb('#C8372D'); if (r < .115) { if (r > .098) return rgb('#F07C12'); if (r > .086) return rgb('#FFF3D8'); return abs(((a / (PI / 4)) % 1 + 1) % 1 - .5) > .42 || r < .012 ? rgb('#FFF3D8') : rgb('#FF9A24'); } const u = X - .1, v = Y - .115; if ((u * .8 + v * .5) ** 2 / .0052 + (v * .8 - u * .5) ** 2 / .0011 < 1) return rgb('#4E9A3A'); return rgb('#FFF9EC'); } });
  if (!free('head')) return; cut(.46);   // le couvercle en vichy, noué d'une ficelle : un vrai bob
  const cloth = clay('#D92D2A', { kind: 'check', alt: '#FFF7EE', mot: [5.2, .47], rough: .92, sheen: .5 }), top = meet(.05, puff(S, .115), (x, y) => .44 - y), a0 = (x, z) => atan2(x / 1.03, z / .8), fr = (x, y, z) => { const a = a0(x, z), t = clamp((.46 - y) / .15), wave = sin(a * 13) * .045 * t, r = sq((x / 1.03) ** 2 + (z / .8) ** 2); return smax(abs((r - 1.0 - .24 * t - wave) * .78) - .022, max(.31 + .02 * sin(a * 13 + 1) - y, y - .47), .02); };
  head(join(.03, top, fr), [-1.5, .2, -1.2, 1.5, .92, 1.2], .029, cloth, { key: 'chapeau' });
  const [bx0, by0, bz0] = around(S, .47, .35, .16);
  head(join(.015, meet(.02, puff(S, .155), (x, y) => abs(y - .47) - .028), egg(bx0, by0, bz0, .05, .045, .04), cord([[bx0, by0, bz0, .022], [bx0 + .14, by0 + .1, bz0 + .03, .022], [bx0 + .2, by0, bz0 + .03, .022], [bx0, by0, bz0, .02]], .01), cord([[bx0, by0, bz0, .022], [bx0 - .15, by0 + .09, bz0 + .05, .022], [bx0 - .2, by0 - .02, bz0 + .05, .022], [bx0, by0, bz0, .02]], .01), cord([[bx0, by0, bz0, .02], [bx0 + .08, by0 - .17, bz0 + .09, .016]], .01), cord([[bx0, by0, bz0, .02], [bx0 - .09, by0 - .15, bz0 + .1, .016]], .01)), [-1.25, .15, -1, 1.25, .7, 1.1], .0165, wool('#E7C98C'), { key: 'chapeau' });
};

/* ================= SERGE GAINSBOURGEON : en pot, prêt à fleurir ================= */
COSTUMES.chanson = ({ trunk, body, head, drop, S }) => {
  drop(p => p.key === 'ourlet');
  body(egg(0, 1.43, 0, .56, .07, .46), [-.65, 1.3, -.55, .65, 1.56, .6], .022, clay('#4A2E1E', { rough: 1, grain: [20, .3, .2] }));
  // tiges, feuilles et boutons prêts à s'ouvrir
  const green = clay('#5FAE3C', { rough: .55, sheen: .3, sss: .35 }), F = [], B = [], stems = [[-.52, .1, -.3, .5], [-.16, .02, -.05, .72], [.22, .12, .06, .56], [.56, -.06, .36, .62], [.02, -.34, .1, .5]];
  stems.forEach(([x, z, lean, h], i) => { const y0 = .58, p = t => [x + lean * t * t, y0 + h * t, z + .06 * sin(t * 3 + i), .034 - .008 * t], e = p(1); F.push(cord([0, .3, .6, 1].map(p), .02)); [[.38, 1], [.62, -1]].forEach(([t, s]) => { const q = p(t); F.push(leaf(q.slice(0, 3), [s * .9, .55, .25], [0, .4, 1], .27, .085, { e: .018, curl: -.15 })); }); [-.7, 0, .7].forEach(k => F.push(leaf([e[0], e[1] - .02, e[2]], [k * .55, 1, .3 - abs(k) * .3], [0, .1, 1], .15, .05, { e: .016 }))); B.push(join(.03, egg(e[0] + lean * .1, e[1] + .1, e[2], .088, .125, .088), egg(e[0] + lean * .12, e[1] + .19, e[2], .045, .07, .045))); });
  head(join(.014, ...F), [-1.2, .4, -.75, 1.3, 1.5, .6], .0185, green, { key: 'chapeau' });
  head(bump(join(.004, ...B), (x, y, z) => .008 * sin(atan2(x - .1, z) * 9 + y * 20)), [-1.1, .9, -.7, 1.2, 1.75, .5], .017, clay('#F0628F', { rough: .5, sheen: .5, sss: .5 }), { key: 'chapeau', paint: (x, y) => col('#FFFFFF', '#FFD0DC', (y - 1.25) * 3) });
  body(leaf([.1, 1.44, .36], [.25, 1, .5], [0, -.3, 1], .16, .06, { e: .016 }), [-.05, 1.35, .3, .3, 1.7, .6], .014, green);
};

/* ================= MICHEL POLAROÏD : appareil photo à soufflet… de rire ================= */
COSTUMES.seventies = ({ trunk, body, drop }) => {
  drop(p => p.key === 'ourlet'); const zf = .45, blk = clay('#23222A', { rough: .4, spec: 1.2 }), RB = ['#E23B3B', '#F28A1E', '#F7C821', '#3FA65A', '#2E7BD6'];
  body(brick(0, .7, zf - .01, .56, .09, .05, .04), [-.7, .55, .3, .7, .85, .6], .017, blk);   // fente
  body(patch(trunk, .036, .012, (x, y) => max(abs(x) - .155, abs(y - .98) - .2), .006), [-.25, .7, .2, .25, 1.25, .7], .013, clay(WHITE, { rough: .5 }), { paint: x => rgb(RB[clamp(Math.floor((x + .155) / .062), 0, 4)]) });
  body(lathe([0, 1.16, zf], [[.27, -.05], [.27, .06], [.23, .09], [.22, .13], [.17, .14], [.155, .08]], { ax: 'z', k: .012 }), [-.35, .8, .3, .35, 1.5, .7], .0165, blk);
  body(egg(0, 1.16, zf + .085, .16, .16, .06), [-.2, .95, .45, .2, 1.36, .65], .014, clay('#16204A', { rough: .05, spec: 2.4 }), { paint: (x, y) => { const r = sq(x * x + (y - 1.16) ** 2); return r < .06 ? [.35, .35, .5] : r < .1 ? [1.6, 1.2, 2.6] : [1, 1, 1]; } });
  body(brick(-.44, 1.37, zf - .01, .14, .075, .045, .025), [-.65, 1.25, .3, -.25, 1.5, .6], .014, clay('#EEF6FF', { rough: .15, spec: 2, glow: .25 }));
  body(brick(.45, 1.37, zf - .01, .1, .07, .045, .025), [.3, 1.25, .3, .62, 1.5, .6], .014, clay('#1B2440', { rough: .06, spec: 2 }));
  body(egg(-.45, 1.12, zf, .07, .07, .045), [-.58, 1.0, .35, -.34, 1.25, .56], .013, gloss('#E23B3B'));
  // la photo qui sort : lui, au soleil couchant
  const card = spin(brick(.0, .56, zf + .09, .235, .24, .012, .012), .16, 0, -.07, [0, .8, zf + .09]);
  body(card, [-.35, .22, .35, .35, .86, .75], .0125, clay(WHITE, { rough: .5 }), { paint: (x, y) => { const X = x + .015, Y = y - .575; if (abs(X) > .18 || abs(Y) > .165) return [.95, .94, .9]; const s = sq(X * X + (Y - .02) ** 2); if (Y < -.05) return s < .4 && abs(X) < .07 - (Y + .05) * .2 && abs(sin(Y * 90)) > .4 ? rgb('#FFD98A') : rgb('#2F6FA8'); return s < .072 ? rgb('#FFF1B0') : col('#F2694A', '#7A4FA8', (Y + .02) * 5.4); } });
};

/* ================= BRUNO MARSIEN : débarqué de la planète rouge ================= */
COSTUMES.disco = ({ S, head, free, cut }) => {
  head(leaf([S.a - .04, -.05, -.05], [1, .62, -.12], [0, 0, 1], .5, .15, { e: .055, peak: .3, vein: .6, curl: -.05 }), [.7, -.3, -.4, 1.5, .5, .3], .02, clay('#8FD45A', { sss: 1, rough: .55, spec: .9 }), { mirror: true });
  if (!free('head')) return; cut(.5);
  const met = M.metal('#D6DCE6', .16);   // sa soucoupe, portée comme un feutre
  head(lathe([0, 0, 0], [[.72, .45], [1.12, .54], [1.24, .6], [1.12, .67], [.6, .76]], { k: .012, sz: .84 }), [-1.4, .35, -1.2, 1.4, .88, 1.2], .026, met, { key: 'chapeau' });
  head(meet(.01, lathe([0, 0, 0], [[1.235, .575], [1.262, .6], [1.235, .625]], { k: .02, sz: .84 }), (x, y) => .54 - y), [-1.4, .5, -1.2, 1.4, .7, 1.2], .022, gloss('#E23B9E'), { key: 'chapeau' });
  head(join(.004, ...Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * PI * 2; return ball(sin(a) * .93, .735, cos(a) * .79, .062); })), [-1.1, .6, -1, 1.1, .85, 1], .018, clay('#FFE36A', { kind: 'neon', rough: .3 }), { key: 'chapeau', paint: x => sin(x * 9) > 0 ? [1, 1, 1] : [.25, 1.1, 2.6] });
  head(egg(0, .74, 0, .56, .42, .48), [-.65, .7, -.55, .65, 1.25, .55], .022, glass('#8FE8FF', .42), { key: 'chapeau' });
  head(join(.02, egg(0, .84, 0, .17, .14, .15), rod(-.08, .94, 0, -.13, 1.06, .02, .016), rod(.08, .94, 0, .13, 1.06, .02, .016), ball(-.13, 1.06, .02, .03), ball(.13, 1.06, .02, .03)), [-.25, .7, -.2, .25, 1.14, .22], .014, gloss('#F0439A'), { key: 'chapeau', paint: (x, y, z) => z > .08 && sq((abs(x) - .06) ** 2 + (y - .87) ** 2) < .035 ? [.03, .03, .05] : [1, 1, 1] });
};

/* ================= LINE RENARD : rusée, et toujours en scène ================= */
COSTUMES.buns = ({ S, face, head, body, trunk, free }) => {
  const fox = (x, y, z) => .012 * (abs(sin(atan2(x, y) * 14)) ** .7 - .5), F0 = '#E8702A';
  if (free('head')) [-1, 1].forEach(s => { const L = leaf([.6 * s, .5, -.02], [.34 * s, 1, 0], [0, 0, 1], .66, .3, { e: .085, peak: .28, vein: 0 }), I = leaf([.6 * s, .55, .085], [.34 * s, 1, .02], [0, 0, 1], .47, .19, { e: .03, peak: .3, vein: 0 }); head(L, bx(.32, L.o, L.end), .025, wool(F0), { key: 'chapeau', paint: (x, y) => col('#FFFFFF', '#4A2A20', step(.92, 1.08, y)) }); head(I, bx(.22, I.o, I.end), .018, wool('#FFE3D6'), { key: 'chapeau' }); });
  head(egg(0, face.ny + .05, face.nz + .1, .066, .048, .045), [-.12, -.12, .55, .12, .12, .95], .012, gloss('#1C1418', { sss: 0 }));
  head(twin(join(.002, ...[[.1, -.02], [.0, 0], [-.1, .02]].map(([d, k]) => { const y0 = -.13 + d * .35, a = [.3, y0, frontZ(face, .3, y0) + .002], b = [.72, y0 + d * .9, .72 + k]; return cord([[...a, .0095], [.52, (a[1] + b[1]) / 2 + .02, (a[2] + .75) / 2 + .03, .0085], [...b, .004]], .004); }))), [-.8, -.35, .4, .8, .1, .95], .0095, clay('#FFF8EE', { rough: .5 }));
  // la queue, énorme et bien brossée
  const tail = bump(cord([[.1, .62, -.42, .1], [.52, .5, -.66, .2], [.98, .62, -.68, .29], [1.3, 1.02, -.6, .33], [1.36, 1.44, -.54, .24], [1.26, 1.78, -.52, .05]], .16), (x, y, z) => .03 * (abs(sin((x * 1.3 + y) * 11 + sin(z * 9))) ** .7 - .5));
  body(tail, [-.1, .15, -1.15, 1.75, 1.95, -.1], .033, wool(F0), { key: 'queue', paint: (x, y, z) => col('#FFFFFF', '#FFFFFF', 0).map((v, i) => mix(v, [1.35, 2.3, 4.6][i], step(1.18, 1.34, y + .07 * sin(x * 24) + .05 * sin(z * 30)))) });
  // étole
  body(bump(join(.06, ring(0, 1.5, .0, .5, .13, 1.08, .9), rod(-.3, 1.42, .45, -.24, 1.06, .56, .13, .1), rod(.3, 1.42, .45, .26, 1.12, .55, .13, .1)), fuzz(.05, 9)), [-.85, .85, -.7, .85, 1.76, .9], .027, wool('#FFF6EA'), { paint: (x, y, z) => y < 1.12 && z > .3 ? [.3, .14, .1] : [1, 1, 1] });
};
AFTER.buns = (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'queue') L.push(m); }); R.tick.push(t => L.forEach(m => { m.rotation.y = .1 * sin(t * 2.1); m.rotation.z = .035 * sin(t * 2.1 + .8); })); };

/* ================= EDDY MIXTAPE : la face A de la face B ================= */
COSTUMES.rocker = ({ S, face, head, body, free, trunk }) => {
  if (free('eyes')) {   // une cassette en guise de lunettes : les yeux regardent par les bobines
    const cx = EX, cy = EY, z0 = max(frontZ(face, cx, cy), frontZ(face, .1, cy)) + .062, W = (x, y, z) => z - z0 + x * x * .2, out = box2(.61, .275, .05), hole = (x, y) => .128 - sq((abs(x) - cx) ** 2 + (y - cy) ** 2), Y = cy + .03, T2 = (sh, e, off = 0) => (x, y, z) => smax(sh(x, y), abs(W(x, y, z) - off) - e, .014), b = [-.75, Y - .4, z0 - .22, .75, Y + .4, z0 + .14];
    head(T2((x, y) => smax(out(x, y - Y), hole(x, y), .01), .042), b, .0145, clay('#F2EBDD', { rough: .38, spec: 1.2 }));
    const lab = box2(.53, .185, .03); head(T2((x, y) => smax(lab(x, y - Y - .035), hole(x, y) + .012, .008), .012, .046), b, .013, clay(WHITE, { rough: .7 }), { paint: (x, y) => { const v = y - Y; return v > .125 ? (abs(((x * 9) % 1 + 1) % 1 - .5) < .3 && abs(v - .165) < .014 && x < .3 ? rgb('#3A3340') : rgb('#FFF8E8')) : v > .06 ? rgb('#E2342F') : v > -.02 ? rgb('#F59A1E') : v > -.085 ? rgb('#F7CB3A') : rgb('#2E8F8A'); } });
    head(T2((x, y) => max(abs(x) - .3 + (y - Y + .2) * .5, abs(y - Y + .235) - .05), .02, .05), b, .014, clay('#D9CFBC', { rough: .4 }));
    head(T2((x, y) => { const X = abs(x) - cx, V0 = y - cy, r = sq(X * X + V0 * V0), a = atan2(X, V0); return max(r - .138, .104 + .014 * (cos(a * 6) > .72 ? -1 : 0) - r); }, .03, .02), b, .011, clay('#2A2630', { rough: .35 }));
    head(T2((x, y) => sq((abs(x) - .55) ** 2 + (abs(y - Y) - .215) ** 2) - .022, .012, .048), b, .012, M.metal('#C9CED6', .3));
  }
  // la bande s'est échappée et lui sert d'écharpe
  const tape = clay('#4A2A1C', { rough: .12, spec: 2, sheen: .4, sheenColor: '#C98A5A' }), rb = (o, R, a, b, sx = 1.06, sz = .92) => spin((x, y, z) => { const r = sq((x / sx) ** 2 + (z / sz) ** 2); return smax(abs((r - R) * .9) - .012, abs(y - o - .03 * sin(atan2(x, z) * 3 + o * 40)) - .05, .012); }, a, 0, b, [0, o, 0]), z1 = frontZ(trunk, -.2, 1.1) + .14;
  const hang = (x0, y0, y1, ph) => (x, y, z) => { const t = clamp((y0 - y) / (y0 - y1)), X = x0 + .06 * sin(t * 7 + ph), Z = z1 - .02 + .05 * sin(t * 5 + ph); return smax(smax(abs(z - Z) - .012, abs(x - X) - .045, .012), max(y1 - y, y - y0), .012); };
  body(join(.006, rb(1.52, .5, .06, .05), rb(1.47, .54, -.1, -.07), rb(1.56, .47, .12, .1), hang(-.2, 1.46, .72, 0), hang(-.08, 1.46, .92, 2), hang(-.3, 1.46, 1.0, 4)), [-.75, .65, -.65, .75, 1.75, .95], .0145, tape);
};

/* ================= MC SOLAIRE : un soleil en survêtement ================= */
COSTUMES.mc = ({ head, body, trunk }) => {
  const sun = (N, R0, long, short, z0, e, off) => (x, y, z) => { const a = atan2(x / 1.12, y / .94) + off, r = sq((x / 1.12) ** 2 + (y / .94) ** 2), k = ((a / (2 * PI) * N) % 1 + 1) % 1, i = Math.floor(((a / (2 * PI) * N) % N + N) % N), tri = 1 - abs(k - .5) * 2, R = R0 + (i % 2 ? short : long) * pow(tri, .85); return smax((r - R) * .55, abs(z - z0 + .06 * (r - 1)) - e * (.55 + .6 * tri), .03); };
  const b = [-1.75, -1.5, -.6, 1.75, 1.55, .1];
  head(sun(16, .94, .56, .32, -.16, .055, .0), b, .032, clay('#FFD42E', { rough: .4, spec: 1.2, glow: .12 }), { key: 'décor', paint: (x, y) => col('#FFB02A', '#FFFFFF', (sq((x / 1.12) ** 2 + (y / .94) ** 2) - .95) * 3) });
  head(sun(16, .92, .42, .42, -.3, .05, .2), b, .034, clay('#F2701A', { rough: .45, spec: 1.1 }), { key: 'décor' });
  const mz = frontZ(trunk, 0, 1.08) + .1, S1 = (x, y, z) => { const a = atan2(x, y - 1.06), r = sq(x * x + (y - 1.06) ** 2), k = abs(((a / (2 * PI) * 10 + 10) % 1) - .5) * 2; return smax((r - .115 - .06 * (1 - k)) * .7, abs(z - mz) - .022, .012); };
  body(join(.01, S1, egg(0, 1.06, mz + .02, .085, .085, .03)), [-.26, .82, .3, .26, 1.3, .9], .013, M.metal('#FFF0B8', .2));
};
AFTER.mc = (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'décor') L.push(m); }); R.tick.push(t => L.forEach((m, i) => { const k = 1 + .025 * sin(t * 3 + i * 2); m.scale.set(k, k, 1); })); };

/* ================= LADY CRACRA : la diva des poubelles ================= */
held('plunger', () => [
  { f: join(.02, rod(GX, GY, -.44, GX, GY, .24, .034, .036), ball(GX, GY, -.44, .046)), box: [-.2, -.35, -.55, .05, -.05, .3], h: .016, mat: M.suede('#D9A45E') },
  { f: G([[.05, .18], [.075, .19], [.08, .24], [.15, .28], [.19, .36], [.195, .43], [.235, .48], [.235, .51], [.19, .51], [.16, .42], [.02, .36]], { k: .012 }), box: [-.36, -.49, .14, .22, .09, .56], h: .0165, mat: clay('#C8402C', { rough: .42, spec: 1.2, sheen: .3 }) },
]);
COSTUMES.kpop = ({ trunk, body, head, drop, free, repaint }) => {
  drop(garment);
  const bag = clay('#262632', { kind: 'bag', mot: [.62], rough: .2, spec: 1.8, sheen: .5, sheenColor: '#9FA8D8' });
  // sac-poubelle serré à la taille, bas tout déchiqueté
  body(bump(join(.08, meet(.05, puff(trunk, .035), hem(.8, 1.5)), (x, y, z) => { const a = atan2(x, z), r = sq(x * x + (z * 1.1) ** 2), t = max(0, 1.0 - y), low = .36 + .09 * (abs(((a * 3.2) % 1 + 1) % 1 - .5) * 2) + .03 * sin(a * 11); return smax(r - .34 - .4 * pow(min(1, t * 2.6), .55) - .05 * abs(sin(a * 5)), max(low - y, y - 1.02), .06); }), wrinkle(.02)), [-1.05, .2, -1, 1.05, 1.7, 1.05], .027, bag, { key: 'haut' });
  const tie = clay('#F7C81E', { rough: .35, spec: 1.2 });
  body(join(.02, ring(0, .97, 0, .37, .035, 1.08, .95), ball(-.16, .97, .4, .055), cord([[-.16, .97, .41, .03], [-.36, 1.1, .45, .036], [-.4, .95, .46, .036], [-.16, .97, .42, .03]], .01), cord([[-.16, .97, .41, .03], [-.04, .85, .5, .034], [-.02, .72, .56, .024]], .01), cord([[-.16, .97, .41, .03], [-.28, .82, .52, .034], [-.3, .68, .58, .024]], .01)), [-.6, .55, -.55, .6, 1.25, .75], .016, tie);
  // arête de poisson en collier
  const bone = clay('#FBF7E8', { rough: .5 }), py = 1.27, pz = x => frontZ(trunk, x, py) + .085, P = x => [x, py + .05 * x, pz(x)];
  body(join(.012, cord([-.26, -.12, 0, .12, .24].map(x => [...P(x), .026]), .02), ...[-.16, -.05, .06, .16].flatMap(x => { const [a, b, c] = P(x), h = .13 - abs(x - .02) * .2; return [rod(a, b, c, a - .045, b + h, c - .015, .019, .012), rod(a, b, c, a - .045, b - h, c - .015, .019, .012)]; }), egg(-.33, py - .015, pz(-.3), .11, .09, .04), rod(.24, py + .01, pz(.24), .35, py + .12, pz(.3), .024, .016), rod(.24, py + .01, pz(.24), .35, py - .09, pz(.3), .024, .016)), [-.52, 1.04, .1, .48, 1.54, .75], .0135, bone);
  body(ball(-.36, py + .01, pz(-.34) + .034, .022), [-.42, 1.2, .2, -.28, 1.36, .7], .009, M.plastic('#15101C', .3));
  // capsule, trognon, bave verte
  body(egg(-.46, .64, .5, .12, .12, .03), [-.62, .48, .35, -.3, .8, .65], .014, M.metal('#C9CED6', .3));
  body(join(.02, egg(.42, .64, .56, .06, .11, .06), ring(.42, .74, .56, .034, .04), ring(.42, .54, .56, .034, .04), rod(.42, .76, .56, .44, .87, .56, .013)), [.25, .4, .4, .6, .93, .74], .013, clay('#F3E6B4', { rough: .6 }), { paint: (x, y) => abs(y - .64) > .07 ? [.86, .12, .1] : [1, 1, 1] });
  body(join(.05, egg(-.06, .5, .62, .22, .065, .05), rod(-.2, .5, .62, -.2, .33, .64, .05, .034), rod(-.03, .5, .64, -.02, .24, .67, .055, .038), rod(.11, .5, .62, .12, .36, .64, .045, .03), ball(-.02, .22, .67, .052)), [-.42, .1, .45, .3, .62, .8], .016, clay('#9BE82E', { rough: .08, spec: 2, sss: .4 }));
  if (!free('head')) return;   // peau de banane en guise de chapeau
  const top = .84, pl = [[.42, 1.0, .5], [-.62, .94, .46], [1.75, 1.02, .4], [-1.9, 1.04, .42], [3.1, .8, .3]].map(([a, L, k]) => leaf([sin(a) * .04, top + .06, cos(a) * .04], [sin(a), .1, cos(a) * .92], [0, 1, 0], L, .19, { e: .036, curl: -k, peak: .36, vein: .35, pow: .6 })), f = join(.05, ...pl, cord([[0, top, 0, .1], [.03, top + .2, .02, .075], [.09, top + .36, .05, .046], [.14, top + .44, .07, .05]], .04));
  head(f, [-1.2, .15, -1.05, 1.2, 1.42, 1.15], .026, clay('#FFD52A', { rough: .5, sheen: .3 }), { key: 'chapeau', paint: (x, y, z) => { const n = noise(x * 6 + 3, y * 6, z * 6), r = sq(x * x + z * z), t = max(step(.36, .46, n) * .8, step(top + .38, top + .41, y), step(.93, 1.0, r) * .8), i = .22 * step(.0, -.02, y - (top + .06 - .42 * r * r)); return [mix(1, .3, t) + i * .1, mix(1, .2, t) + i, mix(1, .16, t) + i * 3]; } });
};
// Trois mouches qui tournent autour d'elle
AFTER.kpop = (g, R) => {
  const G1 = new T.Group(); G1.userData.fx = true; R.spots.head.add(G1); const body_ = M.plastic('#1A1620', .3), wing = glass('#E8F4FF', .55), B = new T.SphereGeometry(1, 14, 10), L = [0, 1, 2].map(i => { const m = new T.Group(), a = new T.Mesh(B, body_), h = new T.Mesh(B, body_), w1 = new T.Mesh(B, wing), w2 = new T.Mesh(B, wing); a.scale.set(.05, .045, .07); h.scale.setScalar(.034); h.position.z = .07; w1.scale.set(.06, .008, .034); w2.scale.set(.06, .008, .034); w1.position.set(.06, .045, -.01); w2.position.set(-.06, .045, -.01); m.add(a, h, w1, w2); [a, h, w1, w2].forEach(q => { q.userData.noAo = q.userData.fx = true; }); G1.add(m); return [m, w1, w2, i]; });
  R.tick.push(t => L.forEach(([m, w1, w2, i]) => { const q = t * (.9 + i * .23) + i * 2.2 + .6; m.position.set(cos(q) * (1.18 + .1 * i), .46 + .3 * sin(q * 1.7 + i * 2) + .14 * i, sin(q) * .8 + .35); m.rotation.y = -q; w1.rotation.z = .5 * sin(t * 60 + i); w2.rotation.z = -w1.rotation.z; }));
};

/* ================= STROMAÏS : un épi, et alors on danse ================= */
COSTUMES.neon = ({ body, head, drop, free }) => {
  drop(p => p.key === 'ourlet');
  const husk = clay('#7CBF3E', { rough: .62, sheen: .4, sss: .3, grain: [9, .06, .03] }), P = [[.62, .62, .27, .5], [1.05, .95, .36, .38], [1.5, 1.15, .4, .3], [2.0, 1.25, .42, .24], [2.6, 1.3, .42, .2], [3.14, 1.3, .42, .2]];
  P.forEach(([a, L, W, c0], i) => { const s = sin(a), c = cos(a), f = leaf([s * .4, .44, c * .36], [s * .62, 1, c * .6], [s, 0, c], L, W, { e: .028, curl: c0, peak: .4, vein: .35, pow: .7 }); body(f, bx(.46, f.o, f.mid, f.end), .026, husk, Object.assign({ paint: (x, y, z) => { const [t, b] = f.at(x, y, z); return col('#FFFFFF', '#F2FFB8', .8 * clamp(t) * (1 - abs(b) * .4)).map(v => v * (.84 + .16 * abs(sin(b * 9)))); } }, i < 5 ? { mirror: true } : {})); });
  if (!free('head')) return;   // barbe de maïs
  const L = []; for (let i = 0; i < 30; i++) { const a = i * 2.39996, r = .08 + .3 * sq(i / 30), h = .3 + .26 * hash(i, 3, 1), o = 1.1 + .75 * hash(i, 1, 7), x = cos(a), z = sin(a) * .8, w = .5 * (hash(i, 8, 2) - .5); L.push(cord([0, .2, .4, .6, .8, 1].map(t => { const q = r * (.7 + o * t * t * 1.5) + .1 * t, y = .56 + h * sin(min(1, t * 1.15) * 2.1) * 1.15 - .1 * t * t; return [(x + w * t) * q, y, -.03 + (z - w * t) * q, .055 - .036 * t]; }), .02)); }
  head(join(.01, ...L), [-1.3, .4, -1.1, 1.3, 1.5, 1.1], .022, clay('#FBD868', { rough: .4, spec: 1.3, sheen: .6 }), { key: 'chapeau', paint: (x, y, z) => { const r = sq(x * x + z * z); return col('#FFFFFF', '#A8481E', step(.45, .85, r)); } });
};

/* ================= DAVID GUETTAPENS : planqué dans le décor ================= */
COSTUMES.dj = ({ S, head, body, trunk, repaint, free, cut }) => {
  if (!free('head')) return; cut(.6);
  // un buisson sur la tête, avec un oiseau qui n'a rien remarqué
  const L = [], C = ['#5C9A34', '#7DB843', '#3F7A2E']; for (let i = 0; i < 46; i++) { const a = i * 2.39996, t = (i + .5) / 46, y = .34 + .52 * (1 - t), r = sq(max(.02, 1 - ((y - .3) / .72) ** 2)), x = sin(a) * r * .98, z = cos(a) * r * .74 - .02; L.push(leaf([x * .92, y - .02, z * .92], [x + .25 * sin(i * 5), .25 + .5 * hash(i, 2, 2) - (y < .5 ? .25 : 0), z + .2 * cos(i * 3)], [x * .4, 1, z * .4 + .3], .36 + .12 * hash(i, 4, 1), .13, { e: .02, curl: -.12, vein: .7 })); }
  [0, 1, 2].forEach(k => head(join(.004, ...L.filter((_, i) => i % 3 === k)), [-1.55, .05, -1.35, 1.55, 1.4, 1.35], .0235, clay(C[k], { rough: .6, sheen: .35, sss: .3 }), { key: 'feuilles' }));
  head(meet(.05, puff(S, .1), (x, y) => .36 - y), [-1.2, .25, -1, 1.2, .9, 1], .034, M.cloth('#3C4A22'), { key: 'chapeau' });
  head(join(.01, rod(-.5, .7, .1, -.78, 1.22, .06, .035, .02), rod(-.68, 1.02, .07, -.9, 1.1, .12, .022, .014)), [-1.05, .6, -.1, -.4, 1.35, .25], .015, M.suede('#6E4A2E'), { key: 'feuilles' });
  const bx1 = .34, by1 = 1.02, bz1 = .12; head(join(.05, egg(bx1, by1, bz1, .15, .13, .13), ball(bx1 - .05, by1 + .14, bz1 + .05, .1), rod(bx1 + .12, by1, bz1 - .03, bx1 + .3, by1 + .06, bz1 - .08, .05, .03)), [0, .82, -.15, .75, 1.34, .4], .017, clay('#3FB4F0', { rough: .7, sheen: .6 }), { key: 'feuilles', paint: (x, y, z) => { const k = step(.12, .06, sq((x - bx1 + .03) ** 2 + (y - by1 + .03) ** 2)) * step(.05, .1, z - bz1); return [mix(1, 5.5, k), mix(1, 1.5, k), mix(1, .32, k)]; } });
  head(rod(bx1 - .08, by1 + .13, bz1 + .14, bx1 - .1, by1 + .12, bz1 + .21, .028, .006), [.1, 1.05, .2, .35, 1.25, .4], .01, gloss('#F5A01E'), { key: 'feuilles' }); head(join(.001, ball(bx1 - .1, by1 + .17, bz1 + .125, .018), ball(bx1 + .0, by1 + .17, bz1 + .13, .018)), [.15, 1.1, .15, .45, 1.26, .35], .0075, gloss('#0E0C12', { sss: 0 }), { key: 'feuilles' });
};

/* ================= JEAN-MICHEL STARRE : synthé spatial ================= */
COSTUMES.astro = ({ body, head, trunk, add, free }) => {
  const white = clay('#F6F7FA', { rough: .62, sheen: .4, grain: [22, .02, .03] }), or = clay('#FF7A1E', { rough: .5 }), zf = frontZ(trunk, 0, 1.02);
  body(brick(0, 1.14, -.6, .5, .44, .2, .1), [-.65, .6, -.95, .65, 1.7, -.3], .032, white);   // sac à dos
  body(join(.03, ring(0, 1.5, 0, .55, .075, 1.08, .92), ring(0, 1.42, 0, .57, .05, 1.08, .92)), [-.8, 1.3, -.7, .8, 1.65, .7], .025, M.metal('#C9D1DC', .22));
  // tuyaux
  body(twin(bump(cord([[.34, .82, zf - .04, .045], [.56, .9, zf - .03, .045], [.66, 1.14, .22, .045], [.6, 1.34, -.2, .045]], .03), (x, y, z) => .006 * sin((y * 1.4 + x) * 70))), [-.85, .65, -.35, .85, 1.5, .75], .017, or);
  // le clavier sur le ventre
  const cz = zf + .06; body(brick(0, 1.02, cz - .01, .37, .21, .075, .03), [-.5, .75, .2, .5, 1.3, .8], .018, clay('#2A2F45', { rough: .4, spec: 1.2 }));
  body(join(.0, ...Array.from({ length: 8 }, (_, i) => brick(-.28 + i * .08, .92, cz + .07, .034, .085, .018, .01))), [-.36, .8, .3, .36, 1.04, .85], .0105, clay('#FFFFFF', { rough: .3, spec: 1.3 }));
  body(join(.0, ...[0, 1, 3, 4, 5].map(i => brick(-.24 + i * .08, .955, cz + .09, .02, .05, .018, .008))), [-.32, .88, .3, .25, 1.03, .86], .0095, clay('#17131F', { rough: .3 }));
  const B1 = ['#FF3D6E', '#FFC21E', '#22D3EE', '#7CF25A', '#FF7A1E']; body(join(.0, ...B1.map((_, i) => ball(-.26 + i * .1, 1.13, cz + .07, .032))), [-.32, 1.07, .3, .2, 1.19, .85], .0095, clay(WHITE, { kind: 'neon', rough: .3 }), { paint: x => rgb(B1[clamp(Math.round((x + .26) / .1), 0, 4)]) });
  body(lathe([.27, 1.12, cz + .06], [[.05, 0], [.045, .05]], { ax: 'z', k: .008 }), [.18, 1.03, .3, .36, 1.21, .85], .011, M.metal('#C9D1DC', .25));
  ['L', 'R'].forEach(s => add('fore' + s, ring(0, -.2, 0, .175, .035, 1, 1, 1.4), [-.3, -.32, -.3, .3, -.08, .3], .02, or)); add('shin', ring(.28, .4, .02, .2, .035, 1, 1, 1.4), [0, .28, -.3, .6, .52, .35], .02, or);
  if (!free('head')) return;   // casque bulle
  head(meet(.02, egg(0, .13, 0, 1.33, 1.13, 1.16), (x, y) => -.76 - y), [-1.45, -.85, -1.3, 1.45, 1.35, 1.3], .036, clay('#D6F1FF', { rough: .04, spec: 3, alpha: .07, sheen: .1 }), { key: 'bulle', noAo: true });
  head(twin(join(.02, egg(1.27, -.08, -.04, .1, .2, .2), ball(1.36, -.08, -.04, .07))), [-1.5, -.35, -.3, 1.5, .2, .25], .021, or, { key: 'bulle' });
  head(join(.01, rod(1.33, .05, -.06, 1.4, .72, -.1, .016, .01), ball(1.41, .75, -.1, .05)), [1.2, 0, -.2, 1.5, .85, .02], .013, gloss('#FF3D6E'), { key: 'bulle' });
};

/* ================= CLOCLOWN : ça s'en va et ça fait marrer ================= */
COSTUMES.groovy = ({ S, face, head, body, trunk, add, drop, repaint, free }) => {
  head(ball(0, face.ny + .015, face.nz + .06, .145), [-.2, -.2, .5, .2, .2, 1.0], .016, gloss('#EE2430', { rough: .1 }));
  // fraise, nœud papillon géant, pompons
  body((x, y, z) => { const a = atan2(x / 1.05, z / .9), r = sq((x / 1.05) ** 2 + (z / .9) ** 2), w0 = .045 * sin(a * 15) * step(.42, .72, r); return smax(abs(y - 1.5 - w0 + (r - .5) * .22) - .02, max(r - .82, .3 - r) * .9, .02); }, [-1, 1.25, -.85, 1, 1.72, .9], .026, M.cloth('#FFFDF7'), { paint: (x, y, z) => sq((x / 1.05) ** 2 + (z / .9) ** 2) > .765 ? [.9, .12, .16] : [1, 1, 1] });
  const bz = frontZ(trunk, 0, 1.26) + .19; body(join(.03, twin(spin(join(.05, egg(.27, 1.27, bz, .2, .17, .06), egg(.38, 1.27, bz, .1, .2, .06)), 0, .3, 0, [.1, 1.27, bz])), brick(0, 1.27, bz + .02, .07, .08, .06, .03)), [-.65, 1, .3, .65, 1.55, 1.05], .021, clay('#FFC21E', { rough: .5, sheen: .5 }), { paint: (x, y) => { const u = ((x * 7.5) % 1 + 1) % 1 - .5, q = Math.floor(x * 7.5), v = ((y * 7.5 + (q & 1) * .5) % 1 + 1) % 1 - .5; return u * u + v * v < .07 ? [.9, .12, .18] : [1, 1, 1]; } });
  body(bump(join(.0, ...[.98, .78].map(y => ball(0, y, frontZ(trunk, 0, y) + .1, .088))), fuzz(.03, 16)), [-.16, .62, .3, .16, 1.12, .9], .0165, wool('#EE2430'));
  // chaussures XXL
  drop(p => p.at === 'foot'); const sh = join(.07, block(.33, .17, .33, .24, .16, .4, 2.6, 2.4), egg(.31, .2, -.04, .18, .18, .2)); add('foot', carve(.02, sh, (x, y) => y - .05), [0, 0, -.35, .7, .5, .85], .027, gloss(WHITE, { sss: 0 }), { paint: (x, y, z) => rgb(z > .57 + .05 * cos((x - .33) * 9) ? '#FFC21E' : '#EE2430') }); add('foot', (x, y, z) => smax(pow(pow(abs((x - .33) / (.215 + .05 * z)), 2.6) + pow(abs((z - .22) / .53), 2.6), 1 / 2.6) * .2 - .2, abs(y - .042) - .042, .025), [0, -.05, -.4, .7, .15, .85], .024, M.plastic('#FFF6DF', .6)); add('foot', twin(cord([[.33, .38, .08, .02], [.45, .42, .14, .022], [.42, .34, .16, .02], [.33, .37, .1, .02]], .01)), [.1, .28, -.02, .55, .5, .26], .013, M.cloth('#FFF6DF'));
  if (!free('head')) return;   // petit chapeau pointu de travers
  const C = [.46, .72, .06], cone = spin(lathe(C, [[.27, 0], [.02, .56]], { k: .02 }), 0, 0, -.38, C); head(cone, [.1, .55, -.35, 1.15, 1.45, .5], .02, clay(WHITE, { rough: .5, sheen: .5 }), { key: 'chapeau', paint: (x, y, z) => { const X = (x - C[0]) * cos(.38) - (y - C[1]) * sin(.38), Y = (x - C[0]) * sin(.38) + (y - C[1]) * cos(.38), a = atan2(X, z - C[2]) * 1.6, q = Math.floor(Y * 8), u = ((a + (q & 1) * .5) % 1 + 1) % 1 - .5, v = ((Y * 8) % 1 + 1) % 1 - .5; return rgb(u * u + v * v < .06 ? '#FFE04A' : '#3E6BF0'); } });
  const e = [C[0] + sin(.38) * .6, C[1] + cos(.38) * .6, C[2]]; head(bump(join(.0, ball(...e, .1), ...Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2; return ball(C[0] + cos(a) * .27 * cos(.38), C[1] - cos(a) * .27 * sin(.38), C[2] + sin(a) * .27, .07); })), fuzz(.03, 16)), [.05, .45, -.35, 1.05, 1.45, .5], .018, wool('#FFF6DF'), { key: 'chapeau' });
};

/* ================= FRANK SIESTATRA : la voix qui endort ================= */
COSTUMES.crooner = ({ S, head, body, trunk, add, drop, free, cut, w }) => {
  // chaussons lapin
  drop(p => p.at === 'foot'); const pk = wool('#F7B9CF'), sl = join(.07, block(.31, .15, .2, .22, .14, .3, 2.5, 2.3), egg(.31, .17, -.03, .19, .15, .18)); add('foot', bump(carve(.02, sl, (x, y) => y - .04), fuzz(.018, 14)), [0, 0, -.35, .65, .45, .62], .024, pk);
  add('foot', join(.02, leaf([.22, .26, .2], [-.15, 1, -.35], [0, .3, 1], .3, .07, { e: .035, vein: 0, peak: .55 }), leaf([.4, .26, .2], [.2, 1, -.4], [0, .3, 1], .3, .07, { e: .035, vein: 0, peak: .55 })), [.05, .15, -.05, .6, .65, .35], .017, pk); add('foot', join(.0, ball(.24, .2, .455, .024), ball(.38, .2, .455, .024)), [.18, .14, .4, .44, .26, .52], .009, gloss('#1C1418', { sss: 0 })); add('foot', egg(.31, .155, .49, .032, .024, .024), [.25, .1, .44, .37, .2, .54], .009, gloss('#E0527E'));
  // poche avec un nounours qui dépasse
  const pz = frontZ(trunk, -.3, 1.12) + .1; body(patch(trunk, .085, .016, tilt2(box2(.13, .12, .03), -.32, 1.08, 0), .01), [-.5, .92, .1, -.14, 1.24, .8], .0135, clay('#F6F2EA', { rough: .9 })); body(join(.02, ball(-.32, 1.24, pz + .01, .085), ball(-.385, 1.31, pz, .034), ball(-.255, 1.31, pz, .034), egg(-.32, 1.225, pz + .08, .035, .028, .02)), [-.45, 1.1, .2, -.19, 1.38, .85], .013, wool('#B57B45')); body(join(0, ball(-.35, 1.255, pz + .085, .011), ball(-.29, 1.255, pz + .085, .011), ball(-.32, 1.235, pz + .1, .013)), [-.38, 1.2, .3, -.26, 1.28, .85], .006, gloss('#1C1418', { sss: 0 }));
  if (!free('head')) return; cut(.36);   // bonnet de nuit qui tombe
  const cloth = clay('#3F6FC4', { kind: 'stripe', alt: '#F6F2EA', mot: [4.4, .5, 0, .2], rough: .9, sheen: .6 });
  head(bump(join(.16, meet(.04, puff(S, .1), (x, y) => .36 - y), cord([[0, .5, -.02, .66], [.24, .92, -.04, .42], [.7, 1.08, .0, .26], [1.12, .86, .06, .16], [1.3, .46, .1, .08]], .14)), wrinkle(.014)), [-1.2, .2, -.95, 1.5, 1.5, .95], .034, cloth, { key: 'chapeau' });
  head(bump(meet(.05, puff(S, .155), (x, y) => abs(y - .36) - .1), fuzz(.03, 11)), [-1.3, .12, -1.0, 1.3, .6, 1.0], .03, wool('#FFF8EA'), { key: 'chapeau' }); head(bump(ball(1.33, .34, .12, .17), fuzz(.05, 11)), [1.1, .1, -.12, 1.56, .58, .36], .022, wool('#FFF8EA'), { key: 'chapeau' });
};
AFTER.crooner = (g, R) => {   // zzz…
  const G1 = new T.Group(); G1.userData.fx = true; R.spots.head.add(G1); const z = K.sculpt(join(.02, rod(-.5, .6, 0, .5, .6, 0, .13), rod(.5, .6, 0, -.5, -.6, 0, .13), rod(-.5, -.6, 0, .5, -.6, 0, .13)), [-.8, -.9, -.25, .8, .9, .25], .06), mat = clay('#DCE8FF', { rough: .3, glow: .35 }), L = [0, 1, 2].map(i => { const m = new T.Mesh(z, mat); m.userData.fx = m.userData.noAo = true; G1.add(m); return m; });
  R.tick.push(t => L.forEach((m, i) => { const q = ((t * .16 + i / 3) % 1 + 1) % 1; m.position.set(-1.02 - .28 * q + .07 * sin(q * 9), .42 + .95 * q, .25); m.scale.setScalar((.07 + .16 * q) * step(1, .84, q) * step(0, .1, q) + .001); m.rotation.z = -.2 + .3 * sin(q * 6 + i); }));
};

/* ================= NIKOS ALIAGÂTEAU : la pièce montée ================= */
const icing = (R, top, sz, seed, deep = .15) => (x, y, z) => { const a = atan2(x, z / sz), r = sq(x * x + (z / sz) ** 2), low = top - .1 - deep * (.5 + .5 * sin(a * 8 + sin(a * 3 + seed) * 1.6 + seed)); return smax((r - R - .035) * sz, max(low - y, y - top - .035), .035); };
const candle = (x, z, y0, h = .3) => [rod(x, y0, z, x, y0 + h, z, .042), [x, y0 + h + .1, z]];
COSTUMES.passking = ({ S, head, body, drop, free, cut, add }) => {
  drop(p => p.key === 'ourlet'); const cream = gloss('#FFF7EC', { rough: .3, sss: .5 }), pink = gloss('#FF7FB0', { rough: .2 }), SP = ['#FF3D6E', '#FFD21E', '#22C6DC', '#8B5CF6', '#5BC043', '#FF8A1E'];
  body(icing(.79, .94, .86, .4), [-1, .55, -.9, 1, 1.07, .9], .024, pink); body(icing(.64, 1.46, .86, 2.1, .2), [-.85, 1.05, -.75, .85, 1.58, .78], .024, cream);
  // vermicelles et cerises
  const N = 34, sp = Array.from({ length: N }, (_, i) => { const a = i * 2.39996, low = i % 2, R = low ? .835 : .685, y = low ? .87 + .06 * hash(i, 1, 1) : 1.36 + .07 * hash(i, 2, 1), t = hash(i, 5, 2) * PI, x = sin(a) * R, z = cos(a) * R * .86, d = .032; return rod(x - cos(a) * cos(t) * d, y - sin(t) * d, z + sin(a) * cos(t) * d, x + cos(a) * cos(t) * d, y + sin(t) * d, z - sin(a) * cos(t) * d, .0125); });
  body(join(0, ...sp), [-.92, .75, -.8, .92, 1.52, .8], .0115, clay(WHITE, { rough: .35 }), { paint: (x, y, z) => rgb(SP[Math.floor(((atan2(x, z) / 2.39996) % 1 + 1) * 97) % 6]) });
  const ch = Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * PI * 2; return [sin(a) * .735, cos(a) * .632]; }); body(join(0, ...ch.map(([x, z]) => ball(x, 1.04, z, .075))), [-.88, .93, -.78, .88, 1.16, .78], .0165, gloss('#D3122E', { rough: .06, spec: 2.2 })); body(bump(join(.02, ...ch.map(([x, z]) => egg(x, .98, z, .1, .05, .1))), fuzz(.03, 15)), [-.9, .88, -.8, .9, 1.07, .8], .02, cream);
  if (!free('head')) return; cut(.74);   // dernier étage, et ses bougies
  head(lathe([0, 0, 0], [[.66, .62], [.66, .98]], { k: .035, sz: .84 }), [-.8, .54, -.7, .8, 1.08, .7], .026, clay('#F5D9A0', { rough: .9, grain: [26, .12, .1] }), { key: 'chapeau' }); head(icing(.68, 1.01, .84, 1.2, .18), [-.85, .65, -.75, .85, 1.12, .75], .023, pink, { key: 'chapeau' }); head(bump(ring(0, .66, 0, .69, .08, 1, .85), (x, y, z) => .035 * abs(sin(atan2(x, z) * 11))), [-.92, .52, -.8, .92, .8, .8], .022, cream, { key: 'chapeau' });
  const CD = [[0, .2], [-.36, -.02], [.36, -.02]].map(([x, z]) => candle(x, z, 1.02)); head(join(0, ...CD.map(c => c[0])), [-.45, .94, -.1, .45, 1.4, .3], .0145, clay(WHITE, { rough: .35, spec: 1.2 }), { key: 'chapeau', paint: (x, y, z) => ((y * 9 + atan2(x - Math.round(x / .36) * .36, z) / (2 * PI)) % 1 + 1) % 1 < .5 ? rgb('#3E8BF0') : [1, 1, 1] });
  head(join(0, ...CD.map(c => join(.03, egg(...c[1], .045, .06, .045), rod(...c[1], c[1][0] + .01, c[1][1] + .12, c[1][2], .035, .004)))), [-.5, 1.32, -.12, .5, 1.64, .32], .0115, clay('#FFB52E', { kind: 'neon', rough: .3, glow: .8 }), { key: 'flamme', noAo: true });
  head(join(0, ball(-.2, 1.1, .32, .07), ball(.2, 1.1, .32, .07)), [-.3, 1.0, .22, .3, 1.2, .42], .0145, gloss('#D3122E', { rough: .06, spec: 2.2 }), { key: 'chapeau' });
};
AFTER.passking = (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'flamme') L.push(m); }); R.tick.push(t => L.forEach(m => { m.scale.y = 1 + .035 * sin(t * 13) + .02 * sin(t * 23); m.position.y = -1.37 * (m.scale.y - 1); m.position.x = .008 * sin(t * 9); })); };

/* ================= FREDDIE MERCUROCHROME : même pas mal ================= */
held('crutch', () => [
  { f: rod(GX, GY, -1.0, GX, GY, .24, .042, .042), box: [-.2, -.35, -1.1, .05, -.05, .3], h: .017, mat: M.metal('#D5DAE2', .2) },
  { f: join(.02, rod(GX, GY, -1.1, GX, GY, -.98, .075, .06), rod(GX, GY, -.09, GX, GY, .09, .064)), box: [-.25, -.38, -1.22, .1, -.02, .2], h: .018, mat: clay('#2A2A33', { rough: .8 }) },
  { f: join(0, ...[-.86, -.76, -.66, -.56].map(z => ball(GX, GY + .042, z, .015))), box: [-.12, -.2, -.92, -.03, -.12, -.5], h: .009, mat: M.plastic('#2A2A33') },
  { f: bump(ball(GX, GY, .36, .14), (x, y, z) => .006 * sin(x * 90) * sin(y * 90) * sin(z * 90)), box: [-.25, -.38, .2, .1, -.03, .55], h: .015, mat: M.metal('#B9BEC8', .4) }, { f: ring(0, 0, 0, .13, .024), spin: [PI / 2, 0, 0], pos: [GX, GY, .3], box: [-.2, -.05, -.2, .2, .05, .2], h: .014, mat: M.metal('#E8B93A', .25) },
]);
COSTUMES.gold = ({ S, face, head, body, trunk, add, repaint, free }) => {
  const red = (k, a = 1) => [mix(1, 1.0, k), mix(1, .2, k * a), mix(1, .1, k * a)], spot = (d, r) => step(r, r * .72, d);
  plaster(head, face, -.52, -.17, .6, .3, .17, .055, .012); plaster(head, face, 0, -.0, 0, .4, .13, .04, .012);
  const B1 = clay('#FBF6EA', { rough: .95, sheen: .5, grain: [40, .05, .05] }); head(meet(.02, puff(S, .1), (x, y, z) => abs(y - .4 + .1 * x) - .085), [-1.2, .1, -.95, 1.2, .72, .95], .026, B1, { paint: (x, y, z) => { const k = z > .3 ? spot(sq((x - .4) ** 2 + ((y - .37) * 1.2) ** 2) + .015 * noise(x * 16, y * 16, 3), .11) : 0, l = abs((((y + .1 * x + .02 * sin(x * 5)) * 15) % 1 + 1) % 1 - .5) > .44 ? .86 : 1; const q = red(k, .95); return [q[0] * l, q[1] * l, q[2] * l]; } });
  // bras bandé, genou rouge, pansement sur la veste
  add('foreL', bump(rod(0, -.02, 0, 0, -.24, 0, .222, .205), (x, y, z) => .008 * abs(sin((y + x * .25) * 34))), [-.32, -.5, -.32, .32, .25, .32], .024, B1); plaster(body, puff(trunk, .08), .36, 1.02, -.7, .1, .16, .055, .005);
  add('shin', (x, y, z) => smax(abs(rod(.27, .52 + LEG, 0, .285, .2, .03, .225, .195)(x, y, z) - .012) - .008, max(sq((x - .28) ** 2 + (y - .46) ** 2) - .1, -z), .01), [.1, .3, 0, .46, .62, .45], .0135, clay('#E8401E', { rough: .5 }));
};

/* ================= JUL VERNE : vingt mille titres sous les mers ================= */
COSTUMES.jul = ({ S, head, body, drop, free, trunk }) => {
  const brass = M.metal('#D9983A', .26), cop = M.metal('#B5642E', .32);
  body(bump(meet(.02, shell(join(.1, trunk, egg(0, 1.42, 0, .66, .2, .52)), .05, .035), (x, y, z) => { const a = atan2(x, z); return 1.2 + .05 * cos(a * 2) - y; }, (x, y) => y - 1.62), 0 || (() => 0)), [-.95, 1.05, -.85, .95, 1.75, .9], .027, brass); body(join(0, ...Array.from({ length: 10 }, (_, i) => { const p = around(join(.1, trunk, egg(0, 1.42, 0, .66, .2, .52)), 1.33, (i + .5) / 10 * PI * 2, .09); return ball(...p, .036); })), [-.95, 1.25, -.85, .95, 1.42, .9], .013, cop);
  if (!free('head')) return; drop(p => p.key === 'cheveux');
  const O = block(0, .06, -.03, 1.13, .86, .93, 2.9, 2.6), win = (x, y) => (pow(pow(abs(x / .76), 2.8) + pow(abs((y - .0) / .5), 2.8), 1 / 2.8) - 1) * .5, front = (x, y, z) => z < 0 ? .5 : win(x, y);
  head(meet(.02, shell(O, .0, .045), (x, y, z) => -front(x, y, z), (x, y) => -.76 - y), [-1.35, -.85, -1.15, 1.35, 1.1, 1.05], .031, brass, { key: 'chapeau' });
  const rim = (x, y, z) => smax(abs(O(x, y, z) - .05) - .05, abs(win(x, y) - .055) - .055, .03); head((x, y, z) => z < 0 ? .4 : rim(x, y, z), [-1.1, -.75, .1, 1.1, .75, 1.15], .024, cop, { key: 'chapeau' });
  head(join(0, ...Array.from({ length: 14 }, (_, i) => { const a = i / 14 * PI * 2, c = cos(a), s = sin(a), e = 2 / 2.8, x = .85 * Math.sign(s) * pow(abs(s), e), y = .59 * Math.sign(c) * pow(abs(c), e); return ball(x, y, frontZ(O, x, y) + .1, .04); })), [-1.05, -.72, 0, 1.05, .72, 1.2], .0145, M.metal('#F2C86A', .2), { key: 'chapeau' });
  head(join(.01, lathe([1.08, .1, -.12], [[.27, 0], [.27, .1], [.2, .12]], { ax: 'x', k: .015 })), [.95, -.25, -.5, 1.35, .45, .25], .02, cop, { mirror: true, key: 'chapeau' }); head(egg(1.19, .1, -.12, .035, .17, .17), [1.1, -.12, -.35, 1.28, .32, .12], .016, clay('#10303A', { rough: .05, spec: 2.4 }), { mirror: true, key: 'chapeau' });
  head(bump(spin(egg(.08, .47, .52, .62, .13, .15), 0, 0, -.12, [.08, .47, .52]), (x, y, z) => .03 * (abs(sin(x * 11 + y * 5)) ** .7 - .5)), [-.75, .25, .25, .85, .72, .85], .024, M.hair('#E8B84A'), { key: 'cheveux' });
  // une pieuvre a élu domicile
  const oc = gloss('#F2568C', { rough: .28, sss: .6 }), ox = -.36, oz = .12, oy = 1.12, arms = [[-.62, .62, .34], [-.12, .86, .3], [.26, .55, .3], [-.95, .12, .26], [.2, -.2, .28], [-.7, -.35, .24]].map(([x, z, r], i) => { const p = t => { const X = ox + (x - ox) * t, Z = oz + (z - oz) * t; let y = 1.4; for (let k = 0; k < 40; k++) { const d = O(X, y, Z) - .05; if (d < .004) break; y -= max(d * .7, .004); } return [X + .05 * sin(t * 7 + i), y + .02, Z + .05 * cos(t * 6 + i), .085 - .055 * t]; }; const e = p(1); return cord([p(.12), p(.4), p(.7), e, [e[0] + .08, e[1] + .09, e[2] + .03, .02]], .03); });
  head(join(.07, egg(ox, oy + .06, oz, .25, .24, .23), ...arms), [-1.25, .5, -.65, .55, 1.5, 1.15], .023, oc, { key: 'chapeau', paint: (x, y, z) => { const n = noise(x * 9, y * 9, z * 9); return n > .3 && y > oy ? [1.1, .6, .75] : [1, 1, 1]; } }); head(twin(ball(.085, 0, 0, .052)), [-.16, -.07, -.07, .16, .07, .07], .013, clay('#FFFFFF', { rough: .12, spec: 1.6 }), { pos: [ox + .02, oy + .1, oz + .205], key: 'chapeau', paint: (x, y, z) => z > .032 ? [.03, .03, .05] : [1, 1, 1] });
};

/* ================= ANGÈLE GARDIENNE : la plus belle lucarne du paradis ================= */
held('ballon', () => {
  const P = []; { const g = (1 + sq(5)) / 2; for (const a of [-1, 1]) for (const b of [-g, g]) { P.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize()); } } const c = [GX, GY, .37], v = V(0, 0, 0);
  return [{ f: rod(GX, GY, -.16, GX, GY, .24, .05, .062), box: [-.2, -.35, -.25, .05, -.05, .35], h: .018, mat: M.metal('#E8B93A', .3) }, { f: ball(...c, .165), box: [-.28, -.4, .17, .13, 0, .57], h: .0115, mat: clay('#FFFFFF', { rough: .32, spec: 1.2 }), paint: (x, y, z) => { v.set(x - c[0], y - c[1], z - c[2]).normalize(); let m = -1, n = -1; for (const p of P) { const d = v.dot(p); if (d > m) { n = m; m = d; } else if (d > n) n = d; } return m > .93 || (m - n < .02 && m < .93) ? [.03, .03, .04] : [1, 1, 1]; } }];
});
const plume = (add, white, tip, k = 1) => {   // une aile : grandes plumes en éventail, puis le duvet du haut
  const A = t => [mix(.2, 1.08, t), 1.24 + .52 * sin(t * 1.9), -.5 - .1 * t], long = Array.from({ length: 8 }, (_, i) => { const t = i / 7, a = mix(.55, -1.35, t), o = A(1 - t * .82); return leaf(o, [cos(a), sin(a), -.06], [0, 0, 1], mix(.86, .5, t) * k, .125, { e: .026, peak: .62, vein: .25, curl: .04 }); }), mid = Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = mix(.35, -1.25, t), o = A(1 - t * .85); o[2] += .05; return leaf(o, [cos(a), sin(a), 0], [0, 0, 1], mix(.5, .32, t) * k, .11, { e: .026, peak: .6, vein: .2 }); });
  add('body', join(.008, ...long), boxOf(long, .16), .0235, white, { mirror: true, key: 'aile', paint: (x, y, z) => { let b = 0; long.forEach(l => { const [t, s] = l.at(x, y, z); if (t > 0 && t < 1.02 && abs(s) < 1.1) b = max(b, t); }); return col('#FFFFFF', tip, step(.55, 1, b)); } });
  add('body', join(.03, ...mid, bump(cord([0, .25, .5, .75, 1].map(t => [...A(t), .12 - .03 * t]), .05), fuzz(.03, 12))), boxOf(mid, .2), .0235, white, { mirror: true, key: 'aile' });
};
const flap = (speed, amp, base = 0) => (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'aile') L.push(m); }); R.tick.push(t => L.forEach(m => { m.rotation.y = (m.scale.x < 0 ? -1 : 1) * (base + amp * sin(t * speed)); })); };
COSTUMES.angele = ({ body, trunk, add, drop, w }) => {
  plume(add, clay('#FFFFFF', { rough: .7, sheen: .8, sss: .3 }), '#BFD9FF');
  // maillot : numéro 1, empiècements
  body(patch(trunk, .036, .01, (x, y) => min(tilt2(box2(.045, .2, .01), .02, 1.06, 0)(x, y), tilt2(box2(.05, .036, .01), -.045, 1.2, .7)(x, y), tilt2(box2(.12, .034, .01), .02, .86, 0)(x, y)), .006), [-.2, .75, .15, .24, 1.36, .75], .012, clay('#1A1A24', { rough: .7 }));
  // gros gants de gardienne
  ['L', 'R'].forEach(s => add('fore' + s, join(.03, brick(.075, -.44, .0, .06, .12, .15, .05), ring(0, -.26, 0, .165, .055, 1, 1, 1.5)), [-.3, -.66, -.3, .3, -.12, .3], .022, clay('#1A1A24', { rough: .6 }), { paint: (x, y) => y < -.34 ? [1, 1, 1] : [70, 58, 4] }));
};
AFTER.angele = flap(2.2, .13, .04);

/* ================= AYA NAKAMOURAÏ : l'honneur, et du flow ================= */
COSTUMES.aya = ({ S, body, head, add, trunk, free, cut }) => {
  const lac = clay('#D81F6A', { kind: 'lamel', alt: '#FFC93A', mot: [7.2, 2.6], rough: .24, spec: 1.5 }), gold = M.metal('#F2BC3A', .2), dk = gloss('#8E1048', { sss: 0 });
  // plaques de jupe et d'épaule
  const pl = (a, R, y0, y1) => { const s = sin(a), c = cos(a); return (x, y, z) => { const u = x * c - z * s, v = x * s + z * c, t = clamp((y1 - y) / (y1 - y0)), D = R + .24 * t; return smax(smax(abs(v - D + u * u * .5) - .028, abs(u) - .2 - .06 * t, .03), max(y0 - y, y - y1), .03); }; }; const P = [0, 1.05, -1.05, 2.1, -2.1, PI].map(a => pl(a, .43, .36, .86));
  body(join(.0, ...P), [-1, .28, -.95, 1, .95, .95], .024, lac); body(join(0, ...P.map(p => meet(.01, puff(p, .012), (x, y) => y - .43))), [-1, .28, -.95, 1, .5, .95], .02, gold);
  ['L', 'R'].forEach(s => { const q = (x, y, z) => smax(abs(egg(-.12, -.02, 0, .42, .62, .4)(x, y, z)) - .03, max(-.42 - y, y - .2, abs(z) - .27 + .1 * y, .02 - x), .03); add('up' + s, q, [-.1, -.55, -.42, .5, .34, .42], .024, lac); add('up' + s, meet(.01, puff(q, .013), (x, y) => min(abs(y + .4) - .035, abs(y - .19) - .03)), [-.1, -.55, -.42, .5, .34, .42], .02, gold); });
  body(join(.02, ...[-1, 1].map(s => leaf([.03 * s, .92, .42], [s, -.5, .3], [0, .2, 1], .32, .1, { e: .03 })), ball(0, .93, .45, .07)), [-.4, .65, .3, .4, 1.05, .75], .017, gold);
  // sabre au côté
  body(rod(.42, .86, .42, 1.12, .52, -.72, .055, .05), [.25, .4, -.85, 1.25, 1, .55], .02, dk); body(join(.01, rod(.42, .86, .42, .24, .95, .72, .045), lathe([0, 0, 0], [[.0, 0], [.0, .01]], { k: .001 })), [.1, .75, .3, .55, 1.05, .85], .015, clay('#F6F2EA', { rough: .7 }), { paint: (x, y, z) => ((z * 14) % 1 + 1) % 1 < .5 ? [.1, .06, .1] : [1, 1, 1] }); body(spin(egg(.41, .865, .435, .12, .12, .025), .45, -.62, 0, [.41, .865, .435]), [.22, .68, .25, .62, 1.05, .62], .014, gold);
  if (!free('head')) return; cut(.44);   // casque : bombe côtelée, visière, couvre-nuque, croissant d'or
  head(bump(meet(.04, puff(S, .125), (x, y, z) => .38 + .02 * z - y), (x, y, z) => .018 * (abs(sin(atan2(x, z + .02) * 7)) ** .5)), [-1.25, .25, -1, 1.25, .95, 1], .028, clay('#D81F6A', { rough: .2, spec: 1.6 }), { key: 'chapeau' });
  head((x, y, z) => { const r = sq((x / 1.05) ** 2 + (z / .8) ** 2), a = atan2(x, z), t = clamp((.42 - y) / .5); return smax(abs((r - 1.04 - .22 * t - .035 * (((y * 7.2) % 1 + 1) % 1)) * .78) - .022, max(-.06 - y, y - .43, (1.0 - abs(a)) * .9), .02); }, [-1.5, -.15, -1.2, 1.5, .52, .75], .025, lac, { key: 'chapeau' });
  head(join(.02, meet(.02, puff(S, .15), (x, y, z) => abs(y - .4) - .035), (x, y, z) => { const r = sq((x / .98) ** 2 + (z / .98) ** 2); return smax(abs(y - .42 + (z - .7) * .35) - .018, max(r - 1, .62 - z) * .9, .02); }), [-1.25, .2, -1, 1.25, .56, 1.2], .022, gold, { key: 'chapeau' });
  const fz = frontZ(S, 0, .5) + .17; head(join(.012, twin(cord([[0, .56, fz, .06], [.3, .6, fz - .01, .07], [.6, .82, fz - .06, .058], [.74, 1.12, fz - .1, .04], [.72, 1.36, fz - .12, .012]], .03)), egg(0, .56, fz + .03, .13, .13, .05)), [-.95, .35, fz - .25, .95, 1.45, fz + .15], .0195, gold, { key: 'chapeau' }); head(egg(0, .56, fz + .075, .06, .06, .03), [-.09, .46, fz, .09, .66, fz + .14], .012, gloss('#22C6DC'), { key: 'chapeau' });
};

/* ================= WOLFGANG AMADEUS MOZZARELLA : opéra filant ================= */
held('gressin', () => [{ f: bump(cord([[GX, GY, -.12, .032], [GX + .005, GY + .006, .2, .034], [GX, GY, .5, .031], [GX + .006, GY - .004, .78, .027]], .02), (x, y, z) => .006 * noise(x * 30, y * 30, z * 24)), box: [-.16, -.29, -.2, .02, -.11, .86], h: .0125, mat: clay('#E2A24C', { rough: .7, grain: [30, .16, .08] }) }, { f: join(0, ...Array.from({ length: 16 }, (_, i) => { const a = i * 2.4, z = .16 + i * .037; return egg(GX + cos(a) * .034, GY + sin(a) * .034, z, .009, .009, .016); })), box: [-.14, -.27, .1, 0, -.13, .8], h: .0075, mat: clay('#FFF1D0', { rough: .5 }) }], 'baton');
COSTUMES.mozart = ({ S, head, drop, free, body, trunk }) => {
  if (!free('head')) return; drop(p => p.key === 'cheveux');
  const cheese = clay('#FFFCF3', { rough: .16, spec: 1.8, sss: .7, sheen: .3 }), top = [[-.62, .56, .28, .27], [-.2, .68, .38, .3], [.26, .68, .38, .3], [.66, .55, .26, .27], [-.42, .94, .1, .3], [.06, 1.04, .14, .32], [.5, .92, .06, .29], [-.7, .56, -.24, .3], [0, .72, -.3, .42], [.7, .56, -.24, .3], [0, .2, -.62, .4], [-.5, .1, -.55, .34], [.5, .1, -.55, .34]], side = [[1.06, .26, .0, .19], [1.1, -.06, .02, .19], [1.06, -.38, .04, .18]];
  head(join(.035, ...top.map(b => ball(...b)), meet(.04, puff(S, .06), (x, y, z) => mix(.38, -.2, step(.3, -.2, z)) - y)), [-1.2, -.4, -1.15, 1.2, 1.45, .85], .03, cheese, { key: 'chapeau' });
  head(twin(join(.03, ...side.map(b => ball(...b)), rod(1.06, -.5, .06, 1.07, -.78, .1, .05, .03), ball(1.07, -.82, .1, .055))), [-1.4, -.95, -.35, 1.4, .55, .35], .024, cheese, { key: 'chapeau' });
  head(join(.05, rod(-.36, .42, .62, -.37, .2, .7, .05, .034), ball(-.37, .17, .7, .05), rod(.5, .4, .58, .51, .27, .64, .045, .03), ball(.51, .25, .64, .042)), [-.5, .05, .4, .65, .55, .82], .016, cheese, { key: 'chapeau' });
  // tomate et basilic
  const tom = [[-.44, .7, .52, .3, -.35], [.5, .72, .5, .34, .3], [.03, .92, .5, .2, .0]].map(([x, y, z, rx, rz]) => { const f = spin(lathe([x, y, z], [[.19, -.028], [.19, .028]], { k: .012, ax: 'z' }), -.35, rz, 0, [x, y, z]); f.c = [x, y, z]; return f; });
  head(join(0, ...tom), [-.75, .42, .25, .8, 1.2, .8], .0145, gloss(WHITE, { rough: .16, spec: 1.7 }), { key: 'chapeau', paint: (x, y, z) => { let k = 0; tom.forEach(({ c }) => { const r = sq((x - c[0]) ** 2 + (y - c[1]) ** 2), a = atan2(x - c[0], y - c[1]); const u = abs(((a / (PI * 2 / 5)) % 1 + 1) % 1 - .5); if (r > .05 && r < .15 && u < .32) k = u < .07 || r < .075 ? 2 : 1; }); return rgb(k === 1 ? '#FF6A3C' : k === 2 ? '#FFD98A' : '#E0201A'); } });
  const bas = [[-.16, .8, .56, -.8, .5, .7], [.24, .84, .56, .75, .6, .6], [-.6, .84, .4, -.7, 1, .4], [.05, 1.2, .3, .2, 1, .8], [.12, 1.2, .3, -.7, .8, .6]].map(([x, y, z, a, b, c]) => leaf([x, y, z], [a, b, c], [0, .5, 1], .3, .11, { e: .018, curl: -.12, vein: .8 })); head(join(.006, ...bas), boxOf(bas, .16), .0165, gloss('#2F8F35', { rough: .35 }), { key: 'chapeau' });
};

/* ================= JIMI HENDRIXE : la guitare qui cogne ================= */
COSTUMES.rockstar = ({ S, face, head, body, trunk, repaint }) => {
  repaint(face_, (x, y, z) => { const k = z > .2 ? step(1.1, .6, sq(((x - EX) / .2) ** 2 + ((y - EY + .02) / .21) ** 2)) * .8 : 0; return [mix(1, .62, k), mix(1, .4, k), mix(1, 1.15, k)]; }); plaster(head, face, 0, .02, 0, .4, .16, .046, .014); plaster(head, face, -.5, -.2, -.6, .3, .15, .05, .012);
  // gants de boxe pendus au cou
  const red = gloss('#E0202E', { rough: .22, sss: 0 }), z0 = frontZ(trunk, .4, 1.2) + .24, g = s => join(.05, egg(.43 * s, 1.17, z0, .19, .21, .16), egg(.29 * s, 1.24, z0 + .06, .075, .12, .08), rod(.44 * s, 1.36, z0 - .02, .43 * s, 1.44, z0 - .04, .13, .125));
  body(join(0, g(1), g(-1)), [-.72, .9, .2, .72, 1.62, 1.1], .021, red); body(join(0, ...[-1, 1].map(s => ring(.43 * s, 1.44, z0 - .04, .125, .035, 1, 1, 1.3))), [-.65, 1.36, .3, .65, 1.54, .95], .015, clay('#FFF6E4', { rough: .7 }));
  body(twin(cord([[.43, 1.5, z0 - .05, .02], [.4, 1.62, .3, .02], [.36, 1.66, 0, .02]], .01)), [-.55, 1.4, -.1, .55, 1.72, .9], .013, clay('#FFF6E4', { rough: .8 }));
};

/* ================= PAUL MCCAROTTE : la carotte du quatuor ================= */
COSTUMES.beatle = ({ head, drop, free }) => {
  drop(p => p.key === 'ourlet'); if (!free('head')) return;
  const F = [], stem = [[-.42, .1, .56], [-.16, -.12, .84], [.14, .1, .92], [.42, -.06, .62], [0, .3, .56], [-.3, -.35, .6], [.3, -.36, .66]];   // des fanes sur la coupe au bol
  stem.forEach(([x, z, h], i) => { const lean = x * .9, p = t => [x * .55 + lean * t * .55, .62 + h * t, -.04 + z * (.6 + t * .55), .055 - .036 * t]; F.push(cord([0, .35, .7, 1].map(p), .02)); for (let k = 1; k < 7; k++) { const t = .2 + k * .125, a = p(t), l = .23 * (1 - t * .5), q = i * 1.3 + k * 2.1; [0, PI].forEach(o => F.push(rod(a[0], a[1], a[2], a[0] + cos(q + o) * l, a[1] + l * .75, a[2] + sin(q + o) * l * .8, .036, .024))); } });
  head(join(.018, ...F), [-1.1, .5, -.9, 1.1, 1.75, .8], .024, clay('#5DBB3C', { rough: .6, sheen: .4, sss: .3 }), { key: 'chapeau', paint: (x, y) => col('#FFFFFF', '#E6FF8A', (y - 1) * 1.2) });
};

/* ================= ELVIS FRAISLEY : la fraise du rock ================= */
COSTUMES.elvis = ({ head, body, drop, free }) => {
  drop(p => p.key === 'ourlet'); const G1 = clay('#3FA63A', { rough: .55, sheen: .35, sss: .35 }), L = Array.from({ length: 9 }, (_, i) => { const a = i / 9 * PI * 2 + .35, s = sin(a), c = cos(a); return leaf([s * .33, 1.5, c * .3], [s, .06, c], [0, 1, 0], .6 + (i % 2) * .08, .18, { e: .026, curl: -.42, vein: .9 }); });
  body(join(.02, ...L, ring(0, 1.51, 0, .34, .05, 1.05, .9)), [-1.1, .95, -1.05, 1.1, 1.75, 1.1], .025, G1, { paint: (x, y, z) => col('#FFFFFF', '#CFEE8C', step(.5, .95, sq(x * x + z * z)) * .8) });
  if (free('head')) head(join(.02, cord([[.16, 1.0, .4, .05], [.2, 1.14, .38, .04], [.3, 1.22, .36, .045]], .02), ...[0, 1, 2, 3, 4].map(i => { const a = i / 5 * PI * 2; return leaf([.16, 1.0, .4], [sin(a), .12, cos(a)], [0, 1, 0], .3, .085, { e: .022, curl: -.25 }); })), [-.25, .8, 0, .6, 1.34, .82], .017, G1, { key: 'chapeau' });
};

/* ================= ELTON JAUNE D’ŒUF : le brunch du siècle ================= */
COSTUMES.elton = ({ head, body, S, trunk, moods, free, cut }) => {
  if (free('eyes')) {
    const ly = EY - .005, lx = .31, gz = max(frontZ(S, lx, ly), frontZ(S, lx - .1, ly)) + .05, Zw = x => gz - abs(x - Math.sign(x) * lx) * (abs(x) > lx ? .24 : .05);
    const white = s => (x, y, z) => { const dx = x - lx * s, dy = y - ly, a = atan2(dy, dx) + s, r = sq(dx * dx + dy * dy), R = .262 * (1 + .075 * sin(a * 3 + 1) + .05 * sin(a * 5 + s)); return smax((r - R) * .85, abs(z - gz + abs(dx) * (dx * s > 0 ? .24 : .05)) - .03 * (1 - .25 * (r / R) ** 2), .035); };
    head(join(.05, white(-1), white(1), cord([[-.12, ly + .05, gz + .02, .034], [0, ly + .075, gz + .035, .036], [.12, ly + .05, gz + .02, .034]], .02)), [-.72, ly - .38, gz - .2, .72, ly + .38, gz + .12], .0155, clay('#FFFEF8', { rough: .24, spec: 1.4, sss: .3 }), { paint: (x, y) => { const r = sq((abs(x) - lx) ** 2 + (y - ly) ** 2), k = step(.235, .27, r) * .55; return [1, 1 - k * .3, 1 - k * .62]; } });
    head(twin(cord([[lx + .2, ly + .04, gz - .05, .018], ...[.85, 1.1, 1.35, 1.6].map(p => [...around(S, ly + .04, p, .024), .018])], .01)), [-1.2, ly - .1, -.2, 1.2, ly + .2, gz + .1], .015, clay('#FFFDF6', { rough: .35 }));
    const yk = egg(lx, ly, gz + .018, .142, .142, .1); head(twin(yk), [-.5, ly - .18, gz - .05, .5, ly + .18, gz + .15], .0145, clay('#FFB412', { rough: .08, spec: 2.2, sss: .5 }));
    moods.forEach(m => { const P = (f, b, h, mat) => head(f, b, h, mat, { mood: m }), ink = gloss('#1A0E08', { sss: 0, rough: .08 }), zz = (x, y) => frontZ(yk, x, y), B1 = [-.5, ly - .18, gz, .5, ly + .18, gz + .2];   // des jaunes qui vous regardent
      if (m === 'grin') P(twin(cord([-1, -.5, 0, .5, 1].map(t => { const x = lx + t * .07, y = ly - .025 + (1 - t * t) * .055; return [x, y, zz(x, y) + .004, .017]; }), .01)), B1, .0105, ink);
      else { const dy = m === 'sad' ? -.03 : 0, k = m === 'wow' ? 1.25 : 1; P(twin(meet(.006, egg(lx, ly + dy, gz + .1, .058 * k, .07 * k, .05), (x, y, z) => yk(abs(x), y, z) - .012)), B1, .0105, ink); P(twin(egg(lx - .02, ly + dy + .03, zz(lx - .02, ly + dy + .03) + .014, .019, .021, .009)), B1, .0075, clay('#FFFFFF', { glow: 1.4, rough: .3 })); } });
  }
  if (free('head')) {   // coquille en couvre-chef
    cut(.5); const E = egg(0, .52, -.03, .96, .66, .78), edge = (x, z) => { const a = atan2(x, z); return .44 + .15 * (abs(((a * 2.07) % 1 + 1) % 1 - .5) * 2) - .06 * abs(a) / PI; };
    head(meet(.01, shell(E, 0, .028), (x, y, z) => edge(x, z) - y), [-1.1, .28, -.95, 1.1, 1.28, .9], .023, clay('#FFEBD2', { rough: .5, sss: .3 }), { key: 'chapeau', paint: (x, y, z) => { const k = step(.5, .62, noise(x * 15, y * 15, z * 15)) * .3; return [1 - k * .4, 1 - k * .65, 1 - k * .9]; } });
  }
  if (!free('neck')) return;   // écharpe de bacon
  const lard = t => { const s = sin(t * 9.4) * .5 + .5; return rgb(s > .62 ? '#FFE3D2' : '#D23A30'); }, fold = a => .035 * sin(a * 10), z0 = frontZ(trunk, .3, 1.1) + .1;
  body(join(.02, (x, y, z) => { const a = atan2(x / 1.08, z / .9), r = sq((x / 1.08) ** 2 + (z / .9) ** 2); return smax(abs(r - .43 - fold(a)) - .026, abs(y - 1.53 - .03 * sin(a * 10 + 1.6)) - .13, .02); },
    twin((x, y, z) => smax(abs(z - z0 + (y > 1.3 ? (y - 1.3) * .5 : 0) - .045 * sin(y * 17)) - .026, max(abs(x - .31 - .03 * sin(y * 9)) - .13, abs(y - 1.06) - .44), .02))), [-.75, .55, -.65, .75, 1.78, .95], .022, clay(WHITE, { rough: .4, spec: 1.2, sss: .4 }), { paint: (x, y, z) => z > z0 - .12 && y < 1.45 ? lard((abs(x) - .31) / .13 * .5) : lard((y - 1.53) / .13 * .5) });
};

/* ================= QUEEN BEE : l'abeille ================= */
held('dipper', () => [
  { f: join(.02, rod(GX, GY, -.2, GX, GY, .24, .032, .038), ball(GX, GY, -.22, .055)), box: [-.2, -.35, -.35, .05, -.05, .3], h: .016, mat: M.suede('#B9793A') },
  { f: join(.012, ...[.25, .32, .39, .46, .53].map((z, i) => egg(GX, GY, z, [.1, .15, .165, .15, .1][i], [.1, .15, .165, .15, .1][i], .027)), rod(GX, GY, .22, GX, GY, .52, .06)), box: [-.28, -.4, .16, .13, 0, .6], h: .0145, mat: M.suede('#D08F45') },
  { f: join(.05, egg(GX, GY + .02, .44, .17, .15, .06), rod(GX - .1, GY - .1, .44, GX - .1, GY - .3, .4, .04, .024), ball(GX - .1, GY - .32, .4, .04), rod(GX + .08, GY - .11, .43, GX + .08, GY - .2, .42, .035, .026)), box: [-.33, -.62, .28, .16, .02, .56], h: .0145, mat: clay('#FFC01E', { rough: .04, spec: 2.6, sss: .7, glow: .1 }) },
]);
COSTUMES.queenb = ({ trunk, body, head, drop, free }) => {
  drop(garment); const fur = clay('#FBBB1C', { kind: 'bee', alt: '#1D1512', mot: [15.5, .3], rough: 1, sheen: 1, sheenColor: '#FFE9A8' });
  body(bump(join(.12, meet(.05, puff(trunk, .035), hem(.8, 1.52)), egg(0, .74, -.02, .64, .39, .56)), fuzz(.012, 26)), [-.95, .2, -.85, .95, 1.7, .9], .026, fur, { key: 'haut' });
  body(bump(meet(.05, ring(0, 1.47, 0, .36, .13, 1.08, .92), (x, y) => 1.3 - y), fuzz(.06, 8)), [-.75, 1.2, -.7, .75, 1.75, .75], .026, wool('#FFF0BE'));
  body(rod(0, .62, -.5, 0, .4, -.92, .1, .008), [-.2, .3, -1, .2, .8, -.4], .02, clay('#1A1416', { rough: .16, spec: 1.6 }));   // dard
  // ailes : deux paires, translucides, nervurées, le bord doré
  [[[.18, 1.34, -.5], [1, .36, -.1], 1.66, .46, .64], [[.18, 1.2, -.52], [1, -.36, -.08], 1.3, .34, .62]].forEach(([o, u, L, W, peak]) => { const f = leaf(o, u, [0, 0, 1], L, W, { e: .03, peak, vein: 0, curl: -.04 });
    body(f, bx(.5, o, f.end), .026, glass('#D6F2FF', .46), { mirror: true, key: 'aile', paint: (x, y, z) => { const [a, s] = f.at(x, y, z), w = max(f.wide(a), .05), v = min(abs(s), abs(s - .42 * a), abs(s + .42 * a), abs(((a * 5.5 + abs(s) * .8) % 1) - .5) * .5 + .02), k = max(step(.045, .015, v) * .7, step(.8, .95, abs(s) / w), step(.94, .99, a)); return [mix(1, .98, k), mix(1, .5, k), mix(1, .06, k)]; } }); });
  head(twin(join(.02, cord([[.3, .55, .2, .032], [.4, .9, .3, .027], [.6, 1.12, .44, .025]], .02), ball(.62, 1.16, .46, .082))), [-.78, .45, 0, .78, 1.3, .62], .017, clay('#1D1512', { rough: .3, spec: 1.3 }), { key: 'antennes' });
  if (!free('head')) return;   // chignon en ruche, porte d'entrée, miel qui coule
  const hv = [[.62, .84, .66, .14], [.78, .7, .57, .13], [.93, .54, .45, .12], [1.06, .34, .3, .1]], hz = -.1, hive = join(.02, ...hv.map(([y, a, c, b]) => egg(0, y, hz, a, b, c)));
  head(bump(hive, (x, y, z) => .006 * sin(atan2(x, z - hz) * 26 + y * 30)), [-.95, .45, -.9, .95, 1.22, .7], .024, clay('#E9A733', { rough: .5, spec: 1.2, sheen: .6 }), { key: 'chapeau' });
  head(meet(.02, puff(hive, .02), egg(0, .79, .5, .13, .1, .3)), [-.2, .65, .2, .2, .93, .75], .0135, clay('#3A1D0C', { rough: .8 }), { key: 'chapeau' });
  const hz1 = (x, y) => frontZ(hive, x, y), drip = (x, y0, y1, r) => join(.02, cord([0, .33, .66, 1].map(t => { const y = mix(y0, y1, t); return [x, y, hz1(x, y) + .005, r * (1 - .25 * t)]; }), .03), ball(x, y1 - .01, hz1(x, y1) + .015, r * 1.05)); head(join(.05, meet(.03, puff(hive, .022), (x, y, z) => 1.03 - y), drip(-.22, 1.03, .8, .05), drip(.26, 1.02, .7, .055), drip(.08, 1.06, .95, .04)), [-.5, .55, -.5, .5, 1.24, .75], .0165, clay('#F9A90F', { rough: .05, spec: 2.4, sss: .6 }), { key: 'chapeau' });
  const cy = 1.13, R = .25, crown = (x, y, z) => { const a = atan2(x, z - hz), r = sq(x * x + (z - hz) ** 2); return smax(abs(r - R - (y - cy) * .18) - .02, max(cy - y, y - cy - .12 - .13 * abs(cos(a * 2.5)) ** 1.5), .014); }; head(join(.01, crown, ring(0, cy, hz, R, .032), ...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * PI * 2; return ball(sin(a) * (R + .045), cy + .27, hz + cos(a) * (R + .045), .034); })), [-.4, 1.02, -.5, .4, 1.48, .3], .0155, M.metal('#F7C22E', .18), { key: 'chapeau' });
};
AFTER.queenb = (g, R) => { const L = []; g.traverse(m => { if (m.userData.key === 'aile') L.push(m); }); R.tick.push(t => L.forEach((m, i) => { m.rotation.y = (m.scale.x < 0 ? -1 : 1) * (.05 + .14 * sin(t * 34 + i)) * (.35 + .65 * abs(sin(t * .7))); })); };

/* ================= DAFT PONCHO : un robot en vacances ================= */
held('maraca', () => [{ f: rod(GX, GY, -.2, GX, GY, .24, .034, .04), box: [-.18, -.3, -.28, .04, -.1, .3], h: .015, mat: M.suede('#B9793A') }, { f: egg(GX, GY, .4, .17, .17, .2), box: [-.28, -.4, .16, .13, 0, .64], h: .0165, mat: clay(WHITE, { rough: .25, spec: 1.5 }), paint: (x, y, z) => { const a = atan2(x - GX, y - GY), k = z + .03 * (abs(((a * 1.6) % 1 + 1) % 1 - .5) * 2); return rgb(k < .29 ? '#E2342F' : k < .35 ? '#FFC21E' : k < .43 ? '#1E9E8A' : k < .49 ? '#FFC21E' : '#E2342F'); } }]);
COSTUMES.daftponk = ({ S, body, head, add, drop, free }) => {
  const wv = clay('#C81E4E', { kind: 'serape', mot: [8.4, .55], rough: .95, sheen: .6 });
  // poncho : le tissu tombe des épaules, plus long devant et derrière ; les manches larges suivent les bras
  const P = (x, y, z) => { const a = atan2(x, z), r = sq(x * x + (z * 1.12) ** 2), t = clamp((1.56 - y) / .95), R = .36 + .5 * pow(t, .62) + .022 * sin(a * 9) * t, low = .84 - .3 * pow(abs(cos(a)), 1.5); return smax(abs(r - R) * .8 - .026, max(low - y, y - 1.56), .025); };
  body(P, [-1.05, .4, -.95, 1.05, 1.7, .95], .027, wv, { key: 'haut' });
  const fr = []; for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2, low = .84 - .3 * pow(abs(cos(a)), 1.5), t = clamp((1.56 - low) / .95), R = .36 + .5 * pow(t, .62) + .022 * sin(a * 9) * t, x = sin(a) * R, z = cos(a) * R / 1.12; fr.push(rod(x, low + .02, z, x * 1.03, low - .1, z * 1.03, .017, .012)); } body(join(0, ...fr), [-1.05, .35, -.95, 1.05, .95, .95], .0145, wool('#FFF3DC'));
  ['L', 'R'].forEach(s => add('up' + s, (x, y, z) => { const t = clamp(-y / .5), r = sq((x * .95) ** 2 + z * z), R = .24 + .075 * t; return smax(abs(r - R) - .024, max(-.46 + .02 * sin(atan2(x, z) * 8) - y, y - .16), .024); }, [-.48, -.62, -.48, .48, .3, .48], .025, wv));
  if (!free('head')) return;   // sombrero à diodes par-dessus le casque
  const straw = clay('#EBC062', { rough: .85, sheen: .4, grain: [40, .12, .12] }), brim = (x, y, z) => { const r = sq(x * x + (z * 1.14) ** 2), Y = .66 + .3 * pow(max(0, (r - .85) / .75), 2.2); return smax(abs(y - Y) - .035, (r - 1.52) * .85, .035); };
  head(join(.08, brim, lathe([0, 0, 0], [[.62, .62], [.5, .95], [.34, 1.2], [.2, 1.26]], { k: .05, sz: .88 })), [-1.7, .5, -1.45, 1.7, 1.42, 1.45], .034, straw, { key: 'chapeau', paint: (x, y, z) => { const r = sq(x * x + (z * 1.14) ** 2), k = abs(((r * 13) % 1 + 1) % 1 - .5) > .4 ? .82 : 1; return r > 1.4 ? [.8 * k, .1, .2] : [k, k, k]; } });
  head(meet(.012, puff(lathe([0, 0, 0], [[.62, .62], [.5, .95], [.34, 1.2], [.2, 1.26]], { k: .05, sz: .88 }), .016), (x, y) => abs(y - .82) - .065), [-.85, .7, -.75, .85, .95, .75], .02, clay('#1A181F', { rough: .3 }), { key: 'chapeau' }); head(join(0, ...Array.from({ length: 16 }, (_, i) => { const a = i / 16 * PI * 2; return ball(sin(a) * .615, .82, cos(a) * .542, .034); })), [-.7, .75, -.65, .7, .9, .65], .0125, clay('#2FE6FF', { kind: 'neon', rough: .3 }), { key: 'chapeau', noAo: true, paint: x => sin(x * 12) > 0 ? [1, 1, 1] : [7, .12, .5] });
};
window.PompeCostumes = { leaf, lathe, held, plume, flap, plaster, icing, col, rgb, bx, boxOf, fuzz, wool, glass, gloss, box2, tilt2 };
})();
