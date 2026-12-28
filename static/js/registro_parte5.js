
// nueva estancia — dos vias del mismo flujo (orden 2026-12-14):
// a) con sesion activa: aviso de que la estancia nueva queda a su nombre, desde cero
// b) sin sesion: el correo conocido prellena al usuario y lo invita a ingresar primero
(function _flujoNuevaEstancia() {
  const modalSuave = (titulo, cuerpo, textoBoton, alCerrar) => {
    const capa = document.createElement('div');
    capa.style.cssText = 'position:fixed; inset:0; z-index:9999; background:rgba(20,15,8,0.55); display:flex; align-items:center; justify-content:center; padding:20px;';
    capa.innerHTML = '<div style="background:#fffdf8; border-radius:18px; max-width:420px; width:100%; padding:26px 24px; box-shadow:0 18px 60px rgba(0,0,0,0.35); text-align:center; border:1.5px solid rgba(160,125,58,0.35);">'
      + '<h3 style="margin:0 0 10px; color:#6b5320; font-size:1.15rem;">' + titulo + '</h3>'
      + '<p style="margin:0 0 18px; color:#5c5142; font-size:0.92rem; line-height:1.5;">' + cuerpo + '</p>'
      + '<button type="button" style="border:none; background:linear-gradient(135deg,#a07d3a,#d4af37); color:#fff; font-weight:800; border-radius:999px; padding:11px 28px; cursor:pointer; font-size:0.9rem; font-family:inherit; box-shadow:0 4px 14px rgba(160,125,58,0.4);">' + textoBoton + '</button>'
      + '</div>';
    document.body.appendChild(capa);
    const cerrar = () => { capa.remove(); if (alCerrar) alCerrar(); };
    capa.querySelector('button').addEventListener('click', cerrar);
    capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
  };

  if (!window._modoEdicion) {
    fetch('/api/v1/yo').then((r) => r.json()).then((d) => {
      if (!d.usuario) return;
      // con sesion: la estancia nace a su nombre — se lo confirmamos en modal suave
      modalSuave('Nueva estancia a tu nombre',
        'Vas a registrar una estancia completamente nueva — empezá de cero con su nombre, ubicación, foto y todo lo demás. Quedará ligada a tu cuenta — y si tenés otras estancias ya guardadas, aparecerá junto a ellas.',
        'Perfecto, empezar');
      // y arriba queda claro lo que ya tiene: una cuenta, muchas estancias (orden 2026-12-20)
      fetch('/api/v1/perfil').then((r2) => r2.json()).then((p) => {
        const caja = document.getElementById('avisoEstanciasPrevias');
        if (!caja) return;
        const mias = (p && (p.estancias || p.mias)) || [];
        if (mias.length) {
          const nombres = mias.map((e) => '<strong>' + (e.nombre || 'Sin nombre') + '</strong>').join(' · ');
          caja.innerHTML = '<p>Ya tenés registrada' + (mias.length > 1 ? 's' : '') + ': ' + nombres + '.<br>'
            + 'Podés crear una o muchas estancias bajo tu misma cuenta — dos, tres o las que querás — sin crear otra cuenta ni usar otro correo. Esta nueva aparecerá junto a ellas.</p>';
        } else {
          caja.innerHTML = '<p>Podés crear una o muchas estancias bajo tu misma cuenta — dos, tres o las que querás — sin crear otra cuenta ni usar otro correo.</p>';
        }
        caja.style.display = '';
        // cuota simbolica por estancia adicional — mil colones una sola vez por la segunda,
        // y mil mas por cada una nueva bajo el mismo perfil (orden literal 2026-12-21)
        if (mias.length >= 1) {
          const cuota = mias.length * 1000;
          const botonPublicar = document.querySelector('.registro-acciones button[type="submit"]');
          if (botonPublicar && !document.getElementById('avisoCuotaSimbolica')) {
            const nota = document.createElement('div');
            nota.id = 'avisoCuotaSimbolica';
            nota.className = 'guia-promo';
            nota.style.cssText = 'margin-bottom:12px; text-align:left;';
            nota.innerHTML = '<p><strong>Cuota simbólica de publicación.</strong> Esta es tu estancia N.º ' + (mias.length + 1) + ' — por cada estancia adicional bajo tu mismo perfil la cuota simbólica es de <strong>₡' + cuota.toLocaleString('es-CR') + '</strong> una sola vez, directo a los desarrolladores por SINPE Móvil <strong>8622-7500</strong>. Nada de comisiones ni cobros porcentuales — es solo un gesto simbólico que mantiene viva la plataforma.</p>';
            botonPublicar.parentElement.insertBefore(nota, botonPublicar);
          }
        }
      }).catch(() => {});
    }).catch(() => {});
  }

  // sin sesion: el correo conocido prellena y avisa — ingresar primero es el camino
  const ctaCorreo = document.getElementById('cta_correo');
  if (ctaCorreo) {
    let consultado = '';
    ctaCorreo.addEventListener('blur', () => {
      const correo = ctaCorreo.value.trim().toLowerCase();
      if (!/@[^@\s]+\.[^@\s]+/.test(correo) || correo === consultado) return;
      consultado = correo;
      fetch('/api/auth/existe?correo=' + encodeURIComponent(correo)).then((r) => r.json()).then((d) => {
        if (!d.existe) return;
        const ctaNombre = document.getElementById('cta_nombre');
        const ctaTelefono = document.getElementById('cta_telefono');
        if (ctaNombre && !ctaNombre.value.trim() && d.nombre) ctaNombre.value = d.nombre;
        if (ctaTelefono && !ctaTelefono.value.trim() && d.telefono) ctaTelefono.value = d.telefono;
        modalSuave('Este correo ya tiene cuenta',
          'Si lo que querés es crear una <strong>nueva estancia</strong> a tu nombre, ingresá primero con tu correo y contraseña — la estancia nueva queda ligada a tu cuenta — y si tenés otras guardadas, aparecerá junto a ellas. También podés hacerlo desde tu perfil.',
          'Ingresar a mi cuenta', () => {
            const enlace = document.getElementById('enlaceLoginInline');
            if (enlace) { enlace.click(); enlace.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
          });
      }).catch(() => {});
    });
  }
})();

// modo embebido — el formulario dentro del modal de seccion muestra SOLO esa seccion
// con su boton de guardar, centrada horizontal y vertical. nada de encabezado,
// cuenta ni boton global (orden 2026-12-14 — blindado)
(function modoEmbebido() {
  const params = new URLSearchParams(location.search);
  if (!params.get('embebido')) return;
  // mismo mapeo que usa el aterrizaje del formulario — una sola fuente de verdad
  const mapasEmb = {
    tipo: /Qué es tu alojamiento/i,
    instalaciones: /Información de las instalaciones/i,
    ubicacion: /Dónde está/i,
    mapa: /Ubicación exacta en el mapa/i,
    precios: /Precios y pagos/i,
    temporada: /temporada|promo/i,
    horario: /Horario de atención/i,
    habitaciones: /Habitaciones y camas/i,
    amenidades: /Accesibilidad y amenidades/i,
    redes: /Redes sociales/i,
    foto: /Foto de tu estancia/i,
  };
  const aplicar = () => {
    document.body.classList.add('modo-embebido');
    const seccionBuscada = (params.get('seccion') || '').trim();
    // ubicar el elemento de la seccion pedida — normas vive en .normas-bloque
    let destino = null;
    if (seccionBuscada === 'normas') {
      destino = document.querySelector('.normas-bloque');
    }
    if (!destino && mapasEmb[seccionBuscada]) {
      document.querySelectorAll('h2, .grupo-titulo').forEach((el) => {
        if (!destino && mapasEmb[seccionBuscada].test(el.textContent)) destino = el;
      });
    }
    const seccionVisible = destino ? (destino.closest('.registro-seccion') || destino) : null;
    // esconder todas las secciones que no son la pedida
    document.querySelectorAll('.registro-seccion').forEach((sec) => {
      if (sec === seccionVisible || (seccionVisible && sec.contains(seccionVisible))) {
        sec.style.display = '';
        sec.classList.add('colapsable-abierto');
      } else {
        sec.style.display = 'none';
      }
    });
    // lo que esta fuera de toda seccion tambien se esconde — encabezado, cuenta, acciones
    const header = document.querySelector('.registro-header');
    if (header) header.style.display = 'none';
    const cuenta = document.getElementById('seccionCuenta');
    if (cuenta) cuenta.style.display = 'none';
    const acciones = document.querySelector('.registro-acciones');
    if (acciones) acciones.style.display = 'none';
    // centrado horizontal y vertical perfecto dentro del modal (blindado)
    const wrap = document.querySelector('.registro-wrap');
    if (wrap) {
      wrap.style.padding = '12px';
      wrap.style.maxWidth = '100%';
      wrap.style.margin = '0 auto';
      wrap.style.minHeight = '100vh';
      wrap.style.display = 'flex';
      wrap.style.flexDirection = 'column';
      wrap.style.justifyContent = 'center';
      wrap.style.alignItems = 'center';
    }
    if (seccionVisible) {
      seccionVisible.style.width = '100%';
      seccionVisible.style.maxWidth = '640px';
      seccionVisible.style.margin = '0 auto';
    }
    document.body.style.background = 'transparent';
    document.documentElement.style.background = 'transparent';
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(aplicar, 60));
  } else {
    setTimeout(aplicar, 60);
  }
  // las secciones tardan en pintarse en edicion — pases extra hasta lograrlo
  setTimeout(aplicar, 700);
  setTimeout(aplicar, 1600);
  setTimeout(aplicar, 2800);
})();

