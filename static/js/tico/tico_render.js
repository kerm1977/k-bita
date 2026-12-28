
/* aviso amarillo de fecha especial — visible desde un dia antes */
function avisoEspecial(esp) {
  if (!esp || !esp.length) return null;
  var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  var manana = new Date(hoy); manana.setDate(manana.getDate() + 1);
  var tiposTxt = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', medio: 'Medio servicio', limitada: 'Afluencia limitada' };
  for (var i = 0; i < esp.length; i++) {
    var f = new Date(esp[i].fecha + 'T00:00:00');
    if (f.getTime() === hoy.getTime() || f.getTime() === manana.getTime()) {
      var cuando = f.getTime() === hoy.getTime() ? 'hoy' : 'mañana';
      return { texto: 'Caso especial ' + cuando + ': ' + (tiposTxt[esp[i].tipo] || esp[i].tipo) + (esp[i].nota ? ' — ' + esp[i].nota : ''), fecha: esp[i].fecha };
    }
  }
  return null;
}
      function renderCards() {
        if (typeof window.refiltrarMapa === 'function') window.refiltrarMapa();
        const grid = document.getElementById('listingsGrid');
        const empty = document.getElementById('emptyState');
        const countEl = document.getElementById('resultsCount');
        const resetBtn = document.getElementById('resetFiltersBtn');

        const list = getFilteredProperties();
        countEl.textContent = `${list.length} ${list.length === 1 ? 'estancia verificada' : 'estancias verificadas'}`;
        resetBtn.classList.toggle('visible', hasActiveFilters());

        if (list.length === 0) {
          grid.innerHTML = '';
          empty.classList.add('visible');
          return;
        }

        empty.classList.remove('visible');

        grid.innerHTML = list.map((p) => {
          const avisoEspCard = avisoEspecial(p.horario && p.horario.especiales);
          const totalStay = p.priceCRC * state.nights * state.rooms;
          const tagsHTML = [];
          if (p.tags.ley7600) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="12" cy="5" r="2"/><path d="M12 7v5h4l3 5M12 12h-1.5a4.5 4.5 0 104.4 5.6"/></svg> Ley 7600</span>');
          if (p.tags.senior) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg> Adulto Mayor</span>');
          if (p.tags.petFriendly) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="7.5" cy="8" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="16.5" cy="8" r="1.6"/><circle cx="18.5" cy="12" r="1.5"/><circle cx="5.5" cy="12" r="1.5"/><path d="M12 12.5c-2.5 0-4.5 2.2-4.5 4.3 0 1.3 1 2.2 2.3 2.2.9 0 1.5-.4 2.2-.4s1.3.4 2.2.4c1.3 0 2.3-.9 2.3-2.2 0-2.1-2-4.3-4.5-4.3z"/></svg> Pet-Friendly</span>');
          if (p.tags.adultsOnly) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8M9 9.5v5m0-2.5h2.5m1.5-2.5v5"/></svg> Solo Adultos</span>');
          if (p.tags.sinpe) tagsHTML.push('<span class="attr-tag sinpe"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"/></svg> SINPE Directo</span>');

          return `
            <article class="property-card" data-id="${p.id}" tabindex="0" role="button" aria-label="Ver detalles de ${p.title}">
              <div>
                <div class="card-visual">
                  ${(window._fotosReales && window._fotosReales[p.id])
                    ? '<img src="' + window._fotosReales[p.id] + '" alt="' + (p.title || '').replace(/"/g, '&quot;') + '" loading="lazy" style="position:absolute; inset:0; width:100%; height:100%; object-fit:cover;">'
                    : getSceneSVG(p.scene || ['monteverde','dota','caribe','arenal','pacifico','cerro'][(parseInt(p.id, 10) || 0) % 6])}
                  <div class="visual-overlay"></div>
                  // BLINDAJE 2026-12-22 — el escudito verificado vive aqui, dentro de card-visual encima de la foto. PROHIBIDO moverlo de esta zona — orden literal del dueno, sellado de por vida.
                  ${p.verificado ? '<button type="button" class="escudito-verificado escudito-tarjeta" data-nombre="' + (p.title || '').replace(/"/g, '&quot;') + '" title="Comercio verificado" onclick="event.stopPropagation(); window.modalVerificado && window.modalVerificado(this.dataset.nombre)"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg></button>' : ''}
                  <div class="badges-top-left">
                    <span class="badge-cat">${p.category}</span>
                    ${p.featured ? '<span class="badge-featured">Destacado</span>' : ''}
                  </div>
                </div>

                <div class="card-body">
                ${p.es_nueva || p.esNueva ? '<div class="badge-nuevo">NUEVO</div>' : ''}
                ${p.tiene_anuncio ? '<div class="badge-novedad"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11l18-8-8 18-2.5-7.5L3 11z"/></svg> ¡Novedad del anfitrión!</div>' : ''}
                  <div class="card-meta-row">
                    <span class="card-location">${p.zone} &bull; ${p.distance}</span>
                    <span class="estrella-card" title="Calificación de la estancia">
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                      <strong>${p.rating || '4.8'}</strong>
                      <span class="likes-card">(${p.reviews || 0})</span>
                    </span>
                  </div>
                  <h2 class="card-title">${p.title}</h2>
                  <div class="card-tags">
                    ${tagsHTML.join('')}
                  </div>
                  ${avisoEspCard ? '<div class="aviso-especial aviso-card">⚠ ' + avisoEspCard.texto + '</div>' : ''}
                </div>
              </div>

              <div class="card-footer">
                <div class="price-block">
                  <div class="price-nightly price-grande">${formatMoney(p.priceCRC)} <span>/ noche</span></div>
                  
                </div>
                <div class="card-pie-col">
                  <span class="details-btn">Ver detalles</span>
                </div>
              </div>
            </article>
          `;
        }).join('');
      }

      // la estancia se abre en pagina completa — ya no es modal
      function openModal(id) {
        window.location.href = '/estancia/' + encodeURIComponent(id);
        return;
      }

      // eslint-disable-next-line no-unused-vars
      function openModalAntiguo(id) {
        const prop = PROPERTIES.find((p) => p.id === id);
        if (!prop) return;
        state.activeProperty = prop;

        document.getElementById('modalVisual').innerHTML = getSceneSVG(prop.scene);
        document.getElementById('modalCategory').textContent = prop.category;
        document.getElementById('modalLocation').textContent = `${prop.zone} • ${prop.distance}`;
        document.getElementById('modalTitle').textContent = prop.title;
        document.getElementById('modalDesc').textContent = prop.description;

        const tagsHTML = [];
        if (prop.tags.ley7600) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="12" cy="5" r="2"/><path d="M12 7v5h4l3 5M12 12h-1.5a4.5 4.5 0 104.4 5.6"/></svg> Acceso Ley 7600</span>');
        if (prop.tags.senior) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"/></svg> Apto Adulto Mayor</span>');
        if (prop.tags.petFriendly) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="7.5" cy="8" r="1.6"/><circle cx="12" cy="6.5" r="1.6"/><circle cx="16.5" cy="8" r="1.6"/><circle cx="18.5" cy="12" r="1.5"/><circle cx="5.5" cy="12" r="1.5"/><path d="M12 12.5c-2.5 0-4.5 2.2-4.5 4.3 0 1.3 1 2.2 2.3 2.2.9 0 1.5-.4 2.2-.4s1.3.4 2.2.4c1.3 0 2.3-.9 2.3-2.2 0-2.1-2-4.3-4.5-4.3z"/></svg> Pet-Friendly</span>');
        if (prop.tags.adultsOnly) tagsHTML.push('<span class="attr-tag"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8M9 9.5v5m0-2.5h2.5m1.5-2.5v5"/></svg> Solo Adultos</span>');
        if (prop.tags.sinpe) tagsHTML.push('<span class="attr-tag sinpe"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3"/></svg> SINPE Móvil Directo</span>');
        document.getElementById('modalTags').innerHTML = tagsHTML.join('');

        const avisoEsp = avisoEspecial(prop.horario && prop.horario.especiales);
        let espEl = document.getElementById('modalEspecial');
        if (!espEl) {
          espEl = document.createElement('div');
          espEl.id = 'modalEspecial';
          document.getElementById('modalTags').insertAdjacentElement('afterend', espEl);
        }
        if (avisoEsp) {
          espEl.className = 'aviso-especial';
          espEl.textContent = '⚠ ' + avisoEsp.texto;
          espEl.style.display = '';
        } else {
          espEl.style.display = 'none';
        }

        const redesCont = document.getElementById('modalRedes');
        if (redesCont) {
          const redes = prop.redes_sociales || {};
          const iconosRed = {
            facebook: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z"/></svg>',
            instagram: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="0.5" fill="currentColor"/></svg>',
            tiktok: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 12a4 4 0 104 4V4c.6 2.5 2.4 4.5 5 5"/></svg>',
            x: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 4l16 16M20 4L4 20"/></svg>',
            telegram: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg>',
            signal: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/></svg>',
            whatsapp: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z"/></svg>',
          };
          const claves = Object.keys(redes);
          if (claves.length) {
            redesCont.innerHTML = claves.map((r) =>
              '<a class="btn-red-social" href="' + redes[r] + '" target="_blank" rel="noopener" title="' + r + '">' + (iconosRed[r] || '') + '</a>'
            ).join('');
            redesCont.style.display = 'flex';
          } else {
            redesCont.style.display = 'none';
          }
        }

        const telEl = document.getElementById('modalTelefono');
        if (telEl) {
          const tel = prop.telefono || prop.phone || '';
          if (tel) {
            const limpio = tel.replace(/[^0-9+]/g, '');
            telEl.href = 'tel:+506' + limpio.replace(/^\+506/, '');
            document.getElementById('modalTelefonoNum').textContent = tel + ' — tocá para llamar';
            telEl.style.display = 'flex';
          } else {
            telEl.style.display = 'none';
          }
        }

        document.getElementById('modalHostAvatar').textContent = prop.hostInitials;
        document.getElementById('modalHostName').textContent = prop.host;
        document.getElementById('modalHostBadge').textContent = prop.hostDoc;
        document.getElementById('modalHostResponse').textContent = prop.responseTime;

        const totalStay = prop.priceCRC * state.nights * state.rooms;
        document.getElementById('breakdownRateLabel').textContent =
          `${formatMoney(prop.priceCRC)} × ${state.nights} ${state.nights === 1 ? 'noche' : 'noches'} × ${state.rooms} ${state.rooms === 1 ? 'hab.' : 'habs.'}`;
        document.getElementById('breakdownRateVal').textContent = formatMoney(totalStay);
        document.getElementById('breakdownTotalLabel').textContent =
          `Total directo al anfitrión (${state.nights} noches)`;
        document.getElementById('breakdownTotalVal').textContent = formatMoney(totalStay);

        const feedback = document.getElementById('modalFeedback');
        feedback.classList.remove('visible');
        feedback.textContent = '';

        document.getElementById('detailModal').classList.add('open');
      }

      function closeModal() {
        document.getElementById('detailModal').classList.remove('open');
      }

      function resetAllFilters() {
        state.category = 'all';
        state.zone = 'all';
        state.provincia = 'all';
        state.canton = 'all';
        Object.keys(state.filters).forEach((k) => (state.filters[k] = false));

        document.getElementById('destinationSelect').value = 'all';
        document.querySelectorAll('.cat-tab').forEach((tab) => {
          tab.classList.toggle('active', tab.dataset.category === 'all');
        });
        document.querySelectorAll('.filter-pill').forEach((pill) => {
          pill.classList.remove('active');
        });
        renderCards();
      }

      // Event Bindings
      document.getElementById('themeToggle').addEventListener('click', () => {
        applyTheme(state.theme === 'light' ? 'dark' : 'light');
      });

      document.getElementById('btnCRC').addEventListener('click', () => {
        state.currency = 'CRC';
        document.getElementById('btnCRC').classList.add('active');
        document.getElementById('btnUSD').classList.remove('active');
        renderCards();
      });

      document.getElementById('btnUSD').addEventListener('click', () => {
        state.currency = 'USD';
        document.getElementById('btnUSD').classList.add('active');
        document.getElementById('btnCRC').classList.remove('active');
        renderCards();
      });

      document.querySelectorAll('.cat-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
          state.category = tab.dataset.category;
          document.querySelectorAll('.cat-tab').forEach((t) => t.classList.remove('active'));
          tab.classList.add('active');
          renderCards();
          // al filtrar por tipo la pagina baja de una vez al mapa (orden 2026-12-18)
          setTimeout(() => {
            const mapa = document.getElementById('mapaBusqueda');
            if (mapa) { try { mapa.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (eS) { mapa.scrollIntoView(); } }
          }, 120);
        });
      });

      const elEntrada = document.getElementById('checkinDate');
      const elSalida = document.getElementById('checkoutDate');
      if (elEntrada) elEntrada.addEventListener('change', updateDuration);
      if (elSalida) elSalida.addEventListener('change', updateDuration);

      // Guest Popover


