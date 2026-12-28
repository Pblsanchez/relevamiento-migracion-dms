# D-227 (28/12): pantalla 4 «Producto y SLA» - primero producto, despues SLA en cascada.
import os, re, subprocess, pathlib
os.chdir(pathlib.Path(__file__).resolve().parents[2])

def rep(path, pares):
    s = open(path, encoding="utf-8").read()
    for a, b in pares:
        n = s.count(a)
        assert n == 1, f"{path}: esperaba 1 coincidencia y hubo {n}: {a[:70]!r}"
        s = s.replace(a, b)
    open(path, "w", encoding="utf-8").write(s)
    print("ok", path)

rep("app.js", [
 ("envío v4. */",
  "envío v4.\n   v0.7.1 (D-227, 28/12): la pantalla 4 pasa a «Producto y SLA»: primero el producto y después el SLA, que se habilita al elegir el producto (el SLA estándar depende del producto). */"),
 ('{ t: "SLA y producto", d: "Para cada contrato que se migra, indicá si trabaja con el SLA estándar o con un SLA custom, y qué producto es." }',
  '{ t: "Producto y SLA", d: "Para cada contrato que se migra, elegí primero el producto y después el SLA. El SLA depende del producto: un Bigger estándar no tiene los mismos tiempos que un Smaller estándar." }'),
 ("""      return '<div class="cto">' + cabCto(c, x.sla && x.prod) + '<div class="sub"><span class="sub-t">SLA</span>' + radios("sla-" + c.nro, "sla", CAT.slas, x.sla, { ref: c.nro, label: "SLA del contrato " + c.nro }) + "</div>" +
        campoProd(c, x) + '<div class="acc">' + btnCopiarT("sla", c.nro, x.sla, "Copiar SLA a otros contratos") + btnCopiarT("prod", c.nro, x.prod, "Copiar producto a otros contratos") + "</div></div>";""",
  """      return '<div class="cto">' + cabCto(c, x.sla && x.prod) + campoProd(c, x) + campoSla(c, x) +
        '<div class="acc">' + btnCopiarT("prod", c.nro, x.prod, "Copiar producto a otros contratos") + btnCopiarT("sla", c.nro, x.sla && x.prod, "Copiar SLA a otros contratos") + "</div></div>";"""),
 ("""      var n = migCli(cli).length;
      return conAtajo(cart, n) ? barraTodo("sla", cli, CAT.slas, n, "Sus " + n + " contratos a migrar:") : "";""",
  """      var n = migCli(cli).filter(function (c) { return !!r.c[c.nro].prod; }).length;
      return conAtajo(cart, n) ? barraTodo("sla", cli, CAT.slas, n, "SLA de sus " + n + " contratos con producto elegido:") : "";"""),
 ("""  function v4() {""",
  """  /* D-227: el SLA va después del producto y se habilita al elegirlo (cascada: el producto define su SLA estándar) */
  function campoSla(c, x) {
    if (!x.prod) return '<div class="sub"><span class="sub-t">SLA</span><p class="small cv-nota">Elegí primero el producto: el SLA estándar depende del producto.</p></div>';
    var p = nom(CAT.productos, x.prod);
    return '<div class="sub"><span class="sub-t">SLA para ' + esc(p) + '</span>' + radios("sla-" + c.nro, "sla", CAT.slas, x.sla, { ref: c.nro, label: "SLA del contrato " + c.nro + " para " + p }) +
      '<p class="small cv-nota">El SLA estándar toma los tiempos definidos para ' + esc(p) + '.</p></div>';
  }
  function v4() {"""),
 ("""      else if (k === "sla" && activo(x)) { x.sla = val; n++; }""",
  """      else if (k === "sla" && activo(x) && x.prod) { x.sla = val; n++; }"""),
 ("""        "<td>" + (mg ? esc(nom(CAT.slas, x.sla) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.productos, x.prod) || "—") : "") + "</td>" +""",
  """        "<td>" + (mg ? esc(nom(CAT.productos, x.prod) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.slas, x.sla) || "—") : "") + "</td>" +"""),
 ('<th scope="col">SLA</th><th scope="col">Producto</th>', '<th scope="col">Producto</th><th scope="col">SLA</th>'),
])
rep("index.html", [('app.js?v=0.7.0"', 'app.js?v=0.7.1"')])

subprocess.run(["node", "--check", "app.js"], check=True)
test = r"""
require('./catalogos.js'); require('./app.js');
const L = globalThis.REL_LIB, C = globalThis.REL_CAT; if (!L || !C) throw new Error('sin REL_LIB/REL_CAT');
const cart = { id: 't', ejecutivo: 'x', clientes: [{ id: 'k1', razon: 'R', contratos: [{ nro: '1', servicio: 's' }] }] };
const r = { c: { '1': { m: 'si', cond: C.condiciones[0].id, form: C.formularios[0].id, sla: C.slas[0].id, prod: C.productos[0].id, ia: 'web', in: 'web' } }, e: { k1: C.etiquetas[0].id } };
const p = L.payload(r, cart); if (p.v !== 4 || p.c[0][9] !== C.productos[0].id || p.c[0][6] !== C.slas[0].id) throw new Error('payload');
delete r.c['1'].prod; if (L.pendientes(r, cart)[3] !== 1) throw new Error('pendiente producto');
console.log('tests ok');
"""
subprocess.run(["node", "-e", test], check=True)
