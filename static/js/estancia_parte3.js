    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
  }

  // comentarios publicos — solo los autorizados por huespedes de 4-5 estrellas
  // se cargan con retraso para quedar despues de anuncios y noticias en el orden final
  setTimeout(function () {
  (async function () {
    try {
      const res = await fetch('/api/v1/estancia/' + encodeURIComponent(idEstancia) + '/comentarios');
      const d = await res.json();
      if (!d.ok || !d.comentarios.length) return;
      const resE = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia));
      const dE = await resE.json().catch(() => ({}));
      const calif = (dE && (dE.calificaciones || (dE.estancia && dE.estancia.calificaciones))) || {};
      const promedioP = Number(calif.promedio || 0);
      const votosP = Number(calif.votos || 0);
      const bloque = document.createElement('section');
      bloque.className = 'comentarios-publicos';
      bloque.id = 'testimoniosSec';
      const tarjetas = d.comentarios.map((c) => {
        const estrellas = Array.from({ length: 5 }, (_, i) =>
          '<span class="est-testi-estrella' + (i < c.estrellas ? '' : ' apagada') + '">★</span>').join('');
        const f = new Date(c.momento * 1000);
        const fecha = f.toLocaleDateString('es-CR', { year: 'numeric', month: 'long', day: 'numeric' });
        const nombre = (c.nombre || 'Huésped verificado').replace(/</g, '&lt;');
        return '<div class="est-testi-card" data-comentario="' + (c.id || 0) + '">' +
          '<div class="est-testi-estrellas">' + estrellas + '</div>' +
          '<p class="est-testi-texto">"' + String(c.comentario).replace(/</g, '&lt;') + '"</p>' +
          '<p class="est-testi-nombre">' + nombre + '</p>' +
          '<p class="est-testi-fecha comentario-fecha">' + fecha + '</p>' +
          '</div>';
      }).join('');
      const totalCom = d.comentarios.length;
      bloque.innerHTML = '<div class="est-testi-cabeza">' +
        '<span class="est-testi-eyebrow">Reseñas verificadas</span>' +
        '<h3 class="est-testi-titulo">Lo que dicen nuestros huéspedes</h3>' +
        '<div class="est-testi-promedio">' + promedioP.toFixed(1) + ' de 5 · ' + totalCom + (totalCom === 1 ? ' comentario' : ' comentarios') + ' de huéspedes verificados</div>' +
        '</div><div class="est-testi-carrusel">' +
        (totalCom > 1 ? '<button type="button" class="est-testi-flecha izq" aria-label="Comentario anterior">‹</button>' : '') +
        '<div class="est-testi-pista">' + tarjetas + '</div>' +
        (totalCom > 1 ? '<button type="button" class="est-testi-flecha der" aria-label="Comentario siguiente">›</button>' : '') +
        '</div>';
      const pistaT = bloque.querySelector('.est-testi-pista');
      let indiceT = 0;
      const irTesti = (paso) => {
        indiceT = (indiceT + paso + totalCom) % totalCom;
        pistaT.style.transform = 'translateX(-' + (indiceT * 100) + '%)';
      };
      const flechaI = bloque.querySelector('.est-testi-flecha.izq');
      const flechaD = bloque.querySelector('.est-testi-flecha.der');
      if (flechaI) flechaI.addEventListener('click', () => irTesti(-1));
      if (flechaD) flechaD.addEventListener('click', () => irTesti(1));
      // moderacion — el superusuario puede eliminar comentarios fuera de tono
      try {
        const yoMod = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
        if (!yoMod || !yoMod.usuario) throw new Error('sin sesion');
        const resP = await fetch('/api/v1/perfil');
        const perf = await resP.json();
        if (perf.ok && (perf.es_super === true || perf.rol === 'super')) {
          bloque.querySelectorAll('.comentario-item').forEach((item) => {
            const idCom = item.dataset.comentario;
            if (!idCom || idCom === '0') return;
            const btnX = document.createElement('button');
            btnX.type = 'button';
            btnX.textContent = 'eliminar';
            btnX.style.cssText = 'padding:2px 9px; border-radius:999px; border:1px solid rgba(192,57,43,0.35); background:transparent; color:#c0392b; font-size:0.7rem; font-weight:700; cursor:pointer; font-family:inherit; margin-left:8px;';
            btnX.onclick = () => abrirModalEliminarComentario(idCom, item);
            const fechaEl = item.querySelector('.comentario-fecha');
            if (fechaEl) fechaEl.appendChild(btnX);
          });
        }
      } catch (eM) {}
      // huespedes tras anuncios; reportar siempre se reubica al final absoluto de la pagina
      const cont2 = document.querySelector('.est-cuerpo') || document.getElementById('estanciaContenido');
      if (cont2) {
        const pie = cont2.querySelector(':scope > .est-footer');
        if (pie) cont2.insertBefore(bloque, pie);
        else cont2.appendChild(bloque);
        // si reportar ya existe en cualquier parte, se mueve despues de los comentarios — ultimo de todo
        const moverReportarAlFinal = () => {
          const btnRep = document.getElementById('btnReportar');
          if (!btnRep) return;
          // envoltorio con hr difuminado arriba y abajo, boton centrado en todo el viewport
          let envoltorio = document.getElementById('reportarFinalWrap');
          if (!envoltorio) {
            envoltorio = document.createElement('div');
            envoltorio.id = 'reportarFinalWrap';
            const hrArriba = document.createElement('hr');
            hrArriba.style.cssText = 'border:none; height:1.5px; margin:22px auto 16px; max-width:1100px; background:linear-gradient(to right, transparent, rgba(212,175,55,0.55) 30%, rgba(212,175,55,0.55) 70%, transparent);';
            const hrAbajo = document.createElement('hr');
            hrAbajo.style.cssText = 'border:none; height:1.5px; margin:16px auto 12px; max-width:1100px; background:linear-gradient(to right, transparent, rgba(212,175,55,0.4) 30%, rgba(212,175,55,0.4) 70%, transparent);';
            const centro = document.createElement('div');
            centro.id = 'reportarFinalCentro';
            centro.style.cssText = 'display:flex; justify-content:center; width:100%;';
            envoltorio.appendChild(hrArriba);
            envoltorio.appendChild(centro);
            envoltorio.appendChild(hrAbajo);
          }
          const centro = document.getElementById('reportarFinalCentro');
          if (centro && btnRep.parentElement !== centro) centro.appendChild(btnRep);
          // reportar va dentro del footer, justo arriba de la linea de la tribu (orden 2026-12-18)
          const pieFooter = document.querySelector('.est-footer');
          const tribu = pieFooter ? pieFooter.querySelector('.est-footer-plataforma') : null;
          if (pieFooter && tribu) pieFooter.insertBefore(envoltorio, tribu);
          else {
            const pieFinal = cont2.querySelector(':scope > .est-footer');
            if (pieFinal) cont2.insertBefore(envoltorio, pieFinal);
            else cont2.appendChild(envoltorio);
          }
        };
        const ordenarFinal = () => {
          moverReportarAlFinal();
          // comentarios debajo de compartir y arriba de reportar — orden fijo del final (orden 2026-12-14)
          const envoltorioRep = document.getElementById('reportarFinalWrap');
          if (envoltorioRep && bloque.parentElement === cont2) cont2.insertBefore(bloque, envoltorioRep);
        };
        ordenarFinal();
        // por si reportar llega despues (sus reintentos) — se vuelve a ordenar un par de veces
        setTimeout(ordenarFinal, 600);
        setTimeout(ordenarFinal, 1800);
      }
    } catch (e3) { /* sin comentarios — la seccion no existe */ }
  })();
  }, 900);

})();

