"""Baut die Live-Demo als flachen Ordner (alles neben index.html), passend für eine strenge CSP (script-src 'self').

  python werkstatt/demo-bauen.py <zielordner>
Danach z. B.: tar -C <zielordner> -cf - . | ssh vps 'mkdir -p /var/www/pixelweb.neu && tar -C /var/www/pixelweb.neu -xf -'
"""
import os, shutil, sys
wurzel = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ziel = os.path.abspath(sys.argv[1])
if os.path.exists(ziel):
    shutil.rmtree(ziel)
os.makedirs(ziel)
quelle = os.path.join(wurzel, 'beispiel-seite')
for n in os.listdir(quelle):
    p = os.path.join(quelle, n)
    if n.endswith('.html'):
        t = open(p, encoding='utf-8').read().replace('../scripts/pixelweb.js', 'pixelweb.js')
        assert '<script>' not in t, f'{n}: Inline-Skript würde an der CSP scheitern'
        open(os.path.join(ziel, n), 'w', encoding='utf-8', newline='\n').write(t)
    else:
        shutil.copy2(p, ziel)
shutil.copy2(os.path.join(wurzel, 'scripts', 'pixelweb.js'), ziel)
# Studio unter /studio/, Engine liegt eine Ebene höher
studio = os.path.join(ziel, 'studio'); os.makedirs(studio)
for n in os.listdir(os.path.join(wurzel, 'studio')):
    t = open(os.path.join(wurzel, 'studio', n), encoding='utf-8').read()
    if n.endswith('.html'):
        t = t.replace('../scripts/pixelweb.js', '../pixelweb.js')
        assert '<script>' not in t, f'studio/{n}: Inline-Skript würde an der CSP scheitern'
    open(os.path.join(studio, n), 'w', encoding='utf-8', newline='\n').write(t)
for wurzel2, _, dateien in os.walk(ziel):
    for n in sorted(dateien):
        q = os.path.join(wurzel2, n)
        print(f'{os.path.getsize(q) // 1024:6} KB  {os.path.relpath(q, ziel)}')
