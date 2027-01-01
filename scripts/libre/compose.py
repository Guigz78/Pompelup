# Joue les airs de airs.py avec des instruments calculés ici (aucun échantillon de tiers) : assets/libre/<id>.m4a, pochettes et songs-libre.js.
# Usage : pip install numpy, puis python3 scripts/libre/compose.py [id…]   (ffmpeg requis)
import sys, os, re, json, subprocess, hashlib, colorsys
from fractions import Fraction as F
from concurrent.futures import ProcessPoolExecutor
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from airs import AIRS
ROOT = os.path.join(HERE, '..', '..'); OUT = os.path.join(ROOT, 'assets', 'libre'); SR = 44100; DUREE = 30
N = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(s):
    m = re.fullmatch(r'([A-G])([#b]?)(\d)', s); return 12 * (int(m[3]) + 1) + N[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]
def lire(ligne):
    p = ligne.split('|', 11); a = dict(zip('id titre auteur annee genre emoji bpm temps levee inst rar'.split(), p)); temps, levee = F(a['temps']), F(a['levee'])
    notes, t, d, debut, mesures = [], F(0), F(1), F(0), []
    bars = [b.split() for b in p[11].split('|')]
    for i, b in enumerate(bars):
        t0 = t
        for x in b:
            h, _, q = x.partition(':'); d = F(q) if q else d
            if h != 'r': notes.append((float(t), float(d), midi(h)))
            t += d
        voulu = levee if i == 0 and levee else temps
        assert t - t0 == voulu or (i == len(bars) - 1 and levee and t - t0 == temps - levee), (a['id'], i, t - t0, voulu)
        if not (i == 0 and levee): mesures.append(float(t0))
    a.update(notes=notes, total=float(t), mesures=mesures, temps=float(temps), levee=float(levee), bpm=float(a['bpm'])); return a
MAJ, MIN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 11]
TONS = dict(printemps='4M', toreador='5M', montagne='11m', walkyries='11m', kalinka='9m', drunken='2m', scarborough='2m', anges='5M', sakura='9m', dragee='4m')
def tonalite(a):
    if a['id'] in TONS: return int(TONS[a['id']][:-1]), TONS[a['id']][-1]
    h = np.zeros(12)
    for t, d, n in a['notes']: h[n % 12] += d
    der = a['notes'][-1][2] % 12; best = None
    for k in range(12):
        for mode, prof in (('M', [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]), ('m', [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])):
            s = np.corrcoef(h, np.roll(prof, k))[0, 1] + (.12 if der == k else 0)
            if best is None or s > best[0]: best = (s, k, mode)
    return best[1], best[2]
def accords(a):
    k, mode = tonalite(a); T = lambda r, q: {(k + r) % 12, (k + r + (4 if q == 'M' else 3)) % 12, (k + r + 7) % 12}
    dispo = [(0, 'M', .25), (7, 'M', .12), (5, 'M', .1), (9, 'm', 0), (2, 'm', 0)] if mode == 'M' else [(0, 'm', .25), (7, 'M', .12), (5, 'm', .08), (8, 'M', 0), (10, 'M', 0), (3, 'M', 0)]
    res = []
    for m in a['mesures']:
        pas = a['temps'] / 2 if a['temps'] >= 4 and a['temps'] % 2 == 0 else a['temps']; x = m
        while x < min(m + a['temps'], a['total']) - .01:
            sc = []
            for r, q, bonus in dispo:
                s = bonus
                for t, d, n in a['notes']:
                    o = min(t + d, x + pas) - max(t, x)
                    if o > 0: s += o / pas * (1 if n % 12 in T(r, q) else -.6) * (1.3 if abs(t - x) < .01 else 1)
                sc.append((s, r, q))
            s, r, q = max(sc); res.append((x, pas, (k + r) % 12, q)); x += pas
    return res
