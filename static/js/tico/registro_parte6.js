// confirmacion de guardado — en modo edicion el guardar pregunta una vez antes de enviar (orden 2026-12-18)
(function () {
  if (!/[?&]editar=/.test(location.search)) return;
  let confirmadoGuardar = false;
  function modalConfirmarGuardar(alConfirmar) {
    const viejo = document.getElementById('modalConfirmarGuardar');
    if (viejo) viejo.remove();
    const capa = document.createElement('div');
    capa.id = 'modalConfirmarGuardar';
    capa.style.cssText = 'position:fixed; inset:0; z-index:4900; background:rgba(20,14,8,0.55); display:flex; align-items:center; justify-content:center; padding:18px;';
    capa.innerHTML = '<div style="background:var(--bg-primary,#fffdf9); border-radius:18px; max-width:400px; width:100%; padding:26px 24px 20px; box-shadow:0 18px 60px rgba(0,0,0,0.35); text-align:center;">' +
      '<div style="font-family:Ronda,Lora,serif; font-size:1.2rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:8px;">¿Guardar los cambios?</div>' +
      '<p style="font-size:0.88rem; color:var(--text-secondary,#8a7c68); margin:0 0 18px; line-height:1.5;">Confirmá solo si estás seguro — los cambios quedan visibles de inmediato en la página pública del comercio.</p>' +
      '<div style="display:flex; gap:10px;">' +
      '<button type="button" id="confGuardarNo" style="flex:1; padding:11px; border-radius:12px; border:1px solid rgba(122,82,48,0.3); background:transparent; color:var(--text-secondary,#8a7c68); font-weight:700; cursor:pointer; font-family:inherit;">Cancelar</button>' +
      '<button type="button" id="confGuardarSi" class="btn-reserve" style="flex:1; padding:11px; border-radius:12px; font-weight:700; cursor:pointer;">Sí, guardar</button>' +
      '</div></div>';
    capa.addEventListener('click', (e) => {
      if (e.target === capa || e.target.id === 'confGuardarNo') { capa.remove(); return; }
      if (e.target.id === 'confGuardarSi') {
        capa.remove();
        alConfirmar();
      }
    });
    document.body.appendChild(capa);
  }
  document.addEventListener('submit', function (ev) {
    const form = ev.target;
    if (!form || form.id !== 'formRegistro') return;
    if (confirmadoGuardar) return;
    ev.preventDefault();
    ev.stopPropagation();
    modalConfirmarGuardar(() => {
      confirmadoGuardar = true;
      form.requestSubmit();
    });
  }, true);
})();
