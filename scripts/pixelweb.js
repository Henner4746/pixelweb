/* pixelweb.js — Teilchen, die einfliegen und eine ganze Seite bauen. Ohne Abhängigkeiten.

   1) pixelSchwarm(canvas, optionen)    ein Schwarm in einer Canvas (Kopf, Kapitel, Deko)
   2) pixelSeite(optionen)              verdrahtet die ganze Seite über data-Attribute:
        <canvas data-pixel-buehne>                     feste Bühne hinter der Seite …
        <section data-pixel-szene="text:HEIMNETZ|repariert sich">   … morpht beim Scrollen zur Szene des Abschnitts
        <h2 data-pixel data-pixel-auftritt="wirbel">   Überschrift setzt sich aus Pixeln zusammen, wird dann echte Schrift
        <figure data-pixel><img …></figure>           Bild setzt sich zusammen, dann echtes Bild
        <span data-pixel="scramble">                   Zeichen-Scramble (Zahlen, Labels)
        pixelSeite({ uebergang: true })                Pixel-Seitenwechsel bei internen Links
   3) pixelUebergang(optionen)          nur der Seitenwechsel

   Stile (Grundmischung, einzeln überschreibbar):  pixel · staub · galaxie · terminal · halbton · regen · funken · druck
   darstellung: quadrat | punkt | zeichen | strich      farbe: CSS-Farbe | 'bild' (Farben aus dem Bild) | null (= CSS color)
   auftritt:    vorn | oben | unten | seite | wirbel | strom | explosion | staub | druck
   abgang:      tiefe | wind | fallen | zerfall | explosion | (jeder Auftritt rückwärts)
   wechsel:     bogen | wirbel | strom | explosion | staub
   steuerung:   auto (Zeitplan) | sicht (startet beim Sichtbarwerden) | scroll (folgt der Scrollposition)
   maus: weg | an | false     klick: welle | false
   Szenen: {text, unter, schrift, ausrichtung} · {bild, kontrast, schwelle, passen} · {form: ring|kugel|raster|welle|spirale}
           · {pfad: 'M…', box:[w,h], strich} · {punkte:[[x,y,hell]…]} · {element}   – jede mit bereich: mitte|links|rechts|oben|unten|[x,y,w,h]
   prefers-reduced-motion → fertige Bilder ohne Bewegung, Überschriften/Bilder bleiben normal. */
