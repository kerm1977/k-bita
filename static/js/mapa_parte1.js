// mapa interactivo — maplibre vendored local + openfreemap (libre real, sin llave)
let mapaBusqueda = null;
let pinesActivos = [];

function temaOscuroActivo() {
  return document.documentElement.classList.contains('dark');
}

function estiloMapa() {
  return temaOscuroActivo()
    ? 'https://tiles.openfreemap.org/styles/dark'
    : 'https://tiles.openfreemap.org/styles/positron';
}

// el agua conserva la claridad que ya gustaba aunque la tierra se oscurezca
function aguaComoEsta(mapa) {
  if (!temaOscuroActivo()) return;
  try {
    mapa.setPaintProperty('water', 'fill-color', 'rgb(44,47,58)');
    mapa.setPaintProperty('background', 'background-color', 'rgb(16,16,18)');
  } catch (e) {}
}

// catalogo de tipos — color sobrio + icono dentro de la gotita
const TIPOS_PIN = {
  'Hotel': { color: '#4a7086', icono: '<path d="M4 21V5a2 2 0 012-2h12a2 2 0 012 2v16"/><path d="M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1"/><path d="M10 21v-3h4v3"/>' },
  'Cabina': { color: '#8c4a3c', icono: '<path d="M3 21V10l9-7 9 7v11"/><path d="M9 21v-6h6v6"/><path d="M3 10h18"/>' },
  'Cabaña / Chalé': { color: '#7a5230', icono: '<path d="M4 21V12l8-8 8 8v9"/><path d="M2 21h20"/><path d="M10 21v-5h4v5"/><path d="M12 4v4"/>' },
  'Hostal': { color: '#a07d3a', icono: '<path d="M3 21V8l9-5 9 5v13"/><path d="M7 21v-8h4v8"/><path d="M13 21v-6h4v6"/>' },
  'Apartotel / Apartamento': { color: '#3d6e8c', icono: '<path d="M2.25 12l8.954-8.955a1.125 1.125 0 011.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"/>' },
  'Glamping': { color: '#5b7553', icono: '<path d="M12 4L3 20h18L12 4zm0 5.5L8 20h8l-4-10.5z"/>' },
  'Camping': { color: '#6d6a4f', icono: '<path d="M12 4L2.5 20h19L12 4z"/><path d="M12 11l-3.5 9h7L12 11z"/><path d="M9 3.5c1.5-1 4.5-1 6 0"/>' },
  'Villa / Casa de vacaciones': { color: '#8c5a8c', icono: '<path d="M3 11l9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><rect x="9" y="13" width="6" height="8"/><circle cx="17.5" cy="5" r="1.6"/>' },
  'Eco-lodge': { color: '#3f7a6e', icono: '<path d="M12 3l9 6H3l9-6zM5 9v11h14V9M10 20v-5h4v5"/>' },
  'Bed & Breakfast': { color: '#b0693a', icono: '<circle cx="12" cy="9" r="4.5"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/><path d="M12 4.5c-1 0-1.8.8-1.8 1.8"/>' },
  'Estancia económica': { color: '#3f7a6e', icono: '<circle cx="12" cy="12" r="8"/><path d="M12 7v10M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 1.1-3 2.5c0 3.5 6 1.5 6 5 0 1.4-1.3 2.5-3 2.5s-3-1.1-3-2.5"/>' },
};
const COLOR_PIN_DEFECTO = '#7a5230';

function iconoSvgTipo(tipo, size) {
  const cfg = TIPOS_PIN[tipo];
  const trazo = cfg ? cfg.icono : '<path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V19a1 1 0 001 1h12a1 1 0 001-1V9.5"/>';
  return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' + trazo + '</svg>';
}

