/* Ejemplo (?demo): estructura, clientes, contratos y ciclos INVENTADOS (D-003, D-014). Mismo formato que el archivo cifrado real (v2).
   est = [Dirección, Gerente comercial, Gerente de cuenta, Ejecutivo]; cli = [razón social, SAP, índice en est (-1 = sin ejecutivo), [[contrato, servicio, id de ciclo]]];
   cic = { id: [ciclo actual, ciclo sugerido, 1 si el actual ya es el sugerido] } */
(function (g) {
  "use strict";
  g.REL_DEMO = {
    v: 2, gen: "2026-12-07T00:00:00.000Z",
    est: [
      ["Dirección Ejemplo Norte", "Gerencia Comercial Uno", "Gerencia de Cuenta A", "Ejecutivo de Ejemplo 1"],
      ["Dirección Ejemplo Norte", "Gerencia Comercial Uno", "Gerencia de Cuenta A", "Ejecutivo de Ejemplo 2"],
      ["Dirección Ejemplo Sur", "Gerencia Comercial Dos", "Gerencia de Cuenta B", "Ejecutivo de Ejemplo 3"]
    ],
    cic: {
      "9001": ["2 visitas + custodia de 3 días descentralizada + devolución", "2 visitas + custodia de 7 días descentralizada + devolución", 0],
      "9002": ["2 visitas + devolución", "2 visitas + devolución", 1],
      "9003": ["3 visitas + devolución", "2 visitas + devolución", 0],
      "9004": ["Custodia de 4 días descentralizada + devolución", "Custodia de 7 días descentralizada + devolución", 0],
      "9005": ["", "2 visitas + custodia de 7 días descentralizada + devolución", 0]
    },
    cli: [
      ["Comercio Ejemplo Uno S.A.", "104587", 0, [["4000100231", "Encomienda Pyme – Estándar", "9001"], ["4000100232", "Encomienda Pyme – Cobranza", "9001"], ["4000100233", "Encomienda Pyme – Devoluciones", "9003"]]],
      ["Tienda Ficticia S.A.", "106004", 0, [["4000100502", "E-commerce – Entrega directa", "9002"], ["4000100503", "E-commerce – Retiro en sucursal", "9004"]]],
      ["Laboratorio Demo S.R.L.", "105123", 1, [["4000100417", "Encomienda Corporativa – Documentación", "9005"]]],
      ["Industrias Prueba S.A.", "108112", 2, [["4000100720", "Encomienda Corporativa – Estándar", "9001"], ["4000100721", "Encomienda Corporativa – Cobranza"]]],
      ["Distribuidora Sin Dueño S.R.L.", "", -1, [["4000100801", "Encomienda Pyme – Estándar", "9002"]]]
    ]
  };
})(typeof window !== "undefined" ? window : globalThis);
