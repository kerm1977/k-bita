// controles del mapa de registro — deshacer/rehacer, centrar, confirmacion doble
class ControlDeshacerRehacer {
  onAdd(mapa) {
    const grupo = document.createElement('div');
    grupo.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    const bDes = document.createElement('button');
    bDes.type = 'button';
    bDes.className = 'maplibregl-ctrl-icon';
    bDes.title = 'Deshacer movimiento del pin (Ctrl+Z)';
    bDes.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 015.5 5.5v0a5.5 5.5 0 01-5.5 5.5H11"/></svg>';
    bDes.addEventListener('click', deshacerPin);
    const bRe = document.createElement('button');
    bRe.type = 'button';
    bRe.className = 'maplibregl-ctrl-icon';
    bRe.title = 'Rehacer movimiento del pin (Ctrl+Shift+Z)';
    bRe.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5A5.5 5.5 0 004 14.5v0A5.5 5.5 0 009.5 20H13"/></svg>';
    bRe.addEventListener('click', rehacerPin);
    grupo.appendChild(bDes);
    grupo.appendChild(bRe);
    this._cont = grupo;
    return grupo;
  }
  onRemove() { this._cont.remove(); }
}

class ControlCentrarPin {
  onAdd(mapa) {
    const grupo = document.createElement('div');
    grupo.className = 'maplibregl-ctrl maplibregl-ctrl-group';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'maplibregl-ctrl-icon';
    btn.title = 'Centrar el mapa en el pin';
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>';
    btn.addEventListener('click', () => {
      if (coordenadas.lat && coordenadas.lng) {
        mapa.flyTo({ center: [coordenadas.lng, coordenadas.lat], zoom: Math.max(mapa.getZoom(), 12), speed: 1.6 });
      } else {
        mapa.flyTo({ center: [-83.7534, 9.7489], zoom: 7.2, speed: 1.6 });
      }
    });
    grupo.appendChild(btn);
    this._cont = grupo;
    return grupo;
  }
  onRemove() { this._cont.remove(); }
}

// modal de doble si — mover la estadia de lugar es decision seria
function confirmarMoverPin() {
  const viejo = document.getElementById('modalMoverPin');
  if (viejo) viejo.remove();
  const modal = document.createElement('div');
  modal.id = 'modalMoverPin';
  modal.className = 'modal-mover-pin';
  modal.innerHTML =
    '<div class="modal-mover-card">' +
    '<h3>¿Mover tu estadía de lugar?</h3>' +
    '<p>El pin quedó fijo para evitar accidentes. Si de verdad querés cambiar la ubicación, confirmá dos veces.</p>' +
    '<div class="modal-mover-acciones">' +
    '<button type="button" id="btnMoverSi">Sí, estoy seguro</button>' +
    '<button type="button" id="btnMoverNo">Cancelar</button>' +
    '</div></div>';
  document.body.appendChild(modal);
  let confirmaciones = 0;
  const btnSi = modal.querySelector('#btnMoverSi');
  btnSi.addEventListener('click', () => {
    confirmaciones++;
    if (confirmaciones >= 2) {
      pinArmado = true;
      modal.remove();
      const leyenda = document.getElementById('leyendaPin');
      if (leyenda) {
        leyenda.textContent = 'Pin listo para mover — tocá el nuevo punto del mapa.';
        leyenda.style.display = 'block';
      }
    } else {
      btnSi.textContent = '¿Completamente seguro? Tocá sí otra vez';
      btnSi.classList.add('segunda');
    }
  });
  modal.querySelector('#btnMoverNo').addEventListener('click', () => modal.remove());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.remove();
  });
}
