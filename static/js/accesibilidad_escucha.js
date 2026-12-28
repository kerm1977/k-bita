// accesibilidad_escucha.js — el MOTOR DE ESCUCHA del modo ciego (orden literal 2026-12-22)
// el telefono graba pedazos cortos de audio y los sube al servidor, donde whisper
// open source entiende el espanol — ya no dependemos del reconocimiento del navegador:
// funciona igual en Chrome, Safari, iPhone y cualquier aparato.
// BLINDAJE: la regla de oro sigue viva — mientras el sitio habla, la escucha se pausa.
(function () {
  if (window.__accMotorListo) return;
  window.__accMotorListo = true;

  var stream = null;
  var grabador = null;
  var temporizador = null;
  var activo = false;
  var pausado = false;
  var enVuelo = false;
  var alComando = null;
  var audioContexto = null;
  var analizador = null;
  var energiaMaxima = 0;
  var ultimaVoz = 0;
  var nacioPedazo = 0;
  var muestreador = null;
  var LARGO_PEDAZO = 3400;   // milisegundos por pedazo — corto para responder rapido
  var UMBRAL_VOZ = 0.007;    // energia minima para molestar al servidor — el silencio no viaja

  function elegirMime() {
    if (!window.MediaRecorder || !MediaRecorder.isTypeSupported) return '';
    var opciones = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (var i = 0; i < opciones.length; i += 1) {
      if (MediaRecorder.isTypeSupported(opciones[i])) return opciones[i];
    }
    return '';
  }

  function medirEnergia() {
    // medimos el volumen del microfono en vivo — si el pedazo es puro silencio
    // no se sube al servidor: la maquina no se desgasta transcribiendo nada
    if (!analizador) return;
    var datos = new Uint8Array(analizador.fftSize);
    muestreador = setInterval(function () {
      analizador.getByteTimeDomainData(datos);
      var suma = 0;
      for (var i = 0; i < datos.length; i += 4) {
        var v = (datos[i] - 128) / 128;
        suma += v * v;
      }
      var rms = Math.sqrt(suma / (datos.length / 4));
      if (rms > energiaMaxima) energiaMaxima = rms;
      if (rms >= UMBRAL_VOZ) ultimaVoz = performance.now();
    }, 120);
  }

  function prepararAnalizador() {
    try {
      if (!audioContexto) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioContexto = new AC();
      }
      if (audioContexto.state === 'suspended') audioContexto.resume();
      var fuente = audioContexto.createMediaStreamSource(stream);
      analizador = audioContexto.createAnalyser();
      analizador.fftSize = 1024;
      fuente.connect(analizador);
    } catch (e) { analizador = null; }
  }

  function enviar(bulto) {
    if (enVuelo) return;
    enVuelo = true;
    var datos = new FormData();
    var extension = bulto.type.indexOf('mp4') >= 0 ? 'voz.mp4' : 'voz.webm';
    datos.append('audio', bulto, extension);
    fetch('/api/voz/transcribir', { method: 'POST', body: datos })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        enVuelo = false;
        if (d && d.ok && d.texto && activo && !pausado && alComando) {
          alComando(d.texto, d.crudo ? [d.crudo] : []);
        }
      })
      .catch(function () { enVuelo = false; });
  }

  function ciclo() {
    if (!activo || pausado || !stream) return;
    if (grabador && grabador.state === 'recording') return;
    energiaMaxima = 0;
    var opciones = {};
    var mime = elegirMime();
    if (mime) opciones.mimeType = mime;
    try {
      grabador = new MediaRecorder(stream, opciones);
    } catch (e) {
      try { grabador = new MediaRecorder(stream); } catch (e2) { grabador = null; return; }
    }
    var pedazos = [];
    grabador.ondataavailable = function (ev) {
      if (ev.data && ev.data.size) pedazos.push(ev.data);
    };
    grabador.onstop = function () {
      clearInterval(muestreador);
      var habiaVoz = energiaMaxima >= UMBRAL_VOZ || !analizador;
      var tipo = grabador && grabador.mimeType ? grabador.mimeType : 'audio/webm';
      var bulto = new Blob(pedazos, { type: tipo });
      grabador = null;
      if (activo && !pausado && habiaVoz && bulto.size > 400) enviar(bulto);
      if (activo && !pausado) setTimeout(ciclo, 80);
    };
    try {
      grabador.start();
      nacioPedazo = performance.now();
      ultimaVoz = 0;
      medirEnergia();
      // corte inteligente: si la persona sigue hablando al llegar el limite, el
      // pedazo se extiende hasta que haga una pausa — nunca se corta a media
      // palabra. techo duro de 9 segundos para no inflar el audio.
      var verificarCorte = function () {
        if (!grabador || grabador.state !== 'recording') return;
        var ahora = performance.now();
        var hablaTodavia = ultimaVoz && (ahora - ultimaVoz) < 450;
        var muyLargo = (ahora - nacioPedazo) > 9000;
        var yaBase = (ahora - nacioPedazo) >= LARGO_PEDAZO;
        if ((yaBase && !hablaTodavia) || muyLargo) {
          try { grabador.stop(); } catch (e) {}
        } else {
          temporizador = setTimeout(verificarCorte, 200);
        }
      };
      temporizador = setTimeout(verificarCorte, LARGO_PEDAZO);
    } catch (e) { grabador = null; }
  }

  function iniciar(cbComando, alFallarPermiso) {
    alComando = cbComando;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) {
      if (alFallarPermiso) alFallarPermiso('sin-soporte');
      return false;
    }
    if (stream) { activo = true; ciclo(); return true; }
    navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true }
    }).then(function (s) {
      stream = s;
      prepararAnalizador();
      activo = true;
      ciclo();
    }).catch(function () {
      if (alFallarPermiso) alFallarPermiso('sin-permiso');
    });
    return true;
  }

  function detener() {
    activo = false;
    pausado = false;
    alComando = null;
    clearTimeout(temporizador);
    clearInterval(muestreador);
    if (grabador) {
      try { if (grabador.state === 'recording') grabador.stop(); } catch (e) {}
      grabador = null;
    }
  }

  function pausar() {
    pausado = true;
    clearTimeout(temporizador);
    if (grabador) {
      try { if (grabador.state === 'recording') grabador.stop(); } catch (e) {}
    }
  }

  function reanudar() {
    pausado = false;
    if (activo) ciclo();
  }

  // vigilante — si el ciclo murio por cualquier razon, lo revive solo
  setInterval(function () {
    if (activo && !pausado && stream && !(grabador && grabador.state === 'recording')) {
      ciclo();
    }
  }, 4000);

  window.accMotor = {
    iniciar: iniciar,
    detener: detener,
    pausar: pausar,
    reanudar: reanudar,
    activo: function () { return activo; },
  };
})();
