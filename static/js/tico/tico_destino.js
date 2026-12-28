// selector de destino tematico — modal de provincias con dos niveles: provincia y luego canton
const ICONOS_PROVINCIA = {
  'San José': '<path d="M3 21h18M5 21V8l7-5 7 5v13M9 21v-6h6v6"/>',
  'Alajuela': '<path d="M8 3l4 8 5-5 5 15H2L8 3z"/>',
  'Cartago': '<path d="M12 2L2 9l10 7 10-7-10-7zM2 15l10 7 10-7"/>',
  'Heredia': '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  'Guanacaste': '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4"/>',
  'Puntarenas': '<path d="M2 18c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 14l7-11 7 11M12 3v11"/>',
  'Limón': '<path d="M12 2v20M2 12h20M7 7c0 3 2 5 5 5s5-2 5-5M7 17c0-3 2-5 5-5s5 2 5 5"/>',
};

const DESCRIPCION_PROVINCIA = {
  'San José': 'capital y valle central',
  'Alajuela': 'volcanes y cafetales',
  'Cartago': 'montañas y valle de orosi',
  'Heredia': 'bosque nuboso y café',
  'Guanacaste': 'playas doradas y sabana',
  'Puntarenas': 'costa pacífica y golfo',
  'Limón': 'caribe sur y selva',
};

function abrirModalProvincias() {
  const modal = document.getElementById('provinciaModal');
  const lista = document.getElementById('provinciaLista');
  if (!modal || !lista) return;

  let html = '<button class="provincia-card provincia-toda" data-provincia="all" type="button">' +
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/></svg>' +
    '<span class="provincia-nombre">Todo Costa Rica</span><span class="provincia-desc">las siete provincias</span></button>';

  Object.keys(ICONOS_PROVINCIA).forEach((prov) => {
    const activa = (typeof state !== 'undefined' && state.provincia === prov) ? ' provincia-activa' : '';
    html += '<button class="provincia-card' + activa + '" data-provincia="' + prov + '" type="button">' +
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICONOS_PROVINCIA[prov] + '</svg>' +
      '<span class="provincia-nombre">' + prov + '</span><span class="provincia-desc">' + DESCRIPCION_PROVINCIA[prov] + '</span></button>';
  });

  lista.innerHTML = html;
  lista.querySelectorAll('.provincia-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      const provincia = btn.dataset.provincia;
      if (provincia === 'all') {
        modal.classList.remove('open');
        elegirCanton('all', 'all');
        return;
      }
      modal.classList.remove('open');
      abrirModalCantones(provincia);
    });
  });
  modal.classList.add('open');
}

function abrirModalCantones(provincia) {
  const modal = document.getElementById('cantonModal');
  const lista = document.getElementById('cantonLista');
  const titulo = document.getElementById('cantonProvinciaTitulo');
  if (!modal || !lista) return;
  titulo.textContent = provincia;
  const cantones = PROVINCIAS_CR[provincia] || [];
  let html = '<button class="canton-opcion canton-toda" data-canton="all">Toda la provincia de ' + provincia + '</button>';
  cantones.forEach((c) => {
    html += '<button class="canton-opcion" data-canton="' + c + '">' + c + '</button>';
  });
  lista.innerHTML = html;
  lista.querySelectorAll('.canton-opcion').forEach((btn) => {
    btn.addEventListener('click', () => {
      elegirCanton(provincia, btn.dataset.canton);
    });
  });
  modal.classList.add('open');
}

function elegirCanton(provincia, canton) {
  state.provincia = provincia;
  state.canton = canton;
  state.zone = 'all';
  const modal = document.getElementById('cantonModal');
  if (modal) modal.classList.remove('open');
  const texto = document.getElementById('destinoTexto');
  if (texto) {
    if (provincia === 'all') texto.textContent = 'Todo Costa Rica';
    else if (canton === 'all') texto.textContent = provincia;
    else texto.textContent = canton + ', ' + provincia;
  }
  renderCards();
  volarAZona();
  bajarAlMapa();
  const contador = document.getElementById('resultsCount');
  if (contador && canton !== 'all' && provincia !== 'all') {
    contador.textContent = contador.textContent + ' en ' + canton;
  }
}

// al filtrar, la pagina baja de una vez al mapa — no te quedas en el buscador (orden 2026-12-18)
function bajarAlMapa() {
  const mapa = document.getElementById('mapaBusqueda');
  if (!mapa) return;
  setTimeout(() => {
    try { mapa.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { mapa.scrollIntoView(); }
  }, 120);
}

// vuelo del mapa hacia la zona seleccionada
function volarAZona() {
  if (typeof mapaBusqueda === 'undefined' || !mapaBusqueda) return;
  const coords = (typeof COORDS_PROVINCIA !== 'undefined') ? COORDS_PROVINCIA[state.provincia] : null;
  if (coords) {
    mapaBusqueda.flyTo({ center: [coords[1], coords[0]], zoom: state.canton && state.canton !== 'all' ? 10.5 : 8.7, speed: 1.4 });
  }
}

function initDestino() {
  const boton = document.getElementById('destinationSelect');
  if (!boton) return;
  boton.addEventListener('click', abrirModalProvincias);

  const cerrarP = document.getElementById('closeProvinciaBtn');
  if (cerrarP) cerrarP.addEventListener('click', () => document.getElementById('provinciaModal').classList.remove('open'));
  const modalP = document.getElementById('provinciaModal');
  if (modalP) modalP.addEventListener('click', (e) => { if (e.target === modalP) modalP.classList.remove('open'); });

  const cerrar = document.getElementById('closeCantonBtn');
  if (cerrar) {
    cerrar.addEventListener('click', () => {
      document.getElementById('cantonModal').classList.remove('open');
    });
  }
  const modal = document.getElementById('cantonModal');
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initDestino);
else initDestino();
