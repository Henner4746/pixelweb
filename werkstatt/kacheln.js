// Gemeinsamer Helfer der Galerie-Seiten: Kacheln versetzt starten, Abgang nach Plan (läuft auf der Aufnahme-Uhr).
// ?hell an der URL schaltet auf die helle Fassung (für <picture> im README).
document.documentElement.classList.toggle('hell', location.search.includes('hell'));
const plan = [];
function um(t, f) { plan.push([t, f]); }
(function lauf() { const T = performance.now(); for (const p of plan) if (!p[2] && T >= p[0]) { p[2] = 1; p[1](); } requestAnimationFrame(lauf); })();
function kachel(gitter, titel, text, optionen, start, abgang) {
  const k = document.createElement('div'); k.className = 'k';
  k.innerHTML = `<div class="f"><canvas></canvas></div><div class="l"><b>${titel}</b> ${text}</div>`;
  gitter.appendChild(k);
  um(start, () => { const s = pixelSchwarm(k.querySelector('canvas'), Object.assign({ schleife: false, maus: false, klick: false }, optionen)); um(start + abgang, () => s.abgang()); });
}
