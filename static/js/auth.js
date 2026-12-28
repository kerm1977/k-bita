// auth.js — ingreso, registro con PIN y llave, recuperacion por llave y ajustes de cuenta.
(function () {
  const siguiente = new URLSearchParams(location.search).get('next') || '/';
  const tabIngresar = document.getElementById('tabIngresar');
  const tabRegistrar = document.getElementById('tabRegistrar');
  const formaIngresar = document.getElementById('formaIngresar');
  const formaRegistrar = document.getElementById('formaRegistrar');
  const formaRecuperar = document.getElementById('formaRecuperar');
  const formaNueva = document.getElementById('formaNuevaClave');
  const panelAjustes = document.getElementById('panelAjustes');
  const formaPerdiTodo = document.getElementById('formaPerdiTodo');
  const formas = [formaIngresar, formaRegistrar, formaRecuperar, formaNueva, formaPerdiTodo];

  function mostrar(forma) {
    formas.forEach((f) => { if (f) f.style.display = 'none'; });
    if (forma) forma.style.display = 'block';
    tabIngresar.classList.toggle('activa', forma === formaIngresar);
    tabRegistrar.classList.toggle('activa', forma === formaRegistrar);
  }
  tabIngresar.addEventListener('click', () => mostrar(formaIngresar));
  tabRegistrar.addEventListener('click', () => mostrar(formaRegistrar));

  // si ya hay sesion — el panel de ajustes reemplaza todo
  fetch('/api/v1/yo').then((r) => r.json()).then((d) => {
    if (d.ok && d.usuario) {
      document.querySelector('.cuenta-tabs').style.display = 'none';
      formas.forEach((f) => { if (f) f.style.display = 'none'; });
      panelAjustes.style.display = 'block';
    }
  }).catch(() => {});

  document.querySelectorAll('.ojo-clave').forEach((ojo) => {
    ojo.addEventListener('click', () => {
      const campo = document.getElementById(ojo.dataset.objetivo);
      campo.type = campo.type === 'password' ? 'text' : 'password';
      ojo.style.color = campo.type === 'text' ? 'var(--accent-secondary, #a07d3a)' : '';
    });
  });

  ['regTelefono', 'recTelefono'].forEach((id) => {
    const t = document.getElementById(id);
    if (t) t.addEventListener('input', () => { t.value = t.value.replace(/\D/g, '').slice(0, 12); });
  });
  ['regPin', 'recPin', 'ajPin'].forEach((id) => {
    const p = document.getElementById(id);
    if (p) p.addEventListener('input', () => { p.value = p.value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6); });
  });

  function avisoDe(id) { return document.getElementById(id); }
  function ponerAviso(el, mensaje, bien) {
    el.className = 'cuenta-aviso ' + (bien ? 'bien' : 'error');
    el.textContent = mensaje;
  }
  async function enviar(url, cuerpo) {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
    return { estado: r.status, datos: await r.json() };
  }

  function descargarLlave(llave) {
    const blob = new Blob([JSON.stringify(llave, null, 2)], { type: 'application/json' });
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(blob);
    enlace.download = 'llave-cabinas-estadias-' + llave.usuario.replace(/[^a-z0-9]/g, '') + '.json';
    enlace.click();
    URL.revokeObjectURL(enlace.href);
  }

  function modalLlave(llave, alCerrar) {
    const capa = document.createElement('div');
    capa.className = 'modal-capa';
    capa.innerHTML = '<div class="modal-caja" style="max-width:420px; text-align:center;">' +
      '<h3 style="margin-top:0;">Guardá tu llave de seguridad</h3>' +
      '<p style="font-size:0.9rem; line-height:1.5;">Se descargó un archivo <strong>.json</strong> con tu llave. Guardalo en tu correo electrónico o en un lugar seguro y <strong>no lo compartás con nadie</strong> — con esa llave y tu PIN recuperás la contraseña si la olvidás.</p>' +
      '<button type="button" class="boton-cuenta" id="btnLlaveListo">Ya la guardé — continuar</button>' +
      '<button type="button" class="boton-olvide" id="btnLlaveOtra">Descargar de nuevo</button></div>';
    document.body.appendChild(capa);
    capa.querySelector('#btnLlaveListo').addEventListener('click', () => {
      capa.remove();
      if (alCerrar) alCerrar();
    });
    capa.querySelector('#btnLlaveOtra').addEventListener('click', () => descargarLlave(llave));
  }

  formaIngresar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoIngresar');
    aviso.textContent = '';
    const recordar = document.getElementById('ingRecordar').checked;
    const { estado, datos } = await enviar('/api/auth/login', {
      usuario: document.getElementById('ingUsuario').value.trim(),
      password: document.getElementById('ingClave').value,
      recordar,
    });
    if (datos.ok) {
      ponerAviso(aviso, 'Ingresaste — redirigiendo…', true);
      location.href = siguiente;
    } else {
      ponerAviso(aviso, estado === 401 ? 'Correo o contraseña incorrectos' : (datos.error || 'no se pudo ingresar'));
    }
  });

  formaRegistrar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoRegistrar');
    aviso.textContent = '';
    if (document.getElementById('regClave').value !== document.getElementById('regClave2').value) {
      ponerAviso(aviso, 'Las contraseñas no coinciden — escribilas iguales en los dos campos');
      return;
    }
    const pin = document.getElementById('regPin').value.trim();
    if (!/^[a-zA-Z0-9]{6}$/.test(pin)) {
      ponerAviso(aviso, 'El PIN debe tener exactamente 6 caracteres — letras y números, sin símbolos');
      return;
    }
    const { estado, datos } = await enviar('/api/auth/registro', {
      usuario: document.getElementById('regUsuario').value.trim(),
      password: document.getElementById('regClave').value,
      pin,
      nombre: document.getElementById('regNombre').value.trim(),
      telefono: document.getElementById('regTelefono').value.trim(),
    });
    if (datos.ok) {
      if (datos.llave) {
        descargarLlave(datos.llave);
        modalLlave(datos.llave, () => { location.href = siguiente; });
      } else {
        location.href = siguiente;
      }
    } else {
      ponerAviso(aviso, estado === 409 ? 'Ese correo ya tiene cuenta — andá a Ingresar' : (datos.error || 'no se pudo registrar'));
    }
  });

  document.getElementById('btnOlvide').addEventListener('click', () => mostrar(formaRecuperar));
  document.getElementById('btnPerdiTodo').addEventListener('click', (e) => { e.preventDefault(); mostrar(formaPerdiTodo); });
  const volver2 = document.getElementById('btnVolverIngresar2');
  if (volver2) volver2.addEventListener('click', () => mostrar(formaIngresar));

  // recuperacion total — solo el correo, el enlace llega por email
  formaPerdiTodo.addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = document.getElementById('avisoPerdiTodo');
    const correo = document.getElementById('ptCorreo').value.trim().toLowerCase();
    if (!correo || !correo.includes('@')) {
      aviso.textContent = 'Escribí el correo con el que te registraste.';
      aviso.style.color = '#a03c30';
      return;
    }
    aviso.textContent = 'Enviando…';
    aviso.style.color = 'var(--text-secondary)';
    try {
      const res = await fetch('/api/auth/perdi_todo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo }),
      });
      const r = await res.json();
      if (r.ok) {
        aviso.textContent = 'Listo — si ese correo está registrado, el enlace ya va en camino. Revisá tu bandeja (y el spam) — vence en una hora.';
        aviso.style.color = '#2d6a3f';
      } else {
        aviso.textContent = r.error || 'No se pudo enviar — intentá de nuevo.';
        aviso.style.color = '#a03c30';
      }
    } catch (err) {
      aviso.textContent = 'Sin conexión — intentá de nuevo.';
      aviso.style.color = '#a03c30';
    }
  });
  document.getElementById('btnVolverIngresar').addEventListener('click', () => mostrar(formaIngresar));

  // zona de arrastre de la llave — visual y directa
  (function () {
    const zona = document.getElementById('zonaLlave');
    const campo = document.getElementById('recArchivo');
    const texto = document.getElementById('zonaLlaveTexto');
    if (!zona || !campo) return;
    ['dragenter', 'dragover'].forEach((ev) => zona.addEventListener(ev, (e) => {
      e.preventDefault();
      zona.classList.add('encima');
    }));
    ['dragleave', 'drop'].forEach((ev) => zona.addEventListener(ev, (e) => {
      e.preventDefault();
      zona.classList.remove('encima');
    }));
    zona.addEventListener('drop', (e) => {
      if (e.dataTransfer.files.length) {
        campo.files = e.dataTransfer.files;
        campo.dispatchEvent(new Event('change'));
      }
    });
    campo.addEventListener('change', () => {
      if (campo.files.length) {
        zona.classList.add('cargada');
        texto.textContent = '✓ ' + campo.files[0].name + ' — lista para validar';
      } else {
        zona.classList.remove('cargada');
        texto.textContent = 'Arrastrá tu llave acá o tocá para elegirla';
      }
    });
  })();

  formaRecuperar.addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoRecuperar');
    aviso.textContent = '';
    const archivo = document.getElementById('recArchivo').files[0];
    if (!archivo) {
      ponerAviso(aviso, 'Elegí el archivo de llave que descargaste');
      return;
    }
    let llave;
    try {
      llave = JSON.parse(await archivo.text());
    } catch (err) {
      ponerAviso(aviso, 'Ese archivo no se puede leer — tiene que ser el .json de tu llave');
      return;
    }
    const { datos } = await enviar('/api/auth/validar_llave', {
      llave,
      pin: document.getElementById('recPin').value.trim(),
      correo: document.getElementById('recCorreo').value.trim(),
      telefono: document.getElementById('recTelefono').value.trim(),
    });
    if (datos.ok) {
      mostrar(formaNueva);
    } else {
      ponerAviso(aviso, datos.error || 'la llave no se pudo validar');
    }
  });

  formaNueva.addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoNueva');
    if (document.getElementById('nuevaClave').value !== document.getElementById('nuevaClave2').value) {
      ponerAviso(aviso, 'Las contraseñas no coinciden');
      return;
    }
    const { datos } = await enviar('/api/auth/restablecer', {
      password: document.getElementById('nuevaClave').value,
    });
    if (datos.ok) {
      if (datos.llave) {
        descargarLlave(datos.llave);
        modalLlave(datos.llave, () => { location.href = siguiente; });
      } else {
        location.href = siguiente;
      }
    } else {
      ponerAviso(aviso, datos.error || 'no se pudo restablecer');
    }
  });

  document.getElementById('formaCambiarClave').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoAjusteClave');
    if (document.getElementById('ajNueva').value !== document.getElementById('ajNueva2').value) {
      ponerAviso(aviso, 'Las contraseñas nuevas no coinciden');
      return;
    }
    const { datos } = await enviar('/api/auth/cambiar_clave', {
      actual: document.getElementById('ajActual').value,
      nueva: document.getElementById('ajNueva').value,
    });
    if (datos.ok) {
      ponerAviso(aviso, 'Contraseña cambiada', true);
      e.target.reset();
    } else {
      ponerAviso(aviso, datos.error || 'no se pudo cambiar');
    }
  });

  document.getElementById('formaCambiarPin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const aviso = avisoDe('avisoAjustePin');
    const { datos } = await enviar('/api/auth/cambiar_pin', {
      actual: document.getElementById('ajPinClave').value,
      pin: document.getElementById('ajPin').value.trim(),
    });
    if (datos.ok) {
      ponerAviso(aviso, 'PIN cambiado — descargá tu llave actualizada', true);
      if (datos.llave) descargarLlave(datos.llave);
      e.target.reset();
    } else {
      ponerAviso(aviso, datos.error || 'no se pudo cambiar el PIN');
    }
  });

  document.getElementById('btnDescargarLlave').addEventListener('click', async () => {
    const r = await fetch('/api/auth/mi_llave');
    const datos = await r.json();
    if (datos.ok && datos.llave) {
      descargarLlave(datos.llave);
      modalLlave(datos.llave, null);
    }
  });
})();
