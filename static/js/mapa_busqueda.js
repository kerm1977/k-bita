// mapa de busqueda — pines de muestra con coordenadas reales + propiedades registradas
// los pines obedecen los mismos filtros que las tarjetas: cada vez que cambia un filtro
// se repinta el mapa con lo que de verdad cumple
const COORDENADAS_ZONA = {
  'Monteverde & Bosque Nuboso': [10.3180, -84.8250],
  'San Gerardo de Dota & Cerro de la Muerte': [9.5660, -83.7240],
  'La Fortuna & Volcán Arenal': [10.4678, -84.6427],
  'Puerto Viejo & Caribe Sur': [9.6540, -82.7549],
  'Tamarindo & Golfo de Papagayo': [10.2993, -85.8371],
  'Manuel Antonio & Quepos': [9.4092, -84.1553],
};

let todasLasPropiedades = [];

// una propiedad — de muestra o registrada — pasa o no pasa el filtro actual
function cumpleFiltrosMapa(p) {
  if (typeof state === 'undefined') return true;
  const esRegistrada = !!p.filtros; // las registradas traen lista de filtros
  const precio = p.priceCRC || p.precio_crc || 0;

  // categoria — las registradas se traducen por su tipo
  if (state.category && state.category !== 'all') {
    if (esRegistrada) {
      if (p.tipo !== state.category) return false;
    } else if (p.category !== state.category) return false;
  }

  // zona — las registradas se ubican por provincia/canton
  if (state.zone && state.zone !== 'all') {
    if (!esRegistrada && p.zone !== state.zone) return false;
    if (esRegistrada) {
      const ubicacionZona = (typeof ZONA_A_CANTON !== 'undefined') ? ZONA_A_CANTON[state.zone] : null;
      if (ubicacionZona && (p.provincia !== ubicacionZona.provincia || p.canton !== ubicacionZona.canton)) return false;
    }
  }

  // provincia y canton
  if (state.provincia && state.provincia !== 'all') {
    if (esRegistrada) {
      if (p.provincia !== state.provincia) return false;
      if (state.canton && state.canton !== 'all' && p.canton !== state.canton) return false;
    } else if (typeof ZONA_A_CANTON !== 'undefined') {
      const ubicacion = ZONA_A_CANTON[p.zone];
      if (!ubicacion || ubicacion.provincia !== state.provincia) return false;
      if (state.canton && state.canton !== 'all' && ubicacion.canton !== state.canton) return false;
    }
  }

  // accesibilidades — las registradas las traen en filtros[], las de muestra en tags{}
  const tieneEtiqueta = (nombre) => esRegistrada ? p.filtros.includes(nombre) : (p.tags && p.tags[nombre]);
  if (state.filters.ley7600 && !tieneEtiqueta('ley7600')) return false;
  if (state.filters.senior && !tieneEtiqueta('senior')) return false;
  if (state.filters.petFriendly && !tieneEtiqueta('petFriendly')) return false;
  if (state.filters.adultsOnly && !tieneEtiqueta('adultsOnly')) return false;
  if (state.filters.sinpe && !tieneEtiqueta('sinpe')) return false;

  // precio — el tope economico y el rango manual aplican igual a las dos
  if (state.filters.budget && precio > (window.economicoTope || 15000)) return false;
  if (state.precioMin > 5000 && precio < state.precioMin) return false;
  if (state.precioMax < 100000 && precio > state.precioMax) return false;

  // el buscador en vivo es un dios — lo que escribas desaparece los pines que no cumplan
  if (state.textoLibre && typeof coincideTexto === 'function' && typeof norm === 'function') {
    if (!coincideTexto(p, norm(state.textoLibre))) return false;
  }

  return true;
}

