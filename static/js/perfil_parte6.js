      const tituloM = document.getElementById('tituloMetricas');
      const cuerpoM = document.getElementById('cuerpoMetricas');
      const chevronM = document.getElementById('chevronMetricas');
      let metricasCargadas = false;
      tituloM.addEventListener('click', async () => {
        const abierto = cuerpoM.style.display !== 'none';
        cuerpoM.style.display = abierto ? 'none' : '';
        chevronM.classList.toggle('abierto', !abierto);
        tituloM.setAttribute('aria-expanded', String(!abierto));
        if (!abierto && !metricasCargadas) {
          metricasCargadas = true;
          await pintarMetricas();
        }
      });

      const nombresMes = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
      const etiquetaMes = (clave) => nombresMes[parseInt(clave.slice(5, 7), 10) - 1] + ' ' + clave.slice(2, 4);

      function graficaLineal(meses, valores, titulo) {
        const W = 520, H = 130, pad = 14;
        const max = Math.max(1, ...valores);
        const pasoX = valores.length > 1 ? (W - pad * 2) / (valores.length - 1) : 0;
        const puntos = valores.map((v, i) => [pad + i * pasoX, H - pad - (v / max) * (H - pad * 2)]);
        const linea = puntos.map((pt, i) => (i === 0 ? 'M' : 'L') + pt[0].toFixed(1) + ',' + pt[1].toFixed(1)).join(' ');
        const area = puntos.length ? linea + ' L' + puntos[puntos.length - 1][0].toFixed(1) + ',' + (H - pad) + ' L' + puntos[0][0].toFixed(1) + ',' + (H - pad) + ' Z' : '';
        return '<div class="metrica-grafica-caja">' +
          '<div class="metrica-grafica-titulo">' + titulo + '</div>' +
          '<svg viewBox="0 0 ' + W + ' ' + (H + 18) + '" class="metrica-grafica">' +
          '<defs><linearGradient id="gradMet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5230" stop-opacity="0.4"/><stop offset="1" stop-color="#7a5230" stop-opacity="0.02"/></linearGradient></defs>' +
          (puntos.length ? '<path d="' + area + '" fill="url(#gradMet)"/>' : '') +
          '<path d="' + linea + '" fill="none" stroke="#7a5230" stroke-width="2.5" stroke-linecap="round"/>' +
          puntos.map((pt, i) => '<circle cx="' + pt[0].toFixed(1) + '" cy="' + pt[1].toFixed(1) + '" r="3.6" fill="' + (valores[i] === max && max > 0 ? '#c0392b' : '#7a5230') + '"><title>' + meses[i] + ': ' + valores[i] + ' registros</title></circle>').join('') +
          puntos.map((pt, i) => valores[i] > 0 ? '<text x="' + pt[0].toFixed(1) + '" y="' + (pt[1] - 7).toFixed(1) + '" font-size="9.5" font-weight="800" text-anchor="middle" fill="#7a5230">' + valores[i] + '</text>' : '').join('') +
          meses.map((m, i) => '<text x="' + (pad + i * pasoX).toFixed(1) + '" y="' + (H + 13) + '" font-size="8.5" text-anchor="middle" fill="#998">' + etiquetaMes(m) + '</text>').join('') +
          '</svg></div>';
      }

      function tarjetaNumero(etiqueta, valor, detalle) {
        return '<div class="metrica-tarjeta"><div class="metrica-tarjeta-num">' + valor + '</div>' +
          '<div class="metrica-tarjeta-etq">' + etiqueta + '</div>' +
          (detalle ? '<div class="metrica-tarjeta-det">' + detalle + '</div>' : '') + '</div>';
      }

      function listaMetrica(titulo, filas, unidad, enlace) {
        let html = '<div class="metrica-lista-caja"><div class="metrica-grafica-titulo">' + titulo + '</div>';
        if (!filas.length) {
          html += '<p class="nota-campo" style="margin:4px 0;">Nada por aquí todavía.</p>';
        } else {
          html += filas.map((f) => {
            const nombre = String(f.nombre || '').replace(/</g, '&lt;');
            const cant = f.cantidad !== undefined ? f.cantidad : (f.reportes !== undefined ? f.reportes : '');
            const cuerpo = '<span class="metrica-lista-nombre">' + nombre + '</span>' +
              (cant !== '' ? '<span class="metrica-lista-cant">' + cant + ' ' + unidad + '</span>' : '');
            return enlace ? '<a class="metrica-lista-fila" href="/estancia/' + f.id + '">' + cuerpo + '</a>'
                          : '<div class="metrica-lista-fila">' + cuerpo + '</div>';
          }).join('');
        }
        return html + '</div>';
      }


      // grafica de pastel por provincia — calcada de la referencia de caminatas (2026-12-20)
      const COLORES_PROVINCIA = {
        'San José': '#7a3ec8', 'Alajuela': '#e6a800', 'Cartago': '#55565a', 'Heredia': '#1f8a3b',
        'Guanacaste': '#8a6d52', 'Puntarenas': '#4472a8', 'Limón': '#8f1d2c', 'Sin provincia': '#9a9a9a',
      };
      const colorProvincia = (nombre) => COLORES_PROVINCIA[nombre] || '#b0703a';

      function graficaPieProvincias(datos) {
        const total = datos.reduce((s, d) => s + d.cantidad, 0);
        if (!total) return '';
        const R = 88, cx = 100, cy = 100;
        let angulo = -Math.PI / 2;
        const partes = datos.filter((d) => d.cantidad > 0);
        let slices = '';
        let etiquetas = '';
        partes.forEach((d) => {
          const frac = d.cantidad / total;
          const color = colorProvincia(d.provincia);
          if (frac >= 0.9999) {
            slices += '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="' + color + '" stroke="#f6f1e7" stroke-width="1.5"/>';
          } else {
            const a2 = angulo + frac * Math.PI * 2;
            const x1 = cx + R * Math.cos(angulo), y1 = cy + R * Math.sin(angulo);
            const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
            const grande = frac > 0.5 ? 1 : 0;
            slices += '<path d="M' + cx + ',' + cy + ' L' + x1.toFixed(1) + ',' + y1.toFixed(1) +
              ' A' + R + ',' + R + ' 0 ' + grande + ' 1 ' + x2.toFixed(1) + ',' + y2.toFixed(1) +
              ' Z" fill="' + color + '" stroke="#f6f1e7" stroke-width="1.5"><title>' + d.provincia + ': ' + d.cantidad + '</title></path>';
            const medio = angulo + frac * Math.PI;
            const lx = cx + (R + 18) * Math.cos(medio), ly = cy + (R + 18) * Math.sin(medio);
            const ancla = Math.cos(medio) >= 0 ? 'start' : 'end';
            etiquetas += '<line x1="' + (cx + (R - 4) * Math.cos(medio)).toFixed(1) + '" y1="' + (cy + (R - 4) * Math.sin(medio)).toFixed(1) +
              '" x2="' + lx.toFixed(1) + '" y2="' + ly.toFixed(1) + '" stroke="#b9ac93" stroke-width="1"/>' +
              '<text x="' + lx.toFixed(1) + '" y="' + (ly - 2).toFixed(1) + '" font-size="10" font-weight="700" fill="#6b5d43" text-anchor="' + ancla + '">' + (frac * 100).toFixed(1) + '%</text>';
            angulo = a2;
          }
        });
        const filas = datos.map((d) =>
          '<div class="pie-fila"><span class="pie-punto" style="background:' + colorProvincia(d.provincia) + ';"></span>' +
          '<span class="pie-nombre">' + d.provincia + '</span><span class="pie-cant">' + d.cantidad + '</span></div>').join('');
        const pildoras = datos.map((d) =>
          '<span class="pie-pildora" style="background:' + colorProvincia(d.provincia) + ';">' + d.provincia.toUpperCase() + ' (' + d.cantidad + ')</span>').join('');
        return '<div class="metrica-lista-caja pie-caja"><div class="metrica-grafica-titulo">Estancias por provincia — dónde está la oferta del país</div>' +
          '<div class="pie-flex">' +
          '<svg viewBox="0 0 200 200" class="pie-svg">' + slices + etiquetas + '</svg>' +
          '<div class="pie-info"><div class="pie-total">' + total + '</div><div class="pie-total-sub">estancias activas en total</div>' + filas + '</div>' +
          '</div><div class="pie-pildoras">' + pildoras + '</div></div>';
      }

      async function pintarMetricas() {
        const cont = document.getElementById('metricasContenido');
        cont.innerHTML = '<p class="nota-campo">Cargando métricas…</p>';
        try {
          const res = await fetch('/api/v1/admin/metricas');
          const m = await res.json();
          if (!m.ok) {
            cont.innerHTML = '<p class="nota-campo">' + (m.mensaje || 'No se pudieron cargar.') + '</p>';
            return;
          }
          // en pantalla angosta la linea se parte en dos semestres — en PC va entera
          const angosta = window.innerWidth <= 640;
          let graficas = '';
          if (angosta) {
            graficas =
              graficaLineal(m.meses.slice(0, 6), m.registros_por_mes.slice(0, 6), 'Empresas registradas — primer semestre') +
              graficaLineal(m.meses.slice(6, 12), m.registros_por_mes.slice(6, 12), 'Empresas registradas — segundo semestre');
          } else {
            graficas = graficaLineal(m.meses, m.registros_por_mes, 'Empresas registradas por mes — los picos rojos son los meses con más registros');
          }
          const activas = (m.por_estado.aprobada || 0) + (m.por_estado.pendiente_revision || 0);
          const eliminadas = m.por_estado.eliminada || 0;
          const nombresFuente = {
            directo: 'Directo — escribieron el dominio', facebook: 'Facebook', instagram: 'Instagram',
            whatsapp: 'WhatsApp', tiktok: 'TikTok', 'x/twitter': 'X / Twitter',
            buscador: 'Buscadores (Google, Bing…)', 'otro-sitio': 'Otros sitios',
          };
          const listaFuentes = (m.por_fuente || []).map((f) =>
            '<div class="metrica-lista-fila"><span class="metrica-lista-nombre">' + (nombresFuente[f.fuente] || f.fuente) + '</span><span class="metrica-lista-cant">' + f.cantidad + '</span></div>').join('') || '<p class="nota-campo" style="margin:4px 0;">Aún no hay entradas registradas — el conteo empezó hoy.</p>';
          const listaPaginas = (m.paginas_entrada || []).map((f) =>
            '<div class="metrica-lista-fila"><span class="metrica-lista-nombre">' + String(f.pagina).replace(/</g, '&lt;') + '</span><span class="metrica-lista-cant">' + f.cantidad + '</span></div>').join('') || '<p class="nota-campo" style="margin:4px 0;">Sin datos todavía.</p>';
          // la agenda de personas — quien es comercio, quien visitante registrado y cuantas veces entra cada uno
          const fechaCorta = (ts) => {
            if (!ts) return 'nunca ha entrado';
            const f = new Date(ts * 1000);
            return f.toLocaleDateString('es-CR') + ' ' + f.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' });
          };
          const filasAgenda = (m.agenda || []).map((p) =>
            '<div class="metrica-lista-fila agenda-fila">' +
            '<div class="agenda-quien">' +
            '<span class="metrica-lista-nombre">' + (p.nombre ? '<strong>' + String(p.nombre).replace(/</g, '&lt;') + '</strong> · ' : '') + String(p.correo).replace(/</g, '&lt;') + '</span>' +
            '<span class="agenda-ultima">última entrada: ' + fechaCorta(p.ultima) + '</span>' +
            '</div>' +
            '<span class="agenda-tipo agenda-tipo-' + (p.tipo === 'comercio' ? 'comercio' : 'visitante') + '">' + p.tipo + '</span>' +
            '<span class="metrica-lista-cant">' + p.conexiones + ' entradas</span>' +
            '</div>').join('') || '<p class="nota-campo" style="margin:4px 0;">Todavía no hay personas registradas.</p>';
          const anon = m.visitantes_anonimos || { cantidad: 0, entradas: 0 };
          cont.innerHTML =
            graficaPieProvincias(m.por_provincia || []) +
            graficas +
            '<div class="metrica-grafica-titulo" style="margin-top:4px;">Concurrencia — la gente que entra a la página</div>' +
            '<div class="metrica-tarjetas">' +
            tarjetaNumero('entradas hoy', m.entradas_hoy, 'personas que entraron') +
            tarjetaNumero('entradas en 7 días', m.entradas_7d, 'la última semana') +
            tarjetaNumero('entradas en 30 días', m.entradas_30d, 'el último mes') +
            tarjetaNumero('visitantes sin registrar', anon.cantidad, anon.entradas + ' entradas anónimas por IP') +
            '</div>' +
            '<div class="metrica-lista-caja" style="margin-bottom:14px;"><div class="metrica-grafica-titulo">Agenda de personas — comercio o visitante, y cuántas veces entra cada uno</div>' + filasAgenda + '</div>' +
            '<div class="metrica-listas" style="margin-bottom:14px;">' +
            '<div class="metrica-lista-caja"><div class="metrica-grafica-titulo">Por dónde entran — redes, directo o buscadores</div>' + listaFuentes + '</div>' +
            '<div class="metrica-lista-caja"><div class="metrica-grafica-titulo">A dónde entran — páginas de llegada</div>' + listaPaginas + '</div>' +
            '</div>' +
            '<div class="metrica-tarjetas">' +
            tarjetaNumero('empresas registradas', m.total_empresas, activas + ' activas · ' + eliminadas + ' retiradas') +
            tarjetaNumero('personas registradas', m.total_usuarios, m.usuarios_nuevos30 + ' nuevas en 30 días') +
            tarjetaNumero('empresas con reportes', m.empresas_con_reportes, 'quejas de personas') +
            tarjetaNumero('visitas totales', m.total_visitas, 'consultas de estancias') +
            tarjetaNumero('favoritos totales', m.total_favoritos, 'corazones guardados') +
            tarjetaNumero('llegaron en 30 días', m.nuevas30.length, 'empresas nuevas') +
            '</div>' +
            '<div class="metrica-listas">' +
            listaMetrica('Quién nuevo llega — últimas en registrarse', m.nuevas30.map((f) => ({ id: f.id, nombre: f.nombre })), '', true) +
            listaMetrica('Quién se retira — empresas eliminadas', m.retiradas.map((f) => ({ id: f.id, nombre: f.nombre })), '', true) +
            listaMetrica('Empresas con más reportes', m.detalle_reportes, 'reportes', true) +
            listaMetrica('Las menos visitadas', m.menos_visitadas, 'visitas', true) +
            listaMetrica('Las más visitadas', m.mas_visitadas, 'visitas', true) +
            listaMetrica('Las que menos favoritos reciben', m.menos_favoritos, 'favoritos', true) +
            '</div>';
        } catch (e) {
          cont.innerHTML = '<p class="nota-campo">Sin conexión — no se pudieron cargar las métricas.</p>';
        }
      }
    }
  }


  // buscador por todos los criterios + paginacion de 10 en estancias registradas
  // (orden 2026-12-18) — esconde y muestra tarjetas, jamas las reescribe: los
  // eventos de cada tarjeta quedan intactos
  function instalarBusquedaEstancias() {
    const lista = document.getElementById('listaEstancias');
    if (!lista) return;
    const tarjetas = Array.from(lista.querySelectorAll('.mi-estancia'));
    if (!tarjetas.length) return;
    const POR_PAGINA = 10;
    const normalizar = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

    const caja = document.createElement('div');
    caja.id = 'busquedaEstancias';
    caja.style.cssText = 'margin:10px 0 12px;';
    caja.innerHTML = '<input type="search" id="inputBuscaEstancias" placeholder="Buscar por nombre, identificación, capacidad, anfitrión, correo, cantón…" maxlength="80" style="width:100%;padding:11px 16px;border-radius:12px;border:1.5px solid rgba(122,82,48,0.3);font-family:inherit;font-size:0.9rem;box-sizing:border-box;background:var(--surface,#fff);color:var(--text-primary,#2c2418);">';
    lista.parentNode.insertBefore(caja, lista);

    const nav = document.createElement('div');
    nav.id = 'paginacionEstancias';
    nav.style.cssText = 'display:none;align-items:center;justify-content:center;gap:10px;margin:12px 0 4px;font-size:0.85rem;';
    lista.parentNode.insertBefore(nav, lista.nextSibling);

    let pagina = 1;
    let visibles = tarjetas.slice();
    const textos = new Map(tarjetas.map((t) => [t, normalizar(t.textContent)]));

    function pintar() {
      const totalPaginas = Math.max(1, Math.ceil(visibles.length / POR_PAGINA));
      if (pagina > totalPaginas) pagina = totalPaginas;
      const inicio = (pagina - 1) * POR_PAGINA;
      const enPagina = new Set(visibles.slice(inicio, inicio + POR_PAGINA));
      tarjetas.forEach((t) => { t.style.display = enPagina.has(t) ? '' : 'none'; });
      const agregar = document.getElementById('btnAgregarEstancia');
      if (visibles.length <= POR_PAGINA) {
        nav.style.display = 'none';
      } else {
        nav.style.display = 'flex';
        nav.innerHTML =
          '<button type="button" id="pagAntE" ' + (pagina === 1 ? 'disabled' : '') + ' style="padding:7px 14px;border-radius:999px;border:1.5px solid rgba(122,82,48,0.35);background:none;cursor:pointer;font-family:inherit;font-weight:700;color:var(--text-primary,#2c2418);">&larr;</button>' +
          '<span style="font-weight:700;color:var(--text-secondary,#8a7c68);">página ' + pagina + ' de ' + totalPaginas + ' · ' + visibles.length + ' estancias</span>' +
          '<button type="button" id="pagSigE" ' + (pagina === totalPaginas ? 'disabled' : '') + ' style="padding:7px 14px;border-radius:999px;border:1.5px solid rgba(122,82,48,0.35);background:none;cursor:pointer;font-family:inherit;font-weight:700;color:var(--text-primary,#2c2418);">&rarr;</button>';
        const ant = nav.querySelector('#pagAntE');
        const sig = nav.querySelector('#pagSigE');
        if (ant) ant.onclick = () => { if (pagina > 1) { pagina -= 1; pintar(); } };
        if (sig) sig.onclick = () => { if (pagina < totalPaginas) { pagina += 1; pintar(); } };
      }
      if (agregar) lista.parentNode.insertBefore(agregar, nav.nextSibling);
    }

    const input = caja.querySelector('#inputBuscaEstancias');
    input.addEventListener('input', () => {
      const q = normalizar(input.value.trim());
      visibles = q ? tarjetas.filter((t) => textos.get(t).includes(q)) : tarjetas.slice();
      pagina = 1;
      pintar();
    });
    pintar();
  }


  // BLINDAJE 2026-12-18 — PROHIBIDO modificar esta funcion ni la insignia de verificacion
  // insignia de verificacion en estancias registradas — solo superusuarios:
  // el estado se vuelve enlace a la pagina de revision; si esta verificada es
  // un escudo verde parpadeante con quien verifico, fecha y hora (orden 2026-12-18)
  function adornarVerificacionEstancias() {
    if (!datosPerfil.es_super) return;
    document.querySelectorAll('#listaEstancias .mi-estancia').forEach((tarjeta) => {
      const id = tarjeta.getAttribute('data-id');
      const datos = datosPerfil.estancias.find((x) => String(x.id) === String(id));
      const insignia = tarjeta.querySelector('.mi-estancia-estado');
      if (!insignia || !datos) return;
      const enlace = document.createElement('a');
      enlace.href = '/revision/' + id;
      enlace.className = insignia.className + ' enlace-revision';
      enlace.title = 'Abrir la verificación de este comercio';
      enlace.style.cssText = 'text-decoration:none;cursor:pointer;display:inline-flex;align-items:center;gap:5px;';
      if (datos.verificado) {
        enlace.innerHTML =
          '<span class="escudito-verificado" style="width:20px;height:20px;"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg></span> verificado';
      } else {
        enlace.textContent = insignia.textContent;
      }
      insignia.replaceWith(enlace);
      enlace.addEventListener('click', (ev) => { ev.stopPropagation(); });
      // quien verifico, fecha y hora — linea discreta bajo el contacto del anfitrion
      if (datos.verificado && datos.verificacion) {
        const v = datos.verificacion;
        const fecha = new Date(v.momento * 1000);
        const info = tarjeta.querySelector('.mi-estancia-info');
        if (info && !info.querySelector('.linea-verificacion')) {
          const linea = document.createElement('span');
          linea.className = 'mi-estancia-dueno linea-verificacion';
          linea.style.color = '#2d8a4e';
          linea.textContent = 'verificada por ' + v.superusuario + ' — ' +
            fecha.toLocaleDateString('es-CR') + ' ' + fecha.toLocaleTimeString('es-CR');
          info.appendChild(linea);
        }
      }
    });
  }

})();

// cerrar sesion desde el pie del perfil — la barra ya no lo carga
(function () {
  const btn = document.getElementById('btnCerrarSesion');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    location.href = '/';
  });
})();
