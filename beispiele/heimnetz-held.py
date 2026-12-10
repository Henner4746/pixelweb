# BEISPIEL aus dem Heimnetz-README (Dezember 2026): zeigt echte Abläufe mit Film/Schwarm.
# Pfade und Daten (docs/bilder, tage.json) sind projektspezifisch; zum Lesen und Abwandeln gedacht.
# Ausführen: aus dem Ordner scripts/ heraus (dort liegt pixel.py) oder PYTHONPATH setzen.
"""Pixel-Held fuer die README: Tausende Pixel fliegen herein und bauen Bilder.

Szenen: Mini-PC 3D -> Dashboard -> App -> Schriftzug HEIMNETZ -> ab in die Tiefe.
Nur Graustufen. Ausgabe: animiertes WebP.
"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

B = sys.argv[1]            # docs/bilder
OUT = sys.argv[2]
W, H, C = 1200, 520, 4     # Leinwand, Zellgroesse
GW, GH = W // C, H // C
FPS = 15
BG = np.array([13, 17, 23], np.float32)
rng = np.random.default_rng(7)


def zellen(img, x0, y0, w, h, lo, gain, levels=6):
    """Bild in Zellraster legen; liefert (gx, gy, hell) fuer helle Zellen."""
    im = img.convert('L').resize((w, h), Image.LANCZOS)
    a = np.asarray(im, np.float32)
    v = np.clip((a - lo) * gain, 0, 255)
    v = np.round(v / 255 * (levels - 1)) / (levels - 1) * 255   # in Stufen
    ys, xs = np.nonzero(v > 20)
    return xs + x0, ys + y0, v[ys, xs]


def szene_bild(pfad, box, lo, gain, hoehe=GH - 6, breite=None, x0=None, linien=()):
    im = Image.open(pfad).convert('RGB')
    d = ImageDraw.Draw(im)
    for a, b in linien:   # duenne Linien sind im Raster zu schwach: nachziehen
        d.line((a, b), fill=(120, 130, 150), width=5)
    if box:
        im = im.crop(box)
    im = ImageEnhance.Contrast(im).enhance(1.25)
    h = hoehe
    w = breite or int(im.width / im.height * h)
    x0 = (GW - w) // 2 if x0 is None else x0
    return zellen(im, x0, (GH - h) // 2, w, h, lo, gain)


def szene_app():
    teile = [szene_bild(f'{B}/app/{n}.png', None, 18, 1.5, hoehe=GH - 8, x0=x)
             for n, x in (('w6', 46), ('e3-klingelt', 125), ('nf4', 204))]
    rahmen = []
    for x in (46, 125, 204):
        w, h = int(540 / 1200 * (GH - 8)), GH - 8
        y = (GH - h) // 2
        r = Image.new('L', (GW, GH), 0)
        ImageDraw.Draw(r).rounded_rectangle((x - 3, y - 3, x + w + 2, y + h + 2), 6, outline=150, width=1)
        ys, xs = np.nonzero(np.asarray(r) > 0)
        rahmen.append((xs, ys, np.full(len(xs), 150.0)))
    teile += rahmen
    return tuple(np.concatenate(t) for t in zip(*teile))


def szene_text():
    big = Image.new('L', (GW * 4, GH * 4), 0)
    d = ImageDraw.Draw(big)
    f1 = ImageFont.truetype('C:/Windows/Fonts/seguibl.ttf', 150)
    f2 = ImageFont.truetype('C:/Windows/Fonts/seguisb.ttf', 44)
    t1 = 'HEIMNETZ'
    t2 = 'überwacht sich  ·  repariert sich  ·  ruft an'
    b1, b2 = d.textbbox((0, 0), t1, font=f1), d.textbbox((0, 0), t2, font=f2)
    y1 = (big.height - 150 - 120) // 2
    d.text(((big.width - (b1[2] - b1[0])) // 2 - b1[0], y1 - b1[1]), t1, 255, font=f1)
    d.text(((big.width - (b2[2] - b2[0])) // 2 - b2[0], y1 + (b1[3] - b1[1]) + 50 - b2[1]),
           t2, 150, font=f2)
    # feine Linie unter dem Schriftzug
    yl = y1 + (b1[3] - b1[1]) + 28
    d.rectangle((big.width // 2 - 260, yl, big.width // 2 + 260, yl + 3), 90)
    a = np.asarray(big.resize((GW, GH), Image.BOX), np.float32)
    v = np.clip(a * 1.6, 0, 255)
    ys, xs = np.nonzero(v > 40)
    return xs, ys, v[ys, xs]


szenen = [
    szene_bild(f'{B}/web/minipc.png', (285, 360, 975, 772), 34, 1.45),
    szene_bild(f'{B}/web/netzlebt.png', (300, 195, 1395, 825), 24, 3.2,
               linien=[((760, 245), (868, 420)), ((993, 229), (948, 470)), ((1201, 323), (985, 500)), ((895, 680), (870, 420))]),
    szene_app(),
    szene_text(),
]
N = max(len(s[0]) for s in szenen)
print('Pixel je Szene:', [len(s[0]) for s in szenen], 'Pool', N)


def ziele(s):
    """Auf N auffuellen und von links nach rechts ordnen (mit Rauschen)."""
    x, y, v = s
    k = len(x)
    idx = np.concatenate([np.arange(k), rng.integers(0, k, N - k)])
    x, y, v = x[idx].astype(np.float32), y[idx].astype(np.float32), v[idx]
    key = x + y * 0.35 + rng.normal(0, 6, N)
    o = np.argsort(key)
    return np.stack([x[o] * C + C / 2, y[o] * C + C / 2], 1), v[o]


Z = [ziele(s) for s in szenen]
cx, cy = W / 2, H / 2
SEED = rng.random(N).astype(np.float32)          # je Pixel fester Zufall
ARC = rng.normal(0, 1, (N, 2)).astype(np.float32)


def ease(t):
    return np.where(t < .5, 4 * t ** 3, 1 - (-2 * t + 2) ** 3 / 2)


def ease_out(t):
    return 1 - (1 - t) ** 4


def zeichne(buf, pos, size, hell):
    """Quadrate in den Graupuffer; hellere gewinnen."""
    o = np.argsort(hell)
    pos, size, hell = pos[o], size[o], hell[o]
    for s in np.unique(size):
        m = size == s
        if not m.any():
            continue
        x0 = np.round(pos[m, 0] - s / 2).astype(int)
        y0 = np.round(pos[m, 1] - s / 2).astype(int)
        h = hell[m]
        for dy in range(s):
            for dx in range(s):
                xx, yy = x0 + dx, y0 + dy
                ok = (xx >= 0) & (xx < W) & (yy >= 0) & (yy < H)
                buf[yy[ok], xx[ok]] = np.maximum(buf[yy[ok], xx[ok]], h[ok])


def groesse(scale):
    return np.clip(np.round((C - 1) * scale), 1, 18).astype(int)


bilder = []
spur = np.zeros((H, W), np.float32)


def bild(pos, scale, hell, nach=0.55):
    global spur
    cur = np.zeros((H, W), np.float32)
    zeichne(cur, pos, groesse(scale), hell)
    spur = np.maximum(cur, spur * nach)
    q = np.round(spur / 17) * 17
    rgb = BG + q[..., None] * (255 - BG) / 255
    bilder.append(Image.fromarray(rgb.astype(np.uint8)))


def einflug(p, v, n):
    """Aus Richtung Betrachter (gross, ausserhalb) ins Bild."""
    delay = (np.hypot(p[:, 0] - cx, p[:, 1] - cy) / W) * 0.5 + SEED * 0.25
    for f in range(n):
        t = np.clip((f / (n - 1) * 1.6 - delay) / 0.85, 0, 1)
        e = ease_out(t)
        z = 1 + (1 - e) * (5 + SEED * 7)
        pos = np.stack([cx + (p[:, 0] - cx) * z + ARC[:, 0] * 60 * (1 - e),
                        cy + (p[:, 1] - cy) * z + ARC[:, 1] * 60 * (1 - e)], 1)
        bild(pos, z, v * np.clip(t * 3, 0, 1), nach=0.62)


def halten(p, v, n):
    mitten.append(len(bilder) + n // 2)
    for f in range(n):
        funkeln = 1 + (rng.random(N) < 0.004) * 0.5
        bild(p, np.ones(N), np.clip(v * funkeln, 0, 255), nach=0.3)


def wechsel(p0, v0, p1, v1, n):
    """Pixel fliegen auf Boegen zur naechsten Szene, kommen dabei nach vorn."""
    delay = (p0[:, 0] / W) * 0.45 + SEED * 0.1
    for f in range(n):
        t = np.clip((f / (n - 1) - delay) / 0.5, 0, 1)
        e = ease(t)
        bogen = np.sin(np.pi * t)[:, None]
        pos = p0 + (p1 - p0) * e[:, None] + ARC * 28 * bogen
        z = 1 + bogen[:, 0] * (0.5 + SEED * 1.0)
        hell = np.clip((v0 + (v1 - v0) * e) * (1 - bogen[:, 0] * 0.25), 0, 255)
        bild(pos, z, hell, nach=0.6)


def abflug(p, v, n):
    """In die Tiefe zum Fluchtpunkt."""
    delay = SEED * 0.35
    for f in range(n):
        t = np.clip((f / (n - 1) - delay) / 0.65, 0, 1)
        e = t ** 2.2
        z = 1 - e * 0.97
        pos = np.stack([cx + (p[:, 0] - cx) * z, cy + (p[:, 1] - cy) * z], 1)
        bild(pos, z, v * (1 - e), nach=0.7)
    for _ in range(int(FPS * 0.4)):
        bild(p, np.ones(N), v * 0, nach=0.5)


s = lambda sek: int(sek * FPS)
mitten = []
einflug(*Z[0], s(2.6))
halten(*Z[0], s(1.4))
for a, b in zip(Z, Z[1:]):
    wechsel(*a, *b, s(2.0))
    halten(*b, s(1.4 if b is not Z[-1] else 3.0))
abflug(*Z[-1], s(1.6))

print('Bilder:', len(bilder))
bilder[0].save(OUT, save_all=True, append_images=bilder[1:], duration=int(1000 / FPS),
               loop=0, lossless=True, method=4)
# Standbild fuer die Kontrolle
for i in mitten + [s(1.6), mitten[1] - s(1.6)]:
    bilder[min(i, len(bilder) - 1)].save(OUT.replace('.webp', f'-{i}.png'))
