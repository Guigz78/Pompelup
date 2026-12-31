/* ============================================
   Pompelup — les personnages
   Grosses têtes carrées, petits yeux posés haut, avant-bras épais et grosses mains, habits simples et mats :
   tout est sculpté avec sculpt.js. Le sol est à y = 0 ; la tête est décrite autour de son centre (y = HY).
   ============================================ */
(() => {
'use strict';
const K = window.PompeSculpt; if (!K) return;
const { T, smin, smax, ball, egg, brick, block, rod, ring, cord, join, carve, meet, twin, puff, shell, bump, move, spin, noise, sculpt, clamp, mix, step, clay, KINDS, lin } = K;
const abs = Math.abs, sin = Math.sin, cos = Math.cos, sq = Math.sqrt, max = Math.max, min = Math.min, PI = Math.PI, atan2 = Math.atan2;
const HY = 2.13, HW = .92, HH = .64, HD = .66, LEG = .22;   // LEG : longueur de jambes ajoutée sous le bassin (y = .58)
const tone = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const dark = (c, t) => tone(c, '#000000', t), pale = (c, t) => tone(c, '#FFFFFF', t);

/* ---------- motifs de matière (ajoutés au shader d'argile) ---------- */
const U2 = o => ({ uAlt: { value: lin(o.alt || '#ffffff') }, uMot: { value: new T.Vector4(...(o.mot || [1, .5, 0, 0])) } }), PARS = 'uniform vec3 uAlt; uniform vec4 uMot;\n';
Object.assign(KINDS, {
  // rayures : mot = [fréquence, part, axe (0 : y, 1 : x), départ]
  stripe: { uniforms: U2, pars: PARS, detail: 'float st = fract((uMot.z > .5 ? vO.x : vO.y) * uMot.x + uMot.w), se = fwidth((uMot.z > .5 ? vO.x : vO.y) * uMot.x) + .02; alb = mix(alb, uAlt * vTint.rgb, smoothstep(0., se, st) * (1. - smoothstep(uMot.y, uMot.y + se, st)));' },
  // côtes de tricot : mot = [fréquence autour, force]
  knit: { uniforms: U2, pars: PARS, detail: 'float ka = atan(vO.x, vO.z) * uMot.x, kr = abs(sin(ka)); alb *= .8 + .2 * smoothstep(0., .75, kr); N = normalize(N + toView(vec3(cos(atan(vO.x, vO.z)), 0., -sin(atan(vO.x, vO.z)))) * cos(ka) * sign(sin(ka)) * uMot.y * .35);' },
  // maille : petites côtes verticales très fines
  wool: { uniforms: U2, pars: PARS, detail: 'vec2 wq = vec2(atan(vO.x, vO.z) * 34., vO.y * 46.); wq.y += abs(fract(wq.x) - .5) * 1.1; float wk = smoothstep(.0, .5, abs(fract(wq.x) - .5)) * .5 + smoothstep(.1, .5, abs(fract(wq.y) - .5)) * .5; alb *= .9 + .14 * wk;' },
  // petites fleurs : mot = [taille]
  bloom: { uniforms: U2, pars: PARS, detail: `vec2 bq = vec2(atan(vO.x, vO.z + .001) * .62, vO.y) * uMot.x, bi = floor(bq), bf = fract(bq) - .5 - (vec2(h3(vec3(bi, 1.)), h3(vec3(bi, 2.))) - .5) * .35; float ba = atan(bf.y, bf.x) + h3(vec3(bi, 5.)) * 6., br = length(bf), pet = smoothstep(.03, -.03, br - .3 * (.62 + .38 * abs(cos(ba * 2.5)))), hrt = smoothstep(.02, -.02, br - .085), keep = step(.22, h3(vec3(bi, 9.)));
    alb = mix(alb, mix(uAlt, vec3(.85, .2, .08), step(.6, h3(vec3(bi, 4.)))) , pet * keep); alb = mix(alb, vec3(.95, .55, .08), hrt * keep);` },
  // paillettes : petites écailles qui s'allument tour à tour
  sequin: { uniforms: U2, pars: PARS, detail: `vec2 sq2 = vec2(atan(vO.x, vO.z + .001) * 15., vO.y * 27.); sq2.x += mod(floor(sq2.y), 2.) * .5; vec2 si = floor(sq2), sf = fract(sq2) - .5; float r1 = h3(vec3(si, 1.)), r2 = h3(vec3(si, 7.)), sd = smoothstep(.54, .38, length(sf)); N = normalize(N + (vec3(r1, r2, .5) - .5) * .62 * sd); alb *= .5 + .62 * sd; rough = mix(.55, .2, sd);`,
    extra: 'float tw = pow(max(0., sin(uTime * (1.1 + r1 * 1.8) + r2 * 40. + dot(V, vec3(9., 7., 3.)) * 3.)), 12.); col += (alb * 1.6 + .5) * tw * sd * .55;' },
  // taches de rousseur : petits points nets, en miroir
  freckle: { pars: 'float fk(vec2 p, float x, float y, float r) { return smoothstep(r, r * .45, length(p - vec2(x, y))); }\n', detail: 'if (vO.z > .2) { vec2 p = vec2(abs(vO.x) + vO.x * .02, vO.y); float k = fk(p, .4, .03, .017) + fk(p, .49, -.035, .02) + fk(p, .58, .02, .016) + fk(p, .45, -.1, .015) + fk(p, .56, -.095, .019) + fk(p, .67, -.045, .017) + fk(p, .35, -.045, .014) + fk(p, .52, .06, .012); alb *= mix(vec3(1.), vec3(.74, .52, .42), clamp(k, 0., 1.) * .8); }' },
  // œil : mot = [écart, hauteur, demi-largeur, demi-hauteur] ; iris plus clair en bas, pupille, deux reflets du même côté
  eye: { uniforms: U2, pars: PARS, detail: `float es = sign(vO.x + .0001); vec2 eq = vec2((vO.x - es * uMot.x) / uMot.z, (vO.y - uMot.y) / uMot.w); float er = length(eq), ei = length(eq * vec2(1.04, 1.) + vec2(0., .1)); alb = mix(vec3(.012, .008, .012), uAlt, smoothstep(.86, .6, ei) * smoothstep(.55, -.75, eq.y)); alb = mix(alb, vec3(.006, .004, .008), smoothstep(.52, .42, length(eq * vec2(1.1, 1.) + vec2(0., .02)))); rough = .16;`,
    extra: 'float h1 = smoothstep(.31, .24, length((eq - vec2(-.3, .4)) * vec2(1., .86))), h2 = smoothstep(.16, .1, length(eq - vec2(.32, -.4))); col = mix(col, vec3(1.25), h1); col = mix(col, vec3(1.), h2 * .75);' },
  // tableau lumineux, néon
  neon: { extra: 'col = alb * (1.25 + .75 * pow(nv, 1.5)) + (alb + .25) * pow(nv, 6.) * .5;' },
  // verres teintés : mot.x = opacité du haut, plus clair en bas
  lens: { uniforms: U2, pars: PARS, detail: 'alb = mix(alb, uAlt, smoothstep(.12, -.16, vO.y));' },
});

/* ---------- petits outils ---------- */
// Avance vers la forme f depuis l'avant (z) ou depuis le côté (angle phi autour de l'axe y)
const frontZ = (f, x, y, z = 1.7) => { for (let i = 0; i < 90; i++) { const d = f(x, y, z); if (d < .0015) break; z -= max(d * .7, .002); } return z; };
const around = (f, y, phi, off = 0) => { const s = sin(phi), c = cos(phi); let r = 1.9; for (let i = 0; i < 90; i++) { const d = f(s * r, y, c * r); if (d < .0015) break; r -= max(d * .7, .002); } r += off; return [s * r, y, c * r]; };
const slope = (f, x, y, z) => { const e = .01, v = new T.Vector3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)); return v.normalize(); };
// Polygone vu de face : distance signée dans le plan (x, y)
const poly = pts => (x, y) => {
  let d = 1e9, s = 1; for (let i = 0, n = pts.length, j = n - 1; i < n; j = i++) {
    const ex = pts[j][0] - pts[i][0], ey = pts[j][1] - pts[i][1], wx = x - pts[i][0], wy = y - pts[i][1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey)), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by);
    const a = y >= pts[i][1], b = y < pts[j][1], c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s;
  } return s * sq(d);
};
// Pièce de tissu ou de cuir posée sur une forme (revers, poche, étiquette…) : e = épaisseur, o = décalage
const patch = (f, o, e, shape, k = .012, back) => (x, y, z) => smax(abs(f(x, y, z) - o) - e, (back ? z > 0 : z < 0) ? .3 : shape(x, y), k);
// Alvéoles arrondies (boucles de cheveux) : distance au grain le plus proche, 0 → 1
function cells(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let d = 9;
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const X = i + a, Y = j + b, Z = k + c, u = X + .5 + (K.hash(X, Y, Z) - .5) * .7 - x, v = Y + .5 + (K.hash(X + 57, Y, Z) - .5) * .7 - y, w = Z + .5 + (K.hash(X, Y + 91, Z) - .5) * .7 - z; d = min(d, u * u + v * v + w * w); }
  return min(1, sq(d));
}

/* ---------- matières courantes ---------- */
const M = {
  skin: (c, kind) => clay(c, { kind, sss: 1, rough: .6, spec: .8, sheen: .22, grain: [7, .022, .01] }),
  cloth: (c, o = {}) => clay(c, Object.assign({ rough: .92, sheen: .5, grain: [26, .035, .03] }, o)),
  leather: c => clay(c, { rough: .46, spec: 1.3, sheen: .15, grain: [17, .05, .05] }),
  suede: c => clay(c, { rough: .74, sheen: .55, grain: [15, .055, .035] }),
  plastic: (c, r = .38) => clay(c, { rough: r, spec: 1.1 }),
  metal: (c, r = .3) => clay(c, { rough: r, metal: 1 }),
  hair: (c, r = .6) => clay(c, { rough: r, spec: 1.1, sheen: .35, grain: [11, .05, .02] }),
  sequin: c => clay(c, { kind: 'sequin', rough: .4, metal: .55 }),
  satin: c => clay(c, { rough: .34, spec: 1.5, sheen: .5 }),
  neon: c => clay(c, { kind: 'neon', rough: .4 }),
  knit: c => clay(c, { kind: 'knit', mot: [22, 1], rough: .95, sheen: .6 }),
  wool: c => clay(c, { kind: 'wool', rough: .95, sheen: .65, grain: [30, .03, .03] }),
};
const finish = (c, f) => f === 'leather' ? M.leather(c) : f === 'sequin' ? M.sequin(c) : f === 'metal' ? M.metal(c, .34) : f === 'satin' ? M.satin(c) : f === 'wool' ? M.wool(c) : f === 'suede' ? M.suede(c) : M.cloth(c);

/* ---------- la tête ---------- */
function skullOf(sk) {
  const p = sk.head || {}, a = HW * (p.w || 1), b = HH * (p.h || 1), c = HD * (p.d || 1), jaw = p.jaw ?? -.02, top = p.top ?? .04, base = block(0, 0, 0, a, b, c, p.n || 5, p.m || 4);
  const f = (x, y, z) => { const t = y / b, k = 1 + jaw * step(.55, -.5, t) - top * step(.2, 1, t); return base(x / k, y, z / (1 + .04 * step(.4, -.6, t))); };
  return Object.assign(f, { a, b, c });
}
function headParts(sk, S, out, o) {
  const { a, c } = S, n = sk.nose || {}, nr = n.r || 1, ny = -.035, nz = frontZ(S, 0, ny), er = sk.ear || 1, E = a + .02, noEar = o.noEar;
  const nose = n.long ? join(.05, egg(0, ny - .03, nz + .03, .1 * nr, .1 * nr, .12 * nr), rod(0, ny + .13, nz - .03, 0, ny, nz + .04, .035, .06 * nr)) : egg(0, ny, nz + .02, .102 * nr * (n.w || 1), .082 * nr, .098 * nr);
  const ck = sk.cheeks ?? 1, cheek = twin(egg(.5, -.17, c - .2, .25, .17, .215 * ck)), chin = egg(0, -.47, c - .19, .27, .12, .17);
  const ears = twin(carve(.04, egg(E, -.05, -.05, .11 * er, .17 * er, .125 * er), egg(E + .085 * er, -.05, .015, .068 * er, .105 * er, .068 * er)));
  const my = sk.mouthY ?? MY, lip = egg(0, my - .058, c - .004, .1, .034, .034), f0 = join(.09, join(.035, join(.16, S, cheek, chin), lip), nose), f = noEar ? f0 : join(.05, f0, ears);
  const blushK = sk.blush ?? .5, red = (x, y, z) => { const N = Math.exp(-((x / .15) ** 2 + ((y - ny) / .12) ** 2)) * step(nz - .06, nz + .07, z), C = Math.exp(-(((abs(x) - .5) / .19) ** 2 + ((y + .13) / .12) ** 2)) * step(.25, .55, z), e = step(E - .05, E + .08, abs(x)) * .75, l = Math.exp(-((x / .1) ** 2 + ((y - my + .055) / .036) ** 2)) * step(.4, .6, z) * .5; return clamp(N * .62 + C * blushK + e + l); };
  // barbe naissante
  const stub = sk.stubble ? lin(sk.hairColor || '#3B2A20') : null;
  const paint = (x, y, z) => {
    const r = red(x, y, z); let q = [mix(1, 1.05, r), mix(1, .72, r), mix(1, .69, r)];
    if (sk.paint) { const p = sk.paint(x, y, z); q = [q[0] * p[0], q[1] * p[1], q[2] * p[2]]; }
    if (stub) { const k = step(-.1, -.3, y) * step(-.35, .15, z) * .3; q = [mix(q[0], .55, k), mix(q[1], .55, k), mix(q[2], .6, k)]; }
    return q;
  };
  out.push({ at: 'head', f, box: [-a - .3, -.82, -c - .15, a + .3, .8, c + .32], h: .033, paint, mat: sk.freckles ? M.skin(sk.skin, 'freckle') : sk.skinKind ? M.skin(sk.skin, sk.skinKind) : o.skin, key: 'peau' });
  return Object.assign(f0, { nz, ny });
}

