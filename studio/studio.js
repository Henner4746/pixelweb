/* pixelweb Studio: Szenen anlegen, Regler drehen, live sehen, exportieren (PNG, GIF, Video, Baustein, Plan). Alles im Browser. */
(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const STILE = window.STILE;
  const FORMATE = {
    frei: { name: 'Frei' }, '16:9': { name: '16:9', w: 1920, h: 1080 }, '9:16': { name: '9:16', w: 1080, h: 1920 }, '1:1': { name: '1:1', w: 1080, h: 1080 },
    readme: { name: 'README', w: 980, h: 424 }, vorschau: { name: 'Vorschaubild', w: 1200, h: 630 },
  };
  const FORMEN = ['kugel', 'ring', 'spirale', 'welle', 'raster', 'knoten', 'helix'];
  const AUFTRITTE = ['vorn', 'oben', 'unten', 'seite', 'wirbel', 'strom', 'explosion', 'staub', 'druck'];
  const ABGAENGE = ['tiefe', 'wind', 'fallen', 'zerfall', 'wirbel', 'explosion', 'strom', 'oben', 'unten'];
  const WECHSEL = ['bogen', 'wirbel', 'strom', 'explosion', 'staub'];
  const BEREICHE = ['mitte', 'links', 'rechts', 'oben', 'unten'];
  const STIL_SCHLUESSEL = ['darstellung', 'auftritt', 'abgang', 'wechsel', 'spur', 'zelle', 'leuchten', 'fuellung', 'halbton'];
  const STIL_STANDARD = { darstellung: 'quadrat', auftritt: 'vorn', abgang: 'tiefe', wechsel: 'bogen', spur: 0.62, zelle: 4, leuchten: 0.6, fuellung: 0, halbton: false };

  // ------------------------------------------------------------------ Zustand
  let nr = 0;
  const neueSzene = (typ, werte) => ({ id: ++nr, typ, sz: {}, ...werte });
  function grundzustand() {
    return {
      stil: 'staub', format: 'frei', hintergrund: '#0b0e13', tinte: '#e8ecf1', bildfarben: false, abgangAmEnde: true, fps: 12,
      o: { ...STIL_STANDARD, ...STILE.staub, einflug: 2400, halten: 1600, wechselDauer: 1700, abgangDauer: 1500, unschaerfe: 0.6, atmen: true, raum: true, maus: 'weg', klick: 'welle' },
      szenen: [neueSzene('text', { text: 'PIXELWEB', unter: 'Teilchen, die Webseiten bauen' }), neueSzene('form', { form: 'knoten', wechsel: 'explosion' })],
    };
  }
  let Z = grundzustand();

  // Engine-Szene aus einem Eintrag (das sz-Objekt bleibt dasselbe, damit geladene Bilder/Modelle gecacht bleiben)
  function engineSzene(e) {
    const sz = e.sz;
    for (const k of Object.keys(sz)) if (!k.startsWith('_')) delete sz[k];
    if (e.typ === 'text') { sz.text = (e.text || ' ').replace(/\\n/g, '\n'); if (e.unter) sz.unter = e.unter; }
    else if (e.typ === 'form') sz.form = e.form || 'kugel';
    else if (e.typ === 'bild') { sz.bild = e.url; sz.kontrast = e.kontrast || 1.3; }
    else if (e.typ === 'modell') { sz.modell = e.datei || e.url; sz.modellName = e.name; sz.kippen = !!e.kippen; }
    if (e.bereich && e.bereich !== 'mitte') sz.bereich = e.bereich;
    if (e.wechsel) sz.wechsel = e.wechsel;
    return sz;
  }
  function engineOptionen(extra) {
    return Object.assign({}, Z.o, { farbe: Z.bildfarben ? 'bild' : Z.tinte, szenen: Z.szenen.map(engineSzene), steuerung: 'auto', schleife: true }, extra || {});
  }
  const zeitleiste = () => Z.o.einflug + (Z.szenen.length - 1) * (Z.o.halten + Z.o.wechselDauer) + Z.o.halten + (Z.abgangAmEnde ? Z.o.abgangDauer + 300 : 0);

  // ------------------------------------------------------------------ Vorschau
  let canvas = $('#vorschau'), schwarm = null;
  function vorschauStarten() {
    if (schwarm) schwarm.stopp();
    const neu = canvas.cloneNode(false); canvas.replaceWith(neu); canvas = neu;
    canvas.style.color = Z.tinte;
    schwarm = window.pixelSchwarm(canvas, engineOptionen());
  }
  let bauTimer = 0;
  function neuBauen() {
    clearTimeout(bauTimer);
    bauTimer = setTimeout(() => {
      if (!schwarm) return vorschauStarten();
      try { schwarm.umbauen(engineOptionen()); } catch (e) { vorschauStarten(); }
      merken();
    }, 180);
  }
  const LEICHT = new Set(['leuchten', 'unschaerfe', 'spur', 'atmen', 'maus', 'klick', 'halten', 'wechselDauer', 'einflug', 'abgangDauer', 'auftritt', 'abgang', 'wechsel', 'halbton']);
  function geaendert(k) {
    if (schwarm && LEICHT.has(k)) { schwarm.o[k] = Z.o[k]; merken(); return; }
    if (schwarm && k === 'tinte' && !Z.bildfarben) { schwarm.farbeSetzen(Z.tinte); canvas.style.color = Z.tinte; merken(); return; }
    if (k === 'hintergrund') { document.querySelector('.buehne').style.background = Z.hintergrund; merken(); return; }
    neuBauen();
  }

  // Format: Rahmen mit Seitenverhältnis in die Bühne einpassen
  function rahmenSetzen() {
    const f = FORMATE[Z.format], r = $('#rahmen'), b = $('#buehne').getBoundingClientRect();
    const breit = b.width - (innerWidth > 820 ? 48 : 24), hoch = b.height - (innerWidth > 820 ? 100 : 76);
    if (!f.w) { r.style.width = '100%'; r.style.height = '100%'; r.classList.remove('fest'); return; }
    const k = Math.min(breit / f.w, hoch / f.h);
    r.style.width = Math.floor(f.w * k) + 'px'; r.style.height = Math.floor(f.h * k) + 'px'; r.classList.add('fest');
  }
  new ResizeObserver(rahmenSetzen).observe($('#buehne'));
  function formateZeigen() {
    $('#formate').innerHTML = '';
    for (const [k, f] of Object.entries(FORMATE)) {
      const b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(k === Z.format)); b.textContent = f.name;
      b.onclick = () => { Z.format = k; formateZeigen(); rahmenSetzen(); merken(); };
      $('#formate').appendChild(b);
    }
  }

  // ------------------------------------------------------------------ Regler
  const opt = (werte, namen) => werte.map((w) => `<option value="${w}">${namen ? namen[w] || w : w}</option>`).join('');
  const DARSTELLUNG = { quadrat: 'Quadrate', punkt: 'Punkte', zeichen: 'ASCII-Zeichen', strich: 'Lichtstriche' };
  const FELDER = {
    aussehen: [
      { k: 'stil', name: 'Stil', typ: 'wahl', werte: Object.keys(STILE), z: 'Z' },
      { k: 'darstellung', name: 'Darstellung', typ: 'wahl', werte: Object.keys(DARSTELLUNG), namen: DARSTELLUNG },
      { k: 'zelle', name: 'Zellgröße', typ: 'zahl', min: 2, max: 14, schritt: 1, einheit: ' px' },
      { k: 'fuellung', name: 'Dichte', typ: 'zahl', min: 0, max: 4, schritt: 1, anzeige: (v) => (v ? v + '×' : 'auto') },
      { k: 'leuchten', name: 'Leuchten', typ: 'zahl', min: 0, max: 1.5, schritt: 0.05 },
      { k: 'unschaerfe', name: 'Tiefenunschärfe', typ: 'zahl', min: 0, max: 1, schritt: 0.05 },
      { k: 'spur', name: 'Nachleuchten', typ: 'zahl', min: 0, max: 0.9, schritt: 0.02 },
      { k: 'tinte', name: 'Farbe', typ: 'farbe', z: 'Z' },
      { k: 'bildfarben', name: 'Bildfarben', typ: 'schalter', z: 'Z', text: 'Farben aus Bildern und Modellen' },
      { k: 'hintergrund', name: 'Hintergrund', typ: 'farbe', z: 'Z' },
      { k: 'halbton', name: 'Halbton', typ: 'schalter', text: 'Punktgröße statt Helligkeit' },
      { k: 'raum', name: '3D', typ: 'schalter', text: 'Formen drehen, Text wiegt sich' },
      { k: 'atmen', name: 'Atmen', typ: 'schalter', text: 'Teilchen leben im Ruhezustand' },
    ],
    bewegung: [
      { k: 'auftritt', name: 'Auftritt', typ: 'wahl', werte: AUFTRITTE },
      { k: 'wechsel', name: 'Wechsel', typ: 'wahl', werte: WECHSEL },
      { k: 'abgang', name: 'Abgang', typ: 'wahl', werte: ABGAENGE },
      { k: 'einflug', name: 'Einflug', typ: 'zahl', min: 600, max: 6000, schritt: 100, anzeige: (v) => (v / 1000).toFixed(1) + ' s' },
      { k: 'halten', name: 'Halten', typ: 'zahl', min: 300, max: 6000, schritt: 100, anzeige: (v) => (v / 1000).toFixed(1) + ' s' },
      { k: 'wechselDauer', name: 'Wechseldauer', typ: 'zahl', min: 500, max: 5000, schritt: 100, anzeige: (v) => (v / 1000).toFixed(1) + ' s' },
      { k: 'maus', name: 'Maus', typ: 'wahl', werte: ['weg', 'an', 'aus'], namen: { weg: 'drückt weg', an: 'zieht an', aus: 'aus' } },
    ],
    exportfelder: [
      { k: 'abgangAmEnde', name: 'Abgang', typ: 'schalter', z: 'Z', text: 'am Ende wegfliegen lassen' },
      { k: 'fps', name: 'Bilder/s (GIF)', typ: 'zahl', z: 'Z', min: 6, max: 25, schritt: 1 },
    ],
  };
  const wert = (f) => (f.z ? Z[f.k] : f.k === 'maus' ? Z.o.maus || 'aus' : Z.o[f.k]);
  function setzen(f, v) {
    if (f.k === 'stil') return stilWaehlen(v);
    if (f.k === 'maus') v = v === 'aus' ? false : v;
    if (f.z) Z[f.k] = v; else Z.o[f.k] = v;
    geaendert(f.k === 'tinte' || f.k === 'hintergrund' ? f.k : f.k);
  }
  function stilWaehlen(name) {
    Z.stil = name;
    for (const k of STIL_SCHLUESSEL) Z.o[k] = STILE[name][k] != null ? STILE[name][k] : STIL_STANDARD[k];
    felderZeigen(); neuBauen();
  }
  function felderZeigen() {
    for (const [ort, liste] of Object.entries(FELDER)) {
      const box = document.getElementById(ort); box.innerHTML = '';
      for (const f of liste) {
        const id = 'f-' + f.k, w = wert(f), zeile = document.createElement('label');
        zeile.className = 'feld'; zeile.htmlFor = id;
        let innen = '';
        if (f.typ === 'wahl') innen = `<select id="${id}">${opt(f.werte, f.namen)}</select>`;
        else if (f.typ === 'zahl') innen = `<div class="regler"><input id="${id}" type="range" min="${f.min}" max="${f.max}" step="${f.schritt}"><output></output></div>`;
        else if (f.typ === 'farbe') innen = `<input id="${id}" type="color">`;
        else innen = `<span class="schalter"><input id="${id}" type="checkbox"><span>${f.text}</span></span>`;
        zeile.innerHTML = `<span>${f.name}</span>${innen}`;
        box.appendChild(zeile);
        const el = zeile.querySelector('#' + id), aus = zeile.querySelector('output');
        const zeigen = (v) => { if (aus) aus.textContent = f.anzeige ? f.anzeige(+v) : String(+v) + (f.einheit || ''); };
        if (f.typ === 'schalter') el.checked = !!w; else el.value = f.k === 'stil' ? Z.stil : w;
        zeigen(el.value);
        el.addEventListener(f.typ === 'zahl' || f.typ === 'farbe' ? 'input' : 'change', () => {
          const v = f.typ === 'schalter' ? el.checked : f.typ === 'zahl' ? +el.value : el.value;
          zeigen(v); setzen(f, v);
        });
      }
    }
  }

  // ------------------------------------------------------------------ Szenenliste
  const ICON = {
    hoch: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    runter: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12l7 7 7-7"/></svg>',
    weg: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    zeigen: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  };
  const ARTNAME = { text: 'Text', form: '3D-Form', bild: 'Bild', modell: '3D-Modell' };
  function szenenZeigen() {
    const ol = $('#szenen'); ol.innerHTML = '';
    Z.szenen.forEach((e, i) => {
      const li = document.createElement('li'); li.className = 'szene';
      let felder = '';
      if (e.typ === 'text') felder = `<input type="text" data-k="text" aria-label="Text" value="${esc(e.text || '')}" placeholder="Text (\\n für neue Zeile)"><input type="text" data-k="unter" aria-label="Unterzeile" value="${esc(e.unter || '')}" placeholder="Unterzeile (optional)">`;
      else if (e.typ === 'form') felder = `<select data-k="form" aria-label="Form">${opt(FORMEN)}</select>`;
      else if (e.typ === 'bild') felder = `<div class="hinweis">${esc(e.name || 'Bild')}</div><label class="feld"><span>Kontrast</span><div class="regler"><input type="range" data-k="kontrast" min="0.6" max="3" step="0.05"><output></output></div></label>`;
      else if (e.typ === 'modell') felder = `<div class="hinweis">${esc(e.name || 'Modell')}</div><span class="schalter"><input type="checkbox" data-k="kippen"><span>z zeigt nach oben (Scans, Splats)</span></span>`;
      li.innerHTML = `<div class="szene-kopf"><span class="nr">${i + 1}</span><span class="art">${ARTNAME[e.typ]}</span><span class="werkzeuge">
          <button type="button" class="mini" data-tu="zeigen" aria-label="Szene zeigen">${ICON.zeigen}</button>
          <button type="button" class="mini" data-tu="hoch" aria-label="nach oben"${i ? '' : ' disabled'}>${ICON.hoch}</button>
          <button type="button" class="mini" data-tu="runter" aria-label="nach unten"${i < Z.szenen.length - 1 ? '' : ' disabled'}>${ICON.runter}</button>
          <button type="button" class="mini" data-tu="weg" aria-label="Szene entfernen"${Z.szenen.length > 1 ? '' : ' disabled'}>${ICON.weg}</button></span></div>
        ${felder}
        <div class="felder"><label class="feld"><span>Platz</span><select data-k="bereich">${opt(BEREICHE)}</select></label>
        ${i ? `<label class="feld"><span>Wechsel hierhin</span><select data-k="wechsel"><option value="">wie oben</option>${opt(WECHSEL)}</select></label>` : ''}</div>`;
      ol.appendChild(li);
      for (const el of li.querySelectorAll('[data-k]')) {
        const k = el.dataset.k;
        if (el.type === 'checkbox') el.checked = !!e[k]; else el.value = e[k] != null ? e[k] : k === 'bereich' ? 'mitte' : k === 'kontrast' ? 1.3 : el.value;
        const aus = el.parentElement.querySelector('output'); if (aus) aus.textContent = (+el.value).toFixed(2);
        el.addEventListener(el.type === 'text' || el.type === 'range' ? 'input' : 'change', () => {
          e[k] = el.type === 'checkbox' ? el.checked : el.type === 'range' ? +el.value : el.value;
          if (aus) aus.textContent = (+el.value).toFixed(2);
          neuBauen();
        });
      }
      li.querySelector('.werkzeuge').addEventListener('click', (ev) => {
        const tu = ev.target.closest('button') && ev.target.closest('button').dataset.tu;
        if (tu === 'zeigen') { if (schwarm && schwarm.bereit) schwarm.zu(i); return; }
        if (tu === 'hoch' && i) [Z.szenen[i - 1], Z.szenen[i]] = [Z.szenen[i], Z.szenen[i - 1]];
        else if (tu === 'runter' && i < Z.szenen.length - 1) [Z.szenen[i + 1], Z.szenen[i]] = [Z.szenen[i], Z.szenen[i + 1]];
        else if (tu === 'weg' && Z.szenen.length > 1) Z.szenen.splice(i, 1);
        else return;
        szenenZeigen(); neuBauen();
      });
    });
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function dateiHinzu(datei) {
    const n = datei.name.toLowerCase();
    if (/\.(obj|ply|glb)$/.test(n)) Z.szenen.push(neueSzene('modell', { datei, name: datei.name, wechsel: 'wirbel', kippen: n.endsWith('.ply') }));
    else if (datei.type.startsWith('image/') || n.endsWith('.svg')) Z.szenen.push(neueSzene('bild', { url: URL.createObjectURL(datei), datei, name: datei.name, wechsel: 'strom' }));
    else return status(`„${datei.name}“ kenne ich nicht. Bilder, SVG, OBJ, PLY und GLB gehen.`);
    szenenZeigen(); neuBauen(); status(`„${datei.name}“ ist jetzt Szene ${Z.szenen.length}.`);
  }
  document.querySelector('[data-neu="text"]').onclick = () => { Z.szenen.push(neueSzene('text', { text: 'TEXT', wechsel: 'bogen' })); szenenZeigen(); neuBauen(); };
  document.querySelector('[data-neu="form"]').onclick = () => { Z.szenen.push(neueSzene('form', { form: FORMEN[Z.szenen.length % FORMEN.length], wechsel: 'wirbel' })); szenenZeigen(); neuBauen(); };
  $('#neuBild').onchange = (e) => { for (const f of e.target.files) dateiHinzu(f); e.target.value = ''; };
  $('#neuModell').onchange = (e) => { for (const f of e.target.files) dateiHinzu(f); e.target.value = ''; };
  // Ziehen und Ablegen auf die Bühne
  const buehne = $('#buehne'); let ziehTiefe = 0;
  buehne.addEventListener('dragenter', (e) => { e.preventDefault(); ziehTiefe++; $('#ablage').hidden = false; });
  buehne.addEventListener('dragover', (e) => e.preventDefault());
  buehne.addEventListener('dragleave', () => { if (--ziehTiefe <= 0) { ziehTiefe = 0; $('#ablage').hidden = true; } });
  buehne.addEventListener('drop', (e) => { e.preventDefault(); ziehTiefe = 0; $('#ablage').hidden = true; for (const f of e.dataTransfer.files) dateiHinzu(f); });
  $('#nochmal').onclick = () => { if (schwarm && schwarm.bereit) { schwarm.setze('einflug', 0); } };

  // ------------------------------------------------------------------ Status, Fortschritt
  const status = (t) => { $('#status').textContent = t; };
  const fortschritt = (p) => { const f = $('#fortschritt'); f.hidden = p == null; f.firstElementChild.style.width = ((p || 0) * 100).toFixed(1) + '%'; };
  const knoepfe = (an) => document.querySelectorAll('[data-export]').forEach((b) => (b.disabled = !an));
  function laden(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
  const groesse = (b) => (b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.round(b / 1024) + ' KB');
  const masse = () => { const f = FORMATE[Z.format]; if (f.w) return [f.w, f.h]; const r = $('#rahmen').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; };

  // Eine Export-Fläche in genauer Pixelgröße, die nur auf Zuruf malt
  async function exportSchwarm(w, h, uhr) {
    const c = document.createElement('canvas');
    c.style.cssText = `position:fixed;left:-${w + 100}px;top:0;width:${w}px;height:${h}px;color:${Z.tinte}`;
    document.body.appendChild(c);
    const s = window.pixelSchwarm(c, engineOptionen({ manuell: true, uhr, dpr: 1, maus: false, klick: false, schleife: false, halten: Z.o.halten, atmen: Z.o.atmen }));
    await s.geladen;
    return { s, c, weg: () => { s.stopp(); c.remove(); } };
  }
  function mischer(w, h) {
    const m = document.createElement('canvas'); m.width = w; m.height = h;
    const x = m.getContext('2d', { willReadFrequently: true });
    return { m, x, malen: (quelle) => { x.globalCompositeOperation = 'source-over'; x.fillStyle = Z.hintergrund; x.fillRect(0, 0, w, h); x.drawImage(quelle, 0, 0, w, h); } };
  }

  // ---------- PNG: Szene, die gerade in der Vorschau steht, mitten im Halten
  async function exportPng() {
    const [w, h] = masse(), k = schwarm && schwarm.lage ? (schwarm.lage.art === 'wechsel' ? schwarm.lage.b : schwarm.lage.k) || 0 : 0;
    let t = 0; const E = await exportSchwarm(w, h, () => t);
    const ziel = Z.o.einflug + k * (Z.o.halten + Z.o.wechselDauer) + Z.o.halten * 0.5;
    for (t = 0; t <= ziel; t += 1000 / 30) E.s.bild(t);
    const M = mischer(w, h); M.malen(E.c); E.weg();
    M.m.toBlob((b) => { laden(b, `pixelweb-${w}x${h}.png`); status(`Bild gespeichert: ${w} × ${h}, ${groesse(b.size)}.`); }, 'image/png');
  }

  // ---------- GIF: Bild für Bild mit angehaltener Uhr, eigener Kodierer
  async function exportGif() {
    const [w0, h0] = masse(), sk = Math.min(1, 980 / w0), w = Math.round(w0 * sk), h = Math.round(h0 * sk), fps = Z.fps;
    const dauer = zeitleiste(), n = Math.ceil((dauer / 1000) * fps);
    let t = 0; const E = await exportSchwarm(w, h, () => t), M = mischer(w, h);
    const pal = palette(), gif = new GifSchreiber(w, h, pal.farben, Math.round(100 / fps));
    let abg = false;
    for (let i = 0; i < n; i++) {
      t = (i * 1000) / fps;
      if (Z.abgangAmEnde && !abg && t >= dauer - Z.o.abgangDauer - 300) { E.s.abgang(); abg = true; }
      E.s.bild(t); M.malen(E.c);
      gif.bild(pal.index(M.x.getImageData(0, 0, w, h).data));
      if (i % 4 === 0) { fortschritt(i / n); status(`GIF: Bild ${i + 1} von ${n} …`); await new Promise((r) => setTimeout(r)); }
    }
    E.weg(); const b = gif.fertig(); fortschritt(null);
    laden(b, `pixelweb-${w}x${h}.gif`);
    status(`GIF gespeichert: ${w} × ${h}, ${n} Bilder, ${groesse(b.size)}. Für kleinere Dateien: weniger Bilder/s, kürzer halten oder pixel statt Leucht-Stil.`);
  }
  function palette() {
    const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), bg = hex(Z.hintergrund), ink = hex(Z.tinte);
    if (!Z.bildfarben) {   // 32 Stufen zwischen Hintergrund und Tinte
      const farben = []; for (let i = 0; i < 32; i++) farben.push(bg.map((b, c) => Math.round(b + (ink[c] - b) * (i / 31))));
      const lb = bg[0] * 0.3 + bg[1] * 0.59 + bg[2] * 0.11, li = ink[0] * 0.3 + ink[1] * 0.59 + ink[2] * 0.11, d = li - lb || 1;
      return { farben, index: (px) => { const out = new Uint8Array(px.length / 4); for (let i = 0, j = 0; i < px.length; i += 4, j++) { const t = ((px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11) - lb) / d; out[j] = t <= 0 ? 0 : t >= 1 ? 31 : Math.round(t * 31); } return out; } };
    }
    const farben = []; for (let r = 0; r < 6; r++) for (let g = 0; g < 6; g++) for (let b = 0; b < 6; b++) farben.push([r * 51, g * 51, b * 51]);
    for (let i = 0; i < 40; i++) farben.push([Math.round(i * 6.4), Math.round(i * 6.4), Math.round(i * 6.4)]);
    return { farben, index: (px) => { const out = new Uint8Array(px.length / 4); for (let i = 0, j = 0; i < px.length; i += 4, j++) { const r = px[i], g = px[i + 1], b = px[i + 2]; if (Math.abs(r - g) < 10 && Math.abs(g - b) < 10) out[j] = 216 + Math.min(39, Math.round(((r + g + b) / 3) / 6.4)); else out[j] = Math.round(r / 51) * 36 + Math.round(g / 51) * 6 + Math.round(b / 51); } return out; } };
  }
  class GifSchreiber {
    constructor(w, h, farben, verz) {
      this.w = w; this.h = h; this.verz = verz; this.teile = [];
      let bits = 1; while ((1 << bits) < farben.length) bits++;
      this.bits = Math.max(2, bits); const n = 1 << this.bits;
      const kopf = [71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8, 0x80 | 0x70 | (this.bits - 1), 0, 0];
      for (let i = 0; i < n; i++) { const f = farben[i] || [0, 0, 0]; kopf.push(f[0], f[1], f[2]); }
      kopf.push(0x21, 0xff, 11, ...'NETSCAPE2.0'.split('').map((c) => c.charCodeAt(0)), 3, 1, 0, 0, 0);   // Endlosschleife
      this.teile.push(new Uint8Array(kopf));
    }
    bild(ix) {
      const w = this.w, h = this.h, v = this.verz;
      this.teile.push(new Uint8Array([0x21, 0xf9, 4, 0, v & 255, v >> 8, 0, 0, 0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0, this.bits]));
      this.teile.push(lzw(ix, this.bits));
    }
    fertig() { this.teile.push(new Uint8Array([0x3b])); return new Blob(this.teile, { type: 'image/gif' }); }
  }
  function lzw(ix, minCode) {   // GIF-LZW, Unterblöcke zu 255 Byte
    const klar = 1 << minCode, ende = klar + 1, aus = []; let block = [], cur = 0, sh = 0, groesse = minCode + 1, naechster = ende + 1, tab = new Map();
    const raus = (c) => { cur |= c << sh; sh += groesse; while (sh >= 8) { block.push(cur & 255); cur >>>= 8; sh -= 8; if (block.length === 255) { aus.push(255, ...block); block = []; } } };
    raus(klar);
    let vor = ix[0];
    for (let i = 1; i < ix.length; i++) {
      const k = ix[i], sch = (vor << 8) | k, c = tab.get(sch);
      if (c !== undefined) { vor = c; continue; }
      raus(vor);
      if (naechster === 4096) { raus(klar); naechster = ende + 1; groesse = minCode + 1; tab = new Map(); }
      else { if (naechster >= (1 << groesse)) groesse++; tab.set(sch, naechster++); }
      vor = k;
    }
    raus(vor); raus(ende);
    if (sh > 0) block.push(cur & 255);
    if (block.length) aus.push(block.length, ...block);
    aus.push(0);
    return new Uint8Array(aus);
  }

  // ---------- Video: in Echtzeit aufnehmen (MP4, wenn der Browser es kann, sonst WebM)
  async function exportVideo() {
    if (!window.MediaRecorder) return status('Dieser Browser kann keine Videos aufnehmen.');
    const [w, h] = masse(), dauer = zeitleiste();
    const typ = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => MediaRecorder.isTypeSupported(t));
    let t = 0; const E = await exportSchwarm(w, h, () => t), M = mischer(w, h);
    const strom = M.m.captureStream(30), rec = new MediaRecorder(strom, { mimeType: typ, videoBitsPerSecond: Math.round(w * h * 30 * 0.12) }), stuecke = [];
    rec.ondataavailable = (e) => e.data.size && stuecke.push(e.data);
    const fertig = new Promise((r) => (rec.onstop = r));
    rec.start(250);
    const t0 = performance.now(); let abg = false;
    await new Promise((weiter) => {
      const schritt = () => {
        t = performance.now() - t0;
        if (Z.abgangAmEnde && !abg && t >= dauer - Z.o.abgangDauer - 300) { E.s.abgang(); abg = true; }
        E.s.bild(t); M.malen(E.c); fortschritt(t / dauer); status(`Video läuft mit: ${(t / 1000).toFixed(1)} von ${(dauer / 1000).toFixed(1)} s`);
        if (t < dauer) requestAnimationFrame(schritt); else weiter();
      };
      requestAnimationFrame(schritt);
    });
    rec.stop(); await fertig; E.weg(); fortschritt(null);
    const b = new Blob(stuecke, { type: typ.split(';')[0] });
    laden(b, `pixelweb-${w}x${h}.${typ.includes('mp4') ? 'mp4' : 'webm'}`);
    status(`Video gespeichert: ${w} × ${h}, ${(dauer / 1000).toFixed(1)} s, ${groesse(b.size)}${typ.includes('mp4') ? '' : '. Dein Browser kann kein MP4 aufnehmen, darum WebM.'}`);
  }

  // ---------- Baustein und Plan
  function plainOptionen(dateinamen) {
    const o = engineOptionen(); delete o.steuerung;
    o.szenen = Z.szenen.map((e) => {
      const sz = { ...engineSzene(e) }; for (const k of Object.keys(sz)) if (k.startsWith('_')) delete sz[k];
      if (e.typ === 'bild') sz.bild = dateinamen ? e.name : e.name;
      if (e.typ === 'modell') { sz.modell = e.name; delete sz.modellName; }
      return sz;
    });
    for (const k of ['uhr', 'manuell', 'fertig']) delete o[k];
    return o;
  }
  function exportBaustein() {
    const o = plainOptionen(true), [w, h] = masse(), id = 'pixelweb-' + Date.now().toString(36);
    const js = `pixelSchwarm(document.getElementById('${id}'), ${JSON.stringify(o, null, 2)});\n`;
    const html = `<!-- pixelweb-Baustein: pixelweb.js und ${id}.js neben die Seite legen${Z.szenen.some((e) => e.typ === 'bild' || e.typ === 'modell') ? ', dazu die Dateien: ' + Z.szenen.filter((e) => e.name).map((e) => e.name).join(', ') : ''} -->\n` +
      `<canvas id="${id}" aria-hidden="true" style="display:block;width:100%;aspect-ratio:${w}/${h};color:${Z.tinte};background:${Z.hintergrund}"></canvas>\n` +
      `<script src="pixelweb.js"></script>\n<script src="${id}.js"></script>\n`;
    laden(new Blob([html], { type: 'text/html' }), `${id}.html`);
    laden(new Blob([js], { type: 'text/javascript' }), `${id}.js`);
    if (navigator.clipboard) navigator.clipboard.writeText(html).catch(() => {});
    status('Baustein gespeichert (HTML und JS) und das HTML liegt in der Zwischenablage. Ohne Inline-Skript, läuft auch unter strenger CSP.');
  }
  function exportPlan() {
    const [w, h] = masse(), dauer = zeitleiste();
    const plan = { breite: w, hoehe: h, fps: Z.fps, dauer: +(dauer / 1000).toFixed(2), stufen: 8, optionen: plainOptionen(true) };
    if (Z.abgangAmEnde) plan.aktionen = [{ t: +((dauer - Z.o.abgangDauer - 300) / 1000).toFixed(2), tu: 'abgang' }];
    laden(new Blob([JSON.stringify(plan, null, 1)], { type: 'application/json' }), 'pixelweb-plan.json');
    status('Plan gespeichert. Im Repo: python scripts/aufnahme.py pixelweb-plan.json docs/bilder/name ergibt WebP dunkel und hell.');
  }

  const EXPORTE = { png: exportPng, gif: exportGif, video: exportVideo, baustein: exportBaustein, plan: exportPlan };
  document.querySelectorAll('[data-export]').forEach((b) => (b.onclick = async () => {
    knoepfe(false);
    try { await EXPORTE[b.dataset.export](); } catch (e) { console.error(e); status('Export fehlgeschlagen: ' + e.message); fortschritt(null); }
    knoepfe(true);
  }));

  // ------------------------------------------------------------------ Speichern, Laden, Teilen
  function alsDaten(mitDateien) {
    return Promise.all(Z.szenen.map(async (e) => {
      const d = { typ: e.typ, text: e.text, unter: e.unter, form: e.form, bereich: e.bereich, wechsel: e.wechsel, kontrast: e.kontrast, kippen: e.kippen, name: e.name };
      if (mitDateien && e.typ === 'bild' && e.datei && e.datei.size < 4e6) d.daten = await new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(e.datei); });
      return d;
    })).then((szenen) => ({ version: 1, stil: Z.stil, format: Z.format, hintergrund: Z.hintergrund, tinte: Z.tinte, bildfarben: Z.bildfarben, abgangAmEnde: Z.abgangAmEnde, fps: Z.fps, o: Z.o, szenen }));
  }
  function ausDaten(d) {
    const z = grundzustand();
    Object.assign(z, { stil: d.stil, format: d.format, hintergrund: d.hintergrund, tinte: d.tinte, bildfarben: d.bildfarben, abgangAmEnde: d.abgangAmEnde, fps: d.fps || 12 });
    z.o = Object.assign(z.o, d.o || {});
    z.szenen = (d.szenen || []).filter((s) => s.typ === 'text' || s.typ === 'form' || (s.typ === 'bild' && s.daten)).map((s) => neueSzene(s.typ, { ...s, url: s.daten }));
    if (!z.szenen.length) z.szenen = grundzustand().szenen;
    return z;
  }
  let merkTimer = 0;
  function merken() { clearTimeout(merkTimer); merkTimer = setTimeout(() => alsDaten(false).then((d) => { try { localStorage.setItem('pixelweb-studio', JSON.stringify(d)); } catch (e) { /* voll */ } }), 400); }
  $('#speichern').onclick = async () => { laden(new Blob([JSON.stringify(await alsDaten(true))], { type: 'application/json' }), 'pixelweb-projekt.json'); status('Projekt gespeichert. 3D-Modelle sind nicht enthalten, die ziehst du beim Öffnen erneut hinein.'); };
  $('#oeffnen').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { Z = ausDaten(JSON.parse(await f.text())); allesZeigen(); vorschauStarten(); status(`„${f.name}“ geöffnet.`); } catch (err) { status('Die Datei ist kein pixelweb-Projekt.'); } e.target.value = ''; };
  $('#teilen').onclick = async () => {
    const d = await alsDaten(false); d.szenen = d.szenen.filter((s) => s.typ === 'text' || s.typ === 'form');
    const url = location.origin + location.pathname + '#p=' + btoa(unescape(encodeURIComponent(JSON.stringify(d))));
    try { await navigator.clipboard.writeText(url); status('Link kopiert. Eigene Bilder und Modelle sind darin nicht enthalten.'); } catch (e) { status(url); }
  };
  $('#zuruecksetzen').onclick = () => { Z = grundzustand(); allesZeigen(); vorschauStarten(); merken(); status('Zurückgesetzt.'); };

  function allesZeigen() { formateZeigen(); felderZeigen(); szenenZeigen(); rahmenSetzen(); document.querySelector('.buehne').style.background = Z.hintergrund; }

  // Start: Link > gespeicherter Stand > Grundzustand
  try {
    const h = location.hash.match(/#p=(.+)/);
    if (h) Z = ausDaten(JSON.parse(decodeURIComponent(escape(atob(h[1])))));
    else { const g = localStorage.getItem('pixelweb-studio'); if (g) Z = ausDaten(JSON.parse(g)); }
  } catch (e) { Z = grundzustand(); }
  allesZeigen();
  vorschauStarten();
})();
