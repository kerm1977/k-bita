// controles del mapa — candado de bloqueo, pantalla completa y centrar en CR
// candado — aparece bajo el boton de pantalla completa
class ControlCandado {
  constructor(bloqueo) { this._bloqueo = bloqueo; }
  onAdd(mapa) {
    this._mapa = mapa;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'maplibregl-ctrl-icon btn-candado-mapa';
    btn.innerHTML = this._bloqueo.iconoCerrado;
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._bloqueo.alternar();
    });
    const cont = document.createElement('div');
    cont.className = 'maplibregl-ctrl maplibregl-ctrl-group ctrl-candado-mapa';
    cont.appendChild(btn);
    this._bloqueo.ponerBoton(btn);
    return cont;
  }
  onRemove() {
    if (this._cont && this._cont.parentNode) this._cont.parentNode.removeChild(this._cont);
  }
}

function initMapaBusqueda(contenedorId) {
  const cont = document.getElementById(contenedorId);
  if (!cont || typeof maplibregl === 'undefined') return null;
  mapaBusqueda = new maplibregl.Map({
    container: contenedorId,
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
  // al mover o hacer zoom se recolocan los precios — ningun icono toca el de un vecino
  const trasMovimiento = () => {
    // al acercarte o recorrer el mapa se revelan los pines de esa zona — carga progresiva.
    // solo agregar: los que ya estan pintados no se mueven, el arrastre queda fluido
    if (typeof window.refiltrarMapa === 'function') window.refiltrarMapa(true);
    if (typeof programarColisiones === 'function') programarColisiones();
  };
  mapaBusqueda.on('moveend', trasMovimiento);
  mapaBusqueda.on('zoomend', trasMovimiento);
  const marca = document.createElement('div');
  marca.className = 'marca-agua-mapa';
  marca.textContent = 'La Tribu de los Libres';
  cont.appendChild(marca);
  mapaBusqueda.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  agregarControlFullscreen(mapaBusqueda);
  mapaBusqueda.on('zoomend', refrescarNivelDetallePines);
  mapaBusqueda.addControl(new ControlCentrarCR(), 'top-right');
  return mapaBusqueda;
}
