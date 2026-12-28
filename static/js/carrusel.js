// carrusel infinito de estancias — dos filas en direcciones contrarias
// la norma de la segunda fila es a partir de 50 estancias, pero se aplica ya
// mientras se construye el sistema (orden 2026-12-18)
(function () {
  const VELOCIDAD = 0.55; // pixeles por frame — paso suave continuo
  const estados = new Map();

  function estadoDe(grid) {
    if (!estados.has(grid)) {
      estados.set(grid, { pausado: false, direccion: 1 });
    }
    return estados.get(grid);
  }

  function duplicarParaBucle(grid) {
    if (grid.querySelector('.clon-carrusel')) return;
    const originales = Array.from(grid.children);
    // sin inventario no hay carrusel — menos de 4 tarjetas o si no desborda
    // el ancho visible, clonar solo fabrica duplicados a la vista (nunca)
    if (originales.length < 4) return;
    if (grid.scrollWidth <= grid.clientWidth + 40) return;
    originales.forEach((card) => {
      const clon = card.cloneNode(true);
      clon.classList.add('clon-carrusel');
      clon.setAttribute('aria-hidden', 'true');
      grid.appendChild(clon);
    });
  }

  function cablearInteraccion(grid) {
    if (grid.dataset.interaccionLista) return;
    grid.dataset.interaccionLista = '1';
    const est = estadoDe(grid);

    grid.addEventListener('mouseenter', () => { est.pausado = true; });
    grid.addEventListener('mouseleave', () => { est.pausado = false; });
    grid.addEventListener('touchstart', () => { est.pausado = true; }, { passive: true });
    grid.addEventListener('touchend', () => {
      setTimeout(() => { est.pausado = false; }, 2500);
    });

    // un clic solo abre si NO hubo arrastre — arrastrar jamas abre la tarjeta
    let seArrastro = false;
    grid.addEventListener('click', (e) => {
      if (seArrastro) {
        e.stopPropagation();
        e.preventDefault();
        seArrastro = false;
      }
    }, true);

    // arrastre manual con mouse
    let arrastrando = false;
    let inicioX = 0;
    let scrollInicial = 0;
    grid.addEventListener('mousedown', (e) => {
      arrastrando = true;
      grid.classList.add('arrastrando');
      inicioX = e.pageX;
      scrollInicial = grid.scrollLeft;
      est.pausado = true;
    });
    window.addEventListener('mousemove', (e) => {
      if (!arrastrando) return;
      const distancia = e.pageX - inicioX;
      if (Math.abs(distancia) > 7) seArrastro = true;
      if (seArrastro) e.preventDefault();
      grid.scrollLeft = scrollInicial - distancia;
    });
    window.addEventListener('mouseup', () => {
      if (!arrastrando) return;
      arrastrando = false;
      grid.classList.remove('arrastrando');
      setTimeout(() => { est.pausado = false; }, 1800);
    });

    // arrastre tactil — mas de 10px horizontal no es un toque
    let toqueX = 0;
    let toqueY = 0;
    grid.addEventListener('touchstart', (e) => {
      toqueX = e.touches[0].clientX;
      toqueY = e.touches[0].clientY;
    }, { passive: true });
    grid.addEventListener('touchmove', (e) => {
      const dx = Math.abs(e.touches[0].clientX - toqueX);
      const dy = Math.abs(e.touches[0].clientY - toqueY);
      if (dx > 10 && dx > dy) seArrastro = true;
    }, { passive: true });
  }

  // segunda fila con la mitad de las estancias — direccion contraria (orden 2026-12-18)
  function dividirEnDosFilas(grid) {
    // una sola fila — la segunda saturaba demasiado el home (orden 2026-12-18)
    return null;
    const originales = Array.from(grid.children).filter((c) => !c.classList.contains('clon-carrusel'));
    const vieja = document.getElementById('listingsGrid2');
    if (vieja) vieja.remove();
    if (originales.length < 2) return null;
    const fila2 = grid.cloneNode(false);
    fila2.id = 'listingsGrid2';
    fila2.classList.add('listings-grid-inversa');
    delete fila2.dataset.carruselListo;
    delete fila2.dataset.interaccionLista;
    grid.parentElement.insertBefore(fila2, grid.nextSibling);
    const mitadN = Math.ceil(originales.length / 2);
    originales.slice(mitadN).forEach((c) => fila2.appendChild(c));
    estadoDe(fila2).direccion = -1;
    return fila2;
  }

  function preparar() {
    const grid = document.getElementById('listingsGrid');
    if (!grid || grid.dataset.carruselListo) return;
    grid.dataset.carruselListo = '1';
    estadoDe(grid).direccion = 1;

    const fila2 = dividirEnDosFilas(grid);
    duplicarParaBucle(grid);
    cablearInteraccion(grid);
    if (fila2) {
      duplicarParaBucle(fila2);
      cablearInteraccion(fila2);
      // la fila inversa arranca desde la mitad — asi retrocede sin salto
      requestAnimationFrame(() => {
        fila2.scrollLeft = fila2.scrollWidth / 2;
      });
    }
  }

  function avanzar() {
    requestAnimationFrame(avanzar);
    if (document.hidden) return;
    ['listingsGrid', 'listingsGrid2'].forEach((id) => {
      const grid = document.getElementById(id);
      if (!grid) return;
      const est = estadoDe(grid);
      if (est.pausado) return;
      if (!grid.querySelector('.clon-carrusel')) return;
      const mitad = grid.scrollWidth / 2;
      if (mitad <= 0) return;
      if (est.direccion === 1) {
        grid.scrollLeft += VELOCIDAD;
        if (grid.scrollLeft >= mitad) grid.scrollLeft -= mitad;
      } else {
        grid.scrollLeft -= VELOCIDAD;
        if (grid.scrollLeft <= 0) grid.scrollLeft += mitad;
      }
    });
  }

  // el grid se repinta con cada filtro — observar y reactivar cuando cambie
  const observador = new MutationObserver(() => {
    const g = document.getElementById('listingsGrid');
    if (!g) return;
    if (!g.dataset.carruselListo) {
      preparar();
    } else if (g.children.length && !g.querySelector('.clon-carrusel') && !g.dataset.dividiendo) {
      delete g.dataset.carruselListo;
      preparar();
    }
  });

  function arrancar() {
    preparar();
    const cont = document.getElementById('listingsGrid');
    if (cont) observador.observe(cont, { childList: true });
    avanzar();
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancar);
  } else {
    arrancar();
  }
})();
