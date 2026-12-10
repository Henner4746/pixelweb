<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/bilder/held-hell.webp">
    <img src="docs/bilder/held-dunkel.webp" width="100%" alt="Eine leuchtende Galaxie aus Zehntausenden Teilchen wirbelt herein und formt das Wort PIXELWEB, das sich in einer Tiefenwelle wiegt. Ein Mauszeiger zieht eine Schneise hindurch, ein Klick schickt eine Druckwelle. Dann explodiert alles zu einer drehenden Kugel, strömt zu einem Mini-PC als Teilchen-Relief und wird zu BAUT GANZE SEITEN, bis der Wind es wegträgt.">
  </picture>
</p>

<p align="center">
  <b>Webseiten, die sich aus Tausenden Pixeln zusammensetzen.</b><br>
  Ein Skill für Claude Code: Gestaltungsregeln gegen den KI-Einheitslook und eine WebGL-Engine, die Überschriften, Bilder,<br>
  3D-Formen, Hintergründe und Seitenwechsel aus bis zu 250.000 leuchtenden Teilchen zusammensetzt.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Claude_Code-Skill-555?style=flat-square&labelColor=1f2328" alt="Claude Code Skill">
  <img src="https://img.shields.io/badge/WebGL2-Grafikkarte-555?style=flat-square&labelColor=1f2328" alt="WebGL2 auf der Grafikkarte">
  <img src="https://img.shields.io/badge/Teilchen-bis_250.000-555?style=flat-square&labelColor=1f2328" alt="bis 250.000 Teilchen">
  <img src="https://img.shields.io/badge/Abh%C3%A4ngigkeiten-keine-555?style=flat-square&labelColor=1f2328" alt="keine Abhängigkeiten">
  <img src="https://img.shields.io/badge/Stile-8-555?style=flat-square&labelColor=1f2328" alt="8 Stile">
  <img src="https://img.shields.io/badge/Auftritte-9-555?style=flat-square&labelColor=1f2328" alt="9 Auftritte">
</p>

<p align="center"><a href="https://henrik.click/pixelweb/"><b>Live ansehen</b></a> · <a href="https://henrik.click/pixelweb/studio/"><b>Im Studio selbst gestalten</b></a><br><sub>Mit Maus, Klick und Scroll. Dort atmet und dreht sich alles in Echtzeit.</sub></p>

<br>

Alle bewegten Bilder auf dieser Seite sind keine Videos und keine Nachbauten. Sie kommen direkt aus `pixelweb.js`, Bild für Bild mit angehaltener Uhr aufgenommen von [`scripts/aufnahme.py`](scripts/aufnahme.py). Genau so sieht es auf einer echten Webseite aus, nur dort reagiert es zusätzlich auf Maus, Klick und Scroll.

## Acht Stile

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/bilder/stile-hell.webp">
    <img src="docs/bilder/stile-dunkel.webp" width="100%" alt="Acht Kacheln gleichzeitig: pixel, staub, galaxie, terminal, halbton, regen, funken und druck. Jede formt ihren Namen und verwandelt sich dann in eine 3D-Form oder ein Foto.">
  </picture>
</p>

