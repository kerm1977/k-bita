      const guestPopover = document.getElementById('guestPopover');
      const guestTrigger = document.getElementById('guestTrigger');
      // el home ya no pide huespedes — eso vive dentro de cada comercio.
      // si no hay selector, este bloque completo se salta sin romper el resto
      if (guestPopover && guestTrigger) {
        guestTrigger.addEventListener('click', (e) => {
          e.stopPropagation();
          const isOpen = guestPopover.classList.toggle('open');
          guestTrigger.setAttribute('aria-expanded', String(isOpen));
        });

        document.getElementById('popoverDoneBtn').addEventListener('click', () => {
          guestPopover.classList.remove('open');
          guestTrigger.setAttribute('aria-expanded', 'false');
        });

        document.querySelectorAll('.step-btn').forEach((btn) => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const key = btn.dataset.step;
            const delta = parseInt(btn.dataset.delta, 10);
            const min = key === 'children' ? 0 : 1;
            state[key] = Math.min(12, Math.max(min, state[key] + delta));
            updateGuestSummary();
          });
        });

        document.addEventListener('click', (e) => {
          const cajaHuespedes = document.getElementById('guestFieldBox');
          if (cajaHuespedes && !cajaHuespedes.contains(e.target)) {
            guestPopover.classList.remove('open');
            guestTrigger.setAttribute('aria-expanded', 'false');
          }
        });
      }

      // buscador en vivo — cada tecla filtra al instante, sin boton de por medio
      const buscadorVivo = document.getElementById('liveSearch');
      if (buscadorVivo) {
        let esperaBusqueda = null;
        buscadorVivo.addEventListener('input', () => {
          clearTimeout(esperaBusqueda);
          esperaBusqueda = setTimeout(() => {
            state.textoLibre = buscadorVivo.value.trim();
            renderCards();
          }, 120);
        });

        // solo en movil — al subir la pagina el buscador se adhiere a 10px del borde
        // superior y ahi se queda: escribis viendo el mapa y las tarjetas filtrarse.
        // un centinela fantasma guarda su lugar natural: aunque el teclado dispare
        // resize o el campo salga del flujo, el regreso siempre sabe a donde volver
        const centinela = document.createElement('div');
        centinela.setAttribute('aria-hidden', 'true');
        // arranca oculto: en vista PC la grilla es de dos columnas y un item extra
        // empujaria el buscador a la fila de abajo — solo existe en pantalla <= 640px
        centinela.style.cssText = 'display:none; height:0; overflow:hidden; pointer-events:none;';
        buscadorVivo.parentElement.insertBefore(centinela, buscadorVivo);
        function revisarPegado() {
          if (window.innerWidth > 640) {
            centinela.style.display = 'none';
            buscadorVivo.classList.remove('buscador-fijo');
            return;
          }
          centinela.style.display = 'block';
          const alturaOriginal = centinela.getBoundingClientRect().top + window.scrollY;
          if (window.scrollY + 10 >= alturaOriginal) {
            // el centinela hereda la altura del campo — la grilla no colapsa y el regreso es exacto
            if (!buscadorVivo.classList.contains('buscador-fijo')) {
              centinela.style.height = buscadorVivo.offsetHeight + 'px';
            }
            buscadorVivo.classList.add('buscador-fijo');
          } else {
            buscadorVivo.classList.remove('buscador-fijo');
            centinela.style.height = '0';
          }
        }
        window.addEventListener('scroll', revisarPegado, { passive: true });
        window.addEventListener('resize', revisarPegado);

        // el teclado y la barra del navegador — al escribir, la ventana visual se mueve
        // y la barra de direcciones le caeria encima al campo. el buscador la esquiva
        // reubicandose siempre 10px por debajo del borde visible real
        if (window.visualViewport) {
          const ajustarVentana = () => {
            if (!buscadorVivo.classList.contains('buscador-fijo')) return;
            buscadorVivo.style.top = (window.visualViewport.offsetTop + 10) + 'px';
          };
          window.visualViewport.addEventListener('resize', ajustarVentana);
          window.visualViewport.addEventListener('scroll', ajustarVentana);
          buscadorVivo.addEventListener('focus', ajustarVentana);
          buscadorVivo.addEventListener('blur', () => {
            buscadorVivo.style.top = '';
          });
        }
      }
      const botonBuscar = document.getElementById('searchBtn');
      if (botonBuscar) botonBuscar.addEventListener('click', () => {
        renderCards();
        document.getElementById('listingsAnchor').scrollIntoView({ behavior: 'smooth' });
      });

      document.querySelectorAll('.filter-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          const key = pill.dataset.filter;
          state.filters[key] = !state.filters[key];
          pill.classList.toggle('active', state.filters[key]);
          renderCards();
        });
      });

      document.getElementById('resetFiltersBtn').addEventListener('click', resetAllFilters);
      document.getElementById('emptyResetBtn').addEventListener('click', resetAllFilters);

      // Card Click Delegation
      document.getElementById('listingsGrid').addEventListener('click', (e) => {
        const card = e.target.closest('.property-card');
        if (card) {
          openModal(parseInt(card.dataset.id, 10));
        }
      });

      document.getElementById('listingsGrid').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          const card = e.target.closest('.property-card');
          if (card) {
            e.preventDefault();
            openModal(parseInt(card.dataset.id, 10));
          }
        }
      });

      // Modal Events
      document.getElementById('closeModalBtn').addEventListener('click', closeModal);
      document.getElementById('detailModal').addEventListener('click', (e) => {
        if (e.target.id === 'detailModal') closeModal();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
      });

      document.getElementById('modalWhatsappBtn').addEventListener('click', () => {
        if (!state.activeProperty) return;
        const feedback = document.getElementById('modalFeedback');
        feedback.textContent = `Canal directo preparado con ${state.activeProperty.host}. Puede coordinar disponibilidad y pago SINPE Móvil sin intermediarios.`;
        feedback.classList.add('visible');
      });

      document.getElementById('modalReserveBtn').addEventListener('click', () => {
        if (!state.activeProperty) return;
        const totalStay = state.activeProperty.priceCRC * state.nights * state.rooms;
        const feedback = document.getElementById('modalFeedback');
        feedback.textContent = `Pre-reserva local registrada para ${state.activeProperty.title} (${state.nights} noches • Total directo: ${formatMoney(totalStay)} • ₡0 comisión).`;
        feedback.classList.add('visible');
      });

      // Boot
      applyTheme(state.theme);
      initDates();
      updateGuestSummary();
