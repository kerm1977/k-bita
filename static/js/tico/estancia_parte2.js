      // formas de pago unificadas — una sola tarjeta; sinpe y cuentas abren modal al tocarlas (orden 2026-12-18)

// aviso legal — libera de responsabilidad a kabita.top y sus duenos (orden literal 2026-12-25)
window.mostrarAvisoLegal = function () {
  if (document.getElementById('modalAvisoLegal')) return;
  const m = document.createElement('div');
  m.id = 'modalAvisoLegal';
  m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:18px;';
  m.innerHTML = '<div style="background:#fff;border-radius:14px;padding:22px;max-width:520px;width:100%;max-height:84vh;overflow-y:auto;color:#2c2418;">'
    + '<h3 style="margin:0 0 12px;font-size:17px;">Aviso legal — Kábita.top</h3>'
    + '<div style="font-size:13.5px;line-height:1.65;">'
    + '<p>Kábita.top es una plataforma tecnológica que conecta anfitriones con huéspedes. Al usarla, cada persona acepta que:</p>'
    + '<p><strong>1.</strong> Kábita.top, sus dueños, fundadores y administradores <strong>no se hacen responsables</strong> del mal uso que cualquier persona dé a la plataforma.</p>'
    + '<p><strong>2.</strong> Las imágenes, textos, precios, descripciones y demás contenido son publicados por los anfitriones — <strong>cada anfitrión es el único responsable</strong> de lo que sube y de que tenga derecho a publicarlo.</p>'
    + '<p><strong>3.</strong> Kábita.top <strong>no interviene ni responde</strong> por fraudes, estafas, incumplimientos, daños o perjuicios derivados de los acuerdos entre usuarios — los pagos y tratos ocurren directamente entre las partes, sin intermediación de la plataforma.</p>'
    + '<p><strong>4.</strong> El equipo de Kábita.top solo responde sobre un contenido cuando existe una <strong>denuncia formal</strong> que demuestre que tenía conocimiento de la situación — sin esa denuncia se entiende que el equipo desconocía por completo los hechos.</p>'
    + '<p><strong>5.</strong> Reportes y denuncias se reciben por los canales de contacto del sitio y se atienden a la brevedad.</p>'
    + '</div>'
    + '<button type="button" id="avisoLegalOk" style="margin-top:8px;width:100%;padding:11px;border:0;border-radius:10px;background:#7a5230;color:#fff;font-size:14px;cursor:pointer;">Entendido</button>'
    + '</div>';
  m.addEventListener('click', function (e) { if (e.target === m) m.remove(); });
  document.body.appendChild(m);
  document.getElementById('avisoLegalOk').addEventListener('click', function () { m.remove(); });
};

      const listaPagos = Array.isArray(p.pagos) ? p.pagos : [];
      const tieneSinpe = listaPagos.some((x) => /sinpe/i.test(x)) || !!p.sinpe_numero;
      const tieneCuentas = listaPagos.some((x) => /transferencia|cuenta/i.test(x)) || !!(p.cuenta_crc || p.cuenta_usd);
      const itemsPago = [];
      if (tieneSinpe && p.sinpe_numero) itemsPago.push('<li class="est-pago-item est-pago-clic" data-pago="sinpe" role="button" tabindex="0">SINPE Móvil</li>');
      else if (tieneSinpe) itemsPago.push('<li class="est-pago-item">SINPE Móvil</li>');
      if (listaPagos.some((x) => /efectivo/i.test(x))) itemsPago.push('<li class="est-pago-item">Efectivo</li>');
      if (tieneCuentas && (p.cuenta_crc || p.cuenta_usd)) itemsPago.push('<li class="est-pago-item est-pago-clic" data-pago="cuentas" role="button" tabindex="0">Cuentas bancarias</li>');
      else if (tieneCuentas) itemsPago.push('<li class="est-pago-item">Transferencia bancaria</li>');
      if (listaPagos.some((x) => /tarjeta/i.test(x))) itemsPago.push('<li class="est-pago-item">Tarjeta</li>');
      const sinpe = itemsPago.length
        ? '<section class="est-seccion" data-magic="pagos"><h3><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-3px; margin-right:8px;"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>Formas de pago</h3><ul class="est-amen-grid">' + itemsPago.join('') + '</ul></section>'
        : '';

      // como llegar aqui — los botones salen de las coordenadas exactas, siempre
      let mapas = '';
      if (p.lat && p.lng) {
        const destino = p.lat + ',' + p.lng;
        mapas = '<div class="est-botones-ruta">' +
          '<a class="est-btn-ruta ruta-gmaps" href="https://www.google.com/maps/dir/?api=1&destination=' + destino + '" target="_blank" rel="noopener">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/></svg>' +
            ' Cómo llegar — Google Maps</a>' +
          '<a class="est-btn-ruta ruta-waze" href="https://waze.com/ul?ll=' + p.lat + '%2C' + p.lng + '&navigate=yes" target="_blank" rel="noopener">' +
            '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M8.5 12.5c.8 1.5 2 2.5 3.5 2.5s2.7-1 3.5-2.5M9 9h.01M15 9h.01"/></svg>' +
            ' Cómo llegar — Waze</a>' +
          '</div>';
      } else if (p.maps || p.waze) {
        mapas = '<div class="est-botones-ruta">' +
          (p.maps ? '<a class="est-btn-ruta ruta-gmaps" href="' + esc(p.maps) + '" target="_blank" rel="noopener">Cómo llegar — Google Maps</a>' : '') +
          (p.waze ? '<a class="est-btn-ruta ruta-waze" href="' + esc(p.waze) + '" target="_blank" rel="noopener">Cómo llegar — Waze</a>' : '') +
          '</div>';
      }

      // tarifas lado a lado — adultos a la izquierda, ninos a la derecha; sola queda centrada (orden 2026-12-18)
      const precioHero = p.precio_crc
        ? '<div class="est-hero-tarifas' + (p.precio_nino ? ' doble' : '') + '">' +
          '<div class="est-hero-tarifa"><small class="est-hero-tarifa-etq">' + (p.precio_nino ? 'Adultos' : 'Tarifa normal') + '</small>' +
          '<span class="est-hero-precio">₡' + Number(p.precio_crc).toLocaleString('es-CR') + ' <small>la noche</small></span></div>' +
          (p.precio_nino ? '<div class="est-hero-tarifa"><small class="est-hero-tarifa-etq">Niños</small>' +
          '<span class="est-hero-precio">₡' + Number(p.precio_nino).toLocaleString('es-CR') + ' <small>la noche</small></span></div>' : '') +
          '</div>'
        : '';
      cont.innerHTML =
        '<nav class="est-nav"><a class="est-nav-marca" href="/"><img src="/static/logo_kabita_blanco.png" alt="Kábita" style="height:26px;width:auto;display:inline-block;vertical-align:middle;"> <span class="est-nav-cr"><svg width="13" height="9" viewBox="0 0 15 10" style="display:inline-block;vertical-align:middle;border-radius:1px;box-shadow:0 1px 3px rgba(0,0,0,0.3);margin:0 2px;"><rect width="15" height="10" fill="#002b7f"/><rect y="2" width="15" height="2" fill="#fff"/><rect y="4" width="15" height="3" fill="#ce1126"/><rect y="7" width="15" height="2" fill="#fff"/></svg> Costa Rica <svg width="13" height="9" viewBox="0 0 15 10" style="display:inline-block;vertical-align:middle;border-radius:1px;box-shadow:0 1px 3px rgba(0,0,0,0.3);margin:0 2px;"><rect width="15" height="10" fill="#002b7f"/><rect y="2" width="15" height="2" fill="#fff"/><rect y="4" width="15" height="3" fill="#ce1126"/><rect y="7" width="15" height="2" fill="#fff"/></svg></span></a>' +
        '<div class="est-nav-enlaces">' +
        (p.fotos && p.fotos.length > 1 ? '<a href="#galeriaSec">' + iconoPie('galeria') + 'Galería</a>' : '') +
        '<a href="#serviciosSec">Servicios</a>' +
        '<a href="#testimoniosSec">Testimonios</a>' +
        '<button type="button" class="est-nav-usuario" id="estNavUsuario" aria-label="Ingresar o registrarse" title="Ingresar o registrarse">' +
        '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg></button>' +
        '</div></nav>' +
        '<div class="est-hero est-hero-web">' +
          fotoPrincipal +
          '<div class="est-hero-tinta"></div>' +
          '<div class="est-hero-contenido est-hero-centro">' +
            '<p class="est-hero-eyebrow">' + esc(p.tipo || 'Estancia') + (ubicacion ? ' · ' + esc(ubicacion) : '') + '</p>' +
            '<h1 class="est-titulo">' + esc(p.nombre) + '</h1>' +
            '<div class="est-cabeza est-cabeza-centro">' +
            (p.verificado ? '<button type="button" class="escudito-verificado escudito-detalle" onclick="event.stopPropagation(); window.modalVerificado && window.modalVerificado()">' +
              '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>' +
              '</button>' : '') +
            (precioHero || '') +
            '</div>' +
            '<a class="est-cta-reserva" href="#reservaCalendario">Reservá tu estadía</a>' +
          '</div>' +
        '</div>' +
        '<div class="est-cuerpo">' +
        (p.direccion ? '<p class="est-direccion">' + esc(p.direccion) + '</p>' : '') +
        (p.descripcion ? '<hr class="est-cita-linea"><blockquote class="est-cita">' + esc(p.descripcion) + '</blockquote>' : '') +
        (p.fotos && p.fotos.length > 1 ? '<section class="est-seccion est-galeria-sec" id="galeriaSec"><h3>Galería</h3><div class="est-galeria-grid">' +
          p.fotos.slice(0, 6).map((f, i) => '<img src="' + esc(f) + '" alt="' + esc(p.nombre) + ' — foto ' + (i + 1) + '" class="est-galeria-img' + (i === 0 ? ' est-galeria-grande' : '') + '" loading="lazy">').join('') +
          '</div></section>' : '') +
        (telHtml ? '<section class="est-seccion est-contacto-sec" data-magic="contacto"><h3>Contacto directo</h3>' + telHtml + '</section>' : '') +
        renderRedes(p.redes_sociales) +
        '<section class="est-seccion"><h3>Tarifa</h3>' + precio + tablaTarifas(p) +
        '<p style="font-size:0.85rem; color:var(--text-secondary,#8a7c68); margin:0;">Comisión de plataforma: <strong style="color:var(--accent-secondary,#a07d3a);">₡0 — 0%</strong></p></section>' +
        // formas de pago — abajo de reserva tu estadia y arriba de accesibilidad (orden 2026-12-18)
        '<section class="est-seccion" data-magic="reservar"><h3>Reservá tu estadía</h3><div id="reservaCalendario"></div></section>' +
        sinpe +
        renderHorario(p.horario) +
        avisoEspecial(p.horario) +
        renderHabitaciones(p.habitaciones, p.camas) +
        (p.anfitrion ? '<section class="est-seccion"><h3>Tu anfitrión</h3><p style="margin:0; font-size:0.95rem;"><strong>' + esc(p.anfitrion) + '</strong>' +
          (p.anfitrionDoc ? '<br><span style="font-size:0.83rem; color:var(--text-secondary,#8a7c68);">' + esc(p.anfitrionDoc) + '</span>' : '') +
          (p.respuesta ? '<br><span style="font-size:0.83rem; color:var(--text-secondary,#8a7c68);">' + esc(p.respuesta) + '</span>' : '') + '</p></section>' : '') +
        renderAccesibilidadYAmenidades(p) +
        (ubicacion || (p.lat && p.lng) ? '<section class="est-seccion"><h3>Cómo llegar</h3><p style="font-size:0.9rem; margin:0 0 6px;">' + esc(ubicacion || '') + '</p>' + (p.lat && p.lng ? '<div id="mapaEstancia" style="height:240px; border-radius:12px; margin-top:10px; border:1px solid var(--border-subtle,rgba(0,0,0,0.12));"></div>' : '') + mapas + '</section>' : '') +
        botonesCompartir(p) +
        '<section class="est-seccion" id="seccionCalif"><h3>Calificanos</h3><div class="calif-caja">' +
          '<div class="calif-resumen" id="califResumen">' + (function () {
            const cal = p.calificaciones || {};
            if (!cal.votos) return 'Todavía no hay calificaciones';
            return '<strong>' + Number(cal.promedio || 0).toFixed(1) + '</strong> estrellas · ' + cal.votos + ' votos · ' + (cal.likes || 0) + ' likes';
          })() + '</div>' +
        '</div></section>' +
        '</div>' +
        '<footer class="est-footer">' +
          // footer ordenado — nombre centrado arriba, hr dorado, y luego ubicacion, enlaces y contacto (orden 2026-12-18)
          '<div class="est-footer-cabeza" style="text-align:center;">' +
            '<strong>' + iconoPie('comercio') + esc(p.nombre) + '</strong>' +
            (p.descripcion ? '<span class="est-footer-desc">' + esc(p.descripcion.slice(0, 110)) + (p.descripcion.length > 110 ? '…' : '') + '</span>' : '') +
          '</div>' +
          '<hr class="est-footer-hr" style="border:none; height:1.5px; margin:14px auto 18px; max-width:1100px; width:92%; background:linear-gradient(to right, transparent, rgba(212,175,55,0.55) 30%, rgba(212,175,55,0.55) 70%, transparent);">' +
          '<div class="est-footer-columnas">' +
            '<div class="est-footer-col"><h4>Ubicación</h4>' +
              (ubicacion ? '<span>' + iconoPie('pin') + esc(ubicacion) + '</span>' : '') +
              (p.direccion ? '<span>' + esc(p.direccion) + '</span>' : '') +
            '</div>' +
            '<div class="est-footer-col"><h4>Enlaces</h4>' +
              (p.fotos && p.fotos.length > 1 ? '<a href="#galeriaSec">' + iconoPie('galeria') + 'Galería</a>' : '') +
              '<a href="#serviciosSec">' + iconoPie('servicios') + 'Servicios</a>' +
              '<a href="#testimoniosSec">' + iconoPie('testimonios') + 'Testimonios</a>' +
              '<a href="#reservaCalendario">' + iconoPie('reservar') + 'Reservar estadía</a>' +
              '<a href="#" onclick="event.preventDefault(); window.mostrarAvisoLegal && window.mostrarAvisoLegal();" style="opacity:.85;">' + iconoPie('reservar') + 'Aviso legal</a>' +
            '</div>' +
            '<div class="est-footer-col"><h4>Contacto</h4>' +
              (p.telefono ? '<a href="https://wa.me/506' + String(p.telefono).replace(/\D/g, '') + '" target="_blank" rel="noopener" class="est-footer-tel">' + iconoPie('whatsapp') + 'WhatsApp ' + esc(p.telefono) + '</a>' : '') +
              (function () {
                const lineaHorario = resumenHorarioFooter(p.horario);
                return lineaHorario ? '<span class="est-footer-horario">' + iconoPie('reloj') + esc(lineaHorario) + '</span>' : '';
              })() +
            '</div>' +
          '</div>' +
          '<div class="est-footer-plataforma" id="estFooterTribu" style="cursor:pointer; user-select:none; -webkit-user-select:none;">HECHO CON <span style="color:#e74c3c;">♥</span> AMOR POR LA TRIBU DE LOS LIBRES</div>' +
        '</footer>';
