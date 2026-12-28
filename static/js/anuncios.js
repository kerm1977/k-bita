// anuncios programados — noticias del alojamiento visibles para todos en texto plano; el formulario solo para el dueño
function comprimirImagenAnuncio(archivo, listo) {
  const lector = new FileReader();
  lector.onload = () => {
    const img = new Image();
    img.onload = () => {
      const maximo = 1000;
      let w = img.width;
      let h = img.height;
      if (w > maximo) { h = Math.round(h * maximo / w); w = maximo; }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(img, 0, 0, w, h);
      listo(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.src = lector.result;
  };
  lector.readAsDataURL(archivo);
}

function iniciarAnuncios(idEstancia, esDueno) {
  let imagenActual = '';
  const cont = document.querySelector('.est-cuerpo') || document.getElementById('estanciaContenido');
  if (!cont) return;
  const seccion = document.createElement('section');
  seccion.className = 'est-seccion';
  seccion.innerHTML = '<h3>Anuncios y noticias</h3><div id="anunciosLista"><p style="font-size:0.85rem; color:var(--text-secondary,#8a7c68);">Cargando…</p></div><div id="anuncioForm"></div>';
  const pie = cont.querySelector(':scope > .est-footer');
  if (pie) cont.insertBefore(seccion, pie);
  else cont.appendChild(seccion);
  const TIPOS = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', tormenta: 'Tormenta / clima', openhouse: 'Open house', noticia: 'Noticia' };
  const SIETE_DIAS = 7 * 24 * 60 * 60;

  // modal de aviso del comercio — igual que el del home: imagen, titulo, mensaje y
  // "no volver a mostrar" guardado en el navegador de cada visitante (orden 2026-12-18)
  function mostrarAvisoModal(anuncios) {
    if (!anuncios || !anuncios.length) return;
    const a = anuncios[0];
    const claveOculto = 'aviso_comercio_oculto_' + a.id;
    try {
      if (localStorage.getItem(claveOculto)) return;
    } catch (e) {}
    const viejoVelo = document.getElementById('avisoComercioVelo');
    if (viejoVelo) viejoVelo.remove();
    const velo = document.createElement('div');
    velo.className = 'anuncio-modal-velo';
    velo.id = 'avisoComercioVelo';
    const TIPOS_LINDOS = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', tormenta: 'Tormenta / clima', openhouse: 'Open house', noticia: 'Noticia' };
    velo.innerHTML =
      '<div class="anuncio-modal-caja" role="dialog" aria-modal="true" aria-label="Aviso del comercio">' +
        '<button type="button" class="anuncio-modal-x" id="avisoComercioX" aria-label="Cerrar aviso">✕</button>' +
        (a.imagen ? '<div class="anuncio-modal-imagenmarco" style="aspect-ratio:16 / 9;"><img class="anuncio-modal-imagen" src="' + a.imagen + '" alt="Imagen del aviso"></div>' : '') +
        '<div class="anuncio-modal-cuerpo">' +
          (a.titulo ? '<h2 class="anuncio-modal-titulo">' + String(a.titulo).replace(/</g, '&lt;') + '</h2>' : '<h2 class="anuncio-modal-titulo">' + (TIPOS_LINDOS[a.tipo] || 'Aviso') + '</h2>') +
          '<p class="anuncio-modal-fechas">' + (TIPOS_LINDOS[a.tipo] || 'Aviso') + (a.fecha ? ' — para el ' + a.fecha : '') + '</p>' +
          (a.texto ? '<div class="anuncio-modal-mensaje">' + String(a.texto).replace(/</g, '&lt;') + '</div>' : '') +
          '<label class="anuncio-modal-nomas"><span class="anu-switch"><input type="checkbox" id="avisoComercioNoMas"><span class="anu-switch-pista"><span class="anu-switch-bola"></span></span></span><span>No volver a mostrar este aviso</span></label>' +
        '</div>' +
      '</div>';
    document.body.appendChild(velo);
    document.body.style.overflow = 'hidden';
    function cerrar() {
      try {
        if (document.getElementById('avisoComercioNoMas').checked) {
          localStorage.setItem(claveOculto, '1');
        }
      } catch (e) {}
      velo.remove();
      document.body.style.overflow = '';
    }
    document.getElementById('avisoComercioX').addEventListener('click', cerrar);
    velo.addEventListener('click', (ev) => { if (ev.target === velo) cerrar(); });
    document.addEventListener('keydown', function escapeCerrar(ev) {
      if (ev.key === 'Escape') {
        cerrar();
        document.removeEventListener('keydown', escapeCerrar);
      }
    });
  }

  async function cargar() {
    try {
      const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/anuncios');
      const d = await r.json();
      const lista = document.getElementById('anunciosLista');
      // ya vienen ordenados del servidor: el mas nuevo primero
      const anuncios = (d.anuncios || []).filter((a) => a.fecha >= new Date().toISOString().slice(0, 10));
      ultimoListado = anuncios;
      mostrarAvisoModal(anuncios);
      if (!anuncios.length) {
        lista.innerHTML = '<p style="font-size:0.85rem; color:var(--text-secondary,#8a7c68);">Sin anuncios programados — cuando el anfitrión programe mantenimientos, cierres u open houses, salen acá.</p>';
        return;
      }
      const ahora = Math.floor(Date.now() / 1000);
      lista.innerHTML = anuncios.map((a) => {
        const esNuevo = a.momento && (ahora - a.momento) < SIETE_DIAS;
        const f = a.momento ? new Date(a.momento * 1000) : null;
        const publicado = f ? 'Publicado el ' + f.toLocaleDateString('es-CR') + ' a las ' + f.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' }) : '';
        const pildora = esNuevo ? '<span style="display:inline-block; padding:2px 9px; border-radius:999px; background:linear-gradient(135deg,#2d8a4e,#34a853); color:#fff; font-size:0.7rem; font-weight:800; margin-left:7px; vertical-align:1px; letter-spacing:0.4px;">nuevo</span>' : '';
        const botonesGestion = esDueno ?
          '<span style="float:right; display:flex; gap:5px;">' +
            '<button type="button" class="anu-editar" data-id="' + a.id + '" data-fecha="' + a.fecha + '" data-tipo="' + a.tipo + '" data-texto="' + String(a.texto || '').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" data-titulo="' + String(a.titulo || '').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '" data-imagen="' + (a.imagen ? 'si' : '') + '" style="padding:3px 10px; border-radius:999px; border:1px solid rgba(160,125,58,0.4); background:transparent; color:#a07d3a; font-size:0.72rem; font-weight:700; cursor:pointer; font-family:inherit;">editar</button>' +
            '<button type="button" class="anu-eliminar" data-id="' + a.id + '" style="padding:3px 10px; border-radius:999px; border:1px solid rgba(192,57,43,0.35); background:transparent; color:#c0392b; font-size:0.72rem; font-weight:700; cursor:pointer; font-family:inherit;">eliminar</button>' +
          '</span>' : '';
        return '<div class="anuncio-item ' + a.tipo + '" data-anuncio="' + a.id + '" style="padding:12px 0 8px 14px; border-bottom:1px solid rgba(160,125,58,0.12);">' +
          botonesGestion +
          '<div style="display:flex; align-items:center; flex-wrap:wrap; gap:4px;">' +
            '<strong style="font-size:0.95rem;">' + (TIPOS[a.tipo] || 'Noticia') + (a.titulo ? ' — ' + String(a.titulo).replace(/</g, '&lt;') : '') + '</strong>' + pildora +
            (a.fecha ? '<span style="font-size:0.8rem; color:var(--text-secondary,#8a7c68);">· para el ' + a.fecha + '</span>' : '') +
          '</div>' +
          (a.texto ? '<hr style="border:none; height:1px; margin:7px 0 7px; background:linear-gradient(to right, rgba(160,125,58,0.35), transparent 85%);">' +
            '<p style="margin:0 0 4px; padding-left:16px; font-size:0.92rem; line-height:1.55;">' + String(a.texto).replace(/</g, '&lt;') + '</p>' : '') +
          (publicado ? '<div style="text-align:right; font-size:0.7rem; color:var(--text-secondary,#8a7c68); opacity:0.55; margin-top:3px;">' + publicado + '</div>' : '') +
          '</div>';
      }).join('');
      cablearGestion();
    } catch (e) {}
  }

  let editandoId = null;
  let ultimoListado = [];

  function cablearGestion() {
    if (!esDueno) return;
    // editar — precarga el anuncio en el formulario y cambia el boton a guardar cambios
    document.querySelectorAll('.anu-editar').forEach((btnE) => {
      btnE.onclick = () => {
        editandoId = parseInt(btnE.dataset.id, 10);
        const fechaEl = document.getElementById('anuFecha');
        const tipoEl = document.getElementById('anuTipo');
        const textoEl = document.getElementById('anuTexto');
        if (!fechaEl) return;
        fechaEl.value = btnE.dataset.fecha || '';
        tipoEl.value = btnE.dataset.tipo || 'noticia';
        textoEl.value = btnE.dataset.texto || '';
        const tituloEl = document.getElementById('anuTitulo');
        if (tituloEl) tituloEl.value = btnE.dataset.titulo || '';
        imagenActual = '';
        const anuncio = ultimoListado.find((x) => x.id === editandoId);
        if (anuncio && anuncio.imagen) {
          imagenActual = anuncio.imagen;
          const previa = document.getElementById('anuImagenPrevia');
          if (previa) previa.innerHTML = '<img src="' + imagenActual + '" style="max-width:100%; border-radius:10px; max-height:120px;">';
        } else {
          const previa = document.getElementById('anuImagenPrevia');
          if (previa) previa.innerHTML = '';
        }
        const boton = document.getElementById('anuGuardar');
        boton.textContent = 'Guardar cambios';
        document.getElementById('anuAviso').textContent = 'Editando el anuncio — guardá los cambios o tocá de nuevo "editar" en otro para cambiar';
        document.getElementById('anuncioForm').scrollIntoView({ behavior: 'smooth', block: 'center' });
      };
    });
    // eliminar — doble toque: el primero pide confirmacion en el propio boton, el segundo ejecuta
    document.querySelectorAll('.anu-eliminar').forEach((btnX) => {
      btnX.onclick = async () => {
        if (btnX.dataset.confirmando !== 'si') {
          btnX.dataset.confirmando = 'si';
          btnX.textContent = '¿seguro? tocá de nuevo';
          btnX.style.background = '#c0392b';
          btnX.style.color = '#fff';
          setTimeout(() => {
            if (btnX.dataset.confirmando === 'si') {
              btnX.dataset.confirmando = '';
              btnX.textContent = 'eliminar';
              btnX.style.background = 'transparent';
              btnX.style.color = '#c0392b';
            }
          }, 4000);
          return;
        }
        try {
          const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/anuncios/' + btnX.dataset.id, { method: 'DELETE' });
          const d = await r.json();
          if (d.ok) {
            if (editandoId === parseInt(btnX.dataset.id, 10)) editandoId = null;
            cargar();
          }
        } catch (e) {}
      };
    });
  }

  if (esDueno) {
    document.getElementById('anuncioForm').innerHTML =
      '<div style="margin-top:12px; padding:12px; border:1px dashed rgba(0,0,0,0.2); border-radius:10px;">' +
        '<span class="grupo-titulo">Programar anuncio — solo lo ves vos como dueño</span>' +
        '<div style="display:flex; gap:8px; flex-wrap:wrap; margin-top:8px;">' +
          '<input type="date" id="anuFecha" style="padding:8px; border:1px solid rgba(0,0,0,0.15); border-radius:8px;">' +
          '<select id="anuTipo" style="padding:8px; border:1px solid rgba(0,0,0,0.15); border-radius:8px;">' +
            Object.keys(TIPOS).map((t) => '<option value="' + t + '">' + TIPOS[t] + '</option>').join('') +
          '</select>' +
        '</div>' +
        '<input type="text" id="anuTitulo" maxlength="120" placeholder="Título del aviso — ejemplo: cambio de teléfono la próxima semana" style="width:100%; margin-top:8px; padding:9px; border:1px solid rgba(0,0,0,0.15); border-radius:8px; box-sizing:border-box;">' +
        '<input type="text" id="anuTexto" maxlength="500" placeholder="Ejemplo: cerrado en la mañana por mantenimiento de la piscina" style="width:100%; margin-top:8px; padding:9px; border:1px solid rgba(0,0,0,0.15); border-radius:8px; box-sizing:border-box;">' +
        '<div style="display:flex; align-items:center; gap:8px; margin-top:8px; flex-wrap:wrap;">' +
          '<label style="font-size:0.8rem; font-weight:700; color:#a07d3a; cursor:pointer;">Imagen del aviso (opcional) <input type="file" id="anuImagen" accept="image/*" style="font-size:0.78rem; max-width:230px;"></label>' +
          '<button type="button" id="anuQuitarImagen" style="padding:3px 10px; border-radius:999px; border:1px solid rgba(192,57,43,0.3); background:transparent; color:#c0392b; font-size:0.72rem; cursor:pointer; font-family:inherit;">quitar imagen</button>' +
        '</div>' +
        '<div id="anuImagenPrevia" style="margin-top:6px;"></div>' +
        '<button type="button" id="anuGuardar" class="res-boton" style="margin-top:8px;">Publicar anuncio</button>' +
        '<p id="anuAviso" style="font-size:0.83rem; margin:6px 0 0; min-height:1em;"></p>' +
      '</div>';
    document.getElementById('anuImagen').onchange = (ev) => {
      const archivo = ev.target.files && ev.target.files[0];
      if (!archivo) return;
      comprimirImagenAnuncio(archivo, (datos) => {
        imagenActual = datos;
        document.getElementById('anuImagenPrevia').innerHTML = '<img src="' + datos + '" style="max-width:100%; border-radius:10px; max-height:120px;">';
      });
    };
    document.getElementById('anuQuitarImagen').onclick = () => {
      imagenActual = '';
      document.getElementById('anuImagenPrevia').innerHTML = '';
      document.getElementById('anuImagen').value = '';
    };
    document.getElementById('anuGuardar').onclick = async () => {
      const fecha = document.getElementById('anuFecha').value;
      const tipo = document.getElementById('anuTipo').value;
      const texto = document.getElementById('anuTexto').value.trim();
      const aviso = document.getElementById('anuAviso');
      if (!fecha) { aviso.textContent = 'Elegí la fecha del anuncio'; return; }
      try {
        const url = '/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/anuncios' + (editandoId ? '/' + editandoId : '');
        const metodo = editandoId ? 'PUT' : 'POST';
        const r = await fetch(url, {
          method: metodo,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fecha, tipo, texto, titulo: (document.getElementById('anuTitulo') || {}).value || '', imagen: imagenActual }),
        });
        const d = await r.json();
        if (d.ok) {
          aviso.textContent = editandoId ? 'Anuncio actualizado' : 'Anuncio publicado — ya lo ven las personas en tu perfil';
          document.getElementById('anuTexto').value = '';
          document.getElementById('anuTitulo').value = '';
          imagenActual = '';
          document.getElementById('anuImagenPrevia').innerHTML = '';
          document.getElementById('anuImagen').value = '';
          document.getElementById('anuGuardar').textContent = 'Publicar anuncio';
          editandoId = null;
          cargar();
        } else {
          aviso.textContent = d.error || 'no se pudo publicar';
        }
      } catch (e) {
        aviso.textContent = 'Sin conexión — intentá de nuevo';
      }
    };
  }

  cargar();
}
