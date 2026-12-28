
// reintentos automaticos — reportar se reubica apenas aparece en la pagina (orden 2026-12-18)
(function () {
  let intentosReub = 0;
  const temporizador = setInterval(function () {
    intentosReub += 1;
    try {
      if (document.getElementById('btnReportar')) reubicarReportarEnFooter();
    } catch (e) {}
    // no se detiene jamas — si una re-renderizacion devuelve el boton a su sitio, se vuelve a mover (orden 2026-12-18)
    const btnAhora = document.getElementById('btnReportar');
    const pieAhora = document.querySelector('.est-footer');
    if (btnAhora && pieAhora && !pieAhora.contains(btnAhora)) {
      try { reubicarReportarEnFooter(); } catch (e2) {}
    }
  }, 500);
})();

// iconos dorados del footer (orden 2026-12-18)
function iconoPie(nombre) {
  const trazos = {
    whatsapp: '<path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/>',
    pin: '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>',
    reloj: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    galeria: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    servicios: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    testimonios: '<path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>',
    reservar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    compartir: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
    comercio: '<path d="M3 9l1.5-5h15L21 9M3 9v10a2 2 0 002 2h14a2 2 0 002-2V9M3 9h18M9 21V12h6v9"/>'
  };
  return '<svg class="est-pie-ico" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (trazos[nombre] || trazos.pin) + '</svg> ';
}


