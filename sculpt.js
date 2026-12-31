/* ============================================
   Pompelup — atelier de sculpture
   Une forme = une fonction f(x, y, z) qui donne la distance à sa surface. Les unions douces font
   fondre les volumes entre eux (nez, oreilles, doigts, plis…) comme de l'argile ; un maillage lisse
   en est tiré, puis l'ombre des creux est calculée sommet par sommet par la carte graphique.
   ============================================ */
(() => {
'use strict';
const T = window.THREE; if (!T) return;
const sq = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, sin = Math.sin, cos = Math.cos;
const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- formes ---------- */
const smin = (a, b, k) => { const h = k - abs(a - b); return h > 0 ? min(a, b) - h * h / (4 * k) : min(a, b); };
const smax = (a, b, k) => -smin(-a, -b, k);
const ball = (cx, cy, cz, r) => (x, y, z) => { x -= cx; y -= cy; z -= cz; return sq(x * x + y * y + z * z) - r; };
const egg = (cx, cy, cz, a, b, c) => {
  const A = 1 / (a * a), B = 1 / (b * b), C = 1 / (c * c), m = min(a, b, c);
  return (x, y, z) => { x -= cx; y -= cy; z -= cz; const X = x * x * A, Y = y * y * B, Z = z * z * C, k0 = sq(X + Y + Z), k1 = sq(X * A + Y * B + Z * C); return k1 < 1e-6 ? -m : k0 * (k0 - 1) / k1; };
};
// Boîte aux arêtes rondes (a, b, c : demi-tailles, rayon compris)
const brick = (cx, cy, cz, a, b, c, r) => (x, y, z) => { const X = abs(x - cx) - a + r, Y = abs(y - cy) - b + r, Z = abs(z - cz) - c + r, u = max(X, 0), v = max(Y, 0), w = max(Z, 0); return sq(u * u + v * v + w * w) + min(max(X, Y, Z), 0) - r; };
// Bloc gonflé (super-ellipsoïde) : n carre la face, m carre la profondeur
const block = (cx, cy, cz, a, b, c, n = 4, m = 3) => (x, y, z) => {
  x = abs(x - cx); y = abs(y - cy); z = abs(z - cz);
  const q = ((((x / a) ** n + (y / b) ** n) ** (m / n)) + (z / c) ** m) ** (1 / m); if (q < 1e-4) return -min(a, b, c);
  return sq(x * x + y * y + z * z) * (1 - 1 / q);
};
// Boudin de a vers b, rayon r1 puis r2
const rod = (ax, ay, az, bx, by, bz, r1, r2 = r1) => {
  const X = bx - ax, Y = by - ay, Z = bz - az, l2 = X * X + Y * Y + Z * Z, rr = r1 - r2, a2 = l2 - rr * rr, il = 1 / l2, srr = Math.sign(rr) * rr * rr;
  return (x, y, z) => {
    x -= ax; y -= ay; z -= az;
    const t = x * X + y * Y + z * Z, s = t - l2, u = x * l2 - X * t, v = y * l2 - Y * t, w = z * l2 - Z * t, x2 = u * u + v * v + w * w, y2 = t * t * l2, z2 = s * s * l2, k = srr * x2;
    if (Math.sign(s) * a2 * z2 > k) return sq(x2 + z2) * il - r2;
    if (Math.sign(t) * a2 * y2 < k) return sq(x2 + y2) * il - r1;
    return (sq(x2 * a2 * il) + t * rr) * il - r1;
  };
};
// Anneau couché (axe y), R : grand rayon, r : épaisseur ; sx, sz l'aplatissent
const ring = (cx, cy, cz, R, r, sx = 1, sz = 1, sy = 1) => (x, y, z) => { x = (x - cx) / sx; y = (y - cy) / sy; z = (z - cz) / sz; const q = sq(x * x + z * z) - R; return (sq(q * q + y * y) - r) * min(sx, sz, sy, 1); };
// Suite de boudins le long d'une courbe : [[x, y, z, r], …]
const cord = (pts, k = .02) => { const S = pts.slice(1).map((b, i) => rod(pts[i][0], pts[i][1], pts[i][2], b[0], b[1], b[2], pts[i][3], b[3])); return S.length === 1 ? S[0] : join(k, ...S); };

/* ---------- assemblages ---------- */
const join = (k, ...F) => (x, y, z) => { let d = F[0](x, y, z); for (let i = 1; i < F.length; i++) d = smin(d, F[i](x, y, z), k); return d; };
const carve = (k, a, ...B) => (x, y, z) => { let d = a(x, y, z); for (const b of B) d = smax(d, -b(x, y, z), k); return d; };
const meet = (k, ...F) => (x, y, z) => { let d = F[0](x, y, z); for (let i = 1; i < F.length; i++) d = smax(d, F[i](x, y, z), k); return d; };
const twin = f => (x, y, z) => f(abs(x), y, z);
const puff = (f, r) => (x, y, z) => f(x, y, z) - r;
// Coque d'épaisseur e posée à la distance o de f
const shell = (f, o, e) => (x, y, z) => abs(f(x, y, z) - o) - e;
const bump = (f, g) => (x, y, z) => f(x, y, z) - g(x, y, z);
const move = (f, a, b, c) => (x, y, z) => f(x - a, y - b, z - c);
// Tourne f autour du point c (angles rx, ry, rz)
const spin = (f, rx, ry, rz, c = [0, 0, 0]) => {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).elements, [cx, cy, cz] = c;
  return (x, y, z) => { x -= cx; y -= cy; z -= cz; return f(m[0] * x + m[1] * y + m[2] * z + cx, m[4] * x + m[5] * y + m[6] * z + cy, m[8] * x + m[9] * y + m[10] * z + cz); };
};

/* ---------- bruit doux (relief, taches, plis) ---------- */
const hash = (i, j, k) => { let h = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); x -= i; y -= j; z -= k;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z), h = hash;
  return mix(mix(mix(h(i, j, k), h(i + 1, j, k), u), mix(h(i, j + 1, k), h(i + 1, j + 1, k), u), v), mix(mix(h(i, j, k + 1), h(i + 1, j, k + 1), u), mix(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}

/* ---------- maillage : filet de surface sur une grille creuse ----------
   box : [x0, y0, z0, x1, y1, z1], h : finesse, paint(x, y, z, nx, ny, nz) → [r, v, b, w] (teinte par sommet) */
function carveOut(f, box, h = .03, paint) {
  const [x0, y0, z0] = box, K = 4, N = [0, 1, 2].map(a => Math.ceil((box[a + 3] - box[a]) / h / K) * K + 1), [nx, ny, nz] = N, sy = nx, sz = nx * ny;
  const V = new Float32Array(nx * ny * nz).fill(1e9), cell = new Int32Array(nx * ny * nz).fill(-1), far = K * h * .866 * 1.7, pos = [], live = [];
  const at = (i, j, k) => { const q = i + j * sy + k * sz; let v = V[q]; if (v === 1e9) v = V[q] = f(x0 + i * h, y0 + j * h, z0 + k * h); return v; };
  for (let c = 0; c < nz - 1; c += K) for (let b = 0; b < ny - 1; b += K) for (let a = 0; a < nx - 1; a += K) {
    if (abs(f(x0 + (a + K / 2) * h, y0 + (b + K / 2) * h, z0 + (c + K / 2) * h)) > far) continue;
    for (let k = c; k < c + K; k++) for (let j = b; j < b + K; j++) for (let i = a; i < a + K; i++) {
      let n = 0, sx = 0, sy_ = 0, sz_ = 0; const v = [at(i, j, k), at(i + 1, j, k), at(i, j + 1, k), at(i + 1, j + 1, k), at(i, j, k + 1), at(i + 1, j, k + 1), at(i, j + 1, k + 1), at(i + 1, j + 1, k + 1)];
      const m = (v[0] < 0) + (v[1] < 0) + (v[2] < 0) + (v[3] < 0) + (v[4] < 0) + (v[5] < 0) + (v[6] < 0) + (v[7] < 0); if (m === 0 || m === 8) continue;
      for (let e = 0; e < 12; e++) { const p = EDGE[e][0], q = EDGE[e][1], A = v[p], B = v[q]; if ((A < 0) === (B < 0)) continue; const t = A / (A - B); n++; sx += (p & 1) + ((q & 1) - (p & 1)) * t; sy_ += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * t; sz_ += (p >> 2) + ((q >> 2) - (p >> 2)) * t; }
      cell[i + j * sy + k * sz] = pos.length / 3; live.push(i, j, k); pos.push(x0 + (i + sx / n) * h, y0 + (j + sy_ / n) * h, z0 + (k + sz_ / n) * h);
    }
  }
  // sommets ramenés pile sur la surface ; normale = pente du champ (ombrage parfaitement lisse)
  const n = pos.length / 3, P = new Float32Array(pos), Nn = new Float32Array(n * 3), e = h * .3;
  for (let i = 0; i < n; i++) {
    let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], gx = 0, gy = 1, gz = 0;
    for (let it = 0; it < 3; it++) {
      const a = f(x + e, y - e, z - e), b = f(x - e, y - e, z + e), c = f(x - e, y + e, z - e), d = f(x + e, y + e, z + e);
      gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d; const l = sq(gx * gx + gy * gy + gz * gz) || 1, s = l / (4 * e); gx /= l; gy /= l; gz /= l;
      if (it < 2) { const v = clamp((a + b + c + d) / 4 / s, -h * .6, h * .6); x -= gx * v; y -= gy * v; z -= gz * v; }
    }
    P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; Nn[i * 3] = gx; Nn[i * 3 + 1] = gy; Nn[i * 3 + 2] = gz;
  }
  // une facette par arête qui traverse la surface
  const I = [], quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    const D = (p, q) => (P[p * 3] - P[q * 3]) ** 2 + (P[p * 3 + 1] - P[q * 3 + 1]) ** 2 + (P[p * 3 + 2] - P[q * 3 + 2]) ** 2, t = D(a, c) <= D(b, d) ? [a, b, c, a, c, d] : [a, b, d, b, c, d];
    if (flip) I.push(t[0], t[2], t[1], t[3], t[5], t[4]); else I.push(...t);
  };
  for (let q = 0; q < live.length; q += 3) {
    const i = live[q], j = live[q + 1], k = live[q + 2], o = i + j * sy + k * sz, s = V[o] < 0;
    if (j && k && i < nx - 1 && (V[o + 1] < 0) !== s) quad(cell[o], cell[o - sy], cell[o - sy - sz], cell[o - sz], !s);
    if (i && k && j < ny - 1 && (V[o + sy] < 0) !== s) quad(cell[o], cell[o - sz], cell[o - 1 - sz], cell[o - 1], !s);
    if (i && j && k < nz - 1 && (V[o + sz] < 0) !== s) quad(cell[o], cell[o - 1], cell[o - 1 - sy], cell[o - sy], !s);
  }
  const tint = new Float32Array(n * 4).fill(1);
  if (paint) for (let i = 0; i < n; i++) { const c = paint(P[i * 3], P[i * 3 + 1], P[i * 3 + 2], Nn[i * 3], Nn[i * 3 + 1], Nn[i * 3 + 2]); tint[i * 4] = c[0]; tint[i * 4 + 1] = c[1]; tint[i * 4 + 2] = c[2]; tint[i * 4 + 3] = c[3] ?? 1; }
  return { P, N: Nn, tint, I: n > 65535 ? new Uint32Array(I) : new Uint16Array(I) };
}
// Le calcul (carveOut) peut se faire en arrière-plan ; ceci en fait une géométrie affichable
function solid(a) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a.P, 3)); g.setAttribute('normal', new T.BufferAttribute(a.N, 3)); g.setAttribute('tint', new T.BufferAttribute(a.tint, 4)); g.setIndex(new T.BufferAttribute(a.I, 1));
  return g;
}
const sculpt = (f, box, h, paint) => solid(carveOut(f, box, h, paint));
const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];

