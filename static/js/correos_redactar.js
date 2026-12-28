// el redactor en linea del correo interno — wysiwyg, varios destinatarios
// verificados contra la plataforma y cc oculta (orden literal 2026-12-21)
// expone window.kabitaRedactar.abrir(para, asunto) para el boton responder
(function _redactorCorreos() {
  const zona = document.getElementById('redactarEnLinea');
  if (!zona) return;
  const editor = document.getElementById('redCuerpo');
  const error = document.getElementById('redError');
  const verificados = {};

  function mostrarError(texto) {
    error.textContent = texto;
    error.style.display = texto ? '' : 'none';
  }

  // verificacion en vivo — cada correo completo se consulta contra la plataforma
  async function verificarCampo(input, chips) {
    const correos = input.value.split(',').map((p) => p.trim().toLowerCase()).filter((p) => p.length > 3 && p.includes('@'));
    if (!correos.length) {
      chips.innerHTML = '';
      return;
    }
    chips.innerHTML = correos.map((c) => {
      const estado = verificados[c];
      const marca = estado === true ? ' ✓' : estado === false ? ' ✗' : ' …';
      const clase = estado === true ? 'corr-chip-ok' : estado === false ? 'corr-chip-mal' : '';
      return '<span class="corr-chip ' + clase + '">' + c.replace(/</g, '&lt;') + marca + '</span>';
    }).join('');
    correos.forEach(async (c) => {
      if (!(c in verificados)) {
        verificados[c] = null;
        try {
          const r = await fetch('/api/auth/existe?correo=' + encodeURIComponent(c));
          const d = await r.json();
          verificados[c] = !!(d && d.existe);
        } catch (e) {
          verificados[c] = null;
        }
        verificarCampo(input, chips);
      }
    });
  }

  let espera = {};
  function vigilar(inputId, chipsId) {
    const input = document.getElementById(inputId);
    const chips = document.getElementById(chipsId);
    input.addEventListener('input', () => {
      clearTimeout(espera[inputId]);
      espera[inputId] = setTimeout(() => verificarCampo(input, chips), 450);
    });
  }
  vigilar('redPara', 'redParaChips');
  vigilar('redCc', 'redCcChips');

  // la cc oculta — nadie sabe que esa copia existio
  document.getElementById('btnMostrarCc').addEventListener('click', () => {
    const cc = document.getElementById('redCcZona');
    const visible = cc.style.display !== 'none';
    cc.style.display = visible ? 'none' : '';
    document.getElementById('btnMostrarCc').textContent = visible
      ? 'Agregar CC (copia oculta — nadie sabrá que les llegó)'
      : 'Quitar CC';
  });

  // wysiwyg — botones directos sobre el editor
  function ejecutar(cmd) {
    editor.focus();
    if (cmd === 'tamMas' || cmd === 'tamMenos') {
      const pasos = ['1', '2', '3', '4', '5', '6', '7'];
      const actual = document.queryCommandValue('fontSize') || '3';
      let indice = pasos.indexOf(String(actual));
      if (indice < 0) indice = 2;
      indice += cmd === 'tamMas' ? 1 : -1;
      indice = Math.max(0, Math.min(pasos.length - 1, indice));
      document.execCommand('fontSize', false, pasos[indice]);
      return;
    }
    if (cmd === 'cita') {
      document.execCommand('formatBlock', false, 'blockquote');
      return;
    }
    document.execCommand(cmd, false, null);
  }
  document.querySelectorAll('#wysBarra [data-cmd]').forEach((btn) => {
    btn.addEventListener('mousedown', (ev) => ev.preventDefault());
    btn.addEventListener('click', () => ejecutar(btn.dataset.cmd));
  });


  // adjuntos — imagenes, pdf, word, excel, powerpoint, txt y json (orden literal 2026-12-21)
  const adjuntos = [];
  function pintarAdjuntos() {
    let zonaAdj = document.getElementById('redAdjuntos');
    if (!zonaAdj) {
      zonaAdj = document.createElement('div');
      zonaAdj.id = 'redAdjuntos';
      zonaAdj.className = 'corr-adjuntos';
      editor.parentNode.insertBefore(zonaAdj, editor.nextSibling);
    }
    zonaAdj.innerHTML = adjuntos.map((a, i) =>
      '<span class="corr-adj-chip">' + a.nombre.replace(/</g, '&lt;') +
      ' <button type="button" data-quitar="' + i + '" title="Quitar">×</button></span>').join('');
    zonaAdj.querySelectorAll('[data-quitar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        adjuntos.splice(parseInt(btn.dataset.quitar, 10), 1);
        pintarAdjuntos();
      });
    });
  }
  function agregarArchivo(archivo) {
    if (!archivo) return;
    if (adjuntos.length >= 5) {
      mostrarError('Máximo 5 archivos por correo.');
      return;
    }
    if (archivo.size > 3 * 1024 * 1024) {
      mostrarError(archivo.name + ' pesa más de 3 MB — el máximo por archivo.');
      return;
    }
    mostrarError('');
    const lector = new FileReader();
    lector.onload = () => {
      adjuntos.push({ nombre: archivo.name || 'imagen.png', tipo: archivo.type || 'application/octet-stream', datos: lector.result });
      pintarAdjuntos();
    };
    lector.readAsDataURL(archivo);
  }
  const selector = document.createElement('input');
  selector.type = 'file';
  selector.multiple = true;
  selector.accept = 'image/jpeg,image/png,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.json';
  selector.style.display = 'none';
  document.body.appendChild(selector);
  selector.addEventListener('change', () => {
    Array.from(selector.files || []).forEach(agregarArchivo);
    selector.value = '';
  });
  const btnAdj = document.createElement('button');
  btnAdj.type = 'button';
  btnAdj.title = 'Adjuntar archivo';
  btnAdj.textContent = '📎';
  btnAdj.dataset.cmd = 'adjuntar';
  document.getElementById('wysBarra').appendChild(btnAdj);
  btnAdj.addEventListener('mousedown', (ev) => ev.preventDefault());
  btnAdj.addEventListener('click', () => selector.click());
  // copiar y pegar imagenes directo en el editor — caen como adjunto
  editor.addEventListener('paste', (ev) => {
    const items = (ev.clipboardData || {}).items || [];
    for (const item of items) {
      if (item.type && item.type.startsWith('image/')) {
        ev.preventDefault();
        agregarArchivo(item.getAsFile());
        return;
      }
    }
  });

  function limpiar() {
    document.getElementById('redPara').value = '';
    document.getElementById('redCc').value = '';
    document.getElementById('redAsunto').value = '';
    document.getElementById('redCcZona').style.display = 'none';
    document.getElementById('redParaChips').innerHTML = '';
    document.getElementById('redCcChips').innerHTML = '';
    editor.innerHTML = '';
    adjuntos.length = 0;
    pintarAdjuntos();
    mostrarError('');
  }

  function abrir(para, asunto, cuerpoPre) {
    limpiar();
    zona.style.display = '';
    document.getElementById('correosLista').style.display = 'none';
    const lectura = document.getElementById('lecturaEnLinea');
    if (lectura) lectura.style.display = 'none';
    if (para) document.getElementById('redPara').value = para;
    if (asunto) document.getElementById('redAsunto').value = asunto;
    if (cuerpoPre) editor.innerHTML = cuerpoPre;
    setTimeout(() => document.getElementById('redPara').focus(), 60);
    zona.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function cerrar() {
    zona.style.display = 'none';
    document.getElementById('correosLista').style.display = '';
  }
  window.kabitaRedactar = { abrir, cerrar };

  document.getElementById('btnCancelarRedactar').addEventListener('click', cerrar);

  document.getElementById('btnEnviarCorreo').addEventListener('click', async () => {
    const para = document.getElementById('redPara').value.trim();
    const cc = document.getElementById('redCc').value.trim();
    const asunto = document.getElementById('redAsunto').value.trim();
    const cuerpo = editor.innerHTML.trim();
    const boton = document.getElementById('btnEnviarCorreo');
    if (!para) {
      mostrarError('Falta al menos un destinatario.');
      return;
    }
    if (!cuerpo || cuerpo === '<br>') {
      mostrarError('El mensaje está vacío.');
      return;
    }
    boton.disabled = true;
    boton.textContent = 'Enviando...';
    try {
      const r = await fetch('/api/correos/enviar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ para, cc, asunto, cuerpo, adjuntos })
      });
      const d = await r.json();
      if (d.ok) {
        cerrar();
        if (window.kabitaCorreos) window.kabitaCorreos.recargar();
      } else {
        mostrarError(d.error || 'No se pudo enviar.');
      }
    } catch (e) {
      mostrarError('Sin conexión — intentá de nuevo.');
    }
    boton.disabled = false;
    boton.textContent = 'Enviar';
  });
})();