/* ---------- le visage selon l'humeur ---------- */
const EX = .285, EY = .14, MY = -.27;
function faceParts(sk, S, F, mood, out, o) {
  const ink = sk.eyeMat || M.plastic('#120C10', .22), at = 'head', group = mood, P = (f, box, h, mat, extra) => out.push(Object.assign({ at, f, box, h, mat, mood: group }, extra));
  const hidden = o.masked, ex = EX * (sk.eyes?.gap || 1), ey = EY + (sk.eyes?.up || 0), size = sk.eyes?.r || 1, ez = frontZ(F, ex, ey), n = slope(F, ex, ey, ez);
  const place = (ox, oy, off = 0) => [ox, oy, frontZ(F, ox, oy) + off];
  if (!hidden && !o.shaded) {
    if (mood === 'grin') P(twin(cord([-1, -.6, -.2, .2, .6, 1].map(t => [...place(ex + t * .115 * size, ey - .03 + (1 - t * t) * .085 * size, .006), (.026 - .008 * t * t) * size]), .01)), [-.65, ey - .2, S.c - .25, .65, ey + .22, S.c + .15], .014, ink);
    else {
      const k = mood === 'wow' ? 1.16 : 1, rx = .083 * size * k, ry = .112 * size * k, lids = mood === 'sad' ? .4 : sk.eyes?.lids ?? .1, eyeM = sk.eyeMat || clay('#0E0A0E', { kind: 'eye', alt: sk.eyes?.color || '#6B3F1E', mot: [ex, ey, rx, ry], rough: .16, spec: 1.6 });
      P(twin((x, y, z) => egg(0, 0, 0, rx, ry, .05)(x - ex, y - ey, z - ez)), [-ex - .18, ey - .2, ez - .12, ex + .18, ey + .2, ez + .12], .015, eyeM, { key: 'yeux' });
      if (sk.eyeMat) P(twin(egg(ex + .024 * size, ey + .045 * size, ez + .046, .02 * size, .024 * size, .01)), [-ex - .1, ey - .05, ez, ex + .1, ey + .14, ez + .08], .007, clay('#FFFFFF', { glow: 1.6, rough: .3 }), { noAo: true });
      // paupière : pli de peau posé sur le haut de l'œil
      if (lids) { const drop = ry * (1 - 2 * lids), tilt = mood === 'sad' ? -.4 : sk.eyes?.tilt ?? .05; P(twin(meet(.012, egg(ex, ey + .004, ez - .008, rx * 1.2, ry * 1.13, .074), (x, y) => (ey + drop) - y + (x - ex) * tilt)), [-ex - .2, ey - .15, ez - .14, ex + .2, ey + .2, ez + .12], .014, o.skin, { tint: [.97, .87, .84] }); }
      if (sk.lashes) P(twin(join(.012, cord([[...place(ex - rx * 1.02, ey + ry * .3, .018), .009], [...place(ex - rx * .6, ey + ry * .86, .04), .016], [...place(ex + rx * .25, ey + ry * 1.04, .046), .02], [...place(ex + rx * .92, ey + ry * .66, .034), .019], [...place(ex + rx * 1.5, ey + ry * .86, .03), .006]], .01), cord([[...place(ex + rx * .82, ey + ry * .8, .036), .015], [...place(ex + rx * 1.26, ey + ry * 1.2, .036), .0055]], .01))), [-.7, ey - .16, S.c - .3, .7, ey + .32, S.c + .16], .0125, ink);
    }
  }
  if (sk.kohl) P(twin(join(.01, cord([[...place(ex - .1, ey + .0, .006), .014], [...place(ex - .05, ey + .075, .014), .019], [...place(ex + .05, ey + .078, .014), .02], [...place(ex + .13, ey + .02, .01), .02], [...place(ex + .26, ey + .035, .006), .008]], .01), cord([[...place(ex - .1, ey + .0, .006), .012], [...place(ex, ey - .082, .012), .016], [...place(ex + .13, ey + .015, .01), .014]], .01), cord([[...place(ex + .02, ey - .09, .01), .014], [...place(ex + .03, ey - .19, .008), .009]], .01))), [-.7, ey - .26, S.c - .35, .7, ey + .16, S.c + .18], .012, M.plastic('#101A38', .35));
  // sourcils : deux boudins épais, tout près des yeux
  if (!hidden && !o.noBrow && sk.brow !== 'none') {
    const bw = sk.brow === 'thin' ? .02 : sk.brow === 'thick' ? .046 : .034, up = { wow: .09, sad: .02, grin: .05, talk: .025 }[mood] || 0, by = ey + (o.shaded ? .235 : .205) + up, tilt = mood === 'sad' ? -.09 : sk.browTilt ?? .02;
    P(twin(cord([[...place(ex - .12, by - tilt * .4 - .012, .012), bw * .85], [...place(ex, by + .022, .018), bw], [...place(ex + .14, by - .012 + tilt * .5, .008), bw * .55]], .02)), [-.66, by - .18, S.c - .35, .66, by + .18, S.c + .2], .017, M.hair(dark(sk.hairColor || '#3B2A20', .1)));
  }
  if (sk.beard === 'full' && mood !== 'wow' && mood !== 'talk' && mood !== 'grin') return;
  if (sk.noMouth) return;
  /* bouche : petite, basse, avec une lèvre qui dépasse un peu */
  const my = sk.mouthY ?? MY, lipC = sk.lips || tone(sk.skin, '#A03A3A', .42), lineM = sk.mouthMat || clay(sk.lips ? dark(sk.lips, .45) : tone(sk.skin, '#4A1A18', .72), { rough: .8 }), B = [-.46, my - .26, S.c - .3, .46, my + .24, S.c + .2];
  const line = (pts, r) => P(cord(pts.map(([x, y, k = 1]) => [...place(x, my + y, -.002), r * k]), .01), B, .011, lineM);
  if (mood === 'sad') { line(Array.from({ length: 9 }, (_, i) => { const t = -1 + i / 4; return [t * .15, .02 - t * t * .062]; }), .0135); return; }
  // un chanteur a la bouche ouverte
  if (o.sings && mood === 'happy') mood = 'talk';
  if (mood === 'wow' || mood === 'talk' || mood === 'grin') {
    const w = mood === 'grin' ? .235 : mood === 'wow' ? .085 : .135, hh = mood === 'grin' ? .112 : mood === 'wow' ? .1 : .08, zc = frontZ(F, 0, my), hole = (x, y, z) => mood === 'grin' ? smax(egg(0, my + .05, zc, w, hh * 1.65, .07)(x, y, z), y - (my + .05 + x * x * .7), .025) : egg(0, my, zc, w, hh, .05)(x, y, z);
    P(meet(.004, puff(hole, .016), (x, y, z) => F(x, y, z) - .02), B, .013, clay(lipC, { rough: .55, sss: .6 }));
    P(meet(.004, hole, (x, y, z) => F(x, y, z) - .026), B, .013, clay('#4A1016', { rough: .7 }));
    if (mood !== 'wow') P(meet(.006, (x, y, z) => smax(hole(x, y, z) + .012, (my + (mood === 'grin' ? .004 : .012)) - y, .006), (x, y, z) => F(x, y, z) - .034), B, .011, clay('#FBF6EC', { rough: .4 }));
    if (mood === 'grin') P(meet(.01, (x, y, z) => smax(hole(x, y, z) + .014, egg(0, my - .118, zc, .13, .065, .09)(x, y, z), .01), (x, y, z) => F(x, y, z) - .031), B, .013, clay('#E0626C', { rough: .5, sss: .5 }));
    return;
  }
  const sm = sk.smile ?? 1;
  const sl = sk.smirk ?? .012; line(Array.from({ length: 13 }, (_, i) => { const t = -1 + i / 6; return [t * .19, (t * t * .075 - .02) * sm + t * sl, abs(t) > .9 ? 1.45 : 1 + .25 * (1 - t * t)]; }), .0135);
  if (sk.lips) { const zc = frontZ(F, 0, my); P(join(.022, twin(egg(.05, my + .026, zc - .002, .078, .03, .034)), egg(0, my - .044, zc, .1, .042, .042)), B, .013, clay(sk.lips, { rough: .38, spec: 1.3, sss: .5 })); }
}

/* ---------- barbes et moustaches ---------- */
function beardParts(sk, S, F, out) {
  const m = M.hair(sk.beardColor || sk.hairColor || '#3B2A20', .7), at = 'head', my = sk.mouthY ?? MY, add = (f, box, h = .02) => out.push({ at, f, box, h, mat: m });
  const comb = (x, y, z) => .007 * sin(atan2(x, y + .75) * 46 + noise(x * 5, y * 5, z * 5) * 2.2);
  const t = sk.beard;
  if (t === 'mustache' || t === 'handlebar' || t === 'full' || t === 'goatee') {
    const w = t === 'handlebar' ? .3 : .24, r = sk.stache || 1, pz = (x, y, k) => frontZ(F, x, y) + k;
    const side = cord([[0, my + .085, pz(0, my + .085, .012), .045 * r], [w * .38, my + .08, pz(w * .38, my + .08, .02), .062 * r], [w * .75, my + .045, pz(w * .75, my + .045, .012), .048 * r], [w, my + (t === 'handlebar' ? .075 : .0), pz(w, my, .004), .02 * r]], .03);
    add(bump(twin(side), comb), [-.5, my - .16, S.c - .35, .5, my + .28, S.c + .25], .017);
  }
  if (t === 'full' || t === 'chin') {
    const deep = t === 'full' ? .085 : .06, line = x => t === 'full' ? -.13 + .3 * step(.62, .93, abs(x)) - .14 * Math.exp(-((x / .2) ** 2)) : -.27 + .25 * step(.6, .95, abs(x));
    const hole = egg(0, my - .015, S.c + .05, .13, .055, .3);
    add(bump(meet(.05, puff(S, deep), (x, y, z) => y - line(x) - (z < 0 ? 0 : 0), (x, y, z) => -.12 - z, (x, y, z) => -hole(x, y, z)), comb), [-1.25, -.95, -.35, 1.25, .35, S.c + .25], .03);
  }
  if (t === 'goatee') { const gy = my - .235, sp = egg(0, my - .1, frontZ(F, 0, my - .1), .034, .05, .03); add(bump(join(.03, (x, y, z) => smax(F(x, y, z) - .052, (sq((x / (.155 - .12 * (gy - y))) ** 2 + ((y - gy) / .135) ** 2) - 1) * .125, .05), sp), (x, y, z) => .004 * noise(x * 26, y * 9, z * 26)), [-.32, my - .5, .2, .32, my, S.c + .25], .017); }
}

