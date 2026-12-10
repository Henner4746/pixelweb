# Webseite: Aufbau, Text, Fundament

## Landingpage (Modus Überzeugen)
Ein Angebot, ein Publikum, eine Hauptaktion.

**Erster Bildschirm:** Überschrift (Ergebnis und für wen), Unterzeile (wie, konkret), Hauptaktion (Verb plus was man bekommt), ein Beleg (Zahl, Stimme, Logo) und das Bild. Das Bild ist das echte Produkt oder der Schwarm, der es formt.

**Mitte:** Problem → Lösung, 3 bis 5 Nutzen mit Belegen direkt daneben, „So geht's“ in 3 Schritten (hier sind Nummern berechtigt), Stimmen und Fallbeispiel.

**Unten:** Fragen und Antworten (6 bis 12), Risiko nehmen (kostenlos testen, jederzeit kündbar), dieselbe Hauptaktion wie oben.

**Projektseite** (Henriks Fall, zum Beispiel Heimnetz oder BitDM): Erzählung statt Verkauf. Was es kann, wie es entstanden ist, was passiert, wenn etwas schiefgeht, mit echten Zahlen und Zeitleiste. Kapitelweise, jedes Kapitel mit einem Bild.

## Text
- Aus Sicht der Nutzer schreiben. Man verwaltet „Benachrichtigungen“, keine „Webhook-Konfiguration“.
- Aktiv, konkret, ohne Füllwörter: „Ruft dich an, wenn das Netz ausfällt“ statt „Leistungsstarke Überwachung“.
- Knöpfe sagen, was passiert, und das Wort zieht sich durch: „Veröffentlichen“ → Hinweis „Veröffentlicht“.
- Fehler nennen Problem und Ausweg, ohne Entschuldigung. Leere Zustände laden zum nächsten Schritt ein.
- Deutsch: Satzanfang groß, keine Anglizismen, wo es ein normales Wort gibt. Echte Anführungszeichen „…“.

## Bedienen-Seiten (Dashboard, App)
- Bekannte Muster vor Originalität. Die Marke steckt in Details: Zahlenformat, Fokusring, Leere-Zustände.
- Optimistische Updates mit Rückgängig-Hinweis statt Bestätigungsdialog (5 bis 8 s). Dialoge nur für Endgültiges.
- Zuletzt Bekanntes sofort zeigen, im Hintergrund nachladen. Skelette in der Form des fertigen Layouts.
- Bei vielen Aktionen eine Befehlspalette (Strg+K) und Tastenkürzel in Tooltips (`<kbd>`).
- Wahrscheinlich nächste Seite vorladen (Speculation Rules oder Prefetch bei Hover).

## Fundament (jede veröffentlichte Seite)
- `<title>` und `meta description`, `og:title/description/image` (1200×630, gern ein Standbild aus `pixel.py`), `twitter:card`.
- Favicon (SVG plus PNG 180 für Apple), `manifest` bei App-Charakter.
- 404-Seite in der Stimme der Seite mit Link nach Hause.
- HTTPS mit HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `frame-ancestors`. Auf henrik.click über nginx.
- Schriften selbst hosten (`woff2`, `font-display: swap`). Bilder in `aspect-ratio`-Kästen mit `loading="lazy"` und `decoding="async"`.
- Druckansicht und dunkler Modus, wenn der Inhalt danach verlangt.

## Swiss-Variante (wenn Henrik „ruhig, edel, Agentur“ will)
Raster mit 12 Spalten, eine Groteske, Typo als Architektur, ein einziger Akzent, viel Weißraum, Haarlinien nur, wo sie Information trennen. Für die volle Anleitung den Skill `swiss-design` dazuladen.