function crearPinElemento(destacado, tipo) {
  const el = document.createElement('div');
  el.className = 'pin-estancia' + (destacado ? ' pin-destacado' : '');
  const color = (TIPOS_PIN[tipo] || {}).color || COLOR_PIN_DEFECTO;
  el.innerHTML = '<div class="pin-cuerpo" style="background:' + color + '">' + iconoSvgTipo(tipo, 14) + '</div>';
  return el;
}

// un solo modal de pin a la vez, siempre en el centro exacto del mapa —
// abrir uno cierra al anterior. jamas dos presentandose.
function abrirModalPin(mapa, html) {
  const contenedor = mapa.getContainer();
  const viejo = contenedor.querySelector('.modal-pin-centrado');
  if (viejo) viejo.remove();
  const capa = document.createElement('div');
  capa.className = 'modal-pin-centrado';
  capa.innerHTML =
    '<div class="modal-pin-carta">' +
    '<button type="button" class="modal-pin-x" aria-label="Cerrar">✕</button>' +
    html +
    '</div>';
  contenedor.appendChild(capa);
  capa.addEventListener('click', (ev) => {
    if (ev.target === capa || ev.target.closest('.modal-pin-x')) capa.remove();
  });
  // el modal sigue al centro aunque el mapa se mueva — vive fuera del lienzo
  return capa;
}

// bloqueo anti accidentes con candado — arranca bloqueado en cada visita,
// se desbloquea tocando el mapa una vez y solo se controla con el candado
function crearBloqueoMapa(mapa, contenedor) {
  const estado = { bloqueado: true };

  function aplicar() {
    if (estado.bloqueado) {
      mapa.scrollZoom.disable();
      mapa.dragPan.disable();
      mapa.doubleClickZoom.disable();
      if (mapa.touchZoomRotate) mapa.touchZoomRotate.disable();
    } else {
      mapa.scrollZoom.enable();
      mapa.dragPan.enable();
      mapa.doubleClickZoom.enable();
      if (mapa.touchZoomRotate) mapa.touchZoomRotate.enable();
    }
    if (estado.candadoBtn) {
      estado.candadoBtn.innerHTML = estado.bloqueado ? estado.iconoCerrado : estado.iconoAbierto;
      estado.candadoBtn.title = estado.bloqueado ? 'Mapa bloqueado — tocá para activar zoom y movimiento' : 'Mapa activo — tocá para bloquear';
      estado.candadoBtn.classList.toggle('candado-activo', !estado.bloqueado);
    }
  }

  const velo = document.createElement('div');
  velo.className = 'velo-mapa';
  velo.innerHTML = '<span>Tocá el mapa para activar el zoom y el movimiento</span>';
  contenedor.appendChild(velo);
  velo.addEventListener('click', () => {
    estado.bloqueado = false;
    velo.classList.add('oculto');
    aplicar();
  });

  estado.iconoCerrado = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>';
  estado.iconoAbierto = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 019.9-1"/></svg>';

  estado.alternar = function () {
    estado.bloqueado = !estado.bloqueado;
    velo.classList.toggle('oculto', !estado.bloqueado);
    aplicar();
  };
  estado.ponerBoton = function (btn) {
    estado.candadoBtn = btn;
    aplicar();
  };
  aplicar();
  return estado;
}

function refrescarEstiloMapa() {
  if (!mapaBusqueda) return;
  mapaBusqueda.setStyle(estiloMapa());
}

function limpiarPines() {
  pinesActivos.forEach((m) => m.remove());
  pinesActivos = [];
}

