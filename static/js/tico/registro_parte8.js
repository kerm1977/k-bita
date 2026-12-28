// huespedes en administrar — separado por la regla de 350 lineas
// ============================================================================
// HUESPEDES EN ADMINISTRAR — arriba de expandir/colapsar todo: la lista de
// usuarios que reservaron con fechas, precio, referencia y las amenidades o
// servicios especiales a asignar por reserva (orden explicita 2026-12-19)
// ============================================================================
(function huespedesAdministrar() {
  const idEditar = new URLSearchParams(location.search).get('editar');
  if (!idEditar) return;

  const MESES_H = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  const fmtCorta = (iso) => {
    try {
      const f = new Date(iso + 'T12:00:00');
      return f.getDate() + ' ' + MESES_H[f.getMonth()];
    } catch (e) { return iso; }
  };

  const arrancar = () => {
    const form = document.getElementById('formRegistro');
    if (!form || document.getElementById('zonaHuespedes')) return;

    const zona = document.createElement('div');
    zona.id = 'zonaHuespedes';
    zona.style.cssText = 'margin: 4px auto 14px;';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnHuespedes';
    btn.style.cssText = 'display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:13px 18px; border-radius:14px; border:1.5px solid rgba(160,125,58,0.45); background:linear-gradient(135deg, rgba(160,125,58,0.14), rgba(122,82,48,0.14)); color:inherit; font-weight:700; font-size:0.95rem; cursor:pointer; font-family:inherit;';
    btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg><span>Huéspedes</span><span id="conteoHuespedes" style="font-size:0.78rem;opacity:0.7;font-weight:400;"></span>';
    zona.appendChild(btn);

    const panel = document.createElement('div');
    panel.id = 'panelHuespedes';
    panel.style.cssText = 'display:none; margin-top:10px; border:1px solid rgba(160,125,58,0.3); border-radius:16px; padding:14px; background:rgba(160,125,58,0.05); max-height:none;';
    zona.appendChild(panel);

    // arriba de expandir/colapsar todo — orden explicita: ahi aparece la seccion
    const barraColapso = document.getElementById('barraColapsoTodo');
    if (barraColapso) form.parentElement.insertBefore(zona, barraColapso);
    else form.parentElement.insertBefore(zona, form);

    let cargado = false;
    btn.addEventListener('click', async () => {
      const abierto = panel.style.display !== 'none';
      if (abierto) { panel.style.display = 'none'; return; }
      panel.style.display = 'block';
      if (cargado) return;
      cargado = await cargarHuespedes(panel);
    });
  };

  const pintarHuespedes = (panel, lista, horario) => {
    if (!lista.length) {
      panel.innerHTML = '<p style="text-align:center;font-size:0.86rem;opacity:0.75;margin:10px 0;">Todavía no hay reservas en esta estancia — cuando alguien reserve, aparece aquí con toda su información.</p>';
      return;
    }
    const horaEntrada = (horario && horario.checkin) || '15:00';
    const horaSalida = (horario && horario.checkout) || '12:00';
    const hoyIso = new Date().toISOString().slice(0, 10);
    // orden numerico/alfabetico por el codigo de habitacion asignada — sin asignar van al final (orden 2026-12-19)
    const claveHab = (h) => ((h.asignacion && h.asignacion.codigo) || '~~~~').toUpperCase();
    const ordenadas = lista.slice().sort((a, b) => {
      const ca = claveHab(a), cb = claveHab(b);
      return ca.localeCompare(cb, 'es', { numeric: true });
    });
    panel.innerHTML = '';
    ordenadas.forEach((h) => {
      const cancelada = h.estado === 'cancelada';
      const enRango = !cancelada && h.estado === 'confirmada' && h.entrada <= hoyIso && h.salida >= hoyIso;
      const codigoHab = (h.asignacion && h.asignacion.codigo) || 'sin asignar';
      const card = document.createElement('div');
      card.style.cssText = 'background:var(--bg-surface,#fff); border:1px solid rgba(160,125,58,0.25); border-radius:14px; padding:12px 14px; margin-bottom:10px;' + (cancelada ? 'opacity:0.55;' : '');
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">' +
        '<div style="display:flex;align-items:center;gap:9px;">' +
        '<span style="font-size:0.72rem;font-weight:800;padding:3px 10px;border-radius:8px;background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;letter-spacing:0.5px;">' + codigoHab + '</span>' +
        '<strong style="font-size:0.95rem;">' + (h.huesped_nombre || h.huesped) + '</strong>' +
        '</div>' +
        '<div style="display:flex;align-items:center;gap:6px;">' +
        (enRango ? '<span style="display:inline-flex;align-items:center;gap:5px;font-size:0.72rem;padding:2px 10px;border-radius:999px;background:#2e7d32;color:#fff;font-weight:700;box-shadow:0 0 8px rgba(46,125,50,0.45);"><span style="width:7px;height:7px;border-radius:50%;background:#b9f6ca;display:inline-block;"></span>activo</span>' : '') +
        '<span style="font-size:0.72rem;padding:2px 9px;border-radius:999px;background:' + (cancelada ? 'rgba(160,60,48,0.15);color:#a03c30' : 'rgba(74,122,61,0.15);color:#4a7a3d') + ';font-weight:700;">' + h.estado + '</span>' +
        '</div></div>' +
        '<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:0.84rem;">' +
        '<span>entra <strong>' + fmtCorta(h.entrada) + ' · ' + horaEntrada + '</strong></span>' +
        '<span>sale <strong>' + fmtCorta(h.salida) + ' · ' + horaSalida + '</strong></span>' +
        '<span style="color:#7a5230;font-weight:700;">₡' + (h.precio_total || 0).toLocaleString('es-CR') + '</span>' +
        '</div>' +
        '<button type="button" class="btnDetalleHuesped" data-ref="' + (h.referencia || '') + '" style="width:100%;margin-top:9px;padding:9px;border-radius:11px;border:1.5px solid rgba(160,125,58,0.5);background:rgba(160,125,58,0.08);color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.84rem;">Ingresar y ver más detalles</button>';
      panel.appendChild(card);
    });

    // el boton abre el mismo modal editable del escaner QR — modulo compartido (orden 2026-12-19)
    panel.querySelectorAll('.btnDetalleHuesped').forEach((btnD) => {
      btnD.addEventListener('click', () => {
        const ref = btnD.dataset.ref;
        if (!ref) {
          btnD.textContent = 'esta reserva no tiene boleto — es de antes del sistema QR';
          setTimeout(() => { btnD.textContent = 'Ingresar y ver más detalles'; }, 2600);
          return;
        }
        btnD.textContent = 'cargando…';
        const restaurar = () => { btnD.textContent = 'Ingresar y ver más detalles'; };
        if (window._consultarReferenciaQr) {
          const avisoFalso = { textContent: '', style: {} };
          window._consultarReferenciaQr(ref, avisoFalso);
          setTimeout(restaurar, 900);
        } else restaurar();
      });
    });
  };

  // la carga trae tambien el horario del sitio para las horas de entrada y salida
  const cargarHuespedes = async (panel) => {
    panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;opacity:0.7;margin:8px 0;">cargando huéspedes…</p>';
    try {
      const [rH, rE] = await Promise.all([
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar) + '/huespedes'),
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar)),
      ]);
      const d = await rH.json();
      if (!d.ok) {
        panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;margin:8px 0;">' + (d.error || 'no se pudo cargar') + '</p>';
        return false;
      }
      let horario = {};
      try {
        const dE = await rE.json();
        horario = (dE.estancia && dE.estancia.horario) || dE.horario || {};
        if (typeof horario === 'string') horario = JSON.parse(horario);
      } catch (e) { horario = {}; }
      pintarHuespedes(panel, d.huespedes || [], horario);
      const conteo = document.getElementById('conteoHuespedes');
      const activas = (d.huespedes || []).filter((h) => h.estado === 'confirmada').length;
      if (conteo) conteo.textContent = activas ? '— ' + activas + ' reserva' + (activas > 1 ? 's' : '') + ' activa' + (activas > 1 ? 's' : '') : '';
      return true;
    } catch (e) {
      panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;margin:8px 0;">error de conexión</p>';
      return false;
    }
  };

  // ==========================================================================
  // MODAL DE AVISO DE CHECKOUT — dos horas antes de la hora de salida el dia
  // que termina la reserva, avisa que el cliente esta pronto a entregar la
  // habitacion. la hora sale del checkout configurado al crear el sitio
  // (orden explicita 2026-12-19)
  // ==========================================================================
  const vigilarCheckout = async () => {
    try {
      const [rH, rE] = await Promise.all([
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar) + '/huespedes'),
        fetch('/api/v1/estancias/' + encodeURIComponent(idEditar)),
      ]);
      const dH = await rH.json();
      if (!dH.ok) return;
      let horaCheckout = '12:00';
      try {
        const dE = await rE.json();
        let horario = (dE.estancia && dE.estancia.horario) || (dE.horario) || {};
        if (typeof horario === 'string') { try { horario = JSON.parse(horario); } catch (e) { horario = {}; } }
        if (horario && horario.checkout) horaCheckout = horario.checkout;
      } catch (e) { /* sin horario — la hora por defecto es mediodia */ }
      const partes = horaCheckout.split(':');
      const hC = parseInt(partes[0] || '12', 10);
      const mC = parseInt(partes[1] || '0', 10);

      const revisar = () => {
        const ahora = new Date();
        const hoyIso = ahora.getFullYear() + '-' + String(ahora.getMonth() + 1).padStart(2, '0') + '-' + String(ahora.getDate()).padStart(2, '0');
        (dH.huespedes || []).forEach((h) => {
          if (h.estado !== 'confirmada' || !h.salida) return;
          // las horas de aviso: las que configuro el anfitrion en el check-in, o dos por defecto
          const asign = h.asignacion || {};
          const horasAviso = (asign.recordame === false) ? 0 : (asign.recordatorio_horas || 2);
          if (!horasAviso) return;
          // momento exacto del checkout: el dia de salida a la hora configurada en el sitio
          const limite = new Date(h.salida + 'T' + String(hC).padStart(2, '0') + ':' + String(mC).padStart(2, '0') + ':00');
          if (isNaN(limite.getTime())) return;
          const avisoDesde = new Date(limite.getTime() - horasAviso * 60 * 60 * 1000);
          if (ahora < avisoDesde || ahora >= limite) return;
          const llaveVisto = 'avisoCheckout_' + h.id + '_' + hoyIso;
          if (sessionStorage.getItem(llaveVisto)) return;
          sessionStorage.setItem(llaveVisto, '1');
          mostrarAvisoCheckout(h, horaCheckout);
        });
      };

      const mostrarAvisoCheckout = (h, hora) => {
        if (document.getElementById('modalAvisoCheckout')) document.getElementById('modalAvisoCheckout').remove();
        const fondo = document.createElement('div');
        fondo.id = 'modalAvisoCheckout';
        fondo.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.55);z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;';
        const caja = document.createElement('div');
        caja.style.cssText = 'background:var(--bg-surface,#fff);border-radius:18px;padding:22px 20px;max-width:360px;width:100%;text-align:center;box-shadow:0 18px 50px rgba(0,0,0,0.35);border:1.5px solid rgba(160,125,58,0.4);';
        caja.innerHTML =
          '<div style="font-size:2rem;margin-bottom:6px;">&#9200;</div>' +
          '<strong style="font-size:1.05rem;display:block;margin-bottom:8px;">Entrega de habitación próxima</strong>' +
          '<p style="font-size:0.88rem;margin:0 0 6px;opacity:0.85;">El cliente <strong>' + (h.huesped_nombre || h.huesped) + '</strong> está pronto a entregar la habitación — su checkout es hoy a las <strong>' + hora + '</strong>.</p>' +
          '<p style="font-size:0.78rem;opacity:0.65;margin:0 0 14px;">boleto ' + (h.referencia || '') + '</p>' +
          '<button type="button" id="btnCerrarAvisoCheckout" style="border:none;background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;font-weight:700;border-radius:999px;padding:10px 26px;cursor:pointer;font-family:inherit;font-size:0.9rem;">Entendido</button>';
        fondo.appendChild(caja);
        document.body.appendChild(fondo);
        caja.querySelector('#btnCerrarAvisoCheckout').addEventListener('click', () => fondo.remove());
        fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
        if (window.narra) narra('interfaz', 'aviso de checkout — ' + (h.huesped_nombre || h.huesped) + ' entrega la habitación hoy');
      };

      revisar();
      setInterval(revisar, 60000);
    } catch (e) { /* sin conexion — se reintenta en el proximo minuto */ }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
  vigilarCheckout();
})();
