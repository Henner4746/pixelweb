"""Die echte pixelweb.js-Engine Bild für Bild als animierte WebP aufnehmen (für READMEs, Social-Bilder, Mails).

Die Uhr der Seite wird angehalten und pro Bild weitergestellt → ruckelfrei, egal wie langsam der Rechner ist.
Es entstehen zwei Fassungen: <ziel>-dunkel.webp (GitHub dark) und <ziel>-hell.webp (GitHub light).

  python aufnahme.py plan.json docs/bilder/held       (Pfad ohne Endung)

plan.json, Fläche (Canvas):
  {"breite": 1200, "hoehe": 400, "fps": 20, "dauer": 9,
   "optionen": { …alles, was pixelSchwarm(canvas, optionen) kennt… },
   "aktionen": [{"t": 7.2, "tu": "abgang"}, {"t": 3, "tu": "weiter"}],
   "zeiger": [[4.0, 100, 200], [6.0, 1100, 200]],        (optional: Maus fährt linear durchs Bild)
   "klick":  [[5.5, 600, 200]],                           (optional: Klickwelle)
   "basis": "."}                                          (Ordner relativ zur Plan-Datei, aus dem Bilder geladen werden)
plan.json, ganze Seite (Screenshots, Scrollen):
  {"seite": "beispiel-seite/index.html", "breite": 1280, "hoehe": 720, "ausgabe": [640, 360], "fps": 12, "dauer": 14,
   "scroll": [[0, 0], [3.5, 0], [12, 2880]], "basis": "<Ordner, der die Seite enthält>"}
Optional: "qualitaet" 0–100 (Fläche: 100 = verlustfrei mit 16 Stufen; Seite: 72), "nur": "dunkel" | "hell",
          "hell": true (nur Seiten: zweite Aufnahme mit ?hell an der URL, die Seite schaltet selbst auf hell),
          "stufen": 16 (Graustufen bei verlustfreien Flächen; 8 halbiert Leucht-Aufnahmen fast).
"""
import base64, http.server, io, json, os, socketserver, sys, threading
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

HIER = os.path.dirname(os.path.abspath(__file__))
DUNKEL, HELL = np.array([13, 17, 23], np.float32), np.array([255, 255, 255], np.float32)
UHR = """(() => { let T = 0, id = 0, q = [];
  performance.now = () => T;
  window.requestAnimationFrame = (cb) => { q.push([++id, cb]); return id; };
  window.cancelAnimationFrame = (i) => { q = q.filter((e) => e[0] !== i); };
  window.__schritt = (ms) => { T += ms; const a = q; q = []; for (const e of a) e[1](T); };
})();"""


def server(basis):
    class Leise(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=basis, **k)

        def log_message(self, *a):
            pass
    s = socketserver.TCPServer(('127.0.0.1', 0), Leise)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s


def zwischen(punkte, t):
    """lineare Interpolation in [[t, a, b…], …]"""
    if t <= punkte[0][0]:
        return punkte[0][1:]
    for p, q in zip(punkte, punkte[1:]):
        if p[0] <= t <= q[0]:
            k = (t - p[0]) / max(1e-9, q[0] - p[0])
            k = k * k * (3 - 2 * k)
            return [a + (b - a) * k for a, b in zip(p[1:], q[1:])]
    return punkte[-1][1:]


