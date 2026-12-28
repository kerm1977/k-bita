
// lectora del paso 10 — camping y glamping con todo y sus condiciones (orden 2026-12-20)
function leerAlojamientoExtra(form) {
  const apagado = (id) => {
    const b = document.getElementById(id);
    return b && b.classList.contains('bloque-apagado');
  };
  const leer = (prefijo, bloqueId) => {
    if (apagado(bloqueId)) return { aplica: false };
    const tiendas = {};
    for (let n = 1; n <= 6; n++) {
      ['con', 'sin'].forEach((colchon) => {
        const campo = form.querySelector('input[name="' + prefijo + '_' + n + '_' + colchon + '"]');
        tiendas[n + '_' + colchon] = parseInt((campo && campo.value) || '0', 10) || 0;
      });
    }
    const lista = (nombre) => Array.from(form.querySelectorAll('input[name="' + nombre + '"]:checked')).map((x) => x.value);
    return { aplica: true, tiendas: tiendas, techo: lista(prefijo + '_techo'), electricidad: lista(prefijo + '_electricidad'), personalizadas: leerPersonalizadas(bloqueId) };
  };
  return {
    habitaciones_aplica: !apagado('bloqueHabitaciones'),
    camping: leer('camping', 'bloqueCamping'),
    glamping: leer('glamping', 'bloqueGlamping'),
  };
}
// ============================================================
// BLINDAJE — MODO EDICION Y GUARDADO (2026-12-14)
// Orden directa de Kenneth — INTOCABLE salvo orden que mencione el blindaje:
// 1. guardar por tarjeta: cada seccion del formulario de edicion tiene su propio
//    boton "Guardar esta seccion" que manda UNICAMENTE las llaves de esa tarjeta
//    (window._llavesSeccionGuardando) — el resto de los datos jamas se toca.
// 2. al guardar — tarjeta o completo — se vuelve al detalle de la estancia
//    (/estancia/<id>), nunca se queda en el formulario.
// 3. el tipo de alojamiento NO se edita; pin y contrasena solo por sus modales
//    con la credencial actual; ubicacion y mapa bloqueados tras TRES confirmaciones.
// 4. el servidor conserva cualquier campo que no venga en el cuerpo — lo ausente
//    no se borra ni se pone en nulo.
// ============================================================
// title case automatico — cada palabra con inicial mayuscula
function tituloBonito(texto) {
  const minusculas = ['de', 'del', 'la', 'las', 'los', 'el', 'en', 'y', 'con'];
  return texto.split(/\s+/).map((palabra, i) => {
    const base = palabra.toLowerCase();
    if (i > 0 && minusculas.includes(base)) return base;
    return base.charAt(0).toUpperCase() + base.slice(1);
  }).join(' ');
}

// registro del anfitrion — logica completa del formulario
const TASA_REFERENCIA = 515;
function tasaCambio() {
  const campo = document.getElementById('tipo_cambio');
  const valor = campo ? parseFloat(campo.value) : 0;
  return valor > 0 ? valor : TASA_REFERENCIA;
}
const fotosBase64 = [];

// provincias y cantones en cascada
(function initUbicacion() {
  const prov = document.getElementById('provincia');
  const cant = document.getElementById('canton');
  Object.keys(PROVINCIAS_CR).forEach((p) => {
    const op = document.createElement('option');
    op.value = p;
    op.textContent = p;
    prov.appendChild(op);
  });
  prov.addEventListener('change', () => {
    cant.innerHTML = '<option value="">Elegí el cantón...</option>';
    if (!prov.value) {
      cant.disabled = true;
      return;
    }
    cant.disabled = false;
    (PROVINCIAS_CR[prov.value] || []).forEach((c) => {
      const op = document.createElement('option');
      op.value = c;
      op.textContent = c;
      cant.appendChild(op);
    });
  });
})();

