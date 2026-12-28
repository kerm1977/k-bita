// chat en vivo — burbuja flotante conectada al socketio del servidor
// escritura en vivo, palomitas de recibido y adjuntos
(function () {
  if (document.getElementById('chatBurbuja')) return;
  // dentro del modal de seccion el chat no existe (orden 2026-12-14)
  if (new URLSearchParams(location.search).get('embebido')) return;
  // dentro de la pagina web de un comercio el chat no existe — solo inicio y demas paginas de la plataforma
  var ruta = location.pathname;
  if (ruta.indexOf('/estancia/') === 0 || ruta.indexOf('/c/') === 0) return;

  const css = document.createElement('style');
  css.textContent = `
  #chatBurbuja{position:fixed;bottom:22px;right:22px;width:56px;height:56px;border-radius:50%;background:var(--accent-primary,#7a5230);color:#fff;border:none;cursor:pointer;z-index:9000;box-shadow:0 6px 20px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;transition:transform 0.2s;animation:haloChat 2.2s ease-out infinite}
  @keyframes haloChat{0%{box-shadow:0 6px 20px rgba(0,0,0,0.3),0 0 0 0 rgba(122,82,48,0.55)}70%{box-shadow:0 6px 20px rgba(0,0,0,0.3),0 0 0 22px rgba(122,82,48,0)}100%{box-shadow:0 6px 20px rgba(0,0,0,0.3),0 0 0 0 rgba(122,82,48,0)}}
  #chatBurbuja:hover{transform:scale(1.08)}
  #chatBadge{position:absolute;top:-4px;right:-4px;min-width:21px;height:21px;padding:0 5px;border-radius:999px;background:#c0392b;color:#fff;font-size:0.72rem;font-weight:700;display:none;align-items:center;justify-content:center;line-height:1;border:2px solid var(--bg-surface,#fff);box-shadow:0 2px 6px rgba(0,0,0,0.3)}
  #chatBadge.visible{display:flex;animation:brincoBadge 0.35s ease-out}
  @keyframes brincoBadge{0%{transform:scale(0.3)}70%{transform:scale(1.25)}100%{transform:scale(1)}}
  .chat-punto.enlinea{animation:parpadeoVerde 1.4s ease-in-out infinite}
  @keyframes parpadeoVerde{0%,100%{opacity:1}50%{opacity:0.35}}
  .msg a{color:#2a6fa8;font-weight:600;word-break:break-all}
  .msg-propio a{color:#ffe9c9}
  .msg-imagen{max-width:220px;border-radius:10px;display:block;margin-top:4px}
  #chatVelo{position:fixed;inset:0;background:rgba(30,22,14,0.28);backdrop-filter:blur(7px);-webkit-backdrop-filter:blur(7px);z-index:8999;display:none;opacity:0;transition:opacity 0.25s ease}
  #chatVelo.activo{display:block;opacity:1}
  #chatVentana{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);width:380px;max-width:calc(100vw - 32px);height:560px;max-height:calc(100vh - 60px);background:var(--bg-surface,#fff);border:1px solid var(--border-subtle,#e5d9c8);border-radius:16px;z-index:9000;display:none;flex-direction:column;overflow:hidden;box-shadow:0 12px 40px rgba(0,0,0,0.25)}
  #chatVentana.abierto{display:flex}
  .chat-cabeza{padding:12px 14px;background:var(--accent-primary,#7a5230);color:#fff;font-weight:700;font-size:0.92rem;display:flex;align-items:center;gap:9px}
  .chat-punto{width:9px;height:9px;border-radius:50%;background:#ff8577;flex:none}
  .chat-punto.enlinea{background:#7ee2a0}
  .chat-estado{font-size:0.72rem;font-weight:400;opacity:0.9}
  .chat-cerrar{margin-left:auto;background:none;border:none;color:#fff;cursor:pointer;padding:4px;display:flex;align-items:center;opacity:0.85;border-radius:8px}
  .chat-cerrar:hover{opacity:1;background:rgba(255,255,255,0.15)}
  #chatMensajes{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px}
  .msg{max-width:82%;padding:9px 13px;border-radius:14px;font-size:0.86rem;line-height:1.45;position:relative}
  .msg-propio{align-self:flex-end;background:var(--accent-primary,#7a5230);color:#fff;border-bottom-right-radius:4px}
  .msg-bot,.msg-dueno{align-self:flex-start;background:var(--surface,#f2ebe1);color:var(--text-primary,#333);border-bottom-left-radius:4px;border:1px solid var(--border-subtle,#e5d9c8)}
  .msg-bot::before{content:'Kábita';display:block;font-size:0.62rem;color:var(--text-secondary,#999);margin-bottom:3px;text-transform:uppercase;letter-spacing:0.05em}
  .msg-dueno::before{content:'anfitrion';display:block;font-size:0.62rem;color:var(--accent-secondary,#a07d3a);margin-bottom:3px;text-transform:uppercase;letter-spacing:0.05em;font-weight:700}
  .palomitas{display:inline-block;margin-left:6px;font-size:0.72rem;opacity:0.8;vertical-align:bottom}
  .palomitas.leido{color:#8fd3ff;opacity:1}
  .msg-escribiendo{display:flex;gap:4px;padding:12px 16px;align-items:center}
  .msg-escribiendo span{width:7px;height:7px;border-radius:50%;background:var(--text-secondary,#999);animation:puntitos 1.2s ease-in-out infinite}
  .msg-escribiendo span:nth-child(2){animation-delay:0.2s}
  .msg-escribiendo span:nth-child(3){animation-delay:0.4s}
  @keyframes puntitos{0%,60%,100%{transform:translateY(0);opacity:0.4}30%{transform:translateY(-5px);opacity:1}}
  .chat-forma{display:flex;align-items:center;padding:8px 10px;gap:6px;border-top:1px solid var(--border-subtle,#e5d9c8)}
  .chat-menu-opciones{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px 10px;border-top:1px solid var(--border-subtle,#e5d9c8);background:var(--bg-elevated,#faf7f2)}
  .chat-opcion{flex:0 1 auto;padding:5px 11px;border:1px solid rgba(122,82,48,0.3);border-radius:999px;background:none;color:var(--accent-primary,#7a5230);font-size:0.68rem;font-weight:700;cursor:pointer;transition:all 0.15s;line-height:1.2;white-space:nowrap}
  .chat-opcion:hover{background:var(--accent-primary,#7a5230);color:#fff}
  .chat-forma input[type=text]{flex:1 1 auto;min-width:0;padding:10px 13px;border:1px solid var(--border-subtle,#e5d9c8);border-radius:22px;font-size:0.87rem;background:var(--bg-elevated,#fff);color:var(--text-primary,#333);outline:none}
  .chat-icono-btn{flex:0 0 auto;width:38px;height:38px;border:none;border-radius:50%;background:none;color:var(--accent-primary,#7a5230);cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
  .chat-icono-btn:hover{background:var(--surface,#f2ebe1)}
  #chatEnviar{background:var(--accent-primary,#7a5230);color:#fff}
  #chatEnviar:hover{background:var(--accent-primary,#7a5230);filter:brightness(1.12)}
  `;
  document.head.appendChild(css);

  const burbuja = document.createElement('button');
  burbuja.id = 'chatBurbuja';
  burbuja.title = 'Consultas en vivo';
  burbuja.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>';
  const badge = document.createElement('span');
  badge.id = 'chatBadge';
  burbuja.appendChild(badge);
  let sinLeer = 0;
  function pintarBadge() {
    badge.textContent = sinLeer > 9 ? '9+' : String(sinLeer);
    badge.classList.toggle('visible', sinLeer > 0);
  }
  function contarEntrante() {
    if (!ventana.classList.contains('abierto')) {
      sinLeer += 1;
      pintarBadge();
    }
  }
  document.body.appendChild(burbuja);

  const ventana = document.createElement('div');
  ventana.id = 'chatVentana';
  ventana.innerHTML = `
    <div class="chat-cabeza">
      <span class="chat-punto" id="chatPunto"></span>
      <div>Consultas en vivo<div class="chat-estado" id="chatEstado">conectando...</div></div>
      <button class="chat-cerrar" id="chatCerrar" type="button" title="Cerrar chat" aria-label="Cerrar chat">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>
      </button>
    </div>
    <div id="chatMensajes"></div>
    <div class="chat-menu-opciones">
      <button class="chat-opcion" type="button" data-opcion="registro">Ayuda para registrarme</button>
      <button class="chat-opcion" type="button" data-opcion="soporte">Soporte técnico</button>
    </div>
    <div class="chat-forma">
      <button class="chat-icono-btn" id="chatAdjuntoBtn" type="button" title="Adjuntar imagen o PDF">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/></svg>
      </button>
      <input type="file" id="chatArchivo" accept="image/png,image/jpeg,image/jpg,application/pdf" style="display:none">
      <input id="chatTexto" type="text" placeholder="Escribí tu consulta..." maxlength="500">
      <button class="chat-icono-btn" id="chatEnviar" type="button" title="Enviar">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor" stroke="none"><path d="M3.4 20.4l17.4-8.4L3.4 3.6l-.01 6.53L14 12 3.39 13.87z"/></svg>
      </button>
    </div>`;
  document.body.appendChild(ventana);

  const velo = document.createElement('div');
  velo.id = 'chatVelo';
  document.body.appendChild(velo);
  function sincronizarVelo() {
    velo.classList.toggle('activo', ventana.classList.contains('abierto'));
  }
  velo.addEventListener('click', () => {
    ventana.classList.remove('abierto');
    sincronizarVelo();
  });

  burbuja.addEventListener('click', () => {
    ventana.classList.toggle('abierto');
    sincronizarVelo();
    if (ventana.classList.contains('abierto')) { sinLeer = 0; pintarBadge(); }
  });
  document.getElementById('chatCerrar').addEventListener('click', () => { ventana.classList.remove('abierto'); sincronizarVelo(); });

  // chat por http — sin conexiones abiertas: pregunta y respuesta al instante
  // (las conexiones de larga espera asfixian al servidor compartido — orden 2026-12-19)
  const mensajes = document.getElementById('chatMensajes');
  const estado = document.getElementById('chatEstado');
  estado.textContent = 'canal directo con la administración';
  const punto = document.getElementById('chatPunto');
  punto.classList.add('enlinea');

  function enlazar(texto) {
    const escapado = texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let html = escapado.replace(/(https?:\/\/[^\s]+|www\.[^\s]+)/g, (u) => {
      const href = u.startsWith('http') ? u : 'https://' + u;
      return '<a href="' + href + '" target="_blank" rel="noopener">' + u + '</a>';
    });
    // rutas internas del sitio — /estancia/3 o /api/v1/estancia/3/gpx tambien son cliqueables
    html = html.replace(/(?<![\w"'>])(\/estancia\/[^\s<]+|\/api\/[^\s<]+)/g, (u) => {
      return '<a href="' + u + '">' + u + '</a>';
    });
    return html.replace(/\n/g, '<br>');
  }

  function agregarMsg(texto, clase, conPalomitas) {
    const div = document.createElement('div');
    div.className = 'msg ' + clase;
    div.innerHTML = enlazar(texto) + (conPalomitas ? '<span class="palomitas">✓</span>' : '');
    mensajes.appendChild(div);
    mensajes.scrollTop = mensajes.scrollHeight;
    return div;
  }

  function agregarAdjunto(dataUrl, nombre, clase) {
    const div = document.createElement('div');
    div.className = 'msg ' + clase;
    if (dataUrl.startsWith('data:image')) {
      div.innerHTML = '<img class="msg-imagen" src="' + dataUrl + '" alt="' + nombre + '">';
    } else {
      div.innerHTML = '<a href="' + dataUrl + '" download="' + nombre + '">📎 ' + nombre + '</a>';
    }
    mensajes.appendChild(div);
    mensajes.scrollTop = mensajes.scrollHeight;
  }

  // tres puntitos — el anfitrion esta escribiendo
  let escribiendoEl = null;
  let timerEscribiendo = null;
  function mostrarEscribiendo() {
    if (!escribiendoEl) {
      escribiendoEl = document.createElement('div');
      escribiendoEl.className = 'msg msg-dueno msg-escribiendo';
      escribiendoEl.innerHTML = '<span></span><span></span><span></span>';
      mensajes.appendChild(escribiendoEl);
      mensajes.scrollTop = mensajes.scrollHeight;
    }
    clearTimeout(timerEscribiendo);
    timerEscribiendo = setTimeout(quitarEscribiendo, 3500);
  }
  function quitarEscribiendo() {
    if (escribiendoEl) { escribiendoEl.remove(); escribiendoEl = null; }
  }

  // marcar todas las palomitas propias como leidas
  function marcarLeido() {
    mensajes.querySelectorAll('.palomitas').forEach((p) => {
      p.textContent = '✓✓';
      p.classList.add('leido');
    });
  }


  async function enviarTexto(texto, sinBurbuja) {
    if (!sinBurbuja) agregarMsg(texto, 'msg-propio', true);
    mostrarEscribiendo();
    try {
      const res = await fetch('/api/chat/enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: texto, contacto: contactoGuardado() }),
      });
      const datos = await res.json();
      quitarEscribiendo();
      if (datos.pide_contacto) {
        pedirContacto(texto);
        return;
      }
      if (datos.respuesta) {
        agregarMsg(datos.respuesta, 'msg-bot');
        contarEntrante();
      }
    } catch (e) {
      quitarEscribiendo();
      agregarMsg('Hubo un problema de conexión — intentá de nuevo en un momento.', 'msg-bot');
    }
  }
  function enviar() {
    const input = document.getElementById('chatTexto');
    const texto = input.value.trim();
    if (!texto) return;
    input.value = '';
    enviarTexto(texto);
  }

  // contacto del visitante sin cuenta — se pide una vez y queda guardado en el aparato (orden literal 2026-12-21)
  function contactoGuardado() {
    return localStorage.getItem('kabita_contacto_chat') || '';
  }
  function pedirContacto(textoPendiente) {
    if (contactoGuardado()) {
      enviarTexto(textoPendiente, true);
      return;
    }
    let capa = document.getElementById('chatContactoCapa');
    if (!capa) {
      capa = document.createElement('div');
      capa.id = 'chatContactoCapa';
      capa.className = 'chat-contacto-capa';
      capa.innerHTML = '<div class="chat-contacto-modal">' +
        '<h3>¿Cómo te contactamos?</h3>' +
        '<p>Como no tenés cuenta en Kábita, dejanos tus datos para poder responderte — los tres, por favor.</p>' +
        '<input id="chatContactoNombre" type="text" placeholder="Tu nombre" autocomplete="off" />' +
        '<input id="chatContactoTelefono" type="text" placeholder="Tu teléfono" autocomplete="off" />' +
        '<input id="chatContactoCorreo" type="text" placeholder="Tu correo electrónico" autocomplete="off" />' +
        '<p class="chat-contacto-error" id="chatContactoError" style="display:none;"></p>' +
        '<div class="chat-contacto-fila">' +
        '<button type="button" id="chatContactoListo" class="btn-primario">Listo</button>' +
        '</div></div>';
      document.getElementById('chatVentana').appendChild(capa);
      document.getElementById('chatContactoListo').addEventListener('click', () => {
        const nombre = document.getElementById('chatContactoNombre').value.trim();
        const telefono = document.getElementById('chatContactoTelefono').value.trim();
        const correo = document.getElementById('chatContactoCorreo').value.trim().toLowerCase();
        const error = document.getElementById('chatContactoError');
        const correoBien = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo);
        const telefonoBien = /^[+]?[0-9\s-]{8,15}$/.test(telefono);
        if (nombre.length < 2) {
          error.textContent = 'Escribí tu nombre.';
          error.style.display = '';
          return;
        }
        if (!telefonoBien) {
          error.textContent = 'El teléfono va con solo números — 8 dígitos o más.';
          error.style.display = '';
          return;
        }
        if (!correoBien) {
          error.textContent = 'Escribí un correo electrónico válido.';
          error.style.display = '';
          return;
        }
        const contacto = nombre + ' — tel: ' + telefono.replace(/\s+/g, '') + ' — ' + correo;
        localStorage.setItem('kabita_contacto_chat', contacto);
        capa.remove();
        agregarMsg('Perfecto, ' + nombre.split(' ')[0] + ' — ya podemos responderte a tu correo y a tu teléfono.', 'msg-bot');
        if (capa.dataset.pendiente) enviarTexto(capa.dataset.pendiente, true);
      });
    }
    capa.dataset.pendiente = textoPendiente;
    capa.style.display = 'flex';
    setTimeout(() => document.getElementById('chatContactoNombre').focus(), 60);
  }

  document.getElementById('chatEnviar').addEventListener('click', enviar);

  document.querySelectorAll('.chat-opcion').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ordenes = {
        soporte: 'soporte técnico — tengo un problema con la plataforma',
        registro: 'necesito ayuda para registrar mi comercio',
      };
      enviarTexto(ordenes[btn.dataset.opcion] || 'menu');
    });
  });

  // adjuntos — imagen, jpg, png, pdf o foto directa del celular
  document.getElementById('chatAdjuntoBtn').addEventListener('click', () => {
    document.getElementById('chatArchivo').click();
  });
  document.getElementById('chatArchivo').addEventListener('change', (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    if (archivo.size > 3 * 1024 * 1024) {
      agregarMsg('El archivo es muy grande — máximo 3 MB.', 'msg-bot');
      return;
    }
    const lector = new FileReader();
    lector.onload = () => {
      agregarAdjunto(lector.result, archivo.name, 'msg-propio');
      agregarMsg('Para enviarnos archivos o fotos usá el WhatsApp directo: https://wa.me/50686227500', 'msg-bot');
    };
    lector.readAsDataURL(archivo);
    e.target.value = '';
  });
  document.getElementById('chatTexto').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') enviar();
  });
})();
