// panel de superusuario — equipo de administracion y tope economico
(function () {
  const feedbackT = document.getElementById('panelFeedback');
  const feedbackA = document.getElementById('feedbackAdmin');

  function aviso(el, texto, exito) {
    el.textContent = texto;
    el.className = 'panel-feedback ' + (exito ? 'exito' : 'error');
  }

  async function cargarEquipo() {
    const lista = document.getElementById('listaEquipo');
    try {
      const resp = await fetch('/api/admin/equipo');
      const datos = await resp.json();
      if (!datos.ok) { lista.innerHTML = '<li class="panel-cargando">no se pudo cargar</li>'; return; }
      lista.innerHTML = datos.equipo.map((m) => {
        const insignia = m.rol === 'super' ? '<span class="panel-insignia super">superusuario</span>' : '<span class="panel-insignia">administrador</span>';
        const nombre = m.nombre ? ' — ' + m.nombre : '';
        return '<li><strong>' + m.usuario + '</strong>' + nombre + ' ' + insignia + '</li>';
      }).join('') || '<li class="panel-cargando">sin registros</li>';
    } catch (e) {
      lista.innerHTML = '<li class="panel-cargando">error de conexión</li>';
    }
  }
  cargarEquipo();

  document.getElementById('btnAgregarAdmin').addEventListener('click', async () => {
    const correo = document.getElementById('adminCorreo').value.trim();
    const nombre = document.getElementById('adminNombre').value.trim();
    if (!correo || correo.indexOf('@') < 1) {
      aviso(feedbackA, 'Escribí un correo válido', false);
      return;
    }
    const btn = document.getElementById('btnAgregarAdmin');
    btn.disabled = true;
    try {
      const resp = await fetch('/api/admin/agregar_admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correo, nombre: nombre }),
      });
      const datos = await resp.json();
      if (datos.ok) {
        aviso(feedbackA, 'Administrador agregado: ' + correo, true);
        document.getElementById('adminCorreo').value = '';
        document.getElementById('adminNombre').value = '';
        cargarEquipo();
      } else {
        aviso(feedbackA, datos.error || 'No se pudo agregar', false);
      }
    } catch (e) {
      aviso(feedbackA, 'Error de conexión — intentá de nuevo', false);
    }
    btn.disabled = false;
  });

  document.getElementById('btnGuardarTope').addEventListener('click', async () => {
    const input = document.getElementById('topeEconomico');
    const tope = parseInt(input.value, 10);
    if (!tope || tope < 1000 || tope > 500000) {
      aviso(feedbackT, 'El monto debe estar entre ₡1.000 y ₡500.000', false);
      return;
    }
    const btn = document.getElementById('btnGuardarTope');
    btn.disabled = true;
    try {
      const resp = await fetch('/api/admin/economico', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tope: tope }),
      });
      const datos = await resp.json();
      if (datos.ok) {
        document.getElementById('topeActual').textContent = '₡' + datos.economico_tope.toLocaleString('es-CR');
        aviso(feedbackT, 'Guardado — el filtro económico ya usa el nuevo monto', true);
      } else {
        aviso(feedbackT, datos.error || 'No se pudo guardar', false);
      }
    } catch (e) {
      aviso(feedbackT, 'Error de conexión — intentá de nuevo', false);
    }
    btn.disabled = false;
  });
})();
