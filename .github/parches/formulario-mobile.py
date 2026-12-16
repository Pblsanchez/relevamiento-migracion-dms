# T-024 · D-209 (16/12): formulario Mobile en la sección 3 del relevamiento (segundo desplegable, 4 estándar B2C, sin opción precargada).
# Idempotente y con control de SHA. Al final corre una prueba en Node y deja el informe en resultado-formulario-mobile.md.
import hashlib, subprocess, sys, os

def sha(d): return hashlib.sha1(b'blob %d\0' % len(d) + d).hexdigest()

ANTES = {
    'catalogos.js': '182db641584457ac9f7d18d797f40db3f72c63b2',
    'app.js': '724275f36e72152f0c8a7550c300f79223fac986',
    'consolidar.js': '620c6ca240e26e20c0c74b22d9c7aecb044ebfd5',
    'tablero.js': '69afffb28ab791e0563154dddae25e5c47744634',
    'index.html': '87cf569767c6302d0cb8e3542464996511745ac0',
    'tablero.html': '4057085a060adf58bc93539aaadfcf81b1eb955e',
}

C = {}
C['catalogos.js'] = [
    ('version: "0.5",', 'version: "0.6",'),
    ('(ciclo de vida, condición de entrega, SLA, etiqueta e integraciones)', '(ciclo de vida, condición de entrega, formulario Mobile, SLA, etiqueta e integraciones)'),
    ('    // SLA por contrato (D-185)\n',
     '    /* Formulario Mobile de entrega (D-209, 16/12): los 4 estándar B2C propuestos en T-036 (B2C-A a D), sin opción precargada.\n'
     '       En el envío: a / b / c / d. Si cambia la propuesta, se ajustan estos textos. */\n'
     '    formularios: [\n'
     '      { id: "a", corto: "DNI o Mi Argentina + firma", nombre: "Identificación con DNI o Mi Argentina + firma", detalle: "El transportista escanea el DNI o Mi Argentina de quien recibe (con eso arma la constancia digital de la entrega) y le pide la firma en la documentación. Permite agrupar los envíos que van al mismo domicilio." },\n'
     '      { id: "b", corto: "DNI o Mi Argentina + firma + foto del sello", nombre: "Identificación con DNI o Mi Argentina + firma + foto del sello", detalle: "Igual que el anterior y, además, el transportista saca una foto del sello en la documentación." },\n'
     '      { id: "c", corto: "Firma en la documentación", nombre: "Firma en la documentación", detalle: "Quien recibe firma la documentación. Permite agrupar los envíos que van al mismo domicilio." },\n'
     '      { id: "d", corto: "Aplicación FLEX", nombre: "Aplicación FLEX", detalle: "La entrega se registra con la aplicación FLEX. No permite agrupar envíos." }\n'
     '    ],\n'
     '    // SLA por contrato (D-185)\n'),
]
C['app.js'] = [
    ('«No migrar» sin motivo. */\n(function (g) {',
     '«No migrar» sin motivo.\n   v0.6.0 (D-209, 16/12): formulario Mobile en la sección 3 (segundo desplegable con los 4 estándar B2C, sin opción precargada); envío v3. */\n(function (g) {'),
    ('      m.filter(function (c) { return !r.c[c.nro].cond; }).length,',
     '      m.filter(function (c) { return !r.c[c.nro].cond; }).length + m.filter(function (c) { return !r.c[c.nro].form; }).length,'),
    ('n + m.length * 3 + ', 'n + m.length * 4 + '),
    ('/* payload v2: [', '/* payload v3: ['),
    ('condición, integración alta, SLA, integración novedades]', 'condición, integración alta, SLA, integración novedades, formulario Mobile (a|b|c|d, D-209)]'),
    ('{ v: 2, id: cart.id,', '{ v: 3, id: cart.id,'),
    ('mg ? x.in || "" : ""];', 'mg ? x.in || "" : "", mg ? x.form || "" : ""];'),
    ('      if (x.cond && !hay(CAT.condiciones, x.cond)) delete x.cond;\n',
     '      if (x.cond && !hay(CAT.condiciones, x.cond)) delete x.cond;\n      if (x.form && !hay(CAT.formularios, x.form)) delete x.form;\n'),
    ('{ t: "Condición de entrega", d: "Elegí la condición de entrega de cada contrato que se migra. Una por contrato." },',
     '{ t: "Condición de entrega y formulario Mobile", d: "Para cada contrato que se migra, elegí la condición de entrega y el formulario Mobile que usa el transportista al entregar. Una opción de cada una por contrato." },'),
    ("cabCto(c, x.cond) + '<div class=\"campo\"><label for=\"' + id + '\">Condición de entrega</label>",
     "cabCto(c, x.cond && x.form) + '<div class=\"campo\"><label for=\"' + id + '\">Condición de entrega</label>"),
    ("'</div><div class=\"acc\">' + btnCopiar(\"cond\", c.nro, x.cond) + \"</div></div>\";",
     "'</div>' + campoForm(c, x) + '<div class=\"acc\">' + btnCopiarT(\"cond\", c.nro, x.cond, \"Copiar condición a otros contratos\") + btnCopiarT(\"form\", c.nro, x.form, \"Copiar formulario a otros contratos\") + \"</div></div>\";"),
    ('  function v3() {\n',
     '  /* D-209: segundo desplegable de la sección 3, sin opción precargada; debajo, qué le pide al transportista */\n'
     '  function campoForm(c, x) {\n'
     '    var id = "fm-" + c.nro, o = null;\n'
     '    CAT.formularios.forEach(function (f) { if (f.id === x.form) o = f; });\n'
     '    return \'<div class="campo"><label for="\' + id + \'">Formulario Mobile</label><select id="\' + id + \'" data-k="form" data-ref="\' + c.nro + \'"><option value="">Elegir…</option>\' +\n'
     '      CAT.formularios.map(function (f) { return \'<option value="\' + f.id + \'"\' + (x.form === f.id ? " selected" : "") + ">" + esc(f.nombre) + "</option>"; }).join("") + "</select>" +\n'
     '      (o ? \'<p class="cond-txt">\' + esc(o.detalle) + "</p>" : "") + "</div>";\n'
     '  }\n'
     '  function btnCopiarT(k, nro, val, txt) { return val ? \'<button type="button" class="btn btn-ghost btn-sm" data-copiar="\' + k + \'" data-nro="\' + nro + \'">\' + esc(txt) + "</button>" : ""; }\n'
     '  function v3() {\n'),
    ('var TIT = { cond: "condición de entrega", sla: "SLA", integ: "integraciones" };',
     'var TIT = { cond: "condición de entrega", form: "formulario Mobile", sla: "SLA", integ: "integraciones" };'),
    ('k === "sla" ? nom(CAT.slas, x.sla) : corto(x.cond);',
     'k === "sla" ? nom(CAT.slas, x.sla) : k === "form" ? nom(CAT.formularios, x.form) : corto(x.cond);'),
    ('<td colspan="6">Toma la configuración de Integra</td>', '<td colspan="7">Toma la configuración de Integra</td>'),
    ('        "<td>" + (mg ? esc(corto(x.cond) || "—") : "") + "</td>" +\n',
     '        "<td>" + (mg ? esc(corto(x.cond) || "—") : "") + "</td>" +\n        "<td>" + (mg ? esc(nom(CAT.formularios, x.form) || "—") : "") + "</td>" +\n'),
    ('<th scope="col">Condición</th>', '<th scope="col">Condición</th><th scope="col">Formulario Mobile</th>'),
]
C['consolidar.js'] = [
    ('(v1 traía solo hasta la integración).', '(v1 traía solo hasta la integración); v3 (D-209) suma al final el formulario Mobile (a|b|c|d).'),
    ('var x = rc[ct[0]] || [ct[0], "", "", "", "", "", "", ""];', 'var x = rc[ct[0]] || [ct[0], "", "", "", "", "", "", "", ""];'),
    ('inov: mg ? x[7] || "" : "", etiq:', 'inov: mg ? x[7] || "" : "", form: mg ? x[8] || "" : "", etiq:'),
]
C['tablero.js'] = [
    ('los inactivos no entran en los conteos de los pasos 2 a 6. */',
     'los inactivos no entran en los conteos de los pasos 2 a 6.\n   v0.6 (D-209): formulario Mobile (resultados y CSV); los envíos anteriores no lo traen. */'),
    ('      tablaConteo("SLA", ',
     '      tablaConteo("Formulario Mobile", CAT.formularios.map(function (o) { return [o.corto, mig.filter(function (c) { return c.form === o.id; }).length]; }).concat([["Sin dato (envío anterior al 16/12)", mig.filter(function (c) { return !c.form; }).length]]), base) +\n      tablaConteo("SLA", '),
    ('"Condición", "SLA",', '"Condición", "Formulario Mobile", "SLA",'),
    ('c.cond ? nom(CAT.condiciones, c.cond) : "", ', 'c.cond ? nom(CAT.condiciones, c.cond) : "", c.form ? nom(CAT.formularios, c.form) : "", '),
]
C['index.html'] = [
    ('catalogos.js?v=0.5"', 'catalogos.js?v=0.6"'),
    ('app.js?v=0.5.0"', 'app.js?v=0.6.0"'),
]
C['tablero.html'] = [
    ('catalogos.js?v=0.5"', 'catalogos.js?v=0.6"'),
    ('consolidar.js?v=0.5"', 'consolidar.js?v=0.6"'),
    ('tablero.js?v=0.5"', 'tablero.js?v=0.6"'),
    ('Versión 0.5<', 'Versión 0.6<'),
]