/* ---------- cheveux : gros volumes d'argile, mèches larges ---------- */
// Coque posée sur le crâne au-dessus d'une ligne d'implantation (phi = 0 devant, ±π derrière)
const capHair = (S, t, line, k = .055, g = .85) => meet(k, puff(S, t), (x, y, z) => (line(atan2(x, z), x, z) - y) * g);   // g : à baisser quand la ligne est très pentue (sinon des trous)
const edge = (front, side, back) => phi => { const a = abs(phi); return a < 1.05 ? mix(front, front - .03, a / 1.05) : a < 1.75 ? mix(front - .03, side, step(1.05, 1.5, a)) : mix(side, back, step(1.75, 2.5, a)); };
const locks = (n, amp, cx = 0, cz = -.25, tw = 0) => (x, y, z) => { const a = atan2(x - cx, z - cz), w = noise(x * 2.2 + 5, y * 2.2, z * 2.2) * 1.6; return amp * (abs(sin(a * n + w + y * tw)) ** .7 - .55); };
// Longue chevelure : rideau épais autour de la nuque et des joues, qui ondule et finit en pointes. w : largeur, y0 : bas, tip : longueur des pointes
const tress = (S, { w = 1.12, y0 = -1.2, wave = .06, n = 5, tip = .16 }) => {
  const out = block(0, -.42, -.2, w, 1.3, .62, 3, 2.4), hole = block(0, -.4, .44, S.a - .1, 1.6, .86, 5, 3);
  return (x, y, z) => { const X = abs(x), s = step(-.1, -1, y), xx = X - wave * sin(y * 4.6 + .9) * step(.3, -.4, y), a = atan2(X, z + .2), low = y0 + tip * (abs(sin(a * n + .5)) ** .8) + .12 * step(.9, 0, X), d = smax(smax(out(xx * mix(1.07, 1 + .06 * s, step(.42, -.35, y)), y, z), -hole(X, y, z), .1), (low - y) * .8, .09); return max(d, y - .5); };
};
const BRAID = [1, .15, -.2, 70, 5, 1.2];
const HAIR = {
  short: (S, q) => { const f = capHair(S, .075, phi => edge(.36, .02, -.3)(phi) - (abs(phi) > 1.18 && abs(phi) < 1.42 ? .1 : 0)); return [bump(q ? f : join(.13, f, spin(egg(-.2, .6, .4, .66, .16, .3), 0, 0, .1, [-.2, .6, .4]), egg(.5, .57, .34, .42, .15, .3)), (x, y, z) => .024 * (abs(sin(atan2(x - .75, z + .9) * 10 + y * 1.5)) ** .65 - .55))]; },
  crop: S => [bump(capHair(S, .05, edge(.4, .1, -.26)), (x, y, z) => .012 * noise(x * 16, y * 16, z * 16))],
  quiff: (S, q) => [bump(q ? capHair(S, .07, edge(.4, .02, -.3)) : join(.14, capHair(S, .07, edge(.4, .02, -.3)), egg(-.12, .66, .32, .74, .24, .38), egg(.3, .76, .46, .38, .2, .26)), (x, y, z) => .022 * (abs(sin(atan2(x - .1, z + .7) * 11 + y * 2.4)) ** .65 - .55))],
  pompadour: (S, q) => [bump(join(.03, capHair(S, .06, edge(.42, -.02, -.3)), twin(meet(.03, puff(S, .055), (x, y, z) => max(-.28 - y, abs(z - .02) - .14, y - .4)))), locks(12, .016, 0, -.5)), ...(q ? [] : [bump(join(.12, egg(0, .6, .1, .9, .22, .56), spin(egg(.02, .72, .5, .72, .26, .34), .25, 0, .07, [0, .72, .5]), egg(.34, .82, .58, .34, .2, .25)), (x, y, z) => .03 * (abs(sin(sq((y - .72) ** 2 + (z - .42) ** 2) * 15 + x * 2.6)) ** .6 - .5))])],
  bowl: (S, q, sk) => [bump(capHair(S, .1, phi => abs(phi) < 1.1 ? (sk?.fringe ?? .285) + .012 * cos(phi * 9) : abs(phi) < 1.9 ? mix(sk?.fringe ?? .285, -.12, step(1.1, 1.5, abs(phi))) : mix(-.12, -.3, step(1.9, 2.6, abs(phi))), .06), locks(26, .014, 0, 0))],
  curly: (S, q) => [bump(capHair(S, q ? .08 : .17, edge(.36, .04, -.32), .09), (x, y, z) => .085 * (.62 - cells(x * 5.4, y * 5.4, z * 5.4)))],
  afro: (S, q) => [bump(q ? capHair(S, .1, edge(.36, 0, -.32), .09) : meet(.12, join(.1, puff(S, .1), egg(0, .42, -.12, 1.3, .86, 1.02)), (x, y, z) => (edge(.33, -.12, -.42)(atan2(x, z)) - y) * .8), (x, y, z) => .075 * (.62 - cells(x * 6, y * 6, z * 6)))],
  spiky: (S, q) => [q ? bump(capHair(S, .055, edge(.38, .06, -.28)), locks(14, .014)) : join(.06, capHair(S, .06, edge(.38, .06, -.28)), ...[-.7, -.42, -.13, .16, .45, .72].flatMap((x, i) => [rod(x, .52, .34, x * 1.1 + .05, .86 - abs(x) * .12 + (i % 2) * .06, .56, .16, .03), rod(x + .1, .55, -.02, x * 1.05 + .16, .9 - abs(x) * .12 - (i % 2) * .05, .1, .15, .03)]))],
  mohawk: (S, q) => q ? [capHair(S, .02, edge(.44, .2, -.2))] : [bump(join(.07, ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = -.62 + i * .36, y0 = .1 + cos(a) * .42, z0 = -.08 - sin(a) * .56; return rod(0, y0, z0, (i % 2 ? .04 : -.04), y0 + cos(a) * .62 + .1, z0 - sin(a) * .5, .235, .075); })), (x, y, z) => .02 * (abs(sin(atan2(z + .08, y) * 13)) ** .7 - .5))],
  long: S => { const mane = tress(S, { w: 1.13, y0: -1.2, wave: .07, n: 5, tip: .2 }), top = capHair(S, .11, phi => { const a = abs(phi + .1); return a < 1.2 ? .47 - .1 * step(0, .4, a) - .75 * step(.55, 1.15, a) : -.5; }, .07, .4);
    return [bump(join(.2, top, mane), (x, y, z) => .03 * (abs(sin(atan2(x, z + .2) * 7 + sin(y * 3.4) * 1.3)) ** .6 - .5))]; },
  fringe: S => { const mane = tress(S, { w: 1.1, y0: -.86, wave: .0, n: 7, tip: .07 }), top = capHair(S, .11, phi => abs(phi) < .78 ? .36 + .02 * cos(phi * 5) : abs(phi) < 1.12 ? mix(.36, -.4, step(.78, 1.08, abs(phi))) : -.5, .055, .28);
    return [bump(join(.16, top, mane), (x, y, z) => .019 * (abs(sin(atan2(x, z + .15) * 13)) ** .6 - .5))]; },
  ponytail: (S, q) => [bump(join(.1, capHair(S, .07, edge(.4, .06, -.22)), ...(q ? [] : [egg(-.34, .5, .46, .5, .16, .2)])), (x, y, z) => .018 * (abs(sin(atan2(x - .3, y - .3) * 9 + z)) ** .7 - .5)), { sway: [.24, q ? -.2 : .66, q ? -.72 : -.3, 55, 5, 1.1], box: [-.1, -1.2, -1.15, 1.85, 1.5, .2], f: bump(cord(q ? [[.3, -.2, -.72, .13], [.7, -.3, -.8, .18], [1.05, -.6, -.7, .17], [1.12, -1.0, -.6, .05]] : [[.24, .66, -.3, .13], [.46, 1.0, -.42, .2], [.95, 1.08, -.5, .23], [1.36, .74, -.5, .21], [1.46, .24, -.44, .15], [1.36, -.08, -.38, .045]], .1), (x, y, z) => .024 * (abs(sin(atan2(y - .5, x - .8) * 3 + sq((x - .8) ** 2 + (y - .5) ** 2) * 30)) ** .7 - .5)) }],
  bun: (S, q) => [bump(capHair(S, .065, edge(.38, .02, -.26)), (x, y, z) => .017 * (abs(sin(atan2(x, y + .1) * 13)) ** .7 - .5)), ...(q ? [] : [bump(egg(0, .86, -.12, .33, .27, .32), (x, y, z) => .03 * (abs(sin(atan2(x, z + .12) * 4 + y * 12)) ** .7 - .5))])],
  braids: S => [bump(capHair(S, .06, edge(.4, .06, -.24)), (x, y, z) => .022 * (abs(sin(x * 17)) ** .6 - .5)), { sway: BRAID, mirror: true, box: [.7, -1.1, -.65, 1.3, .35, .2], f: join(.02, ...Array.from({ length: 8 }, (_, i) => egg(1.03 + (i % 2) * .03, .12 - i * .135, -.1 + i * .012, .095, .1, .1)), ...Array.from({ length: 7 }, (_, i) => egg(.92, -.02 - i * .135, -.42 + i * .01, .09, .1, .09))) }],
  wig: S => [bump(capHair(S, .12, edge(.34, .3, -.3), .08), (x, y, z) => .03 * (abs(sin(atan2(x, y - .1) * 9 + z)) ** .7 - .5)), twin(join(.02, ...[.3, .04, -.22].map(y => bump(spin(egg(1.09, y, -.06, .13, .135, .34), 0, .08, 0, [1.09, y, -.06]), (a, b, c) => .012 * sin(atan2(b - y, a - 1.09) * 3 + c * 26)))))],
};

/* ---------- couvre-chefs ---------- */
const HATS = {
  // casquette souple (gavroche) : galette épaisse qui déborde
  flat: (S, c) => [{ f: join(.05, carve(.04, block(0, .56, -.03, 1.1, .27, .86, 2.7, 2.4), (x, y, z) => y - (.36 + .05 * x * x - .03 * step(0, .6, z))), egg(0, .37, S.c + .02, .62, .045, .24)), box: [-1.3, .1, -1.05, 1.3, 1.0, 1.15], h: .034, mat: M.suede(c) }],
  beret: (S, c) => [{ f: join(.03, spin(carve(.05, egg(-.12, .56, -.06, 1.24, .3, .98), (x, y, z) => y - .43), 0, 0, .09, [0, .5, 0]), meet(.02, puff(S, .055), (x, y, z) => abs(y - .4) - .065), rod(-.14, .84, -.06, -.13, .94, -.06, .03, .025)), box: [-1.55, .2, -1.2, 1.35, 1.1, 1.1], h: .034, mat: M.wool(c) }],
  bob: (S, c) => { const crown = carve(.04, block(0, .56, -.02, 1.02, .38, .76, 3.6, 3), (x, y, z) => y - .4), brim = (x, y, z) => { const r = sq((x / 1.34) ** 2 + (z / 1.02) ** 2), Y = .44 - (.17 - .09 * step(.2, .9, z)) * step(.68, 1.05, r); return smax(abs(y - Y) - .03, (r - 1) * .95, .035); }; return [{ f: join(.04, crown, brim), box: [-1.5, .1, -1.25, 1.5, 1.08, 1.25], h: .032, mat: M.suede(c) }, { f: meet(.02, puff(crown, .014), (x, y, z) => abs(y - .525) - .045), box: [-1.2, .4, -.95, 1.2, .7, .95], h: .026, mat: M.cloth(dark(c, .4)) }]; },
  cap: (S, c) => [{ f: join(.02, meet(.03, puff(S, .085), (x, y, z) => .3 + .06 * step(0, .7, z) - y), ball(0, .72, 0, .045)), box: [-1.2, .15, -.95, 1.2, .9, .95], h: .033, mat: M.cloth(c) }, { f: (x, y, z) => { const Z = -z - .62, r = sq((x / .72) ** 2 + (max(0, Z) / .52) ** 2); return smax(abs(y - (.31 - Z * .16 - x * x * .16)) - .026, max((r - 1) * .5, -Z - .2), .03); }, box: [-.9, 0, -1.35, .9, .6, -.3], h: .028, mat: M.cloth(dark(c, .12)) }, { f: twin((x, y, z) => smax(abs(S(x, y, z) - .09) - .006, abs(x - .34 - .1 * (z)) - .006, .004)), box: [-.7, .3, -.95, .7, .9, .95], h: .03, mat: M.cloth(dark(c, .3)) }],
  capfront: (S, c) => [{ f: join(.02, meet(.03, puff(S, .085), (x, y, z) => .33 - y), ball(0, .72, 0, .045)), box: [-1.2, .15, -.95, 1.2, .9, .95], h: .033, mat: M.cloth(c) }, { f: (x, y, z) => { const Z = z - .55, r = sq((x / .78) ** 2 + (max(0, Z) / .56) ** 2); return smax(abs(y - (.345 - Z * .1 - x * x * .15)) - .028, max((r - 1) * .5, -Z - .2), .03); }, box: [-.95, 0, .3, .95, .6, 1.3], h: .028, mat: M.cloth(dark(c, .12)) }],
  beanie: (S, c) => [{ f: join(.03, meet(.04, puff(S, .1), (x, y, z) => .36 - y), egg(0, .66, -.04, .78, .2, .58)), box: [-1.25, .2, -.95, 1.25, 1.0, .95], h: .033, mat: M.knit(c) }, { f: meet(.045, puff(S, .15), (x, y, z) => abs(y - .36) - .115), box: [-1.3, .1, -1.0, 1.3, .6, 1.0], h: .033, mat: M.knit(dark(c, .1)) }, { f: bump(ball(0, .97, -.04, .17), (x, y, z) => .05 * (.6 - cells(x * 13, y * 13, z * 13))), box: [-.3, .7, -.35, .3, 1.25, .3], h: .024, mat: M.wool('#F7F3EC') }],
  fedora: (S, c) => { const crown = carve(.04, block(0, .7, -.02, .92, .42, .68, 3.2, 2.7), egg(0, 1.17, .02, .55, .17, .22), (x, y, z) => y - .44), brim = (x, y, z) => { const r = sq((x / 1.3) ** 2 + (z / 1.0) ** 2); return smax(abs(y - (.47 + .09 * step(.6, 1, abs(x) / 1.3) - .06 * step(.4, 1, z))) - .03, (r - 1) * .95, .035); }; return [{ f: join(.035, crown, brim), box: [-1.45, .2, -1.15, 1.45, 1.25, 1.15], h: .032, mat: M.suede(c) }, { f: meet(.015, puff(crown, .016), (x, y, z) => abs(y - .575) - .06), box: [-1.05, .42, -.85, 1.05, .75, .85], h: .024, mat: M.satin(dark(c, .55)) }]; },
  crown: (S, c) => { const R = (x, z) => sq((x / .62) ** 2 + (z / .5) ** 2), band = (x, y, z) => { const a = atan2(x / .62, z / .5), top = .82 + .2 * abs(cos(a * 3.5)) ** 1.6; return smax(abs(R(x, z) - 1 - (y - .6) * .12) * .52 - .028, max(.55 - y, y - top), .02); }; return [{ f: join(.012, band, ring(0, .57, 0, 1, .06, .64, .52), ...Array.from({ length: 7 }, (_, i) => { const a = i / 7 * PI * 2; return ball(sin(a) * .66, 1.04, cos(a) * .54, .048); })), box: [-.85, .45, -.75, .85, 1.2, .75], h: .022, mat: M.metal(c, .26) }, { f: join(.01, ...[-1, 0, 1].map(i => egg(sin(i * .75) * .67, .7, cos(i * .75) * .55, .06, .07, .035))), box: [-.75, .55, .2, .75, .85, .75], h: .016, mat: M.plastic('#C81E4E', .15) }]; },
  halo: (S, c) => [{ f: ring(0, 1.02, 0, .72, .05, 1, .78), box: [-.9, .9, -.75, .9, 1.15, .75], h: .025, mat: M.neon(c), noAo: true }],
  bandeau: (S, c) => [{ f: meet(.03, puff(S, .1), (x, y, z) => abs(y - .36 + .02 * z) - .085), box: [-1.2, .15, -.9, 1.2, .6, .95], h: .026, mat: M.cloth(c) }, { f: join(.03, cord([[.98, .32, -.3, .06], [1.16, .2, -.42, .045], [1.2, -.05, -.46, .02]], .02), cord([[.98, .32, -.3, .05], [1.2, .32, -.5, .045], [1.34, .16, -.6, .02]], .02)), box: [.8, -.15, -.75, 1.45, .5, -.1], h: .022, mat: M.cloth(c) }],
  robot: (S, c) => [{ f: carve(.03, puff(block(0, .02, 0, 1.0, .66, .7, 4, 3.2), .07), meet(.05, egg(0, .06, .6, .93, .27, .5), (x, y, z) => .2 - z)), box: [-1.3, -.85, -1, 1.3, .95, 1.05], h: .033, mat: M.metal(c, .16) }, { f: meet(.03, puff(block(0, .02, 0, 1.0, .66, .7, 4, 3.2), .035), egg(0, .06, .6, .97, .31, .55)), box: [-1.2, -.4, 0, 1.2, .5, 1.0], h: .03, mat: clay('#07060B', { rough: .07, spec: 1.8 }) }],
};
const HAT_KEEPS_HAIR = { halo: 1, crown: 1, bandeau: 1 };

