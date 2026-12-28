// pestañas de categoria — desplazamiento automatico lento, continuo y fino (orden literal 2026-12-22)
// bucle infinito sin costuras con clones: cuando el scroll pasa la mitad del contenido
// (que esta duplicado identico) se reanuda sin salto visible. se pausa solo cuando la
// persona arrastra, toca o pasa el mouse encima — y reanuda sola unos segundos despues.
(function () {
  function arrancar() {
    const cinta = document.querySelector('.category-tabs');
    if (!cinta || cinta.dataset.flujoListo) return;
    cinta.dataset.flujoListo = '1';

    // duplicar las pestañas una vez — el bucle infinito no tiene costura visible
    if (!cinta.dataset.clonado) {
      cinta.dataset.clonado = '1';
      Array.from(cinta.children).forEach((t) => {
        const clon = t.cloneNode(true);
        clon.dataset.clon = '1';
        clon.setAttribute('aria-hidden', 'true');
        cinta.appendChild(clon);
      });
    }

    let pausado = false;
    let reanudarEn = 0;
    const velocidad = 0.35; // px por cuadro — lento y fino, sin brincos

    const pausarUnRato = (ms) => { reanudarEn = performance.now() + ms; };
    cinta.addEventListener('pointerdown', () => { pausado = true; }, { passive: true });
    window.addEventListener('pointerup', () => { pausado = false; pausarUnRato(4000); }, { passive: true });
    cinta.addEventListener('touchstart', () => { pausado = true; }, { passive: true });
    cinta.addEventListener('touchend', () => { pausado = false; pausarUnRato(4000); }, { passive: true });
    cinta.addEventListener('mouseenter', () => { pausado = true; });
    cinta.addEventListener('mouseleave', () => { pausado = false; pausarUnRato(1500); });
    cinta.addEventListener('click', () => pausarUnRato(4000), true);

    function paso(ahora) {
      const mitad = cinta.scrollWidth / 2;
      const cabe = mitad > cinta.clientWidth + 4;
      if (cabe && cinta.scrollLeft >= mitad) {
        // correccion invisible — el contenido se repite identico
        cinta.scrollLeft -= mitad;
      }
      if (cabe && !pausado && ahora >= reanudarEn) {
        cinta.scrollLeft += velocidad;
      }
      requestAnimationFrame(paso);
    }
    requestAnimationFrame(paso);

    // al tocar una pestaña, ella sola se centra en la vista — gesto profesional
    cinta.addEventListener('click', (e) => {
      const tab = e.target.closest('.cat-tab');
      if (!tab) return;
      const marco = cinta.getBoundingClientRect();
      const caja = tab.getBoundingClientRect();
      const desplazamiento = (caja.left + caja.width / 2) - (marco.left + marco.width / 2);
      if (Math.abs(desplazamiento) > 24) {
        cinta.scrollBy({ left: desplazamiento, behavior: 'smooth' });
      }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
