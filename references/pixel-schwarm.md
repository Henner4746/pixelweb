# Pixel-Schwarm: Engine und Rezepte

Teilchen fliegen ein und formen Text, Bilder, Formen oder echte Seitenelemente. Danach morphen sie weiter, weichen der Maus aus und laufen bei Klick als Welle auseinander. Es gibt zwei Motoren mit derselben Bildsprache:

| | `scripts/pixelweb.js` (Webseite) | `scripts/pixel.py` (README, og:image, alles ohne JS) |
|---|---|---|
| Ausgabe | WebGL2 (Grafikkarte, bis 250 000 Teilchen, Leuchten, Tiefenunschärfe), Canvas 2D als Rückfall; Maus, Klick, Scroll | animierte WebP, verlustfrei, 16 Graustufen, 15 fps |
| Darstellung | quadrat · punkt · zeichen (ASCII) · strich | quadrat · punkt (ab Zelle 5) |
| Auftritte | vorn · oben · unten · seite · wirbel · strom · explosion · staub · druck | vorn · oben · unten · seite · wirbel · strom · explosion · staub |
| Abgänge | tiefe · wind · fallen · zerfall · jeder Auftritt rückwärts | `abflug`, `fallen`, `glitch` |
| Wechsel | bogen · wirbel · strom · explosion · staub | `wechsel` (bogen) |

## 3D und WebGL (seit Version 2)
- **Motor:** `motor: 'auto'` nimmt WebGL2, sonst Canvas 2D (dieselbe Rechnung). `strich` läuft immer in 2D, Element-Ebenen (`data-pixel`) ebenfalls. Höchstens ~12 WebGL-Flächen pro Seite: Browser begrenzen die Zahl der Kontexte.
- **Raum pro Szene:** `raum: 'voll'` dreht sich (Standard für Formen), `'wiegen'` schwingt mit Tiefenwelle (Text, Bilder), `'aus'` flach. Global `raum: false` schaltet 3D ab. Fotos werden automatisch zum Relief.
- **3D-Formen:** `kugel`, `ring` (Torus), `spirale` (Galaxienscheibe), `welle` (Fläche), `raster` (Würfelgitter), `knoten` (Torusknoten), `helix` (Doppelhelix). Eigene Punktwolken als `punkte: [[x, y, hell, tiefe], …]`.
- **Leben:** `atmen: true` lässt Teilchen im Ruhezustand treiben; die Szene neigt sich zur Maus. Auf der Bühne schaut so die ganze Seite der Maus nach.
- **Licht:** `leuchten` 0 bis 1,5 (Glühen in zwei Stufen, nur helle Stellen), `unschaerfe` 0 bis 1 (Tiefenunschärfe), `fuellung` Teilchen pro Zelle (WebGL; 2 bis 3 für dichte Wolken, 1 für README-Aufnahmen). Die Helligkeit gleicht die Füllung von selbst aus.
- **Dichte:** Viele Teilchen entstehen über kleine Zellen (`zelle: 2` bis 3) plus `fuellung`. Für die Bühne einer Vollbild-Seite reichen `zelle: 3, fuellung: 2` für 100 000+.
- **README-Aufnahmen von Leucht-Stilen:** 980 px breit (so breit ist die README-Spalte), 12 fps, `stufen: 8`, `fuellung: 1`. Jedes Bild einer bewegten Wolke kostet ~35 KB, also lieber kürzer als größer.

## Studio und Modelle
- `studio/index.html` ist ein Editor ohne Server: Szenen, Regler, Live-Vorschau, Export. Die Engine braucht dafür `uhr` (eigene Zeit), `manuell` plus `s.bild(t)` (Bild für Bild, unabhängig vom Bildschirm-Takt), `dpr` (feste Pixeldichte), `s.umbauen(optionen)` und `s.farbeSetzen(f)`.
- 3D-Modelle: `{ modell: url | File, kippen }`. OBJ, PLY (ASCII und binär, Gaussian-Splat-PLY mit Grundfarbe aus `f_dc_*`) und GLB (mit Knoten-Transformationen, Vertex-Farben). Die Oberfläche wird flächengewichtet abgetastet, Farben gibt es mit `farbe: 'bild'`. `kippen: true` für Modelle mit z nach oben (Scans, Splats).

## pixelweb.js: die ganze Seite

