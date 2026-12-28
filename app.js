/* Relevamiento migración Integra → DMS · v0.5.0 (T-024; textos sin nombres propios: «equipo de migración», T-027). Cartera elegida en seleccion.js (D-126); borrador en el navegador; envío por Teams (D-124).
   v0.3.0 (D-183): sin «No sé», aviso de «No migrar», etiqueta Estándar/Custom.
   v0.4.0 (D-185, 07/12): ciclo actual vs. sugerido por contrato, condiciones definitivas, sección SLA, Integraciones en dos niveles (Alta y Novedades) con push / pull.
   v0.5.0 (D-189, 09/12): «Migrar» con opción «Migrar inactivo» (opcional; el contrato no responde los pasos 2 a 6, toma la configuración de Integra); «No migrar» sin motivo.
   v0.6.0 (D-209, 16/12): formulario Mobile en la sección 3 (segundo desplegable con los 4 estándar B2C, sin opción precargada); envío v3.
   v0.7.0 (D-226, 28/12): formulario Mobile con los 5 estándar B2C A–E; la pantalla 4 pasa a «SLA y producto» (producto por contrato, lista provisoria del ABM); envío v4.
   v0.7.1 (D-227, 28/12): la pantalla 4 pasa a «Producto y SLA»: primero el producto y después el SLA, que se habilita al elegir el producto (el SLA estándar depende del producto). */
