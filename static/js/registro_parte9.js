// exportar e importar la lista de huespedes — separado por la regla de 350 lineas
// ============================================================================
// RESPALDO DE HUESPEDES — JSON exportable e importable con personas, fechas,
// horas y habitaciones; TXT con cada registro separado por una linea HR; y
// compartir por whatsapp o correo (orden explicita 2026-12-19)
// ============================================================================
(function respaldoHuespedes() {
  const idEditar = new URLSearchParams(location.search).get('editar');
  if (!idEditar) return;

  const SEP = '------------------------------------------------------------';

  const arrancar = () => {
    const zona = document.getElementById('zonaHuespedes');
    if (!zona || document.getElementById('barraRespaldoHuespedes')) return;
    const barra = document.createElement('div');
    barra.id = 'barraRespaldoHuespedes';
    barra.style.cssText = 'display:none; gap:7px; flex-wrap:wrap; margin-top:10px; justify-content:center;';
    barra.innerHTML =
      '<button type="button" data-acc="json" style="flex:1;min-width:105px;padding:8px 6px;border-radius:10px;border:1.5px solid rgba(160,125,58,0.45);background:transparent;color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.76rem;">Exportar JSON</button>' +
      '<button type="button" data-acc="txt" style="flex:1;min-width:105px;padding:8px 6px;border-radius:10px;border:1.5px solid rgba(160,125,58,0.45);background:transparent;color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.76rem;">Exportar TXT</button>' +
      '<button type="button" data-acc="importar" style="flex:1;min-width:105px;padding:8px 6px;border-radius:10px;border:1.5px solid rgba(160,125,58,0.45);background:transparent;color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.76rem;">Importar</button>' +
      '<button type="button" data-acc="compartir" style="flex:1;min-width:105px;padding:8px 6px;border-radius:10px;border:1.5px solid rgba(37,211,102,0.5);background:rgba(37,211,102,0.08);color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.76rem;">Compartir</button>' +
      '<input type="file" id="archivoImportarHuespedes" accept=".json,.txt" style="display:none;">';
    // la barra vive dentro del panel de huespedes, arriba de la lista
    const panel = zona.querySelector('#panelHuespedes');
    if (!panel) return;
    panel.parentElement.insertBefore(barra, panel.nextSibling);
    // la barra sigue la visibilidad del panel
    const vigilar = new MutationObserver(() => {
      barra.style.display = panel.style.display !== 'none' ? 'flex' : 'none';
    });
    vigilar.observe(panel, { attributes: true, attributeFilter: ['style'] });

    const traerDatos = async () => {
      const [rH, rE] = await Promise.all([
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar) + '/huespedes'),
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar)),
      ]);
      const d = await rH.json();
      if (!d.ok) throw new Error(d.error || 'no se pudo cargar');
      let horario = {};
      let nombreEst = '';
      try {
        const dE = await rE.json();
        const est = dE.estancia || dE;
        nombreEst = est.nombre || '';
        horario = est.horario || {};
        if (typeof horario === 'string') horario = JSON.parse(horario);
      } catch (e) { /* sin horario */ }
      return { lista: d.huespedes || [], horario: horario, estancia: nombreEst };
    };

    const aRegistro = (h, horario) => ({
      nombre: h.huesped_nombre || h.huesped,
      correo: h.huesped,
      telefono: h.huesped_telefono || '',
      habitacion: (h.asignacion && h.asignacion.codigo) || '',
      nota_habitacion: (h.asignacion && h.asignacion.nota) || '',
      entrada: h.entrada,
      salida: h.salida,
      hora_entrada: (horario && horario.checkin) || '15:00',
      hora_salida: (horario && horario.checkout) || '12:00',
      personas: h.personas,
      noches: h.noches,
      precio_total: h.precio_total,
      estado: h.estado,
      referencia: h.referencia || '',
      notas: h.notas || '',
      recordame: !!(h.asignacion && h.asignacion.recordame),
      recordatorio_horas: (h.asignacion && h.asignacion.recordatorio_horas) || 2,
    });

    const descargar = (nombre, texto, tipo) => {
      const blob = new Blob([texto], { type: tipo });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nombre;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    };

    const hacerTxt = (registros, estancia) => {
      // cada registro separado por una linea HR — legible y re-importable (orden 2026-12-19)
      const bloques = registros.map((r) =>
        Object.keys(r).map((k) => k + ': ' + (r[k] === null || r[k] === undefined ? '' : r[k])).join('\n')
      );
      return 'HUESPEDES — ' + (estancia || 'estancia') + ' — respaldo Kábita\n' + SEP + '\n' + bloques.join('\n' + SEP + '\n') + '\n' + SEP + '\n';
    };

    barra.addEventListener('click', async (ev) => {
      const boton = ev.target.closest('button[data-acc]');
      if (!boton) return;
      const acc = boton.dataset.acc;
      if (acc === 'importar') {
        document.getElementById('archivoImportarHuespedes').click();
        return;
      }
      const textoViejo = boton.textContent;
      boton.textContent = 'preparando…';
      try {
        const datos = await traerDatos();
        const registros = datos.lista.map((h) => aRegistro(h, datos.horario));
        if (acc === 'json') {
          descargar('huespedes-' + idEditar + '.json', JSON.stringify({ estancia: datos.estancia, id_estancia: idEditar, registros: registros }, null, 2), 'application/json');
        } else if (acc === 'txt') {
          descargar('huespedes-' + idEditar + '.txt', hacerTxt(registros, datos.estancia), 'text/plain');
        } else if (acc === 'compartir') {
          abrirCompartir(registros, datos);
        }
      } catch (e) {
        boton.textContent = 'error — intentá de nuevo';
        setTimeout(() => { boton.textContent = textoViejo; }, 2200);
        return;
      }
      boton.textContent = textoViejo;
    });

    // compartir por whatsapp o correo — el resumen de la lista (orden 2026-12-19)
    const abrirCompartir = (registros, datos) => {
      const viejoC = document.getElementById('modalCompartirHuespedes');
      if (viejoC) viejoC.remove();
      const activos = registros.filter((r) => r.estado === 'confirmada');
      const lineas = ['Huéspedes — ' + (datos.estancia || 'estancia'), ''];
      activos.forEach((r) => {
        lineas.push('• ' + r.nombre + ' — hab. ' + (r.habitacion || 'sin asignar') + ' — ' + r.entrada + ' a ' + r.salida);
      });
      if (!activos.length) lineas.push('sin reservas activas por ahora');
      const texto = lineas.join('\n');
      const fondo = document.createElement('div');
      fondo.id = 'modalCompartirHuespedes';
      fondo.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;';
      fondo.innerHTML =
        '<div style="background:var(--bg-surface,#fff);border-radius:18px;padding:20px;max-width:340px;width:100%;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,0.35);">' +
        '<strong style="font-size:1rem;display:block;margin-bottom:12px;">Compartir la lista de huéspedes</strong>' +
        '<button type="button" data-via="wa" style="width:100%;padding:11px;margin-bottom:8px;border-radius:12px;border:none;background:#25d366;color:#fff;font-weight:700;cursor:pointer;font-family:inherit;">Por WhatsApp</button>' +
        '<button type="button" data-via="correo" style="width:100%;padding:11px;margin-bottom:8px;border-radius:12px;border:1.5px solid rgba(160,125,58,0.5);background:transparent;color:inherit;font-weight:700;cursor:pointer;font-family:inherit;">Por correo electrónico</button>' +
        '<button type="button" data-via="cerrar" style="width:100%;padding:8px;border:none;background:transparent;cursor:pointer;opacity:0.7;font-family:inherit;font-size:0.85rem;">Cancelar</button>' +
        '</div>';
      document.body.appendChild(fondo);
      fondo.addEventListener('click', (ev) => {
        const b = ev.target.closest('button[data-via]');
        if (ev.target === fondo || (b && b.dataset.via === 'cerrar')) { fondo.remove(); return; }
        if (!b) return;
        if (b.dataset.via === 'wa') window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank');
        else if (b.dataset.via === 'correo') location.href = 'mailto:?subject=' + encodeURIComponent('Huéspedes — ' + (datos.estancia || '')) + '&body=' + encodeURIComponent(texto);
        fondo.remove();
      });
    };

    // importar JSON o TXT — el TXT se reconstruye por bloques separados con la linea HR
    document.getElementById('archivoImportarHuespedes').addEventListener('change', async (ev) => {
      const archivo = ev.target.files[0];
      if (!archivo) return;
      const texto = await archivo.text();
      let registros = [];
      try {
        if (archivo.name.endsWith('.json') || texto.trim().startsWith('{')) {
          const datos = JSON.parse(texto);
          registros = datos.registros || [];
        } else {
          registros = texto.split(SEP).map((bloque) => {
            const reg = {};
            bloque.split('\n').forEach((linea) => {
              const m = linea.match(/^([a-z_]+):\s?(.*)$/);
              if (m) reg[m[1]] = m[2];
            });
            return reg;
          }).filter((r) => r.referencia);
        }
      } catch (e) {
        alert('ese archivo no se pudo leer — usá el JSON o TXT exportado desde aquí');
        ev.target.value = '';
        return;
      }
      if (!registros.length) {
        alert('el archivo no trae registros con referencia');
        ev.target.value = '';
        return;
      }
      try {
        const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEditar) + '/huespedes/importar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ registros: registros }),
        });
        const d = await r.json();
        if (d.ok) {
          alert('listo — ' + d.actualizadas + ' registro' + (d.actualizadas === 1 ? '' : 's') + ' actualizado' + (d.actualizadas === 1 ? '' : 's') + (d.sin_encontrar ? ', ' + d.sin_encontrar + ' sin boleto conocido' : ''));
          const panel = document.getElementById('panelHuespedes');
          if (panel && panel.style.display !== 'none') location.reload();
        } else alert(d.error || 'no se pudo importar');
      } catch (e) {
        alert('error de conexión al importar');
      }
      ev.target.value = '';
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
  // la zona de huespedes se inserta desde otro modulo — vigilar hasta que exista
  new MutationObserver(arrancar).observe(document.body, { childList: true, subtree: true });
})();