// reportar dentro del footer, arriba de la tribu, separado con hr (orden 2026-12-18)
function reubicarReportarEnFooter() {
  const btnRep = document.getElementById('btnReportar');
  if (!btnRep) return;
  const pieFooter = document.querySelector('.est-footer');
  const tribu = pieFooter ? pieFooter.querySelector('.est-footer-plataforma') : null;
  if (!pieFooter || !tribu) return;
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
  pieFooter.insertBefore(envoltorio, tribu);
}

      // etiquetas magic por titulo — servicios, llegar, opiniones
      try {
        document.querySelectorAll('.est-cuerpo .est-seccion h3').forEach((h) => {
          const t = (h.textContent || '').toLowerCase();
          const sec = h.closest('.est-seccion');
          if (!sec) return;
          if (t.indexOf('servicio') !== -1 || t.indexOf('amenidades') !== -1) { sec.dataset.magic = 'servicios'; sec.id = 'serviciosSec'; }
          else if (t.indexOf('llegar') !== -1) sec.dataset.magic = 'llegar';
          else if (t.indexOf('calificanos') !== -1 || t.indexOf('calific') !== -1) sec.dataset.magic = 'opiniones';
        });
      } catch (eM1) {}

      cablearCompartir();
      if (p.lat && p.lng && typeof maplibregl !== 'undefined') {
        try {
          const mapaE = new maplibregl.Map({
            container: 'mapaEstancia',
            style: 'https://tiles.openfreemap.org/styles/positron',
            center: [p.lng, p.lat],
            zoom: 14,
            cooperativeGestures: true,
            locale: {
              'CooperativeGesturesHandler.MobileHelpText': 'Usá dos dedos para mover el mapa',
              'CooperativeGesturesHandler.WindowsHelpText': 'Usá Ctrl + scroll para acercar el mapa',
              'CooperativeGesturesHandler.MacHelpText': 'Usá ⌘ + scroll para acercar el mapa',
            },
          });
          new maplibregl.Marker({ color: '#a07d3a' }).setLngLat([p.lng, p.lat]).addTo(mapaE);
          mapaE.addControl(new maplibregl.NavigationControl(), 'top-right');
          // centrar en el comercio — el pin vuelve al medio con un toque
          class ControlCentrarComercio {
            onAdd(mapa) {
              const grupo = document.createElement('div');
              grupo.className = 'maplibregl-ctrl maplibregl-ctrl-group';
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'maplibregl-ctrl-icon';
              btn.title = 'Centrar el mapa en el comercio';
              btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2"/></svg>';
              btn.addEventListener('click', () => {
                mapa.flyTo({ center: [p.lng, p.lat], zoom: Math.max(mapa.getZoom(), 14), speed: 1.6 });
              });
              grupo.appendChild(btn);
              this._cont = grupo;
              return grupo;
            }
            onRemove() { this._cont.remove(); }
          }
          mapaE.addControl(new ControlCentrarComercio(), 'top-right');
          mapaE.addControl(new maplibregl.FullscreenControl(), 'top-right');
          document.getElementById('mapaEstancia').style.position = 'relative';
        } catch (e) {}
      }
      // calificanos para todos MENOS el anfitrion dueno — nadie se autocalifica (orden 2026-12-20)
      // superusuarios y demas clientes si ven la seccion; invitados tambien, el voto pide nombre o sesion
      fetch('/api/v1/yo').then((r) => r.json()).then((yo) => {
        if (!yo || !yo.usuario) return null;
        return fetch('/api/v1/perfil').then((r) => r.json());
      }).then((perfil) => {
        if (!perfil) return;
        const mia2 = perfil.ok && (perfil.estancias || []).some((x) => String(x.id) === String(idEstancia));
        if (mia2) {
          const sec = document.getElementById('seccionCalif');
          if (sec) sec.remove();
        }
      }).catch(() => {});
      try { window._estanciaDueno = p.dueno || ''; window._estanciaPagos = { sinpe: p.sinpe_numero || '', cuenta_crc: p.cuenta_crc || '', cuenta_usd: p.cuenta_usd || '' }; } catch (eD) {}
      if (typeof iniciarReservacion === "function") iniciarReservacion(id, p.precio_crc || 0, p.precio_nino || 0);
      cablearReporte(p);
    cablearFavorito(p);
      botonWhatsAppFlotante(p);
      // saludo personalizado arriba de la imagen — hola fulanito te saluda el lugar.
      // solo si hay sesion iniciada, sea google o correo (orden 2026-12-14)
      fetch('/api/v1/yo').then((r) => r.json()).then((sesion) => {
        if (!sesion || !sesion.usuario) return;
        if (document.getElementById('estSaludo')) return;
        // saludo con nombre y primer apellido cuando el perfil tiene nombre;
        // vacio cae al correo electronico como siempre (orden 2026-12-21)
        const partesNombre = String(sesion.nombre || '').trim().split(/\s+/).filter(Boolean);
        const nombrePersona = partesNombre.length ? partesNombre.slice(0, 2).join(' ') : sesion.usuario;
        const saludo = document.createElement('div');
        saludo.id = 'estSaludo';
        saludo.className = 'est-saludo';
        // si es el anfitrion de esta estancia no tiene sentido que su propio lugar lo salude —
        // se le reconoce como dueño; al resto si lo saluda el lugar (orden 2026-12-14)
        const esDueno = p.dueno && sesion.usuario && String(sesion.usuario).trim().toLowerCase() === String(p.dueno).trim().toLowerCase();
        saludo.innerHTML = '<span class="est-saludo-hola">Hola ' + esc(nombrePersona) + '</span>' +
          '<span class="est-saludo-lugar">' + esc(p.nombre) + (esDueno ? ' — tu comercio' : '') + '</span>';
        const hero = cont.querySelector('.est-hero');
        if (hero) cont.insertBefore(saludo, hero);
        else cont.insertBefore(saludo, cont.firstChild);
      }).catch(() => { /* sin sesion no hay saludo */ });
      contarEvento(p.id, 'vista');
      revisarSiEsMia(p);
      if (typeof iniciarAnuncios === "function") {
        fetch('/api/v1/yo').then((r) => r.json()).then((sesion) => {
          iniciarAnuncios(id, !!(sesion.usuario && p.dueno && String(sesion.usuario).trim().toLowerCase() === String(p.dueno).trim().toLowerCase()) || sesion.rol === 'super');
        }).catch(() => iniciarAnuncios(id, false));
      }
  }

  // cupo total del comercio y desglose de tiendas/glampings — visibles antes de reservar (orden 2026-12-20)
  function lineaCapacidad(p) {
    const cupo = p.capacidad_total || p.capacidad || 0;
    if (!cupo) return '';
    return '<p class="est-hab-capacidad" style="font-size:1.02rem; font-weight:700; color:var(--accent-primary,#7a5230);">Cupo total del comercio: <strong>' + cupo + '</strong> personas — verificá antes de reservar</p>';
  }

  function tilesTiendas(ext, bloque, nombreBloque) {
    const b = (ext || {})[bloque];
    if (!b || b.aplica === false || !b.tiendas) return '';
    const nombres = { 1: 'una persona', 2: 'dos personas', 3: 'tres personas', 4: 'cuatro personas', 5: 'cinco personas', 6: 'seis personas' };
    const base = Object.keys(b.tiendas).sort().filter((llave) => b.tiendas[llave]).map((llave) => {
      const trozos = String(llave).split('_');
      return '<div class="est-hab-tile"><span class="est-hab-num">' + b.tiendas[llave] + '</span><span class="est-hab-nombre">' + nombreBloque + ' ' + (nombres[trozos[0]] || trozos[0]) + ' — ' + (trozos[1] === 'con' ? 'con colchón' : 'sin colchón') + '</span></div>';
    }).join('');
    // personalizadas — las que el sistema no conocia, igual de visibles (orden 2026-12-21)
    const extra = (b.personalizadas || []).map((pers) =>
      '<div class="est-hab-tile"><span class="est-hab-num">' + pers.cantidad + '</span><span class="est-hab-nombre">' + esc(pers.nombre) + (pers.personas > 1 ? ' — ' + pers.personas + ' personas' : ' — 1 persona') + '</span></div>').join('');
    return base + extra;
  }

  function arrancar() {
    fetch('/api/v1/estancias/' + encodeURIComponent(id))
      .then((r) => r.json())
      .then((datos) => {
        if (datos.ok) { pintar(datos.estancia); return; }
        const muestra = (typeof PROPERTIES !== 'undefined' ? PROPERTIES : []).find((x) => String(x.id) === String(id));
        if (muestra) pintar(adaptarMuestra(muestra));
        else cont.innerHTML = '<p class="est-error">No encontramos esta estancia — tal vez fue retirada.</p>';
      })
      .catch(() => {
        const muestra = (typeof PROPERTIES !== 'undefined' ? PROPERTIES : []).find((x) => String(x.id) === String(id));
        if (muestra) pintar(adaptarMuestra(muestra));
        else cont.innerHTML = '<p class="est-error">Error de conexión — intentá recargar la página.</p>';
      });
  }
  arrancar();
