/* ============================================
   Pompelup — intérieur du camping-car : le salon d'attente du multijoueur (HORS LIGNE : jamais chargé par les joueurs)
   Vu depuis le tableau de bord : des rangées de sièges de chaque côté de l'allée, la porte au fond, le paysage par les fenêtres.
   1 unité = 1 unité des personnages. Caméra et emplacement des sièges : lobby.js (le jeu y pose les joueurs).
   Les images sont fabriquées par scripts/render-scenes.cjs, famille « salon ».
   ============================================ */
(() => {
'use strict';
const { T, V3, clay, paintM, glow, G, ext, rr, soft, lin, rng, mesh, sph, cyl, tor, rbox, lathe, taper, capsule3, mix, shade, record, bulbs, shoot, bloom, chromeM, url, SHOTS } = window.Scenes, PI = Math.PI;
const { PLACE, ALLEE, RANG, MARCHE, vue, FOND, bande, cadrePorte } = window.PompeLobby;

/* ---------- l'ambiance de chaque camping-car ---------- */
// Motifs des tissus : « v » suit le dossier puis l'assise, sans rupture
const rgb = c => { const q = lin(c); return `vec3(${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)})`; }, UV = 'float u = vWp.x, v = vWp.y - vWp.z;';
const MOTIF = {
  ecossais: (c1, c2) => ({ key: 'eco' + c1, glsl: `${UV} float px = fract(u * .9756 + .5), py = fract(v * .9756); diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(c1)}, (step(.3, px) * step(px, .62) + step(.3, py) * step(py, .62)) * .4); diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(c2)}, clamp(step(abs(px - .8), .022) + step(abs(py - .8), .022), 0., 1.) * .8);` }),
  zebre: () => ({ key: 'zeb2', glsl: `${UV} float q = v * 1.75 + sin(u * 2.6) * .42 + fb(vWp * 1.3) * 1.5; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02, .017, .02), smoothstep(.255, .3, abs(fract(q) - .5)));` }),
  fleurs: (c1, c2) => ({ key: 'fl' + c1, glsl: `${UV} vec2 g = vec2(u, v) * 1.463; vec2 c = fract(g) - .5, id = floor(g); float k = mod(id.x + id.y, 2.), an = atan(c.y, c.x), r = length(c), f = .33 + .085 * cos(an * 5.); diffuseColor.rgb = mix(diffuseColor.rgb, mix(${rgb(c1)}, ${rgb(c2)}, k), 1. - smoothstep(f - .02, f + .02, r)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(${rgb(c2)}, ${rgb(c1)}, k), 1. - smoothstep(.1, .125, r));` }),
  etoiles: () => ({ key: 'eto2', glsl: `${UV} vec2 g = vec2(u, v) * 3.1, ce = floor(g); float hh = h3(vec3(ce, 7.)), h2 = h3(vec3(ce, 3.)); vec2 fr = fract(g) - .5 - vec2(hh - .5, h2 - .5) * .5; float an = atan(fr.y, fr.x), rr = length(fr) / (.72 + .4 * cos(an * 5.)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(1., .86, .45), vec3(.75, .95, 1.), step(.5, h2)), step(.45, hh) * (1. - smoothstep(.09 + .08 * h2, .115 + .08 * h2, rr)));` }),
  rayures: (c, n = 2.4) => ({ key: 'ray' + c + n, glsl: `diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(c)}, step(.5, fract(vWp.y * ${n.toFixed(2)})));` }),
  vichy: c => ({ key: 'vi' + c, glsl: `diffuseColor.rgb = mix(${rgb(c)}, diffuseColor.rgb, .5 * (step(.5, fract((vWp.x + vWp.z) * 3.1)) + step(.5, fract(vWp.y * 3.1))));` }),
  damier: (c, n = .975) => ({ key: 'da' + c + n, glsl: `diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(c)}, mod(floor(vWp.x * ${n.toFixed(3)}) + floor((vWp.z - vWp.y) * ${n.toFixed(3)}), 2.));` }),
  leopard: () => ({ key: 'leo', glsl: `${UV} vec2 g = vec2(u, v) * 3.6, ce = floor(g); vec2 fr = fract(g) - .5 - (vec2(h3(vec3(ce, 1.)), h3(vec3(ce, 2.))) - .5) * .34; float rr = length(fr) + (fb(vec3(g * 2.4, 4.)) - .5) * .3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .03, .012), 1. - smoothstep(.31, .35, rr)); diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb('#C07A2A')}, 1. - smoothstep(.17, .21, rr));` }),
};
// Petits objets : posés sur le rebord des fenêtres, accrochés au mur du fond ou pendus au plafond
const OBJ = {
  cactus: () => { const g = new T.Group(), v = clay('#4E9A55', { bump: .3, scale: 6 }), f = clay('#FF6FA5'); g.add(mesh(cyl(.26, .2, .36, 28), clay('#D9743A'), [0, .18, 0]), mesh(cyl(.3, .3, .09, 28), clay('#C4622C'), [0, .36, 0]), mesh(sph(.2, 24, 18), v, [0, .72, 0], null, [1, 1.9, 1]), mesh(taper([[.1, .62, .02], [.34, .66, .02], [.36, .92, .02]], .085, .075, 16, 12), v), mesh(taper([[-.1, .78, .02], [-.32, .8, .02], [-.33, 1.02, .02]], .075, .065, 16, 12), v), mesh(sph(.08, 14, 10), f, [0, 1.1, .02])); return g; },
  radio: (c = '#FFB92E') => { const g = new T.Group(), m = paintM(c), n = clay('#2A2230'), k = chromeM(); g.add(mesh(rbox(1.1, .66, .36, .1, 6), m, [0, .36, 0]), mesh(cyl(.21, .21, .05, 32), n, [-.27, .36, .19], [PI / 2, 0, 0]), mesh(tor(.21, .03, 10, 32), k, [-.27, .36, .2]), mesh(rbox(.42, .2, .05, .03), clay('#FFF1D8'), [.26, .45, .19]), mesh(sph(.055, 14, 10), k, [.14, .2, .2]), mesh(sph(.055, 14, 10), k, [.36, .2, .2]), mesh(taper([[-.4, .68, 0], [-.34, .9, 0], [.34, .9, 0], [.4, .68, 0]], .035, .035, 24, 10, .3), k), mesh(capsule3(.015, [.46, .68, -.05], [.72, 1.25, -.05]), k)); return g; },
  planche: (c1, c2) => G(mesh(sph(1, 36, 28), paintM(c1), [0, 1.6, 0], null, [.36, 1.6, .07]), mesh(sph(1, 30, 20), paintM(c2), [0, 1.6, .025], null, [.1, 1.45, .06])),
  bouee: (r = .56) => { const g = new T.Group(); for (let k = 0; k < 8; k++) g.add(mesh(new T.TorusGeometry(r, .17, 16, 10, PI / 4 + .01), paintM(k % 2 ? '#E3262E' : '#FFFFFF'), null, [0, 0, k * PI / 4])); g.add(mesh(tor(r + .17, .025, 8, 48), clay('#F3E6C8'))); return g; },
  aileron: () => { const q = new T.Shape(); q.moveTo(-.5, 0); q.quadraticCurveTo(-.1, .5, .42, .86); q.quadraticCurveTo(.26, .4, .46, 0); q.closePath(); return G(mesh(ext(q, .1, .05, 4), paintM('#5C9DBE'), [0, 0, -.05])); },
  lave: (c1, c2) => { const g = new T.Group(), m = chromeM(); g.add(mesh(lathe([[.0, 0], [.24, 0], [.15, .26], [.17, .34]]), m), mesh(lathe([[.16, .33], [.2, .5], [.11, 1.08]]), glow(c1, 1.1)), mesh(sph(.1, 18, 14), glow(c2, 1.8), [.02, .56, .12], null, [1, 1.3, 1]), mesh(sph(.07, 18, 14), glow(c2, 1.8), [-.03, .82, .09]), mesh(cyl(.06, .12, .16, 24), m, [0, 1.15, 0])); return g; },
  enceinte: c => { const g = new T.Group(), n = clay('#17112A'); g.add(mesh(rbox(.74, 1.06, .5, .07), n, [0, .53, 0])); [[.3, .25], [.78, .15]].forEach(([y, r]) => g.add(mesh(tor(r, .035, 10, 36), glow(c, 1.5), [0, y, .27]), mesh(sph(r * .8, 24, 16), clay('#3A3060'), [0, y, .22], null, [1, 1, .35]))); return g; },
  boule: r => { const g = new T.IcosahedronGeometry(r, 4), q = new T.MeshStandardMaterial({ color: lin('#E6E9FF'), roughness: .25, metalness: .25, flatShading: true }); return G(mesh(g, q), mesh(capsule3(.02, [0, r, 0], [0, r + 1.4, 0]), chromeM())); },
  flocon: (r, c = '#F4FBFF') => { const g = new T.Group(), m = glow(c, .95); for (let k = 0; k < 3; k++) { const a = k * PI / 3, x = Math.cos(a) * r, y = Math.sin(a) * r; g.add(mesh(capsule3(.045, [-x, -y, 0], [x, y, 0]), m)); [-1, 1].forEach(s => [-1, 1].forEach(t => g.add(mesh(capsule3(.032, [x * .55 * s, y * .55 * s, 0], [(Math.cos(a + t * .5) * r * .86) * s, (Math.sin(a + t * .5) * r * .86) * s, 0]), m)))); } g.add(mesh(capsule3(.012, [0, r, 0], [0, r + 2, 0]), clay('#DCE9F5'))); return g; },
  damier: (w, h) => G(mesh(rbox(w, h, .05, .02), clay('#F7F3EA', Object.assign({ bump: .1, vary: .03 }, { key: 'drap', glsl: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.018), mod(floor(vWp.x * 4.) + floor(vWp.y * 4.), 2.));` })), [0, 0, 0])),
  pneu: (r = .5) => G(mesh(tor(r, r * .36, 18, 48), clay('#242024', { bump: .5, scale: 9 })), mesh(tor(r * .72, r * .07, 10, 40), clay('#F4EFE6'), [0, 0, r * .3])),
  palme: (s = 1) => { const g = new T.Group(), m = clay('#4E9A4C', { bump: .3, scale: 5 }), m2 = clay('#3B8143', { bump: .3, scale: 5 }); for (let k = 0; k < 7; k++) { const a = -1.25 + k * .42, l = 1.5 - Math.abs(k - 3) * .12; g.add(mesh(taper([[0, 0, 0], [Math.sin(a) * l * .5, Math.cos(a) * l * .62, .12], [Math.sin(a) * l * 1.05, Math.cos(a) * l * .72, .3]], .13, .02, 18, 10, .1), k % 2 ? m : m2, null, null, [1, 1, .5])); } g.add(mesh(cyl(.32, .25, .5, 28), clay('#D9A25C', { bump: .5, scale: 9 }), [0, -.2, 0])); g.scale.setScalar(s); return g; },
  jumelles: () => { const g = new T.Group(), n = clay('#3A2F28'); [-1, 1].forEach(s => g.add(mesh(cyl(.13, .17, .5, 28), n, [s * .18, .18, .05], [PI / 2 - .1, 0, 0]), mesh(tor(.165, .03, 10, 28), chromeM(), [s * .18, .2, .3]))); g.add(mesh(rbox(.26, .14, .26, .04), n, [0, .2, 0])); return g; },
  sauce: c => { const m = paintM(c, { rough: .35 }); return G(mesh(lathe([[0, 0], [.22, 0], [.24, .12], [.24, .56], [.12, .76]]), m), mesh(taper([[0, .74, 0], [0, .92, 0], [0, 1.12, 0]], .08, .025, 12, 14), clay('#FFFFFF'))); },
  soda: () => G(mesh(cyl(.3, .22, .82, 32), clay('#FFFFFF', { bump: .05, key: 'soda', glsl: `diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb('#D7332A')}, step(.5, fract(atan(vWp.x, vWp.z + 20.) * 90.)));` }), [0, .41, 0]), mesh(cyl(.32, .32, .07, 32), clay('#F4F4F4'), [0, .85, 0]), mesh(capsule3(.04, [.05, .8, 0], [.16, 1.35, .04]), paintM('#FFD24A'))),
  neonBurger: () => { const g = new T.Group(); g.add(mesh(rbox(1.86, 1.5, .1, .05), clay('#2A2226'), [0, .05, -.14])); const t = (P, c, k = 1.8) => g.add(mesh(taper(P, .045, .045, 40, 10, .25), glow(c, k))); t([[-.62, .1, 0], [-.58, .42, 0], [0, .62, 0], [.58, .42, 0], [.62, .1, 0]], '#FFB03A'); t([[-.66, -.04, 0], [-.33, .06, 0], [0, -.06, 0], [.33, .06, 0], [.66, -.04, 0]], '#7CFF6B'); t([[-.62, -.2, 0], [.62, -.2, 0]], '#FF5A3A'); t([[-.6, -.34, 0], [-.5, -.52, 0], [.5, -.52, 0], [.6, -.34, 0]], '#FFB03A'); return g; },
  planete: (r, c, ring, h = 1.6) => { const g = new T.Group(); g.add(mesh(sph(r, 36, 26), clay(c, { bump: .35, scale: 5, vary: .25 })), mesh(capsule3(.012, [0, r, 0], [0, r + h, 0]), chromeM())); if (ring) { const q = mesh(tor(r * 1.65, r * .1, 10, 56), glow(ring, .9), null, [1.25, .25, 0], [1, 1, .4]); g.add(q); } return g; },
  casque: () => G(mesh(sph(.42, 36, 26), paintM('#FFFFFF', { rough: .3 }), [0, .42, 0]), mesh(sph(.36, 36, 24), new T.MeshStandardMaterial({ color: lin('#F2A33A'), roughness: .15, metalness: .3 }), [0, .44, .12], null, [1, .82, 1]), mesh(cyl(.34, .36, .12, 32), paintM('#C9CFE6'), [0, .05, 0])),
  lustre: () => { const g = new T.Group(), o = new T.MeshStandardMaterial({ color: lin('#FFC63A'), roughness: .28, metalness: .4 }); g.add(mesh(capsule3(.035, [0, 0, 0], [0, 1.5, 0]), o), mesh(sph(.16, 24, 18), o, [0, .05, 0]), mesh(tor(.62, .045, 12, 48), o, [0, .12, 0], [PI / 2, 0, 0])); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2, x = Math.cos(a) * .62, z = Math.sin(a) * .62; g.add(mesh(cyl(.05, .05, .22, 12), clay('#FFF8E8'), [x, .28, z]), mesh(sph(.055, 14, 12), glow('#FFD98A', 2.4), [x, .45, z], null, [.8, 1.5, .8]), mesh(sph(.05, 12, 10), new T.MeshStandardMaterial({ color: lin('#FFFFFF'), roughness: .1 }), [x, 0, z], null, [.8, 1.5, .8])); } return g; },
  couronneOr: () => { const g = new T.Group(), o = new T.MeshStandardMaterial({ color: lin('#FFC22E'), roughness: .26, metalness: .4 }); g.add(mesh(cyl(.42, .38, .24, 40, true), o, [0, .12, 0]), mesh(tor(.39, .05, 12, 44), o, [0, .02, 0], [PI / 2, 0, 0])); for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2; g.add(mesh(new T.ConeGeometry(.12, .34, 16), o, [Math.cos(a) * .41, .36, Math.sin(a) * .41]), mesh(sph(.055, 14, 10), k % 2 ? paintM('#E3123C', { rough: .2 }) : paintM('#2F7BFF', { rough: .2 }), [Math.cos(a) * .42, .13, Math.sin(a) * .42])); } o.side = T.DoubleSide; return g; },
  sapin: () => { const g = new T.Group(), v = ['#1E7A46', '#23894F', '#2A9A5A'], b = ['#E3262E', '#FFD23F', '#3CC8FF', '#FF6FA5']; for (let k = 0; k < 4; k++) { const r = .62 - k * .13, c = new T.ConeGeometry(r, .62, 24, 3); g.add(mesh(c, clay(v[k % 3], { bump: .5, scale: 7 }), [0, .55 + k * .34, 0])); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 + k * .7; g.add(mesh(sph(.065, 14, 10), glow(b[(i + k) % 4], .85), [Math.cos(a) * r * .86, .34 + k * .34, Math.sin(a) * r * .86])); } } g.add(mesh(cyl(.22, .18, .3, 20), clay('#D6232F'), [0, .12, 0])); const e = new T.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * PI * 2, r = k % 2 ? .1 : .22; k ? e.lineTo(Math.sin(a) * r, Math.cos(a) * r) : e.moveTo(0, r); } e.closePath(); g.add(mesh(ext(e, .05, .02, 2), glow('#FFE27A', 1.5), [0, 2.08, 0])); return g; },
  couronne: () => { const g = new T.Group(), v = clay('#1F7D47', { bump: .8, scale: 8 }), b = clay('#E3262E', { rough: .4 }); for (let k = 0; k < 16; k++) { const a = k / 16 * PI * 2; g.add(mesh(sph(.17, 16, 12), v, [Math.cos(a) * .82, Math.sin(a) * .88, .0])); if (k % 2) g.add(mesh(sph(.06, 12, 10), k % 4 === 1 ? b : glow('#FFE27A', .9), [Math.cos(a) * .82, Math.sin(a) * .88, .16])); } [-1, 1].forEach(s => g.add(mesh(sph(.2, 18, 14), b, [s * .2, -.92, .18], [0, 0, s * .5], [1.1, .62, .5]))); g.add(mesh(sph(.09, 14, 12), b, [0, -.9, .24])); return g; },
  chaussette: c => { const m = clay(c, { bump: .3, scale: 7 }); return G(mesh(taper([[0, 0, 0], [0, -.34, 0], [.02, -.5, 0], [.2, -.62, 0]], .13, .12, 20, 14, .2), m), mesh(rbox(.34, .15, .3, .06), clay('#FFFFFF', { bump: .8, scale: 10 }), [0, .02, 0])); },
};
const rebord = (k, s, dx = 0) => [s * (k.bx + dx), k.by - k.BH / 2 - .1, k.zb + .32], pose = (g, o, p, ry = 0, e = 1) => { o.position.set(...p); o.rotation.y = ry; o.scale.multiplyScalar(e); g.add(o); return o; };
const BORD = {
  classic: { mur: '#FFF0D6', bois: '#C8976A', bois2: '#AD7A4E', sol: ['#CDA173', '#C29466', '#D8AF82'], siege: '#2FA39A', rouleau: '#FFF1D8', passepoil: '#FFB92E', rideau: '#D7264F', tapis: ['#D7264F', '#FFB92E', '#FFF1D8'], porte: '#D7264F', lampes: ['#FFE09A', '#FF8A5B', '#FFD23F', '#7FE0D0'],
    extra: k => { pose(k.fond, OBJ.cactus(), rebord(k, -1, -.35)); pose(k.fond, OBJ.radio(), rebord(k, 1, .3), -.12); } },
  sunset: { mur: '#FFE9CE', bois: '#DDAA78', bois2: '#C48A5C', sol: ['#E6C196', '#DCB487', '#EDCBA4'], siege: '#F26B5B', rouleau: '#FFDE8A', passepoil: '#FFF4DC', rideau: '#8A4BB8', tapis: ['#8A3FB0', '#FF934E', '#FFD85A'], porte: '#8A3FB0', lampes: ['#FFD23F', '#FF8A5B', '#FF6FA5', '#FFF1D8'],
    extra: k => { pose(k.fond, OBJ.planche('#FFD23F', '#FF6F5E'), [-k.PW / 2 - .42, k.yb + .4, k.zb + .28]).rotation.z = .07; pose(k.fond, OBJ.planche('#37C2C0', '#FFF4DC'), [k.PW / 2 + .42, k.yb + .4, k.zb + .28]).rotation.z = -.07; pose(k.fond, OBJ.palme(.62), rebord(k, -1, .5)); pose(k.fond, OBJ.radio('#FF6F5E'), rebord(k, 1, .5), -.12); } },
  requin: { mur: '#EAF4F8', bois: '#A9CBD9', bois2: '#6FA0B8', sol: ['#E2D3B2', '#D8C8A2', '#EADDC0'], siege: '#3E86AE', rouleau: '#F6FAFB', passepoil: '#F6FAFB', rideau: '#23506E', rideauM: MOTIF.rayures('#F6FAFB', 2.1), tapis: ['#23506E', '#F6FAFB', '#3E86AE'], porte: '#23506E', cadre: '#F6FAFB', lampes: ['#BFEFFF', '#FFFFFF', '#8FE0FF', '#FFE9A8'],
    extra: k => { pose(k.fond, OBJ.aileron(), rebord(k, -1, -.2), 0, 1.15); pose(k.fond, OBJ.bouee(.36), [k.bx + .1, k.by - k.BH / 2 + .42, k.zb + .4]); } },
  retro: { mur: '#F8E7C2', bois: '#A56B3E', bois2: '#84502B', sol: ['#B27C4E', '#A67043', '#BE8A5C'], siege: '#C8602A', siegeM: MOTIF.fleurs('#FFE7B8', '#F0A52E'), rouleau: '#FFF1D8', passepoil: '#6B3A22', rideau: '#F0A52E', tapis: ['#6B3A22', '#E8622B', '#FFE7B8'], porte: '#E8622B', cadre: '#FFF1D8', lampes: ['#FFB03A', '#FFE09A', '#FF7A3A', '#FFF1D8'],
    extra: k => { pose(k.fond, OBJ.lave('#FF7A2E', '#FFD23F'), rebord(k, -1, -.3)); pose(k.fond, OBJ.lave('#8E5CFF', '#FF6FA5'), rebord(k, 1, .5)); pose(k.fond, OBJ.radio('#E8622B'), rebord(k, 1, -.45), .1, .9); } },
  club: { mur: '#3A2D6E', bois: '#4A3A86', bois2: '#2C2058', sol: ['#2A2050', '#332860', '#231A44'], siege: '#7B4BE8', rouleau: '#2C2058', passepoil: '#39FF9C', neon: 1.5, rideau: '#22184A', tapis: ['#39FF9C', '#22184A', '#C45CFF'], porte: '#22184A', cadre: '#C45CFF', lampes: ['#39FF9C', '#C45CFF', '#3CC8FF', '#FF5CA8'],
    extra: k => { pose(k.fond, OBJ.enceinte('#39FF9C'), rebord(k, -1, -.4), .12); pose(k.fond, OBJ.enceinte('#C45CFF'), rebord(k, 1, .4), -.12); pose(k.fond, OBJ.boule(.52), [0, k.YC - .78, k.zb + 1.5]); } },
  aurora: { mur: '#2A6488', bois: '#4C8DAE', bois2: '#1E5272', sol: ['#DDEBF3', '#CFE1EC', '#EAF4F9'], siege: '#FFFFFF', siegeM: { bump: .5, scale: 8 }, rouleau: '#8FF0CF', rouleauM: { bump: .6, scale: 9 }, passepoil: '#7CFFCB', neon: 1.1, rideau: '#143F5C', tapis: ['#143F5C', '#8FF0CF', '#F1F7FB'], porte: '#143F5C', cadre: '#F1F7FB', lampes: ['#9BFFE0', '#7CC4FF', '#FFFFFF', '#C9A8FF'],
    extra: k => { [[-1.15, .72, 1.0, .3], [1.2, .55, .6, .24], [-k.X * .62, .5, 1.6, .26], [k.X * .6, .85, 1.4, .3]].forEach(([x, dy, z, r]) => pose(k.fond, OBJ.flocon(r), [x, k.YC - .62 - dy, k.zb + z])); } },
  flammes: { mur: '#4C4046', bois: '#5A4038', bois2: '#33262A', sol: ['#3B3236', '#443A3E', '#332B2F'], siege: '#4A3C44', siegeM: { rough: .4, bump: .08 }, rouleau: '#E3262E', rouleauM: { rough: .42, bump: .08 }, passepoil: '#FF8A1E', rideau: '#D7222C', tapis: ['#FF8A1E', '#E3262E', '#FFC23A'], porte: '#E3262E', cadre: '#FFC23A', lampes: ['#FF8A1E', '#FFC23A', '#FF5A1F', '#FFE9A8'],
    extra: k => { pose(k.fond, OBJ.pneu(.4), [-k.bx - .2, k.by - k.BH / 2 + .42, k.zb + .4]); const d = pose(k.fond, OBJ.damier(1.1, .72), [k.bx + .3, k.by - k.BH / 2 + .55, k.zb + .42]); d.rotation.z = -.1; k.fond.add(mesh(capsule3(.035, [k.bx - .3, k.by - k.BH / 2 - .1, k.zb + .4], [k.bx - .2, k.by - k.BH / 2 + 1.1, k.zb + .4]), chromeM())); } },
  safari: { mur: '#FAF0DA', bois: '#B98550', bois2: '#946238', sol: ['#D2B07C', '#C7A36E', '#DDBE8D'], siege: '#FBF7EE', siegeM: MOTIF.zebre(), rouleau: '#C98F45', passepoil: '#8A5A33', rideau: '#6A9A54', tapis: ['#8A5A33', '#E8B75A', '#E8B75A'], tapisM: MOTIF.leopard(), porte: '#6A9A54', lampes: ['#FFE09A', '#FFC23A', '#FFF1D8', '#FF9A4D'],
    extra: k => { pose(k.fond, OBJ.palme(.72), rebord(k, -1, .55), .2); pose(k.fond, OBJ.palme(.72), rebord(k, 1, .55), -.2); pose(k.fond, OBJ.jumelles(), rebord(k, 1, -.5), -.2); } },
  burger: { mur: '#FFF8E4', bois: '#F0C25E', bois2: '#D7332A', sol: ['#F6F1E6'], solM: MOTIF.damier('#2A2226'), siege: '#DB372D', siegeM: { rough: .38, bump: .06 }, rouleau: '#FFFFFF', rouleauM: { rough: .38, bump: .06 }, passepoil: '#FFD24A', rideau: '#FFFFFF', rideauM: MOTIF.vichy('#F2B632'), tapis: ['#FFD24A', '#D7332A', '#FFF8E4'], porte: '#FFC83A', lampes: ['#FF5A3A', '#FFD24A', '#7CFF6B', '#FFFFFF'],
    extra: k => { pose(k.fond, OBJ.sauce('#E3262E'), rebord(k, -1, -.45)); pose(k.fond, OBJ.sauce('#FFC21A'), rebord(k, -1, .1)); pose(k.fond, OBJ.soda(), rebord(k, 1, .25)); pose(k.fond, OBJ.neonBurger(), [0, Math.min(k.YC - .62, k.yb + k.PH + .85), k.zb + .45], 0, .8); } },
  galaxie: { mur: '#EEF0FA', bois: '#CBD2EA', bois2: '#98A2D0', sol: ['#4A4480', '#423C74', '#534C8C'], siege: '#3A2A92', siegeM: MOTIF.etoiles(), rouleau: '#8CFFD2', passepoil: '#FF5CA8', neon: 1.3, rideau: '#2A1B6B', rideauM: MOTIF.etoiles(), tapis: ['#FF5CA8', '#3A2A92', '#8CFFD2'], porte: '#B9C2E4', cadre: '#FFFFFF', lampes: ['#8CFFD2', '#FF5CA8', '#7CC4FF', '#FFFFFF'],
    extra: k => { pose(k.fond, OBJ.planete(.34, '#FF9A4D', '#FFE0A8'), [-k.X * .55, k.YC - 1.15, k.zb + 1.4]); pose(k.fond, OBJ.planete(.24, '#5CC8FF'), [-1.25, k.YC - .95, k.zb + 1.0]); pose(k.fond, OBJ.planete(.28, '#FF6FA5', '#FFFFFF'), [k.X * .52, k.YC - 1.0, k.zb + 1.5]); pose(k.fond, OBJ.casque(), rebord(k, 1, .5), -.3); } },
  or: { mur: '#8E1C40', bois: '#A8622E', bois2: '#7A3C1A', sol: ['#6E1838', '#78203F', '#641432'], siege: '#C8173F', siegeM: { bump: .1, rough: .7 }, rouleau: '#FFC83A', orfevre: true, passepoil: '#FFC83A', rideau: '#FFC22E', rideauM: { rough: .5 }, tapis: ['#FFC83A', '#B3123C', '#FFC83A'], porte: '#FFC22E', cadre: '#FFE08A', lampes: ['#FFE9A8', '#FFD98A', '#FFF4D0', '#FFC23A'],
    extra: k => { pose(k.fond, OBJ.lustre(), [0, k.YC - 1.05, k.zb + 1.7]); pose(k.fond, OBJ.couronneOr(), rebord(k, -1, -.3)); pose(k.fond, OBJ.couronneOr(), rebord(k, 1, .3)); } },
  noel: { mur: '#FCF4E4', bois: '#B97A4C', bois2: '#94603A', sol: ['#C9986A', '#BE8C5E', '#D4A67A'], siege: '#1C8A50', siegeM: MOTIF.ecossais('#C9202E', '#FFF1D8'), rouleau: '#FFFFFF', rouleauM: { bump: .7, scale: 9 }, passepoil: '#D6232F', rideau: '#D6232F', tapis: ['#FFFFFF', '#D6232F', '#D6232F'], porte: '#D6232F', lampes: ['#FF4B4B', '#4CFF9B', '#FFE27A', '#6FC3FF'],
    extra: k => { pose(k.fond, OBJ.sapin(), [-k.PW / 2 - .72, k.yb + 1.35, k.zb + .75], 0, .95); pose(k.porte, OBJ.couronne(), [0, k.yb + 2.45, k.zb + .12]); ['#D6232F', '#1C8A50', '#FFC83A'].forEach((c, i) => pose(k.fond, OBJ.chaussette(c), [k.bx - .7 + i * .62, k.by - k.BH / 2 + .55, k.zb + .35], 0, 1.05)); } },
};

/* ---------- mobilier ---------- */
const or = () => new T.MeshStandardMaterial({ color: lin('#FFC63A'), roughness: .3, metalness: .35 });
// Une banquette de n places : un coussin et un dossier cannelé par place. Origine : milieu de la banquette, au sol, sous les hanches
function banquette(n, c, m, cote) {
  const g = new T.Group(), w = n * PLACE, bois = clay(c.bois2, { bump: .2, scale: 3 });
  g.add(mesh(rbox(w - .08, .3, 1.3, .08), bois, [0, .16, -.3]));
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * PLACE, q = new T.Group(); q.position.set(x, 0, 0); g.add(q);
    q.add(mesh(rbox(PLACE - .05, .36, 1.52, .15, 7), m.siege, [0, .42, -.2]), mesh(rbox(PLACE - .02, .055, 1.56, .026), m.liseret, [0, .4, -.2]));
    const d = new T.Group(); d.position.set(0, .55, -.74); d.rotation.x = -.13; q.add(d);
    d.add(mesh(rbox(PLACE - .06, 1.5, .34, .17, 7), m.siege, [0, .7, -.06]));
    for (let i = 0; i < 4; i++) d.add(mesh(rbox(.44, 1.16, .2, .1, 6), m.siege, [(i - 1.5) * .455, .62, .1]));   // les cannelures
    d.add(mesh(rbox(PLACE - .03, .055, .4, .026), m.liseret, [0, 1.24, -.02]));
    d.add(mesh(rbox(PLACE - .1, .36, .42, .17, 7), m.rouleau, [0, 1.42, -.02]));   // l'appuie-tête
  }
  // accoudoir en bois côté allée
  const a = new T.Group(); a.position.set(-cote * (w / 2 + .1), 0, 0); g.add(a);
  a.add(mesh(rbox(.17, .7, 1.16, .07), bois, [0, .37, -.28]), mesh(rbox(.24, .16, 1.24, .075, 6), clay(c.bois, { bump: .15 }), [0, .8, -.28]));
  return g;
}
// Un rideau : des plis qui se resserrent à l'embrasse puis s'évasent. s : côté de la fenêtre
function rideau(w, h, s, m) {
  const g = new T.Group(), n = 5; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = a => s * (-w / 2 + a); g.add(mesh(taper([[x(-.16 + t * .62), h / 2 + .1, .13], [x(-.17 + t * .5), h * .2, .14 + (i % 2) * .03], [x(-.15 + t * .22), -h * .14, .16], [x(-.2 + t * .4), -h / 2 - .22, .14 + (i % 2) * .03]], .115, .1, 26, 12, .12), m.rideau)); }
  g.add(mesh(rbox(.62, h * .62, .08, .04), m.rideau, [s * (-w / 2 + .1), h * .28, .1]), mesh(rbox(.3, h * .46, .08, .04), m.rideau, [s * (-w / 2 - .02), -h * .3, .1]));
  g.add(mesh(rbox(.36, .1, .22, .045), m.liseret, [s * (-w / 2 - .04), -h * .14, .17])); return g;
}
// Une fenêtre : cadre arrondi, reflet sur la vitre, tringle, rideaux et petit bandeau festonné. Le trou du mur laisse voir le paysage
const verre = () => { const m = new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: .13, depthWrite: false }); m.userData.cut = true; return m; };
function fenetre(w, h, c, m, o = {}) {
  const g = new T.Group(), f = rr(w + .3, h + .3, .42); f.holes.push(rr(w, h, .3)); g.add(mesh(ext(f, .1, .045, 4), m.cadre, [0, 0, -.02]));
  [[-.18, .42], [.32, .15]].forEach(([x, l]) => { const s = new T.Shape(), q = x * w; s.moveTo(q, -h / 2 + .06); s.lineTo(q + l * w * .5, -h / 2 + .06); s.lineTo(q + l * w * .5 + h * .34, h / 2 - .06); s.lineTo(q + h * .34, h / 2 - .06); g.add(mesh(new T.ShapeGeometry(s), verre(), [-h * .1, 0, -.04])); });
  if (o.rideaux !== false) { g.add(rideau(w, h, 1, m), rideau(w, h, -1, m), mesh(capsule3(.045, [-w / 2 - .34, h / 2 + .2, .22], [w / 2 + .34, h / 2 + .2, .22]), m.metal)); const n = Math.round(w / .36); for (let k = 0; k < n; k++) g.add(mesh(sph(.2, 20, 14), m.rideau, [(k - (n - 1) / 2) * (w + .3) / n, h / 2 + .06, .22], null, [1, 1.1, .5])); }
  return g;
}
const boiteLuge = (c, m) => { const g = new T.Group(); g.add(mesh(rbox(.92, .86, 2.0, .16, 6), m.bois, [0, 0, 0]), mesh(rbox(.1, .62, 1.72, .05), m.bois2, [-.47, -.01, 0]), mesh(sph(.075, 16, 12), m.metal, [-.55, -.18, .0])); return g; };   // placard au-dessus des fenêtres

/* ---------- l'intérieur ---------- */
function salon(o) {
  const v = vue(o.vue), c = Object.assign({}, BORD.classic, BORD[o.paint]), S = new T.Scene(), n = v.cote, R = v.rangs, X = ALLEE / 2 + n * PLACE + .38, zb = FOND(v), yb = (R - 1) * MARCHE, YC = R > 2 ? 7.85 : 7.4, rc = 1.7, y1 = YC - rc, zf = 3.4;
  const m = { siege: clay(c.siege, Object.assign({ bump: .16, scale: 5, vary: .1, rough: .86 }, c.siegeM)), rouleau: c.orfevre ? or() : clay(c.rouleau, Object.assign({ bump: .16, scale: 5, rough: .84 }, c.rouleauM)), liseret: c.neon ? glow(c.passepoil, c.neon) : c.orfevre ? or() : clay(c.passepoil, { bump: .08, rough: .6 }), rideau: clay(c.rideau, Object.assign({ bump: .14, scale: 5, rough: .9 }, c.rideauM)), cadre: paintM(c.cadre || '#FFFFFF', { rough: .5 }), metal: chromeM(), bois: clay(c.bois, { bump: .2, scale: 3, vary: .16 }), bois2: clay(c.bois2, { bump: .2, scale: 3, vary: .16 }), mur: clay(c.mur, Object.assign({ bump: .12, scale: 2.4, vary: .05 }, c.murM)) };
  const fond = new T.Group(), porte = new T.Group(), rangs = Array.from({ length: R }, () => new T.Group()); S.add(fond, porte, ...rangs); S.userData = { fond, porte, rangs, toit: [], v, X, zb, yb };
  const dehors = S.userData.toit;   // murs et plafond : ils arrêtent le soleil, pas la lumière douce

  // planchers en gradins, contremarches, marche intermédiaire dans l'allée, tapis
  for (let r = 0; r < R; r++) {
    const y = r * MARCHE, z0 = r ? -r * RANG + 1.12 : zf, z1 = r < R - 1 ? -(r + 1) * RANG + 1.12 : zb, d = z0 - z1, zc = (z0 + z1) / 2, k = Math.round(X * 2 / .52), w = X * 2 / k, rnd = rng(r * 31 + 5);
    for (let i = 0; i < k; i++) fond.add(mesh(rbox(w - (c.solM ? .002 : .02), .14, d, c.solM ? .006 : .03), clay(c.sol[Math.floor(rnd() * c.sol.length)], Object.assign({ bump: .2, scale: 2.4, vary: .2 }, c.solM)), [-X + (i + .5) * w, y - .07, zc]));
    fond.add(mesh(new T.BoxGeometry(X * 2, .1, d), m.bois2, [0, y - .17, zc]));
    const tapis = (yy, zz, dd, haut) => { const L = [.62, .5, .32]; L.forEach((l, i) => fond.add(mesh(haut ? rbox(l * 2, haut, .05 + i * .012, .02) : rbox(l * 2, .05 + i * .012, dd, .02), clay(c.tapis[i % c.tapis.length], Object.assign({ bump: .3, scale: 8, rough: .98 }, i ? c.tapisM : null)), [0, yy, zz]))); };
    tapis(y + .02, zc, d - .02);
    if (r) {
      fond.add(mesh(rbox(X * 2, MARCHE, .14, .03), m.bois2, [0, y - MARCHE / 2, z0 - .06]), mesh(rbox(X * 2, .12, .2, .05), m.bois, [0, y - .03, z0]));
      fond.add(mesh(rbox(ALLEE - .06, MARCHE / 2, .62, .06), m.bois, [0, y - MARCHE * .75, z0 + .3])); tapis(y - MARCHE / 2 + .02, z0 + .31, .6); tapis(y - MARCHE / 4, z0 + .03, 0, MARCHE / 2 - .04); tapis(y - MARCHE * .75, z0 + .62, 0, MARCHE / 2 - .04);
      for (let i = 0; i < 5; i++) fond.add(mesh(sph(.05, 12, 8), glow(c.lampes[i % c.lampes.length], 1.5), [(i - 2) * .3, y - .1, z0 + .11]));
    }
    // les deux banquettes de la rangée
    [-1, 1].forEach(s => { const b = banquette(n, c, m, s); b.position.set(s * (ALLEE / 2 + n * PLACE / 2), y, -r * RANG); rangs[r].add(b); });
  }

  // murs de côté : trous des fenêtres, lambris qui suit les gradins, placards
  const trou = (cx, cy, w, h, r) => { const s = new T.Path(), p = rr(w, h, r).getPoints(8).map(q => [q.x + cx, q.y + cy]); p.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return s; };
  const mur = new T.Shape(); mur.moveTo(zb, -.4); mur.lineTo(zf, -.4); mur.lineTo(zf, y1 + .02); mur.lineTo(zb, y1 + .02); mur.closePath();
  const FW = 1.62, FH = 1.75, fen = Array.from({ length: R }, (_, r) => [-r * RANG - .15, r * MARCHE * .82 + 3.35]); fen.forEach(([z, y]) => mur.holes.push(trou(z, y, FW, FH, .3)));
  const mg = new T.ExtrudeGeometry(mur, { depth: .24, bevelEnabled: false, curveSegments: 10 }); mg.rotateY(-PI / 2);
  [-1, 1].forEach(s => {
    const w = mesh(mg, m.mur, [s > 0 ? X + .24 : -X, 0, 0]); fond.add(w); dehors.push(w);
    fen.forEach(([z, y], r) => { const f = fenetre(FW, FH, c, m); f.position.set(s * (X - .02), y, z); f.rotation.y = -s * PI / 2; fond.add(f); });
    for (let r = 0; r < R; r++) { const z0 = r ? -r * RANG + 1.1 : zf, z1 = r < R - 1 ? -(r + 1) * RANG + 1.1 : zb; fond.add(mesh(rbox(.12, 2.05, z0 - z1, .04), m.bois, [s * (X - .05), r * MARCHE + 1, (z0 + z1) / 2]), mesh(rbox(.2, .1, z0 - z1, .04), m.liseret, [s * (X - .06), r * MARCHE + 2.05, (z0 + z1) / 2])); }
    for (let r = 0; r < R + 1; r++) { const b = boiteLuge(c, m); b.position.set(s * (X - .5), y1 + .42, zf - 1.4 - r * 2.12); if (s < 0) b.rotation.y = PI; fond.add(b); }
  });

  // le mur du fond, en forme de tunnel, avec sa porte et deux grandes fenêtres
  const profil = (e = 0) => { const s = new T.Shape(), x = X + e, t = YC + e, q = rc + e; s.moveTo(-x, -.4); s.lineTo(x, -.4); s.lineTo(x, t - q); s.quadraticCurveTo(x, t, x - q, t); s.lineTo(-x + q, t); s.quadraticCurveTo(-x, t, -x, t - q); s.closePath(); return s; };
  const PW = 1.95, PH = 3.75, BW = Math.min(4.2, X - PW / 2 - 1.35), bx = PW / 2 + .62 + BW / 2, by = yb + (R > 2 ? 3.42 : 3.72), BH = 2.0, arche = (w, h, y0) => { const s = new T.Shape(), a = w / 2, r = .62; s.moveTo(-a, y0); s.lineTo(a, y0); s.lineTo(a, y0 + h - r); s.quadraticCurveTo(a, y0 + h, a - r, y0 + h); s.lineTo(-a + r, y0 + h); s.quadraticCurveTo(-a, y0 + h, -a, y0 + h - r); s.closePath(); return s; };
  const dos = profil(); dos.holes.push(arche(PW, PH, yb)); [-1, 1].forEach(s => dos.holes.push(trou(s * bx, by, BW, BH, .3)));
  const dm = mesh(new T.ExtrudeGeometry(dos, { depth: .22, bevelEnabled: false, curveSegments: 16 }), m.mur, [0, 0, zb - .22]); fond.add(dm); dehors.push(dm);
  [-1, 1].forEach(s => { const f = fenetre(BW, BH, c, m); f.position.set(s * bx, by, zb + .02); fond.add(f); });
  // lambris du fond, de part et d'autre de la porte
  [-1, 1].forEach(s => { const w = X - PW / 2 - .16; fond.add(mesh(rbox(w, 2.02, .12, .04), m.bois, [s * (PW / 2 + .16 + w / 2), yb + 1.0, zb + .05]), mesh(rbox(w, .1, .2, .04), m.liseret, [s * (PW / 2 + .16 + w / 2), yb + 2.03, zb + .07])); });
  const cp = arche(PW + .36, PH + .2, yb); cp.holes.push(arche(PW, PH, yb)); fond.add(mesh(ext(cp, .16, .05, 4), m.cadre, [0, 0, zb - .02]));

  // plafond en voûte, arceaux en bois, guirlandes d'ampoules
  const voute = (e0, e1) => { const s = new T.Shape(), a = X + e1, b = X + e0; s.moveTo(-a, y1 - .05); s.lineTo(-b, y1 - .05); s.quadraticCurveTo(-b, YC + e0, -b + rc + e0, YC + e0); s.lineTo(b - rc - e0, YC + e0); s.quadraticCurveTo(b, YC + e0, b, y1 - .05); s.lineTo(a, y1 - .05); s.quadraticCurveTo(a, YC + e1, a - rc - e1, YC + e1); s.lineTo(-a + rc + e1, YC + e1); s.quadraticCurveTo(-a, YC + e1, -a, y1 - .05); return s; };
  const tube = (e0, e1, d, z, mat) => { const s = voute(e0, e1), t = mesh(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 }), mat, [0, 0, z]); fond.add(t); return t; };
  dehors.push(tube(0, .22, zf + 6 - zb, zb, clay(mix(c.mur, '#FFFFFF', .25), { bump: .1, scale: 2.4, vary: .04, em: 'totalEmissiveRadiance += diffuseColor.rgb * .16;', key: 'plaf' }))); for (let r = 0; r <= R; r++) tube(-.1, .02, .17, zf - .6 - r * 2.12, m.bois);
  fond.add(bulbs([[-X + 1.1, YC - .5, zf - .2], [-X + 1.2, YC - .55, (zf + zb) / 2], [-X + .9, YC - .55, zb + .3], [0, YC - .28, zb + .34], [X - .9, YC - .55, zb + .3], [X - 1.2, YC - .55, (zf + zb) / 2], [X - 1.1, YC - .5, zf - .2]], .42, 7, true, c.lampes));

  // la porte : battant arrondi, hublot, poignée
  const pl = arche(PW - .08, PH - .05, yb + .02), hub = [0, yb + 2.45, 1.12, 1.2]; pl.holes.push(trou(hub[0], hub[1], hub[2], hub[3], .34)); porte.add(mesh(ext(pl, .1, .04, 4), paintM(c.porte), [0, 0, zb - .08]));
  const cf = rr(hub[2] + .22, hub[3] + .22, .42); cf.holes.push(rr(hub[2], hub[3], .32)); porte.add(mesh(ext(cf, .08, .035, 4), m.cadre, [hub[0], hub[1], zb + .02]), mesh(sph(.11, 24, 16), m.metal, [PW / 2 - .26, yb + 1.62, zb + .14]), mesh(rbox(PW - .5, .1, .06, .03), m.cadre, [0, yb + 1.42, zb + .05]));
  const vy = mesh(cyl(.42, .42, .05, 48), clay('#1B1722', { bump: .05, rough: .4 }), [0, yb + .78, zb + .07], [PI / 2, 0, 0]); porte.add(vy, mesh(cyl(.16, .16, .07, 32), paintM(c.passepoil), [0, yb + .78, zb + .07], [PI / 2, 0, 0]));
  if (c.extra) c.extra({ S, fond, porte, rangs, v, X, zb, yb, YC, bx, by, BW, BH, PW, PH, m, c });
  return S;
}

/* ---------- découpe ---------- */
// Part de chaque pixel couverte par un groupe, vu tel quel (ce qui est devant lui le cache)
function masque(S, cam, g, W, H, view) {
  const r = shoot.r, rt = new T.WebGLRenderTarget(W, H), buf = new Uint8Array(W * H * 4), acc = new Float32Array(W * H), on = new T.MeshBasicMaterial({ color: 0xFFFFFF }), off = new T.MeshBasicMaterial({ color: 0 }), was = [], n = 16, rnd = rng(9);
  const dedans = new Set(); g.traverse(m => dedans.add(m)); S.traverse(m => { if (!m.isMesh) return; was.push([m, m.material, m.visible]); if (m.material.userData?.cut) m.visible = false; else m.material = dedans.has(m) ? on : off; });
  for (let i = 0; i < n; i++) { cam.setViewOffset(view[0], view[1], view[2] + (i % 4 + rnd()) / 4 - .5, view[3] + (Math.floor(i / 4) + rnd()) / 4 - .5, W, H); r.setRenderTarget(rt); r.clear(); r.render(S, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); for (let j = 0; j < H; j++) for (let k = 0; k < W; k++) acc[(H - 1 - j) * W + k] += buf[(j * W + k) * 4] / 255 / n; }
  was.forEach(([m, mat, vis]) => { m.material = mat; m.visible = vis; }); r.setRenderTarget(null); rt.dispose(); cam.clearViewOffset(); return acc;
}

/* ---------- prise de vue ---------- */
// La même caméra que lobby.js : cadre décentré (la perspective garde les verticales presque droites)
function camera(v, scale) {
  const H = 2 * Math.max(v.cy, v.H - v.cy), cam = new T.PerspectiveCamera(2 * Math.atan(H / 2 / v.f) / PI * 180, v.W / H, .5, 60); cam.position.set(...v.cam); cam.rotation.x = -v.p; cam.updateMatrixWorld();
  return { cam, view: [Math.round(v.W * scale), Math.round(H * scale), 0, Math.round((H / 2 - v.cy) * scale)] };
}
const JOUR = { sun: { dir: [-.78, .56, -.12], color: '#FFE3B0', int: 2.6, size: .07 }, sky: d => [mix('#FFE7CC', '#CFE4FF', Math.max(0, d.y)), .62], bounce: ['#FFF3E2', '#E9C49C', .5], exposure: .68, sat: 1.04, look: [0, 2.4, -2.2], area: 10 };
Object.assign(SHOTS, {
  // Un seul rendu complet, puis on découpe : « fond » (porte ouverte sur le dehors), « rang0 »… (les banquettes, à reposer
  // devant les joueurs de derrière) et « porte » (le battant). Les cadres viennent de lobby.js
  salon({ vue: id = 'tel', paint = 'classic', N = 28, scale = 3, brut }) {
    const S = salon({ vue: id, paint }), U = S.userData, v = U.v, { cam, view } = camera(v, scale), W = Math.round(v.W * scale), H = Math.round(v.H * scale);
    const cv = shoot(S, cam, Object.assign({}, JOUR, { W, H, N, view, salon: U.toit })); if (brut) return { tout: url(cv, .9) };
    const src = cv.getContext('2d').getImageData(0, 0, W, H), out = {}, cut = (M, box, inv) => { const [x0, y0, w, h] = box.map(q => Math.round(q * scale)), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((y0 + j) * W + x0 + i), q = (j * w + i) * 4, k = M[a]; for (let e = 0; e < 3; e++) im.data[q + e] = src.data[a * 4 + e]; im.data[q + 3] = src.data[a * 4 + 3] * (inv ? 1 - k : k); } x.putImageData(im, 0, 0); return url(c, .84); };
    const mp = masque(S, cam, U.porte, W, H, view); out.porte = cut(mp, cadrePorte(v)); out.fond = cut(mp, [0, 0, v.W, v.H], true); U.rangs.forEach((g, r) => { out['rang' + r] = cut(masque(S, cam, g, W, H, view), bande(v, r)); });
    return out;
  },
});
Object.assign(window.Scenes, { salon, BORD });
})();
