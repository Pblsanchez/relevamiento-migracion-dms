# -*- coding: utf-8 -*-
# T-024 · D-226 (28/12): formulario Mobile con los 5 estándar B2C A–E y Producto en la pantalla 4 (junto al SLA).
# Relevamiento v0.7.0 · envío v4. Idempotente: si catalogos.js ya es 0.7, no hace nada.
import io, os, subprocess, sys

def leer(p):
    with io.open(p, encoding="utf-8") as f: return f.read()
def escribir(p, s):
    with io.open(p, "w", encoding="utf-8", newline="\n") as f: f.write(s)
def rep(s, a, b, archivo):
    n = s.count(a)
    if n != 1: sys.exit("ERROR %s: se esperaba 1 vez y aparece %d: %r" % (archivo, n, a[:90]))
    return s.replace(a, b)
def entre(s, ini, fin, nuevo, archivo):
    i = s.find(ini); j = s.find(fin, i + 1)
    if i < 0 or j < 0: sys.exit("ERROR %s: no encuentro el bloque %r" % (archivo, ini[:60]))
    return s[:i] + nuevo + s[j:]

cat = leer("catalogos.js")
if 'version: "0.7"' in cat:
    print("Ya aplicado (catalogos.js 0.7): nada que hacer."); sys.exit(0)

# ---------- catalogos.js ----------
cat = rep(cat, 'version: "0.6"', 'version: "0.7"', "catalogos.js")
FORMS = '''    /* Formulario Mobile de entrega (D-226, 28/12, Pablo): 5 estándar B2C, sin opción precargada. En el envío v4: A / B / C / D / E.
       Reemplaza la propuesta del 16/12 (D-209, ids a–d), que queda en formulariosViejos solo para leer envíos anteriores en el tablero. */
    formularios: [
      { id: "A", corto: "B2C A · Identificación + firma", nombre: "B2C A - Identificación de receptor (Nombre, Apellido y DNI) + Firma", detalle: "El transportista registra nombre, apellido y DNI de quien recibe y le pide la firma." },
      { id: "B", corto: "B2C B · Identificación + firma + foto DNI", nombre: "B2C B - Identificación de receptor (Nombre, Apellido y DNI) + Firma + Foto DNI", detalle: "Igual que B2C A y, además, el transportista saca una foto del DNI de quien recibe." },
      { id: "C", corto: "B2C C · Identificación + firma + foto sello", nombre: "B2C C - Identificación de receptor (Nombre, Apellido y DNI) + Firma + Foto Sello", detalle: "Igual que B2C A y, además, el transportista saca una foto del sello." },
      { id: "D", corto: "B2C D · Conformación remota", nombre: "B2C D - Conformación remota (Solo Firma de quien recibe)", detalle: "Solo se toma la firma de quien recibe." },
      { id: "E", corto: "B2C E · Aplicación Flex", nombre: "B2C E - Aplicación Flex", detalle: "La entrega se registra con la aplicación Flex." }
    ],
    formulariosViejos: [
      { id: "a", corto: "(16/12) DNI o Mi Argentina + firma", nombre: "Propuesta del 16/12: Identificación con DNI o Mi Argentina + firma" },
      { id: "b", corto: "(16/12) DNI o Mi Argentina + firma + foto del sello", nombre: "Propuesta del 16/12: Identificación con DNI o Mi Argentina + firma + foto del sello" },
      { id: "c", corto: "(16/12) Firma en la documentación", nombre: "Propuesta del 16/12: Firma en la documentación" },
      { id: "d", corto: "(16/12) Aplicación FLEX", nombre: "Propuesta del 16/12: Aplicación FLEX" }
    ],
'''
cat = entre(cat, "    /* Formulario Mobile de entrega (D-209", "    // SLA por contrato (D-185)", FORMS, "catalogos.js")
PROD = '''    /* Producto por contrato (D-226, 28/12): PROVISORIO, los mismos del prototipo de ABM Contratos (T-007, D-205).
       Cuando Productos pase la lista definitiva, se reemplaza acá (los ids viejos que ya no existan quedan como pendientes en los borradores). */
    productos: [
      { id: "sobre", nombre: "Sobre" },
      { id: "doc-andreani", nombre: "Documento Andreani" },
      { id: "tarjeta", nombre: "Tarjeta financiera" },
      { id: "smaller", nombre: "Smaller" },
      { id: "bigger", nombre: "Bigger" },
      { id: "pallet", nombre: "Pallet" },
      { id: "liquidos", nombre: "Líquidos y frágiles" },
      { id: "frio", nombre: "Cadena de frío" },
      { id: "asegurada", nombre: "Logística asegurada" },
      { id: "punto", nombre: "Punto a punto" },
      { id: "llega-hoy", nombre: "Llega hoy" },
      { id: "inversa", nombre: "Logística inversa" }
    ],
'''
cat = rep(cat, "    // Por cliente (D-183)", PROD + "    // Por cliente (D-183)", "catalogos.js")
escribir("catalogos.js", cat)