```html
<canvas id="buehne" data-pixel-buehne data-pixel-stil="staub"></canvas>   <!-- fest hinter der Seite -->
<main>
  <section data-pixel-szene="text:NAME|was es tut" data-pixel-bereich="0,0,1,0.8">…</section>
  <section data-pixel-szene="form:kugel" data-pixel-bereich="rechts" data-pixel-wechsel="wirbel">…</section>
  <section data-pixel-szene="bild:screenshot.png" data-pixel-bereich="rechts" data-pixel-wechsel="strom">…</section>
  <section data-pixel-szene="svg:#logo" data-pixel-wechsel="explosion">…</section>
</main>
<section class="flaeche">                      <!-- eigener Hintergrund deckt die Bühne ab -->
  <h2 data-pixel data-pixel-auftritt="wirbel">Überschrift</h2>
  <figure data-pixel data-pixel-stil="halbton" data-pixel-farbe="bild"><img src="…" alt="…"></figure>
  <b data-pixel="scramble">5.631</b>
</section>
<script src="pixelweb.js"></script>
<script>pixelSeite({ stil: 'pixel', uebergang: { muster: 'diagonal' } });</script>
```
CSS für die Bühne: `#buehne{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;color:<Tinte>}` und `main{position:relative}`. Die Farbe der Teilchen ist die CSS-`color` der Canvas.

- **Bühne:** Jeder `data-pixel-szene`-Abschnitt nennt eine Szene. Beim Scrollen morphen dieselben Teilchen zur nächsten, um die Abschnittsmitte halten sie still. Szenen-Kurzschrift: `text:A|unter` (Zeilenumbruch mit `\n`), `bild:pfad`, `form:ring|kugel|raster|welle|spirale`, `svg:#id` (Pfade eines Inline-SVG, `data-strich="3"` für Kontur).
  - `data-pixel-bereich` legt fest, wo die Szene sitzt: `mitte|links|rechts|oben|unten` oder `x,y,b,h` in Anteilen. Unter 700 px wandern `links` und `rechts` automatisch nach `unten`.
  - `data-pixel-wechsel` legt die Art des Übergangs in diese Szene fest.
- **`data-pixel` auf Überschrift, Absatz oder `figure`/`img`:** Pixel fliegen exakt in der Schrift und an der Position des Elements ein (Wortpositionen über Range), danach blendet das echte Element ein. Es bleibt markierbar, lesbar für Screenreader und ohne JS sichtbar. Weitere Attribute:
  - `data-pixel-stil`, `-auftritt`, `-darstellung`, `-farbe`, `-zelle` steuern das Aussehen.
  - `data-pixel-steuerung="scroll"` baut beim Hineinscrollen auf und beim Hinausscrollen wieder ab.
  - `data-pixel-bleiben` lässt die Pixel stehen und zeigt das echte Element nicht.
- **`data-pixel="scramble"`:** Zeichen laufen durch und rasten von links nach rechts ein. Gedacht für kurze Texte und Zahlen ohne Kindelemente.
- **`uebergang`:** Interne Links decken den Bildschirm mit Pixelzellen ab (`muster: diagonal|zufall|spalten`, `zelle`, `farbe`, Standard ist die Textfarbe), die Zielseite löst sie wieder auf. Die Zielseite ruft dafür ebenfalls `pixelUebergang()` oder `pixelSeite({uebergang:true})` auf. Mit `data-pixel-kein-uebergang` lässt sich ein Link ausnehmen.

## pixelSchwarm(canvas, optionen): einzelne Fläche

```js
const s = pixelSchwarm(canvas, {
  stil: 'galaxie',                       // Grundmischung, alles einzeln überschreibbar
  szenen: [{ text: 'NAME', unter: 'was es tut' }, { form: 'spirale' }, { bild: 'shot.png', kontrast: 1.5, bereich: 'rechts' }],
  steuerung: 'auto',                     // auto | sicht (startet bei 30 % sichtbar) | scroll
  schleife: true, halten: 2200, einflug: 2600, wechselDauer: 1800,
  maus: 'weg', klick: 'welle', radius: 70, ursprung: [0.5, 0.5],
  fertig: (s) => {},                     // nach dem Einflug
});
s.weiter(); s.zu(2); s.abgang(); s.stopp();
```
Weitere Optionen: `zelle` (px), `darstellung`, `auftritt`, `abgang`, `wechsel`, `spur` (0 bis 0,9 Nachleuchten), `stufen` (Graustufen), `farbe` (CSS-Farbe oder `'bild'` für Bildfarben), `halbton` (Punktgröße statt Deckkraft trägt die Helligkeit), `zeichen` (ASCII-Rampe, Standard `" .:-=+*#%@"`), `max` (Teilchengrenze, Standard 12 000).

