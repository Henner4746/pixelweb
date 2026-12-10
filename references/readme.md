# GitHub-README, die beeindruckt

## Was GitHub erlaubt
- Kein JavaScript, kein `<style>`, keine `style=`-Attribute, kein `<video autoplay>` im Repo-Markdown. Bewegung gibt es also nur über animierte Bilder: WebP (am kleinsten), GIF oder animiertes SVG mit SMIL/CSS innen. Das SVG muss als `<img>` eingebunden sein und läuft dann ohne Interaktion.
- Erlaubt: `<picture><source media="(prefers-color-scheme: light)" srcset="hell.webp"><img src="dunkel.webp" alt="…"></picture>`, `<p align="center">`, `<img width="…">`, `<details><summary>`, `<kbd>`, `<sub>`, Tabellen, Mermaid-Blöcke, Hinweisblöcke (`> [!NOTE]`).
- Bilder relativ zum Repo verlinken (`docs/bilder/…`). Externe Bilder laufen über GitHubs Camo-Proxy.
- Private Repos: Bilder sind nur für Leute mit Zugriff sichtbar, gut so.

## Aufbau, der wirkt
1. **Kopf:** Pixel-Schwarm in voller Breite (1200×240 oder 1200×300), danach ein Satz, was es tut, und höchstens eine Zeile Abzeichen (shields.io mit `?style=flat-square&color=555&labelColor=222`, monochrom).
2. **Auf einen Blick:** eine kurze Tabelle oder 4 bis 6 Punkte mit echten Zahlen. Keine Emojis als Icons.
3. **Kapitel:** pro großem Abschnitt höchstens ein Kapitelbild direkt unter der `##`-Überschrift, das die Aussage des Abschnitts zeigt (siehe Rezepte in `pixel-schwarm.md`).
4. **Diagramme:** SVG in denselben Graustufen (#0d1117 / #e6edf3 / Grautöne), keine Bunt-Mermaids, wenn der Rest monochrom ist.
5. **Abspann:** kleines Abschlussbild plus eine Zeile „Gebaut von … · privat/Lizenz“.

## Bilder erzeugen
- `scripts/aufnahme.py` nimmt die echte `pixelweb.js` auf: Fläche mit Optionen, Zeigerfahrt, Klicks, Aktionen wie `abgang`, oder eine ganze HTML-Seite mit Scroll-Plan. Flächen werden verlustfrei mit 16 Stufen gespeichert, Seiten-Screenshots verlustbehaftet mit Qualität 72 (etwa dreimal kleiner).
- Zeitplan im Kopf rechnen: Einflug + Halten + Wechsel + Halten + … Der `abgang` darf erst nach dem letzten Wechsel kommen, sonst springt es zurück zur vorigen Szene.
- `scripts/pixel.py` ist der schnelle Weg ohne Browser, mit weniger Darstellungen.

## Größen
- Kopf ≤ 4,5 MB, Kapitelbild ≤ 1,5 MB, Galerie ≤ 5 MB. Jedes Bild unter 5 MB halten. Bei `<picture>` lädt nur eine Fassung.
- Verlustfrei mit 16 Graustufen ist kleiner als verlustbehaftet (große gleiche Flächen).
- Jedes Bild bekommt einen `alt`-Text, der sagt, was passiert („Pixel fliegen ein und formen das Wort HEIMNETZ“).

## Prüfen vor dem Push
- `python scripts/readme-vorschau.py <repo> owner/repo` rendert über `gh api markdown` (dieselbe HTML-Bereinigung wie GitHub) und macht Screenshots. Für den hellen Modus `--hell` dazunehmen.
- Danach live auf github.com ansehen, wenn möglich. Sonst ausdrücklich sagen, dass es nur in der Vorschau geprüft ist.
- Nur eigene Dateien committen (`git commit -- pfade`), fremde ungetrackte Ordner in Ruhe lassen.
