// la bandeja interna de kabita — recibidos, enviados, bloqueados y eliminados
// con la barra lateral y el redactor en linea (etapa 2 — orden literal 2026-12-21)
(function _bandejaCorreos() {
  const lista = document.getElementById('correosLista');
  if (!lista) return;
  let bandeja = 'recibidos';
  let correosActuales = [];
  let correoAbierto = null;
  let correoAbiertoHilo = [];
  // amarre seguro — si el boton no existe (cache viejo) la pagina jamas revienta
  const atar = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };

  const esc = (t) => String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const sinHtml = (t) => {
    const div = document.createElement('div');
    div.innerHTML = t || '';
    return (div.textContent || '').replace(/\s+/g, ' ').trim();
  };
  function fechaLegible(momento) {
    const f = new Date(momento * 1000);
    const hoy = new Date();
    if (f.toDateString() === hoy.toDateString()) {
      return f.getHours().toString().padStart(2, '0') + ':' + f.getMinutes().toString().padStart(2, '0');
    }
    const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    return f.getDate() + ' ' + MESES[f.getMonth()];
  }

  async function cargar() {
    try {
      const r = await fetch(bandeja === 'contactos' ? '/api/correos/contactos' : '/api/correos?bandeja=' + bandeja);
      const d = await r.json();
      if (!d.ok) { lista.innerHTML = '<p class="corr-vacio">' + esc(d.error || 'no se pudo cargar') + '</p>'; return; }
      if (d.contactos) contactosActuales = d.contactos;
      correosActuales = d.correos || [];
      pintarSinLeer(d.sin_leer || 0);
      if (bandeja === 'contactos') {
        pintarContactos();
      } else {
        pintar(d);
      }
    } catch (e) {
      lista.innerHTML = '<p class="corr-vacio">Sin conexión — intentá recargar.</p>';
    }
  }
  window.kabitaCorreos = { recargar: cargar };

  function pintarSinLeer(n) {
    const pill = document.getElementById('corrSinLeer');
    if (!pill) return;
    pill.style.display = n > 0 ? '' : 'none';
    pill.textContent = n > 99 ? '99+' : String(n);
  }

  function pintar(d) {
    if (!correosActuales.length) {
      const vacios = {
        recibidos: 'Todavía no tenés correos recibidos.',
        enviados: 'Todavía no enviaste ningún correo.',
        eliminados: 'La papelera está vacía.',
        archivados: 'No tenés correos archivados.',
        errores: 'No hay errores reportados — toda consola pegada en el chat cae aquí.',
      };
      lista.innerHTML = '<p class="corr-vacio">' + (vacios[bandeja] || 'Nada por aquí.') + '</p>';
      return;
    }
    // conversaciones — todo lo de una persona vive dentro de su propio espacio (orden literal 2026-12-21)
    const hilos = {};
    correosActuales.forEach((c) => {
      const quien = (bandeja === 'enviados' ? (c.destinatarios || c.para) : c.de).toLowerCase();
      if (!hilos[quien]) hilos[quien] = [];
      hilos[quien].push(c);
    });
    const ordenados = Object.keys(hilos).sort((a, b) => hilos[b][0].momento - hilos[a][0].momento);
    lista.innerHTML = ordenados.map((quien) => {
      const hilo = hilos[quien];
      const ultimo = hilo[0];
      const sinLeer = hilo.filter((c) => !c.leido && bandeja === 'recibidos').length;
      return '<div class="corr-fila' + (sinLeer ? ' corr-noleido' : '') + '" data-quien="' + esc(quien) + '">' +
        '<div class="corr-fila-info">' +
        '<strong>' + esc(bandeja === 'enviados' ? 'para: ' + quien : quien) +
        (hilo.length > 1 ? ' <span class="corr-hilo-conteo">' + hilo.length + '</span>' : '') + '</strong>' +
        '<span class="corr-asunto">' + esc(ultimo.asunto || '(sin asunto)') + '</span>' +
        (ultimo.etiqueta === 'soporte' ? '<span class="corr-pill-soporte">soporte técnico</span>' : '') +
        '<span class="corr-frag">' + esc(sinHtml(ultimo.cuerpo).slice(0, 80)) + '</span>' +
        '</div>' +
        '<span class="corr-fecha">' + fechaLegible(ultimo.momento) + '</span>' +
        '</div>';
    }).join('');
    lista.querySelectorAll('.corr-fila[data-quien]').forEach((fila) => {
      fila.addEventListener('click', () => {
        const hilo = hilos[fila.dataset.quien];
        if (hilo) abrir(hilo);
      });
    });
  }

// contactos — cada persona que escribio alguna vez, con buscador en vivo (orden literal 2026-12-21)
  let contactosActuales = [];
  function pintarContactos() {
    lista.innerHTML = '<div class="corr-buscador-zona"><input type="text" id="corrBuscadorContactos" class="corr-input" placeholder="Buscar contacto por nombre o correo..." autocomplete="off"></div>' +
      '<div id="corrContactosLista"></div>';
    const input = document.getElementById('corrBuscadorContactos');
    input.addEventListener('input', () => pintarListaContactos(input.value));
    pintarListaContactos('');
    setTimeout(() => input.focus(), 80);
  }
  function pintarListaContactos(filtro) {
    const zona = document.getElementById('corrContactosLista');
    if (!zona) return;
    const t = (filtro || '').toLowerCase().trim();
    const visibles = contactosActuales.filter((c) =>
      !t || c.contacto.toLowerCase().includes(t) || (c.nombre || '').toLowerCase().includes(t));
    zona.innerHTML = visibles.length
      ? visibles.map((c) =>
        '<div class="corr-fila corr-contacto">' +
        '<div class="corr-fila-info">' +
        '<strong>' + esc(c.nombre || c.contacto) + (c.registrado ? '' : ' <span class="corr-incognito">sin registrar</span>') + '</strong>' +
        (c.nombre ? '<span class="corr-frag">' + esc(c.contacto) + '</span>' : '') +
        '</div>' +
        '<button type="button" class="corr-btn-plano corr-btn-escribir" data-para="' + esc(c.contacto) + '">Enviar mensaje</button>' +
        '</div>').join('')
      : '<p class="corr-vacio">' + (t ? 'Ningún contacto coincide con esa búsqueda.' : 'Todavía no hay contactos — se guardan solos cuando alguien te escribe.') + '</p>';
    zona.querySelectorAll('.corr-btn-escribir').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (window.kabitaRedactar) window.kabitaRedactar.abrir(btn.dataset.para.includes('@') ? btn.dataset.para : '', '');
      });
    });
  }

  async function abrir(hilo) {
    // el hilo llega con lo mas nuevo primero — la lectura va de viejo a nuevo como gmail
    const mensajes = hilo.slice().sort((a, b) => a.momento - b.momento);
    const ultimo = mensajes[mensajes.length - 1];
    correoAbierto = ultimo;
    correoAbiertoHilo = mensajes;
    const cuerpo = document.getElementById('lecturaCuerpo');
    const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    const fechaExacta = (momento) => {
      const f = new Date(momento * 1000);
      return f.getDate() + ' de ' + MESES[f.getMonth()] + ' de ' + f.getFullYear() + ', ' +
        f.getHours().toString().padStart(2, '0') + ':' + f.getMinutes().toString().padStart(2, '0');
    };
    cuerpo.innerHTML = '<h2 class="corr-modal-titulo">' + esc(ultimo.asunto || '(sin asunto)') + '</h2>' +
      mensajes.map((c) => {
        const contenido = /[<>]/.test(c.cuerpo) ? c.cuerpo : esc(c.cuerpo).replace(/\n/g, '<br>');
        return '<div class="corr-mensaje">' +
          '<p class="corr-meta"><strong>' + esc(c.de) + '</strong> — para ' + esc(c.destinatarios || c.para) +
          '<span class="corr-meta-fecha">' + fechaExacta(c.momento) + '</span>' +
          (c.copia ? '<br><em>copia oculta</em>' : '') + '</p>' +
          '<div class="corr-cuerpo-completo">' + contenido + '</div>' +
          ((c.adjuntos && c.adjuntos.length)
            ? '<div class="corr-adjuntos-lectura">' +
              c.adjuntos.map((a) =>
                (a.tipo && a.tipo.startsWith('image/')
                  ? '<a href="/api/correos/adjunto/' + a.id + '" target="_blank" class="corr-adj-imagen"><img src="/api/correos/adjunto/' + a.id + '" alt="' + esc(a.nombre) + '" loading="lazy"></a>'
                  : '<a href="/api/correos/adjunto/' + a.id + '" target="_blank" class="corr-adj-descarga">📎 ' + esc(a.nombre) + '</a>')
              ).join('') + '</div>'
            : '') +
          '</div>';
      }).join('');
    document.getElementById('btnArchivarCorreo').title = bandeja === 'archivados' ? 'Desarchivar' : 'Archivar';
    lista.style.display = 'none';
    document.getElementById('redactarEnLinea').style.display = 'none';
    document.getElementById('lecturaEnLinea').style.display = '';
    document.getElementById('lecturaEnLinea').scrollIntoView({ behavior: 'smooth', block: 'start' });
    // marcar leidos todos los del hilo
    if (bandeja === 'recibidos') {
      mensajes.filter((c) => !c.leido).forEach((c) => {
        fetch('/api/correos/' + c.id + '/leer', { method: 'POST' });
        c.leido = 1;
      });
    }
  }

  function cerrarLectura() {
    document.getElementById('lecturaEnLinea').style.display = 'none';
    lista.style.display = '';
    cargar();
  }
  atar('btnVolverLista', cerrarLectura);

  atar('btnEliminarCorreo', async () => {
    if (!correoAbiertoHilo.length) return;
    const accion = bandeja === 'eliminados' ? 'restaurar' : 'eliminar';
    for (const c of correoAbiertoHilo) {
      await fetch('/api/correos/' + c.id + '/' + accion, { method: 'POST' });
    }
    cerrarLectura();
  });

  atar('btnArchivarCorreo', async () => {
    if (!correoAbiertoHilo.length) return;
    for (const c of correoAbiertoHilo) {
      await fetch('/api/correos/' + c.id + '/archivar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ desarchivar: bandeja === 'archivados' })
      });
    }
    cerrarLectura();
  });

  atar('btnResponder', () => {
    if (!correoAbierto) return;
    const para = correoAbierto.de;
    const asunto = 'Re: ' + (correoAbierto.asunto || '');
    document.getElementById('lecturaEnLinea').style.display = 'none';
    if (window.kabitaRedactar) window.kabitaRedactar.abrir(para.includes('@') ? para : '', asunto);
  });

  // reenviar — el contenido sale tal cual hacia otros destinatarios (orden literal 2026-12-21)
  atar('btnReenviar', () => {
    if (!correoAbierto) return;
    const asunto = 'Reenv: ' + (correoAbierto.asunto || '');
    document.getElementById('lecturaEnLinea').style.display = 'none';
    if (window.kabitaRedactar) window.kabitaRedactar.abrir('', asunto, correoAbierto.cuerpo);
  });

  atar('btnRedactar', () => {
    if (window.kabitaRedactar) window.kabitaRedactar.abrir('', '');
  });

  document.querySelectorAll('.corr-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.corr-tab').forEach((t) => t.classList.remove('activo'));
      tab.classList.add('activo');
      bandeja = tab.dataset.bandeja;
      if (window.kabitaRedactar) window.kabitaRedactar.cerrar();
      document.getElementById('lecturaEnLinea').style.display = 'none';
      lista.style.display = '';
      cargar();
    });
  });

  cargar();
})();
