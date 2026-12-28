
document.getElementById('formRegistro').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (window.narra) narra('registro', 'presionaste publicar — validando todos los campos');
  const form = e.target;
  const datos = {
    tipo: Array.from(form.querySelectorAll('input[name="tipo"]:checked')).map((x) => x.value).join(' · '),
    monedas: Array.from(form.querySelectorAll('input[name="monedas"]:checked')).map((x) => x.value),
    tipo_cambio: parseFloat((form.tipo_cambio && form.tipo_cambio.value) || 0) || 0,
    capacidad: parseInt((form.capacidad && form.capacidad.value) || 0, 10) || 0,
    nombre: tituloBonito(form.nombre.value.trim()),
    telefono: form.telefono ? form.telefono.value.replace(/\D/g, '') : '',
    ict: form.ict.value,
    descripcion: form.descripcion.value.trim(),
    provincia: form.provincia.value,
    canton: form.canton.value,
    direccion: form.direccion.value.trim(),
    maps: form.maps.value.trim(),
    waze: form.waze.value.trim(),
    como_llegar: form.como_llegar.value.trim(),
    precio_crc: parseInt(form.precio_crc.value, 10) || 0,
    precio_nino: parseInt((form.precio_nino && form.precio_nino.value) || '0', 10) || 0,
    precio_usd: Math.round((parseInt(form.precio_crc.value, 10) || 0) / tasaCambio()),
    comision: form.comision.value,
    comision_desc: (form.comision_desc && form.comision_desc.value.trim()) || '',
    pagos: Array.from(form.querySelectorAll('input[name="pagos"]:checked')).map((x) => x.value),
    cuentas: window._cuentasRegistro || [],
    cuenta_crc: ((window._cuentasRegistro || []).find((c) => c.moneda !== 'dolares') || {}).numero || '',
    cuenta_usd: ((window._cuentasRegistro || []).find((c) => c.moneda === 'dolares') || {}).numero || '',
    promos: window._promosRegistro || {},
    temporada_baja: {
      desde: form.baja_desde ? form.baja_desde.value : '',
      hasta: form.baja_hasta ? form.baja_hasta.value : '',
      precio: parseInt((form.precio_baja && form.precio_baja.value) || 0, 10) || 0,
    },
    temporada_alta: {
      desde: form.alta_desde ? form.alta_desde.value : '',
      hasta: form.alta_hasta ? form.alta_hasta.value : '',
      precio: parseInt((form.alta_precio && form.alta_precio.value) || 0, 10) || 0,
    },
    rangos: window._rangosRegistro || [],
    descuento: {
      activo: !!(form.descuento_activo && form.descuento_activo.checked),
      porcentaje: parseInt((form.descuento_pct && form.descuento_pct.value) || 0, 10) || 0,
    },
    enlace_pago: form.enlace_pago.value.trim(),
    sinpe_numero: form.sinpe_numero ? form.sinpe_numero.value.trim() : '',
    cuenta_crc: form.cuenta_crc ? form.cuenta_crc.value.trim() : '',
    cuenta_usd: form.cuenta_usd ? form.cuenta_usd.value.trim() : '',
    pagos_publicos: form.pagos_publicos ? form.pagos_publicos.value : 'si',
    filtros: Array.from(form.querySelectorAll('input[name="filtros"]:checked')).map((x) => x.value),
    amenidades: Array.from(form.querySelectorAll('input[name="amenidades"]:checked')).map((x) => x.value),
    // normas del establecimiento — las ve el huesped en la tarjeta y antes de reservar (orden 2026-12-14)
    normas: {
      sin_tabaco: !!(form.norma_tabaco && form.norma_tabaco.checked),
      sin_alcohol: !!(form.norma_alcohol && form.norma_alcohol.checked),
      sin_drogas: !!(form.norma_drogas && form.norma_drogas.checked),
      sin_mascotas: !!(form.norma_mascotas && form.norma_mascotas.checked),
      sin_fiestas: !!(form.norma_fiestas && form.norma_fiestas.checked),
      silencio_desde: form.norma_silencio_hora ? form.norma_silencio_hora.value : '',
      extra: form.norma_extra ? form.norma_extra.value.trim().slice(0, 1200) : '',
    },
    habitaciones: {
      single: parseInt(form.hab_single.value, 10) || 0,
      doble: parseInt(form.hab_doble.value, 10) || 0,
      triple: parseInt(form.hab_triple.value, 10) || 0,
      cuadruple: parseInt(form.hab_cuadruple.value, 10) || 0,
      quintuple: parseInt(form.hab_quintuple.value, 10) || 0,
      sextuple: parseInt(form.hab_sextuple.value, 10) || 0,
      personalizadas: (typeof leerPersonalizadas === 'function' ? leerPersonalizadas('bloqueHabitaciones') : []),
    },
    camas: Array.from(form.querySelectorAll('input[name="camas"]:checked')).map((x) => x.value),
    // camping y glamping — cantidades por personas y colchon, techo y electricidad (orden 2026-12-20)
    alojamiento_extra: (typeof leerAlojamientoExtra === 'function' ? leerAlojamientoExtra(form) : {}),
    horario: (() => {
      const dias = {};
      const control = {
        checkin: form.checkin ? form.checkin.value : '14:00',
        checkout: form.checkout ? form.checkout.value : '12:00',
      };
      ['lunes','martes','miercoles','jueves','viernes','sabado','domingo'].forEach((d) => {
        const abierto = form['dia_' + d] && form['dia_' + d].checked;
        dias[d] = abierto
          ? { abierto: true, apertura: form['apertura_' + d].value, cierre: form['cierre_' + d].value }
          : { abierto: false };
      });
      return {
        dias: dias,
        checkin: control.checkin,
        checkout: control.checkout,
        disponibilidad: Array.from(form.querySelectorAll('input[name="disponibilidad"]:checked')).map((x) => x.value),
        especiales: (typeof especialesFechas !== 'undefined' ? especialesFechas.slice() : []),
      };
    })(),
    lat: coordenadas.lat,
    lng: coordenadas.lng,
    fotos: fotosBase64,
    redes_sociales: (() => {
      const redes = {};
      ['facebook','instagram','tiktok','x','telegram','signal','whatsapp'].forEach((r) => {
        const marcada = form.querySelector('input[name="redes"][value="' + r + '"]');
        const campo = form['enlace_' + r];
        if (marcada && marcada.checked && campo && campo.value.trim()) redes[r] = campo.value.trim();
      });
      return redes;
    })(),
  };

  if (!datos.tipo) return avisoRegistro('Marcá al menos un tipo de alojamiento — podés marcar varios.', true);
  if (!datos.nombre) return avisoRegistro('El nombre del lugar es obligatorio.', true);
  const hayPin = typeof coordenadas !== 'undefined' && coordenadas && coordenadas.lat;
  if ((!datos.provincia || !datos.canton) && !hayPin) return avisoRegistro('Elegí provincia y cantón — o cargá la ubicación en el mapa con el enlace o el GPS y esos campos quedan opcionales.', true);
  if (datos.precio_crc < 1000) return avisoRegistro('El precio por noche debe ser al menos ₡1.000.', true);
  if (!datos.pagos.length) return avisoRegistro('Marcá al menos un método de pago.', true);
  const totalHab = Object.values(datos.habitaciones).reduce((a, b) => a + b, 0);
  const ext = datos.alojamiento_extra || {};
  const sumaTiendas = (b) => b && b.aplica ? Object.values(b.tiendas || {}).reduce((x, y) => x + y, 0) : 0;
  if (!((ext.habitaciones_aplica !== false && totalHab > 0) || sumaTiendas(ext.camping) > 0 || sumaTiendas(ext.glamping) > 0)) return avisoRegistro('Indicá al menos una habitación, tienda de campaña o glamping disponible.', true);

  // primero la cuenta — sin sesion activa se crea y queda adentro de una vez
  if (!window._modoEdicion && !window._sesionRegistroActiva) {
    const ctaNombre = (form.cta_nombre && form.cta_nombre.value.trim()) || '';
    const ctaCorreo = (form.cta_correo && form.cta_correo.value.trim().toLowerCase()) || '';
    const ctaTelefono = (form.cta_telefono && form.cta_telefono.value.replace(/\D/g, '')) || '';
    const ctaPassword = (form.cta_password && form.cta_password.value) || '';
    const ctaPassword2 = (form.cta_password2 && form.cta_password2.value) || '';
    const ctaPin = (form.cta_pin && form.cta_pin.value.trim()) || '';
    if (!ctaNombre) return avisoRegistro('Tu nombre completo es obligatorio — va en la sección de tu cuenta.', true);
    if (!/@[^@\s]+\.[^@\s]+/.test(ctaCorreo)) return avisoRegistro('Escribí un correo electrónico válido en tu cuenta — con él ingresás después.', true);
    if (ctaTelefono.length < 8) return avisoRegistro('Tu teléfono personal necesita al menos 8 dígitos.', true);
    if (ctaPassword.length < 4) return avisoRegistro('La contraseña necesita mínimo 4 caracteres.', true);
    if (ctaPassword !== ctaPassword2) return avisoRegistro('Las contraseñas no coinciden — escribilas igualitas.', true);
    if (!/^[a-zA-Z0-9]{6}$/.test(ctaPin)) return avisoRegistro('El PIN de seguridad son exactamente 6 letras o números.', true);
    const ctaPin2 = (form.cta_pin2 && form.cta_pin2.value.trim()) || '';
    if (ctaPin !== ctaPin2) return avisoRegistro('Los PIN no coinciden — escribilos igualitos en las dos casillas.', true);
    try {
      const creacion = await fetch('/api/auth/registro', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          usuario: ctaCorreo,
          password: ctaPassword,
          pin: ctaPin,
          nombre: ctaNombre,
          telefono: ctaTelefono,
          correo: ctaCorreo,
          rol_deseado: 'anfitrion',
        }),
      });
      const resCuenta = await creacion.json();
      if (!resCuenta.ok) {
        if (creacion.status === 409) {
          return avisoRegistro('Ese correo ya tiene cuenta — ingresá primero desde el enlace de la sección de cuenta y volvé a publicar.', true);
        }
        return avisoRegistro(resCuenta.error || 'No se pudo crear tu cuenta — revisá los datos de la sección.', true);
      }
      // entrar de una vez — la estancia queda ligada a su dueño real
      const ingreso = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario: ctaCorreo, password: ctaPassword }),
      });
      const resIngreso = await ingreso.json();
      if (resIngreso.ok) window._sesionRegistroActiva = true;
    } catch (errCuenta) {
      return avisoRegistro('Error de conexión creando tu cuenta — intentá de nuevo.', true);
    }
  }

  try {
    const urlEnvio = window._modoEdicion
      ? '/api/propiedades/' + window._modoEdicion + '/editar'
      : '/api/propiedades/registro';
    const resp = await fetch(urlEnvio, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify((() => {
        // guardar por tarjeta — solo las llaves de la seccion pedida viajan (orden 2026-12-14)
        if (!window._llavesSeccionGuardando) return datos;
        const llaves = window._llavesSeccionGuardando;
        window._llavesSeccionGuardando = null;
        const filtrado = {};
        llaves.forEach((k) => { if (k in datos) filtrado[k] = datos[k]; });
        return filtrado;
      })()),
    });
    const res = await resp.json();
    if (res.ok) {
      if (window._modoEdicion) {
        avisoRegistro('Cambios guardados — tu estancia quedó actualizada.', false);
        // de vuelta a la tarjeta detalle de la estancia — se ve el resultado de una vez (orden 2026-12-14)
        setTimeout(() => { window.location.href = '/estancia/' + encodeURIComponent(window._modoEdicion); }, 900);
      } else {
        avisoRegistro('¡Estancia publicada y cuenta creada de una vez! Tu estancia está en revisión para aparecer en el catálogo — te llevo a tu perfil para verla.', false);
        if (window._limpiarBorradorRegistro) window._limpiarBorradorRegistro();
        form.reset();
        fotosBase64.length = 0;
        pintarPrevias();
        // de vuelta al perfil del usuario — ahi aparece la estancia recien creada (orden 2026-12-14)
        setTimeout(() => { window.location.href = '/perfil'; }, 1400);
      }
    } else {
      avisoRegistro(res.error || (window._modoEdicion ? 'No se pudieron guardar los cambios.' : 'No se pudo publicar.'), true);
    }
  } catch (err) {
    avisoRegistro('Error de conexión — intentá de nuevo.', true);
  }
});

