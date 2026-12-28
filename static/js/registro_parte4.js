

// ============================================================================
// MODO EDICION — SEGURIDAD Y BLOQUEOS (orden directa 2026-12-14)
//  1. el tipo de alojamiento NO se puede cambiar — hoy hotel, mañana cabañas, jamas
//  2. botones modificar PIN y cambiar contrasena — modales con actual + nueva +
//     verificar; la contrasena lleva ojito, el pin no
//  3. la ubicacion y el mapa quedan bloqueados — solo se habilitan tras TRES
//     confirmaciones de advertencia: un lugar no cambia de posicionamiento
//  4. con &seccion= el formulario aterriza exactamente en esa seccion
// ============================================================================
(function seguridadEdicion() {
  if (!window._modoEdicion) return;

  // --- 1) tipo de alojamiento EDITABLE — orden explicita 2026-12-19: absolutamente
  // todo se puede modificar, inclusive pasar de cabina a hotel o lo que sea ---
  document.querySelectorAll('input[name="tipo"]').forEach((r) => { r.disabled = false; });
  document.querySelectorAll('.tipo-card').forEach((c) => {
    c.style.opacity = '';
    c.style.pointerEvents = '';
  });
  const notaVieja = document.getElementById('notaTipoBloqueado');
  if (notaVieja) notaVieja.remove();

  // --- 3) ubicacion y mapa bloqueados tras triple confirmacion ---
  function bloquearUbicacion() {
    ['provincia', 'canton', 'direccion', 'maps', 'waze'].forEach((n) => {
      const el = document.querySelector('[name="' + n + '"]');
      if (el) el.disabled = true;
    });
    ['btnModoEnlace', 'btnModoManual', 'btnModoGps', 'btnCargarEnlace', 'btnUbicacionActual'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.disabled = true; el.style.opacity = '0.5'; el.style.pointerEvents = 'none'; }
    });
    document.querySelectorAll('h2').forEach((h) => {
      if ((/Dónde está/i.test(h.textContent) || /Ubicación exacta en el mapa/i.test(h.textContent)) && !h.parentElement.querySelector('.aviso-ubi-bloqueada')) {
        const aviso = document.createElement('div');
        aviso.className = 'aviso-ubi-bloqueada';
        aviso.style.cssText = 'display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; background:rgba(160,125,58,0.08); border:1.5px solid rgba(160,125,58,0.3); border-radius:12px; padding:10px 14px; margin:8px 0;';
        aviso.innerHTML =
          '<span style="font-size:0.83rem; color:var(--text-secondary,#8a7c68);">La ubicación está protegida — un lugar no cambia de posicionamiento.</span>' +
          '<button type="button" class="btnDesbloquearUbi" style="border:1.5px solid rgba(160,125,58,0.5); background:var(--bg-card,#fff); color:var(--accent-secondary,#a07d3a); font-weight:700; border-radius:999px; padding:7px 14px; cursor:pointer; font-family:inherit; font-size:0.82rem;">Modificar ubicación</button>';
        h.parentElement.insertBefore(aviso, h.nextSibling);
      }
    });
    const mapa = document.getElementById('mapaRegistro');
    if (mapa && !document.getElementById('bloqueoMapa')) {
      mapa.style.position = 'relative';
      const capa = document.createElement('div');
      capa.id = 'bloqueoMapa';
      capa.style.cssText = 'position:absolute; inset:0; z-index:500; background:rgba(250,247,240,0.55); backdrop-filter:blur(1.5px); border-radius:14px;';
      mapa.appendChild(capa);
    }
    document.querySelectorAll('.btnDesbloquearUbi').forEach((b) => {
      b.addEventListener('click', confirmarDesbloqueoUbi);
    });
  }

  function confirmarDesbloqueoUbi() {
    const pasos = [
      'Una estancia o hotel <strong>no cambia de lugar</strong> — a menos que se haya mudado de instalaciones. ¿Estás seguro de que querés modificar la ubicación?',
      'Modificar la ubicación cambia <strong>cómo llegan tus huéspedes</strong> y el punto exacto en el mapa. ¿Realmente querés continuar?',
      '<strong>Última confirmación</strong> — si el comercio no se mudó de instalaciones, la ubicación debe quedar igual. ¿Confirmás que necesitás cambiarla?',
    ];
    let paso = 0;
    const viejoM = document.getElementById('modalUbiConfirm');
    if (viejoM) viejoM.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalUbiConfirm';
    fondo.className = 'modal-backdrop open';
    document.body.appendChild(fondo);
    const pintarPaso = () => {
      fondo.innerHTML =
        '<div class="modal-card" style="max-width:400px;">' +
        '<div class="modal-content" style="padding:22px; text-align:center;">' +
        '<h3 class="reporte-titulo" style="font-size:1rem;">Advertencia ' + (paso + 1) + ' de 3 — modificar ubicación</h3>' +
        '<p class="reporte-nota" style="font-size:0.92rem; margin-top:10px; line-height:1.55;">' + pasos[paso] + '</p>' +
        '<div style="display:flex; gap:8px; margin-top:16px;">' +
        '<button type="button" id="ubiSi" class="res-boton" style="margin:0; flex:1; background:#a03c30;">Sí, continúo</button>' +
        '<button type="button" id="ubiNo" class="res-boton" style="margin:0; flex:1; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Cancelar</button>' +
        '</div></div></div>';
      fondo.querySelector('#ubiNo').onclick = () => fondo.remove();
      fondo.querySelector('#ubiSi').onclick = () => {
        paso += 1;
        if (paso >= pasos.length) {
          fondo.remove();
          desbloquearUbicacion();
        } else {
          pintarPaso();
        }
      };
    };
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
    pintarPaso();
  }

  function desbloquearUbicacion() {
    ['provincia', 'canton', 'direccion', 'maps', 'waze'].forEach((n) => {
      const el = document.querySelector('[name="' + n + '"]');
      if (el) el.disabled = false;
    });
    ['btnModoEnlace', 'btnModoManual', 'btnModoGps', 'btnCargarEnlace', 'btnUbicacionActual'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.disabled = false; el.style.opacity = ''; el.style.pointerEvents = ''; }
    });
    const capa = document.getElementById('bloqueoMapa');
    if (capa) capa.remove();
    document.querySelectorAll('.aviso-ubi-bloqueada').forEach((a) => a.remove());
    const nota = document.createElement('div');
    nota.style.cssText = 'background:rgba(74,122,61,0.1); border:1.5px solid rgba(74,122,61,0.4); border-radius:12px; padding:10px 14px; margin:8px 0; font-size:0.85rem; color:#4a7a3d; font-weight:600;';
    nota.textContent = 'Ubicación desbloqueada — ya podés modificar el mapa y los enlaces.';
    const mapa = document.getElementById('mapaRegistro');
    if (mapa && mapa.parentElement) mapa.parentElement.insertBefore(nota, mapa);
  }

  bloquearUbicacion();

  // --- 4) aterrizar en la seccion pedida por el indice ---
  const seccionPedida = new URLSearchParams(location.search).get('seccion');
  if (seccionPedida) {
    const mapas = {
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
    setTimeout(() => {
      let destino = null;
      if (seccionPedida === 'normas') {
        destino = document.querySelector('.normas-bloque');
      }
      if (!destino && mapas[seccionPedida]) {
        document.querySelectorAll('h2, .grupo-titulo').forEach((el) => {
          if (!destino && mapas[seccionPedida].test(el.textContent)) destino = el;
        });
      }
      if (destino) {
        destino.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const sec = destino.closest('.registro-seccion') || destino;
        sec.style.transition = 'box-shadow 0.4s ease';
        sec.style.boxShadow = '0 0 0 3px rgba(160,125,58,0.55)';
        sec.style.borderRadius = '14px';
        setTimeout(() => { sec.style.boxShadow = ''; }, 2600);
      }
    }, 700);
  }
})();


