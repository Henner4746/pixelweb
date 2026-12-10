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
   Szenen: {text, unter, schrift, ausrichtung} · {bild, kontrast, schwelle, passen} · {form: kugel|ring|spirale|welle|raster|knoten|helix}
           · {pfad: 'M…', box:[w,h], strich} · {punkte:[[x,y,hell,tiefe]…]} · {element} · {modell: url|File, kippen} (OBJ, PLY, Splat-PLY, GLB)   – jede mit bereich: mitte|links|rechts|oben|unten|[x,y,w,h]
           und raum: voll (dreht sich) | wiegen (schwingt mit Tiefenwelle) | aus
   motor: auto (WebGL2, sonst Canvas 2D) | webgl | 2d     leuchten 0…1.5 · unschaerfe 0…1 (Tiefenunschärfe) · fuellung (Teilchen pro Zelle, WebGL)
   raum: true | false (3D für alle Szenen) · atmen: true | false (Teilchen leben im Ruhezustand)
   uhr: () => ms (eigene Zeit) · manuell: true (nur auf s.bild(t) malen) · s.umbauen(optionen) · s.geladen (Promise)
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
    pixel: { darstellung: 'quadrat', auftritt: 'vorn', abgang: 'tiefe', wechsel: 'bogen', spur: 0.62, leuchten: 0.45 },
    staub: { darstellung: 'punkt', auftritt: 'strom', abgang: 'wind', wechsel: 'strom', spur: 0.78, zelle: 3, leuchten: 0.9, fuellung: 3 },
    galaxie: { darstellung: 'punkt', auftritt: 'wirbel', abgang: 'wirbel', wechsel: 'wirbel', spur: 0.86, zelle: 4, leuchten: 1.2, fuellung: 3 },
    terminal: { darstellung: 'zeichen', auftritt: 'druck', abgang: 'zerfall', wechsel: 'staub', spur: 0, zelle: 9, leuchten: 0.5 },
    halbton: { darstellung: 'punkt', auftritt: 'staub', abgang: 'zerfall', wechsel: 'explosion', spur: 0, zelle: 6, halbton: true, leuchten: 0.25, fuellung: 1 },
    regen: { darstellung: 'strich', auftritt: 'oben', abgang: 'fallen', wechsel: 'bogen', spur: 0.55 },
    funken: { darstellung: 'strich', auftritt: 'explosion', abgang: 'explosion', wechsel: 'explosion', spur: 0.8 },
    druck: { darstellung: 'quadrat', auftritt: 'druck', abgang: 'zerfall', wechsel: 'staub', spur: 0.3, leuchten: 0.3 },
  };
  const STANDARD = {
    zelle: 4, darstellung: 'quadrat', farbe: null, grund: null, spur: 0.62, stufen: 8, halbton: false,
    auftritt: 'vorn', abgang: 'tiefe', wechsel: 'bogen', einflug: 2600, halten: 2200, wechselDauer: 1800, abgangDauer: 1600,
    steuerung: 'auto', schleife: true, maus: 'weg', klick: 'welle', radius: 70, max: 12000, zeichen: ' .:-=+*#%@',
    schrift: '900 1px system-ui, sans-serif', unterSchrift: '600 1px ui-monospace, Consolas, monospace',
    szenen: [], ursprung: null, fertig: null,
    motor: 'auto', raum: true, atmen: true, leuchten: 0.6, unschaerfe: 0.6, fuellung: 0, maxGL: 250000,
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

  // 3D-Formen: [x, y, hell, tiefe] mit x, y in 0…1 und tiefe in derselben Einheit (−0,5…0,5).
  function formPunkte(name, n) {
    const a = [], kipp = (y, z, w) => [y * Math.cos(w) - z * Math.sin(w), y * Math.sin(w) + z * Math.cos(w)];
    const zuf = (i, k) => hash(i * 7 + k, 911) - 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      if (name === 'kugel') {
        const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996;
        a.push([0.5 + Math.cos(th) * r * 0.42, 0.5 + y * 0.42, 0.95, Math.sin(th) * r * 0.42]);
      } else if (name === 'ring') {   // Torus, schräg gestellt
        const th = t * Math.PI * 2, ph = i * 2.39996, R = 0.32, r = 0.075;
        const x = (R + r * Math.cos(ph)) * Math.cos(th), y0 = r * Math.sin(ph), z0 = (R + r * Math.cos(ph)) * Math.sin(th);
        const [y, z] = kipp(y0, z0, 1.15);
        a.push([0.5 + x, 0.5 + y, 0.65 + 0.35 * Math.cos(ph), z]);
      } else if (name === 'spirale') {   // Galaxienscheibe mit drei Armen
        const arm = i % 3, rr = 0.03 + Math.pow(t, 0.75) * 0.44, w = arm * 2.0944 + rr * 9 + zuf(i, 1) * 0.5;
        const x = Math.cos(w) * rr + zuf(i, 2) * 0.03, z0 = Math.sin(w) * rr + zuf(i, 3) * 0.03, y0 = zuf(i, 4) * 0.05 * (1 - rr * 1.8);
        const [y, z] = kipp(y0, z0, 1.05);
        a.push([0.5 + x, 0.5 + y, clamp(1.1 - rr * 1.6, 0.25, 1), z]);
      } else if (name === 'welle') {   // gewellte Fläche
        const k = Math.ceil(Math.sqrt(n * 2.2)), u = (i % k) / (k - 1) - 0.5, v = Math.floor(i / k) / (n / k) - 0.5;
        const h = Math.sin(u * 9 + v * 4) * 0.05 + Math.cos(v * 11 - u * 3) * 0.03;
        const [y, z] = kipp(h, v * 0.5, 1.2);
        a.push([0.5 + u * 0.95, 0.5 + y, clamp(0.55 + h * 6, 0.2, 1), z]);
      } else if (name === 'raster') {   // Würfelgitter
        const k = Math.max(2, Math.round(Math.cbrt(n))), x = (i % k) / (k - 1) - 0.5, y = (Math.floor(i / k) % k) / (k - 1) - 0.5, z = Math.floor(i / (k * k)) / (k - 1) - 0.5;
        const [y1, z1] = kipp(y * 0.5, z * 0.5, 0.45);
        a.push([0.5 + x * 0.5, 0.5 + y1, 0.85, z1]);
      } else if (name === 'knoten') {   // Torusknoten (2,3) als Röhre
        const u = t * Math.PI * 2, rr = Math.cos(3 * u) + 2.2, ph = i * 2.39996;
        let x = rr * Math.cos(2 * u), y = rr * Math.sin(2 * u), z = -Math.sin(3 * u);
        x = x * 0.11 + Math.cos(ph) * 0.03; y = y * 0.11 + Math.sin(ph) * 0.03; z = z * 0.11 + zuf(i, 5) * 0.03;
        a.push([0.5 + x, 0.5 + y, 0.9, z]);
      } else if (name === 'helix') {   // Doppelhelix mit Sprossen
        const x = t - 0.5, strang = i % 5, w = x * 16;
        if (strang < 4) { const ph = strang % 2 ? Math.PI : 0; a.push([0.5 + x * 0.9, 0.5 + Math.cos(w + ph) * 0.13 + zuf(i, 6) * 0.01, 0.95, Math.sin(w + ph) * 0.13]); }
        else { const q = hash(i, 3) * 2 - 1, ws = Math.round(w / 0.8) * 0.8; a.push([0.5 + (ws / 16) * 0.9, 0.5 + Math.cos(ws) * 0.13 * q, 0.5, Math.sin(ws) * 0.13 * q]); }
      } else {   // unbekannt → Kugel
        const y = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - y * y), th = i * 2.39996;
        a.push([0.5 + Math.cos(th) * r * 0.42, 0.5 + y * 0.42, 0.95, Math.sin(th) * r * 0.42]);
      }
    }
    return a;
  }

  // ------------------------------------------------------------------ 3D-Modelle: OBJ, PLY (auch Gaussian Splats), GLB → Punktwolke
  async function modellLaden(q, name) {
    const buf = q instanceof ArrayBuffer ? q : q instanceof Blob ? await q.arrayBuffer() : await (await fetch(q)).arrayBuffer();
    const k = new Uint8Array(buf, 0, Math.min(4, buf.byteLength));
    if (k[0] === 0x67 && k[1] === 0x6c && k[2] === 0x54 && k[3] === 0x46) return glbLesen(buf);
    if (new TextDecoder().decode(k.subarray(0, 3)) === 'ply') return plyLesen(buf);
    return objLesen(new TextDecoder().decode(buf));
  }
  function objLesen(t) {
    const P = [], C = [], F = [];
    for (const z of t.split('\n')) {
      if (z[0] === 'v' && z[1] === ' ') { const a = z.trim().split(/\s+/); P.push(+a[1], +a[2], +a[3]); if (a.length >= 7) C.push(+a[4], +a[5], +a[6]); }
      else if (z[0] === 'f' && z[1] === ' ') {
        const a = z.trim().split(/\s+/).slice(1).map((x) => { const i = parseInt(x, 10); return i < 0 ? P.length / 3 + i : i - 1; });
        for (let i = 1; i + 1 < a.length; i++) F.push(a[0], a[i], a[i + 1]);
      }
    }
    return { pos: Float32Array.from(P), farbe: C.length === P.length ? Float32Array.from(C) : null, dreiecke: F.length ? Uint32Array.from(F) : null };
  }
  function plyLesen(buf) {
    const u8 = new Uint8Array(buf), kopf = new TextDecoder().decode(u8.subarray(0, Math.min(u8.length, 65536)));
    const e = kopf.indexOf('end_header'), start = kopf.indexOf('\n', e) + 1;
    let format = 'ascii'; const el = [];
    for (const z of kopf.slice(0, e).split('\n').map((x) => x.trim())) {
      const a = z.split(/\s+/);
      if (a[0] === 'format') format = a[1];
      else if (a[0] === 'element') el.push({ name: a[1], n: +a[2], props: [] });
      else if (a[0] === 'property' && el.length) el[el.length - 1].props.push(a[1] === 'list' ? { liste: true, nTyp: a[2], typ: a[3], name: a[4] } : { typ: a[1], name: a[2] });
    }
    const GR = { char: 1, uchar: 1, int8: 1, uint8: 1, short: 2, ushort: 2, int16: 2, uint16: 2, int: 4, uint: 4, int32: 4, uint32: 4, float: 4, float32: 4, double: 8, float64: 8 };
    const dv = new DataView(buf), le = format !== 'binary_big_endian';
    let off = start, tok = null, ti = 0;
    if (format === 'ascii') tok = new TextDecoder().decode(u8.subarray(start)).trim().split(/\s+/);
    const lies = (typ) => {
      if (tok) return +tok[ti++];
      let v;
      switch (typ) {
        case 'char': case 'int8': v = dv.getInt8(off); break; case 'uchar': case 'uint8': v = dv.getUint8(off); break;
        case 'short': case 'int16': v = dv.getInt16(off, le); break; case 'ushort': case 'uint16': v = dv.getUint16(off, le); break;
        case 'int': case 'int32': v = dv.getInt32(off, le); break; case 'uint': case 'uint32': v = dv.getUint32(off, le); break;
        case 'float': case 'float32': v = dv.getFloat32(off, le); break; default: v = dv.getFloat64(off, le);
      }
      off += GR[typ]; return v;
    };
    const P = [], C = [], F = [];
    for (const E of el) {
      const ix = Object.fromEntries(E.props.map((p, i) => [p.name, i])), w = new Array(E.props.length);
      for (let i = 0; i < E.n; i++) {
        for (let k = 0; k < E.props.length; k++) {
          const p = E.props[k];
          if (p.liste) { const n = lies(p.nTyp), l = []; for (let m = 0; m < n; m++) l.push(lies(p.typ)); w[k] = l; } else w[k] = lies(p.typ);
        }
        if (E.name === 'vertex') {
          P.push(w[ix.x], w[ix.y], w[ix.z]);
          if (ix.red != null) C.push(w[ix.red] / 255, w[ix.green] / 255, w[ix.blue] / 255);
          else if (ix.f_dc_0 != null) C.push(0.5 + 0.2821 * w[ix.f_dc_0], 0.5 + 0.2821 * w[ix.f_dc_1], 0.5 + 0.2821 * w[ix.f_dc_2]);   // Splat: Grundfarbe aus SH-Band 0
        } else if (E.name === 'face') {
          const l = w[ix.vertex_indices != null ? ix.vertex_indices : ix.vertex_index];
          if (l) for (let m = 1; m + 1 < l.length; m++) F.push(l[0], l[m], l[m + 1]);
        }
      }
    }
    return { pos: Float32Array.from(P), farbe: C.length === P.length ? Float32Array.from(C.map((v) => clamp(v, 0, 1))) : null, dreiecke: F.length ? Uint32Array.from(F) : null };
  }
  function glbLesen(buf) {
    const dv = new DataView(buf); let off = 12, json = null, bin = null;
    while (off + 8 <= buf.byteLength) {
      const len = dv.getUint32(off, true), typ = dv.getUint32(off + 4, true), d = buf.slice(off + 8, off + 8 + len);
      if (typ === 0x4e4f534a) json = JSON.parse(new TextDecoder().decode(d)); else if (typ === 0x004e4942) bin = d;
      off += 8 + len;
    }
    const BD = new DataView(bin || new ArrayBuffer(0));
    const acc = (i) => {
      const a = json.accessors[i], bv = json.bufferViews[a.bufferView], komp = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
      const gr = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
      const st = (bv.byteOffset || 0) + (a.byteOffset || 0), sch = bv.byteStride || komp * gr, aus = new Float32Array(a.count * komp);
      for (let i = 0; i < a.count; i++) for (let c = 0; c < komp; c++) {
        const o = st + i * sch + c * gr; let v;
        switch (a.componentType) {
          case 5126: v = BD.getFloat32(o, true); break; case 5125: v = BD.getUint32(o, true); break;
          case 5123: v = BD.getUint16(o, true); if (a.normalized) v /= 65535; break; case 5121: v = BD.getUint8(o); if (a.normalized) v /= 255; break;
          case 5122: v = BD.getInt16(o, true); if (a.normalized) v = Math.max(v / 32767, -1); break; default: v = BD.getInt8(o); if (a.normalized) v = Math.max(v / 127, -1);
        }
        aus[i * komp + c] = v;
      }
      return { d: aus, komp };
    };
    const mal = (a, b) => { const r = new Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let x = 0; for (let k = 0; k < 4; k++) x += a[k * 4 + j] * b[i * 4 + k]; r[i * 4 + j] = x; } return r; };
    const trs = (n) => {
      if (n.matrix) return n.matrix;
      const [tx, ty, tz] = n.translation || [0, 0, 0], [x, y, z, w] = n.rotation || [0, 0, 0, 1], [sx, sy, sz] = n.scale || [1, 1, 1];
      return [(1 - 2 * (y * y + z * z)) * sx, 2 * (x * y + w * z) * sx, 2 * (x * z - w * y) * sx, 0, 2 * (x * y - w * z) * sy, (1 - 2 * (x * x + z * z)) * sy, 2 * (y * z + w * x) * sy, 0,
        2 * (x * z + w * y) * sz, 2 * (y * z - w * x) * sz, (1 - 2 * (x * x + y * y)) * sz, 0, tx, ty, tz, 1];
    };
    const P = [], C = [], F = []; let bunt = false;
    const besuch = (ni, M0) => {
      const n = json.nodes[ni], M = mal(M0, trs(n));
      if (n.mesh != null) for (const pr of json.meshes[n.mesh].primitives) {
        if (pr.attributes.POSITION == null) continue;
        const p = acc(pr.attributes.POSITION).d, basis = P.length / 3;
        for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; P.push(M[0] * x + M[4] * y + M[8] * z + M[12], M[1] * x + M[5] * y + M[9] * z + M[13], M[2] * x + M[6] * y + M[10] * z + M[14]); }
        if (pr.attributes.COLOR_0 != null) { const c = acc(pr.attributes.COLOR_0); for (let i = 0; i < c.d.length; i += c.komp) C.push(c.d[i], c.d[i + 1], c.d[i + 2]); bunt = true; }
        else for (let i = 0; i < p.length; i += 3) C.push(1, 1, 1);
        if (pr.indices != null) { const ix = acc(pr.indices).d; for (let i = 0; i + 2 < ix.length; i += 3) F.push(basis + ix[i], basis + ix[i + 1], basis + ix[i + 2]); }
        else for (let i = 0; i + 2 < p.length / 3; i += 3) F.push(basis + i, basis + i + 1, basis + i + 2);
      }
      for (const k of n.children || []) besuch(k, M);
    };
    const sc = json.scenes ? json.scenes[json.scene || 0] : { nodes: json.nodes.map((_, i) => i) };
    for (const ni of sc.nodes) besuch(ni, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    return { pos: Float32Array.from(P), farbe: bunt ? Float32Array.from(C) : null, dreiecke: F.length ? Uint32Array.from(F) : null };
  }
  // Gleichmäßige Punkte auf der Oberfläche (flächengewichtet), normiert auf die Einheit der Formen
  function modellPunkte(m, anzahl, kippen) {
    const p = m.pos, nV = p.length / 3, lo = [1e30, 1e30, 1e30], hi = [-1e30, -1e30, -1e30];
    for (let i = 0; i < nV; i++) for (let c = 0; c < 3; c++) { const v = p[i * 3 + c]; if (v < lo[c]) lo[c] = v; if (v > hi[c]) hi[c] = v; }
    const mi = [0, 1, 2].map((c) => (lo[c] + hi[c]) / 2), sk = 0.84 / Math.max(1e-9, ...[0, 1, 2].map((c) => hi[c] - lo[c]));
    const pts = [], col = [];
    const nehmen = (x, y, z, r, g, b) => {
      const X = (x - mi[0]) * sk, Y = (y - mi[1]) * sk, Z = (z - mi[2]) * sk;
      const up = kippen ? Z : Y, tief = kippen ? -Y : Z;   // kippen: Modell mit z nach oben (Scans, Splats)
      pts.push([0.5 + X, 0.5 - up, m.farbe ? clamp(0.25 + 0.75 * (0.3 * r + 0.59 * g + 0.11 * b), 0.2, 1) : 0.92, tief]);
      col.push((clamp(r * 255, 0, 255) << 16) | (clamp(g * 255, 0, 255) << 8) | clamp(b * 255, 0, 255));
    };
    const F = m.dreiecke, C = m.farbe;
    if (F && F.length >= 3) {
      const nT = F.length / 3, kum = new Float64Array(nT); let sum = 0;
      for (let t = 0; t < nT; t++) {
        const a = F[t * 3] * 3, b = F[t * 3 + 1] * 3, c = F[t * 3 + 2] * 3;
        const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
        sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; kum[t] = sum;
      }
      for (let i = 0; i < anzahl; i++) {
        const r = Math.random() * sum; let lo2 = 0, hi2 = nT - 1;
        while (lo2 < hi2) { const m2 = (lo2 + hi2) >> 1; if (kum[m2] < r) lo2 = m2 + 1; else hi2 = m2; }
        let u = Math.random(), v = Math.random(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
        const a = F[lo2 * 3] * 3, b = F[lo2 * 3 + 1] * 3, c = F[lo2 * 3 + 2] * 3;
        nehmen(p[a] + (p[b] - p[a]) * u + (p[c] - p[a]) * v, p[a + 1] + (p[b + 1] - p[a + 1]) * u + (p[c + 1] - p[a + 1]) * v, p[a + 2] + (p[b + 2] - p[a + 2]) * u + (p[c + 2] - p[a + 2]) * v,
          C ? C[a] : 1, C ? C[a + 1] : 1, C ? C[a + 2] : 1);
      }
    } else {
      const schritt = Math.max(1, nV / anzahl);
      for (let f = 0; f < nV && pts.length < anzahl; f += schritt) { const i = (f | 0) * 3; nehmen(p[i], p[i + 1], p[i + 2], C ? C[i] : 1, C ? C[i + 1] : 1, C ? C[i + 2] : 1); }
    }
    return { pts, col };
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
        if (h2 < o.zelle * 6) return;   // unter ~6 Zellen unlesbar → Unterzeile weglassen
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
    const X = [], Y = [], Zt = [], V = [], F = [];
    const raum = sz.raum || (o.raum === false || sz.element ? 'aus' : sz.form || sz.modell ? 'voll' : 'wiegen');
    const welle = sz.tiefenwelle != null ? sz.tiefenwelle : raum === 'aus' ? 0 : sz.text != null ? 1 : sz.bild ? 0.4 : sz.form || sz.modell ? 0 : 0.6;
    const mitte = [R[0] + R[2] / 2, R[1] + R[3] / 2];
    if (sz.form || sz.punkte || sz.modell) {   // Punkte direkt (3D)
      const m = Math.min(R[2], R[3]), anzahl = sz.anzahl || Math.round((R[2] * R[3]) / (z * z) * 0.22 * (o._dicht || 1));
      let pts = sz.punkte, col = null;
      if (sz.modell) { if (!sz._modell) return { X, Y, Z: Zt, V, F, n: 0, mitte, raum, welle }; ({ pts, col } = modellPunkte(sz._modell, anzahl, sz.kippen)); }
      else if (!pts) pts = formPunkte(sz.form, anzahl);
      pts.forEach(([px, py, v, pz], i) => {
        X.push(mitte[0] + (px - 0.5) * m); Y.push(mitte[1] + (py - 0.5) * m); Zt.push((pz || 0) * m);
        V.push(v == null ? 1 : v); F.push(col && o.farbe === 'bild' ? col[i] : 0xffffff);
      });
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
        Zt.push(bild && raum !== 'aus' ? (v / 255 - 0.5) * Math.min(W, H) * 0.14 : 0);   // Fotos werden zum Relief
        V.push(Math.max(1, Math.round((v / 255) * st)) / st * (sz.hell || 1));
        F.push(o.farbe === 'bild' && bild ? (d[k] << 16) | (d[k + 1] << 8) | d[k + 2] : 0xffffff);
      }
    }
    return { X, Y, Z: Zt, V, F, n: X.length, mitte, raum, welle };
  }

  // ------------------------------------------------------------------ gemeinsame Schleife, Zeiger, Sichtbarkeit
  const alle = new Set();
  let raf = 0;
  const zeiger = { x: -1e9, y: -1e9 };
  function lauf(jetzt) {
    raf = 0;
    let mehr = false;
    for (const s of alle) if (!s.o.manuell && s.tick(s.o.uhr ? s.o.uhr() : jetzt)) mehr = true;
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

  // ------------------------------------------------------------------ WebGL2-Maler: alle Bewegung auf der Grafikkarte, Leuchten, Tiefenunschärfe
  const CODE_EIN = { vorn: 0, oben: 1, unten: 2, seite: 3, wirbel: 4, strom: 5, explosion: 6, staub: 7, druck: 8 };
  const CODE_WEG = { tiefe: 10, wind: 11, fallen: 12, zerfall: 13 };
  const CODE_WECHSEL = { bogen: 0, wirbel: 1, strom: 2, explosion: 3, staub: 4 };
  const CODE_DAR = { quadrat: 0, punkt: 1, zeichen: 2 };
  const VS_TEILCHEN = `#version 300 es
precision highp float;
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; layout(location=2) in vec3 aCA; layout(location=3) in vec3 aCB;
layout(location=4) in vec4 aZ1; layout(location=5) in float aZ2;
uniform vec2 uGr, uMA, uMB, uUrsprung; uniform vec4 uRA, uRB, uWelle; uniform vec3 uMaus;
uniform float uDpr, uZelle, uT, uZeit, uPhase, uArt, uDar, uHalbton, uDof, uAtmen, uD, uEnergie;
out float vHell; out vec3 vFarbe; out float vUnsch; out float vStufe; out float vWild; out float vSaat;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float rausch(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), u.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), u.x), u.y); }
vec2 feld(vec2 p){ float e = .05; return vec2(rausch(p + vec2(0, e)) - rausch(p - vec2(0, e)), -(rausch(p + vec2(e, 0)) - rausch(p - vec2(e, 0)))) / (2. * e); }
vec4 proj(vec4 t, vec2 m, vec4 r){
  if (r.z < .5) return vec4(t.xy, 1., 1.);
  vec3 p = vec3(t.xy - m, t.z);
  p.z += r.y * sin(p.x / uGr.x * 6.9 + uZeit * .9) * uGr.y * .05;
  float c = cos(r.x), s = sin(r.x);
  vec3 q = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  float k = uD / (uD - q.z);
  vec2 xy = m + q.xy * k + uAtmen * vec2(sin(uZeit * .8 + aZ1.x * 6.283), cos(uZeit * .7 + aZ1.x * 4.1)) * uZelle * .4;
  return vec4(xy, k, clamp(r.w + (k - 1.) * 2.4, .25, 1.));
}
void ein(int art, vec2 t, float T, out vec2 p, out float z, out float a){
  vec2 c = uUrsprung; float W = uGr.x, H = uGr.y, s = aZ1.x, d = s, Sp = .45, Lo = .55, dist = min(1., length(t - c) / (W * .5));
  if (art == 0) d = dist * .7 + s * .3; else if (art == 3) d = t.x / W * .6 + s * .4; else if (art == 4) d = s * .6 + dist * .4;
  else if (art == 8) { d = t.y / H * .92 + s * .08; Sp = .8; Lo = .2; } else if (art == 6) d = s * .5;
  float tt = clamp((T - d * Sp) / Lo, 0., 1.), e = 1. - pow(1. - tt, 4.);
  p = t; z = 1.; a = clamp(tt * 3., 0., 1.);
  if (art == 1) { float sy = -20. - s * H * 1.5; p.y = sy + (t.y - sy) * (1. - pow(1. - tt, 2.)); a = step(1e-4, tt); }
  else if (art == 2) { float sy = H + 20. + s * H; p.y = sy + (t.y - sy) * e; p.x = t.x + sin(e * 6. + s * 10.) * 14. * (1. - e); }
  else if (art == 3) { float sx = -40. - s * W; p.x = sx + (t.x - sx) * e; p.y = t.y + aZ1.z * 30. * (1. - e); z = 1. + (1. - e) * 1.5; }
  else if (art == 4) { vec2 q = t - c; float r1 = length(q), w1 = atan(q.y, q.x), R0 = max(W, H) * (.55 + s * .6);
    float r = R0 + (r1 - R0) * e, w = w1 + (1. - e) * (2.5 + s * 3.); p = c + vec2(cos(w), sin(w)) * r; z = 1. + (1. - e) * 1.2; }
  else if (art == 5) { vec2 st = vec2(aZ1.w * W, aZ2 * H); p = st + (t - st) * e + feld(t * .006 + vec2(T * 1.5, 0.)) * min(W, H) * .25 * (1. - e); }
  else if (art == 6) { float e2 = 1. + 2.7 * pow(tt - 1., 3.) + 1.7 * pow(tt - 1., 2.); p = c + (t - c) * e2 + aZ1.yz * 10. * (1. - tt); z = 1. + (1. - tt) * .6; a = step(1e-4, tt); }
  else if (art == 7) { float fl = h21(vec2(s * 97., floor(uZeit * 20.))); a = tt >= 1. ? 1. : (tt > 0. && fl < .25 + tt * .7 ? tt : 0.); }
  else if (art == 8) { p.x = t.x + (1. - e) * 18.; a = step(1e-4, tt); z = 1. + (1. - e) * .8; }
  else { z = 1. + (1. - e) * (4. + s * 6.); p = c + (t - c) * z + aZ1.yz * 50. * (1. - e); }
}
void weg(int art, vec2 t, float T, out vec2 p, out float z, out float a){
  float s = aZ1.x, W = uGr.x, H = uGr.y, tt = clamp((T - s * .35) / .65, 0., 1.), e = tt * tt;
  p = t; z = 1.; a = 1. - e;
  if (art == 11) { p = t + vec2(e * W * (.5 + s), -e * 60. * s) + feld(t * .006 + vec2(T, 0.)) * 60. * tt; a = 1. - e * .7; }
  else if (art == 12) { float boden = H - uZelle * (1. + floor(s * 4.)); p = vec2(t.x + aZ1.y * 30. * tt, min(t.y + H * 1.6 * e, boden)); a = 1. - .6 * tt; }
  else if (art == 13) { a = (tt < 1. && h21(vec2(s * 97., floor(uZeit * 20.))) > tt) ? 1. - tt * .5 : 0.; }
  else if (art == 10) { float k = 1. - e * .97; p = uGr * .5 + (t - uGr * .5) * k; z = k; }
  else ein(art, t, 1. - T, p, z, a);
}
void main(){
  vec4 A = proj(aA, uMA, uRA), B = proj(aB, uMB, uRB);
  vec2 p; float z = 1., a = 1., v = aA.w, k = A.z, sch = A.w, mf = 0.;
  int ph = int(uPhase + .5), art = int(uArt + .5);
  if (ph == 0) ein(art, A.xy, uT, p, z, a);
  else if (ph == 2) {
    float W = uGr.x, H = uGr.y, s = aZ1.x, tt = clamp((uT - ((A.x / W) * .9 + s * .1) * .5) / .5, 0., 1.);
    float e = tt < .5 ? 4. * tt * tt * tt : 1. - pow(-2. * tt + 2., 3.) / 2., bg = sin(3.14159 * tt);
    p = mix(A.xy, B.xy, e); v = mix(aA.w, aB.w, e); mf = e;
    if (art == 1) { vec2 c = uGr * .5, qa = A.xy - c, qb = B.xy - c; float w0 = atan(qa.y, qa.x), w1 = atan(qb.y, qb.x); if (w1 < w0) w1 += 6.28318;
      float w = w0 + (w1 - w0 + 6.28318) * e, r = mix(length(qa), length(qb), e) + bg * min(W, H) * .15 * s; p = c + vec2(cos(w), sin(w)) * r; z = 1. + bg * .4; }
    else if (art == 2) p += feld(p * .005 + vec2(uT * 2., 0.)) * min(W, H) * .3 * bg;
    else if (art == 3) { vec2 dd = p - uGr * .5; p += dd / max(length(dd), 1.) * bg * min(W, H) * (.2 + s * .4); z = 1. + bg * .8; }
    else if (art == 4) { bool u = tt < .5; p = u ? A.xy : B.xy; a = abs(1. - tt * 2.); v = u ? aA.w : aB.w; mf = u ? 0. : 1.; }
    else { p += aZ1.yz * 28. * bg; z = 1. + bg * (.5 + s); v *= 1. - bg * .25; }
    k = mix(A.z, B.z, mf); sch = mix(A.w, B.w, mf);
  }
  else if (ph == 3) weg(art, A.xy, uT, p, z, a);
  else p = A.xy;
  if (uMaus.z != 0.) { vec2 d = p - uMaus.xy; float l = length(d), R = abs(uMaus.z);
    if (l < R && l > 0.) { float f = 1. - l / R; p += sign(uMaus.z) * d / l * f * f * R * .6; } }
  if (uWelle.w > .5) { vec2 d = p - uWelle.xy; float l = length(d), ring = uWelle.z * 650.;
    p += d / max(l, 1.) * exp(-pow((l - ring) / 70., 2.)) * exp(-uWelle.z * 1.5) * 45.; }
  float hell = clamp(v, 0., 1.), sk = z * k;
  int dar = int(uDar + .5);
  float gr = dar == 1 ? (uHalbton > .5 ? uZelle * .92 * sqrt(hell) : uZelle * .75) * sk : dar == 2 ? uZelle * 1.2 * sk : max(1., (uZelle - 1.) * sk);
  float bl = uDof * min(abs(k - 1.) * 3. + max(z - 1., 0.) * .2, 2.5);
  gr *= 1. + bl;
  float deck = ((dar == 1 && uHalbton > .5) ? a : a * hell) * sch / ((1. + bl) * (1. + bl)) * uEnergie;
  vHell = deck; vFarbe = mix(aCA, aCB, mf); vUnsch = bl; vStufe = hell; vWild = (ph != 1 && z > 1.02) ? 1. : 0.; vSaat = aZ1.x;
  if (deck < .006) { gl_Position = vec4(2., 2., 0., 1.); gl_PointSize = 0.; return; }
  gl_Position = vec4(p.x / uGr.x * 2. - 1., 1. - p.y / uGr.y * 2., 0., 1.);
  gl_PointSize = clamp(gr * uDpr, 1., 63.);
}`;
  const FS_TEILCHEN = `#version 300 es
precision highp float;
in float vHell; in vec3 vFarbe; in float vUnsch; in float vStufe; in float vWild; in float vSaat;
uniform vec3 uTinte; uniform float uDar, uBunt, uZeichenN, uZeit; uniform sampler2D uAtlas;
out vec4 o;
void main(){
  vec2 q = gl_PointCoord - .5; float m; int dar = int(uDar + .5);
  if (dar == 0) { float r = max(abs(q.x), abs(q.y)); m = 1. - smoothstep(.5 - .03 - .3 * min(vUnsch, 1.), .5, r); }
  else if (dar == 1) { m = 1. - smoothstep(.5 - .1 - .35 * min(vUnsch, 1.), .5, length(q)); }
  else { float n = uZeichenN, w = fract(sin(vSaat * 917.1 + floor(uZeit * 14.) * 13.7) * 43758.5);
    float i = vWild > .5 ? 1. + floor(w * (n - 1.)) : clamp(floor(vStufe * (n - 1.) + .5), 1., n - 1.);
    m = texture(uAtlas, vec2((i + gl_PointCoord.x) / n, gl_PointCoord.y)).a; }
  vec3 c = uBunt > .5 ? vFarbe : uTinte; float a = m * vHell;
  o = vec4(c * a, a);
}`;
  const VS_VOLL = `#version 300 es
out vec2 vUv; void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); vUv = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
  const FS_VERBLASSEN = `#version 300 es
precision mediump float; in vec2 vUv; uniform sampler2D uQ, uT; uniform float uSpur; out vec4 o;
void main(){ o = max(max(texture(uQ, vUv) * uSpur - 2. / 255., 0.), texture(uT, vUv)); }`;
  const FS_WEICH = `#version 300 es
precision mediump float; in vec2 vUv; uniform sampler2D uQ; uniform vec2 uR; uniform float uSchwelle; out vec4 o;
vec4 t(vec2 p){ return max(texture(uQ, p) - uSchwelle, 0.); }
void main(){ vec4 c = t(vUv) * .227;
  c += (t(vUv + uR) + t(vUv - uR)) * .1946; c += (t(vUv + 2. * uR) + t(vUv - 2. * uR)) * .1216;
  c += (t(vUv + 3. * uR) + t(vUv - 3. * uR)) * .054; c += (t(vUv + 4. * uR) + t(vUv - 4. * uR)) * .0162; o = c; }`;
  const FS_MISCHEN = `#version 300 es
precision mediump float; in vec2 vUv; uniform sampler2D uS, uB1, uB2; uniform float uGlow; out vec4 o;
void main(){ vec4 s = texture(uS, vUv); vec3 c = s.rgb + (texture(uB1, vUv).rgb * .7 + texture(uB2, vUv).rgb * 1.1) * uGlow;
  float a = clamp(max(max(c.r, c.g), max(c.b, s.a)), 0., 1.); o = vec4(min(c, vec3(a)), a); }`;

  function farbeRGB(farbe) {
    const c = document.createElement('canvas').getContext('2d');
    c.fillStyle = farbe || '#e6edf3'; c.fillRect(0, 0, 1, 1);
    const d = c.getImageData(0, 0, 1, 1).data;
    return [d[0] / 255, d[1] / 255, d[2] / 255];
  }

  class GLMaler {
    constructor(gl, o) {
      this.gl = gl; this.o = o;
      const prog = (vs, fs) => {
        const p = gl.createProgram();
        for (const [typ, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
          const sh = gl.createShader(typ); gl.shaderSource(sh, src); gl.compileShader(sh);
          if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
          gl.attachShader(p, sh);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); }
        return { p, u };
      };
      this.P = prog(VS_TEILCHEN, FS_TEILCHEN);
      this.Pv = prog(VS_VOLL, FS_VERBLASSEN);
      this.Pw = prog(VS_VOLL, FS_WEICH);
      this.Pm = prog(VS_VOLL, FS_MISCHEN);
      this.vao = gl.createVertexArray();
      this.leer = gl.createVertexArray();
      // Zeichen-Atlas für die ASCII-Darstellung
      const zs = o.zeichen, ac = document.createElement('canvas'), ax = ac.getContext('2d');
      ac.width = zs.length * 32; ac.height = 32;
      ax.font = '700 26px ui-monospace, Consolas, monospace'; ax.textAlign = 'center'; ax.textBaseline = 'middle'; ax.fillStyle = '#fff';
      for (let i = 0; i < zs.length; i++) ax.fillText(zs[i], i * 32 + 16, 17);
      this.atlas = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.atlas);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ac);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      this.ziel = [];
    }
    flaeche(w, h) {
      const gl = this.gl, t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      return { t, f, w, h };
    }
    groesse(w, h) {
      const gl = this.gl;
      for (const z of this.ziel) { gl.deleteTexture(z.t); gl.deleteFramebuffer(z.f); }
      const h2 = [Math.max(1, w >> 1), Math.max(1, h >> 1)], h4 = [Math.max(1, w >> 2), Math.max(1, h >> 2)];
      this.A = this.flaeche(w, h); this.B = this.flaeche(w, h); this.T = this.flaeche(w, h);
      this.H1 = this.flaeche(...h2); this.H2 = this.flaeche(...h2); this.Q1 = this.flaeche(...h4); this.Q2 = this.flaeche(...h4);
      this.ziel = [this.A, this.B, this.T, this.H1, this.H2, this.Q1, this.Q2];
    }
    laden(s) {
      const gl = this.gl, N = s.N;
      const puffer = (daten) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, daten, gl.STATIC_DRAW); return b; };
      for (const b of this.puffer || []) gl.deleteBuffer(b);
      const z1 = new Float32Array(N * 4);
      for (let j = 0; j < N; j++) { z1[j * 4] = s.seed[j]; z1[j * 4 + 1] = s.ax[j]; z1[j * 4 + 2] = s.ay[j]; z1[j * 4 + 3] = s.h1[j]; }
      this.bZ1 = puffer(z1); this.bZ2 = puffer(s.h2);
      this.bS = []; this.bF = [];
      for (let k = 0; k < s.TX.length; k++) {
        const d = new Float32Array(N * 4), f = new Uint8Array(N * 3);
        for (let j = 0; j < N; j++) {
          d[j * 4] = s.TX[k][j]; d[j * 4 + 1] = s.TY[k][j]; d[j * 4 + 2] = s.TZ[k][j]; d[j * 4 + 3] = s.TV[k][j];
          const c = s.TF[k][j]; f[j * 3] = c >> 16 & 255; f[j * 3 + 1] = c >> 8 & 255; f[j * 3 + 2] = c & 255;
        }
        this.bS.push(puffer(d)); this.bF.push(puffer(f));
      }
      this.puffer = [this.bZ1, this.bZ2, ...this.bS, ...this.bF];
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bZ1); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bZ2); gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 1, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.tinte = farbeRGB(s.farbe);
    }
    voll(P, ziel, setzen) {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, ziel ? ziel.f : null);
      gl.viewport(0, 0, ziel ? ziel.w : gl.drawingBufferWidth, ziel ? ziel.h : gl.drawingBufferHeight);
      gl.useProgram(P.p); setzen(P.u);
      gl.bindVertexArray(this.leer); gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    tex(einheit, t, ort) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + einheit); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(ort, einheit); }
    malen(s, jetzt, still) {
      const gl = this.gl, o = s.o, L = s.lage, N = s.N, U = this.P.u;
      const ka = L.k || 0, kb = L.art === 'wechsel' ? L.b : ka;
      const phase = L.art === 'einflug' ? 0 : L.art === 'wechsel' ? 2 : L.art === 'abgang' ? 3 : 1;
      const art = phase === 0 ? CODE_EIN[o.auftritt] : phase === 3 ? (CODE_WEG[o.abgang] != null ? CODE_WEG[o.abgang] : CODE_EIN[o.abgang] || 0)
        : phase === 2 ? CODE_WECHSEL[L.wechsel || (o.szenen[kb] && o.szenen[kb].wechsel) || o.wechsel] || 0 : 0;
      const spur = still || phase === 1 ? 0 : o.spur;
      const cur = this.A, prev = this.B;
      // 1) Teilchen in eine eigene Fläche (bei Spur) oder direkt ins Bild
      const teil = spur > 0 ? this.T : cur;
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER, teil.f); gl.viewport(0, 0, teil.w, teil.h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      if (o.darstellung === 'punkt') gl.blendFunc(gl.ONE, gl.ONE); else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(this.P.p);
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bS[ka]); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bS[kb]); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bF[ka]); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.UNSIGNED_BYTE, true, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.bF[kb]); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.UNSIGNED_BYTE, true, 0, 0);
      const zeit = still ? 0 : jetzt / 1000, W = s.W, H = s.H;
      gl.uniform2f(U.uGr, W, H); gl.uniform1f(U.uDpr, s.dpr); gl.uniform1f(U.uZelle, o.zelle); gl.uniform1f(U.uT, L.T || 0);
      gl.uniform1f(U.uZeit, zeit); gl.uniform1f(U.uPhase, phase); gl.uniform1f(U.uArt, art);
      gl.uniform1f(U.uDar, CODE_DAR[o.darstellung] || 0); gl.uniform1f(U.uHalbton, o.halbton ? 1 : 0);
      gl.uniform1f(U.uDof, o.unschaerfe);
      // Helligkeit pro Teilchen nach Füllung: viele Punkte pro Zelle dürfen zusammen nicht zu einer weißen Fläche werden
      const fl = o.fuellung || (o.darstellung === 'punkt' ? 3 : 1);
      gl.uniform1f(U.uEnergie, o.darstellung === 'punkt' && !o.halbton ? clamp(0.75 / (fl * 0.5625), 0.15, 1) : 1); gl.uniform1f(U.uAtmen, o.atmen && !still ? 1 : 0); gl.uniform1f(U.uD, s.D);
      gl.uniform2f(U.uUrsprung, o.ursprung ? o.ursprung[0] * W : W / 2, o.ursprung ? o.ursprung[1] * H : H / 2);
      const raum = (k) => [s.winkel(k, jetzt, still), s.welleAmp[k], s.raumArt[k] === 'aus' ? 0 : 1, s.raumArt[k] === 'voll' ? 0.7 : 1];
      gl.uniform2f(U.uMA, ...s.mitte[ka]); gl.uniform2f(U.uMB, ...s.mitte[kb]);
      gl.uniform4f(U.uRA, ...raum(ka)); gl.uniform4f(U.uRB, ...raum(kb));
      const r = s.c.getBoundingClientRect(), mx = zeiger.x - r.left, my = zeiger.y - r.top;
      const drin = !still && o.maus && mx > -50 && my > -50 && mx < W + 50 && my < H + 50;
      gl.uniform3f(U.uMaus, mx, my, drin ? (o.maus === 'an' ? -1 : 1) * o.radius * 1.4 : 0);
      const w = s.wellePunkt, alter = w ? (jetzt - w[2]) / 1000 : 9;
      gl.uniform4f(U.uWelle, w ? w[0] : 0, w ? w[1] : 0, alter, alter < 2.5 && !still ? 1 : 0);
      gl.uniform3f(U.uTinte, ...this.tinte); gl.uniform1f(U.uBunt, o.farbe === 'bild' ? 1 : 0);
      gl.uniform1f(U.uZeichenN, o.zeichen.length);
      this.tex(0, this.atlas, U.uAtlas);
      gl.drawArrays(gl.POINTS, 0, N);
      gl.bindVertexArray(null);
      gl.disable(gl.BLEND);
      // 2) Spur: altes Bild abklingen lassen und per Maximum mischen (Summe würde zu einer weißen Wand)
      if (spur > 0) this.voll(this.Pv, cur, (u) => { this.tex(0, prev.t, u.uQ); this.tex(1, this.T.t, u.uT); gl.uniform1f(u.uSpur, spur); });
      // 3) Leuchten: halbe und viertel Auflösung weichzeichnen
      const glow = o.leuchten || 0;
      if (glow > 0) {
        const weich = (q, z, dx, dy, sw) => this.voll(this.Pw, z, (u) => { this.tex(0, q.t, u.uQ); gl.uniform2f(u.uR, dx / q.w, dy / q.h); gl.uniform1f(u.uSchwelle, sw || 0); });
        weich(cur, this.H1, 1.5, 0, 0.22); weich(this.H1, this.H2, 0, 1.5);
        weich(this.H2, this.Q1, 2, 0); weich(this.Q1, this.Q2, 0, 2);
      }
      // 4) auf den Bildschirm
      this.voll(this.Pm, null, (u) => { this.tex(0, cur.t, u.uS); this.tex(1, this.H2.t, u.uB1); this.tex(2, this.Q2.t, u.uB2); gl.uniform1f(u.uGlow, glow); });
      this.A = prev; this.B = cur;
    }
    leeren() {
      const gl = this.gl;
      for (const z of [null, this.A, this.B]) { gl.bindFramebuffer(gl.FRAMEBUFFER, z ? z.f : null); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
    }
  }

  // ------------------------------------------------------------------ der Schwarm
  class Schwarm {
    constructor(canvas, opt) {
      const o = Object.assign({}, STANDARD, STILE[opt.stil] || {}, opt);
      if (typeof opt.wechsel === 'number') { o.wechselDauer = opt.wechsel; o.wechsel = (STILE[opt.stil] || STANDARD).wechsel; }
      this.c = canvas; this.o = o; this.par = 0; this.wellePunkt = null; this.tJetzt = 0;
      this.zeit = () => (this.o.uhr ? this.o.uhr() : performance.now());   // eigene Uhr: Export Bild für Bild
      // Motor: WebGL2 (Grafikkarte, Leuchten, viele Teilchen) oder Canvas 2D (Rückfall, Lichtstriche)
      if (o.motor !== '2d' && o.darstellung !== 'strich' && typeof WebGL2RenderingContext !== 'undefined') {
        let gl = null;
        try { gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true }); } catch (e) { gl = null; }
        if (gl) {
          try { this.maler = new GLMaler(gl, o); this.gl = gl; }
          catch (e) { console.warn('pixelweb: WebGL nicht nutzbar, nehme Canvas 2D', e); const neu = canvas.cloneNode(false); canvas.replaceWith(neu); this.c = canvas = neu; }
        }
      }
      if (!this.gl) this.ctx = canvas.getContext('2d');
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
      this.geladen = this.laden().then(() => { if (this.aus) return; this.messen(); this.bereit = true; this.starten(); });
    }

    laden() {
      const o = this.o;
      return Promise.all([
        ...o.szenen.filter((s) => s.bild && !s._bild).map((s) => bildLaden(s.bild).then((im) => (s._bild = im))),
        ...o.szenen.filter((s) => s.modell && !s._modell).map((s) => modellLaden(s.modell, s.modellName).then((m) => (s._modell = m))
          .catch((e) => { console.warn('pixelweb: Modell nicht lesbar', e); s._modell = null; })),
        document.fonts ? document.fonts.ready : 0,
      ]);
    }

    // Optionen ändern ohne neue Canvas (Studio): neu abtasten, neu starten
    umbauen(opt) {
      const o = Object.assign({}, STANDARD, STILE[opt.stil] || {}, opt);
      if ((o.darstellung === 'strich') !== (this.o.darstellung === 'strich') && this.gl) throw new Error('Wechsel zu/von strich braucht eine neue Canvas');
      this.o = o; if (this.maler) this.maler.o = o;
      this.bereit = false; this.lage = { art: 'leer', k: 0, T: 0, t0: 0 }; this.phase = null;
      this.geladen = this.laden().then(() => { if (this.aus) return; this.messen(); this.bereit = true; this.starten(); });
      return this.geladen;
    }

    // Farbe ändern ohne neu aufzubauen (Studio-Regler)
    farbeSetzen(f) { this.o.farbe = f; this.farbe = f; if (this.maler) this.maler.tinte = farbeRGB(f); }

    // Ein Bild zur Zeit t malen, unabhängig von Sichtbarkeit und Bildschirm-Takt (Export)
    bild(t) { if (!this.bereit) return false; this.sichtbar = true; this.anteil = 1; return this.tick(t); }

    messen() {
      const o = this.o, r = this.c.getBoundingClientRect();
      this.dpr = o.dpr || Math.min(2, g.devicePixelRatio || 1);
      this.W = Math.max(1, r.width); this.H = Math.max(1, r.height);
      this.c.width = Math.round(this.W * this.dpr); this.c.height = Math.round(this.H * this.dpr);
      if (this.ctx) this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      else this.maler.groesse(this.c.width, this.c.height);
      this.D = Math.max(this.W, this.H) * 1.1;   // Abstand der Kamera für die Perspektive
      if (!o.farbeFest) this.farbe = o.farbe && o.farbe !== 'bild' ? o.farbe : getComputedStyle(this.c).color || '#e6edf3';
      const her = [r.left, r.top];
      o._dicht = this.gl ? 1.3 : 1;
      const proben = o.szenen.map((sz) => abtasten(sz, this.W, this.H, o, her));
      const fuell = this.gl ? (o.fuellung || (o.darstellung === 'punkt' ? 3 : 1)) : 1;
      let N = Math.min(this.gl ? o.maxGL : o.max, Math.max(1, ...proben.map((p) => p.n * fuell)));
      const zitter = this.gl && o.darstellung === 'punkt' ? o.zelle * 0.9 : 0;   // dichte Wolke statt Raster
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
      this.TX = []; this.TY = []; this.TZ = []; this.TV = []; this.TF = [];
      this.QX = []; this.QY = []; this.QK = []; this.QS = [];
      this.mitte = proben.map((p) => p.mitte); this.raumArt = proben.map((p) => p.raum); this.welleAmp = proben.map((p) => p.welle);
      this.phase = this.phase || proben.map(() => Math.random() * 6.283);
      for (const p of proben) {
        const idx = [];
        if (p.n > N) { for (let i = 0; i < p.n; i++) idx.push(i); for (let i = p.n - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; } idx.length = N; }
        else { for (let i = 0; i < N; i++) idx.push(i < p.n ? i : (Math.random() * p.n) | 0); }
        const key = idx.map((i) => (p.n ? p.X[i] : Math.random() * this.W) + (Math.random() - 0.5) * o.zelle * 4);
        const ord = idx.map((_, i) => i).sort((a, b) => key[a] - key[b]);
        const tx = new Float32Array(N), ty = new Float32Array(N), tz = new Float32Array(N), tv = new Float32Array(N), tf = new Uint32Array(N);
        for (let j = 0; j < N; j++) {
          const i = idx[ord[j]];
          if (p.n) {
            tx[j] = p.X[i] + (Math.random() - 0.5) * zitter; ty[j] = p.Y[i] + (Math.random() - 0.5) * zitter; tz[j] = p.Z[i] + (Math.random() - 0.5) * zitter * 2;
            tv[j] = p.V[i]; tf[j] = p.F[i];
          } else { tx[j] = Math.random() * this.W; ty[j] = Math.random() * this.H; tv[j] = 0; tf[j] = 0xffffff; }
        }
        this.TX.push(tx); this.TY.push(ty); this.TZ.push(tz); this.TV.push(tv); this.TF.push(tf);
        this.QX.push(new Float32Array(N)); this.QY.push(new Float32Array(N)); this.QK.push(new Float32Array(N)); this.QS.push(new Float32Array(N));
      }
      if (this.gl) { this.farbe = this.farbe || '#e6edf3'; this.maler.laden(this); }
      if (ruhig() || this.lage.art === 'halten') { this.leeren(); this.zeichnen(this.zeit(), ruhig()); }
    }

    leeren() { if (this.gl) this.maler.leeren(); else this.ctx.clearRect(0, 0, this.W, this.H); }

    // ---------- Raum: Drehung, Perspektive, Atmen (gleiche Rechnung wie im Shader)
    winkel(k, jetzt, still) {
      const r = this.raumArt[k];
      if (r === 'aus') return 0;
      const t = still ? 0 : jetzt / 1000;
      return (r === 'voll' ? t * 0.35 + this.phase[k] : Math.sin(t * 0.5 + this.phase[k]) * 0.3) + this.par;
    }
    parallaxe(still) {
      if (still || this.raumArt.every((r) => r === 'aus')) return;
      const r = this.c.getBoundingClientRect();
      const drin = zeiger.x >= r.left && zeiger.x <= r.right && zeiger.y >= r.top && zeiger.y <= r.bottom;
      this.par += ((drin ? ((zeiger.x - r.left) / r.width - 0.5) * 0.55 : 0) - this.par) * 0.05;
    }
    projiziere(k, jetzt, still) {
      const N = this.N, TX = this.TX[k], TY = this.TY[k], TZ = this.TZ[k], QX = this.QX[k], QY = this.QY[k], QK = this.QK[k], QS = this.QS[k];
      if (this.raumArt[k] === 'aus') { QX.set(TX); QY.set(TY); QK.fill(1); QS.fill(1); return; }
      const [mx, my] = this.mitte[k], w = this.winkel(k, jetzt, still), c = Math.cos(w), si = Math.sin(w), D = this.D, W = this.W;
      const t = still ? 0 : jetzt / 1000, wa = this.welleAmp[k] * this.H * 0.05, atm = this.o.atmen && !still ? this.o.zelle * 0.4 : 0;
      const basis = this.raumArt[k] === 'voll' ? 0.7 : 1;
      for (let j = 0; j < N; j++) {
        const X = TX[j] - mx, Y = TY[j] - my, Z = TZ[j] + (wa ? wa * Math.sin(X / W * 6.9 + t * 0.9) : 0);
        const x2 = X * c + Z * si, z2 = -X * si + Z * c, kk = D / (D - z2), sd = this.seed[j];
        QX[j] = mx + x2 * kk + (atm ? atm * Math.sin(t * 0.8 + sd * 6.283) : 0);
        QY[j] = my + Y * kk + (atm ? atm * Math.cos(t * 0.7 + sd * 4.1) : 0);
        QK[j] = kk; QS[j] = clamp(basis + (kk - 1) * 2.4, 0.25, 1);
      }
    }

    starten() {
      const o = this.o;
      if (ruhig()) { this.lage = { art: 'halten', k: this.naechste ? this.naechste() : 0, t0: 0 }; this.zeichnen(0, true); o.fertig && o.fertig(this); return; }
      if (o.steuerung === 'auto') this.setze('einflug', 0);
      wecken();
    }
    setze(art, k, b) { this.lage = { art, k, b, T: 0, t0: this.zeit() }; }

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
            if (L.art === 'abgang') { this.setze(o.schleife ? 'einflug' : 'leer', 0); if (!o.schleife) { this.leeren(); return false; } }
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
      const W = this.W, H = this.H, tx = this.QX[k][j], ty = this.QY[k][j], s = this.seed[j];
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
        case 'staub': a = tt >= 1 ? 1 : tt > 0 ? (hash(j, (this.tJetzt / 50) | 0) < 0.25 + tt * 0.7 ? tt : 0) : 0; break;
        case 'druck': x = tx + (1 - e) * 18; a = tt > 0 ? 1 : 0; z = 1 + (1 - e) * 0.8; break;
        default: {   // vorn
          z = 1 + (1 - e) * (4 + s * 6);
          x = cx + (tx - cx) * z + this.ax[j] * 50 * (1 - e); y = cy + (ty - cy) * z + this.ay[j] * 50 * (1 - e);
        }
      }
      R[0] = x; R[1] = y; R[2] = z; R[3] = a; R[4] = this.TV[k][j];
    }

    weg(art, j, T, k, R) {
      const W = this.W, H = this.H, tx = this.QX[k][j], ty = this.QY[k][j], s = this.seed[j];
      const tt = clamp((T - s * 0.35) / 0.65, 0, 1), e = tt * tt;
      R[4] = this.TV[k][j]; R[2] = 1; R[3] = 1 - e;
      switch (art) {
        case 'wind': { const F = wirbelfeld(tx * 0.006 + T, ty * 0.006); R[0] = tx + e * W * (0.5 + s) + F[0] * 60 * tt; R[1] = ty - e * 60 * s + F[1] * 60 * tt; R[3] = 1 - e * 0.7; return; }
        case 'fallen': { const boden = H - this.o.zelle * (1 + ((s * 4) | 0)); R[0] = tx + this.ax[j] * 30 * tt; R[1] = Math.min(ty + H * 1.6 * e, boden); R[3] = 1 - 0.6 * tt; return; }
        case 'zerfall': R[0] = tx; R[1] = ty; R[3] = tt < 1 && hash(j, (this.tJetzt / 50) | 0) > tt ? 1 - tt * 0.5 : 0; return;
        case 'tiefe': { const z = 1 - e * 0.97; R[0] = W / 2 + (tx - W / 2) * z; R[1] = H / 2 + (ty - H / 2) * z; R[2] = z; return; }
        default: this.ein(art, j, 1 - T, k, R);
      }
    }

    morph(art, j, T, a, b, R) {
      const W = this.W, H = this.H, x0 = this.QX[a][j], y0 = this.QY[a][j], x1 = this.QX[b][j], y1 = this.QY[b][j], s = this.seed[j];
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
      if (this.gl) { this.wellePunkt = [mx, my, this.zeit()]; return; }
      for (let j = 0; j < this.N; j++) {
        const dx = this.QX[k][j] - mx, dy = this.QY[k][j] - my, d = Math.hypot(dx, dy);
        if (d < R && d > 0) { const f = (1 - d / R) * 22; this.vx[j] += (dx / d) * f; this.vy[j] += (dy / d) * f; }
      }
    }

    // ---------- Zeichnen
    zeichnen(jetzt, still) {
      const L = this.lage;
      if (L.art === 'leer') return;
      this.tJetzt = jetzt;
      this.parallaxe(still);
      if (this.gl) return this.maler.malen(this, jetzt, still);
      this.projiziere(L.k, jetzt, still);
      if (L.art === 'wechsel') this.projiziere(L.b, jetzt, still);
      this.zeichnen2d(jetzt, still);
    }

    zeichnen2d(jetzt, still) {
      const o = this.o, ctx = this.ctx, W = this.W, H = this.H, N = this.N, L = this.lage, R = this.R, Z = o.zelle;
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
        else { R[0] = this.QX[L.k][j]; R[1] = this.QY[L.k][j]; R[2] = 1; R[3] = 1; R[4] = this.TV[L.k][j] * (!still && Math.random() < 0.004 ? 1.5 : 1); }
        { const kb = L.art === 'wechsel' ? L.b : L.k, m = L.art === 'wechsel' ? T : 0, QK = this.QK, QS = this.QS;
          R[2] *= QK[L.k][j] + (QK[kb][j] - QK[L.k][j]) * m; R[4] *= QS[L.k][j] + (QS[kb][j] - QS[L.k][j]) * m; }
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
    stopp() {
      this.aus = true; alle.delete(this); this.ro.disconnect(); if (io) io.unobserve(this.c);
      if (this.gl) { const e = this.gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }   // Browser erlauben nur wenige WebGL-Flächen
    }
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
      szenen: [sz], steuerung: d.pixelSteuerung || 'sicht', schleife: false, maus: o.maus || 'weg', motor: '2d', raum: false, atmen: false,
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

  const api = { pixelSchwarm, pixelSeite, pixelUebergang, pixelBuehne, STILE, modellLaden };
  Object.assign(g, api);
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