// telefono solo digitos — bloquea guiones, espacios y letras mientras escriben
(function soloDigitos() {
  const campo = document.querySelector('input[name="telefono"]');
  if (!campo) return;
  campo.setAttribute('inputmode', 'numeric');
  campo.addEventListener('input', () => {
    const limpio = campo.value.replace(/\D/g, '');
    if (campo.value !== limpio) campo.value = limpio;
  });
})();

// constructor de multicuentas bancarias — banco primero, datos despues,
// y cada cuenta guardada aparece como tarjeta arriba del area de configuracion
window._cuentasRegistro = [];
(function () {
  const btnNueva = document.getElementById('btnNuevaCuenta');
  const bancoSel = document.getElementById('banco');
  const datosCuenta = document.getElementById('datosCuenta');
  const btnGuardar = document.getElementById('btnGuardarCuenta');
  const lista = document.getElementById('listaCuentas');
  if (!btnNueva || !bancoSel) return;

  window._renderCuentasRegistro = renderCuentas;
  function renderCuentas() {
    if (!lista) return;
    lista.innerHTML = window._cuentasRegistro.map((c, i) => {
      return '<div class="check-card" style="width:100%; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; padding:12px;">'
        + '<div><strong>' + c.banco + '</strong> — ' + (c.moneda === 'dolares' ? 'Dólares $' : 'Colones ₡') + '<br>'
        + '<span style="font-size:0.85rem; opacity:0.85;">' + c.numero + ' · ' + c.titular + '</span></div>'
        + '<button type="button" class="btn-quita-cuenta" data-indice="' + i + '" style="border:none; background:#a4443c; color:#fff; border-radius:10px; padding:7px 11px; cursor:pointer; font-weight:600;">Quitar</button>'
        + '</div>';
    }).join('');
    lista.querySelectorAll('.btn-quita-cuenta').forEach((b) => {
      b.addEventListener('click', () => {
        window._cuentasRegistro.splice(parseInt(b.dataset.indice, 10), 1);
        renderCuentas();
      });
    });
  }

  const modal = document.getElementById('modalCuenta');
  const btnCancelar = document.getElementById('btnCancelarCuenta');
  function cerrarModal() {
    modal.style.display = 'none';
    bancoSel.value = '';
    document.querySelectorAll('.btn-banco-opcion').forEach((b) => b.classList.remove('banco-elegido'));
    datosCuenta.style.display = 'none';
    document.getElementById('cuenta_numero').value = '';
    document.getElementById('cuenta_titular').value = '';
  }
  btnNueva.addEventListener('click', () => {
    modal.style.display = 'flex';
  });
  if (btnCancelar) btnCancelar.addEventListener('click', cerrarModal);
  modal.addEventListener('click', (ev) => { if (ev.target === modal) cerrarModal(); });
  // los bancos son botones — tocar uno lo selecciona y abre los datos de la cuenta
  const botonesBanco = document.querySelectorAll('.btn-banco-opcion');
  botonesBanco.forEach((boton) => {
    boton.addEventListener('click', () => {
      botonesBanco.forEach((b) => b.classList.remove('banco-elegido'));
      boton.classList.add('banco-elegido');
      bancoSel.value = boton.dataset.banco;
      datosCuenta.style.display = 'block';
      if (window.narra) narra('interfaz', 'elegiste el botón de ' + boton.dataset.banco + ' — ahora los datos de la cuenta');
    });
  });
  const btnX = document.getElementById('btnCierraModalCuenta');
  if (btnX) btnX.addEventListener('click', cerrarModal);
  btnGuardar.addEventListener('click', () => {
    const numero = (document.getElementById('cuenta_numero').value || '').trim();
    const titular = (document.getElementById('cuenta_titular').value || '').trim();
    const moneda = (document.querySelector('input[name="cuenta_moneda"]:checked') || {}).value || 'colones';
    if (!bancoSel.value || !numero || !titular) {
      if (typeof avisoRegistro === 'function') avisoRegistro('Completá banco, número de cuenta y titular antes de guardar.', true);
      return;
    }
    window._cuentasRegistro.push({ banco: bancoSel.value, numero: numero, titular: titular, moneda: moneda });
    if (window.narra) narra('interfaz', 'cuenta agregada: ' + bancoSel.value + ' — ' + moneda);
    cerrarModal();
    renderCuentas();
  });
})();

