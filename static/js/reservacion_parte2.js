      reservas.forEach((x) => {
        if (clave >= x.entrada && clave < x.salida) {
          const pers = parseInt(x.personas, 10);
          usados += pers > 0 ? pers : 2;
        }
      });
      lista.push({ fecha: clave, dia: fd.getDate(), libres: capacidadHotel ? Math.max(capacidadHotel - usados, 0) : null });
      fd.setDate(fd.getDate() + 1);
    }
    return lista;
  }

  // resumen inmediato al completar el rango — nombre del conectado, dias y espacios.
  // si alguna noche no alcanza para las personas elegidas, sale la alerta con el
  // detalle de cuales dias si y cuales no — y no se deja confirmar (orden 2026-12-14)
  // PROTEGIDO — candado de sesion: sin login, toda el area de reserva queda
  // bloqueada con marca de agua; el ingreso se hace en el mismo modal sin salir
  // de la pagina y al entrar se desbloquea todo (orden del usuario 2026-12-14)
  function candadoReserva() {
    if (document.getElementById('resCandado')) return;
    if (getComputedStyle(cont).position === 'static') cont.style.position = 'relative';
    const capa = document.createElement('div');
    capa.id = 'resCandado';
    capa.className = 'res-candado';
    capa.innerHTML =
      '<div class="res-candado-caja">' +
      '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="var(--accent-secondary,#a07d3a)" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>' +
      '<p class="res-candado-txt">Solo podés reservar si estás logueado</p>' +
      '<button type="button" id="resCandadoIngresar" class="res-boton" style="margin:0; padding:11px 22px; width:auto;">Ingresar aquí mismo</button>' +
      '</div>';
    cont.appendChild(capa);
    capa.querySelector('#resCandadoIngresar').onclick = (ev) => {
      ev.stopPropagation();
      avisoCuenta(entrada || '', salida || '', () => {
        const c = document.getElementById('resCandado');
        if (c) c.remove();
        if (window.narra) narra('reservacion', 'ingreso desde el candado — reserva desbloqueada');
      });
    };
  }

  function resumenInmediato() {
    // flujo en dos pasos (orden 2026-12-14): primero pregunta para cuantas personas,
    // despues compara contra el cupo noche por noche y recien ahi deja confirmar.
    // si no caben, la alerta dice cuales dias si y cuales no — y no hay confirmacion
    if (!entrada || !salida) return;
    const viejoM = document.getElementById('modalResumenInmediato');
    if (viejoM) viejoM.remove();
    const fE = new Date(entrada + 'T12:00:00'), fS = new Date(salida + 'T12:00:00');
    const rangoTxt = 'del ' + fE.getDate() + ' al ' + fS.getDate() + ' de ' + MESES[fS.getMonth()];
    const nombre = nombreSesion || 'viajero';

    const fondo = document.createElement('div');
    fondo.id = 'modalResumenInmediato';
    fondo.className = 'modal-backdrop open'; document.body.appendChild(fondo);
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });

    function pasoPersonas() {
      // paso 1 — hola fulanito, para cuantas personas
      const tope = capacidadHotel || 30;
      fondo.innerHTML =
        '<div class="modal-card" style="max-width:400px;">' +
        '<div class="modal-content" style="padding:22px;">' +
        '<h3 class="reporte-titulo" style="font-size:1.1rem; text-align:center;">Hola, ' + nombre + '</h3>' +
        '<p class="reporte-nota" style="font-size:0.95rem; margin-top:8px; text-align:center;">Los días que estás reservando son <strong>' + rangoTxt + '</strong>.<br>¿Para cuántas personas?</p>' +
        '<div style="margin-top:14px; text-align:left;">' +
        '<div class="stepper-row"><div><div class="stepper-title">Adultos</div><div class="stepper-sub">De 13 años en adelante</div></div>' +
        '<div class="stepper-controls"><button class="step-btn" data-campo="adultos" data-delta="-1" type="button">−</button><span id="resInmAdultos" class="step-val">' + adultosElegidos + '</span><button class="step-btn" data-campo="adultos" data-delta="1" type="button">+</button></div></div>' +
        '<div class="stepper-row"><div><div class="stepper-title">Niños</div><div class="stepper-sub">0 a 12 años</div></div>' +
        '<div class="stepper-controls"><button class="step-btn" data-campo="ninos" data-delta="-1" type="button">−</button><span id="resInmNinos" class="step-val">' + ninosElegidos + '</span><button class="step-btn" data-campo="ninos" data-delta="1" type="button">+</button></div></div>' +
        '<div class="stepper-row"><div><div class="stepper-title">Habitaciones</div><div class="stepper-sub">Unidades independientes</div></div>' +
        '<div class="stepper-controls"><button class="step-btn" data-campo="habitaciones" data-delta="-1" type="button">−</button><span id="resInmHabitaciones" class="step-val">' + habitacionesElegidas + '</span><button class="step-btn" data-campo="habitaciones" data-delta="1" type="button">+</button></div></div>' +
        '</div>' +
        '<p id="resInmCapacidad" style="margin:12px 0 0; font-size:0.9rem; text-align:center; line-height:1.4;"></p>' +
        '<p id="resInmExceso" style="display:none; margin:14px 0 0; padding:12px 14px; font-size:1.05rem; font-weight:800; color:#fff; background:#a03c30; border-radius:12px; text-align:center; box-shadow:0 4px 14px rgba(160,60,48,0.4);">⚠️ Estás excediendo la capacidad disponible para esas fechas</p>' +
        '<button type="button" id="resInmContinuar" class="res-boton" style="width:100%; margin:16px 0 0;">Continuar</button>' +
        '<button type="button" id="resInmNo" style="width:100%; padding:10px; margin-top:8px; border:none; background:transparent; cursor:pointer; opacity:0.7; font-family:inherit; font-size:0.85rem;">Todavía no</button>' +
        '</div></div>';
      fondo.querySelectorAll('button[data-campo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const campo = btn.dataset.campo, delta = parseInt(btn.dataset.delta, 10);
          if (campo === 'adultos') adultosElegidos = Math.max(1, Math.min(30, adultosElegidos + delta));
          if (campo === 'ninos') ninosElegidos = Math.max(0, Math.min(30, ninosElegidos + delta));
          if (campo === 'habitaciones') habitacionesElegidas = Math.max(1, Math.min(12, habitacionesElegidas + delta));
          fondo.querySelector('#resInmAdultos').textContent = adultosElegidos;
          fondo.querySelector('#resInmNinos').textContent = ninosElegidos;
          fondo.querySelector('#resInmHabitaciones').textContent = habitacionesElegidas;
          const libresAhora = lugaresLibres();
          const excede = libresAhora !== null && (adultosElegidos + ninosElegidos) > libresAhora;
          const avisoExceso = fondo.querySelector('#resInmExceso');
          if (avisoExceso) avisoExceso.style.display = excede ? 'block' : 'none';
          [fondo.querySelector('#resInmAdultos'), fondo.querySelector('#resInmNinos')].forEach((el) => {
            if (el) el.style.color = excede ? '#a03c30' : '';
          });
          pintarCapacidadInm();
        });
      });
      // la resta viva — capacidad disponible baja sola al sumar personas (orden literal 2026-12-21)
      function pintarCapacidadInm() {
        const caja = fondo.querySelector('#resInmCapacidad');
        if (!caja) return;
        if (!capacidadHotel) { caja.innerHTML = ''; return; }
        const libresAhora = lugaresLibres();
        if (libresAhora === null) { caja.innerHTML = ''; return; }
        const quedan = Math.max(libresAhora - (adultosElegidos + ninosElegidos), 0);
        const alcanza = quedan > 0 || libresAhora >= personasAhora;
        caja.innerHTML = 'capacidad disponible: <strong style="color:' + (alcanza ? '#4a7a3d' : '#a03c30') + '; font-size:1.05rem;">' + quedan + '</strong> de ' + capacidadHotel + ' lugares';
      }
      pintarCapacidadInm();
      fondo.querySelector('#resInmContinuar').onclick = () => {
        personasElegidas = adultosElegidos + ninosElegidos;
        pintar();
        pasoResultado();
      };
      fondo.querySelector('#resInmNo').onclick = () => fondo.remove();
    }

    function pasoResultado() {
      // paso 2 — la comparacion: si caben, confirma; si no, la alerta dice cuales dias no
      const personas = adultosElegidos + ninosElegidos, libres = lugaresLibres(), noches = libresPorNoche();
      const sinEspacio = noches.filter((n) => n.libres !== null && n.libres < personas);
      const conEspacio = noches.filter((n) => n.libres === null || n.libres >= personas);
      let cuerpo = '';
      let botonesHtml = '';
      if (capacidadHotel && sinEspacio.length) {
        const diasNo = sinEspacio.map((n) => {
          if (n.libres === 0) return 'el ' + n.dia + ' no tiene espacios';
          if (n.libres === 1) return 'el ' + n.dia + ' solo queda un espacio';
          return 'el ' + n.dia + ' solo quedan ' + n.libres + ' espacios';
        }).join(' · ');
        const diasSi = conEspacio.length ? 'El ' + conEspacio.map((n) => n.dia).join(', ') + ' sí tienen espacio, pero ' : '';
        cuerpo =
          '<div style="background:rgba(180,60,50,0.08); border:1.5px solid rgba(180,60,50,0.4); border-radius:12px; padding:12px 14px; margin-top:12px; text-align:left;">' +
          '<div style="display:flex; gap:8px; align-items:flex-start;">' +
          '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#a03c30" stroke-width="2" stroke-linecap="round" style="flex:none; margin-top:1px;"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
          '<div style="font-size:0.9rem; line-height:1.5; color:#7a2c22;"><strong>No tenemos para ' + personas + ' personas en todo el rango.</strong><br>' + diasSi + diasNo + '.</div>' +
          '</div></div>';
        botonesHtml =
          '<button type="button" id="resInmAjustar" class="res-boton" style="width:100%; margin:16px 0 0;">Ajustar las personas</button>' +
          '<button type="button" id="resInmNo" style="width:100%; padding:10px; margin-top:8px; border:none; background:transparent; cursor:pointer; opacity:0.7; font-family:inherit; font-size:0.85rem;">Entendido — ajusto las fechas</button>';
      } else {
        cuerpo =
          '<p class="reporte-nota" style="font-size:0.95rem; margin-top:8px;">' +
          (libres !== null ? 'Correcto — quedan <strong style="color:#4a7a3d;">' + libres + ' espacio' + (libres === 1 ? '' : 's') + '</strong> para esas fechas.' : 'Correcto — hay espacio para esas fechas.') +
          '</p>' +
          '<p class="reporte-nota" style="font-size:1rem; font-weight:700; margin-top:10px;">¿Deseás confirmar la reservación?</p>';
        botonesHtml =
          '<div style="display:flex; gap:8px; margin-top:14px;">' +
          '<button type="button" id="resInmSi" class="res-boton" style="margin:0; flex:1;">Sí, quiero confirmar</button>' +
          '<button type="button" id="resInmNo" class="res-boton" style="margin:0; flex:1; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Todavía no</button>' +
          '</div>';
      }
      fondo.innerHTML =
        '<div class="modal-card" style="max-width:400px;">' +
        '<div class="modal-content" style="padding:22px; text-align:center;">' +
        '<h3 class="reporte-titulo" style="font-size:1.05rem;">' + (capacidadHotel && sinEspacio.length ? '⚠️ ' + nombre + ', atención' : nombre) + '</h3>' +
        '<p class="reporte-nota" style="font-size:0.95rem; margin-top:8px;">Los días que estás reservando son <strong>' + rangoTxt + '</strong> para ' + personas + ' persona' + (personas > 1 ? 's' : '') + '.</p>' +
        cuerpo +
        botonesHtml +
        '</div></div>';
      const btnNo = fondo.querySelector('#resInmNo');
      if (btnNo) btnNo.onclick = () => fondo.remove();
      const btnAj = fondo.querySelector('#resInmAjustar');
      if (btnAj) btnAj.onclick = pasoPersonas;
      const btnSi = fondo.querySelector('#resInmSi');
      if (btnSi) btnSi.onclick = () => {
        fondo.remove();
        const boton = document.getElementById('resBoton');
        if (boton) {
          boton.classList.add('res-boton-parpadeando');
          boton.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      };
    }

    pasoPersonas();
  }

  function actualizarResumen() {
    const resumen = document.getElementById('resResumen'), boton = document.getElementById('resBoton');
    if (!resumen) return;
    if (entrada && salida) {
      const noches = Math.round((new Date(salida) - new Date(entrada)) / 86400000);
      // el rango se muestra como la gente lo piensa: del dia de entrada AL dia de salida
      const fEntrada = new Date(entrada + 'T12:00:00'), fSalida = new Date(salida + 'T12:00:00');
      const mesPalabra = MESES[fEntrada.getMonth()], anno = fEntrada.getFullYear();
      const rangoTexto = fEntrada.getMonth() === fSalida.getMonth()
        ? 'del ' + fEntrada.getDate() + ' al ' + fSalida.getDate() + ' de ' + mesPalabra + ' de ' + anno
        : 'del ' + fEntrada.getDate() + ' de ' + mesPalabra + ' al ' + fSalida.getDate() + ' de ' + MESES[fSalida.getMonth()] + ' de ' + anno;
      const pctDesc = (descuentoReserva && descuentoReserva.activo) ? (parseInt(descuentoReserva.porcentaje, 10) || 0) : 0;
      const precioFinalDia = (clave) => {
        const info = preciosDias[clave], base = (info && info.precio) || precioNoche;
        // el descuento jamas aplica en dias de temporada alta
        if (pctDesc && (!info || info.tipo !== 'alta')) {
          return Math.round(base * (100 - pctDesc) / 100);
        }
        return base;
      };
      let total = 0;
      if (precioNoche) {
        const ft = new Date(entrada + 'T12:00:00'), ht = new Date(salida + 'T12:00:00');
        while (ft < ht) {
          total += precioFinalDia(iso(ft));
          ft.setDate(ft.getDate() + 1);
        }
      }
      let desglose = '';
      if (precioNoche) {
        const lineas = [], fd = new Date(entrada + 'T12:00:00');
        const hastaD = new Date(salida + 'T12:00:00');
        while (fd < hastaD) {
          const precioEseDia = precioFinalDia(iso(fd));
          const marcaBarato = precioEseDia < precioNoche ? ' <span style="color:#4a7a3d; font-size:0.75rem;">descuento' + (pctDesc ? ' ' + pctDesc + '%' : '') + '</span>' : '';
          lineas.push('<div style="display:flex; justify-content:space-between; font-size:0.85rem; padding:1px 0;"><span>' + fd.getDate() + ' de ' + MESES[fd.getMonth()] + marcaBarato + '</span><span>₡' + precioEseDia.toLocaleString('es-CR') + '</span></div>');
          fd.setDate(fd.getDate() + 1);
        }
        const parteAdultos = total * adultosElegidos;
        const parteNinos = (precioNocheNino === precioNoche ? total : Math.round(total * precioNocheNino / (precioNoche || 1))) * ninosElegidos;
        const multiplicado = parteAdultos + parteNinos;
        const lineaNinos = ninosElegidos
          ? '<div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-secondary,#8a7c68);"><span>Niños (0 a 12 años): ' + ninosElegidos + '</span><span>₡' + parteNinos.toLocaleString('es-CR') + '</span></div>'
          : '';
        desglose = '<div style="margin-top:6px; border-top:1px dashed rgba(0,0,0,0.15); padding-top:6px;">' + lineas.join('') +
          '<div style="display:flex; justify-content:space-between; font-size:0.82rem; color:var(--text-secondary,#8a7c68); margin-top:4px; padding-top:4px;"><span>Adultos: ' + adultosElegidos + '</span><span>₡' + parteAdultos.toLocaleString('es-CR') + '</span></div>' +
          lineaNinos +
          '<div style="display:flex; justify-content:space-between; font-weight:800; font-size:0.95rem; border-top:1px solid rgba(0,0,0,0.2); margin-top:2px; padding-top:4px;"><span>Total</span><span>₡' + multiplicado.toLocaleString('es-CR') + '</span></div></div>';
      }
      resumen.innerHTML = 'Tu estadía <strong>' + rangoTexto + '</strong> — ' + noches + ' noche' + (noches > 1 ? 's' : '') + ', <strong>' + personasElegidas + ' persona' + (personasElegidas > 1 ? 's' : '') + '</strong>.' + desglose;
      boton.disabled = false;
    } else if (entrada) {
      resumen.textContent = 'Entrada el ' + entrada + ' — ahora tocá el día de salida';
      boton.disabled = true;
    } else {
      resumen.textContent = 'Tocá el día de entrada y luego el de salida';
      boton.disabled = true;
    }
  }

  function datosDelComercio() {
    const h1 = document.querySelector('.est-hero-contenido h1, h1');
    const tel = document.querySelector('a[href^="tel:"]');
    return {
      nombre: h1 ? h1.textContent.trim() : (document.title.split('—')[0] || 'el comercio').trim(),
      telefono: tel ? tel.textContent.replace(/\D/g, '') : '',
    };
  }

  function totalEstimado() {
    let porNoche = 0;
    if (precioNoche && entrada && salida) {
      const ft = new Date(entrada + 'T12:00:00'), ht = new Date(salida + 'T12:00:00');
      const pct = (descuentoReserva && descuentoReserva.activo) ? (parseInt(descuentoReserva.porcentaje, 10) || 0) : 0;
      while (ft < ht) {
        const clave = iso(ft), info = preciosDias[clave];
        const base = (info && info.precio) || precioNoche;
        porNoche += (pct && (!info || info.tipo !== 'alta')) ? Math.round(base * (100 - pct) / 100) : base;
        ft.setDate(ft.getDate() + 1);
      }
    }
    // adultos al precio de adulto, niños al precio de niño — noche por noche
    return porNoche * adultosElegidos + (precioNocheNino === precioNoche ? porNoche : Math.round(porNoche * precioNocheNino / (precioNoche || 1))) * ninosElegidos;
  }

  // vista previa del tema — comercio, telefono, fechas, noches, personas.
  // confirmar pasa por aqui primero, jamas directo al servidor

  // las instrucciones adicionales se escriben con formato en el mini editor —
  // al mostrarlas se vuelven a limpiar contra una lista blanca por seguridad (orden 2026-12-14)
  function extraSeguroHtml(html) {
    const permitidas = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, UL: 1, OL: 1, LI: 1, P: 1, DIV: 1 };
    const caja = document.createElement('div');
    caja.innerHTML = html || '';
    (function limpiar(nodo) {
      Array.from(nodo.children).forEach((el) => {
        if (!permitidas[el.tagName]) {
          el.replaceWith(document.createTextNode(el.textContent));
          return;
        }
        Array.from(el.attributes).forEach((at) => el.removeAttribute(at.name));
        limpiar(el);
      });
    })(caja);
    return caja.innerHTML;
  }

  function abrirVistaPrevia() {
    const comercio = datosDelComercio();
    // jamas NaN ni undefined — la fila vacia simplemente no se muestra (orden 2026-12-18)
    const fE = entrada ? new Date(entrada + 'T12:00:00') : null;
    const fS = salida ? new Date(salida + 'T12:00:00') : null, validaE = fE && !isNaN(fE.getTime());
    const validaS = fS && !isNaN(fS.getTime());
    const noches = (validaE && validaS) ? Math.round((fS - fE) / 86400000) : 0, total = totalEstimado();
    const rangoTxt = (validaE && validaS)
      ? fE.getDate() + ' de ' + MESES[fE.getMonth()] + ' al ' + fS.getDate() + ' de ' + MESES[fS.getMonth()] + ' de ' + fS.getFullYear()
      : '';
    const viejo = document.getElementById('modalVistaPrevia');
    if (viejo) viejo.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalVistaPrevia';
    fondo.className = 'modal-backdrop open';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:420px; border-radius:20px; overflow:hidden;">' +
      '<div style="background:linear-gradient(135deg,#a07d3a,#7a5230); color:#fff; padding:18px 22px;">' +
      '<h3 style="margin:0; font-size:1.1rem;">Vista previa de tu reservación</h3>' +
      '<p style="margin:4px 0 0; font-size:0.82rem; opacity:0.9;">Revisá que todo esté correcto antes de confirmar</p></div>' +
      '<div class="modal-content" style="padding:20px 22px;">' +
      '<div style="font-size:1.05rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:2px;">' + comercio.nombre + '</div>' +
      (comercio.telefono ? '<div style="font-size:0.82rem; color:var(--text-secondary,#8a7c68); margin-bottom:12px;">Contacto directo: ' + comercio.telefono + '</div>' : '<div style="margin-bottom:12px;"></div>') +
      '<div style="background:rgba(160,125,58,0.08); border:1px solid rgba(160,125,58,0.25); border-radius:14px; padding:14px 16px; margin-bottom:14px;">' +
      (rangoTxt ? '<div style="display:flex; justify-content:space-between; padding:3px 0; font-size:0.9rem;"><span>Fechas</span><strong>' + rangoTxt + '</strong></div>' : '') +
      (noches > 0 ? '<div style="display:flex; justify-content:space-between; padding:3px 0; font-size:0.9rem;"><span>Noches</span><strong>' + noches + '</strong></div>' : '') +
      (personasElegidas ? '<div style="display:flex; justify-content:space-between; padding:3px 0; font-size:0.9rem;"><span>Personas</span><strong>' + personasElegidas + '</strong></div>' : '') +
      (total ? '<div style="display:flex; justify-content:space-between; padding:3px 0; font-size:0.95rem; border-top:1px dashed rgba(0,0,0,0.15); margin-top:6px; padding-top:8px;"><span>Total estimado</span><strong style="color:var(--accent-primary,#7a5230);">₡' + total.toLocaleString('es-CR') + '</strong></div>' : '') +
      '</div>' +
      (function tarjetaNormas() {
        let n = window._normasEstancia;
        if (typeof n === 'string') { try { n = JSON.parse(n); } catch (e) { n = null; } }
        if (!n || typeof n !== 'object') return '';
        const lineas = [];
        if (n.sin_tabaco) lineas.push('Libre de tabaco — Ley 9028');
        if (n.sin_alcohol) lineas.push('No se permite alcohol');
        if (n.sin_drogas) lineas.push('No se permiten drogas');
        if (n.sin_mascotas) lineas.push('No se permiten mascotas');
        if (n.sin_fiestas) lineas.push('No fiestas ni eventos');
        if (n.silencio_desde) lineas.push('Silencio obligatorio a partir de las ' + n.silencio_desde);
        const extra = (n.extra || '').trim();
        if (!lineas.length && !extra) return '';
        const items = lineas.map((l) => '<li style="padding:5px 0; font-size:0.87rem;">' + l + '</li>').join('');
        return '<div style="border:1.5px solid rgba(122,82,48,0.4); border-radius:14px; padding:12px 16px; margin-bottom:14px; background:rgba(122,82,48,0.05);">' +
          '<div style="font-size:0.82rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:6px; text-transform:uppercase; letter-spacing:0.03em;">Normas e instrucciones del establecimiento</div>' +
          '<ul style="list-style:none; margin:0; padding:0;">' + items + '</ul>' +
          (extra ? '<div style="margin:8px 0 0; font-size:0.85rem; line-height:1.5;">' + extraSeguroHtml(extra) + '</div>' : '') +
          '<div style="font-size:0.76rem; color:var(--text-secondary,#8a7c68); margin-top:8px;">Al confirmar aceptás convivir bajo estas normas.</div>' +
          '</div>';
      })() +
      '<button type="button" id="btnConfirmaPrevia" class="res-boton" style="width:100%; margin:0;">Confirmar reservación</button>' +
      '<button type="button" id="btnVuelvePrevia" style="width:100%; padding:10px; margin-top:8px; border:none; background:transparent; cursor:pointer; opacity:0.7; font-family:inherit; font-size:0.85rem;">Volver al calendario</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#btnVuelvePrevia').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
    fondo.querySelector('#btnConfirmaPrevia').onclick = () => {
      fondo.remove();
      confirmarEnServidor();