// boton flotante de whatsapp — solo si el comercio tiene numero tico valido (empieza con 6, 7 u 8)
function botonWhatsAppFlotante(p) {
  if (!p || !p.telefono) return;
  const limpio = String(p.telefono).replace(/[^0-9]/g, '');
  // numeros ticos de 8 digitos que empiezan con 6, 7 u 8 — los validos para whatsapp
  const local = limpio.length === 11 && limpio.startsWith('506') ? limpio.slice(3) : limpio;
  if (!/^[678]\d{7}$/.test(local)) return;
  if (document.getElementById('btnWhatsAppFlotante')) return;
  const btn = document.createElement('a');
  btn.id = 'btnWhatsAppFlotante';
  btn.href = 'https://wa.me/506' + local + '?text=' + encodeURIComponent('Hola — vi ' + (p.nombre || 'su comercio') + ' en Kábita Costa Rica y quiero consultar');
  btn.target = '_blank';
  btn.rel = 'noopener';
  btn.title = 'Escribir al comercio por WhatsApp';
    btn.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="#fff"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm.01 1.67c2.2 0 4.26.86 5.82 2.42a8.18 8.18 0 012.42 5.83c0 4.54-3.7 8.23-8.24 8.23-1.48 0-2.93-.39-4.19-1.15l-.3-.17-3.12.82.83-3.04-.2-.32a8.19 8.19 0 01-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24zM8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.87.86-.87 2.07 0 1.22.89 2.39 1 2.56.14.17 1.76 2.67 4.25 3.73.59.27 1.05.42 1.41.53.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18.21-.58.21-1.07.15-1.18-.07-.1-.23-.16-.48-.27-.25-.14-1.47-.74-1.69-.82-.23-.08-.37-.12-.56.12-.16.25-.64.81-.78.97-.15.17-.29.19-.53.07-.26-.13-1.06-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.12-.24-.01-.39.11-.5.11-.11.27-.29.37-.44.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.11-.56-1.35-.77-1.84-.2-.48-.4-.42-.56-.43-.14 0-.3-.01-.47-.01z"/></svg>';
  document.body.appendChild(btn);
}

