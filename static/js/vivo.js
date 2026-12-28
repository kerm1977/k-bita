// recarga en vivo — la pagina se refresca sola cuando el servidor tiene cambios
(function () {
  if (typeof fetch === 'undefined') return;
  let marcaInicial = null;
  let frenado = false;

  async function pulsar() {
    if (frenado || document.hidden) return;
    try {
      const resp = await fetch('/api/vivo', { cache: 'no-store' });
      const datos = await resp.json();
      if (!datos.ok) return;
      if (marcaInicial === null) {
        marcaInicial = datos.marca;
        return;
      }
      if (datos.marca !== marcaInicial) {
        frenado = true;
        location.reload();
      }
    } catch (e) {
      // servidor caido — reintentar en el siguiente pulso sin recargar
    }
  }
  setTimeout(pulsar, 2000);
  setInterval(pulsar, 3500);
})();

// presencia en vivo — si el que navega es superusuario, las consultas del chat
// le llegan AL INSTANTE por socket; el correo sigue saliendo siempre como respaldo
// (orden literal 2026-12-21). si el servidor no tiene socket, nada se rompe.
(function () {
  function toastConsulta(datos) {
    var viejo = document.getElementById('toastConsultaVivo');
    if (viejo) viejo.remove();
    var t = document.createElement('div');
    t.id = 'toastConsultaVivo';
    t.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:100003;background:#1c1917;color:#fafaf9;border-radius:14px;padding:12px 16px;max-width:320px;box-shadow:0 10px 30px rgba(0,0,0,.4);cursor:pointer;border-left:4px solid #a07d3a;font-size:.85rem;line-height:1.4';
    var etiqueta = datos.soporte ? '<span style="background:rgba(160,60,48,.25);color:#fca5a5;padding:1px 8px;border-radius:999px;font-size:.62rem;font-weight:800;text-transform:uppercase">soporte técnico</span><br>' : '';
    t.innerHTML = etiqueta + '<strong>' + (datos.de || 'Alguien') + '</strong> escribió en consultas en vivo:<br><span style="opacity:.85">' + (datos.texto || '').replace(/</g, '&lt;') + '</span><br><span style="color:#a07d3a;font-weight:700;font-size:.75rem">Abrir bandeja ›</span>';
    t.onclick = function () { location.href = '/correos'; };
    document.body.appendChild(t);
    setTimeout(function () { if (t.parentNode) t.remove(); }, 15000);
  }
  function conectar() {
    try {
      if (typeof io === 'undefined') return;
      var sock = io({ transports: ['polling'] });
      sock.on('consulta_nueva', toastConsulta);
      setInterval(function () { try { sock.emit('ping_presencia', {}); } catch (e) {} }, 25000);
    } catch (e) {}
  }
  if (typeof io !== 'undefined') { conectar(); return; }
  var s = document.createElement('script');
  s.src = '/static/js/socket.io.min.js';
  s.onload = conectar;
  document.head.appendChild(s);
})();
