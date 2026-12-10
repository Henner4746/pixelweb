# BEISPIEL aus dem Heimnetz-README (Dezember 2026): zeigt echte Abläufe mit Film/Schwarm.
# Pfade und Daten (docs/bilder, tage.json) sind projektspezifisch; zum Lesen und Abwandeln gedacht.
# Ausführen: aus dem Ordner scripts/ heraus (dort liegt pixel.py) oder PYTHONPATH setzen.
"""Pixel-Kapitelbilder fuer die README. Aufruf: python kapitel.py <docs/bilder> <ausgabeordner> [name...]"""
import sys, json
import numpy as np
from pixel import Film, Schwarm, HALB, SCHWER

B, OUT = sys.argv[1], sys.argv[2]
NUR = sys.argv[3:]


def fertig(f, name, vorschau):
    n = f.speichern(f'{OUT}/{name}.webp', vorschau)
    print(name, n, 'Bilder')


# ---------------------------------------------------------------- Entstehung
def entstehung():
    f = Film()
    tage = json.load(open('tage.json'))
    werte = np.array(list(tage.values()), float)
    n_tage = len(werte)
    bw, gap = 4, 1
    x0 = (f.GW - n_tage * (bw + gap)) // 2
    boden, hmax = 50, 38
    xs, ys, vs = [], [], []
    for i, w in enumerate(werte):
        h = max(1, int(round(w / werte.max() * hmax)))
        for dx in range(bw):
            for dy in range(h):
                xs.append(x0 + i * (bw + gap) + dx)
                ys.append(boden - dy)
                vs.append(110 + 145 * (w / werte.max()))
    achse = f.linie((x0, boden + 2), (x0 + n_tage * (bw + gap), boden + 2), 70)
    balken = f.zusammen((np.array(xs), np.array(ys), np.array(vs)), achse)
    t1 = f.zusammen(f.text('52 TAGE MIT CLAUDE', 17, gy=12),
                    f.text(f'{int(werte.sum()):,} Nachrichten · 261 Commits'.replace(',', '.'),
                           8, gy=37, font=HALB, hell=160))
    N = max(len(balken[0]), len(t1[0]))
    sw = Schwarm(f, N)
    sw.einflug(*f.ziele(balken, N, 'x'), 2.6, von='oben')
    sw.halten(1.6)
    sw.wechsel(*f.ziele(t1, N), 2.0)
    sw.halten(2.4)
    sw.abflug(1.4)
    fertig(f, 'kapitel-entstehung', [f.s(3.5), f.s(7.0)])