/* ---------- lunettes ---------- */
function glassParts(a, S, F, out) {
  const c = a.color || '#111111', t = a.type, lx = .3, ly = EY + .012, at = 'head', gz = max(frontZ(F, lx, ly), frontZ(F, lx - .1, ly)) + (a.see ? .085 : .05), wire = a.metal ? M.metal(c, .24) : M.plastic(t === 'shades' ? '#15121A' : c, .3);
  const P = (f, box, h, mat, x) => out.push(Object.assign({ at, f, box, h, mat }, x)), temples = (x0, r = .014) => twin(cord([[x0, ly + .03, gz - .005, r], ...[.8, 1.02, 1.2, 1.4, 1.6].map(p => [...around(S, ly + .03, p, .022), r])], .01)), tb = [-1.2, ly - .1, -.2, 1.2, ly + .2, gz + .1];
  const flatShape = (sh, th, dx = lx) => twin((x, y, z) => { const d = sh(x - dx, y - ly), w = abs(z - gz + (x - dx) * (x > dx ? .22 : .02)) - th; return smax(d, w, th * 1.2); });
  const box = [-.62, ly - .32, gz - .16, .62, ly + .32, gz + .1];
  if (t === 'visor') { const band = meet(.03, shell(S, .06, .028), (x, y, z) => max(abs(y - ly) - .135, .05 - z)); P(band, [-1.2, ly - .25, -.1, 1.2, ly + .25, S.c + .25], .026, clay(c, { kind: 'neon', rough: .2 }), { noAo: true }); P(meet(.02, shell(S, .062, .036), (x, y, z) => max(min(abs(y - ly - .15), abs(y - ly + .15)) - .022, -.3 - z)), [-1.2, ly - .25, -.45, 1.2, ly + .25, S.c + .25], .022, M.plastic('#17131F')); return; }
  const disc = (r) => (x, y) => sq(x * x + y * y) - r;
  const star5 = r => (x, y) => { const a2 = atan2(x, y), k = PI * 2 / 5, b = abs(((a2 % k) + k * 1.5) % k - k / 2), q = sq(x * x + y * y); return (q * cos(b - .0) * .78 + q * sin(b) * .98 - r * .62) * .8; };
  const heart = r => (x, y) => { x = abs(x) / r; y = y / r + .35; const d = y + x > 1 ? sq((x - .25) ** 2 + (y - .75) ** 2) - .3536 : sq(min(x * x + (y - 1) ** 2, (x - .5 * max(x + y, 0)) ** 2 + (y - .5 * max(x + y, 0)) ** 2)) * Math.sign(x - y); return d * r; };
  const sh = t === 'stars' ? star5(.2) : t === 'hearts' ? heart(.23) : t === 'big' ? (x, y) => (Math.pow(Math.pow(abs(x / .215), 3) + Math.pow(abs(y / .17), 3), 1 / 3) - 1) * .17 : disc(t === 'round' ? .142 : .15);
  if (t === 'shades') { P(flatShape(sh, .02), box, .013, clay('#050407', { rough: .16, spec: 1.1 })); P(join(.008, cord([[-.16, ly + .035, gz + .012, .0145], [-.07, ly + .066, gz + .03, .0145], [.07, ly + .066, gz + .03, .0145], [.16, ly + .035, gz + .012, .0145]], .02), temples(lx + .14)), tb, .013, wire); return; }
  // monture épaisse + verres
  const fat = t === 'round' ? .017 : .03;
  P(join(.012, flatShape((x, y) => abs(sh(x, y)) - fat, t === 'round' ? .016 : .024), cord([[-.17, ly + .03, gz + .008, .015], [0, ly + .055, gz + .03, .016], [.17, ly + .03, gz + .008, .015]], .02), temples(lx + (t === 'round' ? .14 : .2), .015)), [-1.2, ly - .32, -.2, 1.2, ly + .32, gz + .12], .0145, wire);
  if (t !== 'round') P(flatShape((x, y) => sh(x, y) + fat * .6, .009), box, .014, clay(a.lens || (t === 'big' ? '#1A1420' : dark(c, .45)), { rough: .1, spec: 1.5, alpha: a.see || 1 }), a.see ? { noAo: true } : {});
}

/* ---------- casque audio ---------- */
function phoneParts(a, S, out, wrap, sink = 0) {
  const c = a.color, at = 'head', z0 = -.06, A = S.a + .1, pt = (an, b) => { const s = sin(an), k = cos(an), e = 2 / 2.8; return [A * Math.sign(s) * abs(s) ** e, b * abs(k) ** e, z0, .062]; };
  let top = .68; for (; top < 1.7; top += .02) { let ok = true; for (let i = -6; i <= 6 && ok; i++) { const p = pt(i / 6 * 1.05, top); ok = wrap(p[0], p[1], z0) > .035 - sink; } if (ok) break; }
  const arc = Array.from({ length: 25 }, (_, i) => pt((-1 + i / 12) * PI * .49, top));
  out.push({ at, f: cord(arc, .02), box: [-1.3, -.1, -.2, 1.3, top + .15, .1], h: .026, mat: M.plastic(c, .42) });
  out.push({ at, mirror: true, f: brick(S.a + .09, -.03, -.05, .1, .27, .235, .09), box: [.7, -.4, -.4, 1.4, .35, .3], h: .028, mat: M.plastic(c, .42) });
  out.push({ at, mirror: true, f: brick(S.a + .02, -.03, -.05, .055, .235, .2, .05), box: [.7, -.35, -.35, 1.25, .3, .25], h: .028, mat: M.leather('#1B1720') });
  out.push({ at, mirror: true, f: egg(S.a + .18, -.03, -.05, .03, .15, .13), box: [.9, -.3, -.3, 1.4, .25, .2], h: .02, mat: a.glow ? M.neon(c) : M.plastic(pale(c, .35), .35) });
}

/* ---------- le corps ---------- */
// Silhouettes : base (un peu de ventre), femme (épaules fines, taille marquée), costaud (en V), rond (gros ventre), fin
const TRUNKS = {
  base: join(.18, block(0, 1.02, 0, .63, .54, .46, 2.9, 2.5), egg(0, .84, .1, .55, .37, .41)),
  femme: join(.15, block(0, 1.3, -.01, .47, .27, .35, 2.7, 2.4), egg(0, 1.2, .1, .4, .2, .3), egg(0, .98, 0, .385, .3, .32), block(0, .7, 0, .5, .26, .4, 2.6, 2.4)),
  costaud: join(.16, block(0, 1.24, 0, .72, .34, .46, 2.8, 2.5), block(0, .82, 0, .5, .38, .4, 2.8, 2.5)),
  rond: join(.2, block(0, 1.04, 0, .68, .55, .52, 2.8, 2.4), egg(0, .84, .15, .7, .44, .53)),
  fin: join(.16, block(0, 1.04, 0, .52, .53, .4, 2.8, 2.5), egg(0, .8, .04, .46, .34, .36)),
};
const SHOULDER = { base: .56, femme: .45, costaud: .64, rond: .6, fin: .47 }, HIPS = { base: 1, femme: .82, costaud: .82, rond: 1.06, fin: .8 };
const shapeOf = sk => sk.body?.shape || (sk.femme ? 'femme' : 'base');
const trunkOf = sk => { const w = sk.body?.w ?? 1, d = sk.body?.d ?? w, F = TRUNKS[shapeOf(sk)]; return w === 1 && d === 1 ? F : (x, y, z) => F(x / w, y, z / d) * min(w, d); };
const TB = [-1, .28, -.85, 1, 1.8, .95];
const wrinkle = (k, s = 1) => (x, y, z) => k * (noise(x * 3.4 * s + 3, y * 8 * s, z * 3.4 * s) * .7 + noise(x * 7 * s, y * 13 * s + 5, z * 6 * s) * .3);
const hem = (y0, y1) => (x, y, z) => max(y0 - y, y - y1);
const LAPEL = [[.05, 1.02], [.3, 1.36], [.38, 1.3], [.42, 1.42], [.3, 1.62], [.1, 1.62]], SLIM = [[.04, .98], [.2, 1.4], [.24, 1.6], [.1, 1.62]];
const pantsMat = (w, c) => w.pantsPattern ? clay(c, w.pantsPattern) : w.pantsFinish ? finish(c, w.pantsFinish) : M.cloth(c, { grain: [30, .05, .03] });
function bodyParts(sk, out, trunk, skin) {
  const w = sk.wear || {}, at = 'body', topC = sk.top, shirtC = sk.shirt || '#F1EEE8', P = (f, box, h, mat, x) => out.push(Object.assign({ at, f, box, h, mat }, x)), main = sk.topMat || (w.pattern ? clay(topC, w.pattern) : finish(topC, w.finish)), kind = w.type || 'sweat', bareB = kind === 'bare', open = { vest: .11, jacket: .085, coat: .16, tux: .1 }[kind], hp = HIPS[shapeOf(sk)];
  let under = null;
  const pants = sk.pants, pm = pantsMat(w, pants);
  if (bareB) P(join(.12, trunk, egg(0, .6, .02, .64, .27, .49), twin(rod(.27, .52, .01, .28, .4, .02, .22, .2))), [-1, .1, -.85, 1, 1.8, .95], .036, sk.topMat || skin, { key: 'peau' });
  else P(bump(join(.1, egg(0, .6, .02, .6 * hp, .27, .46 * hp), twin(rod(.27 * hp, .52, .01, .28 * hp, .4, .02, .215 * hp, .21 * hp))), wrinkle(.012)), [-.85, .1, -.65, .85, .95, .7], .034, pm);
  if (w.skirt) P(bump((x, y, z) => { const r = sq(x * x + (z * 1.15) ** 2), a = atan2(x, z), R = .69 + max(0, .74 - y) * .5; return smax(abs(r - R - .022 * abs(sin(a * 13)) * step(.72, .45, y)) - .03, max(.24 - y, y - .78), .03); }, wrinkle(.006)), [-1.1, .15, -1, 1.1, .9, 1.05], .032, w.skirtMat || M.cloth(w.skirt));
  if (w.furTrim) { const wool = clay(w.furTrim, { rough: .92, sheen: 1, grain: [18, .02, .04] }), fl = (x, y, z) => .05 * (.62 - cells(x * 7, y * 7, z * 7)); P(bump(meet(.05, puff(trunk, .085), hem(.48, .64)), fl), [-1.05, .35, -.9, 1.05, .8, 1], .032, wool); P(bump(patch(trunk, .055, .035, (x, y) => max(abs(x) - .085, abs(y - 1.05) - .5), .04), fl), [-.25, .5, .1, .25, 1.65, .9], .026, wool); }
  if (open) {
    // chemise dessous, puis la veste ouverte
    const sm = w.shirtKind ? clay(shirtC, w.shirtKind) : w.shirtFinish ? finish(shirtC, w.shirtFinish) : M.cloth(shirtC);
    P(bump(trunk, wrinkle(.012)), TB, .034, sm);
    const gap = (x, y, z) => z < 0 ? -1 : open + max(0, y - (w.deep ?? 1.02)) * .55 + max(0, .8 - y) * (kind === 'tux' ? .5 : .12) - abs(x), low = w.long ? .34 : .54;
    const shellV = meet(.03, shell(w.long ? join(.1, trunk, egg(0, .5, 0, .72, .3, .56)) : trunk, .045, .03), gap, hem(low, 1.56), ...(kind === 'vest' ? [twin((x, y, z) => -egg(.78, 1.32, 0, .27, .34, .36)(x, y, z))] : []));
    P(bump(shellV, wrinkle(.007)), [-1, .25, -.85, 1, 1.8, .95], .025, main, { key: 'haut' });
    if (kind === 'vest') P(patch(trunk, .078, .02, poly([[.25, .72], [.53, .72], [.53, .98], [.25, .98]]), .022), [.1, .6, .1, .75, 1.1, .85], .015, main, { mirror: true });
    if (w.lapels || kind === 'tux' || kind === 'jacket') P(patch(trunk, .086, .022, poly(w.slim ? SLIM : LAPEL), .024), [-.05, .9, .05, .65, 1.75, .9], .0165,  w.lapelFinish ? finish(w.lapels || topC, w.lapelFinish) : w.lapels ? M.satin(w.lapels) : main, { mirror: true });
    // col de chemise
    if (!w.noCollar) P(patch(trunk, w.collarOut ? .118 : .05, .022, poly(w.collarOut ? [[.05, 1.42], [.27, 1.16], [.46, 1.42], [.34, 1.66], [.08, 1.66]] : [[.02, 1.42], [.17, 1.26], [.27, 1.42], [.2, 1.6], [.03, 1.6]]), .022), [-.05, 1.05, .05, .65, 1.8, .95], .0165, w.collarOut ? main : sm, { mirror: true });
    if (w.buttons) P(join(.01, ...[.74, .92, 1.1].map(y => egg(0, y, frontZ(trunk, 0, y) + .012, .032, .032, .018))), [-.1, .6, .2, .1, 1.25, .8], .011, M.plastic(w.buttons, .25));
  } else if (!bareB) {
    // vêtement fermé : sweat, survêtement, combinaison, robe
    const base = puff(trunk, .03), dress = kind === 'dress', sk0 = w.skirtLen ?? .3, skirt = (x, y, z) => { const r = sq(x * x + (z * 1.12) ** 2), t = max(0, .98 - y), R = .36 * hp / .82 + t * (w.flareK ?? .62) + .12 * step(0, .3, t); return smax(r - R - .035 * abs(sin(atan2(x, z) * 7)) * step(.9, .4, y), max(sk0 - y, y - 1.0), .05); };
    if (dress) under = join(.09, meet(.05, base, hem(.62, 1.56)), skirt);
    P(bump(under || meet(.05, base, hem(.56, 1.56)), wrinkle(w.smooth ? 0 : w.finish === 'metal' ? .004 : .011)), [-1.15, .1, -1.1, 1.15, 1.8, 1.15], .032, w.pattern ? clay(topC, w.pattern) : main, { key: 'haut' });
    if (kind === 'sweat' && !dress) P(meet(.03, puff(trunk, .045), hem(.52, .66)), [-1, .4, -.85, 1, .8, .95], .03, M.knit(dark(topC, .14)), { key: 'ourlet' });
    if (w.zip) { P(patch(trunk, .048, .012, (x, y) => max(abs(x) - .018, abs(y - 1.05) - .5), .006), [-.08, .5, .1, .08, 1.62, .8], .012, M.metal(w.zip, .35)); }
    if (w.print) P(patch(trunk, .036, .007, w.print === 'disc' ? (x, y) => sq(x * x + (y - 1.02) ** 2) - .19 : poly([[-.03, .8], [.14, 1.06], [.03, 1.06], [.1, 1.28], [-.14, .99], [-.02, .99]]), .006), [-.3, .7, .2, .3, 1.35, .85], .012, w.print === 'disc' ? clay('#1A1622', { rough: .4, kind: 'groove' }) : M.plastic(w.printColor || '#FFD23F', .6));
    if (w.print === 'disc') P(patch(trunk, .043, .007, (x, y) => sq(x * x + (y - 1.02) ** 2) - .07, .006), [-.12, .9, .3, .12, 1.15, .85], .01, M.plastic(w.printColor || '#FFD23F', .5));
    if (w.stripes) P(join(.004, ...[1.0, 1.14].map(y0 => patch(trunk, .052, .012, (x, y) => abs(y - y0) - .036, .008))), [-.9, .9, -.02, .9, 1.25, .9], .018, M.cloth(w.stripes));
    if (w.collar) P(meet(.02, shell(join(.1, ring(0, 1.52, .02, .42, .07, 1.1, .9), ring(0, 1.6, .02, .42, .06, 1.1, .9)), 0, .05), (x, y, z) => z < .2 ? -1 : .07 - abs(x)), [-.7, 1.35, -.6, .7, 1.75, .65], .026, M.cloth(w.collar === true ? dark(topC, .1) : w.collar));
    if (w.hood) P(join(.08, egg(0, 1.5, -.5, .56, .2, .28), ring(0, 1.5, -.02, .6, .1, 1.02, .85)), [-.95, 1.2, -.95, .95, 1.8, .75], .033, main);
    if (w.strings) P(twin(cord([[.12, 1.5, frontZ(trunk, .12, 1.45) + .06, .018], [.13, 1.3, frontZ(trunk, .13, 1.3) + .05, .018], [.14, 1.12, frontZ(trunk, .14, 1.12) + .05, .02]], .01)), [-.25, 1.0, .1, .25, 1.6, .8], .013, M.cloth('#F7F3EC'));
  }
  if (w.belt) {
    const on = under || trunk, bo = kind === 'dress' ? .02 : open ? .098 : .062, by = kind === 'dress' ? .95 : w.skirt ? .74 : .62;
    P(meet(.02, puff(on, bo), hem(by - .055, by + .05)), [-1.1, by - .15, -1, 1.1, by + .15, 1.05], .026, w.beltFinish ? finish(w.belt, w.beltFinish) : M.leather(w.belt));
    P(patch(on, bo + .02, .022, (x, y) => (Math.pow(Math.pow(abs(x / .15), 3) + Math.pow(abs((y - by) / .095), 3), 1 / 3) - 1) * .095, .014), [-.25, by - .15, .2, .25, by + .15, 1.1], .015, M.metal(w.buckle || '#E8B93A', .25));
    if (w.gem) P(egg(0, by, frontZ(on, 0, by) + bo + .045, .06, .045, .03), [-.1, by - .08, .3, .1, by + .08, 1.15], .012, M.plastic(w.gem, .12));
  }
  if (w.pin) { const px = -.36, py = 1.24, pz = frontZ(trunk, px, py) + (open ? .08 : .04), n = slope(trunk, px, py, pz - .04); P((x, y, z) => { x -= px; y -= py; z -= pz; const d = x * n.x + y * n.y + z * n.z, a2 = atan2(x, y), k = PI * 2 / 5, b = abs(((a2 % k) + k * 1.5) % k - k / 2), q = sq(x * x + y * y); return smax((q * cos(b) * .78 + q * sin(b) * .98 - .05) * .8, abs(d) - .016, .01); }, [px - .13, py - .13, pz - .12, px + .13, py + .13, pz + .12], .011, M.metal(w.pin, .25)); }
  if (w.trim) P(join(.004, ...(w.trimY || [.6]).map(y0 => meet(.01, shell(trunk, .05, .012), (x, y) => abs(y - y0) - .022))), [-1, .45, -.85, 1, 1.7, .95], .018, w.trimGlow ? M.neon(w.trim) : M.metal(w.trim, .3), w.trimGlow ? { noAo: true } : {});
  if (w.epaulettes) P(twin(join(.02, egg(.62, 1.5, 0, .21, .055, .2), ...Array.from({ length: 9 }, (_, i) => { const a = -1.5 + i * .375; return rod(.62 + cos(a) * .2, 1.48, sin(a) * .19, .62 + cos(a) * .24, 1.36, sin(a) * .23, .026, .02); }))), [-1, 1.2, -.4, 1, 1.65, .4], .02, M.metal(w.epaulettes, .3));
  if (w.jabot) P(bump(join(.04, egg(0, 1.38, frontZ(trunk, 0, 1.38) + .06, .17, .12, .07), egg(0, 1.22, frontZ(trunk, 0, 1.22) + .06, .14, .14, .06), egg(0, 1.08, frontZ(trunk, 0, 1.08) + .05, .1, .1, .05)), (x, y, z) => .02 * sin(x * 46 + sin(y * 18) * 1.4)), [-.3, .9, .2, .3, 1.6, .95], .017, M.cloth(w.jabot));
}
function legParts(sk, out, trunk, skin, sit) {
  if (sit) {   // assis : cuisses vers l'avant, mollets qui pendent, pieds devant
    const l = []; legParts(sk, l, trunk, skin); const thigh = join(.08, rod(.27, .52 + LEG, .05, .3, .5 + LEG, .56, .235, .215), rod(.3, .5 + LEG, .56, .3, .2, .62, .215, .19)), s = l.find(p => p.at === 'shin');
    out.push(Object.assign({}, s, { f: bump(thigh, wrinkle(.012, 1.3)), box: [-.05, -.02, -.3, .65, .85 + LEG, .95], h: .03 })); l.filter(p => p.at === 'foot').forEach(p => out.push(Object.assign({}, p, { f: move(p.f, 0, 0, .58), box: p.box.map((v, i) => i % 3 === 2 ? v + .58 : v) }))); return;
  }
  const w = sk.wear || {}, pants = sk.pants, pm = pantsMat(w, pants), shoe = sk.shoes || '#3A2A22', flare = w.flare ? .07 : 0, bare = (w.type === 'dress' && !w.leggings) || w.type === 'bare';
  if (w.shorts) {
    out.push({ at: 'shin', f: bump(rod(.27, .52 + LEG, 0, .29, .47, .02, .23, .245), wrinkle(.012, 1.3)), box: [-.05, .1, -.35, .65, .8 + LEG, .42], h: .028, mat: pm }, { at: 'shin', f: rod(.28, .5, .01, .285, .3, .02, .17, .165), box: [0, .1, -.3, .55, .72, .3], h: .026, mat: skin, key: 'peau' });
    out.push({ at: 'shin', f: join(.03, rod(.285, .33, .02, .285, .12, .03, .182, .165), ring(.285, .37, .02, .165, .034)), box: [0, 0, -.3, .6, .52, .35], h: .026, mat: M.knit(w.shorts) });
  } else if (bare) out.push({ at: 'shin', f: rod(.27, .5 + LEG, 0, .285, .16, .02, .19, .15), box: [0, 0, -.3, .55, .75 + LEG, .3], h: .026, mat: skin, key: 'peau' });
  else out.push({ at: 'shin', f: bump(carve(.03, join(.04, rod(.27, .52 + LEG, 0, .285, .2, .03, .225, .195 + flare), ring(.285, .165, .03, .18 + flare, .035)), (x, y, z) => y - .11), wrinkle(.013, 1.3)), box: [-.05, .05, -.35, .65, .8 + LEG, .42], h: .028, mat: pm });
  const sneak = w.sneakers, boot = w.boots, X = .3, sole = sneak ? '#F7F3EC' : dark(shoe, .35);
  const last = join(.06, block(X, .135, .17, .195, .125, .25, 2.6, 2.4), egg(X, .17, -.02, .175, .16, .2), ...(boot ? [rod(X, .15, -.02, X, .4, -.01, .17, .18)] : []));
  out.push({ at: 'foot', f: bump(carve(.02, last, (x, y, z) => y - .05), (x, y, z) => .004 * noise(x * 14, y * 14, z * 14)), box: [0, 0, -.35, .62, boot ? .7 : .45, .55], h: .024, mat: w.shoeFinish ? finish(shoe, w.shoeFinish) : sneak ? M.cloth(shoe) : M.leather(shoe) });
  out.push({ at: 'foot', f: (x, y, z) => smax(Math.pow(Math.pow(abs((x - X) / (.205 + .01 * z)), 2.6) + Math.pow(abs((z - .1) / .335), 2.6), 1 / 2.6) * .2 - .2, abs(y - .042) - .042, .025), box: [0, -.05, -.35, .6, .15, .55], h: .022, mat: M.plastic(sole, .7) });
  if (sneak) { out.push({ at: 'foot', f: join(.006, ...[0, 1, 2].map(k => rod(X - .075, .272 - k * .022, .07 + k * .06, X + .075, .272 - k * .022, .07 + k * .06, .0135))), box: [.15, .15, 0, .45, .35, .3], h: .012, mat: M.cloth('#F7F3EC') }); out.push({ at: 'foot', f: (x, y, z) => smax(abs(last(x, y, z)) - .012, max(abs(y - .15 - (z - .1) * .25) - .035, abs(z - .06) - .14, X - x), .008), box: [.35, .02, -.2, .6, .32, .35], h: .014, mat: M.cloth(sneak) }); }
}