function agregarPin(mapa, lat, lng, datos, tipo) {
  const wrap = document.createElement('div');
  wrap.className = 'pin-completo';
  const precioTxt = datos.precioCrc ? '₡' + Number(datos.precioCrc).toLocaleString('es-CR') : '';
  wrap.innerHTML =
    '<div class="pin-linea">' +
    crearPinElemento(datos.destacado, tipo).innerHTML.replace('class="pin-cuerpo"', 'class="pin-cuerpo"') +
    '<span class="pin-precio">' + precioTxt + '</span>' +
    '</div>' +
    '<span class="pin-titulo-mapa">' + (datos.titulo || '') + '</span>';
  wrap.classList.add('pin-estancia');
  if (datos.tienePromo) wrap.classList.add('pin-promo');
  if (datos.horario && datos.horario.especiales) {
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
    datos.horario.especiales.forEach((esp) => {
      const f = new Date(esp.fecha + 'T00:00:00');
      if (f.getTime() === hoy.getTime() || f.getTime() === manana.getTime()) wrap.classList.add('pin-especial');
    });
  }
  const pin = new maplibregl.Marker({ element: wrap, anchor: 'bottom' }).setLngLat([lng, lat]);
  wrap.addEventListener('click', (e) => {
    e.stopPropagation();
    const destino = lat + ',' + lng;
    let html = '<div class="popup-ruta">';
    html += '<strong>' + (datos.titulo || 'Estancia') + '</strong>';
    if (datos.precioCrc) html += '<div class="popup-precio">₡' + Number(datos.precioCrc).toLocaleString('es-CR') + ' / noche</div>';
    html += '<div class="popup-botones">';
    html += '<a class="popup-btn popup-gmaps" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=' + destino + '">Google Maps</a>';
    html += '<a class="popup-btn popup-waze" target="_blank" rel="noopener" href="https://waze.com/ul?ll=' + lat + '%2C' + lng + '&navigate=yes">Waze</a>';
    if (datos.telefono) {
      const tel = String(datos.telefono).replace(/[^0-9]/g, '');
      html += '<a class="popup-btn popup-wa" target="_blank" rel="noopener" href="https://wa.me/506' + tel + '">WhatsApp</a>';
    }
    html += '</div>';
    if (datos.id && typeof openModal === 'function') {
      html += '<button type="button" class="popup-btn popup-detalles" onclick="openModal(' + datos.id + ')">Ver detalles</button>';
    } else if (datos.id) {
      html += '<a class="popup-btn popup-detalles" href="/estancia/' + datos.id + '">Ver la estancia</a>';
    }
    html += '</div>';
    abrirModalPin(mapa, html);
  });
  pin.addTo(mapa);
  return pin;
}

// boton de pantalla completa — aparece bajo el zoom
class ControlPantallaCompleta {
  onAdd(mapa) {
    this._mapa = mapa;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'maplibregl-ctrl-icon btn-fullscreen-mapa';
    btn.title = 'Pantalla completa';
    btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 3H5a2 2 0 00-2 2v3m18 0V5a2 2 0 00-2-2h-3m0 18h3a2 2 0 002-2v-3M3 16v3a2 2 0 002 2h3"/></svg>';
    btn.addEventListener('click', () => {
      const cont = mapa.getContainer();
      if (!document.fullscreenElement) {
        (cont.requestFullscreen || cont.webkitRequestFullscreen || function(){}).call(cont);
      } else {
        (document.exitFullscreen || document.webkitExitFullscreen || function(){}).call(document);
      }
    });
    const grupo = document.createElement('div');
    grupo.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    grupo.appendChild(btn);
    this._cont = grupo;
    return grupo;
  }
  onRemove() {
    this._cont.remove();
  }
}

function agregarControlFullscreen(mapa) {
  if (mapa) mapa.addControl(new ControlPantallaCompleta(), 'top-right');
}

// boton volver a costa rica completa
class ControlCentrarCR {
  onAdd(mapa) {
    const grupo = document.createElement('div');
    grupo.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'maplibregl-ctrl-icon';
    btn.title = 'Ver Costa Rica completa';
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>';
    btn.addEventListener('click', () => {
      mapa.flyTo({ center: [-83.9, 9.75], zoom: 6.95, speed: 1.6 });
    });
    grupo.appendChild(btn);
    this._cont = grupo;
    return grupo;
  }
  onRemove() { this._cont.remove(); }
}