(function (g) {
  'use strict';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const aus = (t) => 1 - Math.pow(1 - t, 4);
  const inaus = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const zurueck = (t) => 1 + 2.7 * Math.pow(t - 1, 3) + 1.7 * Math.pow(t - 1, 2);
  const glatt = (t) => t * t * (3 - 2 * t);
  const MQ = g.matchMedia ? g.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const ruhig = () => MQ.matches;
  function hash(a, b) { let h = (a * 374761393 + b * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  function rausch(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  const FELD = [0, 0];
  function wirbelfeld(x, y) {   // Curl-Rauschen: Strömung ohne Klumpen
    const e = 0.05;
    FELD[0] = (rausch(x, y + e) - rausch(x, y - e)) / (2 * e);
    FELD[1] = -(rausch(x + e, y) - rausch(x - e, y)) / (2 * e);
    return FELD;
  }

  const STILE = {
    pixel: { darstellung: 'quadrat', auftritt: 'vorn', abgang: 'tiefe', wechsel: 'bogen', spur: 0.62 },
    staub: { darstellung: 'punkt', auftritt: 'strom', abgang: 'wind', wechsel: 'strom', spur: 0.78, zelle: 3 },
    galaxie: { darstellung: 'punkt', auftritt: 'wirbel', abgang: 'wirbel', wechsel: 'wirbel', spur: 0.86, zelle: 4 },
    terminal: { darstellung: 'zeichen', auftritt: 'druck', abgang: 'zerfall', wechsel: 'staub', spur: 0, zelle: 9 },
    halbton: { darstellung: 'punkt', auftritt: 'staub', abgang: 'zerfall', wechsel: 'explosion', spur: 0, zelle: 6, halbton: true },
    regen: { darstellung: 'strich', auftritt: 'oben', abgang: 'fallen', wechsel: 'bogen', spur: 0.55 },
    funken: { darstellung: 'strich', auftritt: 'explosion', abgang: 'explosion', wechsel: 'explosion', spur: 0.8 },
    druck: { darstellung: 'quadrat', auftritt: 'druck', abgang: 'zerfall', wechsel: 'staub', spur: 0.3 },
  };
  const STANDARD = {
    zelle: 4, darstellung: 'quadrat', farbe: null, grund: null, spur: 0.62, stufen: 8, halbton: false,
    auftritt: 'vorn', abgang: 'tiefe', wechsel: 'bogen', einflug: 2600, halten: 2200, wechselDauer: 1800, abgangDauer: 1600,
    steuerung: 'auto', schleife: true, maus: 'weg', klick: 'welle', radius: 70, max: 12000, zeichen: ' .:-=+*#%@',
    schrift: '900 1px system-ui, sans-serif', unterSchrift: '600 1px ui-monospace, Consolas, monospace',
    szenen: [], ursprung: null, fertig: null,
  };

  // ------------------------------------------------------------------ Szenen abtasten
  const setPx = (f, px) => (/\d+(\.\d+)?px/.test(f) ? f.replace(/\d+(\.\d+)?px/, px + 'px') : px + 'px ' + f);
  const BEREICHE = { mitte: [0, 0, 1, 1], links: [0, 0, 0.5, 1], rechts: [0.5, 0, 0.5, 1], oben: [0, 0, 1, 0.5], unten: [0, 0.5, 1, 0.5] };
  const bilder = new Map();
  function bildLaden(src) {
    if (typeof src !== 'string') return Promise.resolve(src);
    if (!bilder.has(src)) bilder.set(src, new Promise((ok) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; }));
    return bilder.get(src);
  }

  function formPunkte(name, n) {
    const a = [];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      if (name === 'kugel') {
        const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996;
        a.push([0.5 + Math.cos(th) * r * 0.42, 0.5 + y * 0.42, 0.2 + 0.8 * (Math.sin(th) * r + 1) / 2]);
      } else if (name === 'raster') {
        const k = Math.ceil(Math.sqrt(n)), x = (i % k) / (k - 1), y = Math.floor(i / k) / (k - 1);
        a.push([0.1 + x * 0.8, 0.1 + y * 0.8, clamp(1.2 - Math.hypot(x - 0.5, y - 0.5) * 1.8, 0.15, 1)]);
      } else if (name === 'welle') {
        const z = i % 9, x = Math.floor(i / 9) / (n / 9);
        a.push([0.04 + x * 0.92, 0.5 + (z - 4) * 0.05 + Math.sin(x * Math.PI * 3 + z * 0.45) * 0.1, 1 - Math.abs(z - 4) / 5]);
      } else if (name === 'spirale') {
        const w = t * Math.PI * 12, r = 0.04 + t * 0.42;
        a.push([0.5 + Math.cos(w) * r, 0.5 + Math.sin(w) * r, 0.4 + t * 0.6]);
      } else {   // ring
        const w = t * Math.PI * 2, r = 0.38 + (i % 3) * 0.014;
        a.push([0.5 + Math.cos(w) * r, 0.5 + Math.sin(w) * r, 0.6 + (i % 3) * 0.2]);
      }
    }
    return a;
  }

  // Zeichnet eine Szene in einen Raster-Kontext (Koordinaten in CSS-px, Raster = 1 Zelle pro Pixel).
  function szeneZeichnen(x, sz, R, o, herkunft) {
    const [rx, ry, rw, rh] = R;
    x.fillStyle = '#fff'; x.strokeStyle = '#fff';
    if (sz.text != null) {
      const zeilen = String(sz.text).split('\n'), font = sz.schrift || o.schrift, unter = sz.unter;
      const ausr = sz.ausrichtung || 'mitte';
      x.textAlign = ausr === 'links' ? 'left' : ausr === 'rechts' ? 'right' : 'center'; x.textBaseline = 'middle';
      const ax = ausr === 'links' ? rx + rw * 0.04 : ausr === 'rechts' ? rx + rw * 0.96 : rx + rw / 2;
      x.font = setPx(font, 100);
      const w = Math.max(...zeilen.map((z) => x.measureText(z).width)) || 1;
      const h1 = Math.min(rh * (unter ? 0.6 : 0.8) / zeilen.length / 1.04, (rw * 0.92) / w * 100, sz.groesse || 1e9);
      x.font = setPx(font, h1);
      let y = ry + rh / 2 - (zeilen.length * h1 * 1.04 + (unter ? h1 * 0.55 : 0)) / 2 + h1 / 2;
      for (const z of zeilen) { x.fillText(z, ax, y); y += h1 * 1.04; }
      if (unter) {
        const f2 = sz.unterSchrift || o.unterSchrift;
        x.font = setPx(f2, 100);
        const h2 = Math.min(h1 * 0.3, (rw * 0.9) / (x.measureText(unter).width || 1) * 100);
        if (h2 < o.zelle * 5) return;   // unter ~5 Zellen unlesbar → Unterzeile weglassen
        x.font = setPx(f2, h2); x.globalAlpha = 0.7;
        x.fillText(unter, ax, y - h1 * 0.1 + h2 * 0.8); x.globalAlpha = 1;
      }
    } else if (sz.bild) {
      const im = sz._bild;
      if (!im || !im.width) return;
      const k = sz.passen === 'cover' || sz.passen === 'fuellen' ? Math.max(rw / im.width, rh / im.height) : Math.min(rw / im.width, rh / im.height) * 0.96;
      const w = im.width * k, h = im.height * k;
      x.save(); x.beginPath(); x.rect(rx, ry, rw, rh); x.clip();
      x.filter = `${o.farbe === 'bild' ? '' : 'grayscale(1) '}contrast(${sz.kontrast || 1.3})`;
      x.drawImage(im, rx + (rw - w) / 2, ry + (rh - h) / 2, w, h);
      x.restore();
    } else if (sz.pfad) {
      const [bw, bh] = sz.box || [100, 100], k = Math.min(rw / bw, rh / bh) * 0.9;
      x.save(); x.translate(rx + (rw - bw * k) / 2, ry + (rh - bh * k) / 2); x.scale(k, k);
      const p = new Path2D(sz.pfad);
      if (sz.strich) { x.lineWidth = sz.strich / k; x.stroke(p); } else x.fill(p);
      x.restore();
    } else if (sz.element) {
      const el = sz.element, cs = getComputedStyle(el), gross = cs.textTransform === 'uppercase';
      x.font = cs.font; x.textAlign = 'left'; x.textBaseline = 'middle';
      if ('letterSpacing' in x) x.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
      const gang = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), r = document.createRange();
      for (let n = gang.nextNode(); n; n = gang.nextNode()) {
        const t = n.nodeValue;
        for (const m of t.matchAll(/\S+/g)) {
          r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
          const q = r.getClientRects()[0];
          if (!q) continue;
          const elCs = getComputedStyle(n.parentElement);
          x.font = elCs.font;
          x.fillText(gross ? m[0].toUpperCase() : m[0], q.left - herkunft[0], q.top + q.height / 2 - herkunft[1]);
        }
      }
    }
  }

  function abtasten(sz, W, H, o, herkunft) {
    const z = o.zelle, GW = Math.max(1, Math.floor(W / z)), GH = Math.max(1, Math.floor(H / z));
    let name = sz.bereich || 'mitte';
    if (W < 700 && (name === 'links' || name === 'rechts')) name = 'unten';   // Handy: Szene unter den Text
    const b = Array.isArray(name) ? name : BEREICHE[name] || BEREICHE.mitte;
    const R = [b[0] * W, b[1] * H, b[2] * W, b[3] * H];
    const X = [], Y = [], V = [], F = [];
    if (sz.form || sz.punkte) {   // Punkte direkt, auf Zellen eingerastet
      const m = Math.min(R[2], R[3]);
      const pts = sz.punkte || formPunkte(sz.form, sz.anzahl || Math.round((R[2] * R[3]) / (z * z) * 0.18));
      for (const [px, py, v] of pts) {
        X.push((Math.floor((R[0] + R[2] / 2 + (px - 0.5) * m) / z) + 0.5) * z);
        Y.push((Math.floor((R[1] + R[3] / 2 + (py - 0.5) * m) / z) + 0.5) * z);
        V.push(v == null ? 1 : v); F.push(0xffffff);
      }
    } else {
      const c = document.createElement('canvas'); c.width = GW; c.height = GH;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.setTransform(1 / z, 0, 0, 1 / z, 0, 0);
      szeneZeichnen(x, sz, R, o, herkunft || [0, 0]);
      let d;
      try { d = x.getImageData(0, 0, GW, GH).data; } catch (e) { d = new Uint8ClampedArray(GW * GH * 4); }
      const bild = !!sz.bild, schwelle = sz.schwelle != null ? sz.schwelle : bild ? 40 : 90, st = o.stufen - 1;
      for (let yy = 0; yy < GH; yy++) for (let xx = 0; xx < GW; xx++) {
        const k = (yy * GW + xx) * 4, al = d[k + 3] / 255;
        const v = bild ? ((d[k] + d[k + 1] + d[k + 2]) / 3) * al : d[k + 3] * (d[k] / 255);
        if (v <= schwelle) continue;
        X.push((xx + 0.5) * z); Y.push((yy + 0.5) * z);
        V.push(Math.max(1, Math.round((v / 255) * st)) / st * (sz.hell || 1));
        F.push(o.farbe === 'bild' && bild ? (d[k] << 16) | (d[k + 1] << 8) | d[k + 2] : 0xffffff);
      }
    }
    return { X, Y, V, F, n: X.length };
  }

  // ------------------------------------------------------------------ gemeinsame Schleife, Zeiger, Sichtbarkeit
  const alle = new Set();
  let raf = 0;
  const zeiger = { x: -1e9, y: -1e9 };
  function lauf(jetzt) {
    raf = 0;
    let mehr = false;
    for (const s of alle) if (s.tick(jetzt)) mehr = true;
    if (mehr) raf = requestAnimationFrame(lauf);
  }
  const wecken = () => { if (!raf) raf = requestAnimationFrame(lauf); };
  let verdrahtet = false;
  function verdrahten() {
    if (verdrahtet) return;
    verdrahtet = true;
    addEventListener('pointermove', (e) => { zeiger.x = e.clientX; zeiger.y = e.clientY; wecken(); }, { passive: true });
    document.addEventListener('pointerleave', () => { zeiger.x = zeiger.y = -1e9; });
    addEventListener('pointerdown', (e) => { for (const s of alle) s.welle(e.clientX, e.clientY); wecken(); }, { passive: true });
    addEventListener('scroll', wecken, { passive: true });
    document.addEventListener('visibilitychange', wecken);
  }
  const io = typeof IntersectionObserver !== 'undefined' ? new IntersectionObserver((es) => {
    for (const e of es) { const s = e.target.__pw; if (s) { s.sichtbar = e.isIntersecting; s.anteil = e.intersectionRatio; } }
    wecken();
  }, { threshold: [0, 0.15, 0.35, 0.6] }) : null;

  // ------------------------------------------------------------------ der Schwarm
  class Schwarm {
    constructor(canvas, opt) {
      const o = Object.assign({}, STANDARD, STILE[opt.stil] || {}, opt);
      if (typeof opt.wechsel === 'number') { o.wechselDauer = opt.wechsel; o.wechsel = (STILE[opt.stil] || STANDARD).wechsel; }
      this.c = canvas; this.ctx = canvas.getContext('2d'); this.o = o;
      this.sichtbar = !io; this.anteil = io ? 0 : 1; this.aus = false; this.bereit = false;
      this.lage = { art: 'leer', k: 0, T: 0, t0: 0 };
      this.R = new Float64Array(6);
      this.herkunft = null;   // für Element-Szenen: Canvas-Ursprung in Client-Koordinaten
      canvas.__pw = this;
      canvas.setAttribute('aria-hidden', 'true');
      verdrahten();
      alle.add(this);
      if (io) io.observe(canvas);
      this.ro = new ResizeObserver(() => { clearTimeout(this.rz); this.rz = setTimeout(() => this.bereit && this.messen(), 150); });
      this.ro.observe(canvas);
      Promise.all([...o.szenen.filter((s) => s.bild).map((s) => bildLaden(s.bild).then((im) => (s._bild = im))), document.fonts ? document.fonts.ready : 0])
        .then(() => { if (this.aus) return; this.messen(); this.bereit = true; this.starten(); });
    }

    messen() {
      const o = this.o, r = this.c.getBoundingClientRect();
      this.dpr = Math.min(2, g.devicePixelRatio || 1);
      this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      if (!o.farbeFest) this.farbe = o.farbe && o.farbe !== 'bild' ? o.farbe : getComputedStyle(this.c).color || '#e6edf3';
      const her = [r.left, r.top];
      const proben = o.szenen.map((sz) => abtasten(sz, this.W, this.H, o, her));
      let N = Math.min(o.max, Math.max(1, ...proben.map((p) => p.n)));
      if (!this.N || this.N !== N) {
        this.N = N;
        const f = () => new Float32Array(N);
        this.seed = f(); this.ax = f(); this.ay = f(); this.h1 = f(); this.h2 = f();
        this.ox = f(); this.oy = f(); this.vx = f(); this.vy = f(); this.px = f(); this.py = f();
        for (let j = 0; j < N; j++) {
          this.seed[j] = Math.random(); this.ax[j] = Math.random() * 2 - 1; this.ay[j] = Math.random() * 2 - 1;
          this.h1[j] = Math.random(); this.h2[j] = Math.random(); this.px[j] = NaN;
        }
      }
      // Jede Szene: N Ziele, nach x sortiert → Teilchen j hat in jeder Szene Rang j (Wechsel wischt von links nach rechts).
      this.TX = []; this.TY = []; this.TV = []; this.TF = [];
      for (const p of proben) {
        const idx = [];
        if (p.n > N) { for (let i = 0; i < p.n; i++) idx.push(i); for (let i = p.n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; } idx.length = N; }
        else { for (let i = 0; i < N; i++) idx.push(i < p.n ? i : (Math.random() * p.n) | 0); }
        const key = idx.map((i) => (p.n ? p.X[i] : Math.random() * this.W) + (Math.random() - 0.5) * o.zelle * 4);
        const ord = idx.map((_, i) => i).sort((a, b) => key[a] - key[b]);
        const tx = new Float32Array(N), ty = new Float32Array(N), tv = new Float32Array(N), tf = new Uint32Array(N);
        for (let j = 0; j < N; j++) {
          const i = idx[ord[j]];
          if (p.n) { tx[j] = p.X[i]; ty[j] = p.Y[i]; tv[j] = p.V[i]; tf[j] = p.F[i]; }
          else { tx[j] = Math.random() * this.W; ty[j] = Math.random() * this.H; tv[j] = 0; tf[j] = 0xffffff; }
        }
        this.TX.push(tx); this.TY.push(ty); this.TV.push(tv); this.TF.push(tf);
      }
      if (ruhig() || this.lage.art === 'halten') { this.ctx.clearRect(0, 0, this.W, this.H); this.zeichnen(performance.now(), true); }
    }

    starten() {
      const o = this.o;
      if (ruhig()) { this.lage = { art: 'halten', k: this.naechste ? this.naechste() : 0, t0: 0 }; this.zeichnen(0, true); o.fertig && o.fertig(this); return; }
      if (o.steuerung === 'auto') this.setze('einflug', 0);
      wecken();
    }
    setze(art, k, b) { this.lage = { art, k, b, T: 0, t0: performance.now() }; }

    // ---------- Steuerung pro Frame
    tick(jetzt) {
      if (this.aus || !this.bereit) return false;
      if (ruhig()) {
        if (this.o.steuerung === 'buehne' && this.buehneLage) {
          const k = this.naechste();
          if (k !== this.lage.k) { this.lage = { art: 'halten', k }; this.zeichnen(jetzt, true); }
        }
        return false;
      }
      if (!this.sichtbar || document.hidden) return false;
      const o = this.o, L = this.lage;
      if (o.steuerung === 'sicht' && L.art === 'leer') { if (this.anteil >= 0.3) this.setze('einflug', 0); else return true; }
      if (o.steuerung === 'scroll') this.scrollLage();
      else if (o.steuerung === 'buehne') { if (this.buehneLage) this.buehneLage(jetzt); }
      else {
        const dauer = L.art === 'einflug' ? o.einflug : L.art === 'wechsel' ? o.wechselDauer : L.art === 'abgang' ? o.abgangDauer : 0;
        if (dauer) {
          L.T = clamp((jetzt - L.t0) / dauer, 0, 1);
          if (L.T >= 1) {
            if (L.art === 'einflug' && o.fertig) o.fertig(this);
            if (L.art === 'abgang') { this.setze(o.schleife ? 'einflug' : 'leer', 0); if (!o.schleife) { this.ctx.clearRect(0, 0, this.W, this.H); return false; } }
            else this.setze('halten', L.art === 'wechsel' ? L.b : L.k);
          }
        } else if (L.art === 'halten' && o.szenen.length > 1 && jetzt - L.t0 > o.halten && (o.schleife || L.k < o.szenen.length - 1)) {
          this.setze('wechsel', L.k, (L.k + 1) % o.szenen.length);
        }
      }
      this.zeichnen(jetzt);
      return true;
    }

    scrollLage() {
      const r = this.c.getBoundingClientRect(), vh = innerHeight;
      const a = clamp((vh - r.top) / (vh * 0.65), 0, 1), b = clamp((vh * 0.25 - r.bottom) / (vh * 0.3), 0, 1);
      this.lage = b > 0 ? { art: 'abgang', k: 0, T: b } : a < 1 ? { art: 'einflug', k: 0, T: a } : { art: 'halten', k: 0, T: 0 };
    }

    // ---------- Position eines Teilchens in R = [x, y, z, deckkraft, hell, -]
    ein(art, j, T, k, R) {
      const W = this.W, H = this.H, tx = this.TX[k][j], ty = this.TY[k][j], s = this.seed[j];
      const cx = this.o.ursprung ? this.o.ursprung[0] * W : W / 2, cy = this.o.ursprung ? this.o.ursprung[1] * H : H / 2;
      let d = s, Sp = 0.45, Lo = 0.55;
      if (art === 'vorn') d = Math.min(1, Math.hypot(tx - cx, ty - cy) / (W * 0.5)) * 0.7 + s * 0.3;
      else if (art === 'seite') d = (tx / W) * 0.6 + s * 0.4;
      else if (art === 'wirbel') d = s * 0.6 + Math.min(1, Math.hypot(tx - cx, ty - cy) / (W * 0.5)) * 0.4;
      else if (art === 'druck') { d = (ty / H) * 0.92 + s * 0.08; Sp = 0.8; Lo = 0.2; }
      else if (art === 'explosion') d = s * 0.5;
      const tt = clamp((T - d * Sp) / Lo, 0, 1), e = aus(tt);
      let x = tx, y = ty, z = 1, a = clamp(tt * 3, 0, 1);
      switch (art) {
        case 'oben': { const sy = -20 - s * H * 1.5; y = sy + (ty - sy) * (1 - Math.pow(1 - tt, 2)); a = tt > 0 ? 1 : 0; break; }
        case 'unten': { const sy = H + 20 + s * H; y = sy + (ty - sy) * e; x = tx + Math.sin(e * 6 + s * 10) * 14 * (1 - e); break; }
        case 'seite': { const sx = -40 - s * W; x = sx + (tx - sx) * e; y = ty + this.ay[j] * 30 * (1 - e); z = 1 + (1 - e) * 1.5; break; }
        case 'wirbel': {
          const r1 = Math.hypot(tx - cx, ty - cy), w1 = Math.atan2(ty - cy, tx - cx), R0 = Math.max(W, H) * (0.55 + s * 0.6);
          const r = R0 + (r1 - R0) * e, w = w1 + (1 - e) * (2.5 + s * 3);
          x = cx + Math.cos(w) * r; y = cy + Math.sin(w) * r; z = 1 + (1 - e) * 1.2; break;
        }
        case 'strom': {
          const sx = this.h1[j] * W, sy = this.h2[j] * H, F = wirbelfeld(tx * 0.006 + T * 1.5, ty * 0.006), A = Math.min(W, H) * 0.25 * (1 - e);
          x = sx + (tx - sx) * e + F[0] * A; y = sy + (ty - sy) * e + F[1] * A; break;
        }
        case 'explosion': { const e2 = zurueck(tt); x = cx + (tx - cx) * e2 + this.ax[j] * 10 * (1 - tt); y = cy + (ty - cy) * e2 + this.ay[j] * 10 * (1 - tt); z = 1 + (1 - tt) * 0.6; a = tt > 0 ? 1 : 0; break; }
        case 'staub': a = tt >= 1 ? 1 : tt > 0 ? (hash(j, (performance.now() / 50) | 0) < 0.25 + tt * 0.7 ? tt : 0) : 0; break;
        case 'druck': x = tx + (1 - e) * 18; a = tt > 0 ? 1 : 0; z = 1 + (1 - e) * 0.8; break;
        default: {   // vorn
          z = 1 + (1 - e) * (4 + s * 6);
          x = cx + (tx - cx) * z + this.ax[j] * 50 * (1 - e); y = cy + (ty - cy) * z + this.ay[j] * 50 * (1 - e);
        }
      }
      R[0] = x; R[1] = y; R[2] = z; R[3] = a; R[4] = this.TV[k][j];
    }

    weg(art, j, T, k, R) {
      const W = this.W, H = this.H, tx = this.TX[k][j], ty = this.TY[k][j], s = this.seed[j];
      const tt = clamp((T - s * 0.35) / 0.65, 0, 1), e = tt * tt;
      R[4] = this.TV[k][j]; R[2] = 1; R[3] = 1 - e;
      switch (art) {
        case 'wind': { const F = wirbelfeld(tx * 0.006 + T, ty * 0.006); R[0] = tx + e * W * (0.5 + s) + F[0] * 60 * tt; R[1] = ty - e * 60 * s + F[1] * 60 * tt; R[3] = 1 - e * 0.7; return; }
        case 'fallen': { const boden = H - this.o.zelle * (1 + ((s * 4) | 0)); R[0] = tx + this.ax[j] * 30 * tt; R[1] = Math.min(ty + H * 1.6 * e, boden); R[3] = 1 - 0.6 * tt; return; }
        case 'zerfall': R[0] = tx; R[1] = ty; R[3] = tt < 1 && hash(j, (performance.now() / 50) | 0) > tt ? 1 - tt * 0.5 : 0; return;
        case 'tiefe': { const z = 1 - e * 0.97; R[0] = W / 2 + (tx - W / 2) * z; R[1] = H / 2 + (ty - H / 2) * z; R[2] = z; return; }
        default: this.ein(art, j, 1 - T, k, R);
      }
    }

    morph(art, j, T, a, b, R) {
      const W = this.W, H = this.H, x0 = this.TX[a][j], y0 = this.TY[a][j], x1 = this.TX[b][j], y1 = this.TY[b][j], s = this.seed[j];
      const tt = clamp((T - ((x0 / W) * 0.9 + s * 0.1) * 0.5) / 0.5, 0, 1), e = inaus(tt), bg = Math.sin(Math.PI * tt);
      let x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e, z = 1, al = 1;
      const v0 = this.TV[a][j], v1 = this.TV[b][j];
      let v = v0 + (v1 - v0) * e;
      switch (art) {
        case 'wirbel': {
          const cx = W / 2, cy = H / 2, r0 = Math.hypot(x0 - cx, y0 - cy), r1 = Math.hypot(x1 - cx, y1 - cy);
          let w0 = Math.atan2(y0 - cy, x0 - cx), w1 = Math.atan2(y1 - cy, x1 - cx);
          if (w1 < w0) w1 += Math.PI * 2;
          const w = w0 + (w1 - w0 + Math.PI * 2) * e, r = r0 + (r1 - r0) * e + bg * Math.min(W, H) * 0.15 * s;
          x = cx + Math.cos(w) * r; y = cy + Math.sin(w) * r; z = 1 + bg * 0.4; break;
        }
        case 'strom': { const F = wirbelfeld(x * 0.005 + T * 2, y * 0.005), A = Math.min(W, H) * 0.3 * bg; x += F[0] * A; y += F[1] * A; break; }
        case 'explosion': { const dx = x - W / 2, dy = y - H / 2, dd = Math.hypot(dx, dy) || 1, A = bg * Math.min(W, H) * (0.2 + s * 0.4); x += (dx / dd) * A; y += (dy / dd) * A; z = 1 + bg * 0.8; break; }
        case 'staub': { const umschlag = tt < 0.5; x = umschlag ? x0 : x1; y = umschlag ? y0 : y1; al = Math.abs(1 - tt * 2); v = umschlag ? v0 : v1; break; }
        default: x += this.ax[j] * 28 * bg; y += this.ay[j] * 28 * bg; z = 1 + bg * (0.5 + s); v *= 1 - bg * 0.25;
      }
      R[0] = x; R[1] = y; R[2] = z; R[3] = al; R[4] = v;
    }

    welle(cx, cy) {
      if (!this.bereit || !this.o.klick || ruhig()) return;
      const r = this.c.getBoundingClientRect();
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return;
      const mx = cx - r.left, my = cy - r.top, R = this.o.radius * 4, k = this.lage.k || 0;
      for (let j = 0; j < this.N; j++) {
        const dx = this.TX[k][j] - mx, dy = this.TY[k][j] - my, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { const f = (1 - d / R) * 22; this.vx[j] += (dx / d) * f; this.vy[j] += (dy / d) * f; }
      }
    }

    // ---------- Zeichnen
    zeichnen(jetzt, still) {
      const o = this.o, ctx = this.ctx, W = this.W, H = this.H, N = this.N, L = this.lage, R = this.R, Z = o.zelle;
      if (L.art === 'leer') return;
      const spur = still || L.art === 'halten' ? 0 : o.spur;
      if (o.grund) { ctx.globalAlpha = spur ? 1 - spur : 1; ctx.fillStyle = o.grund; ctx.fillRect(0, 0, W, H); }
      else if (spur) { ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1 - spur; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
      else ctx.clearRect(0, 0, W, H);
      const art = o.darstellung, st = o.stufen - 1, bunt = o.farbe === 'bild';
      const r = this.c.getBoundingClientRect(), mx = zeiger.x - r.left, my = zeiger.y - r.top, rad2 = o.radius * o.radius;
      const eimer = new Map();
      const T = L.T || 0;
      for (let j = 0; j < N; j++) {
        if (L.art === 'einflug') this.ein(o.auftritt, j, T, L.k, R);
        else if (L.art === 'abgang') this.weg(o.abgang, j, T, L.k, R);
        else if (L.art === 'wechsel') this.morph(L.wechsel || (o.szenen[L.b] && o.szenen[L.b].wechsel) || o.wechsel, j, T, L.k, L.b, R);
        else { R[0] = this.TX[L.k][j]; R[1] = this.TY[L.k][j]; R[2] = 1; R[3] = 1; R[4] = this.TV[L.k][j] * (!still && Math.random() < 0.004 ? 1.5 : 1); }
        // Feder: Maus und Klickwelle verschieben, Teilchen schwingen zurück
        if (o.maus && !still) {
          const dx = R[0] + this.ox[j] - mx, dy = R[1] + this.oy[j] - my, d2 = dx * dx + dy * dy;
          if (d2 < rad2) { const f = (1 - d2 / rad2) * (o.maus === 'an' ? -0.05 : 0.11); this.vx[j] += dx * f; this.vy[j] += dy * f; }
        }
        this.vx[j] = (this.vx[j] - this.ox[j] * 0.06) * 0.86; this.vy[j] = (this.vy[j] - this.oy[j] * 0.06) * 0.86;
        this.ox[j] += this.vx[j]; this.oy[j] += this.vy[j];
        const x = R[0] + this.ox[j], y = R[1] + this.oy[j], hell = Math.min(1, R[4]);
        const deck = o.halbton || art === 'punkt' ? R[3] : R[3] * hell;
        if (deck <= 0.02 || x < -40 || y < -40 || x > W + 40 || y > H + 40) { this.px[j] = NaN; continue; }
        const stufe = clamp(Math.round(deck * st), 1, st);
        const col = bunt ? this.TF[L.art === 'wechsel' && T > 0.5 ? L.b : L.k][j] : 0;
        const key = bunt ? stufe * 4096 + ((((col >> 20) & 15) << 8) | (((col >> 12) & 15) << 4) | ((col >> 4) & 15)) : stufe;
        let e = eimer.get(key);
        if (!e) eimer.set(key, (e = []));
        e.push(x, y, R[2], hell, this.px[j], this.py[j]);
        this.px[j] = x; this.py[j] = y;
      }
      // pro Eimer ein Pfad
      for (const [key, e] of eimer) {
        const stufe = bunt ? Math.floor(key / 4096) : key;
        ctx.globalAlpha = stufe / st;
        if (bunt) { const c = key % 4096; ctx.fillStyle = ctx.strokeStyle = `rgb(${((c >> 8) & 15) * 17},${((c >> 4) & 15) * 17},${(c & 15) * 17})`; }
        else ctx.fillStyle = ctx.strokeStyle = this.farbe;
        if (art === 'zeichen') {
          ctx.font = `600 ${Math.round(Z * 1.15)}px ui-monospace, Consolas, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const zs = o.zeichen, n = zs.length - 1, wild = L.art !== 'halten';
          for (let i = 0; i < e.length; i += 6) {
            const ch = wild && e[i + 2] > 1.02 ? zs[1 + ((Math.random() * n) | 0)] : zs[clamp(Math.round(e[i + 3] * n), 1, n)];
            ctx.fillText(ch, e[i], e[i + 1]);
          }
          continue;
        }
        ctx.beginPath();
        if (art === 'strich') {
          ctx.lineWidth = Math.max(1, Z * 0.55); ctx.lineCap = 'square';
          for (let i = 0; i < e.length; i += 6) {
            const px = e[i + 4] === e[i + 4] ? e[i + 4] : e[i], py = e[i + 5] === e[i + 5] ? e[i + 5] : e[i + 1];
            ctx.moveTo(px, py); ctx.lineTo(e[i] + 0.01, e[i + 1]);
          }
          ctx.stroke();
        } else if (art === 'punkt') {
          for (let i = 0; i < e.length; i += 6) {
            const rr = clamp(e[i + 2] * (o.halbton ? Z * 0.55 * Math.sqrt(e[i + 3]) : Z * 0.3), 0.4, Z * 3);
            ctx.moveTo(e[i] + rr, e[i + 1]); ctx.arc(e[i], e[i + 1], rr, 0, 6.2832);
          }
          ctx.fill();
        } else {
          for (let i = 0; i < e.length; i += 6) {
            const sz = clamp(Math.round((Z - 1) * e[i + 2]), 1, Z * 4);
            ctx.rect(Math.round(e[i] - sz / 2), Math.round(e[i + 1] - sz / 2), sz, sz);
          }
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }

    weiter() { const L = this.lage, n = this.o.szenen.length; if (n > 1) { this.setze('wechsel', L.k, (L.k + 1) % n); wecken(); } }
    zu(i) { this.setze('wechsel', this.lage.k, i); wecken(); }
    abgang() { this.setze('abgang', this.lage.k); wecken(); }
    stopp() { this.aus = true; alle.delete(this); this.ro.disconnect(); if (io) io.unobserve(this.c); }
  }

  function pixelSchwarm(canvas, o) { return new Schwarm(canvas, o || {}); }

  // ------------------------------------------------------------------ Szene aus Text lesen ("text:A|b", "bild:x.png", "form:kugel", "svg:#id")
  function szeneLesen(s, el) {
    const i = s.indexOf(':'), art = i < 0 ? 'text' : s.slice(0, i).trim(), wert = i < 0 ? s : s.slice(i + 1).trim();
    let sz;
    if (art === 'bild') sz = { bild: wert };
    else if (art === 'form') sz = { form: wert };
    else if (art === 'svg') {
      const svg = document.querySelector(wert), vb = svg && svg.viewBox && svg.viewBox.baseVal;
      sz = svg ? { pfad: [...svg.querySelectorAll('path')].map((p) => p.getAttribute('d')).join(' '), box: [vb.width || 100, vb.height || 100], strich: +(svg.dataset.strich || 0) } : { form: 'ring' };
    } else { const [a, b] = wert.split('|'); sz = { text: a.replace(/\\n/g, '\n'), unter: b }; }
    const d = (el && el.dataset) || {};
    if (d.pixelBereich) sz.bereich = /,/.test(d.pixelBereich) ? d.pixelBereich.split(',').map(Number) : d.pixelBereich;
    if (d.pixelAusrichtung) sz.ausrichtung = d.pixelAusrichtung;
    if (d.pixelWechsel) sz.wechsel = d.pixelWechsel;
    return sz;
  }

  // ------------------------------------------------------------------ Bühne: eine feste Canvas, Abschnitte geben die Szenen vor
  function pixelBuehne(canvas, abschnitte, o) {
    const szenen = abschnitte.map((a) => szeneLesen(a.dataset.pixelSzene, a));
    const s = new Schwarm(canvas, Object.assign({ steuerung: 'buehne', maus: 'weg' }, o, { szenen }));
    let start = 0;
    s.naechste = () => {
      let best = 0, bd = 1e9;
      abschnitte.forEach((a, i) => { const r = a.getBoundingClientRect(), d = Math.abs(r.top + r.height / 2 - innerHeight / 2); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    s.buehneLage = function (jetzt) {
      const vh = innerHeight, mitte = vh / 2;
      const c = abschnitte.map((a) => { const r = a.getBoundingClientRect(); return r.top + r.height / 2; });
      let i = 0;
      while (i < c.length - 1 && c[i + 1] <= mitte) i++;
      let f = 0;
      if (i < c.length - 1 && c[i] <= mitte) f = clamp((mitte - c[i]) / (c[i + 1] - c[i]), 0, 1);
      f = glatt(clamp((f - 0.25) / 0.5, 0, 1));   // Szenen halten um die Abschnittsmitte, wechseln dazwischen
      if (!start) { start = jetzt; this.einK = i; }
      if (jetzt - start < this.o.einflug) { this.lage = { art: 'einflug', k: this.einK, T: (jetzt - start) / this.o.einflug }; return; }
      this.lage = f <= 0 ? { art: 'halten', k: i } : f >= 1 ? { art: 'halten', k: i + 1 } : { art: 'wechsel', k: i, b: i + 1, T: f, wechsel: szenen[i + 1].wechsel || this.o.wechsel };
    };
    return s;
  }

  // ------------------------------------------------------------------ Elemente: Überschrift/Bild setzt sich zusammen, wird dann echt
  let stilDa = false;
  function stilEinfuegen() {
    if (stilDa) return;
    stilDa = true;
    const st = document.createElement('style');
    st.textContent = '.pw-wartet,.pw-wartet :not(.pw-ebene){color:transparent!important;-webkit-text-fill-color:transparent!important}' +
      '.pw-da,.pw-da *{transition:color .7s ease,-webkit-text-fill-color .7s ease}.pw-bild-wartet{opacity:0}.pw-bild-da{transition:opacity .7s ease}' +
      '.pw-ebene{position:absolute;pointer-events:none;transition:opacity .7s ease}';
    document.head.appendChild(st);
  }

  function pixelElement(el, o) {
    stilEinfuegen();
    const d = el.dataset, img = el.tagName === 'IMG' ? el : el.querySelector('img');
    let wirt = el;
    if (el.tagName === 'IMG') { wirt = document.createElement('span'); wirt.style.cssText = 'display:inline-block;position:relative;line-height:0'; el.replaceWith(wirt); wirt.appendChild(el); }
    if (getComputedStyle(wirt).position === 'static') wirt.style.position = 'relative';
    const r = wirt.getBoundingClientRect(), weit = document.documentElement.clientWidth;
    // Rand für den Einflug, aber nie über den Seitenrand hinaus (sonst waagerechter Scrollbalken)
    const rand = Math.min(160, r.width * 0.15), bl = clamp(Math.min(rand, r.left), 0, 1e9), br = clamp(Math.min(rand, weit - r.right), 0, 1e9), by = Math.max(60, r.height * 0.6);
    const bx = bl;
    const c = document.createElement('canvas');
    c.className = 'pw-ebene';
    c.style.cssText = `left:${-bl}px;top:${-by}px;width:${r.width + bl + br}px;height:${r.height + 2 * by}px`;
    wirt.appendChild(c);
    const bleiben = 'pixelBleiben' in d || d.pixelSteuerung === 'scroll';
    const tinte = getComputedStyle(el).color;   // vor dem Ausblenden merken
    if (img) img.classList.add('pw-bild-wartet'); else wirt.classList.add('pw-wartet');
    let sz = { element: el };
    if (img) {
      const q = img.getBoundingClientRect(), CW = r.width + bl + br, CH = r.height + 2 * by;
      sz = { bild: img.currentSrc || img.src, passen: 'fuellen', bereich: [(q.left - r.left + bx) / CW, (q.top - r.top + by) / CH, q.width / CW, q.height / CH] };
    }
    const opt = Object.assign({}, o, {
      szenen: [sz], steuerung: d.pixelSteuerung || 'sicht', schleife: false, maus: o.maus || 'weg',
      fertig: () => {
        if (bleiben) return;
        setTimeout(() => {
          if (img) { img.classList.add('pw-bild-da'); img.classList.remove('pw-bild-wartet'); }
          else { wirt.classList.add('pw-da'); wirt.classList.remove('pw-wartet'); }
          c.style.opacity = '0';
          setTimeout(() => { s.stopp(); c.remove(); }, 800);
        }, 120);
      },
    });
    for (const k of ['stil', 'auftritt', 'darstellung', 'farbe', 'abgang']) if (d['pixel' + k[0].toUpperCase() + k.slice(1)]) opt[k] = d['pixel' + k[0].toUpperCase() + k.slice(1)];
    if (d.pixelZelle) opt.zelle = +d.pixelZelle;
    if (!opt.farbe || opt.farbe === 'bild' && !img) opt.farbe = tinte;
    if (d.pixelStil && STILE[d.pixelStil]) for (const k in STILE[d.pixelStil]) if (!d['pixel' + k[0].toUpperCase() + k.slice(1)]) opt[k] = STILE[d.pixelStil][k];
    const s = new Schwarm(c, opt);
    return s;
  }

  // ------------------------------------------------------------------ Scramble für kurze Texte und Zahlen
  function scramble(el, dauer) {
    const ziel = el.textContent, zs = '!<>-_\\/[]{}=+*^?#0123456789';
    el.setAttribute('aria-label', ziel);
    let t0 = 0;
    const schritt = (jetzt) => {
      if (!t0) t0 = jetzt;
      const p = clamp((jetzt - t0) / dauer, 0, 1);
      let s = '';
      for (let i = 0; i < ziel.length; i++) {
        const c = ziel[i], fest = i / ziel.length < p * 1.15 - 0.15 * Math.random();
        s += c === ' ' || fest ? c : zs[(Math.random() * zs.length) | 0];
      }
      el.textContent = p >= 1 ? ziel : s;
      if (p < 1) requestAnimationFrame(schritt); else el.removeAttribute('aria-label');
    };
    requestAnimationFrame(schritt);
  }

  // ------------------------------------------------------------------ Pixel-Seitenwechsel
  function pixelUebergang(o) {
    o = Object.assign({ zelle: 56, dauer: 600, muster: 'diagonal', farbe: null }, o);
    if (ruhig()) return;
    const c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:2147483000;pointer-events:none';
    const ctx = c.getContext('2d');
    let zellen = [];
    const farbe = () => o.farbe || getComputedStyle(document.body).color || '#e6edf3';
    function vorbereiten() {
      const dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      zellen = [];
      const z = o.zelle, nx = Math.ceil(W / z), ny = Math.ceil(H / z);
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
        const k = o.muster === 'zufall' ? Math.random() : o.muster === 'spalten' ? x / nx * 0.85 + Math.random() * 0.15 : ((x / nx + y / ny) / 2) * 0.8 + Math.random() * 0.2;
        zellen.push([x * z, y * z, k]);
      }
    }
    function spielen(rein, fertig) {
      vorbereiten();
      if (!c.isConnected) document.body.appendChild(c);
      const t0 = performance.now(), f = farbe();
      const schritt = (jetzt) => {
        const p = clamp((jetzt - t0) / o.dauer, 0, 1);
        ctx.clearRect(0, 0, c.width, c.height); ctx.fillStyle = f; ctx.beginPath();
        for (const [x, y, k] of zellen) {
          let q = clamp((p - k * 0.7) / 0.3, 0, 1);
          if (!rein) q = 1 - q;
          const s = o.zelle * aus(q);
          if (s > 0.5) ctx.rect(x + (o.zelle - s) / 2, y + (o.zelle - s) / 2, s + 0.5, s + 0.5);
        }
        ctx.fill();
        if (p < 1) requestAnimationFrame(schritt); else fertig && fertig();
      };
      requestAnimationFrame(schritt);
    }
    if (sessionStorage.getItem('pw-uebergang')) {
      sessionStorage.removeItem('pw-uebergang');
      spielen(false, () => c.remove());
    }
    addEventListener('pageshow', (e) => { if (e.persisted) c.remove(); });
    document.addEventListener('click', (e) => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.dataset.pixelKeinUebergang != null) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault();
      sessionStorage.setItem('pw-uebergang', '1');
      spielen(true, () => { location.href = u.href; });
    });
  }

  // ------------------------------------------------------------------ ganze Seite
  function pixelSeite(o) {
    o = o || {};
    const fertig = [];
    const buehne = document.querySelector('[data-pixel-buehne]');
    const abschnitte = [...document.querySelectorAll('[data-pixel-szene]')];
    if (buehne && abschnitte.length) {
      const st = buehne.dataset.pixelStil || o.stil;
      fertig.push(pixelBuehne(buehne, abschnitte, Object.assign({}, o, st ? { stil: st } : {})));
    }
    const ioS = new IntersectionObserver((es) => {
      for (const e of es) if (e.isIntersecting) { ioS.unobserve(e.target); scramble(e.target, +(e.target.dataset.pixelDauer || 900)); }
    }, { threshold: 0.6 });
    for (const el of document.querySelectorAll('[data-pixel]')) {
      if (ruhig()) continue;
      if (el.dataset.pixel === 'scramble') { ioS.observe(el); continue; }
      fertig.push(pixelElement(el, Object.assign({}, o, { stil: el.dataset.pixelStil || o.stil })));
    }
    if (o.uebergang) pixelUebergang(typeof o.uebergang === 'object' ? o.uebergang : {});
    return fertig;
  }

  const api = { pixelSchwarm, pixelSeite, pixelUebergang, pixelBuehne, STILE };
  Object.assign(g, api);
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
