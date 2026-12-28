// filtro de rango de precios — doble deslizador sincronizado con mapa y tarjetas
function initRangoPrecios() {
  const cont = document.getElementById('rangoPrecios');
  if (!cont) return;
  cont.innerHTML =
    '<div class="rango-header"><span class="rango-titulo">Rango de precio por noche</span>' +
    '<span class="rango-valores"><b id="rangoMinTxt">₡5.000</b> — <b id="rangoMaxTxt">₡100.000+</b></span></div>' +
    '<div class="rango-slider-doble">' +
    '<div class="rango-pista"></div><div class="rango-relleno" id="rangoRelleno"></div>' +
    '<input type="range" id="rangoMin" min="5000" max="100000" step="2500" value="5000">' +
    '<input type="range" id="rangoMax" min="0" max="100000" step="2500" value="100000">' +
    '</div>' +
    '<div id="conteoEncontrados" class="conteo-encontrados"></div>';

  const minEl = document.getElementById('rangoMin');
  const maxEl = document.getElementById('rangoMax');
  const relleno = document.getElementById('rangoRelleno');
  const fmt = (n) => '₡' + Number(n).toLocaleString('es-CR');

  function aplicar(ev) {
    let vMin = parseInt(minEl.value, 10);
    let vMax = parseInt(maxEl.value, 10);
    if (vMin > vMax - 5000) {
      if (ev && ev.target === minEl) {
        vMin = vMax - 5000;
        minEl.value = vMin;
      } else {
        vMax = vMin + 5000;
        maxEl.value = vMax;
      }
    }
    state.precioMin = vMin;
    state.precioMax = vMax;
    document.getElementById('rangoMinTxt').textContent = fmt(vMin);
    document.getElementById('rangoMaxTxt').textContent = vMax >= 100000 ? '₡100.000+' : fmt(vMax);
    relleno.style.left = ((vMin - 5000) / 95000 * 100) + '%';
    relleno.style.right = (100 - (vMax - 5000) / 95000 * 100) + '%';
    if (typeof renderCards === 'function') renderCards();
  }

  minEl.addEventListener('input', aplicar);
  maxEl.addEventListener('input', aplicar);
  aplicar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => setTimeout(initRangoPrecios, 300));
} else {
  setTimeout(initRangoPrecios, 300);
}

// BLINDAJE TARJETA FULLSCREEN 2026-12-21 — esta tarjeta unica del fullscreen del mapa
// (pildoras de filtros con el rango de precio dentro, arrinconada sin tapar el mapa)
// es ORDEN PERMANENTE del dueno: prohibido moverla, quitarla o redisenarla salvo
// orden explicita del dueno.
// tarjeta unica y pequena en pantalla completa del mapa: las pildoras de filtros
// que ya existen y dentro de la misma tarjeta el rango de precio por noche —
// arrinconada abajo a la izquierda para no tapar el mapa. en la vista normal
// cada cosa queda exactamente donde esta. al salir todo vuelve a su lugar (orden literal 2026-12-21)
(function () {
  const barra = document.getElementById('rangoPrecios');
  const seccion = document.querySelector('.filter-section');
  const mapaCont = document.getElementById('mapaBusqueda');
  if (!barra || !mapaCont) return;
  const casaBarra = barra.parentElement;
  const siguienteBarra = barra.nextElementSibling;
  const casaSeccion = seccion ? seccion.parentElement : null;
  const siguienteSeccion = seccion ? seccion.nextElementSibling : null;
  let abiertoPorFullscreen = false;
  document.addEventListener('fullscreenchange', () => {
    const lienzo = document.fullscreenElement;
    const bloque = document.getElementById('bloquePildorasFiltros');
    const btnToggle = document.getElementById('btnToggleFiltros');
    if (lienzo && (lienzo === mapaCont || lienzo.contains(mapaCont))) {
      const destino = lienzo.contains(mapaCont) ? mapaCont : lienzo;
      // primero entra la tarjeta de filtros al lienzo, y dentro de ella el rango —
      // una sola tarjeta pequena con todo adentro
      if (seccion) {
        if (seccion.parentElement !== destino) destino.appendChild(seccion);
        seccion.classList.add('filtros-en-fullscreen');
        if (bloque && bloque.hidden) {
          bloque.hidden = false;
          if (btnToggle) {
            btnToggle.setAttribute('aria-expanded', 'true');
            btnToggle.classList.add('abierto');
          }
          abiertoPorFullscreen = true;
        }
        if (barra.parentElement !== seccion.querySelector('.filter-bar')) {
          const filterBar = seccion.querySelector('.filter-bar');
          if (filterBar) filterBar.appendChild(barra);
        }
      } else {
        if (barra.parentElement !== destino) destino.appendChild(barra);
      }
      barra.classList.add('rango-en-fullscreen');
    } else {
      barra.classList.remove('rango-en-fullscreen');
      if (siguienteBarra && siguienteBarra.parentElement === casaBarra) {
        casaBarra.insertBefore(barra, siguienteBarra);
      } else {
        casaBarra.appendChild(barra);
      }
      if (seccion) {
        seccion.classList.remove('filtros-en-fullscreen');
        if (siguienteSeccion && siguienteSeccion.parentElement === casaSeccion) {
          casaSeccion.insertBefore(seccion, siguienteSeccion);
        } else if (casaSeccion) {
          casaSeccion.appendChild(seccion);
        }
        if (abiertoPorFullscreen && bloque) {
          bloque.hidden = true;
          if (btnToggle) {
            btnToggle.setAttribute('aria-expanded', 'false');
            btnToggle.classList.remove('abierto');
          }
          abiertoPorFullscreen = false;
        }
      }
    }
  });
})();
