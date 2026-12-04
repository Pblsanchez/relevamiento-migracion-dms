/* Relevamiento migración Integra → DMS · catálogos (T-024, D-125; cambios de la reunión del 04/12: D-183). Sin datos de clientes. */
(function (g) {
  "use strict";
  g.REL_CAT = {
    version: "0.3",
    destino: "psanchez@andreani.com",
    // Sin «No sé» en ninguna sección (D-183)
    migrar: [
      { id: "si", nombre: "Migrar" },
      { id: "no", nombre: "No migrar" }
    ],
    motivos: [
      { id: "inactivo", nombre: "Inactivo" },
      { id: "baja", nombre: "A dar de baja" }
    ],
    // Provisorios hasta tener ciclo actual vs. sugerido (D-125; pendiente E6)
    ciclos: [
      { id: "c1", codigo: "Alertran motives v4", nombre: "2 intentos de visita y devolución", nota: "Es el estándar de hoy" },
      { id: "c2", codigo: "B-3 , B-2 , CU-7-DES", nombre: "2 visitas + custodia de 7 días descentralizada" },
      { id: "c3", codigo: "CU-7-DES", nombre: "Retira en sucursal · custodia de 7 días descentralizada" },
      { id: "c4", codigo: "B-3 , B-2", nombre: "Retiro en domicilio · 2 visitas sin custodia" }
    ],
    // Condiciones de entrega B2C: una sola por contrato (D-125). Se depuran cuando las valide Gabriel García (E6).
    condiciones: [
      { id: "A", nombre: "Mayor de 18 años, puertas adentro del domicilio, solicitando exhibicion documento que acredite identidad" },
      { id: "B", nombre: "Mayor de 18 años, solicitando exhibicion documento que acredite identidad" },
      { id: "C", nombre: "Solo titular, solicitando exhibicion documento que acredite identidad" },
      { id: "D", nombre: "A titular o familiar directo, solicitando exhibicion documento que acredite identidad" },
      { id: "E", nombre: "A titular o tercero con carta autorizacion o poder firmado por el titular, solicitando exhibicion" },
      { id: "F", nombre: "Bajo puerta con registracion de laterales" },
      { id: "G", nombre: "Bajo puerta" },
      { id: "H", nombre: "Firma en planilla de recorrido" },
      { id: "I", nombre: "Gestion de firma de contrato-Ver instructivo" },
      { id: "J", nombre: "Solo retiro" },
      { id: "K", nombre: "Mayor de 13 años, solicitando exhibición Documento que acredite Identidad" },
      { id: "L", nombre: "A titular con DNI o mayor de 18 años con DNI + Nro de ANDREANI + fotocopia del DNI titular" }
    ],
    // Por cliente (D-183)
    etiquetas: [
      { id: "est", nombre: "Estándar Andreani" },
      { id: "cus", nombre: "Desarrollo custom" }
    ],
    // Por contrato, se puede marcar más de una (D-183). Se guarda como "com+api".
    integraciones: [
      { id: "com", nombre: "Andreani.com" },
      { id: "api", nombre: "API" },
      { id: "wapi", nombre: "WAPI" }
    ],
    SEP_INTEG: "+",
    /* "com+api" → ["com","api"] (solo ids válidos, en el orden del catálogo) */
    integLista: function (val) {
      var ids = String(val || "").split("+");
      return this.integraciones.filter(function (o) { return ids.indexOf(o.id) >= 0; }).map(function (o) { return o.id; });
    },
    /* "com+api" → "Andreani.com + API" */
    integNombre: function (val) {
      var self = this;
      return this.integLista(val).map(function (id) { return self.integraciones.filter(function (o) { return o.id === id; })[0].nombre; }).join(" + ");
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