/* ---------- lumière de plein air ----------
   Un soleil doux, un ciel qui remplit les ombres, le sol qui renvoie sa couleur. */
const SKY = {
  jour: { sun: ['#FFF4E6', 1.95], dir: [-.46, .66, .82], sky: ['#CFE0FF', .8], hor: ['#F2F2F2', .62], sol: ['#E2B092', .56], rim: ['#DCEBFF', .55], fill: ['#FFEFE4', .26], expo: 1.04 },
  soir: { sun: ['#FFDDB8', 1.88], dir: [-.62, .56, .7], sky: ['#BDB4EC', .66], hor: ['#FFE2D0', .58], sol: ['#D8A284', .5], rim: ['#FFB98C', .8], fill: ['#FFBE98', .28], expo: 1.02 },
  nuit: { sun: ['#DCE4FF', 1.36], dir: [-.45, .72, .7], sky: ['#94A6F0', .54], hor: ['#A6A6CE', .53], sol: ['#B07C5E', .42], rim: ['#FFB066', 1], fill: ['#FFB47C', .62], expo: 1 },
};
const lin = c => new T.Color(c).convertSRGBToLinear();
const ENV = { uSunCol: { value: new T.Vector3() }, uSky: { value: new T.Vector3() }, uHor: { value: new T.Vector3() }, uSol: { value: new T.Vector3() }, uRim: { value: new T.Vector3() }, uFill: { value: new T.Vector3() }, uExpo: { value: 1 }, uSoft: { value: 6 }, uTime: { value: 0 } };
function daylight(heure) {
  const L = SKY[heure] || SKY.jour, set = (u, [c, k]) => { const q = lin(c); u.value.set(q.r * k, q.g * k, q.b * k); };
  set(ENV.uSunCol, L.sun); set(ENV.uSky, L.sky); set(ENV.uHor, L.hor); set(ENV.uSol, L.sol); set(ENV.uRim, L.rim); set(ENV.uFill, L.fill); ENV.uExpo.value = L.expo;
  return L;
}

