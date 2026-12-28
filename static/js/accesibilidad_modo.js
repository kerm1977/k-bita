// accesibilidad_modo.js — interfaz del modo ciego: botones en la barra lateral,
// arranque automatico al llegar a cada pagina y recomendacion al activar lectura.
// separado del nucleo de voz por la regla de 250 lineas (orden literal 2026-12-22)
(function () {
  if (window.__accModoListo) return;
  window.__accModoListo = true;
  var CLAVE_MODO = 'kabita_acc_modo_ciego';
  // APAGADO TEMPORAL (orden literal 2026-12-22): la escucha y voz para ciegos se
  // deshabilitan hasta corregir la calidad — el resto de accesibilidad sigue vivo
  var MODO_CIEZO_HABILITADO = false;

  function insertarSeccion() {
    if (!MODO_CIEZO_HABILITADO) return true; // apagado temporal — ni se pinta la seccion
    var cuerpo = document.querySelector('#accBarra .acc-cuerpo');
    if (!cuerpo) return false;
    if (document.getElementById('accVozGrupo')) return true;
    var grupo = document.createElement('div');
    grupo.className = 'acc-grupo';
    grupo.id = 'accVozGrupo';
    grupo.innerHTML = '<div class="acc-grupo-titulo">Para personas ciegas</div>'
      + '<div class="acc-fila-botones" style="margin-bottom:8px;"><button type="button" class="acc-boton" id="accVozGuia">Escuchar guía del sitio</button></div>'
      + '<button type="button" class="acc-interruptor" id="accVozModo"><span>Modo ciego — te guío por voz</span><span class="acc-estado">apagado</span></button>'
      + '<p class="acc-nota">Al activarlo el sitio te habla y te entiende. Decí «ayuda» y te guío paso a paso.</p>';
    cuerpo.appendChild(grupo);

    grupo.querySelector('#accVozGuia').addEventListener('click', function () {
      if (!window.accVoz.escuchando()) window.accVoz.activar(); // dependientes uno del otro — guia sin voz no existe
      window.accVoz.hablar(window.accVozGuia());
    });
    grupo.querySelector('#accVozModo').addEventListener('click', function () {
      if (window.accVoz.escuchando()) window.accVoz.detener(); else window.accVoz.activar();
    });

    // al activar lectura de voz alta, de una vez recomienda el modo ciego (orden literal 2026-12-22)
    var btnLeer = document.getElementById('accLeer');
    if (btnLeer) {
      btnLeer.addEventListener('click', function () {
        setTimeout(function () {
          if (localStorage.getItem('kabita_acc_leer') === '1' && !window.accVoz.escuchando()) {
            window.accVoz.hablar('Lectura activada — todo lo que toqués se lee. Y si querés que te guíe paso a paso, activá el modo ciego y decí: ayuda.');
          }
        }, 400);
      });
    }
    return true;
  }

  var intentos = 0;
  var reloj = setInterval(function () {
    intentos += 1;
    if (insertarSeccion() || intentos > 40) clearInterval(reloj);
  }, 300);

  // al llegar a una pagina con el modo activo arranca solo y recita la guia — asi al
  // decir inicio la pagina nueva repite las opciones ordenadas sin tocar nada (orden literal 2026-12-22)
  try {
    if (MODO_CIEZO_HABILITADO && localStorage.getItem(CLAVE_MODO) === '1') {
      var arrancado = false;
      var intentarArranque = function () {
        if (arrancado) return;
        arrancado = true;
        document.removeEventListener('click', intentarArranque, true);
        window.accVoz.activar();
        setTimeout(function () { window.accVoz.hablar(window.accVozGuia()); }, 800);
      };
      window.addEventListener('load', function () { setTimeout(intentarArranque, 400); });
      document.addEventListener('click', intentarArranque, true);
    }
  } catch (e) {}
})();
