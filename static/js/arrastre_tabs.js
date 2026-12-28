// arrastre organico de las pestañas de categorias — mouse y tactil
(function () {
  function activarArrastre(barra) {
    if (!barra || barra.dataset.arrastreListo) return;
    barra.dataset.arrastreListo = '1';
    let arrastrando = false;
    let inicioX = 0;
    let scrollInicial = 0;
    let velocidad = 0;
    let ultimaX = 0;
    let ultimoTiempo = 0;
    let inercia = null;

    function soltar() {
      if (!arrastrando) return;
      arrastrando = false;
      barra.classList.remove('arrastrando');
      // inercia suave — el impulso continua un momento como en celular
      if (Math.abs(velocidad) > 0.4) {
        let v = velocidad * 14;
        clearInterval(inercia);
        inercia = setInterval(() => {
          barra.scrollLeft -= v;
          v *= 0.9;
          if (Math.abs(v) < 0.4) clearInterval(inercia);
        }, 16);
      }
    }

    barra.addEventListener('mousedown', (e) => {
      arrastrando = true;
      barra.classList.add('arrastrando');
      inicioX = e.pageX;
      scrollInicial = barra.scrollLeft;
      ultimaX = e.pageX;
      ultimoTiempo = Date.now();
      velocidad = 0;
      clearInterval(inercia);
      e.preventDefault();
    });
    window.addEventListener('mousemove', (e) => {
      if (!arrastrando) return;
      barra.scrollLeft = scrollInicial - (e.pageX - inicioX);
      const ahora = Date.now();
      const dt = ahora - ultimoTiempo;
      if (dt > 0) velocidad = (e.pageX - ultimaX) / dt;
      ultimaX = e.pageX;
      ultimoTiempo = ahora;
    });
    window.addEventListener('mouseup', soltar);

    // tactil — el navegador ya desplaza nativo; solo inercia extra al soltar fuerte
    let tactX = 0;
    let tactTiempo = 0;
    let tactVel = 0;
    let tactUltimaX = 0;
    barra.addEventListener('touchstart', (e) => {
      tactUltimaX = e.touches[0].pageX;
      tactTiempo = Date.now();
      tactVel = 0;
      clearInterval(inercia);
    }, { passive: true });
    barra.addEventListener('touchmove', (e) => {
      const ahora = Date.now();
      const dt = ahora - tactTiempo;
      if (dt > 0) tactVel = (e.touches[0].pageX - tactUltimaX) / dt;
      tactUltimaX = e.touches[0].pageX;
      tactTiempo = ahora;
    }, { passive: true });
    barra.addEventListener('touchend', () => {
      if (Math.abs(tactVel) > 0.5) {
        let v = tactVel * 16;
        clearInterval(inercia);
        inercia = setInterval(() => {
          barra.scrollLeft -= v;
          v *= 0.9;
          if (Math.abs(v) < 0.4) clearInterval(inercia);
        }, 16);
      }
    });
  }

  function preparar() {
    activarArrastre(document.querySelector('.category-tabs'));
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', preparar);
  } else {
    preparar();
  }
})();
