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
  H({ id: 'rookie', name: 'Julien Le Peps', rarity: 'common', price: 0, desc: 'Le fan de musique du quartier, casque vissé sur les oreilles.', dance: 'groove',
    pose: 'hey', skin: '#EFC9B6', hair: 'short', hairColor: '#4A3226', freckles: true, top: '#E27B28', pants: '#46536E', shoes: '#F4F1EA', wear: { type: 'sweat', hood: true, strings: true, print: 'disc', sneakers: '#6D28D9' }, acc: { ears: { type: 'phones', color: '#5B2BC4' } } }),
  H({ id: 'crate', name: 'Bob Marlou', rarity: 'common', price: 0, desc: 'Bob sur la tête, lunettes noires, toujours au premier rang.', dance: 'groove',
    pose: 'cool', skin: '#EDC6B4', head: { w: 1.03, jaw: .07 }, hair: 'short', hairColor: '#5A4030', stubble: true, top: '#9C4A22', shirt: '#F1EEE8', pants: '#4A5468', shoes: '#3A2A22', wear: { type: 'vest' }, acc: { head: { type: 'bob', color: '#7C7A4A' }, eyes: { type: 'shades', color: '#111111' } } }),
  H({ id: 'chanson', name: 'Serge Gainsbarre', rarity: 'rare', price: 450, desc: 'Moustache, béret et chanson française.', dance: 'twist',
    pose: 'stand', body: { w: .92 }, skin: '#E8BCA6', head: { w: .94, h: 1.05 }, nose: { long: true, r: 1.15 }, ear: 1.25, eyes: { lids: .3 }, hair: 'short', hairColor: '#2B2320', beard: 'mustache', stache: .62, top: '#F1EEE8', pants: '#27314A', shoes: '#2B2320', wear: { type: 'sweat', pattern: { kind: 'stripe', alt: '#23366B', mot: [8.5, .42, 0, .1], rough: .92, sheen: .5 } }, acc: { head: { type: 'beret', color: '#1B1B22' }, neck: { type: 'bandana', color: '#C8262E' } } }),
  H({ id: 'seventies', name: 'Michel Polnaroïde', rarity: 'rare', price: 450, desc: 'Bouclettes blondes, grosses lunettes blanches et chemise à fleurs.', dance: 'twist',
    pose: 'peace', skin: '#ECC4AE', head: { w: .95 }, hair: 'afro', hairColor: '#B98A4A', top: '#E9A81E', shirt: '#E9A81E', pants: '#7A4A2C', shoes: '#F1EEE8', wear: { type: 'sweat', pattern: { kind: 'bloom', alt: '#FFF6E2', mot: [3.6, 0, 0, 0], rough: .8, sheen: .5 }, collar: '#E9A81E', flare: true }, acc: { eyes: { type: 'big', color: '#F7F4EC', lens: '#1A1420' } } }),
  H({ id: 'disco', name: 'Bruno Marsien', rarity: 'rare', price: 500, desc: 'Veste rose et lunettes noires, il vit la nuit.', dance: 'disco',
    pose: 'point', skin: '#B97E5A', hair: 'curly', hairColor: '#1E1612', top: '#D32FA8', shirt: '#1F1A2A', pants: '#1F1A2A', shoes: '#F1EEE8', wear: { type: 'jacket', finish: 'satin', shirtFinish: 'satin', deep: .9 }, acc: { eyes: { type: 'shades', color: '#15101C' }, neck: { type: 'chain', color: '#E8B93A' } } }),
  H({ id: 'buns', name: 'Line Renaudette', rarity: 'rare', price: 500, desc: 'Chignon gris et gilet lilas, elle connaît tous les refrains.', dance: 'groove',
    pose: 'stand', skin: '#F3CEBE', head: { w: .9, h: 1.0, jaw: .03 }, blush: .8, lashes: true, lips: '#C65B6E', brow: 'thin', hair: 'bun', hairColor: '#CFCAD2', top: '#A78BE0', shirt: '#F6F2EA', pants: '#6B6478', shoes: '#4B3A5E', wear: { type: 'jacket', finish: 'wool', buttons: '#F7F1E6' }, acc: { eyes: { type: 'round', color: '#7A4FA8' }, neck: { type: 'pearls', color: '#F7F1E6' } } }),
  H({ id: 'rocker', name: 'Eddy Mixtape', rarity: 'epic', price: 800, desc: 'Casquette, lunettes noires et blouson rouge, riff à fond.', dance: 'headbang',
    pose: 'rock', skin: '#EDC6B4', head: { w: 1.02 }, hair: 'short', hairColor: '#5A3A26', beard: 'full', top: '#C31F2E', shirt: '#23222A', pants: '#2A2E3C', shoes: '#1B1A20', wear: { type: 'jacket', finish: 'leather', belt: '#1E1A22', buckle: '#C9CED6', boots: true, noCollar: true, pin: '#D9DDE4' }, acc: { head: { type: 'cap', color: '#1B1C24' }, eyes: { type: 'shades', color: '#111827' } } }),
  H({ id: 'mc', name: 'MC Solaire', rarity: 'epic', price: 800, desc: 'Chaîne en or et sweat vert, flow impeccable.', dance: 'rap',
    pose: 'cool', skin: '#7E5036', head: { w: 1.0, jaw: .065 }, hair: 'crop', hairColor: '#15100D', beard: 'goatee', brow: 'thick', top: '#0E9A6C', pants: '#0E9A6C', shoes: '#F4F1EA', wear: { type: 'sweat', zip: '#E8B93A', collar: true, sneakers: '#0E9A6C', sleeveStripes: '#F4F1EA' }, acc: { neck: { type: 'chain', color: '#E8B93A' } } }),
  H({ id: 'kpop', name: 'Lady Gagaa', rarity: 'epic', price: 850, desc: 'Cheveux roses et casque bonbon, star du karaoké.', dance: 'jump',
    pose: 'peace', body: { w: .9 }, skin: '#F4D0C1', head: { w: .92, jaw: .02 }, blush: .75, lashes: true, lips: '#D93B78', brow: 'thin', hair: 'fringe', hairColor: '#F07FB4', top: '#F6B4D4', pants: '#F4F1EA', shoes: '#F4F1EA', wear: { type: 'dress', leggings: true, boots: true, belt: '#D93B78', buckle: '#F7F4EC' }, acc: { ears: { type: 'phones', color: '#A56BE8' } } }),
  H({ id: 'neon', name: 'Stromaé-Néon', rarity: 'epic', unlock: true, desc: 'Crête, visière néon, vitesse lumière.', dance: 'robot',
    pose: 'rock', body: { w: .9 }, skin: '#EDC6B4', head: { w: .95, h: 1.04 }, hair: 'mohawk', hairColor: '#16B8CE', top: '#24202F', shirt: '#22C6DC', pants: '#24202F', shoes: '#F4F1EA', wear: { type: 'jacket', slim: true, buttons: '#22C6DC' }, acc: { eyes: { type: 'visor', color: '#F0439A' }, neck: { type: 'bowtie', color: '#F0439A' } } }),
  H({ id: 'dj', name: 'David Guettapens', rarity: 'epic', unlock: true, desc: 'Sweat indigo et casque qui brille dans le noir.', dance: 'jump',
    pose: 'point', skin: '#E3B69B', head: { w: .98, h: 1.03 }, stubble: true, hair: 'long', hairColor: '#B98B4E', top: '#332F8C', pants: '#22212E', shoes: '#F4F1EA', wear: { type: 'sweat', hood: true, strings: true, print: 'bolt', printColor: '#2FD6EA', sneakers: '#2FD6EA' }, acc: { ears: { type: 'phones', color: '#1C1A2A', glow: true } } }),
  H({ id: 'astro', name: 'Jean-Michel Starre', rarity: 'legendary', unlock: true, desc: 'Combinaison argentée et auréole néon, venu d’une autre planète.', dance: 'float', float: true,
    pose: 'air', skin: '#EFC9B6', head: { w: .96 }, hair: 'quiff', hairColor: '#6B5F5A', top: '#C3CCD8', pants: '#C3CCD8', shoes: '#F4F1EA', wear: { type: 'sweat', finish: 'metal', pantsFinish: 'metal', trim: '#2FD6EA', trimY: [.62, 1.3], trimGlow: true, gloves: '#F4F1EA', boots: true, collar: '#F4F1EA' }, acc: { head: { type: 'halo', color: '#2FD6EA' } } }),
  H({ id: 'groovy', name: 'Claude Groovçois', rarity: 'epic', unlock: 'pass', desc: 'Offert par le pass de saison : costume violet et lunettes disco.', dance: 'disco',
    pose: 'point', skin: '#EEC5B0', head: { w: .95 }, hair: 'bowl', fringe: .36, hairColor: '#D9A441', top: '#6B2FB8', shirt: '#F2B51C', pants: '#6B2FB8', shoes: '#F4F1EA', wear: { type: 'jacket', finish: 'sequin', lapels: '#F2B51C', belt: '#F2B51C', beltFinish: 'metal', flare: true, shirtFinish: 'satin' }, acc: { eyes: { type: 'big', color: '#6B2FB8', lens: '#3A1470' }, neck: { type: 'bowtie', color: '#F2B51C' } } }),
  H({ id: 'crooner', name: 'Frank Sinatruc', rarity: 'epic', unlock: 'pass', desc: 'Exclusif au Pass Or : smoking à revers satinés, boutons nacrés et micro vintage.', dance: 'sing',
    pose: 'mic', skin: '#E6B89D', head: { w: .96, h: 1.02 }, hair: 'short', hairColor: '#2A1E18', top: '#23232B', shirt: '#F6F2EA', pants: '#23232B', shoes: '#141318', wear: { type: 'tux', lapels: '#0E0E13', buttons: '#F6F2EA', shoeFinish: 'leather', prop: 'mic', pin: '#E8B93A' }, acc: { head: { type: 'fedora', color: '#34343F' }, neck: { type: 'bowtie', color: '#C8262E' } } }),
  H({ id: 'passking', name: 'Nikos Aliapass', rarity: 'legendary', unlock: 'pass', desc: 'Exclusif au Pass Or : veste de capitaine galonnée, cape royale et casque doré.', dance: 'victory',
    pose: 'point', skin: '#E6B89D', head: { w: .98 }, hair: 'short', hairColor: '#2B2320', beard: 'full', top: '#234FA8', pants: '#F4F1EA', shoes: '#1B1A20', wear: { type: 'sweat', epaulettes: '#E8B93A', belt: '#E8B93A', beltFinish: 'metal', gem: '#234FA8', cape: '#1C2F78', capeTrim: '#E8B93A', gloves: '#F4F1EA', pin: '#E8B93A', collar: '#E8B93A', zip: '#E8B93A', boots: true }, acc: { head: { type: 'capfront', color: '#234FA8' }, ears: { type: 'phones', color: '#E8B93A' } } }),
  H({ id: 'gold', name: 'Freddie Mercurieux', rarity: 'legendary', unlock: true, desc: 'Veste dorée, cape d’hermine et couronne : la légende du blind test.', dance: 'sing',
    pose: 'sing', skin: '#E3B296', head: { w: .98, jaw: .065 }, hair: 'short', hairColor: '#1E1612', beard: 'mustache', stache: 1.25, brow: 'thick', top: '#F0B41A', shirt: '#F6F2EA', pants: '#F4F1EA', shoes: '#F4F1EA', wear: { type: 'jacket', finish: 'leather', buttons: '#C8262E', noCollar: true, belt: '#1F1B2E', buckle: '#E8B93A', cape: '#A3182A', capeTrim: '#F6F2EA', fur: true, prop: 'mic' }, acc: { head: { type: 'crown', color: '#F0B41A' } } }),
  // ——— Nouveaux skins ———
  H({ id: 'beatle', name: 'Paul McCarotte', rarity: 'rare', price: 700, desc: 'Coupe au bol, costume ajusté à revers fins : la beatlemania en personne.', dance: 'twist',
    pose: 'cool', body: { w: .9 }, skin: '#F2CCBB', head: { w: .93, h: 1.04 }, hair: 'bowl', hairColor: '#4E3020', top: '#39404F', shirt: '#F6F2EA', pants: '#39404F', shoes: '#141318', wear: { type: 'tux', slim: true, lapels: '#22262F', buttons: '#22262F', shoeFinish: 'leather' }, acc: { neck: { type: 'tie', color: '#15151B' } } }),
  H({ id: 'jul', name: 'Jul Verne', rarity: 'rare', price: 700, desc: 'Survêt à bandes, baskets neuves et chaîne : vingt mille titres sous les mers.', dance: 'rap',
    pose: 'peace', skin: '#E0AC8B', head: { w: .97 }, hair: 'spiky', hairColor: '#C99A3E', brow: 'thick', browColor: '#2A1E18', stubble: true, top: '#1D1F2A', pants: '#1D1F2A', shoes: '#F4F1EA', wear: { type: 'sweat', stripes: '#F2C21E', zip: '#C9CED6', collar: true, sleeveStripes: '#F2C21E', sneakers: '#F2C21E' }, acc: { neck: { type: 'chain', color: '#D5DAE2' } } }),
  H({ id: 'angele', name: 'Angèle Lumière', rarity: 'epic', price: 1300, desc: 'Queue de cheval blonde, créoles dorées et micro à la main.', dance: 'sing',
    pose: 'heart', body: { w: .88 }, skin: '#F6D6C7', head: { w: .9, jaw: .02 }, blush: .8, lashes: true, lips: '#D9566E', brow: 'thin', hair: 'ponytail', hairColor: '#E8C25E', top: '#B7A3F0', pants: '#4C3F7A', shoes: '#F4F1EA', wear: { type: 'sweat', finish: 'wool', earrings: '#E8B93A', prop: 'mic', collar: true }, acc: {} }),
  H({ id: 'aya', name: 'Aya Nakamarrante', rarity: 'epic', price: 1300, desc: 'Tresses perlées, top à paillettes framboise et créoles XXL.', dance: 'groove',
    pose: 'point', body: { w: .92 }, skin: '#855539', head: { w: .92, jaw: .025 }, lashes: true, lips: '#A82C56', brow: 'thin', hair: 'braids', hairColor: '#17110F', tips: '#E8B93A', top: '#CF1763', pants: '#241C30', shoes: '#241C30', wear: { type: 'dress', finish: 'sequin', leggings: true, boots: true, earrings: '#E8B93A', belt: '#E8B93A', beltFinish: 'metal' }, acc: {} }),
  H({ id: 'mozart', name: 'Wolfgang Amadeus Mozzarella', rarity: 'epic', price: 1500, desc: 'Perruque poudrée, redingote rouge à galons d’or et boutons dorés.', dance: 'twist',
    pose: 'maestro', skin: '#F6D7C9', head: { w: .93 }, blush: 1, hair: 'wig', hairColor: '#F1EEE8', brow: 'thin', top: '#A81E2A', shirt: '#F6F2EA', pants: '#F1EEE8', shoes: '#1B1A20', wear: { type: 'coat', long: true, lapels: '#E8B93A', lapelFinish: 'metal', buttons: '#E8B93A', jabot: '#FBF8F2', noCollar: true, prop: 'baton', cuff: '#E8B93A', cuffFinish: 'metal', bigCuff: true }, acc: {} }),
  H({ id: 'rockstar', name: 'Jimi Hendrixe', rarity: 'epic', price: 1500, desc: 'Veste de cuir cloutée et guitare de feu sur les genoux.', dance: 'headbang',
    pose: 'shred', skin: '#7E5036', head: { w: .95 }, hair: 'afro', hairColor: '#1A120E', beard: 'mustache', stache: .6, top: '#5A3622', shirt: '#E07F1E', pants: '#3D2B52', shoes: '#5A3622', wear: { type: 'vest', finish: 'suede', flare: true, boots: true, prop: 'guitar', propColor: '#F4F1EA', sleevePattern: { kind: 'bloom', alt: '#FFE3A0', mot: [3.6, 0, 0, 0], rough: .85, sheen: .5 } }, acc: { head: { type: 'bandeau', color: '#7A35C8' }, neck: { type: 'pearls', color: '#E8B93A' } } }),
  // ——— Premium : matières, cape, micro, bijoux ———
  H({ id: 'elvis', name: 'Elvis Presqueley', rarity: 'legendary', price: 4000, premium: true, desc: 'Combinaison blanche à paillettes, cape à liseré doré, ceinture de champion et banane parfaite.', dance: 'twist',
    pose: 'point', skin: '#EFCAB7', head: { w: .97, jaw: .06 }, hair: 'pompadour', hairColor: '#17110F', brow: 'thick', top: '#F6F3EC', shirt: '#EFCAB7', pants: '#F6F3EC', shoes: '#F6F3EC', wear: { type: 'jacket', deep: .8, collarOut: true, belt: '#E8B93A', beltFinish: 'metal', gem: '#C81E4E', flare: true, trim: '#E8B93A', trimY: [.74], cape: '#F6F3EC', capeTrim: '#E8B93A', pin: '#E8B93A', shirtKind: { sss: 1, rough: .6 } }, acc: { eyes: { type: 'big', color: '#E8B93A', lens: '#8A4A12', metal: true } } }),
  H({ id: 'elton', name: 'Elton Jaune', rarity: 'legendary', price: 4500, premium: true, desc: 'Veste à sequins jaune soleil, revers roses, lunettes étoiles et gants de scène.', dance: 'jump',
    pose: 'peace', skin: '#F2CCBB', head: { w: 1.0 }, blush: .9, hair: 'short', hairColor: '#B4571E', top: '#F0B41A', shirt: '#F0439A', pants: '#F4F1EA', shoes: '#F0439A', wear: { type: 'jacket', finish: 'sequin', lapels: '#F0439A', shirtFinish: 'satin', gloves: '#F6F2EA', flare: true, cape: '#F0439A', capeTrim: '#F6F2EA', fur: true }, acc: { eyes: { type: 'stars', color: '#F0439A' } } }),
  H({ id: 'queenb', name: 'Queen Bé', rarity: 'legendary', price: 4500, premium: true, desc: 'Body doré effet miroir, créoles, ceinture à pierre et micro serti : la reine de la scène.', dance: 'disco',
    pose: 'sing', body: { w: .92 }, skin: '#9A6645', head: { w: .92, jaw: .02 }, lashes: true, lips: '#A82C46', brow: 'thin', hair: 'long', hairColor: '#C28A3A', top: '#E0A52C', pants: '#7A4A2C', shoes: '#E0A52C', wear: { type: 'dress', finish: 'sequin', leggings: true, boots: true, shoeFinish: 'metal', earrings: '#F2D27B', belt: '#F2D27B', beltFinish: 'metal', gem: '#8E3BE0', prop: 'mic', propColor: '#E0A52C' }, acc: {} }),
  H({ id: 'daftponk', name: 'Daft Ponk', rarity: 'legendary', price: 5000, premium: true, desc: 'Casque chromé doré, blouson de cuir à liserés néon et gants : un robot du dancefloor.', dance: 'robot',
    pose: 'cool', skin: '#EFC9B6', hair: 'bald', top: '#1A181F', shirt: '#2A2832', pants: '#1A181F', shoes: '#1A181F', wear: { type: 'jacket', finish: 'leather', pantsFinish: 'leather', shirtFinish: 'leather', noCollar: true, trim: '#2FD6EA', trimY: [.62], trimGlow: true, gloves: '#2A2832', belt: '#C3CCD8', buckle: '#2FD6EA', boots: true }, acc: { head: { type: 'robot', color: '#E8B93A' } } }),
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
  return JSON.stringify([sk.id || '', sk.kind || sk.shape, sk.color || sk.top, opts.mood || 'happy', opts.head ? 1 : opts.lying ? 2 : opts.sit ? 3 : 0, opts.pose || '', Object.keys(a).sort().map(k => a[k] && (a[k].id || a[k].type + a[k].color))]);
}
// Images déjà prêtes (skins.js + assets/skins) : affichage immédiat, aucun calcul 3D sur le téléphone.
// Elles servent pour la tenue d'origine, content, ravi ou triste ; le reste (accessoires, assis…) est calculé.
const PRE = window.PompeSkins || null, tag = a => a ? a.id || a.type + a.color : '', SUF = { happy: '', grin: 'g', sad: 's' };
function ready(sk, opts) {
  if (!PRE || !PRE.ids.includes(sk.id) || opts.sit || opts.lying || opts.pose || opts.dance || opts.turn != null || !((opts.mood || 'happy') in SUF)) return null;
  const base = sk.acc || {}, a = mergeAccs(sk, opts.accs);
  if (sk.kind === 'human') for (const k of Object.keys(Object.assign({}, a, base))) if (tag(a[k]) !== tag(base[k])) return null;
  const x = (opts.head ? 'h' : '') + SUF[opts.mood || 'happy'];
  return `${PRE.dir}${sk.id}${x ? '-' + x : ''}.webp?v=${PRE.v}`;
}
// Sans 3D : l'image prête dans la tenue d'origine, sinon la silhouette plate
const planB = (sk, o = {}) => ready(sk, { head: o.head, mood: o.mood in SUF ? o.mood : 'happy' }) || flatURL(sk);
// Accessoire présenté sur un mannequin (image prête)
const accHTML = a => PRE?.acc?.includes(a.id) ? `<img class="char char3d is-ready" src="${PRE.dir}acc-${a.id}.webp?v=${PRE.v}" alt="${a.name}" draggable="false">` : html(SKINS[0], { head: a.slot !== 'neck', accs: { [a.slot]: a } });
const altOf = sk => String(sk.name || '').replace(/"/g, '&quot;');
function html(sk, opts = {}) {
  const url = ready(sk, opts);
  if (url) return `<img class="char char3d is-ready${opts.head ? ' char-head' : ''}" src="${url}" alt="${altOf(sk)}" draggable="false" data-pre="${sk.id}|${opts.mood || 'happy'}|${opts.head ? 1 : ''}" onerror="PompeChar.fix(this)">`;
  return draw(sk, opts);
}
function draw(sk, opts = {}) {
  const o = Object.assign({}, opts, { accs: mergeAccs(sk, opts.accs) });
  if (window.Pompe3D && window.Pompe3D.ok()) return window.Pompe3D.html(sk, o, keyOf(sk, opts));
  return `<img class="char char3d is-ready${opts.head ? ' char-head' : ''}" src="${planB(sk, opts)}" alt="${altOf(sk)}" draggable="false" onerror="this.onerror=null;this.src=PompeChar.flatURL(PompeChar.byId('${sk.id}'))">`;
}
// Image introuvable (hors ligne…) : on la calcule sur place
function fix(img) {
  const [id, mood, h] = (img.dataset.pre || '').split('|'), sk = SKINS.find(s => s.id === id); img.onerror = null;
  if (sk) { const t = document.createElement('template'); t.innerHTML = draw(sk, { head: !!h, mood }); img.replaceWith(t.content.firstChild); }
}
// Personnage vivant (3D en direct) posé par-dessus l'image fixe de « host »
const live = (host, sk, opts = {}) => window.Pompe3D?.live ? window.Pompe3D.live(host, sk, Object.assign({}, opts, { accs: mergeAccs(sk, opts.accs) })) : null;

window.PompeChar = {
  html, accHTML, fix, live, flatURL, planB, keyOf, SKINS, ACCESSORIES, SLOTS, accById,
  byId: id => SKINS.find(s => s.id === id) || SKINS[0],
};
})();