Jeder Stil ist eine Grundmischung aus Darstellung (Quadrat, Punkt, ASCII-Zeichen, Lichtstrich), Auftritt, Abgang, Wechsel und Nachleuchten. Eine Seite bekommt einen Grundstil, damit sie wiedererkennbar bleibt. Abwechslung entsteht pro Abschnitt über Auftritt und Wechsel. Welcher Stil zu welchem Projekt passt, steht im Skill unter [Seitenrezepte](references/pixel-schwarm.md#gegen-den-einheitslook-seitenrezepte).

## Neun Auftritte

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/bilder/auftritte-hell.webp">
    <img src="docs/bilder/auftritte-dunkel.webp" width="100%" alt="Neun Kacheln, jede mit einer anderen Art einzufliegen: aus der Tiefe, als Regen von oben, aufsteigend von unten, von links, im Wirbel, durch ein Strömungsfeld, als Explosion aus der Mitte, flackernd an Ort und Stelle und Zeile für Zeile gedruckt.">
  </picture>
</p>

Jede Bewegung wird pro Teilchen aus Ziel, Zufallswert und Fortschritt berechnet, nicht simuliert. Deshalb lässt sich alles an die Zeit, an den Scroll oder rückwärts als Abgang hängen. Die Strömung läuft durch ein Curl-Rauschfeld: Darin verklumpen die Teilchen nicht, sie fließen.

## Echtes 3D

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/bilder/formen-hell.webp">
    <img src="docs/bilder/formen-dunkel.webp" width="100%" alt="Acht Kacheln mit leuchtenden 3D-Formen, die sich drehen: Kugel, Torus, Galaxienscheibe, gewellte Fläche, Würfelgitter, Torusknoten, Doppelhelix und ein Foto als Teilchen-Relief.">
  </picture>
</p>

Jede Szene liegt im Raum. Formen sind echte 3D-Punktwolken und drehen sich, Text und Fotos wiegen sich in einer Tiefenwelle, helle Bildstellen treten als Relief nach vorn. Was vorn ist, wird größer und heller, was hinten liegt, kleiner, dunkler und unscharf. Im Ruhezustand atmen die Teilchen leicht, und die Szene neigt sich zur Maus. Auf der Grafikkarte rechnet ein Shader jede Bewegung pro Teilchen, danach kommen Leuchten in zwei Stufen und Spuren, die sauber ausklingen. Ohne WebGL2 übernimmt Canvas 2D mit derselben Rechnung.

## Studio

<p align="center"><a href="https://henrik.click/pixelweb/studio/"><img src="docs/bilder/studio.png" width="100%" alt="Das pixelweb Studio: links eine große Vorschau, in der leuchtende Teilchen das Wort PIXELWEB formen, rechts eine Tafel mit Szenenliste und Reglern."></a></p>

Gestalten ohne Code, auch vom Handy: [henrik.click/pixelweb/studio](https://henrik.click/pixelweb/studio/).
- **Szenen:** Text, Bild oder Logo, eine der 3D-Formen oder ein eigenes 3D-Modell (OBJ, PLY, Gaussian-Splat-PLY, GLB). Dateien zieht man einfach auf die Vorschau.
- **Regler:** Stil, Dichte, Leuchten, Tiefenunschärfe und Bewegung, die Wirkung ist sofort live zu sehen.
- **Export:** GIF für READMEs, Video (MP4), PNG, ein fertiger Baustein für Webseiten und ein Plan für `aufnahme.py`.

Alle Dateien bleiben im Browser, nichts wird hochgeladen.

## Eine ganze Seite

<p align="center"><img src="docs/bilder/seite-dunkel.webp" width="100%" alt="Durchscrollen der Beispielseite: Der Kopf fliegt ein, beim Scrollen wirbelt die Bühne zu einem drehenden Torusknoten, der sich zur Maus neigt, strömt zu einem Berg-Foto als Relief und explodiert zu einer Doppelhelix. Danach setzt sich eine Überschrift im Wirbel zusammen und ein Foto baut sich aus farbigen Halbton-Punkten auf."></p>

Eine Seite braucht kein eigenes Skript, nur Attribute:

```html
<!-- Bühne: liegt fest hinter der Seite und morpht beim Scrollen -->
<canvas data-pixel-buehne></canvas>
<section data-pixel-szene="text:NAME|was es tut">…</section>
<section data-pixel-szene="form:knoten" data-pixel-wechsel="wirbel">…</section>
<section data-pixel-szene="bild:screenshot.png" data-pixel-wechsel="strom">…</section>

<!-- Pixel fliegen in genau dieser Schrift ein, dann wird es echte Schrift -->
<h2 data-pixel data-pixel-auftritt="wirbel">Überschrift</h2>
<figure data-pixel data-pixel-stil="halbton" data-pixel-farbe="bild">
  <img src="foto.jpg" alt="…">
</figure>

<!-- Ziffern laufen durch und rasten ein -->
<b data-pixel="scramble">5.631</b>

<!-- alles verdrahten, interne Links bekommen eine Pixelwand als Seitenwechsel -->
<script src="pixelweb.js"></script>
<script>pixelSeite({ stil: 'pixel', uebergang: true });</script>
```

| Baustein | Was passiert |
|---|---|
| **Bühne** | Eine Teilchenwolke liegt hinter der ganzen Seite. Jeder Abschnitt nennt eine Szene: Text, Bild, Form, SVG-Pfad. Um die Abschnittsmitte steht sie still, dazwischen wandern dieselben Teilchen zur nächsten. |
| **Überschriften und Bilder** | Die Engine liest Wort für Wort, wo die echte Schrift steht, und lässt die Pixel genau dorthin fliegen. Danach blendet das echte Element ein: markierbar, lesbar für Screenreader, ohne JavaScript ganz normal sichtbar. |
| **Maus und Klick** | Teilchen weichen dem Zeiger aus und federn zurück. Ein Klick schickt eine Druckwelle durch. |
| **Seitenwechsel** | Interne Links decken den Bildschirm diagonal mit Pixelzellen ab, die neue Seite löst sie wieder auf. |
| **Ruhe** | Wer in den Systemeinstellungen weniger Bewegung wählt, sieht sofort fertige Bilder. Flächen außerhalb des Bildes und versteckte Tabs pausieren. |

Die komplette Beispielseite läuft live auf [henrik.click/pixelweb](https://henrik.click/pixelweb/) und liegt in [`beispiel-seite/`](beispiel-seite/index.html). Lokal: `python -m http.server` im Repo-Ordner, dann `http://localhost:8000/beispiel-seite/` öffnen.

## So funktioniert es

<picture>
  <source media="(prefers-color-scheme: light)" srcset="docs/bilder/ablauf-hell.svg">
  <img src="docs/bilder/ablauf-dunkel.svg" width="100%" alt="Ablauf in fünf Schritten: Szene, Abtasten, Ordnen, Bewegen, Zeichnen. Kleine Pixel wandern zwischen den Schritten.">
</picture>

Der Trick hinter dem flüssigen Morphen ist das Ordnen: Jede Szene wird in Zellen abgetastet, und die Ziele werden nach ihrer x-Position sortiert. Teilchen Nummer 1000 sitzt dadurch in jeder Szene ungefähr an derselben Stelle der Reihe. Ein Wechsel wischt deshalb sauber von links nach rechts, statt dass alles quer durcheinanderfliegt.

## Mehr als eine Engine

`pixelweb` ist in erster Linie ein Skill für Claude Code. Wenn du sagst „mach mir eine Webseite“ oder „das Repo soll cooler aussehen“, arbeitet Claude damit so:

1. **Auftrag klären:** worum es geht, für wen, welche eine Hauptaufgabe die Seite hat. Höchstens eine Rückfrage-Runde, den Rest setzt Claude an und sagt es.
2. **Welt festlegen und gegen Einheitsbrei prüfen:** 4 bis 6 Farben, eine Schrift mit Charakter, ein Layout, drei Prinzipien. Dann der Abgleich mit [`references/anti-slop.md`](references/anti-slop.md): Cremeweiß mit Terrakotta, Kartenbaukasten, Augenbrauen-Labels, lila Verläufe fliegen raus.
3. **Eine Bewegungs-Idee für die ganze Seite** statt Fade-in bei jedem Abschnitt.
4. **Bauen**, Abschnitt für Abschnitt, mit Qualitätsboden: Kontrast, Fokus, Zustände, Handy, reduzierte Bewegung, Browser-Details wie Auswahlfarbe und Scrollbar.
5. **Ansehen statt vermuten:** Screenshots am Desktop und auf dem Handy, Bewegung als Bildfolge, README über GitHubs eigenen Renderer ([`scripts/readme-vorschau.py`](scripts/readme-vorschau.py)).

Die Regeln sind aus den besten Design-Skills zusammengeführt und neu gefasst: Anthropics `frontend-design`, Paul Bakaus' [Impeccable](https://github.com/pbakaus/impeccable), `unslop-ai-designs`, `swiss-design` und mehrere Landingpage- und GSAP-Skills. Die Teilchen-Techniken kommen aus einer Recherche zu Codrops-, Awwwards- und Framer-Arbeiten. Alles mit Quellen in [`references/quellen.md`](references/quellen.md).

## Für GitHub-READMEs

GitHub führt in READMEs kein JavaScript aus. Dafür gibt es zwei Wege zu animierten WebPs:

```bash
# die echte Engine aufnehmen (so entstehen die Bilder dieser Seite), dunkle und helle Fassung
python scripts/aufnahme.py werkstatt/held.json docs/bilder/held

# schnell ohne Browser, reiner Python-Motor
python scripts/pixel.py "NAME|was es tut" "ZWEITE SZENE" -o docs/bilder/kopf.webp
```

Alle Pläne für die Bilder hier liegen in [`werkstatt/`](werkstatt). Ein Befehl pro Bild reicht, um sie neu zu erzeugen.

## Installieren

```bash
git clone https://github.com/Henner4746/pixelweb ~/.claude/skills/pixelweb
```

Danach erkennt Claude Code den Skill von selbst, sobald es um Webseiten, Landingpages oder READMEs geht. Für eine eigene Seite reicht `scripts/pixelweb.js`. Die Datei hat keine Abhängigkeiten und läuft in jedem aktuellen Browser.

<details>
<summary><b>Was wo liegt</b></summary>

```
SKILL.md                  Ablauf für Claude: klären, Welt festlegen, ein Moment, bauen, prüfen
scripts/pixelweb.js       Engine: Schwarm, Bühne, Element-Einflüge, Scramble, Seitenwechsel
scripts/pixel.py          Python-Motor für animierte WebPs ohne Browser
scripts/aufnahme.py       echte Engine Bild für Bild als WebP aufnehmen
scripts/readme-vorschau.py README durch GitHubs Renderer schicken und fotografieren
scripts/vorlage.html      kleinster Startpunkt für eine Seite
studio/                   Editor: Szenen, Regler, Export (PNG, GIF, Video, Baustein, Plan)
beispiel-seite/           komplette Demo mit Bühne, allen Bausteinen und Seitenwechsel
references/               Anti-Slop, Bewegung, Engine-Doku, README, Seitenaufbau, Quellen
beispiele/                echte Abläufe aus dem Heimnetz-README
werkstatt/                Aufnahme-Pläne für die Bilder dieser Seite
```
</details>

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: light)" srcset="docs/bilder/ende-hell.webp">
    <img src="docs/bilder/ende-dunkel.webp" width="100%" alt="Eine Spirale aus Lichtpunkten wirbelt zu den Worten BAU WAS SCHÖNES und zieht sich wieder in den Sog zurück.">
  </picture>
</p>

<p align="center"><sub>Gebaut von Henrik</sub></p>
