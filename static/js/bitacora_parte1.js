// bitacora viva — consola de diagnostico de la plataforma
// ============================================================================
// BLINDAJE DE LA CONSOLA DE DESARROLLO — ORDEN DIRECTA DE KENNETH 2026-12-14
// el boton de la consola NACE CONSTRUIDO Y DORMIDO en todas las paginas desde
// arrancar() — jamas se crea solo al despertarla. 10 toques en la frase tribu
// la despiertan, otros 10 la duermen. NO SE ELIMINA, NO SE MUEVE, NO SE TOCA.
// ============================================================================
// registra absolutamente todo: errores, avisos, tema, moneda, sesion, botones y chat
// los errores tambien viajan al servidor (sqlite) para soporte tecnico
(function () {
  if (window.Bitacora) return; // jamas dos bitacoras en la misma pagina — adios duplicados
  const MAX_LINEAS = 400;
  // el historial viaja entre paginas en sessionStorage — la consola jamas se reinicia al navegar
  let memoria = [];
  try {
    memoria = JSON.parse(sessionStorage.getItem('bitacoraMemoria') || '[]');
  } catch (eMem) { memoria = []; }
  function guardarMemoria() {
    try {
      sessionStorage.setItem('bitacoraMemoria', JSON.stringify(memoria.slice(-MAX_LINEAS)));
    } catch (eG) {}
  }
  let panel = null;
  let filtroActual = 'todo';

  function hora() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + ':' + String(d.getSeconds()).padStart(2, '0');
  }

  function registrar(nivel, origen, mensaje) {
    const texto = String(mensaje).slice(0, 400);
    // la misma linea repetida en racha se funde con contador — la consola respira
    const ultima = memoria[memoria.length - 1];
    if (ultima && ultima.nivel === nivel && ultima.origen === origen && ultima.mensaje === texto) {
      ultima.repeticiones = (ultima.repeticiones || 1) + 1;
      ultima.hora = hora();
      guardarMemoria();
      const zona = document.getElementById('bitacoraLineas');
      if (zona && zona.lastElementChild) {
        const conteo = zona.lastElementChild.querySelector('.rep-contador');
        if (conteo) conteo.textContent = ' ×' + ultima.repeticiones;
        zona.scrollTop = zona.scrollHeight;
      }
      return;
    }
    const linea = { hora: hora(), nivel: nivel, origen: origen, mensaje: texto };
    memoria.push(linea);
    if (memoria.length > MAX_LINEAS) memoria.shift();
    guardarMemoria();
    pintarLinea(linea);
    if (nivel === 'error') reportar(linea);
  }

  // los errores graves se guardan en el sqlite del servidor — soporte tecnico los lee
  function reportar(linea) {
    if (linea.mensaje.indexOf('bitacora') !== -1) return; // jamas reportar el propio reporte — ciclo infinito
    try {
      fetch('/api/v1/bitacora', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(linea),
      }).catch(() => {});
    } catch (e) {}
  }

  window.Bitacora = { registrar: registrar, memoria: memoria };
  // narrador universal — cada evento de la plataforma se lee en la consola del navegador
  // y queda en la bitacora interna. uso: narra('mapa', 'pin plantado en 9.63,-83.75')
  window.narra = function (origen, mensaje) {
    const linea = '[' + origen + '] ' + mensaje;
    console.log('%c' + hora() + ' ' + linea, 'color:#a07d3a; font-weight:600;');
    registrar('evento', origen, mensaje);
  };

  // errores de javascript — la prioridad absoluta
  window.addEventListener('error', (e) => {
    registrar('error', 'javascript', (e.message || 'error') + ' en ' + (e.filename || '').split('/').pop() + ':' + (e.lineno || 0));
  });
  window.addEventListener('unhandledrejection', (e) => {
    registrar('error', 'promesa', (e.reason && (e.reason.message || e.reason)) || 'promesa rechazada sin atender');
  });

  // interceptar console.error y console.warn — nada se escapa
  const errorOriginal = console.error.bind(console);
  const avisoOriginal = console.warn.bind(console);
  console.error = function () {
    registrar('error', 'consola', Array.from(arguments).join(' '));
    errorOriginal.apply(null, arguments);
  };
  console.warn = function () {
    registrar('aviso', 'consola', Array.from(arguments).join(' '));
    avisoOriginal.apply(null, arguments);
  };

  // fetch envuelto — respuestas 4xx/5xx de la api quedan registradas
  const fetchOriginal = window.fetch.bind(window);
  window.fetch = function (url, ops) {
    const metodo = (ops && ops.method) || (url && url.method) || 'GET';
    const urlReal = (url && url.url) ? url.url : String(url);
    const urlCorta = urlReal.slice(0, 110);
    const esBitacora = urlReal.indexOf('bitacora') !== -1;
    // latidos repetitivos — el pulso de vivo se anuncia una sola vez y despues calla,
    // salvo que falle: ahi la consola grita de inmediato
    const esLatido = /\/api\/vivo|vivo\?|latido|heartbeat|ping/.test(urlReal);
    if (esLatido && !window._latidoAnunciado) {
      window._latidoAnunciado = true;
      registrar('evento', 'red', 'pulso de conexion activo (' + urlCorta + ') — se silencia para no inundar, los fallos si se gritan');
    }
    const narrarEnvio = !esBitacora && !esLatido;
    if (narrarEnvio) registrar('evento', 'red', metodo + ' ' + urlCorta + ' — enviada');
    return fetchOriginal(url, ops).then((resp) => {
      if (!esBitacora) {
        if (resp.ok) {
          if (!esLatido) registrar('evento', 'red', metodo + ' ' + urlCorta + ' — ' + resp.status + ' ok');
        } else {
          registrar(resp.status >= 500 ? 'error' : 'aviso', 'red', metodo + ' ' + urlCorta + ' — HTTP ' + resp.status);
        }
      }
      return resp;
    }).catch((err) => {
      registrar('error', 'red', 'fallo de conexion en ' + metodo + ' ' + urlCorta + ' — ' + err.message);
      throw err;
    });
  };

  // cada boton presionado queda registrado — auditar la navegacion completa
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, a, .cat-tab, .filter-pill, .property-card, select');
    if (!btn) return;
    if (btn.closest('#bitacoraPanel')) return;
    const nombre = btn.id || btn.dataset.filter || btn.dataset.category || (btn.textContent || '').trim().slice(0, 40);
    if (nombre) registrar('evento', 'interfaz', 'presionó: ' + nombre);
  }, true);

  // cada campo que la persona toca queda narrado — escritura, seleccion y casillas
  document.addEventListener('input', (e) => {
    const campo = e.target.closest('input, select, textarea');
    if (!campo || campo.closest('#bitacoraPanel')) return;
    if (campo.type === 'password' || campo.type === 'pin') {
      registrar('evento', 'campo', 'escribiendo en ' + (campo.name || campo.id || '?') + ' (valor protegido)');
      return;
    }
    const valor = String(campo.value || '').slice(0, 60);
    registrar('evento', 'campo', (campo.name || campo.id || 'campo') + ' = "' + valor + '"');
  }, true);
  document.addEventListener('change', (e) => {
    const campo = e.target.closest('input[type="checkbox"], input[type="radio"], select');
    if (!campo || campo.closest('#bitacoraPanel')) return;
    if (campo.type === 'checkbox' || campo.type === 'radio') {
      registrar('evento', 'campo', (campo.name || '?') + (campo.value ? ' [' + campo.value + ']' : '') + (campo.checked ? ' — marcado' : ' — desmarcado'));
    } else {
      registrar('evento', 'campo', (campo.name || campo.id || '?') + ' cambió a "' + String(campo.value).slice(0, 50) + '"');
    }
  }, true);

  // cambios de tema — observando la clase dark del documento
  new MutationObserver(() => {
    registrar('evento', 'tema', document.documentElement.classList.contains('dark') ? 'modo oscuro activado' : 'modo claro activado');
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // cambios de moneda — los botones del encabezado
  ['btnCRC', 'btnUSD'].forEach((id) => {
    document.addEventListener('click', (e) => {
      if (e.target.closest('#' + id)) registrar('evento', 'moneda', id === 'btnCRC' ? 'viendo en colones' : 'viendo en dolares');
    }, true);
  });

  // la navegacion misma narrada — llegada y salida de cada pagina
  registrar('evento', 'navegacion', 'llegaste a ' + location.pathname + (location.search ? ' con parametros' : ''));
  window.addEventListener('beforeunload', () => {
    registrar('evento', 'navegacion', 'saliendo de ' + location.pathname);
    guardarMemoria();
  });
  // el scroll profundo cuenta — solo una vez por pagina para no inundar
  let scrollNarrado = false;
  window.addEventListener('scroll', () => {
    if (scrollNarrado) return;
    const total = document.documentElement.scrollHeight - window.innerHeight;
    if (total > 400 && window.scrollY > total * 0.75) {
      scrollNarrado = true;
      registrar('evento', 'navegacion', 'llegaste casi al final de la pagina');
    }
  }, { passive: true });

  // estado de la sesion al cargar
  fetch('/api/v1/yo').then((r) => r.json()).then((d) => {
    registrar('evento', 'sesion', d.usuario ? 'sesion activa: ' + d.usuario : 'navegando sin sesion');
  }).catch(() => {});

  // ---------- la consola visible ----------
  function construir() {
    if (document.getElementById('bitacoraBoton')) return;
    const css = document.createElement('style');
    css.textContent = '' +
      '#bitacoraBoton{position:fixed;bottom:22px;left:22px;width:42px;height:42px;border-radius:50%;background:var(--bg-surface,#fff);border:1px solid var(--border-subtle,#e5d9c8);color:var(--text-secondary,#8a7c68);cursor:pointer;z-index:8990;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,0.15)}' +
      '#bitacoraBoton:hover{color:var(--accent-primary,#7a5230)}' +
      '#bitacoraBoton.hay-errores{color:#c0392b;border-color:#c0392b;animation:latidoError 1.6s ease-in-out infinite}' +
      '@keyframes latidoError{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}' +
      '#bitacoraPanel{position:fixed;bottom:72px;left:22px;width:430px;max-width:calc(100vw - 32px);height:380px;max-height:calc(100vh - 110px);background:var(--bg-surface,#fff);border:1px solid var(--border-subtle,#e5d9c8);border-radius:14px;z-index:8991;display:none;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.3);font-family:monospace}' +
      '#bitacoraPanel.abierto{display:flex}' +
      '.bitacora-cabeza{display:flex;align-items:center;gap:7px;padding:9px 12px;background:var(--accent-primary,#7a5230);color:#fff;font-size:0.78rem;font-weight:700}' +
      '.bitacora-filtros{display:flex;gap:4px;padding:6px 10px;border-bottom:1px solid var(--border-subtle,#e5d9c8)}' +
      '.bitacora-filtro{padding:4px 10px;border:1px solid var(--border-subtle,#e5d9c8);border-radius:999px;background:none;font-size:0.68rem;cursor:pointer;color:var(--text-secondary,#8a7c68);font-weight:700}' +
      '.bitacora-filtro.activo{background:var(--accent-primary,#7a5230);color:#fff;border-color:var(--accent-primary,#7a5230)}' +
      '.bitacora-filtro.f-error.activo{background:#c0392b;border-color:#c0392b}' +
      '#bitacoraLineas{flex:1;overflow-y:auto;padding:8px 10px;font-size:0.7rem;line-height:1.5}' +
      '.linea-bitacora{padding:2px 0;border-bottom:1px solid rgba(0,0,0,0.04);word-break:break-word}' +
      '.linea-bitacora .hora{color:var(--text-secondary,#999);margin-right:6px}' +
      '.linea-bitacora .origen{display:inline-block;padding:0 6px;border-radius:4px;font-size:0.62rem;margin-right:6px;background:rgba(122,82,48,0.1);color:var(--accent-primary,#7a5230)}' +
      '.linea-error{color:#c0392b;font-weight:700}' +
      '.linea-error .origen{background:#c0392b;color:#fff}' +
      '.linea-aviso{color:#b8860b}' +
      '.bitacora-acciones{margin-left:auto;display:flex;gap:5px}' +
      '.bitacora-acciones button{background:rgba(255,255,255,0.15);border:none;color:#fff;border-radius:6px;padding:3px 8px;font-size:0.66rem;cursor:pointer}' +
      '';
    document.head.appendChild(css);

    const boton = document.createElement('button');
    boton.id = 'bitacoraBoton';
    boton.type = 'button';
    boton.title = 'Consola de diagnostico';
    boton.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 17l6-6-6-6M12 19h8"/></svg>';
    boton.style.display = '';
    // en algunas paginas el boton arranca oculto por reglas viejas — la consola siempre se ve
    document.body.appendChild(boton);

    panel = document.createElement('div');
    panel.id = 'bitacoraPanel';
    panel.innerHTML = '<div class="bitacora-cabeza"><span>consola de diagnostico</span>' +
      '<div class="bitacora-acciones">' +
      '<button type="button" id="bitacoraWhatsApp" class="bitacora-wa" title="Enviar los errores por WhatsApp al soporte — funciona desde cualquier pais">WhatsApp</button>' +
      '<button type="button" id="bitacoraCopiar">copiar</button>' +
      '<button type="button" id="bitacoraLimpiar">limpiar</button>' +
      '<button type="button" id="bitacoraCerrar">✕</button>' +
      '</div></div>' +
      '<div class="bitacora-filtros">' +
      '<button type="button" class="bitacora-filtro activo" data-filtro="todo">todo</button>' +
      '<button type="button" class="bitacora-filtro f-error" data-filtro="error">errores</button>' +
      '<button type="button" class="bitacora-filtro" data-filtro="aviso">avisos</button>' +
      '<button type="button" class="bitacora-filtro" data-filtro="evento">eventos</button>' +
      '</div>' +
      '<div id="bitacoraLineas"></div>';
    document.body.appendChild(panel);

    boton.addEventListener('click', () => {
      panel.classList.toggle('abierto');
      try { sessionStorage.setItem('bitacoraAbierta', panel.classList.contains('abierto') ? '1' : '0'); } catch (eA) {}
      if (panel.classList.contains('abierto')) repintar();
    });
    document.getElementById('bitacoraCerrar').addEventListener('click', () => {
      panel.classList.remove('abierto');
      try { sessionStorage.setItem('bitacoraAbierta', '0'); } catch (eC) {}
    });
    document.getElementById('bitacoraLimpiar').addEventListener('click', () => { memoria.length = 0; guardarMemoria(); repintar(); });
    document.getElementById('bitacoraCopiar').addEventListener('click', () => {
      const texto = memoria.map((l) => l.hora + ' [' + l.nivel + '/' + l.origen + '] ' + l.mensaje).join('\n');
      // en http sin https el portapapeles seguro no existe — respaldo con el metodo clasico
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(texto).catch(() => {});
      } else {
        const area = document.createElement('textarea');
        area.value = texto;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try { document.execCommand('copy'); } catch (eCopy) {}
        area.remove();
      }
    });
    document.getElementById('bitacoraWhatsApp').addEventListener('click', () => {
      // soporte internacional — el numero va en formato mundial +506 para que el
      // enlace abra igual desde Costa Rica, Estados Unidos, China o donde sea
      const errores = memoria.filter((l) => l.nivel === 'error');
      const base = errores.length ? errores : memoria;
      const lineas = base.slice(-15).map((l) => l.hora + ' [' + l.nivel + '/' + l.origen + '] ' + l.mensaje);
      const cuerpo = 'REPORTE DE ERRORES — Kábita\n' +
        'pagina: ' + location.pathname + '\n' +
        'navegador: ' + navigator.userAgent.slice(0, 80) + '\n---\n' +
        lineas.join('\n');
      const url = 'https://wa.me/50686227500?text=' + encodeURIComponent(cuerpo.slice(0, 1800));
      window.open(url, '_blank', 'noopener');
      registrar('evento', 'soporte', 'errores enviados por whatsapp al +506 8622 7500');
    });
    panel.querySelectorAll('.bitacora-filtro').forEach((f) => {
      f.addEventListener('click', () => {
        panel.querySelectorAll('.bitacora-filtro').forEach((x) => x.classList.remove('activo'));
        f.classList.add('activo');
        filtroActual = f.dataset.filtro;
        repintar();
      });
    });

    // restaurar el historial de las paginas anteriores y el estado abierto/minimizado
    if (memoria.length) {
      registrar('evento', 'consola', '——— navegaste a ' + location.pathname + ' ———');
    }
    try {
      if (sessionStorage.getItem('bitacoraAbierta') === '1') {
        panel.classList.add('abierto');
        repintar();
      }
    } catch (eR) {}
    registrar('evento', 'consola', 'consola de diagnostico lista — registrando todo');
  }

  function htmlLinea(l) {
    const escapado = l.mensaje.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const rep = (l.repeticiones && l.repeticiones > 1) ? '<span class="rep-contador" style="color:var(--accent-secondary,#a07d3a); font-weight:800;"> ×' + l.repeticiones + '</span>' : '<span class="rep-contador"></span>';
    return '<div class="linea-bitacora linea-' + l.nivel + '"><span class="hora">' + l.hora + '</span><span class="origen">' + l.origen + '</span>' + escapado + rep + '</div>';
  }

  function repintar() {
    const zona = document.getElementById('bitacoraLineas');
    if (!zona) return;
    const lista = filtroActual === 'todo' ? memoria : memoria.filter((l) => l.nivel === filtroActual);
    zona.innerHTML = lista.map(htmlLinea).join('') || '<div style="color:var(--text-secondary);padding:10px;">sin registros todavia</div>';
    zona.scrollTop = zona.scrollHeight;
  }

  function pintarLinea(linea) {
    if (linea.nivel === 'error') {
      const boton = document.getElementById('bitacoraBoton');
      if (boton) boton.classList.add('hay-errores');
    }
    if (!panel || !panel.classList.contains('abierto')) return;
    if (filtroActual !== 'todo' && linea.nivel !== filtroActual) return;
    const zona = document.getElementById('bitacoraLineas');
    if (!zona) return;
    zona.insertAdjacentHTML('beforeend', htmlLinea(linea));
    zona.scrollTop = zona.scrollHeight;
  }

  // la consola nunca aparece por defecto — solo si el enlace de soporte tecnico la invoca
  function soporteInvocado() {
    return location.search.indexOf('soporte') !== -1 || location.hash.indexOf('soporte') !== -1;
  }

  let consolaDesbloqueada = false;