// guardar por tarjeta — cada seccion del formulario de edicion lleva su propio boton
// que guarda SOLO esa tarjeta y vuelve al detalle de la estancia (orden 2026-12-14)
(function guardarPorSeccion() {
  if (!window._modoEdicion) return;
  const llavesPorSeccion = {
    instalaciones: ['nombre', 'telefono', 'descripcion', 'ict'],
    ubicacion: ['provincia', 'canton', 'direccion', 'como_llegar'],
    mapa: ['lat', 'lng', 'maps', 'waze'],
    precios: ['precio_crc', 'precio_nino', 'precio_usd', 'monedas', 'tipo_cambio', 'comision', 'comision_desc', 'pagos', 'sinpe_numero', 'cuenta_crc', 'cuenta_usd', 'cuentas', 'pagos_publicos', 'enlace_pago'],
    temporada: ['promos', 'temporada_baja', 'temporada_alta', 'rangos', 'descuento'],
    horario: ['horario'],
    habitaciones: ['habitaciones', 'camas', 'capacidad'],
    amenidades: ['filtros', 'amenidades'],
    normas: ['normas'],
    redes: ['redes_sociales'],
    foto: ['fotos'],
  };
  const mapaTitulos = [
    [/Información de las instalaciones/i, 'instalaciones'],
    [/Ubicación exacta en el mapa/i, 'mapa'],
    [/Dónde está/i, 'ubicacion'],
    [/Precios y pagos/i, 'precios'],
    [/temporada|promo/i, 'temporada'],
    [/Horario de atención/i, 'horario'],
    [/Habitaciones y camas/i, 'habitaciones'],
    [/Accesibilidad y amenidades/i, 'amenidades'],
    [/Redes sociales/i, 'redes'],
    [/Foto de tu estancia/i, 'foto'],
  ];
  function claveDeSeccion(sec) {
    const titulo = sec.querySelector('h2, .grupo-titulo');
    const texto = titulo ? titulo.textContent : '';
    for (const par of mapaTitulos) {
      if (par[0].test(texto)) return par[1];
    }
    if (sec.classList.contains('normas-bloque') || sec.querySelector('.normas-bloque')) return 'normas';
    return null;
  }
  function instalar() {
    document.querySelectorAll('.registro-seccion').forEach((sec) => {
      if (sec.id === 'seccionCuenta' || sec.querySelector('.btn-guardar-seccion')) return;
      const clave = claveDeSeccion(sec);
      if (!clave) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-reserve btn-guardar-seccion';
      btn.textContent = 'Guardar esta sección';
      btn.style.cssText = 'width:auto; padding:10px 22px; font-size:0.85rem; margin:14px 0 4px; display:inline-block;';
      btn.addEventListener('click', () => {
        window._llavesSeccionGuardando = llavesPorSeccion[clave] || [];
        const form = document.querySelector('form');
        if (form) form.requestSubmit();
      });
      sec.appendChild(btn);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', instalar);
  else instalar();
})();