/* ---------- bras et mains (bras droit, le long de -y depuis l'épaule ; +x dehors, +z devant) ---------- */
const LU = .4, LF = .31, HANDK = 1.2;
function handField(type) {
  const palm = block(0, -.125, .005, .118, .15, .165, 2.7, 2.6), Z = [-.118, -.04, .04, .115], L = [.13, .17, .18, .16];
  // plis des doigts (auriculaire → index) et écart
  const C = { relax: [.42, .36, .32, .26], fist: [1, 1, 1, 1], hold: [.92, .9, .88, .86], point: [1, 1, 1, .02], open: [.1, .06, .06, .1], horns: [.03, 1, 1, .03], peace: [1, 1, .03, .03], thumb: [1, 1, 1, 1] }[type] || [.4, .36, .32, .28], sp = type === 'open' ? .5 : type === 'horns' ? .16 : type === 'peace' ? .3 : .05;
  const fing = Z.map((z, i) => { const c = C[i], t1 = .1 + c * 1.15, t2 = t1 + c * 1.55, dz = (z / .118) * sp, l = L[i] * (c > .8 ? .92 : 1.08), p0 = [0, -.235 + (i === 0 ? .02 : 0), z], p1 = [p0[0] - sin(t1) * l * .62, p0[1] - cos(t1) * l * .62, z + dz * l * .6], p2 = [p1[0] - sin(t2) * l * .55, p1[1] - cos(t2) * l * .55, p1[2] + dz * l * .4]; return cord([[...p0, .06], [...p1, .058], [...p2, .05]], .02); });
  const th = type === 'thumb' ? [[-.02, -.04, .1, .066], [-.03, -.07, .24, .064], [-.03, -.08, .36, .056]] : type === 'open' ? [[-.01, -.05, .12, .062], [-.03, -.12, .24, .06], [-.03, -.2, .32, .05]] : type === 'relax' ? [[-.02, -.05, .12, .062], [-.05, -.16, .205, .06], [-.08, -.25, .215, .05]] : [[-.03, -.06, .12, .064], [-.13, -.15, .15, .06], [-.17, -.22, .05, .052]];
  return join(.034, palm, join(.014, ...fing), cord(th, .02));
}
const redTips = (x, y, z) => { const t = step(-.2, -.42, y) * .55; return [mix(1, 1.05, t), mix(1, .76, t), mix(1, .72, t)]; };
function armParts(sk, out, side, o) {
  const w = sk.wear || {}, kind = w.type || 'sweat', rolled = kind === 'vest' || w.sleeves === 'short', bare = w.sleeves === 'none' || kind === 'bare', S = side ? 'R' : 'L', shirtC = w.sleeveColor || (kind === 'vest' ? sk.shirt : sk.top), sm = kind === 'vest' ? M.cloth(shirtC) : sk.topMat || (w.sleevePattern || w.pattern) ? sk.topMat || clay(shirtC, w.sleevePattern || w.pattern) : finish(shirtC, w.finish);
  const wr = wrinkle(w.finish === 'metal' ? .004 : .016, 1.4), up = 'up' + S, fo = 'fore' + S, sm2 = kind === 'vest' ? sm : w.finish === 'metal' ? sm : M.cloth(dark(shirtC, .14));
  if (bare) out.push({ at: up, f: rod(0, 0, 0, 0, -LU, 0, .2, .18), box: [-.3, -.72, -.3, .3, .32, .3], h: .03, mat: o.skin, key: 'peau' });
  else out.push({ at: up, f: bump(rolled ? join(.05, rod(0, 0, 0, 0, -LU + .02, 0, .222, .2), ring(0, -LU + .02, 0, .165, .052)) : rod(0, 0, 0, 0, -LU, 0, .222, .196), wr), box: [-.35, -.72, -.35, .35, .35, .35], h: .028, mat: sm, cap: true });
  // avant-bras : peau (manches retroussées) ou manche, puis la main
  const glove = w.gloves, hm = glove ? M.cloth(glove) : o.skin, h0 = handField(o.hands[side]), hs = HANDK, W = -LF, hand = (x, y, z) => h0(x / hs, (y + LF) / hs, z / hs) * hs;
  if (rolled || bare) out.push({ at: fo, f: join(.05, cord([[0, .02, 0, .175], [0, -.13, .0, .188], [0, W + .02, 0, .152]], .05), hand), box: [-.42, -.95, -.36, .36, .25, .52], h: .025, mat: o.skin, key: 'peau', hand: 1, paint: sk.skinMat ? null : (x, y, z) => redTips(x, y - W, z) });
  else {
    out.push({ at: fo, f: bump(cord([[0, .0, 0, .198], [0, -.14, 0, .188], [0, W + .045, 0, .175]], .05), wr), box: [-.35, -.55, -.35, .35, .3, .35], h: .028, mat: sm });
    out.push({ at: fo, f: w.bigCuff ? ring(0, W + .06, 0, .16, .075, 1, 1, 1.5) : ring(0, W + .03, 0, .138, .048, 1, 1, 1.15), box: [-.35, W - .15, -.35, .35, W + .25, .35], h: .022, mat: w.cuff ? finish(w.cuff, w.cuffFinish) : kind === 'sweat' ? M.knit(dark(shirtC, .14)) : sm2 });
    out.push({ at: fo, f: join(.04, rod(0, W + .04, 0, 0, W - .05, 0, .12, .125), hand), box: [-.42, -.95, -.36, .36, W + .2, .52], h: .025, mat: hm, hand: 1, paint: glove || sk.skinMat ? null : (x, y, z) => redTips(x, y - W, z) });
  }
  if (w.bracelets) [[fo, W + .07, .155], [up, -.2, .195]].forEach(([at, y, r]) => out.push({ at, f: ring(0, y, 0, r, .036, 1, 1, 1.7), box: [-.35, y - .12, -.35, .35, y + .12, .35], h: .02, mat: M.satin(w.bracelets) }));
  if (w.sleeveStripes) out.push({ at: up, f: join(.004, ...[-.05, .05].map(z0 => (x, y, z) => smax(abs(rod(0, 0, 0, 0, -LU, 0, .222, .196)(x, y, z) - .016) - .012, max(abs(z - z0) - .024, -x), .008))), box: [0, -.6, -.2, .35, .3, .2], h: .02, mat: M.cloth(w.sleeveStripes) });
}

