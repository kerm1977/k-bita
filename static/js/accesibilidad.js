// accesibilidad.js — modulo 100% autocontenido (orden literal 2026-12-22)
// NO toca nada del sitio: crea su propio boton, su propia barra lateral y sus
// propios estilos inyectados. todo se guarda en localStorage para la proxima visita.
// funciones: tamaño de texto, vista para daltonicos, lectura en voz alta de lo tocado.
(function () {
  if (window.__accListo) return;
  window.__accListo = true;

  var CLAVE_TAM = 'kabita_acc_tam';
  var CLAVE_DALT = 'kabita_acc_dalt';
  var CLAVE_LEER = 'kabita_acc_leer';
  var CLAVE_MONO = 'kabita_acc_mono';
  var CLAVE_CONTRASTE = 'kabita_acc_contraste';

  // ---------- estilos propios del modulo ----------
  var css = ''
    + '#accBtn{position:fixed;bottom:18px;left:14px;z-index:99998;width:46px;height:46px;border-radius:50%;'
    + 'border:none;cursor:pointer;background:linear-gradient(135deg,rgba(160,125,58,.92),rgba(212,175,55,.92));color:#fff;display:flex;align-items:center;justify-content:center;'
    + 'box-shadow:0 4px 14px rgba(0,0,0,.28);transition:transform .15s ease;}'
    + '#accBtn:hover{transform:scale(1.08);}'
    + '#accBtn:focus-visible{outline:3px solid #d4af37;outline-offset:2px;}'
    + '#accBarra{position:fixed;top:0;left:0;height:100vh;width:min(300px,86vw);z-index:99999;background:rgba(253,250,245,.72);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);'
    + 'box-shadow:4px 0 22px rgba(0,0,0,.25);transform:translateX(-105%);transition:transform .28s ease;'
    + 'display:flex;flex-direction:column;font-family:inherit;}'
    + '#accBarra.abierta{transform:translateX(0);}'
    + '#accBarra .acc-cabeza{display:flex;align-items:center;justify-content:space-between;padding:16px 16px 10px;'
    + 'border-bottom:1px solid rgba(122,82,48,.18);}'
    + '#accBarra .acc-cabeza strong{font-size:1rem;color:#2c2418;}'
    + '#accCerrar{background:none;border:none;font-size:1.3rem;cursor:pointer;color:#7a5230;padding:4px 8px;}'
    + '#accBarra .acc-cuerpo{padding:14px 16px;overflow-y:auto;flex:1;}'
    + '.acc-grupo{margin-bottom:18px;}'
    + '.acc-grupo-titulo{font-size:.82rem;font-weight:800;color:#7a5230;text-transform:uppercase;letter-spacing:.4px;margin-bottom:8px;}'
    + '.acc-fila-botones{display:flex;gap:8px;}'
    + '.acc-boton{flex:1;padding:11px 8px;border-radius:10px;border:1.5px solid rgba(122,82,48,.35);background:rgba(255,255,255,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);'
    + 'font-size:.95rem;font-weight:800;color:#2c2418;cursor:pointer;font-family:inherit;}'
    + '.acc-boton:active{transform:scale(.96);}'
    + '.acc-boton.activo{background:#a07d3a;color:#fff;border-color:#a07d3a;}'
    + '.acc-nota{font-size:.76rem;color:#8a7c68;margin-top:6px;line-height:1.35;}'
    + '.acc-interruptor{width:100%;display:flex;align-items:center;justify-content:space-between;padding:11px 12px;'
    + 'border-radius:10px;border:1.5px solid rgba(122,82,48,.35);background:rgba(255,255,255,.62);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer;font-family:inherit;}'
    + '.acc-interruptor .acc-estado{font-size:.78rem;font-weight:800;color:#a03c30;}'
    + '.acc-interruptor.activo .acc-estado{color:#2d6a3f;}'
    + '.acc-leyendo{outline:3px solid #a07d3a !important;outline-offset:2px;border-radius:4px;}'
    + '#accVelo{position:fixed;inset:0;background:rgba(0,0,0,.25);z-index:99997;opacity:0;pointer-events:none;transition:opacity .25s;}'
    + '#accVelo.visible{opacity:1;pointer-events:auto;}';

  function inyectarCss() {
    var st = document.createElement('style');
    st.id = 'accEstilos';
    st.textContent = css;
    document.head.appendChild(st);
  }

  // ---------- filtro svg para daltonicos (matriz de correccion rojo-verde) ----------
  function inyectarFiltroDalt() {
    if (document.getElementById('accSvgDalt')) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'accSvgDalt';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = '<filter id="accFiltroDalt">'
      + '<feColorMatrix type="matrix" values="0.55 0.45 0 0 0  0.35 0.65 0 0 0  0 0.25 0.75 0 0  0 0 0 1 0"/>'
      + '</filter>';
    document.body.appendChild(svg);
  }

  // ---------- tamaño de texto ----------
  function aplicarTam(pct) {
    document.documentElement.style.fontSize = pct + '%';
    try { localStorage.setItem(CLAVE_TAM, String(pct)); } catch (e) {}
  }
  function tamActual() {
    try { return parseInt(localStorage.getItem(CLAVE_TAM) || '100', 10); } catch (e) { return 100; }
  }

  // ---------- vista daltonica ----------
  function aplicarDalt(activo) {
    var raiz = document.documentElement;
    if (activo) {
      inyectarFiltroDalt();
      raiz.style.filter = 'url(#accFiltroDalt) contrast(1.12) saturate(1.25)';
    } else {
      raiz.style.filter = '';
    }
    try { localStorage.setItem(CLAVE_DALT, activo ? '1' : '0'); } catch (e) {}
  }
  function daltActivo() {
    try { return localStorage.getItem(CLAVE_DALT) === '1'; } catch (e) { return false; }
  }

  // ---------- lectura en voz alta ----------
  var leyendo = false;
  function leerActivo() {
    try { return localStorage.getItem(CLAVE_LEER) === '1'; } catch (e) { return false; }
  }
  function guardarLeer(activo) {
    try { localStorage.setItem(CLAVE_LEER, activo ? '1' : '0'); } catch (e) {}
    if (!activo && window.speechSynthesis) window.speechSynthesis.cancel();
  }
  function textoDeElemento(el) {
    if (!el) return '';
    var aria = el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('alt'));
    if (aria) return aria;
    var texto = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
    return texto.slice(0, 280);
  }
  function hablar(texto) {
    if (!texto || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-CR';
    u.rate = 1;
    window.speechSynthesis.speak(u);
  }
  function cablearLectura() {
    document.addEventListener('click', function (ev) {
      if (!leerActivo()) return;
      if (ev.target.closest && ev.target.closest('#accBarra, #accBtn')) return;
      var el = ev.target.closest('a, button, h1, h2, h3, h4, p, span, strong, label, article, [role="button"], input, .cat-tab') || ev.target;
      var texto = textoDeElemento(el);
      if (!texto) return;
      document.querySelectorAll('.acc-leyendo').forEach(function (x) { x.classList.remove('acc-leyendo'); });
      if (el.classList) {
        el.classList.add('acc-leyendo');
        setTimeout(function () { el.classList.remove('acc-leyendo'); }, 2600);
      }
      hablar(texto);
    }, true);
  }

  // ---------- monocromatico y alto contraste — la cura, no la pomada (orden literal 2026-12-22) ----------
  function aplicarMono(activo) {
    var raiz = document.documentElement;
    if (activo) {
      raiz.style.filter = (raiz.style.filter || '').replace(/grayscale\([^)]*\)\s*/g, '') + ' grayscale(1)';
    } else {
      raiz.style.filter = (raiz.style.filter || '').replace(/grayscale\([^)]*\)\s*/g, '');
    }
    try { localStorage.setItem(CLAVE_MONO, activo ? '1' : '0'); } catch (e) {}
  }
  function monoActivo() {
    try { return localStorage.getItem(CLAVE_MONO) === '1'; } catch (e) { return false; }
  }
  function aplicarContraste(activo) {
    var raiz = document.documentElement;
    if (activo) {
      raiz.style.filter = (raiz.style.filter || '').replace(/contrast\([^)]*\)\s*/g, '') + ' contrast(1.45)';
    } else {
      raiz.style.filter = (raiz.style.filter || '').replace(/contrast\([^)]*\)\s*/g, '');
    }
    try { localStorage.setItem(CLAVE_CONTRASTE, activo ? '1' : '0'); } catch (e) {}
  }
  function contrasteActivo() {
    try { return localStorage.getItem(CLAVE_CONTRASTE) === '1'; } catch (e) { return false; }
  }

  // ---------- construccion del boton y la barra ----------
  function construir() {
    if (document.getElementById('accBtn')) return;
    inyectarCss();

    var velo = document.createElement('div');
    velo.id = 'accVelo';
    document.body.appendChild(velo);

    var btn = document.createElement('button');
    btn.id = 'accBtn';
    btn.type = 'button';
    btn.title = 'Accesibilidad — tamaño de texto, vista daltónica y lectura en voz alta';
    btn.setAttribute('aria-label', 'Abrir opciones de accesibilidad');
    btn.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'
      + '<circle cx="12" cy="4.5" r="2.2" fill="#fff" stroke="none"/>'
      + '<path d="M4 8.5c2.7.7 5.3 1 8 1s5.3-.3 8-1"/>'
      + '<path d="M12 9.5v5.5l-3.2 6.5M12 15l3.2 6.5"/></svg>';
    document.body.appendChild(btn);

    var barra = document.createElement('aside');
    barra.id = 'accBarra';
    barra.setAttribute('role', 'dialog');
    barra.setAttribute('aria-label', 'Opciones de accesibilidad');
    barra.innerHTML = ''
      + '<div class="acc-cabeza"><strong>Accesibilidad</strong>'
      + '<button id="accCerrar" type="button" aria-label="Cerrar accesibilidad">✕</button></div>'
      + '<div class="acc-cuerpo">'
      + '<div class="acc-grupo"><div class="acc-grupo-titulo">Tamaño del texto</div>'
      + '<div class="acc-fila-botones">'
      + '<button type="button" class="acc-boton" id="accMenos" aria-label="Disminuir texto">A−</button>'
      + '<button type="button" class="acc-boton" id="accNormal" aria-label="Tamaño normal">A</button>'
      + '<button type="button" class="acc-boton" id="accMas" aria-label="Aumentar texto">A+</button>'
      + '</div><p class="acc-nota" id="accTamNota">Texto al 100%</p></div>'
      + '<div class="acc-grupo"><div class="acc-grupo-titulo">Vista para daltónicos</div>'
      + '<button type="button" class="acc-interruptor" id="accDalt"><span>Corrección de color rojo-verde</span>'
      + '<span class="acc-estado">apagada</span></button>'
      + '<p class="acc-nota">Aumenta la separación entre rojo y verde en toda la página.</p></div>'
      + '<div class="acc-grupo"><div class="acc-grupo-titulo">Monocromático</div>'
      + '<button type="button" class="acc-interruptor" id="accMono"><span>Escala de grises total</span>'
      + '<span class="acc-estado">apagada</span></button>'
      + '<p class="acc-nota">Toda la página en blanco y negro — ningún color significa nada, todo se entiende por formas y texto.</p></div>'
      + '<div class="acc-grupo"><div class="acc-grupo-titulo">Alto contraste</div>'
      + '<button type="button" class="acc-interruptor" id="accContraste"><span>Contraste fuerte</span>'
      + '<span class="acc-estado">apagado</span></button>'
      + '<p class="acc-nota">Para baja visión — los textos y bordes se marcan con fuerza.</p></div>'
      + '<div class="acc-grupo" style="display:none"><div class="acc-grupo-titulo">Lectura en voz alta</div>'
      + '<button type="button" class="acc-interruptor" id="accLeer"><span>Leer lo que toco</span>'
      + '<span class="acc-estado">apagada</span></button>'
      + '<p class="acc-nota">Al activarla, todo lo que toqués se lee en voz alta.</p></div>'
      + '</div>';
    document.body.appendChild(barra);

    function abrir() { barra.classList.add('abierta'); velo.classList.add('visible'); }
    function cerrar() { barra.classList.remove('abierta'); velo.classList.remove('visible'); }
    btn.addEventListener('click', function () {
      if (barra.classList.contains('abierta')) cerrar(); else abrir();
    });
    velo.addEventListener('click', cerrar);
    barra.querySelector('#accCerrar').addEventListener('click', cerrar);

    // tamaño
    var nota = barra.querySelector('#accTamNota');
    function refrescarNota() { nota.textContent = 'Texto al ' + tamActual() + '%'; }
    barra.querySelector('#accMas').addEventListener('click', function () {
      var t = Math.min(140, tamActual() + 10);
      aplicarTam(t); refrescarNota();
    });
    barra.querySelector('#accMenos').addEventListener('click', function () {
      var t = Math.max(85, tamActual() - 10);
      aplicarTam(t); refrescarNota();
    });
    barra.querySelector('#accNormal').addEventListener('click', function () {
      aplicarTam(100); refrescarNota();
    });

    // daltonismo
    var btnDalt = barra.querySelector('#accDalt');
    function refrescarDalt() {
      var on = daltActivo();
      btnDalt.classList.toggle('activo', on);
      btnDalt.querySelector('.acc-estado').textContent = on ? 'encendida' : 'apagada';
    }
    btnDalt.addEventListener('click', function () {
      aplicarDalt(!daltActivo()); refrescarDalt();
      if (monoActivo()) aplicarMono(true);
      if (contrasteActivo()) aplicarContraste(true);
    });

    // lectura
    var btnLeer = barra.querySelector('#accLeer');
    function refrescarLeer() {
      var on = leerActivo();
      btnLeer.classList.toggle('activo', on);
      btnLeer.querySelector('.acc-estado').textContent = on ? 'encendida' : 'apagada';
    }
    btnLeer.addEventListener('click', function () {
      guardarLeer(!leerActivo()); refrescarLeer();
      if (leerActivo()) hablar('Lectura en voz alta activada. Tocá cualquier elemento y lo leo.');
    });

    // monocromatico y contraste
    var btnMono = barra.querySelector('#accMono');
    function refrescarMono() {
      var on = monoActivo();
      btnMono.classList.toggle('activo', on);
      btnMono.querySelector('.acc-estado').textContent = on ? 'encendida' : 'apagada';
    }
    btnMono.addEventListener('click', function () {
      aplicarMono(!monoActivo()); refrescarMono();
    });
    var btnContraste = barra.querySelector('#accContraste');
    function refrescarContraste() {
      var on = contrasteActivo();
      btnContraste.classList.toggle('activo', on);
      btnContraste.querySelector('.acc-estado').textContent = on ? 'encendido' : 'apagado';
    }
    btnContraste.addEventListener('click', function () {
      aplicarContraste(!contrasteActivo()); refrescarContraste();
    });
    if (monoActivo()) aplicarMono(true);
    if (contrasteActivo()) aplicarContraste(true);
    refrescarMono(); refrescarContraste();

    // estados guardados
    aplicarTam(tamActual());
    if (daltActivo()) aplicarDalt(true);
    refrescarNota(); refrescarDalt(); refrescarLeer();
    cablearLectura();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', construir);
  } else {
    construir();
  }
})();
