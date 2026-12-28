
function pintarPines(propiedades, silencioso) {
  if (!mapaBusqueda) return;
  const nuevasClaves = {};
  const entrantes = [];
  propiedades.forEach((p) => {
    if (!p.lat || !p.lng) return;
    nuevasClaves[clavePin(p)] = p;
  });
  // los que ya no cumplen — se hunden en el mapa antes de irse
  Object.keys(_pinesPorClave).forEach((clave) => {
    if (nuevasClaves[clave]) return;
    const registro = _pinesPorClave[clave];
    delete _pinesPorClave[clave];
    const el = registro.getElement();
    el.classList.add('pin-saliendo');
    const idx = pinesActivos.indexOf(registro);
    if (idx !== -1) pinesActivos.splice(idx, 1);
    setTimeout(() => registro.remove(), 340);
  });
  propiedades.forEach((p) => {
    if (!p.lat || !p.lng) return;
    const clave = clavePin(p);
    if (_pinesPorClave[clave]) return; // ya esta pintado — no se toca, nada brusco
    const precioNum = p.priceCRC || p.precio_crc || 0;
    const datos = {
      id: p.id,
      titulo: p.title || p.nombre || '',
      precioCrc: precioNum,
      destacado: p.featured,
      horario: p.horario,
      telefono: p.telefono,
      tienePromo: (typeof state !== 'undefined' && state.filters && state.filters.budget) &&
        ((p.promos && Object.keys(p.promos).length > 0) || (p.temporada_baja && p.temporada_baja.meses && p.temporada_baja.meses.length > 0)),
      htmlFallback: '<strong>' + (p.title || p.nombre) + '</strong><br><span style="font-size:0.8rem;">' + (p.zone || ((p.canton || '') + ', ' + (p.provincia || ''))) + '</span><br><span style="font-size:0.8rem; font-weight:700;">₡' + Number(precioNum).toLocaleString('es-CR') + ' / noche</span>',
    };
    const marcador = agregarPin(mapaBusqueda, p.lat, p.lng, datos, p.tipo);
    pinesActivos.push(marcador);
    _pinesPorClave[clave] = marcador;
    entrantes.push(marcador);
  });
  // la entrada — brotan escalonaditos; la burbujita solo cuando la persona esta filtrando.
  // en modo silencioso (arrastre del mapa) aparecen quietos — nada brinca ni parpadea
  if (!silencioso) {
    entrantes.forEach((marcador, i) => {
      const el = marcador.getElement();
      el.classList.add('pin-entrando');
      setTimeout(() => el.classList.remove('pin-entrando'), 500);
      if (!_primeraPasadaPines) setTimeout(sonidoBurbuja, i * 70);
    });
  }
  _primeraPasadaPines = false;
  const repasar = () => { refrescarNivelDetallePines(); aguaComoEsta(mapaBusqueda); programarColisiones(); };
  if (mapaBusqueda.loaded()) repasar();
  else mapaBusqueda.once('load', repasar);
}

new MutationObserver(() => { refrescarEstiloMapa(); if (mapaBusqueda) setTimeout(() => aguaComoEsta(mapaBusqueda), 600); }).observe(document.documentElement, {
  attributes: true, attributeFilter: ['class'],
});
