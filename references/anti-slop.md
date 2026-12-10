# Anti-Slop: woran man KI-Seiten erkennt

Alles hier ist ein Standard, keine Wahl. Verlangt der Auftrag es ausdrücklich, ist es erlaubt. Ist die Achse frei, nimm etwas anderes. **Bann** heißt: niemals, auch nicht auf Wunsch einer Vorlage.

## Die fünf Looks, auf die KI-Design gerade zuläuft
1. Cremeweißer Grund (≈ #F4F1EA), kontrastreiche Serifen-Überschrift, Terrakotta-Akzent (≈ #D97757). Das ist Claudes eigene Farbe und deshalb sofort als KI erkennbar.
2. Fast-Schwarz mit genau einem grellen Akzent (Säuregrün, Zinnober).
3. Zeitungs-Layout: Haarlinien, Radius 0, dichte Spalten.
4. SaaS-Kartenbaukasten: gleich große, runde Karten, überall derselbe Radius und derselbe weiche Schatten (rgba(0,0,0,.1)), Verläufe als Deko.
5. Vorlagen-Beiwerk: Augenbrauen-Label in Großbuchstaben über jeder Überschrift, Meta-Zeilen „A · B · C“, „WORT — Fragment“, #0B0B0B statt Schwarz, Monospace für kleine Labels, „→“ an jedem Link.

## Typografie
- Inter, Roboto, Arial, Open Sans und die System-Sans als Display-Stimme sind der Standard. Wähle eine Schrift mit Charakter, die zum Gegenstand passt, und hoste sie selbst.
- Kein einzelnes Wort in der Überschrift kursiv, fett oder farbig hervorheben.
- **Bann:** Augenbrauen-Label (Kicker) über der Überschrift. Die Überschrift trägt sich selbst.
- Labels in Großbuchstaben, „01 / 02 / 03“-Nummern (nur bei echter Reihenfolge), Monospace als Technik-Kostüm (nur für Code, Daten, Messwerte).
- Ultrafette 900er-Schnitte für alles. Displaygröße höchstens 6rem.
- Verlaufstext. Betonung entsteht über Größe und Gewicht.

## Farbe
- Lila-Blau-Verläufe, Neon-Glühen, Glas und Unschärfe als bloße Deko.
- Grauer Text auf Farbfläche. Aus dem Farbton ableiten.
- Mehr als ein Akzent. Wenn Akzent, dann sparsam und nur für die wichtigste Aktion.

## Layout und Komponenten
- Gleich große Karten mit Icon, Überschrift und Text als Seitenstruktur. **Bann:** Karten in Karten.
- Die Hero-Kennzahl-Vorlage: große Zahl, kleines Label, Nebenzahlen, Akzent.
- Ein Balken an einer Seite eines runden Kastens (einseitiger Rand oder Inset-Schatten). Lieber voller Rand, Tönung oder Icon.
- Harte Versatzschatten (`4px 4px 0`) außerhalb eines echten Neobrutalismus-Looks.
- Sparklines, Fortschrittsringe und Schatten-Rechtecke als Ersatz für echten Inhalt. Zeige das echte Produkt: Screenshot, Live-Komponente, echte Daten.
- Unicode-Zeichen oder Emoji als Icon-Set. Nimm eine Icon-Bibliothek oder eigenes SVG mit einheitlicher Strichstärke.
- Ein Modal für etwas, das weder Unterbrechung noch Fokus braucht.
- Alles gleich groß. Die Hauptsache wird sichtbar größer.
- Rahmen um alles. Gruppieren über Abstand.
- Bei verschachtelten Rundungen gilt: innerer Radius = äußerer Radius − Innenabstand.

## Bewegung
- Fade-and-slide-up bei jedem Abschnitt, Hover-Lift auf jeder Karte, Parallax ohne Grund. Lieber ein inszenierter Moment.
- Bounce- und Elastic-Kurven aus Reflex.
- Inhalt, der ohne JS unsichtbar bleibt (`opacity:0` als Startzustand ohne Fallback).
- Lade-Choreografie auf Bedienen- und Lesen-Seiten.

## Text
- Floskeln wie „Leistungsstark“, „nahtlos“, „Next-Level“, „Entdecke …“. Sag konkret, was passiert: „Ruft an, wenn das Internet weg ist“.
- „Mehr erfahren“ und „Absenden“. Ein Knopf sagt, was passiert, und die Rückmeldung nimmt dasselbe Wort auf („Speichern“ → „Gespeichert“).
- Dasselbe zweimal sagen (Label plus gleichlautender Platzhalter, „Preise“ über „Einfache Preise“).
- Füll-Abzeichen und „NEU“-Chips ohne Informationswert.
- Fehlermeldungen, die sich entschuldigen oder vage bleiben. Sie nennen das Problem und den Ausweg.
- Leere Zustände ohne nächsten Schritt.

## Der Test
Fragt jemand beim Anschauen „Wie wurde das gemacht?“ statt „Welche KI war das?“, dann passt es.
