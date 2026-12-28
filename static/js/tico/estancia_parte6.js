// ORDEN 2026-12-21 — el modal con indices murio para siempre: administrar es una sola pagina,
// la misma que abre el engranaje — /registro?editar=<id>.

// BLINDAJE 2026-12-19 — boton sagrado: prohibido desaparecerlo, tocarlo o moverlo salvo orden explicita del dueno
// engranaje de administrar — solo el dueno de la estancia y los superusuarios (orden 2026-12-18)
// abre el mismo indice de edicion del perfil, seccion por seccion
(async function () {
  try {
    const yoG = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
    if (!yoG || !yoG.usuario) return;
    const esSupG = yoG.es_super === true || yoG.rol === 'super';
    const usuG = String(yoG.usuario || '').trim().toLowerCase();
    const esDuenoG = window._estanciaDueno && usuG === String(window._estanciaDueno).trim().toLowerCase();
    if (!(esSupG || esDuenoG)) return;
    if (document.getElementById('btnInfoFlotante')) return;
    const idEst = (window._estanciaIdServidor && location.pathname.indexOf('/c/') === 0)
      ? String(window._estanciaIdServidor)
      : location.pathname.split('/').filter(Boolean).pop();
    const btnG = document.createElement('button');
    btnG.type = 'button';
    btnG.id = 'btnInfoFlotante';
    btnG.title = 'Administrar la estancia — editá lo que necesitás';
    btnG.style.border = 'none';
    btnG.style.cursor = 'pointer';
    btnG.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>';
    btnG.addEventListener('click', () => {
      // primero el modal de dos caminos: las reservaciones o la administracion de la estancia (orden literal 2026-12-25)
      const viejoM = document.getElementById('modalDosCaminos');
      if (viejoM) viejoM.remove();
      const capa = document.createElement('div');
      capa.id = 'modalDosCaminos';
      capa.style.cssText = 'position:fixed; inset:0; z-index:4200; background:rgba(20,14,8,0.55); display:flex; align-items:center; justify-content:center; padding:18px;';
      const estiloBtn = 'display:flex; align-items:center; justify-content:center; gap:10px; width:100%; padding:16px 14px; border:none; border-radius:14px; font-family:inherit; font-size:1.02rem; font-weight:800; cursor:pointer; color:#fff; box-shadow:0 6px 18px rgba(122,82,48,0.3);';
      capa.innerHTML = '<div style="background:var(--bg-primary,#fffdf9); border-radius:20px; max-width:360px; width:100%; padding:24px 20px 18px; box-shadow:0 18px 60px rgba(0,0,0,0.35); position:relative; text-align:center;">' +
        '<button type="button" id="modalDosCaminosX" style="position:absolute; top:10px; right:12px; border:none; background:none; font-size:1.35rem; cursor:pointer; color:var(--text-secondary,#8a7c68); line-height:1;">&times;</button>' +
        '<div style="font-family:Ronda,Lora,serif; font-size:1.2rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:4px;">¿Qué necesitás?</div>' +
        '<div style="font-size:0.8rem; color:var(--text-secondary,#8a7c68); margin-bottom:16px;">las dos puertas de tu estancia, a la mano</div>' +
        '<button type="button" data-camino="reservas" style="' + estiloBtn + ' background:linear-gradient(135deg,#a07d3a,#7a5230); flex-direction:column; gap:2px; margin-bottom:10px;">' +
        '<span style="display:flex;align-items:center;gap:9px;"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>' +
        'Reservaciones</span>' +
        '<span style="font-size:0.72rem; font-weight:400; opacity:0.85;">las reservaciones que los huéspedes hicieron en esta estancia</span></button>' +
        '<button type="button" data-camino="admin" style="' + estiloBtn + ' background:linear-gradient(135deg,#4a7a3d,#2e5b28); flex-direction:column; gap:2px;">' +
        '<span style="display:flex;align-items:center;gap:9px;"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-2 2 2 2 0 01-2-2v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 01-2-2 2 2 0 012-2h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 012-2 2 2 0 012 2v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 012 2 2 2 0 01-2 2h-.09a1.65 1.65 0 00-1.51 1z"/></svg>' +
        'Administrar estancia</span>' +
        '<span style="font-size:0.72rem; font-weight:400; opacity:0.85;">editá la información, precios y fotos de esta estancia</span></button>' +
        '</div>';
      capa.addEventListener('click', (ev2) => {
        if (ev2.target === capa || ev2.target.id === 'modalDosCaminosX') { capa.remove(); return; }
        const b = ev2.target.closest('[data-camino]');
        if (!b) return;
        if (b.dataset.camino === 'reservas') location.href = '/mis-reservaciones?estancia=' + encodeURIComponent(idEst);
        else location.href = '/registro?editar=' + encodeURIComponent(idEst);
      });
      document.body.appendChild(capa);
    });
    document.body.appendChild(btnG);
  } catch (eG) {}
})();

