#!/usr/bin/env python3
"""Titre « Pompelup » : lettrage rétro années 70 dessiné à la main (aucune police).

Chaque lettre est une suite de traits à épaisseur variable (x, y, rayon) : gros croissants,
pieds qui s'enroulent, paraphe sous le mot. Le « o » est un vinyle.
Écrit : logo.js (titre en SVG par couches, animable lettre par lettre), assets/logo.svg, icons/icon*.svg.

Usage : pip install shapely && python3 scripts/make-logo.py
"""
import math, os
import numpy as np
from shapely import affinity
from shapely.geometry import MultiPolygon, Point, Polygon
from shapely.ops import unary_union

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
INK, DEEP, CREAM = '#2A1B4D', '#1B1033', '#FFF3D9'
COL = {'P': '#C81E4E', 'm': '#DB2C3A', 'p': '#E8452B', 'e': '#EE5E22', 'l': '#F2781C', 'u': '#F39018', 'q': '#EFA31A'}
SLANT, CREAM_W, INK_W, GAP = .17, 52, 26, 30   # pente ; contour crème, contour encre, séparation entre lettres


# ---------- traits ----------
def swash(pts, n=26):
    """Courbe lisse (Catmull-Rom) passant par les points (x, y, rayon), bouts ronds."""
    P, S = [pts[0]] + list(pts) + [pts[-1]], []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            S.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(3)))
    S.append(tuple(pts[-1]))
    return unary_union([unary_union([Point(a[:2]).buffer(max(1, a[2]), 24), Point(b[:2]).buffer(max(1, b[2]), 24)]).convex_hull for a, b in zip(S, S[1:])])


def soft(g, r=16): return g.buffer(r, 24).buffer(-r, 24)          # creux adoucis aux jonctions
def shear(g, x): return affinity.translate(affinity.affine_transform(g, [1, SLANT, 0, 1, 0, 0]), x, 0)
def ell(cx, cy, rx, ry): return affinity.scale(Point(cx, cy).buffer(1, 48), rx, ry)
def parts(g): return list(g.geoms) if isinstance(g, MultiPolygon) else [g]
def solid(g): return unary_union([Polygon(q.exterior) for q in parts(g)])   # sans trous


# ---------- lettres (ligne de base 0, hauteur d'x 480) ----------
def P():
    curl = swash([(212, 512, 46), (150, 452, 78), (52, 476, 100), (4, 588, 108), (70, 702, 98), (200, 748, 76), (338, 716, 60)])
    bowl = swash([(330, 712, 60), (470, 742, 74), (612, 700, 98), (668, 566, 112), (598, 424, 98), (470, 358, 66), (362, 352, 48)])
    stem = swash([(338, 712, 62), (342, 560, 90), (334, 330, 98), (306, 130, 94), (222, 0, 84), (104, -46, 88), (2, 14, 88), (-18, 96, 54)])
    return soft(unary_union([curl, bowl, stem]))


def m():
    a = swash([(60, 456, 74), (62, 250, 80), (54, 62, 80)])
    b = swash([(70, 318, 30), (166, 446, 44), (276, 440, 74), (296, 262, 82), (290, 62, 80)])
    c = swash([(306, 318, 30), (402, 446, 44), (514, 440, 76), (536, 280, 86), (532, 130, 88), (604, 14, 72), (706, 40, 58), (738, 132, 42)])
    return soft(unary_union([a, b, c]), 10)


def p(last=False):
    tail = [(66, 452, 78), (70, 250, 88), (62, 0, 88), (30, -170, 84)]
    tail += [(-70, -262, 72), (-250, -284, 58), (-450, -250, 44), (-640, -214, 28), (-790, -222, 10)] if last else [(-62, -250, 78), (-168, -226, 74), (-196, -146, 46)]
    bowl = swash([(92, 340, 38), (180, 452, 54), (296, 440, 86), (356, 300, 106), (318, 130, 98), (212, 26, 64), (106, 60, 42)])
    return soft(unary_union([swash(tail), bowl]))


def e(): return soft(swash([(118, 214, 36), (222, 250, 44), (300, 336, 52), (276, 436, 56), (176, 466, 74), (76, 372, 98), (54, 220, 106), (112, 66, 96), (226, 18, 72), (322, 70, 54), (356, 146, 36)]))
def l(): return soft(swash([(10, 600, 40), (22, 676, 52), (92, 716, 70), (142, 640, 92), (118, 470, 94), (94, 270, 94), (104, 92, 88), (188, 14, 68), (270, 60, 50), (292, 134, 34)]))


