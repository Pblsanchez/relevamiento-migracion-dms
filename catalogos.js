/* Relevamiento migración Integra → DMS · catálogos (T-024, D-125; reunión 04/12: D-183; refinamiento 07/12: D-185; migrar inactivo 09/12: D-189). Sin datos de clientes. */
(function (g) {
  "use strict";
  g.REL_CAT = {
    version: "0.7",
    destino: "psanchez@andreani.com",
    migrar: [
      { id: "si", nombre: "Migrar" },
      { id: "no", nombre: "No migrar" }
    ],
    /* D-189: con «Migrar» se puede marcar, opcional, «Migrar inactivo». Se guarda en el campo motivo del envío como «ina».
       Un contrato inactivo no responde los pasos 2 a 6: toma la configuración que tiene hoy en Integra. «No migrar» ya no lleva motivo. */
    inactivo: { id: "ina", nombre: "Migrar inactivo" },
    avisoInactivo: "Se migra inactivo con la configuración que tiene hoy en Integra (ciclo de vida, condición de entrega, formulario Mobile, SLA, etiqueta e integraciones). No hace falta completar nada más para este contrato.",
    /* motivos de «No migrar» de envíos anteriores al 09/12 (solo para leerlos en el tablero) */
    motivosViejos: [
      { id: "inactivo", nombre: "Inactivo" },
      { id: "baja", nombre: "A dar de baja" }
    ],
    /* Ciclo de vida (D-185): el actual y el sugerido vienen por contrato en el paquete cifrado.
       Solo se pregunta si el actual no es el sugerido. En el envío: sug / act (respuesta), std (ya es el sugerido), sd (sin dato). */
    cicloResp: [
      { id: "sug", nombre: "Sí, pasar al sugerido" },
      { id: "act", nombre: "No, mantener el actual" }
    ],
    cicloEst: { sug: "Acepta el sugerido", act: "Mantiene el actual", std: "Ya tenía el sugerido", sd: "Sin dato de Integra" },
    // Condiciones de entrega definitivas (validadas con Gabriel García, D-185). Se conservan las letras de Integra como id.
    condiciones: [
      { id: "A", corto: "Mayor de 18, puertas adentro", nombre: "Mayor de 18 años, puertas adentro del domicilio, solicitando exhibicion documento que acredite identidad" },
      { id: "C", corto: "Solo titular", nombre: "Solo titular, solicitando exhibicion documento que acredite identidad" },
      { id: "E", corto: "Titular o tercero autorizado", nombre: "A titular o tercero con carta autorizacion o poder firmado por el titular, solicitando exhibicion" },
      { id: "F", corto: "Bajo puerta con registro", nombre: "Bajo puerta con registracion de laterales" },
      { id: "I", corto: "Gestión de firma de contrato", nombre: "Gestion de firma de contrato-Ver instructivo" },
      { id: "K", corto: "Mayor de 13", nombre: "Mayor de 13 años, solicitando exhibición Documento que acredite Identidad" }
    ],
    /* Formulario Mobile de entrega (D-226, 28/12, Pablo): 5 estándar B2C, sin opción precargada. En el envío v4: A / B / C / D / E.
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
    // SLA por contrato (D-185)
    slas: [
      { id: "est", nombre: "SLA estándar" },
      { id: "cus", nombre: "SLA custom" }
    ],
    /* Producto por contrato (D-226, 28/12): PROVISORIO, los mismos del prototipo de ABM Contratos (T-007, D-205).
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
    // Por cliente (D-183)
    etiquetas: [
      { id: "est", nombre: "Estándar Andreani" },
      { id: "cus", nombre: "Desarrollo custom" }
    ],
    /* Integraciones (D-185): dos niveles por contrato, Alta y Novedades. En cada uno, una o más de Andreani.com / API / WAPI;
       si es API o WAPI, además push, pull o ambos. Se guarda como tokens: "com+api+api-push+api-pull+wapi+wapi-pull". */
    niveles: [
      { id: "ia", nombre: "Integración Alta", ayuda: "Cómo carga los envíos." },
      { id: "in", nombre: "Integración Novedades", ayuda: "Cómo recibe las novedades de sus envíos." }
    ],
    integraciones: [
      { id: "com", nombre: "Andreani.com" },
      { id: "api", nombre: "API", modos: true },
      { id: "wapi", nombre: "WAPI", modos: true }
    ],
    modos: [
      { id: "push", nombre: "Push" },
      { id: "pull", nombre: "Pull" }
    ],
    /* nombre de la respuesta «¿se migra?» (incluye «Migrar inactivo») */
    migraNombre: function (m, mot) {
      if (m === "si") return mot === this.inactivo.id ? this.inactivo.nombre : "Migrar";
      if (m === "no") return "No migrar";
      return "";
    },
    /* lista de tokens válidos, en orden fijo; un modo sin su integración se descarta */
    integTokens: function (val) {
      var t = String(val || "").split("+"), out = [], self = this;
      this.integraciones.forEach(function (o) {
        if (t.indexOf(o.id) < 0) return;
        out.push(o.id);
        if (o.modos) self.modos.forEach(function (m) { if (t.indexOf(o.id + "-" + m.id) >= 0) out.push(o.id + "-" + m.id); });
      });
      return out;
    },
    /* completo: al menos una opción, y cada API / WAPI con push o pull */
    integOk: function (val) {
      var t = this.integTokens(val);
      return t.length > 0 && this.integraciones.every(function (o) {
        return !o.modos || t.indexOf(o.id) < 0 || t.indexOf(o.id + "-push") >= 0 || t.indexOf(o.id + "-pull") >= 0;
      });
    },
    /* "com+api+api-push" → «Andreani.com + API (push)» */
    integNombre: function (val) {
      var t = this.integTokens(val), self = this;
      return this.integraciones.filter(function (o) { return t.indexOf(o.id) >= 0; }).map(function (o) {
        if (!o.modos) return o.nombre;
        var ms = self.modos.filter(function (m) { return t.indexOf(o.id + "-" + m.id) >= 0; }).map(function (m) { return m.nombre.toLowerCase(); });
        return o.nombre + " (" + (ms.length ? ms.join(" y ") : "falta push o pull") + ")";
      }).join(" + ");
    },
    /* marca o desmarca un token; al desmarcar API / WAPI se borran sus modos */
    integCon: function (val, tok, on) {
      var t = this.integTokens(val).filter(function (x) { return x !== tok && (on || x.indexOf(tok + "-") !== 0); });
      if (on) t.push(tok);
      return this.integTokens(t.join("+")).join("+");
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