PRUEBA = r'''
const R = process.cwd();
require(R + "/catalogos.js"); require(R + "/app.js");
const L = globalThis.REL_LIB, CAT = globalThis.REL_CAT;
let ok = 0, mal = [];
function t(n, c) { if (c) ok++; else mal.push(n); }
const cli = { id: "k1", razon: "X", contratos: [{ nro: "1", servicio: "s" }, { nro: "2", servicio: "s", ciclo: { act: "a", sug: "b", igual: false } }] };
const cart = { id: "c1", ejecutivo: "E", clientes: [cli] };
let r = { c: { "1": { m: "si" }, "2": { m: "si" } }, e: {} };
t("4 formularios", CAT.formularios.length === 4);
t("pendientes cond+form", L.pendientes(r, cart)[2] === 4);
r.c["1"].cond = "A"; r.c["1"].form = "a";
t("pendientes baja", L.pendientes(r, cart)[2] === 2);
t("total 12", L.totales(r, cart).tot === 12);
const p = L.payload(r, cart);
t("payload v3", p.v === 3);
t("form en pos 8", p.c[0][8] === "a" && p.c[1][8] === "");
t("9 campos", p.c[0].length === 9);
let r2 = L.limpiar({ c: { "1": { m: "si", form: "zz" }, "2": { m: "si", form: "c" } }, e: {} });
t("limpiar form invalido", !r2.c["1"].form && r2.c["2"].form === "c");
r.c["1"].mot = "ina";
t("inactivo sin form", L.payload(r, cart).c[0][8] === "");
console.log("OK " + ok + (mal.length ? " · FALLAN: " + mal.join(", ") : ""));
process.exit(mal.length ? 1 : 0);
'''

inf = []
for f, cambios in C.items():
    d = open(f, 'rb').read()
    s = sha(d)
    t = d.decode('utf-8')
    if 'D-209' in t or (f.endswith('.html') and cambios[-1][1] in t):
        inf.append(f + ': ya aplicado (' + s + ')'); continue
    if s != ANTES[f]:
        sys.exit(f + ': SHA inesperado ' + s)
    for a, b in cambios:
        if t.count(a) != 1:
            sys.exit(f + ': no encontrado (' + str(t.count(a)) + ') ' + a[:70])
        t = t.replace(a, b)
    n = t.encode('utf-8')
    open(f, 'wb').write(n)
    inf.append('%s: %s -> %s (%d B)' % (f, s[:7], sha(n), len(n)))

open('prueba-fm.js', 'w', encoding='utf-8').write(PRUEBA)
pr = subprocess.run(['node', 'prueba-fm.js'], capture_output=True, text=True)
os.remove('prueba-fm.js')
inf.append('Prueba Node: ' + (pr.stdout + pr.stderr).strip())
open('.github/parches/resultado-formulario-mobile.md', 'w', encoding='utf-8').write('\n'.join(inf) + '\n')
print('\n'.join(inf))
if pr.returncode: sys.exit('prueba con fallas')