# ---------- app.js ----------
app = leer("app.js")
app = rep(app, "sin opción precargada); envío v3. */",
          "sin opción precargada); envío v3.\n   v0.7.0 (D-226, 28/12): formulario Mobile con los 5 estándar B2C A–E; la pantalla 4 pasa a «SLA y producto» (producto por contrato, lista provisoria del ABM); envío v4. */", "app.js")
app = rep(app, "m.filter(function (c) { return !r.c[c.nro].sla; }).length,",
          "m.filter(function (c) { return !r.c[c.nro].sla; }).length + m.filter(function (c) { return !r.c[c.nro].prod; }).length,", "app.js")
app = rep(app, "var tot = n + m.length * 4 +", "var tot = n + m.length * 5 +", "app.js")
app = rep(app, "formulario Mobile (a|b|c|d, D-209)]", "formulario Mobile (A–E, D-226; v3 traía a–d, D-209), producto (v4, D-226)]", "app.js")
app = rep(app, "return { v: 3, id: cart.id,", "return { v: 4, id: cart.id,", "app.js")
app = rep(app, 'mg ? x.form || "" : ""];', 'mg ? x.form || "" : "", mg ? x.prod || "" : ""];', "app.js")
app = rep(app, "if (x.sla && !hay(CAT.slas, x.sla)) delete x.sla;",
          "if (x.sla && !hay(CAT.slas, x.sla)) delete x.sla;\n      if (x.prod && !hay(CAT.productos, x.prod)) delete x.prod;", "app.js")
app = rep(app, '{ t: "SLA", d: "Para cada contrato que se migra, indicá si trabaja con el SLA estándar o con un SLA custom." }',
          '{ t: "SLA y producto", d: "Para cada contrato que se migra, indicá si trabaja con el SLA estándar o con un SLA custom, y qué producto es." }', "app.js")
V3_VIEJO = '''      return '<div class="cto">' + cabCto(c, x.sla) + radios("sla-" + c.nro, "sla", CAT.slas, x.sla, { ref: c.nro, label: "SLA del contrato " + c.nro }) +
        '<div class="acc">' + btnCopiar("sla", c.nro, x.sla) + "</div></div>";'''
V3_NUEVO = '''      return '<div class="cto">' + cabCto(c, x.sla && x.prod) + '<div class="sub"><span class="sub-t">SLA</span>' + radios("sla-" + c.nro, "sla", CAT.slas, x.sla, { ref: c.nro, label: "SLA del contrato " + c.nro }) + "</div>" +
        campoProd(c, x) + '<div class="acc">' + btnCopiarT("sla", c.nro, x.sla, "Copiar SLA a otros contratos") + btnCopiarT("prod", c.nro, x.prod, "Copiar producto a otros contratos") + "</div></div>";'''
