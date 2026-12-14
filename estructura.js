/* Relevamiento migración Integra → DMS · corrección de la estructura comercial al publicar (T-024 E7, regla mixta, Pablo 14/12).
   Se aplica sobre las carteras que arma REL_DATOS.armar, sin tocar las fuentes. Sin datos en el código.
   1) Un director nunca es gerente: si figura como gerente de otra dirección, la fila pasa a su propia dirección;
      si figura como gerente de su dirección, ese nivel queda vacío (y si debajo hay un gerente de cuenta que no es director,
      ese pasa a ser el gerente comercial: coincide con el árbol de unidades del CRM).
   2) Gerente de cuenta igual al gerente comercial = sin gerente de cuenta.
   Un nivel vacío se muestra como «(Sin gerente comercial)» / «(Sin gerente de cuenta)»: el filtro en cascada necesita una opción para elegir. */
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
    /* director cargado como gerente de otra dirección → la fila pasa a su propia dirección */
    if (esDir(gc) && k(gc) !== k(d)) d = dirs[k(gc)];
    else if (!esDir(gc) && esDir(gcu) && k(gcu) !== k(d)) d = dirs[k(gcu)];
    /* el director no ocupa niveles de gerente */
    if (esDir(gc)) { gc = ""; if (gcu && !esDir(gcu)) { gc = gcu; gcu = ""; } }
    if (esDir(gcu)) gcu = "";
    /* gerente de cuenta = gerente comercial → sin gerente de cuenta */
    if (gc && gcu && k(gc) === k(gcu)) gcu = "";
    return [d, gc || SIN_GC, gcu || SIN_GCU, ej];
  }

  /* Normaliza cada estructura del paquete, junta las que quedan iguales y renumera los clientes */
  function aplicar(pq) {
    var dirs = {};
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
    return { estructuras: nuevo.length, corregidas: corregidas };
  }

  if (D && D.armar && !D.armar.corrige) {
    var original = D.armar;
    D.armar = function () {
      var r = original.apply(this, arguments), c = aplicar(r.paquete);
      r.stats.ejecutivos = c.estructuras; r.stats.estructuraCorregida = c.corregidas;
      return r;
    };
    D.armar.corrige = true;
  }
  g.REL_ESTRUCTURA = { VER: "0.3.1", normalizar: normalizar, aplicar: aplicar, SIN_GC: SIN_GC, SIN_GCU: SIN_GCU };
})(typeof window !== "undefined" ? window : globalThis);
