---
name: pixelweb
description: "Webseiten, Landingpages, Projektseiten und GitHub-READMEs bauen oder umbauen, die nicht nach KI aussehen: eigene Gestaltung statt Vorlage, Teilchen, die einfliegen und die ganze Seite bauen (Bühne, die beim Scrollen morpht, Überschriften und Bilder, die sich zusammensetzen, Pixel-Seitenwechsel, 8 Stile von Pixel über Galaxie bis ASCII), sauberer Qualitätsboden. Engine pixelweb.js für Webseiten, pixel.py für animierte README-WebPs, README-Vorschau über GitHubs Renderer. Auslöser: Webseite, Homepage, Landingpage, Projektseite, README schöner, Repo cooler, Hero, Pixel-Animation, „sieht nach KI aus“, Redesign, Design-Review."
---

# pixelweb: der Webseiten-Skill

Zusammengeführt aus Anthropics `frontend-design`, Paul Bakaus' `impeccable` (Apache 2.0), `unslop-ai-designs`, `swiss-design`, elayadesigns `landing-page-design`, `landing`/`epic-design` (alirezarezvani, MIT) und `gsap-scrolltrigger`. Dazu kommt die Pixel-Technik aus dem Heimnetz-README. Die Regeln sind neu gefasst, nicht kopiert. Quellen stehen in `references/quellen.md`.

**Rangfolge:** Henriks Wort > das vorhandene Design-System des Projekts > dieser Skill. Was Henrik ausdrücklich will (Farben, Stil, „nicht so viel Farbe“), gilt auch dann, wenn es auf einer Bannliste steht.

## 1. Auftrag klären (höchstens eine Frage-Runde)

Kläre diese Punkte. Was fehlt, setzt du an, nennst es in einer Zeile und baust weiter:

- **Was und für wen?** Ein konkreter Gegenstand, ein Publikum, eine Hauptaufgabe der Seite.
- **Modus**, also woran man Erfolg misst:
  - *Überzeugen*: Landingpage, Projektvorstellung, README-Kopf. Volle Wucht, eigene Handschrift.
  - *Erleben*: Portfolio, Showcase. Das Werk führt, die Oberfläche tritt zurück.
  - *Bedienen*: Dashboard, App, Werkzeug. Präzision und Ruhe, bekannte Muster, kein Lade-Ballett.
  - *Lesen*: Doku, Anleitung, Changelog. Erst Struktur, dann Lesegenuss.
- **Ausgabe:** GitHub-README (kein JS, kein CSS) · einzelne HTML-Datei · bestehendes Projekt mit Framework. Den vorhandenen Stack übernehmen, keine neue Abhängigkeit für einen Effekt.

## 2. Welt festlegen, dann gegen Einheitsbrei prüfen

Erst planen, noch kein Code:

- **Farbe:** 4 bis 6 benannte Werte, gern in `oklch()`. Hell oder dunkel nach Nutzungsort wählen, nicht nach Branche.
- **Schrift:** eine Familie, höchstens zwei klar verschiedene. Bewusst gewählt, nicht der Standard, den man überall nimmt. Fließtext 65 bis 75 Zeichen breit.
- **Layout:** ein Satz pro Abschnitt und ein ASCII-Skizzchen. Ausrichtung festlegen.
- **Drei Prinzipien**, die genau diese Seite von jeder anderen unterscheiden.

Dann prüfen: Würde ein ähnlicher Auftrag dasselbe ergeben? Lies dazu `references/anti-slop.md`. Was generisch ist, änderst du und sagst kurz, was du warum geändert hast.

## 3. Eine Bewegungs-Idee, die die ganze Seite trägt

Bei Henrik ist das standardmäßig der **Pixel-Schwarm**: Teilchen fliegen ein und bauen die Seite. Es ist keine Deko auf einer flachen Seite, sondern ein Faden durch alle Abschnitte. Technik, Stile und Seitenrezepte stehen in `references/pixel-schwarm.md`.