// conversion en vivo colones a dolares
document.getElementById('precio_crc').addEventListener('input', (e) => {
  const crc = parseInt(e.target.value, 10);
  const vivo = document.getElementById('precio_usd');
  vivo.textContent = crc > 0 ? '$ ' + Math.round(crc / tasaCambio()).toLocaleString() + ' USD' : '$ —';
});

// enlace de pasarela solo si se marca ese metodo
function togglesPagos() {
  const pasarela = document.querySelector('input[name="pagos"][value="pasarela"]');
  const sinpe = document.querySelector('input[name="pagos"][value="sinpe"]');
  const transferencia = document.querySelector('input[name="pagos"][value="transferencia"]');
  document.getElementById('campoPasarela').style.display = pasarela.checked ? 'block' : 'none';
  // las cuentas bancarias aplican a sinpe y a transferencia — cualquiera de los dos abre el bloque
  document.getElementById('camposSinpe').style.display = (sinpe.checked || (transferencia && transferencia.checked)) ? 'block' : 'none';
}

document.querySelectorAll('input[name="pagos"]').forEach((chk) => {
  chk.addEventListener('change', togglesPagos);
});
togglesPagos();


// modal de donaciones al elegir la imagen — con el halo pulsante del boton de
// consultas en vivo, una sola vez por carga de pagina (orden literal 2026-12-21)
window._donacionMostrada = false;
function mostrarModalDonacion() {
  if (window._donacionMostrada) return;
  window._donacionMostrada = true;
  const capa = document.createElement('div');
  capa.id = 'modalDonacion';
  capa.className = 'modal-donacion-capa';
  capa.innerHTML =
    '<div class="modal-donacion-caja">' +
    '<div class="modal-donacion-corazon">&#10084;</div>' +
    '<h3>Este sitio es gratuito y trabaja únicamente con donaciones</h3>' +
    '<p>Publicar estancias <strong>no cuesta nada</strong> y nadie te cobra comisiones. Si querés agradecer el trabajo de los desarrolladores que mantienen Kábita, podés donar <strong>desde ₡500 en adelante por cada mes</strong> — no por trámite — directo a los desarrolladores de este sitio.</p>' +
    '<p class="modal-donacion-sinpe">SINPE Móvil: <strong>8622-7500</strong></p>' +
    '<button type="button" class="btn-reserve modal-donacion-btn">Entendido — pura vida</button>' +
    '</div>';
  const cerrar = () => capa.remove();
  capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
  document.body.appendChild(capa);
  capa.querySelector('.modal-donacion-btn').addEventListener('click', cerrar);
}

// fotos — maximo 5, base64 con vista previa
document.getElementById('btnAgregarFotos').addEventListener('click', () => {
  document.getElementById('fotos').click();
});
document.getElementById('fotos').addEventListener('change', (e) => {
  // orden 2026-12-14: una sola foto — elegir otra la reemplaza
  const archivos = Array.from(e.target.files).slice(0, 1);
  if (archivos.length) mostrarModalDonacion();
  if (archivos.length && fotosBase64.length >= 1) fotosBase64.length = 0;
  archivos.forEach((archivo) => {
    const lector = new FileReader();
    lector.onload = () => {
      fotosBase64.push(lector.result);
      pintarPrevias();
    };
    lector.readAsDataURL(archivo);
  });
  e.target.value = '';
});

function pintarPrevias() {
  const grid = document.getElementById('vistaPrevia');
  grid.innerHTML = fotosBase64.map((f, i) =>
    '<div class="previa-item"><img src="' + f + '" alt="foto ' + (i + 1) + '">' +
    '<button type="button" onclick="quitarFoto(' + i + ')">✕</button></div>'
  ).join('');
}

function quitarFoto(i) {
  fotosBase64.splice(i, 1);
  pintarPrevias();
}