/* ---------- accessoires de cou, objets, cape ---------- */
const NECK = {
  bowtie: (c, trunk) => [{ f: join(.02, twin(spin(egg(.14, 1.43, .59, .13, .085, .05), 0, .25, .06, [.14, 1.43, .59])), brick(0, 1.43, .61, .04, .05, .045, .02)), box: [-.35, 1.25, .4, .35, 1.6, .75], h: .017, mat: M.satin(c) }],
  tie: (c, trunk) => [{ f: patch(trunk, .035, .02, poly([[-.035, 1.44], [.035, 1.44], [.085, .86], [0, .77], [-.085, .86]]), .014), box: [-.2, .7, .2, .2, 1.55, .85], h: .016, mat: M.satin(c) }, { f: brick(0, 1.44, frontZ(trunk, 0, 1.44) + .05, .055, .05, .04, .02), box: [-.12, 1.35, .2, .12, 1.55, .8], h: .014, mat: M.satin(c) }],
  chain: (c, trunk) => [{ f: join(.008, ...Array.from({ length: 21 }, (_, i) => { const t = (i / 20 - .5) * 2, x = t * .46, y = 1.52 - (1 - t * t) * .36; return spin(ring(x, y, frontZ(trunk, x, y) + .075, .032, .0145), (i % 2) * 1.2 + .5, 0, t * .9, [x, y, frontZ(trunk, x, y) + .075]); })), box: [-.6, 1.05, .0, .6, 1.62, .85], h: .012, mat: M.metal(c, .22) }, { f: (() => { const z = frontZ(trunk, 0, 1.1) + .085; return join(.004, egg(0, 1.1, z, .1, .1, .024)); })(), box: [-.15, .95, .4, .15, 1.25, .85], h: .013, mat: M.metal(c, .2) }],
  medal: (c, trunk) => [{ f: twin(patch(trunk, .06, .012, poly([[.0, 1.12], [.05, 1.1], [.4, 1.56], [.3, 1.58]]), .008)), box: [-.5, 1.05, .1, .5, 1.62, .85], h: .015, mat: M.cloth('#C81E4E') }, { f: egg(0, 1.04, frontZ(trunk, 0, 1.04) + .075, .13, .13, .03), box: [-.18, .88, .4, .18, 1.2, .85], h: .014, mat: M.plastic('#17131F', .35) }, { f: egg(0, 1.04, frontZ(trunk, 0, 1.04) + .092, .055, .055, .022), box: [-.1, .95, .4, .1, 1.15, .85], h: .01, mat: M.plastic(c, .3) }],
  scarf: (c, trunk) => [{ f: join(.05, ring(0, 1.52, .04, .5, .115, 1.08, .88), rod(.2, 1.42, .6, .26, .98, .68, .1, .115)), box: [-.8, .75, -.6, .8, 1.75, .9], h: .03, mat: M.wool(c) }],
  bandana: (c, trunk) => [{ f: join(.03, ring(0, 1.51, .04, .5, .065, 1.08, .88), patch(trunk, .055, .022, poly([[-.36, 1.52], [.36, 1.52], [0, 1.12]]), .02)), box: [-.75, 1.0, -.6, .75, 1.7, .9], h: .024, mat: M.cloth(c) }],
  pearls: (c, trunk) => [{ f: join(.004, ...Array.from({ length: 19 }, (_, i) => { const t = (i / 18 - .5) * 2, x = t * .42, y = 1.5 - (1 - t * t) * .2; return ball(x, y, frontZ(trunk, x, y) + .06, .038); })), box: [-.55, 1.2, .0, .55, 1.62, .85], h: .013, mat: clay(c || '#F7F1E6', { rough: .22, spec: 1.6, sss: .3 }) }],
};
const PROPS = {
  // micro tenu dans le poing : l'axe suit la paume, la boule vient vers la bouche
  mic: (c, o) => [{ f: rod(-.075, -.2, -.14, -.075, -.2, .24, .05, .066), box: [-.2, -.35, -.25, .05, -.05, .35], h: .018, mat: M.metal(c || '#2A2A33', .35) }, { f: bump(ball(-.075, -.2, .36, .135), (x, y, z) => .006 * sin(x * 90) * sin(y * 90) * sin(z * 90)), box: [-.25, -.38, .2, .1, -.03, .55], h: .015, mat: M.metal('#B9BEC8', .4) }, { f: ring(0, 0, 0, .125, .022), spin: [PI / 2, 0, 0], pos: [-.075, -.2, .3], box: [-.2, -.05, -.2, .2, .05, .2], h: .014, mat: M.metal(o.ring || '#E8B93A', .25) }],
};
// Guitare en bandoulière, manche qui monte vers la gauche de l'image
const GTR = [.06, .8, .76];
PROPS.guitar = (c, w) => {
  const at = 'body', q = GTR, tilt = f => spin((x, y, z) => f(x - q[0], y - q[1], z - q[2]), -.05, -.24, -.4, q), deep = (f, a, b) => tilt((x, y, z) => smax(f(x, y), abs(z - a) - b, .03));
  const body = (x, y) => smin(smin(sq((x - .2) ** 2 + (y * 1.02) ** 2) - .34, sq((x + .2) ** 2 + (y * 1.02) ** 2) - .26, .06), sq((x + .42) ** 2 + (y - .2) ** 2) - .07, .1), B = [-1.75, -.2, .45, .95, 2.0, 1.25];
  return [{ at, f: deep(body, 0, .075), box: B, h: .026, mat: M.plastic(c || '#C2410C', .22) }, { at, f: deep((x, y) => max(body(x, y) + .085, x - .16, -.2 - x), .075, .022), box: B, h: .02, mat: M.plastic(w.guard || '#C8262E', .3) },
    { at, f: tilt(join(.01, brick(-.86, 0, .055, .5, .05, .04, .03), brick(-1.46, .02, .05, .15, .085, .035, .03))), box: B, h: .022, mat: M.suede('#7A4A2A') }, { at, f: tilt(join(.004, brick(-.02, 0, .1, .035, .12, .022, .012), brick(.3, 0, .09, .04, .13, .028, .012), ...[-.12, -.04, .04, .12].map(k => ball(-1.46 + k, .13, .05, .028)))), box: B, h: .016, mat: M.metal('#C9CED6', .25) },
    { at, f: tilt((x, y, z) => { let d = 9; for (const k of [-.03, -.01, .01, .03]) d = min(d, sq((y - k) ** 2 + (z - .128) ** 2)); return smax(d - .0055, abs(x + .55) - .92, .004); }), box: B, h: .015, mat: M.metal('#E9EDF2', .3) }];
};
PROPS.baton = () => [{ f: join(.01, rod(-.075, -.2, -.02, -.075, -.2, .62, .011, .008), egg(-.075, -.2, -.03, .035, .035, .06)), box: [-.15, -.3, -.15, 0, -.1, .68], h: .011, mat: M.cloth('#F6F2EA') }];
function capeParts(w, out) {
  const c = w.cape, polar = (x, y, z) => { const k = step(1.6, .2, y), rx = .6 + k * .46, rz = .5 + k * .4, X = x / rx, Z = -(z + .02) / rz, a = atan2(X, Z), r = sq(X * X + Z * Z); return [a, (r - 1) * (rx * rz) / sq((rz * sin(a)) ** 2 + (rx * cos(a)) ** 2) - .045 * cos(a * 9) * step(1.5, .5, y)]; };
  const f = (x, y, z) => { const [a, d] = polar(x, y, z); return smax(abs(d) * .86 - .026, max(.24 - y, y - 1.6, (abs(a) - 1.42) * .72), .03); };
  out.push({ at: 'cape', f, box: [-1.3, .1, -1.15, 1.3, 1.75, .35], h: .032, mat: w.capeFinish ? finish(c, w.capeFinish) : clay(c, { rough: .8, sheen: .9 }) });
  if (w.capeTrim) out.push({ at: 'cape', f: w.fur ? bump((x, y, z) => { const [a, d] = polar(x, y, z), low = sq(d * d + (y - .28) ** 2), side = sq(d * d + ((abs(a) - 1.4) * .8) ** 2); return smin(max(low, abs(a) - 1.44, .2 - y), smax(side, y - 1.55, .03), .05) - .075; }, (x, y, z) => .05 * (.62 - cells(x * 8, y * 8, z * 8))) : (x, y, z) => { const [a, d] = polar(x, y, z); return max(smax(abs(d) * .86 - .042, min(y - .31, (1.34 - abs(a)) * .72), .012), .23 - y, y - 1.6, (abs(a) - 1.43) * .72); }, box: [-1.35, .1, -1.2, 1.35, 1.75, .4], h: .03, mat: w.fur ? M.wool(w.capeTrim) : M.metal(w.capeTrim, .3) });
  out.push({ at: 'body', f: bump(join(.03, meet(.03, shell(ring(0, 1.55, -.02, .56, .1, 1.05, .85), 0, .06), (x, y, z) => z - .32)), (x, y, z) => w.fur ? .06 * (.62 - cells(x * 8, y * 8, z * 8)) : 0), box: [-1, 1.25, -.9, 1, 1.9, .55], h: .03, mat: w.fur ? M.wool(w.capeTrim) : clay(c, { rough: .8, sheen: .9 }) });
}

/* ---------- liste complète des pièces d'un personnage ---------- */
// Ce que tiennent les mains, et leur forme selon la pose : [gauche, droite]
const HOLDS = { mic: 'mic', candy: 'mic', guitar: 'guitar', flyingv: 'guitar', baton: 'baton', pipes: 'pipes' };
const HANDS = { hey: ['open', 'relax'], salut: ['open', 'hold'], point: ['point', 'relax'], rock: ['horns', 'relax'], mic: ['relax', 'hold'], sing: ['fist', 'hold'], heart: ['relax', 'hold'], cool: ['thumb', 'relax'], peace: ['peace', 'fist'], stand: ['relax', 'relax'], maestro: ['relax', 'hold'], shred: ['hold', 'hold'], air: ['peace', 'relax'] };
const CAST = {}, AFTER = {};   // créatures (creatures3d.js) : pièces, puis effets ajoutés une fois montées
function partsOf(sk, opts = {}) {
  const L = (CAST[sk.kind] || peopleParts)(sk, opts); return opts.drive ? L.filter(p => p.at !== 'foot' && p.at !== 'root') : L;   // au volant, on ne voit que le buste
}
const COSTUMES = {};   // costumes3d.js : une fonction par skin, qui ajoute, remplace ou retire des pièces
function dressing(sk, S, trunk, out, opts, o, accs, face) {
  // assis : ce que le costume ajoute aux mollets et aux pieds avance avec eux
  const add = (at, f, box, h, mat, x) => { const d = opts.sit && (at === 'foot' || at === 'shin') ? .59 : 0, p = Object.assign({ at, f, box, h, mat }, x); if (d) { const q = p.f, c = p.paint; p.f = (a, b, z) => q(a, b, z - d); if (c) p.paint = (a, b, z, ...n) => c(a, b, z - d, ...n); p.box = p.box.map((v, i) => i % 3 === 2 ? v + d : v); } out.push(p); };
  return { sk, S, trunk, out, opts, o, face, accs, moods: opts.moods || [opts.mood || 'happy'], w: sk.wear || {}, add, head: (f, box, h, mat, x) => add('head', f, box, h, mat, x), body: (f, box, h, mat, x) => add('body', f, box, h, mat, x),
    drop: test => { for (let i = out.length; i--;) if (test(out[i])) out.splice(i, 1); },
    // emplacement libre : l'accessoire choisi par le joueur passe avant celui du costume
    free: slot => !accs[slot] || accs[slot] === (sk.acc || {})[slot],
    // cheveux coupés sous un couvre-chef
    cut: lid => out.forEach(p => { if (p.key !== 'cheveux') return; const f = p.f; p.f = meet(.03, f, (x, y) => y - lid); p.box = p.box.slice(); p.box[4] = min(p.box[4], lid + .12); }),
    repaint: (test, fn) => out.forEach(p => { if (!test(p)) return; const was = p.paint; p.paint = (x, y, z, a, b, c) => { const q = was ? was(x, y, z, a, b, c) : [1, 1, 1], k = fn(x, y, z, a, b, c); return [q[0] * k[0], q[1] * k[1], q[2] * k[2]]; }; }),
    sleeve: k => out.filter(p => /^(up|fore)/.test(p.at) && p.key !== 'peau' && p.key !== k) };
}
function peopleParts(sk, opts = {}) {
  const out = [], accs = opts.accs || sk.acc || {}, S = skullOf(sk), hat = accs.head, hk = hat && (sk.hatLike?.[hat.type] || hat.type), eyes = accs.eyes, w = sk.wear || {}, skin = sk.skinMat || M.skin(sk.skin, sk.armKind), robot = hk === 'robot';
  const pose = opts.pose || sk.pose || 'stand', prop = opts.drive || opts.free ? null : w.prop, hands = opts.drive ? ['hold', 'hold'] : (opts.hands || sk.hands || HANDS[pose] || HANDS.stand).slice();   // free : il pose son micro ou sa guitare
  if (HOLDS[prop] === 'mic') hands[1] = 'hold'; if (HOLDS[prop] === 'guitar') hands[0] = hands[1] = 'hold';
  const covered = hk && !HAT_KEEPS_HAIR[hk], longHair = ['long', 'fringe', 'bowl', 'braids'].includes(sk.hair), o = { skin, hands, noEar: sk.hair === 'long' || sk.hair === 'fringe' || sk.hair === 'bowl', shaded: (eyes && eyes.type !== 'round' && !eyes.see) || (sk.shaded && !eyes), noBrow: eyes && eyes.type === 'visor', masked: robot, sings: HOLDS[prop] === 'mic' };
  let face = null;
  if (!robot && !sk.headless) {
    const F = face = headParts(sk, S, out, o), moods = opts.moods || [opts.mood || 'happy'];
    moods.forEach(m => faceParts(sk, S, F, m, out, o));
    if (sk.beard) beardParts(sk, S, F, out);
    if (sk.hair && sk.hair !== 'bald') { const hm = M.hair(sk.hairColor || '#3B2A20', sk.hairRough), list = HAIR[sk.hair](S, covered, sk), lid = { beret: .5, bob: .42, cap: .42, capfront: .42, beanie: .42, flat: .5, fedora: .48 }[hk] ?? .45;
      list.forEach((p, i) => { const loose = typeof p !== 'function', f = loose ? p.f : p; if (covered && i && !['ponytail', 'braids', 'wig'].includes(sk.hair)) return; out.push(Object.assign({ at: 'head', box: [-1.55, -1.3, -1.6, 1.55, covered ? .6 : 1.45, 1.2], h: .036, mat: hm, key: loose ? 'mèches' : 'cheveux' }, loose ? p : {}, { f: covered && !loose ? meet(.03, f, (x, y) => y - lid) : f })); }); }
    if (sk.tips) out.push({ at: 'head', mirror: true, sway: BRAID, f: join(.01, ball(1.06, -.93, -.02, .07), ball(.92, -.95, -.35, .065)), box: [.75, -1.1, -.5, 1.25, -.8, .15], h: .02, mat: M.metal(sk.tips, .25) });
    if (eyes) glassParts(eyes, S, F, out);
  }
  if (hat && HATS[hk]) HATS[hk](S, hat.color).forEach(p => out.push(Object.assign({ at: 'head', key: 'chapeau' }, p)));
  if (w.earrings) out.push({ at: 'head', mirror: true, sway: [S.a + .06, -.17, -.03, 90, 5, 1.6], f: (x, y, z) => { x -= S.a + .06; y += .27; z += .03; const q = sq(y * y + z * z) - .1; return sq(q * q + x * x) - .019; }, box: [.7, -.45, -.2, 1.25, -.1, .15], h: .014, mat: M.metal(w.earrings, .22) });
  const trunk = trunkOf(sk); bodyParts(sk, out, trunk, skin); if (!opts.head) legParts(sk, out, trunk, skin, opts.sit);   // avatar : tête et épaules seulement
  [0, 1].forEach(i => armParts(sk, out, i, o));
  if (opts.drive) { out.forEach(p => { if (p.hand && p.at === 'foreL') p.hand = 'poing'; }); const L = []; armParts(sk, L, 0, Object.assign({}, o, { hands: ['point', 'hold'] })); L.forEach(p => { if (p.hand) out.push(Object.assign(p, { hand: 'doigt' })); }); }   // l'index sort pour appuyer sur la radio
  if (accs.neck && NECK[accs.neck.type]) NECK[accs.neck.type](accs.neck.color, trunk).forEach(p => out.push(Object.assign({ at: 'body' }, p)));
  if (w.cape) capeParts(w, out);
  const fit = COSTUMES[sk.costume || sk.id]; if (fit) fit(dressing(sk, S, trunk, out, opts, o, accs, face));   // le jeu de mots en costume (costumes3d.js)
  if (accs.ears) { const over = out.filter(p => p.key === 'cheveux' || p.key === 'chapeau').map(p => p.f); phoneParts(accs.ears, S, out, over.length ? (x, y, z) => min(S(x, y, z), ...over.map(f => f(x, y, z))) : S, { afro: .1, curly: .05, mohawk: .3, spiky: .1 }[covered ? '' : sk.hair] || 0); }
  if (prop && PROPS[prop]) PROPS[prop](w.propColor, w).forEach(p => out.push(Object.assign({ at: 'handR', key: 'objet' }, p)));
  return opts.head ? out.filter(p => !/^(fore|hand)/.test(p.at)) : out;
}

