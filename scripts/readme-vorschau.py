"""README so ansehen, wie GitHub sie zeigt, ohne zu pushen.

Aufruf:  python readme-vorschau.py <repo-ordner> [owner/repo] [--hell]
Ergebnis: <Temp>/pixelweb-vorschau/<repo>/oben.png (erster Bildschirm) und ganz.jpg (ganze Seite).
Rendert ueber `gh api markdown` (GitHubs eigener Renderer, gleiche Bereinigung von HTML),
Bilder kommen aus dem lokalen Ordner. Braucht: gh (angemeldet), playwright + Chrome.
"""
import json, pathlib, re, subprocess, sys, tempfile
from playwright.sync_api import sync_playwright

args = [a for a in sys.argv[1:] if not a.startswith('--')]
hell = '--hell' in sys.argv
repo = pathlib.Path(args[0]).resolve()
ctx = args[1] if len(args) > 1 else None
text = (repo / 'README.md').read_text(encoding='utf-8')
cmd = ['gh', 'api', '-X', 'POST', 'markdown', '--input', '-']   # ohne fuehrenden / (Git Bash macht sonst einen Pfad daraus)
body = {'text': text, 'mode': 'gfm'}
if ctx:
    body['context'] = ctx
html = subprocess.run(cmd, input=json.dumps(body).encode(), capture_output=True, check=True).stdout.decode()

base = repo.as_uri() + '/'
html = re.sub(r'<img([^>]*?)src="[^"]*camo[^"]*"([^>]*?)data-canonical-src="([^"]+)"',
              lambda m: f'<img{m.group(1)}src="{m.group(3)}"{m.group(2)}', html)
html = re.sub(r'(src|srcset)="(?!https?:|file:|data:)([^"]+)"', lambda m: f'{m.group(1)}="{base}{m.group(2)}"', html)
f = ('#ffffff', '#1f2328', '#d1d9e0', '#0969da', '#eff1f3') if hell else ('#0d1117', '#e6edf3', '#3d444d', '#4493f8', '#2f353d')
css = (f'body{{background:{f[0]};color:{f[1]};font:16px -apple-system,"Segoe UI",sans-serif;line-height:1.5;'
       f'max-width:1012px;margin:0 auto;padding:32px}}a{{color:{f[3]}}}table{{border-collapse:collapse}}'
       f'td,th{{border:1px solid {f[2]};padding:6px 13px}}hr{{border:0;border-top:1px solid {f[2]}}}'
       f'code{{background:{f[4]};padding:2px 5px;border-radius:5px}}img{{max-width:100%}}'
       f'h1,h2{{border-bottom:1px solid {f[2]};padding-bottom:.3em}}')
aus = pathlib.Path(tempfile.gettempdir()) / 'pixelweb-vorschau' / repo.name
aus.mkdir(parents=True, exist_ok=True)
(aus / 'readme.html').write_text(f'<html><head><meta charset=utf-8><style>{css}</style></head><body>{html}</body></html>', encoding='utf-8')
with sync_playwright() as p:
    b = p.chromium.launch(channel='chrome')
    pg = b.new_page(viewport={'width': 1080, 'height': 900}, color_scheme='light' if hell else 'dark')
    pg.goto((aus / 'readme.html').as_uri())
    pg.wait_for_timeout(2500)
    pg.screenshot(path=str(aus / 'oben.png'))
    pg.screenshot(path=str(aus / 'ganz.jpg'), full_page=True, quality=60, type='jpeg')
    fehlt = pg.evaluate('[...document.images].filter(i => !i.naturalWidth).map(i => i.src)')
    b.close()
print('Vorschau:', aus / 'oben.png', aus / 'ganz.jpg')
if fehlt:
    print('Bilder laden nicht:', *fehlt, sep='\n  ')
