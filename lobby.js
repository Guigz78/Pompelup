/* ============================================
   Pompelup — le salon d'attente du multijoueur, à l'intérieur du camping-car
   Des rangées de sièges de chaque côté de l'allée : on entre par la porte du fond, on descend l'allée, on s'assoit.
   Les décors (scripts/salon3d.js) sont photographiés avec exactement la caméra décrite ici : tout tombe pile sur les sièges.
   ============================================ */
(() => {
'use strict';
/* ---------- l'intérieur, vu depuis le tableau de bord ----------
   1 unité = 1 unité des personnages ; x vers la droite, y vers le haut, z vers nous. Rangée 0 : la plus proche de nous. */
const RAD = Math.PI / 180, PLACE = 2.05, ALLEE = 1.5, RANG = 2.4, MARCHE = 1.36, PLACES = 12;
// Téléphone : 3 rangées de 2 + 2 ; télé : 2 rangées de 3 + 3. u : pixels par unité au premier rang ; pieds : hauteur à l'écran du premier rang
const VUES = {
  tel: { cote: 2, rangs: 3, W: 358, H: 328, u: 34.6, haut: 26, dist: 13.4, pieds: 309, plonge: 12 },
  tele: { cote: 3, rangs: 2, W: 1920, H: 1080, u: 116, haut: 22, dist: 16, pieds: 985, plonge: 10 },
};
// Où tombe un point de l'intérieur dans l'image, et combien de pixels y vaut une unité
function proj(v, x, y, z) {
  const c = Math.cos(v.p), s = Math.sin(v.p), dy = y - v.cam[1], dz = v.cam[2] - z, loin = dz * c - dy * s, up = dy * c + dz * s;
  return { x: v.W / 2 + v.f * x / loin, y: v.cy - v.f * up / loin, k: v.f / loin };
}
function vue(id) {
  const v = VUES[id]; if (v.f) return v; const a = v.haut * RAD;
  v.cam = [0, 1 + v.dist * Math.sin(a), v.dist * Math.cos(a)]; v.f = v.u * v.dist; v.p = v.plonge * RAD; v.cy = 0; v.cy = v.pieds - proj(v, 0, 0, .9).y; return v;
}
// Les places se remplissent de l'allée vers les fenêtres, et de l'avant vers le fond
function place(v, n) {
  const par = v.cote * 2, r = Math.floor(n / par), q = n % par, s = q % 2 ? 1 : -1, c = Math.floor(q / 2);
  return { n, rang: r, cote: s, col: c, x: s * (ALLEE / 2 + PLACE * (c + .5)), y: r * MARCHE, z: -r * RANG };
}
const FOND = v => -(v.rangs - 1) * RANG - 1.75;   // le mur du fond, et sa porte
// Cadres des images découpées, en pixels de la vue [x, y, largeur, hauteur] : une rangée de banquettes, le battant de la porte
const bande = (v, r) => { const y = r * MARCHE, z = -r * RANG, a = Math.floor(proj(v, 0, y + 2.3, z - 1.1).y), b = Math.min(v.H, Math.ceil(proj(v, 0, y, z + .75).y)); return [0, a, v.W, b - a]; };
const cadrePorte = v => { const z = FOND(v) + .1, y = (v.rangs - 1) * MARCHE, a = proj(v, -1.05, y + 3.9, z), b = proj(v, 1.05, y - .05, z), x = Math.floor(a.x), t = Math.floor(a.y); return [x, t, Math.ceil(b.x) - x, Math.ceil(b.y) - t]; };
// Hauteur du sol dans l'allée : des gradins, avec une marche intermédiaire
function sol(v, z) { for (let r = v.rangs - 1; r > 0; r--) { const bord = -r * RANG + 1.12; if (z < bord) return r * MARCHE; if (z < bord + .62) return (r - .5) * MARCHE; } return 0; }

const rangDe = (v, z) => Math.max(0, Math.min(v.rangs - 1, Math.floor((-z - .8) / RANG) + 1));   // la rangée à côté de laquelle on se trouve

/* ---------- qui s'assoit où ----------
   Chacun annonce sa place ; en cas d'hésitation, le premier arrivé la garde. Sinon on garde la place où on l'a déjà vu, ou la première libre.
   list : les joueurs dans l'ordre d'arrivée ; memo : id → place déjà donnée ici. Le même calcul donne la même chose sur tous les téléphones. */
function placer(list, memo = new Map()) {
  const pris = new Set(), out = new Map(), libre = n => Number.isInteger(n) && n >= 0 && n < PLACES && !pris.has(n), met = (p, n) => { pris.add(n); out.set(p.id, n); };
  list.forEach(p => { if (libre(p.place)) met(p, p.place); });
  list.forEach(p => { if (!out.has(p.id) && libre(memo.get(p.id))) met(p, memo.get(p.id)); });
  list.forEach(p => { if (out.has(p.id)) return; for (let n = 0; n < PLACES; n++) if (libre(n)) { met(p, n); break; } });
  return out;
}

/* ---------- le salon dans la page ---------- */
const SCN = 'assets/scenes/', esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const box = (v, l, t, w, h) => `left:${(l / v.W * 100).toFixed(3)}%;top:${(t / v.H * 100).toFixed(3)}%;width:${(w / v.W * 100).toFixed(3)}%${h ? `;height:${(h / v.H * 100).toFixed(3)}%` : ''}`;
const zR = (v, r) => 10 * (v.rangs - r);   // ce qui est devant passe devant
// L'image d'un personnage assis (voir SEAT, stage3d.js), posée sur la place q. Debout : l'image habituelle, environ 3,45 unités de haut
const assis = (v, q) => { const S = window.Pompe3D.SEAT, p = proj(v, q.x, q.y, q.z), w = S.w / S.unit * p.k, h = S.h / S.unit * p.k; return { l: p.x - S.x * w, t: p.y - S.y * h, w, h, k: p.k }; };
const DEBOUT = { h: 3.45, w: 3.45 * 400 / 440, pied: .961 };
const calme = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }, LENT = +(/[?&]lent=(\d+)/.exec(typeof location === 'undefined' ? '' : location.search)?.[1] || 1), dort = ms => new Promise(r => setTimeout(r, ms * LENT));   // ?lent=8 : au ralenti, pour les essais
const joue = (e, k, o) => { try { const a = e.animate(k, Object.assign({ fill: 'none' }, o, { duration: o.duration * LENT, delay: (o.delay || 0) * LENT })); return Promise.race([a.finished.catch(() => {}), dort(o.duration + (o.delay || 0) + 400)]).then(() => a); } catch (err) { return Promise.resolve(null); } };   // jamais bloqué, même si l'onglet dort
const PAYS = { jour: 'foret', soir: 'canyon', nuit: 'ville' };   // ce qui défile dehors quand on démarre

/* o : perso(p, pret) et debout(p) → image ; photo(p) → adresse ou null ; ico(nom) ; son : { porte, pas, assis, saut } ;
   invite() ; bouge(n) ; boutons (false sur la télé) */
function ouvre(host, id, o = {}) {
  const v = vue(id), R = v.rangs, U = { plan: new Map() }, gens = new Map(), memo = new Map(), son = o.son || {}, yb = (R - 1) * MARCHE, zb = FOND(v);
  const rangs = Array.from({ length: R }, (_, r) => { const [, y, w, h] = bande(v, r); return [0, 1].map(s => `<i class="bd-rang" data-r="${r}" data-s="${s}" style="${box(v, s * w / 2, y, w / 2, h)};z-index:${zR(v, r)};background-position:${s * 100}% 0"></i>`).join(''); }).join('');
  const boutons = o.boutons === false ? '' : Array.from({ length: PLACES }, (_, n) => { const q = place(v, n), a = proj(v, q.x, q.y + 2.05, q.z - .85), b = proj(v, q.x, q.y + .1, q.z + .6), w = PLACE * .96 * (a.k + b.k) / 2; return `<button class="bd-place" type="button" data-n="${n}" aria-label="S’asseoir ici, rangée ${q.rang + 1}" style="${box(v, (a.x + b.x) / 2 - w / 2, a.y, w, b.y - a.y)};z-index:${zR(v, q.rang) + 1}"><i>+</i></button>`; }).join('');
  host.innerHTML = `<div class="bd is-${id}" style="aspect-ratio:${v.W}/${v.H}"><div class="bd-dehors"><i class="bd-far"></i><i class="bd-near"></i></div><img class="bd-fond" alt="" draggable="false"><img class="bd-porte" alt="" draggable="false" style="${box(v, ...cadrePorte(v))}">${rangs}${boutons}</div>`;
  const el = U.el = host.firstChild, $ = s => el.querySelector(s), $$ = s => [...el.querySelectorAll(s)], f = () => el.clientWidth / v.W;
  let tour = 0, passants = 0, mort = false, sale = true, large = 0;

  /* décor : le camping-car de l'hôte, et dehors, l'heure qu'il est */
  U.bus = paint => {
    if (el.dataset.bus === paint) return; el.dataset.bus = paint; const u = k => `${SCN}salon-${id}-${paint}-${k}.webp`, d = $('.bd-fond');
    d.onload = () => { el.classList.add('has-fond'); el.classList.remove('sans-image'); }; d.onerror = () => el.classList.add('has-fond', 'sans-image'); d.src = u('fond'); $('.bd-porte').src = u('porte'); $$('.bd-rang').forEach(i => { i.style.backgroundImage = `url(${u(`rang${i.dataset.r}`)})`; });
  };
  U.dehors = ({ fam, heure }) => {
    const k = fam + heure; if (el.dataset.dehors === k) return; el.dataset.dehors = k; el.dataset.heure = heure; const l = fam === 'hiver' && heure !== 'nuit' ? 'neige' : PAYS[heure];
    $('.bd-dehors').style.backgroundImage = `url(${SCN}${fam}-${heure}-fond.webp)`; el.dataset.pays = l;
  };
  // On démarre : le paysage défile et tout le monde est secoué
  const bandes = () => ['loin', 'pres'].map(k => `${SCN}${el.dataset.pays || 'foret'}-${k}.webp`), charge = new Set(), prechauffe = () => bandes().forEach(u => { if (!charge.has(u)) { charge.add(u); new Image().src = u; } });
  U.route = on => {
    on = !!on; if (el.classList.contains('is-route') === on) return; el.classList.toggle('is-route', on);
    if (on) bandes().forEach((u, i) => { $(i ? '.bd-near' : '.bd-far').style.backgroundImage = `url(${u})`; });
  };

  /* petits effets */
  const pouf = (x, y, k, z) => { for (let i = 0; i < 4; i++) { const p = document.createElement('i'); p.className = 'bd-pouf'; p.style.cssText = `left:${x / v.W * 100}%;top:${y / v.H * 100}%;width:${.52 * k / v.W * 100}%;z-index:${z};--a:${(i - 1.5) * 1.1};--b:${i % 3 ? .5 : .9}`; el.appendChild(p); setTimeout(() => p.remove(), 620); } };
  const banquette = (q, moi) => {   // elle s'enfonce, et le voisin rebondit
    joue($(`.bd-rang[data-r="${q.rang}"][data-s="${q.cote > 0 ? 1 : 0}"]`), [{ transform: 'none' }, { transform: 'translateY(3%) scaleY(.96)', offset: .28 }, { transform: 'translateY(-1.2%) scaleY(1.012)', offset: .62 }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
    gens.forEach(G => { const w = place(v, G.n); if (G !== moi && G.etat === 'assis' && w.rang === q.rang && w.cote === q.cote) joue(G.corps, [{ transform: 'none' }, { transform: 'translateY(-7%) rotate(' + (w.x > q.x ? 3 : -3) + 'deg)', offset: .36, easing: 'ease-in' }, { transform: 'scale(1.04, .95)', offset: .78 }, { transform: 'none' }], { duration: 430, delay: 40, easing: 'ease-out' }); });
    joue($('.bd-dehors'), [{ transform: 'none' }, { transform: 'translateY(-1.6%)', offset: .3 }, { transform: 'translateY(.6%)', offset: .7 }, { transform: 'none' }], { duration: 460, easing: 'ease-out' });   // la suspension
  };
  const porte = d => { passants = Math.max(0, passants + d); const on = passants > 0; if (on && !el.classList.contains('is-ouverte')) son.porte?.(); if (on) el.classList.add('is-ouverte'); else setTimeout(() => { if (!passants) el.classList.remove('is-ouverte'); }, 260); };

  /* un joueur : son image assise et son étiquette */
  function creer(p, n) {
    const G = { id: p.id, n, etat: 'assis', sig: '', el: document.createElement('div'), tag: document.createElement('div') };
    G.el.className = 'bd-p'; G.el.innerHTML = '<div class="bd-c"></div>'; G.corps = G.el.firstChild; G.corps.style.setProperty('--d', `${-(n * .37 % 3).toFixed(2)}s`); G.tag.className = 'bd-tag'; el.append(G.el, G.tag); poser(G); return G;
  }
  function poser(G) {
    const q = place(v, G.n), b = assis(v, q), t = q.rang ? proj(v, q.x, q.y + 1.26, q.z + .5) : proj(v, q.x, q.y + .5, q.z + .8);
    G.el.style.cssText = `${box(v, b.l, b.t, b.w, b.h)};z-index:${zR(v, q.rang) + 2 + (q.col ? 0 : 1)}`; G.tag.style.cssText = `${box(v, t.x, t.y, 0)};z-index:${100 + (R - q.rang)}`; sale = true;
  }
  // Les étiquettes d'une même banquette ne se recouvrent pas : elles s'écartent juste ce qu'il faut, sans sortir de l'image
  function ranger() {
    const W = el.clientWidth; if (!W || !sale && W === large) return; sale = false; large = W;
    const tous = [...gens.values()].filter(G => !G.tag.hidden && G.tag.firstChild).map(G => ({ G, q: place(v, G.n), c: parseFloat(G.tag.style.left) / 100 * W, w: G.tag.firstChild.offsetWidth }));
    for (let r = 0; r < R; r++) for (const s of [-1, 1]) {
      const L = tous.filter(o => o.q.rang === r && o.q.cote === s).sort((a, b) => a.c - b.c), lo = s < 0 ? 5 : W / 2 + 1, hi = s < 0 ? W / 2 - 1 : W - 5, x = L.map(o => o.c), pas = i => (L[i].w + L[i + 1].w) / 2 + 3;
      L.forEach((o, i) => { x[i] = Math.max(x[i], i ? x[i - 1] + pas(i - 1) : lo + o.w / 2); }); for (let i = L.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i < L.length - 1 ? x[i + 1] - pas(i) : hi - L[i].w / 2);
      L.forEach((o, i) => { o.G.tag.style.marginLeft = `${(x[i] - o.c).toFixed(1)}px`; });
    }
  }
  function habiller(G, p, q) {
    G.p = p; const ph = o.photo?.(p), pret = !!p.ready, im = ph ? 'photo' : `${p.skin}|${pret}`, moi = p.id === q.moi, hote = p.id === q.hote;
    if (G.im !== im) {
      const neuf = document.createElement('span'); neuf.innerHTML = ph ? `<img class="bd-photo" src="${ph}" alt="">` : o.perso(p, pret); const vieux = [...G.corps.children], i = neuf.querySelector('img'), fini = () => vieux.forEach(e => e.remove()); G.corps.appendChild(neuf); G.im = im;
      if (!vieux.length || !i || i.complete) fini(); else { i.addEventListener('load', fini, { once: true }); setTimeout(fini, 900); }   // pas de trou entre les deux images
    }
    const sig = [p.name, pret, moi, hote, p.enJeu].join('|'); if (G.sig === sig) return; const avant = G.pret; G.sig = sig; sale = true; G.pret = pret;
    G.el.classList.toggle('is-ready', pret || !!p.enJeu); G.tag.className = `bd-tag${pret ? ' is-ready' : ''}${moi ? ' is-me' : ''}${p.enJeu ? ' is-jeu' : ''}`;
    G.tag.innerHTML = `<b title="${esc(p.name)}${hote ? ' (hôte)' : ''} : ${p.enJeu ? 'en jeu' : pret ? 'prêt' : 'pas prêt'}">${hote ? o.ico('crown') : ''}${p.enJeu ? o.ico('g-note') : pret ? o.ico('g-check') : ''}<span>${esc(p.name)}</span></b>`;
    if (pret && avant === false && G.etat === 'assis' && q.vivant && !calme()) { son.saut?.(); joue(G.corps, [{ transform: 'none' }, { transform: 'translateY(-11%) rotate(-3deg)', offset: .4, easing: 'ease-in' }, { transform: 'scale(1.06, .92)', offset: .76 }, { transform: 'none' }], { duration: 440, easing: 'ease-out' }); }
  }
  // Il tombe dans son siège
  function tomber(G) {
    const q = place(v, G.n), p = proj(v, q.x, q.y + .6, q.z + .3); G.etat = 'assis'; poser(G); G.el.hidden = G.tag.hidden = false; ranger();
    joue(G.corps, [{ transform: 'translateY(-26%) scale(.97, 1.05)', easing: 'cubic-bezier(.5, 0, .9, .6)' }, { transform: 'translateY(0) scale(1.09, .86)', offset: .34, easing: 'ease-out' }, { transform: 'translateY(-2.5%) scale(.96, 1.05)', offset: .6 }, { transform: 'scale(1.02, .98)', offset: .82 }, { transform: 'none' }], { duration: 520 });
    dort(165).then(() => { if (mort) return; son.assis?.(); pouf(p.x, p.y, p.k, zR(v, q.rang) + 4); banquette(q, G); });
    joue(G.tag.firstChild || G.tag, [{ transform: 'translateY(-50%) scale(.2)', opacity: 0 }, { transform: 'translateY(-50%) scale(1.14)', opacity: 1, offset: .6 }, { transform: 'translateY(-50%)' }], { duration: 300, delay: 260, fill: 'backwards', easing: 'ease-out' });
  }

  /* Il arrive : la porte s'ouvre, il descend l'allée en sautillant, saute au-dessus de sa place et s'assoit */
  async function arriver(G) {
    G.etat = 'marche'; G.el.hidden = G.tag.hidden = true; const now = performance.now(), t = Math.max(now, tour); tour = t + 560; await dort(t - now);
    if (mort || gens.get(G.id) !== G) return;
    const F = f(), k0 = proj(v, 0, 0, 0).k, m = document.createElement('div'), ph = o.photo?.(G.p), T = (p, haut, a, sx = 1, sy = 1) => { const q = proj(v, p[0], p[1] + haut, p[2]), k = q.k / k0; return `translate(${(q.x * F).toFixed(1)}px, ${(q.y * F).toFixed(1)}px) rotate(${a}deg) scale(${(k * sx).toFixed(3)}, ${(k * sy).toFixed(3)})`; };
    const w = DEBOUT.w * k0 * F, h = DEBOUT.h * k0 * F; m.className = 'bd-m'; m.style.cssText = `width:${w}px;height:${h}px;margin:${-DEBOUT.pied * h}px 0 0 ${-w / 2}px;transform-origin:50% ${DEBOUT.pied * 100}%;z-index:1`; m.innerHTML = ph ? `<img class="bd-photo" src="${ph}" alt="">` : o.debout(G.p); el.appendChild(m);
    let p = [0, yb - .5, zb - 1.3], c = 1, n = 0; m.style.transform = T(p, 0, 0); porte(1);
    const saut = async (q, haut, d, z) => { m.style.zIndex = z; m.style.transform = T(q, 0, 0); await joue(m, [{ transform: T(p, 0, -4 * c, 1.05, .93), easing: 'cubic-bezier(.2, .7, .5, 1)' }, { transform: T([(p[0] + q[0]) / 2, Math.max(p[1], q[1]), (p[2] + q[2]) / 2], haut, 5 * c, .97, 1.05), offset: .5, easing: 'cubic-bezier(.5, 0, .8, .4)' }, { transform: T(q, 0, 4 * c, 1.05, .93) }], { duration: d }); p = q; c = -c; };
    await dort(170); await saut([0, yb, zb + .55], .5, 270, 1); porte(-1);
    for (;;) {   // jusqu'à sa rangée (elle peut changer en route)
      if (mort || gens.get(G.id) !== G) { m.remove(); return; }
      const but = place(v, G.n).z + .45; if (p[2] > but - .05 || n++ > 12) break; const z = Math.min(but, p[2] + 1.02); son.pas?.(n); await saut([0, sol(v, z), z], .34, 168, zR(v, rangDe(v, z)) + 6);
    }
    const q = place(v, G.n), z = zR(v, q.rang) + 6, haut = [q.x, q.y + 1.15, q.z + .1]; m.style.zIndex = z; await joue(m, [{ transform: T(p, 0, 0, 1.08, .88), easing: 'cubic-bezier(.2, .6, .4, 1)' }, { transform: T(haut, 0, 9 * q.cote, .96, 1.05) }], { duration: 250, fill: 'forwards' });
    m.remove(); if (mort || gens.get(G.id) !== G) return; tomber(G);
  }
  // Il change de place : un saut de siège en siège
  async function sauter(G, de) {
    const a = place(v, de), b = place(v, G.n), A = assis(v, a), B = assis(v, b), F = f(), S = window.Pompe3D.SEAT, dx = (A.l + S.x * A.w - B.l - S.x * B.w) * F, dy = (A.t + S.y * A.h - B.t - S.y * B.h) * F, s = A.k / B.k; G.etat = 'marche'; poser(G); const z = G.el.style.zIndex; G.el.style.zIndex = Math.max(zR(v, a.rang), zR(v, b.rang)) + 7; G.el.style.transformOrigin = `${S.x * 100}% ${S.y * 100}%`; G.tag.hidden = true; son.saut?.();
    await joue(G.el, [{ transform: `translate(${dx}px, ${dy}px) scale(${s})`, easing: 'cubic-bezier(.25, .7, .5, 1)' }, { transform: `translate(${dx * .4}px, ${dy * .4 - B.h * F * .42}px) scale(${(s + 1) / 2}) rotate(${dx < 0 ? 7 : -7}deg)`, offset: .56, easing: 'cubic-bezier(.5, 0, .8, .5)' }, { transform: `translateY(${-B.h * F * .24}px)` }], { duration: 340 });
    if (mort || gens.get(G.id) !== G) return; G.el.style.zIndex = z; tomber(G);
  }
  // Il s'en va
  async function sortir(G, vif) {
    if (vif && G.etat === 'assis' && !calme()) { const q = place(v, G.n), p = proj(v, q.x, q.y + 1.2, q.z); G.tag.remove(); await joue(G.corps, [{ transform: 'scale(1.06, .92)', opacity: 1 }, { transform: 'translateY(-30%) scale(.95, 1.06)', opacity: 1, offset: .55 }, { transform: 'translateY(-38%) scale(.3)', opacity: 0 }], { duration: 380, easing: 'ease-out' }); pouf(p.x, p.y, p.k, zR(v, q.rang) + 4); }
    G.el.remove(); G.tag.remove();
  }
  // Les places vides : la prochaine invite un ami, les autres servent à changer de siège
  function libres(q) {
    const pris = new Set([...gens.values()].map(G => G.n)); let plus = q.plein || q.seul === undefined ? -1 : 0; while (plus >= 0 && pris.has(plus)) plus++;
    $$('.bd-place').forEach(b => { const n = +b.dataset.n, on = n === plus; b.hidden = pris.has(n); b.classList.toggle('is-plus', on); b.setAttribute('aria-label', on ? 'Inviter un ami' : `S’asseoir ici, rangée ${place(v, n).rang + 1}`); b.firstChild.innerHTML = on ? `<em>+</em>${q.seul ? '<small>Invite un ami</small>' : ''}` : ''; });
  }
  /* list : les joueurs dans l'ordre d'arrivée { id, name, skin, ready, place, photo, enJeu, arrive } ; arrive : on le voit entrer
     q : { moi, hote, vivant (l'écran est visible), seul, plein } */
  U.maj = (list, q = {}) => {
    const plan = U.plan = placer(list, memo);
    gens.forEach((G, k) => { if (plan.has(k)) return; gens.delete(k); memo.delete(k); sortir(G, q.vivant); });
    list.forEach(p => {
      const n = plan.get(p.id); if (n == null) return; memo.set(p.id, n); let G = gens.get(p.id); const neuf = !G;
      if (neuf) gens.set(p.id, G = creer(p, n)); habiller(G, p, q);
      if (neuf) { if (p.arrive && q.vivant && !calme()) arriver(G); }
      else if (G.n !== n) { const de = G.n; G.n = n; if (G.etat === 'assis') { if (q.vivant && !calme()) sauter(G, de); else poser(G); } }
    });
    libres(q); ranger(); if (list.length > 1) prechauffe();
  };
  // Une bulle au-dessus de sa tête
  U.bulle = (k, txt) => {
    const G = gens.get(k); if (!G || G.etat !== 'assis' || !txt) return; const q = place(v, G.n), p = proj(v, q.x, q.y + 2.75, q.z), b = document.createElement('div'); G.dit?.remove(); G.dit = b;
    b.className = 'bd-bulle'; b.style.cssText = `${box(v, p.x, p.y, 0)};z-index:130`; b.innerHTML = `<p>${esc(String(txt).slice(0, 90))}</p>`; el.appendChild(b); const d = b.firstChild.getBoundingClientRect(), c = el.getBoundingClientRect(), g = d.left - c.left - 6, r = c.right - d.right - 6; b.style.setProperty('--dx', `${g < 0 ? -g : r < 0 ? r : 0}px`);
    setTimeout(() => { b.classList.add('is-fin'); setTimeout(() => b.remove(), 260); }, 2600 + Math.min(2400, String(txt).length * 45));
  };
  U.vide = () => { gens.forEach(G => { G.el.remove(); G.tag.remove(); }); gens.clear(); memo.clear(); U.plan = new Map(); $$('.bd-m, .bd-bulle, .bd-pouf').forEach(e => e.remove()); passants = 0; tour = 0; el.classList.remove('is-ouverte', 'is-route'); };
  U.stop = () => { mort = true; U.vide(); host.innerHTML = ''; };
  U.gens = gens;
  el.addEventListener('click', e => { const b = e.target.closest('.bd-place'); if (!b) return; if (b.classList.contains('is-plus')) o.invite?.(); else o.bouge?.(+b.dataset.n); });
  return U;
}

window.PompeLobby = { PLACE, ALLEE, RANG, MARCHE, PLACES, VUES, vue, proj, place, FOND, bande, cadrePorte, sol, placer, ouvre };
})();
