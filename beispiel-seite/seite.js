// Eigene Datei statt Inline-Skript: läuft auch unter einer strengen CSP (script-src 'self').
pixelSeite({ stil: 'pixel', uebergang: { muster: 'diagonal' } });
pixelSchwarm(document.getElementById('terminal'), {
  stil: 'terminal', steuerung: 'sicht', szenen: [{ text: 'ASCII' }, { form: 'kugel' }],
});
pixelSchwarm(document.getElementById('regen'), {
  stil: 'regen', steuerung: 'sicht', szenen: [{ text: 'REGEN' }, { form: 'welle' }],
});