- **Engine 2 rechnet auf der Grafikkarte:** echte 3D-Formen, die sich drehen, Text und Fotos mit Tiefe, Leuchten, Tiefenunschärfe, bis 250 000 Teilchen, Canvas 2D als Rückfall. Für den „teuren“ Eindruck: ein Leucht-Stil (`staub`, `galaxie`) auf der Bühne, 3D-Formen zwischen den Text-Szenen.
- **Grundstil wählen, der zum Projekt passt** (Tabelle „Seitenrezepte“): pixel, staub, galaxie, terminal, halbton, regen, funken oder druck. Nicht jedes Projekt bekommt den Heimnetz-Look. Ein Grundstil pro Seite, Abwechslung über Auftritt und Wechsel pro Abschnitt, höchstens ein Akzent-Stil.
- **Bühne** (`data-pixel-buehne` plus `data-pixel-szene` pro Abschnitt): Eine Teilchenwolke begleitet die ganze Seite und formt sich beim Scrollen neu, zum Beispiel Name, dann Gerät, dann Netz, dann Zahl.
- **Elemente** (`data-pixel`): Überschriften und Bilder setzen sich beim Hineinscrollen zusammen und werden dann echte Schrift bzw. echtes Bild. Nicht jede Überschrift, sondern die, die eine neue Aussage beginnt.
- **Kleinigkeiten:** Zahlen mit `data-pixel="scramble"`, Seitenwechsel mit `uebergang`.
- Inhalte im Schwarm sind echt: Projektname, echter Screenshot, echte Zahlen. Keine Fantasie-Statistik.
- Gibt der Auftrag etwas anderes vor (Farbe, Foto, Typo-Plakat), gilt das. Der Schwarm ist dann optional.

Für Bewegung, Timing, Scroll-Techniken und GSAP siehe `references/bewegung.md`.

## 4. Bauen

**GitHub-README** (Regeln in `references/readme.md`):
- Bestes Ergebnis: die echte Engine aufnehmen mit `python scripts/aufnahme.py plan.json docs/bilder/name`. Das ergibt `name-dunkel.webp` und `name-hell.webp`, ruckelfrei, weil die Uhr Bild für Bild gestellt wird. Galerien mehrerer Stile als kleine HTML-Seite im Modus `seite` (Vorbild: `werkstatt/` im Repo Henner4746/pixelweb).
- Ohne Browser: Animationen als WebP mit `scripts/pixel.py`. Schnell aus der Kommandozeile: `python scripts/pixel.py "NAME|Unterzeile" "ZWEITE SZENE" -o docs/bilder/held.webp`. Für Bilder, Linien und eigene Abläufe nimmst du die Klassen `Film` und `Schwarm` (Beispiele in `beispiele/`).
- Für den hellen Modus `--hell` und ein `<picture>` mit `prefers-color-scheme`. Diagramme als SVG in denselben Graustufen.
- Vor dem Push ansehen: `python scripts/readme-vorschau.py <repo> owner/repo [--hell]`.

**Studio** (`studio/`, live auf henrik.click/pixelweb/studio/): Szenen per Klick oder Ziehen anlegen (Text, Bild, Logo, 3D-Form, 3D-Modell als OBJ, PLY, Splat-PLY oder GLB), Regler für Stil und Bewegung, Formate (Frei, 16:9, 9:16, 1:1, README, Vorschaubild). Es exportiert:
- PNG und GIF für READMEs (mit eigenem Kodierer),
- Video (MP4, wo der Browser es kann, sonst WebM),
- einen Baustein für Webseiten (HTML plus JS, CSP-tauglich),
- einen Plan für `aufnahme.py`.

Henrik kann damit selbst gestalten; Claude nimmt die Studio-Projekte oder Pläne als Vorlage.

**Webseite** (Aufbau, Text, Meta in `references/seite.md`):
- Für einen kleinen Einstieg dient `scripts/vorlage.html` (Tokens, Grundgerüst, Fokus, Auswahlfarbe, reduzierte Bewegung). Für eine ganze Seite ist `beispiel-seite/index.html` die Vorlage: Bühne, Element-Einflüge, Stile, Scramble, Seitenwechsel. Die Tokens sind Platzhalter, entscheide sie neu.
- Engine `scripts/pixelweb.js` neben die Seite kopieren (ohne Abhängigkeiten, ~30 KB). Der echte Text bleibt im DOM, Canvas-Flächen sind `aria-hidden`.
- Lokal immer über `python -m http.server` testen, nicht über `file://` (Bild-Szenen brauchen denselben Ursprung).
- Abschnitt für Abschnitt bauen, nicht bei jeder Runde alles neu.

## 5. Qualitätsboden (bauen, ohne es anzukündigen)

