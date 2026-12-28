// accesibilidad_dialogo.js — la conversacion guiada paso a paso (orden literal 2026-12-22)
// modulo aparte: usa las primitivas de accesibilidad_voz.js (window.accVoz) y expone
// window.accBuscar y window.accAyuda. una pregunta corta a la vez — jamas un chirrión.
(function () {
  if (window.__accDialogoListo) return;
  window.__accDialogoListo = true;

  function listo() {
    return !!(window.accVoz && window.accVoz.hablar);
  }

  var ultimosResultados = [];
  var indiceResultado = 0;
  var filtro = {};

  // extractor de espacios — la gente habla de corrido: "buscar cabina en
  // guanacaste con silla de ruedas" ya trae TODAS las respuestas; preguntarlas
  // de nuevo es insultar a la persona. aqui se cosecha lo que ya dijo.
  var PROVINCIAS = ['san jose', 'alajuela', 'cartago', 'heredia', 'guanacaste', 'puntarenas', 'limon'];
  var TIPOS = ['cabina', 'cabana', 'chale', 'hotel', 'hostal', 'apartotel', 'apartamento', 'glamping', 'camping', 'villa'];

  function extraerEspacios(texto) {
    var r = window.accVoz.normalizar(texto || '');
    var sacado = {};
    PROVINCIAS.forEach(function (p) {
      if (r.indexOf(p) >= 0) sacado.provincia = p;
    });
    TIPOS.forEach(function (t) {
      if (new RegExp('\\b' + t).test(r)) sacado.tipo = t;
    });
    if (/silla|ruedas|7600/.test(r)) sacado.extra = 'silla de ruedas';
    else if (/mascota|perro|pet/.test(r)) sacado.extra = 'mascotas';
    return sacado;
  }

  function iniciarBusqueda(fraseInicial) {
    if (!listo()) return;
    var V = window.accVoz;
    filtro = extraerEspacios(fraseInicial);
    if (filtro.provincia === undefined) {
      V.preguntar('¿En qué provincia querés buscar? Decí una provincia, o decí: cualquiera.', function (resp) {
        var r = V.normalizar(resp);
        filtro.provincia = /cualquiera|todas|da igual|no importa/.test(r) ? '' : r;
        seguirTipo();
      });
    } else seguirTipo();
  }
  function seguirTipo() {
    if (filtro.tipo === undefined) preguntarTipo();
    else seguirAccesibilidad();
  }
  function preguntarTipo() {
    var V = window.accVoz;
    V.preguntar('¿Qué tipo de alojamiento? Por ejemplo: cabina, hotel, glamping o camping. O decí: cualquiera.', function (resp) {
      var r = V.normalizar(resp);
      filtro.tipo = /cualquiera|todas|da igual|no importa/.test(r) ? '' : r;
      seguirAccesibilidad();
    });
  }
  function seguirAccesibilidad() {
    if (filtro.extra === undefined) preguntarAccesibilidad();
    else ejecutarBusqueda();
  }
  function preguntarAccesibilidad() {
    var V = window.accVoz;
    V.preguntar('¿Necesitás algo especial? Podés decir: silla de ruedas, mascotas, o nada.', function (resp) {
      filtro.extra = V.normalizar(resp);
      ejecutarBusqueda();
    });
  }
  function ejecutarBusqueda() {
    var V = window.accVoz;
    V.hablar('Dame un momento, estoy buscando.');
    fetch('/api/propiedades/lista').then(function (r) { return r.json(); }).then(function (d) {
      var props = (d && d.propiedades) || [];
      var encontradas = props.filter(function (p) {
        if (filtro.provincia && V.normalizar(p.provincia).indexOf(filtro.provincia) < 0) return false;
        if (filtro.tipo && V.normalizar(p.tipo).indexOf(filtro.tipo) < 0) return false;
        if (/silla|ruedas|7600/.test(filtro.extra)) {
          var acc = JSON.stringify(p.filtros || '') + JSON.stringify(p.amenidades || '');
          if (!/7600|silla|accesib/i.test(acc)) return false;
        }
        if (/mascota|pet|perro/.test(filtro.extra)) {
          var am = JSON.stringify(p.amenidades || '') + JSON.stringify(p.filtros || '');
          if (!/pet|mascota/i.test(am)) return false;
        }
        return true;
      });
      ultimosResultados = encontradas;
      indiceResultado = 0;
      if (!encontradas.length) {
        V.preguntar('No encontré nada con eso. ¿Querés intentar con otra provincia? Decí: sí, o no.', function (resp) {
          if (/^si/.test(V.normalizar(resp))) iniciarBusqueda();
          else V.hablar('De acuerdo. Acordate: decí ayuda si me necesitás.');
        });
        return;
      }
      V.hablar('Encontré ' + encontradas.length + (encontradas.length === 1 ? ' estancia.' : ' estancias.'), function () {
        leerResultado();
      });
    }).catch(function () {
      V.hablar('No pude buscar — revisá la conexión.');
    });
  }
  function leerResultado() {
    var V = window.accVoz;
    var p = ultimosResultados[indiceResultado];
    if (!p) {
      V.hablar('Esos eran todos. Decí: buscar, para empezar de nuevo.');
      return;
    }
    var precio = p.precio_crc ? (p.precio_crc + ' colones la noche') : 'precio a consultar';
    V.preguntar(
      'Opción ' + (indiceResultado + 1) + ': ' + p.nombre + ', en ' + (p.canton || p.provincia || '') + '. ' + precio + '. ¿Qué hacemos? Decí: abrir, llamar, o siguiente.',
      function (resp) {
        var r = V.normalizar(resp);
        if (/abrir|entrar|ver|esa|eso/.test(r)) {
          V.hablar('Abriendo ' + p.nombre + '.');
          setTimeout(function () { window.location.href = '/estancia/' + p.id; }, 1500);
        } else if (/llamar|telefono|marca/.test(r)) {
          if (p.telefono) {
            V.hablar('Llamando a ' + p.nombre + '.');
            setTimeout(function () { window.location.href = 'tel:' + String(p.telefono).replace(/[^0-9+]/g, ''); }, 1500);
          } else {
            V.preguntar(p.nombre + ' no tiene teléfono. ¿La abrimos para escribirle? Decí: sí, o siguiente.', function (resp2) {
              if (/^si/.test(V.normalizar(resp2))) {
                V.hablar('Abriendo ' + p.nombre + '.');
                setTimeout(function () { window.location.href = '/estancia/' + p.id; }, 1500);
              } else siguienteResultado();
            });
          }
        } else {
          siguienteResultado();
        }
      }
    );
  }
  function siguienteResultado() {
    indiceResultado += 1;
    if (indiceResultado >= ultimosResultados.length) {
      window.accVoz.hablar('No hay más opciones. Decí: buscar, si querés intentar de otra forma.');
    } else {
      leerResultado();
    }
  }

  // ayuda conversacional — directa, una pregunta a la vez
  function iniciarAyuda() {
    if (!listo()) return;
    var V = window.accVoz;
    V.preguntar('¿Qué tipo de ayuda necesitás? Podés decir: buscar estancia, ley 7600, cómo reservar, o hablar con una persona.', function (resp) {
      var r = V.normalizar(resp);
      if (/buscar|estancia|hotel|cabina|alojamiento/.test(r)) {
        iniciarBusqueda();
      } else if (/ley|7600|discapac|silla/.test(r)) {
        V.preguntar('La Ley 7600 es la ley costarricense de igualdad para personas con discapacidad — obliga a que los lugares sean accesibles: rampas, espacios para silla de ruedas y trato digno. En Kábita las estancias que la cumplen llevan la etiqueta Ley 7600 en su tarjeta. ¿Querés que busque estancias con esa etiqueta? Decí: sí, o no.', function (resp2) {
          if (/^si/.test(V.normalizar(resp2))) {
            filtro = { provincia: '', tipo: '', extra: 'silla de ruedas' };
            ejecutarBusqueda();
          } else V.hablar('De acuerdo. Decí ayuda cuando me necesitás.');
        });
      } else if (/reservar|reserva/.test(r)) {
        V.hablar('Para reservar: entrá a la estancia que te guste, elegí las fechas en el calendario y seguí el botón de reservar. El pago es directo con el anfitrión por SINPE Móvil, sin intermediarios. Si querés buscar una estancia ahora, decí: buscar.');
      } else if (/persona|humano|alguien|operador/.test(r)) {
        V.hablar('Podés escribirle directamente al equipo de Kábita desde los correos. Te llevo ahí.');
        setTimeout(function () { window.location.href = '/correos'; }, 2500);
      } else {
        V.preguntar('No te entendí bien. Decí una sola cosa: buscar, ley 7600, reservar, o persona.', function () {
          iniciarAyuda();
        });
      }
    });
  }

  window.accBuscar = iniciarBusqueda;
  window.accAyuda = iniciarAyuda;
})();