/* ---------- montage : squelette et articulations ----------
   root > body > head / bras > avant-bras ; jambes à part. Chaque articulation tourne autour de son pivot,
   les pièces gardent leurs coordonnées au repos. */
function joint(parent, x, y, z) { const j = new T.Group(), i = new T.Group(); j.position.set(x, y, z); i.position.set(-x, -y, -z); j.add(i); parent.add(j); j.in = i; j.rest = [x, y, z]; return j; }
const SHY = 1.4, SHX = .6, ARM0 = .3;   // épaules ; écart naturel des bras
function rigOf(g, sk) {
  const root = joint(g, 0, 0, 0), body = joint(root.in, 0, .58, 0), head = joint(body.in, 0, 1.5, 0), bw = (sk.body?.w ?? 1) * SHOULDER[shapeOf(sk)] / SHX, lx = .28 * HIPS[shapeOf(sk)], R = { root, body, head, legs: [], shins: [], arms: [], eyes: [], sway: [], tick: [], moods: {}, hipY: .58 + LEG, bw };
  R.spots = {}; const spot = (n, p, x = 0, y = 0, z = 0) => { const q = new T.Group(); q.position.set(x, y, z); p.add(q); return R.spots[n] = q; };
  spot('body', body.in); spot('head', head.in, 0, HY, 0); spot('root', root.in);
  const cape = joint(body.in, 0, 1.5, -.3); R.sway.push({ j: cape, k: 42, d: 6, gain: 1.1, min: -.12, ax: 0, az: 0, vx: 0, vz: 0 }); spot('cape', cape.in);
  [-1, 1].forEach((s, i) => {
    const l = joint(root.in, lx * s, 0, 0), k = joint(l.in, lx * s, .12, 0), a = spot('foot' + i, l.in, (lx - .28) * s), b = spot('shin' + i, k.in, (lx - .28) * s); a.scale.x = b.scale.x = s; b.scale.z = .5 + .5 * HIPS[shapeOf(sk)]; R.legs.push(l); R.shins.push(k);
    const S = i ? 'R' : 'L', A = new T.Group(); A.position.set(SHX * bw * s, SHY, 0); body.in.add(A); A.up = spot('up' + S, A); A.up.scale.x = s; A.el = new T.Group(); A.add(A.el); spot('fore' + S, A.el).scale.x = s; const h = spot('hand' + S, R.spots['fore' + S], 0, -LF, 0); h.scale.setScalar(HANDK); A.s = s; R.arms.push(A);
  });
  g.userData.rig = R; R.apply = p => applyPose(R, p); return R;
}
/* Une pose : y/x (saut, côté), turn (tour), dip (genoux pliés), hip (bassin), body/head [avant, tour, côté], L/R bras [écarté, avant, vrille],
   eL/eR coude [plié devant, plié dehors] (calculé si absent), hL/hR main visée [x, y, z, pouce x, y, z, force 0-1], fl/fr pied levé */
const Q = Array.from({ length: 6 }, () => new T.Quaternion()), E3 = new T.Euler(), V3 = Array.from({ length: 9 }, () => new T.Vector3()), M4 = new T.Matrix4();
function applyPose(R, p) {
  const o = k => p[k] || (k === 'L' || k === 'R' || k === 'body' || k === 'head' ? [0, 0, 0] : 0);
  R.root.position.set(o('x'), o('y'), 0); R.root.rotation.y = o('turn'); R.body.position.set(o('hip'), R.hipY - o('dip'), 0); R.body.rotation.set(...o('body')); R.head.rotation.set(...o('head'));
  [o('fl'), o('fr')].forEach((f, i) => { R.legs[i].position.y = f; R.shins[i].scale.y = max(.4, 1 - (o('dip') + f * .6) / (.46 + LEG)); R.shins[i].rotation.z = -Math.asin(clamp(o('hip') / (.46 + LEG), -.6, .6)); });
  R.arms.forEach((A, i) => {
    /* RÈGLE ABSOLUE : jamais de bras tendu levé. Dès que le bras s'écarte ou avance, le coude se plie et l'avant-bras remonte
       vers le ciel ; l'épaule s'arrête à l'horizontale. Vérifié pour toutes les poses et danses par scripts/check-arms.cjs. */
    const s = A.s, a = o(i ? 'R' : 'L'), e = p[i ? 'eR' : 'eL'], lift = step(.85, 1.9, a[0]), up = step(.18, .62, a[0]), fw = clamp(a[1], -.5, 1.05), front = step(.3, .8, a[1]);
    const out = a[0] < .8 ? a[0] : .8 + (a[0] - .8) * .36, flex = max(e ? e[0] : .22, .22 + front * 1.45), wide = max(e ? e[1] : 0, up * (1.2 + .32 * lift)); let ext = e && e[2] != null ? e[2] : 1 + .4 * lift;
    const qs = Q[0].setFromEuler(E3.set(-fw, -(a[2] || 0) * s, (out + ARM0) * s)), qe = Q[1].setFromEuler(E3.set(-flex, 0, wide * s));
    const h = p[i ? 'hR' : 'hL'], w = h ? h[6] ?? 1 : 0;
    if (w > .001) {   // main posée à un endroit précis (micro, guitare…) : calcul du coude
      const S = V3[0].set(A.position.x, SHY, 0), W = V3[1].set(h[0], h[1], h[2]), u = V3[2].copy(W).sub(S), D = max(.05, u.length()), L1 = max(LU, D / .9 - LF); u.divideScalar(D);
      const c = clamp((L1 * L1 - LF * LF + D * D) / (2 * D), -L1, L1), pole = V3[3].set(.85 * s, -.75, -.1).addScaledVector(u, -(V3[3].dot(u))).normalize(), E = V3[4].copy(S).addScaledVector(u, c).addScaledVector(pole, sq(max(0, L1 * L1 - c * c)));
      const y1 = V3[5].copy(S).sub(E).normalize(), x1 = V3[6].set(1, 0, 0).addScaledVector(y1, -y1.x).normalize(), z1 = V3[7].crossVectors(x1, y1); Q[2].setFromRotationMatrix(M4.makeBasis(x1, y1, z1));
      const y2 = V3[5].copy(E).sub(W).normalize(), z2 = V3[7].set(h[3], h[4], h[5]); z2.addScaledVector(y2, -z2.dot(y2)).normalize(); const x2 = V3[6].crossVectors(y2, z2); Q[3].setFromRotationMatrix(M4.makeBasis(x2, y2, z2)); Q[4].copy(Q[2]).invert().multiply(Q[3]);
      qs.slerp(Q[2], w); qe.slerp(Q[4], w); ext = mix(ext, L1 / LU, w);
    }
    // Verrou final, après tout le reste : plus la main monte, plus le coude doit être plié (l'avant-bras tourne vers le ciel)
    const u = V3[2].set(0, -1, 0).applyQuaternion(qs), f = V3[4].set(0, -1, 0).applyQuaternion(qe).applyQuaternion(qs), need = 1.02 * step(-.52, -.32, u.y * LU * ext + f.y * (LF + .2));
    if (need > 0) { const f0 = V3[5].copy(f), ax = V3[6]; let n = 0; while (f.angleTo(u) < need && n++ < 14) { ax.crossVectors(f, V3[7].set(0, 1, 0)); if (ax.lengthSq() < 1e-4) break; f.applyAxisAngle(ax.normalize(), .09); } if (n) qe.premultiply(qs).premultiply(Q[5].setFromUnitVectors(f0, f)).premultiply(Q[4].copy(qs).invert()); }
    A.quaternion.copy(qs); A.up.scale.y = ext; A.el.position.y = -LU * ext; A.el.quaternion.copy(qe);
  });
}
// Poses des images fixes (mic : la boule du micro arrive sous la bouche ; shred : les mains sur la guitare)
const MIC = [.52, 1.27, .8, -.22, 1, -.12, 1], NECKH = [-.74, 1.06, .74, .1, 1, -.35, 1], STRUM = [.68, .92, .74, -.35, .75, .5, 1];
const HIPL = [-.8, .8, .22, .15, .35, -1, 1], HIPR = [.8, .8, .22, -.15, .35, -1, 1], HEART = [-.42, 1.16, .74, -.2, 1, .1, 1], THUMB = [-.62, 1.02, .72, .1, 1, .1, 1];
const POSES = {
  stand: { hip: .025, body: [0, .05, -.02], head: [0, -.04, .03], L: [.1, .1, 0], hR: HIPR },
  // la main levée est à gauche de l'image : sur l'accueil, la droite est occupée par la carte promo
  hey: { hip: .03, body: [0, 0, -.03], head: [0, .03, .05], L: [1.9, .12, 0], R: [.08, 0, 0] },
  mic: { hip: .03, body: [-.03, .06, -.03], head: [-.02, .06, .05], L: [.1, .1, 0], hR: MIC },
  salut: { hip: .03, body: [0, .03, -.03], head: [-.03, .04, .05], L: [1.9, .12, 0], hR: MIC },
  rock: { hip: .05, body: [-.05, 0, -.04], head: [-.05, 0, .07], L: [1.9, .1, 0], hR: HIPR },
  cool: { hip: .04, body: [-.03, .1, -.04], head: [.02, -.08, .05], hL: THUMB, R: [.1, -.12, 0] },
  point: { hip: .05, body: [0, .08, -.05], head: [-.03, -.04, .05], L: [1.95, .1, 0], hR: HIPR },
  peace: { hip: .04, body: [0, .05, -.04], head: [-.02, -.03, .06], L: [1.9, .15, 0], hR: HIPR },
  sing: { hip: .03, body: [-.04, .06, -.03], head: [-.06, .06, .05], hL: HIPL, hR: MIC },
  heart: { hip: .03, body: [-.04, .06, -.03], head: [-.05, .06, .07], hL: HEART, hR: MIC },
  air: { y: .3, body: [-.03, .05, .04], head: [-.03, .05, -.04], L: [1.9, .1, 0], R: [.16, .15, 0] },
  shred: { hip: .04, body: [-.05, .1, -.04], head: [.03, -.1, .07], hL: NECKH, hR: STRUM },
  regal: { hip: .03, body: [-.04, .05, -.02], head: [-.02, 0, .04], hL: HIPL, R: [.1, .3, 0] },
  pipes: { hip: .03, body: [-.03, .06, -.04], head: [-.02, .02, .06], L: [.32, .5, 0], R: [.1, .9, 0] },
  deck: { hip: .04, body: [.02, .05, -.04], head: [0, 0, .06], L: [.3, .5, 0], R: [.12, .5, 0] },
  down: { dip: .04, body: [.06, 0, .02], head: [.12, .06, .05], L: [.02, .1, 0], R: [.02, .1, 0] },
  maestro: { hip: .03, body: [-.04, .05, -.03], head: [-.04, 0, .05], hL: HIPL, R: [1.6, .4, 0] },
  sit: { body: [-.04, .04, 0], head: [.02, 0, .03], hL: [-.5, .74, .62, .3, .6, .8, 1], hR: [.5, .74, .62, -.3, .6, .8, 1] },
  // à bord, dans le salon du multijoueur : calé au fond du siège, le visage levé vers nous ; prêt : pouce en l'air
  bord: { body: [-.1, .02, 0], head: [-.13, 0, .03], hL: [-.5, .78, .62, .3, .6, .8, 1], hR: [.5, .78, .62, -.3, .6, .8, 1] },
  pret: { body: [-.08, .05, -.03], head: [-.15, .03, .07], hL: [-.7, 1.12, .66, .1, 1, .1, 1], hR: [.5, .78, .62, -.3, .6, .8, 1] },
  neutral: {},
};
function assemble(sk, parts, geos, opts = {}) {
  const g = new T.Group(), R = rigOf(g, sk), swing = new Map();
  parts.forEach((p, n) => {
    const geo = geos[n]; if (!geo || !geo.attributes.position.count) return;
    let mat = p.mat; if (p.tint) { mat = p.mat.clone(); mat.uniforms = Object.assign({}, p.mat.uniforms, { uBase: { value: p.mat.uniforms.uBase.value.clone().multiply(new T.Color(...p.tint)) } }); mat.userData = p.mat.userData; }
    const put = (to, flip) => {
      let host = to;
      if (p.mood) { host = R.moods[p.mood] || (R.moods[p.mood] = new T.Group()); if (!host.parent) to.add(host); }
      if (p.sway) { const [x, y, z, k, d, gain] = p.sway, id = p.sway.join() + flip; let j = swing.get(id); if (!j) { j = joint(to, flip ? -x : x, y, z); swing.set(id, j); R.sway.push({ j, k, d, gain, ax: 0, az: 0, vx: 0, vz: 0 }); } host = j.in; }
      const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = !p.noAo; m.userData.noAo = !!p.noAo; if (p.fx) m.userData.fx = true; m.userData.key = p.key; if (p.hand) m.userData.hand = p.hand;
      if (p.pos) m.position.set(...p.pos); if (p.spin) m.rotation.set(...p.spin); if (flip) { m.scale.x = -1; m.position.x *= -1; }
      if (p.key === 'yeux') { const c = (p.box[1] + p.box[4]) / 2, e = new T.Group(); e.position.y = c; m.position.y = -c; e.add(m); host.add(e); R.eyes.push(e); } else host.add(m);
    };
    if (p.at === 'shin' || p.at === 'foot') { put(R.spots[p.at + 0]); put(R.spots[p.at + 1]); } else { const to = R.spots[p.at] || R.spots.body; put(to); if (p.mirror) put(to, true); }
  });
  const first = opts.mood || 'happy'; Object.entries(R.moods).forEach(([k, v]) => { v.visible = k === first; });
  R.hold = opts.drive || opts.free ? null : sk.hold || HOLDS[sk.wear?.prop] || null; g.userData.human = true; [sk.kind, sk.kind === 'human' ? sk.costume || sk.id : ''].forEach(k => AFTER[k]?.(g, R, sk, opts)); return g;
}
const build = (sk, opts = {}) => { const parts = partsOf(sk, opts); return assemble(sk, parts, parts.map(p => K.sculpt(p.f, p.box, p.h, p.paint)), opts); };

