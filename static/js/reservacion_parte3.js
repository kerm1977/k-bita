    };
  }

  function confirmar() {
    if (!entrada || !salida) return;
    // candado de cupo — aunque el contador ya no deja sumar de mas, si por cualquier
    // via las personas exceden lo que queda, el modal frena la reserva (orden 2026-12-14)
    const libresRango = lugaresLibres();
    const personasAhora = adultosElegidos + ninosElegidos;
    if (capacidadHotel && libresRango !== null && personasAhora > libresRango) {
      modalExcesoCapacidad(libresRango);
      return;
    }
    // deslogueado — el modal sale inmediato, las fechas quedan guardadas para el retorno
    if (estadoSesion === false) {
      if (window.narra) narra('reservacion', 'intento de reservar sin sesión — modal de login inmediato');
      avisoCuenta(entrada, salida);
      return;
    }
    abrirVistaPrevia();
  }

  async function confirmarEnServidor() {
    const resumen = document.getElementById('resResumen');
    if (window.narra) narra('reservacion', 'confirmando: ' + entrada + ' al ' + salida + ' para ' + personasElegidas + ' persona(s)');
    const entradaReserva = entrada;
    const salidaReserva = salida;
    const personasReserva = personasElegidas;
    const totalReserva = totalEstimado();
    try {
      const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/reservar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entrada: entradaReserva, salida: salidaReserva, personas: personasReserva }),
      });
      const d = await r.json();
      if (d.requiere_sesion) {
        resumen.innerHTML = 'Para reservar necesitás cuenta — <a href="/cuenta?next=' + encodeURIComponent(location.pathname) + '" style="color:var(--accent-secondary,#a07d3a); font-weight:700;">regístrate o ingresá acá</a>, es rapidísimo';
        return;
      }
      if (d.ok) {
        if (window.narra) narra('reservacion', 'CONFIRMADA — ' + d.noches + ' noche(s), quedan ' + (typeof d.espacios === 'number' ? d.espacios : '?') + ' espacios libres');
        resumen.innerHTML = '<strong style="color:#4a7a3d;">Reservación confirmada — ' + d.noches + ' noche' + (d.noches > 1 ? 's' : '') + ' para ' + personasReserva + ' persona' + (personasReserva > 1 ? 's' : '') + '.</strong>';
        abrirModalPagoYBoleto(d, entradaReserva, salidaReserva, personasReserva, totalReserva);
        entrada = null;
        salida = null;
        cargarOcupados();
      } else {
        if (window.narra) narra('reservacion', 'rechazada: ' + (d.error || 'error desconocido'));
        let extraCupo = '';
        if (d.sin_cupo && d.sin_cupo.length) {
          extraCupo = '<br><span style="font-size:0.8rem;">' + d.sin_cupo.map((x) => 'el ' + x.dia + ' solo quedan ' + x.libres + ' espacio' + (x.libres === 1 ? '' : 's')).join(' · ') + '</span>';
        }
        resumen.innerHTML = '<span style="color:#a03c30;">' + (d.error || 'no se pudo reservar') + extraCupo + '</span>';
        cargarOcupados();
      }
    } catch (e) {
      resumen.innerHTML = '<span style="color:#a03c30;">Sin conexión — intentá de nuevo</span>';
    }
  }

  // ============ modal de pago + tarjeta boleto ============
  // los datos de pago se desbloquean aqui — el anfitrion los escondio hasta este momento
  function abrirModalPagoYBoleto(resp, entradaR, salidaR, personasR, totalR) {
    const comercio = datosDelComercio();
    const pagos = resp.pagos || {};
    const fE = new Date(entradaR + 'T12:00:00');
    const fS = new Date(salidaR + 'T12:00:00');
    const rangoTxt = fE.getDate() + ' ' + MESES[fE.getMonth()].slice(0, 3) + ' → ' + fS.getDate() + ' ' + MESES[fS.getMonth()].slice(0, 3) + ' ' + fS.getFullYear();

    let metodosHtml = '';
    if (pagos.sinpe) metodosHtml += '<div class="pago-linea" style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed rgba(160,125,58,0.25);font-size:0.88rem;"><strong>Sinpe Móvil</strong><span>' + pagos.sinpe + '</span></div>';
    (pagos.cuentas || []).forEach((c) => {
      metodosHtml += '<div class="pago-linea" style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed rgba(160,125,58,0.25);font-size:0.88rem;"><strong>' + c.banco + '</strong><span>' + c.numero + ' — ' + c.titular + ' (' + (c.moneda === 'dolares' ? '$' : '₡') + ')</span></div>';
    });
    if (!pagos.sinpe && !(pagos.cuentas || []).length && pagos.cuenta_crc) {
      metodosHtml += '<div class="pago-linea" style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed rgba(160,125,58,0.25);font-size:0.88rem;"><strong>Transferencia</strong><span>' + pagos.cuenta_crc + '</span></div>';
    }
    if (!metodosHtml) metodosHtml = '<p style="font-size:0.88rem; opacity:0.8;">El anfitrión te confirma la forma de pago directamente por WhatsApp.</p>';

    const telWA = (pagos.telefono || comercio.telefono || '').replace(/\D/g, '');
    const telInternacional = telWA.length === 8 ? '506' + telWA : telWA;

    const viejo = document.getElementById('modalPagoReserva');
    if (viejo) viejo.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalPagoReserva';
    fondo.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.6);z-index:2500;display:flex;align-items:center;justify-content:center;padding:16px;overflow-y:auto;';
    fondo.innerHTML =
      '<div style="background:var(--surface,#f6f0e7);border-radius:20px;max-width:420px;width:100%;box-shadow:0 18px 55px rgba(20,12,4,0.45);max-height:92vh;overflow-y:auto;">' +
      '<div style="background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;padding:16px 20px;border-radius:20px 20px 0 0;">' +
      '<h3 style="margin:0;font-size:1.05rem;">Reservación confirmada — formas de pago</h3></div>' +
      '<div style="padding:18px 20px;">' +
      '<div class="pagos-lista" style="margin-bottom:12px;">' + metodosHtml + '</div>' +
      '<p style="font-size:0.83rem;background:rgba(37,211,102,0.1);border:1px solid rgba(37,211,102,0.3);border-radius:12px;padding:10px 12px;margin:0 0 14px;"><strong>Importante:</strong> el comprobante de pago lo enviás directamente al anfitrión por WhatsApp.</p>' +
      '<div id="boletoWrap" style="margin-bottom:12px;"></div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" id="btnDescargaBoleto" class="res-boton" style="flex:1;margin:0;font-size:0.85rem;">Descargar boleto PNG</button>' +

      '</div>' +
      '<button type="button" id="btnCierraPago" style="width:100%;padding:10px;margin-top:10px;border:1.5px solid rgba(0,0,0,0.15);border-radius:999px;background:transparent;cursor:pointer;color:var(--text-secondary,#8a7c68);font-family:inherit;font-size:0.88rem;font-weight:600;">Cancelar</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#btnCierraPago').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });

    // la tarjeta boleto — dibujada en canvas, estilo pasaje aereo
    const referencia = resp.referencia || ('CE-' + Date.now().toString(36).toUpperCase());
    const lienzo = document.createElement('canvas');
    lienzo.width = 840;
    lienzo.height = 420;
    const ctx = lienzo.getContext('2d');
    // fondo crema del tema
    ctx.fillStyle = '#f6f0e7';
    ctx.fillRect(0, 0, 840, 420);
    // franja dorada superior
    const degradado = ctx.createLinearGradient(0, 0, 840, 0);
    degradado.addColorStop(0, '#a07d3a');
    degradado.addColorStop(1, '#7a5230');
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, 840, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText('KÁBITA', 34, 44);
    ctx.font = '400 17px system-ui, sans-serif';
    ctx.fillText('Boleto de reservación — Kábita', 34, 70);
    // perforacion estilo boleto
    ctx.strokeStyle = 'rgba(122,82,48,0.4)';
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(580, 96);
    ctx.lineTo(580, 410);
    ctx.stroke();
    ctx.setLineDash([]);
    // datos principales
    ctx.fillStyle = '#2c2418';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText(comercio.nombre.slice(0, 32), 34, 140);
    ctx.font = '400 15px system-ui, sans-serif';
    ctx.fillStyle = '#8a7c68';
    ctx.fillText('ENTRADA', 34, 185);
    ctx.fillText('SALIDA', 250, 185);
    ctx.fillText('NOCHES', 450, 185);
    ctx.fillStyle = '#7a5230';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(fE.getDate() + ' ' + MESES[fE.getMonth()].toUpperCase(), 34, 216);
    ctx.fillText(fS.getDate() + ' ' + MESES[fS.getMonth()].toUpperCase(), 250, 216);
    ctx.fillText(String(resp.noches), 450, 216);
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 15px system-ui, sans-serif';
    ctx.fillText('PERSONAS', 34, 262);
    ctx.fillText('TOTAL ESTIMADO', 250, 262);
    ctx.fillStyle = '#2c2418';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(String(personasR), 34, 293);
    if (totalR) ctx.fillText('₡' + totalR.toLocaleString('es-CR'), 250, 293);
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 13px system-ui, sans-serif';
    ctx.fillText('El anfitrión confirma tu estadía al recibir el comprobante por WhatsApp.', 34, 345);
    // panel lateral — referencia y codigo de barras decorativo
    ctx.fillStyle = '#7a5230';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('REFERENCIA', 610, 140);
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(referencia, 610, 170);
    // codigo QR grande y nitido — la referencia sola para que el qr quede bajo
    // en modulos y cada celda sea gruesa: un qr chiquito parece codigo de barras
    // y no lo lee ningun celular (orden 2026-12-18 — prohibido achicarlo)
    try {
      const qr = qrcode(0, 'M');
      qr.addData(referencia);
      qr.make();
      const modulos = qr.getModuleCount();
      const margen = 3; // zona blanca de 3 modulos alrededor — la norma pide minimo 2
      const celda = Math.max(4, Math.floor(150 / (modulos + margen * 2))); // celdas gruesas, jamas 1px
      const lado = celda * modulos;
      const caja = lado + celda * margen * 2;
      const x0 = 610 + Math.floor((180 - caja) / 2) + celda * margen;
      const y0 = 196 + celda * margen;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0 - celda * margen, y0 - celda * margen, caja, caja);
      ctx.fillStyle = '#2c2418';
      for (let fila = 0; fila < modulos; fila++) {
        for (let col = 0; col < modulos; col++) {
          if (qr.isDark(fila, col)) ctx.fillRect(x0 + col * celda, y0 + fila * celda, celda, celda);
        }
      }
      ctx.fillStyle = '#8a7c68';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('ESCANEÁ TU RESERVA', x0 - celda * margen, y0 + lado + celda * margen + 16);
    } catch (e) {
      // sin la libreria qr queda la referencia escrita — nunca se rompe el boleto
      ctx.fillStyle = '#8a7c68';
      ctx.font = '400 12px system-ui, sans-serif';
      ctx.fillText('presentá esta referencia al llegar', 610, 260);
    }
    ctx.font = '400 12px system-ui, sans-serif';
    ctx.fillStyle = '#8a7c68';
    ctx.fillText(rangoTxt, 610, 356);
    ctx.fillText('kábita · costa rica', 610, 390);

    // la tarjeta visible en el modal
    const imagen = document.createElement('img');
    imagen.src = lienzo.toDataURL('image/png');
    imagen.style.cssText = 'width:100%;border-radius:12px;box-shadow:0 6px 22px rgba(20,12,4,0.25);display:block;';
    const wrap = fondo.querySelector('#boletoWrap');
    if (wrap) wrap.appendChild(imagen);

    fondo.querySelector('#btnDescargaBoleto').onclick = () => {
      const enlace = document.createElement('a');
      enlace.download = 'reservacion-' + referencia + '.png';
      enlace.href = lienzo.toDataURL('image/png');
      enlace.click();
    };
  }

  // confirmacion del tema — jamas alerts nativos; doble paso para acciones destructivas
  function confirmarTema(titulo, mensaje, textoSi) {
    return new Promise((resolver) => {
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
        '<div style="display:flex; gap:8px; margin-top:14px;">' +
        '<button type="button" id="confSi" class="res-boton" style="margin:0; flex:1; background:#a03c30;">' + textoSi + '</button>' +
        '<button type="button" id="confNo" class="res-boton" style="margin:0; flex:1; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Volver</button>' +
        '</div></div></div>';
      document.body.appendChild(fondo);
      fondo.querySelector('#confSi').onclick = () => { fondo.remove(); resolver(true); };
      fondo.querySelector('#confNo').onclick = () => { fondo.remove(); resolver(false); };
      fondo.addEventListener('click', (ev) => { if (ev.target === fondo) { fondo.remove(); resolver(false); } });
    });
  }

  // el ingreso vuelve a esta misma pagina con la tarea pendiente en la url — nada se pierde
  // modal de ingreso inmediato — la persona se loguea aqui mismo sin salir
  // de la pagina (orden 2026-12-14 — PROTEGIDO: nunca volver a un enlace que
  // saque de la pagina, el ingreso tiene que ser dentro del modal).
  // al entrar, la reserva continua exactamente donde quedo.
  try { window._avisoCuentaReserva = avisoCuenta; } catch (eA) {}
  function avisoCuenta(entradaPend, salidaPend, alIngresar) {
    const viejo = document.getElementById('modalConfirmTema');
    if (viejo) viejo.remove();
    const retorno = location.pathname + '?retomar=agregar&entrada=' + entradaPend + '&salida=' + salidaPend + '&personas=' + personasElegidas;
    const fondo = document.createElement('div');
    fondo.id = 'modalConfirmTema';
    fondo.className = 'modal-backdrop open';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:400px;">' +
      '<div class="modal-content" style="padding:22px;">' +
      '<h3 class="reporte-titulo" style="font-size:1.1rem;">Ingresá para reservar</h3>' +
      '<p class="reporte-nota">Iniciás sesión aquí mismo, sin salir de la página — tus días quedan marcados tal cual.</p>' +
      '<a class="res-login-google" href="/api/auth/google/inicio?next=' + encodeURIComponent(retorno) + '">' +
        '<svg width="17" height="17" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75z"/></svg>' +
        ' Continuar con Google</a>' +
      '<div style="text-align:center; font-size:0.8rem; color:var(--text-secondary,#8a7c68); margin:10px 0 8px;">o con tu correo</div>' +
      '<div class="campo-cuenta" style="margin-bottom:10px;">' +
        '<label for="resIngUsuario" style="font-size:0.82rem; font-weight:600;">Correo electrónico</label>' +
        '<input type="email" id="resIngUsuario" autocomplete="email" placeholder="tucorreo@ejemplo.com" class="res-login-input">' +
      '</div>' +
      '<div class="campo-cuenta" style="margin-bottom:10px;">' +
        '<label for="resIngClave" style="font-size:0.82rem; font-weight:600;">Contraseña</label>' +
        '<div style="position:relative;">' +
          '<input type="password" id="resIngClave" autocomplete="current-password" placeholder="Tu contraseña" class="res-login-input" style="padding-right:42px;">' +
          '<button type="button" id="resIngOjo" aria-label="ver contraseña" style="position:absolute; right:8px; top:50%; transform:translateY(-50%); background:none; border:none; cursor:pointer; color:var(--text-secondary,#8a7c68); padding:4px;">' +
            '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>' +
          '</button>' +
        '</div>' +
      '</div>' +
      '<p id="resLoginAviso" style="font-size:0.84rem; color:#a03c30; min-height:1.1em; margin:4px 0 8px;"></p>' +
      '<button type="button" id="resLoginBoton" class="res-boton" style="width:100%;">Ingresar y seguir reservando</button>' +
      '<p style="font-size:0.8rem; text-align:center; margin:12px 0 0;">¿No tenés cuenta? <a href="/cuenta?next=' + encodeURIComponent(retorno) + '" style="color:var(--accent-secondary,#a07d3a); font-weight:700;">Registrate acá</a> — es gratis</p>' +
      '</div></div>';
    document.body.appendChild(fondo);
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
    fondo.querySelector('#resIngOjo').addEventListener('click', () => {
      const inp = fondo.querySelector('#resIngClave');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
    const intentar = async () => {
      const aviso = fondo.querySelector('#resLoginAviso');
      const boton = fondo.querySelector('#resLoginBoton');
      aviso.textContent = '';
      boton.disabled = true;
      boton.textContent = 'Ingresando…';
      try {
        const r = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            usuario: fondo.querySelector('#resIngUsuario').value.trim(),
            password: fondo.querySelector('#resIngClave').value,
            recordar: true,
          }),
        });
        const d = await r.json();
        if (d.ok) {
          estadoSesion = true;
          if (window.narra) narra('reservacion', 'ingreso dentro del modal — la reserva continua sin salir de la pagina');
          fondo.remove();
          try {
            const ry = await fetch('/api/v1/yo');
            const dy = await ry.json();
            if (dy && dy.usuario) nombreSesion = dy.nombre || dy.usuario;
          } catch (ey) { /* el nombre se toma en la proxima carga */ }
          if (alIngresar) {
            alIngresar();
          } else {
            // continua exactamente donde quedo — las fechas ya estan elegidas
            abrirVistaPrevia();
          }
        } else {
          aviso.textContent = r.status === 401 ? 'Correo o contraseña incorrectos' : (d.error || 'no se pudo ingresar');
          boton.disabled = false;
          boton.textContent = 'Ingresar y seguir reservando';
        }
      } catch (e) {
        aviso.textContent = 'Sin conexión — intentá de nuevo';
        boton.disabled = false;
        boton.textContent = 'Ingresar y seguir reservando';
      }
    };
    fondo.querySelector('#resLoginBoton').addEventListener('click', intentar);
    fondo.querySelector('#resIngClave').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') intentar(); });
    fondo.querySelector('#resIngUsuario').addEventListener('keydown', (ev) => { if (ev.key === 'Enter') intentar(); });
    setTimeout(() => { const u = fondo.querySelector('#resIngUsuario'); if (u) u.focus(); }, 60);
  }

  // modalito de espacios libres al tocar un dia amarillo — informa y deja elegir (orden 2026-12-14)
  function modalEspaciosDia(fecha, libres, alElegir) {
    const viejoM = document.getElementById('modalConfirmTema');
    if (viejoM) viejoM.remove();
    const partes = fecha.split('-');
    const fondo = document.createElement('div');
    fondo.id = 'modalConfirmTema';
    fondo.className = 'modal-backdrop open';