// descripcion del cargo — solo si cobra comision o cargos extra
(function () {
  const radios = document.querySelectorAll('input[name="comision"]');
  const campo = document.getElementById('campoDescComision');
  if (!radios.length || !campo) return;
  function revisar() {
    const si = document.querySelector('input[name="comision"][value="si"]');
    campo.style.display = si && si.checked ? 'block' : 'none';
  }
  radios.forEach((x) => x.addEventListener('change', revisar));
  revisar();
})();

// paso 4 — dos modos excluyentes: por enlace o manual — uno activo apaga al otro (orden 2026-12-20)
(function () {
  const btnEnlace = document.getElementById('btnModoEnlace'), btnManual = document.getElementById('btnModoManual'), btnGps = document.getElementById('btnModoGps');
  const bloqueEnlaces = document.getElementById('bloqueEnlaces'), bloqueManual = document.getElementById('bloqueManual'), bloqueGps = document.getElementById('bloqueGps');
  if (!btnEnlace || !btnManual || !bloqueEnlaces || !bloqueManual) return;
  const modos = [[btnEnlace, 'enlace', bloqueEnlaces], [btnManual, 'manual', bloqueManual], [btnGps, 'gps', bloqueGps]];
  function activar(modo) {
    modos.forEach(([btn, m, bloque]) => {
      if (bloque) bloque.style.display = modo === m ? 'block' : 'none';
      if (btn) { btn.style.opacity = modo === m ? '1' : '0.45'; btn.style.borderStyle = modo === m ? 'solid' : 'dashed'; }
    });
  }
  modos.forEach(([btn, m]) => { if (btn) btn.addEventListener('click', () => activar(m)); });
  // en edicion, el modo correcto se abre solo segun lo que ya tiene la estancia
  const tieneEnlaces = !!(((document.getElementById('maps') || {}).value || '').trim() || ((document.getElementById('waze') || {}).value || '').trim());
  const tieneManual = !!(((document.getElementById('provincia') || {}).value || '').trim() || ((document.getElementById('direccion') || {}).value || '').trim());
  if (tieneEnlaces) activar('enlace');
  else if (tieneManual) activar('manual');
})();