/* ---------- danses (b : temps musical, en battements) ----------
   Les coudes se plient tout seuls dès qu'un bras se lève (voir applyPose). */
const si = x => sin(x * PI), hit = b => 1 - abs(si(b));   // hit : 1 pile sur le temps
const snap = (x, n = 1) => { const k = Math.floor(x * n), f = x * n - k; return (k + step(0, .35, f)) / n; }, flip = b => { const k = Math.floor(b), f = step(0, .4, b - k); return (k % 2 ? 1 : -1) * (2 * f - 1); };
const plus = (a = [0, 0, 0], b) => a.map((v, i) => v + b[i]);
const DANCES = {
  idle: b => { const s = si(b / 2), k = hit(b); return { dip: .012 + .02 * k, hip: .03 * s, body: [0, .05 * s, -.03 * s], head: [.04 * k - .02, .06 * si(b / 4), .04 * s], L: [.1 + .04 * k, .1 * s, 0], R: [.1 + .04 * k, -.1 * s, 0] }; },
  groove: b => { const s = flip(b), k = hit(b); return { x: .13 * s, dip: .05 * k, hip: .05 * s, turn: .16 * s, body: [.03, .1 * s, -.07 * s], head: [.08 * k - .04, -.1 * s, .07 * s], L: [.12, .75 * s, 0], R: [.12, -.75 * s, 0], fl: s > 0 ? .06 * (1 - k) : 0, fr: s < 0 ? .06 * (1 - k) : 0 }; },
  disco: b => { const u = flip(b), k = hit(b), sp = step(6, 7.6, b % 8); return { dip: .04 * k, hip: -.09 * u, turn: sp * PI * 2, body: [-.03, -.16 * u, .08 * u], head: [-.05 * max(0, u), .12 * u, -.07 * u], hL: [...HIPL.slice(0, 6), 1], R: [1.1 + .85 * u, .3 - .2 * u, 0] }; },
  robot: b => { const q = snap(b, 1), a = Math.floor(q) % 4, f = step(0, 1, q % 1), P = [[1.9, .1, 0], [.05, 1.1, 0], [.5, .1, 0], [.05, 0, 0]], m = (i, o) => P[(i + o) % 4].map((v, k) => v + (P[(i + o + 1) % 4][k] - v) * f); return { dip: .03 * hit(b), body: [0, .28 * si(q / 2), 0], head: [0, -.36 * si(q / 2 + .25), .06 * si(q)], L: m(a, 0), R: m(a, 2), fl: a % 2 ? .05 * (1 - f) : 0, fr: a % 2 ? 0 : .05 * (1 - f) }; },
  headbang: b => { const k = hit(b), s = si(b / 4); return { dip: .07 * k, hip: .06 * s, body: [.14 * k - .08, .08 * s, -.04 * s], head: [.24 * k - .1, 0, .07 * s], L: [1.9 + .1 * k, .15, 0], R: [.1, .9 + .15 * k, .2], fl: .03 * k }; },
  jump: b => { const u = abs(si(b)), k = hit(b); return { y: .42 * u, dip: .16 * max(0, k - .55) / .45, body: [-.05 * u, 0, .05 * si(b / 2)], head: [-.07 * u, 0, .05 * si(b / 2)], L: [.6 + 1.3 * u, .05, 0], R: [.6 + 1.3 * u, .05, 0], fl: .05 * u, fr: .05 * u }; },
  twist: b => { const s = si(b), k = abs(si(b / 4)); return { dip: .05 + .1 * k, turn: .38 * s, body: [.05, -.5 * s, 0], head: [-.03, .28 * s, .04 * s], L: [.12, .85 + .25 * s, 0], R: [.12, .85 - .25 * s, 0], hip: .04 * s }; },
  float: b => ({ y: .24 + .07 * si(b / 3), turn: .12 * si(b / 5), body: [-.04 + .03 * si(b / 3 + .4), .08 * si(b / 4), .04 * si(b / 4)], head: [-.04 + .03 * si(b / 3), .1 * si(b / 5), .05 * si(b / 4 + .3)], L: [.14 + .06 * si(b / 3 + .2), .1, 0], R: [1.86 + .1 * si(b / 3 + .5), .12, 0], fl: .03 + .03 * si(b / 3), fr: .03 - .03 * si(b / 3) }),
  egypt: b => { const s = flip(b / 2), k = hit(b), u = [1.95, .05, 0], d = [.12, -.25, 0]; return { x: .1 * s, dip: .03 * k, turn: .4 * s, body: [0, .12 * s, 0], head: [0, -.3 * s, .03], L: s > 0 ? u : d, R: s > 0 ? d : u, eL: s > 0 ? null : [.9, 0], eR: s > 0 ? [.9, 0] : null, fl: s > 0 ? .07 * (1 - k) : 0, fr: s < 0 ? .07 * (1 - k) : 0 }; },
  rap: b => { const s = flip(b), k = hit(b); return { dip: .06 + .06 * k, hip: .06 * s, turn: .22 * s, body: [.09 * k, .14 * s, -.05 * s], head: [.1 * k - .04, -.1 * s, .06 * s], L: [.15, .85 + .2 * s, .3], hR: [MIC[0], MIC[1] + .02 * k, ...MIC.slice(2)], fl: s > 0 ? .05 * (1 - k) : 0, fr: s < 0 ? .05 * (1 - k) : 0 }; },
  wave: b => { const k = hit(b); return { dip: .02 * k, hip: .04, body: [0, 0, -.05], head: [0, 0, .07 - .03 * si(b)], R: [.1, .05, 0], L: [1.95, .15, 0], eL: [.12, 1.45 + .2 * si(b * 2)] }; },
  sing: b => { const s = si(b / 2), k = hit(b); return { dip: .03 * k, hip: .05 * s, body: [-.05 - .04 * k, .1 * s, -.05 * s], head: [-.08 + .05 * k, .06, .07 * s], hL: s > .2 ? [...HEART.slice(0, 6), 1] : [...HIPL.slice(0, 6), 1], hR: [MIC[0], MIC[1] + .02 * k, ...MIC.slice(2)] }; },
  scratch: b => { const s = si(b * 2), k = hit(b); return { dip: .04 * k, body: [.1, .06 * si(b / 2), 0], head: [.09 * k, .1 * si(b / 2), -.07], hL: [-.42 + .07 * s, .98, .74, .1, .9, -.5, 1], hR: [.46, .98 + .03 * k, .74, -.1, .9, -.5, 1] }; },
  strum: b => { const s = flip(b), k = hit(b); return { dip: .05 * k, hip: .05 * s, turn: .12 * s, body: [-.05 + .07 * k, .1, -.04], head: [.1 * k - .03, -.08, .06 * s], fl: s > 0 ? .04 * (1 - k) : 0, fr: s < 0 ? .04 * (1 - k) : 0 }; },
  victory: b => { const u = abs(si(b)), k = hit(b), sp = step(1, 2, b % 4); return { y: .5 * u, dip: .17 * max(0, k - .55) / .45, turn: sp * PI * 2, body: [-.06 * u, 0, 0], head: [-.08 * u, 0, 0], L: [1.98, .05, 0], R: [1.98, .05, 0] }; },
  // auto-stop : pouce vers la route, impatient
  stop: b => { const k = hit(b), s = si(b); return { y: .07 * (1 - k), dip: .05 * k, hip: .05 * s, body: [-.02, .16, -.06 - .03 * s], head: [.05 * k - .05, .16, .1 + .04 * s], hL: [-1.12 - .05 * k, .98 + .1 * k, .4, 0, 1, -.1, 1], R: [.14, -.2 * s, 0], fl: s > .2 ? .07 * (1 - k) : 0 }; },
  sad: b => ({ dip: .05, body: [.09, 0, .02 * si(b / 4)], head: [.13 + .02 * si(b / 4), .08 * si(b / 6), .04], L: [.02, .12, 0], R: [.02, .12, 0] }),
};
// Au repos, chacun garde sa pose à lui et respire (le « coucou » agite la main, le chanteur se balance)
const idleOf = sk => { const q = POSES[sk.pose] || POSES.stand; return b => {
  const s = si(b / 2), k = hit(b), o = Object.assign({}, q, { y: (q.y || 0) + (q.y ? .06 * si(b / 3) : 0), dip: (q.dip || 0) + .008 + .016 * k, hip: (q.hip || 0) + .018 * s, body: plus(q.body, [0, .03 * s, -.018 * s]), head: plus(q.head, [.024 * k - .012, .05 * si(b / 4), .025 * s]) });
  if (q.L && q.L[0] > 1.2) o.eL = sk.pose === 'hey' || sk.pose === 'salut' ? [.12, 1.42 + .17 * step(-.2, .4, si(b / 8)) * si(b)] : [.12 + .05 * k, 1.42 + .03 * s];
  if (q.R && q.R[0] > 1.2) o.eR = [.12 + .05 * k, 1.42 + .03 * s];
  return o; }; };
// Les mains qui tiennent quelque chose ne le lâchent jamais
function keepHold(R, p, b) {
  if (R.hold === 'mic') { const m = R.mic || MIC; return Object.assign({}, p, { hR: [m[0], m[1] + .018 * hit(b), ...m.slice(2)] }); }
  if (R.hold === 'guitar') return Object.assign({}, p, { hL: [NECKH[0] + .03 * si(b / 2), NECKH[1] - .012 * si(b / 2), ...NECKH.slice(2)], hR: [STRUM[0], STRUM[1] + .035 * si(b * 2), ...STRUM.slice(2)] });
  if (R.hold === 'pipes') return Object.assign({}, p, { hL: [-.64, .98 + .012 * hit(b), .66, .15, 1, .3, 1], hR: [.46, .74, .72, -.35, .85, .3, 1] });
  if (R.hold === 'deck') return Object.assign({}, p, { hL: [-.62 + .06 * si(b * 2), 1.24, .5, .2, .9, -.4, 1], hR: [.6, 1.24 + .03 * hit(b), .52 + .04 * si(b), -.2, .9, -.4, 1] });
  if (R.hold === 'baton') return Object.assign({}, p, { R: [1.6 + .25 * si(b), .4 + .15 * si(b / 2), 0] });
  return p;
}
function lerpPose(a, b, t) {
  const o = {}, n = k => { o[k] = mix(a[k] || 0, b[k] || 0, t); }, v = (k, d) => { const x = a[k] || d, y = b[k] || d; o[k] = d.map((q, i) => mix(x[i] ?? q, y[i] ?? q, t)); };
  ['x', 'y', 'turn', 'dip', 'hip', 'fl', 'fr'].forEach(n); ['body', 'head', 'L', 'R'].forEach(k => v(k, [0, 0, 0]));
  ['eL', 'eR'].forEach(k => { if (a[k] || b[k]) v(k, [.22, 0]); });
  ['hL', 'hR'].forEach(k => { if (!a[k] && !b[k]) return; const x = a[k] || [...b[k].slice(0, 6), 0], y = b[k] || [...a[k].slice(0, 6), 0]; o[k] = x.map((q, i) => mix(q ?? 1, y[i] ?? 1, t)); });
  return o;
}

window.PompePeople = { COSTUMES, TRUNKS, SHOULDER, HIPS, shapeOf, capHair, edge, locks, patch, wrinkle, LEG, MY, SHY, SHX, HANDK, TB, LAPEL, partsOf, peopleParts, CAST, AFTER, assemble, build, rigOf, applyPose, joint, POSES, DANCES, idleOf, keepHold, lerpPose, si, hit, flip, MIC, NECKH, STRUM, HIPL, HIPR, HEART, bodyParts, legParts, armParts, headParts, faceParts, glassParts, phoneParts, beardParts, capeParts, NECK, PROPS, HANDS, HOLDS, trunkOf, EY, EX, cells, hem, HY, LU, LF, HAIR, HATS, skullOf, frontZ, around, slope, poly, M, finish, tone, dark, pale, handField };
})();
