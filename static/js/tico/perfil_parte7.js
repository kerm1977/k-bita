// perfil_parte7.js — datos ficticios de prueba: crear y eliminar desde el perfil superusuario.
// el borrado pide doble toque — regla de confirmacion del regimen.
(function () {
  window._iniciarFicticios = function (datosPerfil) {
    if (!datosPerfil || !datosPerfil.es_super) return;
    const seccion = document.getElementById('seccionFicticios');
    if (!seccion) return;
    seccion.style.display = '';

    const titulo = document.getElementById('tituloFicticios');
    const cuerpo = document.getElementById('cuerpoFicticios');
    const chevron = document.getElementById('chevronFicticios');
    titulo.addEventListener('click', () => {
      const abierto = cuerpo.style.display !== 'none';
      cuerpo.style.display = abierto ? 'none' : '';
      chevron.textContent = abierto ? '▸' : '▾';
      titulo.setAttribute('aria-expanded', abierto ? 'false' : 'true');
    });

    const estado = document.getElementById('estadoFicticios');
    const aviso = document.getElementById('avisoFicticios');
    async function refrescar() {
      try {
        const res = await fetch('/api/admin/ficticios/estado');
        const d = await res.json();
        if (d.ok) {
          estado.textContent = d.usuarios || d.estancias
            ? 'Hay ' + d.usuarios + ' usuarios ficticios con ' + d.estancias + ' estancias de prueba en la plataforma.'
            : 'No hay datos ficticios — la plataforma está limpia para datos reales.';
        }
      } catch (e) { /* sin red — el estado se queda como esta */ }
    }
    refrescar();

    document.getElementById('btnCrearFicticios').addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      btn.disabled = true;
      aviso.textContent = 'Creando usuarios ficticios con sus cabinas…';
      try {
        const res = await fetch('/api/admin/ficticios/crear', { method: 'POST' });
        const d = await res.json();
        aviso.textContent = d.ok
          ? 'Listo — ' + d.usuarios_creados + ' usuarios y ' + d.estancias_creadas + ' estancias de prueba creadas. Ingresan con contraseña: ficticio123'
          : 'No se pudieron crear: ' + (d.error || 'error desconocido');
      } catch (e) {
        aviso.textContent = 'Error de conexión — intentá de nuevo.';
      }
      btn.disabled = false;
      refrescar();
    });

    // doble toque para borrar — el primer toque arma, el segundo ejecuta (5 segundos)
    let armado = null;
    document.getElementById('btnEliminarFicticios').addEventListener('click', async (ev) => {
      const btn = ev.currentTarget;
      if (!armado) {
        btn.textContent = '¿Seguro? Tocá de nuevo para borrarlos todos';
        armado = setTimeout(() => {
          armado = null;
          btn.textContent = 'Eliminar todos los ficticios';
        }, 5000);
        return;
      }
      clearTimeout(armado);
      armado = null;
      btn.disabled = true;
      aviso.textContent = 'Eliminando todos los datos ficticios…';
      try {
        const res = await fetch('/api/admin/ficticios/eliminar', { method: 'POST' });
        const d = await res.json();
        aviso.textContent = d.ok
          ? 'Limpieza completa — ' + d.usuarios_eliminados + ' usuarios y ' + d.estancias_eliminadas + ' estancias ficticias eliminadas. Los datos reales quedaron intactos.'
          : 'No se pudo eliminar: ' + (d.error || 'error desconocido');
      } catch (e) {
        aviso.textContent = 'Error de conexión — intentá de nuevo.';
      }
      btn.textContent = 'Eliminar todos los ficticios';
      btn.disabled = false;
      refrescar();
    });
  };
})();

// badge de correos sin leer en el boton de la bandeja (etapa 2 — orden 2026-12-21)
(function _badgeCorreosPerfil() {
  const badge = document.getElementById('badgeCorreos');
  if (!badge) return;
  fetch('/api/correos?bandeja=recibidos').then((r) => r.json()).then((d) => {
    if (d.ok && d.sin_leer > 0) {
      badge.textContent = d.sin_leer > 99 ? '99+' : String(d.sin_leer);
      badge.style.display = '';
    }
  }).catch(() => {});
})();
