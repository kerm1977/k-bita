// perfil.js — centro de administracion del anfitrion: sus datos, su contrasena y sus comercios
(async function () {
  const $ = (id) => document.getElementById(id);

  const aviso = (el, texto, malo) => {
    el.textContent = texto;
    el.style.color = malo ? '#a03c30' : '#2d6a3f';
  };

  let datosPerfil = null;
  try {
    const res = await fetch('/api/v1/perfil');
    if (res.status === 401) { window.location.href = '/cuenta?next=/perfil'; return; }
    datosPerfil = await res.json();
    if (!datosPerfil.ok) throw new Error('sin datos');
  } catch (e) {
    window.location.href = '/cuenta?next=/perfil';
    return;
  }

  // --- mis datos — el dashboard pinta texto plano; los lapices abren los modales ---
  const pintarPlano = () => {
    $('dashNombre').textContent = datosPerfil.datos.nombre || '(sin nombre — tocá el lapicito)';
    $('dashTelefono').textContent = datosPerfil.datos.telefono || '(sin teléfono)';
    $('dashCorreo').textContent = datosPerfil.usuario;
  };
  pintarPlano();

  const abrirModal = (id) => { $(id).style.display = 'flex'; };
  const cerrarModal = (id) => { $(id).style.display = 'none'; };
  document.querySelectorAll('.modal-perfil-x').forEach((x) => {
    x.addEventListener('click', () => cerrarModal(x.dataset.cerrar));
  });
  document.querySelectorAll('.modal-perfil').forEach((m) => {
    m.addEventListener('click', (ev) => { if (ev.target === m) m.style.display = 'none'; });
  });

  $('lapizDatos').addEventListener('click', () => {
    $('pf_nombre').value = datosPerfil.datos.nombre || '';
    $('pf_telefono').value = datosPerfil.datos.telefono || '';
    $('avisoDatos').textContent = '';
    abrirModal('modalDatos');
    setTimeout(() => $('pf_nombre').focus(), 80);
  });
  $('lapizPassword').addEventListener('click', () => {
    $('pf_actual').value = '';
    $('pf_nueva').value = '';
    $('avisoPassword').textContent = '';
    abrirModal('modalPassword');
    setTimeout(() => $('pf_actual').focus(), 80);
  });

  $('btnGuardarDatos').addEventListener('click', async () => {
    aviso($('avisoDatos'), 'Guardando…', false);
    $('avisoDatos').style.color = 'var(--text-secondary)';
    try {
      const res = await fetch('/api/v1/perfil/datos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre: $('pf_nombre').value.trim(), telefono: $('pf_telefono').value.trim() }),
      });
      const r = await res.json();
      if (r.ok) {
        datosPerfil.datos.nombre = $('pf_nombre').value.trim();
        datosPerfil.datos.telefono = $('pf_telefono').value.trim();
        pintarPlano();
        cerrarModal('modalDatos');
      } else {
        aviso($('avisoDatos'), r.mensaje || 'No se pudo guardar.', true);
      }
    } catch (e) {
      aviso($('avisoDatos'), 'Sin conexión — intentá de nuevo.', true);
    }
  });

  // los ojitos — ver lo que se escribe en cada campo
  document.querySelectorAll('.ojito-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
      const inp = document.getElementById(btn.dataset.ver);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.classList.toggle('activo', inp.type === 'text');
    });
  });

  $('btnCambiarPassword').addEventListener('click', async () => {
    const actual = $('pf_actual').value;
    const nueva = $('pf_nueva').value;
    const confirmar = $('pf_confirmar').value;
    if (!actual) {
      aviso($('avisoPassword'), 'Escribí tu contraseña actual.', true);
      return;
    }
    if (nueva.length < 4) {
      aviso($('avisoPassword'), 'La nueva contraseña necesita al menos 4 caracteres.', true);
      return;
    }
    if (nueva !== confirmar) {
      aviso($('avisoPassword'), 'La verificación no coincide — escribí la nueva contraseña igual en las dos casillas.', true);
      return;
    }
    aviso($('avisoPassword'), 'Cambiando…', false);
    $('avisoPassword').style.color = 'var(--text-secondary)';
    try {
      const res = await fetch('/api/v1/perfil/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ actual, nueva }),
      });
      const r = await res.json();
      if (r.ok) {
        $('pf_actual').value = ''; $('pf_nueva').value = ''; $('pf_confirmar').value = '';
        cerrarModal('modalPassword');
        // el modal de exito — confirmacion clara del cambio
        const capa = document.createElement('div');
        capa.className = 'modal-perfil';
        capa.innerHTML =
          '<div class="modal-perfil-caja" style="text-align:center; width:min(320px,100%);">' +
          '<svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#2d8a4e" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="margin:4px auto 8px; display:block;"><circle cx="12" cy="12" r="10"/><polyline points="8 12.5 11 15.5 16 9.5"/></svg>' +
          '<h3 style="margin:0 0 8px; color:#2d8a4e;">Contraseña cambiada con éxito</h3>' +
          '<p style="font-size:0.9rem; margin:0 0 12px; color:var(--text-secondary,#777);">Tu contraseña fue actualizada — la próxima vez ingresás con la nueva.</p>' +
          '<button type="button" class="btn-reserve" style="width:100%;" id="btnOkPass">Perfecto</button>' +
          '</div>';
        document.body.appendChild(capa);
        const cerrarExito = () => capa.remove();
        capa.addEventListener('click', (ev) => { if (ev.target === capa) cerrarExito(); });
        capa.querySelector('#btnOkPass').addEventListener('click', cerrarExito);
      } else {
        aviso($('avisoPassword'), r.mensaje || 'No se pudo cambiar.', true);
      }
    } catch (e) {
      aviso($('avisoPassword'), 'Sin conexión — intentá de nuevo.', true);
    }
  });

  // --- mis estancias ---
  const lista = $('listaEstancias');
  // agregar nueva estancia — mismo destino desde el perfil o desde publicar gratis (orden 2026-12-14)
  if (lista && !document.getElementById('btnAgregarEstancia')) {
    const agregar = document.createElement('a');
    agregar.id = 'btnAgregarEstancia';
    agregar.href = '/registro';
    agregar.textContent = '＋ Agregar una nueva estancia a mi nombre';
    agregar.style.cssText = 'display:flex; align-items:center; justify-content:center; margin:14px 0 4px; padding:13px 20px; border-radius:14px; border:2px dashed rgba(160,125,58,0.5); background:rgba(160,125,58,0.06); color:#6b5320; font-weight:800; font-size:0.92rem; text-decoration:none; font-family:inherit;';
    lista.parentNode.insertBefore(agregar, lista.nextSibling);
  }
  if (!datosPerfil.estancias.length) {
    // sin estancias registradas — la tarjeta jamas se muestra
    const seccionEst = document.getElementById('seccionEstancias');
    if (seccionEst) seccionEst.style.display = 'none';
  }

  const estadoLindo = {
    pendiente_revision: 'en revisión',
    aprobada: 'publicada',
    rechazada: 'rechazada',
    eliminada: 'eliminada',
    bloqueada: 'bloqueada temporalmente',
  };

  if (datosPerfil.estancias.length) {
  // vista superusuario — control absoluto: todas las estancias de todas las personas,
  // con total, enlace al perfil publico y contacto de quien las registro
  const esSuper = !!datosPerfil.es_super;
  if ((esSuper || datosPerfil.rol === 'admin') && window.contactosAdmin) contactosAdmin.mostrar();
  if (esSuper) {
    const textoTitulo = document.getElementById('tituloEstanciasTexto');
    if (textoTitulo) textoTitulo.textContent = 'Estancias registradas';
    const badgeTotal = document.getElementById('badgeTotalEstancias');
    if (badgeTotal) {
      badgeTotal.textContent = String(datosPerfil.total_estancias || datosPerfil.estancias.length);
      badgeTotal.style.display = '';
    }

    const notaEst = document.querySelector('#seccionEstancias .nota-campo');
    if (notaEst) notaEst.textContent = 'Todas las estancias registradas por todas las personas — tocá una para ver su perfil público o administrarla, y aquí mismo tenés el contacto de quien la registró.';
  }

  // seccion colapsable — cerrada por defecto para no repletar la pantalla
  (function colapsoEstancias() {
    const titulo = document.getElementById('tituloEstancias');
    const cuerpo = document.getElementById('cuerpoEstancias');
    const chevron = document.getElementById('chevronEstancias');
    if (!titulo || !cuerpo) return;
    titulo.addEventListener('click', () => {
      const abierto = cuerpo.style.display !== 'none';
      cuerpo.style.display = abierto ? 'none' : '';
      chevron.classList.toggle('abierto', !abierto);
      titulo.setAttribute('aria-expanded', String(!abierto));
    });
  })();
  const contactos = datosPerfil.contactos_duenos || {};
  const lineaDueno = (e) => {
    if (!esSuper || !e.dueno) return '';
    const cto = contactos[e.dueno] || { correo: e.dueno };
    const telLimpio = String(cto.telefono || '').replace(/\D/g, '').replace(/^506/, '');
    const telOk = /^[678]\d{7}$/.test(telLimpio);
    return '<span class="mi-estancia-dueno">registrada por ' +
      (cto.nombre ? '<strong>' + String(cto.nombre).replace(/</g, '&lt;') + '</strong> · ' : '') +
      '<a href="mailto:' + e.dueno + '">' + e.dueno + '</a>' +
      (telOk ? ' · <a href="https://wa.me/506' + telLimpio + '" target="_blank" rel="noopener">WhatsApp ' + telLimpio + '</a>' : (cto.telefono ? ' · ' + String(cto.telefono).replace(/</g, '&lt;') : '')) +
      '</span>';
  };
  if (esSuper) {
    // vista superuser simplificada — solo nombre, administrar y borrar (orden literal 2026-12-21)
    lista.innerHTML = datosPerfil.estancias.map((e) => `
    <article class="mi-estancia mi-estancia-compacta" data-id="${e.id}">
      <div class="mi-estancia-compacta-fila">
        <strong class="mi-estancia-compacta-nombre">${e.nombre}</strong>
        <span class="mi-estancia-compacta-botones">
          <span class="btn-accion-estancia btn-accion-adm btn-adm-estancia" data-adm="${e.id}" title="Administrar ${e.nombre}" role="button" tabindex="0">Administrar</span>
          <button type="button" class="btn-eliminar-comercio" data-id="${e.id}" data-nombre="${e.nombre.replace(/"/g, '&quot;')}">Borrar</button>
        </span>
      </div>
    </article>`).join('');
    // paginacion cada 25 — se ocultan filas sin repintar para no perder los enlaces de los botones
    (function paginarSuper() {
      const filas = Array.from(lista.querySelectorAll('.mi-estancia-compacta'));
      if (filas.length <= 25) return;
      let pagina = 1;
      const paginas = Math.ceil(filas.length / 25);
      const barra = document.createElement('div');
      barra.className = 'super-paginacion';
      lista.parentNode.insertBefore(barra, lista.nextSibling);
      const pintar = () => {
        filas.forEach((f, i) => { f.style.display = (i >= (pagina - 1) * 25 && i < pagina * 25) ? '' : 'none'; });
        barra.innerHTML =
          (pagina > 1 ? '<button type="button" class="sup-pag-btn" data-dir="-1">&lsaquo; Anterior</button>' : '<span></span>') +
          '<span class="sup-pag-info">p&aacute;gina ' + pagina + ' de ' + paginas + '</span>' +
          (pagina < paginas ? '<button type="button" class="sup-pag-btn" data-dir="1">Siguiente &rsaquo;</button>' : '<span></span>');
        barra.querySelectorAll('.sup-pag-btn').forEach((b) => b.addEventListener('click', () => { pagina += parseInt(b.dataset.dir, 10); pintar(); }));
      };
      pintar();
    })();
  } else
  lista.innerHTML = datosPerfil.estancias.map((e) => `
    <article class="mi-estancia" data-id="${e.id}">
      <button type="button" class="mi-estancia-fila" data-ir="${e.id}" title="Ver los detalles de ${e.nombre}">
        ${e.foto ? `<img src="${e.foto}" alt="" class="mi-estancia-foto">` : '<div class="mi-estancia-foto mi-estancia-sin-foto"></div>'}
        <div class="mi-estancia-info">
          <strong>${e.nombre}</strong>
          <span class="mi-estancia-meta">${e.tipo} · ${e.canton || ''}, ${e.provincia || ''}</span>
          <span class="mi-estancia-id">identificación N.º ${e.id}${e.capacidad ? " · capacidad " + e.capacidad + " personas" : ""}</span>
          ${lineaDueno(e)}
        </div>
        <span class="mi-estancia-estado estado-${e.estado}">${estadoLindo[e.estado] || e.estado}</span>
        <span class="btn-lapiz lapiz-estancia" data-abrir="${e.id}" title="Edición rápida de este comercio" role="button" tabindex="0">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.83 2.83 0 114 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>
        </span>
      </button>
      <div class="mi-estancia-acciones">
        <a class="btn-accion-estancia btn-accion-ver" href="/estancia/${e.id}" title="Ver la página pública de ${e.nombre}">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
          Ver publicada
        </a>
        <span class="btn-accion-estancia btn-accion-delegados" data-delegados="${e.id}" data-nombre="${e.nombre.replace(/"/g, '&quot;')}" title="Delegar hasta 4 administradores de esta estancia" role="button" tabindex="0">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
          Administradores
        </span>
        <span class="btn-accion-estancia btn-accion-adm btn-adm-estancia" data-adm="${e.id}" title="Editar toda la información de ${e.nombre}" role="button" tabindex="0">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
          Administrar
        </span>
      </div>
      <div class="mi-estancia-detalle" id="detalle-${e.id}" style="display:none;">
        <div class="campo-doble">
          <div class="campo">
            <label>Teléfono del comercio</label>
            <input type="tel" id="ed_tel_${e.id}" value="${(e.telefono || '').replace(/"/g, '&quot;')}" maxlength="20">
          </div>
          <div class="campo">
            <label>Precio por noche (colones)</label>
            <input type="number" id="ed_precio_${e.id}" value="${e.precio_crc || ''}" min="0">
          </div>
        </div>
        <div class="campo">
          <label>Descripción</label>
          <textarea id="ed_desc_${e.id}" rows="3" maxlength="1400">${(e.descripcion || '').replace(/</g, '&lt;')}</textarea>
        </div>
        <div class="campo">
          <label>Horario de atención</label>
          <input type="text" id="ed_horario_${e.id}" placeholder="Ej: todos los días de 8am a 8pm" maxlength="120">
        </div>
        <div class="campo">
          <label>Dominio de tu página web — la dirección bonita para compartir</label>
          <div style="display:flex; gap:8px; align-items:center;">
            <span style="font-size:0.85rem; color:var(--text-secondary,#8a7c68); font-weight:700;">/c/</span>
            <input type="text" id="ed_slug_${e.id}" placeholder="los-santillos" maxlength="60" style="flex:1;" data-slug-original="">
            <button type="button" class="btn-reserve btn-guardar-slug" data-id="${e.id}" style="width:auto; padding:8px 16px; font-size:0.8rem;">Guardar</button>
          </div>
          <p class="nota-campo" id="aviso_slug_${e.id}" style="margin-top:4px;">Tu página web queda en <strong>/c/tu-dominio</strong> — compartila con quien querás. <span id="enlace_slug_${e.id}"></span></p>
        </div>
        <div class="campo">
          <label>Promoción de temporada (opcional)</label>
          <input type="text" id="ed_promo_${e.id}" placeholder="Ej: 20% menos en green season — setiembre a noviembre" maxlength="200">
        </div>
        <div class="delegados-bloque" id="delegados_${e.id}" style="margin-top:14px; border-top:1px dashed rgba(160,125,58,0.35); padding-top:14px;">
          <span style="font-size:0.88rem; font-weight:800; color:var(--text-primary,#2c2418);">Administradores delegados — hasta 4 personas que administran esta estancia contigo</span>
          <div class="delegados-lista" id="lista_delegados_${e.id}" style="margin:8px 0;"></div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:6px;">
            <input type="text" id="del_nombre_${e.id}" placeholder="Nombre completo" maxlength="80" style="flex:1.4; min-width:130px; padding:9px 12px; border-radius:10px; border:1.5px solid rgba(122,82,48,0.3); font-family:inherit;">
            <input type="email" id="del_correo_${e.id}" placeholder="correo@ejemplo.com" maxlength="120" style="flex:1.4; min-width:150px; padding:9px 12px; border-radius:10px; border:1.5px solid rgba(122,82,48,0.3); font-family:inherit;">
            <input type="tel" id="del_tel_${e.id}" placeholder="Teléfono" maxlength="20" style="flex:1; min-width:100px; padding:9px 12px; border-radius:10px; border:1.5px solid rgba(122,82,48,0.3); font-family:inherit;">
            <button type="button" class="btn-reserve btn-agregar-delegado" data-id="${e.id}" style="width:auto; padding:9px 18px; font-size:0.84rem;">Agregar</button>
          </div>
          <p class="nota-campo" id="aviso_delegados_${e.id}" style="margin-top:4px;">El administrador delegado puede administrar esta estancia y nada más — vos seguís siendo el dueño.</p>
        </div>
        <div class="perfil-botones-fila">
          <button type="button" class="btn-reserve btn-guardar-estancia" data-id="${e.id}" style="width:auto; padding:10px 22px;">Guardar cambios</button>
          <a class="btn-reserve perfil-btn-ver" href="/estancia/${e.id}" style="width:auto; padding:10px 22px; text-decoration:none;">Ver página pública</a>
          <button type="button" class="btn-reserve perfil-btn-stats btn-stats-perfil" data-id="${e.id}" data-nombre="${e.nombre.replace(/"/g, '&quot;')}" style="width:auto; padding:10px 22px;">Estadísticas</button>
          ${datosPerfil.rol === 'super' ? '<button type="button" class="btn-verificar-super' + (e.verificado ? ' ya-verificado' : '') + '" data-id="' + e.id + '">' + (e.verificado ? '✓ Verificado — tocar para quitar el sello' : 'Marcar como verificado (tras confirmar por WhatsApp / contacto directo)') + '</button>' : ''}
          <button type="button" class="btn-eliminar-comercio" data-id="${e.id}" data-nombre="${e.nombre.replace(/"/g, '&quot;')}">Eliminar este comercio</button>
        </div>
        <p class="nota-campo" id="aviso_ed_${e.id}"></p>
      </div>
    </article>
  `).join('');

  // la fila lleva a los detalles de la estancia — el lapicito abre la administracion sin navegar
  lista.querySelectorAll('[data-ir]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-abrir]') || ev.target.closest('[data-adm]')) return;
      if (ev.target.closest('.mi-estancia-dueno a')) return;
      window.location.href = '/estancia/' + btn.dataset.ir;
    });
  });
  // los enlaces de contacto del dueño no navegan a la estancia — abren correo o whatsapp
  lista.querySelectorAll('.mi-estancia-dueno a').forEach((enlace) => {
    enlace.addEventListener('click', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      window.open(enlace.href, '_blank');
    });
  });
  instalarBusquedaEstancias();
  adornarVerificacionEstancias();
// indice de administracion en el perfil — modal de secciones y cada seccion en su
