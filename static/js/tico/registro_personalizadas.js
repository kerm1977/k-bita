// opciones personalizadas — nombre, cantidad y personas por unidad, para lo que el
// sistema no conoce. se comportan igual que las predeterminadas (orden 2026-12-21)
function crearFilaPersonalizada(zona, datos) {
  const d = datos || {};
  const fila = document.createElement('div');
  fila.className = 'hab-fila-personalizada';
  fila.innerHTML =
    '<input type="text" class="pers-nombre" placeholder="Nombre de la opción" maxlength="60" value="' + String(d.nombre || '').replace(/"/g, '&quot;') + '">' +
    '<label class="pers-mini">cantidad <input type="number" class="pers-cantidad" min="0" max="99" value="' + (d.cantidad != null ? d.cantidad : 1) + '"></label>' +
    '<label class="pers-mini">personas <input type="number" class="pers-personas" min="1" max="99" value="' + (d.personas != null ? d.personas : 1) + '"></label>' +
    '<button type="button" class="pers-quitar" title="Quitar esta opción">✕</button>';
  return fila;
}

function leerPersonalizadas(bloqueId) {
  const bloque = document.getElementById(bloqueId);
  if (!bloque) return [];
  const salida = [];
  bloque.querySelectorAll('.hab-fila-personalizada').forEach((fila) => {
    const nombre = (fila.querySelector('.pers-nombre') || {}).value || '';
    const cantidad = parseInt((fila.querySelector('.pers-cantidad') || {}).value || '0', 10) || 0;
    const personas = parseInt((fila.querySelector('.pers-personas') || {}).value || '1', 10) || 1;
    if (nombre.trim() && cantidad > 0) salida.push({ nombre: nombre.trim(), cantidad: cantidad, personas: personas });
  });
  return salida;
}

document.addEventListener('click', (ev) => {
  const btnAgregar = ev.target.closest('.btn-agregar-personalizada');
  if (btnAgregar) {
    const zonaDiv = document.querySelector('.hab-personalizadas[data-zona="' + btnAgregar.getAttribute('data-zona') + '"]');
    if (zonaDiv) {
      const fila = crearFilaPersonalizada(btnAgregar.getAttribute('data-zona'));
      zonaDiv.appendChild(fila);
      const campoNombre = fila.querySelector('.pers-nombre');
      if (campoNombre) campoNombre.focus();
    }
    return;
  }
  const btnQuitar = ev.target.closest('.pers-quitar');
  if (btnQuitar) {
    const fila = btnQuitar.closest('.hab-fila-personalizada');
    if (fila) fila.remove();
    if (typeof window._recalcularCapacidad === 'function') window._recalcularCapacidad();
  }
});