hz = lambda n: 440 * 2 ** ((n - 69) / 12)
# Chaque instrument : harmoniques, attaque, chute, tenue, vibrato ; « corde » = corde pincée (Karplus-Strong)
INST = {
 'cordes': dict(h=[1, .5, .33, .25, .2, .16, .12, .1, .07], a=.05, c=6, s=.85, v=.004, ens=3), 'cuivres': dict(h=[1, .9, .75, .6, .42, .3, .2, .12, .08], a=.03, c=5, s=.8, v=.002, ens=2),
 'flute': dict(h=[1, .25, .08, .03], a=.05, c=8, s=.9, v=.005, souffle=.01), 'hautbois': dict(h=[.5, .9, 1, .5, .4, .25, .15, .1], a=.04, c=8, s=.9, v=.004),
 'basson': dict(h=[.7, 1, .8, .5, .3, .2, .1], a=.02, c=3, s=.55, v=0), 'orgue': dict(h=[1, .8, .5, .6, .1, .3, 0, .35], a=.02, c=50, s=1, v=.001), 'accordeon': dict(h=[1, .7, .6, .5, .4, .3, .22, .18, .1], a=.03, c=20, s=.95, v=0, ens=2, desac=.006),
 'cornemuse': dict(h=[.6, .8, 1, .9, .7, .5, .4, .3, .2], a=.01, c=60, s=1, v=0, ens=2, bourdon=1), 'piano': dict(h=[1, .55, .32, .2, .12, .08, .04], a=.004, c=.9, s=0, v=0), 'bastringue': dict(h=[1, .6, .5, .35, .25, .2, .1], a=.003, c=.5, s=0, v=0, ens=2, desac=.007),
 'boite': dict(h=[1, 0, .35, 0, 0, .2], a=.002, c=.8, s=0, v=0, oct=12),
 'luth': dict(ks=.996, cl=.5), 'guitare': dict(ks=.9975, cl=.4), 'banjo': dict(ks=.988, cl=.9), 'balalaika': dict(ks=.992, cl=.85, trem=1), 'mandoline': dict(ks=.992, cl=.8, trem=1), 'ukulele': dict(ks=.99, cl=.45), 'koto': dict(ks=.9965, cl=.8),
}
def note(inst, n, dur, rng):
    I = INST[inst]; f = hz(n + I.get('oct', 0))
    if 'ks' in I:
        L = int(SR * min(3, dur + .6)); P = SR / f; p = max(2, int(P)); b = rng.uniform(-1, 1, p)
        for _ in range(int((1 - I['cl']) * 6)): b = (b + np.roll(b, 1)) / 2
        b /= np.abs(b).max() + 1e-9; out = np.empty(L); k = I['ks'] ** (440 / f * .8 + .2); i = 0   # calcul par période entière, accordé ensuite par rééchantillonnage
        while i < L:
            m = min(p, L - i); out[i:i + m] = b[:m]; b = k * (.5 * b + .5 * np.roll(b, 1)); i += m
        r = P and (p + .5) / P; x = np.interp(np.arange(int(L / r) - 1) * r, np.arange(L), out)
        env = np.ones(len(x)); fin = int(SR * .12); d = min(len(x) - fin, int(SR * (dur + .25))); env[d:] = np.linspace(1, 0, len(x) - d); return x * env * .9
    long = I['s'] > 0; L = int(SR * (dur + (.12 if long else .9))); t = np.arange(L) / SR; x = np.zeros(L); ens = I.get('ens', 1)
    for e in range(ens):
        ff = f * (1 + (e - (ens - 1) / 2) * I.get('desac', .0035)); ph = 2 * np.pi * ff * t + (I['v'] * ff / 5.4 * np.sin(2 * np.pi * 5.4 * t) * np.minimum(1, t / .3) if I['v'] else 0) + e * 1.7
        for k, g in enumerate(I['h'], 1):
            if g and ff * k < 15000: x += g * np.sin(k * ph) * (np.exp(-t * k * .7 / I['c']) if not long else 1)
    env = np.minimum(1, t / I['a']) * (I['s'] + (1 - I['s']) * np.exp(-t / I['c'] * 3)); rel = int(SR * (.1 if long else .25)); d = L - rel; env[d:] *= np.linspace(1, 0, rel)
    if I.get('souffle'): x += rng.normal(0, I['souffle'] * 6, L)
    return x * env / (sum(I['h']) * ens) * (1.5 if long else 2)
def pose(buf, x, t, g):
    i = int(t * SR); m = min(len(x), len(buf) - i)
    if m > 0 and i >= 0: buf[i:i + m] += x[:m] * g