def u():
    a = swash([(66, 452, 80), (64, 260, 90), (88, 92, 90), (188, 18, 66), (286, 84, 42), (330, 190, 38)])
    b = swash([(366, 452, 80), (362, 260, 90), (372, 112, 88), (446, 16, 68), (530, 62, 50), (552, 134, 34)])
    return soft(unary_union([a, b]))


DISC = (990, 238, 262)   # centre et rayon du vinyle
LETTERS = [('P', shear(P(), 0)), ('o', ell(DISC[0], DISC[1], DISC[2], DISC[2])), ('m', shear(m(), 1262)), ('p', shear(p(), 2062)), ('e', shear(e(), 2566)), ('l', shear(l(), 2986)), ('u', shear(u(), 3306)), ('q', shear(p(True), 3926))]


# ---------- décor ----------
def star(cx, cy, r, k=.3):   # étincelle à 4 branches, flancs creusés
    pts = []
    for q in range(4):
        a = q * math.pi / 2
        x0, y0, x1, y1 = math.cos(a) * r, math.sin(a) * r * 1.12, math.cos(a + math.pi / 2) * r, math.sin(a + math.pi / 2) * r * 1.12
        pts += [(cx + (1 - t) ** 2 * x0 + t * (1 - t) * (x0 + x1) * k + t * t * x1, cy + (1 - t) ** 2 * y0 + t * (1 - t) * (y0 + y1) * k + t * t * y1) for t in [i / 14 for i in range(14)]]
    return Polygon(pts)


def flower(cx, cy, r, rot): return [affinity.rotate(ell(cx, cy + r * .62, r * .36, r * .44), rot + k * 72, origin=(cx, cy)) for k in range(5)]


# ---------- SVG ----------
def fit(p, t0, t1, tol):
    """Ajuste une suite de courbes de Bézier cubiques sur les points p (méthode de Schneider), tangentes t0 et t1 imposées."""
    n = len(p)
    d = np.r_[0, np.cumsum(np.hypot(*(p[1:] - p[:-1]).T))]
    if n == 2: return [(p[0], p[0] + t0 * d[-1] / 3, p[1] + t1 * d[-1] / 3, p[1])]
    u = d / d[-1]
    for _ in range(5):
        b = [(1 - u) ** 3, 3 * u * (1 - u) ** 2, 3 * u * u * (1 - u), u ** 3]
        a0, a1, r = np.outer(b[1], t0), np.outer(b[2], t1), p - np.outer(b[0] + b[1], p[0]) - np.outer(b[2] + b[3], p[-1])
        c00, c01, c11, x0, x1 = (a0 * a0).sum(), (a0 * a1).sum(), (a1 * a1).sum(), (a0 * r).sum(), (a1 * r).sum()
        det = c00 * c11 - c01 * c01
        k0, k1 = ((x0 * c11 - x1 * c01) / det, (c00 * x1 - c01 * x0) / det) if abs(det) > 1e-9 else (0, 0)
        if min(k0, k1) < d[-1] * .02: k0 = k1 = d[-1] / 3
        q = (p[0], p[0] + t0 * k0, p[-1] + t1 * k1, p[-1])
        z = sum(np.outer(w, v) for w, v in zip(b, q)) - p
        e = (z * z).sum(1); m = int(e.argmax())
        if e[m] < tol * tol: return [q]
        v1 = 3 * (np.outer((1 - u) ** 2, q[1] - q[0]) + np.outer(2 * u * (1 - u), q[2] - q[1]) + np.outer(u * u, q[3] - q[2]))
        v2 = 6 * (np.outer(1 - u, q[2] - 2 * q[1] + q[0]) + np.outer(u, q[3] - 2 * q[2] + q[1]))
        f = (v1 * v1).sum(1) + (z * v2).sum(1)
        u = np.clip(u - np.where(np.abs(f) > 1e-9, (z * v1).sum(1) / np.where(f == 0, 1, f), 0), 0, 1); u[0], u[-1] = 0, 1
        if (np.diff(u) <= 0).any(): break
    m = min(max(m, 1), n - 2)
    a, b = max(0, m - 3), min(n - 1, m + 3)
    t = p[a] - p[b]; t = t / (np.hypot(*t) or 1)
    return fit(p[:m + 1], t0, t, tol) + fit(p[m:], -t, t1, tol)


