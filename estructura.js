/* Relevamiento migración Integra → DMS · corrección de la estructura comercial al publicar (T-024 E7, D-199, D-200 y D-204). Sin datos en el código.
   1) Ajustes por RSA (relevamiento/ajustes-estructura.csv del repo privado): reemplazan la estructura de la base de rentabilidad
      para un RSA puntual (excepciones validadas con el CRM). Columnas: id_rsa;direccion;gerente_comercial;gerente_cuenta;ejecutivo;motivo.
   2) Un director nunca es gerente: si figura como gerente de otra dirección, la fila pasa a su propia dirección;
      si figura como gerente de su dirección, ese nivel queda vacío (y si debajo hay un gerente de cuenta que no es director,
      ese pasa a ser el gerente comercial; si eso no corresponde, se corrige con un ajuste).
   3) Gerente de cuenta igual al gerente comercial = sin gerente de cuenta.
   Un nivel vacío se muestra como «(Sin gerente comercial)» / «(Sin gerente de cuenta)»: el filtro en cascada necesita una opción para elegir.
   4) D-200: cifrar con una llave dada, para actualizar las carteras sin cambiar el link. */
(function (g) {
  "use strict";
  var D = g.REL_DATOS;
  var SIN_GC = "(Sin gerente comercial)", SIN_GCU = "(Sin gerente de cuenta)";
  function vacio(x) { var s = String(x == null ? "" : x).trim(); return !s || s === SIN_GC || s === SIN_GCU || /^#n\/?a$/i.test(s); }

  /* t = [dirección, gerente comercial, gerente de cuenta, ejecutivo]; dirs = { clavePersona: nombre como dirección } */
  function normalizar(t, dirs) {
    var k = D.clavePersona, d = t[0], gc = vacio(t[1]) ? "" : t[1], gcu = vacio(t[2]) ? "" : t[2], ej = t[3];
    function esDir(x) { return !!x && Object.prototype.hasOwnProperty.call(dirs, k(x)); }
    if (vacio(d)) return t.slice();
    if (esDir(gc) && k(gc) !== k(d)) d = dirs[k(gc)];
    else if (!esDir(gc) && esDir(gcu) && k(gcu) !== k(d)) d = dirs[k(gcu)];
    if (esDir(gc)) { gc = ""; if (gcu && !esDir(gcu)) { gc = gcu; gcu = ""; } }
    if (esDir(gcu)) gcu = "";
    if (gc && gcu && k(gc) === k(gcu)) gcu = "";
    return [d, gc || SIN_GC, gcu || SIN_GCU, ej];
  }

  /* D-204: una sola escritura por persona en todos los niveles (la más usada). Un gerente puede tener cuentas propias:
     no se lo saca del nivel ejecutivo, solo se unifica cómo se escribe su nombre. */
  function unificarPersonas(pq) {
    var k = D.clavePersona, cuenta = {}, canon = {};
    pq.est.forEach(function (t) { t.forEach(function (x) { if (vacio(x)) return; var c = k(x), m = cuenta[c] || (cuenta[c] = {}); m[x] = (m[x] || 0) + 1; }); });
    var dobles = 0;
    Object.keys(cuenta).forEach(function (c) {
      var ops = Object.keys(cuenta[c]);
      if (ops.length > 1) dobles++;
      canon[c] = ops.sort(function (a, b) { return cuenta[c][b] - cuenta[c][a] || a.localeCompare(b, "es"); })[0];
    });
    pq.est = pq.est.map(function (t) { return t.map(function (x) { return vacio(x) ? x : canon[k(x)] || x; }); });
    return dobles;
  }

  function aplicar(pq) {
    var unificadas = unificarPersonas(pq), dirs = {};
    pq.est.forEach(function (t) { if (!vacio(t[0])) dirs[D.clavePersona(t[0])] = t[0]; });
    var nuevo = [], idx = {}, mapa = pq.est.map(function (t) {
      var n = normalizar(t, dirs), j = n.join("\u0001");
      if (!(j in idx)) { idx[j] = nuevo.length; nuevo.push(n); }
      return idx[j];
    });
    var corregidas = 0;
    pq.est.forEach(function (t, i) { if (t.join("\u0001") !== nuevo[mapa[i]].join("\u0001")) corregidas++; });
    pq.est = nuevo;
    pq.cli.forEach(function (c) { if (c[2] >= 0) c[2] = mapa[c[2]]; });
    return { estructuras: nuevo.length, corregidas: corregidas, unificadas: unificadas };
  }

  /* Ajustes por RSA sobre el texto de la base de rentabilidad (antes de armar) */
  function csvCampo(x) { x = String(x == null ? "" : x); return /[;"\r\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; }
  function rsaClave(x) { return String(x == null ? "" : x).trim().replace(/^0+/, ""); }
  function leerAjustes(txt) {
    var out = {};
    if (!txt) return out;
    var f = D.parseCSV(txt, ";"), cab = (f.shift() || []).map(D.sinAcentos);
    var i = { r: cab.indexOf("id_rsa"), d: cab.indexOf("direccion"), gc: cab.indexOf("gerente_comercial"), gcu: cab.indexOf("gerente_cuenta"), e: cab.indexOf("ejecutivo") };
    if (i.r < 0 || i.d < 0 || i.gc < 0 || i.gcu < 0 || i.e < 0) throw new Error("ajustes-estructura.csv no tiene las columnas esperadas (id_rsa, direccion, gerente_comercial, gerente_cuenta, ejecutivo).");
    f.forEach(function (x) { var r = rsaClave(x[i.r]); if (r) out[r] = [x[i.d], x[i.gc], x[i.gcu], x[i.e]].map(function (y) { return String(y || "").trim(); }); });
    return out;
  }
  function ajustar(csv, ajTxt) {
    var aj = leerAjustes(ajTxt), n = Object.keys(aj).length, usados = 0;
    if (!n) return { csv: csv, ajustes: 0, aplicados: 0 };
    var filas = D.parseCSV(csv, ";"), cab = (filas[0] || []).map(D.sinAcentos);
    function col(re) { for (var i = 0; i < cab.length; i++) if (re.test(cab[i])) return i; return -1; }
    var c = [col(/^direccion/), col(/^gerente comercial/), col(/^gerente cuenta/), col(/^ejecutivo/)], iR = col(/^id_rsa$/);
    if (iR < 0 || c.some(function (x) { return x < 0; })) return { csv: csv, ajustes: n, aplicados: 0 };
    filas.slice(1).forEach(function (f) { var a = aj[rsaClave(f[iR])]; if (a) { c.forEach(function (j, k) { f[j] = a[k]; }); usados++; } });
    return { csv: filas.map(function (f) { return f.map(csvCampo).join(";"); }).join("\n") + "\n", ajustes: n, aplicados: usados };
  }

  /* Cifrado con una llave existente (la del link vigente): mismo formato que REL_DATOS.cifrar */
  function cifrarCon(obj, clave) {
    var raw = D.deb64u(clave), iv = crypto.getRandomValues(new Uint8Array(12));
    if (raw.length !== 32) return Promise.reject(new Error("La llave del link guardado no es válida."));
    var ts = new CompressionStream("deflate-raw"), w = ts.writable.getWriter();
    w.write(new TextEncoder().encode(JSON.stringify(obj))); w.close();
    return new Response(ts.readable).arrayBuffer().then(function (z) {
      return crypto.subtle.importKey("raw", raw, { name: "AES-GCM" }, false, ["encrypt"]).then(function (k) { return crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, k, z); });
    }).then(function (ct) {
      ct = new Uint8Array(ct);
      var bin = new Uint8Array(16 + ct.length); bin.set([82, 68, 77, 49], 0); bin.set(iv, 4); bin.set(ct, 16);
      return { bin: bin, clave: clave };
    });
  }

  if (D && D.armar && !D.armar.corrige) {
    var original = D.armar;
    D.armar = function (base, vinculos, csv, asigTxt, ciclosObj, ajTxt) {
      var a = ajustar(csv, ajTxt), r = original.call(this, base, vinculos, a.csv, asigTxt, ciclosObj), c = aplicar(r.paquete);
      r.stats.ejecutivos = c.estructuras; r.stats.estructuraCorregida = c.corregidas; r.stats.personasUnificadas = c.unificadas; r.stats.ajustes = { cargados: a.ajustes, aplicados: a.aplicados };
      return r;
    };
    D.armar.corrige = true;
  }
  g.REL_ESTRUCTURA = { VER: "0.3.3", normalizar: normalizar, aplicar: aplicar, ajustar: ajustar, leerAjustes: leerAjustes, cifrarCon: cifrarCon, SIN_GC: SIN_GC, SIN_GCU: SIN_GCU };
})(typeof window !== "undefined" ? window : globalThis);
