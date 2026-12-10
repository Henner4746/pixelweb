# Bewegung

Bewegung erklärt Zustand, Beziehung und Hierarchie. Oder sie ist der eine inszenierte Moment, den die Seite sich verdient hat. Alles andere ist Animations-Schuld.

## Plan vor dem Code (vier Zeilen)
- **Fokus-Moment:** die eine Sequenz, die Handschrift bekommt (bei Henrik meist der Pixel-Schwarm).
- **Kontinuität:** welche Zustands- oder Ansichtswechsel erklärt werden müssen.
- **Rückmeldung:** welche Bedienelemente eine Bestätigung brauchen.
- **Budget:** was teuer ist und wie oft es läuft.

## Timing
| Dauer | Wofür |
|---|---|
| 100–150 ms | sofortige Rückmeldung (Klick, Schalter) |
| 150–300 ms | Zustandswechsel |
| 300–500 ms | Layout, Overlay, View Transition |
| 500–800 ms | inszenierter Auftritt |
| 2–3 s | Pixel-Einflug im Kopf (einmal, nicht bei jedem Abschnitt) |

Abgang ist schneller als Auftritt. Ankunft mit `cubic-bezier(0.16, 1, 0.3, 1)` (Ease-out-Expo). Lange Rückmeldung fühlt sich wie Verzögerung an.

## Material nach Bedeutung
- Zusammenhang: FLIP, View Transitions (`document.startViewTransition`, `view-transition-name`), Shared Element.
- Tiefe und Fokus: begrenzte Unschärfe, Filter, Schatten.
- Enthüllen: `clip-path`, Masken (`inset(0 0 100% 0)` → `inset(0)`).
- Energie: Farbe, Textur, Teilchen. Hier sitzt der Schwarm.
- Ein starkes Material reicht. Effekte nicht stapeln.

## Hover
Das gehoverte Element bleibt stehen, ein Kind bewegt sich: `.karte:hover .flaeche{transform:translateY(-2px)}`. Sonst rutscht es unter dem Zeiger weg und flackert. Vorschau-Hover verzögert nur das Erscheinen, nicht das Verschwinden.

## Technik
- CSS-Transitions für Zustände. Sie sind unterbrechbar, Keyframes nur für feste Sequenzen.
- Web Animations API für dynamische Werte. GSAP nur, wenn die Seite echtes Scrollytelling braucht (Pin, Scrub, Timeline), sonst ist es eine unnötige Abhängigkeit.
- Nur `transform` und `opacity` (und `clip-path`, `filter` in kleinen Flächen) animieren, keine Layout-Eigenschaften. `will-change` nur während der Animation setzen.
- Canvas- und Shader-Schleifen pausieren mit IntersectionObserver und `visibilitychange` (macht `pixel-schwarm.js` selbst).
- Standardzustand sichtbar: Wenn das Skript ausfällt, bleibt die Seite lesbar.

## Barrierefreiheit
- `prefers-reduced-motion: reduce` heißt weniger und sanftere Bewegung, nicht gar keine. Räumliche Bewegung fällt weg, Deckkraft- und Farbwechsel für Rückmeldungen bleiben. Der Schwarm zeigt dann sofort das fertige Bild.
- Nichts blinkt öfter als dreimal pro Sekunde (Glitch-Effekte kurz halten).
- Ton nie automatisch abspielen.

## Scroll-Rezepte (wenn der Scroll selbst Bedeutung trägt)
| Wunsch | Technik |
|---|---|
| „bleibt stehen, während sich etwas ändert“ | Pin plus Scrub-Timeline (GSAP ScrollTrigger `pin:true, scrub:1`) oder CSS `position:sticky` plus `animation-timeline: view()` |
| „Text leuchtet Wort für Wort auf“ | Wörter in `<span>`, Deckkraft per Scroll-Fortschritt |
| „wird von oben geboren“ | `clip-path: inset(0 0 100% 0)` → `inset(0)` |
| „Kreis öffnet sich“ | `clip-path: circle(0)` → `circle(150%)` |
| „Karten stapeln sich“ | sticky Karten mit wachsendem `top` |
| „Pixel setzen sich beim Scrollen zusammen“ | `data-pixel` (beim Sichtbarwerden) oder `data-pixel-steuerung="scroll"` (folgt dem Scroll, baut beim Verlassen ab) |
| „Hintergrund verwandelt sich von Abschnitt zu Abschnitt“ | Bühne: `data-pixel-buehne` plus `data-pixel-szene` |
| „Seite wechselt mit Effekt“ | `pixelSeite({uebergang:true})` (Pixelzellen) oder View Transitions für weiche Überblendung |

ScrollTrigger-Kurzform: `gsap.registerPlugin(ScrollTrigger); gsap.to(el,{…, scrollTrigger:{trigger:el, start:'top 80%', end:'bottom 20%', scrub:1}})`. `markers:true` nur beim Entwickeln. Immer `ScrollTrigger.matchMedia` oder `gsap.matchMedia()` mit `(prefers-reduced-motion: no-preference)` umschließen.

## Prüfen
Bewegung nie an einem Screenshot beurteilen. Mehrere Frames ziehen (vorher, erster Frame, Mitte, letzter, ruhend), einmal normal und einmal mit reduzierter Bewegung. Entfernt man eine Animation, muss etwas fehlen. Sonst fliegt sie raus.