**Stile:**
| Stil | Wirkung | Mischung |
|---|---|---|
| `pixel` | Heimnetz-Look: Quadrate aus der Tiefe | quadrat · vorn · tiefe · bogen |
| `staub` | weich, organisch, treibt | punkt · strom · wind · strom |
| `galaxie` | Sterne im Sog, langes Nachleuchten | punkt · wirbel · wirbel · wirbel |
| `terminal` | ASCII wird Zeile für Zeile gedruckt | zeichen · druck · zerfall · staub (Zelle 9) |
| `halbton` | Zeitungsdruck, Punktgröße als Helligkeit | punkt · staub · zerfall · explosion (Zelle 6) |
| `regen` | Lichtstriche fallen | strich · oben · fallen · bogen |
| `funken` | Explosion mit Leuchtspuren | strich · explosion · explosion · explosion |
| `druck` | sachlich, Zeilen erscheinen | quadrat · druck · zerfall · staub |

## Gegen den Einheitslook: Seitenrezepte
Eine Seite bekommt **einen** Grundstil (Wiedererkennung). Abwechslung entsteht über Auftritt und Wechsel pro Abschnitt, nicht über acht Stile durcheinander. Höchstens ein Kontrast-Stil als Akzent.

| Projektart | Grundstil | Bühne | Überschriften | Akzent |
|---|---|---|---|---|
| Technik, Heimserver, Werkzeug | `pixel` | Name → Gerät-Screenshot → Netz-Linien (`svg`) | `druck` | `terminal` für Logs/Befehle |
| Persönliches, Portfolio | `staub` | Name → Porträt (`bild`, `farbe:'bild'`) → Spirale | `strom` | `halbton` für Fotos |
| Spiel, Mod, Kreatives | `funken` oder `galaxie` | Logo (`svg`) → Spielszene → Zahl | `explosion` | `regen` |
| Daten, Dashboard-Vorstellung | `halbton` | Kennzahl → `raster` → `welle` | `staub` | Scramble für Zahlen |
| Musik, Video | `galaxie` | Titel → `welle` (Wellenform) → Cover | `wirbel` | Klickwelle im Takt |

## pixel.py: README-Animationen
```python
from pixel import Film, Schwarm, SCHWER, HALB
f = Film(w=1200, h=240, c=4, fps=15, form='quadrat')   # form='punkt' ab c=5
t = f.text('NAME', 30, gy=8)                             # Höhe in Zellen (≥ 8 für Lesbarkeit)
b = f.bild('shot.png', box=(x0, y0, x1, y1), gx=20, gy=4, h=52, lo=30, gain=1.6)
r = f.rechteck(10, 5, 60, 40, hell=150); l = f.linie((80, 20), (140, 30), hell=90)
p, v = f.ziele(f.zusammen(t, b, r, l), n=6000, ordnung='x')
s = Schwarm(f, 6000)
s.einflug(p, v, 2.6, von='wirbel'); s.halten(1.4)          # von: vorn oben unten seite wirbel strom explosion staub
s.wechsel(*f.ziele(andere, 6000), 2.0); s.halten(1.6)
s.glitch(0.6); s.fallen(1.2); s.abflug(1.6)
f.speichern('held.webp', vorschau=(40, 90))
```
Mit `halten(sek, extra=fn)` malt `fn(cur, i)` pro Frame zusätzlich ins Graubild, etwa wandernde Pakete. Kommandozeile für reine Text-Köpfe: `python pixel.py "NAME|unterzeile" "SZENE 2" -o held.webp [--hell]`. Fertige Abläufe stehen in `beispiele/heimnetz-*.py`.

## Feinabstimmung
- Zelle 4 px wirkt bei Text am besten, 3 px bei `staub`, 6 px bei `halbton`, 9 px bei `terminal`. Text unter 8 Zellen Höhe ist unlesbar, Unterzeilen unter 5 Zellen lässt die Engine weg.
- Dunkle Fotos brauchen `kontrast` 1,5 bis 2 (JS) bzw. `gain` 1,5 bis 3 (Python). Sonst bleiben nur die hellsten Stellen übrig.
- `spur` hoch (0,8 bis 0,9) nur bei Punkten oder Strichen. Bei Quadraten verschmiert es.
- Im Ruhezustand löscht die Engine hart (8-Bit-Alpha bleibt sonst als Schleier stehen).
- Erzählung vor Effekt: Jede Szene sagt etwas über das Projekt. Ein Schwarm, der nur „cool“ ist, verfehlt den Zweck.
- Leistung: Eine gemeinsame Schleife für alle Flächen, Pause außerhalb des Bildes und bei verstecktem Tab, höchstens 12 000 Teilchen pro Fläche. Element-Ebenen räumen sich nach dem Einflug selbst ab.
- Bilder in Szenen brauchen denselben Ursprung oder CORS. Über `file://` gehen Bild-Szenen nicht, also lokal mit `python -m http.server` testen.
