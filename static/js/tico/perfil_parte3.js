// ============ panel de estadisticas del comercio — dentro del perfil ============
  function graficaMensual(serie) {
    const meses = [];
    const ahora = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(ahora.getFullYear(), ahora.getMonth() - i, 1);
      meses.push(d.toISOString().slice(0, 7));
    }
    const valores = meses.map((m) => (serie && serie[m]) || 0);
    const max = Math.max(1, ...valores);
    const W = 340, H = 110, pad = 8;
    const pasoX = (W - pad * 2) / (meses.length - 1);
    const puntos = valores.map((v, i) => [pad + i * pasoX, H - pad - (v / max) * (H - pad * 2)]);
    const linea = puntos.map((pt, i) => (i === 0 ? 'M' : 'L') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1)).join(' ');
    const area = linea + ' L' + puntos[puntos.length - 1][0].toFixed(1) + ',' + (H - pad) + ' L' + puntos[0][0].toFixed(1) + ',' + (H - pad) + ' Z';
    const nombres = meses.map((m) => {
      const nombresMes = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      return nombresMes[parseInt(m.slice(5, 7), 10) - 1];
    });
    return '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" class="grafica-etoro">' +
      '<defs><linearGradient id="gradGraf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4af37" stop-opacity="0.45"/><stop offset="1" stop-color="#d4af37" stop-opacity="0.02"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#gradGraf)"/>' +
      '<path d="' + linea + '" fill="none" stroke="#a07d3a" stroke-width="2.5" stroke-linecap="round"/>' +
      puntos.map((pt, i) => '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="3.2" fill="#7a5230"><title>' + nombres[i] + ': ' + valores[i] + ' visitas</title></circle>').join('') +
      nombres.map((n, i) => '<text x="' + (pad + i * pasoX).toFixed(1) + '" y="' + (H + 13) + '" font-size="9" text-anchor="middle" fill="#998" >' + n + '</text>').join('') +
      '</svg>';
  }

  function tiempoPublicado(creado) {
    if (!creado) return 'fecha no registrada';
    const dias = Math.floor((Date.now() / 1000 - creado) / 86400);
    if (dias < 1) return 'publicado hoy';
    if (dias === 1) return '1 día publicado';
    if (dias < 30) return dias + ' días publicado';
    const meses = Math.floor(dias / 30);
    return meses === 1 ? '1 mes publicado' : meses + ' meses publicado';
  }

  async function abrirPanelStats(id, nombre) {
    const viejo = document.getElementById('modalStatsPerfil');
    if (viejo) viejo.remove();
    const fondo = document.createElement('div');
    fondo.className = 'modal-perfil';
    fondo.id = 'modalStatsPerfil';
    fondo.innerHTML = '<div class="modal-perfil-caja modal-stats-caja"><button type="button" class="modal-perfil-x" id="xStats">✕</button>' +
      '<h3>Estadísticas de ' + nombre.replace(/</g, '&lt;') + '</h3><p class="nota-campo">Cargando…</p></div>';
    document.body.appendChild(fondo);
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
    fondo.querySelector('#xStats').addEventListener('click', () => fondo.remove());
    let d;
    try {
      const r = await fetch('/api/v1/estancia/' + id + '/estadisticas');
      d = await r.json();
      if (!d.ok) throw new Error(d.error || 'sin permiso');
    } catch (err) {
      fondo.querySelector('.nota-campo').textContent = 'No se pudieron cargar — ' + err.message;
      return;
    }
    const cal = d.calificaciones || {};
    const caja = fondo.querySelector('.modal-stats-caja');
    const tarjetas = [
      ['visitas', d.consultas || 0],
      ['estrellas', cal.promedio ? Number(cal.promedio).toFixed(1) + ' ★' : '—'],
      ['votos', cal.votos || 0],
      ['likes', cal.likes || 0],
      ['en favoritos', d.favoritos || 0],
      ['compartido', d.compartidos || 0],
      ['comentarios', d.comentarios || 0],
      ['reservas activas', d.reservas_activas || 0],
      ['cancelaciones', d.cancelaciones || 0],
      ['anuncios', (d.anuncios || []).length],
      ['reportes', d.reportes || 0],
      ['llamadas', d.llamadas || 0],
      ['personas distintas', d.personas_distintas || 0],
      ['por whatsapp', d.compartir_whatsapp || 0],
      ['por correo', d.compartir_correo || 0],
      ['por enlace', d.compartir_enlace || 0],
    ].map((t) => '<div class="stats-mini"><strong>' + t[1] + '</strong><span>' + t[0] + '</span></div>').join('');
    // reservas activas detalladas — entrada, salida y huesped
    const reservasHtml = (d.reservas || []).length
      ? '<ul class="stats-mods">' + d.reservas.map((r) => '<li><strong>' + r.entrada + ' → ' + r.salida + '</strong> — ' + String(r.huesped || 'sin nombre').replace(/</g, '&lt;') + '</li>').join('') + '</ul>'
      : '<p class="nota-campo">Sin reservas activas en este momento.</p>';
    // todos los anuncios y noticias registradas
    const TIPOSANU = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', tormenta: 'Tormenta / clima', openhouse: 'Open house', noticia: 'Noticia' };
    const anunciosHtml = (d.anuncios || []).length
      ? '<ul class="stats-mods">' + d.anuncios.map((an) => '<li><strong>' + (TIPOSANU[an.tipo] || 'Noticia') + '</strong> · ' + an.fecha + (an.texto ? ' — ' + String(an.texto).replace(/</g, '&lt;').slice(0, 80) : '') + '</li>').join('') + '</ul>'
      : '<p class="nota-campo">Sin anuncios registrados todavía.</p>';
    const mods = (d.modificaciones || []).slice(0, 8).map((m) => {
      const f = new Date(m.momento * 1000);
      let campos = [];
      try { campos = JSON.parse(m.campos); } catch (e2) { campos = []; }
      return '<li>' + f.toLocaleDateString('es-CR') + ' — se editó: ' + campos.join(', ') + '</li>';
    }).join('');
    caja.innerHTML = '<button type="button" class="modal-perfil-x" id="xStats2">✕</button>' +
      '<h3>Estadísticas de ' + nombre.replace(/</g, '&lt;') + '</h3>' +
      '<p class="stats-tiempo">' + tiempoPublicado(d.creado) + '</p>' +
      (d.verificado ? '<p style="margin:2px 0 10px;"><span style="display:inline-flex; align-items:center; gap:6px; background:linear-gradient(135deg,#1e9e50,#27c463); color:#fff; font-weight:800; font-size:0.78rem; border-radius:999px; padding:5px 14px;">✔ comercio verificado por la plataforma</span></p>' : '<p style="margin:2px 0 10px; font-size:0.8rem; color:#8a7c68;">Comercio sin verificar todavía — la verificación la confirman los administradores.</p>') +
      '<div class="stats-rejilla">' + tarjetas + '</div>' +
      '<h4 class="stats-subtitulo">Visitas por mes</h4>' +
      graficaMensual(d.serie_mensual) +
      '<h4 class="stats-subtitulo">Reservas activas</h4>' + reservasHtml +
      '<h4 class="stats-subtitulo">Anuncios y noticias registradas</h4>' + anunciosHtml +
      (function () {
        const causas = d.reportes_causas || {};
        const llaves = Object.keys(causas);
        let html = '<h4 class="stats-subtitulo">Denuncias recibidas</h4>';
        if (!llaves.length) {
          html += '<p class="nota-campo">Ninguna denuncia — tu comercio anda en orden.</p>';
        } else {
          html += '<ul class="stats-mods">' + llaves.map((k) => '<li><strong>' + causas[k] + '</strong> × ' + String(k).replace(/</g, '&lt;') + '</li>').join('') + '</ul>';
          html += '<p class="nota-campo">Las denuncias son anónimas — jamás se muestra quién las hizo.</p>';
        }
        html += '<h4 class="stats-subtitulo">Comentarios de los huéspedes</h4>';
        const coms = d.comentarios_detalle || [];
        if (!coms.length) {
          html += '<p class="nota-campo">Sin comentarios todavía.</p>';
        } else {
          html += '<ul class="stats-mods">' + coms.map((c) => '<li>' + '★'.repeat(Math.max(1, Math.min(5, c.estrellas || 1))) + ' — ' + String(c.texto || '').replace(/</g, '&lt;') + '</li>').join('') + '</ul>';
        }
        return html;
      })() +
      '<h4 class="stats-subtitulo">Historial de modificaciones</h4>' +
      (mods ? '<ul class="stats-mods">' + mods + '</ul>' : '<p class="nota-campo">Sin modificaciones registradas todavía — cada edición que hagás queda anotada aquí con su fecha.</p>') +
      '<p class="nota-campo" style="margin-top:10px;">Los favoritos son anónimos: sabés cuántas personas te guardaron, jamás quiénes.</p>';
    caja.querySelector('#xStats2').addEventListener('click', () => fondo.remove());
  }

  lista.querySelectorAll('.btn-verificar-super').forEach((btn) => {
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      try {
        const res = await fetch('/api/v1/estancia/' + btn.dataset.id + '/verificar', { method: 'POST' });
        const d = await res.json();
        if (d.ok) {
          const ahora = d.verificado;
          btn.classList.toggle('ya-verificado', ahora);
          btn.textContent = ahora
            ? '✓ Verificado — tocar para quitar el sello'
            : 'Marcar como verificado (tras confirmar por WhatsApp / contacto directo)';
        } else {
          btn.textContent = 'Error — intentá de nuevo';
        }
      } catch (e2) { btn.textContent = 'Error — intentá de nuevo'; }
      btn.disabled = false;
    });
  });

  // boton visible de administradores — abre el detalle y aterriza en la seccion (orden 2026-12-14)
  lista.querySelectorAll('.btn-accion-delegados').forEach((btnDel) => {
    btnDel.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const idEst = btnDel.dataset.delegados;
      // abrir el detalle si esta cerrado
      const lapiz = lista.querySelector('.lapiz-estancia[data-abrir="' + idEst + '"]');
      const detalle = document.getElementById('detalle-' + idEst);
      if (detalle && detalle.style.display === 'none' && lapiz) lapiz.click();
      setTimeout(() => {
        const bloque = document.getElementById('delegados_' + idEst);
        if (bloque) {
          bloque.scrollIntoView({ behavior: 'smooth', block: 'center' });
          bloque.style.transition = 'box-shadow 0.4s';
          bloque.style.boxShadow = '0 0 0 3px rgba(212,175,55,0.55)';
          bloque.style.borderRadius = '12px';
          bloque.style.padding = '12px';
          setTimeout(() => { bloque.style.boxShadow = 'none'; }, 2200);
        }
      }, 350);
    });
  });

  // administradores delegados — cargar, agregar y quitar (orden 2026-12-14)
  const pintarDelegados = async (idEst) => {
    const zona = document.getElementById('lista_delegados_' + idEst);
    if (!zona) return;
    try {
      const r = await fetch('/api/v1/estancia/' + idEst + '/delegados');
      const d = await r.json();
      if (!d.ok) { zona.innerHTML = ''; return; }
      if (!d.delegados.length) {
        zona.innerHTML = '<p class="nota-campo" style="margin:2px 0;">Todavía no has delegado a nadie — podés agregar hasta 4 administradores.</p>';
        return;
      }
      zona.innerHTML = d.delegados.map((del) =>
        '<div style="display:flex; align-items:center; gap:10px; padding:7px 10px; border-radius:10px; background:rgba(160,125,58,0.07); border:1px solid rgba(160,125,58,0.25); margin-bottom:6px;">' +
        '<div style="flex:1;"><strong style="font-size:0.88rem;">' + String(del.nombre).replace(/</g, '&lt;') + '</strong>' +
        '<span style="display:block; font-size:0.78rem; color:#8a7c68;">' + String(del.correo).replace(/</g, '&lt;') + (del.telefono ? ' · ' + String(del.telefono).replace(/</g, '&lt;') : '') + '</span></div>' +
        '<button type="button" class="btn-quitar-delegado" data-est="' + idEst + '" data-del="' + del.id + '" style="border:1px solid rgba(192,57,43,0.4); background:transparent; color:#c0392b; border-radius:999px; padding:4px 12px; font-size:0.75rem; font-weight:700; cursor:pointer; font-family:inherit;">quitar</button>' +
        '</div>'
      ).join('');
      zona.querySelectorAll('.btn-quitar-delegado').forEach((btnQ) => {
        btnQ.addEventListener('click', async () => {
          if (!confirm('¿Quitar a este administrador? Perderá el acceso de inmediato.')) return;
          const rq = await fetch('/api/v1/estancia/' + btnQ.dataset.est + '/delegados/' + btnQ.dataset.del, { method: 'DELETE' });
          const dq = await rq.json();
          if (dq.ok) pintarDelegados(btnQ.dataset.est);
        });
      });
    } catch (e) { /* sin red — la lista queda vacia */ }
  };
  lista.querySelectorAll('.btn-agregar-delegado').forEach((btn) => {
    pintarDelegados(btn.dataset.id);
    btn.addEventListener('click', async () => {
      const idEst = btn.dataset.id;
      const aviso = document.getElementById('aviso_delegados_' + idEst);
      const cuerpo = {
        nombre: (document.getElementById('del_nombre_' + idEst).value || '').trim(),
        correo: (document.getElementById('del_correo_' + idEst).value || '').trim(),
        telefono: (document.getElementById('del_tel_' + idEst).value || '').trim(),
      };
      const ra = await fetch('/api/v1/estancia/' + idEst + '/delegados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(cuerpo),
      });
      const da = await ra.json();
      if (da.ok) {
        document.getElementById('del_nombre_' + idEst).value = '';
        document.getElementById('del_correo_' + idEst).value = '';
        document.getElementById('del_tel_' + idEst).value = '';
        if (aviso) aviso.textContent = 'Administrador agregado — ya puede administrar esta estancia con su correo.';
        pintarDelegados(idEst);
      } else if (aviso) {
        aviso.textContent = da.error || 'No se pudo agregar.';
      }
    });
  });

  lista.querySelectorAll('.btn-stats-perfil').forEach((btn) => {
    btn.addEventListener('click', () => abrirPanelStats(btn.dataset.id, btn.dataset.nombre));
  });

  // dominio personalizado — carga el actual y guarda variantes
  lista.querySelectorAll('.btn-guardar-slug').forEach((btn) => {
    const idEst = btn.dataset.id;
    const campo = document.getElementById('ed_slug_' + idEst);
    const aviso = document.getElementById('aviso_slug_' + idEst);
    const zonaEnlace = document.getElementById('enlace_slug_' + idEst);
    // el slug actual aparece de una vez
    fetch('/api/v1/estancia/' + idEst + '/slug').then((r) => r.json()).then((d) => {
      if (d.ok && campo) {
        campo.value = d.slug;
        campo.dataset.slugOriginal = d.slug;
        if (zonaEnlace) zonaEnlace.innerHTML = '<a href="' + d.enlace + '" target="_blank" style="color:var(--accent-secondary,#a07d3a); font-weight:700;">abrir tu página web</a>';
      }
    }).catch(() => {});
    btn.addEventListener('click', async () => {
      btn.disabled = true;
      btn.textContent = 'Guardando…';
      try {
        const res = await fetch('/api/v1/estancia/' + idEst + '/slug', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ slug: campo.value }),
        });
        const d = await res.json();
        if (d.ok) {
          campo.value = d.slug;
          if (aviso) aviso.style.color = '#4a7a3d';
          if (zonaEnlace) zonaEnlace.innerHTML = '<a href="' + d.enlace + '" target="_blank" style="color:var(--accent-secondary,#a07d3a); font-weight:700;">abrir tu página web</a>';
          if (window.narra) narra('perfil', 'dominio personalizado guardado: /c/' + d.slug);
        } else {
          if (aviso) { aviso.style.color = '#a03c30'; }
          btn.textContent = d.error || 'Error';
          setTimeout(() => { btn.textContent = 'Guardar'; }, 2600);
        }
      } catch (eS) {
        btn.textContent = 'Sin conexión';
        setTimeout(() => { btn.textContent = 'Guardar'; }, 2600);
      }
      btn.disabled = false;
      if (btn.textContent === 'Guardando…') btn.textContent = 'Guardar';
    });
  });