function refrescarNivelDetallePines() {
  if (!mapaBusqueda) return;
  const z = mapaBusqueda.getZoom();
  document.querySelectorAll('.pin-completo').forEach((el) => {
    el.classList.toggle('zoom-cercano', z >= 10.5);
    el.classList.toggle('zoom-lejano', z < 8.5);
  });
}

// burbujita sintetizada en vivo — sin archivos, sin cdn, puro WebAudio
let _audioBurbuja = null;
let _ultimaBurbuja = 0;
function sonidoBurbuja() {
  try {
    const ahora = Date.now();
    if (ahora - _ultimaBurbuja < 90) return; // maximo una burbuja cada 90ms
    _ultimaBurbuja = ahora;
    if (!_audioBurbuja) _audioBurbuja = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = _audioBurbuja;
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator();
    const ganancia = ctx.createGain();
    osc.type = 'sine';
    const t = ctx.currentTime;
    osc.frequency.setValueAtTime(340 + Math.random() * 120, t);
    osc.frequency.exponentialRampToValueAtTime(950 + Math.random() * 250, t + 0.09);
    ganancia.gain.setValueAtTime(0.0001, t);
    ganancia.gain.exponentialRampToValueAtTime(0.12, t + 0.015);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(ganancia);
    ganancia.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  } catch (e) { /* sin audio disponible — el efecto visual sigue */ }
}

// los pines se diferenian por id — los que salen se hunden suaves en el mapa,
// los que entran brotan con burbujita
const _pinesPorClave = {};
let _primeraPasadaPines = true;

function clavePin(p) {
  return (p.tipo || p.category || 'x') + '|' + (p.id || ((p.title || p.nombre || '') + '|' + p.lat + '|' + p.lng));
}

// anti sobreposicion — ningun icono toca jamas el precio de un vecino:
// si dos pines chocan en pantalla, el de menor prioridad muestra solo su icono
// hasta que el zoom los separe
function resolverColisionesPines() {
  if (!mapaBusqueda) return;
  const vivos = pinesActivos
    .map((mk) => ({ mk, el: mk.getElement() }))
    .filter((r) => r.el && r.el.offsetParent !== null);
  // los precios mandan — cada pin recibe altura segun su posicion en pantalla:
  // el que esta mas al sur (mas cerca del espectador) tapa al de atras,
  // y su pildora de precio jamas queda bajo el icono de un vecino
  vivos.sort((a, b) => a.el.getBoundingClientRect().top - b.el.getBoundingClientRect().top);
  const total = vivos.length;
  vivos.forEach((r, i) => {
    // los de abajo en pantalla (mayor top) reciben el z-index mas alto
    r.el.style.zIndex = String(10 + i);
  });
  // en choques directos, el pin cuya pildora seria cubierta sube por encima del agresor
  for (let i = 0; i < vivos.length; i++) {
    const victima = vivos[i];
    const rectV = victima.el.getBoundingClientRect();
    const pill = victima.el.querySelector('.pin-precio');
    if (!pill) continue;
    const rectP = pill.getBoundingClientRect();
    for (let j = 0; j < vivos.length; j++) {
      if (i === j) continue;
      const otro = vivos[j];
      const icono = otro.el.querySelector('.pin-cuerpo');
      if (!icono) continue;
      const rectI = icono.getBoundingClientRect();
      const cubre = rectI.left < rectP.right && rectI.right > rectP.left &&
        rectI.top < rectP.bottom && rectI.bottom > rectP.top;
      if (cubre && parseInt(otro.el.style.zIndex || '0', 10) >= parseInt(victima.el.style.zIndex || '0', 10)) {
        victima.el.style.zIndex = String(parseInt(otro.el.style.zIndex || '0', 10) + 1);
      }
    }
  }
}

let _colisionesProgramadas = false;
function programarColisiones() {
  if (_colisionesProgramadas) return;
  _colisionesProgramadas = true;
  requestAnimationFrame(() => {
    resolverColisionesPines();
    _colisionesProgramadas = false;
  });
}