// compartir la pagina web del comercio — el boton va clavado arriba del corazon
// de favoritos, visible para todos. copia el enlace bonito y abre whatsapp
(async function () {
  try {
    // el id se calcula aqui mismo — este bloque vive fuera de la clausura principal
    const idPropio = (window._estanciaIdServidor && location.pathname.indexOf('/c/') === 0)
      ? String(window._estanciaIdServidor)
      : location.pathname.split('/').filter(Boolean).pop();
    // compartir solo lo ven el dueno de la estancia y los superusuarios (orden 2026-12-18)
    const yoC = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
    const usuC = String((yoC && yoC.usuario) || '').trim().toLowerCase();
    const esSupC = yoC && (yoC.es_super === true || yoC.rol === 'super');
    if (!(esSupC || (usuC && window._estanciaDueno && usuC === String(window._estanciaDueno).trim().toLowerCase()))) {
      const quitarCompartir = () => {
        document.querySelectorAll('h3').forEach((h) => {
          if (/compartí esta estancia|comparti esta estancia/i.test(h.textContent) && h.parentElement) h.parentElement.remove();
        });
      };
      quitarCompartir();
      setTimeout(quitarCompartir, 800);
      setTimeout(quitarCompartir, 2000);
      return;
    }
    const resSlug = await fetch('/api/v1/estancia/' + encodeURIComponent(idPropio) + '/slug');
    const dSlug = await resSlug.json();
    if (!dSlug.ok) return;
    const enlace = location.origin + dSlug.enlace;
    const btnW = document.createElement('button');
    btnW.type = 'button';
    btnW.id = 'btnCompartirPagina';
    btnW.setAttribute('aria-label', 'Compartir la página web del comercio');
    btnW.style.cssText = 'width:46px; height:46px; border-radius:50%; border:none; background:linear-gradient(135deg,#1fbd59,#25d366); color:#fff; cursor:pointer; box-shadow:0 4px 14px rgba(37,211,102,0.45); display:inline-flex; align-items:center; justify-content:center; flex:none;';
    btnW.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
    // la card de compartir jamas vuelve a la zona del footer — eliminada para todos,
    // para siempre, ni anfitrion ni superusuario (orden terminante 2026-12-18)
    btnW.addEventListener('click', async () => {
      const nombre = (document.querySelector('.est-titulo') || {}).textContent || 'este comercio';
      const texto = 'Hola — mirá la página web de ' + nombre.trim() + ' en Kábita, con toda su información y reservas directas:\n\n' + enlace;
      try {
        await navigator.clipboard.writeText(enlace);
        if (window.narra) narra('compartir', 'enlace de la página web copiado: ' + enlace);
        contarEvento(idPropio, 'compartir_enlace');
      } catch (eC) {}
      window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      if (window.narra) narra('compartir', 'compartiendo la página web del comercio por whatsapp');
        contarEvento(idPropio, 'compartir_whatsapp');
    });
  } catch (eS) {}
})();