app = rep(app, V3_VIEJO, V3_NUEVO, "app.js")
app = rep(app, "  function v4() {", '''  /* D-226: producto por contrato (lista provisoria), sin opción precargada */
  function campoProd(c, x) {
    var id = "pr-" + c.nro;
    return '<div class="campo"><label for="' + id + '">Producto</label><select id="' + id + '" data-k="prod" data-ref="' + c.nro + '"><option value="">Elegir…</option>' +
      CAT.productos.map(function (p) { return '<option value="' + p.id + '"' + (x.prod === p.id ? " selected" : "") + ">" + esc(p.nombre) + "</option>"; }).join("") + "</select></div>";
  }
  function v4() {''', "app.js")
app = rep(app, '<td colspan="7">Toma la configuración de Integra</td>', '<td colspan="8">Toma la configuración de Integra</td>', "app.js")
app = rep(app, '''"<td>" + (mg ? esc(nom(CAT.slas, x.sla) || "—") : "") + "</td>" +''',
          '''"<td>" + (mg ? esc(nom(CAT.slas, x.sla) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.productos, x.prod) || "—") : "") + "</td>" +''', "app.js")
app = rep(app, '<th scope="col">SLA</th><th scope="col">Etiqueta</th>', '<th scope="col">SLA</th><th scope="col">Producto</th><th scope="col">Etiqueta</th>', "app.js")
app = rep(app, 'var TIT = { cond: "condición de entrega", form: "formulario Mobile", sla: "SLA", integ: "integraciones" };',
          'var TIT = { cond: "condición de entrega", form: "formulario Mobile", sla: "SLA", prod: "producto", integ: "integraciones" };', "app.js")
app = rep(app, 'k === "form" ? nom(CAT.formularios, x.form) : corto(x.cond);',
          'k === "form" ? nom(CAT.formularios, x.form) : k === "prod" ? nom(CAT.productos, x.prod) : corto(x.cond);', "app.js")
escribir("app.js", app)

# ---------- consolidar.js ----------
co = leer("consolidar.js")
co = rep(co, "v3 (D-209) suma al final el formulario Mobile (a|b|c|d).",
         "v3 (D-209) suma al final el formulario Mobile (a|b|c|d); v4 (D-226) lo trae como A–E y suma el producto (x[9]).", "consolidar.js")
co = rep(co, 'var x = rc[ct[0]] || [ct[0], "", "", "", "", "", "", "", ""];', 'var x = rc[ct[0]] || [ct[0], "", "", "", "", "", "", "", "", ""];', "consolidar.js")
co = rep(co, 'form: mg ? x[8] || "" : "",', 'form: mg ? x[8] || "" : "", prod: mg ? x[9] || "" : "",', "consolidar.js")
escribir("consolidar.js", co)

# ---------- tablero.js ----------
tb = leer("tablero.js")
tb = rep(tb, "los envíos anteriores no lo traen. */",
         "los envíos anteriores no lo traen.\n   v0.7 (D-226): formulario Mobile B2C A–E (los a–d de la propuesta del 16/12 se muestran aparte si hay) y producto (resultados y CSV). */", "tablero.js")
i = tb.find('tablaConteo("Formulario Mobile", '); j = tb.find("\n", i)
if i < 0: sys.exit("ERROR tablero.js: no encuentro la tabla de formulario")
tb = tb[:i] + '''tablaConteo("Formulario Mobile", CAT.formularios.map(function (o) { return [o.corto, mig.filter(function (c) { return c.form === o.id; }).length]; }).concat(
        CAT.formulariosViejos.map(function (o) { return [o.corto, mig.filter(function (c) { return c.form === o.id; }).length]; }).filter(function (p) { return p[1] > 0; }),
        [["Sin dato (envío anterior al 16/12)", mig.filter(function (c) { return !c.form; }).length]]), base) +''' + tb[j:]
tb = rep(tb, '      tablaConteo("Tipo de etiqueta",', '''      tablaConteo("Producto", CAT.productos.map(function (o) { return [o.nombre, mig.filter(function (c) { return c.prod === o.id; }).length]; }).concat([["Sin dato (envío anterior al 28/12)", mig.filter(function (c) { return !c.prod; }).length]]), base + " · lista de productos provisoria") +
      tablaConteo("Tipo de etiqueta",''', "tablero.js")