// el campo de tipo de cambio aparece al aceptar dolares — y el equivalente se recalcula
(function () {
  const monedasCheck = document.querySelectorAll('input[name="monedas"]');
  const campoTipo = document.getElementById('campoTipoCambio');
  const inputTipo = document.getElementById('tipo_cambio');
  if (!monedasCheck.length || !campoTipo) return;
  function revisar() {
    const dolares = Array.from(monedasCheck).some((c) => c.checked && c.value === 'dolares');
    campoTipo.style.display = dolares ? 'block' : 'none';
    // el equivalente en dolares tambien nace y muere con la etiqueta — nunca editable a mano
    const campoEquiv = document.getElementById('campoEquivalente');
    if (campoEquiv) campoEquiv.style.display = dolares ? 'block' : 'none';
  }
  monedasCheck.forEach((c) => c.addEventListener('change', revisar));
  if (inputTipo) {
    inputTipo.addEventListener('input', () => {
      const crc = parseInt((document.getElementById('precio_crc') || {}).value, 10) || 0;
      const vivo = document.getElementById('precio_usd');
      if (vivo) vivo.textContent = crc > 0 ? '$ ' + Math.round(crc / tasaCambio()).toLocaleString() + ' USD' : '$ —';
    });
  }
  revisar();
})();