// favoritos — el corazon del detalle. guardar cuenta para las estadisticas del dueño (anonimo)
function cablearFavorito(p) {
  if (!p || !p.id || document.getElementById('btnFavorito')) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnFavorito';
  btn.className = 'btn-favorito';
  btn.setAttribute('aria-label', 'Guardar en favoritos');
  const pintar = (guardado) => {
    btn.innerHTML = guardado
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="#c0392b" stroke="#c0392b" stroke-width="1.8"><path d="M12 21c-4.8-3.6-8.5-6.8-8.5-11A4.5 4.5 0 0112 6.6 4.5 4.5 0 0120.5 10c0 4.2-3.7 7.4-8.5 11z"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21c-4.8-3.6-8.5-6.8-8.5-11A4.5 4.5 0 0112 6.6 4.5 4.5 0 0120.5 10c0 4.2-3.7 7.4-8.5 11z"/></svg>';
    btn.classList.toggle('guardado', guardado);
  };
  pintar(false);
  fetch('/api/v1/estancia/' + p.id + '/es-favorito').then((r) => r.json()).then((d) => {
    if (d.guardado) pintar(true);
  }).catch(() => {});
  btn.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/v1/estancia/' + p.id + '/favorito', { method: 'POST' });
      const d = await res.json();
      if (d.requiere_sesion) {
        const aviso = document.createElement('div');
        aviso.className = 'aviso-flotante-tema';
        aviso.textContent = 'Iniciá sesión para guardar este comercio en tus favoritos';
        document.body.appendChild(aviso);
        setTimeout(() => aviso.classList.add('visible'), 30);
        setTimeout(() => { aviso.classList.remove('visible'); setTimeout(() => aviso.remove(), 400); }, 3200);
        return;
      }
      if (d.ok) {
        pintar(d.guardado);
        if (d.guardado) {
          const viejo2 = document.getElementById('modalFavoritoGuardado');
          if (viejo2) viejo2.remove();
          const capa = document.createElement('div');
          capa.className = 'modal-perfil';
          capa.id = 'modalFavoritoGuardado';
          capa.innerHTML =
            '<div class="modal-perfil-caja" style="text-align:center; width:min(340px,100%);">' +
            '<button type="button" class="modal-perfil-x" id="xFav">✕</button>' +
            '<svg width="44" height="44" viewBox="0 0 24 24" fill="#c0392b" stroke="#c0392b" stroke-width="1.5" style="margin:4px auto 8px; display:block;"><path d="M12 21c-4.8-3.6-8.5-6.8-8.5-11A4.5 4.5 0 0112 6.6 4.5 4.5 0 0120.5 10c0 4.2-3.7 7.4-8.5 11z"/></svg>' +
            '<h3 style="margin:0 0 8px;">Guardado en favoritos</h3>' +
            '<p style="font-size:0.9rem; margin:0 0 14px; color:var(--text-secondary,#777);">Revisá en tu perfil todos los favoritos que tenés guardados — ahí los encontrás siempre.</p>' +
            '<a href="/perfil" class="btn-reserve" style="display:inline-block; width:auto; padding:10px 24px; text-decoration:none;">Ver mis favoritos</a>' +
            '</div>';
          document.body.appendChild(capa);
          capa.addEventListener('click', (ev) => { if (ev.target === capa) capa.remove(); });
          capa.querySelector('#xFav').addEventListener('click', () => capa.remove());
          setTimeout(() => { if (capa.parentNode) capa.remove(); }, 6000);
        }
      }
    } catch (err) { /* sin red */ }
  });
  btn.style.position = 'static';
  // a la par del reporte — en la misma fila de acciones, al lado contrario
  const colocarCorazon = (intentos) => {
    btn.classList.remove('btn-favorito-flotante');
    btn.style.cssText = 'position:static; width:52px; height:52px; border-radius:50%; background:var(--bg-card,#fff); border:1.5px solid rgba(192,57,43,0.35); display:inline-flex; align-items:center; justify-content:center; box-shadow:0 6px 18px rgba(192,57,43,0.25); cursor:pointer; padding:0; flex:none;';
    // al footer con compartir — nada flota por encima del contenido
    (function corazonAlFooter(intentosC) {
      const footer = document.querySelector('.est-footer');
      if (footer) {
        let fila = footer.querySelector('.est-footer-acciones');
        if (!fila) {
          fila = document.createElement('div');
          fila.className = 'est-footer-acciones';
          const plataforma = footer.querySelector('.est-footer-plataforma');
          footer.insertBefore(fila, plataforma || null);
        }
        fila.appendChild(btn);
        return;
      }
      if (intentosC < 12) setTimeout(() => corazonAlFooter(intentosC + 1), 500);
    })(0);
  };
  colocarCorazon(0);
}

