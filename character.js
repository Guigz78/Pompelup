/* ============================================
   Pompelup — personnages (le skin EST l'avatar)
   Grosses têtes, petits yeux, grosses mains : l'apparence est décrite ici, sculptée par people3d.js et creatures3d.js,
   mise en image par stage3d.js. Sans WebGL, repli en dessin plat.
   ============================================ */
(() => {
'use strict';

// skin : peau · hair, hairColor · beard, stache · top, shirt, pants, shoes · wear : coupe et détails de la tenue · acc : accessoires fournis
// head : proportions de la tête · nose, ear, eyes, lips, lashes, freckles, brow : détails du visage · pose, dance (voir people3d.js)
const H = o => Object.assign({ kind: 'human' }, o);
const SKINS = [
  H({ id: 'rookie', name: 'Julien Dorémi', rarity: 'common', price: 0, desc: 'Le fan de musique du quartier : casque vissé sur les oreilles, do ré mi plein la tête.', dance: 'groove',
    pose: 'hey', skin: '#EFC9B6', eyes: { color: '#5E8F3A', r: 1.06 }, hair: 'short', hairColor: '#5A3626', freckles: true, top: '#F07A22', pants: '#3F5486', shoes: '#F4F1EA', wear: { type: 'sweat', hood: true, strings: true, print: 'disc', sneakers: '#6D28D9' }, acc: { ears: { type: 'phones', color: '#6A32E0' } } }),
  H({ id: 'crate', name: 'Bob Marmelade', rarity: 'common', price: 0, desc: 'Un pot de confiture d’oranges, un bob en vichy : le reggae qui colle aux tartines.', dance: 'groove',
    pose: 'cool', body: { shape: 'bocal' }, skin: '#EDC6B4', head: { w: 1.0, jaw: .02 }, eyes: { color: '#7A4A22', lids: .2 }, hair: 'short', hairColor: '#5A4030', stubble: true, top: '#F58A12', pants: '#4E9A3A', shoes: '#F4F1EA', wear: { type: 'sweat', smooth: true, pattern: { kind: 'jam', alt: '#C4560A', rough: .07, spec: 2.2, sss: .6 }, sleeveColor: '#FFF6E6', sleevePattern: { rough: .92, sheen: .5 }, sneakers: '#D92D2A' }, acc: {} }),
  H({ id: 'chanson', name: 'Serge Gainsbourgeon', rarity: 'rare', price: 450, desc: 'Bien au chaud dans son pot, il bourgeonne au premier rayon. À arroser de compliments.', dance: 'twist',
    pose: 'stand', body: { shape: 'pot' }, skin: '#E8BCA6', head: { w: .94, h: 1.03 }, nose: { long: true, r: 1.15 }, ear: 1.3, eyes: { lids: .36, color: '#4A6A8A' }, smirk: .035, hair: 'short', hairColor: '#3A2C26', stubble: true, top: '#CF6F3E', pants: '#2F4470', shoes: '#F6F3EC', wear: { type: 'sweat', smooth: true, pattern: { rough: .88, grain: [16, .1, .04] }, sleeveColor: '#6F9AC8', sleevePattern: { rough: .92, sheen: .4, grain: [40, .1, .04] } }, acc: {} }),
  H({ id: 'seventies', name: 'Michel Polaroïd', rarity: 'rare', price: 450, desc: 'Un objectif, un flash, des bouclettes : souriez, la photo sort par le ventre.', dance: 'twist',
    pose: 'peace', body: { shape: 'appareil' }, skin: '#ECC4AE', head: { w: .95 }, eyes: { color: '#3E7FB8' }, hair: 'afro', hairColor: '#D9A24A', top: '#FBF5E6', pants: '#8A4F2A', shoes: '#F1EEE8', wear: { type: 'sweat', smooth: true, pattern: { rough: .42, spec: 1.2 }, sleeveColor: '#F2A51C', sleevePattern: { kind: 'bloom', alt: '#FFF6E2', mot: [3.6, 0, 0, 0], rough: .8, sheen: .5 }, flare: true }, acc: { eyes: { type: 'big', color: '#FBF8F0', lens: '#5A2A9A', see: .34 } } }),
  H({ id: 'disco', name: 'Bruno Marsien', rarity: 'rare', price: 500, desc: 'Il a garé sa soucoupe sur sa tête et oublié de repartir. Danse mieux que tous les Terriens.', dance: 'disco',
    pose: 'point', skin: '#8FD45A', eyes: { r: 1.34, lids: 0, color: '#8A3BE0', gap: 1.04 }, blush: .25, brow: 'thin', hair: 'curly', hairColor: '#1E2A1A', top: '#E22BA0', shirt: '#241F33', pants: '#241F33', shoes: '#F1EEE8', wear: { type: 'jacket', finish: 'satin', shirtFinish: 'satin', deep: .9 }, acc: { neck: { type: 'chain', color: '#E8B93A' } } }),
  H({ id: 'buns', femme: true, name: 'Line Renard', rarity: 'rare', price: 500, desc: 'Rusée comme pas deux : elle flaire le refrain avant la première note.', dance: 'groove',
    pose: 'stand', skin: '#F6D2C0', head: { w: .92, h: 1.0, jaw: .01 }, eyes: { color: '#2E9E6A', r: 1.06 }, blush: .8, lashes: true, lips: '#C23A4E', brow: 'thin', hair: 'bun', hairColor: '#E8702A', top: '#12766A', pants: '#2A2430', shoes: '#2A2430', wear: { type: 'dress', finish: 'satin', leggings: true, boots: true, belt: '#E8B93A', beltFinish: 'metal' }, acc: { neck: { type: 'pearls', color: '#F7F1E6' } } }),
  H({ id: 'rocker', name: 'Eddy Mixtape', rarity: 'epic', price: 800, desc: 'Une cassette sur le nez, la bande en écharpe. Rembobinez-le avec un crayon.', dance: 'headbang',
    pose: 'rock', skin: '#EDC6B4', head: { w: 1.0 }, eyes: { color: '#2F6FA8' }, brow: 'none', hair: 'quiff', hairColor: '#6B3F22', stubble: true, top: '#D0202F', shirt: '#F4F1EA', pants: '#2F4470', shoes: '#1B1A20', wear: { type: 'jacket', finish: 'leather', belt: '#1E1A22', buckle: '#C9CED6', boots: true, noCollar: true, pin: '#D9DDE4' }, acc: {} }),
  H({ id: 'mc', name: 'MC Solaire', rarity: 'epic', price: 800, desc: 'Un vrai rayon de soleil : crinière de feu, survêt doré, et jamais un mot à l’ombre.', dance: 'rap',
    pose: 'cool', skin: '#7E5036', head: { w: 1.0, jaw: .04 }, eyes: { color: '#B4661A' }, hair: 'crop', hairColor: '#15100D', beard: 'goatee', brow: 'thick', top: '#F5A818', pants: '#F5A818', shoes: '#F4F1EA', wear: { type: 'sweat', finish: 'satin', pantsFinish: 'satin', zip: '#FFF3C4', collar: '#F4F1EA', sneakers: '#F2681C', sleeveStripes: '#F4F1EA' }, acc: {} }),
  H({ id: 'kpop', femme: true, name: 'Lady Cracra', rarity: 'epic', price: 850, desc: 'Robe en sac-poubelle, collier arête, ventouse en guise de micro. Même ses mouches ont des mouches.', dance: 'jump',
    pose: 'sing', body: { w: .92 }, skin: '#F2CDBC', head: { w: .92, jaw: .02 }, eyes: { color: '#5E9C2A', r: 1.06 }, blush: .7, skinKind: 'mud', armKind: 'mudarm', lashes: true, lips: '#C22A62', brow: 'thin', hair: 'fringe', hairColor: '#EFD98A', top: '#24242E', pants: '#6E7A2E', shoes: '#4A3A2A', wear: { type: 'dress', leggings: true, boots: true, sleeves: 'none', prop: 'plunger' }, acc: {} }),
  H({ id: 'neon', name: 'Stromaïs', rarity: 'epic', unlock: true, desc: 'Un épi, une fane, et alors on danse. Attention : à la chaleur, il éclate en pop.', dance: 'robot',
    pose: 'rock', body: { shape: 'epi' }, skin: '#C48A64', head: { w: .93, h: 1.03 }, eyes: { color: '#6E8F2A' }, hair: 'crop', hairColor: '#2A1B14', top: '#FFC92E', pants: '#2F6B35', shoes: '#F4F1EA', wear: { type: 'sweat', smooth: true, pattern: { kind: 'corn', alt: '#C97A10', mot: [4.77, 9.5, 0, 0], rough: .24, spec: 1.6, sss: .3 }, sleeveColor: '#7CBF3E', sleevePattern: { rough: .75, sheen: .5, grain: [9, .06, .03] }, sneakers: '#F2542D' }, acc: { neck: { type: 'bowtie', color: '#F2542D' } } }),
  H({ id: 'dj', name: 'David Guettapens', rarity: 'epic', unlock: true, desc: 'Planqué dans son buisson, il attend le bon moment pour lâcher la basse.', dance: 'jump',
    pose: 'point', skin: '#E3B69B', head: { w: .98, h: 1.02 }, eyes: { color: '#3E7FB8' }, skinKind: 'war', stubble: true, hair: 'long', hairColor: '#D0A254', top: '#6F8C3E', pants: '#6F8C3E', shoes: '#4A3524', wear: { type: 'sweat', hood: true, strings: true, boots: true, pattern: { kind: 'camo', alt: '#35501F', mot: [3.1, 0, 0, 0], rough: .92, sheen: .5 }, pantsPattern: { kind: 'camo', alt: '#35501F', mot: [3.6, 0, 0, 0], rough: .92, sheen: .5 } }, acc: { ears: { type: 'phones', color: '#22262A', glow: true } } }),
  H({ id: 'astro', name: 'Jean-Michel Starre', rarity: 'legendary', unlock: true, desc: 'Un synthé sur le ventre, la tête dans les étoiles : il joue plus haut que tout le monde.', dance: 'float', float: true,
    pose: 'air', skin: '#EFC9B6', head: { w: .94 }, eyes: { color: '#3E8FD0', r: 1.05 }, hair: 'quiff', hairColor: '#5F4636', top: '#F6F7FA', pants: '#F6F7FA', shoes: '#C9D1DC', wear: { type: 'sweat', pattern: { rough: .62, sheen: .4, grain: [22, .02, .03] }, pantsPattern: { rough: .62, sheen: .4, grain: [22, .02, .03] }, gloves: '#FF7A1E', boots: true }, acc: {} }),
  H({ id: 'groovy', name: 'Cloclown', rarity: 'epic', unlock: 'pass', desc: 'Offert par le pass de saison : nez rouge, paillettes et souliers taille 58. Alexandrie, Alexandra, à la tarte !', dance: 'disco',
    pose: 'point', skin: '#F3CFBD', head: { w: .95 }, eyes: { color: '#3E7FE0', r: 1.08 }, blush: 0, skinKind: 'clown', hair: 'bowl', fringe: .36, hairColor: '#F2BE3E', top: '#3E5BF0', shirt: '#FFF6DF', pants: '#EE2430', shoes: '#EE2430', wear: { type: 'jacket', finish: 'sequin', lapels: '#FFC21E', flare: true, noCollar: true, pantsPattern: { kind: 'stripe', alt: '#FFC21E', mot: [5.4, .5, 1, .1], rough: .85, sheen: .5 }, gloves: '#FFFDF7' }, acc: {} }),
  H({ id: 'crooner', name: 'Frank Siestatra', rarity: 'epic', unlock: 'pass', desc: 'Exclusif au Pass Or : pyjama rayé, chaussons lapin et voix de velours. Bonne nuit, New York.', dance: 'sing',
    pose: 'mic', skin: '#E9BDA3', head: { w: .96, h: 1.0 }, eyes: { lids: .46, color: '#3E8FD0' }, hair: 'short', hairColor: '#3A2A22', top: '#3F6FC4', shirt: '#FFFDF6', pants: '#3F6FC4', shoes: '#F7B9CF', wear: { type: 'jacket', pattern: { kind: 'stripe', alt: '#F6F2EA', mot: [6.4, .45, 1, .2], rough: .9, sheen: .6 }, pantsPattern: { kind: 'stripe', alt: '#F6F2EA', mot: [6.4, .45, 1, .2], rough: .9, sheen: .6 }, lapels: '#FFFDF6', buttons: '#FFFDF6', noCollar: true, prop: 'mic' }, acc: {} }),
  H({ id: 'passking', name: 'Nikos Aliagâteau', rarity: 'legendary', unlock: 'pass', desc: 'Exclusif au Pass Or : trois étages, des cerises et des bougies. La star de tous les anniversaires.', dance: 'victory',
    pose: 'hey', body: { shape: 'gateau' }, skin: '#E6B89D', head: { w: .96 }, eyes: { color: '#5A3A1E' }, hair: 'short', hairColor: '#3A2E28', stubble: true, top: '#F5D9A0', pants: '#6B3A22', shoes: '#4A2414', wear: { type: 'sweat', smooth: true, pattern: { rough: .9, grain: [26, .12, .1] }, sleeveColor: '#FFF7EC', sleevePattern: { rough: .8, sheen: .7 }, gloves: '#FF9CC4', shoeFinish: 'leather' }, acc: { neck: { type: 'bowtie', color: '#D3122E' } } }),
  H({ id: 'gold', name: 'Freddie Mercurochrome', rarity: 'legendary', unlock: true, desc: 'Pansements partout, béquille-micro et couronne : il s’est cogné à la gloire. Même pas mal.', dance: 'sing',
    pose: 'sing', skin: '#E3B296', head: { w: .98, jaw: .03 }, eyes: { color: '#6B3F1E' }, skinKind: 'merc', hair: 'short', hairColor: '#1E1612', beard: 'mustache', stache: 1.2, brow: 'thick', top: '#F7BE1C', shirt: '#F6F2EA', pants: '#F4F1EA', shoes: '#F4F1EA', wear: { type: 'jacket', finish: 'leather', buttons: '#C8262E', noCollar: true, belt: '#1F1B2E', buckle: '#E8B93A', cape: '#B01A2C', capeTrim: '#F6F2EA', fur: true, prop: 'crutch' }, acc: { head: { type: 'crown', color: '#F0B41A' } } }),
  // ——— Nouveaux skins ———
  H({ id: 'beatle', name: 'Paul McCarotte', rarity: 'rare', price: 700, desc: 'Le plus croquant des quatre garçons dans le vent. Riche en vitamines et en refrains.', dance: 'twist',
    pose: 'point', body: { shape: 'carotte' }, skin: '#F2CCBB', head: { w: .93, h: 1.02 }, eyes: { color: '#7A4A22' }, hair: 'bowl', hairColor: '#4E3020', top: '#FF7A14', pants: '#2A2C38', shoes: '#141318', wear: { type: 'sweat', pattern: { kind: 'carrot', alt: '#C4500A', mot: [9, 0, 0, 0], rough: .62, sheen: .3, sss: .2 }, collar: '#F7F3EC', boots: true, shoeFinish: 'leather' }, acc: { neck: { type: 'tie', color: '#1A1A22' } } }),
  H({ id: 'jul', name: 'Jul Verne', rarity: 'rare', price: 700, desc: 'Scaphandre en laiton, survêt à bandes et poulpe domestique : vingt mille titres sous les mers.', dance: 'rap',
    pose: 'peace', skin: '#E0AC8B', head: { w: .95, h: .98 }, ear: .8, eyes: { color: '#2E8F8A' }, hair: 'spiky', hairColor: '#E8B84A', brow: 'thick', browColor: '#2A1E18', stubble: true, top: '#1F3A6E', pants: '#1F3A6E', shoes: '#F4F1EA', wear: { type: 'sweat', stripes: '#F7C821', zip: '#C9CED6', sleeveStripes: '#F7C821', sneakers: '#F7C821' }, acc: {} }),
  H({ id: 'angele', femme: true, name: 'Angèle Gardienne', rarity: 'epic', price: 1300, desc: 'Des ailes, une auréole et des gants : avec elle, tout est arrêté, même balance ton penalty.', dance: 'sing',
    pose: 'salut', body: { w: .94 }, skin: '#F6D6C7', head: { w: .92, jaw: .0 }, eyes: { color: '#3E8FD0', r: 1.08 }, blush: .8, lashes: true, lips: '#D9566E', brow: 'thin', hair: 'ponytail', hairColor: '#F2CB62', top: '#FF6FB5', pants: '#FFFDF7', shoes: '#F4F1EA', wear: { type: 'sweat', sleeveStripes: '#FFFDF7', shorts: '#FF6FB5', sneakers: '#FF6FB5', gloves: '#C6EE2E', cuff: '#C6EE2E', prop: 'ballon', collar: '#FFFDF7' }, acc: { head: { type: 'halo', color: '#FFD84A' } } }),
  H({ id: 'aya', femme: true, name: 'Aya Nakamouraï', rarity: 'epic', price: 1300, desc: 'Armure framboise, croissant d’or et tresses perlées : elle tranche le débat en un refrain.', dance: 'groove',
    pose: 'point', body: { w: .94 }, skin: '#855539', head: { w: .92, jaw: .01 }, eyes: { color: '#A8661E', r: 1.06 }, lashes: true, lips: '#B82C5E', brow: 'thin', hair: 'braids', hairColor: '#17110F', tips: '#E8B93A', top: '#D81F6A', pants: '#2A1A3A', shoes: '#2A1A3A', wear: { type: 'sweat', smooth: true, pattern: { kind: 'lamel', alt: '#FFC93A', mot: [7.2, 2.6, 0, 0], rough: .24, spec: 1.5 }, sleeveColor: '#2A1A3A', sleevePattern: { rough: .85, sheen: .5 }, boots: true, earrings: '#E8B93A', belt: '#F2BC3A', beltFinish: 'metal' }, acc: {} }),
  H({ id: 'mozart', name: 'Wolfgang Amadeus Mozzarella', rarity: 'epic', price: 1500, desc: 'Perruque en billes de mozzarella, tomate et basilic : un opéra qui file à chaque bouchée.', dance: 'twist',
    pose: 'maestro', skin: '#F6D7C9', head: { w: .93 }, eyes: { color: '#3E7FB8', r: 1.05 }, blush: 1, hair: 'wig', hairColor: '#F1EEE8', brow: 'thin', browColor: '#C9B9A8', top: '#DC3A2C', shirt: '#F6F2EA', pants: '#F1EEE8', shoes: '#1B1A20', wear: { type: 'coat', long: true, lapels: '#E8B93A', lapelFinish: 'metal', buttons: '#E8B93A', jabot: '#FFFCF3', noCollar: true, prop: 'gressin', cuff: '#E8B93A', cuffFinish: 'metal', bigCuff: true }, acc: {} }),
  H({ id: 'rockstar', name: 'Jimi Hendrixe', rarity: 'epic', price: 1500, desc: 'Peignoir de boxeur, œil au beurre noir et guitare en garde haute : le solo finit au dixième round.', dance: 'headbang',
    pose: 'shred', skin: '#7E5036', head: { w: .95 }, eyes: { color: '#8A5A1E' }, hair: 'afro', hairColor: '#1A120E', beard: 'mustache', stache: .6, top: '#4A2BC2', shirt: '#F2811C', pants: '#4A2BC2', shoes: '#F4F1EA', wear: { type: 'coat', long: true, finish: 'satin', pantsFinish: 'satin', lapels: '#F7C22E', noCollar: true, shirtKind: { kind: 'bloom', alt: '#FFE3A0', mot: [3.6, 0, 0, 0], rough: .85, sheen: .5 }, boots: true, prop: 'guitar', propColor: '#F4F1EA' }, acc: { head: { type: 'bandeau', color: '#F7C22E' } } }),
  // ——— Premium : matières, cape, micro, bijoux ———
  H({ id: 'elvis', name: 'Elvis Fraisley', rarity: 'legendary', price: 4000, premium: true, desc: 'Le King de la fraise : combinaison à graines d’or, col en feuilles et cape de chantilly.', dance: 'twist',
    pose: 'point', skin: '#EFCAB7', head: { w: .97, jaw: .04 }, eyes: { lids: .28, color: '#3E6E9C' }, smirk: .03, hair: 'pompadour', hairColor: '#17110F', brow: 'thick', top: '#E3222F', pants: '#E3222F', shoes: '#F6F3EC', wear: { type: 'sweat', pattern: { kind: 'seed', alt: '#FFD56A', mot: [2.55, 6.4, 0, 0], rough: .42, spec: 1.3, sheen: .3 }, pantsPattern: { kind: 'seed', alt: '#FFD56A', mot: [1.6, 6.4, 0, 0], rough: .42, spec: 1.3, sheen: .3 }, belt: '#E8B93A', beltFinish: 'metal', gem: '#2E9E3A', flare: true, cape: '#FBF6EC', capeTrim: '#FFFDF6', fur: true }, acc: {} }),
  H({ id: 'elton', name: 'Elton Jaune d’Œuf', rarity: 'legendary', price: 4500, premium: true, desc: 'Lunettes au plat, coquille sur la tête, écharpe de bacon : le brunch le plus rock d’Angleterre.', dance: 'jump',
    pose: 'peace', skin: '#F2CCBB', head: { w: 1.0 }, blush: .9, shaded: true, hair: 'short', hairColor: '#B4571E', top: '#FFC21E', shirt: '#FFF7E2', pants: '#FFFDF6', shoes: '#FFC21E', wear: { type: 'jacket', finish: 'sequin', lapels: '#FFF7E2', shirtFinish: 'satin', buttons: '#FFB310', flare: true, shoeFinish: 'leather' }, acc: {} }),
  H({ id: 'queenb', femme: true, name: 'Queen Bee', rarity: 'legendary', price: 4500, premium: true, desc: 'La reine de la ruche : des ailes, un dard et un micro plein de miel. Quand elle chante, ça bourdonne.', dance: 'disco',
    pose: 'sing', body: { w: .92 }, skin: '#9A6645', head: { w: .92, jaw: .02 }, eyes: { color: '#D98A12', r: 1.08 }, lashes: true, lips: '#A82C46', brow: 'thin', hair: 'long', hairColor: '#C28A3A', top: '#F7B71C', pants: '#241A18', shoes: '#241A18', wear: { type: 'dress', leggings: true, boots: true, sleevePattern: { kind: 'bee', alt: '#1D1512', mot: [17, 2.2], rough: 1, sheen: 1, sheenColor: '#FFE9A8' }, cuff: '#FFF0BE', earrings: '#F2D27B', prop: 'dipper' }, acc: {} }),
  H({ id: 'daftponk', name: 'Daft Poncho', rarity: 'legendary', price: 5000, premium: true, desc: 'Casque doré, poncho tissé main et maracas à diodes : plus chaud, plus fort, plus doux, plus laine.', dance: 'robot',
    pose: 'mic', skin: '#EFC9B6', hair: 'bald', top: '#1A181F', shirt: '#2A2832', pants: '#1A181F', shoes: '#1A181F', wear: { type: 'sweat', finish: 'leather', pantsFinish: 'leather', gloves: '#E8B93A', boots: true, prop: 'maraca' }, acc: { head: { type: 'robot', color: '#F2BC3A' } } }),
  // ——— Mythiques : créatures et stars impossibles (creatures3d.js) ———
  { kind: 'croco', id: 'croco', hold: 'mic', eur: 499, stage: ['#8BE88F', '#1FA357', '#083D28'], dn: 'Flow de croco', fxg: ['coin', 'g-note'], fxn: 'Dents en or', name: 'MC Croco', rarity: 'mythic', price: 15000, dance: 'rap', pose: 'mic', turn: -.46, color: '#3FBF5B', desc: 'Il a croqué tous les micros de la ville. Petits bras, gros flow, une dent en or.' },
  { kind: 'ampli', id: 'ampli', headFrame: { w: 2.7, y: 2.33 }, eur: 499, stage: ['#FFC07A', '#F4553A', '#6B1026'], dn: 'Le robot', fxg: ['note', 'bolt'], fxn: 'Gros volume', name: 'Big Ampli', rarity: 'mythic', price: 15000, dance: 'robot', pose: 'hey', color: '#FF4D3D', desc: 'Un poste des années 80 qui a pris vie : son visage bat avec la musique.' },
  { kind: 'facette', id: 'facette', eur: 499, stage: ['#FFA3D8', '#EE2F8C', '#520C4E'], dn: 'Fièvre du disco', fxg: ['sparkle', 'gem'], fxn: 'Éclats de miroir', name: 'Lady Facette', rarity: 'mythic', price: 15000, dance: 'disco', pose: 'point', color: '#FF3D9A', desc: 'La reine du disco. 900 petits miroirs et pas un seul faux pas.' },
  { kind: 'stella', id: 'stella', headFrame: { w: 2.85, y: 2.35 }, eur: 499, stage: ['#8B6BFF', '#3B22AE', '#0C0630'], dn: 'Apesanteur', fxg: ['star', 'sparkle'], fxn: 'Pluie d’étoiles', name: 'Stella Nova', rarity: 'mythic', price: 20000, dance: 'float', pose: 'air', float: true, color: '#5B2BD9', desc: 'Une galaxie entière en guise de peau. Elle ne marche pas : elle flotte.' },
  { kind: 'rocstar', id: 'rocstar', hold: 'guitar', eur: 499, stage: ['#FFA94D', '#C5341B', '#260A10'], dn: 'Headbang', fxg: ['flame', 'bolt'], fxn: 'Éruption', name: 'Roc Star', rarity: 'mythic', price: 20000, dance: 'headbang', pose: 'shred', color: '#5A4650', desc: 'Le hard rock, au sens propre : du roc, de la lave et une guitare en V.' },
  { kind: 'rocknos', id: 'rocknos', eur: 499, stage: ['#5BF2B0', '#1A8579', '#140A2C'], dn: 'Danse macabre', fxg: ['bolt', 'sparkle'], fxn: 'Décharge néon', name: 'Rock’n’Os', rarity: 'mythic', price: 15000, dance: 'headbang', pose: 'rock', color: '#1C1826', desc: 'Mort de rire, jamais de fatigue. Ses os s’allument au rythme de la batterie.' },
  { kind: 'pharaon', id: 'pharaon', eur: 499, stage: ['#FFDD85', '#D88A1C', '#38205C'], dn: 'Marche du Nil', fxg: ['star', 'gem'], fxn: 'Poussière d’or', name: 'Toutankamix', rarity: 'mythic', price: 20000, dance: 'egypt', pose: 'regal', color: '#FFB72B', desc: '3 300 ans de sieste, puis direct aux platines. Tout ce qu’il touche devient tube.' },
  { kind: 'licorne', id: 'licorne', hold: 'pipes', eur: 499, stage: ['#FFC8E6', '#BE74F5', '#432AA0'], dn: 'Gigue écossaise', fxg: ['heart', 'star'], fxn: 'Arc-en-ciel', name: 'Licornemuse', rarity: 'mythic', price: 20000, dance: 'jump', pose: 'pipes', turn: -.4, color: '#FFB3CC', desc: 'Moitié licorne, moitié cornemuse, 100 % Écosse. Les voisins l’adorent (non).' },
  { kind: 'octo', id: 'octo', hold: 'deck', podium: 1, eur: 499, stage: ['#74DDFF', '#2B70E4', '#121C60'], dn: 'Scratch à 8 bras', fxg: ['note', 'vinyl'], fxn: 'Mix des abysses', name: 'DJ Octobasse', rarity: 'mythic', price: 20000, dance: 'scratch', pose: 'deck', color: '#7C3BF2', desc: 'Huit bras, deux platines, zéro pause. Le mix le plus profond de l’océan.' },
  { kind: 'noel', id: 'noel', hold: 'mic', eur: 399, stage: ['#8FD4FA', '#2C74BE', '#0A2550'], dn: 'Rap du traîneau', fxg: ['gift', 'star'], fxn: 'Pluie de cadeaux', name: 'Père Noëlectro', rarity: 'mythic', price: 18000, dance: 'rap', pose: 'mic', color: '#D91E36', season: 'noel', desc: 'Édition de Noël : barbe bouclée, visière à diodes et hotte pleine de vinyles.' },
  { kind: 'carat', id: 'carat', hold: 'mic', eur: 799, stage: ['#CBEBFF', '#5B88E6', '#1D1C58'], dn: 'Grand final', fxg: ['gem', 'sparkle'], fxn: 'Pluie de diamants', name: 'Carat-Oké', rarity: 'mythic', price: 30000, dance: 'sing', pose: 'mic', color: '#BFE6FF', desc: 'Le disque de diamant en personne. Le skin le plus rare du jeu.' },
];
// Édition libre : des noms neutres, sans jeu de mots sur de vrais artistes
if (window.POMPE?.libre) {
  const NOMS = {"rookie": "Le Mélomane", "crate": "Bob la Confiture", "chanson": "Le Bourgeon", "seventies": "Le Photographe", "disco": "Le Martien disco", "buns": "La Renarde", "rocker": "Le Mixtape", "mc": "Le Soleil", "kpop": "La Cracra", "neon": "L’Épi de maïs", "dj": "Le DJ camouflé", "astro": "L’Astronaute", "groovy": "Le Clown", "crooner": "Le Crooner en pyjama", "passking": "Le Gâteau", "gold": "Le Roi du sparadrap", "beatle": "La Carotte", "jul": "Le Scaphandrier", "angele": "La Gardienne ailée", "aya": "La Samouraï", "mozart": "Le Maestro mozzarella", "rockstar": "Le Boxeur guitariste", "elvis": "La Fraise", "elton": "L’Œuf au plat", "queenb": "La Reine des abeilles", "daftponk": "Le Poncho doré"};
  const TEXTES = {"neon": "Un épi, une fane, et ça danse. Attention : à la chaleur, il éclate en pop.", "groovy": "Offert par le pass de saison : nez rouge, paillettes et souliers taille 58.", "crooner": "Exclusif au Pass Or : pyjama rayé, chaussons lapin et voix de velours. Bonne nuit.", "beatle": "Le plus croquant du potager. Riche en vitamines et en refrains.", "jul": "Scaphandre en laiton, survêt à bandes et poulpe domestique.", "angele": "Des ailes, une auréole et des gants : avec elle, tout est arrêté.", "aya": "Armure framboise, croissant d’or et tresses perlées : elle tranche le débat.", "elvis": "La reine du dessert : combinaison à graines d’or, col en feuilles et cape de chantilly.", "elton": "Lunettes au plat, coquille sur la tête, écharpe de bacon : le brunch le plus rock.", "daftponk": "Casque doré, poncho tissé main et maracas à diodes : plus chaud, plus doux, plus laine.", "disco": "Il a garé sa soucoupe sur sa tête et oublié de repartir. Danse mieux que tous les Terriens."};
  SKINS.forEach(s => { s.name = NOMS[s.id] || s.name; s.desc = TEXTES[s.id] || s.desc; });
}

const ACCESSORIES = [
  { id: 'cap-red', slot: 'head', type: 'cap', color: '#DC2626', name: 'Casquette rouge', rarity: 'common', price: 150 },
  { id: 'beanie', slot: 'head', type: 'beanie', color: '#8E6BB0', name: 'Bonnet lavande', rarity: 'common', price: 150 },
  { id: 'bob', slot: 'head', type: 'bob', color: '#86C59A', name: 'Bob de festival', rarity: 'rare', price: 300 },
  { id: 'beret', slot: 'head', type: 'beret', color: '#1F2937', name: 'Béret parisien', rarity: 'rare', price: 300 },
  { id: 'fedora', slot: 'head', type: 'fedora', color: '#2B2F3A', name: 'Fedora du crooner', rarity: 'epic', price: 650 },
  { id: 'crown', slot: 'head', type: 'crown', color: '#FBBF24', name: 'Couronne du roi', rarity: 'legendary', price: 1200 },
  { id: 'halo', slot: 'head', type: 'halo', color: '#22D3EE', name: 'Auréole néon', rarity: 'legendary', price: 1200 },
  { id: 'shades', slot: 'eyes', type: 'shades', color: '#111827', name: 'Lunettes noires', rarity: 'common', price: 120 },
  { id: 'round', slot: 'eyes', type: 'round', color: '#78350F', name: 'Lunettes rondes', rarity: 'common', price: 120 },
  { id: 'hearts', slot: 'eyes', type: 'hearts', color: '#EC4899', name: 'Lunettes cœur', rarity: 'rare', price: 300 },
  { id: 'stars', slot: 'eyes', type: 'stars', color: '#FBBF24', name: 'Lunettes étoiles', rarity: 'epic', price: 550 },
  { id: 'visor', slot: 'eyes', type: 'visor', color: '#22D3EE', name: 'Visière néon', rarity: 'epic', price: 650 },
  { id: 'ph-violet', slot: 'ears', type: 'phones', color: '#6D28D9', name: 'Casque violet', rarity: 'common', price: 150 },
  { id: 'ph-pink', slot: 'ears', type: 'phones', color: '#F472B6', name: 'Casque bonbon', rarity: 'rare', price: 300 },
  { id: 'ph-neon', slot: 'ears', type: 'phones', color: '#22D3EE', glow: true, name: 'Casque néon', rarity: 'epic', price: 650 },
  { id: 'ph-gold', slot: 'ears', type: 'phones', color: '#FBBF24', glow: true, name: 'Casque doré', rarity: 'legendary', price: 1100 },
  { id: 'bowtie', slot: 'neck', type: 'bowtie', color: '#DC2626', name: 'Nœud papillon', rarity: 'common', price: 120 },
  { id: 'scarf', slot: 'neck', type: 'scarf', color: '#F97316', name: 'Écharpe orange', rarity: 'common', price: 150 },
  { id: 'bandana', slot: 'neck', type: 'bandana', color: '#2563EB', name: 'Bandana bleu', rarity: 'rare', price: 300 },
  { id: 'chain', slot: 'neck', type: 'chain', color: '#FBBF24', name: 'Chaîne en or', rarity: 'rare', price: 350 },
  { id: 'medal', slot: 'neck', type: 'medal', color: '#F97316', name: 'Médaille vinyle', rarity: 'epic', price: 600 },
];
const SLOTS = { head: 'Tête', eyes: 'Yeux', ears: 'Oreilles', neck: 'Cou' };
const accById = id => ACCESSORIES.find(a => a.id === id);

function mergeAccs(sk, extra) { return Object.assign({}, sk.acc || {}, extra || {}); }

// Repli sans WebGL : silhouette plate et yeux
function flatSVG(sk) {
  const c = sk.color || sk.top || '#F97316';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220"><ellipse cx="100" cy="206" rx="80" ry="10" fill="#1B1026" opacity=".15"/><path d="M20 200 Q14 60 100 50 Q186 60 180 200 Z" fill="${c}"/><ellipse cx="78" cy="130" rx="9" ry="13" fill="#15101C"/><ellipse cx="122" cy="130" rx="9" ry="13" fill="#15101C"/></svg>`;
}
const flatURL = sk => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(flatSVG(sk));

function keyOf(sk, opts) {
  const a = mergeAccs(sk, opts.accs);
  return JSON.stringify([sk.id || '', sk.kind || sk.shape, sk.color || sk.top, opts.mood || 'happy', opts.head ? 1 : opts.lying ? 2 : opts.seat ? 6 : opts.drive ? (opts.press ? 5 : 4) : opts.sit ? 3 : 0, opts.pose || '', Object.keys(a).sort().map(k => a[k] && (a[k].id || a[k].type + a[k].color))]);
}
// Images déjà prêtes (skins.js + assets/skins) : affichage immédiat, aucun calcul 3D sur le téléphone.
// Elles servent pour la tenue d'origine, content, ravi ou triste ; le reste (accessoires, canapé…) est calculé.
const PRE = window.PompeSkins || null, tag = a => a ? a.id || a.type + a.color : '', SUF = { happy: '', grin: 'g', sad: 's' }, KO = new Set();   // KO : images introuvables (hors ligne…), on n'insiste pas
function ready(sk, opts) {
  if (!PRE || !PRE.ids.includes(sk.id) || (opts.sit && !opts.drive && !opts.seat) || (opts.seat && opts.mood === 'sad') || opts.lying || opts.pose || opts.dance || opts.turn != null || !((opts.mood || 'happy') in SUF)) return null;
  const base = sk.acc || {}, a = mergeAccs(sk, opts.accs);
  if (sk.kind === 'human') for (const k of Object.keys(Object.assign({}, a, base))) if (tag(a[k]) !== tag(base[k])) return null;
  const x = opts.seat ? 'a' + SUF[opts.mood || 'happy'] : opts.drive ? 'c' + (opts.press ? 'p' : SUF[opts.mood || 'happy']) : (opts.head ? 'h' : '') + SUF[opts.mood || 'happy'];
  const url = `${PRE.dir}${sk.id}${x ? '-' + x : ''}.webp?v=${PRE.v}`; return KO.has(url) ? null : url;
}
// Sans 3D : l'image prête dans la tenue d'origine, sinon la silhouette plate
const planB = (sk, o = {}) => ready(sk, { head: o.head, drive: o.drive, press: o.press, seat: o.seat, mood: o.mood in SUF ? o.mood : 'happy' }) || flatURL(sk);
// Accessoire présenté sur un mannequin (image prête)
const accHTML = a => PRE?.acc?.includes(a.id) ? `<img class="char char3d is-ready" src="${PRE.dir}acc-${a.id}.webp?v=${PRE.v}" alt="${a.name}" draggable="false">` : html(SKINS[0], { head: a.slot !== 'neck', accs: { [a.slot]: a } });
const altOf = sk => String(sk.name || '').replace(/"/g, '&quot;');
function html(sk, opts = {}) {
  const url = ready(sk, opts);
  if (url) return `<img class="char char3d is-ready${opts.head ? ' char-head' : ''}${opts.drive ? ' char-cab' : ''}" src="${url}" alt="${altOf(sk)}" draggable="false" data-pre="${sk.id}|${opts.mood || 'happy'}|${opts.seat ? 'a' : opts.drive ? opts.press ? 'p' : 'c' : opts.head ? 1 : ''}" onerror="PompeChar.fix(this)">`;
  return draw(sk, opts);
}
function draw(sk, opts = {}) {
  const o = Object.assign({}, opts, { accs: mergeAccs(sk, opts.accs) });
  if (window.Pompe3D && window.Pompe3D.ok()) return window.Pompe3D.html(sk, o, keyOf(sk, opts));
  return `<img class="char char3d is-ready${opts.head ? ' char-head' : ''}" src="${planB(sk, opts)}" alt="${altOf(sk)}" draggable="false" onerror="this.onerror=null;this.src=PompeChar.flatURL(PompeChar.byId('${sk.id}'))">`;
}
// Image introuvable (hors ligne…) : on la calcule sur place
function fix(img) {
  const [id, mood, h] = (img.dataset.pre || '').split('|'), sk = SKINS.find(s => s.id === id); img.onerror = null; KO.add(img.getAttribute('src'));
  if (sk) { const t = document.createElement('template'); t.innerHTML = draw(sk, h === 'a' ? { sit: true, seat: true, mood } : h === 'c' || h === 'p' ? { drive: true, sit: true, press: h === 'p', mood } : { head: !!h, mood }); img.replaceWith(t.content.firstChild); }
}
// Personnage vivant (3D en direct) posé par-dessus l'image fixe de « host »
const live = (host, sk, opts = {}) => window.Pompe3D?.live ? window.Pompe3D.live(host, sk, Object.assign({}, opts, { accs: mergeAccs(sk, opts.accs) })) : null;

// Au volant : l'image du conducteur dans sa cabine, et sa version vivante
const cabHTML = (sk, opts = {}) => html(sk, Object.assign({}, opts, { drive: true, sit: true, head: false }));
// À bord du camping-car, dans le salon du multijoueur (mood grin : prêt, le pouce levé)
const seatHTML = (sk, opts = {}) => html(sk, Object.assign({ mood: 'happy' }, opts, { sit: true, seat: true, head: false }));
const drive = (host, sk, opts = {}) => window.Pompe3D?.drive ? window.Pompe3D.drive(host, sk, Object.assign({}, opts, { accs: mergeAccs(sk, opts.accs) })) : null;

// Danseur : planche d'images défilée par la feuille de style. Sans planche, l'image fixe se dandine
const sheet = sk => PRE?.ids.includes(sk.id) ? `${PRE.dir}${sk.id}-d.webp?v=${PRE.v}` : '';
const SLOW = ['robot', 'float', 'egypt', 'sing', 'victory'];   // ces danses-là durent quatre temps, les autres deux (voir LONG, stage3d.js)
const danceHTML = sk => sheet(sk) ? `<span class="dz" style="--n:${sk.hold !== 'guitar' && sk.wear?.prop !== 'guitar' && SLOW.includes(sk.dance) ? 4 : 2}"><i style="background-image:url('${sheet(sk)}')"></i></span>` : `<span class="dz is-img">${html(sk, { mood: 'grin' })}</span>`;
// Auto-stoppeur : deux images, pouce en bas puis en haut
const thumbHTML = sk => sheet(sk) ? `<span class="th">${['t', 'u'].map(k => `<img src="${PRE.dir}${sk.id}-${k}.webp?v=${PRE.v}" alt="" draggable="false">`).join('')}</span>` : html(sk, { mood: 'grin' });

window.PompeChar = {
  html, cabHTML, seatHTML, drive, ready, sheet, danceHTML, thumbHTML, accHTML, fix, live, flatURL, planB, keyOf, SKINS, ACCESSORIES, SLOTS, accById,
  byId: id => SKINS.find(s => s.id === id) || SKINS[0],
};
})();
