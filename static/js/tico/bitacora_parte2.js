
  function mostrarConsola() {
    if (!document.getElementById('bitacoraBoton')) construir();
    const btn = document.getElementById('bitacoraBoton');
    if (btn) btn.style.display = 'flex';
    consolaDesbloqueada = true;
  }

  function esconderConsola() {
    const btn = document.getElementById('bitacoraBoton');
    if (btn) btn.style.display = 'none';
    if (panel) panel.classList.remove('abierto');
    consolaDesbloqueada = false;
  }

  // el activador y desactivador — diez toques seguidos sobre la frase
  // "hecho con amor por la tribu de los libres" del footer
  function vigilarFraseTribu() {
    let toquesTribu = 0;
    let relojTribu = null;
    document.addEventListener('click', (ev) => {
      const frase = ev.target.closest && ev.target.closest('.footer-tribu');
      if (!frase) return;
      toquesTribu++;
      clearTimeout(relojTribu);
      relojTribu = setTimeout(() => { toquesTribu = 0; }, 3000);
      if (toquesTribu >= 10) {
        toquesTribu = 0;
        if (consolaDesbloqueada) esconderConsola();
        else mostrarConsola();
      }
    });
  }

  // el acceso secreto — diez toques seguidos en el titulo de la marca
  let toques = 0;
  let ultimoToque = 0;
  function vigilarTitulo() {
    const titulo = document.querySelector('.brand-centrada, .brand, .hero-title-main, h1');
    if (!titulo || titulo.dataset.bitacoraVigilada) return;
    titulo.dataset.bitacoraVigilada = '1';
    titulo.addEventListener('click', () => {
      const ahora = Date.now();
      if (ahora - ultimoToque > 1500) toques = 0; // los toques son seguidos — pausa larga reinicia
      ultimoToque = ahora;
      toques += 1;
      if (toques >= 10) {
        toques = 0;
        if (consolaDesbloqueada) esconderConsola();
        else mostrarConsola();
      }
    });
  }

  function arrancar() {
    // el boton nace construido pero dormido — sin esto las paginas de estancia
    // jamas podian despertarlo porque no existia en el dom (orden 2026-12-14)
    construir();
    esconderConsola();
    vigilarTitulo();
    vigilarFraseTribu();
    // la consola nace dormida — solo los diez toques sobre la frase de la tribu
    // la despiertan, y otros diez la vuelven a dormir. recargar la deja dormida
    esconderConsola();
    // con el enlace de soporte se abre directo en errores — eso es lo que soporte necesita
    if (soporteInvocado()) {
      setTimeout(() => {
        const btn = document.getElementById('bitacoraBoton');
        if (btn && panel && !panel.classList.contains('abierto')) {
          panel.classList.add('abierto');
          try { sessionStorage.setItem('bitacoraAbierta', '1'); } catch (eS) {}
          repintar();
        }
      }, 600);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
