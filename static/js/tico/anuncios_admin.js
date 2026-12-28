// editor de anuncios — solo superusuarios (orden 2026-12-14)
// ============================================================================
// BLINDAJE DE ANUNCIOS DE PLATAFORMA — ORDEN DIRECTA DE KENNETH 2026-12-14
//  1. El editor vive SOLO en el perfil del superusuario — nadie mas lo ve.
//  2. Tipo principal: imagen con formato de arte (16x9/9x16/1x1/3x4), mensaje
//     enriquecido, fechas un dia o varios, enlace externo opcional; aparece como
//     MODAL flotante encima de toda la interfaz del home con X, cierre por
//     fuera/Escape, pagina completa en /anuncio/<id> (imagen a la par en PC,
//     apilada en movil) y el switch "No volver a mostrar este anuncio".
//  3. Tipo cinta: aviso corto desplazandose bajo el buscador del home.
//  4. Eliminar exige doble confirmacion en modal del tema; desactivar persiste
//     en base de datos hasta reactivar. NO SE TOCA.
// ============================================================================
// se autoactiva: si la api responde 403 la seccion jamas aparece
(function () {
  const seccion = document.getElementById('seccionAnuncios');
  if (!seccion) return;
  const cont = document.getElementById('anunciosContenido');
  let editandoId = null;
  let imagenActual = '';

  // colapso igual que las demas secciones
  const titulo = document.getElementById('tituloAnuncios');
  const cuerpo = document.getElementById('cuerpoAnuncios');
  const chevron = document.getElementById('chevronAnuncios');
  titulo.addEventListener('click', () => {
    const abierto = cuerpo.style.display !== 'none';
    cuerpo.style.display = abierto ? 'none' : '';
    chevron.textContent = abierto ? '▸' : '▾';
    titulo.setAttribute('aria-expanded', String(!abierto));
  });

  function esc(t) {
    return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function htmlFormulario() {
    return '' +
    '<div class="anu-forma" id="anuForma">' +
      '<div class="campo"><label>Tipo de anuncio</label>' +
        '<select id="anuTipo"><option value="cinta">Cinta — aviso corto bajo el buscador</option><option value="principal">Principal — imagen grande en el home</option></select>' +
      '</div>' +
      '<div class="campo"><label>Título</label><input type="text" id="anuTitulo" maxlength="180" placeholder="Ej: Gran open house de Cabinas Los Santillos"></div>' +
      '<div class="campo" id="anuCampoImagen"><label>Imagen del anuncio — una sola</label>' +
        '<input type="file" id="anuImagenArchivo" accept="image/*">' +
        '<div id="anuImagenPrevia" style="margin-top:8px;"></div>' +
      '</div>' +
      '<div class="campo" id="anuCampoFormato"><label>Formato del arte — así se va a ver en pantalla</label>' +
        '<select id="anuFormato">' +
          '<option value="16x9">16:9 — horizontal panorámico</option>' +
          '<option value="9x16">9:16 — vertical tipo celular</option>' +
          '<option value="1x1">1:1 — cuadrado</option>' +
          '<option value="3x4">3:4 — retrato</option>' +
        '</select>' +
      '</div>' +
      '<div class="campo"><label>Mensaje — usá los botones para formato</label>' +
        '<div class="anu-rt-barra">' +
          '<button type="button" class="anu-rt-btn" data-tag="b"><b>B</b></button>' +
          '<button type="button" class="anu-rt-btn" data-tag="i"><i>I</i></button>' +
          '<button type="button" class="anu-rt-btn" data-tag="u"><u>U</u></button>' +
          '<button type="button" class="anu-rt-btn" data-tag="br">↵ salto de línea</button>' +
        '</div>' +
        '<textarea id="anuMensaje" rows="4" maxlength="7000" placeholder="Escribí el contenido del anuncio…"></textarea>' +
      '</div>' +
      '<div class="campo" id="anuCampoDias" style="display:none;"><label class="anu-check"><input type="checkbox" id="anuVariosDias"> La actividad dura varios días</label></div>' +
      '<div class="anu-fechas" id="anuCampoFechas" style="display:none;">' +
        '<div class="campo"><label>Fecha de inicio</label><input type="date" id="anuFechaInicio"></div>' +
        '<div class="campo" id="anuCampoFechaFinal" style="display:none;"><label>Fecha final</label><input type="date" id="anuFechaFinal"></div>' +
        '<div class="campo"><label>Hora de inicio</label><input type="time" id="anuHoraInicio"></div>' +
        '<div class="campo"><label>Hora final</label><input type="time" id="anuHoraFinal"></div>' +
      '</div>' +
      '<div class="campo" id="anuCampoEnlace" style="display:none;"><label>Enlace — opcional, puede ser fuera de la plataforma</label><input type="url" id="anuEnlace" maxlength="480" placeholder="https://…"></div>' +
      '<label class="anu-check"><input type="checkbox" id="anuActivo" checked> Anuncio activo — visible en el sitio</label>' +
      '<div style="display:flex; gap:10px; margin-top:12px;">' +
        '<button type="button" class="boton-cuenta anu-btn-grande" id="anuGuardar" style="flex:1;">Publicar anuncio</button>' +
        '<button type="button" class="btn-notif-global" id="anuCancelar" style="display:none;">Cancelar edición</button>' +
      '</div>' +
      '<p class="nota-campo" id="anuAviso" style="min-height:1em;"></p>' +
    '</div>' +
    '<div id="anuLista" style="margin-top:18px;"></div>';
  }

  function envolverFormato(tag) {
    const area = document.getElementById('anuMensaje');
    if (!area) return;
    if (tag === 'br') {
      const pos = area.selectionStart;
      area.value = area.value.slice(0, pos) + '<br>' + area.value.slice(area.selectionEnd);
      area.focus();
      return;
    }
    const ini = area.selectionStart;
    const fin = area.selectionEnd;
    const sel = area.value.slice(ini, fin) || 'texto';
    area.value = area.value.slice(0, ini) + '<' + tag + '>' + sel + '</' + tag + '>' + area.value.slice(fin);
    area.focus();
  }

  function pintarLista(anuncios) {
    const lista = document.getElementById('anuLista');
    if (!anuncios.length) {
      lista.innerHTML = '<p class="nota-campo">Todavía no hay anuncios creados.</p>';
      return;
    }
    lista.innerHTML = anuncios.map((a) =>
      '<div class="anu-item">' +
        '<div class="anu-item-info">' +
          '<span class="anu-item-tipo anu-tipo-' + a.tipo + '">' + (a.tipo === 'principal' ? 'Principal' : 'Cinta') + '</span>' +
          '<strong>' + esc(a.titulo || '(sin título)') + '</strong>' +
          (a.activo ? '<span class="anu-estado activo">activo</span>' : '<span class="anu-estado inactivo">inactivo</span>') +
        '</div>' +
        '<div class="anu-item-acciones">' +
          '<button type="button" class="btn-notif-accion anu-editar" data-id="' + a.id + '">Editar</button>' +
          '<button type="button" class="btn-notif-accion anu-toggle" data-id="' + a.id + '" data-activo="' + (a.activo ? 1 : 0) + '">' + (a.activo ? 'Desactivar' : 'Activar') + '</button>' +
          '<button type="button" class="btn-notif-accion btn-notif-peligro anu-borrar" data-id="' + a.id + '">Eliminar</button>' +
        '</div>' +
      '</div>'
    ).join('');
    lista.querySelectorAll('.anu-editar').forEach((b) => b.addEventListener('click', () => cargarEdicion(anuncios.find((x) => x.id == b.dataset.id))));
    lista.querySelectorAll('.anu-toggle').forEach((b) => b.addEventListener('click', () => alternar(anuncios.find((x) => x.id == b.dataset.id))));
    lista.querySelectorAll('.anu-borrar').forEach((b) => b.addEventListener('click', () => borrar(b.dataset.id)));
  }

  function limpiarFormulario() {
    editandoId = null;
    imagenActual = '';
    ['anuTitulo', 'anuMensaje', 'anuEnlace', 'anuFechaInicio', 'anuFechaFinal', 'anuHoraInicio', 'anuHoraFinal'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.value = '';
    });
    document.getElementById('anuTipo').value = 'cinta';
    document.getElementById('anuFormato').value = '16x9';
    document.getElementById('anuVariosDias').checked = false;
    document.getElementById('anuActivo').checked = true;
    document.getElementById('anuImagenPrevia').innerHTML = '';
    document.getElementById('anuImagenArchivo').value = '';
    document.getElementById('anuGuardar').textContent = 'Publicar anuncio';
    document.getElementById('anuCancelar').style.display = 'none';
    alternarCamposPorTipo();
  }

  function cargarEdicion(a) {
    if (!a) return;
    editandoId = a.id;
    imagenActual = a.imagen || '';
    document.getElementById('anuTipo').value = a.tipo;
    document.getElementById('anuTitulo').value = a.titulo || '';
    document.getElementById('anuMensaje').value = a.mensaje || '';
    document.getElementById('anuEnlace').value = a.enlace || '';
    document.getElementById('anuVariosDias').checked = !!a.varios_dias;
    document.getElementById('anuFechaInicio').value = a.fecha_inicio || '';
    document.getElementById('anuFechaFinal').value = a.fecha_final || '';
    document.getElementById('anuHoraInicio').value = a.hora_inicio || '';
    document.getElementById('anuHoraFinal').value = a.hora_final || '';
    document.getElementById('anuActivo').checked = !!a.activo;
    document.getElementById('anuFormato').value = a.formato || '16x9';
    if (a.imagen) {
      document.getElementById('anuImagenPrevia').innerHTML = '<img src="' + a.imagen + '" style="max-width:100%; border-radius:10px; max-height:130px;">';
    }
    document.getElementById('anuGuardar').textContent = 'Guardar cambios';
    document.getElementById('anuCancelar').style.display = '';
    alternarCamposPorTipo();
    cuerpo.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function alternarCamposPorTipo() {
    const esPrincipal = document.getElementById('anuTipo').value === 'principal';
    document.getElementById('anuCampoImagen').style.display = esPrincipal ? '' : 'none';
    document.getElementById('anuCampoFormato').style.display = esPrincipal ? '' : 'none';
    document.getElementById('anuCampoDias').style.display = esPrincipal ? '' : 'none';
    document.getElementById('anuCampoFechas').style.display = esPrincipal ? 'grid' : 'none';
    document.getElementById('anuCampoEnlace').style.display = esPrincipal ? '' : 'none';
    const varios = document.getElementById('anuVariosDias').checked;
    document.getElementById('anuCampoFechaFinal').style.display = (esPrincipal && varios) ? '' : 'none';
  }

  function datosDelFormulario() {
    const tipo = document.getElementById('anuTipo').value;
    return {
      tipo: tipo,
      titulo: document.getElementById('anuTitulo').value.trim(),
      mensaje: document.getElementById('anuMensaje').value.trim(),
      imagen: tipo === 'principal' ? imagenActual : '',
      enlace: tipo === 'principal' ? document.getElementById('anuEnlace').value.trim() : '',
      varios_dias: tipo === 'principal' && document.getElementById('anuVariosDias').checked,
      fecha_inicio: document.getElementById('anuFechaInicio').value,
      fecha_final: document.getElementById('anuFechaFinal').value,
      hora_inicio: document.getElementById('anuHoraInicio').value,
      hora_final: document.getElementById('anuHoraFinal').value,
      activo: document.getElementById('anuActivo').checked,
      formato: document.getElementById('anuFormato').value,
    };
  }

  async function guardar() {
    const aviso = document.getElementById('anuAviso');
    const datos = datosDelFormulario();
    if (!datos.titulo && !datos.mensaje) {
      aviso.textContent = 'Escribí al menos un título o un mensaje.';
      return;
    }
    aviso.textContent = 'Guardando…';
    try {
      const url = editandoId ? '/api/v1/admin/anuncios/' + editandoId : '/api/v1/admin/anuncios';
      const metodo = editandoId ? 'PUT' : 'POST';
      const resp = await fetch(url, {
        method: metodo,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      });
      const res = await resp.json();
      if (res.ok) {
        aviso.textContent = editandoId ? '¡Cambios guardados!' : '¡Anuncio publicado!';
        limpiarFormulario();
        cargar();
      } else {
        aviso.textContent = res.error || 'No se pudo guardar.';
      }
    } catch (e) {
      aviso.textContent = 'Error de conexión.';
    }
  }

  async function alternar(a) {
    if (!a) return;
    a.activo = !a.activo;
    await fetch('/api/v1/admin/anuncios/' + a.id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(a),
    });
    cargar();
  }

  // modal de confirmacion de dos pasos con el tema del sitio — orden 2026-12-14
  function modalConfirmarDoble(texto1, texto2, alAceptar) {
    const velo = document.createElement('div');
    velo.className = 'anuncio-modal-velo';
    velo.style.zIndex = '10001';
    velo.innerHTML =
      '<div class="anuncio-modal-caja anu-confirm-caja" role="dialog" aria-modal="true">' +
        '<div class="anuncio-modal-cuerpo">' +
          '<h2 class="anuncio-modal-titulo" id="anuConfirmTitulo">' + texto1 + '</h2>' +
          '<div style="display:flex; gap:10px; margin-top:18px;">' +
            '<button type="button" class="btn-notif-global" id="anuConfirmCancelar" style="flex:1;">Cancelar</button>' +
            '<button type="button" class="boton-cuenta" id="anuConfirmAceptar" style="flex:1; background:#a4443c;">Sí, continuar</button>' +
          '</div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(velo);
    let paso = 1;
    document.getElementById('anuConfirmCancelar').addEventListener('click', () => velo.remove());
    velo.addEventListener('click', (ev) => { if (ev.target === velo) velo.remove(); });
    document.getElementById('anuConfirmAceptar').addEventListener('click', () => {
      if (paso === 1) {
        paso = 2;
        document.getElementById('anuConfirmTitulo').textContent = texto2;
        document.getElementById('anuConfirmAceptar').textContent = 'Sí, eliminar definitivamente';
      } else {
        velo.remove();
        alAceptar();
      }
    });
  }

  async function borrar(id) {
    modalConfirmarDoble(
      '¿Seguro que querés eliminar este anuncio?',
      '¿Realmente? Esto no se puede deshacer — el anuncio desaparece del sitio para siempre.',
      async () => {
        await fetch('/api/v1/admin/anuncios/' + id, { method: 'DELETE' });
        cargar();
      }
    );
  }

  async function cargar() {
    try {
      const resp = await fetch('/api/v1/admin/anuncios');
      const d = await resp.json();
      if (!d.ok) return;
      pintarLista(d.anuncios);
    } catch (e) {}
  }

  // activacion: solo si la api de admin responde (superusuario confirmado)
  fetch('/api/v1/admin/anuncios').then((r) => r.json()).then((d) => {
    if (!d.ok) return;
    seccion.style.display = '';
    cont.innerHTML = htmlFormulario();
    document.querySelectorAll('.anu-rt-btn').forEach((b) => b.addEventListener('click', () => envolverFormato(b.dataset.tag)));
    document.getElementById('anuTipo').addEventListener('change', alternarCamposPorTipo);
    document.getElementById('anuVariosDias').addEventListener('change', alternarCamposPorTipo);
    document.getElementById('anuGuardar').addEventListener('click', guardar);
    document.getElementById('anuCancelar').addEventListener('click', limpiarFormulario);
    document.getElementById('anuImagenArchivo').addEventListener('change', (ev) => {
      const archivo = ev.target.files[0];
      if (!archivo) return;
      if (archivo.size > 2.5 * 1024 * 1024) {
        document.getElementById('anuAviso').textContent = 'La imagen es muy pesada — elegí una de menos de 2.5MB.';
        ev.target.value = '';
        return;
      }
      const lector = new FileReader();
      lector.onload = () => {
        imagenActual = lector.result;
        document.getElementById('anuImagenPrevia').innerHTML = '<img src="' + imagenActual + '" style="max-width:100%; border-radius:10px; max-height:130px;">';
      };
      lector.readAsDataURL(archivo);
    });
    alternarCamposPorTipo();
    pintarLista(d.anuncios);
  }).catch(() => {});
})();
