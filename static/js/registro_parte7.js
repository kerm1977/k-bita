// credenciales en administrar — separado de parte5 por la regla de 350 lineas
// ============================================================================
// CAMBIO DE CREDENCIALES EN ADMINISTRAR — pin con pin anterior o llave, clave
// con la actual; tras cada cambio la llave JSON se descarga sola (orden 2026-12-19)
// ============================================================================
(function credencialesEdicion() {
  if (!new URLSearchParams(location.search).get('editar')) return;
  const sec = document.getElementById('seccionCuenta');
  if (!sec) return;

  const descargarLlave = (llave) => {
    if (!llave) return;
    const blob = new Blob([JSON.stringify(llave, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'llave-kabita-' + (llave.usuario || 'cuenta') + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  };

  const enviarCambio = async (cuerpo, aviso) => {
    try {
      const r = await fetch('/api/auth/cambiar_credenciales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
      const d = await r.json();
      if (!d.ok) { aviso.textContent = d.error || 'no se pudo guardar'; aviso.style.color = '#c66'; return false; }
      aviso.style.color = '#7a8';
      if (d.llave) {
        descargarLlave(d.llave);
        aviso.textContent = 'listo — tu llave nueva se descargó sola, guardala bien';
      } else {
        aviso.textContent = 'listo — guardado';
      }
      return true;
    } catch (e) {
      aviso.textContent = 'error de conexión';
      aviso.style.color = '#c66';
      return false;
    }
  };

  const hacerCampo = (etiqueta, tipo, placeholder, extra) => {
    const caja = document.createElement('div');
    caja.className = 'campo';
    const lab = document.createElement('label');
    lab.textContent = etiqueta;
    const inp = document.createElement('input');
    inp.type = tipo;
    inp.placeholder = placeholder || '';
    inp.maxLength = extra || 60;
    inp.autocomplete = 'off';
    inp.style.cssText = 'width:100%; padding:10px 12px; border-radius:10px; border:1px solid rgba(140,110,70,0.35); background:rgba(255,255,255,0.06); color:inherit; margin-top:4px;';
    caja.appendChild(lab);
    caja.appendChild(inp);
    return [caja, inp];
  };

  const hacerBoton = (texto) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn-reserve';
    b.textContent = texto;
    b.style.cssText = 'padding:10px 20px; width:auto; margin-top:10px; font-size:0.9rem;';
    return b;
  };

  const filaGuardar = document.createElement('div');
  const btnPerfil = hacerBoton('Guardar nombre y teléfono');
  const avisoPerfil = document.createElement('p');
  avisoPerfil.className = 'nota-campo';
  btnPerfil.addEventListener('click', async () => {
    const form = document.getElementById('formRegistro');
    avisoPerfil.textContent = 'guardando…';
    await enviarCambio({
      tipo: 'perfil',
      nombre: form.cta_nombre ? form.cta_nombre.value.trim() : '',
      telefono: form.cta_telefono ? form.cta_telefono.value.trim() : '',
    }, avisoPerfil);
  });
  filaGuardar.appendChild(btnPerfil);
  filaGuardar.appendChild(avisoPerfil);
  sec.appendChild(filaGuardar);

  const zonaPin = document.createElement('div');
  zonaPin.style.cssText = 'margin-top:18px; padding-top:14px; border-top:1px solid rgba(200,168,110,0.25);';
  const titPin = document.createElement('h3');
  titPin.textContent = 'Cambiar el PIN de seguridad';
  titPin.style.cssText = 'font-size:1rem; margin:0 0 8px;';
  zonaPin.appendChild(titPin);
  const [cajaPinActual, inpPinActual] = hacerCampo('PIN actual *', 'text', 'tu PIN de 6 caracteres', 6);
  const filaLlave = document.createElement('p');
  filaLlave.className = 'nota-campo';
  const enlaceLlave = document.createElement('a');
  enlaceLlave.href = '#';
  enlaceLlave.style.color = '#d9b878';
  enlaceLlave.textContent = 'subí tu llave descargada';
  filaLlave.appendChild(document.createTextNode('¿No te acordás del PIN? '));
  filaLlave.appendChild(enlaceLlave);
  filaLlave.appendChild(document.createTextNode(' y listo.'));
  const inpLlave = document.createElement('input');
  inpLlave.type = 'file';
  inpLlave.accept = '.json,application/json';
  inpLlave.style.display = 'none';
  let llaveCargada = null;
  const [cajaPinNuevo, inpPinNuevo] = hacerCampo('PIN nuevo *', 'text', '6 letras o números', 6);
  const [cajaPinNuevo2, inpPinNuevo2] = hacerCampo('Verificar PIN nuevo *', 'text', 'escribilo igualito', 6);
  const btnPin = hacerBoton('Cambiar PIN');
  const avisoPin = document.createElement('p');
  avisoPin.className = 'nota-campo';
  const doblePin = document.createElement('div');
  doblePin.className = 'campo-doble';
  doblePin.appendChild(cajaPinActual);
  doblePin.appendChild(cajaPinNuevo);
  const doblePin2 = document.createElement('div');
  doblePin2.className = 'campo-doble';
  doblePin2.appendChild(cajaPinNuevo2);
  zonaPin.appendChild(doblePin);
  zonaPin.appendChild(filaLlave);
  zonaPin.appendChild(doblePin2);
  zonaPin.appendChild(btnPin);
  zonaPin.appendChild(avisoPin);
  zonaPin.appendChild(inpLlave);
  sec.appendChild(zonaPin);

  enlaceLlave.addEventListener('click', (ev) => {
    ev.preventDefault();
    inpLlave.click();
  });
  inpLlave.addEventListener('change', () => {
    const f = inpLlave.files && inpLlave.files[0];
    if (!f) return;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        llaveCargada = JSON.parse(lector.result);
        avisoPin.style.color = '#7a8';
        avisoPin.textContent = 'llave cargada — ya no necesitás el PIN anterior';
      } catch (e) {
        avisoPin.style.color = '#c66';
        avisoPin.textContent = 'ese archivo no es una llave válida';
      }
    };
    lector.readAsText(f);
  });

  btnPin.addEventListener('click', async () => {
    const nuevo = inpPinNuevo.value.trim();
    if (!/^[a-zA-Z0-9]{6}$/.test(nuevo)) { avisoPin.textContent = 'el PIN nuevo son exactamente 6 letras o números'; avisoPin.style.color = '#c66'; return; }
    if (nuevo !== inpPinNuevo2.value.trim()) { avisoPin.textContent = 'los PIN nuevos no coinciden'; avisoPin.style.color = '#c66'; return; }
    if (!inpPinActual.value.trim() && !llaveCargada) { avisoPin.textContent = 'poné tu PIN actual o subí la llave'; avisoPin.style.color = '#c66'; return; }
    avisoPin.textContent = 'guardando…';
    const bien = await enviarCambio({ tipo: 'pin', actual: inpPinActual.value.trim(), nuevo: nuevo, llave: llaveCargada }, avisoPin);
    if (bien) {
      inpPinActual.value = inpPinNuevo.value = inpPinNuevo2.value = '';
      llaveCargada = null;
    }
  });

  const zonaClave = document.createElement('div');
  zonaClave.style.cssText = 'margin-top:18px; padding-top:14px; border-top:1px solid rgba(200,168,110,0.25);';
  const titClave = document.createElement('h3');
  titClave.textContent = 'Cambiar la contraseña';
  titClave.style.cssText = 'font-size:1rem; margin:0 0 8px;';
  zonaClave.appendChild(titClave);
  const [cajaClaveActual, inpClaveActual] = hacerCampo('Contraseña actual *', 'password', 'la que usás hoy');
  const [cajaClaveNueva, inpClaveNueva] = hacerCampo('Contraseña nueva *', 'password', 'mínimo 4 caracteres');
  const [cajaClaveNueva2, inpClaveNueva2] = hacerCampo('Verificar contraseña nueva *', 'password', 'escribila igualita');
  const dobleClave = document.createElement('div');
  dobleClave.className = 'campo-doble';
  dobleClave.appendChild(cajaClaveActual);
  dobleClave.appendChild(cajaClaveNueva);
  const dobleClave2 = document.createElement('div');
  dobleClave2.className = 'campo-doble';
  dobleClave2.appendChild(cajaClaveNueva2);
  const btnClave = hacerBoton('Cambiar contraseña');
  const avisoClave = document.createElement('p');
  avisoClave.className = 'nota-campo';
  zonaClave.appendChild(dobleClave);
  zonaClave.appendChild(dobleClave2);
  zonaClave.appendChild(btnClave);
  zonaClave.appendChild(avisoClave);
  sec.appendChild(zonaClave);

  btnClave.addEventListener('click', async () => {
    const nueva = inpClaveNueva.value;
    if (nueva.length < 4) { avisoClave.textContent = 'la contraseña nueva necesita mínimo 4 caracteres'; avisoClave.style.color = '#c66'; return; }
    if (nueva !== inpClaveNueva2.value) { avisoClave.textContent = 'las contraseñas nuevas no coinciden'; avisoClave.style.color = '#c66'; return; }
    if (!inpClaveActual.value) { avisoClave.textContent = 'poné tu contraseña actual'; avisoClave.style.color = '#c66'; return; }
    avisoClave.textContent = 'guardando…';
    const bien = await enviarCambio({ tipo: 'password', actual: inpClaveActual.value, nueva: nueva }, avisoClave);
    if (bien) inpClaveActual.value = inpClaveNueva.value = inpClaveNueva2.value = '';
  });
})();

// ============================================================================
// COLAPSAR / EXPANDIR TODO — control arriba de las tarjetas en administrar;
// al colapsar quedan solo el numero y el titulo de cada tarjeta (orden 2026-12-19)
// ============================================================================
(function colapsarTodoEdicion() {
  if (!new URLSearchParams(location.search).get('editar')) return;

  const css = document.createElement('style');
  css.textContent =
    '.registro-seccion.sec-colapsada > *:not(h2):not(.num-paso) { display: none !important; }' +
    '.registro-seccion.sec-colapsada h2 { cursor: pointer; margin-bottom: 0; }' +
    '.h2-colapsable-todo { cursor: pointer; user-select: none; }' +
    // sin flechas — un label en formato codigo bajo el titulo indica el toque (orden explicita 2026-12-19)
    '.label-colapso { display: block; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.68rem; font-weight: 400; color: #a07d3a; opacity: 0.85; margin-top: 3px; letter-spacing: 0.3px; background: rgba(160,125,58,0.08); border: 1px solid rgba(160,125,58,0.22); border-radius: 6px; padding: 2px 8px; width: fit-content; }' +
    '.barraColapsoTodo { display: flex; justify-content: center; gap: 10px; margin: 6px auto 16px; flex-wrap: wrap; }' +
    '.barraColapsoTodo button { border: 1.5px solid rgba(160,125,58,0.5); background: transparent; color: inherit; font-weight: 700; border-radius: 999px; padding: 8px 20px; cursor: pointer; font-family: inherit; font-size: 0.86rem; }' +
    '.barraColapsoTodo button:hover { background: rgba(160,125,58,0.12); }';
  document.head.appendChild(css);

  const arrancar = () => {
    const form = document.getElementById('formRegistro');
    if (!form || document.getElementById('barraColapsoTodo')) return;

    // cada tarjeta colapsa sola tocando su titulo — numero y titulo siempre visibles
    // el label bajo el titulo refleja el estado de su tarjeta
    const actualizarLabels = () => {
      document.querySelectorAll('.registro-seccion').forEach((s) => {
        const lab = s.querySelector('.label-colapso');
        if (lab) lab.textContent = s.classList.contains('sec-colapsada') ? 'tocá para expandir' : 'tocá para colapsar';
      });
    };
    window._actualizarLabelsColapso = actualizarLabels;

    document.querySelectorAll('.registro-seccion').forEach((sec) => {
      const h2 = sec.querySelector('h2');
      if (!h2 || h2.dataset.colapsoCableado) return;
      h2.dataset.colapsoCableado = '1';
      h2.classList.add('h2-colapsable-todo');
      if (!h2.querySelector('.label-colapso')) {
        const lab = document.createElement('span');
        lab.className = 'label-colapso';
        lab.textContent = sec.classList.contains('sec-colapsada') ? 'tocá para expandir' : 'tocá para colapsar';
        h2.appendChild(lab);
      }
      h2.addEventListener('click', () => {
        // una sola tarjeta abierta a la vez — al tocar un titulo, esa tarjeta se abre
        // y todas las demas se cierran solas; si ya es la unica abierta, se cierra (orden explicita 2026-12-19)
        const otrasAbiertas = Array.from(document.querySelectorAll('.registro-seccion')).filter((s) => s !== sec && !s.classList.contains('sec-colapsada'));
        if (otrasAbiertas.length) {
          otrasAbiertas.forEach((s) => s.classList.add('sec-colapsada'));
          sec.classList.remove('sec-colapsada');
        } else {
          sec.classList.toggle('sec-colapsada');
        }
        actualizarLabels();
      });
    });

    const barra = document.createElement('div');
    barra.id = 'barraColapsoTodo';
    barra.className = 'barraColapsoTodo';
    const btnExpandir = document.createElement('button');
    btnExpandir.type = 'button';
    btnExpandir.textContent = 'Expandir todo';
    const btnColapsar = document.createElement('button');
    btnColapsar.type = 'button';
    btnColapsar.textContent = 'Colapsar todo';
    btnExpandir.addEventListener('click', () => {
      document.querySelectorAll('.registro-seccion.sec-colapsada').forEach((s) => s.classList.remove('sec-colapsada'));
      actualizarLabels();
    });
    btnColapsar.addEventListener('click', () => {
      document.querySelectorAll('.registro-seccion').forEach((s) => s.classList.add('sec-colapsada'));
      actualizarLabels();
    });
    barra.appendChild(btnExpandir);
    barra.appendChild(btnColapsar);
    form.parentElement.insertBefore(barra, form);
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();

