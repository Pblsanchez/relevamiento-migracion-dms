/* Relevamiento migración Integra → DMS · arranque y selección de cartera (T-024, D-126).
   Un solo link para todo el equipo: filtro en cascada Dirección → Gerente comercial / de cuenta → Ejecutivo (D-202).
   El nivel de gerente junta gerentes comerciales y de cuenta: si elegís un gerente comercial ves a todos los ejecutivos
   de su estructura (también los que dependen de sus gerentes de cuenta); si elegís un gerente de cuenta, solo los suyos.
   Los datos siguen con 4 posiciones [dirección, gerente comercial, gerente de cuenta, ejecutivo]. */
(function (g) {
  "use strict";
  var D = g.REL_DATOS, pq = null, LS = "rel-dms.sel", sel = ["", "", ""], cnt = [], sinN = 0;
  var DEP_DIR = "(Depende del director)";
  var NIV = [
    { id: "s-dir", t: "Dirección comercial" }, { id: "s-ger", t: "Gerente comercial / de cuenta" }, { id: "s-ej", t: "Ejecutivo de cuentas" }
  ];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function plural(n, s, p) { return n + " " + (n === 1 ? s : p); }
  function real(x) { x = String(x == null ? "" : x).trim(); return !!x && !/^\(Sin /.test(x) && !/^#n\/?a$/i.test(x); }
  /* Gerentes de una estructura: el comercial y el de cuenta que existan; si no hay ninguno, depende del director */
  function gerentes(t) { var r = [t[1], t[2]].filter(real); if (r.length === 2 && r[0] === r[1]) r.pop(); return r.length ? r : [DEP_DIR]; }
  /* Jefe directo del ejecutivo: el gerente de cuenta si lo tiene; si no, el comercial */
  function jefe(t) { return real(t[2]) ? t[2] : real(t[1]) ? t[1] : DEP_DIR; }

  /* ---------- opciones en cascada ---------- */
  function compatibles(hasta) {
    var out = [];
    pq.est.forEach(function (t, i) {
      if (hasta > 0 && sel[0] && t[0] !== sel[0]) return;
      if (hasta > 1 && sel[1] && gerentes(t).indexOf(sel[1]) < 0) return;
      if (hasta > 2 && sel[2] && t[3] !== sel[2]) return;
      out.push(i);
    });
    return out;
  }
  function opciones(nivel) {
    var m = {};
    compatibles(nivel).forEach(function (i) {
      var t = pq.est[i], vs = nivel === 0 ? [t[0]] : nivel === 1 ? gerentes(t) : [t[3]];
      vs.forEach(function (v) { m[v] = (m[v] || 0) + cnt[i]; });
    });
    return Object.keys(m).sort(function (a, b) { return a === DEP_DIR ? 1 : b === DEP_DIR ? -1 : a.localeCompare(b, "es"); }).map(function (v) { return { v: v, n: m[v] }; });
  }
  function estElegida() {
    if (sel[0] === D.SIN.id) return D.SIN.id;
    if (!sel[2]) return null;
    var c = compatibles(3); return c.length ? c[0] : null;
  }

  /* ---------- vista de selección ---------- */
  function vistaSel(foco) {
    var sin = sel[0] === D.SIN.id, h = '<div class="sel-card">' +
      '<h1 id="selT" tabindex="-1">¿De quién es la cartera que vas a relevar?</h1>' +
      '<p class="bajada">Elegí la dirección, tu gerente (comercial o de cuenta, el que sea tu jefe directo) y el ejecutivo. Si sos gerente, podés completar la de alguien de tu equipo.</p><div class="sel-grid">';
    NIV.forEach(function (n, i) {
      var hab = i === 0 || (!sin && sel[i - 1]), ops = hab ? opciones(i) : [];
      h += '<div class="campo"><label for="' + n.id + '">' + (i + 1) + ". " + n.t + "</label>" +
        '<select id="' + n.id + '" data-nivel="' + i + '"' + (hab ? "" : " disabled") + '><option value="">' + (hab ? "Elegir…" : "—") + "</option>" +
        ops.map(function (o) { return '<option value="' + esc(o.v) + '"' + (sel[i] === o.v ? " selected" : "") + ">" + esc(o.v) + " (" + plural(o.n, "cliente", "clientes") + ")</option>"; }).join("") +
        (i === 0 && sinN ? '<option value="' + D.SIN.id + '"' + (sin ? " selected" : "") + ">" + esc(D.SIN.nombre) + " (" + plural(sinN, "cliente", "clientes") + ")</option>" : "") +
        "</select></div>";
    });
    var e = estElegida();
    h += '</div><div class="sel-acc"><button type="button" class="btn btn-primary" id="btnVer"' + (e === null ? " disabled" : "") + ">Ver cartera</button>" +
      (e === null ? '<span class="small">Elegí los tres niveles para ver la cartera.</span>' : '<span class="small">' + esc(resumen(e)) + "</span>") + "</div>" +
      '<div class="sel-busca"><div class="campo"><label for="busca">¿No encontrás un cliente? Buscalo por razón social o SAP</label>' +
      '<input type="search" id="busca" autocomplete="off" aria-describedby="busca-a" aria-controls="resBusca"><span class="ayuda" id="busca-a">Te muestra de qué cartera es y te lleva directo.</span></div>' +
      '<ul class="res-busca" id="resBusca" aria-live="polite"></ul></div></div>';
    $("vistaSel").innerHTML = h;
    if (foco) { var f = $(foco); if (f) f.focus(); }
  }
  function resumen(e) {
    var c = D.cartera(pq, e), n = 0; c.clientes.forEach(function (k) { n += k.contratos.length; });
    return (e === D.SIN.id ? D.SIN.nombre : c.ejecutivo) + ": " + plural(c.clientes.length, "cliente", "clientes") + " y " + plural(n, "contrato", "contratos") + " B2C.";
  }
  function buscar(txt) {
    var q = D.sinAcentos(txt), ul = $("resBusca");
    if (q.length < 3) { ul.innerHTML = q ? '<li class="small">Escribí al menos 3 letras o números.</li>' : ""; return; }
    var res = [];
    pq.cli.forEach(function (c, i) { if (res.length < 15 && (D.sinAcentos(c[0]).indexOf(q) >= 0 || (c[1] && c[1].indexOf(q) >= 0))) res.push(i); });
    ul.innerHTML = res.length ? res.map(function (i) {
      var c = pq.cli[i], quien = c[2] < 0 ? D.SIN.nombre : pq.est[c[2]][3] + " · " + jefe(pq.est[c[2]]);
      return '<li><button type="button" class="res-op" data-cli="' + i + '"><span class="strong">' + esc(c[0]) + "</span>" + (c[1] ? " · SAP " + esc(c[1]) : "") +
        '<span class="small">Cartera de ' + esc(quien) + "</span></button></li>";
    }).join("") : '<li class="small">No hay clientes B2C con ese nombre o SAP.</li>';
  }

  /* ---------- abrir una cartera ---------- */
  function abrir(e) {
    var c = D.cartera(pq, e);
    try { localStorage.setItem(LS, JSON.stringify(e === D.SIN.id ? D.SIN.id : pq.est[e])); } catch (x) { /* sin almacenamiento */ }
    sel = e === D.SIN.id ? [D.SIN.id, "", ""] : [pq.est[e][0], jefe(pq.est[e]), pq.est[e][3]];
    $("vistaSel").hidden = true; $("vistaRel").hidden = false; $("quienBox").hidden = false;
    g.REL_APP.iniciar(c);
    var t = $("pasoT"); if (t) t.focus();
  }
  function mostrarSel(sinFoco) {
    $("vistaRel").hidden = true; $("quienBox").hidden = true; $("vistaSel").hidden = false;
    vistaSel(sinFoco === true ? null : "selT");
  }
  function recordada() {
    var s = null; try { s = JSON.parse(localStorage.getItem(LS)); } catch (x) { s = null; }
    if (s === D.SIN.id) return sinN ? D.SIN.id : null;
    if (!Array.isArray(s)) return null;
    for (var i = 0; i < pq.est.length; i++) if (pq.est[i].join("|") === s.join("|")) return i;
    /* Si la estructura cambió (ajustes o D-202), se busca al mismo ejecutivo en la misma dirección */
    for (var j = 0; j < pq.est.length; j++) if (pq.est[j][0] === s[0] && pq.est[j][3] === s[s.length - 1]) return j;
    return null;
  }

  /* ---------- arranque ---------- */
  function aviso(tipo, html) { $("vistaSel").innerHTML = '<div class="sel-card"><div class="alert alert-' + tipo + '" role="status"><div>' + html + "</div></div></div>"; }
  function listo(p, txtBanner) {
    pq = p; cnt = pq.est.map(function () { return 0; }); sinN = 0;
    pq.cli.forEach(function (c) { if (c[2] < 0) sinN++; else cnt[c[2]]++; });
    $("banner").innerHTML = txtBanner;
    var e = recordada();
    if (e !== null) abrir(e); else mostrarSel(true);
  }
  /* La llave del link queda guardada en este navegador: la próxima vez se puede entrar desde el Portal sin el link (v0.2.3) */
  var LS_K = "rel-dms.k";
  function claveGuardada() { try { return localStorage.getItem(LS_K) || ""; } catch (x) { return ""; } }
  function guardarClave(k) { try { localStorage.setItem(LS_K, k); } catch (x) { /* sin almacenamiento */ } }
  function arrancar() {
    var demo = /[?&]demo(?:=|&|$)/.test(location.search), delLink = D.claveDelLink(location.hash), clave = delLink || claveGuardada();
    if (demo) { listo(g.REL_DEMO, "Ejemplo con clientes y contratos <strong>inventados</strong>. Tus respuestas quedan guardadas en este navegador."); return; }
    if (!clave) {
      $("banner").textContent = "Relevamiento de la migración Integra → DMS";
      aviso("info", "<strong>Para entrar necesitás el link que te mandó el equipo de migración</strong>: trae la llave para ver las carteras. Si lo abriste desde otro lado, buscalo en tu Teams. " +
        '¿Querés ver cómo funciona? <a href="?demo">Abrí el ejemplo</a>.');
      return;
    }
    aviso("info", "Cargando las carteras…");
    intentar(clave, delLink, 0);
  }
  /* v0.2.4: si el link es nuevo y GitHub Pages todavía sirve el archivo anterior (tarda 1–2 min en publicar), reintenta solo */
  var REINT = 8, ESPERA = 15000;
  function intentar(clave, delLink, n) {
    D.cargar(clave, D.ARCHIVO).then(function (p) {
      var f = new Date(p.gen);
      guardarClave(clave);
      listo(p, "Carteras B2C de la Matriz de Envíos al " + f.toLocaleDateString("es-AR") + ". Tus respuestas quedan guardadas en este navegador hasta que las envíes.");
    }, function () {
      $("banner").textContent = "Relevamiento de la migración Integra → DMS";
      if (delLink && n < REINT) {
        aviso("info", "<strong>Estamos terminando de publicar las carteras.</strong> Puede tardar uno o dos minutos; la página vuelve a probar sola (intento " + (n + 1) + " de " + REINT + ").");
        setTimeout(function () { intentar(clave, delLink, n + 1); }, ESPERA); return;
      }
      if (!delLink) { try { localStorage.removeItem(LS_K); } catch (x) { /* nada */ } }
      aviso("warning", "<strong>No se pudieron abrir las carteras.</strong> " + (delLink ? "El link puede estar incompleto o haber sido reemplazado por uno nuevo." : "Las carteras se volvieron a publicar con una llave nueva.") +
        " Abrí el link actualizado que te mandó el equipo de migración por Teams: después vas a poder entrar también desde el Portal.");
    });
  }

  /* ---------- eventos ---------- */
  document.addEventListener("change", function (ev) {
    var t = ev.target; if (!t.hasAttribute || !t.hasAttribute("data-nivel")) return;
    var n = +t.getAttribute("data-nivel"); sel[n] = t.value;
    for (var k = n + 1; k < 3; k++) sel[k] = "";
    if (sel[0] !== D.SIN.id) for (var j = n + 1; j < 3; j++) { var o = opciones(j); if (sel[j - 1] && o.length === 1) sel[j] = o[0].v; else break; }
    vistaSel(t.id);
  });
  document.addEventListener("input", function (ev) { if (ev.target.id === "busca") buscar(ev.target.value); });
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button") : null; if (!t) return;
    if (t.id === "btnVer") { var e = estElegida(); if (e !== null) abrir(e); }
    else if (t.id === "btnCambiar") mostrarSel();
    else if (t.hasAttribute("data-cli")) { var c = pq.cli[+t.getAttribute("data-cli")]; abrir(c[2] < 0 ? D.SIN.id : c[2]); }
  });
  /* v0.2.4: pegar un link nuevo en la misma pestaña solo cambia el # y el navegador no recarga: se fuerza la recarga */
  g.addEventListener("hashchange", function () { if (D.claveDelLink(location.hash)) location.reload(); });
  g.REL_SEL = { arrancar: arrancar, mostrar: mostrarSel, gerentes: gerentes, jefe: jefe };
  arrancar();
})(window);
