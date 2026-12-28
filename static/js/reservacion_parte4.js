    fondo.innerHTML =
      '<div class="modal-card" style="max-width:360px;">' +
      '<div class="modal-content" style="padding:22px; text-align:center;">' +
      '<h3 class="reporte-titulo" style="font-size:1.05rem;">Espacios para el ' + partes[2] + '/' + partes[1] + '</h3>' +
      '<p class="reporte-nota" style="font-size:0.95rem;">Este día ya tiene reservaciones confirmadas — <strong style="color:#b8860b;">quedan ' + libres + ' espacio' + (libres === 1 ? '' : 's') + ' libre' + (libres === 1 ? '' : 's') + '</strong> para esta fecha.</p>' +
      '<div style="display:flex; gap:8px; margin-top:16px;">' +
      '<button type="button" id="espSi" class="res-boton" style="margin:0; flex:1;">Elegir este día</button>' +
      '<button type="button" id="espNo" class="res-boton" style="margin:0; flex:1; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Volver</button>' +
      '</div></div></div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#espSi').onclick = () => { fondo.remove(); alElegir(); };
    fondo.querySelector('#espNo').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
  }

  // modal de exceso de capacidad — la persona intento meter mas gente de la que cabe (orden 2026-12-14)
  function modalExcesoCapacidad(libres) {
    const viejoM = document.getElementById('modalExcesoCap');
    if (viejoM) viejoM.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalExcesoCap';
    fondo.className = 'modal-backdrop open';
    fondo.style.zIndex = '10002';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:360px;">' +
      '<div class="modal-content" style="padding:22px; text-align:center;">' +
      '<h3 class="reporte-titulo" style="font-size:1.05rem; color:#a03c30;">Capacidad excedida</h3>' +
      '<p class="reporte-nota" style="font-size:0.95rem;">Estás excediendo la capacidad que tiene el hotel en este momento — para esas fechas solo quedan <strong>' + libres + ' espacio' + (libres === 1 ? '' : 's') + '</strong>. Bajá la cantidad de personas o elegí otras fechas.</p>' +
      '<button type="button" id="capOk" class="res-boton" style="margin:14px 0 0; width:100%;">Entendido</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#capOk').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
  }

  function avisoTema(titulo, mensaje) {
    const viejo = document.getElementById('modalConfirmTema');
    if (viejo) viejo.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalConfirmTema';
    fondo.className = 'modal-backdrop open';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:400px;">' +
      '<div class="modal-content" style="padding:22px;">' +
      '<h3 class="reporte-titulo" style="font-size:1.1rem;">' + titulo + '</h3>' +
      '<p class="reporte-nota">' + mensaje + '</p>' +
      '<button type="button" id="confOk" class="res-boton" style="margin:10px 0 0; width:100%;">Entendido</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#confOk').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
  }

  function abrirGestion(reserva) {
    const viejoModal = document.getElementById('modalReserva');
    if (viejoModal) viejoModal.remove();
    const modal = document.createElement('div');
    modal.id = 'modalReserva';
    modal.className = 'modal-backdrop open';
    modal.innerHTML =
      '<div class="modal-card" style="max-width:430px;">' +
        '<button type="button" class="modal-close" id="mgrX" aria-label="Cerrar">✕</button>' +
        '<div class="modal-content" style="padding:22px;">' +
        '<h3 class="reporte-titulo" style="font-size:1.15rem;">Esos días ya están reservados</h3>' +
        '<p class="reporte-nota">Reservación del <strong>' + reserva.entrada + '</strong> al <strong>' + reserva.salida + '</strong></p>' +
        '<div style="display:flex; flex-direction:column; gap:8px;">' +
          '<button type="button" id="mgrAgregar" class="res-boton" style="margin:0; background:#5b7553;">Agregar más noches manteniendo estas</button>' +
          '<button type="button" id="mgrCancelar" class="res-boton" style="margin:0; background:#a03c30;">Cancelar la reservación completa</button>' +
        '</div>' +
        '<p id="mgrAviso" style="font-size:0.85rem; margin:10px 0 0; min-height:1em;"></p>' +
      '</div></div>';
    document.body.appendChild(modal);
    modal.querySelector('#mgrX').onclick = () => modal.remove();
    modal.addEventListener('click', (ev) => { if (ev.target === modal) modal.remove(); });

    modal.querySelector('#mgrAgregar').onclick = () => {
      modoGestion = { tipo: 'agregar', reserva: reserva };
      entrada = null;
      salida = null;
      modal.remove();
      pintar();
      const resumen = document.getElementById('resResumen');
      if (resumen) resumen.innerHTML = 'Modo agregar — tus días del <strong>' + reserva.entrada + ' al ' + reserva.salida + '</strong> se mantienen intactos. Elegí las noches nuevas que querés sumar.';
    };

    // faltando cinco dias o menos la plataforma ya no cancela — el boton queda
    // deshabilitado con el aviso de comunicarse con la estancia (orden literal 2026-12-21)
    const btnCancelar = modal.querySelector('#mgrCancelar');
    const hoyG = new Date();
    hoyG.setHours(0, 0, 0, 0);
    const entradaG = new Date(reserva.entrada + 'T00:00:00');
    const diasFaltan = Math.round((entradaG - hoyG) / 86400000);
    if (diasFaltan <= 5) {
      btnCancelar.disabled = true;
      btnCancelar.style.opacity = '0.45';
      btnCancelar.style.cursor = 'not-allowed';
      const avisoBloqueo = modal.querySelector('#mgrAviso');
      if (avisoBloqueo) {
        avisoBloqueo.style.color = '#a03c30';
        avisoBloqueo.innerHTML = (diasFaltan > 0
          ? 'Faltan <strong>' + diasFaltan + ' día' + (diasFaltan === 1 ? '' : 's') + '</strong> para esta fecha — la plataforma ya no puede cancelarla.'
          : 'Esta reservación ya está en curso — la plataforma ya no puede cancelarla.') +
          '<br>Comunicate con la estancia, el hotel o el alojamiento para tramitar tu respectiva cancelación.';
      }
    }
    btnCancelar.onclick = async () => {
      if (btnCancelar.disabled) return;
      const horas = (new Date(reserva.entrada + 'T00:00:00') - new Date()) / 3600000;
      const gratis = horas >= 48;
      const primerAviso = gratis
        ? 'Faltan más de 48 horas para la entrada — la cancelación es completamente gratis, sin ninguna multa. ¿Cancelar la reservación?'
        : '<strong style="color:#a03c30;">Atención:</strong> faltan menos de 48 horas para la entrada — se cobra el 50% del depósito y se devuelve el otro 50%. ¿Cancelar de todas formas?';
      modal.remove();
      const primera = await confirmarTema('¿Cancelar la reservación?', primerAviso, 'Sí, cancelar');
      if (!primera) return;
      const segunda = await confirmarTema('Confirmación final', 'Esta acción libera todos los días de la reservación y no se puede deshacer. ¿Estás completamente seguro?', 'Sí, estoy seguro');
      if (!segunda) return;
      try {
        const r = await fetch('/api/v1/reservas/' + reserva.id + '/cancelar', { method: 'POST' });
        const d = await r.json();
        if (d.ok) {
          avisoTema('Reservación cancelada', d.mensaje || 'Los días quedaron libres.');
          cargarOcupados();
        } else {
          avisoTema('No se pudo cancelar', d.error || 'Intentá de nuevo en un momento.');
        }
      } catch (err) {
        avisoTema('Sin conexión', 'No pudimos hablar con el servidor — intentá de nuevo.');
      }
    };
  }

  async function ejecutarCambioFechas() {
    const modo = modoGestion;
    if (!modo) return;
    {
      // agregar — las fechas viejas se mantienen y las nuevas se reservan aparte
      try {
        const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/reservar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entrada, salida, personas: (modo.reserva && modo.reserva.personas) || personasElegidas }),
        });
        const d = await r.json();
        if (d.requiere_sesion) {
          avisoCuenta(entrada, salida);
        } else if (d.ok) {
          avisoTema('Noches agregadas', 'Las nuevas fechas quedaron reservadas y tus días anteriores se mantienen intactos.');
        } else {
          avisoTema('No se pudieron agregar', d.error || 'Esas fechas no están disponibles.');
        }
      } catch (err) {
        avisoTema('Sin conexión', 'No pudimos hablar con el servidor — intentá de nuevo.');
      }
      modoGestion = null;
      entrada = null;
      salida = null;
      cargarOcupados();
    }
  }

  async function moverReserva(reserva, nuevaEntrada, nuevaSalida, modal, aviso) {
    try {
      const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/reservas/' + reserva.id + '/mover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entrada: nuevaEntrada, salida: nuevaSalida }),
      });
      const d = await r.json();
      if (d.ok) {
        avisoTema('Fechas reemplazadas', 'Tus días anteriores quedaron libres y la reservación se movió a las nuevas fechas.');
      } else {
        avisoTema('No se pudo mover', d.error || 'Esas fechas no están disponibles.');
      }
    } catch (err) {
      avisoTema('Sin conexión', 'No pudimos hablar con el servidor — intentá de nuevo.');
    }
    modoGestion = null;
    entrada = null;
    salida = null;
    const m = document.getElementById('modalReserva');
    if (m) m.remove();
    cargarOcupados();
  }

  cargarOcupados();

  // retorno del login — completar las noches que quedaron pendientes sin repetir nada
  (async () => {
    const params = new URLSearchParams(location.search);
    if (params.get('retomar') !== 'agregar') return;
    const entradaPend = params.get('entrada');
    const salidaPend = params.get('salida');
    const personasPend = parseInt(params.get('personas') || '1', 10) || 1;
    if (!entradaPend || !salidaPend) return;
    // limpiar la url para que un refresh no repita nada
    history.replaceState(null, '', location.pathname);
    // los dias vuelven marcados tal cual — la persona revisa y confirma ella misma
    entrada = entradaPend;
    salida = salidaPend;
    personasElegidas = personasPend;
    estadoSesion = true; // si vuelve del login, ya entro
    pintar();
    const calSec = document.getElementById('reservaCalendario');
    if (calSec) calSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      if (window.narra) narra('reservacion', 'volviste del login — los días quedaron marcados, abriendo la vista previa');
      abrirVistaPrevia();
    }, 600);
        cargarOcupados();
  })();
}
