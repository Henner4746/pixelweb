"""Pixel-Schwarm als animierte WebP (fuer GitHub-READMEs: dort laeuft kein JS).

Teilchen fliegen aus der Tiefe ein, formen Text/Bild, morphen, fliegen ab.
Schnellstart:  python pixel.py "HEIMNETZ" "repariert sich" -o held.webp
Als Modul:     from pixel import Film, Schwarm   (siehe references/pixel-schwarm.md)
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BG = np.array([13, 17, 23], np.float32)   # GitHub dark (#0d1117); hell: Film(bg=(255,255,255))


def _font(*namen):
    orte = ['C:/Windows/Fonts', '/System/Library/Fonts', '/Library/Fonts',
            '/usr/share/fonts/truetype/dejavu', os.path.expanduser('~/Library/Fonts')]
    for n in namen:
        for o in orte:
            if os.path.exists(f'{o}/{n}'):
                return f'{o}/{n}'
    return namen[-1]


SCHWER = _font('seguibl.ttf', 'SF-Pro-Display-Black.otf', 'DejaVuSans-Bold.ttf')
HALB = _font('consolab.ttf', 'Menlo.ttc', 'DejaVuSansMono-Bold.ttf')


class Film:
    def __init__(self, w=1200, h=240, c=4, fps=15, seed=3, bg=None, form='quadrat'):
        self.W, self.H, self.C, self.FPS = w, h, c, fps
        self.form = form   # 'quadrat' oder 'punkt' (runde Teilchen, wirkt weicher, galaxie-artig)
        self.bg = BG if bg is None else np.array(bg, np.float32)
        self.GW, self.GH = w // c, h // c
        self.rng = np.random.default_rng(seed)
        self.spur = np.zeros((h, w), np.float32)
        self.bilder = []

    def s(self, sek):
        return max(1, int(sek * self.FPS))

    # ---------- Ziele bauen ----------
    def text(self, t, groesse, gx=None, gy=0, font=SCHWER, hell=255, max_b=None):
        """Text als Zellen. groesse = Hoehe in Zellen (ungefaehr)."""
        k = 4
        f = ImageFont.truetype(font, int(groesse * k * 1.3))
        bb = ImageDraw.Draw(Image.new('L', (1, 1))).textbbox((0, 0), t, font=f)
        tw, th = bb[2] - bb[0], bb[3] - bb[1]
        im = Image.new('L', (tw + 8, th + 8), 0)
        ImageDraw.Draw(im).text((4 - bb[0], 4 - bb[1]), t, 255, font=f)
        im = im.resize((max(1, im.width // k), max(1, im.height // k)), Image.BOX)
        a = np.asarray(im, np.float32)
        ys, xs = np.nonzero(a > (90 if font == SCHWER else 110))
        gx = (self.GW - im.width) // 2 if gx is None else gx
        return xs + gx, ys + gy, np.full(len(xs), float(hell))

    def bild(self, pfad, box, gx, gy, h, lo, gain, stufen=6, w=None):
        im = Image.open(pfad).convert('L')
        if box:
            im = im.crop(box)
        w = w or int(im.width / im.height * h)
        a = np.asarray(im.resize((w, h), Image.LANCZOS), np.float32)
        v = np.clip((a - lo) * gain, 0, 255)
        v = np.round(v / 255 * (stufen - 1)) / (stufen - 1) * 255
        ys, xs = np.nonzero(v > 20)
        return xs + gx, ys + gy, v[ys, xs]

    def rechteck(self, x0, y0, x1, y1, hell=150, voll=False):
        r = Image.new('L', (self.GW, self.GH), 0)
        d = ImageDraw.Draw(r)
        if voll:
            d.rectangle((x0, y0, x1, y1), fill=int(hell))
        else:
            d.rectangle((x0, y0, x1, y1), outline=int(hell))
        ys, xs = np.nonzero(np.asarray(r) > 0)
        return xs, ys, np.asarray(r, np.float32)[ys, xs]

    def linie(self, a, b, hell=90):
        r = Image.new('L', (self.GW, self.GH), 0)
        ImageDraw.Draw(r).line((a, b), fill=int(hell))
        ys, xs = np.nonzero(np.asarray(r) > 0)
        return xs, ys, np.full(len(xs), float(hell))

    @staticmethod
    def zusammen(*teile):
        return tuple(np.concatenate(t) for t in zip(*teile))

    def ziele(self, zellen, n, ordnung='x'):
        x, y, v = zellen
        k = len(x)
        idx = np.concatenate([np.arange(k), self.rng.integers(0, k, max(0, n - k))])[:n]
        x, y, v = x[idx].astype(np.float32), y[idx].astype(np.float32), v[idx].astype(np.float32)
        key = (x if ordnung == 'x' else y) + self.rng.normal(0, 4, n)
        o = np.argsort(key)
        C = self.C
        return np.stack([x[o] * C + C / 2, y[o] * C + C / 2], 1), v[o]

    # ---------- Zeichnen ----------
    def frame(self, pos, scale, hell, nach=0.55, extra=None):
        W, H = self.W, self.H
        cur = np.zeros((H, W), np.float32)
        size = np.clip(np.round((self.C - 1) * np.broadcast_to(scale, hell.shape)), 1, 16).astype(int)
        o = np.argsort(hell)
        pos, size, hell = pos[o], size[o], hell[o]
        for s in np.unique(size):
            m = size == s
            x0 = np.round(pos[m, 0] - s / 2).astype(int)
            y0 = np.round(pos[m, 1] - s / 2).astype(int)
            h = hell[m]
            r2 = (s / 2) ** 2
            for dy in range(s):
                for dx in range(s):
                    if self.form == 'punkt' and (dx + 0.5 - s / 2) ** 2 + (dy + 0.5 - s / 2) ** 2 > r2 * 0.8:
                        continue
                    xx, yy = x0 + dx, y0 + dy
                    ok = (xx >= 0) & (xx < W) & (yy >= 0) & (yy < H)
                    cur[yy[ok], xx[ok]] = np.maximum(cur[yy[ok], xx[ok]], h[ok])
        if extra is not None:
            extra(cur)
        self.spur = np.maximum(cur, self.spur * nach)
        q = np.round(self.spur / 17) * 17
        fg = 255 - self.bg if self.bg.mean() < 128 else -self.bg   # hell auf dunkel / dunkel auf hell
        rgb = self.bg + q[..., None] * fg / 255
        self.bilder.append(Image.fromarray(rgb.astype(np.uint8)))

    def speichern(self, pfad, vorschau=()):
        self.bilder[0].save(pfad, save_all=True, append_images=self.bilder[1:],
                            duration=int(1000 / self.FPS), loop=0, lossless=True, method=4)
        for i in vorschau:
            self.bilder[min(i, len(self.bilder) - 1)].save(pfad.replace('.webp', f'-{i}.png'))
        return len(self.bilder)


def ease(t):
    return np.where(t < .5, 4 * t ** 3, 1 - (-2 * t + 2) ** 3 / 2)


def ease_out(t):
    return 1 - (1 - t) ** 4


class Schwarm:
    """N Teilchen, die zwischen Zielen wandern."""

    def __init__(self, film, n):
        self.f, self.n = film, n
        r = film.rng
        self.seed = r.random(n).astype(np.float32)
        self.arc = r.normal(0, 1, (n, 2)).astype(np.float32)
        self.p = None
        self.v = None

    def setze(self, p, v):
        self.p, self.v = p, v

    def einflug(self, p, v, sek, von='vorn', streu=0.5):
        f, n = self.f, self.f.s(sek)
        cx, cy = f.W / 2, f.H / 2
        d = np.hypot(p[:, 0] - cx, p[:, 1] - cy) / f.W
        delay = d * streu + self.seed * 0.25
        for i in range(n):
            t = np.clip((i / max(1, n - 1) * 1.6 - delay) / 0.85, 0, 1)
            e = ease_out(t)
            if von == 'vorn':
                z = 1 + (1 - e) * (4 + self.seed * 6)
                pos = np.stack([cx + (p[:, 0] - cx) * z + self.arc[:, 0] * 50 * (1 - e),
                                cy + (p[:, 1] - cy) * z + self.arc[:, 1] * 50 * (1 - e)], 1)
                sc = z
            elif von == 'unten':   # steigt auf, pendelt aus
                start = f.H + 20 + self.seed * f.H
                pos = np.stack([p[:, 0] + np.sin(e * 6 + self.seed * 10) * 14 * (1 - e), start + (p[:, 1] - start) * e], 1)
                sc = np.ones(len(p))
            elif von == 'wirbel':   # spiralt aus grossem Radius herein
                r1 = np.hypot(p[:, 0] - cx, p[:, 1] - cy)
                w1 = np.arctan2(p[:, 1] - cy, p[:, 0] - cx)
                R0 = max(f.W, f.H) * (0.55 + self.seed * 0.6)
                r = R0 + (r1 - R0) * e
                w = w1 + (1 - e) * (2.5 + self.seed * 3)
                pos = np.stack([cx + np.cos(w) * r, cy + np.sin(w) * r], 1)
                sc = 1 + (1 - e) * 1.2
            elif von == 'explosion':   # schiesst aus der Mitte, federt nach
                e2 = 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
                pos = np.stack([cx + (p[:, 0] - cx) * e2, cy + (p[:, 1] - cy) * e2], 1)
                sc = 1 + (1 - t) * 0.6
            elif von == 'staub':   # erscheint flackernd an Ort und Stelle
                pos = p.copy()
                sc = np.ones(len(p))
                t = np.where(f.rng.random(len(p)) < 0.25 + t * 0.7, t, 0) * (t > 0)
            elif von == 'strom':   # treibt durch ein Wirbelfeld ans Ziel
                st = self.arc * np.array([f.W, f.H]) * 0.35 + np.array([cx, cy])
                ph = i / max(1, n - 1) * 6
                fx = np.sin(p[:, 1] * 0.02 + ph) + np.cos(p[:, 0] * 0.013 - ph * 0.7)
                fy = np.cos(p[:, 0] * 0.02 + ph) - np.sin(p[:, 1] * 0.017 + ph * 0.5)
                A = min(f.W, f.H) * 0.3 * (1 - e)
                pos = np.stack([st[:, 0] + (p[:, 0] - st[:, 0]) * e + fx * A, st[:, 1] + (p[:, 1] - st[:, 1]) * e + fy * A], 1)
                sc = np.ones(len(p))
            elif von == 'oben':   # Regen
                start = -20 - self.seed * f.H * 1.5
                pos = np.stack([p[:, 0], start + (p[:, 1] - start) * e], 1)
                sc = np.ones(len(p))
            else:  # 'seite'
                start = -40 - self.seed * f.W
                pos = np.stack([start + (p[:, 0] - start) * e, p[:, 1] + self.arc[:, 1] * 30 * (1 - e)], 1)
                sc = 1 + (1 - e) * 1.5
            f.frame(pos, sc, v * np.clip(t * 3, 0, 1), nach=0.62)
        self.setze(p, v)

    def halten(self, sek, funkeln=0.004, extra=None):
        f = self.f
        for i in range(f.s(sek)):
            fk = 1 + (f.rng.random(self.n) < funkeln) * 0.5
            f.frame(self.p, 1, np.clip(self.v * fk, 0, 255), nach=0.3,
                    extra=(lambda cur, i=i: extra(cur, i)) if extra else None)

    def wechsel(self, p1, v1, sek, bogen=28, tiefe=1.0):
        f, n = self.f, self.f.s(sek)
        p0, v0 = self.p, self.v
        delay = (p0[:, 0] / f.W) * 0.45 + self.seed * 0.1
        for i in range(n):
            t = np.clip((i / max(1, n - 1) - delay) / 0.5, 0, 1)
            e = ease(t)
            b = np.sin(np.pi * t)[:, None]
            pos = p0 + (p1 - p0) * e[:, None] + self.arc * bogen * b
            z = 1 + b[:, 0] * (0.5 + self.seed) * tiefe
            hell = np.clip((v0 + (v1 - v0) * e) * (1 - b[:, 0] * 0.25), 0, 255)
            f.frame(pos, z, hell, nach=0.6)
        self.setze(p1, v1)

    def abflug(self, sek):
        f, n = self.f, self.f.s(sek)
        cx, cy = f.W / 2, f.H / 2
        p, v = self.p, self.v
        delay = self.seed * 0.35
        for i in range(n):
            t = np.clip((i / max(1, n - 1) - delay) / 0.65, 0, 1)
            e = t ** 2.2
            z = 1 - e * 0.97
            pos = np.stack([cx + (p[:, 0] - cx) * z, cy + (p[:, 1] - cy) * z], 1)
            f.frame(pos, z, v * (1 - e), nach=0.7)
        for _ in range(f.s(0.4)):
            f.frame(p, 1, v * 0, nach=0.5)

    def glitch(self, sek):
        """Bild zuckt: Zeilen verrutschen, Helligkeit flackert."""
        f = self.f
        for i in range(f.s(sek)):
            zeile = (self.p[:, 1] // (f.C * 3)).astype(int)
            versatz = f.rng.normal(0, 14, zeile.max() + 1) * (f.rng.random(zeile.max() + 1) < 0.35)
            pos = self.p + np.stack([versatz[zeile], np.zeros(self.n)], 1)
            fl = 0.55 + 0.45 * (f.rng.random() > 0.3)
            f.frame(pos, 1, self.v * fl, nach=0.2)

    def fallen(self, sek):
        """Schwerkraft: alles bricht nach unten weg und bleibt als Haufen liegen."""
        f, n = self.f, self.f.s(sek)
        p, v = self.p, self.v
        boden = f.H - f.C * (1 + (self.seed * 4).astype(int))
        delay = (1 - p[:, 1] / f.H) * 0.15 + self.seed * 0.2
        vx = self.arc[:, 0] * 30
        for i in range(n):
            t = np.clip(i / max(1, n - 1) - delay, 0, 1)
            y = np.minimum(p[:, 1] + 900 * t ** 2, boden)
            x = p[:, 0] + vx * t
            f.frame(np.stack([x, y], 1), 1, v * (1 - 0.6 * t), nach=0.5)
        self.setze(np.stack([p[:, 0] + vx, boden.astype(np.float32)], 1), v * 0.4)


if __name__ == '__main__':
    import argparse
    a = argparse.ArgumentParser(description='Text-Szenen als Pixel-Schwarm-WebP')
    a.add_argument('szenen', nargs='+', help='je Szene ein Text; "A|b" = A gross, b klein darunter')
    a.add_argument('-o', '--out', default='schwarm.webp')
    a.add_argument('--breite', type=int, default=1200)
    a.add_argument('--hoehe', type=int, default=240)
    a.add_argument('--zelle', type=int, default=4)
    a.add_argument('--hell', action='store_true', help='heller Hintergrund (fuer Light-Mode-<picture>)')
    a.add_argument('--n', type=int, default=0, help='Teilchenzahl (0 = automatisch)')
    o = a.parse_args()
    f = Film(o.breite, o.hoehe, o.zelle, bg=(255, 255, 255) if o.hell else None)

    def szene(t):
        gross, _, klein = t.partition('|')
        g = min(f.GH // (2.2 if klein else 1.6), f.GW / max(1, len(gross)) * 1.1)
        teile = [f.text(gross, g, gy=int(f.GH * (0.12 if klein else 0.2)))]
        if klein:
            teile.append(f.text(klein, max(8, g // 3.5), gy=int(f.GH * 0.12 + g * 1.25), font=HALB, hell=170))
        return f.zusammen(*teile)

    zs = [szene(t) for t in o.szenen]
    n = o.n or max(len(z[0]) for z in zs)
    sw = Schwarm(f, n)
    p, v = f.ziele(zs[0], n)
    sw.einflug(p, v, 2.6)
    sw.halten(1.4)
    for z in zs[1:]:
        sw.wechsel(*f.ziele(z, n), 2.0)
        sw.halten(1.6)
    sw.abflug(1.6)
    print(o.out, f.speichern(o.out), 'Bilder', os.path.getsize(o.out) // 1024, 'KB')