def path(g, tol=1.2):
    """Contours en vraies courbes : lisses à toutes les tailles, les angles francs restent francs."""
    num = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.').replace('-0.', '-.').replace('0.', '.', 1) if abs(v) < 1 and round(v, 1) else f'{v:.1f}'.rstrip('0').rstrip('.')
    out = ''
    for q in parts(g):
        for ring in [q.exterior, *q.interiors]:
            # points réguliers tous les 5 environ, puis angles francs repérés sur 10 de part et d'autre
            n = max(24, round(ring.length / 5)); p = np.array([ring.interpolate(k / n, normalized=True).coords[0] for k in range(n)]) * (1, -1)
            hard = np.array(ring.simplify(.4).coords[:-1]) * (1, -1); near = lambda k, h: np.roll(p, -h, 0)[k]
            w = p - np.roll(p, 2, 0); v = np.roll(p, -2, 0) - p
            turn = np.abs((np.degrees(np.arctan2(v[:, 1], v[:, 0]) - np.arctan2(w[:, 1], w[:, 0])) + 180) % 360 - 180)
            cut = [k for k in range(n) if turn[k] > 48 and turn[k] == max(turn[(k + h) % n] for h in range(-3, 4))]
            for k in cut: p[k] = hard[np.hypot(*(hard - p[k]).T).argmin()]   # la pointe exacte, pas le point d'à côté
            free = not cut; cut = cut or [0]
            curves = []
            for a, b in zip(cut, cut[1:] + [cut[0] + n]):
                s = np.array([p[k % n] for k in range(a, b + 1)])
                if free: t = p[2 % n] - p[-2]; t0, t1 = t, -t
                else: t0, t1 = s[min(2, len(s) - 1)] - s[0], s[-min(3, len(s))] - s[-1]
                curves += fit(s, t0 / (np.hypot(*t0) or 1), t1 / (np.hypot(*t1) or 1), tol * .6)
            x, y = np.round(curves[0][0], 1); out += f'M{num(x)} {num(y)}c'; first = True
            for _, b, c, d in curves:
                for vx, vy in (b, c, d):
                    dx, dy = round(vx - x, 1), round(vy - y, 1)
                    for v in (num(dx), num(dy)): out += ('' if first or v[0] == '-' else ' ') + v; first = False
                x, y = round(x + round(d[0] - x, 1), 1), round(y + round(d[1] - y, 1), 1)
            out += 'z'
    return out


def vinyl(cx, cy, r, extra=0):
    rings = ''.join(f'<circle cx="{cx}" cy="{cy}" r="{round(r * k)}"/>' for k in (.9, .82, .73, .65, .56))
    lab, a, b = round(r * .45), round(r * .57), round(r * .82)
    return (f'<circle cx="{cx}" cy="{cy}" r="{r + extra}" fill="{CREAM}"/><g class="lg-disc"><circle cx="{cx}" cy="{cy}" r="{r}" fill="{INK}"/>'
            f'<g fill="none" stroke="#7C5FC9" stroke-opacity=".5" stroke-width="{r * .027:.0f}">{rings}</g>'
            f'<path d="M{cx} {cy}l{-a}{-b}a{r} {r} 0 0 1 {round(r * .42)}{-round(r * .17)}zM{cx} {cy}l{a} {b}a{r} {r} 0 0 1 {-round(r * .42)} {round(r * .17)}z" fill="#fff" fill-opacity=".2"/>'
            f'<circle cx="{cx}" cy="{cy}" r="{lab}" fill="#FFC21A" stroke="#F2781C" stroke-width="{round(r * .08)}"/><circle cx="{cx + round(lab * .55)}" cy="{cy}" r="{round(r * .05)}" fill="#C81E4E"/><circle cx="{cx}" cy="{cy}" r="{round(r * .1)}" fill="{CREAM}"/></g>')


def layers(letters):
    """Quatre couches (ombre, encre, crème, lettres) : chaque lettre a la même classe dans chacune, donc bouge d'un bloc."""
    cream = {k: solid(g.buffer(CREAM_W, 24)) for k, g in letters}
    full = unary_union(list(cream.values()))
    for q in parts(solid(full).difference(full)):   # petits vides entre deux lettres : crème, rattachés à la plus proche
        if not q.is_empty:
            k = min(cream, key=lambda n: cream[n].centroid.distance(q.centroid)); cream[k] = cream[k].union(q.buffer(6))
    ink = {k: v.buffer(INK_W, 24) for k, v in cream.items()}
    tag = lambda k, d, fill: f'<path class="lt-{k}" d="{d}" fill="{fill}"/>'
    s = f'<g class="lg-sh">{"".join(tag(k, path(affinity.translate(ink[k], 0, -36), 3), DEEP) for k, _ in letters)}</g>'
    s += f'<g class="lg-pl">{"".join(tag(k, path(ink[k], 3), INK) for k, _ in letters)}</g>'
    s += f'<g class="lg-cr">{"".join(tag(k, path(cream[k], 2.4), CREAM) for k, _ in letters)}</g><g class="lg-in">'
    for k, g in letters:
        if k == 'o': s += f'<g class="lt-o">{vinyl(DISC[0], -DISC[1], DISC[2], GAP)}</g>'
        else: s += f'<g class="lt-{k}"><path d="{path(solid(g.buffer(GAP, 24)), 2.4)}" fill="{CREAM}"/><path d="{path(g)}" fill="{COL[k]}" fill-rule="evenodd"/></g>'
    return s + '</g>', unary_union(list(ink.values())).bounds