(function (g) {
  "use strict";
  var CAT = g.REL_CAT, INA = CAT.inactivo.id;

  /* ---------- lógica pura ---------- */
  function contratos(cart) {
    var out = [];
    cart.clientes.forEach(function (k) { k.contratos.forEach(function (c) { out.push({ nro: c.nro, servicio: c.servicio, ciclo: c.ciclo || null, cli: k }); }); });
    return out;
  }
  function rc(r, nro) { return r.c[nro] || (r.c[nro] = {}); }
  /* se migra y hay que relevarlo (los «Migrar inactivo» toman la configuración de Integra, D-189) */
  function activo(x) { return !!x && x.m === "si" && x.mot !== INA; }
  function inactivo(x) { return !!x && x.m === "si" && x.mot === INA; }
  function migrando(r, cart) { return contratos(cart).filter(function (c) { return activo(r.c[c.nro]); }); }
  function inactivos(r, cart) { return contratos(cart).filter(function (c) { return inactivo(r.c[c.nro]); }); }
  function clientesMig(r, cart) { return cart.clientes.filter(function (k) { return k.contratos.some(function (c) { return activo(r.c[c.nro]); }); }); }
  /* el ciclo se pregunta solo si hay dato y el actual no es el sugerido */
  function preguntaCiclo(c) { return !!(c.ciclo && c.ciclo.sug && !c.ciclo.igual); }
  function integOk(x) { return CAT.integOk(x.ia) && CAT.integOk(x.in); }
  /* orden: 0 migrar · 1 ciclo · 2 condición · 3 SLA · 4 etiqueta (por cliente) · 5 integraciones */
  function pendientes(r, cart) {
    var m = migrando(r, cart);
    return [
      contratos(cart).filter(function (c) { return !(r.c[c.nro] || {}).m; }).length,
      m.filter(function (c) { return preguntaCiclo(c) && !r.c[c.nro].ciclo; }).length,
      m.filter(function (c) { return !r.c[c.nro].cond; }).length + m.filter(function (c) { return !r.c[c.nro].form; }).length,
      m.filter(function (c) { return !r.c[c.nro].sla; }).length + m.filter(function (c) { return !r.c[c.nro].prod; }).length,
      clientesMig(r, cart).filter(function (k) { return !r.e[k.id]; }).length,
      m.filter(function (c) { return !integOk(r.c[c.nro]); }).length
    ];
  }
  function totales(r, cart) {
    var m = migrando(r, cart), nk = clientesMig(r, cart).length, n = contratos(cart).length;
    var tot = n + m.length * 5 + m.filter(preguntaCiclo).length + nk, pen = pendientes(r, cart).reduce(function (a, b) { return a + b; }, 0);
    return { tot: tot, hechas: tot - pen, pen: pen };
  }
  function cicloVal(c, x) { return preguntaCiclo(c) ? x.ciclo || "" : c.ciclo ? "std" : "sd"; }
  /* payload v3: [nro, migra, motivo («ina» = migrar inactivo), ciclo (sug|act|std|sd), condición, integración alta, SLA, integración novedades, formulario Mobile (A–E, D-226; v3 traía a–d, D-209), producto (v4, D-226)]
     un contrato inactivo va solo con [nro, "si", "ina"] y el resto vacío (toma la configuración de Integra) */
  function payload(r, cart) {
    return { v: 4, id: cart.id, n: cart.ejecutivo, s: cart.estructura || [], t: new Date().toISOString().slice(0, 16),
      c: contratos(cart).map(function (c) {
        var x = r.c[c.nro] || {}, mg = activo(x);
        return [c.nro, x.m || "", inactivo(x) ? INA : "", mg ? cicloVal(c, x) : "", mg ? x.cond || "" : "", mg ? x.ia || "" : "", mg ? x.sla || "" : "", mg ? x.in || "" : "", mg ? x.form || "" : "", mg ? x.prod || "" : ""];
      }),
      e: cart.clientes.map(function (k) { return [k.id, clientesMig(r, cart).indexOf(k) >= 0 ? r.e[k.id] || "" : ""]; }) };
  }
  /* un borrador viejo puede traer respuestas que ya no existen («No sé», ciclos provisorios, condiciones que se fueron, la integración vieja,
     el motivo de «No migrar», D-189); se borran y quedan como pendientes */
  function limpiar(r) {
    function hay(lista, id) { return lista.some(function (o) { return o.id === id; }); }
    r.c = r.c || {}; r.e = r.e || {};
    Object.keys(r.c).forEach(function (nro) {
      var x = r.c[nro];
      if (x.m && !hay(CAT.migrar, x.m)) delete x.m;
      if (x.mot && !(x.m === "si" && x.mot === INA)) delete x.mot;
      if (x.ciclo && !hay(CAT.cicloResp, x.ciclo)) delete x.ciclo;
      if (x.cond && !hay(CAT.condiciones, x.cond)) delete x.cond;
      if (x.form && !hay(CAT.formularios, x.form)) delete x.form;
      if (x.sla && !hay(CAT.slas, x.sla)) delete x.sla;
      if (x.prod && !hay(CAT.productos, x.prod)) delete x.prod;
      delete x.integ;
      ["ia", "in"].forEach(function (k) { if (x[k] !== undefined) { var v = CAT.integTokens(x[k]).join("+"); if (v) x[k] = v; else delete x[k]; } });
    });
    Object.keys(r.e).forEach(function (k) { if (!hay(CAT.etiquetas, r.e[k])) delete r.e[k]; });
    return r;
  }
  function b64url(bytes) { var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function codificar(obj) {
    var txt = JSON.stringify(obj), raw = new TextEncoder().encode(txt);
    if (typeof CompressionStream === "undefined") return Promise.resolve("j|" + b64url(raw));
    var cs = new CompressionStream("deflate-raw"), w = cs.writable.getWriter(); w.write(raw); w.close();
    return new Response(cs.readable).arrayBuffer().then(function (b) { return "z|" + b64url(new Uint8Array(b)); });
  }
  /* D-128: atajo «todos los contratos de este cliente» solo donde ahorra tiempo:
     cliente con 3 o más contratos, o cartera grande (30 o más clientes) y cliente con 2 o más. */
  var ATAJO = { min: 3, cartera: 30 };
  function conAtajo(cart, n) { return n >= ATAJO.min || (cart.clientes.length >= ATAJO.cartera && n >= 2); }
  g.REL_LIB = { ATAJO: ATAJO, conAtajo: conAtajo, contratos: contratos, migrando: migrando, inactivos: inactivos, clientesMig: clientesMig, pendientes: pendientes, totales: totales, payload: payload, codificar: codificar, limpiar: limpiar, preguntaCiclo: preguntaCiclo, activo: activo };
  if (typeof document === "undefined") return;

  /* ---------- estado ---------- */
  var cart = null, CLAVE = "", paso = 0, aviso = "", r = { c: {}, e: {}, enviado: "" };
  function cargarBorrador() { try { return JSON.parse(localStorage.getItem(CLAVE)) || null; } catch (e) { return null; } }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(r)); } catch (e) { /* sin almacenamiento: sigue en memoria */ } }
  var PASOS = [
    { t: "Contratos a migrar", d: "Marcá contrato por contrato si se migra a DMS. Si se migra pero está inactivo, marcá también «Migrar inactivo». En los clientes con varios contratos tenés un atajo para responderlos juntos; igual revisá cada servicio, que podés cambiarlo." },
    { t: "Ciclo de vida", d: "Para cada contrato que se migra te mostramos el ciclo de vida que tiene hoy en Integra y el que sugerimos para DMS. Indicá si pasa al sugerido. Si ya tiene el sugerido, no hay nada que responder." },
    { t: "Condición de entrega y formulario Mobile", d: "Para cada contrato que se migra, elegí la condición de entrega y el formulario Mobile que usa el transportista al entregar. Una opción de cada una por contrato." },
    { t: "Producto y SLA", d: "Para cada contrato que se migra, elegí primero el producto y después el SLA. El SLA depende del producto: un Bigger estándar no tiene los mismos tiempos que un Smaller estándar." },
    { t: "Tipo de etiqueta", d: "Por cliente: ¿usa la etiqueta estándar de Andreani (la de andreani.com o la integrada por API) o un desarrollo propio?" },
    { t: "Integraciones", d: "Para cada contrato que se migra, marcá cómo da de alta los envíos y cómo recibe las novedades: Andreani.com, API o WAPI (podés marcar más de una). Si es API o WAPI, indicá si es push, pull o los dos." },
    { t: "Revisar y enviar", d: "Revisá el resumen y mandalo. Se abre Teams con el mensaje ya escrito: solo tenés que apretar Enter." }
  ];
  var ULT = PASOS.length - 1;

  /* ---------- helpers de vista ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function nom(lista, id) { for (var i = 0; i < lista.length; i++) if (lista[i].id === id) return lista[i].nombre; return ""; }
  function corto(id) { for (var i = 0; i < CAT.condiciones.length; i++) if (CAT.condiciones[i].id === id) return CAT.condiciones[i].corto; return ""; }
  function radios(name, k, ops, val, extra) {
    return '<div class="seg" role="radiogroup" aria-label="' + esc(extra.label) + '">' + ops.map(function (o) {
      var id = name + "-" + o.id;
      return '<input type="radio" class="sr" id="' + id + '" name="' + name + '" value="' + o.id + '" data-k="' + k + '" data-ref="' + extra.ref + '"' + (val === o.id ? " checked" : "") + '>' +
        '<label for="' + id + '" class="seg-op">' + esc(o.nombre) + "</label>";
    }).join("") + "</div>";
  }
  /* casillas (más de una opción): mismo aspecto que los botones segmentados */
  function casillas(name, k, ops, lista, extra) {
    return '<div class="seg" role="group" aria-label="' + esc(extra.label) + '">' + ops.map(function (o) {
      var id = name + "-" + o.id;
      return '<input type="checkbox" class="sr" id="' + id + '" value="' + (extra.pre || "") + o.id + '" data-k="' + k + '" data-ref="' + extra.ref + '"' + (lista.indexOf((extra.pre || "") + o.id) >= 0 ? " checked" : "") + '>' +
        '<label for="' + id + '" class="seg-op">' + esc(o.nombre) + "</label>";
    }).join("") + "</div>";
  }
  function cabCto(c, x) {
    return '<div class="cto-cab"><span class="cto-nro">' + esc(c.nro) + '</span><span class="cto-srv">' + esc(c.servicio) + "</span>" + (x ? '<span class="ok-tag" aria-label="Respondido">✓</span>' : "") + "</div>";
  }
  function porCliente(lista, fila, barra) {
    var h = "", ult = null;
    lista.forEach(function (c) {
      if (c.cli !== ult) { if (ult) h += "</div></section>"; ult = c.cli; h += '<section class="cli"><h3 class="cli-t">' + esc(c.cli.razon) + (c.cli.sap ? ' <span class="cli-sap">SAP ' + esc(c.cli.sap) + "</span>" : "") + "</h3>" + (barra ? barra(c.cli) : "") + '<div class="cli-l">'; }
      h += fila(c);
    });
    return h + (ult ? "</div></section>" : "");
  }
  function sinMigrar() {
    var ni = inactivos(r, cart).length;
    if (ni) return '<div class="alert alert-info"><div>Los contratos que marcaste para migrar se migran inactivos (' + ni + "): toman la configuración que tienen hoy en Integra, así que en este paso no hay nada que responder. Si querés cambiarlo, volvé a " + '<button type="button" class="lnk" data-ir="0">Contratos a migrar</button>.</div></div>';
    return '<div class="alert alert-info"><div>Todavía no marcaste ningún contrato para migrar. Volvé a <button type="button" class="lnk" data-ir="0">Contratos a migrar</button>.</div></div>';
  }
  /* barra del atajo (D-128): botones que responden de una vez los contratos del cliente */
  function barraTodo(k, cli, ops, n, titulo) {
    var i = cart.clientes.indexOf(cli);
    return '<div class="atajo" role="group" aria-label="' + esc(titulo + " · " + cli.razon) + '"><span class="atajo-t">' + esc(titulo) + "</span>" + ops.map(function (o) {
      return '<button type="button" class="atajo-op" id="at-' + k + "-" + i + "-" + o.id + '" data-todo="' + k + '" data-tcli="' + i + '" data-val="' + o.id + '">' + esc(o.nombre) + "</button>";
    }).join("") + "</div>";
  }
  function btnCopiar(k, nro, val) { return val ? '<button type="button" class="btn btn-ghost btn-sm" data-copiar="' + k + '" data-nro="' + nro + '">Copiar a otros contratos</button>' : ""; }
  function migCli(cli) { return cli.contratos.filter(function (c) { return activo(r.c[c.nro]); }); }

  /* ---------- pasos ---------- */
  var AVISO_NO = "Un contrato que no se migra queda en Integra. Si después lo quieren usar en DMS, hay que pedir un alta de contrato nueva: no hay una segunda migración.";
  function v0() {
    return '<div class="alert alert-info" role="note"><div><strong>Esta es la única oportunidad de migrar.</strong> ' + esc(AVISO_NO) + "</div></div>" +
      porCliente(contratos(cart), function (c) {
        var x = r.c[c.nro] || {};
        return '<div class="cto">' + cabCto(c, x.m) + radios("m-" + c.nro, "m", CAT.migrar, x.m, { ref: c.nro, label: "¿Se migra el contrato " + c.nro + "?" }) +
          (x.m === "si" ? '<div class="sub"><span class="sub-t">¿Se migra inactivo? (opcional)</span>' + casillas("ina-" + c.nro, "ina", [CAT.inactivo], x.mot === INA ? [INA] : [], { ref: c.nro, label: "¿El contrato " + c.nro + " se migra inactivo? (opcional)" }) +
            (x.mot === INA ? '<div class="alert alert-info" role="note"><div>' + esc(CAT.avisoInactivo) + "</div></div>" : "") + "</div>" : "") + "</div>";
      }, function (cli) {
        var n = cli.contratos.length;
        return conAtajo(cart, n) ? barraTodo("m", cli, CAT.migrar, n, "Sus " + n + " contratos:") : "";
      });
  }
  function caja(tit, txt, cls, chip) {
    return '<div class="cv-caja ' + cls + '"><span class="cv-t">' + esc(tit) + "</span>" + (txt ? '<span class="cv-n">' + esc(txt) + "</span>" : '<span class="cv-n cv-sd">Sin dato en Integra</span>') +
      (chip ? '<span class="chip">' + esc(chip) + "</span>" : "") + "</div>";
  }
  function v1() {
    var m = migrando(r, cart); if (!m.length) return sinMigrar();
    var lista = contratos(cart);
    return porCliente(m, function (c) {
      var x = r.c[c.nro], ci = c.ciclo;
      if (!ci) return '<div class="cto">' + cabCto(c, true) + '<p class="small cv-nota">No tenemos el ciclo de vida de este contrato en Integra. No hace falta que respondas: lo revisa el equipo de migración.</p></div>';
      if (ci.igual) return '<div class="cto">' + cabCto(c, true) + '<div class="cv-cajas uno">' + caja("Ciclo de vida actual", ci.act, "act", "Ya es el sugerido") + "</div></div>";
      return '<div class="cto">' + cabCto(c, x.ciclo) + '<div class="cv-cajas">' + caja("Ciclo de vida actual", ci.act, "act") + caja("Ciclo de vida sugerido", ci.sug, "sug") + "</div>" +
        '<div class="sub"><span class="sub-t">¿Pasa al ciclo sugerido?</span>' + radios("ci-" + c.nro, "ciclo", CAT.cicloResp, x.ciclo, { ref: c.nro, label: "¿El contrato " + c.nro + " pasa al ciclo sugerido?" }) + "</div></div>";
    }, function (cli) {
      var n = migCli(cli).filter(function (c) { return preguntaCiclo(lista.filter(function (z) { return z.nro === c.nro; })[0] || {}); }).length;
      return conAtajo(cart, n) ? barraTodo("ciclo", cli, CAT.cicloResp, n, "Sus " + n + " contratos con ciclo distinto al sugerido:") : "";
    });
  }
  function v2() {
    var m = migrando(r, cart); if (!m.length) return sinMigrar();
    return porCliente(m, function (c) {
      var x = r.c[c.nro], id = "co-" + c.nro;
      return '<div class="cto">' + cabCto(c, x.cond && x.form) + '<div class="campo"><label for="' + id + '">Condición de entrega</label><select id="' + id + '" data-k="cond" data-ref="' + c.nro + '"><option value="">Elegir…</option>' +
        CAT.condiciones.map(function (o) { var t = o.nombre; return '<option value="' + o.id + '"' + (x.cond === o.id ? " selected" : "") + ' title="' + esc(o.nombre) + '">' + esc(t.length > 80 ? t.slice(0, 78) + "…" : t) + "</option>"; }).join("") +
        "</select>" +
        (x.cond ? '<p class="cond-txt">' + esc(nom(CAT.condiciones, x.cond)) + "</p>" : "") +
        '</div>' + campoForm(c, x) + '<div class="acc">' + btnCopiarT("cond", c.nro, x.cond, "Copiar condición a otros contratos") + btnCopiarT("form", c.nro, x.form, "Copiar formulario a otros contratos") + "</div></div>";
    });
  }
  /* D-209: segundo desplegable de la sección 3, sin opción precargada; debajo, qué le pide al transportista */
  function campoForm(c, x) {
    var id = "fm-" + c.nro, o = null;
    CAT.formularios.forEach(function (f) { if (f.id === x.form) o = f; });
    return '<div class="campo"><label for="' + id + '">Formulario Mobile</label><select id="' + id + '" data-k="form" data-ref="' + c.nro + '"><option value="">Elegir…</option>' +
      CAT.formularios.map(function (f) { return '<option value="' + f.id + '"' + (x.form === f.id ? " selected" : "") + ">" + esc(f.nombre) + "</option>"; }).join("") + "</select>" +
      (o ? '<p class="cond-txt">' + esc(o.detalle) + "</p>" : "") + "</div>";
  }
  function btnCopiarT(k, nro, val, txt) { return val ? '<button type="button" class="btn btn-ghost btn-sm" data-copiar="' + k + '" data-nro="' + nro + '">' + esc(txt) + "</button>" : ""; }
  function v3() {
    var m = migrando(r, cart); if (!m.length) return sinMigrar();
    return porCliente(m, function (c) {
      var x = r.c[c.nro];
      return '<div class="cto">' + cabCto(c, x.sla && x.prod) + campoProd(c, x) + campoSla(c, x) +
        '<div class="acc">' + btnCopiarT("prod", c.nro, x.prod, "Copiar producto a otros contratos") + btnCopiarT("sla", c.nro, x.sla && x.prod, "Copiar SLA a otros contratos") + "</div></div>";
    }, function (cli) {
      var n = migCli(cli).filter(function (c) { return !!r.c[c.nro].prod; }).length;
      return conAtajo(cart, n) ? barraTodo("sla", cli, CAT.slas, n, "SLA de sus " + n + " contratos con producto elegido:") : "";
    });
  }
  /* D-226: producto por contrato (lista provisoria), sin opción precargada */
  function campoProd(c, x) {
    var id = "pr-" + c.nro;
    return '<div class="campo"><label for="' + id + '">Producto</label><select id="' + id + '" data-k="prod" data-ref="' + c.nro + '"><option value="">Elegir…</option>' +
      CAT.productos.map(function (p) { return '<option value="' + p.id + '"' + (x.prod === p.id ? " selected" : "") + ">" + esc(p.nombre) + "</option>"; }).join("") + "</select></div>";
  }
  /* D-227: el SLA va después del producto y se habilita al elegirlo (cascada: el producto define su SLA estándar) */
  function campoSla(c, x) {
    if (!x.prod) return '<div class="sub"><span class="sub-t">SLA</span><p class="small cv-nota">Elegí primero el producto: el SLA estándar depende del producto.</p></div>';
    var p = nom(CAT.productos, x.prod);
    return '<div class="sub"><span class="sub-t">SLA para ' + esc(p) + '</span>' + radios("sla-" + c.nro, "sla", CAT.slas, x.sla, { ref: c.nro, label: "SLA del contrato " + c.nro + " para " + p }) +
      '<p class="small cv-nota">El SLA estándar toma los tiempos definidos para ' + esc(p) + '.</p></div>';
  }
  function v4() {
    var ks = clientesMig(r, cart); if (!ks.length) return sinMigrar();
    return ks.map(function (k) {
      var n = migCli(k).length;
      return '<section class="cli"><h3 class="cli-t">' + esc(k.razon) + ' <span class="cli-sap">' + (k.sap ? "SAP " + esc(k.sap) + " · " : "") + n + " contrato" + (n === 1 ? "" : "s") + " a migrar</span>" + (r.e[k.id] ? '<span class="ok-tag" aria-label="Respondido">✓</span>' : "") + "</h3>" +
        '<div class="cto">' + radios("et-" + k.id, "etiq", CAT.etiquetas, r.e[k.id], { ref: k.id, label: "Tipo de etiqueta de " + k.razon }) + "</div></section>";
    }).join("");
  }
  function nivel(c, x, nv) {
    var t = CAT.integTokens(x[nv.id]), base = "in-" + nv.id + "-" + c.nro;
    return '<div class="ig-nivel"><span class="ig-t">' + esc(nv.nombre) + ' <span class="small">' + esc(nv.ayuda) + "</span></span>" +
      casillas(base, nv.id, CAT.integraciones, t, { ref: c.nro, label: nv.nombre + " del contrato " + c.nro + " (podés marcar más de una)" }) +
      CAT.integraciones.filter(function (o) { return o.modos && t.indexOf(o.id) >= 0; }).map(function (o) {
        var falta = t.indexOf(o.id + "-push") < 0 && t.indexOf(o.id + "-pull") < 0;
        return '<div class="sub"><span class="sub-t">' + esc(o.nombre) + ": ¿push, pull o los dos?" + (falta ? ' <span class="ig-falta">Falta elegir</span>' : "") + "</span>" +
          casillas(base + "-" + o.id, nv.id, CAT.modos, t, { ref: c.nro, pre: o.id + "-", label: o.nombre + " de " + nv.nombre + " del contrato " + c.nro + ": push o pull" }) + "</div>";
      }).join("") + "</div>";
  }
  function v5() {
    var m = migrando(r, cart); if (!m.length) return sinMigrar();
    return porCliente(m, function (c) {
      var x = r.c[c.nro];
      return '<div class="cto">' + cabCto(c, integOk(x)) + CAT.niveles.map(function (nv) { return nivel(c, x, nv); }).join("") +
        '<div class="acc">' + btnCopiar("integ", c.nro, x.ia || x.in) + "</div></div>";
    });
  }
  function v6() {
    var p = pendientes(r, cart), t = totales(r, cart), h = "";
    if (t.pen) h += '<div class="alert alert-warning" role="status"><div><strong>Te faltan ' + t.pen + " respuesta" + (t.pen === 1 ? "" : "s") + ".</strong> " +
      PASOS.slice(0, ULT).map(function (s, i) { return p[i] ? '<button type="button" class="lnk" data-ir="' + i + '">' + esc(s.t) + " (" + p[i] + ")</button>" : ""; }).filter(Boolean).join(" · ") + "</div></div>";
    var filas = contratos(cart).map(function (c) {
      var x = r.c[c.nro] || {}, mg = activo(x), ina = inactivo(x), cv = mg ? cicloVal(c, x) : "";
      if (ina) return "<tr><td>" + esc(c.cli.razon) + "</td><td>" + esc(c.nro) + "</td><td>" + esc(CAT.inactivo.nombre) + '</td><td colspan="8">Toma la configuración de Integra</td></tr>';
      return "<tr><td>" + esc(c.cli.razon) + "</td><td>" + esc(c.nro) + "</td><td>" + esc(x.m ? CAT.migraNombre(x.m, x.mot) : "—") + "</td>" +
        "<td>" + (mg ? esc(CAT.cicloEst[cv] || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(corto(x.cond) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.formularios, x.form) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.productos, x.prod) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.slas, x.sla) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(nom(CAT.etiquetas, r.e[c.cli.id]) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(CAT.integNombre(x.ia) || "—") : "") + "</td>" +
        "<td>" + (mg ? esc(CAT.integNombre(x.in) || "—") : "") + "</td></tr>";
    }).join("");
    h += '<div class="tabla-wrap"><table><caption class="sr-only">Resumen de tus respuestas</caption><thead><tr><th scope="col">Cliente</th><th scope="col">Contrato</th><th scope="col">¿Migra?</th><th scope="col">Ciclo de vida</th><th scope="col">Condición</th><th scope="col">Formulario Mobile</th><th scope="col">Producto</th><th scope="col">SLA</th><th scope="col">Etiqueta</th><th scope="col">Integración Alta</th><th scope="col">Integración Novedades</th></tr></thead><tbody>' + filas + "</tbody></table></div>";
    h += '<div class="envio"><button type="button" class="btn btn-primary" id="btnEnviar"' + (t.pen ? " disabled" : "") + ">Enviar al equipo de migración por Teams</button>" +
      '<button type="button" class="btn btn-secondary" id="btnCopiarCod"' + (t.pen ? " disabled" : "") + ">Copiar código</button></div>" +
      '<p class="small">Se abre un chat de Teams con el equipo de migración y el mensaje ya escrito. Solo apretá <strong>Enter</strong>. Si Teams no se abre, usá «Copiar código» y pegalo en ese chat.</p>' +
      (r.enviado ? '<div class="alert alert-success"><div>Abriste el envío el ' + esc(r.enviado) + ". Si cambiás algo, volvé a enviarlo: vale la última respuesta.</div></div>" : "") +
      '<div id="msgEnvio" aria-live="polite"></div>';
    return h;
  }
  var VISTAS = [v0, v1, v2, v3, v4, v5, v6];

  /* ---------- render ---------- */
  function render(foco) {
    var p = pendientes(r, cart), t = totales(r, cart), pct = t.tot ? Math.round(t.hechas * 100 / t.tot) : 0, hayMig = migrando(r, cart).length > 0, hayIna = inactivos(r, cart).length > 0;
    document.getElementById("avanceTxt").textContent = t.hechas + " de " + t.tot + " respuestas";
    var bar = document.getElementById("avanceBar"); bar.style.width = pct + "%"; bar.parentNode.setAttribute("aria-valuenow", pct);
    document.getElementById("pasos").innerHTML = PASOS.map(function (s, i) {
      var espera = i > 0 && i < ULT && !hayMig;
      var est = espera ? (hayIna ? "Solo inactivos: nada que responder" : "Sin contratos a migrar") : i < ULT ? (p[i] ? p[i] + " pendiente" + (p[i] === 1 ? "" : "s") : "Completo") : (t.pen ? "Falta completar" : "Listo para enviar");
      return '<li><button type="button" data-ir="' + i + '" class="paso' + (i === paso ? " activo" : "") + (i < ULT && !p[i] && !espera ? " ok" : "") + '"' + (i === paso ? ' aria-current="step"' : "") +
        '><span class="paso-n">' + (i + 1) + '</span><span class="paso-t">' + esc(s.t) + '<span class="paso-e">' + esc(est) + "</span></span></button></li>";
    }).join("");
    document.getElementById("pasoT").textContent = (paso + 1) + ". " + PASOS[paso].t;
    document.getElementById("pasoD").textContent = PASOS[paso].d;
    document.getElementById("cuerpo").innerHTML = (aviso ? '<div class="alert alert-success" role="status"><div>' + aviso + "</div></div>" : "") + VISTAS[paso]();
    aviso = "";
    document.getElementById("btnAnt").hidden = paso === 0;
    document.getElementById("btnSig").hidden = paso === ULT;
    if (foco) { var el = document.getElementById(foco); if (el) el.focus(); }
  }
  function ir(i) { paso = i; render(); var h = document.getElementById("pasoT"); h.focus(); h.scrollIntoView({ block: "start" }); }

  /* ---------- copiar a otros contratos ---------- */
  var TIT = { cond: "condición de entrega", form: "formulario Mobile", sla: "SLA", prod: "producto", integ: "integraciones" };
  var copia = null;
  function abrirCopia(k, nro) {
    var x = r.c[nro], otros = migrando(r, cart).filter(function (c) { return c.nro !== nro; });
    copia = { k: k, nro: nro, val: k === "integ" ? { ia: x.ia || "", "in": x.in || "" } : x[k] };
    var txt = k === "integ" ? "Alta: " + (CAT.integNombre(x.ia) || "—") + " · Novedades: " + (CAT.integNombre(x.in) || "—") : k === "sla" ? nom(CAT.slas, x.sla) : k === "form" ? nom(CAT.formularios, x.form) : k === "prod" ? nom(CAT.productos, x.prod) : corto(x.cond);
    document.getElementById("copiaT").textContent = "Copiar " + TIT[k];
    document.getElementById("copiaD").textContent = "«" + txt + "» del contrato " + nro + ". Ya vienen marcados los que todavía no tienen respuesta.";
    document.getElementById("copiaL").innerHTML = otros.length ? otros.map(function (c) {
      var y = r.c[c.nro], tiene = k === "integ" ? !!(y.ia || y.in) : !!y[k];
      return '<label class="chk"><input type="checkbox" value="' + c.nro + '"' + (tiene ? "" : " checked") + "> " + esc(c.nro) + " · " + esc(c.servicio) + ' <span class="small">(' + esc(c.cli.razon) + (tiene ? " · ya tiene respuesta" : "") + ")</span></label>";
    }).join("") : '<p class="small">No hay otros contratos marcados para migrar.</p>';
    document.getElementById("dlgCopia").showModal();
  }
  function aplicarCopia() {
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll("#copiaL input:checked"), function (i) {
      var y = rc(r, i.value);
      if (copia.k === "integ") { ["ia", "in"].forEach(function (k) { if (copia.val[k]) y[k] = copia.val[k]; else delete y[k]; }); }
      else y[copia.k] = copia.val;
      n++;
    });
    document.getElementById("dlgCopia").close(); guardar();
    aviso = n ? "Copiado a " + n + " contrato" + (n === 1 ? "" : "s") + "." : "";
    render("cuerpo");
  }

  /* ---------- atajo por cliente (D-128) ---------- */
  function aplicarTodo(k, i, val) {
    var cli = cart.clientes[i], n = 0; if (!cli) return;
    var info = {}; contratos(cart).forEach(function (c) { info[c.nro] = c; });
    cli.contratos.forEach(function (c) {
      var x = rc(r, c.nro);
      if (k === "m") { x.m = val; delete x.mot; n++; }
      else if (k === "sla" && activo(x) && x.prod) { x.sla = val; n++; }
      else if (k === "ciclo" && activo(x) && preguntaCiclo(info[c.nro])) { x.ciclo = val; n++; }
    });
    guardar();
    aviso = "Listo: respondiste " + n + " contrato" + (n === 1 ? "" : "s") + " de " + esc(cli.razon) + " de una vez. Revisalos abajo: podés cambiar cualquiera.";
  }

  /* ---------- envío ---------- */
  function mensaje() {
    return codificar(payload(r, cart)).then(function (cod) { return "Relevamiento migración DMS · " + cart.ejecutivo + " · REL-DMS|1|" + cart.id + "|" + cod; });
  }
  function enviar() {
    mensaje().then(function (msg) {
      r.enviado = new Date().toLocaleString("es-AR"); guardar();
      var url = "https://teams.microsoft.com/l/chat/0/0?users=" + encodeURIComponent(CAT.destino) + "&message=" + encodeURIComponent(msg);
      window.open(url, "_blank", "noopener");
      render("btnEnviar");
      document.getElementById("msgEnvio").innerHTML = '<p class="small">Mensaje de ' + msg.length + " caracteres (link de " + url.length + ").</p>";
    });
  }
  function copiarCodigo() {
    mensaje().then(function (msg) {
      var ok = function () { document.getElementById("msgEnvio").innerHTML = '<div class="alert alert-success"><div>Código copiado. Pegalo en tu chat de Teams con el equipo de migración y envialo.</div></div>'; };
      if (navigator.clipboard) navigator.clipboard.writeText(msg).then(ok, function () { mostrarCodigo(msg); });
      else mostrarCodigo(msg);
    });
  }
  function mostrarCodigo(msg) {
    document.getElementById("msgEnvio").innerHTML = '<div class="campo"><label for="codTxt">Copiá este texto y pegalo en Teams</label><textarea id="codTxt" rows="4" readonly>' + esc(msg) + "</textarea></div>";
    document.getElementById("codTxt").select();
  }

  /* ---------- eventos ---------- */
  document.addEventListener("change", function (e) {
    var t = e.target, k = cart && t.getAttribute && t.getAttribute("data-k"); if (!k) return;
    var ref = t.getAttribute("data-ref");
    if (k === "etiq") r.e[ref] = t.value;
    else if (k === "ina") { var xn = rc(r, ref); if (t.checked && xn.m === "si") xn.mot = INA; else delete xn.mot; }
    else if (k === "ia" || k === "in") { var xi = rc(r, ref), v = CAT.integCon(xi[k], t.value, t.checked); if (v) xi[k] = v; else delete xi[k]; }
    else { var x = rc(r, ref); if (t.value) x[k] = t.value; else delete x[k]; if (k === "m") delete x.mot; }
    guardar(); render(t.id);
  });
  document.addEventListener("click", function (e) {
    var t = e.target.closest ? e.target.closest("button") : null; if (!t) return;
    if (t.hasAttribute("data-ir")) ir(+t.getAttribute("data-ir"));
    else if (t.hasAttribute("data-todo")) { aplicarTodo(t.getAttribute("data-todo"), +t.getAttribute("data-tcli"), t.getAttribute("data-val")); render(t.id); }
    else if (t.hasAttribute("data-copiar")) abrirCopia(t.getAttribute("data-copiar"), t.getAttribute("data-nro"));
    else if (t.id === "btnAnt") ir(paso - 1);
    else if (t.id === "btnSig") ir(paso + 1);
    else if (t.id === "copiaOk") aplicarCopia();
    else if (t.id === "copiaNo") document.getElementById("dlgCopia").close();
    else if (t.id === "btnEnviar") enviar();
    else if (t.id === "btnCopiarCod") copiarCodigo();
  });
  g.REL_APP = { iniciar: function (c) {
    cart = c; CLAVE = "rel-dms." + c.id; paso = 0; aviso = "";
    r = limpiar(cargarBorrador() || { c: {}, e: {}, enviado: "" });
    document.getElementById("quien").textContent = c.ejecutivo;
    render();
  } };
})(typeof window !== "undefined" ? window : globalThis);
