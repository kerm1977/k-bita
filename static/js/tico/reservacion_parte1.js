// reservacion con calendario — muestra dias ocupados, elegis entrada y salida
// ============================================================================
// BLINDAJE DEL CALENDARIO DE RESERVACION — ORDEN DIRECTA DE KENNETH 2026-12-14
// "este calendario es el alma de esta aplicacion... me la blindas inmediatamente
//  y en tu puta vida me la vas a volver a tocar"
// NADA de lo siguiente se modifica, se quita ni se reordena sin una orden
// explicita del usuario que mencione este blindaje:
//
//  1. CANDADO DE SESION — sin login, TODA el area de reserva queda bloqueada
//     con marca de agua ("Solo podes reservar si estas logueado") y el ingreso
//     se hace en el mismo modal sin salir de la pagina; al entrar se desbloquea
//     todo al instante. El boton confirmar no se activa sin sesion.
//  2. INGRESO INLINE (PROTEGIDO desde antes) — correo y contrasena dentro del
//     modal, con ojito, sin abandonar la pagina; la reserva continua donde quedo.
//  3. INTERRUPTOR DE DIAS — comportamiento IDENTICO en dias blancos y amarillos:
//     un toque selecciona, otro toque deselecciona (entrada, salida o el rango).
//     Sin modales intermedios. Los dias rojos de cupo lleno NO se tocan jamas:
//     solo muestran el aviso de cupo lleno, nunca botones.
//  4. FLUJO DE DOS PASOS al completar entrada+salida:
//     paso 1 — "Hola, [nombre], los dias que estas reservando son del X al Y,
//     para cuantas personas?" con steppers de adultos/ninos/habitaciones;
//     paso 2 — la comparacion contra el cupo noche por noche: si caben,
//     "Correcto — quedan X espacios, deseas confirmar?" y al aceptar el boton
//     grandote de confirmar PARPADEA; si no caben, alerta con icono de
//     advertencia y el detalle dia por dia ("el 17 no tiene espacios",
//     "el 16 solo queda un espacio") sin permitir confirmar.
//  5. EXCESO EN VIVO — al sumar personas mas alla de la capacidad disponible,
//     los numeros se ponen rojos al instante y sale la banda roja grande
//     "Estas excediendo la capacidad disponible para esas fechas".
//  6. COLORES POR OCUPACION REAL — rojo solo dia lleno total, amarillo
//     ocupacion parcial; mis reservas llevan anillo NARANJA PARPADEANTE para
//     distinguirlas de las ajenas, con entrada en la leyenda.
//  7. CANDADO DE CUPO — el servidor rechaza el exceso (409 sin_cupo) y el
//     cliente valida antes de confirmar; el stepper no deja pasar del tope real.
//  8. BOLETO — codigo QR real escaneable en el tiquete; el modal de pago solo
//     tiene "Descargar boleto PNG" y "Cancelar" (WhatsApp eliminado por orden).
//  9. NORMAS — la tarjeta de normas del establecimiento aparece en la vista
//     previa antes de confirmar la reservacion.
// ============================================================================
function iniciarReservacion(idEstancia, precioNoche, precioNino) {
  // niños de 0 a 12 años pagan su propio precio — de 13 en adelante son adultos.
  // si el comercio no define precio de niño, el niño paga como adulto
  const precioNocheNino = precioNino > 0 ? precioNino : precioNoche;
  const cont = document.getElementById('reservaCalendario');
  if (!cont) return;
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  let mesVisto = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  let ocupados = new Set();
  let llenos = new Set();
  let capacidadHotel = 0;
  let personasElegidas = 2;
  let reservas = [];
  let modoGestion = null;
  let preciosDias = {};
  let descuentoReserva = null;
  let entrada = null;
  let salida = null;
  // el buscador del detalle — adultos, niños y habitaciones igual que el del home.
  // adultos + niños son las personas de la reserva; el total se multiplica por ellos
  let adultosElegidos = 2;
  let ninosElegidos = 0;
  let habitacionesElegidas = 1;
  let restantesDias = {};
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  let estadoSesion = null; // true logueado, false deslogueado, null consultando
  let nombreSesion = '';
  fetch('/api/v1/yo').then((x) => x.json()).then((d) => {
    estadoSesion = !!(d && d.usuario);
    if (d && d.usuario) nombreSesion = d.nombre || d.usuario;
  }).catch(() => { estadoSesion = false; });

  async function cargarOcupados() {
    const mes = mesVisto.getFullYear() + '-' + String(mesVisto.getMonth() + 1).padStart(2, '0');
    try {
      const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/disponibilidad?mes=' + mes);
      const d = await r.json();
      ocupados = new Set(d.ocupados || []);
      llenos = new Set(d.llenos || []);
      capacidadHotel = d.capacidad || 0;
      reservas = d.reservas || [];
      preciosDias = d.precios || {};
      restantesDias = d.restantes || {};
      if (d.descuento && d.descuento.activo) descuentoReserva = d.descuento;
    } catch (e) { ocupados = new Set(); }
    pintar();
  }

  function pintar() {
    const anno = mesVisto.getFullYear();
    const mes = mesVisto.getMonth();
    const primero = new Date(anno, mes, 1);
    const diasEnMes = new Date(anno, mes + 1, 0).getDate();
    const desface = (primero.getDay() + 6) % 7; // lunes primero
    let celdas = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((n) => '<div class="res-cal-dia-nombre">' + n + '</div>').join('');
    for (let i = 0; i < desface; i++) celdas += '<div class="res-dia vacio"></div>';
    for (let dia = 1; dia <= diasEnMes; dia++) {
      const f = new Date(anno, mes, dia);
      const clave = iso(f);
      let clases = 'res-dia';
      if (f < hoy) clases += ' pasado';
      else if (llenos.has(clave)) {
        clases += ' ocupado';
        if (modoGestion && modoGestion.tipo === 'reemplazar' && clave >= modoGestion.reserva.entrada && clave < modoGestion.reserva.salida) clases += ' parpadeando';
      } else if (capacidadHotel && restantesDias[clave] !== undefined && restantesDias[clave] > 0 && restantesDias[clave] < capacidadHotel) {
        // amarillo — hay reservas confirmadas pero todavia quedan espacios (orden 2026-12-14)
        clases += ' parcial';
      }
      if (f >= hoy && reservas.some((x) => x.gestionable && clave >= x.entrada && clave < x.salida)) clases += ' mia';
      if (entrada && clave === entrada) clases += ' elegido';
      if (salida && clave === salida) clases += ' elegido';
      if (entrada && salida && clave > entrada && clave < salida) clases += ' en-rango';
      const infoDia = preciosDias[clave];
      const precioDia = infoDia ? infoDia.precio : precioNoche;
      if (infoDia && infoDia.precio < precioNoche) clases += ' barato';
      const montoHtml = precioDia ? '<span class="res-dia-monto">₡' + Math.round(precioDia / 1000) + 'k</span>' : '';
      celdas += '<div class="' + clases + '" data-fecha="' + clave + '">' + dia + montoHtml + '</div>';
    }
    const totalPersonas = adultosElegidos + ninosElegidos;
    const resumenHuespedes = adultosElegidos + ' adulto' + (adultosElegidos > 1 ? 's' : '') +
      (ninosElegidos ? ' · ' + ninosElegidos + ' niño' + (ninosElegidos > 1 ? 's' : '') : '') +
      ' · ' + habitacionesElegidas + ' hab.';
    const resumenHome = adultosElegidos + ' Adulto' + (adultosElegidos > 1 ? 's' : '') +
      (ninosElegidos ? ' • ' + ninosElegidos + ' Niño' + (ninosElegidos > 1 ? 's' : '') : '') +
      ' • ' + habitacionesElegidas + ' Hab.';
    cont.innerHTML =
      '<div class="res-buscador">' +
      '<div class="field-box">' +
      '<div class="field-header"><span class="field-label">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>' +
      'Fechas de Estancia</span></div>' +
      '<div class="dates-row">' +
      '<div class="date-cell"><input id="buscaEntrada" class="date-input" type="date" aria-label="Fecha de entrada" value="' + (entrada || '') + '" min="' + iso(hoy) + '"></div>' +
      '<div class="date-cell"><input id="buscaSalida" class="date-input" type="date" aria-label="Fecha de salida" value="' + (salida || '') + '" min="' + iso(hoy) + '"></div>' +
      '</div></div>' +
      '<div class="field-box" id="buscaHuespedesBox" style="margin-top:10px; display:none;">' +
      '<div class="field-header"><span class="field-label">' +
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>' +
      'Huéspedes y Habs.</span></div>' +
      '<button id="buscaTrigger" class="guest-trigger" type="button" aria-expanded="false">' +
      '<span id="buscaResumenTxt">' + resumenHome + '</span>' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9"/></svg>' +
      '</button>' +
      '<div id="buscaPop" class="guest-popover" role="dialog" aria-label="Seleccionar huéspedes y habitaciones">' +
      '<div class="stepper-row"><div><div class="stepper-title">Adultos</div><div class="stepper-sub">De 13 años en adelante</div></div>' +
      '<div class="stepper-controls"><button class="step-btn" data-campo="adultos" data-delta="-1" type="button">−</button><span id="valAdultos" class="step-val">' + adultosElegidos + '</span><button class="step-btn" data-campo="adultos" data-delta="1" type="button">+</button></div></div>' +
      '<div class="stepper-row"><div><div class="stepper-title">Niños</div><div class="stepper-sub">0 a 12 años</div></div>' +
      '<div class="stepper-controls"><button class="step-btn" data-campo="ninos" data-delta="-1" type="button">−</button><span id="valNinos" class="step-val">' + ninosElegidos + '</span><button class="step-btn" data-campo="ninos" data-delta="1" type="button">+</button></div></div>' +
      '<div class="stepper-row"><div><div class="stepper-title">Habitaciones</div><div class="stepper-sub">Unidades independientes</div></div>' +
      '<div class="stepper-controls"><button class="step-btn" data-campo="habitaciones" data-delta="-1" type="button">−</button><span id="valHabitaciones" class="step-val">' + habitacionesElegidas + '</span><button class="step-btn" data-campo="habitaciones" data-delta="1" type="button">+</button></div></div>' +
      '<button id="buscaListo" class="popover-done" type="button">Aplicar Selección</button>' +
      '</div></div>' +
      (capacidadHotel ? '<div class="res-capacidad" id="resCapacidad"></div>' : '') +
      '</div>' +
      '<div class="res-nav"><button type="button" id="resAnt" aria-label="mes anterior">‹</button><strong>' + MESES[mes] + ' ' + anno + '</strong><button type="button" id="resSig" aria-label="mes siguiente">›</button></div>' +
      '<div class="res-cal">' + celdas + '</div>' +
      '<div class="res-leyenda"><span><span class="res-punto" style="background:rgba(180,60,50,0.4);"></span>cupo lleno</span><span><span class="res-punto" style="background:rgba(230,126,34,0.85);"></span>mis reservas</span><span><span class="res-punto" style="background:rgba(160,125,58,0.5);"></span>tu selección</span><span><span class="res-punto" style="background:var(--bg-card,#fff); border:1px solid rgba(0,0,0,0.15);"></span>disponible</span></div>' +
      '<div class="res-resumen" id="resResumen">Tocá el día de entrada y luego el de salida</div>' +
      '<button type="button" class="res-boton" id="resBoton" disabled>Confirmar reservación</button>';
    document.getElementById('resAnt').onclick = () => { mesVisto = new Date(anno, mes - 1, 1); cargarOcupados(); };
    document.getElementById('resSig').onclick = () => { mesVisto = new Date(anno, mes + 1, 1); cargarOcupados(); };

    // el buscador — escribir las fechas a mano mueve el mismo calendario
    const inE = document.getElementById('buscaEntrada');
    const inS = document.getElementById('buscaSalida');
    if (inE) inE.addEventListener('change', () => {
      if (!inE.value) return;
      entrada = inE.value;
      if (salida && salida <= entrada) salida = null;
      const f = new Date(entrada + 'T12:00:00');
      mesVisto = new Date(f.getFullYear(), f.getMonth(), 1);
      if (inS && inS.value && inS.value > entrada) salida = inS.value;
      pintar();
    });
    if (inS) inS.addEventListener('change', () => {
      if (!inS.value) return;
      if (entrada && inS.value > entrada) {
        salida = inS.value;
      } else if (!entrada) {
        entrada = inS.value;
        salida = null;
      }
      pintar();
    });

    // adultos, niños y habitaciones — la suma son las personas de la reserva
    const pop = document.getElementById('buscaPop');
    const trigger = document.getElementById('buscaTrigger');
    if (trigger) trigger.addEventListener('click', (ev) => {
      ev.stopPropagation();
      pop.classList.toggle('open');
      trigger.setAttribute('aria-expanded', pop.classList.contains('open') ? 'true' : 'false');
    });
    if (pop) {
      pop.addEventListener('click', (ev) => ev.stopPropagation());
      pop.querySelectorAll('button[data-campo]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const campo = btn.dataset.campo;
          const delta = parseInt(btn.dataset.delta, 10);
          // el tope es el cupo real de las fechas elegidas — nunca mas de lo que cabe (orden 2026-12-14)
          const tope = lugaresLibres() || capacidadHotel || 30;
          const otrosYa = adultosElegidos + ninosElegidos;
          if (campo === 'adultos') adultosElegidos = Math.max(1, Math.min(tope - ninosElegidos, adultosElegidos + delta));
          if (campo === 'ninos') ninosElegidos = Math.max(0, Math.min(tope - adultosElegidos, ninosElegidos + delta));
          if (delta > 0 && adultosElegidos + ninosElegidos >= tope && otrosYa >= tope) {
            modalExcesoCapacidad(tope);
          }
          if (campo === 'habitaciones') habitacionesElegidas = Math.max(1, Math.min(12, habitacionesElegidas + delta));
          personasElegidas = adultosElegidos + ninosElegidos;
          document.getElementById('valAdultos').textContent = adultosElegidos;
          document.getElementById('valNinos').textContent = ninosElegidos;
          document.getElementById('valHabitaciones').textContent = habitacionesElegidas;
          // resta viva del cupo — cada suma o resta de personas mueve el numero
          // de capacidad disponible al instante (orden literal 2026-12-21)
          pintarCapacidad();
        });
      });
      const listo = document.getElementById('buscaListo');
      if (listo) listo.addEventListener('click', () => {
        pop.classList.remove('open');
        personasElegidas = adultosElegidos + ninosElegidos;
        pintar();
      });
    }
    pintarCapacidad();
    cont.querySelectorAll('.res-dia[data-fecha]').forEach((el) => {
      el.addEventListener('click', () => {
        const reservaAqui = reservas.find((x) => el.dataset.fecha >= x.entrada && el.dataset.fecha < x.salida);
        // la gestion es prioritaria cuando el dia pertenece a una reserva gestionable —
        // asi el huesped siempre encuentra la suya aunque el cupo sea compartido
        if (reservaAqui && reservaAqui.gestionable) {
          abrirGestion(reservaAqui);
          return;
        }
        if (el.classList.contains('ocupado')) {
          // cupo lleno de reservas ajenas — solo el aviso, jamas los botones
          avisoTema('Cupo lleno en esos días', 'El comercio ya llegó a su capacidad máxima para esa fecha. Probá con otros días o con menos personas.');
          return;
        }
        elegir(el.dataset.fecha, el.classList.contains('pasado'));
      });
    });
    document.getElementById('resBoton').onclick = confirmar;
    if (estadoSesion === false) candadoReserva();
    actualizarResumen();
  }

  // cuantos lugares quedan en el rango elegido — el minimo de las noches.
  // las reservas viejas sin dato cuentan como dos, igual que en el servidor
  function lugaresLibres() {
    if (!capacidadHotel) return null;
    if (!entrada || !salida) return capacidadHotel;
    const nochesLibres = [];
    const fd = new Date(entrada + 'T12:00:00');
    const fh = new Date(salida + 'T12:00:00');
    while (fd < fh) {
      const clave = iso(fd);
      let usados = 0;
      reservas.forEach((x) => {
        if (clave >= x.entrada && clave < x.salida) {
          const pers = parseInt(x.personas, 10);
          usados += pers > 0 ? pers : 2;
        }
      });
      nochesLibres.push(Math.max(capacidadHotel - usados, 0));
      fd.setDate(fd.getDate() + 1);
    }
    return nochesLibres.length ? Math.min.apply(null, nochesLibres) : capacidadHotel;
  }

  function pintarCapacidad() {
    const caja = document.getElementById('resCapacidad');
    if (!caja || !capacidadHotel) return;
    const libres = lugaresLibres();
    const personas = adultosElegidos + ninosElegidos;
    if (entrada && salida) {
      // el contador resta al grupo elegido — lo que queda libre es despues de los tuyos
      const alcanza = libres >= personas;
      const quedan = Math.max(libres - personas, 0);
      caja.innerHTML = '<span class="res-cap-num" style="color:' + (alcanza ? '#4a7a3d' : '#c0392b') + ';">' + quedan + '</span>' +
        ' de ' + capacidadHotel + ' lugares libres en esas fechas para otros' +
        (alcanza ? '' : ' — no alcanza para ' + personas + ' persona' + (personas > 1 ? 's' : '') + ', solo hay ' + libres);
    } else {
      caja.innerHTML = 'cupo total del comercio: <span class="res-cap-num">' + capacidadHotel + '</span> personas';
    }
  }

  function elegir(fecha, bloqueado) {
    if (bloqueado) return;
    // interruptor — tocar el mismo dia de entrada lo apaga; tocar la salida la quita.
    // asi la persona activa y desactiva las veces que quiera (orden 2026-12-14)
    if (fecha === entrada && !salida) {
      entrada = null;
      if (window.narra) narra('reservacion', 'desactivaste la entrada');
      pintar();
      return;
    }
    if (entrada && salida && fecha === salida) {
      salida = null;
      if (window.narra) narra('reservacion', 'desactivaste la salida — la entrada sigue');
      pintar();
      return;
    }
    if (entrada && salida && fecha === entrada) {
      entrada = null;
      salida = null;
      if (window.narra) narra('reservacion', 'desactivaste todo el rango');
      pintar();
      return;
    }
    if (!entrada || (entrada && salida)) {
      entrada = fecha;
      salida = null;
      if (window.narra) narra('reservacion', 'elegiste la entrada: ' + fecha);
    } else if (fecha > entrada) {
      salida = fecha;
      if (window.narra) narra('reservacion', 'elegiste la salida: ' + fecha + ' — rango completo');
      if (modoGestion) {
        ejecutarCambioFechas();
        return;
      }
      pintar();
      resumenInmediato();
      return;
    } else {
      entrada = fecha;
      salida = null;
    }
    pintar();
  }

  // espacios libres por noche del rango — para la alerta dia por dia (orden 2026-12-14)
  function libresPorNoche() {
    const lista = [];
    if (!entrada || !salida) return lista;
    const fd = new Date(entrada + 'T12:00:00');
    const fh = new Date(salida + 'T12:00:00');
    while (fd < fh) {
      const clave = iso(fd);
      let usados = 0;
