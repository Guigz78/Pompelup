/* ============================================
   Pompelup — blind test + boosters de vinyles
   Mobile first · vanilla JS · état en localStorage
   ============================================ */
(() => {
'use strict';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ico = (n, c) => window.ico(n, c);
const LIBRE = window.POMPE.libre;   // édition libre de droits (config.js)
const LOGO_SRC = 'assets/logo.svg';
const SONGS = (window.SONGS || []).filter(s => !s.q || (window.PREVIEWS || {})[s.id]);   // films, jeux, dessins animés, pubs : seulement avec un extrait relu
// Thèmes où l'on cherche l'œuvre et pas la chanson
const THEMES = {
  Film: { ask: 'C’est quel film\u00A0?', when: 'Ce film est sorti quand\u00A0?', ph: 'Film…', ic: 'g-film', mot: ['Film', 'Bon film', 'le bon film'] },
  'Jeux vidéo': { ask: 'C’est quel jeu\u00A0?', when: 'Ce jeu est sorti quand\u00A0?', ph: 'Jeu…', ic: 'g-pad', mot: ['Jeu', 'Bon jeu', 'le bon jeu'] },
  BD: { ask: 'C’est quel dessin animé ou quelle BD\u00A0?', when: 'C’est sorti quand\u00A0?', ph: 'Titre…', ic: 'g-pow' },
  Pub: { ask: 'C’est quelle pub\u00A0?', when: 'Cette pub est passée quand\u00A0?', ph: 'Marque…', ic: 'g-mega', mot: ['Marque', 'Bonne marque', 'la bonne marque'] },
};
const themeOf = s => (s?.q && THEMES[s.genre]) || null;
const motOf = s => themeOf(s)?.mot || ['Titre', 'Bon titre', 'le bon titre'];   // ce qu'on écrit dans la première case du mode Saisie
const sameKind = s => q => (s.q ? q.genre === s.genre && !s.sauf?.includes(q.title) : !q.q);   // un film ne se devine que parmi des films ; « sauf » : une autre marque a aussi pris ce morceau
const byOf = s => s.track ? `«\u00A0${s.track}\u00A0»\u00A0· ${s.artist}` : s.artist;   // ce qu'on entend, sous le nom de l'œuvre
const dated = s => typeof s.flou === 'string' ? '' : ` · ${s.year}`;   // l'année d'une pub ancienne n'est parfois connue qu'à la décennie près
// La pub en une ligne : « Pub de 2009 : les bébés en rollers »
const adLine = (s, date = true) => s.genre !== 'Pub' || (!date && !s.pub) ? '' : (!date || s.flou === '?' ? 'La pub' : typeof s.flou === 'string' ? `Pub des ${s.flou}` : `Pub de ${s.year}`) + (s.pub ? `\u00A0: ${s.pub}` : '');
const VINYLS = SONGS.filter(s => s.genre !== 'Pub');   // une pub se devine, elle ne se collectionne pas
const SONG = new Map(SONGS.map(s => [s.id, s]));
const REDUCED = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString('fr-FR');
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const pickOne = a => a[Math.floor(Math.random() * a.length)];
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function hashStr(s) { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; }

/* ---------------- Sauvegarde ---------------- */
const STORE_KEY = LIBRE ? 'pompelup_libre_v1' : 'pompelup_quiz_v1';   // chaque édition a ses vinyles
const GAUGE_MAX = 10;
const LEVELS_PER_BOOSTER = 3;
const defaults = () => ({
  xp: 0, best: 0, games: 0, found: 0, played: 0,
  streak: { count: 0, last: null },
  daily: null,
  boosters: 1, goldBoosters: 0, gauge: 0, opened: 0, coll: {},
  coins: 100, gift: null, name: '', onboarded: false,
  owned: { skin: ['rookie', 'crate'], acc: [], disc: ['classic'], theme: ['nuit'], fx: ['sparks'] },
  equip: { skin: 'rookie', acc: { head: null, eyes: null, ears: null, neck: null }, disc: 'classic', theme: 'nuit', fx: 'sparks' },
  story: {},
  stats: { bestCombo: 0, fast: 0, perfect: 0, dailyWins: 0, bestStreak: 0, fever: 0, folie: 0, riders: 0 }, bestRun: 0, awards: {},
  ach: {}, achSeen: {}, missions: null, pass: null,
  jokers: { x2: 2, steal: 1 }, bundles: [],
  room: { pins: [], wall: 'peach', couch: 'teal', frame: 'wood' },
  settings: { sound: true, haptics: true, folie: true },
  prefs: { cat: 'all', mode: 'choice', rounds: 10 },
});
const store = (() => {
  const d = defaults();
  try {
    const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
    const merged = Object.assign(d, raw);
    for (const k of ['prefs', 'streak', 'equip', 'stats', 'settings', 'ach', 'achSeen', 'story', 'jokers', 'room']) merged[k] = Object.assign(defaults()[k], raw[k]);
    delete merged.equip.avatar;
    merged.equip.acc = Object.assign(defaults().equip.acc, (raw.equip || {}).acc);
    for (const k of Object.keys(merged.equip.acc)) if (!(k in defaults().equip.acc)) delete merged.equip.acc[k];
    merged.owned = Object.fromEntries(Object.entries(defaults().owned).map(([k, base]) => [k, [...new Set([...base, ...((raw.owned || {})[k] || [])])]]));
    merged.coll = Object.assign({}, raw.coll);
    return merged;
  } catch (e) { return d; }
})();
const save = () => {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) {}
  // Connecté : la progression part aussi dans le cloud (regroupée toutes les 3 s)
  if (window.PompeAuth?.user) window.PompeAuth.pushSave(store);
};
store.stats.bestStreak = Math.max(store.stats.bestStreak, store.streak.count || 0);

/* ---------------- Dates, streak, niveau ---------------- */
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayDiff = (a, b) => {
  const [y1, m1, d1] = a.split('-').map(Number), [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 864e5);
};
const currentStreak = () => { const s = store.streak; return s.last && dayDiff(s.last, dayKey()) <= 1 ? s.count : 0; };
const playedToday = () => store.streak.last === dayKey();
function recordPlay() {
  const today = dayKey(), s = store.streak;
  if (s.last === today) return false;
  s.count = s.last && dayDiff(s.last, today) === 1 ? s.count + 1 : 1;
  s.last = today;
  return true;
}
function levelOf(xp) {
  let lvl = 1, need = 300, rest = xp;
  while (rest >= need) { rest -= need; lvl++; need = Math.round(need * 1.15); }
  return { lvl, rest, need, pct: rest / need };
}
// Chaque niveau donne 100 jetons ; un booster tous les 3 niveaux.
function addXP(n) {
  const before = levelOf(store.xp).lvl;
  store.xp += n;
  const after = levelOf(store.xp).lvl, gained = after - before;
  const boosters = Math.floor((after - 1) / LEVELS_PER_BOOSTER) - Math.floor((before - 1) / LEVELS_PER_BOOSTER);
  if (gained > 0) { store.boosters += boosters; store.coins += 100 * gained; }
  addXP.boosters = boosters;
  return gained;
}
// Retourne le nombre de boosters gagnés par la jauge.
function addGauge(n) {
  store.gauge += n;
  let won = 0;
  while (store.gauge >= GAUGE_MAX) { store.gauge -= GAUGE_MAX; store.boosters++; won++; }
  return won;
}
const msToMidnight = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); return m - n; };
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':'); };

/* ---------------- Catégories ---------------- */
// illu : illustration de genre, pos : cadrage, bg : fond de la vignette
const CATS = [
  { id: 'all', name: 'Tout mélangé', illu: 'assets/illu-dance.svg', pos: '50% 40%', bg: '#FDE68A', test: s => !s.q || s.mix },   // les films et génériques que tout le monde connaît s'y glissent aussi
  { id: 'Pop', name: 'Pop', illu: 'assets/illu-pop.png', pos: '50% 30%', bg: '#BAE6FD' },
  { id: 'Rock', name: 'Rock', illu: 'assets/illu-rock.svg', pos: '40% 30%', bg: '#A7F3D0' },
  { id: 'Hip-Hop', name: 'Hip-Hop', illu: 'assets/illu-rap.svg', pos: '50% 35%', bg: '#FBCFE8' },
  { id: 'Dance', name: 'Dance', illu: 'assets/illu-dance.svg', pos: '30% 60%', bg: '#DDD6FE' },
  { id: 'Pop Française', name: 'Pop FR', illu: 'assets/illu-pop.png', pos: '70% 70%', bg: '#FECACA' },
  { id: 'Rap Français', name: 'Rap FR', illu: 'assets/illu-rap.svg', pos: '30% 70%', bg: '#FED7AA' },
  { id: 'Latino', name: 'Latino', illu: 'assets/illu-monde.svg', pos: '50% 40%', bg: '#FDE68A' },
  { id: 'K-Pop', name: 'K-Pop', illu: 'assets/illu-pop.png', pos: '20% 50%', bg: '#F5D0FE' },
  { id: 'd70', name: '60s & 70s', illu: 'assets/illu-jazz.svg', pos: '60% 30%', bg: '#FED7AA', test: s => !s.q && s.year < 1980 },
  { id: 'd80', name: 'Années 80', illu: 'assets/illu-rap.svg', pos: '60% 20%', bg: '#C7D2FE', test: s => !s.q && s.year >= 1980 && s.year < 1990 },
  { id: 'd90', name: 'Années 90', illu: 'assets/illu-rock.svg', pos: '80% 70%', bg: '#BBF7D0', test: s => !s.q && s.year >= 1990 && s.year < 2000 },
  { id: 'd00', name: 'Années 2000', illu: 'assets/illu-dance.svg', pos: '80% 40%', bg: '#FBCFE8', test: s => !s.q && s.year >= 2000 && s.year < 2010 },
  { id: 'd10', name: 'Années 2010', illu: 'assets/illu-pop.png', pos: '80% 20%', bg: '#BAE6FD', test: s => !s.q && s.year >= 2010 && s.year < 2020 },
  { id: 'd20', name: 'Années 2020', illu: 'assets/illu-monde.svg', pos: '20% 60%', bg: '#A5F3FC', test: s => !s.q && s.year >= 2020 },
  // toujours à la fin : les codes des salons publics suivent l'ordre de la liste
  { id: 'Film', name: 'Films', illu: 'assets/illu-film.svg', pos: '50% 60%', bg: '#FFE0C2', isNew: true },
  { id: 'Jeux vidéo', name: 'Jeux vidéo', illu: 'assets/illu-jeu.svg', pos: '50% 50%', bg: '#DCD6FF', isNew: true },
  { id: 'BD', name: 'BD & animés', illu: 'assets/illu-bd.svg', pos: '50% 50%', bg: '#CDEFFF', isNew: true },
  { id: 'Pub', name: 'Pubs TV', illu: 'assets/illu-pub.svg', pos: '50% 50%', bg: '#C8F0DA', isNew: true },
].filter(c => !LIBRE).concat(LIBRE ? [
  { id: 'all', name: 'Tout mélangé', illu: 'assets/illu-dance.svg', pos: '50% 40%', bg: '#FDE68A', test: () => true },
  { id: 'Classique', name: 'Classique', illu: 'assets/illu-jazz.svg', pos: '50% 40%', bg: '#DDD6FE' },
  { id: 'Comptines', name: 'Comptines', illu: 'assets/illu-pop.png', pos: '50% 30%', bg: '#BAE6FD' },
  { id: 'Monde', name: 'Airs du monde', illu: 'assets/illu-monde.svg', pos: '50% 40%', bg: '#FED7AA' },
  { id: 'Fêtes', name: 'Noël et fêtes', illu: 'assets/illu-dance.svg', pos: '30% 60%', bg: '#FBCFE8' },
] : []).map(c => Object.assign(c, { test: c.test || (s => s.genre === c.id) })).filter(c => !c.isNew || SONGS.filter(c.test).length >= 12);
const CATS_SHOWN = [CATS[0], ...CATS.filter(c => c.isNew), ...CATS.slice(1).filter(c => !c.isNew)];
const catById = id => CATS.find(c => c.id === id) || CATS[0];
const poolFor = id => SONGS.filter(catById(id).test);

/* ---------------- Raretés des vinyles ---------------- */
const RARITIES = ['common', 'rare', 'epic', 'legendary'];
const RANK = { common: 0, rare: 1, epic: 2, legendary: 3, mythic: 4 };   // « mythic » : seulement pour les skins
const R_NAME = { common: 'Commune', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire', mythic: 'Mythique' };
const R_COLOR = { common: '#AFAFAF', rare: '#1CB0F6', epic: '#CE82FF', legendary: '#FFC800', mythic: '#FF4FA3' };
const R_GLOW = { common: 'rgba(175,175,175,.28)', rare: 'rgba(28,176,246,.55)', epic: 'rgba(206,130,255,.6)', legendary: 'rgba(255,200,0,.7)' };
const R_RAY = { common: 'rgba(255,255,255,.05)', rare: 'rgba(28,176,246,.14)', epic: 'rgba(206,130,255,.18)', legendary: 'rgba(255,200,0,.24)' };
// Les vinyles sont certifiés comme les vrais disques : classique, or, platine, diamant
const V_NAME = { common: 'Classique', rare: 'Or', epic: 'Platine', legendary: 'Diamant' };
const V_NAMES = { common: 'Classiques', rare: 'Or', epic: 'Platine', legendary: 'Diamant' };
const V_DISC = { common: 'Disque classique', rare: 'Disque d’or', epic: 'Disque de platine', legendary: 'Disque de diamant' };
const V_COLOR = { common: '#D9D3EA', rare: '#FFC21A', epic: '#D5E2F5', legendary: '#8FF0FF' };
const V_GLOW = { common: 'rgba(205,190,255,.3)', rare: 'rgba(255,190,20,.6)', epic: 'rgba(190,215,255,.62)', legendary: 'rgba(120,235,255,.72)' };
const V_RAY = { common: 'rgba(255,255,255,.05)', rare: 'rgba(255,205,60,.18)', epic: 'rgba(220,235,255,.18)', legendary: 'rgba(170,245,255,.26)' };
// Couleurs d'une carte de booster : un vinyle a sa certification, un accessoire garde sa rareté
const tintOf = c => c.acc ? [R_COLOR[c.rarity], R_GLOW[c.rarity], R_RAY[c.rarity]] : [V_COLOR[c.rarity], V_GLOW[c.rarity], V_RAY[c.rarity]];
const DUP_COINS = { common: 15, rare: 40, epic: 100, legendary: 250 };
const LEGENDARY_IDS = new Set(['s3', 's2', 's1', 's16', 's15', 's211', 's286', 's4', 's6', 's29', 's331', 's76', 's5', 's39', 's186', 's156', 's661', 's11', 's490', 's894', 's75', 's12', 's157', 's868', 's188', 's53', 's27', 's14']);
const EPIC_IDS = new Set(['s52', 's9', 's7', 's8', 's13', 's91', 's38', 's37', 's200', 's49', 's195', 's487', 's78', 's496', 's352', 's34', 's48', 's10', 's462', 's453', 's71', 's35', 's68', 's246', 's280', 's17', 's21', 's23', 's121', 's359', 's673', 's167', 's851', 's206', 's187', 's189']);
const RARITY = new Map(SONGS.map(s => {
  if (s.rar) return [s.id, s.rar];
  if (LEGENDARY_IDS.has(s.id)) return [s.id, 'legendary'];
  if (EPIC_IDS.has(s.id)) return [s.id, 'epic'];
  const h = hashStr(s.id) % 100;
  return [s.id, h < 5 ? 'epic' : h < 31 ? 'rare' : 'common'];
}));
const BY_RARITY = Object.fromEntries(RARITIES.map(r => [r, VINYLS.filter(s => RARITY.get(s.id) === r)]));
const ODDS = { common: 62, rare: 28, epic: 8.5, legendary: 1.5 };
const ODDS_LAST = { rare: 75, epic: 20, legendary: 5 };
const ODDS_WELCOME = { epic: 70, legendary: 30 };
const ODDS_GOLD = { rare: 55, epic: 35, legendary: 10 };
const ODDS_GOLD_LAST = { epic: 75, legendary: 25 };
function roll(table) {
  let r = Math.random() * Object.values(table).reduce((a, b) => a + b, 0);
  for (const [k, w] of Object.entries(table)) { if ((r -= w) < 0) return k; }
  return Object.keys(table)[0];
}

/* ================= MÉTA-JEU : jetons, skins, succès, missions ================= */
const COSMETICS = {
  disc: [
    { id: 'classic', name: 'Classique', rarity: 'common', price: 0, desc: 'Le noir mat indémodable.' },
    { id: 'crystal', name: 'Cristal', rarity: 'rare', price: 350, desc: 'Un vinyle translucide couleur glacier.' },
    { id: 'splatter', name: 'Éclaboussures', rarity: 'rare', price: 450, desc: 'Vinyle blanc éclaboussé de peinture.' },
    { id: 'marble', name: 'Marbre bleu', rarity: 'rare', price: 500, desc: 'Des volutes bleues pressées dans la cire.' },
    { id: 'neon', name: 'Néon', rarity: 'epic', price: 750, desc: 'Des sillons qui brillent comme en boîte de nuit.' },
    { id: 'lava', name: 'Lave', rarity: 'epic', price: 850, desc: 'Un disque en fusion, à ne pas toucher.' },
    { id: 'holo', name: 'Holographique', rarity: 'legendary', unlock: 'legend', desc: 'Toutes les couleurs à la fois.' },
    { id: 'gold', name: 'Disque d’or', rarity: 'legendary', unlock: 'level', desc: 'Réservé aux légendes du blind test.' },
  ],
  theme: [
    { id: 'nuit', bus: 'classic', name: 'Le Pompebus', rarity: 'common', price: 0, desc: 'Le camping-car d’origine : bandes années 70 et pavillon de gramophone sur le toit.' },
    { id: 'sunset', bus: 'sunset', name: 'Coucher de soleil', rarity: 'rare', price: 400, desc: 'Deux planches de surf, un palmier et la plage à chaque virage.' },
    { id: 'retro', bus: 'retro', name: 'Moutarde 70', rarity: 'rare', price: 650, desc: 'Moutarde, orange et boule à facettes : le bus de mamie, version discothèque.' },
    { id: 'burger', bus: 'burger', name: 'Pompe-Burger', rarity: 'rare', price: 700, desc: 'Un burger géant sur le toit. Oui, il est livré avec la sauce.' },
    { id: 'ocean', bus: 'requin', name: 'Le Requin', rarity: 'epic', price: 1200, desc: 'Aileron, dents et mauvaise humeur. Personne ne te doublera.' },
    { id: 'safari', bus: 'safari', name: 'Zébré', rarity: 'epic', price: 1200, desc: 'Impossible à perdre sur un parking. Ou alors dans un troupeau.' },
    { id: 'flammes', bus: 'flammes', name: 'Hot-Rod', rarity: 'epic', price: 1500, desc: 'Flammes peintes à la main et pots d’échappement qui crachent du feu.' },
    { id: 'club', bus: 'club', name: 'Club laser', rarity: 'epic', unlock: 'perfect', desc: 'Néons vert et violet, gyrophares : une boîte de nuit sur roues.' },
    { id: 'aurora', bus: 'aurora', name: 'Aurore boréale', rarity: 'legendary', unlock: 'streak', desc: 'Le ciel du Grand Nord sur la carrosserie et deux pingouins sur le toit.' },
    { id: 'galaxie', bus: 'galaxie', name: 'La Soucoupe', rarity: 'legendary', price: 3500, desc: 'Peinture galaxie et un copilote… venu de très loin.' },
    { id: 'or', bus: 'or', name: 'Tout en or', rarity: 'legendary', price: 5000, desc: 'Une couronne sur le toit. Discret, donc.' },
    { id: 'noel', bus: 'noel', name: 'Traîneau de Noël', rarity: 'legendary', price: 2500, season: 'noel', desc: 'Des cadeaux plein le toit, des bois de renne et un nez rouge qui brille.' },
  ],
  fx: [
    { id: 'sparks', name: 'Étincelles', rarity: 'common', price: 0, glyphs: ['sparkle', 'star', 'sparkle'], desc: 'Une gerbe d’étoiles dorées.' },
    { id: 'notes', name: 'Notes de musique', rarity: 'rare', price: 300, glyphs: ['note', 'note', 'note'], desc: 'Des notes qui s’envolent.' },
    { id: 'hearts', name: 'Cœurs', rarity: 'rare', price: 300, glyphs: ['heart', 'heart', 'heart'], desc: 'Pour les coups de cœur musicaux.' },
    { id: 'flames', name: 'Flammes', rarity: 'epic', price: 550, glyphs: ['flame'], desc: 'Tu es en feu, et ça se voit.' },
    { id: 'coins', name: 'Pluie de jetons', rarity: 'legendary', unlock: 'combo', glyphs: ['coin'], desc: 'Chaque bonne réponse fait pleuvoir des jetons.' },
  ],
  skin: window.PompeChar.SKINS,
  acc: window.PompeChar.ACCESSORIES,
};
const KINDS = ['skin', 'acc', 'disc', 'theme', 'fx'];
const KIND_NAME = { skin: 'Skin', acc: 'Accessoire', disc: 'Vinyle de platine', theme: 'Camping-car', fx: 'Effet de victoire' };
const KIND_NAMES = { skin: 'Skins', acc: 'Accessoires', disc: 'Vinyles de platine', theme: 'Camping-cars', fx: 'Effets de victoire' };
const itemOf = (kind, id) => COSMETICS[kind]?.find(i => i.id === id);
const itemName = (kind, it) => it.name;
const mySkin = () => window.PompeChar.byId(store.equip.skin);
const charHTML = (sk = mySkin(), opts) => (window.PompeChar.html || window.PompeChar.svg)(sk, opts || {});
// Accessoires équipés, indexés par emplacement, prêts pour le rendu
const myAccs = (extra) => {
  const out = {};
  for (const [slot, id] of Object.entries(store.equip.acc)) { const a = id && window.PompeChar.accById(id); if (a) out[slot] = a; }
  if (extra) out[extra.slot] = extra;
  return out;
};
const meHTML = (opts = {}) => charHTML(mySkin(), Object.assign({ accs: myAccs() }, opts));
const meCab = (opts = {}) => window.PompeChar.cabHTML(mySkin(), Object.assign({ accs: myAccs() }, opts));   // mon personnage au volant
const isEquipped = (kind, id) => kind === 'acc' ? Object.values(store.equip.acc).includes(id) : store.equip[kind] === id;
const isOwned = (kind, id) => store.owned[kind].includes(id);
function own(kind, id) { if (!isOwned(kind, id)) store.owned[kind].push(id); }

// Skins de saison : en vente seulement à leur période (on les garde pour toujours quand on les a)
const SEASONS = { noel: { name: 'Édition de Noël', from: [12, 1], to: [1, 6] } };
function seasonEnd(it, now = new Date()) {
  const s = SEASONS[it.season]; if (!s) return null;
  for (const y of [now.getFullYear() - 1, now.getFullYear()]) { const a = new Date(y, s.from[0] - 1, s.from[1]), b = new Date(y + (s.to[0] < s.from[0] ? 1 : 0), s.to[0] - 1, s.to[1] + 1); if (now >= a && now < b) return b; }
  return null;
}
const onSale = it => !it.season || !!seasonEnd(it);
const forSale = kind => COSMETICS[kind].filter(it => isOwned(kind, it.id) || onSale(it));   // hors saison, un objet de saison n'apparaît que si on l'a
const seasonDays = it => { const e = seasonEnd(it); return e ? Math.max(1, Math.ceil((e - Date.now()) / 864e5)) : 0; };
// Couleurs de la scène derrière un personnage : les mythiques ont chacun la leur
const STAGES = { epic: ['#DFA0FF', '#8C43E6', '#351A7E'], legendary: ['#FFD98A', '#D9702E', '#4A1B66'] };
const stageOf = it => it.stage || STAGES[it.rarity] || ['#A98BFF', '#6D49F2', '#33208F'];
const stageVars = it => stageOf(it).map((x, k) => `--s${k + 1}:${x}`).join(';');
const paintStage = (el, it) => stageOf(it).forEach((col, k) => el.style.setProperty(`--s${k + 1}`, col));
/* Pose un personnage dans « host » : l'image tout de suite, puis la 3D vivante par-dessus.
   Rien ne se passe si c'est déjà le bon personnage. */
function mountChar(host, sk, o = {}) {
  const sig = JSON.stringify([sk.id, o.accs || 0, o.mood || '', o.stage || '', o.heure || '']);
  if (host.dataset.sig === sig && (host._wait || host._live?.on || host._flat)) return;
  host._live?.stop(); clearTimeout(host._wait);
  if (host.dataset.sig !== sig || !host.firstElementChild) host.innerHTML = charHTML(sk, { mood: o.mood, accs: o.accs });
  host.dataset.sig = sig; host._flat = false;
  const start = () => {
    const late = INTRO_END - performance.now();
    if (late > 30) { host._wait = setTimeout(start, late); return; }
    host._wait = null;
    if (!host.offsetParent) { host.dataset.sig = ''; return; }
    host._live = window.PompeChar.live(host, sk, Object.assign({ mood: 'happy' }, o, { onTap: (h, p) => { if (o.onSide && p && (p.x < .1 || p.x > .9)) return o.onSide(); o.onTap?.(); h.play(sk.dance || 'groove', 8); danceSound(); buzz(15); } }));
    host._flat = !host._live;   // appareil trop lent : on garde l'image
  };
  host._wait = setTimeout(start, Math.max(o.delay ?? 90, INTRO_END - performance.now()));
}
let INTRO_END = 0;   // pendant l'écran d'ouverture, le titre passe avant la 3D
// Petite boucle funky de 8 temps quand un personnage danse
function danceSound(beats = 8, bpm = 112) {
  if (!soundOn()) return;
  const q = 60 / bpm, bass = [0, null, 0, 3, 5, null, 3, -2];
  for (let b = 0; b < beats; b++) {
    rawTone(125, .15, 'sine', .3, b * q, 44);
    if (b % 2) noise(.13, 2400, 1300, .13, 'bandpass', b * q);
    noise(.045, 9500, 8000, .05, 'highpass', (b + .5) * q);
    const n = bass[b % 8]; if (n !== null) rawTone(note(41 + n), .2, 'triangle', .15, b * q);
    if (b % 4 === 1 || b % 8 === 6) [65, 68, 72].forEach(m => mallet(m, (b + .5) * q, .035, .16));
  }
}

function discPrevHTML(id) { return `<span class="disc-prev skin-${id}"></span>`; }
function itemPreviewHTML(kind, it) {
  if (kind === 'disc') return discPrevHTML(it.id);
  if (kind === 'theme') return `<span class="bus-prev">${busHTML(it.bus)}</span>`;
  if (kind === 'fx') return `<span class="fx-prev">${[0, 1, 2].map(i => it.glyphs[i % it.glyphs.length]).map(g => g === 'coin' ? '<i class="coin"></i>' : `<i>${ico(g)}</i>`).join('')}</span>`;
  if (kind === 'acc') { return `<span class="char-prev acc-prev">${window.PompeChar.accHTML(it)}</span>`; }   // les mythiques gardent leur tenue
  return `<span class="char-prev">${charHTML(it)}</span>`;
}
function applySkins() {
  const disc = $('#disc'), game = $('#screen-game');
  [...disc.classList].filter(c => c.startsWith('skin-')).forEach(c => disc.classList.remove(c));
  disc.classList.add(`skin-${store.equip.disc}`);
  [...game.classList].filter(c => c.startsWith('theme-')).forEach(c => game.classList.remove(c));
  game.classList.add(`theme-${store.equip.theme}`);
  // Photo de profil si le joueur en a mis une, sinon son personnage
  $('#tab-avatar').innerHTML = store.photo ? `<img class="avatar-photo" src="${store.photo}" alt="">` : meHTML({ head: true });
  $('#pf-avatar-emoji').innerHTML = store.photo ? `<img class="avatar-photo" src="${store.photo}" alt="">` : meHTML({ mood: 'happy' });
  $('#pf-avatar').classList.toggle('has-photo', !!store.photo);
}
function equipItem(kind, id) {
  if (!isOwned(kind, id)) return;
  if (kind === 'acc') { const a = itemOf('acc', id); store.equip.acc[a.slot] = id; }
  else store.equip[kind] = id;
  save();
  applySkins();
}

/* Jetons */
function renderCoins(bump = false) {
  $$('.coins-n').forEach(el => {
    el.textContent = fmt(store.coins);
    if (bump) { el.classList.remove('is-bump'); void el.offsetWidth; el.classList.add('is-bump'); }
  });
}
function addCoins(n) {
  if (!n) return;
  sfx.coin();
  store.coins += n;
  save();
  renderCoins(true);
}
function spendCoins(n) {
  if (store.coins < n) return false;
  store.coins -= n;
  save();
  renderCoins(true);
  return true;
}

/* Succès à paliers */
const ACHS = [
  { id: 'games', icon: 'g-play', color: 'blue', name: 'Habitué', label: n => `Joue ${plural(n, 'partie', 'parties')}`, val: () => store.games,
    tiers: [[1, { coins: 50 }], [10, { coins: 100, boosters: 1 }], [50, { coins: 300 }], [200, { coins: 500, gold: 1 }]] },
  { id: 'found', icon: 'g-note', color: 'purple', name: 'Mélomane', label: n => `Trouve ${n} chansons`, val: () => store.found,
    tiers: [[25, { coins: 60 }], [100, { coins: 150 }], [500, { coins: 400 }], [2000, { coins: 1000, gold: 1 }]] },
  { id: 'combo', icon: 'g-bolt', color: 'red', name: 'En feu', label: n => `Atteins un combo ×${n}`, val: () => store.stats.bestCombo,
    tiers: [[3, { coins: 40 }], [5, { coins: 100, item: 'skin:neon' }], [8, { item: 'fx:coins' }], [12, { gold: 1 }]] },
  { id: 'fast', icon: 'g-clock', color: 'blue2', name: 'Oreille d’or', label: n => `Trouve ${n} chansons en moins de 3 s`, val: () => store.stats.fast,
    tiers: [[5, { coins: 60 }], [25, { coins: 150 }], [100, { coins: 400 }]] },
  { id: 'perfect', icon: 'g-target', color: 'green', name: 'Sans faute', label: n => `Termine ${plural(n, 'partie', 'parties')} sans faute (5 manches min.)`, val: () => store.stats.perfect,
    tiers: [[1, { coins: 100 }], [3, { item: 'theme:club' }], [10, { gold: 1 }]] },
  { id: 'coll', icon: 'g-vinyl', color: 'teal', name: 'Collectionneur', label: n => `Possède ${n} vinyles`, val: () => ownedIds().length,
    tiers: [[10, { coins: 80 }], [50, { coins: 200 }], [150, { coins: 500 }], [400, { coins: 1000 }]] },
  { id: 'legend', icon: 'g-star', color: 'gold', name: 'Chasse aux diamants', label: n => `Possède ${plural(n, 'disque de diamant', 'disques de diamant')}`, val: () => ownedIds().filter(id => RARITY.get(id) === 'legendary').length,
    tiers: [[1, { coins: 100 }], [5, { item: 'disc:holo' }], [10, { item: 'skin:gold' }], [15, { coins: 1000, gold: 1 }]] },
  { id: 'streak', icon: 'g-flame', color: 'orange', name: 'Fidèle', label: n => `Joue ${n} jours d’affilée`, val: () => store.stats.bestStreak,
    tiers: [[3, { boosters: 1 }], [7, { item: 'theme:aurora' }], [30, { coins: 1500, gold: 1 }]] },
  { id: 'daily', icon: 'g-eye', color: 'blue2', name: 'Détective', label: n => `Réussis ${plural(n, 'défi du jour', 'défis du jour')}`, val: () => store.stats.dailyWins,
    tiers: [[1, { coins: 50 }], [7, { boosters: 1, item: 'skin:dj' }], [30, { coins: 500 }]] },
  { id: 'opened', icon: 'g-chest', color: 'purple', name: 'Ouvreur', label: n => `Ouvre ${plural(n, 'booster', 'boosters')}`, val: () => store.opened,
    tiers: [[5, { coins: 80 }], [25, { gold: 1 }], [100, { coins: 600 }]] },
  { id: 'fever', icon: 'g-flame', color: 'red', name: 'Poussée de fièvre', label: n => `Déclenche la Fièvre ${n} fois`, val: () => store.stats.fever,
    tiers: [[5, { coins: 60 }], [40, { coins: 250 }], [150, { gold: 1 }]] },
  { id: 'folie', icon: 'g-snail', color: 'green', name: 'Tête brûlée', label: n => `Réussis ${n} manches folles`, val: () => store.stats.folie,
    tiers: [[5, { coins: 60 }], [40, { coins: 250 }], [150, { gold: 1 }]] },
  { id: 'riders', icon: 'g-thumb', color: 'teal', name: 'Bon copain', label: n => `Fais monter ${n} auto-stoppeurs`, val: () => store.stats.riders,
    tiers: [[3, { coins: 60 }], [20, { boosters: 2 }], [60, { gold: 1 }]] },
  { id: 'years', icon: 'g-year', color: 'teal', name: 'Machine à remonter le temps', label: n => `Trouve ${plural(n, 'année', 'années')} pile poil`, val: () => store.stats.years || 0,
    tiers: [[1, { coins: 60 }], [15, { boosters: 2 }], [60, { gold: 1 }]] },
  { id: 'pot', icon: 'g-stop', color: 'red', name: 'Sang-froid', label: n => `Encaisse une cagnotte de ${n} jetons en Survie`, val: () => store.stats.pot || 0,
    tiers: [[50, { coins: 60 }], [200, { boosters: 1 }], [600, { gold: 1 }]] },
  { id: 'run', icon: 'g-wheel', color: 'orange', name: 'Increvable', label: n => `Trouve ${n} chansons dans une Survie`, val: () => store.bestRun || 0,
    tiers: [[10, { coins: 100 }], [25, { boosters: 2 }], [50, { gold: 1 }]] },
  { id: 'level', icon: 'g-crown', color: 'gold', name: 'Légende vivante', label: n => `Atteins le niveau ${n}`, val: () => levelOf(store.xp).lvl,
    tiers: [[5, { coins: 300 }], [10, { item: 'skin:astro' }], [15, { item: 'disc:gold' }], [20, { coins: 1000, gold: 1 }]] },
];
const ACH_COLORS = { blue: ['#1CB0F6', '#1899D6'], blue2: ['#2B70C9', '#1453A3'], purple: ['#CE82FF', '#A568CC'], red: ['#FF4B4B', '#EA2B2B'], green: ['#58CC02', '#58A700'], teal: ['#00CD9C', '#00A47D'], gold: ['#FFC800', '#E5A500'], orange: ['#FF9600', '#CD7900'] };
function achState(a) {
  const claimed = store.ach[a.id] || 0, v = a.val();
  const reached = a.tiers.filter(([n]) => v >= n).length;
  const next = a.tiers[claimed];
  return { claimed, reached, v, next, max: claimed >= a.tiers.length, claimable: reached > claimed };
}
const claimableAchs = () => ACHS.filter(a => achState(a).claimable).length;
// Élément cosmétique débloqué par un succès : palier et progression.
function unlockInfo(kind, id) {
  for (const a of ACHS) for (const [n, r] of a.tiers) if (r.item === `${kind}:${id}`) return { text: a.label(n), v: Math.min(a.val(), n), n, ach: a };
  return null;
}
function rewardParts(r) {
  const parts = [];
  if (r.coins) parts.push(`+${fmt(r.coins)} jetons`);
  if (r.boosters) parts.push(`+${plural(r.boosters, 'booster', 'boosters')}`);
  if (r.gold) parts.push(`+${plural(r.gold, 'Booster Platine', 'Boosters Platine')}`);
  if (r.jokers?.x2) parts.push(`+${plural(r.jokers.x2, 'joker ×2', 'jokers ×2')}`);
  if (r.jokers?.steal) parts.push(`+${plural(r.jokers.steal, 'joker Voleur', 'jokers Voleur')}`);
  if (r.item) { const [k, id] = r.item.split(':'); const it = itemOf(k, id); parts.push(`${KIND_NAME[k]} « ${itemName(k, it).replace('Avatar ', '')} »`); }
  return parts;
}
// Blason en haut de la pochette : lauriers d'or, ailes de platine, couronne de diamant (rien sur un classique)
const crestHTML = r => r === 'common' ? '' : `<span class="crest crest-${r}" aria-hidden="true"></span>`;
const plateHTML = r => r === 'common' ? '' : `<span class="plq" aria-hidden="true">${V_NAME[r]}</span>`;
// Un vinyle : la pochette, et son disque qui en sort par le bas. big : disque bien visible, étiquette comprise.
// crest : le blason de rareté (jamais dans les boosters : là, le disque et le cadre suffisent)
function lpHTML(song, { r = RARITY.get(song.id), art = knownArt(song.id), big = false, cls = '', crest = true } = {}) {
  return `<span class="lp ct r-${r}${big ? ' is-big' : ''}${cls ? ` ${cls}` : ''}"><span class="lp-disc"><i class="lp-lab" style="--sc:${song.color || '#6D28D9'}">${big && art ? `<img src="${esc(art)}" alt="">` : ''}</i></span><span class="lp-sleeve">${coverHTML(song, art)}</span>${crest ? crestHTML(r) : ''}</span>`;
}
function rewardInline(r) {
  if (r.item) { const [k, id] = r.item.split(':'); return k === 'skin' ? `<span class="rw-mini">${charHTML(itemOf(k, id), { head: true })}</span>` : ico('palette'); }
  if (r.gold) return '<i class="mini-booster mp-gold"></i>';
  if (r.jokers) return r.jokers.x2 ? '<i class="mini-joker">×2</i>' : `<i class="mini-joker">${ico('g-bolt')}</i>`;
  if (r.boosters) return '<i class="mini-booster"></i>';
  return `<i class="coin"></i>${fmt(r.coins)}`;
}
function grantReward(r) {
  if (r.coins) store.coins += r.coins;
  if (r.boosters) store.boosters += r.boosters;
  if (r.gold) store.goldBoosters += r.gold;
  if (r.item) { const [k, id] = r.item.split(':'); own(k, id); }
  if (r.jokers) for (const k in r.jokers) store.jokers[k] = (store.jokers[k] || 0) + r.jokers[k];
  save();
  renderCoins(true);
}
function claimAch(id) {
  const a = ACHS.find(x => x.id === id), st = achState(a);
  if (!st.claimable) return;
  let [n, r] = a.tiers[st.claimed];
  if (r.item) { const [k, id] = r.item.split(':'); if (isOwned(k, id)) r = Object.assign({}, r, { item: undefined, coins: (r.coins || 0) + 300 }); }
  const before = bestTitle();
  store.ach[a.id] = st.claimed + 1;
  grantReward(r);
  const after = bestTitle();
  if (after !== before) setTimeout(() => { sfx.fanfare(); confetti(70); showReward({ kicker: 'Nouveau titre débloqué', title: after, reward: {}, visual: `<span class="tt-badge is-big">${ico('crown')}</span>`, extra: 'Choisis-le dans ton profil en touchant ton titre.' }); }, 400);
  sfx.fanfare(); buzz([30, 40, 60]);
  showReward({ kicker: `Succès · ${a.name} niveau ${st.claimed + 1}`, title: a.label(n), reward: r });
  renderBadges();
}
// Signale une seule fois chaque palier atteint.
function checkAchievements() {
  ACHS.forEach(a => {
    const st = achState(a), seen = store.achSeen[a.id] || 0;
    if (st.reached > seen) {
      store.achSeen[a.id] = st.reached;
      toast(`Succès « ${a.name} » niveau ${st.reached} : récompense dans ton profil`);
    }
  });
  save();
  renderBadges();
}

/* Missions du jour */
const MISSION_POOL = [
  { id: 'find10', text: 'Trouve 10 chansons', ev: 'found', target: 10, reward: 60 },
  { id: 'find25', text: 'Trouve 25 chansons', ev: 'found', target: 25, reward: 120 },
  { id: 'games2', text: 'Termine 2 parties', ev: 'game', target: 2, reward: 60 },
  { id: 'combo4', text: 'Fais un combo ×4', ev: 'combo', target: 4, max: true, reward: 70 },
  { id: 'fast3', text: 'Trouve 3 chansons en moins de 5 s', ev: 'fast5', target: 3, reward: 70 },
  { id: 'type5', text: 'Trouve 5 chansons en mode Saisie', ev: 'typeFound', target: 5, reward: 100 },
  { id: 'year3', text: 'Trouve 3 années à 5 ans près', ev: 'yearHit', target: 3, reward: 80 },
  { id: 'daily', text: 'Réussis le défi du jour', ev: 'dailyWin', target: 1, reward: 80 },
  { id: 'open1', text: 'Ouvre un booster', ev: 'opened', target: 1, reward: 50 },
  { id: 'score', text: 'Marque 5 000 points en une partie', ev: 'score', target: 5000, max: true, reward: 80 },
  { id: 'nohint', text: 'Termine une partie sans indice', ev: 'noHint', target: 1, reward: 60 },
  { id: 'cat', text: 'Termine une partie', ev: 'catGame', target: 1, reward: 70 },
  { id: 'fever2', text: 'Déclenche la Fièvre 2 fois', ev: 'fever', target: 2, reward: 70 },
  { id: 'folie2', text: 'Réussis 2 manches folles', ev: 'folie', target: 2, reward: 70 },
  { id: 'stop1', text: 'Fais monter un auto-stoppeur', ev: 'rider', target: 1, reward: 60 },
  { id: 'run8', text: 'Trouve 8 chansons dans une Survie', ev: 'run', target: 8, max: true, reward: 90 },
].filter(m => !LIBRE || m.ev !== 'yearHit');
function ensureMissions() {
  const today = dayKey();
  if (store.missions?.date === today) return store.missions;
  const h = hashStr(`missions-${today}`), pool = MISSION_POOL.slice(), picks = [], evs = new Set();
  let k = h;
  while (picks.length < 3 && pool.length) {
    const m = pool.splice(k % pool.length, 1)[0];
    k = Math.imul(k ^ (k >>> 13), 2654435761) >>> 0;
    if (evs.has(m.ev)) continue;
    evs.add(m.ev);
    const entry = { id: m.id, text: m.text, ev: m.ev, target: m.target, max: !!m.max, reward: m.reward, p: 0, claimed: false };
    if (m.ev === 'catGame') { const cats = CATS.filter(c => c.id !== 'all'); const c = cats[h % cats.length]; entry.cat = c.id; entry.text = `Termine une partie ${c.name}`; }
    picks.push(entry);
  }
  store.missions = { date: today, list: picks, bonus: false };
  save();
  return store.missions;
}
function missionEvent(ev, val = 1, extra) {
  const M = ensureMissions();
  M.list.forEach(m => {
    if (m.ev !== ev || m.p >= m.target) return;
    if (m.cat && m.cat !== extra) return;
    m.p = Math.min(m.target, m.max ? Math.max(m.p, val) : m.p + val);
    if (m.p >= m.target) toast(`Mission accomplie : ${m.text} — récupère +${m.reward} jetons`);
  });
  save();
}
const missionsClaimable = () => { const M = ensureMissions(); return M.list.filter(m => m.p >= m.target && !m.claimed).length + (M.list.every(m => m.claimed) && !M.bonus ? 1 : 0); };
function claimMission(i) {
  const m = ensureMissions().list[i];
  if (!m || m.claimed || m.p < m.target) return;
  m.claimed = true;
  addCoins(m.reward);
  sfx.booster(); buzz(30);
  renderMissionsSheet();
  renderHome();
}
function claimMissionBonus() {
  const M = ensureMissions();
  if (M.bonus || !M.list.every(m => m.claimed)) return;
  M.bonus = true;
  const r = { boosters: 1, jokers: { x2: 1 } };
  grantReward(r);
  showReward({ kicker: 'Missions du jour', title: '3 missions sur 3 !', reward: r });
  renderMissionsSheet();
  renderHome();
}

/* Offre du jour */
function dealOfTheDay() {
  const cands = [];
  for (const kind of KINDS) COSMETICS[kind].forEach(it => { if (it.price > 0 && it.rarity !== 'mythic' && !it.season && !isOwned(kind, it.id)) cands.push({ kind, it }); });
  if (!cands.length) return null;
  const d = cands[hashStr(`deal-${dayKey()}`) % cands.length];
  return Object.assign(d, { price: Math.round(d.it.price * .6 / 10) * 10 });
}
const PACKS = [
  { id: 'std', name: 'Booster', short: '3 vinyles', desc: '3 vinyles, dont au moins 1 disque d’or.', price: 500, give: { boosters: 1 } },
  { id: 'gold', name: 'Booster Platine', short: 'Platine garanti', desc: '3 beaux vinyles : 1 disque de platine garanti, et 1 chance sur 4 qu’il soit de diamant.', price: 700, give: { gold: 1 } },
  { id: 'bundle', name: 'Lot de 5', short: '5 boosters', desc: '5 boosters vinyle d’un coup, soit 500 jetons d’économie.', price: 2000, give: { boosters: 5 }, tag: '−20 %' },
];
// Jokers : utilisables une fois par partie chacun
const JOKERS = {
  x2: { name: 'Joker ×2', desc: 'Double les points de ta prochaine bonne réponse.', price: 120 },
  steal: { name: 'Voleur', desc: 'En multijoueur : choisis un joueur. S’il trouve la bonne réponse, ses points sont pour toi.', price: 180 },
};
const jokerArt = (k, big) => `<span class="jk-art jk-art-${k}${big ? ' is-big' : ''}">${k === 'x2' ? '<b>×2</b>' : ico('g-bolt')}</span>`;
// Titres : débloqués par le nombre de succès récupérés (39 paliers au total) — volontairement durs
const TITLES = [[0, 'Apprenti mélomane'], [4, 'Oreille curieuse'], [8, 'DJ de salon'], [13, 'Oreille affûtée'], [19, 'Fin connaisseur'], [25, 'Maître du blind test'], [31, 'Légende du vinyle'], [36, 'Monument de la musique'], [39, 'Dieu de la platine'], [45, 'Roi de la route'], [51, 'Monstre sacré']];
const achDone = () => Object.values(store.ach || {}).reduce((a, n) => a + (+n || 0), 0);
const titleUnlocked = name => { const t = TITLES.find(x => x[1] === name); return !!t && achDone() >= t[0]; };
const bestTitle = () => TITLES.filter(([n]) => achDone() >= n).pop()[1];
const myTitle = () => store.title && titleUnlocked(store.title) ? store.title : bestTitle();
const titleFor = () => myTitle();
const displayName = () => store.name.trim() || 'Joueur';

/* ---------------- Réponses ---------------- */
const normalize = s => String(s).toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/&/g, ' and ')
  .replace(/[^a-z0-9\s]/g, ' ')
  .replace(/\s+/g, ' ').trim();
const cleanTitle = s => normalize(String(s).replace(/\(.*?\)|\[.*?\]|\s-\s.*$/g, '')).replace(/^the /, '');
function similarity(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const al = a.length, bl = b.length;
  let prev = Array.from({ length: al + 1 }, (_, j) => j);
  for (let i = 1; i <= bl; i++) {
    const cur = [i];
    for (let j = 1; j <= al; j++)
      cur[j] = b[i - 1] === a[j - 1] ? prev[j - 1] : 1 + Math.min(prev[j], cur[j - 1], prev[j - 1]);
    prev = cur;
  }
  return 1 - prev[al] / Math.max(al, bl);
}
// 'title' | 'artist' | null — une lettre seule ou un petit bout de titre ne compte jamais.
function judge(input, song) {
  const a = cleanTitle(input);
  if (a.length < 2) return null;
  const t = cleanTitle(song.title), ar = normalize(song.artist).replace(/^the /, '');
  if (a === t) return 'title';
  if (song.q && ((window.ALIAS || {})[song.id] || '').split('|').some(n => n && similarity(a, cleanTitle(n)) >= .86)) return 'title';
  if (a.length >= Math.max(4, t.length * 0.6) && t.includes(a)) return 'title';
  if (t.length >= 3 && a.includes(t) && a.length <= t.length + ar.length + 4) return 'title';
  if (similarity(a, t) >= 0.8) return 'title';
  if (a === ar || similarity(a, ar) >= 0.85) return 'artist';
  return null;
}

/* ---------------- Extraits & pochettes (iTunes) ---------------- */
const ART_KEY = 'pompelup_art_v2';
try { localStorage.removeItem('pompelup_art_v1'); } catch (e) {}
const artCache = (() => { try { return JSON.parse(localStorage.getItem(ART_KEY) || '{}'); } catch (e) { return {}; } })();
let artSaveTimer;
// Catalogue de pochettes pré-construit (covers.js) : fiable, sans appel réseau de recherche.
const COVERS = window.COVERS || {};
const catalogArt = id => { const c = COVERS[id]; return !c ? null : c.startsWith('d:') ? `https://e-cdns-images.dzcdn.net/images/cover/${c.slice(2)}/500x500-000000-80-0-0.jpg` : c; };
function rememberArt(id, url) {
  if (!url) return;   // un échec (réseau, quota) ne doit jamais bloquer les essais suivants
  artCache[id] = url;
  clearTimeout(artSaveTimer);
  artSaveTimer = setTimeout(() => { try { localStorage.setItem(ART_KEY, JSON.stringify(artCache)); } catch (e) {} }, 400);
}
const previewCache = new Map();
// JSONP : contourne l'absence d'en-têtes CORS de certaines API musicales
let jsonpN = 0;
function jsonp(url, ms = 6000) {
  return new Promise((resolve, reject) => {
    const cb = `__pq_jp${++jsonpN}`, s = document.createElement('script');
    const done = (err, data) => { clearTimeout(t); delete window[cb]; s.remove(); err ? reject(err) : resolve(data); };
    const t = setTimeout(() => done(new Error('timeout')), ms);
    window[cb] = data => done(null, data);
    s.onerror = () => done(new Error('jsonp'));
    s.src = `${url}${url.includes('?') ? '&' : '?'}callback=${cb}`;
    document.head.appendChild(s);
  });
}
// Recherche en direct : uniquement le bon titre du bon artiste (jamais une reprise ni un karaoké)
const BAD_VERSION = /karaoke|tribute|cover|in the style|made famous|originally performed|instrumental|lullaby|8 bit|piano version|workout|re recorded|sing along|backing track/;
const artistParts = a => normalize(a).replace(/^the /, '').split(/ (?:feat|ft|featuring|and|x|et|with|vs) /).map(x => x.trim()).filter(Boolean);
function sameArtist(cand, song) {
  const want = artistParts(song.artist)[0] || normalize(song.artist), got = artistParts(cand), whole = ` ${normalize(cand).replace(/^the /, '')} `;
  return got.includes(want) || similarity(got[0] || '', want) >= .88 || (want.length >= 4 && whole.includes(` ${want} `));
}
function pickTrack(list, song, artistOf) {
  const ti = cleanTitle(heardOf(song));
  const ok = list.filter(x => {
    const name = x.trackName || x.title || '', ct = cleanTitle(name);
    return (ct === ti || similarity(ct, ti) >= .85) && sameArtist(artistOf(x), song) && !BAD_VERSION.test(normalize(`${name} ${artistOf(x)} ${x.collectionName || x.album?.title || ''}`));
  });
  const rank = x => (cleanTitle(x.trackName || x.title || '') === ti ? 2 : 0) + (/live|remix|edit|version|acoustic|demo/i.test(`${x.trackName || x.title || ''} ${x.collectionName || ''}`) ? 0 : 1);
  return ok.sort((a, b) => rank(b) - rank(a))[0] || null;
}
const heardOf = song => song.track || song.title;   // le morceau qu'on entend : pour un film ou une pub, ce n'est pas le titre affiché
async function searchItunes(song) {
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(`${heardOf(song)} ${song.artist}`)}&media=music&entity=song&limit=20`;
  let data;
  try {
    const ctrl = new AbortController(), to = setTimeout(() => ctrl.abort(), 5000);
    try { data = await (await fetch(url, { signal: ctrl.signal })).json(); } finally { clearTimeout(to); }
  } catch (e) { data = await jsonp(url); }
  const list = (data.results || []).filter(t => t.previewUrl);
  const t = list.length && pickTrack(list, song, x => x.artistName || '');
  return t ? { url: t.previewUrl, art: t.artworkUrl100 ? t.artworkUrl100.replace(/100x100/, '600x600') : null } : null;
}
async function searchDeezer(song) {
  const data = await jsonp(`https://api.deezer.com/search?q=${encodeURIComponent(`artist:"${song.artist}" track:"${heardOf(song)}"`)}&limit=15&output=jsonp`);
  const list = (data.data || []).filter(t => t.preview);
  const t = list.length && pickTrack(list, song, x => (x.artist && x.artist.name) || '');
  return t ? { url: t.preview, art: (t.album && (t.album.cover_big || t.album.cover_medium)) || null } : null;
}
// Extraits pré-catalogués (previews.js) : lecture immédiate, sans recherche réseau
const PREVIEWS = window.PREVIEWS || {};
const catalogPreview = id => { const p = PREVIEWS[id]; return !p || p.startsWith('dz:') ? null : /^(https?:|assets\/)/.test(p) ? p : `https://audio-ssl.itunes.apple.com/itunes-assets/${p}`; };
const hasCatalogPreview = id => !!PREVIEWS[id];
if (!LIBRE) document.head.append(Object.assign(document.createElement('link'), { rel: 'preconnect', href: 'https://audio-ssl.itunes.apple.com' }));   // la première chanson part plus vite
// Morceau Deezer vérifié : on demande un lien d'écoute frais (les liens Deezer expirent)
async function deezerPreview(song) {
  const d = await jsonp(`https://api.deezer.com/track/${PREVIEWS[song.id].slice(3)}?output=jsonp`);
  return d?.preview ? { url: d.preview, art: knownArt(song.id) || d.album?.cover_big || null, catalog: true } : null;
}
// Un lien Deezer ne vit que 15 minutes : passé ce délai, on en redemande un
const expires = url => +(/exp=(\d{9,})/.exec(url || '') || [])[1] * 1000 || Infinity;
function keepPreview(id, p) {
  previewCache.set(id, p);
  p.then(v => { p.v = v; if (!v && previewCache.get(id) === p) previewCache.delete(id); }, () => previewCache.delete(id));
  return p;
}
function fetchPreview(song) {
  const c = previewCache.get(song.id);
  if (c && !(c.v && !c.v.local && expires(c.v.url) < Date.now() + 40000)) return c;
  if (PREVIEWS[song.id]?.startsWith('dz:')) return keepPreview(song.id, deezerPreview(song).catch(() => null).then(r => r || livePreview(song)));
  if (catalogPreview(song.id)) return keepPreview(song.id, Promise.resolve({ url: catalogPreview(song.id), art: knownArt(song.id), catalog: true }));
  return livePreview(song);
}
// Recherche en direct (iTunes puis Deezer) : sans catalogue, ou si le lien catalogué ne joue plus
function livePreview(song) {
  return keepPreview(song.id, (async () => {
    let r = null; if (LIBRE || navigator.onLine === false) return null;   // édition libre : jamais d'appel à iTunes ni à Deezer
    try { r = await searchItunes(song); } catch (e) {}
    if (!r || !r.art) { try { const d = await searchDeezer(song); if (d) r = r ? Object.assign({}, r, { art: r.art || d.art }) : d; } catch (e) {} }
    if (!r) return null;
    if (catalogArt(song.id)) r = Object.assign({}, r, { art: catalogArt(song.id) });
    rememberArt(song.id, r.art);
    return r;
  })());
}
// Le lien n'a pas joué : on en demande un neuf
async function freshPreview(song) {
  previewCache.delete(song.id);
  const dz = PREVIEWS[song.id]?.startsWith('dz:') ? await deezerPreview(song).catch(() => null) : null;
  return dz ? keepPreview(song.id, Promise.resolve(dz)) : livePreview(song);
}
const urlOf = pv => pv.local || pv.url;
/* La chanson suivante se télécharge pendant qu'on joue celle-ci : elle part aussitôt, même si le réseau faiblit.
   On garde les quatre dernières. */
const ahead = new Map();
async function preload(song) {
  if (!song || ahead.has(song.id) || navigator.connection?.saveData) return;
  const job = { stop: new AbortController() }; ahead.set(song.id, job); let dead = false;
  try {
    job.pv = await fetchPreview(song); if (!job.pv || job.stop.signal.aborted) throw 0;
    const r = await fetch(job.pv.url, { mode: 'cors', signal: job.stop.signal }); if (!r.ok) { dead = true; throw 0; }
    const b = await r.blob(); if (b.size < 40000) throw 0;
    job.pv.local = URL.createObjectURL(/mpeg|mp3|wav/.test(b.type) ? b : new Blob([b], { type: 'audio/mp4' }));   // iTunes annonce « audio/x-m4p » : on donne le nom que tous les lecteurs connaissent
  } catch (e) { if (ahead.get(song.id) === job) ahead.delete(song.id); if (dead) freshPreview(song); }   // lien mort : le neuf sera prêt à temps
  for (const [id, j] of ahead) { if (ahead.size <= 4) break; if (id === G.song?.id || id === song.id) continue; dropAhead(id, j); }
}
function dropAhead(id, j) { j.stop.abort(); ahead.delete(id); if (j.pv?.local) { URL.revokeObjectURL(j.pv.local); delete j.pv.local; } }
// La manche commence et le téléchargement n'est pas fini : on l'arrête, la lecture directe démarre plus vite
function settleAhead(song) { const j = ahead.get(song.id); if (j && !j.pv?.local) dropAhead(song.id, j); }
const knownArt = id => catalogArt(id) || artCache[id] || null;
async function getArt(song) {
  if (knownArt(song.id)) return knownArt(song.id);
  const p = await fetchPreview(song);
  return p?.art || null;
}
// File d'attente polie pour ne pas mitrailler iTunes depuis la collection.
const artQueue = [];
let artActive = 0;
function queueArt(song, cb) {
  if (song.id in artCache) { cb(artCache[song.id] || null); return; }
  artQueue.push([song, cb]);
  pumpArt();
}
function pumpArt() {
  while (artActive < 3 && artQueue.length) {
    const [song, cb] = artQueue.shift();
    artActive++;
    getArt(song).then(cb, () => cb(null)).finally(() => { artActive--; pumpArt(); });
  }
}

function fallbackCover(song) {
  // Pochette typographique (en attendant la vraie pochette de l'album)
  return `<span class="cover-fb"><span class="cf-disc"></span><span class="cf-txt"><span class="cf-title">${esc(song.title)}</span><span class="cf-artist">${esc(song.artist)}${dated(song)}</span></span></span>`;
}
function coverHTML(song, art = knownArt(song.id)) {
  return `<span class="cover" data-cover="${song.id}" style="--sc:${song.color || '#6D28D9'}">${art ? `<img src="${esc(art)}" alt="" loading="lazy" decoding="async">` : fallbackCover(song)}</span>`;
}
function fillCover(el, art) {
  const cov = el.matches?.('.cover') ? el : el.querySelector('.cover'), lab = art && el.querySelector('.lp.is-big .lp-lab:empty');
  if (lab) lab.innerHTML = `<img src="${esc(art)}" alt="">`;
  if (!cov || !art || cov.querySelector('img')) return;
  const img = new Image();
  img.alt = '';
  img.decoding = 'async';
  img.onload = () => { cov.innerHTML = ''; cov.appendChild(img); };
  img.src = art;
}
// Une pochette qui ne charge pas retombe sur la pochette dessinée.
document.addEventListener('error', e => {
  const img = e.target;
  if (img.tagName !== 'IMG') return;
  const cov = img.closest('.cover');
  if (cov && SONG.get(cov.dataset.cover)) { cov.innerHTML = fallbackCover(SONG.get(cov.dataset.cover)); return; }
  if (img.closest('.recap-art, .lp-lab')) img.remove();
}, true);

/* ---------------- Audio ---------------- */
const player = $('#player');
const listen = new Audio();
// Un vrai fichier muet de 50 ms : il sert à faire autoriser nos lecteurs
const SILENT = (() => {
  const n = 400, b = new Uint8Array(44 + n).fill(128), v = new DataView(b.buffer), w = (o, s) => [...s].forEach((c, k) => { b[o + k] = c.charCodeAt(0); });
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...b))}`;
})();
let actx = null, beatTimer = null;
// iPhone : le son du jeu est coupé (état « interrupted ») par un appel, Siri ou un passage dans une autre appli
const wakeAudio = () => { if (actx && actx.state !== 'running' && actx.state !== 'closed') actx.resume()?.catch?.(() => {}); };
// Le son du jeu est-il vraiment réveillé ? Sinon, une manche à effet serait muette
async function awake(ms = 600) {
  if (!actx) return false;
  if (actx.state !== 'running') { wakeAudio(); await new Promise(r => { actx.addEventListener('statechange', r, { once: true }); setTimeout(r, ms); }); }
  return actx.state === 'running';
}
/* L'iPhone ne laisse un lecteur jouer que s'il a déjà joué pendant un toucher. On fait donc autoriser tous nos lecteurs au
   premier vrai toucher ; s'il refuse (poser le doigt ne compte pas, il faut le relever), on réessaie au suivant. */
const ALLOWED = new WeakSet();
function allow(el) {
  if (ALLOWED.has(el) || (el.src && el.src !== SILENT)) return;
  el.src = SILENT;
  el.play()?.then(() => ALLOWED.add(el), e => { if (e.name !== 'NotAllowedError') ALLOWED.add(el); });
}
function unlockAudio() {
  // Sans cette ligne, les bruitages et les manches à effets sont muets quand l'iPhone est en mode silencieux
  try { if (navigator.audioSession && navigator.audioSession.type !== 'playback') navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    wakeAudio();
  } catch (e) {}
  [player, listen, stemAudio, TVM.audio].forEach(allow);
}
/* Sound design : timbres doux (cloches, marimba, nappes), passés dans une petite
   réverbération de pièce et un compresseur pour un rendu chaud et homogène. */
let bus = null;
function impulse(sec, decay) {
  const n = Math.floor(actx.sampleRate * sec), b = actx.createBuffer(2, n, actx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function out() {
  if (bus) return bus;
  const inp = actx.createGain(), warm = actx.createBiquadFilter(), comp = actx.createDynamicsCompressor(), verb = actx.createConvolver(), wet = actx.createGain();
  inp.gain.value = .9;
  warm.type = 'lowpass'; warm.frequency.value = 6500;
  comp.threshold.value = -20; comp.ratio.value = 3; comp.attack.value = .004; comp.release.value = .25;
  verb.buffer = impulse(2.2, 3.2);
  wet.gain.value = .26;
  inp.connect(warm); warm.connect(comp); comp.connect(actx.destination);
  warm.connect(verb); verb.connect(wet); wet.connect(comp);
  bus = inp;
  return bus;
}
const note = m => 440 * Math.pow(2, (m - 69) / 12);
const soundOn = () => actx && store.settings.sound;
function rawTone(freq, dur = .12, type = 'sine', gain = .18, when = 0, slideTo) {
  if (!actx) return;
  const t = actx.currentTime + when, o = actx.createOscillator(), g = actx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + .012);
  g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(out());
  o.start(t); o.stop(t + dur + .03);
}
const tone = (...a) => { if (store.settings.sound) rawTone(...a); };
// Cloche / boîte à musique : fondamentale + partiels qui s'éteignent plus vite
function bell(m, when = 0, gain = .1, dur = 1.3) {
  if (!soundOn()) return;
  [[1, 1, 1], [2.01, .35, .55], [3.99, .12, .35], [5.43, .05, .2]].forEach(([r, gm, dm]) => rawTone(note(m) * r, dur * dm, 'sine', gain * gm, when));
}
// Marimba : attaque boisée, très courte
function mallet(m, when = 0, gain = .09, dur = .35) {
  if (!soundOn()) return;
  rawTone(note(m), dur, 'sine', gain, when);
  rawTone(note(m) * 4, dur * .25, 'sine', gain * .25, when);
}
// Nappe chaude (accord tenu, légèrement désaccordé)
function pad(ms, when = 0, gain = .035, dur = 1.8) {
  if (!soundOn()) return;
  ms.forEach(m => { rawTone(note(m), dur, 'triangle', gain, when); rawTone(note(m) * 1.004, dur, 'triangle', gain * .8, when + .01); });
}
function noise(dur = .3, from = 3000, to = 600, gain = .25, type = 'bandpass', when = 0) {
  if (!soundOn()) return;
  const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / len);
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain(), t = actx.currentTime + when;
  src.buffer = buf;
  f.type = type; f.Q.value = .8;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.value = gain;
  src.connect(f).connect(g).connect(out());
  src.start(t);
}
const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
const sfx = {
  // Bonne réponse : arpège qui monte d'un degré à chaque combo
  right: combo => { const base = 67 + MAJOR[Math.min(Math.max(combo, 1) - 1, 7)]; [0, 4, 7, 12].forEach((iv, i) => bell(base + iv, i * .07, .09)); },
  wrong: () => { tone(note(57), .32, 'sine', .14, 0, note(50)); mallet(50, .04, .05); },
  tick: last => mallet(last ? 96 : 91, 0, .045, .12),
  timeout: () => [67, 63, 60].forEach((m, i) => bell(m, i * .14, .07, 1)),
  fever: () => { [60, 64, 67, 72, 76, 79, 84, 88].forEach((m, i) => bell(m, i * .05, .085, 1.4)); pad([60, 64, 67, 70], .1, .04, 2.4); noise(.8, 300, 5200, .07, 'bandpass'); },
  scratch: () => { noise(.15, 900, 3400, .15, 'bandpass'); noise(.17, 2800, 700, .13, 'bandpass', .14); },
  heart: () => { tone(62, .16, 'sine', .3, 0, 44); tone(56, .2, 'sine', .22, .22, 40); },
  tap: () => mallet(79, 0, .05, .18),
  pop: () => { mallet(84, 0, .06); mallet(91, .06, .05); },
  coin: () => { bell(88, 0, .07, .5); bell(95, .08, .07, .9); },
  fanfare: () => { [60, 64, 67, 72, 76].forEach((m, i) => bell(m, i * .09, .09)); pad([60, 64, 67], .1, .03, 2); },
  booster: () => { [84, 88, 91, 96].forEach((m, i) => bell(m, i * .05, .06, .9)); pad([72, 76, 79], 0, .02, 1.2); },
  needle: () => { noise(.08, 2500, 1800, .05, 'highpass'); tone(90, .18, 'sine', .08, .02, 55); },
  whoosh: () => noise(.5, 500, 2200, .07, 'bandpass'),
  // À bord : la clochette de la porte, les petits pas dans l'allée, le bond, le coussin qui s'affaisse
  door: () => { bell(91, 0, .05, .7); bell(95, .1, .045, .9); noise(.16, 700, 240, .08, 'lowpass', .02); },
  step: k => { tone(150 + (k % 2) * 26, .07, 'sine', .07, 0, 84); noise(.035, 1500, 700, .035, 'bandpass'); },
  hop: () => tone(300, .13, 'sine', .05, 0, 560),
  sit: () => { tone(132, .2, 'sine', .17, 0, 62); noise(.17, 850, 240, .15, 'lowpass'); mallet(72, .05, .045); mallet(79, .11, .04); },
  radio: () => { noise(.035, 3800, 2600, .22, 'bandpass'); tone(170, .05, 'square', .07, 0, 90); noise(.3, 1100, 4600, .075, 'bandpass', .05); tone(2100, .22, 'sine', .018, .07, 700); noise(.03, 3000, 2200, .12, 'bandpass', .36); },
  cash: () => { [84, 88, 91, 96, 100, 103, 108].forEach((m, i) => bell(m, i * .055, .065, .6)); noise(.3, 6000, 9000, .04, 'highpass'); },
  thunder: () => { noise(1.3, 220, 60, .5, 'lowpass'); noise(.12, 2600, 700, .16, 'bandpass'); },
  // Le disque glisse hors de la pochette ; la plaque certifiée claque dessus
  slide: () => { noise(.34, 1500, 4200, .055, 'highpass'); tone(150, .16, 'sine', .07, .3, 90); },
  stamp: () => { tone(120, .16, 'sine', .22, 0, 52); noise(.06, 5200, 2400, .16, 'bandpass'); [96, 103, 108].forEach((m, i) => bell(m, .015 + i * .018, .045, .7)); },
  // Le camping-car : klaxon deux tons, moteur qui s'emballe, pneus qui crissent, pot d'échappement
  honk: () => [[0, .12], [.18, .32]].forEach(([t, d]) => [349, 440, 523].forEach((f, k) => { rawTone(f, d, 'square', .034 - k * .006, t); rawTone(f * 1.006, d, 'sawtooth', .02, t); })),
  vroom: (d = .55) => { tone(58, d, 'sawtooth', .075, 0, 150); tone(87, d, 'square', .03, 0, 224); noise(d, 180, 900, .1, 'lowpass'); },
  skid: () => { noise(.42, 2600, 1300, .075, 'bandpass'); tone(980, .34, 'triangle', .03, 0, 620); },
  putt: () => [0, .11, .24].forEach((t, k) => { noise(.09, 420, 130, .24 - k * .04, 'lowpass', t); tone(92 - k * 12, .1, 'square', .04, t, 48); }),
  // La pochette qui glisse : papier + petit bruit sourd
  tear: () => { noise(.6, 900, 2600, .09, 'bandpass'); tone(110, .25, 'sine', .08, .45, 70); },
  zip: p => mallet(55 + Math.round(p * 17), 0, .03, .12),
  charge: ms => { const d = ms / 1000; tone(note(48), d, 'triangle', .04, 0, note(72)); noise(d, 400, 3000, .035, 'bandpass'); },
  reveal: r => {
    if (r === 'common') { [72, 76, 79].forEach((m, i) => bell(m, i * .06, .08)); return; }
    if (r === 'rare') { [72, 76, 79, 84].forEach((m, i) => bell(m, i * .06, .09)); pad([72, 76, 79], .05, .025, 1.4); return; }
    if (r === 'epic') { [74, 78, 81, 86, 90].forEach((m, i) => bell(m, i * .07, .09)); pad([62, 69, 74, 78], .05, .03, 2.2); return; }
    tone(65, 1.4, 'sine', .2, 0, 44);
    [72, 74, 76, 79, 81, 84, 88, 91].forEach((m, i) => bell(m, .05 + i * .07, .085, 1.6));
    pad([60, 64, 67, 72], .1, .035, 2.8);
  },
};
// Ambiance du salon : crépitement de vinyle très doux, en boucle
const ambience = {
  src: null,
  start() {
    if (!soundOn() || this.src) return;
    const sec = 4, n = actx.sampleRate * sec, b = actx.createBuffer(1, n, actx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * .015 + (Math.random() < .0009 ? (Math.random() * 2 - 1) * .6 : 0);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = b; src.loop = true;
    f.type = 'lowpass'; f.frequency.value = 3500;
    g.gain.value = 0; g.gain.linearRampToValueAtTime(.5, actx.currentTime + 1.2);
    src.connect(f).connect(g).connect(actx.destination);
    src.start();
    this.src = src; this.g = g;
  },
  stop() {
    if (!this.src) return;
    const s = this.src, g = this.g;
    g.gain.linearRampToValueAtTime(0, actx.currentTime + .4);
    setTimeout(() => { try { s.stop(); } catch (e) {} }, 450);
    this.src = null;
  },
};
const buzz = p => { if (!store.settings.haptics) return; try { navigator.vibrate?.(p); } catch (e) {} };
// Le focus programmatique n'est donné qu'aux joueurs au clavier (pas d'anneau parasite au doigt).
let keyboardUser = false;
document.addEventListener('keydown', () => { keyboardUser = true; }, true);
document.addEventListener('pointerdown', () => { keyboardUser = false; }, true);
const kbFocus = el => { if (el && keyboardUser) el.focus({ preventScroll: true }); };

function startBeat(bpm) {
  stopBeat();
  if (!actx) return;
  const period = 60000 / Math.max(70, Math.min(bpm || 110, 170));
  let n = 0;
  const hit = () => { rawTone(n % 2 ? 180 : 70, .12, n % 2 ? 'triangle' : 'sine', n % 2 ? .06 : .22); rawTone(6000, .03, 'square', .015, period / 2000); n++; };
  hit();
  beatTimer = setInterval(hit, period);
}
function stopBeat() { clearInterval(beatTimer); beatTimer = null; }
const hush = el => { el._hush = true; try { el.pause(); } catch (e) {} };   // un silence voulu, à ne pas confondre avec une coupure
function stopMusic() { stopBeat(); fxStop(); hush(player); hush(stemAudio); }
const nap = ms => new Promise(r => setTimeout(r, ms));
const seen = () => !document.hidden ? Promise.resolve() : new Promise(r => { const f = () => { if (document.hidden) return; document.removeEventListener('visibilitychange', f); r(); }; document.addEventListener('visibilitychange', f); });   // quand on regarde de nouveau le jeu
/* Joue une adresse et attend d'entendre vraiment quelque chose.
   Renvoie 'ok', 'tap' (le téléphone veut un toucher), 'slow' (rien n'arrive), 'ko' (lien mort) ou 'stop' (on a coupé entre-temps). */
function playUrl(el, url, ms = 12000) {
  url = new URL(url, location.href).href;   // « el.src » est toujours une adresse complète
  return new Promise(done => {
    let t = 0, end = false;
    const fin = r => { if (end) return; end = true; clearTimeout(t); el.removeEventListener('playing', ok); el.removeEventListener('error', ko); if (r === 'ok') ALLOWED.add(el); done(r); };
    const ok = () => fin('ok'), ko = () => fin('ko');
    el.addEventListener('playing', ok); el.addEventListener('error', ko);
    el._hush = false; el.loop = el !== listen;   // 30 secondes ne suffisent pas toujours : mieux vaut recommencer que se taire
    if (el.src !== url || el.error) el.src = url;
    try { el.currentTime = 0; } catch (e) {}
    el.volume = 1;
    t = setTimeout(() => fin(!el.paused && el.readyState > 2 ? 'ok' : 'slow'), ms);
    const p = el.play(); if (p) p.then(ok, e => fin(e.name === 'NotAllowedError' ? 'tap' : e.name === 'AbortError' ? 'stop' : 'ko'));
  });
}
// Joue la chanson pour de vrai : le fichier déjà téléchargé, sinon le lien du catalogue, sinon un lien neuf
async function playSong(el, song, pv, tw, still = () => true) {
  const go = u => tw ? playTwisted(tw, u, el, still) : playUrl(el, u, u === pv.local ? 4000 : 12000);
  let r = 'ko';
  for (const u of new Set([pv.local, pv.url])) if (u && r === 'ko' && still()) { r = await go(u); if (r === 'slow' && u === pv.local) r = 'ko'; }   // un fichier déjà dans le téléphone part tout de suite, sinon on prend le lien
  if (r !== 'ko' || !still()) return r;
  const neuf = await freshPreview(song).catch(() => null), other = neuf && neuf.url !== pv.url; if (!still()) return 'stop';
  if (other) Object.assign(pv, { url: neuf.url, local: null }); else await nap(700);   // même lien : simple hoquet du réseau, on insiste une fois
  return still() ? go(pv.url) : 'stop';
}
// Reprend la chanson là où elle en était ; si le téléphone refuse, on demande un toucher et le chrono attend
function resumeMusic() {
  const tk = G.token; player._hush = false;
  player.play()?.catch(e => { if (tk !== G.token || e.name !== 'NotAllowedError' || G.phase !== 'playing') return; if (!G.cfg.multi) G.stall = G.stall || performance.now(); tapPlay('tap', () => tk === G.token && G.phase === 'playing' && player.paused); });
}
/* Le téléphone attend un toucher (« tap ») ou la musique n'arrive pas (« net ») : un grand bouton sur la scène, et la manche attend. */
function tapPlay(kind, still) {
  return new Promise(done => {
    const b = $('#tap-play'); $('#stage-status').textContent = '';
    $('#tp-t').textContent = kind === 'tap' ? 'Touche pour écouter' : 'La musique n’arrive pas';
    $('#tp-s').textContent = kind === 'tap' ? 'Ton téléphone attend ton accord' : 'Vérifie ta connexion, puis touche pour réessayer';
    b.hidden = false;
    const end = () => { clearInterval(iv); removeEventListener('online', end); b.hidden = true; b.onclick = null; done(); }, iv = setInterval(() => { if (!still() || (kind === 'net' && !player.paused && player.readyState > 2 && player.currentTime > .05)) end(); }, 250);   // la musique a fini par arriver : on y va
    if (kind === 'net') addEventListener('online', end);   // le réseau revient : on réessaie tout seul
    b.onclick = () => { unlockAudio(); player._hush = false; player.play()?.then(() => ALLOWED.add(player), () => {}); end(); };
  });
}
/* Le réseau coupe la musique en pleine chanson : en solo, le chrono l'attend ; au bout de 6 secondes on relance la chanson, et si elle ne
   vient toujours pas, le grand bouton « La musique n'arrive pas » prend le relais. */
const clock = () => G.stall || performance.now();
function unstall() { if (!G.stall) return; G.t0 += performance.now() - G.stall; G.stall = 0; if (G.phase === 'playing') $('#stage-status').textContent = ''; }
player.addEventListener('waiting', () => { if (G.phase !== 'playing' || G.cfg.multi || G.cfg.mode === 'stems' || G.stall || player._hush || !G.pv) return; G.stall = performance.now(); $('#stage-status').textContent = 'La musique charge…'; });
player.addEventListener('playing', unstall);
async function rescue() {
  if (G.rescue === G.token) return; G.rescue = G.token;
  const tk = G.token, still = () => tk === G.token && G.phase === 'playing', go = () => playSong(player, G.song, G.pv, G.tw, still);
  let r = await go(); while (r !== 'ok' && r !== 'stop' && still()) { await tapPlay(r === 'tap' ? 'tap' : 'net', still); if (still()) r = await go(); }
  if (G.rescue === tk) G.rescue = 0; if (still()) unstall();
}
// Un appel ou une autre appli a coupé la musique pendant la manche : elle reprend toute seule
player.addEventListener('pause', () => { if (player._hush || document.hidden || G.phase !== 'playing') return; const tk = G.token; setTimeout(() => { if (tk === G.token && G.phase === 'playing' && player.paused && !player._hush && !document.hidden) resumeMusic(); }, 350); });

/* ---------------- Navigation ---------------- */
function currentScreen() { return $('.screen.is-active')?.id.replace('screen-', ''); }
const TAB_SCREENS = ['home', 'boosters', 'pass', 'collection', 'shop', 'profile', 'multi'];
/* Appli iPhone : l'heure et la batterie restent lisibles, quel que soit l'écran ou le volet ouvert.
   Volets du plus haut au plus bas ; 1 = fond sombre ou coloré (heure en blanc), 0 = fond clair (heure en noir). */
const BAR_LAYERS = [['onboard', 0], ['all-open', 1], ['mp-board-ov', 1], ['share-sheet', 1], ['sto', 1], ['auth-screen', 0], ['booster', 1], ['skin-view', 1], ['streak-overlay', 0], ['reward-overlay', 0]];
let barWas = null;
function syncBar() {
  if (!window.PompeNative) return;
  const top = BAR_LAYERS.find(([id]) => !$('#' + id).hidden);
  const dark = $('#intro') ? true : top ? !!top[1] : !!$('.overlay-sheet:not([hidden])') || (innerWidth < 560 && ['home', 'profile', 'results'].includes(currentScreen()));   // sur iPad, l'heure est posée sur le fond clair autour du jeu
  if (dark === barWas) return;
  barWas = dark; window.PompeNative.post('theme', dark ? 'dark' : 'light');
}
if (window.PompeNative) { let q = 0; const later = () => { cancelAnimationFrame(q); q = requestAnimationFrame(syncBar); }; new MutationObserver(later).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden'] }); addEventListener('resize', later); }
function show(id) {
  $$('.screen').forEach(s => s.classList.toggle('is-active', s.id === `screen-${id}`));
  const h = ['home', 'profile', 'results'].includes(id) ? window.PompeCamp.now().heure : null;
  $('meta[name="theme-color"]')?.setAttribute('content', { jour: '#2F7FB8', soir: '#4A3C82', nuit: '#0A0F30' }[h] || '#FFF7EC');
  syncBar();
  $('#tabbar').hidden = !TAB_SCREENS.includes(id);
  // Salon public : on n'y reste que tant qu'on est dans le salon, en partie ou sur les résultats
  if (MP.pub && !['multi', 'game', 'results'].includes(id)) mpLeave(true);
  if (id !== 'multi' && !MP.pub) dirClose();
  $$('#tabbar .tab').forEach(t => { const on = t.dataset.tab === id; t.classList.toggle('is-active', on); t.setAttribute('aria-current', on ? 'page' : 'false'); });
  window.scrollTo(0, 0);
  if (id === 'home') renderHome();
  if (id === 'collection') renderCollection();
  ambience.stop();
  if (id === 'shop') renderShop();
  if (id === 'modes') { renderModes(); const l = $('#cat-list'), on = $('[aria-checked="true"]', l); if (on) l.scrollLeft = on.offsetLeft + on.offsetWidth < l.clientWidth ? 0 : on.offsetLeft - (l.clientWidth - on.offsetWidth) / 2; }   // la musique choisie est toujours visible
  if (id === 'pass') { renderPass(); requestAnimationFrame(() => { const r = $(`#pass-track .pv-row[data-tier="${Math.max(1, passTier())}"]`); if (r && passTier() > 2) window.scrollTo(0, r.getBoundingClientRect().top + window.scrollY - 220); }); }
  if (id === 'boosters') renderBoosters();
  if (id === 'multi') renderMulti();
  if (id === 'profile') renderProfile();
  renderBadges();
}
function renderBadges() {
  const unseen = ownedIds().filter(id => store.coll[id].seen === false).length;
  const setBadge = (el, v) => { el.hidden = !v; el.textContent = v === true ? '!' : v; };
  setBadge($('#tb-coll'), unseen > 9 ? '9+' : unseen);
  setBadge($('#tb-shop'), store.gift !== dayKey() ? true : 0);
  setBadge($('#tb-story'), totalBoosters());
  setBadge($('#tb-pass'), passClaimable());
  setBadge($('#tb-prof'), claimableAchs());
  $('#pt-badge').hidden = !claimableAchs();
}

// Photo de profil : recadrée au centre en carré, réduite, compressée (reste légère dans la sauvegarde)
function squarePhoto(file, size, q) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = size;
      const m = Math.min(img.naturalWidth, img.naturalHeight);
      c.getContext('2d', { willReadFrequently: true }).drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}

/* ---------------- Toast & FX ---------------- */
const toastQueue = [];
let toastBusy = false;
function toast(msg) {
  if (toastQueue.includes(msg)) return;
  toastQueue.push(msg);
  // Un message vieux de plusieurs événements n'a plus de sens : on garde les plus récents.
  while (toastQueue.length > 2) toastQueue.shift();
  if (!toastBusy) nextToast();
}
window.PompeToast = toast;   // messages venus de l'appli iPhone
function nextToast() {
  if (RW || (BO && /tearing|cards|reveal/.test(BO.state))) { toastBusy = true; setTimeout(nextToast, 500); return; }   // jamais par-dessus un vinyle qu'on découvre
  const ms = toastQueue.length > 1 ? 1700 : 2300;
  const msg = toastQueue.shift();
  const t = $('#toast');
  if (!msg) { toastBusy = false; return; }
  toastBusy = true;
  t.textContent = msg; placeToast();
  t.classList.add('is-on');
  setTimeout(() => { t.classList.remove('is-on'); setTimeout(nextToast, 220); }, ms);
}
// Jamais par-dessus les réponses ni le verdict : pendant une chanson, le message se pose en bas de la scène (ou tout en haut si la scène est sur la télé)
function placeToast() {
  const t = $('#toast'), game = currentScreen() === 'game', s = game && G.phase !== 'reveal' ? $('#stage').getBoundingClientRect() : null;
  t.classList.toggle('is-up', game && G.phase === 'reveal');
  t.classList.toggle('is-top', currentScreen() === 'home' || !!(s && !s.height) || document.body.classList.contains('has-sv') || !$('#share-sheet').hidden);
  t.classList.toggle('is-jeu', !!s?.height); t.style.bottom = s?.height ? `${Math.max(0, innerHeight - s.bottom) + 7}px` : '';
}
function winFx(el) {
  if (REDUCED) return;
  const me = mySkin(), it = me.fxg ? { glyphs: me.fxg } : itemOf('fx', store.equip.fx) || COSMETICS.fx[0], r = el?.getBoundingClientRect();   // un skin mythique a son propre effet
  const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : innerHeight / 2;
  const layer = $('#fx-layer');
  for (let i = 0; i < 16; i++) {
    const g = it.glyphs[i % it.glyphs.length], p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 120;
    p.className = g === 'coin' ? 'wfx coin' : 'wfx';
    if (g !== 'coin') p.innerHTML = ico(g);
    p.style.left = `${x}px`;
    p.style.top = `${y}px`;
    p.style.setProperty('--s', `${14 + Math.random() * 16}px`);
    p.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    p.style.setProperty('--dy', `${Math.sin(a) * d - 40}px`);
    p.style.setProperty('--rot', `${(Math.random() - .5) * 120}deg`);

    layer.appendChild(p);
    setTimeout(() => p.remove(), 1000);
  }
}
function flyPoints(text, el) {
  const r = el?.getBoundingClientRect(), d = document.createElement('div');
  d.className = 'fx-points';
  d.textContent = text;
  d.style.left = `${r ? r.left + r.width / 2 : innerWidth / 2}px`;
  d.style.top = `${r ? r.top + r.height / 2 : innerHeight / 2}px`;
  $('#fx-layer').appendChild(d);
  setTimeout(() => d.remove(), 1200);
}
function confetti(n = 60, colors = ['#58CC02', '#1CB0F6', '#FFC800', '#FF4B4B', '#CE82FF', '#FF9600']) {
  if (REDUCED) return;
  const layer = $('#fx-layer');
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = `${Math.random() * 100}%`;
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', `${(Math.random() - .5) * 200}px`);
    c.style.setProperty('--rot', `${Math.random() * 720}deg`);
    c.style.animationDuration = `${1.6 + Math.random() * 1.4}s`;
    c.style.animationDelay = `${Math.random() * .3}s`;
    layer.appendChild(c);
    setTimeout(() => c.remove(), 3400);
  }
}

/* ---------------- Choix du jeu (façon Brawl Stars) ---------------- */
const MODES = {
  choice: { name: '4 choix', desc: 'Écoute et choisis la bonne chanson parmi 4.', icon: 'g-headphones', color: '#1CB0F6', lip: '#1689C9', land: 'plage' },
  year: { name: 'C’était quand\u00A0?', short: 'L’année', desc: 'Devine l’année de la chanson. À 5\u00A0ans près, tu marques\u00A0!', icon: 'g-year', color: '#12A594', lip: '#0B7C6F', land: 'lune' },
  type: { name: 'Saisie', desc: 'Écris le titre ou le nom du chanteur.', icon: 'g-keyboard', color: '#7B5CFF', lip: '#5A3DE0', land: 'neige' },
  stems: { name: 'Crescendo', desc: 'Les instruments arrivent un par un, la voix en dernier.', icon: 'g-cresc', color: '#FF4FA3', lip: '#D6307F', land: 'ville' },
  lyrics: { name: 'N’oubliez pas les paroles', desc: 'Trouve le mot qui manque dans la chanson.', icon: 'g-mic', color: '#F08A00', lip: '#C46D00', land: 'foret' },
  survie: { name: 'Survie', desc: 'Chaque chanson remplit ta cagnotte. Dis STOP avant la panne\u00A0!', icon: 'g-wheel', color: '#E5484D', lip: '#B4282D', land: 'canyon' },
};
if (LIBRE) { delete MODES.year; delete MODES.lyrics; MODES.type.desc = 'Écris le titre ou le nom du compositeur.'; MODES.stems.desc = 'Le son s’éclaircit peu à peu. Trouve l’air au plus vite.'; }   // airs anciens, sans paroles ni date précise
const modeOf = () => MODES[store.prefs.mode] ? store.prefs.mode : 'choice', modeShort = id => (MODES[id] || MODES.choice).short || (MODES[id] || MODES.choice).name;
function renderModeBanner() {
  const m = MODES[modeOf()];
  const b = $('#mode-card');
  b.style.setProperty('--mc', m.color); b.style.setProperty('--ml', m.lip);
  $('#mb-ico').innerHTML = ico(m.icon);
  $('#mb-name').textContent = m.name;
  $('#play-sub').textContent = `${catById(store.prefs.cat).name}\u00A0· ${modeOf() === 'survie' ? (store.bestRun ? `record\u00A0${store.bestRun}` : 'sans\u00A0fin') : `${store.prefs.rounds}\u00A0chansons`}`;
}
function renderModes() {
  const list = $('#cat-list'); if (!CATS.some(c => c.id === store.prefs.cat)) store.prefs.cat = CATS[0].id;   // une musique qui n'existe plus
  if (!list.children.length) {
    list.innerHTML = CATS_SHOWN.map(c => `
      <button class="cat${c.isNew ? ' is-new' : ''}" type="button" role="radio" data-cat="${c.id}">
        <span class="cat-illu" aria-hidden="true" style="background:${c.bg}"><img src="${c.illu}" alt="" loading="lazy" style="object-position:${c.pos}"></span>
        <span class="cat-name">${esc(c.name)}</span>
        <span class="cat-count">${poolFor(c.id).length} titres</span>
      </button>`).join('');
  }
  $$('.cat', list).forEach(b => { b.setAttribute('aria-checked', String(b.dataset.cat === store.prefs.cat)); b.classList.toggle('is-off', modeOf() === 'lyrics' && !!THEMES[b.dataset.cat]); });   // pas de paroles à retrouver dans une musique de film
  $$('#rounds-seg button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.rounds === store.prefs.rounds)));
  $('.rounds-row').classList.toggle('is-off', modeOf() === 'survie');   // la Survie n'a pas de fin
  const card = (k, m, sel, extra = '') => `<button class="mode-card${sel ? ' is-on' : ''}" type="button" role="radio" aria-checked="${sel}" data-mode="${k}" style="--mc:${m.color};--ml:${m.lip}">
      <i class="mcd-land" aria-hidden="true" style="background-image:url(${SCN}${m.land}-pres.webp),linear-gradient(${DECORS[m.land].sky})"></i>${sel ? `<span class="mcd-bus" aria-hidden="true">${busHTML(busOf(), { cab: meCab({ mood: 'grin' }) })}</span>` : ''}
      <span class="mcd-ico">${ico(m.icon)}</span><span class="mcd-txt"><b>${m.name}</b><small>${m.desc}</small></span>${sel ? `<span class="mcd-check">${ico('g-check')}</span>` : extra}</button>`;
  $('#mode-seg').innerHTML = Object.entries(MODES).map(([k, m]) => card(k, m, k === modeOf())).join('');
  const d = dailyOver();
  $('#mode-extra').innerHTML = card('daily', { name: 'Défi du jour', desc: d ? `Déjà joué aujourd’hui : reviens demain !` : 'Une chanson mystère, 3 essais, un booster à gagner.', icon: 'mystery', color: '#3D3A8C', lip: '#24215E', land: 'lune' }, false, '<span class="mcd-go">Jouer</span>')
    + card('multi', { name: 'Multijoueur', desc: 'Joue en direct avec ta famille ou tes amis.', icon: 'g-user', color: '#2FA39A', lip: '#1F7A73', land: 'foret' }, false, '<span class="mcd-go">Ouvrir</span>');
}

/* ---------------- Accueil ---------------- */
let dailyTicker = null;
function renderHome() {
  const streak = currentStreak();
  $('#home-streak-n').textContent = streak;
  $('#home-streak').classList.toggle('is-cold', !playedToday());
  $('#home-streak').setAttribute('aria-label', `Série : ${plural(streak, 'jour', 'jours')}${playedToday() ? '' : ' — joue aujourd’hui pour la garder'}`);
  const nb = totalBoosters(), hb = $('#home-boosters');
  $('#home-boosters-n').textContent = nb;
  hb.classList.toggle('is-empty', !nb);
  hb.classList.toggle('has-boosters', nb > 0);
  hb.querySelector('use').setAttribute('href', store.goldBoosters ? '#i-booster-gold' : '#i-booster');
  renderCoins();

  renderModeBanner();
  renderHomeStage();
  renderMissionsCard();
  renderHomeHeader();
  renderUpsell();
  renderDaily();
  clearInterval(dailyTicker);
  dailyTicker = setInterval(() => { if (currentScreen() === 'home') renderDaily(); else clearInterval(dailyTicker); }, 1000);
}
const totalBoosters = () => store.boosters + store.goldBoosters;
// Scène de l'accueil : ton personnage vivant, aux couleurs de son skin
function renderHomeStage() {
  const sk = mySkin();
  paintStage($('#hm-stage'), sk);
  $('#hm-gift').hidden = store.gift === dayKey();
  const { heure } = campFill($('#hm-camp')); cabPreload();
  $('#hm-stage').dataset.heure = heure;
  mountChar($('#hm-char'), sk, { accs: myAccs(), heure, pad: 1.1, padY: 1.34, up: .1, feet: .86, onSide: honkBus });
}
if (window.ResizeObserver) new ResizeObserver(() => { const e = $('#hm-stage'), h = e.clientHeight; if (!h) return; e.style.setProperty('--sh', `${h}px`); e.style.setProperty('--sw', `${e.clientWidth}px`); const libre = h - $('.hm-top', e).offsetHeight; e.classList.toggle('is-tight', libre < 268); e.classList.toggle('is-mini', libre < 200); }).observe($('#hm-stage'));
// Le campement du joueur : la vallée, son camping-car et son disque sur la platine
// Le conducteur et son camping-car sont chargés dès l'accueil : prêts au premier virage
let cabKey = '';
function cabPreload() {
  const u = [`${SCN}bus-${busOf()}.webp`, `${SCN}roue-${busOf()}.webp`, ...[{}, { press: true }, { mood: 'grin' }, { mood: 'sad' }].map(o => window.PompeChar.ready(mySkin(), Object.assign({ accs: myAccs(), drive: true }, o)))].filter(Boolean), k = u.join();
  if (k === cabKey) return; cabKey = k; setTimeout(() => u.forEach(x => { new Image().src = x; }), 1800);
}
function campFill(el, bus = busOf(), disc = store.equip.disc, heure) {
  const o = window.PompeCamp.fill(el, bus, heure), d = $('.cp-disc', el);
  if (d.dataset.d !== disc) { d.dataset.d = disc; d.innerHTML = discPrevHTML(disc); }
  return o;
}
// Un petit coup de klaxon, et le raccourci pour changer de camping-car
let ctaT = 0;
function honkBus() {
  unlockAudio(); sfx.honk(); buzz([25, 40, 25]);
  const c = $('#hm-camp'); c.classList.remove('is-honk'); void c.offsetWidth; c.classList.add('is-honk');
  const b = $('#hm-bus-cta'); b.hidden = false; clearTimeout(ctaT); ctaT = setTimeout(() => { b.hidden = true; }, 5000);
}
function ownedIds() { return Object.keys(store.coll).filter(id => SONG.has(id)); }
function renderMissionsCard() {
  const M = ensureMissions(), done = M.list.filter(m => m.p >= m.target).length, claim = missionsClaimable();
  $('#mis-next').textContent = claim ? 'À prendre !' : `${done}/3`;
  $('#mis-card').classList.toggle('is-claim', !!claim);
  $('#mis-card').setAttribute('aria-label', claim ? `Quêtes : ${plural(claim, 'récompense', 'récompenses')} à récupérer` : `Quêtes du jour : ${done} sur 3`);
  $('#mis-badge').hidden = !claim;
}
// En-tête de l'accueil : carte joueur, niveau, quête du jour
function renderHomeHeader() {
  const L = levelOf(store.xp), P = passState();
  $('#hh-name').textContent = displayName();
  $('#hh-status').innerHTML = P.gold ? `${ico('crown')}<span>Premium</span>` : `${ico('note')}<span>${esc(titleFor(L.lvl))}</span>`;
  $('#hh-status').classList.toggle('is-premium', P.gold);
  $('#hh-lvl').textContent = L.lvl;
  $('#hm-ring').style.setProperty('--p', `${Math.round(L.pct * 100)}%`);   // anneau d'XP autour de l'avatar
}
// Offre de l'accueil : le skin de saison d'abord, sinon un mythique différent chaque jour, sinon le Pass
function upsellOffer() {
  const free = COSMETICS.skin.filter(it => it.rarity === 'mythic' && onSale(it) && !isOwned('skin', it.id));
  const season = free.find(it => it.season), it = season || (free.length ? free[hashStr(dayKey()) % free.length] : null);
  if (it) return { id: it.id, skin: it, kicker: season ? `Encore ${seasonDays(it)} j` : 'Mythique', title: it.name, cta: skinPriceTag(it) };
  if (!passState().gold) return { id: 'pass', kicker: 'Pass', title: 'Skins exclusifs', cta: passInEuro() ? PASS_EURO : `<i class="coin"></i>${fmt(PASS_PRICE)}`, skin: itemOf('skin', 'passking') };
  return null;
}
let UPSELL = null;
function renderUpsell() {
  const box = $('#upsell');
  UPSELL = store.onboarded ? upsellOffer() : null;
  box.hidden = !UPSELL;
  if (!UPSELL) return;
  if (box.dataset.id !== UPSELL.id) { box.dataset.id = UPSELL.id; $('#upsell-art').innerHTML = charHTML(UPSELL.skin, { head: true }); paintStage(box, UPSELL.skin); }
  $('#upsell-kicker').textContent = UPSELL.kicker;
  $('#upsell-title').textContent = UPSELL.title;
  $('#upsell-cta').innerHTML = UPSELL.cta;
}
function openUpsell() {
  if (!UPSELL) return;
  unlockAudio(); sfx.tap();
  UPSELL.id === 'pass' ? show('pass') : openSkin(UPSELL.id);
}

function dailyToday() { return store.daily && store.daily.date === dayKey() ? store.daily : null; }
// Page fermée ou rechargée en plein défi : on le reprend avec les essais qui restent
const DAILY_TRIES = 3, dailyOver = () => { const d = dailyToday(); return !!d && (d.done || d.tries >= DAILY_TRIES); };
function renderDaily() {
  const d = dailyToday(), card = $('#daily-card'), over = dailyOver();
  card.classList.toggle('is-done', over);
  if (!over) {
    $('#daily-title').textContent = 'Chanson mystère';
    $('#daily-sub').textContent = `${plural(DAILY_TRIES - (d?.tries || 0), 'essai', 'essais')} · +1 booster`;
    $('#daily-cta').textContent = d ? 'Reprendre' : 'Jouer';
    return;
  }
  $('#daily-title').textContent = d.won ? 'Défi réussi !' : 'Raté !';
  $('#daily-sub').textContent = d.title ? `« ${d.title} »` : 'Défi abandonné';
  $('#daily-cta').textContent = hms(msToMidnight());
}
function dailySongCandidates() {
  const h = hashStr(`pompelup-${dayKey()}`), out = [];
  const l = SONGS.filter(s => !s.q); for (let k = 0; k < 6; k++) out.push(l[(h + k * 7919) % l.length]);
  return out;
}

/* ---------------- Partie ---------------- */
// Chansons jouables : pas de paroles pour les musiques de films, et l'année seulement si elle est sûre
function gamePool(cat, mode) {
  if (mode === 'lyrics') { const l = poolFor(cat).filter(s => !s.q); return l.length ? l : poolFor('all').filter(s => !s.q); }
  return mode === 'year' ? poolFor(cat).filter(s => yearOk(s) && (!s.q || THEMES[cat])) : poolFor(cat);
}
// Une même marque ne revient pas avant une quinzaine de chansons
function spread(list, gap = 15) {
  const left = list.slice(), out = [], key = s => s.genre === 'Pub' ? s.title : s.id;
  while (left.length) { const last = out.slice(-gap).map(key); out.push(left.splice(Math.max(0, left.findIndex(s => !last.includes(key(s)))), 1)[0]); }
  return out;
}
const G = { phase: 'idle', token: 0 };
const CREW_MAX = 5, HIKES = [1, 6, 12, 18, 22, 27, 32, 37, 42, 47, 52];   // Survie : chansons où quelqu'un attend au bord de la route, tant qu'il reste de la place sur le toit
const NO_AUTO = /[?&]noauto\b/.test(location.search);   // tests automatisés uniquement

function startGame(cfg) {
  unlockAudio();
  const pool = cfg.daily ? cfg.candidates.slice() : cfg.fixed ? cfg.fixed.map(id => SONG.get(id)).filter(Boolean) : spread(shuffle(gamePool(cfg.cat, cfg.mode)));
  if (cfg.endless) pool.splice(0, pool.length, ...spread(runOrder(pool)));
  const rounds = cfg.endless ? Math.ceil(pool.length * .85) : Math.min(cfg.rounds, pool.length), solo = !cfg.multi && !cfg.daily;
  Object.assign(G, {
    cfg, token: G.token + 1, phase: 'loading',
    songs: pool.slice(0, rounds), spares: cfg.fixed ? [] : pool.slice(rounds, rounds + (cfg.mode === 'lyrics' ? 40 : 12)),
    i: 0, next: null, score: 0, combo: 0, bestCombo: 0, results: [], boostersWon: 0, hintUsed: false, jkUsed: {}, x2: false,
    dur: cfg.dur || (cfg.daily ? 30 : cfg.mode === 'type' || cfg.mode === 'year' ? 25 : 20),
    fever: false, tw: null, lastX2: false, hiker: null, rider: null, crew: [], fares: 0, lives: LIVES, pot: 0, gain: 0, out: null, station: -1,
    plan: solo && (store.settings.folie === false || store.games < 1) ? {} : twistPlan(cfg, rounds),   // la toute première partie reste simple
    hikeAt: !solo ? -1 : cfg.endless ? (store.games ? HIKES[0] : -1) : store.games < 2 ? -1 : rounds >= 15 ? 6 : rounds >= 10 ? 4 : rounds >= 5 ? 1 : -1,
  });
  if (cfg.daily) { store.daily = { date: dayKey(), won: false, tries: dailyToday()?.tries || 0, done: false }; save(); }
  $('#game-score').textContent = '0';
  $('#game-score').dataset.v = 0;
  $('#game-gauge').hidden = !!cfg.daily;
  $('.game-score').hidden = !!cfg.daily;
  $('#screen-game').classList.toggle('is-survie', !!cfg.endless); $('#sto').hidden = $('#btn-stop').hidden = $('#btn-stop2').hidden = true; potShow(true); runWeather(null);
  $('#lives').hidden = !cfg.endless; if (cfg.endless) { $('#game-gauge').hidden = true; $('#lives').innerHTML = Array.from({ length: LIVES }, () => `<img src="${SCN}roue-${busOf()}.webp" alt="">`).join(''); }
  $('#hiker').hidden = $('#tw').hidden = $('#tw-tag').hidden = $('#tap-play').hidden = true;
  paintFever();
  tripAt(0);
  updateGameGauge();
  applySkins();
  $('#screen-game').classList.toggle('is-multi', !!cfg.multi);
  $('#screen-game').classList.toggle('is-rapid', cfg.mode === 'stems');
  $('#screen-game').classList.toggle('is-type', cfg.mode === 'type');
  $('#screen-game').classList.toggle('is-lyrics', cfg.mode === 'lyrics');
  $('#screen-game').classList.toggle('is-year', cfg.mode === 'year');
  player.muted = false; $('#screen-game').classList.remove('is-tv'); mpSound();
  show('game');
  roadStart(cfg);
  if (!cfg.multi) setTimeout(() => sfx.honk(), 120);
  G.songs.slice(0, 2).forEach(fetchPreview);   // liens prêts ; la première chanson se charge dans le lecteur, les suivantes d'avance
  startRound();
}
// Trajet en haut de l'écran : le petit camping-car avance à chaque chanson
function tripAt(k) { $('#trip').style.setProperty('--p', Math.max(0, Math.min(1, k)).toFixed(4)); }
function updateGameGauge() { $('#game-gauge-n').textContent = `${store.gauge}/${GAUGE_MAX}`; }

/* ================= LA ROUTE : le Pompebus roule pendant la partie =================
   Deux paysages superposés (l'un s'efface pendant que l'autre arrive), la route et les roues :
   tout avance à la même vitesse, qu'on accélère ou qu'on freine sans à-coup. */
const DECORS = {
  foret: { sky: ['#4FB0E8', '#C9EDF8'], sun: '#FFF6CF' }, canyon: { sky: ['#FF9A5E', '#FFE6B8'], sun: '#FFF3C9' }, neige: { sky: ['#8EC5F2', '#EAF5FF'], sun: '#FFFFFF' },
  plage: { sky: ['#37B7E6', '#CDF3F7'], sun: '#FFF2B8' }, ville: { sky: ['#160E3C', '#6A3FA0'], sun: '#F6E9C9', night: true }, lune: { sky: ['#07061C', '#322A6B'], sun: '#8FC8FF', night: true },
};
const SCN = 'assets/scenes/';
const busOf = () => itemOf('theme', store.equip.theme)?.bus || 'classic';
// Petit camping-car réutilisable (boutique, salon…) : carrosserie, roues et platine
const busHTML = (id, o = {}) => `<span class="bus is-static">${o.crew?.length ? crewBox(o.crew) : ''}<span class="bus-cab">${o.cab || `<img src="assets/skins/cab.webp" alt="" loading="lazy" draggable="false">`}</span><img class="bus-body" src="${SCN}bus-${id}.webp" alt="" loading="lazy" draggable="false" onload="this.parentNode.classList.add('is-ok')"><img class="bus-w w1" src="${SCN}roue-${id}.webp" alt="" loading="lazy"><img class="bus-w w2" src="${SCN}roue-${id}.webp" alt="" loading="lazy"><span class="bus-disc">${discPrevHTML(store.equip.disc)}</span></span>`;
const ROAD = { anims: [], v: 0, to: 0, raf: 0, on: 0, decor: null, order: [], key: 0, live: null };
const BUS_IDS = [...new Set(COSMETICS.theme.map(t => t.bus))], busSafe = id => BUS_IDS.includes(id) ? id : 'classic';
// Carrosserie et conducteur : les nôtres, ou ceux du leader sur la télé
function roadDriver(id, sk, accs) {
  $('#bus-body').src = $('#trip-bus').src = `${SCN}bus-${id}.webp`; $$('#bus .bus-w').forEach(w => { w.src = `${SCN}roue-${id}.webp`; });
  // Images de secours, sous la 3D : la première tout de suite, les autres quand on en a besoin (tenue personnalisée)
  const C = window.PompeChar, own = !C.ready(sk, { accs, drive: true }); ROAD.face = m => C.cabHTML(sk, { accs, mood: m === 'press' ? 'happy' : m, press: m === 'press' });
  $('#bus-cab').innerHTML = CAB_FACES.map(m => `<span data-m="${m}"${m === 'happy' ? '' : ' hidden'}>${own && m !== 'happy' ? '' : ROAD.face(m)}</span>`).join('');
  ROAD.live = MP.isTv ? null : C.drive($('#bus-cab'), sk, { accs, speed: () => ROAD.v, bpm: () => (G.phase === 'playing' || G.phase === 'reveal') && !player.muted ? G.song?.bpm || 112 : 0 });   // une télé a rarement la puissance qu'il faut : elle garde les images
}
const CAB_FACES = ['happy', 'grin', 'sad', 'press'];
// L'image d'avant reste jusqu'à ce que la nouvelle soit prête : la place du conducteur n'est jamais vide
function cabFace(m) {
  const L = $$('#bus-cab [data-m]'), s = L.find(x => x.dataset.m === m); if (!s) return;
  ROAD.cab = m; if (!s.firstChild) s.innerHTML = ROAD.face(m);
  const show = () => { if (ROAD.cab === m) L.forEach(x => { x.hidden = x !== s; }); }, img = $('img', s);
  img?.decode ? img.decode().then(show, () => img.complete && img.naturalWidth ? show() : img.addEventListener('load', show, { once: true })) : show();
}
/* Nouvelle chanson : le conducteur appuie sur l'autoradio.
   La promesse est tenue juste après le « clic » : la musique peut partir. */
async function roadRadio() {
  const key = ++ROAD.key, wait = ms => new Promise(r => setTimeout(r, ms)), mine = () => key === ROAD.key;
  const click = () => {
    if (!mine()) return;
    sfx.radio();
    if (!REDUCED) for (let k = 0; k < 3; k++) { const i = document.createElement('i'); i.className = 'cab-note'; i.innerHTML = ico(['g-note', 'g-star', 'g-note'][k]); i.style.setProperty('--k', k); $('#bus').appendChild(i); setTimeout(() => i.remove(), 1300); }
  };
  if (ROAD.live?.on && ROAD.live.press(click)) return wait(430);
  cabFace('press'); await wait(130); click(); await wait(300);
  if (mine() && ROAD.cab === 'press') cabFace('happy');
}
function roadStart(cfg) {
  if (!MP.isTv) roadDriver(busOf(), mySkin(), myAccs());
  if (!MP.isTv) { $('#crew').innerHTML = ''; $('#stage').classList.remove('has-crew'); }
  // Voyage différent à chaque partie ; la dernière étape se passe toujours sur la Lune
  const seed = cfg.fixed ? hashStr(cfg.fixed.join('')) : Math.floor(Math.random() * 1e6), all = ['foret', 'canyon', 'neige', 'plage', 'ville'];
  ROAD.order = all.map((d, k) => [d, hashStr(d + seed)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  $('#stage').classList.remove('is-fail', 'is-boost', 'is-hurry', 'is-hike'); twistClass(null);
  roadHead('happy'); roadLayout(); roadAnims(); roadSpeed(.35, 0);
}
function roadLayout() { const st = $('#stage'), h = st.clientHeight, w = st.clientWidth; if (!h) return; const bw = MP.isTv ? Math.min(h * .8, w * .56) : Math.min((h * .93 + 16) / .9, w * 1.14); st.style.setProperty('--sh', `${h}px`); st.style.setProperty('--bw', `${bw}px`); }
function roadAnims() {
  ROAD.anims.forEach(a => a.cancel()); ROAD.anims = [];
  if (REDUCED || !$('#bus').animate) return;
  const go = (el, to, ms) => { const a = el.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${to},0,0)` }], { duration: ms, iterations: Infinity }); a.currentTime = ms * 500; ROAD.anims.push(a); };
  $$('.rd-far').forEach(e => go(e, '-33.3333%', 52000)); $$('.rd-near').forEach(e => go(e, '-33.3333%', 9800)); go($('.rd-way'), '-33.3333%', 2600);
  $$('#bus .bus-w').forEach(e => { const a = e.animate([{ transform: 'translate(-50%, -50%) rotate(0deg)' }, { transform: 'translate(-50%, -50%) rotate(360deg)' }], { duration: 1350, iterations: Infinity }); a.currentTime = 1350 * 500; ROAD.anims.push(a); });
}
// Vitesse visée, atteinte en douceur
function roadSpeed(v, ms = 450) {
  cancelAnimationFrame(ROAD.raf); const from = ROAD.v, t0 = performance.now();
  const step = t => { const k = ms ? Math.min(1, (t - t0) / ms) : 1; ROAD.v = from + (v - from) * (1 - (1 - k) ** 2); ROAD.anims.forEach(a => { a.playbackRate = Math.abs(ROAD.v) < .0001 ? .0001 : ROAD.v; }); if (k < 1) ROAD.raf = requestAnimationFrame(step); };
  step(t0);
}
function roadHead(m) { if (ROAD.live?.on) ROAD.live.mood(m); if (!ROAD.live?.ready) cabFace(m); }
function roadDecor(id) {
  if (!DECORS[id] || ROAD.decor === id) return;
  const L = $$('.rd-land'), d = DECORS[id], next = L[ROAD.on = 1 - ROAD.on], prev = L[1 - ROAD.on]; ROAD.decor = id;
  next.style.setProperty('--k1', d.sky[0]); next.style.setProperty('--k2', d.sky[1]); next.style.setProperty('--sun', d.sun); next.dataset.d = id;
  $('.rd-far', next).style.backgroundImage = `url(${SCN}${id}-loin.webp)`; $('.rd-near', next).style.backgroundImage = `url(${SCN}${id}-pres.webp)`;
  next.classList.add('is-on'); prev.classList.remove('is-on'); $('#stage').classList.toggle('is-night', !!d.night);
}
const roadDecorOf = i => { const n = G.songs.length; if (G.cfg.endless) return [...ROAD.order, 'lune'][Math.floor(i / 3) % (ROAD.order.length + 1)]; return n > 1 && i === n - 1 ? 'lune' : ROAD.order[(n >= 10 ? i >> 1 : i) % ROAD.order.length]; };
function roadRound(i) {
  const st = $('#stage'); st.classList.remove('is-fail', 'is-boost', 'is-hurry', 'is-hike'); twistClass(null); roadHead('happy'); roadLayout();
  roadDecor(roadDecorOf(i)); roadSpeed(G.i === G.hikeAt ? 0 : cruise(), 600);
  const nx = i + 1 < G.songs.length ? roadDecorOf(i + 1) : null; if (nx && nx !== ROAD.decor) ['loin', 'pres'].forEach(k => { new Image().src = `${SCN}${nx}-${k}.webp`; });   // prochain décor prêt d'avance
}
function roadWin() { const st = $('#stage'); st.classList.remove('is-hurry', 'is-boost'); void st.offsetWidth; st.classList.add('is-boost'); roadHead('grin'); roadSpeed(G.fever ? 6 : 4.2, 220); clearTimeout(ROAD.t); ROAD.t = setTimeout(() => roadSpeed(G.fever ? 2.6 : 1.5, 900), 900); puffs('note'); if (G.fever) sfx.vroom(); }
function roadFail() { const st = $('#stage'); st.classList.remove('is-hurry', 'is-boost'); st.classList.add('is-fail'); roadHead('sad'); clearTimeout(ROAD.t); roadSpeed(0, 420); puffs('smoke'); setTimeout(sfx.putt, 160); }
function puffs(kind) { if (REDUCED) return; const b = $('#bus-puff'); for (let k = 0; k < 6; k++) { const i = document.createElement('i'); i.className = `pf pf-${kind}`; i.style.setProperty('--d', `${k * .09}s`); i.style.setProperty('--y', `${-20 - Math.random() * 46}px`); i.style.setProperty('--x', `${-30 - Math.random() * 60}px`); if (kind === 'note') i.innerHTML = ico(['g-note', 'g-star', 'g-heart'][k % 3]); b.appendChild(i); setTimeout(() => i.remove(), 1500); } }
// Le cadre change de taille (réponses qui arrivent, clavier, rotation) : le bus suit
if (window.ResizeObserver) new ResizeObserver(() => { roadLayout(); placeToast(); }).observe($('#stage')); else window.addEventListener('resize', () => { if (currentScreen() === 'game') roadLayout(); });

/* ================= LE GRAIN DE FOLIE =================
   Fièvre : 3 bonnes réponses d'affilée, points doublés jusqu'à la prochaine erreur.
   Manches folles : une roue tire un effet, la chanson rapporte double.
   Auto-stoppeur : un skin attend au bord de la route ; si on trouve, il danse sur le toit.
   Survie : 3 roues de secours, une route sans fin, et c'est le seul jeu où l'on peut dire STOP. */
const FEVER_AT = 3, LIVES = 3, STATION = 5;
const TWISTS = {
  or: { name: 'Chanson en or', txt: 'Celle-là rapporte gros !', icon: 'g-vinyl', c: '#F2A413' },
  vite: { name: 'En accéléré', txt: 'Le disque tourne trop vite !', icon: 'g-fwd', c: '#FF4F7B', rate: 1.5 },
  lent: { name: 'Au ralenti', txt: 'Le disque est tout ramolli…', icon: 'g-snail', c: '#4FA65B', rate: .7 },
  envers: { name: 'À l’envers', txt: 'La chanson part de la fin !', icon: 'g-rew', c: '#7B5CFF', fx: 1, alt: 'lent' },
  radio: { name: 'Vieille radio', txt: 'Comme sur le poste de mamie.', icon: 'g-radio', c: '#A9692F', fx: 1, alt: 'vite' },
  eclair: { name: 'Éclair', txt: 'Trois secondes de musique, pas plus !', icon: 'g-bolt', c: '#2A9D8F' },
};
// À plusieurs, la graine vient de la liste des chansons : même tirage sur tous les téléphones et sur la télé
function twistPlan(cfg, n) {
  if (cfg.daily || cfg.mode === 'stems' || cfg.folie === false) return {};
  const seed = cfg.fixed ? cfg.fixed.join('') : String(Math.random()), ids = Object.keys(TWISTS).filter(k => (cfg.mode !== 'lyrics' && cfg.mode !== 'year') || (k !== 'envers' && k !== 'eclair')).map(k => [k, hashStr(seed + k)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  if (cfg.endless) {
    const wet = ids.filter(k => ['radio', 'eclair', 'envers'].includes(k)), at = [[3], [2], [1, 3], [0, 2]], plan = {}; let k = 0;
    for (let i = 0; i < 300; i++) { const lv = runLv(i); if (!at[lv] || at[lv].includes(i % STATION)) { const l = lv === 4 ? wet : ids; plan[i] = l[k++ % l.length]; } }
    return plan;
  }
  const at = n >= 15 ? [2, 5, 8, 11] : n >= 8 ? [2, 5, 7] : n >= 5 ? [2] : [];
  return Object.fromEntries(at.map((i, k) => [i, ids[k % ids.length]]));
}
const twistClass = tw => { const st = $('#stage'); [...st.classList].filter(c => c.startsWith('tw-')).forEach(c => st.classList.remove(c)); if (tw) st.classList.add(`tw-${tw}`); };
const cruise = () => G.fever ? 1.9 : 1;
// La roue : elle défile, ralentit et s'arrête sur l'effet
function twistShow(box, tw, still) {
  const T = TWISTS[tw], ks = Object.keys(TWISTS), seq = [...shuffle(ks), ...shuffle(ks)].filter(k => k !== tw).slice(0, 11), n = seq.length, tv = !!MP.isTv; seq.push(tw, ks.find(k => k !== tw));
  box.className = 'tw'; box.hidden = false;
  box.innerHTML = `<b class="tw-t gv">Manche folle !</b><span class="tw-win"><span class="tw-reel" style="--n:${n}">${seq.map(k => `<span style="--c:${TWISTS[k].c}">${ico(TWISTS[k].icon)}<b>${TWISTS[k].name}</b></span>`).join('')}</span></span><span class="tw-d"><em>${T.txt}</em><i>Points ×2</i></span>`;
  void box.offsetWidth; box.classList.add('is-spin');
  const spin = REDUCED ? 60 : 1350;
  if (!tv && !REDUCED) for (let k = 0; k < n; k++) setTimeout(() => { if (still()) { mallet(72 + (k % 5) * 2, 0, .05, .1); buzz(8); } }, spin * (1 - (1 - (k + .5) / n) ** (1 / 2.6)));
  return new Promise(done => {
    setTimeout(() => { if (!still()) return; box.classList.add('is-done'); if (!tv) { sfx.reveal('rare'); buzz([30, 30, 60]); } }, spin);
    setTimeout(() => { if (still()) { box.classList.add('is-out'); setTimeout(() => { if (still()) box.hidden = true; }, 260); twistScene(tw); } done(); }, spin + 1450);
  });
}
// Ambiance de la manche : le décor, le disque et la vitesse suivent l'effet
function twistScene(tw) {
  const T = TWISTS[tw]; twistClass(tw);
  roadSpeed({ vite: 3.1, lent: .4, envers: -1 }[tw] ?? cruise(), 700);
  const t = $('#tw-tag'); t.innerHTML = `${ico(T.icon)}${T.name}`; t.style.setProperty('--c', T.c); t.hidden = false; paintMult();
  if (tw === 'envers' || tw === 'vite') sfx.scratch();
}
/* --- le son trafiqué --- */
const FX = { src: null, nodes: [], t: 0, el: null };
const setRate = (el, r) => { try { el.preservesPitch = el.webkitPreservesPitch = el.mozPreservesPitch = r === 1; el.defaultPlaybackRate = el.playbackRate = r; } catch (e) {} };
function fxStop() {
  clearTimeout(FX.t); FX.t = 0;
  if (FX.src) { try { FX.src.stop(); } catch (e) {} FX.src = null; }
  FX.nodes.forEach(n => { try { n.disconnect(); } catch (e) {} }); FX.nodes = [];
  if (FX.el) { setRate(FX.el, 1); FX.el = null; }
  $('#stage').classList.remove('is-dark');
}
async function fxBuffer(url) {
  const r = await fetch(url, { mode: 'cors' }); if (!r.ok) throw new Error('extrait');
  const ab = await r.arrayBuffer(); return new Promise((ok, ko) => { const p = actx.decodeAudioData(ab, ok, ko); if (p?.catch) p.catch(ko); });
}
async function playTwisted(tw, url, el, still = () => true) {
  const T = TWISTS[tw]; fxStop();
  if (el.muted) return playUrl(el, url);   // téléphone-manette : c'est la télé qui joue le son
  if (T.fx) {
    try {
      if (!await awake()) throw new Error('son du jeu coupé');
      const b = await Promise.race([fxBuffer(url), new Promise((_, ko) => setTimeout(() => ko(new Error('lent')), 5000))]);
      if (!still()) return 'stop';
      if (actx.state !== 'running') throw new Error('son du jeu coupé');
      hush(el);
      const s = actx.createBufferSource(), g = actx.createGain(), N = [g], f = (type, freq, q = .8, gain) => { const x = actx.createBiquadFilter(); x.type = type; x.frequency.value = freq; x.Q.value = q; if (gain != null) x.gain.value = gain; N.push(x); return x; };
      let last = s; const to = x => { last.connect(x); last = x; };
      s.buffer = b; s.loop = true;
      if (tw === 'envers') for (let c = 0; c < b.numberOfChannels; c++) b.getChannelData(c).reverse();
      if (tw === 'radio') {
        to(f('highpass', 520)); to(f('highpass', 420)); to(f('lowpass', 2300)); to(f('peaking', 1400, 1.2, 9)); g.gain.value = .95;
        const L = actx.sampleRate * 2, nb = actx.createBuffer(1, L, actx.sampleRate), d = nb.getChannelData(0), ns = actx.createBufferSource(), ng = actx.createGain(); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * .05 + (Math.random() < .0007 ? (Math.random() * 2 - 1) * .9 : 0);
        ns.buffer = nb; ns.loop = true; ng.gain.value = .22; ns.connect(ng).connect(actx.destination); ns.start(); N.push(ns, ng);
      }
      to(g); g.connect(actx.destination); s.start(); FX.src = s; FX.nodes = N;
      return 'ok';
    } catch (e) {   // extrait verrouillé ou son du jeu coupé : on prend un effet qui marche partout, et l'étiquette suit
      if (!still()) return 'stop';
      if (el === player) { G.tw = T.alt; twistScene(T.alt); }
      return playTwisted(T.alt, url, el, still);
    }
  }
  FX.el = el;
  if (T.rate) el.defaultPlaybackRate = T.rate;
  const res = await playUrl(el, url);
  if (res !== 'ok' || !still()) return res;
  if (T.rate) setRate(el, T.rate);
  if (tw === 'eclair') FX.t = setTimeout(() => { if (FX.el !== el) return; hush(el); if (el === player) { $('#stage').classList.add('is-dark'); sfx.scratch(); say('C’est tout !'); } }, 3300);
  return 'ok';
}
/* --- multiplicateur et fièvre --- */
const multOf = () => (G.x2 ? 2 : 1) * (G.fever ? 2 : 1) * (G.tw ? 2 : 1) * (G.lastX2 ? 2 : 1);
function paintMult() { const m = $('#mult'), n = G.cfg.daily ? 1 : multOf(), t = `×${n}`; m.hidden = n === 1; if (m.textContent !== t) { m.textContent = t; m.classList.remove('is-pop'); void m.offsetWidth; m.classList.add('is-pop'); } }
function paintFever() {
  const n = G.fever ? FEVER_AT : Math.min(FEVER_AT, G.combo), f = $('#fever'); f.hidden = !!G.cfg.daily;
  $$('.fv-i', f).forEach((e, k) => e.classList.toggle('is-on', k < n)); f.classList.toggle('is-hot', !!G.fever); $('#screen-game').classList.toggle('is-fever', !!G.fever); paintMult();
}
const popCombo = (html, big) => { const c = $('#combo'); c.innerHTML = html; c.classList.toggle('is-big', !!big); c.classList.remove('is-on'); void c.offsetWidth; c.classList.add('is-on'); };
function feverOn() {
  if (!G.combo || G.fever || G.phase === 'done') return;
  G.fever = true; store.stats.fever++; missionEvent('fever'); paintFever(); popCombo('FIÈVRE !<small>Tout compte double</small>', true);
  sfx.fever(); buzz([40, 40, 40, 40, 90]); confetti(36, ['#FFD23F', '#FF7A1E', '#FF3D7F', '#FFFFFF']); roadSpeed(3.4, 300);
}
/* --- l'auto-stoppeur --- */
function hikerPick() {
  const free = COSMETICS.skin.filter(it => !isOwned('skin', it.id) && onSale(it) && (it.eur || it.price) && !G.crew.includes(it)), myth = free.filter(it => it.rarity === 'mythic'), rest = free.filter(it => it.rarity === 'legendary' || it.rarity === 'epic'), pool = myth.length && (!G.cfg.endless || Math.random() < .5 || !rest.length) ? myth : rest.length ? rest : free;
  return pool.length ? pickOne(pool) : null;
}
function hikerCome() {
  const sk = hikerPick(); if (!sk) { G.hikeAt = -1; roadSpeed(cruise(), 400); return; }
  const C = window.PompeChar; if (C.sheet(sk)) new Image().src = C.sheet(sk);   // sa danse est prête avant qu'il saute
  G.hiker = sk; const h = $('#hiker'); h.className = 'hiker'; h.innerHTML = `<b class="hk-sign">Je monte&nbsp;?</b><i class="hk-shade"></i><span class="hk-in">${C.thumbHTML(sk)}</span>`; h.hidden = false; $('#stage').classList.add('is-hike');
}
// Prochain rendez-vous au bord de la route (Survie), tant que le toit n'est pas plein
function hikerNext() { G.hikeAt = G.cfg.endless && G.crew.length < CREW_MAX ? HIKES.find(i => i > G.i) ?? -1 : -1; }
/* Les danseurs du toit. Chaque place est en % de la largeur du camping-car ; un sur deux passe au second rang quand on est nombreux. */
const crewSlots = n => { const gap = n > 1 ? Math.min(14.5, 50 / (n - 1)) : 0; return Array.from({ length: n }, (_, k) => [48.2 + (k - (n - 1) / 2) * gap, n > 3 && k % 2 === 1]); };
const crewOne = (sk, extra = '', attr = '') => `<span class="cw"${attr}><span class="cw-in">${window.PompeChar.danceHTML(sk)}</span>${extra}</span>`;
function crewPlace(box) { const L = $$('.cw', box), S = crewSlots(L.length); L.forEach((e, k) => { e.style.setProperty('--x', `${S[k][0].toFixed(1)}%`); e.classList.toggle('is-back', S[k][1]); }); }
const crewBox = (list, extra) => { const S = crewSlots(list.length); return `<span class="crew">${list.map((sk, k) => crewOne(sk, extra?.(sk, k) || '', ` style="--x:${S[k][0].toFixed(1)}%"`).replace('class="cw"', `class="cw${S[k][1] ? ' is-back' : ''}"`)).join('')}</span>`; };
const beatOf = bpm => 60 / (!bpm ? 112 : bpm > 138 ? bpm / 2 : bpm < 72 ? bpm * 2 : bpm);   // danse lisible même sur une chanson très rapide ou très lente
// Il saute du bord de la route jusqu'au toit : il s'accroupit, fait un salto, et le camping-car s'enfonce sur ses ressorts
function hikerHop() {
  const sk = G.hiker, h = $('#hiker'), box = $('#crew'), tk = G.token; G.hiker = null; G.rider = sk; G.crew.push(sk); store.stats.riders++; missionEvent('rider');
  const fare = G.cfg.endless ? 5 + 5 * G.crew.length : 50, a = h.querySelector('.hk-in').getBoundingClientRect(); h.hidden = true; $('#stage').classList.remove('is-hike');
  box.insertAdjacentHTML('beforeend', crewOne(sk, `<b class="cw-tag">${esc(sk.name)}<i class="coin"></i>+${fare}</b>`)); crewPlace(box); hikerNext(); $('#stage').classList.add('has-crew');
  if (G.cfg.endless) G.pot += fare; else store.coins += fare; G.fares += fare;
  const el = box.lastElementChild, inn = el.firstElementChild, land = () => { el.classList.add('is-here'); sfx.pop(); buzz(25); if (G.cfg.endless) { potShow(); sfx.coin(); } else sfx.coin(); setTimeout(() => el.querySelector('.cw-tag')?.remove(), 2400); if (REDUCED) return;
    $('#bus').animate?.([{ translate: '0 0' }, { translate: '0 2.4%', offset: .25 }, { translate: '0 -1.1%', offset: .55 }, { translate: '0 .5%', offset: .78 }, { translate: '0 0' }], { duration: 520, easing: 'ease-out' });
    for (let k = 0; k < 6; k++) { const d = document.createElement('i'); d.className = 'cw-dust'; d.style.setProperty('--k', k); el.appendChild(d); setTimeout(() => d.remove(), 700); } };
  if (!el.animate || REDUCED) { land(); return; }
  const b = el.getBoundingClientRect(), hs = Math.min(a.height, a.width * 1.1), k = hs * 1.225 / b.height, dx = a.left + a.width / 2 - b.left - b.width / 2, dy = a.bottom - .04 * hs - b.bottom + .068 * b.height, T = (x, y, sx, sy = sx) => `translate(${x}px, ${y}px) scale(${sx}, ${sy})`, D = 900; sfx.whoosh();
  el.animate([{ transform: T(dx, dy, k), easing: 'ease-out' }, { transform: T(dx, dy, k * 1.16, k * .74), offset: .13, easing: 'cubic-bezier(.3,0,.6,1)' }, { transform: T(dx * .93, dy - b.height * .3, k * .88, k * 1.18), offset: .24, easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: T(dx * .42, Math.min(dy, 0) - b.height * .34, (k + 1) / 2), offset: .56, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: T(0, 0, 1), offset: .86, easing: 'ease-out' }, { transform: T(0, 0, 1.24, .7), offset: .91 }, { transform: T(0, 0, .92, 1.12), offset: .96 }, { transform: 'none' }], { duration: D });
  inn.animate([{ transform: 'rotate(0)', offset: .24, easing: 'linear' }, { transform: 'rotate(-360deg)', offset: .84 }, { transform: 'rotate(-360deg)' }], { duration: D });
  setTimeout(() => { if (el.isConnected && G.token >= tk) land(); }, D * .87);
}
function hikerBye() { const sk = G.hiker, h = $('#hiker'); G.hiker = null; hikerNext(); h.querySelector('.hk-in').innerHTML = charHTML(sk, { mood: 'sad' }); h.classList.add('is-bye'); setTimeout(() => { h.hidden = true; }, 1700); }
/* --- Survie : stop ou encore ? ---
   Chaque chanson trouvée remplit la cagnotte. STOP à tout moment : on garde tout. Trois erreurs : la panne, et la moitié est perdue.
   Toutes les 5 chansons, une station-service : elle répare une roue, puis le niveau monte (moins de temps, réponses pièges, météo). */
const RUN = [
  { name: 'Tranquille', dur: 16, gain: 3, c: '#3FA653', ic: 'run-sun', txt: 'Que des tubes, 16 secondes par chanson.' },
  { name: 'Ça roule', dur: 13, gain: 5, c: '#1C9FE0', ic: 'run-road', txt: 'Plus que 13 secondes par chanson.' },
  { name: 'Ça grimpe', dur: 11, gain: 8, c: '#E8871E', ic: 'run-mount', w: 'climb', txt: '11 secondes, et des réponses pièges.' },
  { name: 'Brouillard', dur: 9, gain: 12, c: '#74839F', ic: 'run-fog', w: 'fog', txt: '9 secondes, et des réponses toutes floues.' },
  { name: 'Tempête', dur: 8, gain: 17, c: '#4B59C9', ic: 'run-storm', w: 'storm', txt: '8 secondes, et l’orage brouille la musique.' },
  { name: 'Enfer', dur: 7, gain: 24, c: '#D8341F', ic: 'g-flame', w: 'hell', txt: '7 secondes et des titres rares. Accroche-toi !' },
];
const runLv = (i = G.i) => Math.floor(i / STATION);
function runOf(lv) {
  const k = lv - RUN.length + 1, r = RUN[Math.min(lv, RUN.length - 1)]; if (k <= 0) return r;
  const dur = Math.max(5, 7 - k * .5); return Object.assign({}, r, { name: `Enfer ${k + 1}`, dur, gain: r.gain + k * 6, txt: `${String(dur).replace('.', ',')} secondes. Personne ne tient ici !` });
}
// Une chanson est connue si elle fait partie des disques de diamant ou de platine, ou si son artiste revient souvent dans le catalogue
const ARTIST_N = SONGS.reduce((m, q) => m.set(q.artist, (m.get(q.artist) || 0) + 1), new Map());
const fame = q => (LEGENDARY_IDS.has(q.id) ? 3 : EPIC_IDS.has(q.id) ? 2.2 : q.mix ? 1.6 : 0) + Math.min(1.6, ARTIST_N.get(q.artist) * .16);
function runOrder(list) {
  const l = list.map(q => [fame(q) + Math.random() * 1.2, q]).sort((a, b) => b[0] - a[0]).map(x => x[1]), n = l.length, out = new Set();
  [[0, .1], [.06, .25], [.2, .45], [.4, .7], [.6, 1], [.7, 1]].forEach(([a, b]) => { const from = Math.floor(a * n); shuffle(l.slice(from, Math.max(Math.ceil(b * n), from + STATION * 2)).filter(q => !out.has(q))).slice(0, STATION).forEach(q => out.add(q)); });
  return [...out, ...shuffle(l.filter(q => !out.has(q)))];
}
// Mauvaises réponses : très différentes au début, puis de plus en plus proches (même époque, même genre, même artiste)
function runChoices(song, lv, n = 3) {
  const w = Math.max(-.25, Math.min(1, (lv - 1) / 4)), near = q => (q.artist === song.artist ? 5 : 0) + (q.genre === song.genre && (!q.rayon || q.rayon === song.rayon) ? 2 : 0) + Math.max(0, 3 - Math.abs(q.year - song.year) / 3);
  const l = (song.q ? SONGS : poolFor(G.cfg.cat)).filter(sameKind(song)).filter(q => q.id !== song.id).map(q => [near(q) * w + Math.random() * 2.4, q]).sort((a, b) => b[0] - a[0]), seen = new Set([cleanTitle(song.title)]), out = []; let same = 0;
  for (const [, q] of l) { const k = cleanTitle(q.title); if (seen.has(k) || (q.artist === song.artist && ++same > (lv >= 4 ? 2 : 1))) continue; seen.add(k); out.push(q); if (out.length === n) return out; }
  return [...out, ...shuffle(SONGS.filter(sameKind(song)).filter(q => !seen.has(cleanTitle(q.title)))).slice(0, n - out.length)];
}
const runWeather = w => { const st = $('#stage'); if (w) st.dataset.w = w; else delete st.dataset.w; $('#screen-game').classList.toggle('is-fog', w === 'fog'); };
function runLevelShow() {
  const lv = runLv(), r = runOf(lv), el = $('#game-round'); el.innerHTML = `<b class="lv-n" style="--c:${r.c}">${lv + 1}</b>${r.name}`; el.setAttribute('aria-label', `Niveau ${lv + 1}, ${r.name}, chanson ${G.i + 1}`);
  runWeather(r.w);
  if (G.i && G.i % STATION === 0) { popCombo(`NIVEAU ${lv + 1}<small>${r.name}</small>`, true); if (r.w === 'storm') sfx.thunder(); else sfx.fanfare(); buzz([40, 40, 80]); }
}
// Cagnotte : elle grimpe à vue d'œil, les pièces partent du disque
function potShow(now) {
  const els = ['#pot-n', '#stop-n', '#stop2-n'].map(q => $(q)), from = now ? G.pot || 0 : +els[0].dataset.v || 0, to = G.pot || 0, t0 = performance.now(); els[0].dataset.v = to;
  $('#btn-stop').disabled = !to;
  const step = t => { const k = now ? 1 : Math.min(1, (t - t0) / 650), v = fmt(Math.round(from + (to - from) * k)); els.forEach(e => { e.textContent = v; }); if (k < 1) requestAnimationFrame(step); }; step(t0);
}
function potFill(n) {
  G.gain = n; G.pot += n; const a = $('#disc').getBoundingClientRect(), b = $('#pot').getBoundingClientRect();
  if (!REDUCED && $('#pot').animate) for (let k = 0; k < Math.min(9, 3 + Math.round(n / 6)); k++) {
    const c = document.createElement('i'), x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = b.left + 14 - x0, dy = b.top + b.height / 2 - y0, sx = (Math.random() - .5) * 90; c.className = 'coin coin-fly'; c.style.left = `${x0}px`; c.style.top = `${y0}px`; document.body.appendChild(c);
    c.animate([{ transform: 'translate(-50%, -50%) scale(.3)', opacity: 0 }, { transform: `translate(calc(-50% + ${sx}px), calc(-50% - ${20 + Math.random() * 40}px)) scale(1.15)`, opacity: 1, offset: .35, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(.7)`, opacity: 1 }], { duration: 620, delay: k * 55, fill: 'both' }).onfinish = () => c.remove();
  }
  setTimeout(() => { potShow(); sfx.coin(); const p = $('#pot'); p.classList.remove('is-hit'); void p.offsetWidth; p.classList.add('is-hit'); }, REDUCED ? 0 : 560);
}
function loseLife() { G.lives--; const w = $$('#lives img')[G.lives]; if (w) w.classList.add('is-lost'); $('#lives').setAttribute('aria-label', plural(Math.max(0, G.lives), 'roue de secours', 'roues de secours')); if (G.lives === 1) setTimeout(() => toast('Plus qu’une roue de secours !'), 500); }
const STO = { t: 0, at: 0, kind: '', live: false };
// kind : 'station' (toutes les 5 chansons) ou 'stop' (le joueur a touché STOP). Le chrono et la musique attendent.
function askStop(kind) {
  if (!G.cfg?.endless || !$('#sto').hidden || (G.phase !== 'playing' && G.phase !== 'reveal') || isLast()) return;
  if (G.phase === 'reveal' && (G.i + 1) % STATION === 0 && G.station !== G.i) kind = 'station';
  const st = kind === 'station', lv = runLv(), r = runOf(st ? lv + 1 : lv), D = DECORS[ROAD.decor] ? ROAD.decor : 'foret'; let gift = '';
  clearTimeout(G.autoNext); Object.assign(STO, { kind, live: G.phase === 'playing', at: performance.now() });
  if (STO.live) { G.phase = 'paused'; stopMusic(); }
  if (st) {   // la station répare une roue ; si elles sont toutes là, elle remplit la cagnotte
    G.station = G.i;
    if (G.lives < LIVES) { const w = $$('#lives img')[G.lives]; G.lives++; w.classList.remove('is-lost'); w.classList.add('is-back'); gift = `${ico('g-wheel')}Une roue réparée !`; }
    else { const n = 10 * (lv + 1); G.pot += n; potShow(); gift = `<i class="coin"></i>+${n} offerts par la station`; }
  }
  const pot = fmt(G.pot);
  $('#sto-art').style.backgroundImage = `url(${SCN}${D}-pres.webp), linear-gradient(${DECORS[D].sky})`; $('#sto-bus').innerHTML = busHTML(busOf(), { cab: meCab({ mood: 'grin' }), crew: G.crew });
  $('#sto-gift').innerHTML = gift; $('#sto-gift').hidden = !gift; $('#sto-pot').textContent = pot; $('#sto-win').textContent = `J’encaisse ${pot}`; $('#sto-half').textContent = fmt(Math.floor(G.pot / 2));
  $('#sto-next').hidden = !st; $('#sto-next').style.setProperty('--c', r.c); $('#sto-next').innerHTML = `<span class="sto-ic">${ico(r.ic)}</span><span class="sto-nt"><small>Ensuite, niveau ${lv + 2}</small><b>${r.name}</b><em>${r.txt}</em></span><span class="sto-gain"><b>${r.gain} <i class="coin"></i></b><small>par chanson</small></span>`;
  $('#sto-go').innerHTML = `ENCORE&nbsp;!<small>${st ? 'Je prends le risque' : STO.live ? 'La chanson reprend' : 'Je continue'}</small>`; toastQueue.length = 0; $('#toast').hidden = true;
  $('#reveal').hidden = true; $('#sto').hidden = false; sfx.heart(); clearInterval(STO.t); STO.t = setInterval(() => { if ($('#sto').hidden) clearInterval(STO.t); else sfx.heart(); }, 1100); kbFocus($('#sto-go'));
}
function answerStop(stop) {
  if ($('#sto').hidden) return;
  clearInterval(STO.t); $('#sto').hidden = true;
  if (stop) { G.out = 'stop'; sfx.stamp(); buzz([40, 40, 120]); return endGame(); }
  sfx.honk(); buzz([30, 30, 80]);
  if (!STO.live) { G.i++; return runMore(); }
  G.t0 += performance.now() - STO.at; G.phase = 'playing';   // la chanson reprend, avec le temps qui restait
  if (!G.pv || G.mute) startBeat(G.song.bpm); else if (G.tw) playTwisted(G.tw, urlOf(G.pv), player, (tk => () => tk === G.token)(G.token)); else resumeMusic();
  loop(G.token);
}
// Petite playlist : on la rejoue dans un autre ordre
function runMore() {
  if (G.i >= G.songs.length) { const seen = new Set(G.results.slice(-12).map(r => r.song.id)); G.songs.push(...shuffle(poolFor(G.cfg.cat)).filter(q => !seen.has(q.id))); }
  startRound();
}

async function resolveRound(i) {
  if (G.cfg.mode === 'lyrics') return resolveLyrics(i);
  for (let attempt = 0; attempt < 3; attempt++) {
    const song = G.songs[i], pv = await fetchPreview(song);
    if (pv) return { song, pv };
    if (!G.spares.length) break;
    G.songs[i] = G.spares.shift();
  }
  return { song: G.songs[i], pv: null };
}
/* Paroles : il faut l'extrait ET des paroles. On cherche pour quatre chansons à la fois, la première prête est jouée.
   Serveur de paroles lent ou en panne : au bout de 6 secondes, on joue quand même la chanson et on demande son titre (et on n'attend plus pendant une minute). */
let lyricsOff = 0;
async function resolveLyrics(i) {
  const want = G.songs[i], bank = [want, ...G.spares], end = performance.now() + (performance.now() < lyricsOff ? 900 : 6000), no = new Set(), tk = G.cfg;
  const ready = async s => { const [pv, ly] = await Promise.all([fetchPreview(s), fetchLyrics(s)]); if (pv && ly) return { song: s, pv, ly }; no.add(s); throw 0; };
  for (let k = 0; k < bank.length && k < 24 && performance.now() < end; k += 4) {
    const hit = await Promise.race([Promise.any(bank.slice(k, k + 4).map(ready)).catch(() => null), nap(end - performance.now())]);
    if (tk !== G.cfg) break;   // on a changé de partie entre-temps
    if (hit) { lyricsOff = 0; if (hit.song !== want) { G.songs[i] = hit.song; G.spares = G.spares.filter(s => s !== hit.song && !no.has(s)); } return hit; }
  }
  lyricsOff = performance.now() + 60000;
  return { song: want, pv: await fetchPreview(want), ly: null };
}
// Pendant qu'on joue cette chanson, la suivante se prépare (et ses paroles avec)
function prepareNext() {
  const i = G.i + 1; if (i >= G.songs.length) return;
  if (G.cfg.mode !== 'lyrics') return preload(G.songs[i]);
  if (G.next?.cfg === G.cfg && G.next.i === i) return;
  const p = resolveRound(i); G.next = { cfg: G.cfg, i, p }; p.then(r => preload(r.song), () => {});
}

/* ================= C'ÉTAIT QUAND ? =================
   L'autoradio, avec des années à la place des fréquences : on touche une décennie, on ajuste en faisant
   glisser le cadran (ou avec − et +), puis « Valider ». Plus on est près, plus on gagne. */
const YEAR_NEAR = 5, YEAR_PTS = [1000, 860, 740, 620, 500, 400];   // écart en années → points
// Remix, reprise en concert, version réenregistrée… : l'année prête à discussion, jamais dans ce jeu
const YEAR_FOGGY = new Set(['s109', 's195', 's245', 's390', 's456', 's587', 's647', 's749', 's995']);
const yearOk = s => !YEAR_FOGGY.has(s.id) && !s.flou;
const YR = { min: 1945, max: Math.max(2026, new Date().getFullYear()), v: 1990, w: 15, touched: false, raf: 0, hold: 0 };
function yearBuild() {
  if ($('#yr-dec').children.length) return;
  $('#yr-dec').innerHTML = [1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020].map(d => `<button type="button" data-d="${d}" aria-label="Années ${d}">${d < 2000 ? `${d % 100}` : d}</button>`).join('');
  $('#yr-tape').style.setProperty('--w', `${YR.w}px`); $('#yr-tape').style.width = `${(YR.max - YR.min + 1) * YR.w}px`;
  $('#yr-tape').innerHTML = Array.from({ length: YR.max - YR.min + 1 }, (_, k) => { const y = YR.min + k; return `<i style="left:${k * YR.w}px" class="${y % 10 === 0 ? 'is-10' : y % 5 === 0 ? 'is-5' : ''}">${y % 5 === 0 ? `<b>${y}</b>` : ''}</i>`; }).join('') + '<u id="yr-me" hidden>Toi</u>';
  $('#yr-dial').setAttribute('aria-valuemax', YR.max);
}
function yearShow(v) {   // v peut être entre deux années pendant le glissement
  YR.v = Math.max(YR.min, Math.min(YR.max, v)); const y = Math.round(YR.v), n = $('#yr-num');
  $('#yr-tape').style.transform = `translate3d(${(-(YR.v - YR.min) * YR.w).toFixed(2)}px, 0, 0)`;
  if (+n.dataset.y === y) return;
  if (n.dataset.y && G.phase === 'playing') { buzz(3); if (Math.floor(y / 10) !== Math.floor(+n.dataset.y / 10)) sfx.zip((y - YR.min) / (YR.max - YR.min)); }
  n.dataset.y = n.textContent = y; $('#yr-dial').setAttribute('aria-valuenow', y);
  $$('#yr-dec button').forEach(b => b.classList.toggle('is-on', Math.floor(y / 10) * 10 === +b.dataset.d));
}
function yearGlide(to, ms = 380) {
  cancelAnimationFrame(YR.raf); const from = YR.v, t0 = performance.now(); to = Math.max(YR.min, Math.min(YR.max, Math.round(to)));
  if (REDUCED || !ms) return yearShow(to);
  const step = t => { const k = Math.min(1, (t - t0) / ms); yearShow(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) YR.raf = requestAnimationFrame(step); };
  YR.raf = requestAnimationFrame(step);
}
function yearReset() {
  yearBuild(); cancelAnimationFrame(YR.raf); YR.touched = false;
  $('#year-box').hidden = false; $('#year-box').classList.remove('is-done', 'is-good'); $('#yr-me').hidden = true; $('#yr-num').dataset.y = '';
  yearShow(1990); yearLock(true);
}
function yearLock(on) { $$('#year-box button').forEach(b => { b.disabled = on; }); $('#year-box').classList.toggle('is-locked', on); }
const yearMove = to => { if (G.phase !== 'playing' || G.cfg.mode !== 'year') return; YR.touched = true; yearGlide(to); };
function yearSubmit() {
  if (G.phase !== 'playing') return;
  cancelAnimationFrame(YR.raf); yearShow(Math.round(YR.v));
  G.guess = Math.round(YR.v); G.gap = Math.abs(G.guess - G.song.year);
  finishRound(G.gap <= YEAR_NEAR, G.gap <= YEAR_NEAR ? 'right' : 'wrong', $('#yr-num'));
}
// La précision compte pour les trois quarts, la rapidité pour le reste ; pile poil : moitié en plus
function yearPoints() {
  const left = Math.max(0, G.dur - (clock() - G.t0) / 1000) / G.dur;
  return Math.round((YEAR_PTS[G.gap] || 0) * (.75 + .25 * left) * (G.gap === 0 ? 1.5 : 1) * (G.hint ? .7 : 1) / 10) * 10;
}
// Le cadran file jusqu'à la bonne année ; un repère reste là où on avait visé
function yearReveal(year) {
  yearLock(true); const me = $('#yr-me'); $('#year-box').classList.add('is-done'); $('#year-box').classList.toggle('is-good', G.gap != null && G.gap <= YEAR_NEAR);
  me.hidden = !G.guess || G.guess === year; if (G.guess) me.style.left = `${(G.guess - YR.min) * YR.w}px`;
  setTimeout(() => { if (G.phase === 'reveal') yearGlide(year, 900); }, 250);
}

/* ----- N'oubliez pas les paroles : paroles récupérées à la volée (LRCLIB), un mot à retrouver ----- */
const lyricsCache = new Map();
const STOP = new Set('avec dans pour mais plus tout tous toute comme quand nous vous elle elles ils leur leurs mon mes ton tes son ses notre votre cette cela ceux celle encore jamais toujours rien bien trop tres sans sous vers chez the and you your that this with what when where have just like dont cant will from they them there been were into baby yeah ohoh oooh nana lala'.split(' '));
const FALLBACK_WORDS = ['amour', 'toujours', 'coeur', 'nuit', 'soleil', 'danse', 'monde', 'rêve', 'temps', 'ciel', 'love', 'night', 'heart', 'dance', 'world', 'dream'];
const wordsOf = line => line.match(/[\p{L}][\p{L}'’-]*/gu) || [];
function buildLyricQuestion(text, song) {
  const lines = text.split(/\n/).map(l => l.trim()).filter(l => l && !/^\[|^\(/.test(l));
  const titleN = cleanTitle(song.title);
  const ok = w => { const n = normalize(w); return n.length >= 4 && !STOP.has(n) && !titleN.includes(n); };
  const pool = [...new Set(lines.flatMap(wordsOf).filter(ok).map(w => w.toLowerCase()))];
  const cands = lines.filter(l => { const w = wordsOf(l); return w.length >= 5 && w.length <= 14 && w.some(ok) && !(titleN.length > 3 && normalize(l).includes(titleN)); });
  if (!cands.length || pool.length < 4) return null;
  const line = pickOne(cands), targets = wordsOf(line).filter(ok), word = pickOne(targets);
  const near = shuffle(pool.filter(w => normalize(w) !== normalize(word) && Math.abs(w.length - word.length) <= 3 && !normalize(line).split(' ').includes(normalize(w))));
  const others = [...near, ...shuffle(FALLBACK_WORDS.filter(w => normalize(w) !== normalize(word)))].slice(0, 3);
  const at = line.indexOf(word);
  return { before: line.slice(0, at), word, after: line.slice(at + word.length), options: shuffle([word, ...others]) };
}
function fetchLyrics(song) {
  if (lyricsCache.has(song.id)) return lyricsCache.get(song.id);
  const enc = encodeURIComponent, main = artistParts(song.artist)[0] || song.artist;
  let down = false;
  const get = async url => { const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 5000); try { const r = await fetch(url, { signal: ctrl.signal }); if (r.ok) return await r.json(); if (r.status !== 404) down = true; } catch (e) { down = true; } finally { clearTimeout(t); } return null; };
  const p = (async () => {
    let d = await get(`https://lrclib.net/api/get?artist_name=${enc(song.artist)}&track_name=${enc(song.title)}`);
    if (!d?.plainLyrics && !down) {
      const list = await get(`https://lrclib.net/api/search?track_name=${enc(song.title)}&artist_name=${enc(main)}`);
      // Même exigence que pour les extraits : bon titre ET bon artiste
      d = (list || []).find(x => x.plainLyrics && !x.instrumental && sameArtist(x.artistName || '', song) && similarity(cleanTitle(x.trackName || ''), cleanTitle(song.title)) >= .85);
    }
    const q = d?.plainLyrics ? buildLyricQuestion(d.plainLyrics, song) : null;
    if (!q && down) setTimeout(() => lyricsCache.delete(song.id), 20000);   // panne passagère : on redemandera plus tard
    return q;
  })();
  lyricsCache.set(song.id, p);
  return p;
}
function renderLyric(q, reveal) {
  const box = $('#lyric');
  box.hidden = false;
  box.innerHTML = `<span class="ly-song">${ico('g-note')}${esc(G.song.title)} · ${esc(G.song.artist)}</span>
    <p class="ly-line">« ${esc(q.before)}<b class="ly-gap${reveal ? ' is-shown' : ''}">${reveal ? esc(q.word) : '&nbsp;'}</b>${esc(q.after)} »</p>`;
}

function distractors(song, n = 3, srcIn) {
  if (!srcIn && G.cfg?.endless) return runChoices(song, runLv(), n);
  const ok = sameKind(song), src = (srcIn || (song.q || G.cfg.daily ? SONGS : poolFor(G.cfg.cat))).filter(ok);
  const seen = new Set([cleanTitle(song.title)]);
  const same = shuffle(src.filter(s => s.genre === song.genre && s.id !== song.id));
  if (song.rayon) {   // une pub : deux marques du même rayon, puis une venue d'ailleurs
    const near = same.filter(s => s.rayon === song.rayon && cleanTitle(s.title) !== cleanTitle(song.title)), two = near.filter((s, k) => near.findIndex(q => q.title === s.title) === k).slice(0, 2);
    same.sort((a, b) => two.includes(b) - two.includes(a) || (a.rayon === song.rayon) - (b.rayon === song.rayon));
  }
  const other = shuffle(src.filter(s => s.genre !== song.genre && s.id !== song.id));
  const out = [];
  for (const s of [...same, ...other, ...shuffle(SONGS.filter(ok))]) {
    const k = cleanTitle(s.title);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(s);
    if (out.length === n) break;
  }
  return out;
}

// Sans extrait à écouter : l'année et le genre, ou le titre du morceau pour une pub
const cluesOf = s => s.genre === 'Pub' ? `<span class="clue">${esc(byOf(s))}</span>` : `<span class="clue">Année <b>${s.year}</b></span><span class="clue">${esc(s.genre)}</span>`;

// « retry » : l'extrait n'a pas joué, on relance la manche avec une autre chanson
async function startRound(retry = 0) {
  const token = ++G.token, still = () => token === G.token;
  G.phase = 'loading'; G.stall = 0; G.mute = false; placeToast();
  if (G.cfg.multi) { mpReport(false); mpSound(); }
  G.hint = 0;
  G.tries = G.cfg.daily ? store.daily?.tries || 0 : 0;
  stopMusic();
  $('#combo').classList.remove('is-on');
  const disc = $('#disc');
  disc.classList.remove('is-revealed', 'is-spinning');
  $('#tonearm').classList.remove('is-on');
  const img = $('#disc-art');
  img.classList.remove('has-src');
  img.removeAttribute('src');
  $('#reveal').hidden = true;
  $('#screen-game').classList.remove('is-reveal');
  $('#clues').hidden = true;
  $('#rapid').hidden = true;
  $('#btn-next').hidden = true;
  tripAt(G.cfg.endless ? (G.i % STATION) / STATION : G.i / G.songs.length);
  roadRound(G.i);
  const tw = G.tw = G.plan[G.i] || null;
  G.lastX2 = !!(G.cfg.multi && G.cfg.folie !== false && G.i > 0 && G.i === G.songs.length - 1);   // à plusieurs, la dernière chanson compte double
  const wild = G.cfg.endless && runLv() >= 4;   // Tempête et Enfer : plus le temps de lancer la roue, l'effet tombe d'un coup
  if (G.cfg.endless) { G.dur = runOf(runLv()).dur; G.gain = 0; }
  paintFever();
  const roulette = tw && !wild && !retry ? twistShow($('#tw'), tw, still) : null;
  if (tw && retry) twistScene(tw);
  if (G.i === G.hikeAt && !G.hiker) hikerCome();
  const radio = roulette || G.hiker ? null : roadRadio();   // il change de station pendant que la chanson se prépare
  $('#game-title').textContent = G.cfg.daily ? 'Chanson mystère du jour' : G.cfg.mode === 'type' ? 'Trouve le titre et l’artiste' : G.cfg.mode === 'stems' ? 'Maintiens le disque pour écouter' : G.cfg.mode === 'lyrics' ? 'Trouve le mot qui manque' : G.cfg.mode === 'year' ? 'En quelle année\u00A0?' : 'Quelle est cette chanson ?';
  G.holding = false;
  if (!G.cfg.daily) say(G.hiker ? 'Trouve, et il monte !' : G.lastX2 ? 'La dernière compte double !' : isLast() && G.i > 0 && !G.cfg.endless ? HOST_LINES.last() : HOST_LINES.start(G.i + 1));
  else say('3 essais, pas un de plus !');
  $('#game-round').textContent = G.cfg.daily ? 'Défi du jour' : `Manche ${G.i + 1}/${G.songs.length}`;
  if (G.cfg.endless) {
    runLevelShow(); $('#btn-stop').hidden = false;
    if (!G.i && (store.stats.runs || 0) < 3) say('Dis STOP quand tu veux !', 'happy', 3600);
    if (tw && wild) { twistScene(tw); if (G.i % STATION) popCombo(`${TWISTS[tw].name}<small>${TWISTS[tw].txt}</small>`, true); }
  }
  $('#stage-status').textContent = G.i === 0 ? 'On démarre…' : 'La radio cherche…';
  setTimer(1, G.dur);
  $('#choices').innerHTML = /^(choice|stems)$/.test(G.cfg.mode || 'choice') && !G.cfg.daily ? '<span class="choice is-ghost" aria-hidden="true"><i></i><i></i></span>'.repeat(4) : '';
  $('#type-box').hidden = true;
  const hintBtn = $('#btn-hint');
  hintBtn.hidden = !!G.cfg.daily || G.cfg.mode === 'stems';
  hintBtn.disabled = true;
  renderJokers();
  $('#hint-label').innerHTML = `${G.cfg.mode === 'type' ? 'Indice' : G.cfg.mode === 'year' ? 'Titre' : '50/50'}${G.cfg.endless ? '' : ' <small>−30\u00A0%</small>'}`;

  $('#lyric').hidden = true;
  $('#year-box').hidden = true; G.guess = G.gap = null;
  const slow = setTimeout(() => { if (still() && G.phase === 'loading') $('#stage-status').textContent = 'La musique charge…'; }, 2500);
  let { song, pv, ly } = await (!retry && G.next?.cfg === G.cfg && G.next.i === G.i ? G.next.p : resolveRound(G.i)); clearTimeout(slow); if (!still()) return;
  const rapid = G.cfg.mode === 'stems';
  if (pv && !pv.local && !tw && !rapid) { player.src = pv.url; player.load(); }   // le début se charge pendant que le conducteur règle la radio
  if (roulette) await roulette;   // la roue va au bout avant que la musique parte
  if (still()) await (radio || roadRadio());
  if (still() && !G.cfg.multi) await seen();   // on est ailleurs : la manche attend
  if (!still()) return;
  settleAhead(song);
  G.song = song;
  G.pv = pv;
  const art = pv?.art || knownArt(song.id);
  if (art) { img.onload = () => img.classList.add('has-src'); img.src = art; }
  $('#disc-label').style.background = song.color || 'var(--orange)';
  $('#btn-replay-audio').hidden = G.cfg.mode === 'stems' || tw === 'eclair';

  const th = themeOf(song), titled = /type|year|lyrics/.test(G.cfg.mode);   // là, la question est déjà écrite en haut
  $('#host-bubble').classList.toggle('is-ask', !!th && !titled);
  if (th) { const ask = G.cfg.mode === 'year' ? th.when : th.ask; if (!titled) host.say(ask, th.ic); $('#game-title').textContent = ask; }
  G.typePart = null; G.ly = null;
  if (G.cfg.mode === 'lyrics' && !ly) $('#game-title').textContent = 'Quelle est cette chanson ?';
  if (G.cfg.mode === 'type') {
    $('#type-box').hidden = false;
    $('#type-input').value = '';
    $('#type-input').classList.remove('is-wrong');
    $('#type-artist').value = '';
    $('#type-artist').classList.remove('is-wrong');
    $('#type-artist').hidden = $('#type-scale').hidden = !!G.cfg.daily;
    $('#type-input').placeholder = G.cfg.daily ? 'Écris le titre…' : th ? th.ph : 'Titre…'; $('#type-artist').placeholder = th ? 'Musicien…' : 'Artiste…'; $('#type-scale').innerHTML = `${motOf(song)[0]} <b>ou</b> ${th ? 'musicien' : 'artiste'}\u00A0: des points · Les <b>deux</b>\u00A0: bonus`;
    $('#suggest').innerHTML = '';
    $('#attempts').hidden = !G.cfg.daily;
    renderAttempts();
  } else if (G.cfg.mode === 'year') {
    yearReset();
  } else if (G.cfg.mode === 'lyrics' && ly) {
    G.ly = ly;
    renderLyric(ly, false);
    $('#choices').innerHTML = ly.options.map((w, k) => `
      <button class="choice choice-word" type="button" data-id="${normalize(w) === normalize(ly.word) ? song.id : `w${k}`}" disabled>
        <span class="choice-key" aria-hidden="true">${k + 1}</span>
        <span class="choice-txt"><span class="choice-title">${esc(w)}</span></span>
      </button>`).join('');
  } else {
    const opts = G.cfg.fixedOptions?.[G.i] ? G.cfg.fixedOptions[G.i].map(id => SONG.get(id)).filter(Boolean) : shuffle([song, ...distractors(song)]);
    $('#choices').innerHTML = opts.map((s, k) => `
      <button class="choice" type="button" data-id="${s.id}" disabled>
        <span class="choice-key" aria-hidden="true">${k + 1}</span>
        <span class="choice-txt"><span class="choice-title">${esc(s.title)}</span>${s.q ? '' : `<span class="choice-artist">${esc(s.artist)}</span>`}</span>
      </button>`).join('');
  }

  $('#tonearm').classList.add('is-on');
  sfx.needle();
  if (rapid) { await startRapidRound(token, song, pv, retry); return; }
  const wait = setTimeout(() => { if (still() && G.phase === 'loading') $('#stage-status').textContent = 'La musique charge…'; }, 2500);
  let res = pv ? await playSong(player, song, pv, tw, still) : 'ko', cut = 0;
  while (res !== 'ok' && !player.muted && still()) {   // muet : c'est la télé qui joue
    if (res === 'stop' && !cut++) { await seen(); if (still()) res = await playSong(player, song, pv, G.tw, still); continue; }
    if (res === 'tap') { await tapPlay('tap', still); if (!still()) break; res = await playSong(player, song, pv, G.tw, still); if (res === 'tap') res = 'slow'; continue; }
    if (G.cfg.multi) break;   // les autres attendent : on joue avec les indices
    if (res === 'ko' && retry < 2 && G.spares.length && navigator.onLine !== false) { clearTimeout(wait); G.songs[G.i] = G.spares.shift(); return startRound(retry + 1); }   // extrait introuvable : une autre chanson
    await tapPlay('net', still); if (!still()) break;
    pv = G.pv = pv || await freshPreview(song).catch(() => null); res = pv && still() ? await playSong(player, song, pv, G.tw, still) : 'ko'; retry = 9;
  }
  clearTimeout(wait);
  if (!still()) return;
  G.mute = res !== 'ok' && !player.muted;
  if (G.mute) {
    // À plusieurs et sans musique : on joue avec des indices et un beat au bon tempo.
    hush(player); startBeat(song.bpm);
    $('#clues').hidden = false;
    $('#clues').innerHTML = G.cfg.mode === 'year' ? `<span class="clue"><b>${esc(song.title)}</b> · ${esc(song.artist)}</span>` : cluesOf(song);
    $('#stage-status').textContent = 'Pas d’extrait : aide-toi des indices';
  } else {
    $('#stage-status').textContent = '';
    setTimeout(() => { if (still()) prepareNext(); }, 900);
  }

  G.phase = 'playing';
  G.t0 = performance.now();
  G.lastSec = null;
  $('#stage').style.setProperty('--beat', `${beatOf(song.bpm).toFixed(3)}s`);
  disc.classList.add('is-spinning');
  $$('.choice').forEach(b => { b.disabled = false; }); yearLock(false);
  hintBtn.disabled = false;
  renderJokers();
  if (G.cfg.mode === 'type' && matchMedia('(pointer: fine)').matches) $('#type-input').focus();
  loop(token);
}

// Anneau du minuteur : bleu, puis orange sous 10 s, rouge sous 5 s
function setTimer(frac, secs) {
  const low = secs <= 5 && secs > 0, mid = secs <= 10 && !low && secs > 0;
  const ring = $('#ring-fg');
  ring.style.strokeDashoffset = String(100 * (1 - Math.max(0, Math.min(1, frac))));
  ring.classList.toggle('is-low', low);
  ring.classList.toggle('is-mid', mid);
  const num = $('#timer-num');
  num.textContent = Math.max(0, Math.ceil(secs));
  num.classList.toggle('is-low', low);
  num.classList.toggle('is-mid', mid);
}

function loop(token) {
  if (token !== G.token || G.phase !== 'playing') return;
  if (G.stall && performance.now() - G.stall > 6000) rescue();
  const left = G.dur - (clock() - G.t0) / 1000;
  setTimer(left / G.dur, left);
  const sec = Math.ceil(left);
  if (sec !== G.lastSec) {
    G.lastSec = sec;
    if (sec === 5) { if (!themeOf(G.song)) say(HOST_LINES.hurry(), 'wow', 1500); $('#stage').classList.add('is-hurry'); }
    if (sec <= 5 && sec > 0) {
      sfx.tick(sec === 1);
      const n = $('#timer-num');
      n.classList.remove('is-low'); void n.offsetWidth; n.classList.add('is-low');
    }
  }
  if (left <= 0) return G.cfg.mode === 'year' && YR.touched ? yearSubmit() : finishRound(false, 'timeout');   // une année choisie compte, même sans avoir validé
  requestAnimationFrame(() => loop(token));
}

function points() {
  if (G.cfg.mode === 'stems') return rapidPoints();
  if (G.cfg.mode === 'year') return yearPoints();
  const left = Math.max(0, G.dur - (clock() - G.t0) / 1000);
  const base = 100 + 900 * (left / G.dur);
  const hintMult = G.hint ? .7 : 1;
  // Saisie : titre seul ×1, artiste seul ×0,6, les deux ×1,5
  const partMult = G.typePart === 'both' ? 1.5 : G.typePart === 'artist' ? .6 : 1;
  return Math.round(base * hintMult * partMult / 10) * 10;
}

function finishRound(ok, reason, sourceEl) {
  if (G.phase !== 'playing') return;
  G.phase = 'reveal';
  const rapid = G.cfg.mode === 'stems';
  if (rapid) holdEnd();
  const song = G.song, elapsed = rapid ? G.heard : (clock() - G.t0) / 1000;
  let pts = 0;
  if (ok) {
    G.combo++;
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    const m = multOf(); pts = points() * m;
    G.score += pts;
    if (G.cfg.endless) potFill(Math.max(1, Math.round(runOf(runLv()).gain * m * (G.hint ? .7 : 1))));
    sfx.right(G.combo);
    buzz(35);
    flyPoints(`+${fmt(pts)}${m > 1 ? ` ×${m}` : ''}`, sourceEl || $('#disc'));
    winFx(sourceEl || $('#disc'));
    if (G.hiker && !REDUCED) { const tk = G.token; ROAD.live?.on && ROAD.live.mood('grin', 2.2); setTimeout(() => { if (tk === G.token) roadWin(); }, 860); } else roadWin();
    store.stats.bestCombo = Math.max(store.stats.bestCombo, G.combo);
    if (elapsed < 3) store.stats.fast++;
    missionEvent('found');
    if (!G.cfg.daily) addPassPts(10);
    missionEvent('combo', G.combo);
    if (elapsed < 5) missionEvent('fast5');
    if (G.cfg.mode === 'type') missionEvent('typeFound');
    if (G.cfg.mode === 'year') { missionEvent('yearHit'); if (G.gap === 0) { store.stats.years = (store.stats.years || 0) + 1; setTimeout(() => { popCombo(`PILE POIL !<small>${song.year}, bravo !</small>`, true); confetti(50); }, G.combo === FEVER_AT ? 2100 : 260); } }
    if (G.tw) { store.stats.folie++; missionEvent('folie'); }
    if (G.cfg.endless) missionEvent('run', G.results.filter(r => r.ok).length + 1);
    if (!G.cfg.daily && !G.fever && G.combo >= FEVER_AT && !isLast()) setTimeout(feverOn, 420);
    else if (G.combo > FEVER_AT) popCombo(`${ico('flame')} COMBO ×${G.combo}`);
    paintFever();
    if (G.hiker) hikerHop();
    animateScore();
    if (!G.cfg.daily) {
      const won = addGauge(1);
      save();
      updateGameGauge();
      const gg = $('#game-gauge');
      gg.classList.remove('is-hit'); void gg.offsetWidth; gg.classList.add('is-hit');
      if (won) {
        G.boostersWon += won;
        setTimeout(() => { sfx.booster(); buzz([30, 50, 30]); toast('Booster gagné ! Ouvre-le à la fin de la partie'); }, 450);
      }
    }
  } else {
    if (G.fever) toast('La fièvre retombe…');
    G.combo = 0; G.fever = false; paintFever();
    if (G.hiker) hikerBye();
    if (G.cfg.endless) loseLife();
    reason === 'timeout' ? sfx.timeout() : sfx.wrong();
    roadFail();
    buzz([50, 40, 50]);
  }
  G.x2 = false;
  if (G.cfg.mode === 'lyrics' && G.ly) renderLyric(G.ly, true);
  if (G.cfg.mode === 'year') yearReveal(song.year);
  G.results.push({ song, ok, pts, time: elapsed, art: G.pv?.art || knownArt(song.id), guess: G.guess, gain: ok ? G.gain : 0 });
  if (G.tw && !rapid && !player.muted && G.pv) { const tk = G.token; fxStop(); setTimeout(() => { if (tk === G.token && G.phase === 'reveal') playUrl(player, urlOf(G.pv)); }, 260); }   // récompense : la vraie chanson, enfin
  $('#tw-tag').hidden = true;
  if (G.cfg.multi && MP.stolenBy && MP.stolenBy.round === G.i) {
    // Un voleur nous visait : s'il y a des points, ils partent chez lui
    const th = MP.stolenBy; MP.stolenBy = null;
    if (pts > 0) { G.score -= pts; animateScore(); setTimeout(() => toast(`${th.name} t’a volé ${fmt(pts)} pts !`), 900); }
    MP.tx?.send({ t: 'stolen', from: MP.me.id, to: th.from, amount: pts > 0 ? pts : 0, round: G.i, name: displayName() });
  }
  if (G.cfg.multi) mpReport(false);

  $('#disc').classList.remove('is-spinning');
  $('#disc').classList.add('is-revealed');
  $('#tonearm').classList.remove('is-on');
  stopBeat();
  $('#btn-hint').disabled = true;
  renderJokers();
  $$('.choice').forEach(b => {
    b.disabled = true;
    if (b.dataset.id === song.id) b.classList.add('is-right');
  });
  $('#type-input').blur();
  $('#suggest').innerHTML = '';
  if (!rapid) setTimer(ok ? (G.dur - elapsed) / G.dur : 0, ok ? G.dur - elapsed : 0);
  say(ok ? (G.combo === FEVER_AT - 1 && !G.cfg.daily ? 'Encore une et c’est la Fièvre !' : HOST_LINES.right(G.combo, elapsed < 3)) : reason === 'timeout' ? HOST_LINES.timeout(song) : HOST_LINES.wrong(song), ok ? (G.combo >= 3 ? 'wow' : 'happy') : 'sad', 2600);
  if (rapid) {
    renderStems();
    $('#rapid').hidden = true;
    // Récompense : on entend enfin le morceau complet
    if (G.cfg.multi && mpTvPlays()) hush(stemAudio);   // la télé s'en charge
    else if (G.rapidSrc === 'stems') { setStemLevel(4); stemAudio._hush = false; stemAudio.play().catch(() => {}); }
    else if (G.rapidSrc === 'plain') { player._hush = false; player.play().catch(() => {}); }
    $('#disc').classList.remove('is-spinning');
  }
  $('#timer-num').classList.remove('is-low');
  $('#ring-fg').classList.remove('is-low');

  // Feuille de verdict en bas de l'écran, verte ou rouge
  const v = $('#reveal-verdict');
  v.className = `reveal-verdict ${ok ? 'ok' : 'ko'}`;
  v.textContent = ok ? (G.combo > FEVER_AT ? `${G.combo} d’affilée !` : pickOne(['Excellent !', 'Bien joué !', 'Trop fort !', 'Parfait !']))
    : reason === 'timeout' ? 'Temps écoulé !' : 'Presque !';
  $('#reveal-title').textContent = ok ? song.title : `Réponse : ${song.title}`;
  const ad = adLine(song, G.cfg.mode !== 'year');
  $('#reveal-note').hidden = !ad; $('#reveal-note').textContent = ad;
  $('#reveal-artist').textContent = `${byOf(song)}${ad ? '' : dated(song)}${ok && pts ? `\u00A0· +${G.cfg.endless ? plural(G.gain, 'jeton', 'jetons') : `${fmt(pts)} pts`}` : ''}`;
  if (G.cfg.mode === 'year') {   // ici, c'est l'année qu'on cherchait
    v.textContent = G.gap == null ? 'Temps écoulé !' : G.gap === 0 ? 'Pile poil !' : ok ? `À ${plural(G.gap, 'an', 'ans')} près !` : `Raté de ${plural(G.gap, 'an', 'ans')}…`;
    $('#reveal-title').textContent = `C’était en ${song.year}${G.gap ? ` · tu as dit ${G.guess}` : ''}`;
    $('#reveal-artist').textContent = `${song.title} · ${byOf(song)}${ok && pts ? `\u00A0· +${fmt(pts)} pts` : ''}`;
  }
  $('#reveal').className = `feedback ${ok ? 'is-ok' : 'is-ko'}`;
  $('#reveal').hidden = false;
  $('#screen-game').classList.add('is-reveal'); placeToast();
  tripAt(G.cfg.endless ? (G.i % STATION + 1) / STATION : (G.i + 1) / G.songs.length);
  $('#clues').hidden = true;
  $('#stage-status').textContent = '';

  const last = isLast();
  const next = $('#btn-next');
  next.querySelector('span').textContent = last ? 'Voir les résultats' : 'Continuer';
  next.hidden = false;
  $('#btn-stop2').hidden = !G.cfg.endless || last || !G.pot;
  const bar = $('#next-progress');
  const wait = G.cfg.daily ? 4600 : 3600;
  bar.style.transition = 'none'; bar.style.width = '0';
  void bar.offsetWidth;
  bar.style.transition = `width ${wait}ms linear`; bar.style.width = '100%';
  const token = G.token;
  if (G.cfg.multi) {
    next.disabled = true; bar.style.transition = 'none'; bar.style.width = '0'; G.mpRevealAt = Date.now(); G.mpNextT = null; G.mpForce = false;
    // Filet de sécurité : 8 s après la fin du temps de la manche, on avance même si quelqu'un n'a pas répondu
    clearTimeout(G.mpForceT);
    const tk = G.token, left = Math.max(3000, (G.dur + 8) * 1000 - (performance.now() - (G.t0 || performance.now())));
    G.mpForceT = setTimeout(() => { if (tk === G.token && G.phase === 'reveal') { G.mpForce = true; mpMaybeNext(); } }, left);
    mpMaybeNext();
    return;
  }
  if (!NO_AUTO) G.autoNext = setTimeout(() => { if (token === G.token && G.phase === 'reveal') nextRound(); }, wait);
}

function animateScore() {
  const el = $('#game-score'), from = +el.dataset.v || 0, to = G.score, t0 = performance.now();
  el.dataset.v = to;
  const step = t => { const k = Math.min(1, (t - t0) / 500); el.textContent = fmt(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

function nextRound() {
  if (G.phase !== 'reveal') return;
  $('#mp-board-ov').hidden = true;
  if (G.cfg.multi && $('#btn-next').disabled) return;
  clearTimeout(G.autoNext);
  if (isLast()) { if (G.cfg.endless) G.out = 'panne'; return endGame(); }
  if (G.cfg.endless && (G.i + 1) % STATION === 0 && G.station !== G.i) return askStop('station');
  const there = G.cfg.multi ? Math.min(mpAhead(), G.songs.length - 1) : 0;
  while (++G.i < there) G.results.push({ song: G.songs[G.i], ok: false, pts: 0, time: 0, art: knownArt(G.songs[G.i].id), gain: 0 });
  runMore();
}
const isLast = () => G.cfg.endless ? G.lives <= 0 : G.i >= G.songs.length - 1;

/* ================= PRÉSENTATRICE ================= */
// Bandeau de messages de la partie (plus de présentateur à l'écran)
const host = {
  timer: null,
  say(text, ic) {
    const bubble = $('#host-bubble');
    if (!/^(g-film|g-pad|g-pow|g-mega)$/.test(ic || '')) { ic = ''; bubble.classList.remove('is-ask'); }
    $('#host-ico').innerHTML = ic ? ico(ic) : '';
    $('#host-text').textContent = String(text).replace(/ ([!?:;»])/g, '\u00A0$1');   // la ponctuation ne part jamais seule à la ligne
    bubble.classList.remove('is-pop'); void bubble.offsetWidth; bubble.classList.add('is-pop');
  },
};
const say = (...a) => host.say(...a);
const HOST_LINES = {
  start: n => n === 1 ? pickOne(['En route !', 'Monte le son !', 'C’est parti !']) : pickOne(['C’est quoi, ça ?', 'Je la connais…', 'Tends l’oreille !', 'Et celle-là ?', 'Chut, écoute !']),
  last: () => 'Dernière étape : la Lune !',
  hurry: () => pickOne(['Vite, vite !', 'Plus que 5 s !', 'Accélère !']),
  right: (combo, fast) => fast ? pickOne(['Instantané !', 'Quelle oreille !', 'Trop rapide !']) : pickOne(['Ouaiiis !', 'Bien joué !', 'Je le savais !', 'On roule !']),
  wrong: () => pickOne(['Aïe…', 'Oups !', 'La panne…', 'Mince !']),
  timeout: () => pickOne(['Trop tard…', 'Zut, le temps !']),
  hint: () => pickOne(['Un coup de pouce !', 'Je t’aide !']),
  end: ratio => ratio >= .8 ? 'Quelle partie, bravo !' : ratio >= .5 ? 'Belle partie !' : 'On remet ça ?',
};

/* ================= CRESCENDO : écoute au doigt, les instruments arrivent un par un ================= */
const RAPID_MAX = 12;            // secondes d'écoute avant que la jauge soit pleine
// On part de la rythmique, la voix arrive en dernier
const STEMS = [
  { id: 'drums', label: 'Batterie', icon: 'g-drum', cost: 0 },
  { id: 'bass', label: 'Basse', icon: 'g-bass', cost: 100 },
  { id: 'guitar', label: 'Guitare', icon: 'g-guitar', cost: 100 },
  { id: 'voice', label: 'Voix', icon: 'g-mic', cost: 200 },
  { id: 'full', label: 'Tout', icon: 'g-sliders', cost: 100 },
];
const stemAudio = new Audio();
stemAudio.crossOrigin = 'anonymous';
stemAudio.preload = 'auto'; stemAudio.loop = true;
let stemGraph = null;
// Séparation approximative d'un mix stéréo. La voix est toujours au centre : avant l'étape « Voix »,
// on ne fait entendre que les côtés (L − R, où la voix s'annule) et des graves très filtrés.
function buildStemGraph() {
  if (stemGraph || !actx) return stemGraph;
  try {
    const src = actx.createMediaElementSource(stemAudio);
    const split = actx.createChannelSplitter(2);
    src.connect(split);
    const mid = actx.createGain(), side = actx.createGain(), inv = actx.createGain();
    // côtés = (L − R) / 2 : l'inverseur vaut −1, le gain .5 s'applique ensuite aux deux canaux
    mid.gain.value = .5; side.gain.value = .5; inv.gain.value = -1;
    split.connect(mid, 0); split.connect(mid, 1);
    split.connect(side, 0); split.connect(inv, 1); inv.connect(side);
    const filt = (input, type, freq, q = .7, gain) => { const f = actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; if (gain != null) f.gain.value = gain; input.connect(f); return f; };
    const steep = (input, type, freq) => filt(filt(filt(input, type, freq), type, freq), type, freq);   // pente raide
    const outG = actx.createGain();
    outG.connect(actx.destination);
    const stemGain = node => { const g = actx.createGain(); g.gain.value = 0; node.connect(g); g.connect(outG); return g; };
    const kick = steep(mid, 'lowpass', 95);                       // grosse caisse, sous la voix
    const cymbals = steep(side, 'highpass', 5500);                 // cymbales / charley (côtés)
    const bass = steep(steep(mid, 'lowpass', 160), 'highpass', 40); // basse, sans les fréquences de la voix
    const guitar = steep(steep(side, 'highpass', 150), 'lowpass', 7000); // guitares, claviers (côtés)
    const voice = filt(steep(steep(mid, 'highpass', 220), 'lowpass', 4200), 'peaking', 1800, 1, 5);
    const full = actx.createGain(); src.connect(full);
    stemGraph = {
      voice: stemGain(voice), guitar: stemGain(guitar), drums: stemGain(cymbals), kick: stemGain(kick), bass: stemGain(bass), full: stemGain(full),
    };
  } catch (e) { stemGraph = null; }
  return stemGraph;
}
function setStemLevel(stage) {
  if (!stemGraph) return;
  const t = actx.currentTime, set = (g, v) => { g.gain.cancelScheduledValues(t); g.gain.linearRampToValueAtTime(v, t + .25); };
  const on = new Set(STEMS.slice(0, stage + 1).map(s => s.id)), fullOn = on.has('full');
  set(stemGraph.voice, !fullOn && on.has('voice') ? 1.3 : 0);
  set(stemGraph.guitar, !fullOn && on.has('guitar') ? 1.6 : 0);
  set(stemGraph.drums, !fullOn && on.has('drums') ? 1.8 : 0);
  set(stemGraph.kick, !fullOn && on.has('drums') ? 1.2 : 0);
  set(stemGraph.bass, !fullOn && on.has('bass') ? 1.3 : 0);
  set(stemGraph.full, fullOn ? 1 : 0);
}
// Charge l'extrait pour les stems. Prêt dès qu'un peu de son est là ; certains téléphones ne chargent que le début tant qu'on n'a pas
// appuyé (aucun « canplay ») : au bout de 2,5 secondes, savoir que la chanson existe suffit, le reste arrive pendant l'appui.
function loadStemAudio(url, ms = 10000) {
  return new Promise(resolve => {
    const t0 = performance.now();
    const finish = ok => { clearInterval(iv); stemAudio.removeEventListener('error', ko); resolve(ok); }, ko = () => finish(false);
    const iv = setInterval(() => { const t = performance.now() - t0, r = stemAudio.readyState; if (r >= 2 || (r && t > 2500)) finish(true); else if (t > ms) finish(false); }, 60);
    stemAudio.addEventListener('error', ko);
    stemAudio.src = url;
    stemAudio.load();
  });
}
async function startRapidRound(token, song, pv, retry) {
  const still = () => token === G.token;
  G.heard = 0; G.stem = 0; G.holding = false; G.maxed = false;
  G.rapidSrc = null;
  const wait = setTimeout(() => { if (still() && G.phase === 'loading') $('#stage-status').textContent = 'La musique charge…'; }, 2500);
  let ok = false;
  for (let n = 0; !ok; n++) {
    for (const u of new Set([pv?.local, pv?.url])) if (u && !ok) { ok = await loadStemAudio(u, u === pv.local ? 3000 : 10000); if (!still()) return; }
    if (ok) break;
    const neuf = await freshPreview(song).catch(() => null); if (!still()) return;
    if (neuf && neuf.url !== pv?.url) { pv = G.pv = neuf; ok = await loadStemAudio(neuf.url); if (!still()) return; }
    if (ok || G.cfg.multi) break;
    if (retry < 2 && G.spares.length && navigator.onLine !== false) { clearTimeout(wait); G.songs[G.i] = G.spares.shift(); return startRound(retry + 1); }
    await tapPlay('net', still); if (!still()) return;
  }
  clearTimeout(wait);
  if (ok) {
    if (await awake() && buildStemGraph()) { G.rapidSrc = 'stems'; setStemLevel(0); }
    else { G.rapidSrc = 'plain'; player.src = urlOf(pv); player.loop = true; }
    if (!still()) return;
    setTimeout(() => { if (still()) prepareNext(); }, 900);
  } else {
    G.rapidSrc = 'beat';
    $('#clues').hidden = false;
    $('#clues').innerHTML = cluesOf(song);
  }
  renderStems();
  $('#rapid').hidden = false;
  $('#hold-hint').textContent = 'Maintiens le disque pour écouter';
  $('#stage-status').textContent = `${fmt(rapidPoints())} pts en jeu`;
  G.phase = 'playing';
  G.t0 = performance.now();
  G.lastTick = G.t0;
  setTimer(1, RAPID_MAX);
  $$('.choice').forEach(b => { b.disabled = false; });
  rapidLoop(token);
}
function renderStems() {
  const avail = G.rapidSrc === 'stems';
  $('#stems').innerHTML = STEMS.map((s, i) => {
    const on = i <= G.stem, next = i === G.stem + 1;
    return `<button class="stem${on ? ' is-on' : ''}${next ? ' is-next' : ''}" type="button" data-stem="${i}" ${!next || !avail || G.phase === 'reveal' ? 'disabled' : ''}>
      ${ico(s.icon)}<b>${s.label}</b>${next ? `<small>−${s.cost}</small>` : ''}</button>`;
  }).join('');
  $('#stems').hidden = !avail;
}
function addStem() {
  if (G.phase !== 'playing' || G.stem >= STEMS.length - 1) return;
  G.stem++;
  setStemLevel(G.stem);
  const s = STEMS[G.stem];
  sfx.tap(); buzz(20);
  say(s.id === 'full' ? 'Et voilà le morceau complet !' : `Et voilà ${{ drums: 'la batterie', bass: 'la basse', guitar: 'la guitare', voice: 'la voix' }[s.id]} !`, 'wink');
  renderStems();
  $('#stage-status').textContent = `${fmt(rapidPoints())} pts en jeu`;
}
function rapidPoints() {
  const cost = STEMS.slice(1, G.stem + 1).reduce((a, s) => a + s.cost, 0);
  return Math.max(50, Math.round((1000 * (1 - G.heard / RAPID_MAX) - cost) / 10) * 10);
}
function holdStart() {
  if (G.phase !== 'playing' || G.cfg.mode !== 'stems' || G.holding || G.maxed) return;
  G.holding = true;
  G.lastTick = performance.now();
  $('#disc').classList.add('is-spinning');
  $('#hold').classList.add('is-held');
  $('#hold-hint').textContent = 'Écoute… relâche pour réfléchir';
  const el = G.rapidSrc === 'stems' ? stemAudio : G.rapidSrc === 'plain' ? player : null; wakeAudio();
  if (el) { el._hush = false; el.play()?.then(() => ALLOWED.add(el), e => { if (e.name === 'NotAllowedError') G.needTap = el; }); }
  else startBeat(G.song.bpm);
}
function holdEnd() {
  if (!G.holding) return;
  G.holding = false;
  $('#disc').classList.remove('is-spinning');
  $('#hold').classList.remove('is-held');
  if (G.phase === 'playing') $('#hold-hint').textContent = G.maxed ? 'Plus d’écoute : choisis ta réponse !' : 'Maintiens le disque pour écouter';
  hush(stemAudio); hush(player);
  stopBeat();
  // L'iPhone a refusé de jouer pendant l'appui : il accepte quand on relève le doigt, l'appui suivant marchera
  if (G.needTap) { const el = G.needTap; G.needTap = null; el.play()?.then(() => { ALLOWED.add(el); if (!G.holding) hush(el); toast('Réappuie sur le disque'); }, () => {}); }
}
function rapidLoop(token) {
  if (token !== G.token || G.phase !== 'playing') return;
  const now = performance.now();
  const src = G.rapidSrc === 'stems' ? stemAudio : G.rapidSrc === 'plain' ? player : null;
  if (G.holding && src && src.readyState < 3) $('#stage-status').textContent = 'La musique charge…';   // on ne compte que ce qu'on entend
  else if (G.holding) {
    G.heard = Math.min(RAPID_MAX, G.heard + (now - G.lastTick) / 1000);
    const left = RAPID_MAX - G.heard;
    setTimer(left / RAPID_MAX, left);
    $('#stage-status').textContent = `${fmt(rapidPoints())} pts en jeu`;
    const sec = Math.ceil(left);
    if (sec !== G.lastSec) { G.lastSec = sec; if (sec <= 3 && sec > 0) sfx.tick(sec === 1); }
    if (G.heard >= RAPID_MAX) {
      G.maxed = true;
      holdEnd();
      say('Plus d’écoute ! Fais ton choix…', 'wow');
    }
  }
  G.lastTick = now;
  requestAnimationFrame(() => rapidLoop(token));
}

/* ----- Réponses ----- */
function onChoice(btn) {
  if (G.phase !== 'playing' || btn.disabled) return;
  const ok = btn.dataset.id === G.song.id;
  if (!ok) btn.classList.add('is-wrong');
  finishRound(ok, 'wrong', btn);
}
function renderAttempts() {
  if (!G.cfg.daily) return;
  const max = G.cfg.attempts, left = max - G.tries;
  $('#attempts').innerHTML = `<span class="att-dots">${'<i class="is-on"></i>'.repeat(left)}${'<i></i>'.repeat(max - left)}</span>${plural(left, 'essai restant', 'essais restants')}`;
}
function submitText(text, pickedId) {
  if (G.phase !== 'playing') return;
  if (!text.trim() && !pickedId) return;
  const input = $('#type-input');
  if (!pickedId && cleanTitle(text).length < 2) { toast('Un peu court… tape le titre'); input.focus(); return; }
  const picked = pickedId && SONG.get(pickedId);
  const verdict = picked ? (picked.id === G.song.id || cleanTitle(picked.title) === cleanTitle(G.song.title) ? 'title' : null) : judge(text, G.song);
  if (verdict === 'title') return finishRound(true, 'right', input);
  if (verdict === 'artist' && !picked) {
    toast('Bon artiste ! Et le titre ?');
    input.select();
    return;
  }
  G.tries++;
  input.classList.remove('is-wrong'); void input.offsetWidth; input.classList.add('is-wrong');
  sfx.wrong();
  buzz(40);
  input.value = '';
  $('#suggest').innerHTML = '';
  if (G.cfg.daily) {
    if (store.daily) { store.daily.tries = G.tries; save(); }
    renderAttempts();
    if (G.tries >= G.cfg.attempts) return finishRound(false, 'wrong');
  }
}
// Artiste : nom complet ou l'un des artistes crédités (feat., &, x…)
function artistMatch(input, song) {
  const a = normalize(input).replace(/^the /, ''), full = normalize(song.artist).replace(/^the /, '');
  if (a.length < 2) return false;
  if (a === full || similarity(a, full) >= .85) return true;
  if (a.length >= 4 && full.includes(a) && a.length >= full.length * .5) return true;
  return full.split(/\s+(?:feat|ft|featuring|and|x|et|with|vs)\s+|\s*,\s*/).some(p => p.length >= 2 && (a === p.replace(/^the /, '') || similarity(a, p) >= .85));
}
function submitBoth() {
  if (G.phase !== 'playing') return;
  const ti = $('#type-input'), ai = $('#type-artist'), t = ti.value.trim(), a = ai.value.trim();
  if (!t && !a) return;
  const tv = t ? judge(t, G.song) : null;
  const titleOk = tv === 'title', artistOk = (a && artistMatch(a, G.song)) || (!a && tv === 'artist');
  if (titleOk || artistOk) {
    G.typePart = titleOk && artistOk ? 'both' : titleOk ? 'title' : 'artist';
    finishRound(true, 'right', titleOk ? ti : ai);
    const [mot, bon, pas] = motOf(G.song), qui = themeOf(G.song) ? 'musicien' : 'artiste', Le = qui === 'artiste' ? 'L’artiste' : 'Le musicien';
    if (G.typePart === 'both') toast(`${mot} + ${qui}\u00A0: bonus\u00A0!`);
    else if (G.typePart === 'title') toast(a ? `${bon}, mais pas le bon ${qui}` : `${bon}\u00A0! ${Le} en plus = bonus`);
    else toast(t ? `Bon ${qui}, mais pas ${pas}` : `Bon ${qui}\u00A0! ${mot === 'Marque' ? 'La marque' : `Le ${mot.toLowerCase()}`} rapporte plus`);
    return;
  }
  G.tries++;
  [[ti, t], [ai, a]].forEach(([el, v]) => { if (!v) return; el.classList.remove('is-wrong'); void el.offsetWidth; el.classList.add('is-wrong'); el.value = ''; });
  sfx.wrong(); buzz(40);
  $('#suggest').innerHTML = '';
  (t ? ti : ai).focus();
}
let typeField = 'title';
function renderSuggestions(q) {
  if (!G.cfg?.daily && typeField === 'artist') return renderArtistSuggestions(q);
  if (!G.cfg?.daily) return renderTitleSuggestions(q);
  const box = $('#suggest'), n = normalize(q);
  if (n.length < 2 || G.phase !== 'playing') { box.innerHTML = ''; return; }
  const scored = [];
  for (const s of SONGS) {
    const t = normalize(s.title), a = normalize(s.artist);
    const sc = t.startsWith(n) ? 3 : t.includes(` ${n}`) ? 2 : t.includes(n) ? 1 : a.startsWith(n) ? .5 : 0;
    if (sc) scored.push([sc - t.length / 1000, s]);
  }
  scored.sort((x, y) => y[0] - x[0]);
  const seen = new Set();
  const top = scored.map(x => x[1]).filter(s => { const k = `${cleanTitle(s.title)}|${s.artist}`; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3);
  box.innerHTML = top.map(s => `<button class="sug" type="button" role="option" data-id="${s.id}"><b>${esc(s.title)}</b><span>${esc(s.artist)}</span></button>`).join('');
}
// Suggestions séparées : titres seuls (sans l'artiste qui donnerait la réponse) ou artistes seuls
function renderTitleSuggestions(q) {
  const box = $('#suggest'), n = normalize(q);
  if (n.length < 2 || G.phase !== 'playing') { box.innerHTML = ''; return; }
  const seen = new Set(), out = [];
  for (const s of SONGS.filter(sameKind(G.song))) {
    const t = normalize(s.title), k = cleanTitle(s.title);
    const sc = t.startsWith(n) ? 3 : t.includes(` ${n}`) ? 2 : t.includes(n) ? 1 : 0;
    if (sc && !seen.has(k)) { seen.add(k); out.push([sc - t.length / 1000, s.title]); }
  }
  out.sort((x, y) => y[0] - x[0]);
  box.innerHTML = out.slice(0, 3).map(([, t]) => `<button class="sug" type="button" role="option" data-fill="title" data-v="${esc(t)}"><b>${esc(t)}</b></button>`).join('');
}
const ALL_ARTISTS = [...new Set(SONGS.map(s => s.artist))];
function renderArtistSuggestions(q) {
  const box = $('#suggest'), n = normalize(q);
  if (n.length < 2 || G.phase !== 'playing') { box.innerHTML = ''; return; }
  const out = [];
  for (const a of ALL_ARTISTS) { const k = normalize(a); const sc = k.startsWith(n) ? 3 : k.includes(` ${n}`) ? 2 : k.includes(n) ? 1 : 0; if (sc) out.push([sc - k.length / 1000, a]); }
  out.sort((x, y) => y[0] - x[0]);
  box.innerHTML = out.slice(0, 3).map(([, a]) => `<button class="sug sug-artist" type="button" role="option" data-fill="artist" data-v="${esc(a)}"><b>${esc(a)}</b></button>`).join('');
}
function useHint() {
  if (G.phase !== 'playing' || G.hint) return;
  G.hint = 1;
  G.hintUsed = true;
  say(HOST_LINES.hint(), 'wink');
  $('#btn-hint').disabled = true;
  sfx.tap();
  if (G.cfg.mode === 'year') {
    $('#clues').hidden = false;
    $('#clues').innerHTML = `<span class="clue"><b>${esc(G.song.title)}</b> · ${esc(G.song.artist)}</span>`;
  } else if (G.cfg.mode === 'type') {
    // Indice volontairement léger : la forme du titre et sa première lettre, rien sur l'artiste
    const words = G.song.title.replace(/\(.*?\)|\[.*?\]/g, '').trim().split(/\s+/);
    const shape = words.map((w, k) => (k === 0 ? w[0] : '·') + '·'.repeat(Math.max(0, Math.min(w.length - 1, 8)))).join(' ');
    $('#clues').hidden = false;
    $('#clues').innerHTML = `<span class="clue">${plural(words.length, 'mot', 'mots')}</span><span class="clue"><b>${esc(shape)}</b></span>`;
  } else {
    shuffle($$('.choice').filter(b => b.dataset.id !== G.song.id)).slice(0, 2).forEach(b => { b.disabled = true; b.classList.add('is-gone'); });
  }
}

/* ----- Jokers ----- */
function renderJokers() {
  const box = $('#jokers');
  box.hidden = !G.cfg || !!G.cfg.daily || G.cfg.noJokers;
  if (box.hidden) return;
  // Le voleur ne sert qu'en multijoueur : il faut quelqu'un à qui voler
  $('#jk-steal').hidden = !G.cfg.multi;
  for (const k of ['x2', 'steal']) {
    const b = $(`#jk-${k}`), n = store.jokers[k] || 0, used = !!G.jkUsed[k];
    $(`#jk-${k}-n`).textContent = used ? '✓' : n;
    b.classList.toggle('is-used', used);
    b.classList.toggle('is-empty', !n && !used);
    b.disabled = used || (!!n && (G.phase !== 'playing' || (k === 'x2' && G.x2)));
  }
}
function useJoker(k) {
  if (!G.cfg || G.cfg.daily || G.jkUsed[k] || !(store.jokers[k] > 0)) {
    if (!(store.jokers[k] > 0) && !G.jkUsed[k]) toast(`Plus de ${JOKERS[k].name} : il y en a à la boutique`);
    return;
  }
  if (k === 'x2') {
    if (G.phase !== 'playing') return;
    G.x2 = true; paintMult();
    say('Points doublés, vas-y !', 'wink', 2200);
  } else {
    // Voleur : on choisit un joueur ; s'il trouve, ses points de la manche sont pour nous
    if (!G.cfg.multi || G.phase !== 'playing') return;
    openStealPicker();
    return;
  }
  store.jokers[k]--;
  G.jkUsed[k] = true;
  save();
  sfx.booster(); buzz([20, 30, 20]);
  renderJokers();
}
function openStealPicker() {
  const others = mpPlayers().filter(p => p.id !== MP.me?.id);
  $('#steal-list').innerHTML = others.map(p => {
    const answered = (p.i || 0) > G.i;
    return `<button class="steal-p" type="button" data-id="${p.id}"${answered ? ' disabled' : ''}><span class="mpl-av">${headHTML(p)}</span><b>${esc(p.name)}</b><small>${answered ? 'a déjà répondu' : `${fmt(p.score || 0)} pts`}</small></button>`;
  }).join('') || '<p>Personne d’autre dans la partie.</p>';
  $('#steal-sheet').hidden = false;
}
function chooseSteal(id) {
  const p = MP.players.get(id);
  $('#steal-sheet').hidden = true;
  if (!p || G.phase !== 'playing' || G.jkUsed.steal || !(store.jokers.steal > 0)) return;
  MP.tx?.send({ t: 'steal', from: MP.me.id, to: id, round: G.i, fromName: displayName() });
  store.jokers.steal--;
  G.jkUsed.steal = true;
  save();
  sfx.booster(); buzz([20, 30, 20]);
  toast(`Voleur lancé sur ${p.name} : s’il trouve, ses points sont pour toi !`);
  renderJokers();
}
// Messages du voleur : on est visé, ou on récupère le butin
function mpOnSteal(m) {
  if (m.t === 'steal') {
    if (m.to === MP.me?.id) { MP.stolenBy = { from: m.from, name: m.fromName, round: m.round }; toast(`${m.fromName} te vise avec le Voleur : si tu trouves, il prend tes points !`); buzz([40, 30, 40]); }
    return;
  }
  // m.t === 'stolen' : la victime a répondu
  const thief = MP.players.get(m.to), victim = MP.players.get(m.from);
  if (m.to === MP.me?.id) {
    if (m.amount > 0) {
      G.score += m.amount;
      animateScore();
      flyPoints(`+${fmt(m.amount)}`, $('#game-score'));
      toast(`Bien joué : tu as volé ${fmt(m.amount)} pts à ${m.name} !`);
      sfx.booster();
      mpReport(G.phase === 'done');
    } else toast(`Raté : ${m.name} n’a pas trouvé, rien à voler`);
  } else if (m.amount > 0 && thief && victim) {
    thief.score = (thief.score || 0) + m.amount; victim.score = Math.max(0, (victim.score || 0) - m.amount);
    toast(`${thief.name} a volé ${fmt(m.amount)} pts à ${victim.name}`);
  }
  renderLive();
}
// Manches synchronisées : on passe à la musique suivante quand tout le monde a répondu
function mpMaybeNext() {
  if (!G.cfg?.multi || G.phase !== 'reveal' || !MP.code) return;
  const need = G.i + 1, list = mpPlayers();
  const done = list.filter(p => (p.id === MP.me.id ? G.results.length : (p.i || 0)) >= need).length;
  const next = $('#btn-next');
  // G.mpForce : un joueur ne répond plus (appli en arrière-plan…) → on n'attend pas indéfiniment
  const all = G.mpForce || done >= list.length;
  next.disabled = !all;
  next.querySelector('span').textContent = all ? (G.i >= G.songs.length - 1 ? 'Voir les résultats' : 'Musique suivante…') : `En attente des autres (${done}/${list.length})`;
  if (!all || G.mpNextT) return;
  const late = mpAhead() > G.i, showBoard = G.cfg.board && !late && !(G.i >= G.songs.length - 1);
  if (showBoard) setTimeout(() => { if (G.phase === 'reveal') mpShowBoard(); }, Math.max(0, 1800 - (Date.now() - (G.mpRevealAt || 0))));
  const token = G.token, since = Date.now() - (G.mpRevealAt || 0), wait = late ? 1200 : showBoard ? Math.max(8600, 9000 - since) : mpHasTv() ? 3200 : Math.max(1200, 2600 - since);   // avec une télé, le temps de lire la réponse
  const bar = $('#next-progress');
  bar.style.transition = 'none'; bar.style.width = '0'; void bar.offsetWidth;
  bar.style.transition = `width ${wait}ms linear`; bar.style.width = '100%';
  G.mpNextT = setTimeout(() => { G.mpNextT = null; if (token === G.token && G.phase === 'reveal') nextRound(); }, wait);
}

// Classement entre les manches, avec des piques (même texte chez tout le monde : tirage basé sur la manche)
function mpBanter(round, list, prev, tone = 'trash') {
  if (list.length < 2) return [];
  const pick = (arr, k) => arr[(round * 7 + k * 13) % arr.length];
  const ranked = list.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
  const gain = p => (p.score || 0) - (prev[p.id] ?? 0);
  const top = ranked[0], last = ranked[ranked.length - 1], out = [];
  // Ton choisi par l'hôte : gentil ou trash
  const T = tone === 'trash' ? (() => {
    const tops = ['{n} c’est le boss, inclinez-vous bande de nazes 👑', '{n} vous met tous à l’amende 😎', '{n} joue en mode triche ou quoi ?! 🤨', '{n} a avalé une radio 📻 respect', 'Patron incontesté : {n}. Les autres, rentrez chez vous 🏠', '{n} écrase tout le monde, c’est gênant 💅'];
    const lasts = ['AHAHAHA {n} le gros bolosse 🤡', '{n} t’es là pour la déco ou quoi ? 🪴', '{n}, même ta grand-mère ferait mieux 👵', '{n} le touriste du blind test 🧳', 'Quelqu’un peut réveiller {n} ? 😴💤', '{n} c’est un boulet de compétition 🥔', '{n} a les oreilles en option 🙉', 'Allô {n} ? Y’a quelqu’un ? 📞'];
    const zeros = ['Zéro pointé pour {n} AHAHAHA 🤣', '{n} a cliqué avec les coudes 🦵', '{n} confond musique et bruit de fond 🔇', '{n} rame sévère 🚣'];
    const climbs = ['{n} sort du trou, attention ça chauffe 🚀', '{n} se réveille enfin, il était temps ⏰', '{n} part en mode bulldozer 🚜', 'Méfiez-vous, {n} a mangé ses épinards 💪'];
    return { tops, lasts, zeros, climbs };
  })() : (() => {
    const tops = ['{n} c’est le boss 👑', '{n} est intouchable 😎', '{n} a mangé un dictionnaire de la musique 📚', 'Tout le monde s’incline devant {n} 🙇', '{n} règne sans partage 🏆'];
    const lasts = ['{n} est à la traîne 🐢', '{n} dort au fond de la classe 😴', '{n}, tu as oublié tes oreilles ? 🙉', 'On envoie des secours à {n} 🚑', '{n} va se refaire, courage 💪'];
    const zeros = ['{n} n’a rien trouvé cette fois 🤐', '{n} a appuyé au hasard ? 🎲', 'Manche blanche pour {n} 😬'];
    const climbs = ['{n} remonte comme une fusée 🚀', '{n} est en feu 🔥', 'Attention, {n} se réveille ⚡'];
    return { tops, lasts, zeros, climbs };
  })();
  const { tops, lasts, zeros, climbs } = T;
  if ((top.score || 0) > 0) out.push(pick(tops, 0).replace('{n}', top.name));
  const climber = list.filter(p => p.id !== top.id).sort((a, b) => gain(b) - gain(a))[0];
  if (climber && gain(climber) > 0 && gain(climber) >= gain(top)) out.push(pick(climbs, 1).replace('{n}', climber.name));
  if (last.id !== top.id) out.push((gain(last) <= 0 && round > 0 ? pick(lasts, 2) : gain(last) <= 0 ? pick(zeros, 2) : pick(lasts, 3)).replace('{n}', last.name));
  return out.slice(0, 2);
}
// Classement animé : on part de l'ordre et des scores d'avant, puis les joueurs glissent à leur
// nouvelle place pendant que les points défilent ; les piques arrivent ensuite, une par une.
function animateBoard(box, list, prev, opts = {}) {
  const before = list.slice().sort((a, b) => (prev[b.id] ?? 0) - (prev[a.id] ?? 0));
  const after = list.slice().sort((a, b) => (b.score || 0) - (a.score || 0));
  const rowH = opts.rowH || 60;
  box.style.height = `${list.length * rowH}px`; box.style.setProperty('--rh', `${rowH}px`);
  box.innerHTML = before.map((p, k) => {
    const g = (p.score || 0) - (prev[p.id] ?? 0);
    return `<div class="ab-row${p.id === opts.me ? ' is-me' : ''}" data-id="${p.id}" style="transform:translateY(${k * rowH}px)">
      <i class="ab-pos">${k + 1}</i><span class="ab-av">${headHTML(p)}</span><b>${esc(p.id === opts.me ? `${p.name} (toi)` : p.name)}</b>
      <span class="ab-gain${g > 0 ? '' : ' is-zero'}">+${fmt(g)}</span><span class="ab-score" data-from="${prev[p.id] ?? 0}" data-to="${p.score || 0}">${fmt(prev[p.id] ?? 0)}</span></div>`;
  }).join('');
  const t0 = setTimeout(() => {
    after.forEach((p, k) => {
      const el = box.querySelector(`[data-id="${p.id}"]`); if (!el) return;
      el.style.transform = `translateY(${k * rowH}px)`;
      el.querySelector('.ab-pos').textContent = k + 1;
      el.classList.toggle('is-first', k === 0);
      el.classList.add('is-go');
      const sc = el.querySelector('.ab-score'), from = +sc.dataset.from, to = +sc.dataset.to, st = performance.now();
      const step = t => { const q = Math.min(1, (t - st) / 1300); sc.textContent = fmt(from + (to - from) * (1 - (1 - q) ** 3)); if (q < 1) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    if (!MP.isTv) sfx.coin();
  }, opts.delay ?? 700);
  return t0;
}
function mpShowBoard() {
  const list = mpPlayers().map(p => p.id === MP.me.id ? Object.assign({}, p, mpSelf()) : p);
  const prev = MP.prevScores || {};
  $('#mpb-title').textContent = `Classement après la manche ${G.i + 1}`;
  animateBoard($('#mpb-list'), list, prev, { me: MP.me.id, rowH: 58 });
  const lines = mpBanter(G.i, list, prev, G.cfg.tone);
  $('#mpb-banter').innerHTML = lines.map((t, k) => `<p style="animation-delay:${2.1 + k * .9}s">${esc(t)}</p>`).join('');
  MP.prevScores = Object.fromEntries(list.map(p => [p.id, p.score || 0]));
  $('#mp-board-ov').hidden = false;
  sfx.pop();
  clearTimeout(MP.boardT);
  MP.boardT = setTimeout(() => { $('#mp-board-ov').hidden = true; }, 6900);
}

/* ----- Fin de partie ----- */
// Comme dans la vraie vie : disque de bronze, d'argent, d'or, de platine, de diamant (ou rayé…)
const AWARDS = [
  { id: 'raye', name: 'Disque rayé…', min: 0, run: 0 }, { id: 'bronze', name: 'Disque de bronze', min: .2, run: 4 }, { id: 'argent', name: 'Disque d’argent', min: .4, run: 8 },
  { id: 'or', name: 'Disque d’or !', min: .6, run: 15 }, { id: 'platine', name: 'Disque de platine !', min: .8, run: 25 }, { id: 'diamant', name: 'Disque de diamant !', min: 1, run: 40 },
];
const awardOf = (found, n, endless) => AWARDS.slice().reverse().find(a => endless ? found >= a.run : n && found / n >= a.min) || AWARDS[0];
const awardHTML = id => `<span class="aw aw-${id}"><i class="aw-rays"></i><span class="aw-disc"><i class="aw-lab">${ico('g-note')}</i></span></span>`;
const RIDE_WORDS = ['Super balade, merci !', 'On remet ça quand ?', 'Ton camping-car, quelle ambiance !', 'J’ai adoré le toit !'];
function endGame() {
  G.phase = 'done';
  G.token++;
  clearTimeout(G.autoNext);
  stopMusic();
  const found = G.results.filter(r => r.ok).length, n = G.results.length;
  let xp, coins;
  if (G.cfg.daily) {
    const won = found === 1;
    xp = won ? 150 : 20;
    coins = won ? 60 : 10;
    if (won) { store.boosters++; G.boostersWon++; store.stats.dailyWins++; missionEvent('dailyWin'); addPassPts(50); }
    store.daily = { date: dayKey(), won, tries: won ? G.tries + 1 : G.cfg.attempts, done: true, title: G.song.title, artist: G.song.artist };
  } else {
    // la fièvre et les manches folles gonflent les scores : les gains suivent, sans exploser
    xp = Math.round(Math.min(G.score, 30000) / 45) + found * 5;
    coins = Math.round(Math.min(G.score, 30000) / 180) + found * 5;
    if (n >= 5 && found === n && !G.cfg.endless) store.stats.perfect++;
    missionEvent('game');
    addPassPts(30);
    missionEvent('score', G.score);
    missionEvent('catGame', 1, G.cfg.cat);
    if (!G.hintUsed) missionEvent('noHint');
  }
  if (G.cfg.endless) { coins = G.out === 'panne' ? Math.floor(G.pot / 2) : G.pot; store.stats.runs = (store.stats.runs || 0) + 1; store.stats.pot = Math.max(store.stats.pot || 0, G.out === 'stop' ? coins : 0); }
  store.coins += coins;
  const run = !!G.cfg.endless, record = run ? found > (store.bestRun || 0) : !G.cfg.daily && G.score > store.best && G.score > 0;
  if (record) { if (run) store.bestRun = found; else store.best = G.score; }
  const award = G.cfg.daily ? null : awardOf(found, n, run); G.award = award;
  if (award) { store.awards = store.awards || {}; store.awards[award.id] = (store.awards[award.id] || 0) + 1; }
  if (!G.cfg.daily) store.games++;
  store.found += found;
  store.played += n;
  const levels = addXP(xp), lvlBoosters = addXP.boosters;
  G.boostersWon += lvlBoosters;
  const streakUp = recordPlay();
  store.stats.bestStreak = Math.max(store.stats.bestStreak, store.streak.count);
  save();
  const after = levelOf(store.xp);

  const ratio = n ? found / n : 0;
  const good = G.cfg.daily ? !!found : run ? found >= 8 || record : ratio >= .4, sk = mySkin();
  $('#res-award').innerHTML = award ? awardHTML(award.id) : ''; $('#res-scene').classList.toggle('no-award', !award);
  const { heure } = campFill($('#res-camp')); $('#res-scene').dataset.heure = heure;
  $('#stage').classList.remove('has-crew');
  { const v = $('#res-camp .cp-bus'); $('.crew', v)?.remove(); if (G.crew?.length) v.insertAdjacentHTML('beforeend', crewBox(G.crew)); }
  $('#res-pass').hidden = !G.rider;
  if (G.rider) { $('#rp-char').innerHTML = charHTML(G.rider, { head: true, mood: 'grin' }); $('#rp-name').textContent = G.rider.name; $('#rp-k').innerHTML = `${G.crew.length > 1 ? `${G.crew.length} passagers` : 'Ton passager'} · +${G.fares}&nbsp;<i class="coin"></i>`; $('#rp-say').textContent = `« ${pickOne(RIDE_WORDS)} »`; $('#rp-cta').innerHTML = isOwned('skin', G.rider.id) ? 'Voir' : skinPriceTag(G.rider); paintStage($('#res-pass'), G.rider); }
  $('#res-title').textContent = G.cfg.daily ? (found ? 'Défi réussi !' : 'Défi raté…') : award.name;
  $('#res-kicker').textContent = G.cfg.daily ? 'Défi du jour' : `${catById(G.cfg.cat).name} · ${run ? 'survie' : G.cfg.mode === 'lyrics' ? 'paroles' : modeShort(G.cfg.mode).toLowerCase()}`;
  $('#res-record').hidden = !record;
  $('#res-acc').textContent = `${Math.round(ratio * 100)} %`;
  $('#res-acc-label').textContent = ratio === 1 ? 'Parfait' : ratio >= .8 ? 'Génial' : ratio >= .5 ? 'Bien' : 'Précision';
  $('#res-line').textContent = G.cfg.daily
    ? (found ? `Trouvé en ${plural(G.tries + 1, 'essai', 'essais')} !` : 'Pas cette fois… reviens demain !')
    : run ? `${G.out === 'panne' ? 'En panne ! La moitié de la cagnotte est restée sur la route' : 'Cagnotte encaissée'} · ${plural(found, 'chanson', 'chansons')}${record ? '' : ` (record : ${store.bestRun})`}`
    : `${found}/${n} trouvée${found > 1 ? 's' : ''}${found === n && n > 0 ? ', sans faute !' : ''}`;
  $('#res-combo').textContent = `×${G.bestCombo}`;
  const okTimes = G.results.filter(r => r.ok).map(r => r.time), avg = okTimes.length ? okTimes.reduce((a, b) => a + b, 0) / okTimes.length : 0;
  $('#res-time').textContent = okTimes.length ? `${avg.toFixed(1).replace('.', ',')} s` : '–';
  $('#res-speed-label').textContent = !okTimes.length ? 'Rapidité' : avg < 3 ? 'Éclair' : avg < 6 ? 'Rapide' : 'Appliqué';
  $('#res-xp').textContent = `+${xp} XP`;
  $('#res-coins').textContent = `+${fmt(coins)}`;
  $('#res-level').textContent = after.lvl;
  $('#res-level-2').textContent = after.lvl;
  $('#res-level-fill').style.width = '0';
  $('#recap').innerHTML = G.results.map((r, i) => `
    <li class="${r.ok ? 'ok' : 'ko'}" style="animation-delay:${.15 + i * .05}s">
      <span class="recap-art">${coverHTML(r.song, r.art)}</span>
      <span class="recap-txt"><b>${esc(r.song.title)}</b><span>${esc(byOf(r.song))}${dated(r.song)}${r.guess ? ` (toi : ${r.guess})` : ''}</span></span>
      <span class="recap-pts">${r.ok ? (G.cfg.daily ? 'Trouvé' : r.gain ? `+${fmt(r.gain)} <i class="coin"></i>` : `+${fmt(r.pts)}`) : '—'}</span>
    </li>`).join('');
  $('#btn-replay').textContent = G.cfg.daily ? 'Accueil' : G.cfg.multi ? 'Salon' : 'Rejouer';
  $('#mp-rank').hidden = !G.cfg.multi;
  if (G.cfg.multi) { MP.inGame = false; mpReport(true); renderRank(); }
  renderResBooster();
  show('results');
  $('#screen-results').scrollTop = 0; window.scrollTo(0, 0);
  mountChar($('#res-char'), sk, { accs: myAccs(), heure, mood: good ? 'happy' : 'sad', pad: 1.1, padY: 1.34, up: .1, feet: .86, dance: good ? sk.dance || 'victory' : 'sad', beats: good ? 24 : 1e5, delay: 40 });

  $('#res-score-label').textContent = run ? 'Cagnotte' : 'Score'; $('#res-score-ico').setAttribute('href', run ? '#i-coin' : '#i-xp');
  if (run && coins) setTimeout(sfx.cash, 500);
  const el = $('#res-score');
  if (G.cfg.daily) el.textContent = found ? '+150' : '0';
  else {
    const target = run ? coins : G.score, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 900); el.textContent = fmt(target * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  setTimeout(() => { $('#res-level-fill').style.width = `${Math.round(after.pct * 100)}%`; }, 250);

  if (record || (G.cfg.daily && found) || (award && ['or', 'platine', 'diamant'].includes(award.id))) { setTimeout(() => { sfx.fanfare(); confetti(); }, 350); }
  if (levels) setTimeout(() => { toast(`Niveau ${after.lvl} atteint ! ${lvlBoosters ? `+${plural(lvlBoosters, 'booster', 'boosters')} et ` : ''}+${100 * levels} jetons`); confetti(40); }, 900);
  if (streakUp) setTimeout(showStreak, 1300);
  setTimeout(checkAchievements, 1500);
}
function renderResBooster() {
  const box = $('#res-booster'), won = G.boostersWon || 0, n = totalBoosters();
  box.classList.toggle('is-earned', won > 0);
  $('#rb-title').textContent = won ? `+${plural(won, 'booster', 'boosters')} !` : 'Jauge booster';
  $('#rb-fill').style.width = `${store.gauge / GAUGE_MAX * 100}%`;
  $('#rb-txt').textContent = `${store.gauge}/${GAUGE_MAX} bonnes réponses${n ? ` · ${plural(n, 'booster', 'boosters')} en stock` : ''}`;
  const btn = $('#rb-open');
  btn.hidden = n === 0;
  btn.textContent = n > 1 ? `Ouvrir (${n})` : 'Ouvrir';
}

function showStreak() {
  const n = store.streak.count;
  $('#streak-n').textContent = n;
  $('#streak-label').textContent = n > 1 ? 'jours de série !' : 'jour de série !';
  // Les 7 derniers jours : les jours joués de la série s'allument
  const days = [];
  for (let k = 6; k >= 0; k--) { const d = new Date(); d.setDate(d.getDate() - k); days.push({ k, d }); }
  $('#streak-week').innerHTML = days.map(({ k, d }) => `<span class="sw-day${k < n ? ' is-on' : ''}${k === 0 ? ' is-today' : ''}"><i>${k < n ? ico('g-check') : ''}</i>${'DLMMJVS'[d.getDay()]}</span>`).join('');
  $('#streak-msg').textContent = n > 1 ? 'Ta série continue. Reviens demain pour l’allonger !' : 'Série lancée ! Reviens demain pour la garder.';
  $('#streak-overlay').hidden = false;
  sfx.fanfare();
  buzz([30, 60, 30]);
  kbFocus($('#streak-ok'));
}

function quitGame() {
  G.token++;
  clearTimeout(G.autoNext);
  G.phase = 'idle';
  stopMusic();
  if (G.cfg?.daily && store.daily && !store.daily.done) {
    Object.assign(store.daily, { done: true, won: false, title: G.song?.title, artist: G.song?.artist });
    save();
  }
  if (G.cfg?.endless && G.pot) { const n = G.lives > 0 ? G.pot : Math.floor(G.pot / 2); G.pot = 0; store.coins += n; save(); renderCoins(true); setTimeout(() => toast(`Cagnotte encaissée : +${fmt(n)} jetons`), 300); }
  $('#quit-sheet').hidden = true;
  if (G.cfg?.multi && MP.code && !MP.pub) { MP.inGame = false; Object.assign(MP.me, { gid: null, ready: false }); mpTellMe(); return show('multi'); }   // retour dans la salle : les autres ne m'attendent plus
  show('home');
}

/* ----- Carte à partager : la photo de l'arrivée, prête pour une story ----- */
const loadImg = src => new Promise((ok, ko) => { const i = new Image(); if (/^https?:/.test(src) && !src.startsWith(location.origin)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = ko; i.src = src; });
const AW_COL = { raye: ['#3A3346', '#6A6180', '#1C1728', '#8B829B'], bronze: ['#E9A877', '#F6C9A2', '#A85A24', '#7A3A12'], argent: ['#EDF0F6', '#FFFFFF', '#9AA3B5', '#5C6579'], or: ['#FFE27A', '#FFF6CF', '#E39A0C', '#D7264F'], platine: ['#DDF3FF', '#FFFFFF', '#A79BE0', '#3A2F8F'], diamant: ['#B8F4FF', '#FFFFFF', '#FFC2EC', '#7B2FF7'] };
function drawAward(x, id, cx, cy, r) {
  const [a, b, c, lab] = AW_COL[id], disc = (rad, fill) => { x.beginPath(); x.arc(cx, cy, rad, 0, 7); x.fillStyle = fill; x.fill(); };
  if (id !== 'raye') { x.save(); x.translate(cx, cy); const g = x.createRadialGradient(0, 0, r, 0, 0, r * 1.7); g.addColorStop(0, 'rgba(255,240,170,.95)'); g.addColorStop(1, 'rgba(255,240,170,0)'); x.fillStyle = g; for (let k = 0; k < 14; k++) { x.rotate(Math.PI / 7); x.beginPath(); x.moveTo(0, 0); x.lineTo(r * 1.7, -r * .2); x.lineTo(r * 1.7, r * .2); x.fill(); } x.restore(); }
  x.save(); x.shadowColor = 'rgba(20,8,50,.45)'; x.shadowBlur = 40; x.shadowOffsetY = 18; disc(r + 9, '#fff'); x.restore();
  let g; if (x.createConicGradient) { g = x.createConicGradient(.4, cx, cy); [a, c, b, c, a, c, b, c, a].forEach((q, k) => g.addColorStop(k / 8, q)); } else { g = x.createLinearGradient(cx - r, cy - r, cx + r, cy + r); [a, c, b, c, a].forEach((q, k) => g.addColorStop(k / 4, q)); }
  disc(r, g); x.strokeStyle = 'rgba(0,0,0,.13)'; x.lineWidth = 1.5; for (let k = r * .45; k < r - 4; k += 6) { x.beginPath(); x.arc(cx, cy, k, 0, 7); x.stroke(); }
  disc(r * .4, lab); disc(r * .055, '#fff');
}
// Lettrage façon titre : encre, crème, puis couleur
function drawFun(x, txt, cx, y, size, col, maxW) {
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `900 ${size}px "Sansita Swashed", "Baloo 2", cursive`; const w = x.measureText(txt).width; if (w > maxW) x.font = `900 ${Math.floor(size * maxW / w)}px "Sansita Swashed", "Baloo 2", cursive`;
  x.fillStyle = x.strokeStyle = '#1B1033'; x.lineWidth = size * .3; x.strokeText(txt, cx, y + size * .1); x.strokeStyle = '#2A1B4D'; x.strokeText(txt, cx, y); x.strokeStyle = '#FFF3D9'; x.lineWidth = size * .15; x.strokeText(txt, cx, y); x.fillStyle = col; x.fillText(txt, cx, y);
}
async function shareCard() {
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true });   // toile gardée en mémoire simple : Safari la relit à coup sûr
  c.width = W; c.height = H;
  const o = window.PompeCamp.now(), S = 1130, X = (W - S * 1.9) / 2, Y = G.crew?.length ? 108 : 86, me = $('#res-char img.char')?.src, base = `${SCN}${o.fam}-${o.heure}-`;
  const crew = (G.crew || []).slice(0, CREW_MAX), slots = crewSlots(crew.length), pose = sk => window.PompeChar.ready(sk, { mood: 'grin' });
  const [f, b, a, ch, rd, lg] = await Promise.all([loadImg(`${base}fond.webp`), loadImg(`${SCN}gare-${o.heure}-${busOf()}.webp`), loadImg(`${base}avant.webp`), me ? loadImg(me) : null, Promise.all(crew.map(sk => pose(sk) ? loadImg(pose(sk)).catch(() => null) : null)), loadImg(window.PompeLogo.url()), document.fonts?.load('900 90px "Sansita Swashed"').catch(() => 0), document.fonts?.load('800 60px "Baloo 2"').catch(() => 0)]);
  const sky = { jour: '62,159,224', soir: '91,74,158', nuit: '12,18,56' }[o.heure]; x.fillStyle = `rgb(${sky})`; x.fillRect(0, 0, W, H);
  x.drawImage(f, X, Y, S * 1.9, S); const fd = x.createLinearGradient(0, Y - 2, 0, Y + 210); fd.addColorStop(0, `rgba(${sky},1)`); fd.addColorStop(1, `rgba(${sky},0)`); x.fillStyle = fd; x.fillRect(0, Y - 2, W, 212);   // le ciel se fond sans couture
  x.drawImage(b, W / 2 - S * .3889, Y + S * .0769, S * .7949, S * .7521); x.drawImage(a, X, Y, S * 1.9, S);
  [true, false].forEach(back => rd.forEach((q, k) => { if (!q || slots[k][1] !== back) return; const h = back ? 236 : 252; x.drawImage(q, W / 2 - S * .3889 + S * .7949 * slots[k][0] / 100 - h * q.width / q.height / 2, Y + S * .0769 + S * .7521 * .3125 - h * (back ? .985 : .955), h * q.width / q.height, h); }));
  const sh = x.createLinearGradient(0, 0, 0, 430); sh.addColorStop(0, 'rgba(27,16,51,.55)'); sh.addColorStop(1, 'rgba(27,16,51,0)'); x.fillStyle = sh; x.fillRect(0, 0, W, 430);
  if (ch) { const h = 610, w = h * ch.width / ch.height, cx = G.award ? 700 : W / 2, fy = Y + S * .875; const e = x.createRadialGradient(cx, fy, 0, cx, fy, 210); e.addColorStop(0, 'rgba(30,14,50,.5)'); e.addColorStop(1, 'rgba(30,14,50,0)'); x.save(); x.translate(0, fy); x.scale(1, .2); x.translate(0, -fy); x.fillStyle = e; x.fillRect(cx - 220, fy - 220, 440, 440); x.restore(); x.drawImage(ch, cx - w / 2, fy - h * .9, w, h); }
  if (G.award) drawAward(x, G.award.id, 268, 872, 186);
  const lw = 470, lh = lw / window.PompeLogo.ratio; x.drawImage(lg, (W - lw) / 2, 34, lw, lh);
  drawFun(x, $('#res-title').textContent, W / 2, 262, 98, '#FF3D6E', 980);
  // bandeau du bas : rayures, score, défi
  const py = 1118; x.fillStyle = '#FFF9EF'; x.fillRect(0, py, W, H - py); [['#F2781C', 0], ['#FFB92E', 12], ['#2FA39A', 24]].forEach(([q, k]) => { x.fillStyle = q; x.fillRect(0, py + k, W, 12); });
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2A1B4D'; x.font = '800 92px "Baloo 2", sans-serif'; const run = G.cfg.endless, found = G.results.filter(r => r.ok).length;
  x.fillText(G.cfg.daily ? 'Chanson mystère' : run ? plural(found, 'chanson', 'chansons') : `${fmt(G.score)} points`, W / 2, py + 96); x.font = '700 36px Nunito, sans-serif'; x.fillStyle = '#6B5F86'; x.fillText(G.cfg.daily ? $('#res-line').textContent : `${run ? 'Survie' : `${found}/${G.results.length} trouvées`} · ${catById(G.cfg.cat).name}`, W / 2, py + 152); x.fillStyle = '#7B5CFF'; x.font = '800 38px Nunito, sans-serif'; x.fillText('Tu fais mieux ? pompelup.vercel.app', W / 2, py + 200);
  return new Promise((ok, ko) => c.toBlob(q => q ? ok(q) : ko(new Error('image')), 'image/jpeg', .9));
}
let SHARE = null;
function shareText() {
  const found = G.results.filter(r => r.ok).length;
  const text = G.cfg.daily ? `Pompelup, chanson mystère du ${new Date().toLocaleDateString('fr-FR')} : ${found ? `trouvée en ${plural(G.tries + 1, 'essai', 'essais')} !` : 'raté…'}`
    : G.cfg.endless ? `J’ai tenu ${plural(found, 'chanson', 'chansons')} en Survie sur Pompelup. Tu fais mieux ?` : `${$('#res-title').textContent} ${fmt(G.score)} points et ${found}/${G.results.length} sur Pompelup. Tu fais mieux ?`;
  return { text, url: SITE_URL };
}
async function share() {
  const { text, url } = shareText(); SHARE = { text, url, file: null }; sfx.tap();
  $('#sh-img').removeAttribute('src'); $('#share-sheet').classList.add('is-wait'); $('#share-sheet').hidden = false;
  try { const b = await shareCard(); SHARE.blob = b; SHARE.file = new File([b], 'pompelup.jpg', { type: 'image/jpeg' }); if (SHARE.src) URL.revokeObjectURL(SHARE.src); SHARE.src = URL.createObjectURL(b); $('#sh-img').src = SHARE.src; }
  catch (e) { $('#share-sheet').classList.add('no-img'); }
  $('#share-sheet').classList.remove('is-wait');
}
function shareCopy() { const t = `${SHARE.text}\n${SHARE.url}`; if (!navigator.clipboard) return toast('Copie impossible ici'); navigator.clipboard.writeText(t).then(() => toast('Copié ! Colle-le à tes amis'), () => toast('Copie impossible ici')); }
// Dans l'appli, l'image passe au téléphone : « Enregistrer » va dans Photos, « Partager » ouvre le partage du système
const inApp = () => !!window.PompeNative;
function shareNative(type) {
  const { blob, text, url } = SHARE, send = data => window.PompeNative.post(type, { data, text: `${text}\n${url}` });
  if (!blob) { type === 'shareCard' ? send(null) : toast('Image indisponible ici'); return; }
  const r = new FileReader(); r.onload = () => send(r.result); r.onerror = () => toast('Image indisponible ici'); r.readAsDataURL(blob);
}
function shareGo() {
  if (inApp()) return shareNative('shareCard');
  const { text, url, file } = SHARE, bad = e => { if (e?.name !== 'AbortError') shareCopy(); };
  if (file && navigator.canShare?.({ files: [file] })) navigator.share({ files: [file], text: `${text}\n${url}` }).catch(bad);
  else if (navigator.share) navigator.share({ title: 'Pompelup', text, url }).catch(bad); else shareCopy();
}
function shareSave() { if (!SHARE?.src) return; if (inApp()) return shareNative('saveCard'); const a = document.createElement('a'); a.href = SHARE.src; a.download = 'pompelup.jpg'; document.body.appendChild(a); a.click(); a.remove(); toast('Image enregistrée'); }

/* ================= BOOSTERS ================= */
let BO = null;

// Un booster peut contenir un accessoire à la place d'un vinyle.
const ACC_DROP = { std: .3, gold: .6 };
function pickAccessory(rarity) {
  const all = COSMETICS.acc, order = [rarity, 'rare', 'common', 'epic', 'legendary'];
  for (const r of order) {
    const pool = all.filter(a => a.rarity === r);
    if (!pool.length) continue;
    const fresh = pool.filter(a => !isOwned('acc', a.id));
    return pickOne(fresh.length && Math.random() < .8 ? fresh : pool);
  }
  return all[0];
}
function makeBooster(kind = 'std') {
  const welcome = store.opened === 0;
  const cards = [], used = new Set();
  for (let k = 0; k < 3; k++) {
    const rarity = kind === 'gold' ? roll(k === 2 ? ODDS_GOLD_LAST : ODDS_GOLD) : roll(k === 2 ? (welcome ? ODDS_WELCOME : ODDS_LAST) : ODDS);
    const pool = BY_RARITY[rarity].filter(s => !used.has(s.id));
    const fresh = pool.filter(s => !store.coll[s.id]);
    const src = fresh.length && Math.random() < .75 ? fresh : pool;
    const song = pickOne(src);
    used.add(song.id);
    cards.push({ song, rarity });
  }
  if (!welcome && Math.random() < ACC_DROP[kind]) {
    const i = Math.random() < .5 ? 0 : 1;
    const acc = pickAccessory(cards[i].rarity);
    cards[i] = { acc, rarity: acc.rarity };
  }
  return cards.sort((a, b) => RANK[a.rarity] - RANK[b.rarity]);
}
function commitBooster(cards, kind) {
  if (kind === 'gold') store.goldBoosters = Math.max(0, store.goldBoosters - 1);
  else store.boosters = Math.max(0, store.boosters - 1);
  store.opened++;
  let coins = 0;
  for (const c of cards) {
    if (c.acc) {
      c.isNew = !isOwned('acc', c.acc.id);
      if (c.isNew) own('acc', c.acc.id); else { c.dupCoins = DUP_COINS[c.rarity]; coins += c.dupCoins; }
      continue;
    }
    const e = store.coll[c.song.id];
    c.isNew = !e;
    if (e) { e.n++; c.dupCoins = DUP_COINS[c.rarity]; coins += c.dupCoins; }
    else store.coll[c.song.id] = { n: 1, t: Date.now(), seen: false };
  }
  store.coins += coins;
  missionEvent('opened');
  save();
}

// Ouvrir tous les boosters d'un coup : un seul écran avec tout le butin, du plus rare au plus commun
function openAllBoosters() {
  if (totalBoosters() < 1) return;
  unlockAudio(); stopMusic();
  const all = [];
  let packs = 0, coins = 0;
  while (totalBoosters() > 0 && packs < 60) {
    const kind = store.goldBoosters > 0 ? 'gold' : 'std';
    const cards = makeBooster(kind);
    commitBooster(cards, kind);
    cards.forEach(c => { all.push(c); coins += c.dupCoins || 0; });
    packs++;
  }
  all.sort((a, b) => (RANK[b.rarity] - RANK[a.rarity]) || (b.isNew - a.isNew));
  const by = r => all.filter(c => c.song && c.rarity === r).length, accs = all.filter(c => c.acc).length;
  $('#ao-title').textContent = `${plural(packs, 'booster ouvert', 'boosters ouverts')} !`;
  $('#ao-stats').innerHTML = RARITIES.slice().reverse().filter(r => by(r)).map(r => `<span class="ao-st ct r-${r}"><i></i>${r === 'common' ? plural(by(r), 'classique', 'classiques') : `${by(r)} ${V_NAME[r].toLowerCase()}`}</span>`).join('')
    + (accs ? `<span class="ao-st">${plural(accs, 'accessoire', 'accessoires')}</span>` : '') + `<span class="ao-st">${plural(all.filter(c => c.isNew).length, 'nouveau', 'nouveaux')}</span>${coins ? `<span class="ao-st"><i class="coin"></i>+${fmt(coins)}</span>` : ''}`;
  $('#ao-grid').innerHTML = all.map((c, k) => {
    const name = c.acc ? c.acc.name : c.song.title, sub = c.acc ? 'Accessoire' : c.song.artist;
    const art = c.acc ? `<span class="ao-acc">${window.PompeChar.accHTML(c.acc)}</span>` : lpHTML(c.song, { r: c.rarity, crest: false });
    return `<div class="ao-card${c.song ? ' ct' : ''} r-${c.rarity}" style="animation-delay:${Math.min(k, 30) * .06}s"${c.song ? ` data-id="${c.song.id}"` : ''}>
      <span class="ao-art">${art}${c.isNew ? '<em class="ao-new">Nouveau</em>' : `<em class="ao-dup">+${c.dupCoins} <i class="coin"></i></em>`}</span>
      <b>${esc(name)}</b><small>${esc(sub)}</small>
    </div>`;
  }).join('');
  $$('#ao-grid .ao-card[data-id]').forEach(el => { const s = SONG.get(el.dataset.id); if (s && !knownArt(s.id)) queueArt(s, a => fillCover(el, a)); });
  $('#all-open').hidden = false;
  document.body.style.overflow = 'hidden';
  sfx.fanfare(); buzz([30, 60, 30]);
  if (by('legendary') || by('epic')) confetti(90, ['#FFC800', '#D5E2F5', '#8FF0FF', '#fff']);
  renderCoins(true); renderBadges(); checkAchievements();
}
function closeAllOpen(toColl) {
  $('#all-open').hidden = true;
  document.body.style.overflow = '';
  if (toColl) show('collection'); else if (currentScreen() === 'boosters') renderBoosters();
}
function openBooster() {
  if (totalBoosters() <= 0) { toast('Pas de booster… trouve des chansons ou passe à la boutique !'); return; }
  unlockAudio();
  stopMusic();
  try { listen.pause(); } catch (e) {}
  const kind = store.goldBoosters > 0 ? 'gold' : 'std';
  const cards = makeBooster(kind);
  const best = cards[cards.length - 1].rarity;
  BO = { cards, idx: 0, state: 'pack', best, kind, welcome: store.opened === 0 && kind === 'std' };
  cards.forEach(c => { if (!c.song) return; c.art = knownArt(c.song.id); getArt(c.song).then(a => { if (a) c.art = a; }); });

  const bo = $('#booster'), pack = $('#pack');
  bo.hidden = false;
  bo.className = 'bo';
  bo.style.setProperty('--glow', 'rgba(206,130,255,.32)');
  bo.style.setProperty('--ray', 'rgba(255,255,255,.05)');
  pack.className = kind === 'gold' ? 'pack is-gold' : 'pack';
  pack.hidden = false;
  $('.pack-name', pack).innerHTML = kind === 'gold' ? 'Booster<br>Platine' : 'Booster<br>vinyle';
  $('.pack-sub', pack).textContent = kind === 'gold' ? 'Platine garanti' : '1 disque d’or garanti';
  pack.style.setProperty('--tear', 0);
  pack.style.setProperty('--leak', tintOf(cards[cards.length - 1])[0]);
  $$('.sl-disc', pack).forEach((d, i) => { const c = cards[2 - i]; d.className = `sl-disc${c.song ? ` ct r-${c.rarity}` : ''}`; });   // le plus beau disque devant
  $('#vstack').innerHTML = '';
  $('#bo-fx').innerHTML = '';
  $('#bo-stage').hidden = false;
  $('#bo-summary').hidden = true;
  $('#bo-hint').hidden = false;
  $('#bo-hint').textContent = 'Glisse ton doigt pour ouvrir la pochette';
  $('#bo-count').textContent = BO.welcome ? 'Booster de bienvenue' : kind === 'gold' ? 'Booster Platine' : 'Booster vinyle';
  $('#bo-left').textContent = totalBoosters() > 1 ? `×${totalBoosters()}` : '';
  document.body.style.overflow = 'hidden';
  sfx.whoosh();
  setTimeout(() => kbFocus(pack), 50);
}

function closeBooster() {
  if (!BO) return;
  BO = null;
  boPvToken++;
  try { listen.pause(); } catch (e) {}
  $('#booster').hidden = true;
  $('#bo-fx').innerHTML = '';
  document.body.style.overflow = '';
  const s = currentScreen();
  if (s === 'home') renderHome();
  if (s === 'collection') renderCollection();
  if (s === 'results') renderResBooster();
  if (s === 'shop') renderShop();
  if (s === 'profile') renderProfile();
  if (s === 'boosters') renderBoosters();
  renderCoins();
  checkAchievements();
}

/* Déchirer : glisser, taper ou clavier */
let drag = null;
function setTilt(e) {
  const pack = $('#pack'), r = pack.getBoundingClientRect();
  const mx = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), my = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
  pack.style.setProperty('--rx', `${(mx - .5) * 20}deg`);
  pack.style.setProperty('--ry', `${(.5 - my) * 16}deg`);
  pack.style.setProperty('--mx', mx.toFixed(3));
  pack.classList.add('has-tilt');
}
function resetTilt() {
  const pack = $('#pack');
  pack.style.setProperty('--rx', '0deg');
  pack.style.setProperty('--ry', '0deg');
  pack.classList.remove('has-tilt');
}
function onPackDown(e) {
  if (BO?.state !== 'pack') return;
  const pack = $('#pack');
  drag = { x: e.clientX, max: 0, moved: false, w: pack.getBoundingClientRect().width };
  pack.setPointerCapture?.(e.pointerId);
  pack.classList.add('is-dragging');
  setTilt(e);
}
function onPackMove(e) {
  if (BO?.state !== 'pack') return;
  if (e.pointerType === 'mouse' || drag) setTilt(e);
  if (!drag) return;
  const dx = Math.abs(e.clientX - drag.x);
  if (dx > 8) drag.moved = true;
  const p = Math.min(1, dx / (drag.w * .7));
  if (p > drag.max) {
    if (Math.floor(p * 8) > Math.floor(drag.max * 8)) { sfx.zip(p); buzz(8); }
    drag.max = p;
    $('#pack').style.setProperty('--tear', p.toFixed(3));
  }
  if (drag.max >= 1) { drag = null; $('#pack').classList.remove('is-dragging'); tearPack(); }
}
function onPackUp() {
  if (!drag) return;
  const d = drag;
  drag = null;
  $('#pack').classList.remove('is-dragging');
  if (!d.moved || d.max >= .3) autoTear(d.max);
  else { $('#pack').style.setProperty('--tear', 0); resetTilt(); }
}
function autoTear(from = 0) {
  if (BO?.state !== 'pack') return;
  BO.state = 'autotear';
  const pack = $('#pack'), t0 = performance.now(), dur = 380 * (1 - from) + 80, me = BO;
  let lastStep = -1;
  const step = t => {
    if (BO !== me) return;   // fermé entre-temps
    const k = Math.min(1, (t - t0) / dur), p = from + (1 - from) * k;
    pack.style.setProperty('--tear', p.toFixed(3));
    const s = Math.floor(p * 8);
    if (s !== lastStep) { lastStep = s; sfx.zip(p); }
    if (k < 1) requestAnimationFrame(step); else { BO.state = 'pack'; tearPack(); }
  };
  requestAnimationFrame(step);
}
function tearPack() {
  if (BO?.state !== 'pack') return;
  BO.state = 'tearing';
  commitBooster(BO.cards, BO.kind);
  const bo = $('#booster'), pack = $('#pack');
  sfx.tear();
  buzz([20, 30, 60]);
  pack.classList.add('is-torn');
  resetTilt();
  const [col, glow] = tintOf(BO.cards[BO.cards.length - 1]);
  bo.style.setProperty('--glow', glow);
  $('#bo-hint').textContent = '';
  burst(RANK[BO.best] >= 2 ? 30 : 16, col, '44%');
  const me = BO; setTimeout(() => { if (BO !== me) return; pack.classList.add('is-out'); sfx.whoosh(); dealCards(); }, 700);
}

function cardHTML(c, i) {
  if (c.acc) {
    const a = c.acc;
    return `<div class="vc vc-acc r-${c.rarity}" data-i="${i}" role="button" tabindex="-1" aria-label="Carte ${i + 1} sur 3">
    <div class="vc-flip">
      <div class="vc-back"><img class="vc-back-logo" src="${LOGO_SRC}" alt="" draggable="false"><span class="vc-back-q">?</span><span class="vc-back-tap">Tape pour révéler</span></div>
      <div class="vc-front"><div class="vc-sleeve vc-acc-box">${window.PompeChar.accHTML(a)}</div></div>
    </div>
    <div class="vc-info">
      <span class="rar-pill r-${c.rarity}">${R_NAME[c.rarity]} · Accessoire</span>
      <div class="vc-title">${esc(a.name)}</div>
      <div class="vc-artist">${window.PompeChar.SLOTS[a.slot]} · se porte avec tous tes skins</div>
      ${c.isNew ? '<span class="vc-tag is-new">Nouveau !</span>' : `<span class="vc-tag is-dup">Doublon · +${c.dupCoins} <i class="coin"></i></span>`}
    </div>
  </div>`;
  }
  const s = c.song;
  return `<div class="vc ct r-${c.rarity}" data-i="${i}" role="button" tabindex="-1" aria-label="Vinyle ${i + 1} sur 3">
    <div class="vc-flip">
      <div class="vc-back"><img class="vc-back-logo" src="${LOGO_SRC}" alt="" draggable="false"><span class="vc-back-q">?</span><span class="vc-back-tap">Tape pour révéler</span></div>
      <div class="vc-front">
        ${lpHTML(s, { r: c.rarity, art: c.art, big: true, crest: false })}
      </div>
    </div>
    <div class="vc-info">
      <span class="cert">${V_DISC[c.rarity]}</span>
      <div class="vc-title">${esc(s.title)}</div>
      <div class="vc-artist">${esc(s.artist)} · ${s.year}</div>
      ${c.isNew ? '<span class="vc-tag is-new">Nouveau !</span>' : `<span class="vc-tag is-dup">Doublon · +${c.dupCoins} <i class="coin"></i></span>`}
    </div>
  </div>`;
}
function stackPositions() {
  $$('#vstack .vc').forEach((el, i) => {
    const pos = i - BO.idx;
    if (pos < 0) { el.classList.remove('is-current'); el.setAttribute('tabindex', '-1'); return; }
    el.dataset.pos = pos;
    el.classList.toggle('is-current', pos === 0);
    el.setAttribute('tabindex', pos === 0 ? '0' : '-1');
    el.style.zIndex = String(10 - pos);
  });
}
function dealCards() {
  const stack = $('#vstack');
  stack.innerHTML = BO.cards.map(cardHTML).join('');
  const els = $$('.vc', stack);
  els.forEach(el => el.classList.add('is-entering'));
  void stack.offsetWidth;
  stackPositions();
  els.slice().reverse().forEach((el, i) => setTimeout(() => el.classList.remove('is-entering'), 60 + i * 110));
  const me = BO;
  setTimeout(() => {
    if (BO !== me) return;
    BO.state = 'cards';
    $('#pack').hidden = true;
    $('#bo-hint').textContent = 'Tape sur le vinyle pour le révéler';
    kbFocus($('.vc.is-current', stack));
  }, 520);
}
function refreshCardArt(el, c) {
  if (!c.art) return;
  fillCover(el, c.art);
}
function revealCard() {
  if (BO?.state !== 'cards') return;
  const c = BO.cards[BO.idx], el = $$('#vstack .vc')[BO.idx], me = BO;
  BO.state = 'revealing';
  $('#bo-hint').textContent = '';
  refreshCardArt(el, c);
  const charge = REDUCED ? 0 : c.rarity === 'legendary' ? 1150 : c.rarity === 'epic' ? 620 : 0;
  if (charge) {
    el.classList.add('is-charging');
    $('#booster').style.setProperty('--glow', tintOf(c)[1]);
    sfx.charge(charge);
    buzz(c.rarity === 'legendary' ? [40, 60, 40, 60, 40, 60, 120] : [30, 50, 30]);
  }
  setTimeout(() => {
    if (BO !== me) return;
    el.classList.remove('is-charging');
    el.classList.add('is-flipped');
    sfx.whoosh();
    setTimeout(() => { if (BO === me) rarityImpact(c); }, 280);
    setTimeout(() => {
      if (BO !== me) return;
      el.classList.add('is-open');   // le disque glisse hors de la pochette, vers le bas
      if (c.song) { sfx.slide(); if (c.rarity !== 'common') setTimeout(() => { if (BO !== me || !el.classList.contains('is-open')) return; sfx.stamp(); buzz(c.rarity === 'legendary' ? [30, 30, 90] : 35); burst(12, tintOf(c)[0], '64%'); }, REDUCED ? 0 : 640); }
      BO.state = 'revealed';
      boPreview(c.song);
      $('#bo-hint').textContent = BO.idx < BO.cards.length - 1 ? 'Tape pour le vinyle suivant' : 'Tape pour voir ton butin';
    }, 700);
  }, charge);
}
// Pendant l'ouverture d'un booster, chaque vinyle révélé joue son extrait
let boPvToken = 0;
async function boPreview(song) {
  const t = ++boPvToken;
  try { listen.pause(); } catch (e) {}
  if (!store.settings.sound || !song) return;
  const pv = await fetchPreview(song);
  if (t !== boPvToken || !BO || !pv) return;
  playSong(listen, song, pv, null, () => t === boPvToken && !!BO);
}
function rarityImpact(c) {
  const bo = $('#booster'), r = c.rarity, [col, glow, ray] = tintOf(c);
  bo.style.setProperty('--glow', glow);
  bo.style.setProperty('--ray', ray);
  bo.classList.toggle('is-hot', RANK[r] >= 2);
  sfx.reveal(r);
  burst([14, 26, 42, 70][RANK[r]], col, '40%', RANK[r] >= 2);
  if (r === 'legendary') {
    bo.classList.remove('is-flash', 'is-shake'); void bo.offsetWidth;
    bo.classList.add('is-flash', 'is-shake');
    setTimeout(() => bo.classList.remove('is-flash', 'is-shake'), 750);
    buzz([80, 40, 160]);
    confetti(70, c.acc ? ['#FFC800', '#FFE066', '#FF9600', '#FFFFFF'] : ['#8FF0FF', '#FFFFFF', '#C9B8FF', '#FFC2EC']);
  } else if (r === 'epic') {
    bo.classList.remove('is-shake'); void bo.offsetWidth;
    bo.classList.add('is-shake');
    setTimeout(() => bo.classList.remove('is-shake'), 600);
    buzz([50, 30, 80]);
  } else buzz(25);
}
function burst(n, color, top = '44%', stars = false) {
  if (REDUCED) return;
  const fx = $('#bo-fx');
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'), a = Math.random() * Math.PI * 2, dist = 90 + Math.random() * 190;
    const star = stars && i % 3 === 0;
    s.className = `spark${star ? ' is-star' : ''}`;
    if (star) s.innerHTML = ico('sparkle');
    s.style.top = top;
    s.style.setProperty('--c', i % 4 === 0 ? '#fff' : color);
    s.style.setProperty('--s', `${4 + Math.random() * 8}px`);
    s.style.setProperty('--dx', `${Math.cos(a) * dist}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * dist}px`);
    s.style.setProperty('--rot', `${Math.random() * 360}deg`);
    s.style.setProperty('--d', `${.7 + Math.random() * .6}s`);
    fx.appendChild(s);
    setTimeout(() => s.remove(), 1400);
  }
}
function nextCard() {
  if (BO?.state !== 'revealed') return;
  const el = $$('#vstack .vc')[BO.idx];
  el.classList.add('is-gone');
  sfx.whoosh();
  BO.idx++;
  const bo = $('#booster');
  bo.style.setProperty('--glow', 'rgba(206,130,255,.28)');
  bo.style.setProperty('--ray', 'rgba(255,255,255,.05)');
  bo.classList.remove('is-hot');
  if (BO.idx >= BO.cards.length) { const me = BO; BO.state = 'summary'; setTimeout(() => { if (BO === me) showSummary(); }, 380); return; }
  stackPositions();
  BO.state = 'cards';
  $('#bo-hint').textContent = 'Tape sur le vinyle pour le révéler';
  kbFocus($$('#vstack .vc')[BO.idx]);
}
function showSummary() {
  if (!BO) return;
  const cards = BO.cards, best = BO.best, fresh = cards.filter(c => c.isNew).length;
  $('#bo-stage').hidden = true;
  $('#bo-hint').hidden = true;
  $('#bo-sum-title').textContent = cards.some(c => c.song && c.rarity === 'legendary') ? 'Du diamant !' : cards.some(c => c.song && c.rarity === 'epic') && fresh ? 'Du platine !' : fresh === 3 ? '3 nouveaux vinyles !' : fresh ? `${plural(fresh, 'nouveau vinyle', 'nouveaux vinyles')} !` : 'Que des doublons… +jetons !';
  $('#bo-sum-grid').innerHTML = cards.map(c => `
    <div class="bs${c.song ? ' ct' : ''} r-${c.rarity}">
      ${c.acc ? `<span class="bs-cover bs-acc">${window.PompeChar.accHTML(c.acc)}</span>` : lpHTML(c.song, { r: c.rarity, art: c.art, cls: 'is-drop', crest: false })}
      <span class="rar-pill r-${c.rarity}">${c.acc ? R_NAME[c.rarity] : V_NAME[c.rarity]}</span>
      <b>${esc(c.acc ? c.acc.name : c.song.title)}</b>
    </div>`).join('');
  const n = totalBoosters();
  $('#bo-next').textContent = n ? `Ouvrir le suivant (${n})` : 'Continuer';
  $('#bo-summary').hidden = false;
  $('#bo-left').textContent = '';
  const dup = cards.reduce((a, c) => a + (c.dupCoins || 0), 0);
  if (dup) toast(`Doublons convertis : +${fmt(dup)} jetons`);
  kbFocus($('#bo-next'));
}

/* ================= COLLECTION ================= */
const COLL = { filter: 'all', shown: 60 };
let tileObserver = null;
function renderCollection() {
  const ids = ownedIds();
  const total = VINYLS.length;
  $('#coll-n').textContent = ids.length;
  $('#coll-of').textContent = `/ ${total} vinyles`;
  $('#coll-pct').textContent = `${(ids.length / total * 100).toFixed(1).replace('.', ',')} %`;
  $('#coll-fill').style.width = `${Math.max(ids.length ? 1.5 : 0, ids.length / total * 100)}%`;
  const nb = totalBoosters(), ob = $('#coll-open');
  $('#coll-boosters').textContent = nb;
  ob.classList.toggle('has-boosters', nb > 0);
  ob.classList.toggle('is-empty', !nb);

  const counts = Object.fromEntries(RARITIES.map(r => [r, 0]));
  ids.forEach(id => counts[RARITY.get(id)]++);
  $('#rar-filter').innerHTML = [['all', 'Tous', ids.length, total], ...RARITIES.slice().reverse().map(r => [r, V_NAMES[r], counts[r], BY_RARITY[r].length])]
    .map(([k, label, have, of]) => `<button class="rf ${k === 'all' ? '' : `ct r-${k}`}" type="button" role="radio" data-r="${k}" aria-checked="${COLL.filter === k}">${k === 'all' ? '' : '<i></i>'}${label} <small>${have}/${of}</small></button>`).join('');

  const list = ids.filter(id => COLL.filter === 'all' || RARITY.get(id) === COLL.filter)
    .sort((a, b) => (RANK[RARITY.get(b)] - RANK[RARITY.get(a)]) || (store.coll[b].t - store.coll[a].t));
  $('#coll-empty').hidden = ids.length > 0;
  $('#coll-empty-play').textContent = totalBoosters() ? 'Ouvrir mon booster' : 'Jouer une partie';
  const grid = $('#coll-grid');
  const shown = list.slice(0, COLL.shown);
  const frameHTML = (id, i) => {
    const s = SONG.get(id), r = RARITY.get(id), e = store.coll[id];
    return `<button class="frame vt ct r-${r}" type="button" data-id="${id}" style="animation-delay:${Math.min(i, 18) * .025}s" aria-label="${esc(s.title)} — ${esc(s.artist)}, ${V_DISC[r].toLowerCase()}">
      <span class="frame-in">${lpHTML(s, { r })}</span>${plateHTML(r)}
      ${e.seen === false ? '<span class="vt-new">NEW</span>' : e.n > 1 ? `<span class="vt-n">×${e.n}</span>` : ''}
    </button>`;
  };
  const emptyFrame = '<span class="frame frame-empty" aria-hidden="true"><span class="frame-in"><span class="frame-q">?</span></span></span>';
  // Les 6 plus belles pièces au-dessus du canapé, le reste sur les étagères
  // Murs à faire glisser : 6 cadres par mur, jusqu'à 6 murs, toujours un mur avec de la place
  let order = list.slice();
  if (COLL.filter === 'all') {
    const pins = roomPins(), auto = list.filter(id => !pins.includes(id));
    let k = 0;
    const first = pins.map(id => id || auto[k++]).filter(Boolean);
    order = [...first, ...auto.slice(k)];
  }
  const pages = Math.min(6, Math.floor(order.length / 6) + 1);
  const top = order.slice(0, pages * 6);
  const rest = order.slice(top.length, top.length + Math.max(0, COLL.shown - top.length));
  applyRoomStyle();
  $('#coll-top').innerHTML = Array.from({ length: pages }, (_, p) => {
    const part = top.slice(p * 6, p * 6 + 6);
    return `<div class="house-frames wall-page" data-p="${p}">${part.map((id, i) => frameHTML(id, i)).join('')}${emptyFrame.repeat(6 - part.length)}</div>`;
  }).join('');
  $('#wall-dots').innerHTML = pages > 1 ? Array.from({ length: pages }, (_, p) => `<i class="${p === (COLL.wall || 0) ? 'is-on' : ''}" data-p="${p}"></i>`).join('') + '<small>Glisse pour voir tes autres murs</small>' : '';
  requestAnimationFrame(() => { const t = $('#coll-top'); if (t) t.scrollLeft = Math.min(COLL.wall || 0, pages - 1) * t.clientWidth; });
  $('#living-img').innerHTML = `<span class="cs">
      <span class="cs-lamp"><i></i></span>
      <span class="couch">
        <i class="c-back"></i><i class="c-pillow c-pl"></i><i class="c-pillow c-pr"></i>
        <span class="c-char c-sit">${meHTML({ sit: true, mood: 'happy' })}</span>
        <i class="c-seat"></i><i class="c-arm c-al"></i><i class="c-arm c-ar"></i><i class="c-foot c-fl"></i><i class="c-foot c-fr"></i>
      </span>
      <span class="cs-table"><i class="cs-player"></i></span>
      <span class="cs-plant"><i></i><i></i><i></i></span>
    </span>`;
  const restSlots = rest.length ? Math.ceil(rest.length / 4) * 4 : 0;
  grid.innerHTML = rest.map((id, i) => frameHTML(id, i + 6)).join('') + emptyFrame.repeat(Math.max(0, restSlots - rest.length));
  $('#shelf-title').hidden = !rest.length;
  grid.hidden = !rest.length;
  $('#coll-more')?.remove();
  if (list.length > top.length + rest.length) grid.insertAdjacentHTML('afterend', `<button class="btn-secondary coll-more" id="coll-more" type="button">Voir plus de vinyles (${list.length - top.length - rest.length})</button>`);

  tileObserver?.disconnect();
  tileObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      tileObserver.unobserve(en.target);
      const s = SONG.get(en.target.dataset.id);
      if (s && !knownArt(s.id)) queueArt(s, a => fillCover(en.target, a));
    });
  }, { rootMargin: '200px' }) : null;
  $$('#screen-collection .vt').forEach(t => tileObserver?.observe(t));

  let changed = false;
  ids.forEach(id => { if (store.coll[id].seen === false) { store.coll[id].seen = true; changed = true; } });
  if (changed) save();
}

const CHAR_LINES = [
  n => n ? `${plural(n, 'vinyle', 'vinyles')} au mur, pas mal !` : 'Mon mur est tout vide…',
  () => `Encore ${fmt(VINYLS.length - ownedIds().length)} vinyles à trouver !`,
  () => totalBoosters() ? `Tu as ${plural(totalBoosters(), 'booster', 'boosters')} à ouvrir !` : 'On se fait une partie ?',
  () => `J’adore ${pickOne(ownedIds().map(id => SONG.get(id).artist).concat(['le disco', 'le vinyle']))} !`,
];
let chatIdx = 0, chatTimer;
function charChat() {
  const b = $('#nook-bubble'), c = $('#living-img');
  b.textContent = CHAR_LINES[chatIdx++ % CHAR_LINES.length](ownedIds().length);
  b.hidden = false;
  c.classList.remove('is-wave'); void c.offsetWidth; c.classList.add('is-wave');
  sfx.pop();
  clearTimeout(chatTimer);
  chatTimer = setTimeout(() => { b.hidden = true; }, 2600);
}

let vsSong = null;
function openVinyl(id) {
  const s = SONG.get(id), e = store.coll[id];
  if (!s || !e) return;
  vsSong = s;
  const r = RARITY.get(id), art = knownArt(id);
  const vis = $('#vs-visual');
  vis.className = `vs-visual ct r-${r}`;
  vis.innerHTML = lpHTML(s, { r, art, big: true, cls: 'is-drop' });
  sfx.slide();
  const pill = $('#vs-rarity');
  pill.className = `cert ct r-${r}`;
  pill.textContent = V_DISC[r];
  $('#vs-title').textContent = s.title;
  $('#vs-meta').textContent = `${s.artist} · ${s.year} · ${s.genre}`;
  $('#vs-own').textContent = `${plural(e.n, 'exemplaire', 'exemplaires')} · obtenu le ${new Date(e.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
  $('#vs-play').textContent = 'Écouter';
  $('#vinyl-sheet').hidden = false;
  if (!art) getArt(s).then(a => { if (a && vsSong === s) fillCover(vis, a); });
  kbFocus($('#vs-close'));
  // L'extrait démarre tout seul à l'ouverture du vinyle
  try { listen.pause(); } catch (e) {}
  if (store.settings.sound) toggleListen();
}
function closeVinyl() {
  try { listen.pause(); } catch (e) {}
  vsSong = null;
  $('#vinyl-sheet').hidden = true;
}
async function toggleListen() {
  const btn = $('#vs-play'), vis = $('#vs-visual');
  if (!listen.paused) { listen.pause(); btn.textContent = 'Écouter'; vis.classList.remove('is-playing'); return; }
  const s = vsSong;
  btn.textContent = 'Chargement…';
  const pv = await fetchPreview(s);
  if (vsSong !== s) return;
  if (!pv) { btn.textContent = 'Écouter'; toast('Extrait indisponible pour ce vinyle'); return; }
  const r = await playSong(listen, s, pv, null, () => vsSong === s);
  if (vsSong !== s) return;
  if (r === 'ok') { btn.textContent = 'Pause'; vis.classList.add('is-playing'); } else if (r !== 'stop') { btn.textContent = 'Écouter'; toast(r === 'tap' ? 'Touche « Écouter » encore une fois' : 'La musique n’arrive pas : vérifie ta connexion'); }
}
listen.addEventListener('pause', () => { $('#vs-play').textContent = 'Écouter'; $('#vs-visual').classList.remove('is-playing'); });   // coupée par nous ou par un appel

/* ================= BOUTIQUE ================= */
let shopTicker = null;
function packArt(id) {
  return `<span class="row-art">${ico(id === 'gold' ? 'booster-gold' : 'booster')}</span>`;
}
const NEW_ITEMS = new Set(['beatle', 'jul', 'angele', 'aya', 'mozart', 'rockstar']);
function itemCardHTML(kind, it, deal) {
  const owned = isOwned(kind, it.id), eq = isEquipped(kind, it.id), locked = !owned && !it.price, myth = it.rarity === 'mythic';
  const isDeal = !owned && deal && deal.kind === kind && deal.it.id === it.id;
  const price = isDeal ? deal.price : it.price;
  const state = eq ? '<span class="item-state">Équipé</span>' : owned ? '<span class="item-state">Possédé</span>' : locked ? `<span class="item-state">${ico('g-lock')}${it.unlock === 'pass' ? 'Pass Or' : 'Succès'}</span>` : myth ? `<span class="item-price">${skinPriceTag(it)}</span>` : `<span class="item-price"><i class="coin"></i>${fmt(price)}</span>`;
  const cls = `item r-${it.rarity}${kind === 'skin' ? ' skin-item' : ''}${it.premium ? ' is-premium' : ''}${eq ? ' is-equipped' : ''}${owned ? ' is-owned' : ''}${locked ? ' is-locked' : ''}${isDeal ? ' is-deal' : ''}`;
  const label = `${itemName(kind, it)}, ${R_NAME[it.rarity].toLowerCase()}`, st = myth ? ` style="${stageVars(it)}"` : '';
  const tag = it.season && !owned ? `<span class="season-tag">Encore ${seasonDays(it)} j</span>` : it.premium ? '<span class="prem-tag">Premium</span>' : NEW_ITEMS.has(it.id) && !owned ? '<span class="prem-tag new-tag">Nouveau</span>' : '';
  return `<button class="${cls}" type="button" data-kind="${kind}" data-id="${it.id}" aria-label="${esc(label)}"${st}><span class="rar-dot"></span>${tag}${itemPreviewHTML(kind, it)}<span class="item-name">${esc(it.name)}</span><span class="item-foot">${state}</span></button>`;
}
function renderShopTimers() {
  const t = hms(msToMidnight());
  if (store.gift === dayKey()) $('#gift-sub').textContent = `Prochain cadeau dans ${t}`;
  $('#deal-timer').textContent = `Encore ${t}`;
  $('#bundle-timer').textContent = passLike(msToMonday());
}
function renderShop() {
  renderCoins();
  const claimed = store.gift === dayKey();
  $('#gift-card').classList.toggle('is-claimed', claimed);
  $('#gift-title').textContent = claimed ? 'Coffre récupéré' : 'Coffre du jour';
  $('#gift-sub').textContent = '50 jetons offerts chaque jour';
  $('#gift-cta').textContent = claimed ? 'Pris' : 'Ouvrir';
  $('#gift-card .gift-ico use').setAttribute('href', claimed ? '#i-chest-open' : '#i-chest');
  const d = dealOfTheDay(), dc = $('#deal-card');
  dc.hidden = !d;
  if (d) {
    dc.dataset.kind = d.kind;
    dc.dataset.id = d.it.id;
    $('#deal-preview').innerHTML = itemPreviewHTML(d.kind, d.it);
    $('#deal-name').textContent = itemName(d.kind, d.it);
    $('#deal-old').textContent = fmt(d.it.price);
    $('#deal-new').textContent = fmt(d.price);
  }
  renderShopTimers();
  $('#shop-packs').innerHTML = PACKS.map(p => `
    <button class="pk pk-card pk-${p.id}" type="button" data-pack="${p.id}">${p.tag ? `<span class="pk-tag">${p.tag}</span>` : p.id === 'gold' ? '<span class="pk-tag is-gold">Platine garanti</span>' : ''}
      <span class="pk-art">${p.id === 'bundle' ? `${ico('booster')}${ico('booster')}${ico('booster')}` : ico(p.id === 'gold' ? 'booster-gold' : 'booster')}</span>
      <b>${p.name}</b><small>${p.short}</small>
      <span class="pk-price"><i class="coin"></i>${fmt(p.price)}</span>
    </button>`).join('');
  $('#shop-premium').innerHTML = COSMETICS.skin.filter(it => it.premium).map(it => itemCardHTML('skin', it, d)).join('');
  const myth = COSMETICS.skin.filter(it => it.rarity === 'mythic' && (isOwned('skin', it.id) || onSale(it))).sort((a, b) => !!b.season - !!a.season || isOwned('skin', a.id) - isOwned('skin', b.id));
  $('#shop-mythic').innerHTML = myth.map(it => itemCardHTML('skin', it, d)).join('');
  for (const kind of KINDS) $(`#shop-${kind}`).innerHTML = forSale(kind).filter(it => !it.premium && it.rarity !== 'mythic').map(it => itemCardHTML(kind, it, d)).join('');
  renderShowcase();
  renderBundles();
  renderCoinShop();
  renderJokerShop();
  renderVinylShop();
  clearInterval(shopTicker);
  shopTicker = setInterval(() => { if (currentScreen() === 'shop') renderShopTimers(); else clearInterval(shopTicker); }, 1000);
}
/* ===== Vitrine « À la une » : les mythiques vivants, sur leur propre scène ===== */
const SC = { i: 0, timer: null, ids: [] };
function renderShowcase() {
  const all = COSMETICS.skin.filter(it => it.rarity === 'mythic' && (isOwned('skin', it.id) || onSale(it)));
  // L'édition de saison, puis ce que le joueur n'a pas encore (ordre qui change chaque jour), puis le reste
  const day = it => hashStr(it.id + dayKey()), rank = it => isOwned('skin', it.id) ? 2 : it.season ? 0 : 1, list = all.sort((a, b) => rank(a) - rank(b) || day(a) - day(b)).slice(0, 6);
  const sig = list.map(it => it.id + isOwned('skin', it.id) + isEquipped('skin', it.id)).join();
  if (SC.sig !== sig) {
    SC.sig = sig; SC.ids = list.map(it => it.id);
    $('#sc-track').innerHTML = list.map(it => {
      const owned = isOwned('skin', it.id), eq = isEquipped('skin', it.id);
      return `<article class="sc-slide" data-id="${it.id}" style="${stageVars(it)}">
        <span class="hm-rays" aria-hidden="true"></span><span class="hm-spot is-l" aria-hidden="true"></span><span class="hm-spot is-r" aria-hidden="true"></span>
        <div class="hm-char">${charHTML(it)}</div>
        <span class="sc-info">
          <span class="rar-pill r-mythic">${it.season && !owned ? `Noël · encore ${seasonDays(it)} j` : 'Mythique'}</span>
          <b class="sc-name gv">${esc(it.name)}</b>
          <span class="sc-cta">${eq ? 'Tu le portes' : owned ? 'Le porter' : `Découvrir · ${skinPriceTag(it)}`}</span>
        </span>
      </article>`;
    }).join('');
    $('#sc-dots').innerHTML = list.map((_, k) => `<button type="button" data-sc="${k}" aria-label="Skin ${k + 1}"></button>`).join('');
    SC.i = 0; $('#sc-track').scrollLeft = 0;
  }
  scDots(); scLive();
  clearInterval(SC.timer);
  if (!REDUCED) SC.timer = setInterval(() => {
    if (currentScreen() !== 'shop') { clearInterval(SC.timer); return; }
    if (SC.hold > Date.now() || document.body.classList.contains('has-sv') || window.scrollY > 320) return;
    scGo((SC.i + 1) % SC.ids.length);
  }, 7000);
}
function scGo(k) { const t = $('#sc-track'); SC.i = k; t.scrollTo({ left: k * t.clientWidth, behavior: REDUCED ? 'auto' : 'smooth' }); scDots(); scLive(520); }
function scDots() { $$('#sc-dots button').forEach((b, k) => b.classList.toggle('is-on', k === SC.i)); }
// Seul le skin affiché est vivant ; les autres restent en image
function scLive(delay = 160) {
  clearTimeout(SC.t);
  SC.t = setTimeout(() => {
    if (currentScreen() !== 'shop' || document.body.classList.contains('has-sv')) return;
    const s = $$('#sc-track .sc-slide')[SC.i], it = s && itemOf('skin', s.dataset.id);
    if (it) mountChar($('.hm-char', s), it, { stage: stageOf(it)[0], touch: false, delay: 0 });
  }, delay);
}

/* ===== Packs du moment : renouvelés chaque lundi ===== */
const weekKey = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return dayKey(d); };
const msToMonday = () => { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); while (m.getDay() !== 1) m.setDate(m.getDate() + 1); return m - n; };
const VALUE = { booster: 500, gold: 700, x2: JOKERS.x2.price, steal: JOKERS.steal.price };
function bundleList() {
  const w = hashStr(`bundle-${weekKey()}`), out = [];
  const pick = arr => arr.length ? arr[w % arr.length] : null;
  if (!(store.bundles || []).includes('starter')) out.push({ id: 'starter', name: 'Pack Starter', kicker: 'Une seule fois', cls: 'b-starter', give: { boosters: 3, jokers: { x2: 2, steal: 1 } }, price: 900 });
  const epic = pick(COSMETICS.skin.filter(it => it.rarity === 'epic' && it.price && !isOwned('skin', it.id)));
  if (epic) out.push({ id: `star-${epic.id}`, name: 'Pack Rockstar', kicker: 'Cette semaine', cls: 'b-rock', skin: epic.id, give: { gold: 1, jokers: { x2: 1 } }, price: Math.round((epic.price + 700) * .7 / 50) * 50 });
  const prem = pick(COSMETICS.skin.filter(it => it.premium && !isOwned('skin', it.id)));
  if (prem) out.push({ id: `legend-${prem.id}`, name: 'Pack Légende', kicker: 'Cette semaine', cls: 'b-legend', skin: prem.id, give: { gold: 2, jokers: { x2: 2, steal: 1 } }, price: Math.round((prem.price + 1400) * .72 / 50) * 50 });
  // Trio mythique : trois skins que tu n'as pas, renouvelés chaque lundi (en euros, sur le site)
  const free = COSMETICS.skin.filter(it => it.eur === 499 && !isOwned('skin', it.id)).sort((a, b2) => hashStr(a.id + weekKey()) - hashStr(b2.id + weekKey())).slice(0, 3);
  if (coinShopOn() && free.length === 3) out.unshift({ id: 'trio', name: 'Trio mythique', kicker: 'Cette semaine', cls: 'b-trio', trio: free.map(it => it.id), give: {}, eur: 999, eurOld: 1497 });
  out.forEach(b => {
    if (b.eur) { b.off = Math.round((1 - b.eur / b.eurOld) * 100); return; }
    const g = b.give;
    b.value = (b.skin ? itemOf('skin', b.skin).price : 0) + (g.boosters || 0) * VALUE.booster + (g.gold || 0) * VALUE.gold + (g.jokers?.x2 || 0) * VALUE.x2 + (g.jokers?.steal || 0) * VALUE.steal;
    b.off = Math.round((1 - b.price / b.value) * 100);
  });
  return out;
}
function bundleChips(b) {
  if (b.trio) return b.trio.map(id => `<span class="bc">${esc(itemOf('skin', id).name)}</span>`).join('');
  const g = b.give, c = [];
  if (b.skin) c.push(`<span class="bc bc-skin">${ico('crown')}Skin ${esc(itemOf('skin', b.skin).name)}</span>`);
  if (g.gold) c.push(`<span class="bc">${ico('booster-gold')}${g.gold} Booster${g.gold > 1 ? 's' : ''} Or</span>`);
  if (g.boosters) c.push(`<span class="bc">${ico('booster')}${g.boosters} Boosters</span>`);
  if (g.jokers?.x2) c.push(`<span class="bc"><i class="mini-joker">×2</i>${g.jokers.x2} Joker${g.jokers.x2 > 1 ? 's' : ''} ×2</span>`);
  if (g.jokers?.steal) c.push(`<span class="bc"><i class="mini-joker">${ico('g-bolt')}</i>${g.jokers.steal} Voleur</span>`);
  return c.join('');
}
function bundleArt(b) {
  if (b.trio) return `<span class="b-trio-art">${b.trio.map(id => `<span>${charHTML(itemOf('skin', id))}</span>`).join('')}</span>`;
  if (b.skin) return `<span class="b-char">${charHTML(itemOf('skin', b.skin), { mood: 'happy' })}</span>${b.give.gold ? `<span class="b-pack">${ico('booster-gold')}</span>` : ''}`;
  return `<span class="b-packs">${ico('booster')}${ico('booster')}${ico('booster')}</span>`;
}
function renderBundles() {
  const list = bundleList();
  $('#sh-bundles').hidden = !list.length;
  $('#bundle-timer').textContent = passLike(msToMonday());
  $('#shop-bundles').innerHTML = list.map(b => `
    <button class="bundle ${b.cls}" type="button" data-bundle="${b.id}">
      <span class="b-off">−${b.off} %</span>
      <span class="b-art">${bundleArt(b)}</span>
      <span class="b-body">
        <small class="b-kicker">${b.kicker}</small>
        <b class="b-name">${b.name}</b>
        <span class="b-chips">${bundleChips(b)}</span>
        <span class="b-price"><s>${b.eur ? euro(b.eurOld) : fmt(b.value)}</s><span class="b-btn">${b.eur ? euro(b.eur) : `<i class="coin"></i>${fmt(b.price)}`}</span></span>
      </span>
    </button>`).join('');
}
const passLike = ms => { const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5); return d >= 1 ? `${d} j ${h} h` : hms(ms); };
function openBundle(id) {
  const b = bundleList().find(x => x.id === id); if (!b) return;
  IS = { bundle: b };
  $('#is-preview').innerHTML = `<span class="b-sheet-art">${bundleArt(b)}</span>`;
  const pill = $('#is-rarity');
  pill.className = 'rar-pill r-legendary';
  pill.textContent = `${b.name} · −${b.off} %`;
  $('#is-name').textContent = b.eur ? `${euro(b.eur)} au lieu de ${euro(b.eurOld)}` : `${fmt(b.price)} jetons au lieu de ${fmt(b.value)}`;
  $('#is-desc').innerHTML = `<span class="b-chips b-chips-sheet">${bundleChips(b)}</span>`;
  $('#is-lock').hidden = true;
  const btn = $('#is-action');
  btn.disabled = !b.eur && store.coins < b.price;
  if (btn.disabled) btn.textContent = `Il te manque ${fmt(b.price - store.coins)} jetons`;
  else btn.innerHTML = b.eur ? `Je prends · ${euro(b.eur)}` : `Je prends · <i class="coin"></i>${fmt(b.price)}`;
  $('#item-sheet').hidden = false;
}
function buyBundle() {
  const b = IS.bundle;
  if (b.eur) { buySkinEuro(itemOf('skin', b.trio[0]), `skins_${b.trio.join('-')}`); return; }
  if (!spendCoins(b.price)) { toast('Pas assez de jetons'); return; }
  if (b.skin) own('skin', b.skin);
  if (b.id === 'starter') store.bundles = [...(store.bundles || []), 'starter'];
  grantReward(b.give);
  sfx.fanfare(); buzz([30, 60, 30]); confetti(70);
  closeItem();
  showReward({ kicker: b.name, title: 'Pack débloqué !', reward: b.skin ? { item: `skin:${b.skin}` } : b.give, extra: b.skin ? rewardParts(b.give).join(' · ') : '' });
  renderShop(); renderBadges();
}
// Rayons : défilement vers la section et onglet actif qui suit la lecture
const shopTopOffset = () => ($('#screen-shop .topbar')?.offsetHeight || 0) + ($('#shop-nav')?.offsetHeight || 0) + 8;
function shopNavTo(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const go = () => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - shopTopOffset(), behavior: REDUCED ? 'auto' : 'smooth' });
  go(); clearTimeout(shopNavTo.t); shopNavTo.t = setTimeout(() => { if (currentScreen() === 'shop' && Math.abs(el.getBoundingClientRect().top - shopTopOffset()) > 14) go(); }, 750);   // des images ont pu se charger en chemin
}
function shopNavSync() {
  if (currentScreen() !== 'shop') return;
  const nav = $('#shop-nav'), lim = shopTopOffset() + 30;
  let cur = 'sh-top';
  $$('button', nav).forEach(b => { const el = document.getElementById(b.dataset.go); if (el && !el.hidden && el.getClientRects().length && el.getBoundingClientRect().top <= lim) cur = b.dataset.go; });
  $$('button', nav).forEach(b => { const on = b.dataset.go === cur; if (on !== (b.getAttribute('aria-current') === 'true')) { b.setAttribute('aria-current', String(on)); if (on) nav.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' }); } });
}

/* Jetons en vrai argent (Stripe) — prix fixés côté serveur, affichés ici */
const COIN_PACKS = [
  { id: 'p500', coins: 500, price: '0,99 €' },
  { id: 'p1200', coins: 1200, price: '1,99 €', tag: '+20 %' },
  { id: 'p3000', coins: 3000, price: '4,99 €', tag: 'Populaire', hot: true },
  { id: 'p6500', coins: 6500, price: '9,99 €', tag: 'Meilleure offre' },
];
let coinBusy = null;
// Dans l'app native, les achats passent par les stores : la vente se fait sur le site web.
const coinShopOn = () => window.POMPE.ventes && !window.PompeNative && !!window.PompeAuth?.ready;
function renderCoinShop() {
  $('#coin-shop').hidden = !coinShopOn();
  if (!coinShopOn()) return;
  $('#shop-coins').innerHTML = COIN_PACKS.map((c, k) => `
    <button class="cpk${c.hot ? ' is-hot' : ''}${coinBusy === c.id ? ' is-busy' : ''}" type="button" data-coins="${c.id}"${coinBusy ? ' disabled' : ''}>
      ${c.tag ? `<span class="cpk-tag">${c.tag}</span>` : ''}
      <span class="cpk-art cpk-${k + 1}">${'<i class="coin"></i>'.repeat(Math.min(4, k + 1))}</span>
      <b>${fmt(c.coins)}</b><small>jetons</small>
      <span class="cpk-price">${coinBusy === c.id ? 'Patiente…' : c.price}</span>
    </button>`).join('');
  $('#coin-note').textContent = window.PompeAuth?.user ? 'Paiement par carte, Apple Pay ou Google Pay. Les jetons sont liés à ton compte.' : 'Connecte-toi pour acheter des jetons : ils seront liés à ton compte.';
}
const PAY_ERR = { not_configured: 'Le paiement n’est pas encore activé. Reviens bientôt !', auth: 'Reconnecte-toi pour acheter.', network: 'Pas de connexion internet.', owned: 'Tu as déjà acheté ce skin : il est sur ton compte.', season: 'Ce skin de saison n’est plus en vente.' };
async function buyCoinPack(id) {
  const A = window.PompeAuth;
  if (coinBusy || !coinShopOn()) return;
  if (!A.user) { toast('Connecte-toi pour acheter des jetons'); showAuth(); return; }
  coinBusy = id; renderCoinShop(); sfx.tap();
  try {
    save(); A.pushSave(store, true);
    const { url } = await A.buyCoins(id, location.href.split(/[?#]/)[0]);
    if (!url) throw new Error('stripe');
    location.href = url;
    setTimeout(() => { coinBusy = null; if (currentScreen() === 'shop') renderCoinShop(); }, 8000);
  } catch (e) {
    coinBusy = null; renderCoinShop();
    toast(PAY_ERR[e.message] || 'Le paiement n’a pas pu démarrer. Réessaie dans un instant.');
  }
}
// Retour de Stripe (?pay=ok&session_id=…) et achats payés pas encore encaissés
// (gardé en sessionStorage : la synchro cloud peut recharger la page avant l'encaissement)
const PAY_KEY = 'pompelup_pay';
const PAY_RETURN = (() => {
  const q = new URLSearchParams(location.search);
  if (q.get('pay')) {
    const r = { st: q.get('pay'), id: q.get('session_id') };
    history.replaceState(null, '', location.pathname + location.hash);
    try { if (r.st === 'ok') sessionStorage.setItem(PAY_KEY, JSON.stringify(r)); } catch (e) {}
    return r;
  }
  try { return JSON.parse(sessionStorage.getItem(PAY_KEY) || 'null'); } catch (e) { return null; }
})();
let claimingCoins = false;
async function claimCoinPurchases() {
  const A = window.PompeAuth;
  if (!A?.user || claimingCoins) return;
  claimingCoins = true;
  try {
    if (PAY_RETURN?.st === 'ok' && PAY_RETURN.id && !PAY_RETURN.done) {
      PAY_RETURN.done = true;
      try { sessionStorage.removeItem(PAY_KEY); } catch (e) {}
      // Le webhook peut arriver avant ou après : on confirme nous-mêmes, puis on réessaie un peu
      for (let k = 0; k < 4; k++) {
        try { if ((await A.confirmPurchase(PAY_RETURN.id))?.paid) break; } catch (e) {}
        await new Promise(r => setTimeout(r, 1500));
      }
    }
    // Pass Or acheté en vrai argent : activé pour la saison en cours
    const passes = await A.claimPass().catch(() => 0);
    if (passes > 0) {
      const P = passState(); P.gold = true; save(); A.pushSave(store, true);
      sfx.fanfare(); confetti(70, ['#FFC800', '#FF9600', '#FFFFFF', '#1CB0F6']);
      showReward({ kicker: 'Achat confirmé', title: 'Pass Or débloqué !', reward: {}, visual: `<span class="tt-badge is-big">${ico('crown')}</span>`, extra: 'Toutes les récompenses Or de la saison sont à toi.' });
      refreshScreen();
    }
    // Skins mythiques payés en euros : ajoutés s'ils manquent (nouvel achat ou nouvel appareil)
    const fresh = (await A.paidSkins().catch(() => [])).filter(id => itemOf('skin', id) && !isOwned('skin', id));
    if (fresh.length) {
      fresh.forEach(id => own('skin', id)); equipItem('skin', fresh[0]); A.pushSave(store, true); renderBadges();
      if (PAY_RETURN?.st === 'ok') { let k = 0; const next = () => { const id = fresh[k++]; if (!id) { refreshScreen(); return; } revealSkin(id, 'Merci !'); SV.after = next; }; next(); }
      else { toast(`${plural(fresh.length, 'skin retrouvé', 'skins retrouvés')} sur ton compte`); refreshScreen(); }
    }
    const coins = await A.claimPurchases();
    if (coins > 0) {
      grantReward({ coins });
      A.pushSave(store, true);
      sfx.fanfare(); buzz([30, 60, 30]); confetti(60);
      showReward({ kicker: 'Achat confirmé', title: 'Merci pour ton soutien !', reward: { coins } });
      refreshScreen();
    } else if (PAY_RETURN?.st === 'ok' && !passes && !fresh.length) toast('Paiement reçu : ton achat arrive dans quelques instants');
  } catch (e) {
    if (PAY_RETURN?.st === 'ok') toast('Paiement reçu : tes jetons seront ajoutés à ta prochaine connexion');
  } finally { claimingCoins = false; }
}
if (PAY_RETURN?.st === 'cancel') setTimeout(() => toast('Paiement annulé : aucun montant débité'), 800);

/* Jokers en boutique */
function renderJokerShop() {
  $('#shop-jokers').innerHTML = Object.entries(JOKERS).map(([k, j]) => `
    <button class="row jk-row${SHOP_CONFIRM === `jk:${k}` ? ' is-confirm' : ''}" type="button" data-joker="${k}">
      ${jokerArt(k)}<span class="row-txt"><b>${j.name} <em class="jk-own">${store.jokers[k] || 0} en stock</em></b><small>${j.desc}</small></span>
      <span class="price-btn">${SHOP_CONFIRM === `jk:${k}` ? 'Confirmer' : `<i class="coin"></i>${fmt(j.price)}`}</span>
    </button>`).join('');
}
// Achat en deux temps : un premier appui arme, le second confirme
let SHOP_CONFIRM = null, shopConfirmTimer = null;
function armConfirm(key, rerender) {
  SHOP_CONFIRM = key;
  clearTimeout(shopConfirmTimer);
  shopConfirmTimer = setTimeout(() => { SHOP_CONFIRM = null; rerender(); }, 3500);
  sfx.tap();
  rerender();
}
function buyJoker(k) {
  const j = JOKERS[k];
  if (SHOP_CONFIRM !== `jk:${k}`) return armConfirm(`jk:${k}`, renderJokerShop);
  SHOP_CONFIRM = null;
  if (!spendCoins(j.price)) { toast('Pas assez de jetons'); renderJokerShop(); return; }
  store.jokers[k] = (store.jokers[k] || 0) + 1;
  save();
  sfx.booster(); buzz([20, 30, 20]);
  toast(`${j.name} ajouté ! (${store.jokers[k]} en stock)`);
  renderJokerShop();
}

/* Vinyles à l'unité, avec recherche */
const VINYL_PRICE = { common: 1000, rare: 1000, epic: 5000, legendary: 10000 };
const VS = { q: '', r: 'all', shown: 30 };
const SEARCH_KEY = new Map(VINYLS.map(s => [s.id, normalize(`${s.title} ${s.artist}`)]));
function searchSongs(q, ids) {
  const words = normalize(q).split(' ').filter(Boolean);
  const src = ids ? ids.map(id => SONG.get(id)).filter(Boolean) : VINYLS;
  if (!words.length) return src.slice();
  return src.filter(s => { const k = SEARCH_KEY.get(s.id); return words.every(w => k.includes(w)); })
    .sort((a, b) => (normalize(a.title).startsWith(words[0]) ? 0 : 1) - (normalize(b.title).startsWith(words[0]) ? 0 : 1));
}
function renderVinylShop() {
  $('#vs-rar').innerHTML = [['all', 'Tous'], ...RARITIES.slice().reverse().map(r => [r, V_NAMES[r]])]
    .map(([k, label]) => `<button class="rf ${k === 'all' ? '' : `ct r-${k}`}" type="button" role="radio" data-r="${k}" aria-checked="${VS.r === k}">${k === 'all' ? '' : '<i></i>'}${label}</button>`).join('');
  let list = searchSongs(VS.q).filter(s => VS.r === 'all' || RARITY.get(s.id) === VS.r);
  // Sans recherche : d'abord ce qui manque, les plus rares en tête
  if (!VS.q) list.sort((a, b) => (!!store.coll[a.id] - !!store.coll[b.id]) || (RANK[RARITY.get(b.id)] - RANK[RARITY.get(a.id)]) || (hashStr(a.id + dayKey()) - hashStr(b.id + dayKey())));
  const shown = list.slice(0, VS.shown);
  $('#vs-results').innerHTML = shown.length ? shown.map(s => {
    const r = RARITY.get(s.id), own = !!store.coll[s.id], arm = SHOP_CONFIRM === `v:${s.id}`;
    return `<button class="vsi ct r-${r}${own ? ' is-owned' : ''}${arm ? ' is-confirm' : ''}" type="button" data-vid="${s.id}">
      <span class="vsi-stage">${lpHTML(s, { r })}</span>
      <span class="vsi-txt"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span>
      <span class="vsi-rar">${V_DISC[r]}</span>
      <span class="vsi-price">${own ? `${ico('g-check')}Possédé` : arm ? 'Confirmer' : `<i class="coin"></i>${fmt(VINYL_PRICE[r])}`}</span>
    </button>`;
  }).join('') : `<p class="vs-empty">Aucun vinyle ne correspond à « ${esc(VS.q)} ».</p>`;
  $('#vs-more').hidden = list.length <= shown.length;
  $('#vs-more').textContent = `Voir plus (${list.length - shown.length})`;
  $$('#vs-results .vsi').forEach(t => { const s = SONG.get(t.dataset.vid); if (s && !knownArt(s.id)) queueArt(s, a => fillCover(t, a)); });
}
function buyVinyl(id) {
  const s = SONG.get(id); if (!s) return;
  if (store.coll[id]) { openVinyl(id); return; }
  const r = RARITY.get(id), price = VINYL_PRICE[r];
  if (SHOP_CONFIRM !== `v:${id}`) return armConfirm(`v:${id}`, renderVinylShop);
  SHOP_CONFIRM = null;
  if (!spendCoins(price)) { toast('Pas assez de jetons'); renderVinylShop(); return; }
  store.coll[id] = { n: 1, t: Date.now(), seen: false };
  save();
  sfx.booster(); buzz([30, 40, 30]);
  showReward({ kicker: V_DISC[r], title: s.title, reward: {}, visual: `<span class="rw-lp">${lpHTML(s, { r, big: true, cls: 'is-drop' })}</span>`, extra: `${s.artist} rejoint ton mur` });
  renderVinylShop();
  checkAchievements();
}

/* ================= MON MUR (personnalisation du salon) ================= */
const ROOM_WALLS = [
  { id: 'peach', name: 'Pêche', bg: '#F6DCC3', alt: '#F1D2B5' },
  { id: 'mint', name: 'Menthe', bg: '#D5EFE3', alt: '#C6E7D8' },
  { id: 'lilac', name: 'Lilas', bg: '#E6DDF7', alt: '#DACFF2' },
  { id: 'sky', name: 'Ciel', bg: '#D6EAF8', alt: '#C7E0F3' },
  { id: 'rose', name: 'Rose', bg: '#FADCE6', alt: '#F5CCDA' },
  { id: 'night', name: 'Nuit', bg: '#3B3355', alt: '#352E4D' },
];
const ROOM_COUCHES = [
  { id: 'teal', name: 'Canard', c: ['#45AE9F', '#2F8A7E', '#256F66'] },
  { id: 'mustard', name: 'Moutarde', c: ['#F2C14E', '#D9A12E', '#B98420'] },
  { id: 'berry', name: 'Framboise', c: ['#E2588C', '#C23D72', '#9E2C5C'] },
  { id: 'violet', name: 'Violet', c: ['#9B7BFF', '#7B5CFF', '#5E43D6'] },
  { id: 'denim', name: 'Denim', c: ['#5C8BD6', '#406FBA', '#2F5797'] },
  { id: 'cream', name: 'Crème', c: ['#F3E7D3', '#E2D0B3', '#C9B392'] },
];
const ROOM_FRAMES = [
  { id: 'wood', name: 'Bois', c: '#7A4B2A' },
  { id: 'gold', name: 'Doré', c: '#D4A23A' },
  { id: 'black', name: 'Noir', c: '#26222E' },
  { id: 'white', name: 'Blanc', c: '#FFFFFF' },
  { id: 'pink', name: 'Pop', c: '#FF4FA3' },
];
const byIdOr = (arr, id) => arr.find(x => x.id === id) || arr[0];
function applyRoomStyle() {
  const R = store.room, w = byIdOr(ROOM_WALLS, R.wall), c = byIdOr(ROOM_COUCHES, R.couch), f = byIdOr(ROOM_FRAMES, R.frame), el = $('#room');
  el.style.setProperty('--wall', w.bg); el.style.setProperty('--wall-alt', w.alt);
  el.style.setProperty('--couch-a', c.c[0]); el.style.setProperty('--couch-b', c.c[1]); el.style.setProperty('--couch-c', c.c[2]);
  el.style.setProperty('--frame', f.c);
  el.classList.toggle('is-dark', w.id === 'night');
}
const roomPins = () => { const p = (store.room.pins || []).slice(0, 6); while (p.length < 6) p.push(null); return p.map(id => id && store.coll[id] && SONG.has(id) ? id : null); };
const RM = { tab: 'pins', slot: 0, q: '' };
function openRoom() {
  if (!ownedIds().length) { toast('Ouvre un booster pour avoir des vinyles à accrocher'); return; }
  RM.slot = Math.max(0, roomPins().indexOf(null));
  renderRoomSheet();
  $('#room-sheet').hidden = false;
  sfx.pop();
}
function closeRoom() { $('#room-sheet').hidden = true; renderCollection(); }
function renderRoomSheet() {
  $$('#rm-tabs button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.rt === RM.tab)));
  ['pins', 'wall', 'couch', 'frame'].forEach(k => { $(`#rm-${k}`).hidden = RM.tab !== k; });
  if (RM.tab === 'pins') {
    const pins = roomPins();
    $('#rm-slots').innerHTML = pins.map((id, k) => `<button class="rm-slot${k === RM.slot ? ' is-on' : ''}" type="button" data-slot="${k}" aria-label="Cadre ${k + 1}">${id ? coverHTML(SONG.get(id)) : `<span class="rm-auto">Auto</span>`}${id ? `<i class="rm-x" data-unpin="${k}" aria-label="Retirer">${ico('g-close')}</i>` : ''}</button>`).join('');
    const list = searchSongs(RM.q, ownedIds()).sort((a, b) => RANK[RARITY.get(b.id)] - RANK[RARITY.get(a.id)]).slice(0, 60);
    $('#rm-list').innerHTML = list.length ? list.map(s => `<button class="rm-v ct r-${RARITY.get(s.id)}${pins.includes(s.id) ? ' is-pinned' : ''}" type="button" data-pin="${s.id}"><span class="rm-v-cover">${coverHTML(s)}</span><span class="rm-v-t"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span></button>`).join('') : '<p class="vs-empty">Aucun vinyle trouvé dans ta collection.</p>';
    $$('#rm-list .rm-v, #rm-slots .rm-slot').forEach(t => { const id = t.dataset.pin || pins[+t.dataset.slot]; const s = id && SONG.get(id); if (s && !knownArt(s.id)) queueArt(s, a => fillCover(t, a)); });
  } else {
    const [arr, key] = RM.tab === 'wall' ? [ROOM_WALLS, 'wall'] : RM.tab === 'couch' ? [ROOM_COUCHES, 'couch'] : [ROOM_FRAMES, 'frame'];
    $(`#rm-${RM.tab}`).innerHTML = arr.map(x => {
      const sw = key === 'wall' ? `background:repeating-linear-gradient(90deg, ${x.bg} 0 12px, ${x.alt} 12px 14px)` : key === 'couch' ? `background:linear-gradient(${x.c[0]}, ${x.c[2]})` : `background:#FFFDF8;box-shadow:inset 0 0 0 6px ${x.c}`;
      return `<button class="rm-sw${store.room[key] === x.id ? ' is-on' : ''}" type="button" data-sw="${key}:${x.id}"><i style="${sw}"></i><span>${x.name}</span></button>`;
    }).join('');
  }
}
function pinVinyl(id) {
  const pins = roomPins(), was = pins.indexOf(id);
  if (was >= 0) pins[was] = pins[RM.slot];
  pins[RM.slot] = id;
  store.room.pins = pins;
  const next = pins.indexOf(null);
  if (next >= 0) RM.slot = next;
  save(); sfx.pop(); buzz(15);
  renderRoomSheet();
}

function claimGift() {
  if (store.gift === dayKey()) { toast(`Prochain coffre dans ${hms(msToMidnight())}`); return; }
  store.gift = dayKey();
  grantReward({ coins: 50 });
  sfx.booster(); buzz([30, 40, 30]);
  showReward({ kicker: 'Coffre du jour', title: 'Merci d’être là !', reward: { coins: 50 } });
  renderShop();
  renderBadges();
}

/* ================= VESTIAIRE : un skin en grand, vivant =================
   Glisser = le faire tourner, toucher = le faire danser. Les vignettes du bas passent d'un skin à l'autre. */
const SV = { ids: [], id: null, arm: null, armT: null, busy: false };
const euro = cents => `${(cents / 100).toFixed(2).replace('.', ',')} €`;
const canEuro = it => !!it.eur && coinShopOn();
const skinPrice = it => { const d = dealOfTheDay(); return d && d.kind === 'skin' && d.it.id === it.id ? d.price : it.price; };
const skinPriceTag = it => canEuro(it) ? euro(it.eur) : `<i class="coin"></i>${fmt(skinPrice(it))}`;
// À toi d'abord (le skin porté en tête), puis du plus rare au plus simple
const skinList = () => COSMETICS.skin.filter(it => isOwned('skin', it.id) || onSale(it)).map(it => ({ it, k: isEquipped('skin', it.id) ? 100 : isOwned('skin', it.id) ? 50 + RANK[it.rarity] : RANK[it.rarity] + (it.season ? .5 : 0) })).sort((a, b) => b.k - a.k).map(x => x.it.id);
function openSkin(id, ids) {
  if (!itemOf('skin', id)) return;
  SV.ids = ids && ids.length ? ids : skinList(); SV.arm = null;
  if (!SV.ids.includes(id)) SV.ids.unshift(id);
  const v = $('#skin-view');
  v.className = 'sv'; v.hidden = false; document.body.classList.add('has-sv');
  $('#sv-strip').innerHTML = SV.ids.map(k => { const it = itemOf('skin', k); return `<button class="sv-th r-${it.rarity}" type="button" data-id="${k}" aria-label="${esc(it.name)}">${charHTML(it, { head: true })}</button>`; }).join('');
  svShow(id, true);
  kbFocus($('#sv-close'));
}
function svShow(id, first) {
  const it = itemOf('skin', id), v = $('#skin-view');
  SV.id = id; SV.arm = null;
  paintStage(v, it);
  v.dataset.r = it.rarity;
  mountChar($('#sv-char'), it, { accs: it.kind === 'human' && isEquipped('skin', id) ? myAccs() : it.acc || {}, stage: stageOf(it)[0], delay: first ? 60 : 160 });
  const pill = $('#sv-rar'); pill.className = `rar-pill r-${it.rarity}`; pill.textContent = R_NAME[it.rarity];
  const end = it.season && !isOwned('skin', id) ? seasonDays(it) : 0;
  $('#sv-season').hidden = !end; $('#sv-season').textContent = end ? `${SEASONS[it.season].name} · encore ${plural(end, 'jour', 'jours')}` : '';
  $('#sv-name').textContent = it.name;
  $('#sv-desc').textContent = it.desc || '';
  $('#sv-perks').innerHTML = it.rarity === 'mythic' ? [['note', 'Danse', it.dn], ['sparkle', 'Victoire', it.fxn], ['star', 'Scène', 'à ses couleurs']].map(([i, a, b]) => `<li>${ico(i)}<span><small>${a}</small>${esc(b)}</span></li>`).join('') : '';
  $('#sv-perks').hidden = it.rarity !== 'mythic';
  svActions();
  $$('#sv-strip .sv-th').forEach(b => { const on = b.dataset.id === id; b.classList.toggle('is-on', on); if (on) b.scrollIntoView({ behavior: first || REDUCED ? 'auto' : 'smooth', inline: 'center', block: 'nearest' }); });
}
function svActions() {
  const it = itemOf('skin', SV.id), owned = isOwned('skin', it.id), eq = isEquipped('skin', it.id), price = skinPrice(it), lock = !owned && !it.price ? unlockInfo('skin', it.id) : null;
  $$('#sv-strip .sv-th').forEach(b => { b.classList.toggle('is-mine', isOwned('skin', b.dataset.id)); b.classList.toggle('is-worn', isEquipped('skin', b.dataset.id)); });
  $('#sv-lock').hidden = !lock;
  if (lock) { $('#sv-lock-txt').textContent = `Succès « ${lock.ach.name} » : ${lock.text} (${fmt(lock.v)}/${fmt(lock.n)})`; $('#sv-lock-fill').style.width = `${lock.v / lock.n * 100}%`; }
  const B = (act, cls, html, sub = '') => `<button class="btn ${cls}" type="button" data-sv="${act}"><span>${html}</span>${sub ? `<small>${sub}</small>` : ''}</button>`, miss = price - store.coins;
  let h;
  if (eq) h = B('close', 'btn-outline is-worn', `${ico('g-check')}Tu le portes`);
  else if (owned) h = B('equip', 'btn-green', 'Le porter');
  else if (!it.price) h = B('unlock', 'btn-fun', it.unlock === 'pass' ? 'Voir le Pass' : 'Voir mes succès');
  else {
    const coins = B('coins', canEuro(it) ? 'btn-outline' : 'btn-green', SV.arm === it.id ? 'Confirmer ?' : `<i class="coin"></i>${fmt(price)}`, miss > 0 ? `il te manque ${fmt(miss)}` : canEuro(it) ? 'avec tes jetons' : '');
    h = canEuro(it) ? B('euro', 'btn-yellow', SV.busy ? 'Patiente…' : euro(it.eur), 'paiement sécurisé') + coins : coins;
  }
  $('#sv-actions').innerHTML = h;
}
function svStep(d) { const n = SV.ids.length; svShow(SV.ids[(SV.ids.indexOf(SV.id) + d + n) % n]); sfx.tap(); }
function closeSkin() {
  const v = $('#skin-view'); if (v.hidden) return;
  $('#sv-char')._live?.stop(); $('#sv-char').dataset.sig = ''; clearTimeout($('#sv-char')._wait); $('#sv-char')._wait = null;
  clearTimeout(SV.t); v.hidden = true; document.body.classList.remove('has-sv');
  refreshScreen(); if (currentScreen() === 'collection') renderCollection();
  const after = SV.after; SV.after = null; if (after) setTimeout(after, 200);
}
function svAct(act) {
  const it = itemOf('skin', SV.id); if (!it) return;
  if (act === 'close') return closeSkin();
  if (act === 'equip') { equipItem('skin', it.id); sfx.pop(); buzz(20); $('#sv-char')._live?.play(it.dance || 'groove', 8); danceSound(); svActions(); return; }
  if (act === 'unlock') { closeSkin(); if (it.unlock === 'pass') show('pass'); else { PF_TAB = 'ach'; show('profile'); } return; }
  if (act === 'euro') return buySkinEuro(it);
  if (act === 'coins') {
    const price = skinPrice(it);
    if (store.coins < price) { toast(`Il te manque ${fmt(price - store.coins)} jetons`); if (coinShopOn() && !canEuro(it)) { closeSkin(); show('shop'); requestAnimationFrame(() => shopNavTo('coin-shop')); } return; }
    if (SV.arm !== it.id) { SV.arm = it.id; svActions(); sfx.tap(); clearTimeout(SV.armT); SV.armT = setTimeout(() => { SV.arm = null; if (!$('#skin-view').hidden) svActions(); }, 3200); return; }
    if (!spendCoins(price)) return;
    own('skin', it.id); equipItem('skin', it.id); renderBadges();
    revealSkin(it.id, 'Nouveau skin');
  }
}
// Achat direct en euros (Stripe) : le skin est lié au compte et revient sur tous les appareils
async function buySkinEuro(it, pack = `skin_${it.id}`) {
  const A = window.PompeAuth;
  if (SV.busy || !canEuro(it)) return;
  if (!A.user) { toast('Connecte-toi : ton skin sera lié à ton compte'); closeSkin(); closeItem(); showAuth(); return; }
  SV.busy = true; if (!$('#skin-view').hidden) svActions(); sfx.tap();
  try {
    save(); A.pushSave(store, true);
    const { url } = await A.buyCoins(pack, location.href.split(/[?#]/)[0]);
    if (!url) throw new Error('stripe');
    location.href = url;
  } catch (e) { toast(PAY_ERR[e.message] || 'Le paiement n’a pas pu démarrer. Réessaie dans un instant.'); if (e.message === 'owned') claimCoinPurchases(); }
  finally { setTimeout(() => { SV.busy = false; if (!$('#skin-view').hidden) svActions(); }, 2500); }
}
// Grande révélation : silhouette dans le noir, flash, puis le skin fait son entrée
function revealSkin(id, kicker = 'Nouveau skin') {
  const it = itemOf('skin', id), v = $('#skin-view'), host = $('#sv-char');
  if ($('#skin-view').hidden) { SV.ids = [id]; $('#sv-strip').innerHTML = ''; v.hidden = false; document.body.classList.add('has-sv'); svShow(id, true); } else svShow(id);
  v.className = 'sv is-reveal is-dark'; clearTimeout(SV.t);
  $('#sv-rv-k').textContent = `${kicker} · ${R_NAME[it.rarity]}`; $('#sv-rv-n').textContent = it.name;
  $('#sv-rv-wear').hidden = isEquipped('skin', id);
  sfx.charge(1300); buzz([15, 90, 20, 90, 25, 90, 30]);
  SV.t = setTimeout(() => {
    v.classList.remove('is-dark'); v.classList.add('is-flash');
    sfx.reveal('legendary'); buzz([40, 60, 90]); confetti(90, [...stageOf(it).slice(0, 2), '#FFD23F', '#FFFFFF', '#FF4FA3']);
    host._live?.play('victory', 4); setTimeout(() => { if (!v.hidden) { host._live?.play(it.dance || 'groove', 12); danceSound(12); } }, 2200);
  }, REDUCED ? 100 : 1400);
}

/* Fiche article (accessoires, vinyles de platine, boosters) */
let IS = null;
function openItem(kind, id) {
  const it = itemOf(kind, id);
  if (!it) return;
  if (kind === 'skin') { openSkin(id); return; }
  const deal = dealOfTheDay();
  const price = deal && deal.kind === kind && deal.it.id === id ? deal.price : it.price;
  IS = { kind, id, price };
  $('#is-preview').innerHTML = itemPreviewHTML(kind, it);
  const pill = $('#is-rarity');
  pill.className = `rar-pill r-${it.rarity}`;
  pill.textContent = `${R_NAME[it.rarity]} · ${kind === 'acc' ? `Accessoire ${window.PompeChar.SLOTS[it.slot].toLowerCase()}` : KIND_NAME[kind]}`;
  $('#is-name').textContent = it.name;
  $('#is-desc').textContent = it.desc || (kind === 'acc' ? `Se porte avec tous les skins. Un seul accessoire par emplacement (${window.PompeChar.SLOTS[it.slot].toLowerCase()}).` : '');
  const lock = !isOwned(kind, id) && !it.price ? unlockInfo(kind, id) : null;
  $('#is-lock').hidden = !lock;
  if (lock) {
    $('#is-lock-txt').textContent = `Succès « ${lock.ach.name} » : ${lock.text} (${fmt(lock.v)}/${fmt(lock.n)})`;
    $('#is-lock-fill').style.width = `${lock.v / lock.n * 100}%`;
  }
  renderItemAction();
  $('#item-sheet').hidden = false;
  kbFocus($('#is-action'));
}
function renderItemAction() {
  const { kind, id, price } = IS, btn = $('#is-action'), it = itemOf(kind, id);
  btn.disabled = false;
  if (kind === 'acc' && isEquipped(kind, id)) btn.textContent = 'Retirer';
  else if (isEquipped(kind, id)) { btn.textContent = 'Équipé'; btn.disabled = true; }
  else if (isOwned(kind, id)) btn.textContent = 'Équiper';
  else if (!it.price) btn.textContent = it.unlock === 'pass' ? 'Voir le Pass' : 'Voir mes succès';
  else if (store.coins < price) { btn.textContent = `Il te manque ${fmt(price - store.coins)} jetons`; btn.disabled = true; }
  else btn.innerHTML = `Acheter · <i class="coin"></i>${fmt(price)}`;
}
function itemAction() {
  const { kind, id, price } = IS, it = itemOf(kind, id);
  if (kind === 'acc' && isEquipped(kind, id)) {
    store.equip.acc[it.slot] = null;
    save(); applySkins(); sfx.tap();
    toast(`${it.name} retiré`);
  } else if (isOwned(kind, id)) {
    equipItem(kind, id);
    sfx.tap(); buzz(20);
    toast(`${it.name} équipé`);
  } else if (!it.price) {
    closeItem();
    if (it.unlock === 'pass') { show('pass'); return; }
    PF_TAB = 'ach';
    show('profile');
    return;
  } else {
    if (!spendCoins(price)) { toast('Pas assez de jetons'); return; }
    own(kind, id);
    equipItem(kind, id);
    sfx.reveal(it.rarity); buzz([30, 40, 60]);
    confetti(50);
    toast(`${it.name} acheté et équipé !`);
  }
  renderItemAction();
  refreshScreen();
}
function closeItem() { $('#item-sheet').hidden = true; IS = null; }
function openPack(id) {
  const p = PACKS.find(x => x.id === id);
  IS = { pack: p };
  $('#is-preview').innerHTML = packArt(p.id);
  const pill = $('#is-rarity');
  pill.className = `rar-pill r-${p.id === 'gold' ? 'legendary' : 'epic'}`;
  pill.textContent = p.id === 'gold' ? 'Premium' : 'Booster';
  $('#is-name').textContent = p.name;
  $('#is-desc').textContent = p.desc;
  $('#is-lock').hidden = true;
  const btn = $('#is-action');
  btn.disabled = store.coins < p.price;
  if (btn.disabled) btn.textContent = `Il te manque ${fmt(p.price - store.coins)} jetons`;
  else btn.innerHTML = `Acheter · <i class="coin"></i>${fmt(p.price)}`;
  $('#item-sheet').hidden = false;
}
function buyPack() {
  const p = IS.pack;
  if (!spendCoins(p.price)) { toast('Pas assez de jetons'); return; }
  grantReward(p.give);
  sfx.booster(); buzz([30, 40, 30]);
  closeItem();
  renderBadges();
  openBooster();
}

/* ================= RÉCOMPENSES ================= */
const rewardQueue = [];
let RW = null;
function showReward(opts) {
  rewardQueue.push(opts);
  if (!RW) nextReward();
}
const RW_K = () => 'Skin débloqué';
function nextReward() {
  RW = rewardQueue.shift() || null;
  const ov = $('#reward-overlay');
  if (!RW) { ov.hidden = true; return; }
  const r = RW.reward || {};
  if (r.item && r.item.startsWith('skin:')) { const id = r.item.slice(5); ov.hidden = true; RW = null; revealSkin(id, RW_K(r)); SV.after = nextReward; return; }
  let visual = r.jokers ? jokerArt(r.jokers.x2 ? 'x2' : 'steal', true) : `<span class="rw-coins"><i class="coin"></i>+${fmt(r.coins || 0)}</span>`, action = null;
  if (r.item) {
    const [k, id] = r.item.split(':');
    visual = itemPreviewHTML(k, itemOf(k, id));
    action = { label: 'Équiper', run: () => { equipItem(k, id); toast('Équipé !'); refreshScreen(); } };
  } else if (r.gold || r.boosters) {
    visual = packArt(r.gold ? 'gold' : 'std');
    action = { label: 'Ouvrir', run: () => openBooster() };
  }
  if (RW.visual) visual = RW.visual;
  RW.action = action;
  $('#rw-kicker').textContent = RW.kicker || 'Récompense';
  $('#rw-visual').innerHTML = visual;
  $('#rw-title').textContent = RW.title || '';
  $('#rw-sub').textContent = [rewardParts(r).join(' · '), RW.extra].filter(Boolean).join(' ');
  $('#rw-later').hidden = !action;
  $('.rw-actions').classList.toggle('is-single', !action);
  $('#rw-ok').textContent = action ? action.label : 'Super !';
  ov.hidden = false;
  confetti(40, ['#FFC800', '#58CC02', '#1CB0F6', '#FF9600']);
  kbFocus($('#rw-ok'));
}
function closeReward(run) {
  const act = RW?.action;
  $('#reward-overlay').hidden = true;
  RW = null;
  if (run && act) act.run();
  if (rewardQueue.length) setTimeout(nextReward, 200);
  refreshScreen();
}
function refreshScreen() {
  if (document.body.classList.contains('has-sv')) return;   // le vestiaire est ouvert : on rafraîchira en le fermant
  const s = currentScreen();
  if (s === 'home') renderHome();
  if (s === 'shop') renderShop();
  if (s === 'profile') renderProfile();
  if (s === 'results') renderResBooster();
  if (s === 'boosters') renderBoosters();
  renderCoins();
  renderBadges();
}

/* ================= MISSIONS ================= */
const MISSION_ICON = { found: 'note', combo: 'flame', fast5: 'clock', typeFound: 'keyboard', yearHit: 'clock', game: 'headphones', score: 'xp', catGame: 'target', noHint: 'bulb', dailyWin: 'mystery', opened: 'booster', fever: 'flame', folie: 'mystery', rider: 'heart', run: 'clock' };
let misTicker = null;
function renderMissionsSheet() {
  const M = ensureMissions();
  $('#ms-sub').textContent = `Nouvelles missions dans ${hms(msToMidnight())}`;
  $('#ms-list').innerHTML = M.list.map((m, i) => {
    const done = m.p >= m.target, pct = Math.round(m.p / m.target * 100);
    return `<div class="ms-item${m.claimed ? ' is-claimed' : done ? ' is-done' : ''}">
      ${ico(MISSION_ICON[m.ev] || 'xp', 'ms-ico')}
      <div><b>${esc(m.text)}</b><span class="ms-bar"><span class="bar"><span style="width:${pct}%"></span></span><small>${m.max ? fmt(m.p) : m.p} / ${m.max ? fmt(m.target) : m.target}</small></span></div>
      ${m.claimed ? ico('chest-open', 'ms-chest') : done ? `<button class="btn btn-sm btn-green ms-claim" type="button" data-i="${i}"><i class="coin"></i>+${m.reward}</button>` : ico('chest', 'ms-chest')}
    </div>`;
  }).join('');
  const allClaimed = M.list.every(m => m.claimed), bonus = $('#ms-bonus');
  bonus.disabled = !allClaimed || M.bonus;
  bonus.classList.toggle('is-ready', allClaimed && !M.bonus);
  $('#ms-bonus-txt').textContent = M.bonus ? 'Bonus récupéré' : allClaimed ? 'Touche pour récupérer ton booster !' : `Récupère les 3 missions (${M.list.filter(m => m.claimed).length}/3)`;
}
function openMissions() {
  renderMissionsSheet();
  $('#missions-sheet').hidden = false;
  clearInterval(misTicker);
  misTicker = setInterval(() => { if ($('#missions-sheet').hidden) clearInterval(misTicker); else $('#ms-sub').textContent = `Nouvelles missions dans ${hms(msToMidnight())}`; }, 1000);
}

/* ================= PROFIL ================= */
let PF_TAB = 'ach';
function renderTitles() {
  const done = achDone(), cur = myTitle(), total = ACHS.reduce((a, x) => a + x.tiers.length, 0);
  $('#tt-sub').textContent = `${done}/${total} succès récupérés. Chaque titre demande plus de succès.`;
  $('#tt-list').innerHTML = TITLES.map(([n, name]) => {
    const ok = done >= n, on = name === cur;
    return `<button class="tt-row${ok ? ' is-ok' : ''}${on ? ' is-on' : ''}" type="button" data-title="${esc(name)}"${ok ? '' : ' disabled'}>
      <span class="tt-badge">${ok ? ico('crown') : ico('g-lock')}</span>
      <span class="tt-txt"><b>${esc(name)}</b><small>${n ? `${n} succès` : 'Dès le début'}${ok ? '' : ` · encore ${n - done}`}</small>${ok ? '' : `<span class="bar bar-sm"><span style="width:${Math.round(done / n * 100)}%"></span></span>`}</span>
      <span class="tt-state">${on ? 'Porté' : ok ? 'Choisir' : ''}</span>
    </button>`;
  }).join('');
}
function renderProfile() {
  campFill($('#pf-camp'));
  const L = levelOf(store.xp);
  applySkins();
  const nameInput = $('#pf-name');
  if (document.activeElement !== nameInput) nameInput.value = store.name;
  $('#pf-title').textContent = myTitle();
  { const nx = TITLES.find(([n]) => achDone() < n); $('#pf-title-next').textContent = nx ? `Prochain titre : ${nx[0] - achDone()} succès` : 'Tous les titres débloqués !'; }
  $('#pf-level').textContent = L.lvl;
  $('#pf-level-fill').style.width = `${Math.round(L.pct * 100)}%`;
  $('#pf-level-txt').textContent = `${fmt(L.rest)} / ${fmt(L.need)} XP`;
  renderCoins();
  $('#pf-boosters').textContent = totalBoosters();
  $('#pf-vinyls').textContent = ownedIds().length;
  $('#pf-streak').textContent = currentStreak();
  $('#pf-xp').textContent = fmt(store.xp);
  $('#pf-best').textContent = fmt(store.best);
  $$('#pf-tabs button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.pt === PF_TAB)));
  for (const t of ['ach', 'skins', 'stats', 'settings']) $(`#pf-${t}`).hidden = t !== PF_TAB;
  if (PF_TAB === 'ach') renderAchPanel();
  if (PF_TAB === 'skins') renderSkinsPanel();
  if (PF_TAB === 'stats') renderStatsPanel();
  if (PF_TAB === 'settings') { $('#set-sound').checked = store.settings.sound; $('#set-haptics').checked = store.settings.haptics; $('#set-folie').checked = store.settings.folie !== false; }
}
function renderAchPanel() {
  const rows = ACHS.map(a => ({ a, st: achState(a) }))
    .sort((x, y) => (y.st.claimable - x.st.claimable) || (x.st.max - y.st.max));
  $('#pf-ach').innerHTML = rows.map(({ a, st }) => {
    const [n, r] = st.max ? a.tiers[a.tiers.length - 1] : a.tiers[st.claimed];
    const pct = Math.min(100, st.v / n * 100);
    const tier = st.max ? 'MAX' : `NIV. ${st.claimed + 1}`;
    const right = st.claimable ? `<button class="btn btn-sm btn-green ach-claim" type="button" data-ach="${a.id}">Prendre</button>`
      : st.max ? `<span class="ach-reward">${ico('g-check')}</span>` : `<span class="ach-reward">${rewardInline(r)}</span>`;
    const [c, lip] = ACH_COLORS[a.color] || ACH_COLORS.blue;
    return `<div class="ach${st.claimable ? ' is-claimable' : ''}${st.max ? ' is-max' : ''}">
      <span class="ach-badge" style="--ab:${c};--ab-lip:${lip}" aria-hidden="true">${ico(a.icon)}<em>${tier}</em></span>
      <div class="ach-body"><b>${esc(a.name)}</b><small>${esc(a.label(n))}</small>
        <span class="ach-prog-row"><span class="bar bar-sm bar-gold"><span style="width:${pct}%"></span></span><small class="ach-prog">${fmt(Math.min(st.v, n))} / ${fmt(n)}</small></span></div>
      ${right}
    </div>`;
  }).join('');
}
function renderSkinsPanel() {
  const order = (kind, it) => (isEquipped(kind, it.id) ? 0 : isOwned(kind, it.id) ? 1 : 2);
  $('#pf-skins').innerHTML = KINDS.map(kind => {
    const items = forSale(kind).sort((x, y) => order(kind, x) - order(kind, y));
    const have = items.filter(it => isOwned(kind, it.id)).length;
    return `<h3 id="pf-sec-${kind}">${KIND_NAMES[kind]} · ${have}/${items.length}</h3>
      <div class="item-grid">${items.map(it => itemCardHTML(kind, it, null)).join('')}</div>`;
  }).join('');
}
function renderStatsPanel() {
  const legend = ownedIds().filter(id => RARITY.get(id) === 'legendary').length;
  const S = [
    ['Record', fmt(store.best)], ['Parties', fmt(store.games)],
    ['Réussite', store.played ? `${Math.round(store.found / store.played * 100)} %` : '–'], ['Chansons trouvées', fmt(store.found)],
    ['Combo max', `×${store.stats.bestCombo}`], ['Réponses éclair', fmt(store.stats.fast)],
    ['Parties sans faute', fmt(store.stats.perfect)], ['Défis réussis', fmt(store.stats.dailyWins)],
    ['Meilleure série', plural(store.stats.bestStreak, 'jour', 'jours')], ['Vinyles', `${ownedIds().length}/${VINYLS.length}`],
    ['Disques de diamant', `${legend}/${BY_RARITY.legendary.length}`], ['Boosters ouverts', fmt(store.opened)],
  ];
  const aw = store.awards || {};
  $('#pf-stats').innerHTML = `<h3 class="aw-h">Mes disques</h3><div class="aw-row">${['diamant', 'platine', 'or', 'argent', 'bronze'].map(k => `<span class="aw-cell${aw[k] ? '' : ' is-none'}">${awardHTML(k)}<b>${aw[k] || 0}</b></span>`).join('')}</div><div class="stat-grid">${S.map(([k, v]) => `<div class="stat"><b>${v}</b><span>${k}</span></div>`).join('')}</div>`;
}

/* ================= BIENVENUE ================= */
// Après le tutoriel : un invité choisit juste un pseudo ; un compte connecté garde son nom
function maybeWelcome() {
  if (store.onboarded) return;
  if (window.PompeAuth?.user) {
    if (!store.name) store.name = (window.PompeAuth.displayName() || '').slice(0, 16);
    return finishWelcome();
  }
  $('#wl-name').value = store.name || '';
  $('#welcome-sheet').hidden = false;
  setTimeout(() => $('#wl-name').focus(), 300);
}
function finishWelcome() {
  if (!$('#welcome-sheet').hidden) {
    const name = $('#wl-name').value.trim().slice(0, 16);
    if (name) store.name = name;
  }
  store.onboarded = true;
  save();
  $('#welcome-sheet').hidden = true;
  applySkins();
  renderHome();
  if (totalBoosters()) toast(store.name ? `Salut ${store.name} ! Ouvre ton booster de bienvenue` : 'Ouvre ton booster de bienvenue');
}

/* ================= ÉCRAN BOOSTERS ================= */
function renderBoosters() {
  campFill($('#bx-camp'));
  renderCoins();
  const n = totalBoosters(), gold = store.goldBoosters > 0;
  $('#bx-hero').classList.toggle('is-empty', !n);
  $('#bx-hero').classList.toggle('is-gold', gold);
  $$('#bx-hero .bx-pack use').forEach(u => u.setAttribute('href', gold ? '#i-booster-gold' : '#i-booster'));
  $('.bx-2').style.display = n < 2 ? 'none' : '';
  $('.bx-3').style.display = n < 3 ? 'none' : '';
  $('#bx-n').textContent = n;
  $('#bx-label').textContent = n ? `${n > 1 ? 'boosters' : 'booster'} à ouvrir${gold ? ' · dont Or' : ''}` : 'Aucun booster pour l’instant';
  $('#bx-open').textContent = n ? 'Ouvrir' : 'Jouer pour en gagner';
  $('#bx-open-all').hidden = n < 2;
  $('#bx-open-all').textContent = `Tout ouvrir d’un coup (${n})`;
  $('#bx-g-txt').textContent = `${store.gauge}/${GAUGE_MAX} bonnes réponses`;
  $('#bx-g-fill').style.width = `${store.gauge / GAUGE_MAX * 100}%`;
  $('#bx-packs').innerHTML = PACKS.map(p => `
    <button class="row pk" type="button" data-pack="${p.id}">${p.tag ? `<span class="row-tag">${p.tag}</span>` : ''}
      ${packArt(p.id)}<span class="row-txt"><b>${p.name}</b><small>${p.desc}</small></span>
      <span class="price-btn"><i class="coin"></i>${fmt(p.price)}</span>
    </button>`).join('');
  $('#bx-odds').innerHTML = RARITIES.slice().reverse().map(r => `<div class="bx-odd ct r-${r}"><span class="rar-pill r-${r}">${V_NAME[r]}</span><span class="bar bar-sm"><span style="width:${Math.max(3, ODDS[r])}%;--bar:${{ common: '#8B84A0', rare: '#FFC21A', epic: '#9DB2D6', legendary: '#5CD8F5' }[r]}"></span></span><b>${String(ODDS[r]).replace('.', ',')} %</b></div>`).join('')
    + '<small class="bx-g-help">Chaque booster contient 3 vinyles, dont au moins 1 disque d’or. Le Booster Platine garantit un disque de platine.</small>';
  const recent = ownedIds().sort((a, b) => store.coll[b].t - store.coll[a].t).slice(0, 6);
  $('#bx-recent').innerHTML = recent.length ? recent.map(id => { const s = SONG.get(id), r = RARITY.get(id); return `<button class="bs ct r-${r} bx-v" type="button" data-id="${id}">${lpHTML(s, { r, crest: false })}<b>${esc(s.title)}</b></button>`; }).join('') : '<p class="bx-g-help">Ouvre ton premier booster pour commencer ta collection !</p>';
}

/* ================= PASS DE SAISON (façon Pass Royale) ================= */
// Saison = mois calendaire. 30 paliers de 100 notes. Piste gratuite + piste Or (0,99 € sur le site, 1 500 jetons dans l’appli).
const PASS_TIERS = 30, PASS_STEP = 100, PASS_PRICE = 1500;
// Pass Or : 0,99 € sur le site (Stripe) ; dans l'appli native (achats imposés par les stores) il reste en jetons
const PASS_EURO = '0,99 €';
const passInEuro = () => coinShopOn();
const PASS_NAMES = ['Disco Fever', 'Rock Arena', 'Hip-Hop Block Party', 'Pop Explosion', 'Électro Nights', 'Chanson Café', 'Latino Fiesta', 'K-Pop Stage', 'Summer Hits', 'Back to the 80s', 'Unplugged', 'Legends Live'];
const seasonKey = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}`; };
const seasonNum = () => { const d = new Date(); return (d.getFullYear() - 2026) * 12 + d.getMonth() - 7; };
function passState() {
  if (!store.pass || store.pass.season !== seasonKey()) store.pass = { season: seasonKey(), pts: 0, gold: false, free: [], paid: [] };
  return store.pass;
}
const passTier = () => Math.min(PASS_TIERS, Math.floor(passState().pts / PASS_STEP));
// Saison = genre du mois : son illustration et ses vinyles en récompense
const seasonCat = () => CATS[1 + new Date().getMonth() % (CATS.length - 1)];
function seasonSong(k, gold) {
  const pool = poolFor(seasonCat().id).filter(s => gold ? RANK[RARITY.get(s.id)] >= 2 : RANK[RARITY.get(s.id)] === 1);
  const src = pool.length ? pool : VINYLS;
  return src[hashStr(`${seasonKey()}-${k}-${gold}`) % src.length].id;
}
function passReward(k, gold) {
  if (!gold) {
    if (k === 1) return { item: 'skin:groovy' };
    if (k === PASS_TIERS) return { gold: 1 };
    if (k % 2) return null;
    if (k % 10 === 0) return { item: k === 10 ? 'acc:bandana' : 'acc:stars' };
    if (k % 8 === 0 || k === 6) return { song: seasonSong(k, false) };
    if (k % 4 === 0) return { boosters: 1 };
    if (k === 14 || k === 26) return { jokers: { x2: 1 } };
    if (k === 22) return { jokers: { steal: 1 } };
    return { coins: 15 + k * 2 };
  }
  if (k === 1) return { item: 'skin:crooner' };
  if (k === PASS_TIERS) return { item: 'skin:passking' };
  if (k % 10 === 0) return { gold: 1 };
  if (k === 15) return { item: 'acc:ph-gold' };
  if (k % 4 === 3) return { song: seasonSong(k, true) };
  if (k % 4 === 1) return { boosters: 1 };
  if (k === 6 || k === 18) return { jokers: { x2: 2 } };
  if (k === 12 || k === 24) return { jokers: { steal: 2 } };
  return { coins: 40 + k * 10 };
}
const passClaimable = () => { const P = passState(), t = passTier(); let n = 0; for (let k = 1; k <= t; k++) { if (passReward(k, false) && !P.free.includes(k)) n++; if (P.gold && !P.paid.includes(k)) n++; } return n; };
function addPassPts(n) {
  const P = passState(), before = passTier();
  P.pts = Math.min(PASS_TIERS * PASS_STEP, P.pts + n);
  if (passTier() > before) setTimeout(() => toast(`Pass de saison : palier ${passTier()} atteint !`), 700);
}
function rewardKind(r) { if (r.item) { const k = r.item.split(':')[0]; return k === 'skin' ? 'Skin' : k === 'acc' ? 'Accessoire' : 'Objet'; } return r.song ? 'Vinyle' : r.gold ? 'Booster Platine' : r.boosters ? 'Booster' : r.jokers ? 'Joker' : 'Monnaie'; }
function rewardArt(r) {
  if (r.item) { const [k, id] = r.item.split(':'); const it = itemOf(k, id); return k === 'skin' ? `<span class="pr-char">${charHTML(it, { mood: 'happy' })}</span>` : k === 'acc' ? `<span class="pr-char">${charHTML(mySkin(), { head: true, accs: myAccs(it) })}</span>` : `<span class="pr-box">${ico('vinyl')}</span>`; }
  if (r.song) { const s = SONG.get(r.song); return `<span class="pr-sleeve">${coverHTML(s)}</span>`; }
  if (r.jokers) return `<span class="pr-box">${jokerArt(r.jokers.x2 ? 'x2' : 'steal')}</span>`;
  return `<span class="pr-box">${ico(r.gold ? 'booster-gold' : r.boosters ? 'booster' : 'coin')}</span>`;
}
function rewardLabel(r) {
  if (r.item) { const [k, id] = r.item.split(':'); return itemOf(k, id)?.name || 'Objet'; }
  if (r.song) return SONG.get(r.song)?.title || 'Vinyle';
  if (r.gold) return 'Booster Platine';
  if (r.boosters) return 'Booster';
  if (r.jokers) return r.jokers.x2 ? `Joker ×2${r.jokers.x2 > 1 ? ` (${r.jokers.x2})` : ''}` : `Voleur${r.jokers.steal > 1 ? ` (${r.jokers.steal})` : ''}`;
  return `+${fmt(r.coins)}`;
}
function passTimer() { const d = new Date(), end = new Date(d.getFullYear(), d.getMonth() + 1, 1), ms = end - d, days = Math.floor(ms / 864e5); return days >= 1 ? `${days} j ${Math.floor(ms % 864e5 / 36e5)} h` : hms(ms); }
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
function renderPass() {
  campFill($('#pv-camp'), undefined, undefined, 'nuit');   // le concert de la saison, à la nuit tombée
  const P = passState(), t = passTier(), m = new Date().getMonth(), max = t >= PASS_TIERS;
  renderCoins();
  $('#pass-season').textContent = `Saison ${/^[aeiouy]/.test(MONTHS[m]) ? 'd’' : 'de '}${MONTHS[m]}`;
  $('#pass-name').textContent = PASS_NAMES[m];
  $('#pass-timer').textContent = passTimer();
  $('#pass-tier').textContent = t;
  $('#pass-next').textContent = Math.min(PASS_TIERS, t + 1);
  $('#pass-fill').style.width = `${max ? 100 : P.pts % PASS_STEP}%`;
  $('#pass-pts').textContent = max ? 'Pass terminé !' : `${P.pts % PASS_STEP}/${PASS_STEP} XP`;
  const gb = $('#pass-buy');
  gb.classList.toggle('is-owned', P.gold);
  $('#pass-gold-sub').textContent = P.gold ? 'Activé : toutes les récompenses Or sont à toi' : 'Débloque la colonne Or : skins exclusifs, Boosters Platine, jokers';
  $('#pass-buy-tag').innerHTML = P.gold ? ico('g-check') : passInEuro() ? PASS_EURO : `<i class="coin"></i>${fmt(PASS_PRICE)}`;
  const n = passClaimable();
  $('#pass-claim-all').hidden = !n;
  $('#pass-claim-txt').textContent = `Tout récupérer (${n})`;
  const cell = (k, gold) => {
    const r = passReward(k, gold);
    if (!r) return '<span class="pv-cell pv-none"></span>';
    const done = (gold ? P.paid : P.free).includes(k), reached = k <= t, locked = gold && !P.gold;
    const st = done ? 'is-claimed' : reached && !locked ? 'is-ready' : locked ? 'is-locked' : 'is-later';
    return `<button class="pv-cell pvc ${st}${gold ? ' is-gold' : ''}" type="button" data-k="${k}" data-gold="${gold ? 1 : 0}" ${st === 'is-ready' ? '' : 'tabindex="-1"'} aria-label="${esc(rewardLabel(r))}">
      <span class="pv-art">${rewardArt(r)}</span>
      <span class="pv-txt"><small>${rewardKind(r)}</small><b>${esc(rewardLabel(r))}</b></span>
      ${st === 'is-ready' ? '<span class="pv-take">Prendre</span>' : done ? `<span class="pv-state is-ok">${ico('g-check')}</span>` : locked ? `<span class="pv-state">${ico('g-lock')}</span>` : ''}
    </button>`;
  };
  $('#pass-track').innerHTML = Array.from({ length: PASS_TIERS }, (_, i) => i + 1).map(k => {
    const reached = k <= t, cur = k === t + 1;
    return `<div class="pv-row${reached ? ' is-reached' : ''}${cur ? ' is-next' : ''}${k === t ? ' is-last' : ''}" data-tier="${k}">
      ${cell(k, false)}<span class="pv-node"><b>${k}</b></span>${cell(k, true)}
    </div>`;
  }).join('');
  renderBadges();
}
// Récupère une récompense sans interface ; renvoie ce qui a été donné
function takePass(k, gold) {
  const P = passState();
  if (k > passTier() || (gold && !P.gold)) return null;
  const list = gold ? P.paid : P.free;
  if (list.includes(k)) return null;
  let r = passReward(k, gold);
  if (!r) return null;
  if (r.item) { const [kind, id] = r.item.split(':'); if (isOwned(kind, id)) r = { coins: 300 }; }
  list.push(k);
  if (r.song) {
    const e = store.coll[r.song];
    if (e) { e.n++; store.coins += 50; } else store.coll[r.song] = { n: 1, t: Date.now(), seen: false };
    save();
  } else grantReward(r);
  return r;
}
function claimPass(k, gold) {
  const r = takePass(k, gold);
  if (!r) return;
  sfx.booster(); buzz([30, 40, 30]);
  showReward({ kicker: `Pass de saison · palier ${k}`, title: rewardLabel(r), reward: r.song ? {} : r, visual: r.song ? `<span class="rw-sleeve">${coverHTML(SONG.get(r.song))}</span>` : null, extra: r.song ? `Le vinyle « ${SONG.get(r.song).title} » rejoint ton mur` : '' });
  renderPass();
}
function claimAllPass() {
  const P = passState(), t = passTier(), got = [];
  for (let k = 1; k <= t; k++) for (const gold of [false, true]) { if (gold && !P.gold) continue; const r = takePass(k, gold); if (r) got.push(r); }
  if (!got.length) return;
  const sum = { coins: 0, boosters: 0, gold: 0, jokers: { x2: 0, steal: 0 } }, extra = [];
  got.forEach(r => {
    sum.coins += r.coins || 0; sum.boosters += r.boosters || 0; sum.gold += r.gold || 0;
    if (r.jokers) { sum.jokers.x2 += r.jokers.x2 || 0; sum.jokers.steal += r.jokers.steal || 0; }
    if (r.item || r.song) extra.push(rewardLabel(r));
  });
  const shown = { coins: sum.coins || undefined, boosters: sum.boosters || undefined, gold: sum.gold || undefined, jokers: sum.jokers.x2 || sum.jokers.steal ? sum.jokers : undefined };
  sfx.fanfare(); buzz([30, 60, 30]); confetti(50);
  showReward({ kicker: 'Pass de saison', title: `${plural(got.length, 'récompense récupérée', 'récompenses récupérées')} !`, reward: shown, extra: extra.length ? `+ ${extra.join(', ')}` : '' });
  renderPass();
}
async function buyPass() {
  const P = passState();
  if (P.gold) return;
  if (passInEuro()) {
    const A = window.PompeAuth;
    if (!A.user) { toast('Connecte-toi pour acheter le Pass : il sera lié à ton compte'); showAuth(); return; }
    const b = $('#pass-buy'); if (b.classList.contains('is-busy')) return;
    b.classList.add('is-busy'); $('#pass-buy-tag').textContent = 'Patiente…';
    try {
      save(); A.pushSave(store, true);
      const { url } = await A.buyCoins('pass', location.href.split(/[?#]/)[0]);
      if (!url) throw new Error('stripe');
      location.href = url;
    } catch (e) {
      toast(PAY_ERR[e.message] || 'Le paiement n’a pas pu démarrer. Réessaie dans un instant.');
      renderPass();
    } finally { setTimeout(() => b.classList.remove('is-busy'), 4000); }
    return;
  }
  if (!spendCoins(PASS_PRICE)) { toast(`Il te manque ${fmt(PASS_PRICE - store.coins)} jetons`); return; }
  P.gold = true;
  save();
  sfx.fanfare(); confetti(60, ['#FFC800', '#FF9600', '#FFFFFF', '#1CB0F6']);
  toast('Pass Or débloqué !');
  renderPass();
}


/* ================= ONBOARDING : la toute première ouverture =================
   Trois écrans, trois petites scènes jouées avec les vrais éléments du jeu (pas de vidéo à charger). */
const ONB = [
  { id: 'start', kicker: 'Bienvenue sur Pompelup', title: 'Choisis, puis JOUER', text: 'Touche «\u00A0Changer\u00A0» pour choisir ta\u00A0musique et ton\u00A0jeu. Puis appuie sur\u00A0JOUER\u00A0!' },
  { id: 'play', kicker: 'Le jeu', title: 'Touche la bonne chanson', text: '3 bonnes réponses d’affilée, c’est la\u00A0Fièvre\u00A0: tout compte\u00A0double\u00A0!' },
  { id: 'vinyl', kicker: 'Les vinyles', title: 'Gagne des vinyles', text: '10 bonnes réponses = 1 booster de 3 vinyles. Un\u00A0booster de\u00A0bienvenue t’attend\u00A0!' },
];
const ONB_Q = LIBRE ? [
  [['Ode à la joie', 'Beethoven'], ['Jingle Bells', 'Pierpont'], ['Kalinka', 'Larionov'], ['La Cucaracha', 'Traditionnel'], 1],
  [['Le Lac des cygnes', 'Tchaïkovski'], ['Toréador', 'Bizet'], ['Douce nuit', 'Gruber'], ['Marche turque', 'Mozart'], 3],
  [['La Marseillaise', 'Rouget de Lisle'], ['Le Printemps', 'Vivaldi'], ['Au matin', 'Grieg'], ['Sakura', 'Traditionnel'], 0],
] : [
  [['Dancing Queen', 'ABBA'], ['Billie Jean', 'Michael Jackson'], ['Africa', 'Toto'], ['Halo', 'Beyoncé'], 1],
  [['Je te promets', 'Johnny Hallyday'], ['Get Lucky', 'Daft Punk'], ['Imagine', 'John Lennon'], ['Alors on danse', 'Stromae'], 3],
  [['Bohemian Rhapsody', 'Queen'], ['Wannabe', 'Spice Girls'], ['Hotel California', 'Eagles'], ['La Bohème', 'Charles Aznavour'], 0],
];
let onbDone = null, onbI = 0;
const ONB_SCENE = {
  start: () => `<div class="ob-scene"><div class="camp" data-camp></div><span class="ob-me">${meHTML({ mood: 'grin' })}</span></div>
    <div class="ob-ui"><div class="mode-banner ob-card"><span class="mb-top"><span class="mb-ico"></span><span class="mb-txt"><small>Ton jeu</small><b></b><em>Tout mélangé · 10 chansons</em></span><span class="mb-change">Changer</span></span><span class="big-play">${ico('g-play')}Jouer</span></div><i class="ob-finger"></i></div>`,
  play: () => `<div class="ob-scene ob-road"><div class="rd-land is-on" style="--k1:#4FB0E8;--k2:#C9EDF8"><i class="rd-sky"></i><i class="rd-sun"></i><i class="rd-far" style="background-image:url(${SCN}foret-loin.webp)"></i><i class="rd-near" style="background-image:url(${SCN}foret-pres.webp)"></i></div><i class="rd-way"></i><span class="rd-disco"><i></i><i></i><i></i></span><span class="ob-bus">${busHTML(busOf(), { cab: ['happy', 'grin'].map(m => `<span data-m="${m}">${meCab({ mood: m })}</span>`).join('') })}</span><div class="combo"></div></div>
    <div class="ob-ui"><div class="ob-meta"><span class="fever"><i class="fv-i">${ico('flame')}</i><i class="fv-i">${ico('flame')}</i><i class="fv-i">${ico('flame')}</i><b>Fièvre</b></span><span class="game-score">${ico('xp')}<span>0</span></span></div><div class="ob-tiles"></div><i class="ob-finger"></i></div>`,
  vinyl: () => { const pick = r => (BY_RARITY[r] || []).find(q => knownArt(q.id)) || (BY_RARITY[r] || SONGS)[0]; return `<div class="ob-scene"><div class="camp" data-camp="nuit"></div><i class="ob-rays"></i><span class="ob-pack">${ico('booster')}</span><div class="ob-cards">${['rare', 'legendary', 'epic'].map(r => `<span class="frame vt ct r-${r}"><span class="frame-in">${lpHTML(pick(r), { r, crest: false })}</span>${plateHTML(r)}</span>`).join('')}</div><span class="ob-me is-low">${meHTML({ mood: 'grin' })}</span></div>`; },
};
// Chaque scène a son petit scénario, rejoué en boucle tant que l'écran est affiché
const ONB_PLAY = {
  start(el, at) {
    const f = $('.ob-finger', el), card = $('.ob-card', el), ks = LIBRE ? ['choice', 'stems', 'type'] : ['choice', 'year', 'type'], paint = k => { const m = MODES[ks[k % ks.length]]; card.style.setProperty('--mc', m.color); card.style.setProperty('--ml', m.lip); $('.mb-ico', card).innerHTML = ico(m.icon); $('.mb-txt b', card).textContent = m.name; };
    paint(0); f.className = 'ob-finger';
    [0, 1, 2].forEach(n => { at(700 + n * 1300, () => f.classList.add('at-change')); at(1250 + n * 1300, () => onbTap(f, $('.mb-change', card), () => paint(n + 1))); });
    at(4500, () => { f.classList.remove('at-change'); f.classList.add('at-play'); }); at(5200, () => onbTap(f, $('.big-play', card), () => { const c = $('.camp', el); c.classList.remove('is-honk'); void c.offsetWidth; c.classList.add('is-honk'); }));
    return 7000;
  },
  play(el, at) {
    const f = $('.ob-finger', el), sc = $('.ob-scene', el), box = $('.ob-tiles', el), fv = $('.fever', el), pts = $('.game-score span', el), combo = $('.combo', el), speed = v => $$('.rd-far, .rd-near, .rd-way, .bus-w', sc).forEach(e => e.getAnimations?.().forEach(a => { a.playbackRate = v; })), face = m => $$('[data-m]', sc).forEach(e => { e.hidden = e.dataset.m !== m; });
    const ask = q => { box.innerHTML = q.slice(0, 4).map(([t, a], k) => `<span class="choice"><span class="choice-key">${k + 1}</span><span class="choice-txt"><span class="choice-title">${t}</span><span class="choice-artist">${a}</span></span></span>`).join(''); face('happy'); speed(1); sc.classList.remove('is-boost'); };
    sc.classList.remove('is-fever'); fv.classList.remove('is-hot'); combo.className = 'combo'; $$('.fv-i', fv).forEach(e => e.classList.remove('is-on')); pts.textContent = '0'; f.className = 'ob-finger'; ask(ONB_Q[0]);
    ONB_Q.forEach((q, n) => {
      const t = n * 2500; if (n) at(t, () => { f.className = 'ob-finger'; ask(q); });
      at(t + 750, () => { f.className = `ob-finger at-t${q[4]}`; });
      at(t + 1350, () => { const tile = box.children[q[4]]; onbTap(f, tile, () => { tile.classList.add('is-right'); $$('.fv-i', fv)[n].classList.add('is-on'); pts.textContent = fmt([970, 1920, 2880][n]); face('grin'); speed(3.4); sc.classList.add('is-boost'); }); });
    });
    at(6900, () => { sc.classList.add('is-fever'); fv.classList.add('is-hot'); combo.innerHTML = 'FIÈVRE !<small>Tout compte double</small>'; combo.classList.add('is-big', 'is-on'); });
    return 9800;
  },
  vinyl(el, at) { const sc = $('.ob-scene', el); sc.classList.remove('is-open'); at(1500, () => sc.classList.add('is-open')); return 6200; },
};
function onbTap(f, target, fn) { f.classList.remove('is-tap'); void f.offsetWidth; f.classList.add('is-tap'); target.classList.add('is-press'); setTimeout(() => { target.classList.remove('is-press'); fn(); }, 190); }
let onbT = [], onbLoop = 0;
function onbStop() { onbT.forEach(clearTimeout); onbT = []; clearTimeout(onbLoop); }
function onbRun(k) {
  onbStop(); const el = $$('#onb-track .onb-slide')[k]; if (!el) return;
  const len = ONB_PLAY[ONB[k].id](el, (ms, fn) => onbT.push(setTimeout(() => { if (el.isConnected) fn(); }, ms)));
  onbLoop = setTimeout(() => { if (!$('#onboard').hidden && onbI === k) onbRun(k); }, len);
}
function onbFit() { $$('#onb-track .onb-media').forEach(m => { const h = m.clientHeight, w = m.clientWidth; if (!h) return; const z = Math.min(1.12, w / 342, h / 430); m.style.setProperty('--z', z.toFixed(3)); const sc = $('.ob-scene', m); m.style.setProperty('--sh', `${sc.clientHeight}px`); m.style.setProperty('--sw', `${sc.clientWidth}px`); }); }
window.addEventListener('resize', () => { if (!$('#onboard').hidden) onbFit(); });
function onbSlideHTML(sl, k) {
  return `<section class="onb-slide onb-${sl.id}" data-k="${k}"><div class="onb-media" aria-hidden="true">${ONB_SCENE[sl.id]()}</div><div class="onb-txt"><small>${sl.kicker}</small><h2>${sl.title}</h2><p>${sl.text}</p></div></section>`;
}
function showOnboarding(done) {
  onbDone = done || null; onbI = 0;
  $('#onb-track').innerHTML = ONB.map(onbSlideHTML).join('');
  $('#onb-dots').innerHTML = ONB.map((_, k) => `<i data-k="${k}"></i>`).join('');
  $('#onboard').hidden = false;
  document.body.style.overflow = 'hidden';
  $('#onb-track').scrollLeft = 0;
  $$('#onb-track [data-camp]').forEach(e => campFill(e, busOf(), store.equip.disc, e.dataset.camp || undefined));
  onbFit(); requestAnimationFrame(onbFit);
  onbSync(0);
}
function onbSync(k) {
  onbI = k;
  $$('#onb-dots i').forEach((d, j) => d.classList.toggle('is-on', j === k));
  $$('#onb-track .onb-slide').forEach((sl, j) => {
    sl.classList.toggle('is-on', j === k);
  });
  onbRun(k);
  $('#onb-next').textContent = k === ONB.length - 1 ? 'C’est parti !' : 'Suivant';
  $('#onb-skip').classList.toggle('is-off', k === ONB.length - 1);   // garde sa place : rien ne bouge au dernier écran
}
function onbGo(k) { const t = $('#onb-track'); t.scrollTo({ left: k * t.clientWidth, behavior: REDUCED ? 'auto' : 'smooth' }); }
function finishOnboarding() {
  store.tutoSeen = true; save(); onbStop();
  $('#onboard').hidden = true;
  document.body.style.overflow = '';
  $('#onb-track').innerHTML = '';
  const d = onbDone; onbDone = null;
  if (d) d();
}
$('#onb-next').addEventListener('click', () => { unlockAudio(); sfx.tap(); onbI >= ONB.length - 1 ? finishOnboarding() : onbGo(onbI + 1); });
$('#onb-skip').addEventListener('click', () => { sfx.tap(); finishOnboarding(); });
$('#onb-dots').addEventListener('click', e => { const d = e.target.closest('[data-k]'); if (d) onbGo(+d.dataset.k); });
$('#onb-track').addEventListener('scroll', e => { const t = e.target, k = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); if (k !== onbI) onbSync(k); }, { passive: true });
$('#set-tuto').addEventListener('click', () => showOnboarding(null));

/* ================= COMPTE : Google, Apple, email ================= */
const A = window.PompeAuth;
let authMode = 'signup', signedInDone = false;
function showAuth() {
  $('#auth-host').innerHTML = charHTML(mySkin(), { mood: 'happy' });
  $('#auth-to-signup').hidden = !window.POMPE.emails;   // sans service d'envoi, l'email de confirmation n'arriverait pas
  $('.auth-apple').hidden = !window.PompeNative;   // sur le web, la connexion Apple n'est pas activée
  $('#auth-screen').hidden = false;
  $('#auth-home').hidden = false;
  $('#auth-form').hidden = true;
  $('#auth-wait').hidden = true;
}
const hideAuth = () => { $('#auth-screen').hidden = true; };
function authWait(on, txt = 'Connexion…') { $('#auth-wait').hidden = !on; $('#auth-wait-txt').textContent = txt; }
function authMsg(msg, ok) {
  authWait(false);
  const el = $('#auth-msg');
  if (!$('#auth-form').hidden) { el.textContent = msg || ''; el.classList.toggle('is-ok', !!ok); } else if (msg) toast(msg);
}
function authForm(mode) {
  authMode = mode;
  const up = mode === 'signup', neuf = mode === 'newpass';
  $('#auth-home').hidden = true;
  $('#auth-form').hidden = false;
  $('#auth-form-title').textContent = neuf ? 'Nouveau mot de passe' : up ? 'Crée ton compte' : 'Content de te revoir !';
  $('#auth-name-row').hidden = !up;
  $('#auth-email-row').hidden = $('#auth-back').hidden = neuf; $('#auth-switch').hidden = neuf || (!up && !window.POMPE.emails);
  if (neuf) $('#auth-pass').value = '';
  $('#auth-pass').autocomplete = up || neuf ? 'new-password' : 'current-password';
  $('#auth-submit').textContent = neuf ? 'Enregistrer' : up ? 'Créer mon compte' : 'Me connecter';
  $('#auth-switch').textContent = up ? 'J’ai déjà un compte' : 'Créer un compte';
  $('#auth-forgot').hidden = up || neuf;
  $('#auth-msg').textContent = '';
  if (up && store.name) $('#auth-name').value = store.name;
  setTimeout(() => (neuf ? $('#auth-pass') : up ? $('#auth-name') : $('#auth-email')).focus(), 50);
}
// Arrivée par le lien « Mot de passe oublié » : on choisit le nouveau mot de passe avant d'entrer dans le jeu
function showNewPass() { showAuth(); authForm('newpass'); }
// Récupère la progression du compte : on garde la plus avancée des deux
async function syncFromCloud() {
  try {
    const row = await A.loadSave();
    const cloud = row?.data;
    const prog = d => (d?.xp || 0) + (d?.games || 0) * 10 + Object.keys(d?.coll || {}).length;
    if (cloud && typeof cloud === 'object' && prog(cloud) > prog(store)) {
      localStorage.setItem(STORE_KEY, JSON.stringify(Object.assign(cloud, { guest: false })));
      location.reload();
      return true;
    }
    A.pushSave(store, true);
  } catch (e) {}
  return false;
}
async function onSignedIn() {
  if (signedInDone) return;
  if (A.recovery) { showNewPass(); return; }
  signedInDone = true;
  hideAuth();
  store.guest = false;
  const name = $('#auth-name').value.trim() || store.name;
  if (name && !store.name) store.name = name.slice(0, 16);
  save();
  A.ensureProfile(store.name).catch(() => {});
  if (await syncFromCloud()) return;
  renderAccount();
  claimCoinPurchases();
  if (!store.onboarded) maybeWelcome();
  else toast(`Connecté${store.name ? ` : salut ${store.name} !` : ' !'}`);
  refreshScreen();
}
function renderAccount() {
  const u = A?.user;
  $('#acc-sub').textContent = u ? (u.email || 'Compte connecté') : 'Joue avec un compte pour sauvegarder ta progression';
  $('#acc-btn').textContent = u ? 'Se déconnecter' : 'Se connecter';
  $('#set-delete').hidden = !u || !window.POMPE.effacer;
}
async function startAccount() {
  if (!A?.ready) { setTimeout(maybeWelcome, 500); return; }
  A.onError(msg => authMsg(msg));
  A.onChange(u => { if (u) onSignedIn(); else { signedInDone = false; renderAccount(); } });
  await A.init();
  renderAccount();
  if (A.user) { onSignedIn(); return; }
  if (A.linkError) { showAuth(); authMsg(A.linkError); return; }
  if (store.guest) { setTimeout(maybeWelcome, 300); return; }
  showAuth();
}
$('#auth-screen').addEventListener('click', async e => {
  const o = e.target.closest('[data-oauth]');
  if (o) {
    unlockAudio();
    authWait(true, o.dataset.oauth === 'apple' ? 'Connexion avec Apple…' : 'Connexion avec Google…');
    try { await A.oauth(o.dataset.oauth); } catch (err) { authMsg(A.frError(err)); }
    return;
  }
  if (e.target.closest('#auth-to-signup')) authForm('signup');
  else if (e.target.closest('#auth-to-login')) authForm('login');
  else if (e.target.closest('#auth-switch')) authForm(authMode === 'signup' ? 'login' : 'signup');
  else if (e.target.closest('#auth-back')) showAuth();
  else if (e.target.closest('#auth-guest')) { store.guest = true; save(); hideAuth(); maybeWelcome(); }
  else if (e.target.closest('#auth-forgot')) {
    const email = $('#auth-email').value.trim();
    if (!email) { authMsg('Entre ton email pour recevoir un lien.'); return; }
    try { await A.resetPassword(email); authMsg('Lien envoyé ! Regarde ta boîte mail.', true); } catch (err) { authMsg(A.frError(err)); }
  }
});
$('#auth-form').addEventListener('submit', async e => {
  e.preventDefault();
  const email = $('#auth-email').value.trim(), pass = $('#auth-pass').value, name = $('#auth-name').value.trim();
  if (authMode === 'signup' && name.length < 2) { authMsg('Choisis un pseudo (2 caractères minimum).'); return; }
  if (authMode !== 'newpass' && !/^\S+@\S+\.\S+$/.test(email)) { authMsg('Adresse email invalide.'); return; }
  if (pass.length < 6) { authMsg('Le mot de passe doit faire au moins 6 caractères.'); return; }
  authWait(true, authMode === 'newpass' ? 'Enregistrement…' : authMode === 'signup' ? 'Création du compte…' : 'Connexion…');
  try {
    if (authMode === 'newpass') { await A.updatePassword(pass); authWait(false); toast('Mot de passe changé !'); onSignedIn(); return; }
    if (authMode === 'signup') {
      store.name = name.slice(0, 16); save();
      if (await A.signUp(email, pass, name) === 'confirm') { authForm('login'); $('#auth-email').value = email; authMsg('Compte créé ! Confirme ton email (lien reçu), puis connecte-toi.', true); }
    } else await A.signIn(email, pass);
  } catch (err) { authMsg(A.frError(err)); }
});
$('#acc-btn').addEventListener('click', async () => {
  if (A?.user) { await A.signOut(); store.guest = true; save(); toast('Déconnecté. Ta progression reste sur cet appareil.'); renderAccount(); }
  else showAuth();
});


/* ================= MENU JOUER (bouton scindé) ================= */
function playDaily() {
  if (dailyOver()) { toast(`Nouveau défi dans ${hms(msToMidnight())}`); return; }
  startGame({ daily: true, mode: 'type', rounds: 1, attempts: DAILY_TRIES, candidates: dailySongCandidates() });
}

/* ================= MULTIJOUEUR (Supabase Realtime) ================= */
// Chaque salle est un canal temps réel « pompelup:CODE ». Pas de base de données :
// présence par battements, l'hôte (le plus ancien arrivé) choisit les extraits et les réponses.
const MP_LOCAL = /[?&]localmp\b/.test(location.search);   // tests : BroadcastChannel entre onglets
const MP_MAX = window.PompeLobby.PLACES;   // autant que de sièges dans le camping-car
const MP = { code: null, me: null, players: new Map(), tx: null, hb: null, cfg: { cat: 'all', rounds: 10, mode: 'choice', dur: 20, board: true, tone: 'trash', jokers: true, folie: true }, inGame: false, game: null };
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
// Joueurs (la télé n'est pas un joueur)
const mpPeople = () => [...MP.players.values()].filter(p => !p.tv);
const mpHasTv = () => [...MP.players.values()].some(p => p.tv);
/* Avec une télé, c'est elle qui joue la musique et les téléphones se taisent. Si elle part ou si elle n'a pas de son, ils prennent
   le relais aussitôt. En Crescendo, chacun écoute ses instruments sur son téléphone : la télé ne dévoile rien. */
const mpTvPlays = () => [...MP.players.values()].some(p => p.tv && p.son !== false);
function mpSound() {
  if (MP.isTv || !G.cfg?.multi || !MP.code || G.cfg.mode === 'stems') return;
  const mute = mpTvPlays(), tk = G.token; $('#screen-game').classList.toggle('is-tv', mpHasTv());
  if (player.muted === mute) return;
  player.muted = mute;
  if (mute) return fxStop();
  if (G.pv && !document.hidden && (G.phase === 'playing' || G.phase === 'reveal') && (player.paused || G.tw)) playSong(player, G.song, G.pv, G.phase === 'playing' ? G.tw : null, () => tk === G.token);
}
// La manche où en sont les autres
const mpAhead = () => Math.max(0, ...mpPlayers().filter(p => p.id !== MP.me?.id && !p.done).map(p => p.at || 0));
// Quelqu'un arrive, part ou ne répond plus : la partie en tient compte tout de suite
function mpMoved() { if (MP.isTv) return tvFollow(); if (!MP.inGame) return; mpSound(); renderLive(); mpMaybeNext(); }
// L'hôte peut passer la main (MP.cfg.hostId) ; sinon c'est le premier arrivé
// À bord du camping-car (lobby.js) : chacun entre par la porte du fond et s'assoit. Le même salon sert au téléphone et à la télé
const mpIsMe = p => p.id === MP.me?.id, BORD = {
  ico, photo: p => safePhoto(p.photo), debout: p => (mpIsMe(p) && !MP.isTv ? meHTML : o => charHTML(window.PompeChar.byId(p.skin), o))({ mood: 'grin' }),
  perso: (p, pret) => window.PompeChar.seatHTML(window.PompeChar.byId(p.skin), Object.assign({ mood: pret ? 'grin' : 'happy' }, mpIsMe(p) && !MP.isTv ? { accs: myAccs() } : null)),
  son: { porte: () => sfx.door(), pas: k => sfx.step(k), assis: () => { sfx.sit(); if (!MP.isTv) buzz(12); }, saut: () => sfx.hop() },
};
let mpBord = null;
function mpBoard(list, o) {
  const B = mpBord || (mpBord = window.PompeLobby.ouvre($('#mp-scene'), 'tel', Object.assign({ invite: () => openInvite(), bouge: mpSeat }, BORD))), h = mpHost(), now = Date.now(), la = now - MP.me.joined, dedans = la > 850;
  B.bus(!h || mpIsMe(h) ? busOf() : busSafe(h.bus)); B.dehors(window.PompeCamp.now());
  // le temps de voir qui est déjà là, puis c'est à moi d'entrer
  if (!dedans) setTimeout(() => { if (MP.code && currentScreen() === 'multi') renderMulti(); }, 900 - la);
  B.maj(list.filter(p => dedans || !mpIsMe(p)).map(p => Object.assign({}, p, { arrive: mpIsMe(p) ? la < 5000 : mpFresh(p) }, o.extra?.(p))), { moi: MP.me.id, hote: MP.pub ? null : h?.id, vivant: currentScreen() === 'multi' && !document.hidden, seul: list.length < 2, plein: list.length >= MP_MAX });
  B.route(o.route); $('#mp-bord').classList.toggle('is-plein', [...B.plan.values()].some(n => n > 7));
  const ma = B.plan.get(MP.me.id); if (ma != null && ma !== MP.me.place) { MP.me.place = ma; mpTellMe(); }   // j'annonce ma place : elle est la même chez tout le monde
}
// Vient-il vraiment d'arriver, ou était-il là avant moi ?
const mpFresh = p => p.depuis - MP.me.joined > 1300 && Date.now() - p.depuis < 4000;
function mpTellMe() { const me = MP.players.get(MP.me.id); if (me) Object.assign(me, mpSelf()); MP.tx?.send({ t: 'here', p: mpSelf() }); }
// L'entrée du multijoueur : ton camping-car, toi au premier rang et deux copains
let mpHeroB = null, mpHeroSig = '';
function mpHero() {
  const me = mySkin(), pals = ['queenb', 'disco', 'mc', 'rookie'].filter(id => id !== me.id), sig = [me.id, JSON.stringify(myAccs()), busOf(), store.photoSmall ? 1 : 0].join('|');
  if (!mpHeroB) mpHeroB = window.PompeLobby.ouvre($('#mp-hero-scene'), 'tel', Object.assign({}, BORD, { boutons: false, perso: (p, pret) => window.PompeChar.seatHTML(window.PompeChar.byId(p.skin), Object.assign({ mood: 'grin' }, p.id === 'moi' ? { accs: myAccs() } : null)) }));
  mpHeroB.bus(busOf()); mpHeroB.dehors(window.PompeCamp.now()); if (mpHeroSig === sig) return; mpHeroSig = sig; mpHeroB.vide();
  mpHeroB.maj([{ id: 'moi', skin: me.id, name: '', ready: true, photo: store.photoSmall || null }, { id: 'a', skin: pals[0], name: '', ready: true }, { id: 'b', skin: pals[1], name: '', ready: true }], {});
}
// Je change de siège
let seatLast = 0;
function mpSeat(n) { const now = Date.now(); if (!MP.code || MP.inGame || !mpBord || now - seatLast < 450 || [...mpBord.plan.values()].includes(n)) return; seatLast = now; MP.me.place = n; mpTellMe(); buzz(12); renderMulti(); }
const mpHost = () => (MP.cfg.hostId && mpPeople().find(p => p.id === MP.cfg.hostId)) || mpPeople().sort((a, b) => a.joined - b.joined || (a.id < b.id ? -1 : 1))[0];
const iAmHost = () => mpHost()?.id === MP.me?.id;
// Joueurs de la partie en cours (en salon public, ceux arrivés pendant la partie la regardent seulement)
const mpPlayers = () => mpPeople().filter(p => !MP.game || p.id === MP.me?.id || p.gid === MP.game.id);
function mpTransport(code, onMsg, onNet) {
  if (MP_LOCAL || !window.PompeAuth?.client) {
    if (!MP_LOCAL) return null;
    const bc = new BroadcastChannel(`pompelup-${code}`);
    bc.onmessage = e => onMsg(e.data);
    return { ready: Promise.resolve(), send: m => bc.postMessage(m), close: () => bc.close() };
  }
  const ch = window.PompeAuth.client.channel(`pompelup:${LIBRE ? 'libre:' : ''}${code}`, { config: { broadcast: { self: false } } });
  ch.on('broadcast', { event: 'm' }, ({ payload }) => onMsg(payload));
  const ready = new Promise((res, rej) => {
    const to = setTimeout(() => rej(new Error('timeout')), 8000);
    let live = false;
    ch.subscribe(st => { if (live) { onNet?.(st === 'SUBSCRIBED'); return; } if (st === 'SUBSCRIBED') { live = true; clearTimeout(to); res(); } else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(to); rej(new Error(st)); } });
  });
  return { ready, joined: () => ch.state === 'joined', send: m => ch.send({ type: 'broadcast', event: 'm', payload: m }), close: () => { try { window.PompeAuth.client.removeChannel(ch); } catch (e) {} } };
}
function mpSelf() { return { id: MP.me.id, name: displayName(), skin: store.equip.skin, joined: MP.me.joined, score: MP.me.score || 0, found: MP.me.found || 0, i: MP.me.i || 0, done: !!MP.me.done, ready: !!MP.me.ready, place: MP.me.place ?? null, bus: MP.isTv ? null : busOf(), disc: store.equip.disc, photo: MP.isTv ? null : store.photoSmall || null, tv: !!MP.isTv, son: MP.isTv ? TVM.unlocked && !TVM.ko : undefined, at: MP.me.at || 0, gid: MP.me.gid || null }; }
// Coupure de réseau dans une salle : un bandeau reste affiché, et au retour on se signale aux autres.
// Supabase se reconnecte tout seul ; on lit son état et celui de l'appareil.
function mpNet(ok) {
  const el = $('#mp-net');
  if (!MP.tx || ok === el.hidden) return;
  el.hidden = ok;
  if (ok) { MP.tx.send({ t: 'hello', p: mpSelf() }); toast('Connexion rétablie'); }
}
window.addEventListener('offline', () => mpNet(false));
window.addEventListener('online', () => setTimeout(() => { if (MP.tx?.joined?.()) mpNet(true); }, 3000));
function mpErr(msg) { $('#mp-err').textContent = msg || ''; if (MP.isTv && msg) { $('#tv-join').hidden = false; $('#tv-main').hidden = true; $('#tv-join p').textContent = msg; } }
async function mpOpen(code) {
  mpLeave(true);
  code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (code.length !== 5) { mpErr('Le code fait 5 caractères.'); return; }
  const tx = mpTransport(code, mpOnMsg, ok => { if (MP.tx === tx) mpNet(ok); });
  if (!tx) { mpErr('Le multijoueur a besoin d’une connexion internet.'); return; }
  MP.code = code; MP.tx = tx; MP.players.clear(); MP.inGame = false; MP.game = null;
  MP.pub = pubParse(code); MP.pubSt = null;
  PUB.view = MP.pub ? 'pub' : 'start';   // en sortant du salon, on revient au bon endroit
  if (MP.pub) MP.cfg = pubCfg(MP.pub);
  MP.me = { id: 'p' + Math.random().toString(36).slice(2, 10), joined: Date.now() };
  MP.players.set(MP.me.id, Object.assign(mpSelf(), { seen: Date.now() }));
  renderMulti();
  try { await tx.ready; } catch (e) { mpLeave(true); mpErr('Impossible de rejoindre la salle. Vérifie ta connexion.'); renderMulti(); return; }
  tx.send({ t: 'hello', p: mpSelf() });
  if (!MP.isTv) window.PompeNative?.post('room', { code, url: tvUrl(code) });
  clearInterval(MP.hb);
  MP.hb = setInterval(() => {
    if (!MP.tx) return;
    MP.tx.send({ t: 'here', p: mpSelf() });
    const now = Date.now();
    let changed = false;
    MP.players.forEach((p, id) => { if (id !== MP.me.id && now - p.seen > 13000) { MP.players.delete(id); changed = true; } });
    if (changed) { renderMulti(); mpMoved(); }
  }, 4000);
  clearInterval(PUB.tick);
  if (MP.pub) { dirOpen(); PUB.tick = setInterval(pubTick, 1000); }
  sfx.pop();
}
function mpLeave(silent) {
  window.PompeNative?.post('room', null);
  if (MP.tx) { try { MP.tx.send({ t: 'bye', id: MP.me.id }); } catch (e) {} MP.tx.close(); }
  clearInterval(MP.hb); $('#mp-net').hidden = true;
  clearInterval(PUB.tick);
  if (MP.pub) { MP.cfg = Object.assign({}, MP_DEFAULT_CFG); $('#res-pub').hidden = true; }
  MP.pub = null; MP.pubSt = null; MP.game = null;
  MP.tx = null; MP.code = null; MP.players.clear(); MP.inGame = false; MP.chat = []; mpBord?.vide(); TVM.bord?.vide();
  renderChat();
  if (!silent) renderMulti();
}
function mpUpsert(p) {
  if (!p || p.id === MP.me?.id) return;
  const was = MP.players.get(p.id);
  if (!was && !p.tv && mpPeople().length >= (MP.pub ? PUB_MAX : MP_MAX)) return;
  MP.players.set(p.id, Object.assign(was || {}, p, { seen: Date.now(), depuis: was?.depuis || Date.now() }));
}
function mpOnMsg(m) {
  if (!m || !MP.code) return;
  if (m.t === 'hello') {
    const isNew = !MP.players.has(m.p.id);
    mpUpsert(m.p);
    MP.tx.send({ t: 'here', p: mpSelf() });
    if (iAmHost()) MP.tx.send({ t: 'cfg', cfg: MP.cfg });
    if (MP.pub && iAmHost() && MP.pubSt) MP.tx.send({ t: 'pubst', from: MP.me.id, st: pubWire(MP.pubSt) });
    if (m.p.tv && MP.inGame && mpPlayers().filter(p => p.gid === MP.game?.id).sort((a, b) => a.joined - b.joined)[0]?.id === MP.me.id) MP.tx.send({ t: 'tvgame', game: MP.game, at: G.i });   // une télé arrive en pleine partie : elle la prend en route
    if (isNew && !MP.isTv && !(MP.pub && currentScreen() === 'game')) { toast(m.p.tv ? 'La télé est connectée 📺' : `${m.p.name} a rejoint la salle`); sfx.pop(); }
  } else if (m.t === 'here') { const was = MP.players.get(m.p?.id), moved = !was || was.gid !== m.p.gid || was.son !== m.p.son || was.at !== m.p.at; mpUpsert(m.p); if (moved) mpMoved(); else if (!MP.isTv && MP.inGame) mpSound(); }
  else if (m.t === 'tvgame') { if (MP.isTv && TVM.game?.id !== m.game?.id) tvStart(m.game, m.at); return; }
  else if (m.t === 'bye') { const p = MP.players.get(m.id); MP.players.delete(m.id); if (p && !MP.inGame && !MP.pub) toast(`${p.name} a quitté la salle`); else if (p?.tv && MP.inGame) toast('Télé déconnectée : la musique revient ici'); mpMoved(); }
  else if (m.t === 'pubst') { if (MP.pub && m.from && m.from === mpHost()?.id && !iAmHost()) { const t = m.st || {}; MP.pubSt = { phase: t.phase, at: t.go ? Date.now() + (t.left || 0) : 0, gid: t.gid, tot: t.tot, startedAt: Date.now() - (t.el || 0) }; } return; }
  else if (m.t === 'cfg' && MP.pub) return;   // salon public : règles fixes
  else if (m.t === 'cfg') { const was = iAmHost(); MP.cfg = m.cfg; if (!was && iAmHost()) toast('Tu es maintenant l’hôte : c’est toi qui règles la partie 👑'); }
  else if (m.t === 'start') {
    if (MP.pub && m.game) MP.pubSt = { phase: 'play', gid: m.game.id, tot: m.game.songs.length, startedAt: Date.now(), at: 0 };
    if (MP.isTv) tvStart(m.game); else if (!MP.inGame && (!MP.pub || pubCanPlay())) mpPlay(m.game);
  }
  else if (m.t === 'steal' || m.t === 'stolen') { mpOnSteal(m); return; }
  else if (m.t === 'chat') { mpAddChat(m); return; }
  else if (m.t === 'react') { mpFloat(m.e, m.name); return; }
  else if (m.t === 'score') { const p = MP.players.get(m.id); if (p) Object.assign(p, { score: m.score, found: m.found, i: m.i, done: m.done, at: m.at || 0, seen: Date.now() }, m.gid ? { gid: m.gid } : {}, 'y' in m ? { y: m.y } : {}); renderLive(); mpMaybeNext(); if (MP.isTv) tvFollow(); if (currentScreen() === 'results' && G.cfg?.multi) renderRank(); return; }
  if (MP.isTv) tvRender();
  else if (currentScreen() === 'multi') renderMulti();
}
// L'hôte prépare la partie : extraits disponibles en priorité, mêmes 4 réponses pour tous
function mpStart() {
  if (!iAmHost()) return;
  const all = shuffle(gamePool(MP.cfg.cat, MP.cfg.mode));
  const pool = spread([...all.filter(s => hasCatalogPreview(s.id)), ...all.filter(s => !hasCatalogPreview(s.id))]);
  const songs = pool.slice(0, Math.min(MP.cfg.rounds, pool.length));
  const src = poolFor(MP.cfg.cat);
  const game = { id: Math.random().toString(36).slice(2, 8), cat: MP.cfg.cat, mode: MP.cfg.mode, dur: MP.cfg.dur, board: MP.cfg.board, tone: MP.cfg.tone, jokers: MP.cfg.jokers, folie: MP.cfg.folie !== false, songs: songs.map(s => s.id), options: songs.map(s => shuffle([s, ...distractors(s, 3, src)]).map(x => x.id)) };
  MP.tx.send({ t: 'start', game });
  if (MP.pub) MP.pubSt = { phase: 'play', gid: game.id, tot: game.songs.length, startedAt: Date.now(), at: 0 };
  if (!MP.pub || pubCanPlay()) mpPlay(game);
}
function mpPlay(game) {
  // Salon public : la partie démarre quand tout le monde est prêt, on ferme ce qui pourrait la recouvrir
  if (MP.pub) {
    ['#streak-overlay', '#reward-overlay', '#missions-sheet', '#item-sheet', '#invite-sheet', '#steal-sheet', '#mp-board-ov'].forEach(sel => { const el = $(sel); if (el) el.hidden = true; });
    RW = null; rewardQueue.length = 0;
  }
  MP.inGame = true; MP.game = game; MP.stolenBy = null;
  clearTimeout(MP.countdown); MP.countdown = null;
  Object.assign(MP.me, { score: 0, found: 0, i: 0, at: 0, done: false, ready: false, gid: game.id });
  MP.players.forEach(p => Object.assign(p, { score: 0, found: 0, i: 0, at: 0, done: false, ready: false }));
  const meP = MP.players.get(MP.me.id); if (meP) Object.assign(meP, mpSelf());
  MP.tx?.send({ t: 'here', p: mpSelf() });   // les autres savent tout de suite qu'on joue cette partie
  MP.prevScores = {};
  startGame({ cat: game.cat, mode: game.mode || 'choice', dur: game.dur, noJokers: game.jokers === false, folie: game.folie !== false, board: game.board !== false, tone: game.tone || 'trash', rounds: game.songs.length, fixed: game.songs, fixedOptions: game.options, multi: true });
  renderLive();
}
function mpReport(done) {
  if (!MP.tx || !MP.me) return;
  Object.assign(MP.me, { score: G.score, found: G.results.filter(r => r.ok).length, i: G.results.length, at: G.i, done });
  const me = MP.players.get(MP.me.id); if (me) Object.assign(me, mpSelf());
  MP.tx.send(Object.assign({ t: 'score' }, { id: MP.me.id, score: MP.me.score, found: MP.me.found, i: MP.me.i, at: MP.me.at, done, gid: MP.me.gid || null }, G.cfg?.mode === 'year' ? { y: G.guess } : {}));
  renderLive();
}
const mpRanked = () => mpPlayers().sort((a, b) => (b.score || 0) - (a.score || 0));
const safePhoto = u => typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u) && u.length < 40000 ? u : null;
const headHTML = p => safePhoto(p.photo) ? `<img class="avatar-photo" src="${safePhoto(p.photo)}" alt="">` : charHTML(window.PompeChar.byId(p.skin), { head: true });
function renderLive() {
  const box = $('#mp-live'), rb = $('#mp-react');
  box.hidden = rb.hidden = !(G.cfg?.multi && MP.code);
  if (box.hidden) return;
  if (!rb.querySelector('.mp-react-bar')) rb.innerHTML = `<div class="mp-react-bar">${MP_EMOJIS.slice(0, 4).map(e => `<button class="mp-emo" type="button" data-emo="${e}" aria-label="Réagir ${e}">${e}</button>`).join('')}</div>`;
  box.innerHTML = mpRanked().slice(0, 4).map((p, k) => `<span class="mpl${p.id === MP.me.id ? ' is-me' : ''}"><i>${k + 1}</i><span class="mpl-av">${headHTML(p)}</span><b>${esc(p.id === MP.me.id ? 'Toi' : p.name)}</b><em>${fmt(p.score || 0)}</em></span>`).join('');
}
function renderRank() {
  const list = mpRanked(), me = list.findIndex(p => p.id === MP.me?.id);
  $('#mp-rank').innerHTML = `<h2 class="mp-rank-t">${me === 0 ? 'Tu gagnes la partie !' : `${me + 1}${me === 0 ? 'er' : 'e'} sur ${list.length}`}</h2>` +
    list.map((p, k) => `<div class="mpr${p.id === MP.me?.id ? ' is-me' : ''}"><span class="mpr-pos p${k + 1}">${k + 1}</span><span class="mpl-av">${headHTML(p)}</span><b>${esc(p.id === MP.me?.id ? `${p.name} (toi)` : p.name)}</b><span class="mpr-sc">${fmt(p.score || 0)}<small>${p.done ? `${p.found} trouvées` : `manche ${p.i}…`}</small></span></div>`).join('');
}
function renderMulti() {
  if (MP.isTv) return tvRender();
  const inRoom = !!MP.code;
  $('#mp-tv-on').hidden = !(inRoom && mpHasTv());
  const pubView = !inRoom && PUB.view === 'pub';
  $('#mp-start').hidden = inRoom || pubView;
  $('#mp-pubs').hidden = !pubView;
  $('#mp-room').hidden = !inRoom;
  $('#screen-multi .page-title').textContent = pubView || (inRoom && MP.pub) ? 'Salons publics' : 'Multijoueur';
  if (!inRoom) {
    mpHero();
    // Annuaire en direct : la liste des salons publics, ou juste le nombre de joueurs en ligne sur l'entrée
    dirOpen();
    const live = () => PUB.view === 'pub' ? renderPubList() : renderPubEntry();
    live();
    clearInterval(PUB.listT);
    PUB.listT = setInterval(() => { if (currentScreen() === 'multi' && !MP.code) live(); else clearInterval(PUB.listT); }, 1500);
    return;
  }
  const host = iAmHost(), list = mpPeople().sort((a, b) => a.joined - b.joined), pub = !!MP.pub;
  $('#mp-room-code').textContent = MP.code;
  renderChat();
  // Salon public : bannière d'état à la place du code, règles fixes, messages rapides au lieu du chat libre
  $('#mp-pub').hidden = !pub;
  $('#mp-code-card').hidden = pub;
  $('#mp-send').hidden = pub;
  $('#mp-quick').hidden = !pub;
  $('#mp-leave').textContent = pub ? 'Quitter le salon' : 'Quitter la salle';
  $('.mp-chat .sec-title').textContent = pub ? 'Réactions' : 'Chat';
  $('#mp-count').textContent = `${list.length}/${pub ? PUB_MAX : MP_MAX}`;
  const rb = $('#mp-ready');
  rb.textContent = MP.me.ready ? 'Je ne suis plus prêt' : 'Je suis prêt !';
  rb.classList.toggle('is-on', !!MP.me.ready);
  if (pub) {
    const st = MP.pubSt, rd = list.filter(p => p.ready).length;
    mpBoard(list, { route: !!st?.at && st.phase !== 'play', extra: p => ({ enJeu: st?.phase === 'play' && p.gid === st.gid && !p.done }) });
    $('#mp-wait').textContent = st?.phase === 'play' ? 'Une partie est en cours : appuie sur « Je suis prêt » pour jouer la suivante.'
      : st?.at ? 'Tout le monde est prêt : la partie commence !'
      : `${rd}/${list.length} prêt${rd > 1 ? 's' : ''} · la partie commence quand tout le monde est prêt`;
    $('#mp-settings').hidden = true;
    const mn = PUB_MODES.find(m => m.id === MP.pub.mode).name;
    $('#mp-rules').innerHTML = `<span>${ico('g-note')}${esc(catById(MP.pub.cat).name)}</span><span>${mn}</span><span>${PUB_ROUNDS} manches</span><span>${MP.cfg.dur} s</span><span>Piques gentilles 😇</span>`;
    renderPubBanner();
    return;
  }
  mpBoard(list, { route: list.length >= 2 && list.every(p => p.ready) });
  $('#mp-settings').hidden = !host;
  const heirs = host ? list.filter(p => p.id !== MP.me.id) : []; $('#mp-heir').hidden = !heirs.length;
  $('#mp-heirs').innerHTML = heirs.map(p => `<button class="rf mp-heir" type="button" data-give="${p.id}"><span class="mpl-av">${headHTML(p)}</span>${esc(p.name)}</button>`).join('');
  if (host) {
    if (!$('#mp-cats').children.length) $('#mp-cats').innerHTML = CATS_SHOWN.map(c => `<button class="rf" type="button" role="radio" data-cat="${c.id}">${esc(c.name)}</button>`).join('');
    $$('#mp-cats .rf').forEach(b => b.setAttribute('aria-checked', String(b.dataset.cat === MP.cfg.cat)));
    $$('#mp-rounds button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.r === MP.cfg.rounds)));
    $$('#mp-mode button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === (MP.cfg.mode || 'choice'))));
    $$('#mp-dur button').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.v === (MP.cfg.dur || 20))));
    $('#mp-board').checked = MP.cfg.board !== false;
    $$('#mp-tone button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.v === (MP.cfg.tone || 'trash'))));
    $('#mp-tone-row').hidden = MP.cfg.board === false;
    $('#mp-jokers').checked = MP.cfg.jokers !== false;
    $('#mp-folie').checked = MP.cfg.folie !== false;
  }
  // Résumé des règles, visible par tous
  const c = MP.cfg, mn = (MODES[c.mode] || MODES.choice).name;
  $('#mp-rules').innerHTML = `<span>${ico('g-note')}${esc(catById(c.cat).name)}</span><span>${c.rounds} manches</span><span>${mn}</span><span>${c.dur || 20} s</span>${c.board !== false ? `<span>Piques ${c.tone === 'soft' ? 'gentilles 😇' : 'trash 🤡'}</span>` : ''}${c.folie !== false ? '<span>Manches folles 🎡</span>' : ''}${c.jokers === false ? '<span>Sans jokers</span>' : ''}`;
  const ready = list.filter(p => p.ready).length, allReady = list.length >= 2 && ready === list.length;
  $('#mp-wait').textContent = list.length < 2 ? 'Invite au moins un ami avec le bouton « Inviter ».'
    : allReady ? 'Tout le monde est prêt : la partie commence !'
    : `${ready}/${list.length} prêts · ${catById(MP.cfg.cat).name} · ${MP.cfg.rounds} manches`;
  // L'hôte lance tout seul 3 secondes après que tout le monde est prêt
  if (host && allReady && !MP.inGame && !MP.countdown) MP.countdown = setTimeout(() => { MP.countdown = null; const l = mpPeople(); if (l.length >= 2 && l.every(p => p.ready) && !MP.inGame) mpStart(); }, 3000);
  if ((!allReady || !host) && MP.countdown) { clearTimeout(MP.countdown); MP.countdown = null; }
}
function toggleReady() {
  if (!MP.code || MP.inGame) return;
  MP.me.ready = !MP.me.ready;
  const me = MP.players.get(MP.me.id); if (me) Object.assign(me, mpSelf());
  MP.tx?.send({ t: 'here', p: mpSelf() });
  sfx.tap(); buzz(15);
  renderMulti();
  if (MP.pub) pubRender();
}

/* ================= SALONS PUBLICS ================= */
// Un salon par jeu et par playlist, ouvert à tous. Code « P » + lettre du jeu + n° de playlist
// sur 3 chiffres (contient toujours un 0 : jamais confondu avec un code de salle privée).
// L'hôte du moment (le plus ancien encore présent) fait tourner la boucle :
// attente (compte à rebours) → partie → classement → attente… Il publie aussi l'état de son
// salon sur le canal annuaire « DIR », lu par la liste des salons.
const PUB_MODES = [   // édition libre : sans « L'année » (voir plus bas)
  { id: 'choice', l: 'C', name: '4 choix', icon: 'g-headphones' },
  { id: 'year', l: 'A', name: 'L’année', icon: 'g-year' },
  { id: 'type', l: 'T', name: 'Saisie', icon: 'g-keyboard' },
  { id: 'stems', l: 'S', name: 'Crescendo', icon: 'g-cresc' },
];
const PUB_FAST = NO_AUTO && /[?&]fastpub\b/.test(location.search);   // tests automatisés
const PUB_ROUNDS = PUB_FAST ? 2 : 8, PUB_GO = 3000, PUB_MAX = MP_MAX;
const MP_QUICK = ['Salut 👋', 'Bien joué !', 'GG 🏆', 'Trop fort 🔥', 'Revanche !', 'Oups 😅', 'À plus 👋'];
const MP_DEFAULT_CFG = Object.assign({}, MP.cfg);
const TV_ICO = $('#mp-cast svg')?.outerHTML || '';
// view : 'start' (ton salon entre amis) ou 'pub' (liste des salons publics, à part)
const PUB = { mode: 'choice', view: 'start', dir: new Map(), dirTx: null, tick: null, sent: 0, adv: 0, listT: null };
if (LIBRE) { PUB_MODES.splice(PUB_MODES.findIndex(m => m.id === 'year'), 1); $('#mp-mode [data-v="year"]')?.remove(); }
const pubCode = (mode, cat) => `P${(PUB_MODES.find(m => m.id === mode) || PUB_MODES[0]).l}${String(Math.max(0, CATS.findIndex(c => c.id === cat))).padStart(3, '0')}`;
function pubParse(code) {
  const m = /^P([CATS])(\d{3})$/.exec(code || '');
  if (!m) return null;
  const mode = PUB_MODES.find(x => x.l === m[1]), cat = CATS[+m[2]];
  return mode && cat ? { code, mode: mode.id, cat: cat.id } : null;
}
const pubCfg = pub => ({ cat: pub.cat, rounds: PUB_ROUNDS, mode: pub.mode, dur: pub.mode === 'type' || pub.mode === 'year' ? 25 : 20, board: true, tone: 'soft', jokers: true, folie: true });
// On ne lance un joueur dans la partie que s'il est dans le salon (pas s'il est parti en boutique…)
const pubCanPlay = () => !MP.inGame && ['multi', 'results'].includes(currentScreen());
// Les heures ne sont pas les mêmes d'un téléphone à l'autre : on transmet des durées restantes
const pubWire = st => ({ phase: st.phase, go: !!st.at, left: Math.max(0, (st.at || 0) - Date.now()), gid: st.gid || null, tot: st.tot || PUB_ROUNDS, el: st.startedAt ? Date.now() - st.startedAt : 0 });

// Annuaire des salons (canal partagé)
function dirOpen() {
  if (PUB.dirTx) return;
  PUB.dirTx = mpTransport('DIR', m => {
    if (!m || m.t !== 'room' || !pubParse(m.code)) return;
    PUB.dir.set(m.code, Object.assign(m, { seen: Date.now(), at: Date.now() + (m.left || 0) }));
  });
  PUB.dirTx?.ready.catch(() => { PUB.dirTx = null; });
}
function dirClose() { if (PUB.dirTx) { try { PUB.dirTx.close(); } catch (e) {} PUB.dirTx = null; } }
const pubLive = code => { const d = PUB.dir.get(code); return d && Date.now() - d.seen < 12000 ? d : null; };
function pubAdvertise() {
  if (!MP.pub || !PUB.dirTx) return;
  const st = MP.pubSt || {}, ps = mpPeople();
  const r = st.phase === 'play' ? Math.max(0, ...ps.filter(p => p.gid === st.gid).map(p => Math.min(p.i || 0, (st.tot || 1) - 1))) : 0;
  PUB.dirTx.send({ t: 'room', code: MP.code, n: ps.length, rd: ps.filter(p => p.ready).length, ph: st.phase || 'wait', r, tot: st.tot || PUB_ROUNDS });
}

const pubOnline = () => { let t = 0; PUB.dir.forEach(d => { if (Date.now() - d.seen < 12000) t += d.n || 0; }); return t; };
function renderPubEntry() {
  const n = pubOnline();
  $('#pub-entry-live').textContent = n ? `${plural(n, 'joueur', 'joueurs')} en ligne en ce moment` : 'Joue avec d’autres joueurs en ligne';
}
function renderPubList() {
  const now = Date.now(), total = pubOnline();
  $('#pub-live').innerHTML = `<i></i>${total ? `${plural(total, 'joueur', 'joueurs')} en ligne` : 'En direct'}`;
  $$('#pub-modes button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.m === PUB.mode)));
  const rows = CATS_SHOWN.map((c, i) => { const code = pubCode(PUB.mode, c.id); return { c, i, code, d: pubLive(code) }; })
    .sort((a, b) => ((b.d?.n || 0) - (a.d?.n || 0)) || a.i - b.i);
  $('#pub-list').innerHTML = rows.map(({ c, code, d }) => {
    const n = d?.n || 0, full = n >= PUB_MAX;
    const st = !n ? 'Personne pour l’instant : entre et appuie sur « Prêt » !'
      : d.ph === 'play' ? `En jeu · manche ${Math.min((d.r || 0) + 1, d.tot)}/${d.tot}`
      : `En attente · ${d.rd || 0}/${n} prêt${(d.rd || 0) > 1 ? 's' : ''}`;
    return `<button class="pub-row${n ? ' is-live' : ''}" type="button" data-pub="${code}"${full ? ' disabled' : ''}>
      <span class="pub-illu" style="background:${c.bg}"><img src="${c.illu}" alt="" loading="lazy" style="object-position:${c.pos}"></span>
      <span class="pub-txt"><b>${esc(c.name)}</b><small>${st}</small></span>
      <span class="pub-n${n ? ' is-on' : ''}">${full ? 'Complet' : n ? `${ico('g-user')}${n}` : 'Entrer'}</span>
    </button>`;
  }).join('');
}
// Partie rapide : le salon le plus animé du jeu choisi (sinon « Tout mélangé »)
function pubQuick() {
  const best = CATS.map(c => pubCode(PUB.mode, c.id)).map(code => ({ code, n: pubLive(code)?.n || 0 }))
    .filter(x => x.n < PUB_MAX).sort((a, b) => b.n - a.n)[0];
  mpErr('');
  mpOpen(best && best.n ? best.code : pubCode(PUB.mode, 'all'));
}

// Boucle du salon : l'hôte décide, tout le monde affiche
function pubGameOver(st, now) {
  if (now - (st.startedAt || now) < 6000) return false;   // le temps que chacun annonce qu'il joue
  const ps = mpPeople().filter(p => p.gid === st.gid);
  if (!ps.length || ps.every(p => p.done)) return true;
  const per = ((['type', 'year'].includes(pubParse(MP.code)?.mode) ? 25 : 20) + 16) * 1000;
  return now - st.startedAt > (st.tot || PUB_ROUNDS) * per + 20000;   // filet si un joueur a disparu
}
function pubTick() {
  if (!MP.pub || !MP.code || !MP.tx) return;
  const now = Date.now();
  // Un arrivant attend 3 s de connaître les autres avant de se croire hôte
  if (iAmHost() && now - (MP.me?.joined || now) > 3000) {
    let st = MP.pubSt;
    if (!st || (st.phase === 'play' && pubGameOver(st, now))) st = MP.pubSt = { phase: 'wait', at: 0 };
    // Pas de départ automatique : on attend que tous les joueurs présents aient appuyé sur « Prêt »,
    // puis 3 s pour changer d'avis (ou laisser un arrivant se joindre)
    let changed = false;
    if (st.phase === 'wait') {
      const ps = mpPeople(), all = ps.length > 0 && ps.every(p => p.ready);
      if (!all && st.at) { st.at = 0; changed = true; }
      else if (all && !st.at) { st.at = now + PUB_GO; changed = true; }
      else if (all && now >= st.at) mpStart();
    }
    if (changed || now - PUB.sent >= 2000) { PUB.sent = now; MP.tx.send({ t: 'pubst', from: MP.me.id, st: pubWire(MP.pubSt) }); }
    if (now - PUB.adv >= 4000) { PUB.adv = now; pubAdvertise(); }
  }
  pubRender();
}
function pubRender() {
  if (!MP.pub) return;
  const st = MP.pubSt, go = st && st.phase === 'wait' && st.at ? Math.max(0, Math.ceil((st.at - Date.now()) / 1000)) : null;
  const rp = $('#res-pub');
  rp.hidden = !(G.cfg?.multi && currentScreen() === 'results');
  if (!rp.hidden) {
    const ps = mpPeople(), rd = ps.filter(p => p.ready).length;
    $('#res-pub-n').textContent = go ?? `${rd}/${ps.length}`;
    $('#res-pub').classList.toggle('is-go', go != null);
    $('#res-pub-t').textContent = go != null ? `Tout le monde est prêt : départ dans ${go} s` : st?.phase === 'play' ? 'Les autres terminent la partie…' : `${rd}/${ps.length} prêt${rd > 1 ? 's' : ''} pour la suivante`;
    const rb = $('#res-pub-ready');
    rb.textContent = MP.me.ready ? '✓ Prêt' : 'Je suis prêt';
    rb.classList.toggle('is-on', !!MP.me.ready);
  }
  if (currentScreen() === 'multi' && MP.code) renderPubBanner();
}
function renderPubBanner() {
  const pub = MP.pub, st = MP.pubSt, now = Date.now(), mode = PUB_MODES.find(m => m.id === pub.mode), cat = catById(pub.cat);
  let ligne = '';   // sous le titre, seulement s'il se passe quelque chose ; le nombre de joueurs prêts est déjà écrit en bas
  if (st?.phase === 'wait' && st.at) ligne = `<p class="pb-ligne is-go"><b>Départ dans ${Math.max(0, Math.ceil((st.at - now) / 1000))} s !</b></p>`;
  else if (st?.phase === 'play') {
    const ps = mpPeople().filter(p => p.gid === st.gid).sort((a, b) => (b.score || 0) - (a.score || 0)), tot = st.tot || PUB_ROUNDS, r = Math.min(tot, Math.max(0, ...ps.map(p => p.i || 0)) + 1);
    ligne = `<p class="pb-ligne"><b>Partie en cours · manche ${r}/${tot}</b>${ps.length ? `<span>${ps.slice(0, 3).map((p, k) => `${k + 1}. ${esc(p.name)} <em>${fmt(p.score || 0)}</em>`).join(' · ')}</span>` : ''}</p>`;
  }
  $('#mp-pub').innerHTML = `<div class="pb-top"><span class="pb-title"><small>Salon public · ${mode.name}</small><b>${esc(cat.name)}</b></span><button class="mp-ticket-btn" type="button" data-pb="invite">${ico('g-share')}Inviter</button><button class="mp-ticket-btn" type="button" data-pb="tv">${TV_ICO}Sur la télé</button></div>${ligne}`;
}

/* ================= MODE TÉLÉ ================= */
// La télé rejoint la salle comme écran (pas comme joueur) : elle joue la musique et affiche la partie.
const TVM = { game: null, round: -1, shown: -1, phase: 'lobby', audio: new Audio(), unlocked: false, base: {}, t: null };
// Adresse publique du jeu (dans l'appli native, la page n'a pas de vraie adresse web)
const SITE_URL = /^https?:$/.test(location.protocol) && !/(^|\.)pompelup\.app$/.test(location.hostname) ? `${location.origin}${location.pathname}` : 'https://pompelup.vercel.app/';
const EDQ = window.POMPE.essai ? `&edition=${window.POMPE.edition}` : '';   // une édition à l'essai suit les liens d'invitation
const tvUrl = code => `${SITE_URL}?tv${code ? `=${code}` : ''}${EDQ}`;
// Caster comme Netflix :
//  · appli iPhone/Android → bouton Cast natif (Chromecast, Google TV) + AirPlay (Apple TV)
//  · site dans Chrome → bouton Cast de Chrome vers Chromecast
//  · sinon → adresse + code à ouvrir sur la télé
// La télé ouvre la page « ?tv&cast » (récepteur Google Cast enregistré sous CAST_APP_ID),
// puis reçoit le code de la salle par le canal CAST_NS.
const CAST_APP_ID = '';   // identifiant de l'appli récepteur (Google Cast SDK Developer Console)
const CAST_NS = 'urn:x-cast:app.pompelup.tv';
let castSdk = null;
function loadCastSender() {
  if (castSdk) return castSdk;
  castSdk = new Promise(resolve => {
    if (!CAST_APP_ID || !window.chrome || /iPhone|iPad/.test(navigator.userAgent)) return resolve(false);
    window.__onGCastApiAvailable = ok => {
      if (ok) cast.framework.CastContext.getInstance().setOptions({ receiverApplicationId: CAST_APP_ID, autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED });
      resolve(!!ok);
    };
    const sc = document.createElement('script');
    sc.src = 'https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';
    sc.onerror = () => resolve(false);
    document.head.appendChild(sc);
    setTimeout(() => resolve(false), 6000);
  });
  return castSdk;
}
function showCastHelp() {
  $('#cast-url').textContent = tvUrl('').replace(/^https?:\/\//, '');
  $('#cast-code').textContent = MP.code;
  $('#cast-sheet').hidden = false;
}
async function castToTv() {
  if (!MP.code) return;
  sfx.tap();
  // Appli native : sélecteur Cast / AirPlay du système, la télé reçoit le code de la salle
  if (window.PompeNative) { window.PompeNative.post('cast', { code: MP.code, url: tvUrl(MP.code) }); return; }
  if (await loadCastSender()) {
    try {
      const ctx = cast.framework.CastContext.getInstance();
      await ctx.requestSession();
      await ctx.getCurrentSession()?.sendMessage(CAST_NS, { code: MP.code });
      toast('La salle s’affiche sur la télé 📺');
      return;
    } catch (e) { if (e === 'cancel' || e?.code === 'cancel') return; }
  }
  if ('PresentationRequest' in window && !/iPhone|iPad/.test(navigator.userAgent)) {
    try { await new PresentationRequest([tvUrl(MP.code)]).start(); toast('Envoi vers la télé…'); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  showCastHelp();
}
// Côté télé (Chromecast) : récepteur Google Cast, attend le code envoyé par le téléphone
function startCastReceiver() {
  const sc = document.createElement('script');
  sc.src = 'https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js';
  sc.onload = () => {
    try {
      const rc = cast.framework.CastReceiverContext.getInstance();
      rc.addCustomMessageListener(CAST_NS, ev => {
        const code = String(ev.data?.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (code.length === 5 && code !== MP.code) { TVM.game = null; TVM.phase = 'lobby'; tvJoin(code); }
      });
      rc.start({ customNamespaces: { [CAST_NS]: cast.framework.system.MessageType.JSON }, disableIdleTimeout: true, skipPlayersLoad: true });
    } catch (e) {}
  };
  document.head.appendChild(sc);
}
function tvBoot(code) {
  MP.isTv = true;
  document.body.classList.add('is-tv-mode');
  $('#app').hidden = true;
  $('#tv-screen').hidden = false;
  $('#tv-road').appendChild($('#stage'));   // la télé reprend la vraie scène de jeu, en plein écran
  tvCamp();
  // Chromecast / écran AirPlay : le son démarre tout seul, pas besoin de toucher
  if (/[?&](cast|screen)\b/.test(location.search) || /CrKey/.test(navigator.userAgent)) TVM.unlocked = true;
  if (/[?&]cast\b/.test(location.search) || /CrKey/.test(navigator.userAgent)) startCastReceiver();
  $('#tv-sound').hidden = TVM.unlocked;
  if (code) tvJoin(code);
  else if (/[?&]cast\b/.test(location.search)) { $('#tv-main').hidden = false; $('#tv-body').innerHTML = '<div class="tv-lobby"><div class="tv-logo is-big">' + window.PompeLogo.html + '</div><p>Connexion au téléphone…</p></div>'; }
  else { $('#tv-join').hidden = false; setTimeout(() => $('#tv-code').focus(), 200); }
}
async function tvJoin(code) {
  $('#tv-join').hidden = true; $('#tv-main').hidden = false;
  await mpOpen(code);
  if (MP.code) tvRender();
}
// Décor de la télé : le campement entre les parties, la route pendant
const tvLeader = () => { const r = tvPeople().sort((a, b) => (b.score || 0) - (a.score || 0)); return (r[0]?.score ? r[0] : mpHost()) || r[0] || null; };
function tvCamp() { const p = tvLeader(); campFill($('#tv-camp'), busSafe(p?.bus), COSMETICS.disc.some(d => d.id === p?.disc) ? p.disc : 'classic'); }
function tvScene(road) { if ($('#tv-road').hidden === !road) return; $('#tv-road').hidden = !road; $('#tv-camp').hidden = road; $('#tv-screen').classList.toggle('is-road', road); if (road) roadLayout(); }
function tvDrive() {   // le premier du classement prend le volant de son propre camping-car
  const p = tvLeader(); if (!p || TVM.driver === p.id) return;
  const first = !TVM.driver; TVM.driver = p.id; roadDriver(busSafe(p.bus), window.PompeChar.byId(p.skin));
  say(first ? 'En route !' : `${p.name} prend le volant !`);
}
// Les autres dansent sur le toit ; ils sautent quand ils ont répondu, et on voit qui a trouvé
function tvCrew(found) {
  const ps = tvPeople().sort((a, b) => a.joined - b.joined).filter(p => p.id !== TVM.driver).slice(0, 7), sig = ps.map(p => p.id + p.skin).join(), box = $('#crew');
  if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = ps.map(p => crewOne(window.PompeChar.byId(p.skin), `<b class="cw-n">${esc(p.name)}</b>`, ` data-id="${p.id}"`)).join(''); crewPlace(box); $$('.cw', box).forEach(e => e.classList.add('is-here')); }
  $$('.cw', box).forEach(e => { const p = MP.players.get(e.dataset.id); e.classList.toggle('is-done', !found && (p?.i || 0) > TVM.round); e.classList.toggle('is-win', !!found?.has(e.dataset.id)); e.classList.toggle('is-sad', !!found && !found.has(e.dataset.id)); });
}
// Les joueurs de la partie affichée : quelqu'un qui entre dans la salle en cours de route n'est pas attendu
function tvPeople() { const l = mpPeople(), p = TVM.game && TVM.phase !== 'lobby' ? l.filter(q => q.gid === TVM.game.id) : l; return p.length ? p : l; }
/* La télé suit les téléphones : ils ont changé de chanson, quelqu'un est parti, ou elle a raté le départ. */
function tvFollow() {
  const g = TVM.game, ps = mpPeople(), on = /^(play|reveal|board)$/.test(TVM.phase);
  if (ps.some(p => p.gid && p.gid !== g?.id && !p.done) && Date.now() - (TVM.ask || 0) > 3000) { TVM.ask = Date.now(); MP.tx?.send({ t: 'hello', p: mpSelf() }); }   // une partie tourne sans moi : je demande à la prendre en route
  if (!g || !on) return tvRender();
  const mine = ps.filter(p => p.gid === g.id), at = Math.min(g.songs.length - 1, Math.max(0, ...mine.map(p => p.at || 0)));
  if (!ps.length || (mine.length && mine.every(p => p.done) && TVM.phase === 'play')) {   // tout le monde est parti, ou a déjà fini
    clearTimeout(TVM.t); clearTimeout(TVM.tb); TVM.phase = ps.length ? 'end' : 'lobby'; if (!ps.length) TVM.game = null; MP.inGame = false; fxStop(); hush(TVM.audio); return tvRender();
  }
  if (at > TVM.round) { clearTimeout(TVM.t); clearTimeout(TVM.tb); TVM.round = at; return tvPlayRound(); }
  tvCheck();
}
function tvStart(game, at = 0) {
  clearTimeout(TVM.t); clearTimeout(TVM.tb);
  MP.inGame = true; TVM.game = game; TVM.round = Math.min(at || 0, game.songs.length - 1); TVM.shown = -1; TVM.phase = 'play'; TVM.boardDone = -1;
  TVM.plan = twistPlan({ fixed: game.songs, mode: game.mode || 'choice', folie: game.folie }, game.songs.length);
  if (!at) mpPeople().forEach(p => Object.assign(p, { score: 0, found: 0, i: 0, at: 0, done: false, ready: false }));
  Object.assign(G, { phase: 'tv', songs: game.songs.map(id => SONG.get(id)).filter(Boolean), cfg: { multi: true, fixed: game.songs }, i: TVM.round, fever: false, tw: null, x2: false, lastX2: false, hikeAt: -1, combo: 0 }); TVM.driver = null;
  tvScene(true); tvDrive(); roadStart(G.cfg);
  tvPlayRound();
}
async function tvPlayRound() {
  const g = TVM.game, s = SONG.get(g.songs[TVM.round]);
  TVM.phase = 'play';
  TVM.base = Object.fromEntries(tvPeople().map(p => [p.id, p.found || 0]));
  TVM.prevScore = Object.fromEntries(tvPeople().map(p => [p.id, p.score || 0]));
  TVM.tw = TVM.plan?.[TVM.round] || null; G.i = TVM.round; if (TVM.round) say(TVM.round === g.songs.length - 1 && g.folie !== false ? 'La dernière compte double !' : HOST_LINES.start(TVM.round + 1)); roadRound(TVM.round); $('#disc').classList.remove('is-revealed', 'is-spinning'); $('#disc-art').classList.remove('has-src'); $('#tonearm').classList.remove('is-on'); $('#tw-tag').hidden = true;
  $('#disc-label').style.background = s?.color || 'var(--orange)'; tvDrive(); tvCrew();
  tvRender();
  fxStop(); hush(TVM.audio);
  const r = TVM.round, still = () => TVM.game === g && TVM.round === r && TVM.phase === 'play', tw = TVM.tw;
  const wheel = tw ? twistShow($('#tv-tw'), tw, still) : null;
  const radio = wheel ? null : roadRadio(), pv = s && await fetchPreview(s);
  if (wheel) await wheel;
  if (still()) await (radio || roadRadio());
  if (still()) { $('#disc').classList.add('is-spinning'); $('#tonearm').classList.add('is-on'); }
  if (!still() || g.mode === 'stems') return;   // Crescendo : les instruments s'écoutent sur les téléphones, la chanson arrive avec la réponse
  settleAhead(s);
  tvSon(pv ? await playSong(TVM.audio, s, pv, tw, still) : 'ko');
  setTimeout(() => { if (still()) preload(SONG.get(g.songs[r + 1])); }, 900);
}
// La télé n'a pas le droit de jouer (il lui faut un clic : on montre le bouton du son) ou la chanson n'arrive pas : les téléphones prennent le relais
function tvSon(res) {
  if (res === 'stop') return;
  const was = TVM.unlocked && !TVM.ko; TVM.unlocked = res !== 'tap' && (TVM.unlocked || res === 'ok'); TVM.ko = res === 'ko' || res === 'slow'; if (TVM.ko) hush(TVM.audio);
  if (was !== (TVM.unlocked && !TVM.ko) || TVM.told !== TVM.game?.id) { TVM.told = TVM.game?.id; mpTellMe(); tvRender(); }
}
// Tout le monde a répondu à la manche en cours : on révèle, puis manche suivante (même rythme que les téléphones)
function tvCheck() {
  if (!TVM.game || TVM.phase !== 'play') return;
  const ps = tvPeople();
  if (!ps.length || !ps.every(p => (p.i || 0) > TVM.round)) { tvRender(); return; }
  TVM.phase = 'reveal'; TVM.shown = TVM.round;
  if (TVM.tw || TVM.game.mode === 'stems') { const k = TVM.round, s = SONG.get(TVM.game.songs[k]); fxStop(); fetchPreview(s).then(p => { const still = () => TVM.round === k && TVM.phase !== 'play'; if (p && still()) playSong(TVM.audio, s, p, null, still).then(tvSon); }); }   // la vraie chanson, enfin
  const found = new Set(ps.filter(p => (p.found || 0) > (TVM.base[p.id] || 0)).map(p => p.id)), art = knownArt(TVM.game.songs[TVM.round]), img = $('#disc-art');
  if (art) { img.onload = () => img.classList.add('has-src'); img.src = art; }
  $('#disc').classList.add('is-revealed'); $('#tw-tag').hidden = true; tvCrew(found); found.size ? roadWin() : roadFail(); roadHead(found.has(TVM.driver) ? 'grin' : 'sad');
  tvRender();
  clearTimeout(TVM.t);
  const boardOn = TVM.game.board !== false && TVM.round < TVM.game.songs.length - 1;
  if (boardOn) TVM.tb = setTimeout(() => { if (TVM.phase === 'reveal') { TVM.phase = 'board'; tvRender(); } }, 3000);
  TVM.t = setTimeout(() => {
    if (TVM.round >= TVM.game.songs.length - 1) { TVM.phase = 'end'; MP.inGame = false; fxStop(); hush(TVM.audio); tvRender(); return; }
    TVM.round++; tvPlayRound();
  }, boardOn ? 9000 : 3200);
}
// Le salon d'attente en grand : l'intérieur du camping-car de l'hôte
function tvBord(ps) {
  const B = TVM.bord || (TVM.bord = window.PompeLobby.ouvre($('#tv-bord'), 'tele', Object.assign({ boutons: false }, BORD))), h = mpHost(); $('#tv-bord').hidden = false;
  B.bus(busSafe(h?.bus)); B.dehors(window.PompeCamp.now());
  B.maj(ps.map(p => Object.assign({}, p, { arrive: mpFresh(p) })), { hote: MP.pub ? null : h?.id, vivant: !document.hidden }); B.route(ps.length >= 2 && ps.every(p => p.ready));
}
// Un joueur en pied, son nom et son état
const tvGuest = (p, mood, sub, cls = '', rank) => `<div class="tv-g${cls}"><span class="tv-gc">${charHTML(window.PompeChar.byId(p.skin), { mood })}</span><b>${esc(p.name)}</b><small>${sub}</small>${rank ? `<i>${rank}</i>` : ''}</div>`;
function tvRender() {
  if (!MP.isTv) return;
  const ps = (TVM.phase === 'end' ? mpPeople() : tvPeople()).sort((a, b) => a.joined - b.joined), ranked = tvPeople().sort((a, b) => (b.score || 0) - (a.score || 0));
  const av = p => `<span class="tv-av">${headHTML(p)}</span>`;
  $('#tv-hint').innerHTML = MP.code ? `Rejoins sur ton téléphone : Multijoueur → code <b>${MP.code}</b>` : '';
  $('#tv-sound').hidden = TVM.unlocked;
  const g = TVM.game;
  $('#tv-round').textContent = g && TVM.phase !== 'end' ? `Manche ${TVM.round + 1}/${g.songs.length}` : '';
  $('#tv-board').innerHTML = `<h2>Classement</h2>${ranked.map((p, k) => `<div class="tv-rk"><i>${k + 1}</i>${av(p)}<b>${esc(p.name)}</b><em>${fmt(p.score || 0)}</em></div>`).join('') || '<p>En attente des joueurs…</p>'}`;
  const body = $('#tv-body');
  $('#tv-screen').dataset.phase = !g ? 'lobby' : TVM.phase;
  tvScene(!!g && TVM.phase !== 'lobby' && TVM.phase !== 'end');
  $('#tv-bord').hidden = !(!g || TVM.phase === 'lobby');
  if (!g || TVM.phase === 'lobby') {
    const ready = ps.filter(p => p.ready).length; tvBord(ps);
    body.innerHTML = `<div class="tv-lobby"><div class="tv-ticket"><small>Code de la salle</small><div class="tv-code">${MP.code || '-----'}</div>
      <p>Sur ton téléphone : <b>Multijoueur</b>, tape ce code, puis <b>Je suis prêt</b></p></div>
      ${ps.length ? `<p class="tv-status">${ready}/${ps.length} prêts</p>` : '<p class="tv-status">En attente des joueurs…</p>'}</div>`;
    return;
  }
  if (TVM.phase === 'end') {
    tvCamp();
    body.innerHTML = `<div class="tv-end"><h1>${ranked[0] ? `${esc(ranked[0].name)} gagne !` : 'Partie terminée !'}</h1><div class="tv-line is-podium">${[1, 0, 2].map(k => ranked[k] ? tvGuest(ranked[k], k === 0 ? 'grin' : 'happy', `${fmt(ranked[k].score || 0)} pts`, ` p${k + 1}`, k + 1) : '').join('')}</div>
      <p class="tv-status">On rejoue ? Appuyez sur « Je suis prêt » (${ps.filter(p => p.ready).length}/${ps.length})</p></div>`;
    if (TVM.endFor !== g.id) { TVM.endFor = g.id; confetti(120); sfx.fanfare(); }
    return;
  }
  const s = SONG.get(g.songs[TVM.round]);
  const answered = ps.filter(p => (p.i || 0) > TVM.round).length;
  if (TVM.phase === 'play') { tvDrive(); tvCrew(); }
  if (TVM.phase === 'board') {
    if (TVM.boardDone === TVM.round) return;   // pas de redessin pendant l'animation
    TVM.boardDone = TVM.round;
    body.innerHTML = `<div class="tv-boardscr"><h1>Classement après la manche ${TVM.round + 1}</h1><div class="ab-list tv-ab" id="tv-ab"></div>
      <div class="tv-banter">${mpBanter(TVM.round, ps, TVM.prevScore || {}, g.tone).map((t, k) => `<p style="animation-delay:${2.1 + k * .9}s">${esc(t)}</p>`).join('')}</div></div>`;
    animateBoard($('#tv-ab'), ps, TVM.prevScore || {}, { rowH: Math.round(innerHeight * Math.min(.1, .54 / Math.max(1, ps.length))) });   // la place des piques est gardée en dessous
    return;
  }
  if (TVM.phase === 'reveal' && s) {
    const found = ps.filter(p => (p.found || 0) > (TVM.base[p.id] || 0));
    if (g.mode === 'year') {   // chacun est placé selon l'écart avec la bonne année
      const near = ps.slice().sort((a, b) => Math.abs((a.y || 0) - s.year) - Math.abs((b.y || 0) - s.year));
      body.innerHTML = `<div class="tv-reveal is-year"><div class="tv-cover">${coverHTML(s)}</div><div class="tv-rv-txt"><small>C’était en…</small><h1>${s.year}</h1><h2>${esc(s.title)} · ${esc(byOf(s))}</h2>${adLine(s, false) ? `<p class="tv-ad">${esc(adLine(s, false))}</p>` : ''}
      <div class="tv-years">${near.map(p => { const d = p.y ? Math.abs(p.y - s.year) : null; return `<span class="${d === 0 ? 'is-top' : d != null && d <= YEAR_NEAR ? 'is-ok' : 'is-ko'}">${av(p)}<b>${esc(p.name)}</b><em>${p.y || '—'}</em><i>${d == null ? 'pas répondu' : d === 0 ? 'pile poil !' : `${plural(d, 'an', 'ans')} d’écart`}</i></span>`; }).join('')}</div>
</div></div>`;
      return;
    }
    body.innerHTML = `<div class="tv-reveal"><div class="tv-cover">${coverHTML(s)}</div><div class="tv-rv-txt"><small>C’était…</small><h1>${esc(s.title)}</h1><h2>${esc(byOf(s))}${adLine(s) ? '' : dated(s)}</h2>${adLine(s) ? `<p class="tv-ad">${esc(adLine(s))}</p>` : ''}
      <div class="tv-found">${found.length ? found.map(p => `<span>${av(p)}${esc(p.name)}</span>`).join('') : '<span class="tv-none">Personne n’a trouvé !</span>'}</div>
</div></div>`;
    return;
  }
  body.innerHTML = `<div class="tv-play">${TVM.tw ? `<div class="tv-twist" style="--c:${TWISTS[TVM.tw].c}">${ico(TWISTS[TVM.tw].icon)}${TWISTS[TVM.tw].name} · points ×2</div>` : TVM.round && TVM.round === g.songs.length - 1 && g.folie !== false ? '<div class="tv-twist" style="--c:#E5484D">Dernière chanson · points ×2</div>' : ''}<h1>${s && themeOf(s) ? themeOf(s)[g.mode === 'year' ? 'when' : 'ask'] : `${g.mode === 'year' ? 'C’est sorti en quelle année' : 'Quelle est cette chanson'}&nbsp;?`}</h1>${g.mode === 'stems' ? '<p class="tv-status">Écoute les instruments sur ton téléphone</p>' : ''}<p class="tv-status">${answered}/${ps.length} ont répondu</p></div>`;
}

/* Chat & réactions du salon */
const MP_EMOJIS = ['😂', '🔥', '👏', '😮', '💜', '🎵', '🏆', '😭'];
MP.chat = [];
let chatLast = 0, reactLast = 0;
function mpAddChat(m) {
  const text = String(m.text || '').slice(0, 120).trim();
  if (!text) return;
  // Salon public (inconnus) : seulement les messages rapides prédéfinis, jamais de texte libre
  if (MP.pub && !MP_QUICK.includes(text)) return;
  if (MP.isTv) TVM.bord?.bulle(m.id, text); else if (currentScreen() === 'multi') mpBord?.bulle(m.id, text);   // la bulle au-dessus de sa tête
  MP.chat.push({ id: m.id, name: String(m.name || 'Joueur').slice(0, 16), skin: m.skin, text, me: m.id === MP.me?.id });
  if (MP.chat.length > 50) MP.chat.shift();
  renderChat();
  if (!m.id || m.id !== MP.me?.id) { sfx.tap(); if (currentScreen() !== 'multi') toast(`${m.name} : ${text}`); }
}
function renderChat() {
  const box = $('#mp-msgs'); if (!box) return;
  if (!$('#mp-emojis').children.length) $('#mp-emojis').innerHTML = MP_EMOJIS.map(e => `<button class="mp-emo" type="button" data-emo="${e}" aria-label="Réagir ${e}">${e}</button>`).join('');
  if (!$('#mp-quick').children.length) $('#mp-quick').innerHTML = MP_QUICK.map(q => `<button class="mp-qk" type="button" data-qk="${esc(q)}">${esc(q)}</button>`).join('');
  box.innerHTML = MP.chat.length ? MP.chat.map(c => `<div class="mp-msg${c.me ? ' is-me' : ''}">${c.me ? '' : `<span class="mpl-av">${headHTML(MP.players.get(c.id) || c)}</span>`}<p>${c.me ? '' : `<b>${esc(c.name)}</b>`}${esc(c.text)}</p></div>`).join('') : '<p class="mp-msg-empty">Dis bonjour à la salle !</p>';
  box.scrollTop = box.scrollHeight;
}
function mpSendChat(text) {
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!text || !MP.tx) return;
  const now = Date.now();
  if (now - chatLast < 700) { toast('Doucement, une seconde !'); return; }
  chatLast = now;
  const m = { t: 'chat', id: MP.me.id, name: displayName(), skin: store.equip.skin, text };
  MP.tx.send(m);
  mpAddChat(m);
}
function mpReact(e) {
  if (!MP.tx || !MP_EMOJIS.includes(e)) return;
  const now = Date.now();
  if (now - reactLast < 400) return;
  reactLast = now;
  MP.tx.send({ t: 'react', id: MP.me.id, name: displayName(), e });
  mpFloat(e, null);
  buzz(10);
}
// L'emoji s'envole sur l'écran de tout le monde (salon ou partie)
function mpFloat(e, name) {
  if (!MP_EMOJIS.includes(e)) return;
  const host = MP.isTv ? $('#tv-screen') : currentScreen() === 'game' ? $('#mp-react') : $('#screen-multi');
  if (!host || REDUCED) { if (name && currentScreen() === 'game') toast(`${name} ${e}`); return; }
  const el = document.createElement('span');
  el.className = 'mp-float';
  el.style.left = `${10 + Math.random() * 75}%`;
  el.innerHTML = `${e}${name ? `<small>${esc(name)}</small>` : ''}`;
  host.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// Saisie : le champ reste collé en bas, juste au-dessus du clavier virtuel
if (window.visualViewport) {
  const vv = window.visualViewport;
  const kb = () => document.documentElement.style.setProperty('--kb', `${Math.max(0, window.innerHeight - vv.height - vv.offsetTop)}px`);
  vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb);
}

/* ---------------- Événements ---------------- */
const soloCfg = () => { const p = store.prefs, m = modeOf(); return m === 'survie' ? { cat: p.cat, mode: 'choice', endless: true, rounds: 9999 } : { cat: p.cat, mode: m, rounds: p.rounds }; };
const quickPlay = () => { unlockAudio(); startGame(soloCfg()); };
$('#btn-play').addEventListener('click', quickPlay);
$('#home-boosters').addEventListener('click', () => { totalBoosters() ? openBooster() : show('shop'); });
$('#tabbar').addEventListener('click', e => { const t = e.target.closest('.tab'); if (t && t.dataset.tab !== currentScreen()) { unlockAudio(); show(t.dataset.tab); } });
$('#home-coins').addEventListener('click', () => show('shop'));
$('#mis-card').addEventListener('click', openMissions);
$('#daily-card').addEventListener('click', playDaily);
$('#upsell').addEventListener('click', openUpsell);
$('#hm-skins').addEventListener('click', () => { unlockAudio(); sfx.tap(); openSkin(mySkin().id); });
$('#hm-bus').addEventListener('click', honkBus);
$('#hm-bus-cta').addEventListener('click', () => { $('#hm-bus-cta').hidden = true; sfx.tap(); show('shop'); shopNavTo('sh-bus'); });
$('#hm-gift').addEventListener('click', () => { unlockAudio(); claimGift(); renderHomeStage(); });
$('#home-streak').addEventListener('click', () => {
  const s = currentStreak();
  toast(playedToday() ? `${plural(s, 'jour', 'jours')} d’affilée, bravo !` : s ? `Joue aujourd’hui pour garder ta série de ${s} jours` : 'Joue une partie pour lancer ta série');
});
$('#cat-list').addEventListener('click', e => { const b = e.target.closest('.cat'); if (!b) return; store.prefs.cat = b.dataset.cat; save(); sfx.tap(); renderModes(); });
$('#rounds-seg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; store.prefs.rounds = +b.dataset.rounds; save(); sfx.tap(); renderModes(); });
// Comme dans Brawl Stars : on touche un jeu, il est choisi et on revient au gros bouton JOUER
$('#mode-seg').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; store.prefs.mode = b.dataset.mode; save(); sfx.pop(); buzz(15); renderModes(); setTimeout(() => show('home'), 220); });
$('#mode-extra').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; unlockAudio(); if (b.dataset.mode === 'daily') { show('home'); playDaily(); } else { if (!MP.code) PUB.view = 'start'; show('multi'); } });
$('#mode-banner').addEventListener('click', () => { sfx.tap(); show('modes'); });
$('#modes-back').addEventListener('click', () => show('home'));

$('#choices').addEventListener('click', e => { const b = e.target.closest('.choice'); if (b) onChoice(b); });
$('#type-box').addEventListener('submit', e => { e.preventDefault(); G.cfg?.daily ? submitText($('#type-input').value) : submitBoth(); });
$('#type-input').addEventListener('input', e => { typeField = 'title'; renderSuggestions(e.target.value); });
$('#type-artist').addEventListener('input', e => { typeField = 'artist'; renderSuggestions(e.target.value); });
$('#type-input').addEventListener('focus', () => { typeField = 'title'; $('#suggest').innerHTML = ''; });
$('#type-artist').addEventListener('focus', () => { typeField = 'artist'; $('#suggest').innerHTML = ''; });
$('#suggest').addEventListener('click', e => {
  const b = e.target.closest('.sug'); if (!b) return;
  if (b.dataset.fill) {
    // Saisie libre : la suggestion remplit seulement son champ
    const el = b.dataset.fill === 'artist' ? $('#type-artist') : $('#type-input');
    el.value = b.dataset.v;
    $('#suggest').innerHTML = '';
    const other = b.dataset.fill === 'artist' ? $('#type-input') : $('#type-artist');
    if (!other.value && matchMedia('(pointer: fine)').matches) other.focus();
    return;
  }
  $('#type-input').value = b.querySelector('b').textContent;
  submitText(b.querySelector('b').textContent, b.dataset.id);
});
$('#btn-hint').addEventListener('click', useHint);
$('#jk-x2').addEventListener('click', () => useJoker('x2'));
$('#jk-steal').addEventListener('click', () => useJoker('steal'));
// Réécouter l'extrait depuis la bulle du présentateur
$('#btn-replay-audio').addEventListener('click', () => {
  if (!G.pv || G.cfg?.mode === 'stems' || (G.phase !== 'playing' && G.phase !== 'reveal')) return;
  unlockAudio();
  const tk = G.token; playSong(player, G.song, G.pv, G.phase === 'playing' ? G.tw : null, () => tk === G.token).then(r => { if (r === 'ok' && G.mute && tk === G.token) { G.mute = false; stopBeat(); $('#clues').hidden = true; $('#stage-status').textContent = ''; } });
  const b = $('#btn-replay-audio');
  b.classList.remove('is-playing'); void b.offsetWidth; b.classList.add('is-playing');
  setTimeout(() => b.classList.remove('is-playing'), 1600);
});
const holdEl = $('#hold');
// Cadran des années : glisser avec élan, décennies, − et + (rester appuyé pour défiler)
{
  const dial = $('#yr-dial'); let d = null;
  dial.addEventListener('pointerdown', e => { if (G.phase !== 'playing' || G.cfg?.mode !== 'year') return; e.preventDefault(); cancelAnimationFrame(YR.raf); dial.setPointerCapture?.(e.pointerId); YR.touched = true; d = { x: e.clientX, v: YR.v, lx: e.clientX, lt: performance.now(), s: 0, moved: false }; });
  dial.addEventListener('pointermove', e => { if (!d) return; const now = performance.now(), dt = Math.max(8, now - d.lt); if (Math.abs(e.clientX - d.x) > 4) d.moved = true; d.s = d.s * .6 + (e.clientX - d.lx) / dt * .4; d.lx = e.clientX; d.lt = now; yearShow(d.v - (e.clientX - d.x) / YR.w); });
  const up = e => { if (!d) return; const q = d; d = null; if (!q.moved) { const r = dial.getBoundingClientRect(); return yearGlide(YR.v + (e.clientX - r.left - r.width / 2) / YR.w, 260); } yearGlide(YR.v - (performance.now() - q.lt > 90 ? 0 : q.s) * 170 / YR.w, 420); };
  ['pointerup', 'pointercancel'].forEach(n => dial.addEventListener(n, up));
  dial.addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[e.key]; if (k) { e.preventDefault(); yearMove(Math.round(YR.v) + k); } else if (e.key === 'Enter') { e.preventDefault(); yearSubmit(); } });
  $('#yr-dec').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (!b) return; const D = +b.dataset.d, y = Math.round(YR.v); yearMove(Math.floor(y / 10) * 10 === D ? y : D + 5); });
  [['#yr-minus', -1], ['#yr-plus', 1]].forEach(([sel, k]) => {
    const b = $(sel), stop = () => { clearTimeout(YR.hold); clearInterval(YR.hold); };
    b.addEventListener('pointerdown', () => { stop(); if (b.disabled) return; YR.touched = true; const go = () => { cancelAnimationFrame(YR.raf); yearShow(Math.round(YR.v) + k); }; go(); YR.hold = setTimeout(() => { YR.hold = setInterval(() => { if (G.phase !== 'playing') return stop(); go(); }, 85); }, 380); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(n => b.addEventListener(n, stop));
    b.addEventListener('click', e => { if (!e.detail && !b.disabled) yearMove(Math.round(YR.v) + k); });   // clavier et lecteurs d'écran
  });
  $('#yr-ok').addEventListener('click', () => { sfx.tap(); yearSubmit(); });
}
holdEl.addEventListener('pointerdown', e => { if (G.cfg?.mode !== 'stems') return; e.preventDefault(); holdEl.setPointerCapture?.(e.pointerId); holdStart(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => holdEl.addEventListener(ev, holdEnd));
holdEl.addEventListener('contextmenu', e => { if (G.cfg?.mode === 'stems') e.preventDefault(); });
$('#stems').addEventListener('click', e => { const b = e.target.closest('.stem'); if (b && !b.disabled) addStem(); });
document.addEventListener('keydown', e => { if (e.code === 'Space' && G.cfg?.mode === 'stems' && G.phase === 'playing' && document.activeElement?.tagName !== 'INPUT') { e.preventDefault(); holdStart(); } });
document.addEventListener('keyup', e => { if (e.code === 'Space') holdEnd(); });
$('#btn-next').addEventListener('click', nextRound);
$('#btn-quit').addEventListener('click', () => {
  if (G.phase === 'done' || G.phase === 'idle') return show('home');
  if (G.cfg?.endless && G.pot && !isLast() && (G.phase === 'playing' || G.phase === 'reveal')) return askStop('stop');
  $('#quit-char').innerHTML = meHTML({ mood: 'sad' });
  $('#quit-sheet').hidden = false;
  kbFocus($('#quit-cancel'));
});
$('#quit-cancel').addEventListener('click', () => { $('#quit-sheet').hidden = true; });
$('#quit-confirm').addEventListener('click', quitGame);
$('#quit-sheet').addEventListener('click', e => { if (e.target.id === 'quit-sheet') $('#quit-sheet').hidden = true; });
$('#btn-home').addEventListener('click', () => { if (G.cfg?.multi && MP.pub) mpLeave(true); show('home'); });
$('#btn-replay').addEventListener('click', () => { if (G.cfg?.daily) show('home'); else if (G.cfg?.multi) show('multi'); else startGame(G.cfg); });
$('#btn-share').addEventListener('click', share);
$('#sh-go').addEventListener('click', shareGo);
$('#sh-save').addEventListener('click', shareSave);
$('#sh-copy').addEventListener('click', shareCopy);
$('#share-sheet').addEventListener('click', e => { if (e.target.id === 'share-sheet' || e.target.closest('#sh-close')) $('#share-sheet').hidden = true; });
$('#btn-stop').addEventListener('click', () => { sfx.tap(); askStop('stop'); });
$('#btn-stop2').addEventListener('click', () => { sfx.tap(); askStop('stop'); });
$('#sto-stop').addEventListener('click', () => answerStop(true));
$('#sto-go').addEventListener('click', () => answerStop(false));
$('#res-pass').addEventListener('click', () => { if (G.rider) { unlockAudio(); sfx.tap(); openSkin(G.rider.id); } });
$('#mp-folie').addEventListener('change', e => mpSetCfg('folie', e.target.checked));
$('#rb-open').addEventListener('click', openBooster);
$('#streak-ok').addEventListener('click', () => { $('#streak-overlay').hidden = true; });

// Booster
const packEl = $('#pack');
packEl.addEventListener('pointerdown', onPackDown);
packEl.addEventListener('pointermove', onPackMove);
packEl.addEventListener('pointerup', onPackUp);
packEl.addEventListener('pointercancel', onPackUp);
packEl.addEventListener('pointerleave', () => { if (!drag) resetTilt(); });
packEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoTear(0); } });
$('#bo-stage').addEventListener('click', e => {
  if (!BO) return;
  if (BO.state === 'cards' && e.target.closest('.vc.is-current')) revealCard();
  else if (BO.state === 'revealed') nextCard();
});
$('#bo-close').addEventListener('click', closeBooster);
$('#bo-next').addEventListener('click', () => { if (totalBoosters()) openBooster(); else closeBooster(); });
$('#bo-to-coll').addEventListener('click', () => { closeBooster(); show('collection'); });

// Collection
$('#coll-open').addEventListener('click', openBooster);
$('#coll-empty-play').addEventListener('click', () => {
  if (totalBoosters()) openBooster();
  else quickPlay();
});
$('#rar-filter').addEventListener('click', e => { const b = e.target.closest('.rf'); if (!b) return; COLL.filter = b.dataset.r; COLL.shown = 60; COLL.wall = 0; renderCollection(); });
$('#coll-top').addEventListener('scroll', e => { const t = e.target, p = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); if (p !== COLL.wall) { COLL.wall = p; $$('#wall-dots i').forEach((d, k) => d.classList.toggle('is-on', k === p)); } }, { passive: true });
$('#wall-dots').addEventListener('click', e => { const d = e.target.closest('i[data-p]'); if (d) { const t = $('#coll-top'); t.scrollTo({ left: +d.dataset.p * t.clientWidth, behavior: 'smooth' }); } });
$('#screen-collection').addEventListener('click', e => {
  if (e.target.closest('#coll-more')) { COLL.shown += 60; renderCollection(); return; }
  if (e.target.closest('#nook-char')) { charChat(); return; }
  const t = e.target.closest('.frame.vt'); if (t) openVinyl(t.dataset.id);
});
$('#vs-close').addEventListener('click', closeVinyl);
$('#room-edit').addEventListener('click', openRoom);
$('#rm-close').addEventListener('click', closeRoom);
$('#room-sheet').addEventListener('click', e => {
  if (e.target.id === 'room-sheet') return closeRoom();
  const tab = e.target.closest('#rm-tabs button'); if (tab) { RM.tab = tab.dataset.rt; renderRoomSheet(); return; }
  const un = e.target.closest('[data-unpin]'); if (un) { const p = roomPins(); p[+un.dataset.unpin] = null; store.room.pins = p; RM.slot = +un.dataset.unpin; save(); renderRoomSheet(); return; }
  const sl = e.target.closest('.rm-slot'); if (sl) { RM.slot = +sl.dataset.slot; sfx.tap(); renderRoomSheet(); return; }
  const v = e.target.closest('[data-pin]'); if (v) { pinVinyl(v.dataset.pin); return; }
  const sw = e.target.closest('[data-sw]'); if (sw) { const [k, id] = sw.dataset.sw.split(':'); store.room[k] = id; save(); sfx.pop(); applyRoomStyle(); renderRoomSheet(); }
});
$('#rm-q').addEventListener('input', e => { RM.q = e.target.value; renderRoomSheet(); });

$('#bx-open-all').addEventListener('click', openAllBoosters);
$('#ao-ok').addEventListener('click', () => closeAllOpen(false));
$('#ao-coll').addEventListener('click', () => closeAllOpen(true));
$('#bx-open').addEventListener('click', () => { totalBoosters() ? openBooster() : show('home'); });
$('#screen-boosters').addEventListener('click', e => {
  const pk = e.target.closest('.pk'); if (pk) { openPack(pk.dataset.pack); return; }
  const v = e.target.closest('.bx-v'); if (v) openVinyl(v.dataset.id);
});
$('#me-btn').addEventListener('click', () => show('profile'));
$('#pf-back').addEventListener('click', () => show('home'));
$('#pass-buy').addEventListener('click', buyPass);
$('#pass-claim-all').addEventListener('click', claimAllPass);
$('#pass-track').addEventListener('click', e => { const b = e.target.closest('.pvc.is-ready'); if (b) claimPass(+b.dataset.k, b.dataset.gold === '1'); });
// Menu Jouer & multijoueur
$('#mode-multi').addEventListener('click', () => { unlockAudio(); if (!MP.code) PUB.view = 'start'; show('multi'); });
// Retour : depuis un salon on revient à la liste des salons, depuis la liste à l'accueil
$('#mp-back').addEventListener('click', () => {
  if (MP.code) { mpLeave(); window.scrollTo(0, 0); }
  else if (PUB.view === 'pub') { PUB.view = 'start'; mpErr(''); renderMulti(); window.scrollTo(0, 0); }
  else show('home');
});
$('#pub-open').addEventListener('click', () => { PUB.view = 'pub'; sfx.tap(); mpErr(''); renderMulti(); window.scrollTo(0, 0); });
$('#pub-modes').addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; PUB.mode = b.dataset.m; sfx.tap(); renderPubList(); });
$('#pub-list').addEventListener('click', e => { const b = e.target.closest('[data-pub]'); if (!b || b.disabled) return; unlockAudio(); mpErr(''); mpOpen(b.dataset.pub); });
$('#pub-quick').addEventListener('click', () => { unlockAudio(); pubQuick(); });
$('#mp-pub').addEventListener('click', e => { if (e.target.closest('[data-pb="invite"]')) openInvite(); else if (e.target.closest('[data-pb="tv"]')) castToTv(); });
$('#mp-quick').addEventListener('click', e => { const b = e.target.closest('[data-qk]'); if (b) mpSendChat(b.dataset.qk); });
$('#res-pub-leave').addEventListener('click', () => { mpLeave(true); show('multi'); });
$('#res-pub-ready').addEventListener('click', toggleReady);
$('#mp-create').addEventListener('click', () => { mpErr(''); mpOpen(newCode()); });
$('#mp-join').addEventListener('click', () => { mpErr(''); mpOpen($('#mp-code').value); });
$('#mp-code').addEventListener('keydown', e => { if (e.key === 'Enter') $('#mp-join').click(); });
$('#mp-code').addEventListener('input', e => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); });
$('#mp-leave').addEventListener('click', () => mpLeave());
$('#mp-send').addEventListener('submit', e => { e.preventDefault(); mpSendChat($('#mp-text').value); $('#mp-text').value = ''; });
$('#mp-emojis').addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if (b) mpReact(b.dataset.emo); });
$('#mp-react').addEventListener('click', e => { const b = e.target.closest('[data-emo]'); if (b) mpReact(b.dataset.emo); });
$('#mp-ready').addEventListener('click', toggleReady);
$('#mp-cast').addEventListener('click', castToTv);
$('#cast-ok').addEventListener('click', () => { $('#cast-sheet').hidden = true; });
$('#tv-form').addEventListener('submit', e => { e.preventDefault(); const c = $('#tv-code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length === 5) { TVM.unlocked = true; unlockAudio(); tvJoin(c); } });
$('#tv-sound').addEventListener('click', () => {
  TVM.unlocked = true; TVM.ko = false; unlockAudio(); mpTellMe(); tvRender();
  const g = TVM.game, k = TVM.round, s = g && SONG.get(g.songs[k]), still = () => TVM.game === g && TVM.round === k && /^(play|reveal|board)$/.test(TVM.phase);
  if (s && still() && !(g.mode === 'stems' && TVM.phase === 'play')) fetchPreview(s).then(p => { if (p && still()) playSong(TVM.audio, s, p, TVM.phase === 'play' ? TVM.tw : null, still).then(tvSon); });
});
$('#steal-list').addEventListener('click', e => { const b = e.target.closest('.steal-p'); if (b && !b.disabled) chooseSteal(b.dataset.id); });
$('#steal-cancel').addEventListener('click', () => { $('#steal-sheet').hidden = true; });
$('#mp-cats').addEventListener('click', e => { const b = e.target.closest('.rf'); if (!b || !iAmHost()) return; MP.cfg.cat = b.dataset.cat; MP.tx?.send({ t: 'cfg', cfg: MP.cfg }); renderMulti(); });
function giveHost(id) {
  const p = MP.players.get(id);
  if (!p || !iAmHost()) return;
  MP.cfg.hostId = id;
  MP.tx?.send({ t: 'cfg', cfg: MP.cfg });
  MP.tx?.send({ t: 'chat', id: MP.me.id, name: displayName(), skin: store.equip.skin, text: `👑 ${p.name} est maintenant l’hôte` });
  toast(`${p.name} est maintenant l’hôte`);
  sfx.pop(); renderMulti();
}
const mpSetCfg = (k, v) => { if (!iAmHost()) return; MP.cfg[k] = v; MP.tx?.send({ t: 'cfg', cfg: MP.cfg }); sfx.tap(); renderMulti(); };
$('#mp-mode').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mpSetCfg('mode', b.dataset.v); });
$('#mp-dur').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mpSetCfg('dur', +b.dataset.v); });
$('#mp-board').addEventListener('change', e => mpSetCfg('board', e.target.checked));
$('#mp-tone').addEventListener('click', e => { const b = e.target.closest('button'); if (b) mpSetCfg('tone', b.dataset.v); });
$('#mp-jokers').addEventListener('change', e => mpSetCfg('jokers', e.target.checked));
$('#mp-rounds').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !iAmHost()) return; MP.cfg.rounds = +b.dataset.r; MP.tx?.send({ t: 'cfg', cfg: MP.cfg }); renderMulti(); });
// Invitation : notre propre fenêtre (code + WhatsApp, SMS, copier), le panneau du système en option
const inviteMsg = () => { const url = `${SITE_URL}?room=${MP.code}${EDQ}`; return { url, text: `Viens jouer au blind test avec moi sur Pompelup ! Ouvre ce lien : ${url} (ou tape le code ${MP.code} dans Multijoueur)` }; };
function openInvite() {
  if (!MP.code) return;
  const { text } = inviteMsg();
  $('#inv-code').textContent = MP.code;
  $('#inv-wa').href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  $('#inv-sms').href = `sms:${/iPhone|iPad|Mac/.test(navigator.userAgent) ? '&' : '?'}body=${encodeURIComponent(text)}`;
  $('#inv-more').hidden = !navigator.share;
  $('#invite-sheet').hidden = false;
  sfx.tap();
}
$('#mp-share').addEventListener('click', openInvite);
$('#mp-heirs').addEventListener('click', e => { const g = e.target.closest('[data-give]'); if (g) giveHost(g.dataset.give); });
$('#inv-copy').addEventListener('click', () => { const { text } = inviteMsg(); navigator.clipboard?.writeText(text).then(() => toast('Lien copié : colle-le dans un message'), () => toast(`Code : ${MP.code}`)); });
$('#inv-more').addEventListener('click', () => { const { url, text } = inviteMsg(); navigator.share?.({ title: 'Pompelup', text, url }).catch(() => {}); });
$('#inv-close').addEventListener('click', () => { $('#invite-sheet').hidden = true; });
$('#invite-sheet').addEventListener('click', e => { if (e.target.id === 'invite-sheet') $('#invite-sheet').hidden = true; });
window.addEventListener('pagehide', () => { if (MP.code) mpLeave(true); });
// Histoire

// Boutique
$('#gift-card').addEventListener('click', claimGift);
$('#deal-card').addEventListener('click', e => openItem(e.currentTarget.dataset.kind, e.currentTarget.dataset.id));
$('#screen-shop').addEventListener('click', e => {
  const pk = e.target.closest('.pk'); if (pk) { openPack(pk.dataset.pack); return; }
  const it = e.target.closest('.item'); if (it) openItem(it.dataset.kind, it.dataset.id);
  const bd = e.target.closest('[data-bundle]'); if (bd) { openBundle(bd.dataset.bundle); return; }
  const jk = e.target.closest('[data-joker]'); if (jk) { buyJoker(jk.dataset.joker); return; }
  const cp = e.target.closest('[data-coins]'); if (cp) { buyCoinPack(cp.dataset.coins); return; }
  const v = e.target.closest('[data-vid]'); if (v) { buyVinyl(v.dataset.vid); return; }
  const rf = e.target.closest('#vs-rar .rf'); if (rf) { VS.r = rf.dataset.r; VS.shown = 30; renderVinylShop(); }
});
let vsTimer = null;
$('#vs-q').addEventListener('input', e => { clearTimeout(vsTimer); vsTimer = setTimeout(() => { VS.q = e.target.value.trim(); VS.shown = 30; renderVinylShop(); }, 120); });
$('#vs-more').addEventListener('click', () => { VS.shown += 30; renderVinylShop(); });
$('#sv-close').addEventListener('click', () => { sfx.tap(); closeSkin(); });
$('#sv-prev').addEventListener('click', () => svStep(-1));
$('#sv-next').addEventListener('click', () => svStep(1));
$('#sv-strip').addEventListener('click', e => { const b = e.target.closest('.sv-th'); if (b) { sfx.tap(); svShow(b.dataset.id); } });
$('#sv-actions').addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if (b) { unlockAudio(); svAct(b.dataset.sv); } });
$('#sv-rv-ok').addEventListener('click', () => { sfx.tap(); closeSkin(); });
$('#sv-rv-wear').addEventListener('click', () => { equipItem('skin', SV.id); sfx.pop(); closeSkin(); toast('C’est ton nouveau style !'); });
$('#is-close').addEventListener('click', closeItem);
$('#is-action').addEventListener('click', () => { if (!IS) return; IS.bundle ? buyBundle() : IS.pack ? buyPack() : itemAction(); });
$('#shop-nav').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { sfx.tap(); shopNavTo(b.dataset.go); } });
window.addEventListener('scroll', () => { if (!shopNavSync.raf) shopNavSync.raf = requestAnimationFrame(() => { shopNavSync.raf = 0; shopNavSync(); }); }, { passive: true });
$('#shop-coin-btn').addEventListener('click', () => shopNavTo(coinShopOn() ? 'coin-shop' : 'sh-bundles'));
$('#sc-dots').addEventListener('click', e => { const b = e.target.closest('[data-sc]'); if (b) { SC.hold = Date.now() + 8000; scGo(+b.dataset.sc); } });
$('#sc-track').addEventListener('scroll', e => { const t = e.target, k = Math.round(t.scrollLeft / Math.max(1, t.clientWidth)); if (k !== SC.i) { SC.i = k; scDots(); scLive(260); } }, { passive: true });
$('#sc-track').addEventListener('pointerdown', () => { SC.hold = Date.now() + 8000; });
$('#sc-track').addEventListener('click', e => { const s = e.target.closest('.sc-slide'); if (s) openSkin(s.dataset.id, SC.ids); });
$('#item-sheet').addEventListener('click', e => { if (e.target.id === 'item-sheet') closeItem(); });

// Missions
$('#ms-list').addEventListener('click', e => { const b = e.target.closest('.ms-claim'); if (b) claimMission(+b.dataset.i); });
$('#ms-bonus').addEventListener('click', claimMissionBonus);
$('#ms-close').addEventListener('click', () => { $('#missions-sheet').hidden = true; });
$('#missions-sheet').addEventListener('click', e => { if (e.target.id === 'missions-sheet') $('#missions-sheet').hidden = true; });

// Récompenses
$('#rw-ok').addEventListener('click', () => closeReward(true));
$('#rw-later').addEventListener('click', () => closeReward(false));

// Profil
$('#pf-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; PF_TAB = b.dataset.pt; renderProfile(); });
$('#pf-name').addEventListener('change', e => {
  store.name = e.target.value.trim().slice(0, 16);
  e.target.value = store.name;
  save();
  toast(store.name ? `C’est noté, ${store.name} !` : 'Pseudo effacé');
});
$('#pf-name').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
$('#pf-avatar').addEventListener('click', () => { $('#ph-char').hidden = !store.photo; $('#photo-sheet').hidden = false; });
$('#photo-sheet').addEventListener('click', e => { if (e.target.id === 'photo-sheet') $('#photo-sheet').hidden = true; });
$('#ph-pick').addEventListener('click', () => $('#photo-input').click());
$('#ph-char').addEventListener('click', () => { store.photo = null; store.photoSmall = null; save(); applySkins(); $('#photo-sheet').hidden = true; toast('Ton personnage est de retour'); });
$('#ph-skin').addEventListener('click', () => {
  $('#photo-sheet').hidden = true;
  PF_TAB = 'skins';
  renderProfile();
  $('#pf-sec-skin')?.scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' });
});
$('#photo-input').addEventListener('change', async e => {
  const f = e.target.files?.[0]; e.target.value = '';
  if (!f) return;
  try {
    const [big, small] = await Promise.all([squarePhoto(f, 256, .82), squarePhoto(f, 96, .7)]);
    store.photo = big; store.photoSmall = small;
    save(); applySkins();
    $('#photo-sheet').hidden = true;
    sfx.pop(); toast('Belle photo !');
    if (MP.code) MP.tx?.send({ t: 'here', p: mpSelf() });
  } catch (err) { toast('Impossible de lire cette photo'); }
});
$('#pf-title-btn').addEventListener('click', () => { renderTitles(); $('#titles-sheet').hidden = false; sfx.tap(); });
$('#tt-close').addEventListener('click', () => { $('#titles-sheet').hidden = true; });
$('#titles-sheet').addEventListener('click', e => { if (e.target.id === 'titles-sheet') $('#titles-sheet').hidden = true; });
$('#tt-list').addEventListener('click', e => { const b = e.target.closest('.tt-row'); if (!b || b.disabled) return; store.title = b.dataset.title; save(); sfx.pop(); renderTitles(); renderProfile(); renderHomeHeader(); toast(`Titre choisi : ${store.title}`); });
$('#tt-ach').addEventListener('click', () => { $('#titles-sheet').hidden = true; PF_TAB = 'ach'; renderProfile(); $('#pf-tabs').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); });
$('#pf-ach').addEventListener('click', e => { const b = e.target.closest('.ach-claim'); if (b) claimAch(b.dataset.ach); });
$('#pf-gear').addEventListener('click', () => { PF_TAB = 'settings'; renderProfile(); $('#pf-tabs').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth', block: 'start' }); });
$('#pf-skins').addEventListener('click', e => { const it = e.target.closest('.item'); if (it) openItem(it.dataset.kind, it.dataset.id); });
$('#set-sound').addEventListener('change', e => { store.settings.sound = e.target.checked; save(); if (e.target.checked) { unlockAudio(); sfx.tap(); } else ambience.stop(); });
$('#set-folie').addEventListener('change', e => { store.settings.folie = e.target.checked; save(); sfx.tap(); });
$('#set-haptics').addEventListener('change', e => { store.settings.haptics = e.target.checked; save(); buzz(40); });
$('#set-reset').addEventListener('click', () => { $('#reset-sheet').hidden = false; kbFocus($('#rs-cancel')); });
$('#set-legal').addEventListener('click', () => { window.open(new URL('confidentialite.html', SITE_URL).href, '_blank', 'noopener'); });
$('#set-delete').addEventListener('click', () => { $('#delete-sheet').hidden = false; kbFocus($('#dl-cancel')); });
$('#dl-cancel').addEventListener('click', () => { $('#delete-sheet').hidden = true; });
$('#delete-sheet').addEventListener('click', e => { if (e.target.id === 'delete-sheet') $('#delete-sheet').hidden = true; });
$('#dl-confirm').addEventListener('click', async () => {
  const b = $('#dl-confirm'); b.disabled = true;
  try { await A.deleteAccount(); store.guest = true; save(); $('#delete-sheet').hidden = true; toast('Ton compte est supprimé.'); }
  catch (e) { toast('La suppression n’a pas marché. Vérifie ta connexion et réessaie.'); }
  b.disabled = false;
});
$('#rs-cancel').addEventListener('click', () => { $('#reset-sheet').hidden = true; });
$('#reset-sheet').addEventListener('click', e => { if (e.target.id === 'reset-sheet') $('#reset-sheet').hidden = true; });
$('#rs-confirm').addEventListener('click', () => {
  try { localStorage.removeItem(STORE_KEY); } catch (e) {}
  location.reload();
});

// Bienvenue
$('#wl-go').addEventListener('click', finishWelcome);
$('#wl-name').addEventListener('keydown', e => { if (e.key === 'Enter') finishWelcome(); });
$('#vs-play').addEventListener('click', toggleListen);
$('#vinyl-sheet').addEventListener('click', e => { if (e.target.id === 'vinyl-sheet') closeVinyl(); });

document.addEventListener('keydown', e => {
  if (BO) {
    if (e.key === 'Escape') { closeBooster(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && (BO.state === 'cards' || BO.state === 'revealed')) {
      e.preventDefault();
      BO.state === 'cards' ? revealCard() : nextCard();
    }
    return;
  }
  if (!$('#skin-view').hidden && !$('#skin-view').classList.contains('is-reveal') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { svStep(e.key === 'ArrowLeft' ? -1 : 1); return; }
  if (e.key === 'Escape') { if (!$('#sto').hidden && !openLayer()) answerStop(false); else if (openLayer() || currentScreen() === 'game') goBack(); return; }
  if (currentScreen() !== 'game' || openLayer()) return;
  if (G.phase === 'reveal' && (e.key === 'Enter' || e.key === ' ') && document.activeElement?.id !== 'type-input') { e.preventDefault(); nextRound(); return; }
  if (G.phase === 'playing' && G.cfg.mode !== 'type' && /^[1-4]$/.test(e.key)) {
    const b = $$('.choice')[+e.key - 1]; if (b) onChoice(b);
  }
});
/* « Retour » (bouton d'Android, glissement depuis le bord de l'écran sur iPhone) : on recule d'un cran dans le jeu au lieu de quitter
   le site en pleine partie. Un cran d'avance est posé dans l'historique dès qu'on n'est plus sur l'accueil. */
const LAYERS = ['reward-overlay', 'streak-overlay', 'photo-sheet', 'titles-sheet', 'cast-sheet', 'invite-sheet', 'steal-sheet', 'room-sheet', 'reset-sheet', 'delete-sheet', 'quit-sheet', 'share-sheet', 'vinyl-sheet', 'item-sheet', 'missions-sheet', 'skin-view', 'all-open'];
const openLayer = () => LAYERS.find(id => !$(`#${id}`).hidden) || null;
function goBack() {
  const id = openLayer(), el = id && $(`#${id}`);
  if (BO) return closeBooster();
  if (id === 'reward-overlay') return closeReward(false);
  if (id === 'streak-overlay') return $('#streak-ok').click();
  if (id === 'skin-view') { if (!el.classList.contains('is-reveal')) closeSkin(); return; }
  if (id === 'all-open') return closeAllOpen();
  if (id) return el.dispatchEvent(new MouseEvent('click', { bubbles: true }));   // comme un toucher à côté du volet
  if (!$('#sto').hidden) return;   // STOP ou ENCORE : il faut choisir
  if (currentScreen() === 'game') return $('#btn-quit').click();
  const b = $('.screen.is-active [aria-label="Retour"]'); if (b) b.click(); else show('home');
}
let backStep = false;
const canBack = () => !!BO || !!openLayer() || currentScreen() !== 'home';
function armBack() { if (backStep || MP.isTv || window.PompeNative || !canBack()) return; try { history.pushState({ jeu: 1 }, ''); backStep = true; } catch (e) {} }
document.addEventListener('click', () => setTimeout(armBack, 0));
window.addEventListener('popstate', () => { if (!backStep) return; backStep = false; if (canBack()) { goBack(); armBack(); } });
/* On quitte le jeu : tout se tait, et en solo le chrono s'arrête. Au retour, seule la musique qui jouait vraiment reprend
   (pas l'extrait fini d'une manche « Éclair », ni l'ancien morceau pendant une manche à effets). */
let away = null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hush(listen);
    away = { at: performance.now(), token: G.token, phase: G.phase, music: !player.paused && !player._hush, beat: !!beatTimer };
    hush(player); stopBeat();
    if ((navigator.audioSession || FX.src) && actx?.state === 'running') actx.suspend().catch(() => {});
  } else {
    wakeAudio();
    const a = away; away = null;
    if (!a || a.token !== G.token || a.phase !== G.phase || !/^(playing|reveal)$/.test(G.phase)) return;
    if (G.phase === 'playing' && !G.cfg.multi) { G.t0 += performance.now() - a.at; if (G.stall) G.stall = performance.now(); }
    if (a.music) resumeMusic(); else if (a.beat && G.song) startBeat(G.song.bpm);
  }
});
document.addEventListener('pointerdown', wakeAudio, { passive: true });

if (/[?&]debug\b/.test(location.search)) Object.assign(window, { __tvStart: tvStart, __tvCheck: tvCheck }), window.__PQ = { distractors, gamePool, spread, judge, SONG, TWISTS, twistPlan, runLv, actx: () => actx, stems: () => ({ joue: !stemAudio.paused, position: stemAudio.currentTime }), audio: () => ({ ctx: actx?.state || null, src: player.currentSrc, paused: player.paused, time: player.currentTime }), G, FX, MP, TVM, YR, yearShow, renderMulti, store, save, openBooster, get BO() { return BO; }, RARITY, BY_RARITY, ACHS, achState, ensureMissions, checkAchievements, show, askStop, answerStop, runOf, runChoices, runOrder, openVinyl, tearPack, revealCard, closeBooster, openAllBoosters, closeAllOpen,
  boTap: () => (BO?.state === 'cards' ? revealCard() : nextCard()),
  testBooster(r) { store.boosters = Math.max(1, store.boosters); store.opened = Math.max(1, store.opened); openBooster(); const l = BY_RARITY[r]; BO.cards = [0, 1, 2].map(k => ({ song: l[k + 3], rarity: r, art: knownArt(l[k + 3].id) })); BO.best = r; } };
// Le son se débloque au tout premier toucher, quel que soit l'endroit (iPhone, app), avant même que le bouton touché n'agisse
['pointerup', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
ensureMissions();
applySkins();
renderCoins();
window.PompeLogo?.fill();
/* ================= ÉCRAN D'OUVERTURE ================= */
// Le titre danse pendant que le jeu se prépare ; il s'efface tout seul, ou dès qu'on touche l'écran
const TIPS = ['Plus tu réponds vite, plus tu gagnes de points.', '10 bonnes réponses = 1 booster de 3 vinyles.', 'Crée ton salon et mets la partie sur ta télé !', 'La chanson mystère change tous les jours à minuit.', 'Touche un vinyle de ton salon pour l’écouter.', 'Reviens chaque jour : ta série te rapporte des cadeaux.'];
(() => {
  const el = $('#intro'), tell = () => window.PompeNative?.post('ready');   // l'appli iPhone efface alors son écran de démarrage
  if (!el) { tell(); return; }
  $('#intro-tip').textContent = pickOne(TIPS);
  const calm = () => { window.Pompe3D?.hold(REDUCED ? 0 : 1050); INTRO_END = performance.now() + (REDUCED ? 0 : 1300); };   // la 3D attend que le titre soit posé
  calm();
  $('#intro-char').innerHTML = meHTML({ mood: 'grin' });
  if ($('#intro-camp')) campFill($('#intro-camp'));
  let gone = false;
  const bye = () => { if (gone) return; gone = true; el.classList.add('is-out'); setTimeout(() => { el.remove(); syncBar(); }, REDUCED ? 60 : 620); };
  el.addEventListener('pointerdown', bye);
  const go = () => {
    tell(); calm();
    requestAnimationFrame(() => el.classList.add('is-on'));
    // un peu plus de 2 s de titre, puis on laisse la place dès que le personnage est dessiné (4,5 s au plus)
    const t0 = performance.now();
    (function wait() {
      const ready = $('#intro-char img')?.matches('.is-ready, .is-wait') ?? true, t = performance.now() - t0;
      if (t > 4500 || (ready && t > (REDUCED ? 900 : 2300))) bye(); else setTimeout(wait, 120);
    })();
  };
  // Tout part quand la vallée est affichée ; si le réseau traîne, on n'attend pas plus de 1,4 s
  Promise.race([Promise.all($$('.cp-f, .cp-a', el).map(i => i.decode ? i.decode().catch(() => 0) : 0)), new Promise(r => setTimeout(r, 1400))]).then(go);
})();
const tvParam = location.search.match(/[?&]tv(?:=([A-Za-z0-9]{5}))?(?:&|$)/);
if (tvParam) tvBoot((tvParam[1] || '').toUpperCase());   // cet écran est la télé de la salle
else {
  show('home');
  // Toute première ouverture : le tutoriel passe avant la connexion
  if ((!store.onboarded && !store.tutoSeen && !NO_AUTO && !A?.recoveryLink) || /[?&]onb\b/.test(location.search)) showOnboarding(startAccount);
  else startAccount();
}
const roomParam = (location.search.match(/[?&]room=([A-Za-z0-9]{5})/) || [])[1];
if (roomParam) setTimeout(() => { show('multi'); mpOpen(roomParam); }, 1200);
})();
