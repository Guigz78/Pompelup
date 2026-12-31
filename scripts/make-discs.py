# Disques certifiés (classique, or, platine, diamant) : assets/disc-*.webp
# Usage : python3 scripts/make-discs.py [dossier]   (Pillow + numpy)
# Reflets anisotropes comme sur de vrais sillons ; le diamant est taillé en facettes avec un léger arc-en-ciel.
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(__file__), '..', 'assets')
N, S = 480, 3                       # taille finale, suréchantillonnage
W = N * S
rng = np.random.default_rng(7)
y, x = np.mgrid[0:W, 0:W].astype(np.float32)
cx = cy = (W - 1) / 2
R = W / 2 - 2 * S
dx, dy = (x - cx) / R, (y - cy) / R
r = np.hypot(dx, dy)
th = np.arctan2(dy, dx)

def smooth(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def ramp(v, stops):
    v = np.clip(v, 0, 1); ps = [s[0] for s in stops]
    return np.stack([np.interp(v, ps, [int(s[1][i:i + 2], 16) / 255 for s in stops]) for i in (1, 3, 5)], -1)

GROOVES = smooth(.405, .42, r) * (1 - smooth(.945, .955, r))
for g in (.50, .585, .69, .79, .875):            # les silences entre les morceaux
    GROOVES *= 1 - .85 * np.exp(-((r - g) / .0042) ** 2)
line = np.interp(r.ravel(), np.linspace(0, 1.02, 520), rng.uniform(-1, 1, 520)).reshape(r.shape)   # relief des sillons
wide = np.interp(r.ravel(), np.linspace(0, 1.02, 34), rng.uniform(-1, 1, 34)).reshape(r.shape)

def sheen(lights, n):
    """Reflets en éventail : la lumière n'accroche que les sillons perpendiculaires à elle."""
    s = np.zeros_like(r)
    for az, tilt, k in lights:
        ht = tilt * np.sin(th - math.radians(az))
        s += k * np.power(np.clip(1 - ht * ht, 0, 1), n)
    return s

ALPHA = np.clip((1 - r) * R / S / 1.2 + .5, 0, 1)
HOLE = 1 - smooth(.026, .034, r)

def finish(rgb, name, rim, dark):
    lip = np.exp(-((r - .978) / .012) ** 2)              # tranche du disque
    lit = .5 + .5 * np.cos(th - math.radians(-120))
    rgb = rgb * (1 - lip[..., None] * .55 * (1 - lit[..., None])) + np.array(rim) * (lip * lit * .8)[..., None]
    lab = np.exp(-((r - .352) / .006) ** 2)              # bord de l'étiquette
    rgb = rgb * (1 - .45 * lab[..., None])
    rgb = rgb * (1 - HOLE[..., None]) + np.array(dark) * HOLE[..., None]
    a = np.dstack([np.clip(rgb, 0, 1), ALPHA])
    im = Image.fromarray((a * 255).astype(np.uint8), 'RGBA').resize((N, N), Image.LANCZOS)
    f = os.path.join(OUT, f'disc-{name}.webp')
    im.save(f, quality=84, alpha_quality=90, method=6)
    print(name, os.path.getsize(f) // 1024, 'Ko')

# --- Classique : cire noire, deux éventails de lumière nets
s = sheen([(-52, 1, .86), (38, 1, .34), (-86, 1, .22)], 14) + .06
v = .10 + s * (.62 + .22 * line * GROOVES + .10 * wide) * (.45 + .55 * GROOVES) + .04 * wide * GROOVES
finish(ramp(v, [(0, '#050507'), (.16, '#15151B'), (.36, '#34343F'), (.62, '#74747F'), (.85, '#C9CAD6'), (1, '#FFFFFF')]), 'classique', (.55, .56, .64), (.95, .93, .9))

# --- Or
s = sheen([(-52, .97, .92), (34, .98, .46), (-96, .985, .30), (88, .985, .18)], 9)
v = .27 + s * (.70 + .13 * line * GROOVES + .08 * wide) + .05 * line * GROOVES - .05 * (1 - GROOVES)
finish(ramp(v, [(0, '#5A2C00'), (.2, '#8F4E02'), (.4, '#CE8408'), (.58, '#F3B521'), (.76, '#FFDD6B'), (.9, '#FFF4C4'), (1, '#FFFFFF')]), 'or', (1, .93, .62), (.2, .1, .02))

# --- Platine : argent froid, bleuté d'un côté et lilas de l'autre
s = sheen([(-52, .975, .98), (30, .985, .52), (-100, .985, .32), (84, .985, .24)], 10)
v = .30 + s * (.66 + .13 * line * GROOVES + .08 * wide) + .05 * line * GROOVES - .05 * (1 - GROOVES)
c = ramp(v, [(0, '#33415C'), (.2, '#62728E'), (.4, '#9DACC4'), (.58, '#CBD6E5'), (.76, '#EAF0F8'), (.9, '#F8FBFF'), (1, '#FFFFFF')])
t = (np.sin(2 * th + .6) * .5 + .5)[..., None] * (1 - np.clip(v, 0, 1))[..., None]
finish(c * (1 - t * .34) + np.array([.62, .58, .92]) * t * .34, 'platine', (1, 1, 1), (.13, .16, .26))

# --- Diamant : taille brillant (triangles entre couronnes) + dispersion
im = Image.new('RGB', (W, W), '#BFEBFA'); d = ImageDraw.Draw(im)
K = 16
rings = [(.345, 0), (.50, .5), (.66, 0), (.83, .5), (1.02, 0)]
pt = lambda q, k: (cx + rings[q][0] * R * math.cos(2 * math.pi * (k + rings[q][1]) / K), cy + rings[q][0] * R * math.sin(2 * math.pi * (k + rings[q][1]) / K))
hexa = lambda h: np.array([int(h[j:j + 2], 16) for j in (1, 3, 5)]) / 255
TINT = [hexa(h) for h in ('#E9FBFF', '#B5EEFF', '#D8CCFF', '#C4F2FF', '#FFD0F1', '#A6DEFF')]
tris = []
for q in range(4):
    o = 0 if rings[q][1] == 0 else 1
    for k in range(K):
        tris.append((q, k, 0, (pt(q, k), pt(q, k + 1), pt(q + 1, k + o))))
        tris.append((q, k, 1, (pt(q + 1, k + o - 1), pt(q + 1, k + o), pt(q, k))))
for q, k, up, tr in tris:
    mx, my = sum(p[0] for p in tr) / 3 - cx, sum(p[1] for p in tr) / 3 - cy
    # chaque facette penche vers l'intérieur ou l'extérieur : elle attrape ou perd la lumière
    a = math.atan2(my, mx) + (0 if up else math.pi) + (.5 if q % 2 else -.5)
    lum = .60 + .46 * math.cos(a + math.radians(58)) + rng.uniform(-.07, .07)
    lum = max(0, min(1, lum))
    col = TINT[(q * 2 + up * 3 + k) % 6]
    c = hexa('#3E86C9') * (1 - lum) + col * lum if lum < .8 else col + (1 - col) * (lum - .8) * 5
    d.polygon(tr, fill=tuple(int(255 * min(1, max(0, v_))) for v_ in c))
edge = Image.new('L', (W, W), 0); e = ImageDraw.Draw(edge)
for *_, tr in tris: e.line([*tr, tr[0]], fill=235, width=int(1.1 * S))
c = np.asarray(im, np.float32) / 255
ed = np.asarray(edge.filter(ImageFilter.GaussianBlur(.45 * S)), np.float32)[..., None] / 255
s = sheen([(-52, .985, .62), (34, .99, .3)], 14)
hue = (th * 1.5 + r * 5.2)
rain = np.stack([.5 + .5 * np.cos(hue + p) for p in (0, 2.1, 4.2)], -1)
c = c * (.94 + .06 * line[..., None] * GROOVES[..., None])
c = c + ed * (1 - c) * .8
c = c * (1 - .42 * s[..., None]) + rain * .42 * s[..., None] + s[..., None] * .40
for gx, gy, gs in ((-.46, -.55, .15), (.62, .30, .10), (.10, -.80, .07)):      # éclats
    ex, ey = np.abs(dx - gx) / gs, np.abs(dy - gy) / gs
    c = c + (np.clip(1 - np.sqrt(ex) - np.sqrt(ey), 0, 1) ** .7 + .5 * np.exp(-(ex ** 2 + ey ** 2) * 9))[..., None]
c = np.where((r < .345)[..., None], np.array([.86, .96, 1.0]), c)
finish(c, 'diamant', (1, 1, 1), (.16, .14, .36))