tb = rep(tb, '"SLA", "Etiqueta"', '"SLA", "Producto", "Etiqueta"', "tablero.js")
tb = rep(tb, 'c.form ? nom(CAT.formularios, c.form) : "", nom(CAT.slas, c.sla), nom(CAT.etiquetas, c.etiq)',
         'c.form ? nom(CAT.formularios.concat(CAT.formulariosViejos), c.form) : "", nom(CAT.slas, c.sla), c.prod ? nom(CAT.productos, c.prod) : "", nom(CAT.etiquetas, c.etiq)', "tablero.js")
escribir("tablero.js", tb)

# ---------- HTML (versiones) ----------
ix = leer("index.html")
ix = rep(ix, "catalogos.js?v=0.6", "catalogos.js?v=0.7", "index.html")
ix = rep(ix, "app.js?v=0.6.0", "app.js?v=0.7.0", "index.html")
escribir("index.html", ix)
th = leer("tablero.html")
th = rep(th, "catalogos.js?v=0.6", "catalogos.js?v=0.7", "tablero.html")
th = rep(th, "consolidar.js?v=0.6", "consolidar.js?v=0.7", "tablero.html")
th = rep(th, "tablero.js?v=0.6", "tablero.js?v=0.7", "tablero.html")
th = rep(th, "Versión 0.6", "Versión 0.7", "tablero.html")
escribir("tablero.html", th)

# ---------- pruebas (Node) ----------
PRUEBA = r'''
require("./catalogos.js"); require("./app.js"); require("./consolidar.js");
var A = require("assert"), L = globalThis.REL_LIB, CAT = globalThis.REL_CAT;
A.strictEqual(CAT.formularios.length, 5); A.deepStrictEqual(CAT.formularios.map(function (f) { return f.id; }), ["A", "B", "C", "D", "E"]);
A.strictEqual(CAT.formularios[3].nombre, "B2C D - Conformación remota (Solo Firma de quien recibe)");
A.strictEqual(CAT.productos.length, 12);
var cart = { id: "e1", ejecutivo: "Ej", clientes: [{ id: "k1", razon: "R", contratos: [{ nro: "1", servicio: "S" }, { nro: "2", servicio: "S" }] }] };
var r = L.limpiar({ c: { "1": { m: "si", cond: "A", form: "a", sla: "est", prod: "viejo", ia: "com", in: "com" }, "2": { m: "no" } }, e: { k1: "est" } });
A.ok(!r.c["1"].form, "formulario viejo a-d se borra"); A.ok(!r.c["1"].prod, "producto inexistente se borra");
var p = L.pendientes(r, cart); A.deepStrictEqual(p, [0, 0, 1, 1, 0, 0]);
var t = L.totales(r, cart); A.strictEqual(t.tot, 2 + 5 + 1); A.strictEqual(t.pen, 2);
r.c["1"].form = "D"; r.c["1"].prod = "smaller";
A.deepStrictEqual(L.pendientes(r, cart), [0, 0, 0, 0, 0, 0]);
var pl = L.payload(r, cart); A.strictEqual(pl.v, 4); A.strictEqual(pl.c[0].length, 10); A.strictEqual(pl.c[0][8], "D"); A.strictEqual(pl.c[0][9], "smaller"); A.strictEqual(pl.c[1][9], "");
console.log("Pruebas OK: 5 formularios, 12 productos, pendientes, totales, limpiar y envío v4");
'''
escribir("prueba-v070.js", PRUEBA)
try:
    res = subprocess.run(["node", "prueba-v070.js"], capture_output=True, text=True)
finally:
    os.remove("prueba-v070.js")
print(res.stdout); print(res.stderr)
if res.returncode != 0: sys.exit("ERROR: fallaron las pruebas")
print("Relevamiento v0.7.0 aplicado (D-226).")
