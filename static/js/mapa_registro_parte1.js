// selector de ubicacion en el registro — gps + clic en mapa (maplibre)
let mapaRegistro = null;
let pinRegistro = null;
let coordenadas = { lat: null, lng: null };
let pinArmado = false;
let historialPin = [];
let futuroPin = [];
let tipoPinSeleccionado = null;

function tipoAlojamientoActual() {
  // el tipo sale de donde la persona lo haya elegido — los botones del pin o los radios de la parte 1
  if (tipoPinSeleccionado) return tipoPinSeleccionado;
  const marcado = document.querySelector('input[name="tipo"]:checked');
  if (marcado) {
    tipoPinSeleccionado = marcado.value;
    return tipoPinSeleccionado;
  }
  return null;
}

function registrarHistorial(lat, lng) {
  historialPin.push({ lat, lng });
  if (historialPin.length > 50) historialPin.shift();
  futuroPin = [];
}

function deshacerPin() {
  if (historialPin.length < 2) return;
  futuroPin.push(historialPin.pop());
  const anterior = historialPin[historialPin.length - 1];
  moverPinDirecto(anterior.lat, anterior.lng, 'Movimiento deshecho.');
}

function rehacerPin() {
  if (!futuroPin.length) return;
  const siguiente = futuroPin.pop();
  historialPin.push(siguiente);
  moverPinDirecto(siguiente.lat, siguiente.lng, 'Movimiento rehecho.');
}

function nombreComercioActual() {
  const campo = document.getElementById('nombre');
  return campo ? campo.value.trim() : '';
}

function pegarNombreAlPin() {
  // el nombre del comercio viaja con el pin — etiqueta flotante sobre el icono
  if (!pinRegistro) return;
  const el = pinRegistro.getElement();
  const vieja = el.querySelector('.pin-etiqueta-nombre');
  if (vieja) vieja.remove();
  const nombre = nombreComercioActual();
  if (!nombre) return;
  const etiqueta = document.createElement('div');
  etiqueta.className = 'pin-etiqueta-nombre';
  etiqueta.textContent = nombre;
  etiqueta.style.cssText = 'position:absolute; bottom:100%; left:50%; transform:translate(-50%,-4px); background:var(--bg-card,#fff); color:var(--text-primary,#2c2418); font-size:0.68rem; font-weight:800; padding:2px 8px; border-radius:8px; white-space:nowrap; box-shadow:0 2px 8px rgba(0,0,0,0.25); border:1px solid rgba(160,125,58,0.4); pointer-events:none;';
  el.appendChild(etiqueta);
}

function moverPinDirecto(lat, lng, mensaje) {
  coordenadas.lat = lat;
  coordenadas.lng = lng;
  if (pinRegistro) pinRegistro.remove();
  pinRegistro = new maplibregl.Marker({ element: crearPinElemento(true, tipoPinSeleccionado), anchor: 'bottom' })
    .setLngLat([lng, lat])
    .addTo(mapaRegistro);
  pegarNombreAlPin();
  pinRegistro.getElement().addEventListener('click', (ev) => {
    ev.stopPropagation();
    confirmarMoverPin();
  });
  const leyenda = document.getElementById('leyendaPin');
  if (leyenda) {
    leyenda.textContent = mensaje + ' (' + lat.toFixed(5) + ', ' + lng.toFixed(5) + ')';
    leyenda.style.display = 'block';
  }
}

function ponerPinRegistro(lat, lng, mensaje) {
  const redondeada = {
    lat: Math.round(lat * 1000000) / 1000000,
    lng: Math.round(lng * 1000000) / 1000000,
  };
  registrarHistorial(redondeada.lat, redondeada.lng);
  moverPinDirecto(redondeada.lat, redondeada.lng, mensaje);
  if (window.narra) narra('ubicacion', 'pin plantado en ' + redondeada.lat.toFixed(5) + ', ' + redondeada.lng.toFixed(5) + ' — ' + mensaje);
}

