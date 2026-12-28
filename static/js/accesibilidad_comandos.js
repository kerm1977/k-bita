// accesibilidad_comandos.js — el cerebro de comandos del modo ciego: menu, guia
// de pagina, filtro de eco propio y ejecucion de lo que la persona pide.
// separado del nucleo de voz por la regla de 250 lineas (orden literal 2026-12-22)
(function () {
  if (window.__accComandosListo) return;
  window.__accComandosListo = true;

  function menuComandos() {
    return 'Esto podés decirme, cuando querás: buscar — te guío paso a paso para encontrar estancia. inicio — te devuelvo a la página principal y te repito las opciones. llamar — marco a la estancia. guía — te digo qué hay en esta página. ayuda — escuchás este menú. detener — me apago.';
  }

  function guiaDePagina() {
    var ruta = location.pathname;
    if (ruta === '/' || ruta === '') {
      return 'Estás en el inicio de Kábita. Opciones, en orden: uno — decí buscar y te encuentro estancia por voz. dos — arriba hay pestañas de categorías: cabina, hotel, glamping. Tocá una y se filtran las tarjetas. tres — las tarjetas muestran foto, nombre y precio; tocá una y entrás a la estancia. cuatro — al final de la página podés instalar la aplicación. Decí ayuda si me necesitás.';
    }
    if (ruta.indexOf('/estancia/') === 0) {
      var nombre = (document.querySelector('h1') || {}).textContent || 'esta estancia';
      return 'Estás en ' + nombre.trim() + '. Acá están sus fotos, precio y el calendario para reservar. Decí: llamar, para marcarle, o decí: inicio, para volver.';
    }
    if (ruta.indexOf('/registro') === 0) return 'Estás en el registro de estancias — acá los anfitriones publican. Decí: inicio, para volver.';
    if (ruta.indexOf('/perfil') === 0) return 'Estás en tu perfil — tus estancias y reservaciones. Decí: inicio, para volver.';
    if (ruta.indexOf('/correos') === 0) return 'Estás en tus correos — mensajes con anfitriones y la plataforma. Decí: inicio, para volver.';
    return 'Estás en Kábita. Decí: inicio, para ir a la página principal.';
  }
  window.accVozGuia = guiaDePagina;

  function esEcoPropio(comando) {
    // si lo escuchado es casi igual a lo que el sitio esta diciendo, es su eco.
    // excepcion: si trae un comando que el sitio NO dijo, es la persona hablando
    if (!window.__accHablando || !window.__accUltimoHablado) return false;
    var palabras = comando.split(/\s+/).filter(function (w) { return w.length > 2; });
    if (!palabras.length) return false;
    var repetidas = palabras.filter(function (w) { return window.__accUltimoHablado.indexOf(w) >= 0; }).length;
    if (repetidas / palabras.length < 0.6) return false;
    var claves = ['inicio', 'ayuda', 'buscar', 'llamar', 'detener', 'siguiente', 'abrir'];
    for (var i = 0; i < claves.length; i += 1) {
      if (comando.indexOf(claves[i]) >= 0 && window.__accUltimoHablado.indexOf(claves[i]) < 0) return false;
    }
    return true;
  }

  window.accEjecutar = function (crudo, alternativas) {
    var candidatos = [crudo].concat(alternativas || []);
    // la alternativa que mencione un comando conocido tiene prioridad — el motor aprende a entender
    var claves = ['inicio', 'ayuda', 'buscar', 'llamar', 'guia', 'correo', 'perfil', 'detener', 'volver'];
    var elegido = crudo;
    for (var k = 0; k < candidatos.length; k += 1) {
      var norm = window.accVoz.normalizar(candidatos[k]);
      if (claves.some(function (c) { return norm.indexOf(c) >= 0; })) { elegido = candidatos[k]; break; }
    }
    var comando = window.accVoz.normalizar(elegido);
    if (!comando) return;
    if (esEcoPropio(comando)) return; // es la voz del sitio rebotando — no es la persona
    if (window.__accHablando && window.accVozCallar) window.accVozCallar(); // la persona interrumpe: el sitio se calla
    // AYUDA es la palabra de activacion — estilo hey google: no importa en que
    // parte de la conversacion estemos, decirla cancela todo y abre la puerta
    if (/ayuda|ayudame/.test(comando)) {
      window.__accEsperando = null;
      window.accVoz.hablar(menuComandos(), function () {
        if (window.accAyuda) window.accAyuda();
      });
      return;
    }
    if (window.__accEsperando) {
      var cb = window.__accEsperando;
      window.__accEsperando = null;
      cb(crudo);
      return;
    }
    if (/inicio|principal|volver|regresar/.test(comando)) {
      window.accVoz.hablar('Volviendo al inicio.');
      setTimeout(function () { window.location.href = '/'; }, 1300);
      return;
    }
    if (/^buscar|busca|buscame|quiero buscar|encontra/.test(comando)) {
      if (window.accBuscar) window.accBuscar(comando); // la frase completa — lo que ya dijo no se vuelve a preguntar
      return;
    }
    if (/guia|donde estoy|que hay aqui|explicame/.test(comando)) { window.accVoz.hablar(guiaDePagina()); return; }
    if (/llamar|telefono/.test(comando)) {
      var telEnPagina = document.querySelector('a[href^="tel:"]');
      if (telEnPagina) {
        window.accVoz.hablar('Llamando a esta estancia.');
        setTimeout(function () { window.location.href = telEnPagina.href; }, 1500);
      } else {
        window.accVoz.hablar('Acá no hay teléfono directo. Decí: buscar, y encontramos una estancia para llamar.');
      }
      return;
    }
    if (/correo/.test(comando)) {
      window.accVoz.hablar('Abriendo tus correos.');
      setTimeout(function () { window.location.href = '/correos'; }, 1300);
      return;
    }
    if (/perfil/.test(comando)) {
      window.accVoz.hablar('Abriendo tu perfil.');
      setTimeout(function () { window.location.href = '/perfil'; }, 1300);
      return;
    }
    if (/detener|parar|callar|silencio|apagar/.test(comando)) {
      window.accVoz.hablar('Listo, me apago. Para despertarme tocá el botón de accesibilidad.');
      detenerEscucha();
      return;
    }
    window.accVoz.preguntar('No entendí. ¿Querés ayuda? Decí: sí, o no.', function (resp) {
      if (/^si/.test(window.accVoz.normalizar(resp)) && window.accAyuda) window.accAyuda();
    });
  }
})();
