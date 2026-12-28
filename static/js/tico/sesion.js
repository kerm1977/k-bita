// sesion del usuario — icono redondo de ingresar/salir y bienvenida que se esconde en pantallas chicas
(function () {
  // orden 2026-12-14: sin sesion se muestra el icono de cuenta/persona, no la puerta de salir;
  // la puerta solo aparece cuando la persona ya esta logueada
  const ICONO_INGRESAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  const ICONO_SALIR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>';
  const ICONO_PERSONA = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

  function inyectar(sesion) {
    const acciones = document.querySelector('.header-actions');
    if (!acciones) return;
    const viejo = document.getElementById('pillSesion');
    if (viejo) viejo.remove();
    const viejaBienvenida = document.getElementById('pillBienvenida');
    if (viejaBienvenida) viejaBienvenida.remove();

    if (sesion.usuario) {
      // bienvenida y perfil son lo mismo — un solo boton dorado que lleva al perfil.
      // salir ya no vive en la barra: se mudo dentro del perfil para desaturarla
      // sin la palabra bienvenido — solo el icono redondo y el nombre recortado
      // a doce caracteres, por larguisimo que sea el nombre real
      const crudo = sesion.nombre || sesion.usuario.split('@')[0];
      const nombre = crudo.length > 12 ? crudo.slice(0, 12) + '…' : crudo;
      const viejoPerfil = document.getElementById('btnVerPerfil');
      if (viejoPerfil) viejoPerfil.remove();
      const perfil = document.createElement('a');
      perfil.id = 'btnVerPerfil';
      perfil.className = 'btn-ver-perfil pill-perfil-redonda';
      perfil.href = '/perfil';
      perfil.title = crudo + ' — ver mi perfil';
      perfil.innerHTML = '<span class="perfil-icono-redondo">' + ICONO_PERSONA + '</span><span class="perfil-texto">' + nombre + '</span>';
      acciones.appendChild(perfil);
    } else {
      // ingresar — icono redondo sin palabra
      const entrar = document.createElement('a');
      entrar.id = 'pillSesion';
      entrar.className = 'btn-icono-redondo';
      entrar.href = '/cuenta?next=' + encodeURIComponent(location.pathname);
      entrar.title = 'Ingresar a tu cuenta';
      entrar.setAttribute('aria-label', 'Ingresar a tu cuenta');
      entrar.innerHTML = ICONO_INGRESAR;
      acciones.appendChild(entrar);
    }

    // promocionate gratis va directo al registro — la cuenta se crea en el mismo formulario
  }

  // la bienvenida del home muere para cualquiera con sesion — superusuario,
  // anfitrion o cliente, nadie logueado la vuelve a ver jamas (orden 2026-12-21).
  // el visitante la puede apagar para siempre con el ojito de la esquina
  function ocultarBienvenida() {
    const hero = document.getElementById('heroBienvenida');
    if (hero) hero.style.display = 'none';
  }
  // el boton ojo fue ELIMINADO por orden literal (2026-12-22) — la bienvenida ya no
  // se puede apagar; solo se respeta la preferencia de quien la habia ocultado antes
  try {
    if (localStorage.getItem('kabita_bienvenida_oculta') === '1') ocultarBienvenida();
  } catch (e) {}

  fetch('/api/v1/yo').then((r) => r.json()).then((sesion) => {
    if (sesion && sesion.usuario) ocultarBienvenida();
    inyectar(sesion);
  }).catch(() => {});

  // el registro ya no exige cuenta previa — la cuenta se crea de una vez con la estancia
})();