// carga progresiva — jamas 20 mil pines de golpe:
// lejos se ve una muestra representativa con prioridad al precio medio;
// conforme te acercas a una zona van apareciendo los demas, y bien cerca se ve todo
function seleccionProgresiva(cumplen) {
  if (!mapaBusqueda || !mapaBusqueda.getBounds) return cumplen;
  const zoom = mapaBusqueda.getZoom();
  const b = mapaBusqueda.getBounds();
  const margen = 0.12;
  const o = b.getWest() - margen, e = b.getEast() + margen;
  const s = b.getSouth() - margen, n = b.getNorth() + margen;
  const dentro = cumplen.filter((p) => p.lat >= s && p.lat <= n && p.lng >= o && p.lng <= e);

  // bien cerca — todo lo que este en pantalla aparece
  if (zoom >= 11) return dentro;

  // la mediana de precios — el centro de la lista ordenada
  const precios = dentro.map((p) => p.priceCRC || p.precio_crc || 0).filter((x) => x > 0).sort((a, bb) => a - bb);
  if (!precios.length) return dentro;
  const mediana = precios[Math.floor(precios.length / 2)];
  // siempre primero los de precio medio — ni los mas caros ni los mas baratos
  const porCercaniaALaMediana = dentro.slice().sort((a, bb) =>
    Math.abs((a.priceCRC || a.precio_crc || 0) - mediana) - Math.abs((bb.priceCRC || bb.precio_crc || 0) - mediana));

  // en telefono la mitad de pines — cada pin es un elemento del dom y la fluidez manda
  const esMovil = typeof window !== 'undefined' && window.innerWidth <= 640;
  const factor = esMovil ? 0.5 : 1;
  const tope = Math.round((zoom >= 9.5 ? 160 : zoom >= 8 ? 90 : 55) * factor);
  return porCercaniaALaMediana.slice(0, tope);
}

// repinta el mapa con lo que cumple — la llaman las tarjetas en cada cambio de filtro.
// soloAgregar es para el arrastre con dedos: lo ya pintado jamas se hunde ni rebrota,
// asi el movimiento queda fluido — nada de brincoteo ni parpadeo de pines
window.refiltrarMapa = function (soloAgregar) {
  if (!mapaBusqueda || !todasLasPropiedades.length) return;
  const cumplen = todasLasPropiedades.filter(cumpleFiltrosMapa);
  const conteo = document.getElementById('conteoEncontrados');
  if (conteo) conteo.textContent = cumplen.length + ' encontrado' + (cumplen.length === 1 ? '' : 's') + ' con ese criterio';
  const seleccion = seleccionProgresiva(cumplen);
  if (soloAgregar && typeof _pinesPorClave !== 'undefined' && typeof clavePin === 'function') {
    const enSeleccion = {};
    seleccion.forEach((p) => { enSeleccion[clavePin(p)] = true; });
    const union = cumplen.filter((p) => _pinesPorClave[clavePin(p)] || enSeleccion[clavePin(p)]);
    pintarPines(union, true);
    return;
  }
  pintarPines(seleccion);
};

async function cargarPinesEnMapa() {
  if (!document.getElementById('mapaBusqueda')) return;
  await AlmacenLocal.init();
  initMapaBusqueda('mapaBusqueda');
  if (!mapaBusqueda) return;

  const propiedadesBase = PROPERTIES.map((p) => {
    const coords = COORDENADAS_ZONA[p.zone];
    if (coords) {
      p.lat = coords[0] + (Math.random() - 0.5) * 0.02;
      p.lng = coords[1] + (Math.random() - 0.5) * 0.02;
    }
    return p;
  });
  todasLasPropiedades = propiedadesBase;
  window.refiltrarMapa();

  try {
    const resp = await fetch('/api/propiedades/lista');
    const data = await resp.json();
    if (data.ok && data.propiedades) {
      // antiduplicidad: la base ya trae las estancias fusionadas — solo entran las que falten (orden 2026-12-20)
      const idsBase = new Set(propiedadesBase.map((x) => String(x.id)));
      const vistos = new Set();
      const faltantes = data.propiedades.filter((r) => {
        const llave = String(r.id);
        if (idsBase.has(llave) || vistos.has(llave)) return false;
        vistos.add(llave);
        return true;
      });
      todasLasPropiedades = propiedadesBase.concat(faltantes);
      window.refiltrarMapa();
      AlmacenLocal.guardar('propiedades_cache', data.propiedades);
      const reg = document.getElementById('footerRegistradas');
      if (reg) reg.textContent = data.propiedades.length + (data.propiedades.length === 1 ? ' empresa registrada' : ' empresas registradas') + ' en Kábita';
    }
  } catch (e) {
    // sin conexion — recuperar cache offline de indexeddb/localstorage
    const cache = await AlmacenLocal.leer('propiedades_cache');
    if (cache && cache.length) {
      const idsBaseC = new Set(propiedadesBase.map((x) => String(x.id)));
      todasLasPropiedades = propiedadesBase.concat(cache.filter((r) => !idsBaseC.has(String(r.id))));
      window.refiltrarMapa();
      const reg = document.getElementById('footerRegistradas');
      if (reg) reg.textContent = cache.length + (cache.length === 1 ? ' empresa registrada' : ' empresas registradas') + ' en Kábita';
    }
  }
}

cargarPinesEnMapa();