// BLINDAJE 2026-12-19 — boton sagrado: prohibido desaparecerlo, tocarlo o moverlo salvo orden explicita del dueno
// compartir flotante — copia el enlace directo de la estancia y lo manda por whatsapp
// solo el dueno de la estancia y los superusuarios (orden 2026-12-18)
(async function () {
  try {
    const yoC = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
    if (!yoC || !yoC.usuario) return;
    const esSupC = yoC.es_super === true || yoC.rol === 'super';
    const usuC = String(yoC.usuario || '').trim().toLowerCase();
    const esDuenoC = window._estanciaDueno && usuC === String(window._estanciaDueno).trim().toLowerCase();
    if (!(esSupC || esDuenoC)) return;
    if (document.getElementById('btnCompartirFlotante')) return;
    const btnC = document.createElement('button');
    btnC.type = 'button';
    btnC.id = 'btnCompartirFlotante';
    btnC.title = 'Compartir esta estancia — copia el enlace y lo abre en WhatsApp';
    btnC.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>';
    btnC.addEventListener('click', async () => {
      const enlace = location.href.split('#')[0];
      const nombre = (document.querySelector('.est-titulo') || {}).textContent || 'esta estancia';
      try {
        await navigator.clipboard.writeText(enlace);
        btnC.style.background = 'linear-gradient(135deg,#5b7553,#7a9a6d)';
        setTimeout(() => { btnC.style.background = ''; }, 1600);
      } catch (eCopia) {}
      const texto = 'Mirá ' + nombre.trim() + ' en Kábita — reservá directo aquí: ' + enlace;
      window.open('https://wa.me/?text=' + encodeURIComponent(texto), '_blank', 'noopener');
    });
    document.body.appendChild(btnC);
  } catch (eC2) {}
})();