// selector de tipo de pin — toca el tipo y luego el mapa
function initSelectorPin() {
  const cont = document.getElementById('selectorPin');
  if (!cont || typeof TIPOS_PIN === 'undefined') return;
  Object.keys(TIPOS_PIN).forEach((tipo) => {
    const cfg = TIPOS_PIN[tipo];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pin-opcion';
    btn.dataset.tipo = tipo;
    btn.innerHTML = '<span class="pin-mini" style="background:' + cfg.color + '">' + iconoSvgTipo(tipo, 12) + '</span><span class="pin-nombre">' + tipo.replace(' & ', ' ').split(' ')[0] + '</span>';
    btn.addEventListener('click', () => {
      tipoPinSeleccionado = tipo;
      if (window.narra) narra('ubicacion', 'tipo de alojamiento elegido para el pin: ' + tipo);
      cont.querySelectorAll('.pin-opcion').forEach((b) => b.classList.remove('activo'));
      btn.classList.add('activo');
      const radio = document.querySelector('input[name="tipo"][value="' + tipo + '"]');
      if (radio) radio.checked = true;
      if (pinRegistro) {
        pinRegistro.remove();
        pinRegistro = null;
        if (coordenadas.lat) ponerPinRegistro(coordenadas.lat, coordenadas.lng, 'Pin actualizado al tipo ' + tipo + '.');
      }
    });
    cont.appendChild(btn);
  });
}

// ctrl+z deshacer / ctrl+shift+z rehacer
document.addEventListener('keydown', (e) => {
  if (!pinRegistro) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) rehacerPin();
    else deshacerPin();
  }
});

function initMapaRegistro() {
  const cont = document.getElementById('mapaRegistro');
  if (!cont || typeof maplibregl === 'undefined') return;
  mapaRegistro = new maplibregl.Map({
    container: 'mapaRegistro',
    style: estiloMapa(),
    center: [-83.7534, 9.7489],
    zoom: 6.95,
    maxBounds: [[-94.5, 7.2], [-77.5, 12.2]],
    minZoom: 6.7,
    attributionControl: false,
    cooperativeGestures: true,
    locale: {
      'CooperativeGesturesHandler.MobileHelpText': 'Usá dos dedos para mover el mapa',
      'CooperativeGesturesHandler.WindowsHelpText': 'Usá Ctrl + scroll para acercar el mapa',
      'CooperativeGesturesHandler.MacHelpText': 'Usá ⌘ + scroll para acercar el mapa',
    },
  });

  const marcaR = document.createElement('div');
  marcaR.className = 'marca-agua-mapa';
  marcaR.textContent = 'La Tribu de los Libres';
  cont.appendChild(marcaR);

  mapaRegistro.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  agregarControlFullscreen(mapaRegistro);
  mapaRegistro.addControl(new ControlDeshacerRehacer(), 'top-right');
  mapaRegistro.addControl(new ControlCentrarPin(), 'top-right');

  mapaRegistro.on('click', (e) => {
    // anti accidente — si ya hay pin, solo se mueve si antes lo tocaste dos veces si
    if (pinRegistro && window._pinDeEnlace) {
      const leyenda = document.getElementById('leyendaPin');
      if (leyenda) {
        leyenda.textContent = 'Este pin vino del enlace de Google Maps o Waze — no se puede mover. Para cambiarlo, pegá otro enlace o borrá el enlace y marcá el mapa a mano.';
        leyenda.style.display = 'block';
      }
      if (window.narra) narra('ubicacion', 'intento de mover un pin que vino de enlace — bloqueado, el pin de enlace es sagrado');
      return;
    }
    if (pinRegistro && !pinArmado) {
      const leyenda = document.getElementById('leyendaPin');
      if (leyenda) {
        leyenda.textContent = 'El pin está fijo — tocá primero el pin y confirmá si querés moverlo.';
        leyenda.style.display = 'block';
      }
      return;
    }
    pinArmado = false;
    window._pinDeEnlace = false;
    ponerPinRegistro(e.lngLat.lat, e.lngLat.lng, 'Ubicación marcada a mano en el mapa.');
  });

  const btn = document.getElementById('btnUbicacionActual');
  if (btn) {
    btn.addEventListener('click', () => {
      if (!tipoAlojamientoActual()) {
        avisoRegistro('Primero elegí el tipo de alojamiento — cabaña glamping, hotel de montaña, apartamento, hostal, camping o estancia económica.', true);
        return;
      }
      if (!navigator.geolocation) {
        avisoRegistro('Este navegador no soporta geolocalización.', true);
        return;
      }
      if (window.narra) narra('ubicacion', 'pedí la ubicación actual al GPS del navegador…');
      btn.textContent = 'Buscando tu ubicación...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (window.narra) narra('ubicacion', 'el GPS respondio: ' + pos.coords.latitude.toFixed(5) + ', ' + pos.coords.longitude.toFixed(5) + ' (precision ' + Math.round(pos.coords.accuracy) + 'm)');
          ponerPinRegistro(pos.coords.latitude, pos.coords.longitude, 'Ubicación actual detectada por GPS.');
          mapaRegistro.flyTo({ center: [pos.coords.longitude, pos.coords.latitude], zoom: 14 });
          const mapaSec = document.getElementById('mapaRegistro');
          if (mapaSec) mapaSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
          btn.innerHTML = btn.dataset.original || 'Ubicación actual';
        },
        (errGeo) => {
          if (window.narra) narra('ubicacion', 'el GPS fallo — codigo ' + (errGeo && errGeo.code) + ': ' + (errGeo && errGeo.message || 'sin detalle'));
          avisoRegistro('No se pudo obtener el GPS' + (errGeo && errGeo.code === 1 ? ' — el navegador tiene el permiso de ubicación denegado; habilitalo en el candado de la barra de direcciones' : ' — tocá el mapa donde está tu estancia') + '.', true);
          btn.innerHTML = btn.dataset.original || 'Ubicación actual';
        },
        { timeout: 10000 }
      );
    });
  }
}