# ---------------------------------------------------------------- Stimme
def stimme():
    f = Film()
    t1 = f.zusammen(f.text('SPRICH MIT DEM HEIMNETZ', 15, gy=14),
                    f.text('anrufen · reden · fertig', 8, gy=37, font=HALB, hell=160))
    N = len(t1[0])
    sw = Schwarm(f, N)
    sw.einflug(*f.ziele(t1, N), 2.4)
    sw.halten(1.4)
    # Wellenform: jede Spalte ein Balken um die Mitte
    spalten = 150
    gx0 = (f.GW - spalten * 2) // 2
    col = (np.arange(N) % spalten)
    u = (np.arange(N) // spalten) / max(1, N // spalten) * 2 - 1    # -1..1 in der Spalte
    rng = f.rng
    u = u[rng.permutation(N)]
    cx = (gx0 + col * 2) * f.C + f.C / 2
    cy = f.H / 2

    def welle(t):
        x = col / spalten
        silbe = np.abs(np.sin(t * 7.0 + x * 9)) * np.abs(np.sin(t * 2.3 + x * 3.1))
        huelle = np.exp(-((x - 0.5) ** 2) / 0.08)
        a = (4 + 92 * silbe * huelle) * (0.6 + 0.4 * np.sin(t * 13 + x * 30) ** 2)
        y = cy + np.round(u * a / f.C) * f.C
        hell = 255 - np.abs(u) * 140
        return np.stack([cx, y], 1).astype(np.float32), hell.astype(np.float32)

    p, v = welle(0.0)
    sw.wechsel(p, v * 0 + 120, 1.6)            # zur ruhigen Linie
    for i in range(f.s(4.0)):
        p, v = welle(i / f.FPS)
        f.frame(p, 1, v, nach=0.45)
    sw.setze(p, v)
    t2 = f.zusammen(f.text('ES HÖRT ZU.', 15, gy=14),
                    f.text('Claude arbeitet, ruft zurück', 8, gy=37, font=HALB, hell=160))
    sw.wechsel(*f.ziele(t2, N), 1.8)
    sw.halten(2.0)
    sw.abflug(1.3)
    fertig(f, 'kapitel-stimme', [f.s(4.5), f.s(7.5), f.s(11)])


# ---------------------------------------------------------------- Ausfall
def ausfall():
    f = Film()
    pc = f.bild(f'{B}/web/minipc.png', (285, 430, 975, 772), 22, 4, 54, 34, 1.45)
    a = f.zusammen(pc, f.text('ALLES LÄUFT', 13, gx=150, gy=16),
                   f.text('24 Gäste auf Proxmox', 8, gx=152, gy=36, font=HALB, hell=160))
    b = f.zusammen(pc, f.text('REPARIERT SICH', 13, gx=150, gy=16),
                   f.text('Wache · Retter · Linode', 8, gx=152, gy=36, font=HALB, hell=160))
    N = max(len(a[0]), len(b[0]))
    sw = Schwarm(f, N)
    pa, va = f.ziele(a, N)
    sw.einflug(pa, va, 2.2)
    sw.halten(1.2)
    sw.glitch(0.9)
    sw.fallen(1.4)
    sw.halten(0.8, funkeln=0)
    sw.wechsel(*f.ziele(b, N), 2.2, bogen=40, tiefe=1.6)
    sw.halten(2.4)
    sw.abflug(1.3)
    fertig(f, 'kapitel-ausfall', [f.s(3.0), f.s(5.6), f.s(9.5)])


# ---------------------------------------------------------------- Verbund
def verbund():
    f = Film()
    knoten = {'Mini-PC': (12, 21, 84, 39), 'henner': (114, 2, 186, 20),
              'Storage': (114, 40, 186, 58), 'Linode': (216, 21, 288, 39)}
    mitte = {k: ((a + c) // 2, (b + d) // 2) for k, (a, b, c, d) in knoten.items()}

    def szene(weg=False):
        teile = []
        for k, (x0, y0, x1, y1) in knoten.items():
            ist_weg = weg and k == 'Mini-PC'
            aktiv = weg and k == 'Linode'
            teile.append(f.rechteck(x0, y0, x1, y1, 60 if ist_weg else (230 if aktiv else 170)))
            name = 'weg' if ist_weg else ('übernimmt' if aktiv else k)
            tx = f.text(name, 8, gy=(y0 + y1) // 2 - 4, font=HALB, hell=70 if ist_weg else 230)
            tx = (tx[0] - tx[0].min() + (x0 + x1) // 2 - (tx[0].max() - tx[0].min()) // 2, tx[1], tx[2])
            teile.append(tx)
        for k in ('henner', 'Storage'):
            teile.append(f.linie((knoten['Mini-PC'][2] + 2, mitte['Mini-PC'][1]), (knoten[k][0] - 2, mitte[k][1]),
                                 40 if weg else 80))
            teile.append(f.linie((knoten[k][2] + 2, mitte[k][1]), (knoten['Linode'][0] - 2, mitte['Linode'][1]),
                                 110 if weg else 60))
        return f.zusammen(*teile)

    a, b = szene(), szene(True)
    N = max(len(a[0]), len(b[0]))
    sw = Schwarm(f, N)
    C = f.C

    def pakete(wege):
        def zeichne(cur, i):
            for j, (s, e) in enumerate(wege):
                for k in range(3):
                    t = ((i / f.FPS) * 0.7 + j * 0.23 + k / 3) % 1
                    x = int((s[0] + (e[0] - s[0]) * t) * C)
                    y = int((s[1] + (e[1] - s[1]) * t) * C)
                    cur[max(0, y - 2):y + 3, max(0, x - 2):x + 3] = 255
        return zeichne

    def weg(a_, b_):
        return ((knoten[a_][2] + 2, mitte[a_][1]), (knoten[b_][0] - 2, mitte[b_][1]))

    sw.einflug(*f.ziele(a, N), 2.2, von='seite')
    sw.halten(2.6, extra=pakete([weg('Mini-PC', 'henner'), weg('Mini-PC', 'Storage')]))
    sw.glitch(0.6)
    sw.wechsel(*f.ziele(b, N), 1.8)
    sw.halten(2.8, extra=pakete([weg('henner', 'Linode'), weg('Storage', 'Linode')]))
    sw.wechsel(*f.ziele(a, N), 1.8)
    sw.halten(1.2, extra=pakete([weg('Mini-PC', 'henner'), weg('Mini-PC', 'Storage')]))
    sw.abflug(1.3)
    fertig(f, 'kapitel-verbund', [f.s(3.5), f.s(9.0)])


# ---------------------------------------------------------------- Ende
def ende():
    f = Film(h=160)
    t = f.zusammen(f.text('GEBAUT MIT CLAUDE', 11, gy=8),
                   f.text('8 Wochen · 1 Mini-PC · 4 Server', 7, gy=25,
                          font=HALB, hell=150))
    N = len(t[0])
    sw = Schwarm(f, N)
    sw.einflug(*f.ziele(t, N), 2.4)
    sw.halten(3.0)
    sw.abflug(1.4)
    fertig(f, 'kapitel-ende', [f.s(3.5)])


for name, fn in [('entstehung', entstehung), ('stimme', stimme), ('ausfall', ausfall),
                 ('verbund', verbund), ('ende', ende)]:
    if not NUR or name in NUR:
        fn()
