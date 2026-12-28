// anuncios en el home — modal principal flotante + cinta desplazable (orden 2026-12-14)
// el contenido lo editan los superusuarios desde su perfil; aqui solo se muestra.
// el modal principal sale encima de toda la interfaz, con X para cerrar y
// opcion "no volver a mostrar" guardada en el navegador de cada persona.
(function () {
  function fechaBonita(f) {
    if (!f) return '';
    const partes = f.split('-');
    if (partes.length !== 3) return f;
    return partes[2] + '/' + partes[1] + '/' + partes[0];
  }

  function textoPlano(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html || '';
    return (tmp.textContent || '').trim();
  }

  function fechasDe(a) {
    if (!a.fecha_inicio) return '';
    let fechas = a.varios_dias && a.fecha_final
      ? 'Del ' + fechaBonita(a.fecha_inicio) + ' al ' + fechaBonita(a.fecha_final)
      : fechaBonita(a.fecha_inicio);
    if (a.hora_inicio) fechas += ' · inicia ' + a.hora_inicio;
    if (a.hora_final) fechas += ' · termina ' + a.hora_final;
    return fechas;
  }

  // ---------- modal principal — flota encima de todo ----------
  function mostrarModalPrincipal(a) {
    const claveOculto = 'anuncio_oculto_' + a.id;
    try {
      if (localStorage.getItem(claveOculto)) return;
    } catch (e) {}

    const velo = document.createElement('div');
    velo.className = 'anuncio-modal-velo';
    velo.id = 'anuncioModalVelo';

    const fechas = fechasDe(a);
    velo.innerHTML =
      '<div class="anuncio-modal-caja" role="dialog" aria-modal="true" aria-label="Anuncio">' +
        '<button type="button" class="anuncio-modal-x" id="anuncioModalX" aria-label="Cerrar anuncio">✕</button>' +
        (a.imagen ? '<div class="anuncio-modal-imagenmarco" style="aspect-ratio:' + (a.formato || '16x9').replace('x', ' / ') + ';"><img class="anuncio-modal-imagen" src="' + a.imagen + '" alt="Imagen del anuncio"></div>' : '') +
        '<div class="anuncio-modal-cuerpo">' +
          (a.titulo ? '<h2 class="anuncio-modal-titulo">' + a.titulo + '</h2>' : '') +
          (fechas ? '<p class="anuncio-modal-fechas">' + fechas + '</p>' : '') +
          '<div class="anuncio-modal-mensaje">' + (a.mensaje || '') + '</div>' +
          '<div class="anuncio-modal-acciones" style="justify-content:center;">' +
            (a.enlace ? '<a class="anuncio-modal-enlace" href="' + a.enlace + '" target="_blank" rel="noopener">Más información aquí</a>' : '') +
            '<a class="anuncio-modal-pagina" href="/anuncio/' + a.id + '">Ver en página completa</a>' +
          '</div>' +
          '<label class="anuncio-modal-nomas"><span class="anu-switch"><input type="checkbox" id="anuncioNoMas"><span class="anu-switch-pista"><span class="anu-switch-bola"></span></span></span><span>No volver a mostrar este anuncio</span></label>' +
        '</div>' +
      '</div>';

    document.body.appendChild(velo);
    document.body.style.overflow = 'hidden';

    function cerrar() {
      try {
        if (document.getElementById('anuncioNoMas').checked) {
          localStorage.setItem(claveOculto, '1');
        }
      } catch (e) {}
      velo.remove();
      document.body.style.overflow = '';
    }

    document.getElementById('anuncioModalX').addEventListener('click', cerrar);
    velo.addEventListener('click', (ev) => { if (ev.target === velo) cerrar(); });
    document.addEventListener('keydown', function escapeCerrar(ev) {
      if (ev.key === 'Escape') {
        cerrar();
        document.removeEventListener('keydown', escapeCerrar);
      }
    });
  }

  // ---------- cinta bajo el buscador ----------
  function pintarCinta(aviso) {
    const cont = document.getElementById('cintaAnuncios');
    const pista = document.getElementById('cintaPista');
    if (!cont || !pista || !aviso.length) return;
    const textos = aviso.map((a) => {
      const base = a.titulo ? a.titulo : textoPlano(a.mensaje);
      return base ? '📢 ' + base : '';
    }).filter(Boolean);
    if (!textos.length) return;
    const linea = textos.join('&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;');
    // contenido duplicado para el bucle infinito — la animacion recorre la mitad
    pista.innerHTML = '<span class="cinta-corrida">' + linea + '&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span><span class="cinta-corrida" aria-hidden="true">' + linea + '&nbsp;&nbsp;&nbsp;•&nbsp;&nbsp;&nbsp;</span>';
    cont.style.display = '';
  }

  fetch('/api/v1/anuncios').then((r) => r.json()).then((d) => {
    if (!d.ok) return;
    if (d.principal) mostrarModalPrincipal(d.principal);
    if (d.cinta && d.cinta.length) pintarCinta(d.cinta);
  }).catch(() => {});
})();
