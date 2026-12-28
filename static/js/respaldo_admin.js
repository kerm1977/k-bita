/* respaldo_admin.js — informacion de las estancias: ver, exportar e importar el respaldo (orden literal Kenneth 2026-12-27) */
(function respaldoAdmin() {
  const titulo = document.getElementById('tituloRespaldo');
  if (!titulo) return;

  fetch('/api/v1/yo').then((r) => r.json()).then((yo) => {
    if (!yo || (!yo.es_super && yo.rol !== 'super')) return;
    const seccion = document.getElementById('seccionRespaldo');
    if (seccion) seccion.style.display = '';
  }).catch(() => {});

  titulo.addEventListener('click', () => {
    const cuerpo = document.getElementById('cuerpoRespaldo');
    const abierto = cuerpo.style.display !== 'none';
    cuerpo.style.display = abierto ? 'none' : '';
    document.getElementById('chevronRespaldo').textContent = abierto ? '▸' : '▾';
    titulo.setAttribute('aria-expanded', abierto ? 'false' : 'true');
  });

  const aviso = (texto) => { document.getElementById('avisoRespaldo').textContent = texto; };

  document.getElementById('btnVerRespaldo').addEventListener('click', async () => {
    aviso('cargando la información…');
    try {
      const r = await fetch('/api/admin/estancias/respaldo');
      const d = await r.json();
      if (!d.ok) { aviso(d.error || 'no se pudo cargar'); return; }
      const vista = document.getElementById('vistaRespaldo');
      vista.style.display = '';
      vista.textContent = JSON.stringify(d.respaldo, null, 2);
      const conteo = Object.entries(d.respaldo.contenido).map(([t, filas]) => t + ': ' + filas.length).join(' · ');
      aviso('registros respaldados — ' + conteo);
    } catch (e) { aviso('sin conexión — intentá de nuevo'); }
  });

  document.getElementById('btnImportarRespaldo').addEventListener('click', () => {
    document.getElementById('archivoRespaldo').click();
  });

  // los correos de la copia de medianoche se editan aqui mismo (orden literal 2026-12-27)
  const campoCorreos = document.getElementById('correosRespaldo');
  if (campoCorreos) {
    fetch('/api/admin/estancias/respaldo/correos').then((r) => r.json()).then((d) => {
      if (d && d.ok) campoCorreos.value = (d.correos || []).join(', ');
    }).catch(() => {});
    document.getElementById('btnGuardarCorreos').addEventListener('click', async () => {
      const lista = campoCorreos.value.split(',').map((c) => c.trim()).filter(Boolean);
      aviso('guardando correos…');
      try {
        const r = await fetch('/api/admin/estancias/respaldo/correos', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ correos: lista }),
        });
        const d = await r.json();
        aviso(d.ok ? 'correos guardados — la copia de medianoche llega a: ' + (d.correos || []).join(', ') : (d.error || 'no se pudo guardar'));
      } catch (e) { aviso('sin conexión — intentá de nuevo'); }
    });
    document.getElementById('btnEnviarPrueba').addEventListener('click', async () => {
      aviso('enviando copia de prueba ahora…');
      try {
        const r = await fetch('/api/admin/estancias/respaldo/enviar-ahora', { method: 'POST' });
        const d = await r.json();
        aviso(d.ok ? 'copia enviada — revisá los correos en unos minutos' : (d.error || 'no se pudo enviar'));
      } catch (e) { aviso('sin conexión — intentá de nuevo'); }
    });
  }

  document.getElementById('archivoRespaldo').addEventListener('change', async (ev) => {
    const archivo = ev.target.files[0];
    if (!archivo) return;
    aviso('importando respaldo…');
    try {
      const texto = await archivo.text();
      const datos = JSON.parse(texto);
      const r = await fetch('/api/admin/estancias/importar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ respaldo: datos }),
      });
      const d = await r.json();
      if (!d.ok) { aviso(d.error || 'no se pudo importar'); return; }
      aviso('importación lista — ' + d.insertados + ' registros restaurados, ' + d.saltados + ' ya existían (nunca se pisa nada)');
    } catch (e) { aviso('el archivo no es un json de respaldo válido'); }
    ev.target.value = '';
  });
})();
