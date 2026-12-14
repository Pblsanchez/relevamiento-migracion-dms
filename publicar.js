/* Relevamiento migración Integra → DMS · publicación de carteras (T-024, D-126; ciclos de vida por contrato: D-184;
   estructura corregida y ajustes por RSA: D-199; actualizar con el mismo link: D-200). Solo para Pablo.
   Corre en su navegador con su clave de GitHub: lee el repo privado, arma y cifra las carteras, sube el archivo cifrado
   al repo público y devuelve el link (con la llave en el #). Ningún dato ni clave queda en este código. */
(function (g) {
  "use strict";
  var D = g.REL_DATOS, E = g.REL_ESTRUCTURA, LS_TOKEN = "andreani.matriz-envios.github.token";
  var PRIV = "https://api.github.com/repos/Pblsanchez/andreani-migracion-datos", PUB = "https://api.github.com/repos/Pblsanchez/relevamiento-migracion-dms";
  var SITIO = "https://pblsanchez.github.io/relevamiento-migracion-dms/", REG = "relevamiento/publicacion.json", REG_ASIG = "relevamiento/asignaciones.csv", REG_CIC = "relevamiento/ciclos.json", REG_AJ = "relevamiento/ajustes-estructura.csv";
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function token() { var t = ""; try { t = localStorage.getItem(LS_TOKEN) || ""; } catch (e) { t = ""; } return t || ($("tok") ? $("tok").value.trim() : ""); }
  function api(metodo, url, cuerpo, crudo) {
    var h = { Accept: crudo ? "application/vnd.github.raw" : "application/vnd.github+json", Authorization: "Bearer " + token() };
    if (cuerpo) h["Content-Type"] = "application/json";
    return fetch(url, { method: metodo, headers: h, body: cuerpo ? JSON.stringify(cuerpo) : undefined, cache: "no-store" }).then(function (r) {
      return r.text().then(function (t) {
        if (!r.ok) { var e = new Error("GitHub respondió " + r.status); e.status = r.status; throw e; }
        return crudo ? t : (t ? JSON.parse(t) : null);
      });
    });
  }
  function ruta(p) { return "/contents/" + p.split("/").map(encodeURIComponent).join("/"); }
  function leer(p) { return api("GET", PRIV + ruta(p) + "?ref=main", null, true); }
  function opcional(p) { return leer(p).catch(function (e) { if (e.status === 404) return ""; throw e; }); }
  function shaDe(base, p) { return api("GET", base + ruta(p) + "?ref=main").then(function (j) { return j && j.sha; }, function (e) { if (e.status === 404) return null; throw e; }); }
  function subir(base, p, b64, msg) {
    return shaDe(base, p).then(function (sha) { var c = { message: msg, content: b64, branch: "main" }; if (sha) c.sha = sha; return api("PUT", base + ruta(p), c); });
  }
  function texto64(txt) { return D.b64(new TextEncoder().encode(txt)); }

  var pasos = [];
  function paso(txt, estado) { pasos.push({ t: txt, e: estado || "…" }); pintar(); return pasos.length - 1; }
  function fin(i, estado, txt) { pasos[i].e = estado; if (txt) pasos[i].t = txt; pintar(); }
  function pintar() { $("pasosPub").innerHTML = pasos.map(function (p) { return "<li><strong>" + esc(p.e) + "</strong> " + esc(p.t) + "</li>"; }).join(""); }
  function mostrarLink(link, st, fecha, nota, mismo) {
    var h = '<div class="alert alert-success" role="status"><div><strong>Listo.</strong> ' + (mismo ? "Las carteras se actualizaron en el mismo link: quien ya lo tiene ve los cambios al recargar la página" : "Este es el link para el equipo comercial") + (fecha ? " (" + (mismo ? "actualizado" : "publicado") + " el " + esc(fecha) + ")" : "") + ". Mandalo solo por canales internos: quien lo tiene ve todas las carteras.</div></div>" +
      '<div class="campo"><label for="lnk">Link del relevamiento</label><textarea id="lnk" class="pub-link" rows="3" readonly>' + esc(link) + "</textarea></div>" +
      '<div class="sel-acc"><button type="button" class="btn btn-primary" id="btnCopiarLnk">Copiar link</button><a class="btn btn-secondary" href="' + esc(link) + '" target="_blank" rel="noopener">Abrir y probar</a></div>' +
      (nota ? '<p class="small">' + nota + "</p>" : "");
    if (st) {
      var ci = st.ciclos || {}, aj = st.ajustes || {};
      h += '<div class="pub-stats">' + [["Ejecutivos", st.ejecutivos], ["Clientes B2C", st.clientes], ["Contratos B2C", st.contratos], ["Dueño tomado del CRM", (st.porCRM || {}).clientes || 0], ["Clientes sin ejecutivo", st.sinAsignar.clientes], ["Contratos con ciclo de vida", ci.con || 0]].map(function (x) {
        return '<div class="pub-stat"><b>' + x[1].toLocaleString("es-AR") + '</b><span class="small">' + x[0] + "</span></div>"; }).join("") + "</div>" +
        '<p class="small">Clientes sin dueño: ' + st.sinAsignar.clientes + " (" + st.sinAsignar.contratos + " contratos). No tienen ejecutivo en la base de rentabilidad ni en asignaciones.csv: quedan en «Sin ejecutivo asignado».</p>" +
        (st.estructuraCorregida != null ? '<p class="small">Estructura comercial corregida en ' + st.estructuraCorregida + " estructuras (directores fuera de los niveles de gerente y gerente de cuenta repetido). Ajustes por RSA aplicados: " + (aj.aplicados || 0) + " de " + (aj.cargados || 0) + ".</p>" : "") +
        (ci.cargado ? '<p class="small">Contratos sin ciclo de vida en el archivo de ciclos: ' + (ci.sin || 0) + ". En el relevamiento les aparece «sin dato de Integra» y no tienen que responder esa sección.</p>"
          : '<p class="small">Se publicó sin el archivo de ciclos de vida: la sección «Ciclo de vida» no va a tener datos.</p>');
    }
    $("resultado").innerHTML = h;
  }
  function esperarPages(bin) {
    var i = paso("Esperando que GitHub Pages publique el archivo (1 a 3 minutos)…"), t0 = Date.now();
    return new Promise(function (ok) {
      (function intentar() {
        fetch(SITIO + D.ARCHIVO + "?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (b) {
          var u = b && new Uint8Array(b), igual = u && u.length === bin.length;
          for (var k = 0; igual && k < 16; k++) if (u[k] !== bin[k]) igual = false;
          if (igual) { fin(i, "✓", "Archivo publicado y verificado en el sitio."); ok(true); }
          else if (Date.now() - t0 > 300000) { fin(i, "!", "GitHub Pages todavía no lo publicó. Esperá unos minutos más y probá el link."); ok(false); }
          else setTimeout(intentar, 10000);
        }, function () { setTimeout(intentar, 10000); });
      })();
    });
  }
  /* D-184: si Pablo eligió un archivo de ciclos, se valida, se guarda en el repo privado y se usa; si no, se usa el último guardado */
  function ciclosElegidos() {
    var f = $("fCiclos") && $("fCiclos").files && $("fCiclos").files[0];
    if (!f) return Promise.resolve(null);
    return f.text().then(function (t) {
      var obj = JSON.parse(t), c = D.leerCiclos(obj);
      var i = paso("Guardando el archivo de ciclos de vida en el repo privado (" + c.contratos.toLocaleString("es-AR") + " contratos)…");
      return subir(PRIV, REG_CIC, texto64(t), "T-024: ciclos de vida por contrato (actual y sugerido)").then(function () { fin(i, "✓"); return t; });
    });
  }

  var ultimo = null, ultimoLink = "";
  /* D-200: mismo = true actualiza las carteras con la llave del link vigente (el link no cambia) */
  function publicar(mismo) {
    var clave = mismo ? D.claveDelLink("#" + (ultimoLink.split("#")[1] || "")) : "";
    if (mismo && !clave) { $("resultado").innerHTML = '<div class="alert alert-warning" role="alert"><div>No encontré un link publicado para actualizar. Usá «Publicar con link nuevo».</div></div>'; return; }
    /* v0.2.4: el 22/11 se publicó dos veces en 18 s y el primer link quedó muerto: se pide confirmación */
    if (!mismo && ultimo && !g.confirm("Ya hay un link publicado (" + ultimo + "). Si publicás con link nuevo, ese link deja de funcionar y tenés que mandar el nuevo a todo el equipo. Si solo querés que se vean los cambios, usá «Actualizar carteras». ¿Publicar con link nuevo igual?")) return;
    if (!token()) { $("resultado").innerHTML = '<div class="alert alert-warning" role="alert"><div>Falta la clave de GitHub. Pegala en el campo de arriba.</div></div>'; return; }
    $("btnPub").disabled = true; $("btnAct").disabled = true; pasos = []; $("resultado").innerHTML = "";
    var st, bin, link, i;
    ciclosElegidos().then(function (cicNuevo) {
      i = paso("Leyendo la Matriz, los vínculos RSA, la base de rentabilidad, los ajustes de estructura y los ciclos de vida del repo privado…");
      return Promise.all([leer("matriz/base.json"), leer("rsa/vinculos.json"), leer("fuentes/rentabilidad_rsa.csv"), opcional(REG_ASIG), cicNuevo !== null ? cicNuevo : opcional(REG_CIC), opcional(REG_AJ)]);
    }).then(function (x) {
      fin(i, "✓");
      i = paso("Armando las carteras B2C por estructura comercial…");
      var a = D.armar(JSON.parse(x[0]), JSON.parse(x[1]), x[2], x[3], x[4] ? JSON.parse(x[4]) : null, x[5]); st = a.stats;
      fin(i, "✓", "Carteras armadas: " + st.ejecutivos + " estructuras, " + st.clientes + " clientes, " + st.contratos + " contratos B2C." +
        (x[3] ? " Dueños tomados del CRM (asignaciones.csv): " + st.porCRM.clientes + " clientes." : " Sin asignaciones.csv: los clientes sin RSA quedan «Sin ejecutivo».") +
        (st.ajustes && st.ajustes.cargados ? " Ajustes por RSA: " + st.ajustes.aplicados + " de " + st.ajustes.cargados + "." : "") +
        (st.ciclos.cargado ? " Ciclos de vida: " + st.ciclos.con + " contratos con dato, " + st.ciclos.sin + " sin dato." : " Sin archivo de ciclos de vida."));
      i = paso(mismo ? "Cifrando con la llave del link vigente…" : "Cifrando con una llave nueva…");
      return mismo ? E.cifrarCon(a.paquete, clave) : D.cifrar(a.paquete);
    }).then(function (c) {
      bin = c.bin; link = SITIO + "#k=" + c.clave;
      fin(i, "✓", "Cifrado (" + Math.round(bin.length / 1024) + " KB). " + (mismo ? "Mismo link de antes." : "La llave solo va en el link."));
      i = paso("Subiendo el archivo cifrado al sitio público…");
      return subir(PUB, D.ARCHIVO, D.b64(bin), "T-024: carteras cifradas del relevamiento (" + st.clientes + " clientes" + (mismo ? ", actualización con el mismo link" : "") + ")").then(function () { fin(i, "✓"); }, function (e) {
        if (e.status === 403 || e.status === 404) {
          fin(i, "✗", "Tu clave de GitHub no puede escribir en relevamiento-migracion-dms.");
          throw Object.assign(new Error("permiso"), { permiso: true });
        }
        throw e;
      });
    }).then(function () {
      i = paso("Guardando una copia del link en el repo privado…");
      var reg = { publicado: new Date().toISOString(), version: VER, link: link, stats: st, bytes: bin.length, modo: mismo ? "actualizacion" : "nuevo" };
      return subir(PRIV, REG, texto64(JSON.stringify(reg, null, 1) + "\n"), mismo ? "T-024: carteras actualizadas (mismo link)" : "T-024: link del relevamiento publicado").then(function () { fin(i, "✓"); },
        function () { fin(i, "!", "No se pudo guardar la copia del link (guardalo vos)."); });
    }).then(function () { return esperarPages(bin); }).then(function () {
      ultimo = new Date().toLocaleString("es-AR"); ultimoLink = link;
      mostrarLink(link, st, ultimo, mismo ? "No hace falta mandar nada: es el mismo link de siempre." : "", mismo);
      $("btnPub").disabled = false; $("btnAct").disabled = false;
    }).catch(function (e) {
      $("btnPub").disabled = false; $("btnAct").disabled = !ultimoLink;
      if (e.permiso) {
        $("resultado").innerHTML = '<div class="alert alert-warning" role="alert"><div><strong>Falta un permiso.</strong> En GitHub → Settings → Developer settings → tu token → Repository access, sumá <strong>relevamiento-migracion-dms</strong> con «Contents: Read and write», guardá y volvé a intentar.</div></div>';
      } else {
        if (pasos.length) fin(pasos.length - 1, "✗", (pasos[pasos.length - 1] || {}).t + " — " + (e && e.message ? e.message : e));
        $("resultado").innerHTML = '<div class="alert alert-warning" role="alert"><div>No se pudo publicar. ' + (e instanceof SyntaxError ? "El archivo de ciclos elegido no es un JSON válido." : esc(e && e.message ? e.message : "Revisá que la clave de GitHub siga vigente y que tenga acceso a andreani-migracion-datos.")) + "</div></div>";
      }
    });
  }

  var VER = "0.3.3";
  function iniciar() {
    /* Si el navegador quedó con una versión vieja guardada, no se publica (OJO 22/11: salió sin asignaciones.csv) */
    var ok = D.VER === "0.3" && E && E.VER === VER;
    $("verPub").textContent = "Versión " + VER + (ok ? "" : " · el navegador cargó una versión vieja");
    $("btnAct").disabled = true;
    if (!ok) {
      $("btnPub").disabled = true;
      $("estadoClave").innerHTML = '<div class="alert alert-warning" role="alert"><div><strong>Tu navegador tiene guardada una versión vieja de esta página.</strong> Recargala con <strong>Ctrl + F5</strong> (o Ctrl + Shift + R) y volvé a entrar.</div></div>';
      return;
    }
    var t = ""; try { t = localStorage.getItem(LS_TOKEN) || ""; } catch (e) { t = ""; }
    $("estadoClave").innerHTML = t ? '<div class="alert alert-success"><div>Se usa la clave de GitHub que ya tenés guardada en este navegador (la de la Matriz de Envíos).</div></div>'
      : '<div class="alert alert-info"><div>No hay una clave de GitHub guardada en este navegador. Pegá la tuya (la misma de la Matriz, con acceso de escritura a andreani-migracion-datos y relevamiento-migracion-dms).</div></div>' +
        '<div class="campo"><label for="tok">Clave de GitHub</label><input type="password" id="tok" class="pub-link" autocomplete="off" spellcheck="false"></div>';
    if (t) {
      leer(REG).then(function (txt) {
        var r = JSON.parse(txt);
        if (r && r.publicado) ultimo = new Date(r.publicado).toLocaleString("es-AR");
        if (r && r.link) { ultimoLink = r.link; $("btnAct").disabled = false; }
        if (!pasos.length && r && r.link) mostrarLink(r.link, r.stats, new Date(r.publicado).toLocaleString("es-AR"), "Es el link vigente. Si cambió la Matriz, la base de rentabilidad, los ajustes o los ciclos de vida, tocá «Actualizar carteras»: el link sigue siendo el mismo.");
      }).catch(function () { /* todavía no se publicó */ });
      opcional(REG_CIC).then(function (txt) {
        $("estadoCiclos").textContent = txt ? "Hay un archivo de ciclos guardado en el repo privado: si no elegís otro, se usa ese." : "Todavía no hay un archivo de ciclos guardado: elegí ciclos-relevamiento.json antes de publicar.";
      }).catch(function () { /* sin permiso: lo dice la publicación */ });
    }
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest ? ev.target.closest("button") : null; if (!t) return;
    if (t.id === "btnAct") publicar(true);
    else if (t.id === "btnPub") publicar(false);
    else if (t.id === "btnCopiarLnk") { var a = $("lnk"); a.select(); if (navigator.clipboard) navigator.clipboard.writeText(a.value); t.textContent = "Copiado"; }
  });
  iniciar();
})(window);