body, B = layers(LETTERS)
FX, FY, FR = 4430, -206, 210
petals = flower(FX, FY, FR, 12)
deco = (f'<g class="lg-deco"><path class="lg-star s1" d="{path(star(-60, 900, 150))}" fill="#FF5A3C"/><path class="lg-star s2" d="{path(star(3990, 860, 170))}" fill="#FFD23F"/>'
        f'<path class="lg-star s3" d="{path(star(1530, 780, 96))}" fill="#FF8FB8"/><g class="lg-flower"><path d="{path(unary_union([q.buffer(30) for q in petals]), 2)}" fill="{CREAM}"/>'
        + ''.join(f'<path d="{path(q)}" fill="#B3174A"/>' for q in petals) + f'<circle cx="{FX}" cy="{-FY}" r="56" fill="#FFC21A"/></g></g>')
VB = (round(B[0] - 90), -1090, round(FX + FR * 1.12 + 40 - B[0] + 90), round(1090 - B[1] + 60))
INNER = body + deco
svg = lambda inner, vb, attrs='': f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{" ".join(map(str, vb))}"{attrs}>{inner}</svg>'


def icon(size=1024, bg=True, scale=.8):
    """Icône : le « P » du titre posé sur son vinyle, rayons rétro derrière."""
    mark, b = layers([LETTERS[0]])
    c, rays = size / 2, ''
    for k in range(16):
        a0, a1 = math.radians(k * 22.5), math.radians(k * 22.5 + 11.25)
        rays += f'M{c:.0f} {c:.0f}L{c + math.cos(a0) * size:.0f} {c + math.sin(a0) * size:.0f}L{c + math.cos(a1) * size:.0f} {c + math.sin(a1) * size:.0f}Z'
    back = (f'<defs><radialGradient id="g" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#9B7BFF"/><stop offset=".55" stop-color="#6A46F0"/><stop offset="1" stop-color="#4527B0"/></radialGradient></defs>'
            f'<rect width="{size}" height="{size}" fill="url(#g)"/><path d="{rays}" fill="#fff" fill-opacity=".09"/>') if bg else ''
    r = round(size * .40 * scale / .8); k = size * .70 * scale / .8 / (b[3] - b[1])
    x, y = c - (b[0] + b[2]) / 2 * k, c + (b[1] + b[3]) / 2 * k
    dx, dy = round(c + r * .12), round(c + r * .04)
    disc = f'<circle cx="{dx}" cy="{dy + round(r * .06)}" r="{r + 10}" fill="{DEEP}" fill-opacity=".45"/>{vinyl(dx, dy, r)}'
    sp = f'<path d="{path(affinity.scale(star(0, 0, size * .075 * scale / .8), 1, 1))}" fill="#FFD23F" transform="translate({c + r * .82:.0f} {c - r * .86:.0f})"/>'
    return svg(back + disc + f'<g transform="translate({x:.1f} {y:.1f}) scale({k:.4f})">{mark}</g>' + sp, (0, 0, size, size))


if __name__ == '__main__':
    write = lambda f, t: open(os.path.join(ROOT, f), 'w').write(t)
    write('assets/logo.svg', svg(INNER, VB))
    write('icons/icon.svg', icon())
    write('icons/icon-mark.svg', icon(bg=False, scale=.62))
    write('logo.js', f"""/* Pompelup — titre en lettrage rétro (généré par scripts/make-logo.py, ne pas éditer) */
(() => {{
  const SVG = '{svg(INNER, VB, ' class="plogo" role="img" aria-label="Pompelup"')}';
  // Même dessin en image (canvas : image à partager)
  window.PompeLogo = {{ html: SVG, ratio: {VB[2] / VB[3]:.4f}, url: () => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(SVG) }};
  window.PompeLogo.fill = () => document.querySelectorAll('[data-logo]:empty').forEach(el => {{ el.innerHTML = SVG; }});
  window.PompeLogo.fill();
}})();
""")
    print(f'logo.svg {len(svg(INNER, VB)) // 1024} Ko, cadre {VB}')