initSelectorPin();
initMapaRegistro();
cablearEnlacesMapa();

// el nombre del comercio actualiza la etiqueta del pin en vivo
(function () {
  const campoNombre = document.getElementById('nombre');
  if (campoNombre) campoNombre.addEventListener('input', pegarNombreAlPin);
})();


// el selector de tipos de pin se esconde cuando el pin ya nacio automaticamente
// desde el enlace — el tipo vino del alojamiento elegido en la parte 1.
// si la persona planta el pin manualmente en el mapa, el selector se mantiene.
window._pinDeEnlace = false;
function sincronizarSelectorPin(ocultar) {
  const sel = document.getElementById('selectorPin');
  if (!sel) return;
  sel.style.display = ocultar ? 'none' : '';
}

// el boton cargar — solo existe cuando hay un enlace valido de google maps o waze.
// nace oculto y aparece solo cuando el campo trae algo cargable — ni un boton muerto en la vista
(function () {
  const btnCargar = document.getElementById('btnCargarEnlace');
  if (!btnCargar) return;
  btnCargar.style.display = 'none';

  function enlaceValido(texto) {
    if (!texto) return false;
    const t = texto.toLowerCase().trim();
    if (t.length < 12) return false;
    return t.indexOf('google.') !== -1 || t.indexOf('goo.gl') !== -1 ||
      t.indexOf('maps.app') !== -1 || t.indexOf('waze.com') !== -1 ||
      extraerCoordenadas(texto) !== null;
  }

  function revisar() {
    const maps = (document.getElementById('maps') || {}).value || '';
    const waze = (document.getElementById('waze') || {}).value || '';
    const mostrar = enlaceValido(maps) || enlaceValido(waze);
    const estabaOculto = btnCargar.style.display === 'none';
    btnCargar.style.display = mostrar ? '' : 'none';
    if (!mostrar) sincronizarSelectorPin(false);
    if (mostrar && estabaOculto && window.narra) narra('interfaz', 'enlace válido detectado — el botón Cargar en el mapa apareció');
  }

  ['maps', 'waze'].forEach((id) => {
    const campo = document.getElementById(id);
    if (campo) {
      campo.addEventListener('input', revisar);
      campo.addEventListener('change', revisar);
      campo.addEventListener('paste', () => setTimeout(revisar, 60));
    }
  });

  btnCargar.addEventListener('click', () => {
    if (window.narra) narra('ubicacion', 'presionaste Cargar en el mapa — buscando coordenadas en los enlaces');
    intentarCargarDesdeEnlaces(true);
  });
  revisar();
})();

// coordenadas desde enlaces — pega el enlace de google maps o waze y el pin se pone solo
function extraerCoordenadas(texto) {
  if (!texto) return null;
  if (window.narra) narra('ubicacion', 'leyendo el enlace pegado: ' + texto.slice(0, 70));
  // google maps — @lat,lng o !3dlat!4dlng o q=lat,lng
  let m = texto.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
  m = texto.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
  m = texto.match(/[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
  // waze — ll=lat,lng o ll=lat%2Clng
  m = texto.match(/ll=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)/);
  if (m) return { lat: parseFloat(m[1]), lng: parseFloat(m[2]) };
  return null;
}