/* ---------- matières ----------
   sss : lumière qui traverse (peau) ; rough : rugosité ; metal ; sheen : duvet du tissu ; grain : [échelle, force] */
const VERT = `
#include <common>
#include <shadowmap_pars_vertex>
attribute vec4 tint; attribute float ao;
varying vec3 vN, vP, vO, vUp; varying vec4 vTint; varying float vAo;
#ifdef HAIRLINE
varying vec3 vNo;
#endif
void main() {
  vO = position; vTint = tint; vAo = ao;
  vec3 objectNormal = normal, transformed = position;
  vec3 transformedNormal = normalize(normalMatrix * objectNormal);
  vN = transformedNormal; vUp = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.);
  vec4 mvPosition = viewMatrix * worldPosition; vP = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <shadowmap_vertex>
}`;
const FRAG = `
#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
uniform vec3 uBase, uSunCol, uSky, uHor, uSol, uRim, uFill, uSheenCol, uGrain;
uniform float uSss, uRough, uMetal, uSheen, uExpo, uSoft, uTime, uGlow, uSpec, uAlpha;
varying vec3 vN, vP, vO, vUp; varying vec4 vTint; varying float vAo;
uniform mat3 normalMatrix;
vec3 toView(vec3 n) { return normalize(normalMatrix * n); }
float h3(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z) * 2. - 1.; }
// Ombre du soleil : 16 prises en spirale, bord large et doux
float sunShade(vec3 N, vec3 Ls) {
  #if NUM_DIR_LIGHT_SHADOWS > 0
    DirectionalLightShadow S = directionalLightShadows[0]; vec4 c = vDirectionalShadowCoord[0]; vec3 q = c.xyz / c.w; q.z += S.shadowBias;
    if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1. || q.z > 1.) return 1.;
    vec2 tx = uSoft / S.shadowMapSize; float a = h3(vec3(gl_FragCoord.xy, 1.)) * 6.2832, s = 0.;
    for (int k = 0; k < 16; k++) { float r = sqrt((float(k) + .5) / 16.), t = a + float(k) * 2.39996; s += texture2DCompare(directionalShadowMap[0], q.xy + vec2(cos(t), sin(t)) * r * tx, q.z); }
    return s / 16.;
  #else
    return 1.;
  #endif
}
// Ciel vu dans un reflet : dégradé, soleil voilé, sol
vec3 heaven(vec3 d, float up, float rough) {
  vec3 c = mix(uSol * .8, uHor * 1.25, smoothstep(-.25 - rough * .5, .12 + rough * .5, up)); return mix(c, uSky * 1.35, smoothstep(.05, .9, up));
}
// Pour les métaux : horizon net, sol sombre, nuages clairs (en repère écran)
vec3 shine(vec3 d, float up, float rough) {
  float b = .04 + rough * .55; vec3 c = mix(vec3(.16, .11, .1) + uSol * .25, uHor * 1.1, smoothstep(-b, b, up + .06)); c = mix(c, uSky * .95, smoothstep(.1, .85, up)); c *= mix(.62, 1., smoothstep(-.9, .4, up));
  c += uSunCol * .95 * smoothstep(.34 + b, .1, length(vec2(d.x + .5, d.y - .55))) + uHor * 1.1 * smoothstep(.06 + b, .0, abs(d.x - .66) - .06) * smoothstep(.1 + b, .0, abs(d.y - .15) - .42); return c;
}
${''}
// Courbe douce : les clairs s'arrondissent sans brûler, les couleurs restent franches
vec3 film(vec3 x) { x *= uExpo; x = x * (1. + x / 7.) / (1. + x); float l = dot(x, vec3(.3, .55, .15)); x = clamp(mix(vec3(l), x, 1.06), 0., 1.); return mix(x, x * x * (3. - 2. * x), .22); }
void main() {
  vec3 N = normalize(vN), V = normalize(vP); if (!gl_FrontFacing) N = -N;
  vec3 up = normalize(vUp), Ls = directionalLights[0].direction;
  vec3 alb = uBase * vTint.rgb; float rough = uRough, ao = clamp(vAo, 0., 1.);
  // grain : petites variations de teinte et de relief, dans la matière elle-même
  if (uGrain.y > 0.) { vec3 g = vO * uGrain.x; float n = n3(g) * .6 + n3(g * 2.7) * .4;
    alb *= 1. + n * uGrain.y; vec3 dg = vec3(n3(g + 7.1), n3(g + 3.7), n3(g + 11.3)); N = normalize(N + normalMatrix * dg * uGrain.z); }
  DETAIL
  float nv = clamp(dot(N, V), 0., 1.), nu = dot(N, up);
  // ciel et sol, retenus dans les creux ; sur la peau, l'ombre reste chaude
  vec3 amb = mix(uSol, uHor, smoothstep(-.95, .15, nu)); amb = mix(amb, uSky, smoothstep(-.1, 1., nu) * .8);
  vec3 A = 2.0404 * alb - .3324, B = -4.7951 * alb + .6417, C = 2.7552 * alb + .6903, aoc = max(vec3(ao), ((ao * A + B) * ao + C) * ao);
  aoc = mix(aoc, pow(aoc, vec3(.62, .98, 1.12)), uSss);
  // soleil : la lumière contourne la forme ; dans la peau, le rouge va plus loin
  float nl = dot(N, Ls), sh = sunShade(N, Ls);
  vec3 w = mix(vec3(.12), vec3(.46, .24, .16), uSss), dif = clamp((nl + w) / (1. + w), 0., 1.); dif *= mix(vec3(1.), dif, .35);
  vec3 shc = mix(vec3(sh), vec3(pow(sh, .5), pow(sh, .85), sh), uSss);
  vec3 fillD = normalize(vec3(.75, .1, .55)); float fl = clamp(dot(N, fillD) * .6 + .4, 0., 1.);
  vec3 light = amb * aoc + uSunCol * dif * shc * mix(1., ao, .35) + uFill * fl * fl * aoc;
  vec3 col = alb * light * (1. - uMetal);
  // duvet : bord éclairé par le ciel
  float fr = pow(1. - nv, 3.2);
  col += (uSheenCol * uSheen + uRim * .05) * fr * (.35 + .65 * smoothstep(-.6, .8, nu)) * ao * (uHor + uSky) * .55;
  // reflet du soleil et du ciel
  vec3 H = normalize(Ls + V), R = reflect(-V, N); float nh = clamp(dot(N, H), 0., 1.), a = rough * rough, a2 = a * a, dn = nh * nh * (a2 - 1.) + 1., D = a2 / (3.1416 * dn * dn), k = (rough + 1.) * (rough + 1.) / 8., G = 1. / ((nv * (1. - k) + k) * (max(nl, 0.) * (1. - k) + k) * 4.);
  vec3 F0 = mix(vec3(.035 * uSpec), alb, uMetal), F = F0 + (1. - F0) * pow(1. - clamp(dot(H, V), 0., 1.), 5.) * (1. - rough * .6);
  col += uSunCol * F * D * G * max(nl, 0.) * sh * .9;
  // contre-jour : un liseré de lumière détache le personnage du décor
  float back = clamp(dot(N, normalize(vec3(.72, .34, -.62))), 0., 1.) + .8 * clamp(dot(N, normalize(vec3(-.8, .3, -.5))), 0., 1.); col += uRim * (alb * .8 + .12) * pow(1. - nv, 2.2) * smoothstep(.0, .75, back) * mix(ao, 1., .3) * 1.5;
  float f5 = pow(1. - nv, 5.); vec3 Fe = F0 + (max(vec3(1. - rough), F0) - F0) * f5;
  float ru = dot(R, up); col += mix(mix(shine(R, ru, rough) * .8, heaven(R, ru, rough), smoothstep(.1, .45, rough)) * mix(1., .26, smoothstep(.25, .8, rough)), shine(R, ru, rough) * 1.15, uMetal) * Fe * mix(ao, 1., .25);
  col += alb * uGlow;
  EXTRA
  gl_FragColor = vec4(pow(film(col), vec3(1. / 2.2)), uAlpha < 1. ? mix(uAlpha, 1., pow(1. - nv, 2.5)) : 1.);   // une matière translucide devient opaque sur les bords
}`;
const KINDS = {};   // motifs supplémentaires : { nom: { detail, extra, pars } }
function clay(color, o = {}) {
  const k = KINDS[o.kind] || {}, m = new T.ShaderMaterial({
    uniforms: Object.assign(T.UniformsUtils.clone(T.UniformsLib.lights), {
      uBase: { value: lin(color) }, uSss: { value: o.sss || 0 }, uRough: { value: o.rough ?? .8 }, uMetal: { value: o.metal || 0 }, uSheen: { value: o.sheen || 0 }, uSheenCol: { value: lin(o.sheenColor || color).multiplyScalar(1.6).lerp(new T.Color(1, 1, 1), .16) },
      uGrain: { value: new T.Vector3(...(o.grain || [1, 0, 0])) }, uGlow: { value: o.glow || 0 }, uSpec: { value: o.spec ?? 1 }, uAlpha: { value: o.alpha ?? 1 },
    }, ENV, k.uniforms ? k.uniforms(o) : {}),
    vertexShader: VERT, fragmentShader: (k.pars || '') + FRAG.replace('DETAIL', k.detail || '').replace('EXTRA', k.extra || ''), lights: true, side: o.side || T.FrontSide, transparent: o.alpha < 1,
  });
  m.defaultAttributeValues = { tint: [1, 1, 1, 1], ao: [1], color: [1, 1, 1], uv: [0, 0], uv2: [0, 0] };
  m.userData.clay = true;
  return m;
}

