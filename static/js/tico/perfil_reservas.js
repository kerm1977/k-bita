// mis reservaciones en el perfil — debajo de notificaciones (orden literal 2026-12-21):
// nombre de la estancia, fechas, precio y el comprobante descargable. el comprobante
// queda guardado en el dispositivo (IndexedDB) para presentarlo en el hotel aunque
// no haya internet — y la lista tambien se cachea para consultarla sin conexion
(function _misReservasPerfil() {
  const seccion = document.getElementById('seccionMisReservas');
  if (!seccion) return;
  const MESES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
  const MESES_LARGO = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function fmtFecha(iso) {
    const f = new Date(iso + 'T12:00:00');
    return f.getDate() + ' de ' + MESES_LARGO[f.getMonth()] + ' de ' + f.getFullYear();
  }

  // cache offline en IndexedDB — la lista y cada comprobante por referencia
  function dbBoletos() {
    return new Promise((resolver) => {
      try {
        const req = indexedDB.open('kabita-boletos', 1);
        req.onupgradeneeded = () => req.result.createObjectStore('boletos');
        req.onsuccess = () => resolver(req.result);
        req.onerror = () => resolver(null);
      } catch (e) { resolver(null); }
    });
  }
  async function guardarCache(clave, valor) {
    const db = await dbBoletos();
    if (!db) { try { localStorage.setItem('boleto-' + clave, JSON.stringify(valor)); } catch (e) {} return; }
    try {
      const tx = db.transaction('boletos', 'readwrite');
      tx.objectStore('boletos').put(valor, clave);
    } catch (e) {}
  }
  async function leerCache(clave) {
    const db = await dbBoletos();
    if (!db) {
      try { const crudo = localStorage.getItem('boleto-' + clave); return crudo ? JSON.parse(crudo) : null; } catch (e) { return null; }
    }
    return new Promise((resolver) => {
      try {
        const tx = db.transaction('boletos', 'readonly');
        const req = tx.objectStore('boletos').get(clave);
        req.onsuccess = () => resolver(req.result || null);
        req.onerror = () => resolver(null);
      } catch (e) { resolver(null); }
    });
  }

  // el comprobante en canvas — mismo estilo del boleto de la reservacion, con su QR
  function pintarComprobante(r) {
    const lienzo = document.createElement('canvas');
    lienzo.width = 840; lienzo.height = 472;
    const ctx = lienzo.getContext('2d');
    ctx.fillStyle = '#f6f0e7';
    ctx.fillRect(0, 0, 840, 472);
    const degradado = ctx.createLinearGradient(0, 0, 840, 0);
    degradado.addColorStop(0, '#a07d3a');
    degradado.addColorStop(1, '#7a5230');
    ctx.fillStyle = degradado;
    ctx.fillRect(0, 0, 840, 86);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 30px system-ui, sans-serif';
    ctx.fillText('KÁBITA', 34, 44);
    ctx.font = '400 17px system-ui, sans-serif';
    ctx.fillText('Comprobante de reservación — Kábita', 34, 70);
    ctx.strokeStyle = 'rgba(122,82,48,0.4)';
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(580, 96); ctx.lineTo(580, 462);
    ctx.stroke();
    ctx.setLineDash([]);
    const fE = new Date(r.entrada + 'T12:00:00');
    const fS = new Date(r.salida + 'T12:00:00');
    ctx.fillStyle = '#2c2418';
    ctx.font = '800 26px system-ui, sans-serif';
    ctx.fillText((r.estancia || '').slice(0, 32), 34, 140);
    ctx.font = '400 15px system-ui, sans-serif';
    ctx.fillStyle = '#8a7c68';
    ctx.fillText('ENTRADA', 34, 185);
    ctx.fillText('SALIDA', 250, 185);
    ctx.fillText('NOCHES', 450, 185);
    ctx.fillStyle = '#7a5230';
    ctx.font = '800 24px system-ui, sans-serif';
    ctx.fillText(fE.getDate() + ' ' + MESES[fE.getMonth()], 34, 216);
    ctx.fillText(fS.getDate() + ' ' + MESES[fS.getMonth()], 250, 216);
    ctx.fillText(String(r.noches || ''), 450, 216);
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 15px system-ui, sans-serif';
    ctx.fillText('HUÉSPEDES', 34, 260);
    ctx.fillText('TOTAL', 250, 260);
    ctx.fillStyle = '#2c2418';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(String(r.personas || 1) + (r.personas > 1 ? ' personas' : ' persona'), 34, 288);
    ctx.fillText('₡' + Number(r.precio || 0).toLocaleString('es-CR'), 250, 288);
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 15px system-ui, sans-serif';
    ctx.fillText('HUÉSPED', 34, 320);
    ctx.fillStyle = '#2c2418';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.fillText((r.huesped_nombre || '').slice(0, 40), 34, 344);
    ctx.font = '400 14px system-ui, sans-serif';
    ctx.fillStyle = '#5a4c3a';
    var contactoH = (r.huesped_correo || '') + (r.huesped_telefono ? '  ·  ' + r.huesped_telefono : '');
    ctx.fillText(contactoH.slice(0, 52), 34, 366);
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 13px system-ui, sans-serif';
    ctx.fillText('Presentá este comprobante al llegar al comercio.', 34, 398);
    ctx.fillStyle = '#7a5230';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('REFERENCIA', 610, 140);
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(r.referencia || '—', 610, 170);
    try {
      const qr = qrcode(0, 'M');
      qr.addData(r.referencia || '');
      qr.make();
      const modulos = qr.getModuleCount();
      const margen = 3;
      const celda = Math.max(4, Math.floor(150 / (modulos + margen * 2)));
      const lado = celda * modulos;
      const cajaQr = lado + celda * margen * 2;
      const x0 = 610 + Math.floor((180 - cajaQr) / 2) + celda * margen;
      const y0 = 196 + celda * margen;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x0 - celda * margen, y0 - celda * margen, cajaQr, cajaQr);
      ctx.fillStyle = '#2c2418';
      for (let filaQ = 0; filaQ < modulos; filaQ++) {
        for (let colQ = 0; colQ < modulos; colQ++) {
          if (qr.isDark(filaQ, colQ)) ctx.fillRect(x0 + colQ * celda, y0 + filaQ * celda, celda, celda);
        }
      }
      ctx.fillStyle = '#8a7c68';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('ESCANEÁ TU RESERVA', x0 - celda * margen, y0 + lado + celda * margen + 16);
    } catch (e) {
      ctx.fillStyle = '#8a7c68';
      ctx.font = '400 12px system-ui, sans-serif';
      ctx.fillText('presentá esta referencia al llegar', 610, 260);
    }
    ctx.font = '400 12px system-ui, sans-serif';
    ctx.fillStyle = '#8a7c68';
    ctx.fillText(fmtFecha(r.entrada) + ' — ' + fmtFecha(r.salida), 34, 446);
    ctx.fillText('kábita · costa rica', 610, 446);
    return lienzo;
  }

  async function abrirComprobante(r) {
    const viejoM = document.getElementById('modalComprobantePerfil');
    if (viejoM) viejoM.remove();
    const capa = document.createElement('div');
    capa.id = 'modalComprobantePerfil';
    capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.65);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';
    const caja = document.createElement('div');
    caja.style.cssText = 'background:var(--bg-surface,#fff);border-radius:18px;padding:18px;max-width:460px;width:100%;text-align:center;max-height:92vh;overflow-y:auto;';
    capa.appendChild(caja);
    document.body.appendChild(capa);
    capa.addEventListener('click', (ev) => { if (ev.target === capa) capa.remove(); });
    // el guardado offline primero busca el cache — si ya lo vio alguna vez, sale al instante aun sin internet
    const cacheado = await leerCache('img-' + r.referencia);
    const imagen = document.createElement('img');
    if (cacheado && cacheado.dataUrl) {
      imagen.src = cacheado.dataUrl;
    } else {
      const dataUrl = pintarComprobante(r).toDataURL('image/png');
      imagen.src = dataUrl;
      guardarCache('img-' + r.referencia, { dataUrl: dataUrl });
    }
    imagen.style.cssText = 'width:100%;border-radius:12px;border:1px solid rgba(140,110,70,0.3);';
    caja.appendChild(imagen);
    const nota = document.createElement('p');
    nota.style.cssText = 'font-size:0.8rem;opacity:0.75;margin:10px 4px 0;line-height:1.4;';
    nota.textContent = 'Este comprobante queda guardado en tu dispositivo — podés presentarlo en el hotel aunque no haya internet.';
    caja.appendChild(nota);
    const btnDesc = document.createElement('button');
    btnDesc.type = 'button';
    btnDesc.className = 'btn-reserve';
    btnDesc.style.cssText = 'width:100%;margin-top:12px;padding:12px;';
    btnDesc.textContent = 'Descargar comprobante';
    btnDesc.addEventListener('click', () => {
      const enlace = document.createElement('a');
      enlace.href = imagen.src;
      enlace.download = 'comprobante-' + (r.referencia || 'kabita') + '.png';
      enlace.click();
    });
    caja.appendChild(btnDesc);
  }

  let paginaReservas = 0;
  const POR_PAGINA = 10;
  function pintarLista(reservas) {
    const lista = document.getElementById('listaMisReservas');
    if (!lista) return;
    if (!reservas.length) {
      seccion.style.display = 'none';
      return;
    }
    seccion.style.display = '';
    // paginacion de a diez reservaciones (orden literal 2026-12-21)
    const totalPaginas = Math.ceil(reservas.length / POR_PAGINA);
    if (paginaReservas >= totalPaginas) paginaReservas = totalPaginas - 1;
    const inicio = paginaReservas * POR_PAGINA;
    const paginaActual = reservas.slice(inicio, inicio + POR_PAGINA);
    const indices = {};
    paginaActual.forEach((r, i) => { indices[i] = inicio + i; });
    lista.innerHTML = paginaActual.map((r, iLocal) => { const i = inicio + iLocal; return '<div class="dash-fila fila-reserva-clic" data-res-id="' + (r.id || '') + '" style="flex-wrap:wrap; gap:6px; padding:10px 0; border-bottom:1px solid rgba(140,110,70,0.15); align-items:center; cursor:pointer;" title="ver la reservación completa">' +
      '<div style="flex:1; min-width:170px;">' +
      '<span style="font-size:0.95rem; font-weight:800; color:var(--accent-primary,#7a5230);">' + (r.estancia || 'Estancia') + '</span><br>' +
      '<span style="font-size:0.82rem; opacity:0.8;">' + fmtFecha(r.entrada) + ' → ' + fmtFecha(r.salida) + '</span><br>' +
      '<span style="font-size:0.85rem; font-weight:700; color:var(--accent-primary,#7a5230);">₡' + Number(r.precio || 0).toLocaleString('es-CR') + '</span><br>' +
      '<span style="font-size:0.8rem; opacity:0.85;">' + (r.huesped_nombre || '') + '</span><br>' +
      '<span style="font-size:0.76rem; opacity:0.7;">' + (r.huesped_correo || '') + (r.huesped_telefono ? ' · ' + r.huesped_telefono : '') + '</span>' +
      '</div>' +
      (r.huesped_telefono ? '<a href="https://wa.me/506' + String(r.huesped_telefono).replace(/\D/g, '') + '" target="_blank" rel="noopener" onclick="event.stopPropagation();" class="btn-notif-global" style="white-space:nowrap;text-decoration:none;background:#25d366;color:#fff;">' +
      '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 14.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.5 0 1.47 1.07 2.9 1.22 3.1.15.2 2.11 3.22 5.1 4.51.71.31 1.27.49 1.7.63.72.23 1.37.2 1.88.12.57-.09 1.76-.72 2.01-1.42.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35zM12.05 21.79h-.01a9.77 9.77 0 01-4.98-1.37l-.36-.21-3.7.97.99-3.61-.24-.37a9.77 9.77 0 1110.3 4.59zM12.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.15 1.59 5.95L.05 24l6.3-1.65a11.85 11.85 0 005.7 1.45h.01c6.55 0 11.89-5.34 11.89-11.89C23.94 5.34 18.6 0 12.05 0z"/></svg>' +
      ' WhatsApp</a>' : '') +
      '</div>';
    }).join('');
    if (totalPaginas > 1) {
      lista.innerHTML += '<div style="display:flex; justify-content:center; align-items:center; gap:12px; padding:10px 0 4px;">' +
        '<button type="button" class="btn-notif-global" id="resPagAnt" ' + (paginaReservas === 0 ? 'disabled style="opacity:0.4;"' : '') + '>‹ anteriores</button>' +
        '<span style="font-size:0.82rem; opacity:0.75;">' + (paginaReservas + 1) + ' de ' + totalPaginas + '</span>' +
        '<button type="button" class="btn-notif-global" id="resPagSig" ' + (paginaReservas >= totalPaginas - 1 ? 'disabled style="opacity:0.4;"' : '') + '>siguientes ›</button>' +
        '</div>';
      const ant = document.getElementById('resPagAnt');
      const sig = document.getElementById('resPagSig');
      if (ant) ant.addEventListener('click', () => { paginaReservas = Math.max(0, paginaReservas - 1); pintarLista(reservas); });
      if (sig) sig.addEventListener('click', () => { paginaReservas = Math.min(totalPaginas - 1, paginaReservas + 1); pintarLista(reservas); });
    }
    lista.querySelectorAll('.fila-reserva-clic').forEach((fila) => {
      fila.addEventListener('click', (ev) => {
        if (ev.target.closest('button') || ev.target.closest('a')) return;
        const idr = fila.dataset.resId;
        if (idr) window.location.href = '/reserva/' + idr;
      });
    });
  }

  async function cargar() {
    try {
      const r = await fetch('/api/v1/reservas/mias');
      const d = await r.json();
      if (d.ok) {
        guardarCache('lista-mias', { reservas: d.reservas || [] });
        pintarLista(d.reservas || []);
        return;
      }
    } catch (e) {}
    // sin internet — la lista cacheada sigue aqui para presentar los comprobantes
    const cacheado = await leerCache('lista-mias');
    pintarLista(cacheado ? cacheado.reservas || [] : []);
  }

  const titulo = document.getElementById('tituloMisReservas');
  const cuerpo = document.getElementById('cuerpoMisReservas');
  const chevron = document.getElementById('chevronReservas');
  if (titulo) {
    titulo.addEventListener('click', () => { location.href = '/mis-reservaciones'; });
    if (chevron) chevron.textContent = '→';
  }
  cargar();
})();
