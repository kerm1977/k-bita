
  const reservasHtml = d.reservas.length
    ? d.reservas.map((r) =>
        '<div class="estad-reserva"><span><strong>' + esc(r.huesped) + '</strong> — del ' + esc(r.entrada) + ' al ' + esc(r.salida) + '</span>' +
        '<button type="button" class="estad-cancelar" data-reserva="' + r.id + '">cancelar</button></div>'
      ).join('')
    : '<p class="estad-vacio">Sin reservaciones activas por ahora.</p>';

  const hoy = new Date().toISOString().slice(0, 10);
  const anunciosHtml = d.anuncios.length
    ? d.anuncios.map((a) =>
        '<div class="estad-anuncio' + (a.fecha < hoy ? ' estad-anuncio-viejo' : '') + '"><span><strong>' + esc(a.fecha) + '</strong> · ' + esc(a.tipo) + ' — ' + esc(a.texto) + '</span>' +
        '<button type="button" class="estad-cancelar" data-anuncio="' + a.id + '">eliminar</button></div>'
      ).join('')
    : '<p class="estad-vacio">Sin anuncios programados — usá la sección de anuncios en esta misma página para publicar.</p>';

  const fondo = document.createElement('div');
  fondo.id = 'modalEstadisticas';
  fondo.className = 'modal-backdrop open';
  fondo.innerHTML =
    '<div class="modal-card modal-estadisticas-carta">' +
    '<button type="button" class="modal-close" id="cerrarEstadisticas" aria-label="Cerrar">✕</button>' +
    '<div class="modal-content" style="padding:24px;">' +
    '<h2 class="reporte-titulo">Estadísticas de ' + esc(p.nombre || 'tu comercio') + '</h2>' +
    '<p class="reporte-nota">Solo vos podés ver estos números — son el pulso real de tu comercio en la plataforma.</p>' +
    '<div class="estad-grid">' + tarjetas + '</div>' +
    '<span class="reporte-subtitulo">Reservaciones activas</span>' + reservasHtml +
    '<span class="reporte-subtitulo">Anuncios y noticias programados</span>' + anunciosHtml +
    '</div></div>';
  document.body.appendChild(fondo);

  document.getElementById('cerrarEstadisticas').addEventListener('click', () => fondo.remove());
  fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });

  fondo.querySelectorAll('[data-reserva]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('¿Cancelar esta reservación? Los días quedan libres de inmediato.')) return;
      const r = await fetch('/api/v1/reservas/' + btn.dataset.reserva + '/cancelar', { method: 'POST' });
      const resp = await r.json();
      if (resp.ok) {
        if (window.Bitacora) Bitacora.registrar('evento', 'estadisticas', 'reserva cancelada por el dueño: ' + btn.dataset.reserva);
        abrirEstadisticas(p);
      } else {
        alert(resp.error || resp.mensaje || 'No se pudo cancelar.');
      }
    });
  });

  fondo.querySelectorAll('[data-anuncio]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('¿Eliminar este anuncio?')) return;
      const r = await fetch('/api/v1/estancias/' + p.id + '/anuncios/' + btn.dataset.anuncio, { method: 'DELETE' });
      const resp = await r.json();
      if (resp.ok) abrirEstadisticas(p);
      else alert(resp.error || 'No se pudo eliminar.');
    });
  });
}

// instrumentacion de toques — llamada, compartir y rutas cuentan para las estadisticas
document.addEventListener('click', (ev) => {
  const p = window._estanciaActual;
  if (!p) return;
  const telLink = ev.target.closest('a[href^="tel:"]');
  if (telLink) contarEvento(p.id, 'llamada');
  const compartir = ev.target.closest('.btn-whatsapp, .btn-share, [data-compartir]');
  if (compartir) contarEvento(p.id, 'compartir');
  const correoShare = ev.target.closest('a[href^="mailto:"]');
  if (correoShare) contarEvento(p.id, 'compartir_correo');
  const ruta = ev.target.closest('.est-btn-ruta');
  if (ruta) contarEvento(p.id, 'mapa');
});


// la barra magic se retiro — chocaba con la barra del navegador del telefono (dic-12)

// la consola de diagnostico duerme en las paginas de comercio — solo diez toques
// sobre la frase de la tribu la despiertan; otros diez la vuelven a dormir.
// al recargar la pagina siempre arranca dormida — nada se guarda entre cargas.
(function consolaSecreta() {
  let despierta = false;

  function dormirConsola() {
    const boton = document.getElementById('bitacoraBoton');
    const panel = document.getElementById('bitacoraPanel');
    if (boton) boton.style.display = 'none';
    if (panel) panel.classList.remove('abierto');
    try { sessionStorage.setItem('bitacoraAbierta', '0'); } catch (eS) {}
  }

  function despertarConsola() {
    const boton = document.getElementById('bitacoraBoton');
    const panel = document.getElementById('bitacoraPanel');
    if (boton) boton.style.display = '';
    if (despierta && panel) {
      panel.classList.add('abierto');
      try { sessionStorage.setItem('bitacoraAbierta', '1'); } catch (eS) {}
    }
  }

  // la bitacora puede cargar despues — vigilamos hasta que exista y la dormimos de entrada
  let vigilados = 0;
  (function vigilar() {
    const boton = document.getElementById('bitacoraBoton');
    if (boton) {
      if (!despierta) dormirConsola();
    } else if (vigilados < 24) {
      vigilados++;
      setTimeout(vigilar, 500);
    }
  })();

  let toques = 0;
  let reloj = null;
  document.addEventListener('click', (ev) => {
    const frase = ev.target.closest && ev.target.closest('#estFooterTribu');
    if (!frase) return;
    toques++;
    clearTimeout(reloj);
    reloj = setTimeout(() => { toques = 0; }, 3000);
    if (toques >= 10) {
      toques = 0;
      despierta = !despierta;
      if (despierta) {
        despertarConsola();
        if (window.narra) narra('consola', 'consola de diagnostico despierta — diez toques la vuelven a dormir');
      } else {
        dormirConsola();
        if (window.narra) narra('consola', 'consola de diagnostico dormida');
      }
    }
  });
})();