def jouer(a):
    rng = np.random.default_rng(int(hashlib.md5(a['id'].encode()).hexdigest()[:8], 16)); b = 60 / a['bpm']; lead = np.zeros(int(SR * (DUREE + 2))); acc = lead.copy(); inst = a['inst']
    tour = a['total']; reste = (tour - a['levee']) % a['temps']
    if reste > .01: tour += a['temps'] - reste if not a['levee'] else (a['temps'] - (tour % a['temps'])) % a['temps']
    acs = accords(a); nu = a['id'] in ('lune', 'prelude', 'toccata'); k = 0
    while k * tour * b < DUREE:
        T = k * tour * b + .05
        for t, d, n in a['notes']:
            if INST[inst].get('trem') and d * b > .45:
                u = 0
                while u < d * b - .05: pose(lead, note(inst, n, .1, rng), T + t * b + u, .75 * (1 if u == 0 else .7)); u += .09
            else: pose(lead, note(inst, n, d * b * .96, rng), T + t * b, 1)
        if not nu:
            for x, p, r, q in acs:
                tri = [r, r + (4 if q == 'M' else 3), r + 7]; bas = 36 + r if r >= 4 else 48 + r; haut = [60 + v if v < 8 else 48 + v for v in tri]
                pose(acc, note('guitare' if 'ks' in INST[inst] else 'piano', bas, p * b * .9, rng), T + x * b, .5)
                n3 = a['temps'] in (3, 1.5, 4.5); batt = [i * (p / 3) for i in (1, 2)] if n3 else ([p / 2] if p <= 2 else [1, 3])
                for o in batt:
                    for h in haut: pose(acc, note('luth' if 'ks' in INST[inst] else 'piano', h, min(.6, p / 3 * b), rng), T + (x + o) * b, .17)
                if INST[inst].get('bourdon'): pose(acc, note('cornemuse', 48 + acs[-1][2] if acs[-1][2] < 7 else 36 + acs[-1][2], p * b * 1.02, rng), T + x * b, .22)
        else:
            if a['id'] == 'lune':
                for t, n in ((0, 37), (4, 35), (8, 33), (10, 30), (12, 32), (14, 32)): pose(acc, note('piano', n, 3, rng), T + t * b, .8)
        k += 1
    y = lead + acc
    for d, g in ((.031, .22), (.047, .18), (.073, .14), (.109, .1), (.151, .07)):   # petite salle
        i = int(d * SR); z = np.zeros_like(y); z[i:] = y[:-i]; y = y + g * z
    y = y[:SR * DUREE]; y[-SR:] *= np.linspace(1, 0, SR); y = np.tanh(y / (np.percentile(np.abs(y), 99.7) + 1e-9) * .8); return y * .85 / np.abs(y).max()
def pochette(a):
    c = colorsys.hls_to_rgb(int(hashlib.md5(a['id'].encode()).hexdigest()[:4], 16) / 65535, .55, .62); f = colorsys.hls_to_rgb((colorsys.rgb_to_hls(*c)[0] + .08) % 1, .34, .6); H = lambda v: '#' + ''.join(f'{int(x * 255):02X}' for x in v)
    return H(c), f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="500" height="500"><rect width="500" height="500" fill="{H(c)}"/><g stroke="#FFF7EC" stroke-opacity=".22" stroke-width="26" fill="none"><circle cx="250" cy="500" r="200"/><circle cx="250" cy="500" r="270"/><circle cx="250" cy="500" r="340"/><circle cx="250" cy="500" r="410"/></g><circle cx="250" cy="240" r="140" fill="#FFF7EC"/><circle cx="250" cy="240" r="140" fill="none" stroke="{H(f)}" stroke-width="12"/><text x="250" y="292" font-size="150" text-anchor="middle">{a['emoji']}</text></svg>'''
def faire(a):
    y = jouer(a); p = os.path.join(OUT, a['id'])
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '72k', '-movflags', '+faststart', p + '.m4a'], input=(y * 32767).astype('<i2').tobytes(), check=True)
    open(p + '.svg', 'w').write(pochette(a)[1]); return a['id']
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); tous = [lire(l) for l in AIRS.strip().splitlines()]; veut = sys.argv[1:]
    with ProcessPoolExecutor() as ex: list(ex.map(faire, [a for a in tous if not veut or a['id'] in veut]))
    L = [dict(id='L' + a['id'], title=a['titre'], artist=a['auteur'], year=int(a['annee']), genre=a['genre'], emoji=a['emoji'], bpm=int(a['bpm']), color=pochette(a)[0], rar=a['rar']) for a in tous]
    with open(os.path.join(ROOT, 'songs-libre.js'), 'w') as f:
        f.write('/* Pompelup — édition libre : airs du domaine public, joués par Pompelup (généré par scripts/libre/compose.py, ne pas éditer) */\nif (window.POMPE.edition === \'libre\') {\nwindow.SONGS = [\n' + ''.join('  ' + json.dumps(x, ensure_ascii=False) + ',\n' for x in L) + '];\n')
        f.write("window.COVERS = Object.fromEntries(window.SONGS.map(s => [s.id, 'assets/libre/' + s.id.slice(1) + '.svg']));\nwindow.PREVIEWS = Object.fromEntries(window.SONGS.map(s => [s.id, 'assets/libre/' + s.id.slice(1) + '.m4a']));\n}\n")
    print(len(L), 'airs')