// la seccion de cuenta se esconde si ya hay sesion — sin sesion se crea de una vez con la estancia
window._sesionRegistroActiva = false;
(function _cuentaRegistroLista() {
  fetch('/api/v1/yo').then((r) => r.json()).then((d) => {
    const sec = document.getElementById('seccionCuenta');
    if (d.usuario) {
      window._sesionRegistroActiva = true;
      // con sesion la seccion se esconde en el registro nuevo — pero en administrar
      // (?editar=) es parte indispensable del formulario y jamas se esconde
      const esEdicion = !!new URLSearchParams(location.search).get('editar');
      if (sec && !esEdicion) sec.style.display = 'none';
      if (sec && esEdicion) sec.style.display = '';
    } else if (sec) {
      // sin sesion confirmada: se muestra — es indispensable para publicar
      sec.style.display = '';
    }
  }).catch(() => {
    // si no se pudo verificar, se muestra — nadie queda imposibilitado de publicar
    const sec = document.getElementById('seccionCuenta');
    if (sec) sec.style.display = '';
  });
  // login en linea — sin salir de la pagina: la seccion intercambia su contenido
  const enlaceLogin = document.getElementById('enlaceLoginInline');
  const bloqueLogin = document.getElementById('loginInline');
  const camposCuenta = Array.from(document.querySelectorAll('#seccionCuenta > .campo-doble'));
  if (enlaceLogin && bloqueLogin) {
    enlaceLogin.addEventListener('click', (ev) => {
      ev.preventDefault();
      camposCuenta.forEach((d) => { d.style.display = 'none'; });
      const nota = document.querySelector('#seccionCuenta .nota-cuenta');
      if (nota) nota.style.display = 'none';
      bloqueLogin.style.display = 'block';
      const correo = document.getElementById('li_correo');
      if (correo) setTimeout(() => correo.focus(), 60);
    });
    document.getElementById('volverCrearCuenta').addEventListener('click', (ev) => {
      ev.preventDefault();
      bloqueLogin.style.display = 'none';
      camposCuenta.forEach((d) => { d.style.display = ''; });
      const nota = document.querySelector('#seccionCuenta .nota-cuenta');
      if (nota) nota.style.display = '';
    });
    const intentarIngreso = async () => {
      const correo = document.getElementById('li_correo').value.trim().toLowerCase();
      const password = document.getElementById('li_password').value;
      const aviso = document.getElementById('loginInlineAviso');
      if (!correo || !password) {
        aviso.textContent = 'Escribí correo y contraseña.';
        aviso.style.color = '#a03c30';
        return;
      }
      aviso.textContent = 'Ingresando…';
      aviso.style.color = 'var(--text-secondary)';
      try {
        const ingreso = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ usuario: correo, password: password }),
        });
        const res = await ingreso.json();
        if (res.ok) {
          window._sesionRegistroActiva = true;
          const sec = document.getElementById('seccionCuenta');
          if (sec) {
            sec.style.transition = 'opacity 0.4s ease';
            sec.style.opacity = '0';
            setTimeout(() => { sec.style.display = 'none'; }, 420);
          }
          avisoRegistro('Sesión iniciada — tu estancia quedará ligada a tu cuenta. Completá el registro y publicá.', false);
        } else {
          aviso.textContent = res.error === 'credenciales invalidas' ? 'Correo o contraseña incorrectos — revisalos.' : (res.error || 'No se pudo ingresar.');
          aviso.style.color = '#a03c30';
        }
      } catch (err) {
        aviso.textContent = 'Sin conexión — intentá de nuevo.';
        aviso.style.color = '#a03c30';
      }
    };
    document.getElementById('btnLoginInline').addEventListener('click', intentarIngreso);
    document.getElementById('li_password').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); intentarIngreso(); }
    });
  }

  // telefono personal — solo digitos como el del comercio
  const campo = document.querySelector('input[name="cta_telefono"]');
  if (campo) {
    campo.addEventListener('input', () => {
      const limpio = campo.value.replace(/\D/g, '');
      if (campo.value !== limpio) campo.value = limpio;
    });
  }
})();

