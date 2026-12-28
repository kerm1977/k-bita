// ============================================================
// BLINDAJE — ORDEN Y CORRESPONDENCIA DE LAS TARJETAS (2026-12-14)
// Orden directa de Kenneth: "nunca más tienes derecho ni tienes permiso
// de volver a tocar el orden de las tarjetas, ni aún siendo el anfitrión".
// Los id de las muestras ESTAN ALINEADOS con la base de datos real:
// bosque nuboso=2, quetzal real=3, casa caribeña=4, mirador arenal=5,
// estudio minimalista=6, cerro de la muerte=7. Cambiar cualquier id,
// orden o correspondencia rompe la navegacion de TODAS las tarjetas.
// ERA NUEVA 2026-12-20: orden explicita de Kenneth — muestras eliminadas, inicio de produccion.
// ============================================================
      const EXCHANGE_RATE = 515; // 1 USD ≈ 515 CRC

      // 6 Verified Costa Rican Properties
      const PROPERTIES = [
      // PRODUCCION — lienzo limpio (orden explicita de Kenneth 2026-12-20):
      // las 6 estancias de muestra (bosque nuboso, quetzal real, casa caribeña,
      // mirador arenal, estudio minimalista, cerro de la muerte) se eliminaron
      // porque eran ficticias. solo entran las estancias REALES que los
      // anfitriones registren — el fusionador las agrega desde /api/propiedades/lista.
    ];