def main():
    plan = json.load(open(sys.argv[1], encoding='utf-8'))
    ziel = sys.argv[2]
    fps, dauer = plan.get('fps', 20), plan.get('dauer', 8)
    n = int(fps * dauer)
    planort = os.path.dirname(os.path.abspath(sys.argv[1]))
    basis = os.path.normpath(os.path.join(planort, plan.get('basis', '.')))   # relativ zur Plan-Datei
    srv = server(basis)
    port = srv.server_address[1]
    def aufnehmen(zusatz):
        roh = []   # RGBA-Bilder (Fläche) bzw. RGB (Seite)
        with sync_playwright() as p:
            b = p.chromium.launch(channel='chrome', args=['--ignore-gpu-blocklist', '--use-angle=d3d11'])
            pg = b.new_page(viewport={'width': plan.get('breite', 1200), 'height': plan.get('hoehe', 400)}, device_scale_factor=1)
            pg.add_init_script(UHR)
            js = open(os.path.join(HIER, 'pixelweb.js'), encoding='utf-8').read()
            if 'seite' in plan:
                pg.route('**/pixelweb.js', lambda r: r.fulfill(body=js, content_type='text/javascript'))
                pg.goto(f'http://127.0.0.1:{port}/{plan["seite"]}{zusatz}')
            else:
                html = ('<!doctype html><meta charset=utf-8><style>html,body{margin:0;background:transparent}'
                        'canvas{display:block;width:100vw;height:100vh;color:#fff}</style><canvas id=c></canvas>'
                        f'<script>{js}</script><script>window.__s = pixelSchwarm(document.getElementById("c"), '
                        f'{json.dumps(plan.get("optionen", {}))});</script>')
                pg.route(f'http://127.0.0.1:{port}/__aufnahme.html', lambda r: r.fulfill(body=html, content_type='text/html'))
                pg.goto(f'http://127.0.0.1:{port}/__aufnahme.html')
            pg.wait_for_timeout(900)   # Schriften, Bilder, IntersectionObserver
            aktionen = sorted(plan.get('aktionen', []), key=lambda a: a['t'])
            klicks = sorted(plan.get('klick', []))
            for i in range(n):
                t = i / fps
                while aktionen and aktionen[0]['t'] <= t:
                    pg.evaluate(f'window.__s && window.__s.{aktionen.pop(0)["tu"]}()')
                if plan.get('zeiger'):
                    x, y = zwischen(plan['zeiger'], t)
                    pg.evaluate(f'dispatchEvent(new PointerEvent("pointermove", {{clientX: {x}, clientY: {y}}}))')
                while klicks and klicks[0][0] <= t:
                    _, x, y = klicks.pop(0)
                    pg.evaluate(f'dispatchEvent(new PointerEvent("pointerdown", {{clientX: {x}, clientY: {y}}}))')
                if 'scroll' in plan:
                    pg.evaluate(f'scrollTo(0, {zwischen(plan["scroll"], t)[0]})')
                pg.evaluate(f'__schritt({1000 / fps})')
                if 'seite' in plan:
                    roh.append(Image.open(io.BytesIO(pg.screenshot())).convert('RGB'))
                else:
                    url = pg.evaluate('document.getElementById("c").toDataURL("image/png")')
                    roh.append(Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA'))
                if i % 40 == 0:
                    print(f'  Bild {i}/{n}{zusatz}', flush=True)
            b.close()
        return roh

    roh = aufnehmen('')
    roh_hell = aufnehmen('?hell') if 'seite' in plan and plan.get('hell') and plan.get('nur') != 'dunkel' else None
    srv.shutdown()

    q = plan.get('qualitaet', 72 if 'seite' in plan else 100)   # Screenshots: verlustbehaftet ist ~3x kleiner
    bunt = plan.get('optionen', {}).get('farbe') == 'bild'
    for name, grund in (('dunkel', DUNKEL), ('hell', HELL)):
        if plan.get('nur') and plan['nur'] != name:
            continue
        if 'seite' in plan and name == 'hell' and not roh_hell:
            continue   # Seiten ohne helle Fassung zeigen die Seite so, wie sie ist
        bilder = []
        for im in (roh_hell if 'seite' in plan and name == 'hell' else roh):
            if 'seite' in plan:
                bilder.append(im.resize(tuple(plan.get('ausgabe', im.size)), Image.LANCZOS))
                continue
            a = np.asarray(im, np.float32)
            al = a[..., 3:4] / 255
            if not bunt:
                st = plan.get('stufen', 16) - 1
                al = np.round(al * st) / st   # wenige Stufen: große gleiche Flächen, WebP packt das viel kleiner
            rgb = a[..., :3]
            if name == 'hell' and not bunt:
                rgb = rgb * 0.16   # helle Tinte → dunkle Tinte, Farbton bleibt (z. B. Terminal-Grün)
            out = grund * (1 - al) + rgb * al
            bilder.append(Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)))
        pfad = f'{ziel}-{name}.webp'
        os.makedirs(os.path.dirname(os.path.abspath(pfad)), exist_ok=True)
        bilder[0].save(pfad, save_all=True, append_images=bilder[1:], duration=int(1000 / fps), loop=0,
                       lossless=q >= 100, quality=min(q, 100), method=4 if q >= 100 else 6)
        print(pfad, len(bilder), 'Bilder', os.path.getsize(pfad) // 1024, 'KB')


if __name__ == '__main__':
    main()
