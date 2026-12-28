
async function intentarCargarDesdeEnlaces(avisoSiVacio) {
  const valorMaps = (document.getElementById('maps') || {}).value || '';
  const valorWaze = (document.getElementById('waze') || {}).value || '';
  if (window.narra) narra('ubicacion', 'campo google maps: "' + valorMaps.slice(0, 60) + '" · campo waze: "' + valorWaze.slice(0, 60) + '"');
  let coords = extraerCoordenadas(valorMaps) || extraerCoordenadas(valorWaze);
  if (!coords && (valorMaps || valorWaze)) {
    // enlaces cortos del telefono — el servidor los resuelve siguiendo el redirect
    if (window.narra) narra('ubicacion', 'el enlace no trae coordenadas visibles — pidiendole al servidor que lo resuelva (es corto, de esos que comparte el telefono)');
    if (typeof avisoRegistro === 'function') avisoRegistro('Resolviendo el enlace corto — un momento…', false);
    try {
      const enlaceCrudo = valorMaps || valorWaze;
      const resp = await fetch('/api/v1/ubicacion/resolver?enlace=' + encodeURIComponent(enlaceCrudo));
      const d = await resp.json();
      if (d.ok) {
        coords = { lat: d.lat, lng: d.lng };
        if (window.narra) narra('ubicacion', 'el servidor resolvio el enlace corto: ' + d.lat + ', ' + d.lng);
      } else {
        if (window.narra) narra('ubicacion', 'el servidor tampoco pudo: ' + (d.error || 'sin detalle'));
        if (typeof avisoRegistro === 'function') avisoRegistro(d.error || 'No se pudo resolver el enlace.', true);
        return false;
      }
    } catch (eRes) {
      if (window.narra) narra('ubicacion', 'fallo la resolucion en el servidor: ' + eRes.message);
      return false;
    }
  }
  if (window.narra) narra('ubicacion', coords ? 'coordenadas extraidas: ' + coords.lat + ', ' + coords.lng : 'NO encontre coordenadas en esos textos — revisa el formato del enlace');
  const leyenda = document.getElementById('leyendaPin');
  if (!coords) {
    if (avisoSiVacio && typeof avisoRegistro === 'function') {
      avisoRegistro('No encontré coordenadas en esos enlaces — pegá el enlace completo de Google Maps o de Waze primero.', true);
    }
    return false;
  }
  if (!tipoAlojamientoActual()) {
    window._coordsPendientes = coords;
    if (typeof avisoRegistro === 'function') {
      avisoRegistro('Coordenadas leídas — ahora elegí el tipo de alojamiento en los botones del mapa y el pin cae solo.', false);
    }
    const mapaSec = document.getElementById('mapaRegistro');
    if (mapaSec) mapaSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return true;
  }
  if (mapaRegistro) {
    ponerPinRegistro(coords.lat, coords.lng, 'Pin cargado automáticamente desde el enlace');
    sincronizarSelectorPin(true);
    window._pinDeEnlace = true;
    if (window.narra) narra('ubicacion', 'pin automático desde el enlace — el selector de pines se esconde porque el tipo ya vino del alojamiento');
    mapaRegistro.flyTo({ center: [coords.lng, coords.lat], zoom: Math.max(mapaRegistro.getZoom(), 14) });
    const mapaSec = document.getElementById('mapaRegistro');
    if (mapaSec) mapaSec.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  return true;
}

function cablearEnlacesMapa() {
  const radiosTipo = document.querySelectorAll('input[name="tipo"]');
  function tipoActual() {
    return tipoAlojamientoActual();
  }
  function revisar(campo) {
    const coords = extraerCoordenadas(campo.value);
    if (!coords) return;
    if (!tipoActual()) {
      const leyenda = document.getElementById('leyendaPin');
      if (leyenda) {
        leyenda.textContent = 'Coordenadas leídas del enlace — ahora elegí el tipo de alojamiento y el pin cae solo.';
        leyenda.style.display = 'block';
      }
      window._coordsPendientes = coords;
      return;
    }
    tipoPinSeleccionado = tipoActual();
    if (mapaRegistro) {
      ponerPinRegistro(coords.lat, coords.lng, 'Pin cargado automáticamente desde el enlace');
      sincronizarSelectorPin(true);
      window._pinDeEnlace = true;
      mapaRegistro.flyTo({ center: [coords.lng, coords.lat], zoom: Math.max(mapaRegistro.getZoom(), 13) });
    }
  }
  ['maps', 'waze'].forEach((id) => {
    const campo = document.getElementById(id);
    if (!campo) return;
    campo.addEventListener('input', () => revisar(campo));
    campo.addEventListener('paste', () => setTimeout(() => revisar(campo), 80));
  });
  // si el tipo se elige despues del enlace — el pin cae en ese momento
  radiosTipo.forEach((r) => r.addEventListener('change', () => {
    // el icono del pin cambia en vivo con la categoria elegida en la parte 1
    if (r.checked) {
      tipoPinSeleccionado = r.value;
      const contSel = document.getElementById('selectorPin');
      if (contSel) {
        contSel.querySelectorAll('.pin-opcion').forEach((b) => b.classList.toggle('activo', b.dataset.tipo === r.value));
      }
      if (pinRegistro && coordenadas.lat) {
        if (window.narra) narra('ubicacion', 'cambiaste la categoria a ' + r.value + ' — el icono del pin cambia en el mapa');
        pinRegistro.remove();
        pinRegistro = null;
        moverPinDirecto(coordenadas.lat, coordenadas.lng, 'Ícono actualizado a ' + r.value + '.');
      }
    }
    if (window._coordsPendientes) {
      tipoPinSeleccionado = r.value;
      const c = window._coordsPendientes;
      if (mapaRegistro) {
        ponerPinRegistro(c.lat, c.lng, 'Pin cargado automáticamente desde el enlace');
        sincronizarSelectorPin(true);
      window._pinDeEnlace = true;
        mapaRegistro.flyTo({ center: [c.lng, c.lat], zoom: Math.max(mapaRegistro.getZoom(), 13) });
      }
      window._coordsPendientes = null;
    }
  }));
}