// triple confirmacion para cambiar el tipo de alojamiento en edicion — la importancia
// del cambio se advierte tres veces antes de soltarlo (orden explicita 2026-12-19)
(function tripleConfirmacionTipo() {
  if (!window._modoEdicion) return;
  const radios = Array.from(document.querySelectorAll('input[name="tipo"]'));
  if (!radios.length) return;
  const original = (radios.find((r) => r.checked) || {}).value || '';
  radios.forEach((radio) => {
    radio.addEventListener('change', (ev) => {
      if (!ev.isTrusted) return;
      if (!radio.checked || radio.value === original) return;
      const pasos = [
        'El tipo de alojamiento define <strong>como te encuentran los huespedes</strong> — cabina, hotel, glamping y demas se filtran por separado. ¿Estás seguro de que querés cambiarlo?',
        'Cambiar el tipo modifica <strong>la informacion central de tu comercio</strong> y como se presenta en toda la plataforma. ¿Realmente querés continuar?',
        '<strong>Última confirmación</strong> — este cambio es importante y queda visible de inmediato. ¿Confirmás que el tipo de alojamiento debe cambiar?',
      ];
      let paso = 0;
      const viejoM = document.getElementById('modalTipoConfirm');
      if (viejoM) viejoM.remove();
      const fondo = document.createElement('div');
      fondo.id = 'modalTipoConfirm';
      fondo.className = 'modal-backdrop open';
      document.body.appendChild(fondo);
      const revertir = () => {
        radios.forEach((r) => { r.checked = r.value === original; });
        const tarjetaOriginal = radios.find((r) => r.value === original);
        if (tarjetaOriginal) tarjetaOriginal.dispatchEvent(new Event('change', { bubbles: true }));
        fondo.remove();
      };
      const pintarPaso = () => {
        fondo.innerHTML =
          '<div class="modal-card" style="max-width:400px;">' +
          '<div class="modal-content" style="padding:22px; text-align:center;">' +
          '<h3 class="reporte-titulo" style="font-size:1rem;">Advertencia ' + (paso + 1) + ' de 3 — cambiar tipo de alojamiento</h3>' +
          '<p class="reporte-nota" style="font-size:0.92rem; margin-top:10px; line-height:1.55;">' + pasos[paso] + '</p>' +
          '<div style="display:flex; gap:8px; margin-top:16px;">' +
          '<button type="button" id="tipoSi" class="res-boton" style="margin:0; flex:1; background:#a03c30;">Sí, continúo</button>' +
          '<button type="button" id="tipoNo" class="res-boton" style="margin:0; flex:1; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Cancelar</button>' +
          '</div></div></div>';
        fondo.querySelector('#tipoSi').addEventListener('click', () => {
          paso += 1;
          if (paso >= pasos.length) {
            fondo.remove();
            return; // la seleccion nueva se queda — sobrevivio las tres advertencias
          }
          pintarPaso();
        });
        fondo.querySelector('#tipoNo').addEventListener('click', revertir);
      };
      pintarPaso();
    }, true);
  });
})();
