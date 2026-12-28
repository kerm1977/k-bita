// ============================================================
// BLINDAJE — INDICE DE ADMINISTRACION Y SALUDO DEL ANFITRION (2026-12-14)
// Orden directa de Kenneth — INTOCABLE salvo orden que mencione el blindaje:
// 1. abrirIndiceAdministrar: el boton administrar (pildora junto a notificaciones
//    y boton dorado del footer) abre el indice de 12 secciones que aterriza exacto
//    en cada parte del formulario de edicion.
// 2. saludo: al dueño de la estancia se le reconoce como dueño de su lugar —
//    su propio comercio NO lo saluda como invitado; al resto si lo saluda el lugar.
// 3. los botones de administrar solo aparecen para el dueño o un superusuario.
// ============================================================
// pagina completa de estancia — carga el detalle por api v1 y lo despliega entero
// ============================================================================
// BLINDAJE DE LA PAGINA DE ESTANCIA — ORDEN DIRECTA DE KENNETH 2026-12-14
//  1. SALUDO PERSONALIZADO — con sesion iniciada (google o correo), arriba de
//     la imagen aparece "Hola, [nombre] te saluda [lugar]" — grande, con efecto
//     de entrada y brillo dorado. Sin sesion no aparece. NO SE TOCA.
//  2. CONSOLA DE DESARROLLO — el boton nace construido y dormido en TODAS las
//     paginas; 10 toques en "Hecho con amor por la Tribu de los Libres" la
//     despiertan, otros 10 la duermen. NO SE ELIMINA NI SE MUEVE.
//  3. NORMAS DEL ESTABLECIMIENTO — boton "Normas e instrucciones de nuestro
//     establecimiento" antes del de reportar, solo si la estancia tiene normas.
// ============================================================================
(function () {
  const cont = document.getElementById('estanciaContenido');
  const id = (window._estanciaIdServidor && location.pathname.indexOf('/c/') === 0)
    ? String(window._estanciaIdServidor)
    : location.pathname.split('/').filter(Boolean).pop();
  const idEstancia = id;
  if (!id) { cont.innerHTML = '<p class="est-error">Estancia no especificada.</p>'; return; }

  const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  const NOMBRES_DIA = { lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado', domingo: 'Domingo' };

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function hora12(h) {
    if (!h) return '';
    const partes = h.split(':');
    let hh = parseInt(partes[0], 10);
    const mm = partes[1] || '00';
    const suf = hh >= 12 ? 'pm' : 'am';
    hh = hh % 12 || 12;
    return hh + ':' + mm + ' ' + suf;
  }

  function renderHorario(horario) {
    if (!horario || !horario.dias) return '';
    const filas = DIAS.map((d) => {
      const info = horario.dias[d];
      if (!info) return '';
      const valor = info.abierto
        ? hora12(info.apertura) + ' — ' + hora12(info.cierre)
        : 'Cerrado';
      const clase = info.abierto ? '' : ' class="est-dia-cerrado"';
      return '<tr><td>' + NOMBRES_DIA[d] + '</td><td' + clase + '>' + valor + '</td></tr>';
    }).join('');
    let extra = '';
    if (horario.disponibilidad && horario.disponibilidad.length) {
      extra = '<p style="margin-top:8px; font-size:0.85rem; color:var(--text-secondary,#8a7c68);">' +
        horario.disponibilidad.map((x) => esc(x)).join(' · ') + '</p>';
    }
    let control = '';
    if (horario.checkin || horario.checkout) {
      control = '<p style="margin-top:8px; font-size:0.9rem;">Check-in: <strong>' + hora12(horario.checkin || '14:00') + '</strong> · Check-out: <strong>' + hora12(horario.checkout || '12:00') + '</strong></p>';
    }
    return '<section class="est-seccion"><h3>Horario de atención</h3>' + control + '<table class="est-horario-tabla">' + filas + '</table>' + extra + '</section>';
  }

  // resumen de una linea del horario para el footer — el muñequito de diadema atiende
  function resumenHorarioFooter(horario) {
    if (!horario) return '';
    const dias = horario.dias || {};
    const abiertos = Object.keys(dias).filter((d) => dias[d] && dias[d].abierto);
    const txt = (horario.disponibilidad || []).join(' ').toLowerCase();
    const es24 = txt.indexOf('24') !== -1 ||
      (abiertos.length === 7 && abiertos.every((d) => {
        const ap = dias[d].apertura || '00:00';
        const ci = dias[d].cierre || '23:59';
        return (ap <= '00:30') && (ci >= '23:00' || ci <= ap);
      }));
    if (es24 && abiertos.length) return 'Atendemos las 24 horas del día';
    if (!abiertos.length) return txt.indexOf('whatsapp') !== -1 ? 'Comunicación por WhatsApp' : '';
    // el rango mas repetido entre los dias abiertos
    const conteo = {};
    abiertos.forEach((d) => {
      const clave = (dias[d].apertura || '') + '-' + (dias[d].cierre || '');
      conteo[clave] = (conteo[clave] || 0) + 1;
    });
    const comun = Object.keys(conteo).sort((a, b) => conteo[b] - conteo[a])[0];
    if (!comun || comun === '-') return '';
    const partes = comun.split('-');
    let linea = 'Horario de atención de ' + hora12(partes[0]) + ' a ' + hora12(partes[1]);
    if (txt.indexOf('whatsapp') !== -1) linea += ' · comunicación por WhatsApp';
    return linea;
  }

  function avisoEspecial(horario) {
    if (!horario || !horario.especiales || !horario.especiales.length) return '';
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
    const tipos = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', medio: 'Medio servicio', limitada: 'Afluencia limitada' };
    const lista = horario.especiales.map((esp) => {
      const f = new Date(esp.fecha + 'T00:00:00');
      const proximo = f.getTime() === hoy.getTime() || f.getTime() === manana.getTime();
      const marca = proximo ? ' ⚠' : '';
      return '<li>' + esc(esp.fecha) + ' — ' + esc(tipos[esp.tipo] || esp.tipo) + (esp.nota ? ' · ' + esc(esp.nota) : '') + marca + '</li>';
    }).join('');
    return '<section class="est-seccion"><h3>Fechas especiales</h3><ul class="est-servicios" style="flex-direction:column; align-items:flex-start;">' + lista + '</ul></section>';
  }

  // redes sociales ordenadas — icono de marca, nombre bonito y orden fijo conocido
  const ICONOS_REDES = {
    instagram: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r="0.6" fill="currentColor"/></svg>',
    facebook: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M15.5 3.5h-2.8a3.2 3.2 0 00-3.2 3.2v2.8H6.5v3.8h3v7.2h3.9v-7.2h3l.8-3.8h-3.8V7.1c0-.6.4-1 1-1h3.1z"/></svg>',
    tiktok: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M15.5 3c.4 2.3 1.9 3.8 4.3 4v3.1c-1.6 0-3.1-.5-4.3-1.4v6.6a5.6 5.6 0 11-5.6-5.6c.3 0 .7 0 1 .1v3.2a2.5 2.5 0 102 2.4V3z"/></svg>',
    youtube: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.2 9.3v5.4l4.8-2.7z" fill="currentColor" stroke="none"/></svg>',
    whatsapp: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3z"/><path d="M8.8 8.6c.2-.5.5-.5.8-.5h.6c.2 0 .4 0 .6.5l.8 1.9c.1.2 0 .4-.1.6l-.5.6c-.1.2-.2.4 0 .6.6 1 1.6 2 2.7 2.5.2.1.4.1.6-.1l.6-.7c.2-.2.4-.2.6-.1l1.9.9c.3.2.3.4.3.6-.1.9-.9 1.7-1.8 1.7-1.6.1-4.3-1-6.1-3.4-1.4-1.9-1.8-3.5-1.5-4.3z" fill="currentColor" stroke="none" opacity="0.9"/></svg>',
    web: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9s1.3-6.4 3.8-9z"/></svg>',
  };
  const ORDEN_REDES = ['instagram', 'facebook', 'tiktok', 'youtube', 'whatsapp', 'web'];
  const NOMBRES_REDES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', whatsapp: 'WhatsApp', web: 'Sitio web' };

  function renderRedes(redes) {
    if (typeof redes === 'string') {
      try { redes = JSON.parse(redes); } catch (e) { redes = null; }
    }
    if (!redes || typeof redes !== 'object' || Array.isArray(redes) || !Object.keys(redes).length) return '';
    const claves = Object.keys(redes).sort((a, b) => {
      const ia = ORDEN_REDES.indexOf(a.toLowerCase());
      const ib = ORDEN_REDES.indexOf(b.toLowerCase());
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
    const botones = claves.map((r) => {
      const clave = r.toLowerCase();
      const icono = ICONOS_REDES[clave] || ICONOS_REDES.web;
      const nombre = NOMBRES_REDES[clave] || (r.charAt(0).toUpperCase() + r.slice(1));
      return '<a class="btn-red-estancia" href="' + esc(redes[r]) + '" target="_blank" rel="noopener" title="' + esc(nombre) + '">' + icono + '<span>' + esc(nombre) + '</span></a>';
    }).join('');
    return '<div class="est-redes-bloque"><span class="est-redes-titulo">Redes sociales del anfitrión</span><div class="est-redes">' + botones + '</div></div>';
  }

  const NOMBRES_AMENIDADES = {
    wifi: 'Wi-Fi', parqueo: 'Parqueo', desayuno: 'Desayuno', piscina: 'Piscina',
    cocina: 'Cocina equipada', restaurante: 'Restaurante', agua_caliente: 'Agua caliente',
    tv: 'TV / Cable', mirador: 'Mirador / Vista', senderos: 'Senderos / Senderismo',
    transporte_privado: 'Transporte privado', recojo_aeropuerto: 'Recojo en aeropuerto',
    tours: 'Tours guiados', lavanderia: 'Lavandería', aire_acondicionado: 'Aire acondicionado',
    jacuzzi: 'Jacuzzi / Aguas termales', ley7600: 'Acceso Ley 7600', senior: 'Ideal adultos mayores',
    petFriendly: 'Pet friendly', adultsOnly: 'Solo adultos',
    libre_tabaco: 'Libre de tabaco', rampas: 'Rampas de acceso', bano_adaptado: 'Baño adaptado',
    alimentacion_especial: 'Alimentación especial — celíacos, veganos',
    juegos_ninos: 'Área de juegos para niños', zona_recreativa: 'Zona de recreación',
    canchas_futbol_basquet: 'Canchas de fútbol y básquetbol', cancha_tenis: 'Cancha de tenis',
    parqueo_accesible: 'Parqueo accesible', primer_nivel: 'Habitaciones en primer nivel',
  };
  // las llaves de accesibilidad — todo lo demas es amenidad
  const LLAVES_ACCESIBILIDAD = ['ley7600', 'senior', 'petFriendly', 'adultsOnly', 'libre_tabaco', 'rampas', 'bano_adaptado', 'parqueo_accesible', 'primer_nivel'];
  const NOMBRES_ACCESIBILIDAD = {};
  LLAVES_ACCESIBILIDAD.forEach((k) => { NOMBRES_ACCESIBILIDAD[NOMBRES_AMENIDADES[k]] = true; });

  // clasificador sin duplicados — junta filtros + amenidades + servicios (legacy),
  // deduplica por nombre resuelto y reparte: accesibilidad a su seccion, el resto a amenidades.
  // cada item aparece exactamente UNA vez en toda la pagina
  function renderAccesibilidadYAmenidades(p) {
    const vistos = {};
    const accesibilidad = [];
    const amenidades = [];
    let tieneAereo = false;
    const agregar = (crudo) => {
      if (!crudo) return;
      const nombre = NOMBRES_AMENIDADES[crudo] || String(crudo);
      const clave = nombre.toLowerCase().trim();
      if (!clave || vistos[clave]) return;
      vistos[clave] = true;
      if (crudo === 'recojo_aeropuerto') tieneAereo = true;
      const esAccesible = LLAVES_ACCESIBILIDAD.indexOf(crudo) !== -1 || NOMBRES_ACCESIBILIDAD[nombre];
      if (esAccesible) accesibilidad.push(nombre);
      else amenidades.push(nombre);
    };
    (p.filtros || []).forEach(agregar);
    (p.amenidades || []).forEach(agregar);
    (p.servicios || []).forEach(agregar);
    // accesibilidad y amenidades en secciones separadas — nunca apelotonadas (orden 2026-12-18)
    const avisoAereo = tieneAereo
      ? '<div class="nota-coordinacion" style="margin-top:8px;"><strong>Coordinación del traslado:</strong> comunicate con el anfitrión días antes para coordinar tu recojo desde el aeropuerto — y si también necesitás ser entregado de vuelta al aeropuerto.</div>'
      : '';
    let html = '';
    if (accesibilidad.length) {
      html += '<section class="est-seccion" data-magic="accesibilidad"><h3><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-3px; margin-right:8px;"><circle cx="12" cy="4.5" r="2"/><path d="M12 8v6l4 5M12 11l-4 1M12 11l4 1M7 19l3-5"/></svg>Accesibilidad</h3><ul class="est-amen-grid">' +
        accesibilidad.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></section>';
    }
    if (amenidades.length) {
      html += '<section class="est-seccion" data-magic="servicios"><h3><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-3px; margin-right:8px;"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Amenidades y servicios</h3><ul class="est-amen-grid">' +
        amenidades.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>' + avisoAereo + '</section>';
    } else if (avisoAereo && accesibilidad.length) {
      html = html.replace('</ul></section>', '</ul>' + avisoAereo + '</section>');
    }
    return html;
  }

  function renderHabitaciones(habitaciones, camas) {
    const partes = [];
    if (habitaciones) {
      // orden fijo de capacidad — jamas depende del orden en que se guardaron (orden 2026-12-14)
      const ordenHab = ['single', 'doble', 'triple', 'cuadruple', 'quintuple', 'sextuple'];
      const llaves = ordenHab.filter((k) => k in habitaciones)
        .concat(Object.keys(habitaciones).filter((k) => ordenHab.indexOf(k) === -1));
      llaves.forEach((k) => {
        if (k !== 'personalizadas' && habitaciones[k] > 0) partes.push('<div class="est-hab-tile"><span class="est-hab-num">' + habitaciones[k] + '</span><span class="est-hab-nombre">' + esc(k) + '</span></div>');
      });
      // opciones personalizadas — se muestran igual que las predeterminadas (orden 2026-12-21)
      (habitaciones.personalizadas || []).forEach((pers) => {
        partes.push('<div class="est-hab-tile"><span class="est-hab-num">' + pers.cantidad + '</span><span class="est-hab-nombre">' + esc(pers.nombre) + (pers.personas > 1 ? ' — ' + pers.personas + ' personas' : ' — 1 persona') + '</span></div>');
      });
    }
    if (!partes.length && !(camas && camas.length)) return '';
    const lineaCamas = (camas && camas.length) ? '<p class="est-hab-camas">Camas: ' + camas.map(esc).join(', ') + '</p>' : '';
    return '<section class="est-seccion est-hab-sec">' +
      '<div class="est-hab-cabeza"><span class="est-hab-eyebrow">Alojamiento exclusivo</span>' +
      '<h3 class="est-hab-titulo">Habitaciones <span class="est-hab-ampersand">&amp;</span> Camas</h3>' +
      '<p class="est-hab-sub">Cada espacio ha sido diseñado con materiales naturales, detalles artesanales y vistas privilegiadas para garantizar su máximo descanso.</p></div>' + lineaCapacidad(window._estanciaActual || {}) + '<div class="est-hab-grid">' + partes.join('') + tilesTiendas((window._estanciaActual || {}).alojamiento_extra, 'camping', 'tienda') + tilesTiendas((window._estanciaActual || {}).alojamiento_extra, 'glamping', 'glamping') + '</div>' + lineaCamas + '</section>';
  }

  function adaptarMuestra(m) {
    return {
      id: m.id,
      nombre: m.title || m.nombre,
      tipo: m.category || m.tipo,
      descripcion: m.description || m.descripcion || '',
      provincia: '',
      canton: m.zone || '',
      direccion: m.distance || '',
      precio_crc: m.priceCRC || m.precio_crc || 0,
      precio_nino: m.precio_nino || m.priceChild || 0,
      telefono: m.telefono || '',
      redes_sociales: m.redes_sociales || {},
      horario: m.horario || {},
      servicios: m.servicios && m.servicios.length ? m.servicios : (m.tags ? [
        m.tags.ley7600 ? 'Acceso completo Ley 7600 — rampas y baños adaptados' : '',
        m.tags.senior ? 'Ideal para adultos mayores' : '',
        m.tags.petFriendly ? 'Pet friendly' : '',
        m.tags.adultsOnly ? 'Solo adultos' : '',
        m.tags.sinpe ? 'Acepta SINPE Móvil directo' : '',
      ].filter(Boolean) : []),
      anfitrion: m.host || '',
      anfitrionDoc: m.hostDoc || '',
      respuesta: m.responseTime || '',
      rating: m.rating || '',
      reviews: m.reviews || 0,
      habitaciones: m.habitaciones || {},
      camas: m.camas || [],
      fotos: m.fotos || [],
      verificado: !!m.verificado,
      sinpe_numero: '', cuenta_crc: '', cuenta_usd: '',
      maps: '', waze: '',
      _scene: m.scene || '',
    };
  }

  function tablaTarifas(p) {
    const filas = [];
    const normal = p.precio_crc ? '₡' + Number(p.precio_crc).toLocaleString('es-CR') : '';
    if (normal) filas.push('<tr><td>Precio regular por noche</td><td><strong>' + normal + '</strong></td></tr>');
    if (p.precio_nino) filas.push('<tr><td>Niños por noche</td><td><strong>₡' + Number(p.precio_nino).toLocaleString('es-CR') + '</strong></td></tr>');
    if (p.temporada_alta && p.temporada_alta.precio) {
      const rango = [p.temporada_alta.desde, p.temporada_alta.hasta].filter(Boolean).join(' → ');
      filas.push('<tr><td>Temporada alta' + (rango ? ' <small>(' + rango + ')</small>' : '') + '</td><td><strong>₡' + Number(p.temporada_alta.precio).toLocaleString('es-CR') + '</strong></td></tr>');
    }
    if (p.temporada_baja && p.temporada_baja.precio) {
      const rango = [p.temporada_baja.desde, p.temporada_baja.hasta].filter(Boolean).join(' → ');
      filas.push('<tr><td>Temporada baja' + (rango ? ' <small>(' + rango + ')</small>' : '') + '</td><td><strong style="color:#3d6b3d;">₡' + Number(p.temporada_baja.precio).toLocaleString('es-CR') + '</strong></td></tr>');
    }
    if (p.rangos && p.rangos.length) {
      const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];
      p.rangos.forEach((r) => {
        filas.push('<tr><td>Promo ' + r.dias.map((d) => DIAS[d]).join('/') + ' <small>(' + r.desde + ' → ' + r.hasta + ')</small></td><td><strong style="color:#3d6b3d;">₡' + Number(r.precio).toLocaleString('es-CR') + '</strong></td></tr>');
      });
    }
    if (filas.length < 2) return '';
    return '<table class="est-horario-tabla" style="margin-top:10px;">' + filas.join('') + '</table>';
  }

  function botonesCompartir(p) {
    const url = location.href;
    const texto = 'Mirá esta estancia en Costa Rica: ' + (p.nombre || '') + ' — Kábita';
    const wa = 'https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url);
    const correo = 'mailto:?subject=' + encodeURIComponent((p.nombre || 'Estancia') + ' — Kábita Costa Rica') +
      '&body=' + encodeURIComponent(texto + '\n\n' + url);
    return '<section class="est-seccion"><h3>Compartí esta estancia</h3>' +
      '<p style="font-size:0.83rem; color:var(--text-secondary,#8a7c68); margin:0 0 8px;">Esta página es la tarjeta completa del comercio — redes, mapas, tarifas y todo lo que registró. Mandásela a quien querás.</p>' +
      '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
      '<a class="btn-whatsapp" style="text-decoration:none; display:inline-flex; align-items:center; gap:6px;" href="' + wa + '" target="_blank" rel="noopener">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.1 3.2 5.1 4.49.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35zM12.05 21.79h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.88 9.9-9.88a9.82 9.82 0 016.99 2.9 9.82 9.82 0 012.89 7c0 5.45-4.44 9.87-9.89 9.87z"/></svg>' +
      'Compartir por WhatsApp</a>' +
      '<a class="attr-tag" style="text-decoration:none; display:inline-flex; align-items:center; gap:6px; padding:9px 14px;" href="' + correo + '">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 6l-10 7L2 6"/></svg>' +
      'Compartir por correo</a>' +
      '<button type="button" class="attr-tag" id="btnCopiarEnlace" style="cursor:pointer; display:inline-flex; align-items:center; gap:6px; padding:9px 14px;">' +
      '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg>' +
      'Copiar enlace</button></div></section>';
  }

  function cablearCompartir() {
    const copiar = document.getElementById('btnCopiarEnlace');
    if (!copiar) return;
    copiar.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        copiar.textContent = '¡Enlace copiado!';
        setTimeout(() => cablearCompartirReset(copiar), 1800);
      } catch (e) {
        copiar.textContent = location.href;
      }
    });
  }

  function cablearCompartirReset(copiar) {
    copiar.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71"/></svg> Copiar enlace';
  }

  function pintar(p) {
    window._estanciaActual = p;
      document.title = (p.nombre || 'Estancia') + ' — Kábita';

      const tel = p.telefono || '';
      const limpio = tel.replace(/[^0-9+]/g, '');
      const telHtml = tel
        ? '<a class="est-telefono" href="tel:+506' + limpio.replace(/^\+506/, '') + '"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>' + esc(tel) + ' — tocá para llamar</a>'
        : '';

      const precio = p.precio_crc
        ? '<div class="est-precio-caja"><span class="est-precio-grande">₡' + Number(p.precio_crc).toLocaleString('es-CR') + '</span><span class="est-precio-nota">por noche</span>' + (p.precio_nino ? '<span class="est-precio-nino">niños ₡' + Number(p.precio_nino).toLocaleString('es-CR') + '</span>' : '') + '</div>'
        : '';

      let fotoPrincipal = '';
      if (p.fotos && p.fotos.length) {
        fotoPrincipal = '<div class="est-visual"><img src="' + esc(p.fotos[0]) + '" alt="' + esc(p.nombre) + '" style="width:100%; display:block; object-fit:cover; height:340px;"></div>';
      } else if (typeof getSceneSVG === 'function') {
        // forzado: toda estancia lleva imagen de cuerpo — la suya, o la escena
        // asignada de forma estable por su id para que nunca quede pelada
        const escenas = ['monteverde', 'dota', 'caribe', 'arenal', 'pacifico', 'cerro'];
        const escena = p._scene || escenas[(parseInt(idEstancia, 10) || 0) % escenas.length];
        fotoPrincipal = '<div class="est-visual">' + getSceneSVG(escena) + '</div>';
      }

      const ubicacion = [p.canton, p.provincia].filter(Boolean).join(', ');