// compartir por whatsapp la invitacion a calificar — solo el anfitrion la ve
  (async function () {
    try {
      const yoInv = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
      if (!yoInv || !yoInv.usuario) return;
      const res = await fetch('/api/v1/perfil');
      const d = await res.json();
      if (!d.ok) return;
      const mia = (d.estancias || []).some((x) => String(x.id) === String(idEstancia));
      const esSuper = d.es_super === true || d.rol === 'super';
      if (!mia && !esSuper) return;
      // el boton se clava dentro de la seccion calificanos — existe seguro con sesion
      const fila = await new Promise((resolver) => {
        let intentos = 0;
        const buscar = () => {
          const f = document.getElementById('seccionCalif');
          if (f) return resolver(f);
          intentos++;
          if (intentos > 25) return resolver(null);
          setTimeout(buscar, 400);
        };
        buscar();
      });
      if (!fila) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn-compartir-calif';
      btn.id = 'btnCompartirCalif';
      btn.style.cssText = 'width:100%; margin-top:10px; padding:12px; border:none; border-radius:10px; background:linear-gradient(135deg,#2d8a4e,#34a853); color:#fff; font-weight:800; font-size:0.95rem; cursor:pointer; font-family:inherit; display:flex; align-items:center; justify-content:center; gap:6px;';
      btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413"/></svg>Compartir por WhatsApp la calificación';
      btn.addEventListener('click', () => {
        const nombre = document.querySelector('h1, .est-titulo')?.textContent?.trim() || 'nuestro comercio';
        const enlace = location.origin + '/retro/' + idEstancia;
        // copia el enlace al portapapeles de una vez para pegarlo donde sea
        try { navigator.clipboard.writeText(enlace); } catch (e3) {}
        const saludo = 'Hola, espero que estés muy bien. Somos ' + nombre + ' y nos encantaría conocer tu opinión acerca de tu estadía en nuestras instalaciones. Te tomá un minuto acá:\n\n' + enlace;
        window.open('https://wa.me/?text=' + encodeURIComponent(saludo), '_blank', 'noopener');
      });
      // nota de transparencia — solo para anfitriones que no son superusuarios ni administradores
      if (mia || esSuper) {
        const nota = document.createElement('p');
        nota.style.cssText = 'margin:12px 0 0; padding:10px 12px; border-radius:10px; background:rgba(160,125,58,0.07); border:1px solid rgba(160,125,58,0.25); font-size:0.8rem; line-height:1.5; color:var(--text-secondary,#8a7360); text-align:center;';
        nota.innerHTML = '<strong style="color:#a07d3a;">Nota para anfitriones:</strong> las calificaciones que los huéspedes aportan son <strong>reales y sumatorias</strong> — no pueden ser modificadas ni eliminadas por los anfitriones de la estadía, por veracidad y transparencia hacia los clientes.';
        fila.appendChild(nota);
      }
      fila.appendChild(btn);
    } catch (e2) { /* sin sesion o sin red — el boton no aparece */ }
  })();

  // modal de moderacion en 3 pasos — el ultimo exige escribir "eliminar" para evitar accidentes
  function abrirModalEliminarComentario(idCom, item) {
    const viejoM = document.getElementById('modalEliminarComentario');
    if (viejoM) viejoM.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalEliminarComentario';
    fondo.style.cssText = 'position:fixed; inset:0; background:rgba(20,12,6,0.55); backdrop-filter:blur(4px); z-index:9999; display:flex; align-items:center; justify-content:center; padding:18px;';
    const caja = document.createElement('div');
    caja.style.cssText = 'background:var(--bg-card,#fff); border-radius:16px; padding:24px 20px; max-width:380px; width:100%; box-shadow:0 12px 40px rgba(0,0,0,0.3); border:1px solid rgba(192,57,43,0.25);';
    fondo.appendChild(caja);
    document.body.appendChild(fondo);

    function paso1() {
      caja.innerHTML = '<h3 style="margin:0 0 10px; color:#c0392b; font-size:1.05rem;">Eliminar comentario — paso 1 de 3</h3>' +
        '<p style="font-size:0.9rem; line-height:1.55; margin:0 0 16px; color:var(--text-primary,#3d2c1e);">Vas a eliminar un comentario público de un huésped. Esto solo se hace cuando el comentario <strong>infringe las normas</strong> — fuera de tono, ofensivo o fraudulento. La transparencia de las calificaciones es la base de la plataforma.</p>' +
        '<div style="display:flex; gap:8px;">' +
        '<button type="button" id="mecCancelar" style="flex:1; padding:11px; border-radius:10px; border:1px solid rgba(0,0,0,0.15); background:transparent; cursor:pointer; font-family:inherit; font-weight:700;">Cancelar</button>' +
        '<button type="button" id="mecSig1" style="flex:1; padding:11px; border-radius:10px; border:none; background:#c0392b; color:#fff; cursor:pointer; font-family:inherit; font-weight:800;">Continuar</button></div>';
      document.getElementById('mecCancelar').onclick = () => fondo.remove();
      document.getElementById('mecSig1').onclick = paso2;
    }
    function paso2() {
      caja.innerHTML = '<h3 style="margin:0 0 10px; color:#c0392b; font-size:1.05rem;">Eliminar comentario — paso 2 de 3</h3>' +
        '<p style="font-size:0.9rem; line-height:1.55; margin:0 0 16px; color:var(--text-primary,#3d2c1e);">Esta acción <strong>no se puede deshacer</strong>. El comentario desaparecerá de la vista pública de forma permanente. ¿Confirmás que el comentario infringe las normas de la comunidad?</p>' +
        '<div style="display:flex; gap:8px;">' +
        '<button type="button" id="mecCancelar" style="flex:1; padding:11px; border-radius:10px; border:1px solid rgba(0,0,0,0.15); background:transparent; cursor:pointer; font-family:inherit; font-weight:700;">Cancelar</button>' +
        '<button type="button" id="mecSig2" style="flex:1; padding:11px; border-radius:10px; border:none; background:#c0392b; color:#fff; cursor:pointer; font-family:inherit; font-weight:800;">Sí, infringe</button></div>';
      document.getElementById('mecCancelar').onclick = () => fondo.remove();
      document.getElementById('mecSig2').onclick = paso3;
    }
    function paso3() {
      caja.innerHTML = '<h3 style="margin:0 0 10px; color:#c0392b; font-size:1.05rem;">Eliminar comentario — paso 3 de 3</h3>' +
        '<p style="font-size:0.9rem; line-height:1.55; margin:0 0 10px; color:var(--text-primary,#3d2c1e);">Para evitar accidentes, escribí la palabra <strong>eliminar</strong> en el campo:</p>' +
        '<input type="text" id="mecPalabra" autocomplete="off" placeholder="escribí: eliminar" style="width:100%; box-sizing:border-box; padding:11px; border-radius:10px; border:1.5px solid rgba(192,57,43,0.4); font-family:inherit; font-size:0.95rem; margin-bottom:12px;">' +
        '<div style="display:flex; gap:8px;">' +
        '<button type="button" id="mecCancelar" style="flex:1; padding:11px; border-radius:10px; border:1px solid rgba(0,0,0,0.15); background:transparent; cursor:pointer; font-family:inherit; font-weight:700;">Cancelar</button>' +
        '<button type="button" id="mecFinal" disabled style="flex:1; padding:11px; border-radius:10px; border:none; background:#c0392b; color:#fff; cursor:pointer; font-family:inherit; font-weight:800; opacity:0.45;">Eliminar comentario</button></div>';
      const palabra = document.getElementById('mecPalabra');
      const final = document.getElementById('mecFinal');
      palabra.focus();
      palabra.addEventListener('input', () => {
        const vale = palabra.value.trim().toLowerCase() === 'eliminar';
        final.disabled = !vale;
        final.style.opacity = vale ? '1' : '0.45';
      });
      document.getElementById('mecCancelar').onclick = () => fondo.remove();
      final.onclick = async () => {
        final.disabled = true;
        final.textContent = 'Eliminando…';
        try {
          const rX = await fetch('/api/v1/comentario/' + idCom, { method: 'DELETE' });
          const dX = await rX.json();
          if (dX.ok) {
            item.remove();
            fondo.remove();
          } else {
            final.textContent = dX.error || 'no se pudo';
          }
        } catch (eX) {
          final.textContent = 'Sin conexión';
        }
      };
    }
    paso1();
