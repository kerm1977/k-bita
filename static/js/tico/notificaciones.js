// centro de notificaciones del anfitrion — campana con sonido en reservaciones nuevas
(function () {
  let ultimoSinLeer = -1;
  let abierto = false;

  function sonarReserva() {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      [0, 0.18, 0.36].forEach((inicio) => {
        const osc = ctx.createOscillator();
        const ganancia = ctx.createGain();
        osc.connect(ganancia);
        ganancia.connect(ctx.destination);
        osc.frequency.value = inicio === 0.36 ? 1046 : 784;
        ganancia.gain.setValueAtTime(0.0001, ctx.currentTime + inicio);
        ganancia.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + inicio + 0.02);
        ganancia.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + inicio + 0.16);
        osc.start(ctx.currentTime + inicio);
        osc.stop(ctx.currentTime + inicio + 0.18);
      });
    } catch (e) {}
  }

  function crearCampana() {
    if (document.getElementById('campanaNoti')) return;
    // en la pagina del comercio la campana no existe jamas — las notificaciones solo se ven dentro del perfil (orden 2026-12-18)
    if (document.querySelector('.est-nav')) return;
    if (/^\/(estancia|c)\//.test(location.pathname)) return;
    // la pildora se instala junto al selector de moneda — nunca en medio del navbar
    const ancla = document.querySelector('.currency-group, .nav-acciones, .nav-inner');
    const campana = document.createElement('div');
    campana.className = 'campana-noti pill-notificaciones';
    campana.id = 'campanaNoti';
    campana.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/></svg><span>Notificaciones</span>';
    if (ancla && ancla.parentNode) {
      ancla.parentNode.insertBefore(campana, ancla.nextSibling);
    } else {
      const nav = document.querySelector('nav:not(.magic-bar), header');
      if (nav) {
        // en la pagina del comercio la campana no existe — las notificaciones solo se ven dentro del perfil (orden 2026-12-18)
        if (!nav.classList.contains('est-nav')) {
          nav.appendChild(campana);
        }
      } else {
        // pagina web del comercio — no hay barra de plataforma: fija arriba a la derecha
        campana.style.cssText = 'position:fixed; top:14px; right:14px; z-index:1200; box-shadow:0 4px 14px rgba(0,0,0,0.18);';
        document.body.appendChild(campana);
      }
    }
    campana.addEventListener('click', (e) => { e.stopPropagation(); alternar(campana); });
  }

  async function sondear() {
    try {
      // sin sesion ni se suena — el 401 no ensucia la consola (reparacion 2026-12-19)
      if (window._sinSesion) return;
      if (!window._sesionConfirmada) {
        const yoN = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
        if (!yoN || !yoN.usuario) {
          window._sinSesion = true;
          return;
        }
        window._sesionConfirmada = true;
      }
      const r = await fetch('/api/v1/notificaciones');
      if (r.status === 401) {
        window._sinSesion = true;
        const campana2 = document.getElementById('campanaNoti');
        if (campana2) campana2.style.display = 'none';
        return;
      }
      if (!r.ok) return;
      const d = await r.json();
      if (!d.ok) return;
      // el aviso en vivo es global — no depende de que la campana exista en la pagina (orden 2026-12-20)
      if (ultimoSinLeer >= 0 && d.sin_leer > ultimoSinLeer) {
        const hayReserva = (d.notificaciones || []).some((n) => n.tipo === 'reserva' && !n.leido);
        if (hayReserva) sonarReserva();
        const nuevas = (d.notificaciones || []).filter((n) => !n.leido);
        if (nuevas.length) mostrarModalNoti(nuevas[0]);
      }
      if (!actualizarBadgePerfil(d.sin_leer) && d.sin_leer > 0) {
        // el boton de perfil todavia no nace — reintentar unas veces hasta que aparezca
        let intentos = 0;
        const reintentar = setInterval(() => {
          intentos++;
          if (actualizarBadgePerfil(d.sin_leer) || intentos > 15) clearInterval(reintentar);
        }, 700);
      }
      ultimoSinLeer = d.sin_leer;
      window._notisCache = d;
      if (abierto) pintarLista();
    } catch (e) {}
  }

  function mostrarModalNoti(n) {
    const viejoM = document.getElementById('modalNotiVivo');
    if (viejoM) viejoM.remove();
    const iconos = { visita: '👁️', like: '⭐', reserva: '📅', comentario: '💬', compartir: '🔗', cupo_lleno: '🚨' };
    const velo = document.createElement('div');
    velo.id = 'modalNotiVivo';
    velo.style.cssText = 'position:fixed; inset:0; background:rgba(20,14,8,0.55); z-index:99999; display:flex; align-items:center; justify-content:center; padding:20px; animation:notiVivoIn 0.25s ease-out;';
    velo.innerHTML =
      '<div style="background:#fffdf8; border-radius:16px; max-width:370px; width:100%; padding:24px 20px; text-align:center; box-shadow:0 18px 50px rgba(0,0,0,0.35);">' +
        '<div style="font-size:2.1rem; margin-bottom:8px;">' + (iconos[n.tipo] || '🔔') + '</div>' +
        '<p style="margin:0 0 16px; font-size:0.98rem; line-height:1.5; color:#4a3826; font-weight:600;">' + (n.texto || '') + '</p>' +
        '<button type="button" id="btnCerrarNotiVivo" style="padding:11px 26px; border:none; border-radius:10px; background:linear-gradient(135deg,#2d8a4e,#34a853); color:#fff; font-weight:800; cursor:pointer; font-family:inherit;">Entendido</button>' +
      '</div>';
    document.body.appendChild(velo);
    const cerrar = () => { const m = document.getElementById('modalNotiVivo'); if (m) m.remove(); };
    velo.addEventListener('click', (e) => { if (e.target === velo) cerrar(); });
    document.getElementById('btnCerrarNotiVivo').addEventListener('click', cerrar);
    setTimeout(cerrar, 12000);
  }

  function alternar(campana) {
    abierto = !abierto;
    const viejo = document.getElementById('notiDropdown');
    if (viejo) viejo.remove();
    if (!abierto) return;
    const dropdown = document.createElement('div');
    dropdown.className = 'noti-dropdown';
    dropdown.id = 'notiDropdown';
    campana.appendChild(dropdown);
    pintarLista();
    fetch('/api/v1/notificaciones/leer', { method: 'POST' }).then(() => {
      const contador = document.querySelector('.campana-contador');
      if (contador) contador.remove();
      ultimoSinLeer = 0;
    });
  }

  function pintarLista() {
    const dropdown = document.getElementById('notiDropdown');
    if (!dropdown || !window._notisCache) return;
    const lista = window._notisCache.notificaciones || [];
    if (!lista.length) {
      dropdown.innerHTML = '<div class="noti-vacia">Sin notificaciones todavía — acá te avisan cuando alguien vea tu estancia, te dé like o reserve</div>';
      return;
    }
    const iconos = { visita: '👁', like: '⭐', reserva: '📅' };
    dropdown.innerHTML = lista.map((n) => {
      const fecha = new Date(n.momento * 1000);
      const hora = fecha.toLocaleDateString('es-CR', { day: 'numeric', month: 'short' }) + ' ' + fecha.toLocaleTimeString('es-CR', { hour: 'numeric', minute: '2-digit' });
      return '<div class="noti-item' + (n.leido ? '' : ' sin-leer') + '">' + (iconos[n.tipo] || '🔔') + ' ' + n.texto + '<small>' + hora + '</small></div>';
    }).join('');
  }

  document.addEventListener('click', (e) => {
    const campana = document.getElementById('campanaNoti');
    if (abierto && campana && !campana.contains(e.target)) {
      abierto = false;
      const viejo = document.getElementById('notiDropdown');
      if (viejo) viejo.remove();
    }
  });

  // orden 2026-12-21: la campana murio — las notificaciones invitan desde un
  // badge rojo con numerito sobre el boton de ver mi perfil, y se leen dentro del perfil
  function actualizarBadgePerfil(sinLeer) {
    const boton = document.getElementById('btnVerPerfil');
    if (!boton) return false;
    const viejoB = document.getElementById('badgeNotiPerfil');
    if (viejoB) viejoB.remove();
    if (sinLeer > 0) {
      const badge = document.createElement('span');
      badge.id = 'badgeNotiPerfil';
      badge.textContent = sinLeer > 99 ? '99+' : String(sinLeer);
      badge.style.cssText = 'position:absolute; top:-6px; right:-6px; min-width:18px; height:18px; padding:0 4px; border-radius:999px; background:#d63c2f; color:#fff; font-size:0.66rem; font-weight:900; display:flex; align-items:center; justify-content:center; box-shadow:0 2px 6px rgba(0,0,0,0.3); border:1.5px solid #fff; pointer-events:none; z-index:5; box-sizing:border-box;';
      if (getComputedStyle(boton).position === 'static') boton.style.position = 'relative';
      boton.appendChild(badge);
    }
    return true;
  }
  window._actualizarBadgeNoti = actualizarBadgePerfil;
  setInterval(() => { if (!window._sinSesion) sondear(); }, 12000);
  setTimeout(sondear, 1500);
})();


// narracion de la actividad del centro de notificaciones — la consola lo lee todo
(function () {
  if (!window.narra) return;
  document.addEventListener('click', (ev) => {
    const btn = ev.target.closest('#btnNotificaciones, .notif-campana, [id*="notif"]');
    if (btn) narra('notificaciones', 'tocaste el centro de notificaciones');
  }, true);
  const original = window.fetch;
})();
