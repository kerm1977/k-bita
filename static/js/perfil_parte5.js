// ============ favoritos de la persona ============
  try {
    const resF = await fetch('/api/v1/perfil/favoritos');
    const df = await resF.json();
    if (df.ok && df.favoritos.length) {
      document.getElementById('seccionFavoritos').style.display = '';
      document.getElementById('listaFavoritos').innerHTML = df.favoritos.map((f) => `
        <a class="mi-estancia fila-favorito" href="/estancia/${f.id}">
          <span class="mi-estancia-fila" style="cursor:pointer;">
            ${f.foto ? `<img src="${f.foto}" alt="" class="mi-estancia-foto">` : '<div class="mi-estancia-foto mi-estancia-sin-foto"></div>'}
            <div class="mi-estancia-info">
              <strong>${f.nombre}</strong>
              <span class="mi-estancia-meta">${f.tipo} · ${f.canton || ''}, ${f.provincia || ''}</span>
              ${f.precio_crc ? '<span class="mi-estancia-id">₡' + Number(f.precio_crc).toLocaleString('es-CR') + ' / noche</span>' : ''}
            </div>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="#c0392b" stroke="#c0392b" stroke-width="1.5" style="flex:none; margin-right:14px;"><path d="M12 21c-4.8-3.6-8.5-6.8-8.5-11A4.5 4.5 0 0112 6.6 4.5 4.5 0 0120.5 10c0 4.2-3.7 7.4-8.5 11z"/></svg>
          </span>
        </a>`).join('');
    }
  } catch (e) { /* sin favoritos o sin red — la seccion queda oculta */ }

  // ============ notificaciones — colapsadas, paginadas de a 5, con copiar/borrar/respaldar ============
  try {
    const resN = await fetch('/api/v1/perfil/notificaciones');
    const dn = await resN.json();
    // orden 2026-12-14: la seccion se muestra SIEMPRE que la api responda — aunque no haya
    // notificaciones, el titulo colapsado tiene que estar visible para superusuarios y todos
    if (dn.ok) {
      document.getElementById('seccionNotificaciones').style.display = '';
      const badge = document.getElementById('badgeSinLeer');
      let sinLeer = dn.sin_leer;
      const pintarBadge = () => {
        // la tarjeta parpadea con el halo de consultas en vivo mientras haya sin leer (orden 2026-12-21)
        const seccionN = document.getElementById('seccionNotificaciones');
        if (seccionN) seccionN.classList.toggle('notif-alerta-activa', sinLeer > 0);
        if (sinLeer > 0) {
          badge.textContent = String(sinLeer);
          badge.style.display = '';
        } else {
          badge.style.display = 'none';
        }
      };
      pintarBadge();

      const listaEl = document.getElementById('listaNotificaciones');
      const pagEl = document.getElementById('paginacionNotif');
      const cuerpo = document.getElementById('cuerpoNotificaciones');
      const titulo = document.getElementById('tituloNotificaciones');
      const chevron = document.getElementById('chevronNotif');
      const POR_PAGINA = 5;
      let pagina = 1;
      let notifs = dn.notificaciones;
      let marcadasLeidas = false;

      const nombreEmisor = (e) =>
        String(e).startsWith('admin:') ? 'La Tribu — administración'
        : e === 'reporte' ? 'Reporte de comercio'
        : e === 'visita' ? 'Actividad de tu comercio'
        : e === 'like' ? 'Te calificaron'
        : 'La plataforma';

      function htmlNotif(n) {
        const f = new Date(n.momento * 1000);
        let meta = null;
        try { meta = n.meta ? JSON.parse(n.meta) : null; } catch (e0) { meta = null; }
        let botones = '';
        if (n.emisor === 'reporte' && meta) {
          const tel = String(meta.telefono || '').replace(/\D/g, '').replace(/^506/, '');
          const telOk = /^[678]\d{7}$/.test(tel);
          const saludo = encodeURIComponent('Hola — le escribe la administración de Kábita. Recibimos una queja de una persona respecto a "' + (meta.nombre || '') + '". Motivo del reporte: ' + (meta.motivo || '') + '. Necesitamos conocer su versión de lo que pasó para entender la situación. La identidad de quien reporta es confidencial.');
          botones =
            '<div class="notif-reporte-acciones">' +
            (telOk ? '<a class="btn-notif-whatsapp" target="_blank" rel="noopener" href="https://wa.me/506' + tel + '?text=' + saludo + '">Contactar al comercio por WhatsApp</a>' : '<span class="nota-campo" style="margin:0;">El comercio no tiene WhatsApp válido registrado</span>') +
            '<button type="button" class="btn-notif-resolver" data-reporte="' + meta.reporte_id + '" data-reportante="' + String(meta.reportante || '').replace(/"/g, '&quot;') + '">Resolver reporte</button>' +
            '</div>';
        }
        return '<div class="notificacion-item' + (n.leida ? '' : ' no-leida') + '" data-notif="' + n.id + '">' +
          '<div class="notificacion-emisor">' + nombreEmisor(n.emisor) + '</div>' +
          '<div class="notificacion-texto">' + String(n.mensaje).replace(/</g, '&lt;') + '</div>' +
          botones +
          '<div class="notificacion-fecha">' + f.toLocaleDateString('es-CR') + ' ' + f.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' }) + '</div>' +
          '<div class="notif-acciones-item">' +
          '<button type="button" class="btn-notif-accion btn-notif-copiar" data-notif="' + n.id + '">Copiar</button>' +
          '<button type="button" class="btn-notif-accion peligro btn-notif-borrar" data-notif="' + n.id + '">Borrar</button>' +
          '</div>' +
          '</div>';
      }

      function pintarPagina() {
        const totalPaginas = Math.max(1, Math.ceil(notifs.length / POR_PAGINA));
        if (pagina > totalPaginas) pagina = totalPaginas;
        const desde = (pagina - 1) * POR_PAGINA;
        listaEl.innerHTML = notifs.slice(desde, desde + POR_PAGINA).map(htmlNotif).join('') || '<p class="nota-campo">No quedan notificaciones.</p>';
        if (totalPaginas <= 1) {
          pagEl.innerHTML = '';
        } else {
          let botonesPag = '<button type="button" class="notif-pag-btn" data-pag="anterior" ' + (pagina === 1 ? 'disabled' : '') + '>‹</button>';
          for (let i = 1; i <= totalPaginas; i++) {
            botonesPag += '<button type="button" class="notif-pag-btn' + (i === pagina ? ' activa' : '') + '" data-pag="' + i + '">' + i + '</button>';
          }
          botonesPag += '<button type="button" class="notif-pag-btn" data-pag="siguiente" ' + (pagina === totalPaginas ? 'disabled' : '') + '>›</button>';
          pagEl.innerHTML = botonesPag;
        }
        conectarBotonesItem();
      }

      function conectarBotonesItem() {
        listaEl.querySelectorAll('.btn-notif-copiar').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const n = notifs.find((x) => String(x.id) === btn.dataset.notif);
            if (!n) return;
            const texto = nombreEmisor(n.emisor) + ' — ' + n.mensaje;
            try {
              await navigator.clipboard.writeText(texto);
              btn.textContent = 'Copiada ✓';
            } catch (e1) {
              const area = document.createElement('textarea');
              area.value = texto;
              document.body.appendChild(area);
              area.select();
              document.execCommand('copy');
              area.remove();
              btn.textContent = 'Copiada ✓';
            }
            setTimeout(() => { btn.textContent = 'Copiar'; }, 1600);
          });
        });
        listaEl.querySelectorAll('.btn-notif-borrar').forEach((btn) => {
          btn.addEventListener('click', async () => {
            btn.disabled = true;
            try {
              await fetch('/api/v1/perfil/notificaciones/' + btn.dataset.notif + '/borrar', { method: 'POST' });
            } catch (e1) { /* si no hay red igual la quitamos de la vista */ }
            notifs = notifs.filter((x) => String(x.id) !== btn.dataset.notif);
            pintarPagina();
          });
        });
        conectarResolutores();
      }

      pagEl.addEventListener('click', (ev) => {
        const btn = ev.target.closest('.notif-pag-btn');
        if (!btn || btn.disabled) return;
        const totalPaginas = Math.max(1, Math.ceil(notifs.length / POR_PAGINA));
        if (btn.dataset.pag === 'anterior') pagina = Math.max(1, pagina - 1);
        else if (btn.dataset.pag === 'siguiente') pagina = Math.min(totalPaginas, pagina + 1);
        else pagina = parseInt(btn.dataset.pag, 10);
        pintarPagina();
      });

      // colapsada por defecto — al abrirla por primera vez se marcan como leidas
      titulo.addEventListener('click', () => {
        const abierto = cuerpo.style.display !== 'none';
        cuerpo.style.display = abierto ? 'none' : '';
        chevron.classList.toggle('abierto', !abierto);
        titulo.setAttribute('aria-expanded', String(!abierto));
        if (!abierto && !marcadasLeidas) {
          marcadasLeidas = true;
          fetch('/api/v1/perfil/notificaciones/leer', { method: 'POST' }).catch(() => {});
          sinLeer = 0;
          pintarBadge();
          notifs.forEach((n) => { n.leida = true; });
          pintarPagina();
        }
      });

      // respaldo en JSON — descarga todas las notificaciones con fecha en el nombre
      document.getElementById('btnRespaldarNotif').addEventListener('click', () => {
        const datos = {
          usuario: datosPerfil.usuario,
          respaldado: new Date().toISOString(),
          total: notifs.length,
          notificaciones: notifs.map((n) => ({
            id: n.id, emisor: n.emisor, mensaje: n.mensaje, leida: n.leida,
            fecha: new Date(n.momento * 1000).toISOString(),
          })),
        };
        const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'notificaciones-' + new Date().toISOString().slice(0, 10) + '.json';
        a.click();
        URL.revokeObjectURL(a.href);
      });

      // eliminar todas las leidas — primero el modal de confirmacion, jamas de un solo golpe
      document.getElementById('btnLimpiarNotif').addEventListener('click', () => {
        const cantidadLeidas = notifs.filter((n) => n.leida).length;
        const capa = document.createElement('div');
        capa.className = 'modal-perfil';
        capa.innerHTML =
          '<div class="modal-perfil-caja" style="width:min(340px,100%); text-align:center;">' +
          '<button type="button" class="modal-perfil-x" id="xLimpiar">✕</button>' +
          '<h3 style="margin-top:0; color:#a03c30;">Eliminar notificaciones leídas</h3>' +
          (cantidadLeidas
            ? '<p style="font-size:0.9rem; line-height:1.5;">¿Estás seguro de que querés eliminar <strong>' + cantidadLeidas + ' notificación' + (cantidadLeidas > 1 ? 'es' : '') + ' leída' + (cantidadLeidas > 1 ? 's' : '') + '</strong>? Esta acción no se puede deshacer — si las necesitás después, respaldalas primero en JSON.</p>' +
              '<div class="perfil-botones-fila" style="justify-content:center;">' +
              '<button type="button" class="btn-eliminar-si" id="btnConfirmarLimpiar">Sí, eliminar todas</button>' +
              '<button type="button" class="btn-eliminar-no" id="btnCancelarLimpiar">Cancelar</button>' +
              '</div>'
            : '<p style="font-size:0.9rem;">No hay notificaciones leídas que eliminar — solo se borran las que ya abriste.</p>' +
              '<div class="perfil-botones-fila" style="justify-content:center;">' +
              '<button type="button" class="btn-eliminar-no" id="btnCancelarLimpiar">Entendido</button>' +
              '</div>') +
          '<p class="nota-campo" id="avisoLimpiar"></p>' +
          '</div>';
        document.body.appendChild(capa);
        const cerrar = () => capa.remove();
        capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
        capa.querySelector('#xLimpiar').addEventListener('click', cerrar);
        capa.querySelector('#btnCancelarLimpiar').addEventListener('click', cerrar);
        const btnConfirmar = capa.querySelector('#btnConfirmarLimpiar');
        if (btnConfirmar) {
          btnConfirmar.addEventListener('click', async () => {
            btnConfirmar.disabled = true;
            try {
              await fetch('/api/v1/perfil/notificaciones/limpiar', { method: 'POST' });
              notifs = notifs.filter((n) => !n.leida);
              pagina = 1;
              pintarPagina();
              cerrar();
            } catch (e1) {
              capa.querySelector('#avisoLimpiar').textContent = 'Sin conexión — intentá de nuevo.';
              btnConfirmar.disabled = false;
            }
          });
        }
      });

      // importar desde JSON — recarga las notificaciones de un respaldo sin duplicar
      const inputImportar = document.getElementById('archivoImportarNotif');
      document.getElementById('btnImportarNotif').addEventListener('click', () => inputImportar.click());
      inputImportar.addEventListener('change', async (ev) => {
        const archivo = ev.target.files[0];
        ev.target.value = '';
        if (!archivo) return;
        let datos = null;
        try {
          datos = JSON.parse(await archivo.text());
        } catch (e1) {
          datos = null;
        }
        if (!datos || !Array.isArray(datos.notificaciones) || !datos.notificaciones.length) {
          const avisoF = document.createElement('div');
          avisoF.className = 'aviso-flotante-tema';
          avisoF.textContent = 'Ese archivo no es un respaldo válido de notificaciones.';
          document.body.appendChild(avisoF);
          setTimeout(() => avisoF.classList.add('visible'), 30);
          setTimeout(() => { avisoF.classList.remove('visible'); setTimeout(() => avisoF.remove(), 400); }, 3200);
          return;
        }
        try {
          const res = await fetch('/api/v1/perfil/notificaciones/importar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ notificaciones: datos.notificaciones }),
          });
          const r = await res.json();
          if (r.ok) {
            const resN2 = await fetch('/api/v1/perfil/notificaciones');
            const dn2 = await resN2.json();
            if (dn2.ok) {
              notifs = dn2.notificaciones;
              sinLeer = dn2.sin_leer;
              pintarBadge();
              pagina = 1;
              pintarPagina();
            }
            const avisoF = document.createElement('div');
            avisoF.className = 'aviso-flotante-tema';
            avisoF.textContent = r.importadas ? r.importadas + ' notificación' + (r.importadas > 1 ? 'es' : '') + ' importada' + (r.importadas > 1 ? 's' : '') + ' del respaldo.' : 'No había nada nuevo que importar — ya estaban todas.';
            document.body.appendChild(avisoF);
            setTimeout(() => avisoF.classList.add('visible'), 30);
            setTimeout(() => { avisoF.classList.remove('visible'); setTimeout(() => avisoF.remove(), 400); }, 3200);
          }
        } catch (e2) { /* sin red */ }
      });

      // el modal de resolucion de reportes — tres caminos segun lo que paso
      function conectarResolutores() {
        listaEl.querySelectorAll('.btn-notif-resolver').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idReporte = btn.dataset.reporte;
            const reportante = btn.dataset.reportante;
            const capa = document.createElement('div');
            capa.className = 'modal-perfil';
            capa.id = 'modalResolverReporte';
            capa.innerHTML =
              '<div class="modal-perfil-caja" style="width:min(360px,100%);">' +
              '<button type="button" class="modal-perfil-x" id="xResolver">✕</button>' +
              '<h3 style="margin-top:0;">¿Qué pasó con este reporte?</h3>' +
              '<button type="button" class="btn-resol-verde" data-accion="resuelto">Se resolvió el problema con el cliente</button>' +
              '<button type="button" class="btn-resol-gris" data-accion="falsa">Es una denuncia falsa</button>' +
              '<button type="button" class="btn-resol-amarillo" data-accion="no_responde">El anfitrión no responde</button>' +
              '<p class="nota-campo" id="notaResolver" style="margin-top:10px;"></p>' +
              '</div>';
            document.body.appendChild(capa);
            const cerrar = () => capa.remove();
            capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrar(); });
            capa.querySelector('#xResolver').addEventListener('click', cerrar);
            capa.querySelectorAll('[data-accion]').forEach((op) => {
              op.addEventListener('click', async () => {
                const accion = op.dataset.accion;
                capa.querySelectorAll('[data-accion]').forEach((b) => b.disabled = true);
                try {
                  const res = await fetch('/api/v1/reporte/' + idReporte + '/resolver', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ accion: accion }),
                  });
                  const d = await res.json();
                  if (!d.ok) throw new Error('fallo');
                  if (accion === 'falsa') {
                    capa.querySelector('.modal-perfil-caja').innerHTML =
                      '<button type="button" class="modal-perfil-x" id="xResolver2">✕</button>' +
                      '<h3 style="margin-top:0;">Denuncia eliminada</h3>' +
                      '<p style="font-size:0.9rem; line-height:1.5;">Contactá a quien denunció para explicarle que el comercio no presenta el problema reportado y que las denuncias no son para competencia desleal — es trato directo:</p>' +
                      '<p style="font-size:0.95rem; font-weight:800; word-break:break-all;">' + String(reportante).replace(/</g, '&lt;') + '</p>' +
                      '<button type="button" class="btn-reserve" style="width:100%; margin-top:8px;" id="btnCerrarResolver">Listo</button>';
                    capa.querySelector('#xResolver2').addEventListener('click', cerrar);
                    capa.querySelector('#btnCerrarResolver').addEventListener('click', () => { cerrar(); btn.closest('.notificacion-item').remove(); });
                  } else {
                    cerrar();
                    btn.closest('.notificacion-item').remove();
                  }
                } catch (e2) {
                  capa.querySelector('#notaResolver').textContent = 'Error — intentá de nuevo';
                  capa.querySelectorAll('[data-accion]').forEach((b) => b.disabled = false);
                }
              });
            });
          });
        });
      }

      pintarPagina();
    }
  } catch (e) { /* sin notificaciones — la seccion queda oculta */ }

  // ============ metricas de la plataforma — solo superusuarios ============
  if (datosPerfil.es_super) {
    if (window._iniciarFicticios) window._iniciarFicticios(datosPerfil);
    const seccionE = document.getElementById('seccionEstructura');
    if (seccionE) {
      seccionE.style.display = '';
      const tituloE = document.getElementById('tituloEstructura');
      if (tituloE) tituloE.addEventListener('click', function () { window.location.href = '/estructura'; });
    }
    const seccionM = document.getElementById('seccionMetricas');
    if (seccionM) {
      seccionM.style.display = '';