// reportar un comercio — bandera roja, modal estetico con editor enriquecido y etiquetas
const ETIQUETAS_REPORTE = [
  { id: 'fraude', texto: 'Fraude o estafa' },
  { id: 'publicidad_enganosa', texto: 'Publicidad engañosa' },
  { id: 'precios_falsos', texto: 'Precios falsos' },
  { id: 'maltrato', texto: 'Maltrato al huésped' },
  { id: 'insalubridad', texto: 'Insalubridad' },
  { id: 'cobros_indebidos', texto: 'Cobros indebidos' },
  { id: 'discriminacion', texto: 'Discriminación' },
  { id: 'otro', texto: 'Otro motivo' },
];

// normas del establecimiento — el boton va antes de reportar (orden 2026-12-14)

// las instrucciones adicionales se escriben con formato en el mini editor —
// al mostrarlas se vuelven a limpiar contra una lista blanca por seguridad (orden 2026-12-14)
function extraSeguroHtml(html) {
    const permitidas = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, BR: 1, UL: 1, OL: 1, LI: 1, P: 1, DIV: 1 };
    const caja = document.createElement('div');
    caja.innerHTML = html || '';
    (function limpiar(nodo) {
      Array.from(nodo.children).forEach((el) => {
        if (!permitidas[el.tagName]) {
          el.replaceWith(document.createTextNode(el.textContent));
          return;
        }
        Array.from(el.attributes).forEach((at) => el.removeAttribute(at.name));
        limpiar(el);
      });
    })(caja);
    return caja.innerHTML;
  }

function normasDe(p) {
  let n = p && p.normas;
  if (typeof n === 'string') {
    try { n = JSON.parse(n); } catch (e) { n = null; }
  }
  if (!n || typeof n !== 'object') return null;
  const lineas = [];
  if (n.sin_tabaco) lineas.push('Libre de tabaco — Ley 9028');
  if (n.sin_alcohol) lineas.push('No se permite alcohol');
  if (n.sin_drogas) lineas.push('No se permiten drogas');
  if (n.sin_mascotas) lineas.push('No se permiten mascotas');
  if (n.sin_fiestas) lineas.push('No fiestas ni eventos');
  if (n.silencio_desde) lineas.push('Silencio obligatorio a partir de las ' + n.silencio_desde);
