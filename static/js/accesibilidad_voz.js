// accesibilidad_voz.js — los ojos de la persona ciega: nucleo de voz (orden literal 2026-12-22)
// conversacion directa: una pregunta corta a la vez, nunca un chirrión de frases.
// REGLA DE ORO: el microfono se PAUSA mientras el sitio habla — si no, la voz del sitio
// entraba al microfono, disparaba comandos fantasma y la pantalla brincaba. BLINDAJE.
(function () {
  if (window.__accVozListo) return;
  window.__accVozListo = true;

  var CLAVE_MODO = 'kabita_acc_modo_ciego';
  var escuchando = false;
  var hablandoAhora = false;

  function elegirVoz() {
    if (!window.speechSynthesis) return null;
    var voces = window.speechSynthesis.getVoices().filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf('es') === 0;
    });
    if (!voces.length) return null;
    return voces.find(function (v) { return /natural|neural/i.test(v.name); })
      || voces.find(function (v) { return /google/i.test(v.name); })
      || voces[0];
  }
  function pausarMicro() {
    // ya no tapamos el microfono: la cancelacion de eco del telefono + el filtro
    // de eco propio permiten INTERRUMPIR al sitio como con un asistente real
    microPausado = false;
  }
  function reanudarMicro() {
    microPausado = false;
    if (escuchando && window.accMotor) window.accMotor.reanudar();
  }
  var audioActual = null;

  function finalizarHabla(alTerminar) {
    hablandoAhora = false;
    window.__accHablando = false;
    reanudarMicro();
    if (alTerminar) alTerminar();
  }

  function vozDelAparato(texto, alTerminar) {
    // respaldo — la voz del telefono si la del servidor no esta disponible
    if (!window.speechSynthesis) { finalizarHabla(alTerminar); return; }
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    var voz = elegirVoz();
    if (voz) { u.voice = voz; u.lang = voz.lang; } else { u.lang = 'es-CR'; }
    u.rate = 1.0;
    u.onend = function () { finalizarHabla(alTerminar); };
    u.onerror = function () { finalizarHabla(alTerminar); };
    window.speechSynthesis.speak(u);
  }

  function hablar(texto, alTerminar) {
    pausarMicro();
    window.__accUltimoHablado = normalizar(texto);
    hablandoAhora = true;
    window.__accHablando = true;
    if (audioActual) { try { audioActual.pause(); } catch (e) {} audioActual = null; }
    // primero la voz humana del propio servidor (piper) — si no responde con
    // audio, cae en la voz del aparato sin que la persona note el tropiezo
    fetch('/api/voz/hablar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texto: texto }),
    }).then(function (r) {
      var tipo = r.headers.get('content-type') || '';
      if (!r.ok || tipo.indexOf('audio') < 0) throw new Error('sin audio');
      return r.blob();
    }).then(function (bulto) {
      if (!hablandoAhora) return; // mientras tanto alguien interrumpio
      audioActual = new Audio(URL.createObjectURL(bulto));
      audioActual.onended = function () { finalizarHabla(alTerminar); };
      audioActual.onerror = function () { vozDelAparato(texto, alTerminar); };
      var promesa = audioActual.play();
      if (promesa && promesa.catch) promesa.catch(function () { vozDelAparato(texto, alTerminar); });
    }).catch(function () { vozDelAparato(texto, alTerminar); });
  }

  function callar() {
    // silencio total — para interrupciones: para el audio y la voz del aparato
    if (audioActual) { try { audioActual.pause(); } catch (e) {} audioActual = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    hablandoAhora = false;
    window.__accHablando = false;
    reanudarMicro();
  }
  window.accVozCallar = callar;

  if (window.speechSynthesis) window.speechSynthesis.getVoices();

  function preguntar(texto, callback) {
    window.__accEsperando = callback; // compartido con el modulo de comandos
    hablar(texto);
  }
  function normalizar(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
  window.accVoz = {
    hablar: hablar,
    preguntar: preguntar,
    normalizar: normalizar,
    activar: function () { activarEscucha(); },
    detener: function () { detenerEscucha(); },
    escuchando: function () { return escuchando; },
  };

  // motor de escucha — ya NO usamos el reconocimiento del navegador: el telefono
  // graba pedazos y whisper open source los entiende en NUESTRO servidor (voz_ojos.py)
  // — funciona igual en Chrome, Safari e iPhone: nadie queda afuera.
  var microPausado = false;
  function cicloEscucha() {
    // el ciclo real vive dentro del motor — aqui solo se arranca si hace falta
    if (!escuchando || microPausado) return;
    if (window.accMotor && !window.accMotor.activo()) arrancarMotor();
  }

  function arrancarMotor() {
    if (!window.accMotor) {
      escuchando = false;
      hablar('El motor de voz no cargó — recargá la página.');
      return;
    }
    window.accMotor.iniciar(function (texto, alternativas) {
      if (window.accEjecutar) window.accEjecutar(texto, alternativas);
    }, function (razon) {
      escuchando = false;
      if (razon === 'sin-permiso') {
        hablar('No tengo permiso de micrófono — tocá el candado del navegador y permití el micrófono para este sitio.');
      } else {
        hablar('Tu navegador no puede grabar audio — actualizalo o usá Chrome.');
      }
    });
  }

  function iniciarEscucha() {
    if (!window.accMotor) {
      hablar('El motor de voz no cargó — recargá la página.');
      return false;
    }
    return true;
  }

  function detenerEscucha() {
    escuchando = false;
    window.__accEsperando = null;
    try { localStorage.setItem(CLAVE_MODO, '0'); } catch (e) {}
    microPausado = false;
    if (window.accMotor) window.accMotor.detener();
    var btn = document.getElementById('accVozModo');
    if (btn) {
      btn.classList.remove('activo');
      var est = btn.querySelector('.acc-estado');
      if (est) est.textContent = 'apagado';
    }
  }
  function activarEscucha() {
    if (!iniciarEscucha()) return;
    escuchando = true;
    try { localStorage.setItem(CLAVE_MODO, '1'); } catch (e) {}
    var btn = document.getElementById('accVozModo');
    if (btn) {
      btn.classList.add('activo');
      var est = btn.querySelector('.acc-estado');
      if (est) est.textContent = 'escuchando';
    }
    arrancarMotor();
    hablar('Te escucho. Decí: ayuda.');
  }
})();