function avisoRegistro(texto, malo) {
  const fb = document.getElementById('registroFeedback');
  fb.textContent = texto;
  fb.classList.add('visible');
  fb.style.color = malo ? '#ff6b6b' : 'var(--accent-secondary)';
  fb.style.display = 'block';
}


// capacidad maxima calculada en vivo — la suma de personas de cada tipo de habitacion
(function () {
  const pesos = { hab_single: 1, hab_doble: 2, hab_triple: 3, hab_cuadruple: 4, hab_quintuple: 5, hab_sextuple: 6 };
  function recalcularCapacidad() {
    const form = document.getElementById('formRegistro');
    const caja = document.getElementById('capacidadCalculada');
    if (!form || !caja) return;
    let total = 0;
    const apagado = (id) => {
      const b = document.getElementById(id);
      return b && b.classList.contains('bloque-apagado');
    };
    if (!apagado('bloqueHabitaciones')) {
      Object.keys(pesos).forEach((nombre) => {
        const campo = form.querySelector('input[name="' + nombre + '"]');
        total += (parseInt((campo && campo.value) || '0', 10) || 0) * pesos[nombre];
      });
    }
    [['habitaciones', 'bloqueHabitaciones'], ['camping', 'bloqueCamping'], ['glamping', 'bloqueGlamping']].forEach(([prefijo, bloqueId]) => {
      if (apagado(bloqueId)) return;
      leerPersonalizadas(bloqueId).forEach((pers) => { total += pers.cantidad * pers.personas; });
      for (let n = 1; n <= 6; n++) {
        ['con', 'sin'].forEach((colchon) => {
          const campo = form.querySelector('input[name="' + prefijo + '_' + n + '_' + colchon + '"]');
          total += (parseInt((campo && campo.value) || '0', 10) || 0) * n;
        });
      }
    });
    if (total > 0) {
      caja.textContent = 'Capacidad máxima del comercio: ' + total + ' persona' + (total > 1 ? 's' : '') + ' — las reservas se controlan contra este cupo.';
      caja.style.display = '';
      // el campo capacidad queda sincronizado con lo declarado en habitaciones
      const campoCap = form.querySelector('input[name="capacidad"]');
      if (campoCap) campoCap.value = total;
    } else {
      caja.style.display = 'none';
    }
  }
  window._recalcularCapacidad = recalcularCapacidad;
  document.addEventListener('input', (ev) => {
    if (ev.target && (ev.target.name && /^(hab_|camping_|glamping_)/.test(ev.target.name) || ev.target.closest && ev.target.closest('.hab-fila-personalizada'))) recalcularCapacidad();
  });
  document.addEventListener('DOMContentLoaded', recalcularCapacidad);
  recalcularCapacidad();
})();

// triggers no aplica del paso 10 — cada bloque de alojamiento se enciende o se
// apaga entero: habitaciones, camping y glamping son independientes (orden 2026-12-20)
(function () {
  document.querySelectorAll('.trigger-noaplica').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bloque = document.getElementById(btn.dataset.bloque);
      if (!bloque) return;
      const apagado = bloque.classList.toggle('bloque-apagado');
      btn.textContent = apagado ? 'aplica' : 'no aplica';
      btn.classList.toggle('trigger-activo', !apagado);
      bloque.querySelectorAll('input').forEach((inp) => { inp.disabled = apagado; });
      if (typeof window._recalcularCapacidad === 'function') window._recalcularCapacidad();
    });
  });
})();

// volver atras inteligente — en edicion regresa a la estancia o a la ultima pagina (orden literal 2026-12-25)
(function volverAtrasInteligente() {
  const cablear = () => {
    const enlace = document.querySelector('.registro-volver');
    if (!enlace) return;
    const idEditar = new URLSearchParams(location.search).get('editar');
    if (idEditar) enlace.setAttribute('href', '/estancia/' + encodeURIComponent(idEditar));
    enlace.addEventListener('click', (ev) => {
      if (window.history.length > 1) { ev.preventDefault(); window.history.back(); }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cablear);
  else cablear();
})();
