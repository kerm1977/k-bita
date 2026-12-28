
// recojo aeropuerto — nota de coordinacion inmediata al marcarla (nunca alerts nativos)
document.addEventListener('change', (ev) => {
  if (ev.target && ev.target.name === 'amenidades' && ev.target.value === 'recojo_aeropuerto') {
    let nota = document.getElementById('notaAeropuerto');
    if (ev.target.checked) {
      if (!nota) {
        nota = document.createElement('div');
        nota.id = 'notaAeropuerto';
        nota.className = 'nota-coordinacion';
        nota.innerHTML = '<strong>Coordinación del traslado:</strong> tus huéspedes deberán comunicarse contigo días antes para coordinar el recojo desde el aeropuerto — y si también necesitan ser entregados de vuelta. Este aviso aparecerá en tu página de detalles.';
        const card = ev.target.closest('.check-card');
        if (card && card.parentNode) card.parentNode.insertBefore(nota, card.nextSibling);
      }
    } else if (nota) {
      nota.remove();
    }
  }
});


// acordeon de secciones colapsables — abrir una colapsa las demas automaticamente.
// una sola clase manda: .colapsable-abierto en la seccion. el css obedece, sin tri-estados
(function () {
  function alternarSeccion(h2) {
    const seccion = h2.closest('.registro-seccion');
    if (!seccion) return;
    const estabaAbierto = seccion.classList.contains('colapsable-abierto');
    document.querySelectorAll('.registro-seccion.colapsable-abierto').forEach((s) => s.classList.remove('colapsable-abierto'));
    document.querySelectorAll('.h2-colapsable.abierto').forEach((x) => x.classList.remove('abierto'));
    if (!estabaAbierto) {
      seccion.classList.add('colapsable-abierto');
      h2.classList.add('abierto');
      if (window.narra) window.narra('interfaz', 'sección abierta: ' + h2.textContent.trim().slice(0, 40) + ' — las demás se colapsaron');
    }
  }
  function cablearAcordeon() {
    document.querySelectorAll('.h2-colapsable').forEach((h2) => {
      if (h2.dataset.acordeonCableado) return;
      h2.dataset.acordeonCableado = '1';
      h2.addEventListener('click', () => alternarSeccion(h2));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cablearAcordeon);
  else cablearAcordeon();
})();


// ============================================================================
// MODO EDICION — administrar una estancia propia (orden directa 2026-12-14)
// con ?editar=<id> el formulario se precarga con los datos de la estancia, el
// titulo cambia a administracion y publicar guarda la edicion en vez de crear
// ============================================================================
(function modoEdicion() {
  const idEditar = new URLSearchParams(location.search).get('editar');
  if (!idEditar) return;
  window._modoEdicion = idEditar;

  const h1 = document.querySelector('h1');
  if (h1) h1.innerHTML = 'Administra tu <em>sitio</em>';
  // la frase de promocionate no aplica aqui — en administrar va la explicacion
  // de la seccion con la apariencia de cita de las guias (orden 2026-12-21)
  const introRegistro = document.querySelector('.registro-header > p');
  if (introRegistro) introRegistro.style.display = 'none';
  const cabeza = h1 && h1.parentElement;
  if (cabeza && !document.getElementById('notaEdicion')) {
    const nota = document.createElement('div');
    nota.id = 'notaEdicion';
    nota.className = 'guia-promo';
    nota.style.cssText = 'margin-top:12px; text-align:left;';
    nota.innerHTML = '<p><strong>Aquí mismo se modifica todo</strong> — la cuenta de anfitrión, el alojamiento y su tipo, la información de instalaciones, dónde está y la ubicación exacta en el mapa, precios y pagos, promociones y temporadas, horarios, habitaciones, amenidades, redes y fotos.</p>'
      + '<p>Editás lo que necesités y los cambios se guardan sobre tu estancia ya publicada.</p>';
    cabeza.appendChild(nota);
  }
  // la seccion de cuenta se despliega identica al registro pero con los datos llenos —
  // el correo jamas se edita porque ese ES la cuenta; pin y clave salen enmascarados
  // porque se guardan cifrados y no se pueden recuperar (orden explicita 2026-12-19)
  const sec = document.getElementById('seccionCuenta');
  if (sec) {
    sec.style.display = '';
    fetch('/api/v1/yo').then((r) => r.json()).then((yo) => {
      const form = document.getElementById('formRegistro');
      if (!form) return;
      const ponerCta = (nombre, valor, soloLectura) => {
        const el = form.querySelector('[name="' + nombre + '"]');
        if (!el) return;
        if (valor) el.value = valor;
        if (soloLectura) {
          el.readOnly = true;
          el.style.opacity = '0.65';
          el.style.pointerEvents = 'none';
        }
      };
      ponerCta('cta_nombre', yo.nombre || '', false);
      ponerCta('cta_correo', yo.usuario || '', true);
      ponerCta('cta_telefono', yo.telefono || '', false);
      ['cta_pin', 'cta_pin2', 'cta_password', 'cta_password2'].forEach((nombre) => {
        const el = form.querySelector('[name="' + nombre + '"]');
        if (!el) return;
        el.value = '••••••';
        el.type = 'text';
        el.readOnly = true;
        el.style.opacity = '0.65';
      });
      const notaCta = document.createElement('p');
      notaCta.className = 'nota-campo';
      notaCta.textContent = 'El correo no se puede cambiar porque ese ES la cuenta. Para cambiar PIN o contraseña usá la sección de seguridad de tu cuenta más abajo.';
      const camposCta = sec.querySelector('.campo, form');
      sec.appendChild(notaCta);
    }).catch(() => {});
  }

  const botonPublicar = document.querySelector('#formRegistro button[type="submit"], #btnPublicar');
  if (botonPublicar) botonPublicar.textContent = 'Guardar cambios';

  fetch('/api/v1/estancias/' + encodeURIComponent(idEditar))
    .then((r) => r.json())
    .then((d) => {
      const p = d && d.estancia;
      const form = document.getElementById('formRegistro');
      if (!p || !form) return;

      const poner = (nombre, valor) => {
        if (valor === undefined || valor === null || valor === '') return;
        const el = form.querySelector('[name="' + nombre + '"]');
        if (!el) return;
        el.value = valor;
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const marcar = (nombre, valores) => {
        (valores || []).forEach((v) => {
          const el = form.querySelector('input[name="' + nombre + '"][value="' + v + '"]');
          if (el && !el.checked) {
            el.checked = true;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        });
      };

      // ubicacion en cascada — provincia primero, el canton despues de poblar
      if (p.provincia) {
        poner('provincia', p.provincia);
        setTimeout(() => { if (p.canton) poner('canton', p.canton); }, 60);
      }
      // tipo multiseleccion — el valor guardado puede traer varios unidos con ' · '
      (String(p.tipo || '').split(' · ').filter(Boolean)).forEach((t) => {
        const caja = form.querySelector('input[name="tipo"][value="' + t + '"]');
        if (caja && !caja.checked) {
          caja.checked = true;
          caja.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
      poner('nombre', p.nombre);
      poner('telefono', p.telefono);
      poner('ict', p.ict);
      poner('descripcion', p.descripcion);
      poner('direccion', p.direccion);
      poner('maps', p.maps);
      poner('waze', p.waze);
      poner('como_llegar', p.como_llegar);
      poner('precio_crc', p.precio_crc);
      poner('precio_nino', p.precio_nino);
      poner('comision', p.comision);
      poner('capacidad', p.capacidad);
      poner('enlace_pago', p.enlace_pago);
      poner('sinpe_numero', p.sinpe_numero);
      poner('cuenta_crc', p.cuenta_crc);
      poner('cuenta_usd', p.cuenta_usd);
      poner('pagos_publicos', p.pagos_publicos);

      marcar('pagos', p.pagos);
      marcar('filtros', p.filtros);
      marcar('amenidades', p.amenidades);
      marcar('camas', p.camas);

      // opciones personalizadas — las filas vuelven tal como se guardaron (orden 2026-12-21)
      if (typeof crearFilaPersonalizada === 'function') {
        const zonasPrefill = [
          ['hab', 'bloqueHabitaciones', ((p.habitaciones || {}).personalizadas || [])],
          ['camping', 'bloqueCamping', (((p.alojamiento_extra || {}).camping || {}).personalizadas || [])],
          ['glamping', 'bloqueGlamping', (((p.alojamiento_extra || {}).glamping || {}).personalizadas || [])],
        ];
        zonasPrefill.forEach(([zona, bloqueId, lista]) => {
          const zonaDiv = document.querySelector('.hab-personalizadas[data-zona="' + zona + '"]');
          if (!zonaDiv || !lista.length) return;
          lista.forEach((pers) => zonaDiv.appendChild(crearFilaPersonalizada(zona, pers)));
        });
      }

      // habitaciones por tipo — recalculan la capacidad en vivo
      const habs = p.habitaciones || {};
      ['single','doble','triple','cuadruple','quintuple','sextuple'].forEach((tipoHab) => {
        if (habs[tipoHab]) poner('hab_' + tipoHab, habs[tipoHab]);
      });

      // temporadas y descuento
      const baja = p.temporada_baja || {};
      poner('baja_desde', baja.desde);
      poner('baja_hasta', baja.hasta);
      poner('precio_baja', baja.precio);
      const alta = p.temporada_alta || {};
      poner('alta_desde', alta.desde);
      poner('alta_hasta', alta.hasta);
      poner('alta_precio', alta.precio);
      const desc = p.descuento || {};
      if (desc.activo) {
        const chk = form.querySelector('[name="descuento_activo"]');
        if (chk) { chk.checked = true; chk.dispatchEvent(new Event('change', { bubbles: true })); }
      }
      poner('descuento_pct', desc.porcentaje);

      // normas del establecimiento
      const normas = p.normas || {};
      ['tabaco','alcohol','drogas','mascotas','fiestas'].forEach((n) => {
        if (normas['sin_' + n]) {
          const chk = form.querySelector('[name="norma_' + n + '"]');
          if (chk) chk.checked = true;
        }
      });
      poner('norma_silencio_hora', normas.silencio_desde);
      if (normas.extra && typeof window._precargarNormaExtra === 'function') window._precargarNormaExtra(normas.extra);
      else poner('norma_extra', normas.extra);

      // horario — dias abiertos con sus horas, checkin y checkout
      const horario = p.horario || {};
      if (horario.checkin) poner('checkin', horario.checkin);
      if (horario.checkout) poner('checkout', horario.checkout);
      const dias = horario.dias || {};
      ['lunes','martes','miercoles','jueves','viernes','sabado','domingo'].forEach((dia) => {
        const info = dias[dia];
        if (!info || !info.abierto) return;
        const chk = form.querySelector('[name="dia_' + dia + '"]');
        if (chk) { chk.checked = true; chk.dispatchEvent(new Event('change', { bubbles: true })); }
        poner('apertura_' + dia, info.apertura);
        poner('cierre_' + dia, info.cierre);
      });
      marcar('disponibilidad', horario.disponibilidad);

      // redes sociales — casilla marcada y su enlace
      const redes = p.redes_sociales || {};
      Object.keys(redes).forEach((red) => {
        const chk = form.querySelector('input[name="redes"][value="' + red + '"]');
        if (chk && !chk.checked) { chk.checked = true; chk.dispatchEvent(new Event('change', { bubbles: true })); }
        poner('enlace_' + red, redes[red]);
      });

      // ubicacion exacta — el pin del registro original vuelve a verse en el mapa
      // de la edicion, fijo como siempre: solo se mueve tocando el pin y confirmando
      // dos veces, que es el boton de modificar ubicacion (orden 2026-12-21)
      const latP = parseFloat(p.lat);
      const lngP = parseFloat(p.lng);
      if (isFinite(latP) && isFinite(lngP) && (latP || lngP)) {
        const plantarPinEdicion = (vez) => {
          if (typeof ponerPinRegistro === 'function' && typeof mapaRegistro !== 'undefined' && mapaRegistro) {
            ponerPinRegistro(latP, lngP, 'Tu ubicación registrada — el pin está fijo; tocá el pin y confirmá si necesitás moverlo');
            try { mapaRegistro.flyTo({ center: [lngP, latP], zoom: Math.max(mapaRegistro.getZoom() || 7, 13) }); } catch (eFly) {}
          } else if (vez < 40) {
            setTimeout(() => plantarPinEdicion(vez + 1), 450);
          }
        };
        plantarPinEdicion(0);
      }

      // cuentas bancarias — reconstruye las tarjetas del constructor
      if (Array.isArray(p.cuentas) && p.cuentas.length) {
        window._cuentasRegistro = p.cuentas.slice();
        if (typeof window._renderCuentasRegistro === 'function') window._renderCuentasRegistro();
      }
    })
    .catch(() => { /* si falla la precarga el formulario queda en blanco — no se rompe nada */ });
})();


// ============================================================================
// mini editor de instrucciones adicionales — what you see is what you get con
// negrita, cursiva, subrayado y listas; el html se limpia a una lista blanca
// antes de guardar (orden directa 2026-12-14)
// ============================================================================
function limpiarHtmlNormas(html) {
  const permitidas = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, UL: 1, OL: 1, LI: 1, P: 1, DIV: 1 };
  const caja = document.createElement('div');
  caja.innerHTML = html || '';
  (function limpiar(nodo) {
    Array.from(nodo.children).forEach((el) => {
      if (!permitidas[el.tagName]) {
        // etiqueta no permitida — se conserva solo su texto, jamas su codigo
        el.replaceWith(document.createTextNode(el.textContent));
        return;
      }
      Array.from(el.attributes).forEach((at) => el.removeAttribute(at.name));
      limpiar(el);
    });
  })(caja);
  return caja.innerHTML.slice(0, 2400);
}
(function miniEditorNormas() {
  const area = document.getElementById('normaExtraEditor');
  const oculto = document.getElementById('normaExtraOculto');
  if (!area || !oculto) return;
  const sincronizar = () => { oculto.value = limpiarHtmlNormas(area.innerHTML); };
  document.querySelectorAll('.mini-editor-barra button').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.preventDefault();
      area.focus();
      document.execCommand(btn.dataset.fmt, false, null);
      sincronizar();
    });
  });
  area.addEventListener('input', sincronizar);
  area.addEventListener('blur', sincronizar);
  // en modo edicion el contenido guardado se precarga en el editor
  window._precargarNormaExtra = function (html) {
    if (!html) return;
    area.innerHTML = limpiarHtmlNormas(html);
    sincronizar();
  };
})();
