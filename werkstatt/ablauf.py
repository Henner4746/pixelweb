"""Animiertes Ablauf-Diagramm (SVG, läuft auch als <img> auf GitHub). Aufruf aus dem Repo-Wurzelordner."""
SCHRITTE = [
    ('Szene', ['Text, Foto, 3D-Form,', 'SVG-Pfad oder echtes', 'Element der Seite']),
    ('Abtasten', ['Raster aus Zellen,', 'Helligkeit und Tiefe,', 'Fotos werden Relief']),
    ('Ordnen', ['nach x sortiert: Teilchen j', 'hat in jeder Szene', 'denselben Rang']),
    ('Bewegen', ['Shader rechnet jedes', 'Teilchen: Auftritt, Drehung,', 'Perspektive, Maus']),
    ('Leuchten', ['Spur per Maximum,', 'Glühen in zwei Stufen,', 'Tiefenunschärfe']),
]
FARBEN = {'dunkel': ('#0d1117', '#e6edf3', '#7d8590', '#30363d', '#161b22'), 'hell': ('#ffffff', '#1f2328', '#59636e', '#d1d9e0', '#f6f8fa')}
W, H, BW, BH, Y = 980, 250, 172, 150, 52
for name, (grund, tinte, leise, linie, flaeche) in FARBEN.items():
    gap = (W - 40 - 5 * BW) / 4
    t = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" font-family="Segoe UI, -apple-system, system-ui, sans-serif">',
         f'<rect width="{W}" height="{H}" fill="{grund}"/>']
    for i, (titel, zeilen) in enumerate(SCHRITTE):
        x = 20 + i * (BW + gap)
        t.append(f'<rect x="{x}" y="{Y}" width="{BW}" height="{BH}" rx="10" fill="{flaeche}" stroke="{linie}"/>')
        t.append(f'<text x="{x + 18}" y="{Y + 34}" fill="{leise}" font-size="13" font-weight="600">{i + 1}</text>')
        t.append(f'<text x="{x + 38}" y="{Y + 34}" fill="{tinte}" font-size="19" font-weight="700">{titel}</text>')
        for k, z in enumerate(zeilen):
            t.append(f'<text x="{x + 14}" y="{Y + 72 + k * 22}" fill="{leise}" font-size="12.5">{z}</text>')
        # kleines Pixel-Symbol oben rechts: 3x3 Zellen, die nacheinander aufleuchten
        for c in range(9):
            cx, cy = x + BW - 40 + (c % 3) * 9, Y + 20 + (c // 3) * 9
            t.append(f'<rect x="{cx}" y="{cy}" width="7" height="7" fill="{tinte}" opacity="0.15">'
                     f'<animate attributeName="opacity" values="0.15;0.9;0.15" dur="2.4s" begin="{(i * 9 + c) * 0.09:.2f}s" repeatCount="indefinite"/></rect>')
        if i < 4:
            x1, x2, ym = x + BW + 6, x + BW + gap - 6, Y + BH / 2
            t.append(f'<line x1="{x1}" y1="{ym}" x2="{x2}" y2="{ym}" stroke="{linie}" stroke-width="2"/>')
            for k in range(3):
                t.append(f'<rect width="6" height="6" x="{x1}" y="{ym - 3}" fill="{tinte}" opacity="0"><animate attributeName="x" from="{x1}" to="{x2 - 6}" dur="1.6s" '
                         f'begin="{k * 0.53 + i * 0.2:.2f}s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;1;0" dur="1.6s" '
                         f'begin="{k * 0.53 + i * 0.2:.2f}s" repeatCount="indefinite"/></rect>')
    t.append(f'<text x="20" y="{Y + BH + 36}" fill="{leise}" font-size="13">WebGL2 ohne Bibliothek, Canvas 2D als Rückfall. Eine Schleife für alle Flächen, '
             f'Pause außerhalb des Bildes, bei reduzierter Bewegung sofort das fertige Bild.</text>')
    t.append('</svg>')
    open(f'docs/bilder/ablauf-{name}.svg', 'w', encoding='utf-8', newline='\n').write('\n'.join(t))
print('ok')
