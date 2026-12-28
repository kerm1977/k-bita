// tope economico configurable — lo fija el superusuario desde su panel
fetch('/api/configuracion').then((r) => r.json()).then((d) => {
  if (d && d.ok && d.economico_tope) {
    window.economicoTope = d.economico_tope;
    document.querySelectorAll('[data-filtro="budget"] , .filter-pills button').forEach(() => {});
    const pill = document.querySelector('.filter-pills [data-filter="budget"], .filter-pills button');
    document.querySelectorAll('.filter-pills button').forEach((b) => {
      if (b.textContent.includes('Económico')) {
        b.innerHTML = b.innerHTML.replace(/₡[0-9.,]+/, '₡' + d.economico_tope.toLocaleString('es-CR'));
      }
    });
  }
}).catch(() => {});
      function formatMoney(amountCRC) {
        if (state.currency === 'CRC') {
          return '₡' + Math.round(amountCRC).toLocaleString('es-CR');
        }
        const usd = Math.round(amountCRC / EXCHANGE_RATE);
        return '$' + usd.toLocaleString('en-US') + ' USD';
      }

      // Apply Theme
      function applyTheme(theme) {
        state.theme = theme;
        localStorage.setItem('ticostay-theme', theme);
        const html = document.documentElement;
        const label = document.getElementById('themeLabel');
        const icon = document.getElementById('themeIcon');

        if (theme === 'dark') {
          html.classList.add('dark');
          label.textContent = 'Modo Claro (Café)';
          icon.innerHTML = '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>';
        } else {
          html.classList.remove('dark');
          label.textContent = 'Modo Oscuro';
          icon.innerHTML = '<path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"/>';
        }
      }

      // fechas ancladas al dia actual en costa rica — la entrada es hoy y a lo sumo manana
      function hoyCostaRica() {
        const ahora = new Date();
        // costa rica vive en utc-6 todo el ano, sin horario de verano
        const cr = new Date(ahora.getTime() + (ahora.getTimezoneOffset() - 360) * 60000);
        return cr;
      }

      function initDates() {
        const checkinEl = document.getElementById('checkinDate');
        const checkoutEl = document.getElementById('checkoutDate');
        if (!checkinEl || !checkoutEl) return; // el home ya no pide fechas — eso vive en cada comercio
        const hoy = hoyCostaRica();
        const manana = new Date(hoy);
        manana.setDate(hoy.getDate() + 1);
        const salida = new Date(hoy);
        salida.setDate(hoy.getDate() + 4);

        const toISO = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        checkinEl.value = toISO(hoy);
        checkinEl.min = toISO(hoy);
        checkinEl.max = toISO(manana);
        checkoutEl.value = toISO(salida);
        checkoutEl.min = toISO(manana);
        updateDuration();
      }

      function updateDuration() {
        const checkinEl = document.getElementById('checkinDate');
        const checkoutEl = document.getElementById('checkoutDate');
        const badge = document.getElementById('durationBadge');
        if (!checkinEl || !checkoutEl || !badge) return;

        const d1 = new Date(checkinEl.value + 'T00:00:00');
        let d2 = new Date(checkoutEl.value + 'T00:00:00');

        if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return;

        if (d2 <= d1) {
          d2 = new Date(d1);
          d2.setDate(d1.getDate() + 1);
          checkoutEl.value = d2.toISOString().split('T')[0];
        }
        checkoutEl.min = checkinEl.value;

        const diffDays = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
        state.nights = diffDays;
        state.days = diffDays + 1;
        badge.textContent = `${state.nights} ${state.nights === 1 ? 'Noche' : 'Noches'} • ${state.days} Días`;
        renderCards();
      }

      function updateGuestSummary() {
        if (!document.getElementById('adultsVal')) return;
        document.getElementById('adultsVal').textContent = state.adults;
        document.getElementById('childrenVal').textContent = state.children;
        document.getElementById('roomsVal').textContent = state.rooms;

        const totalGuests = state.adults + state.children;
        const guestLabel = `${totalGuests} ${totalGuests === 1 ? 'Huésped' : 'Huéspedes'}`;
        const roomLabel = `${state.rooms} ${state.rooms === 1 ? 'Hab.' : 'Habs.'}`;
        document.getElementById('guestSummary').textContent = `${guestLabel} • ${roomLabel}`;
        renderCards();
      }

      // Filter & Render Cards
      // sin tildes ni mayusculas — asi "montev" encuentra monteverde y "simpe" perdonado tambien
      function norm(t) {
        return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      }

      // palabras clave que cada etiqueta aporta al campo de busqueda —
      // pet friendly, ley 7600, adultos mayores, sinpe y compania se encuentran por nombre
      function palabrasEtiquetas(p) {
        // las de muestra traen tags{} — las registradas traen filtros[]; las dos hablan igual
        const t = p.tags || {};
        const f = p.filtros || [];
        const tiene = (x) => t[x] || f.includes(x);
        let extra = '';
        if (tiene('ley7600')) extra += ' ley 7600 accesibilidad accesible silla de ruedas discapacidad';
        if (tiene('senior')) extra += ' adultos mayores adulto mayor senior tercera edad';
        if (tiene('petFriendly')) extra += ' pet friendly mascotas mascota perros gatos';
        if (tiene('adultsOnly')) extra += ' solo adultos adults only';
        if (tiene('sinpe')) extra += ' sinpe sinpe movil';
        return extra;
      }

      function coincideTexto(p, consulta) {
        const campo = norm(
          (p.title || '') + ' ' + (p.nombre || '') + ' ' + (p.zone || '') + ' ' +
          (p.category || '') + ' ' + (p.tipo || '') + ' ' +
          (p.description || '') + ' ' + (p.descripcion || '') + ' ' +
          (p.provincia || '') + ' ' + (p.canton || '') + ' ' +
          (p.priceCRC || '') + ' ' + (p.precio_crc || '') + ' ' +
          (Array.isArray(p.pagos) ? p.pagos.join(' ') : (p.pagos || '')) + ' ' +
          (Array.isArray(p.monedas) ? p.monedas.join(' ') : (p.monedas || '')) + ' ' +
          palabrasEtiquetas(p)
        );
        // cada palabra de la consulta tiene que aparecer — "pet dota" encuentra pet friendly en dota
        return consulta.split(/\s+/).every((palabra) => !palabra || campo.includes(palabra));
      }

      function getFilteredProperties() {
        return PROPERTIES.filter((p) => {
          if (state.textoLibre && !coincideTexto(p, norm(state.textoLibre))) return false;
          if (state.category !== 'all' && p.category !== state.category) return false;
          if (state.zone !== 'all' && p.zone !== state.zone) return false;
          if (state.provincia && state.provincia !== 'all') {
            const ubicacion = ZONA_A_CANTON[p.zone];
            if (!ubicacion || ubicacion.provincia !== state.provincia) return false;
            if (state.canton && state.canton !== 'all' && ubicacion.canton !== state.canton) return false;
          }
          if (state.filters.ley7600 && !p.tags.ley7600) return false;
          if (state.filters.senior && !p.tags.senior) return false;
          if (state.filters.petFriendly && !p.tags.petFriendly) return false;
          if (state.filters.adultsOnly && !p.tags.adultsOnly) return false;
          if (state.filters.sinpe && !p.tags.sinpe) return false;
          if (state.filters.budget && p.priceCRC > (window.economicoTope || 15000)) return false;
          if (state.precioMin > 5000 && p.priceCRC < state.precioMin) return false;
          if (state.precioMax < 100000 && p.priceCRC > state.precioMax) return false;
          return true;
        });
      }

      function hasActiveFilters() {
        return (
          state.category !== 'all' ||
          state.zone !== 'all' ||
          Object.values(state.filters).some(Boolean)
        );
      }


// pwa — registrar service worker para offline real
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/static/pwa/sw.js').catch(() => {});
  });
}