/* ---------- ombre des creux, calculée par la carte graphique ----------
   On regarde le personnage depuis de nombreuses directions ; chaque sommet compte combien de ciel il voit. */
let AO = null;
function occlusion(r, root, o = {}) {
  const meshes = []; root.updateMatrixWorld(true);
  root.traverse(m => { if (m.isMesh && m.geometry && !m.userData.noAo && m.visible) meshes.push(m); });
  const list = meshes.filter(m => m.material.userData && m.material.userData.clay), total = list.reduce((a, m) => a + m.geometry.attributes.position.count, 0); if (!total) return;
  const W = 256, H = Math.ceil(total / W), pos = new Float32Array(W * H * 4), nor = new Float32Array(W * H * 4), v = new T.Vector3(), nm = new T.Matrix3(), box = new T.Box3(); let q = 0;
  for (const m of list) { const P = m.geometry.attributes.position, N = m.geometry.attributes.normal; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++, q++) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); box.expandByPoint(v); pos[q * 4] = v.x; pos[q * 4 + 1] = v.y; pos[q * 4 + 2] = v.z; pos[q * 4 + 3] = 1; v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[q * 4] = v.x; nor[q * 4 + 1] = v.y; nor[q * 4 + 2] = v.z; } }
  const tex = d => { const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; return t; }, tp = tex(pos), tn = tex(nor);
  if (!AO) {
    const S = 512, rt = new T.WebGLRenderTarget(S, S, { minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    AO = { S, rt, depth: new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), scene: new T.Scene(), flat: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
    AO.mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendEquation: T.AddEquation, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor,
      uniforms: { tP: { value: null }, tN: { value: null }, tD: { value: null }, uM: { value: new T.Matrix4() }, uD: { value: new T.Vector3() }, uW: { value: 1 }, uB: { value: .01 }, uPx: { value: 1 / S } },
      vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: `#include <packing>
        varying vec2 vU; uniform sampler2D tP, tN, tD; uniform mat4 uM; uniform vec3 uD; uniform float uW, uB, uPx;
        void main() { vec4 p = texture2D(tP, vU); vec3 n = texture2D(tN, vU).xyz; float c = dot(n, uD); if (p.w < .5 || c <= 0.) { gl_FragColor = vec4(0.); return; }
          vec4 q = uM * vec4(p.xyz + n * uB, 1.); vec2 u = q.xy * .5 + .5; float z = q.z * .5 + .5, s = 0.;
          for (int i = 0; i < 4; i++) { vec2 o = (vec2(mod(float(i), 2.), floor(float(i) * .5)) - .5) * uPx * 1.5; s += step(z, unpackRGBAToDepth(texture2D(tD, u + o)) + .0015); }
          gl_FragColor = vec4(c * uW * s * .25, c * uW, 0., 1.); }` });
    AO.scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), AO.mat)); AO.scene.children[0].frustumCulled = false;
  }
  const n = o.n || 72, acc = new T.WebGLRenderTarget(W, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, type: T.HalfFloatType, format: T.RGBAFormat, depthBuffer: false });
  const c = box.getCenter(new T.Vector3()), R = box.getSize(new T.Vector3()).length() / 2 + .02, was = r.getRenderTarget(), wasClear = r.getClearColor(new T.Color()), wasA = r.getClearAlpha(), auto = r.autoClear, sm = r.shadowMap.enabled;
  const parent = root.parent, holder = new T.Scene(); holder.overrideMaterial = AO.depth; holder.add(root); r.shadowMap.enabled = false;
  const off = []; root.traverse(m => { if (m.isMesh && (m.userData.noAo || m.material.transparent) && m.visible) { m.visible = false; off.push(m); } });
  const cam = AO.cam; cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.near = 0; cam.far = 2 * R; cam.updateProjectionMatrix();
  r.setRenderTarget(acc); r.setClearColor(0, 0); r.clear();
  const U = AO.mat.uniforms; U.tP.value = tp; U.tN.value = tn; U.tD.value = AO.rt.texture; U.uB.value = o.bias ?? .012;
  for (let k = 0; k < n; k++) {
    // directions réparties sur la sphère (spirale) ; le sol renvoie un peu de lumière par-dessous
    const y = 1 - 2 * (k + .5) / n, s = sq(1 - y * y), a = k * 2.39996, d = U.uD.value.set(cos(a) * s, y, sin(a) * s);
    cam.position.copy(c).addScaledVector(d, R); cam.up.set(0, abs(y) > .98 ? 0 : 1, abs(y) > .98 ? 1 : 0); cam.lookAt(c); cam.updateMatrixWorld(true);
    r.setRenderTarget(AO.rt); r.setClearColor(0xffffff, 1); r.autoClear = true; r.render(holder, cam);
    U.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); U.uW.value = (y > 0 ? 1 : .55) * 4 / n;
    r.setRenderTarget(acc); r.autoClear = false; r.render(AO.scene, AO.flat);
  }
  r.autoClear = auto;
  // relecture en octets, puis un nombre par sommet
  const out = new T.WebGLRenderTarget(W, H, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
  if (!AO.copy) AO.copy = new T.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null } }, vertexShader: AO.mat.vertexShader, fragmentShader: 'varying vec2 vU; uniform sampler2D t; void main() { vec4 c = texture2D(t, vU); gl_FragColor = vec4(vec3(clamp(c.r / max(c.g, .001), 0., 1.)), 1.); }' });
  const pl = AO.scene.children[0]; pl.material = AO.copy; AO.copy.uniforms.t.value = acc.texture; r.setRenderTarget(out); r.setClearColor(0, 1); r.clear(); r.render(AO.scene, AO.flat); pl.material = AO.mat;
  const px = new Uint8Array(W * H * 4); r.readRenderTargetPixels(out, 0, 0, W, H, px); q = 0;
  for (const m of list) { const N = m.geometry.attributes.position.count, A = new Float32Array(N); for (let i = 0; i < N; i++, q++) A[i] = Math.pow(px[q * 4] / 255, o.gamma ?? 1.15); m.geometry.setAttribute('ao', new T.BufferAttribute(A, 1)); }
  off.forEach(m => { m.visible = true; }); holder.remove(root); if (parent) parent.add(root); r.setRenderTarget(was); r.setClearColor(wasClear, wasA); r.shadowMap.enabled = sm;
  [tp, tn, acc, out].forEach(t => t.dispose());
}

window.PompeSculpt = { T, smin, smax, ball, egg, brick, block, rod, ring, cord, join, carve, meet, twin, puff, shell, bump, move, spin, noise, hash, sculpt, carveOut, solid, clamp, mix, step, clay, KINDS, ENV, SKY, daylight, occlusion, lin };
})();