// fotos reales en las tarjetas del home — se cargan de la api y se repinta una sola vez (orden 2026-12-14)
(function fotosRealesEnTarjetas() {
  if (window._fotosRealesCargando) return;
  window._fotosRealesCargando = true;
  fetch('/api/propiedades/lista').then((r) => r.json()).then((d) => {
    if (!d || !d.ok || !d.propiedades) return;
    window._fotosReales = window._fotosReales || {};
    let nuevas = 0;
    // fusion total con el registro real — la tarjeta muestra solo lo que el anfitrion
    // registro: tipo, precio, etiquetas, ubicacion y descripcion. nada inventado (orden 2026-12-14)
    if (typeof PROPERTIES !== 'undefined') {
      d.propiedades.forEach((r) => {
        const filtros = r.filtros || [];
        const reales = {
          title: r.nombre || '',
          category: r.tipo || '',
          priceCRC: parseInt(r.precio_crc, 10) || 0,
          zone: [r.canton, r.provincia].filter(Boolean).join(', ') || '',
          distance: r.direccion || '',
          description: r.descripcion || '',
          verificado: !!r.verificado,
          tags: {
            ley7600: filtros.indexOf('ley7600') !== -1,
            senior: filtros.indexOf('senior') !== -1,
            petFriendly: filtros.indexOf('petFriendly') !== -1,
            adultsOnly: filtros.indexOf('adultsOnly') !== -1,
            sinpe: !!(r.sinpe_numero || '').trim(),
          },
        };
        const muestra = PROPERTIES.find((x) => String(x.id) === String(r.id));
        if (muestra) {
          Object.keys(reales).forEach((k) => {
            if (k === 'tags') muestra.tags = Object.assign({}, muestra.tags, reales.tags);
            else if (reales[k] !== '' && reales[k] !== 0) muestra[k] = reales[k];
          });
        } else {
          if (!PROPERTIES.some((x) => String(x.id) === String(r.id))) PROPERTIES.push(Object.assign({ id: r.id, rating: '5.0', reviews: 0, scene: '', featured: false }, reales));
        }
      });
      nuevas = nuevas || 1;
    }
    d.propiedades.forEach((p) => {
      const fotos = p.fotos || [];
      if (fotos.length && !window._fotosReales[p.id]) {
        window._fotosReales[p.id] = fotos[0];
        nuevas++;
      }
    });
    if (nuevas && typeof renderCards === 'function') renderCards();
  }).catch(() => { /* sin red — quedan las escenas svg de respaldo */ });
})();