- **Kontrast:** Fließtext ≥ 4,5:1, große Schrift ≥ 3:1. Sekundärtext auf Farbflächen wird aus dem Farbton abgeleitet, nicht grau.
- **Typo:** `text-wrap: balance` für Überschriften, `pretty` für Fließtext. Kein Einzelwort allein in der letzten Zeile. Zahlen mit `tabular-nums`. Laufweite nicht unter −0,04em.
- **Abstand:** In der Gruppe eng, zwischen Gruppen großzügig. Über einer Überschrift mehr Platz als darunter.
- **Zustände:** Hover, Fokus (sichtbar), aktiv, deaktiviert, laden, Fehler, leer.
- **Browser-Teile:** Auswahlfarbe, Caret, Fokusring, Unterstreichungs-Abstand und Scrollbar aus der Palette.
- **Bewegung:** Jede Animation hat einen Weg für `prefers-reduced-motion`. Schleifen halten an, wenn sie nicht sichtbar sind. Ohne JS bleibt der Inhalt sichtbar.
- **Mobil:** bis 360 px Breite, Tippfläche ≥ 44 px, `env(safe-area-inset-*)` bei fixierten Leisten.
- **Fundament** (nur bei echten Seiten): Titel, Beschreibung, `og:image` in 1200×630, Favicon, 404-Seite.
- **Keine Geheimnisse:** keine Tokens, internen IPs oder Zugangsdaten in Seiten, Bildern oder Screenshots.

## 6. Ansehen, kritisieren, eins weglassen

- Rendern und anschauen, Desktop und Handy (390 px). Webseite im Browser-Bereich oder headless mit Playwright: `channel='chrome'`, einmal mit `reduced_motion='reduce'`, Konsole muss leer sein. Bei README die Vorschau aus Schritt 4.
- Die Seite einmal ganz durchscrollen und dabei Screenshots machen (Bühnen-Szenen und Wechsel dazwischen). Die Element-Einflüge 0,4 und 1,2 s nach dem Hineinscrollen aufnehmen. Auf dem Handy prüfen, dass `scrollWidth == clientWidth` ist, also kein waagerechter Scrollbalken entsteht.
- Animation nie an einem einzelnen Bild beurteilen. Mehrere Frames herausziehen (Anfang, Mitte, Morph, Ende) und als Kontaktbogen ansehen.
- Prüfe gegen `references/anti-slop.md` und den Qualitätsboden. Zum Schluss nach der Chanel-Regel eine Verzierung entfernen.
- Größen-Budget für README-WebPs: Kopf ≤ 4 MB, Kapitelbild ≤ 1,5 MB, gesamt ≤ 10 MB. Wird es zu groß: 15 fps, 16 Graustufen, verlustfrei, weniger Teilchen oder kürzer.

## 7. Ein Befehl für alles: „pixelweb: <Projekt>“

Sagt Henrik „pixelweb: BitDM“ (oder ein anderes Projekt), entsteht in einem Rutsch alles im selben Look:

1. **Projekt verstehen:** Repo, README, Webseite und Gedächtnis lesen: was es tut, für wen, echte Zahlen, echte Bilder. Nichts erfinden, keine Geheimnisse und keine internen Adressen übernehmen.
2. **Szenen festlegen:** 3 bis 5 Szenen, die die Geschichte des Projekts erzählen (Name, echtes Bild oder Screenshot, eine 3D-Form oder ein 3D-Modell als Bild für das, was es tut, eine Kernaussage). Grundstil nach den Seitenrezepten wählen. Die Szenen als Studio-Projekt (`studio/`) oder als Plan-JSON festhalten, damit Henrik sie später selbst im Studio weiterdrehen kann.
3. **Projektseite:** aus `beispiel-seite/` ableiten, mit Bühne (`data-pixel-szene` pro Abschnitt), Element-Einflügen und echtem Inhalt. Skripte als eigene Dateien (CSP). Prüfen wie in Schritt 6.
4. **README:** Kopf, Kapitelbilder und Galerie mit `scripts/aufnahme.py` aus derselben Szenenfolge, helle und dunkle Fassung, Vorschau über `scripts/readme-vorschau.py`.
5. **Online nur auf Henriks Ja:** Seite auf henrik.click (eigener Ordner, eigener `location`-Block mit CSP wie bei `/pixelweb/`) oder GitHub Pages. Repo-Commits laufen unter Henriks Namen, öffentlich ohne Co-Autor-Zeile.
6. **Bericht:** Links, Dateigrößen, was nicht geprüft wurde.

## 8. Abschluss

- Sag kurz, was gebaut wurde und wo es liegt, und was du nicht geprüft hast (zum Beispiel live auf github.com).
- Veröffentlichen, pushen oder öffentlich schalten nur, wenn Henrik es will.
- Bilder, die Henrik sehen soll, mit SendUserFile schicken.