// icono de usuario del nav — logueado va al perfil, deslogueado abre el mismo modal de login de la reserva (orden 2026-12-18)
(function () {
  let cableadoUsuario = false;
  const intentarCablear = () => {
    const btnU = document.getElementById('estNavUsuario');
    if (!btnU || cableadoUsuario) return;
    cableadoUsuario = true;
    btnU.addEventListener('click', async () => {
      try {
        const yoU = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
        if (yoU && yoU.usuario) {
          location.href = '/perfil';
          return;
        }
      } catch (eU) {}
      if (typeof window._avisoCuentaReserva === 'function') {
        window._avisoCuentaReserva('', '');
      } else {
        location.href = '/cuenta?next=' + encodeURIComponent(location.pathname);
      }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentarCablear);
  else intentarCablear();
  setTimeout(intentarCablear, 1200);
})();

// modales de formas de pago — sinpe muestra el numero, cuentas las cuentas aceptadas (orden 2026-12-18)
function abrirModalPago(tipo) {
  const viejo = document.getElementById('modalFormaPago');
  if (viejo) viejo.remove();
  const datos = window._estanciaPagos || {};
  let titulo = '';
  let cuerpo = '';
  if (tipo === 'sinpe') {
    titulo = 'SINPE Móvil';
    cuerpo = '<p style="font-size:0.9rem; color:var(--text-secondary,#8a7c68); margin:0 0 10px;">Pagás directo al número del comercio:</p>' +
      '<div class="est-pago-numero" style="font-size:1.5rem; font-weight:800; color:var(--accent-primary,#7a5230); text-align:center; letter-spacing:0.04em; margin:6px 0 4px; cursor:pointer;">' + String(datos.sinpe || '').replace(/</g, '&lt;') + '</div>' +
      '<p style="font-size:0.78rem; color:var(--text-secondary,#8a7c68); text-align:center; margin:0;">Tocá el número para copiarlo</p>';
  } else {
    titulo = 'Cuentas bancarias aceptadas';
    const lineas = [];
    if (datos.cuenta_crc) lineas.push('<div style="margin:8px 0;"><span style="font-size:0.75rem; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-secondary,#8a7c68);">Colones</span><div style="font-size:1.1rem; font-weight:700;">' + String(datos.cuenta_crc).replace(/</g, '&lt;') + '</div></div>');
    if (datos.cuenta_usd) lineas.push('<div style="margin:8px 0;"><span style="font-size:0.75rem; text-transform:uppercase; letter-spacing:0.08em; color:var(--text-secondary,#8a7c68);">Dólares</span><div style="font-size:1.1rem; font-weight:700;">' + String(datos.cuenta_usd).replace(/</g, '&lt;') + '</div></div>');
    cuerpo = lineas.join('') || '<p style="color:var(--text-secondary,#8a7c68);">El comercio confirma sus cuentas al reservar.</p>';
  }
  const capa = document.createElement('div');
  capa.id = 'modalFormaPago';
  capa.style.cssText = 'position:fixed; inset:0; z-index:4300; background:rgba(20,14,8,0.55); display:flex; align-items:center; justify-content:center; padding:18px;';
  capa.innerHTML = '<div style="background:var(--bg-primary,#fffdf9); border-radius:18px; max-width:380px; width:100%; padding:24px 22px; box-shadow:0 18px 60px rgba(0,0,0,0.35); position:relative;">' +
    '<button type="button" id="modalFormaPagoX" style="position:absolute; top:10px; right:12px; border:none; background:none; font-size:1.3rem; cursor:pointer; color:var(--text-secondary,#8a7c68); line-height:1;">&times;</button>' +
    '<div style="font-family:Ronda,Lora,serif; font-size:1.15rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:10px;">' + titulo + '</div>' +
    cuerpo + '</div>';
  capa.addEventListener('click', (e) => {
    if (e.target === capa || e.target.id === 'modalFormaPagoX') capa.remove();
  });
  document.body.appendChild(capa);
  if (tipo === 'sinpe' && datos.sinpe) {
    const numeroEl = capa.querySelector('.est-pago-numero');
    if (numeroEl) numeroEl.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(String(datos.sinpe).replace(/\D/g, '')); } catch (eC) {}
    });
  }
}

document.addEventListener('click', (e) => {
  const item = e.target.closest && e.target.closest('.est-pago-clic');
  if (item) abrirModalPago(item.dataset.pago);
});

// boton flotante de escaner QR — arriba del engranaje, solo dueno y superusuarios (orden 2026-12-19)
(async function () {
  try {
    if (document.getElementById('btnQrFlotante')) return;
    const yoQ = await (await fetch('/api/v1/yo')).json().catch(() => ({}));
    if (!yoQ || !yoQ.usuario) return;
    const esSupQ = yoQ.es_super === true || yoQ.rol === 'super';
    const usuQ = String(yoQ.usuario || '').trim().toLowerCase();
    const esDuenoQ = window._estanciaDueno && usuQ === String(window._estanciaDueno).trim().toLowerCase();
    if (!(esSupQ || esDuenoQ)) return;
    const btnQ = document.createElement('button');
    btnQ.type = 'button';
    btnQ.id = 'btnQrFlotante';
    btnQ.title = 'Escáner de código QR';
    btnQ.style.border = 'none';
    btnQ.style.cursor = 'pointer';
    btnQ.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7V5a2 2 0 012-2h2"/><path d="M17 3h2a2 2 0 012 2v2"/><path d="M21 17v2a2 2 0 01-2 2h-2"/><path d="M7 21H5a2 2 0 01-2-2v-2"/><rect x="7" y="7" width="3" height="3" rx="0.5"/><rect x="14" y="7" width="3" height="3" rx="0.5"/><rect x="7" y="14" width="3" height="3" rx="0.5"/><path d="M14 14h1.5v1.5H14z"/><path d="M17 15.5h1v1h-1z"/><path d="M15.5 17h1.5v1.5h-1.5z"/></svg>';
    document.body.appendChild(btnQ);
  } catch (eQ) {}
})();

