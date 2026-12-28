// panel de check-in compartido — lo usan el escaner QR de la estancia y el
// boton "ingresar y ver mas detalles" de huespedes en administrar (orden 2026-12-19)
(function checkinCompartido() {
  const MESES_Q = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

  const fmtFecha = (iso) => {
    try {
      const f = new Date(iso + 'T12:00:00');
      return f.getDate() + ' de ' + MESES_Q[f.getMonth()] + ' ' + f.getFullYear();
    } catch (e) { return iso; }
  };

  const cerrarEscaner = () => {
    const viejoS = document.getElementById('modalEscanerQr');
    if (viejoS) {
      const video = viejoS.querySelector('video');
      if (video && video.srcObject) video.srcObject.getTracks().forEach((t) => t.stop());
      viejoS.remove();
    }
  };

  // las amenidades de accesibilidad se reconocen por sus palabras clave — las demas
  // son amenidades generales; el anfitrion marca las que tiene la habitacion asignada
  const esAccesibilidad = (txt) => /acceso|7600|silla|rampa|sordera|ciego|visual|auditiv|movilidad|baño adaptado|sennal|braille/i.test(txt);


  const panelCheckin = (datos) => {
    cerrarEscaner();
    const viejoP = document.getElementById('panelCheckinQr');
    if (viejoP) viejoP.remove();
    const r = datos.reserva;
    const asignPrevia = datos.asignacion || null;
    const amen = datos.amenidades_estancia || [];
    const listaAcces = amen.filter(esAccesibilidad);
    const listaAmen = amen.filter((a) => !esAccesibilidad(a));

    const chips = (lista, nombre, preseleccion) => lista.map((a) => {
      const marcada = preseleccion && preseleccion.indexOf(a) >= 0;
      return '<label style="display:inline-flex;align-items:center;gap:5px;padding:6px 11px;border-radius:999px;border:1.5px solid rgba(160,125,58,0.35);font-size:0.78rem;cursor:pointer;margin:0 6px 6px 0;background:rgba(160,125,58,0.06);">' +
        '<input type="checkbox" class="chipAsign" data-grupo="' + nombre + '" value="' + a.replace(/"/g, '&quot;') + '"' + (marcada ? ' checked' : '') + ' style="margin:0;">' + a + '</label>';
    }).join('');

    const fondo = document.createElement('div');
    fondo.id = 'panelCheckinQr';
    fondo.className = 'modal-backdrop open';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:460px;">' +
      '<div style="background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;padding:16px 20px;border-radius:20px 20px 0 0;">' +
      '<h3 style="margin:0;font-size:1.05rem;">Check-in — ' + (r.estancia || '') + '</h3>' +
      '<div style="font-size:0.8rem;opacity:0.9;margin-top:2px;">referencia ' + r.referencia + '</div>' +
      '</div>' +
      '<div class="modal-content" style="padding:18px 20px;">' +
      '<div style="margin-bottom:12px;">' +
      '<div style="font-size:0.75rem;letter-spacing:1px;text-transform:uppercase;opacity:0.6;margin-bottom:2px;">Huésped</div>' +
      '<div style="font-size:1.1rem;font-weight:700;">' + (r.huesped_nombre || r.huesped) + '</div>' +
      (r.huesped_nombre ? '<div style="font-size:0.82rem;opacity:0.75;">' + r.huesped + (r.huesped_telefono ? ' — ' + r.huesped_telefono : '') + '</div>' : '') +
      '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:14px;">' +
      '<div style="background:rgba(160,125,58,0.07);border-radius:12px;padding:10px 12px;"><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;opacity:0.6;">Entrada</div><strong>' + fmtFecha(r.entrada) + '</strong></div>' +
      '<div style="background:rgba(160,125,58,0.07);border-radius:12px;padding:10px 12px;"><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;opacity:0.6;">Salida</div><strong>' + fmtFecha(r.salida) + '</strong></div>' +
      '<div style="background:rgba(160,125,58,0.07);border-radius:12px;padding:10px 12px;"><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;opacity:0.6;">Noches / personas</div><strong>' + r.noches + ' / ' + r.personas + '</strong></div>' +
      '<div style="background:rgba(160,125,58,0.07);border-radius:12px;padding:10px 12px;"><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;opacity:0.6;">Canceló</div><strong style="color:#7a5230;">₡' + (r.precio_total || 0).toLocaleString('es-CR') + '</strong></div>' +
      '</div>' +
      // fecha y hora de entrega de la habitacion — la hora del checkout configurada en el sitio (orden 2026-12-19)
      '<div style="background:rgba(122,82,48,0.12);border:1px solid rgba(122,82,48,0.3);border-radius:12px;padding:10px 12px;margin-bottom:12px;display:flex;align-items:center;gap:10px;">' +
      '<span style="font-size:1.3rem;">&#9200;</span>' +
      '<div><div style="font-size:0.7rem;text-transform:uppercase;letter-spacing:1px;opacity:0.6;">Entrega de la habitación</div>' +
      '<strong>' + fmtFecha(r.salida) + ' a las ' + (datos.checkout_hora || '12:00') + '</strong></div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">' +
      '<label style="display:flex;align-items:center;gap:7px;font-size:0.83rem;cursor:pointer;">' +
      '<input type="checkbox" id="asigRecordame"' + (asignPrevia && asignPrevia.recordame ? ' checked' : '') + '> recordarme la entrega</label>' +
      '<select id="asigHorasRecord" style="padding:6px 9px;border-radius:9px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.06);color:inherit;font-family:inherit;font-size:0.82rem;display:' + (asignPrevia && asignPrevia.recordame ? 'block' : 'none') + ';">' +
      [1, 2, 3, 4, 6, 12].map((n) => '<option value="' + n + '"' + (asignPrevia && (asignPrevia.recordatorio_horas || 2) === n ? ' selected' : '') + '>' + n + ' hora' + (n > 1 ? 's' : '') + ' antes</option>').join('') +
      '<option value="24"' + (asignPrevia && asignPrevia.recordatorio_horas === 24 ? ' selected' : '') + '>un día antes</option>' +
      '</select>' +
      '</div>' +
      '<div style="border-top:1.5px solid rgba(160,125,58,0.3);padding-top:12px;">' +
      '<div style="font-size:0.75rem;letter-spacing:1px;text-transform:uppercase;opacity:0.6;margin-bottom:8px;">Asignación de habitación</div>' +
      '<div style="display:flex;gap:8px;align-items:flex-start;margin-bottom:8px;">' +
      '<div style="flex:0 0 110px;">' +
      '<label for="asigCodigo" style="font-size:0.75rem;font-weight:600;">Habitación *</label>' +
      '<input type="text" id="asigCodigo" maxlength="5" placeholder="H1" value="' + (asignPrevia ? asignPrevia.codigo : '') + '" style="width:100%;margin-top:3px;padding:9px 10px;border-radius:10px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.06);color:inherit;text-transform:uppercase;font-weight:700;text-align:center;box-sizing:border-box;">' +
      '</div>' +
      '<div style="flex:1;">' +
      '<label for="asigNota" style="font-size:0.75rem;font-weight:600;">Nota de la habitación</label>' +
      '<input type="text" id="asigNota" maxlength="300" placeholder="ej: vista al volcán, primer piso" value="' + (asignPrevia ? (asignPrevia.nota || '').replace(/"/g, '&quot;') : '') + '" style="width:100%;margin-top:3px;padding:9px 10px;border-radius:10px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.06);color:inherit;box-sizing:border-box;">' +
      '</div>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">' +
      '<label style="display:flex;align-items:center;gap:7px;font-size:0.83rem;cursor:pointer;">' +
      '<input type="checkbox" id="asigTieneTel"' + (asignPrevia && asignPrevia.tiene_telefono ? ' checked' : '') + '> la habitación cuenta con teléfono</label>' +
      '<input type="text" id="asigExtTel" maxlength="20" placeholder="número o extensión" value="' + (asignPrevia ? (asignPrevia.telefono_extension || '').replace(/"/g, '&quot;') : '') + '" style="flex:1;min-width:130px;padding:7px 10px;border-radius:9px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.06);color:inherit;display:' + (asignPrevia && asignPrevia.tiene_telefono ? 'block' : 'none') + ';">' +
      '</div>' +
      (listaAmen.length ? '<div style="font-size:0.75rem;font-weight:600;margin:6px 0 5px;">Amenidades de la habitación</div><div style="display:flex;flex-wrap:wrap;">' + chips(listaAmen, 'amenidades', asignPrevia && asignPrevia.amenidades) + '</div>' : '') +
      (listaAcces.length ? '<div style="font-size:0.75rem;font-weight:600;margin:6px 0 5px;">Accesibilidad</div><div style="display:flex;flex-wrap:wrap;">' + chips(listaAcces, 'accesibilidad', asignPrevia && asignPrevia.accesibilidad) + '</div>' : '') +
      (!amen.length ? '<p style="font-size:0.8rem;opacity:0.65;margin:4px 0;">La estancia no tiene amenidades registradas para ofrecer.</p>' : '') +
      '</div>' +
      '<p id="avisoAsign" class="nota-campo" style="min-height:1.1em;margin:8px 0 0;"></p>' +
      '<button type="button" id="btnReenviarBoleto" style="width:100%;margin:10px 0 0;padding:11px;border-radius:12px;border:1.5px solid rgba(160,125,58,0.55);background:rgba(160,125,58,0.1);color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.88rem;">Reimprimir y reenviar el boleto</button>' +
      '<button type="button" id="btnPersonalizarCheckout" style="width:100%;margin:10px 0 0;padding:9px;border-radius:12px;border:1.5px dashed rgba(160,125,58,0.5);background:transparent;color:inherit;font-weight:600;cursor:pointer;font-family:inherit;font-size:0.82rem;">Personalizar mensaje de checkout</button>' +
      '<button type="button" id="btnAvisoSalida" style="width:100%;margin:10px 0 0;padding:11px;border-radius:12px;border:1.5px solid rgba(37,211,102,0.55);background:rgba(37,211,102,0.12);color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.88rem;">Avisar al huésped que está por salir — WhatsApp</button>' +
      '<button type="button" id="btnCerrarCheckin" class="res-boton" style="width:100%;margin:10px 0 0;">Listo — guardar y enviar al huésped</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });

    const chkTel = fondo.querySelector('#asigTieneTel');
    const extTel = fondo.querySelector('#asigExtTel');
    chkTel.addEventListener('change', () => { extTel.style.display = chkTel.checked ? 'block' : 'none'; });

    const chkRec = fondo.querySelector('#asigRecordame');
    const selHoras = fondo.querySelector('#asigHorasRecord');
    chkRec.addEventListener('change', () => { selHoras.style.display = chkRec.checked ? 'block' : 'none'; });

    // plantilla por defecto del checkout — el formato es sagrado del blindaje;
    // el anfitrion puede escribir el suyo y ese exacto es el que viaja (orden 2026-12-19)
    const plantillaDefecto = () => [
      '*' + ('AVISO DE SALIDA — ' + (r.estancia || '')).toUpperCase() + '*',
      '*CHECK-OUT*',
      '',
      'Hola {nombre}, te recordamos que la entrega de esta habitación es hoy {fecha} a las {hora}.',
      '',
      'Recomendaciones antes de salir:',
      '> revisá bien la estancia para no dejar objetos personales',
      '> si se te entregó un control o dispositivos electrónicos de la cabina, podés entregarlos en la recepción',
      '',
      '_Muchas gracias por tu estadía — te esperamos pronto._',
    ].join('\n');

    const aplicarVariables = (texto) => texto
      .replace(/\{nombre\}/g, r.huesped_nombre || 'amigo')
      .replace(/\{fecha\}/g, fmtFecha(r.salida))
      .replace(/\{hora\}/g, datos.checkout_hora || '12:00')
      .replace(/\{estancia\}/g, r.estancia || '');

    const obtenerPlantilla = async () => {
      try {
        const resp = await fetch('/api/v1/estancias/' + encodeURIComponent(r.id_estancia || '') + '/plantilla/checkout');
        const d = await resp.json();
        if (d.ok && d.texto) return d.texto;
      } catch (e) { /* sin conexion — plantilla por defecto */ }
      return '';
    };

    // personalizar el mensaje — se guarda en el servidor para todas las reservas de la estancia
    fondo.querySelector('#btnPersonalizarCheckout').addEventListener('click', async () => {
      const viejoE = document.getElementById('modalEditarCheckout');
      if (viejoE) viejoE.remove();
      const capa = document.createElement('div');
      capa.id = 'modalEditarCheckout';
      capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.65);z-index:10001;display:flex;align-items:center;justify-content:center;padding:16px;';
      const actual = (await obtenerPlantilla()) || plantillaDefecto();
      capa.innerHTML =
        '<div style="background:var(--bg-surface,#fff);border-radius:18px;padding:18px;max-width:420px;width:100%;max-height:92vh;overflow-y:auto;">' +
        '<strong style="font-size:1rem;display:block;margin-bottom:6px;">Mensaje de checkout personalizado</strong>' +
        '<p style="font-size:0.76rem;opacity:0.7;margin:0 0 8px;">Variables disponibles: <code>{nombre}</code> <code>{fecha}</code> <code>{hora}</code> <code>{estancia}</code> — negrita con *asteriscos*, itálica con _guiones_, cita con &gt;. Si lo dejás vacío y guardás, vuelve el mensaje original.</p>' +
        '<textarea id="textoCheckoutPers" rows="12" style="width:100%;padding:10px;border-radius:10px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.05);color:inherit;font-family:inherit;font-size:0.82rem;resize:vertical;box-sizing:border-box;"></textarea>' +
        '<p id="avisoCheckoutPers" style="font-size:0.78rem;min-height:1.1em;margin:6px 0 0;"></p>' +
        '<div style="display:flex;gap:8px;margin-top:8px;">' +
        '<button type="button" id="btnGuardarCheckoutPers" style="flex:1;padding:10px;border-radius:11px;border:none;background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.85rem;">Guardar mensaje</button>' +
        '<button type="button" id="btnCerrarCheckoutPers" style="flex:1;padding:10px;border-radius:11px;border:1px solid rgba(140,110,70,0.35);background:transparent;color:inherit;cursor:pointer;font-family:inherit;font-size:0.85rem;">Cerrar</button>' +
        '</div></div>';
      document.body.appendChild(capa);
      capa.querySelector('#textoCheckoutPers').value = actual;
      capa.addEventListener('click', (ev) => { if (ev.target === capa) capa.remove(); });
      capa.querySelector('#btnCerrarCheckoutPers').addEventListener('click', () => capa.remove());
      capa.querySelector('#btnGuardarCheckoutPers').addEventListener('click', async () => {
        const avisoE = capa.querySelector('#avisoCheckoutPers');
        const textoNuevo = capa.querySelector('#textoCheckoutPers').value;
        avisoE.textContent = 'guardando…';
        try {
          const resp = await fetch('/api/v1/estancias/' + encodeURIComponent(r.id_estancia || '') + '/plantilla/checkout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ texto: textoNuevo }),
          });
          const d = await resp.json();
          if (d.ok) {
            avisoE.textContent = textoNuevo.trim() ? 'listo — este exacto mensaje es el que se envía' : 'listo — volvió el mensaje original';
            avisoE.style.color = '#4a7a3d';
            setTimeout(() => capa.remove(), 1100);
          } else {
            avisoE.textContent = d.error || 'no se pudo guardar';
            avisoE.style.color = '#c66';
          }
        } catch (e) {
          avisoE.textContent = 'error de conexión';
          avisoE.style.color = '#c66';
        }
      });
    });

    // aviso de salida — el mensaje personalizado exacto si existe, el original si no
    fondo.querySelector('#btnAvisoSalida').addEventListener('click', async () => {
      const telDigits = (r.huesped_telefono || '').replace(/\D/g, '');
      const telWa = telDigits.length === 8 ? '506' + telDigits : telDigits;
      const personalizada = await obtenerPlantilla();
      const texto = aplicarVariables(personalizada || plantillaDefecto());
      window.open('https://wa.me/' + (telWa || '') + '?text=' + encodeURIComponent(texto), '_blank');
    });

    fondo.querySelector('#btnReenviarBoleto').addEventListener('click', () => window._abrirBoletoReimpreso(r, fmtFecha));

    fondo.querySelector('#btnCerrarCheckin').onclick = async () => {
      const aviso = fondo.querySelector('#avisoAsign');
      const codigo = fondo.querySelector('#asigCodigo').value.trim().toUpperCase();
      if (!codigo) {
        aviso.textContent = 'poné el código de la habitación — hasta 5 letras o números';
        aviso.style.color = '#c66';
        return;
      }
      const marcadas = (grupo) => Array.from(fondo.querySelectorAll('.chipAsign[data-grupo="' + grupo + '"]:checked')).map((x) => x.value);
      aviso.textContent = 'guardando…';
      aviso.style.color = 'inherit';
      try {
        const resp = await fetch('/api/v1/estancias/' + encodeURIComponent(r.id_estancia || window._estanciaId || '') + '/reservas/' + r.id + '/asignar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            codigo: codigo,
            nota: fondo.querySelector('#asigNota').value.trim(),
            tiene_telefono: chkTel.checked,
            telefono_extension: extTel.value.trim(),
            amenidades: marcadas('amenidades'),
            accesibilidad: marcadas('accesibilidad'),
            recordame: chkRec.checked,
            recordatorio_horas: parseInt(selHoras.value || '2', 10),
          }),
        });
        const d = await resp.json();
        if (!d.ok) {
          aviso.textContent = d.error || 'no se pudo guardar';
          aviso.style.color = '#c66';
          return;
        }
        // la asignacion viaja completa al whatsapp del huesped que reservo (orden 2026-12-19)
        const lineas = [
          'Check-in confirmado — ' + (d.estancia || ''),
          '',
          'Hola' + (d.huesped_nombre ? ' ' + d.huesped_nombre : '') + ', tu habitación asignada es: ' + d.asignacion.codigo,
        ];
        if (d.asignacion.nota) lineas.push('Nota: ' + d.asignacion.nota);
        if (d.asignacion.tiene_telefono && d.asignacion.telefono_extension) lineas.push('Teléfono de la habitación: ' + d.asignacion.telefono_extension);
        if ((d.asignacion.amenidades || []).length) lineas.push('Amenidades: ' + d.asignacion.amenidades.join(', '));
        if ((d.asignacion.accesibilidad || []).length) lineas.push('Accesibilidad: ' + d.asignacion.accesibilidad.join(', '));
        lineas.push('Entrada: ' + fmtFecha(d.entrada) + ' — salida: ' + fmtFecha(d.salida));
        const telDigits = (d.huesped_telefono || '').replace(/\D/g, '');
        const telWa = telDigits.length === 8 ? '506' + telDigits : telDigits;
        aviso.textContent = 'listo — abriendo WhatsApp para el envío';
        aviso.style.color = '#4a7a3d';
        setTimeout(() => {
          window.open('https://wa.me/' + (telWa || '') + '?text=' + encodeURIComponent(lineas.join('\n')), '_blank');
          fondo.remove();
        }, 700);
      } catch (e) {
        aviso.textContent = 'error de conexión';
        aviso.style.color = '#c66';
      }
    };
  };


  const consultarReferencia = async (ref, aviso) => {
    try {
      const r = await fetch('/api/v1/reserva/ref/' + encodeURIComponent(ref.trim().toUpperCase()));
      const d = await r.json();
      if (!d.ok) {
        if (aviso) { aviso.textContent = d.error || 'no se encontró'; aviso.style.color = '#c66'; }
        return;
      }
      window._panelCheckinQr(d);
    } catch (e) {
      if (aviso) { aviso.textContent = 'error de conexión'; aviso.style.color = '#c66'; }
    }
  };


  // el panel queda disponible para cualquier pagina que tenga este modulo empacado
  window._panelCheckinQr = panelCheckin;
  window._consultarReferenciaQr = consultarReferencia;
  window._cerrarEscanerQr = cerrarEscaner;
  window._fmtFechaCheckin = fmtFecha;
})();
