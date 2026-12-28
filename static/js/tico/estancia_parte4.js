  if (!lineas.length && !(n.extra || '').trim()) return null;
  return { lineas: lineas, extra: (n.extra || '').trim() };
}

function htmlTarjetaNormas(n) {
  if (!n) return '';
  const items = n.lineas.map((l) => '<li style="padding:7px 0 7px 4px; border-bottom:1px dashed rgba(160,125,58,0.2); font-size:0.92rem;">' + l + '</li>').join('');
  return '<ul style="list-style:none; margin:0; padding:0;">' + items + '</ul>' +
    (n.extra ? '<div style="margin:12px 0 0; font-size:0.9rem; line-height:1.55;">' + extraSeguroHtml(n.extra) + '</div>' : '');
}

function abrirModalNormas(p) {
  const n = normasDe(p);
  if (!n) return;
  const viejo = document.getElementById('modalNormas');
  if (viejo) viejo.remove();
  const fondo = document.createElement('div');
  fondo.id = 'modalNormas';
  fondo.className = 'modal-backdrop open';
  fondo.innerHTML =
    '<div class="modal-card" style="max-width:430px;">' +
    '<div class="modal-content" style="padding:22px;">' +
    '<h3 class="reporte-titulo" style="font-size:1.1rem;">Normas e instrucciones de nuestro establecimiento</h3>' +
    '<div style="margin-top:10px;">' + htmlTarjetaNormas(n) + '</div>' +
    '<button type="button" id="normasOk" class="res-boton" style="margin:16px 0 0; width:100%;">Entendido</button>' +
    '</div></div>';
  document.body.appendChild(fondo);
  fondo.querySelector('#normasOk').onclick = () => fondo.remove();
  fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
}

function cablearNormas(p) {
  if (!normasDe(p)) return;
  if (document.getElementById('btnNormas')) return;
  // las normas quedan a la mano de la reserva — la tarjeta sale antes de confirmar
  try { window._normasEstancia = p.normas; } catch (e) {}
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnNormas';
  btn.className = 'btn-reportar';
  btn.style.cssText = 'border-color: rgba(122,82,48,0.4); color: var(--accent-primary,#7a5230);';
  btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg> Normas e instrucciones de nuestro establecimiento';
  btn.addEventListener('click', () => abrirModalNormas(p));
  return btn;
}

function cablearReporte(p, intentos) {
  if (document.getElementById('btnReportar')) return;
  const cont = document.querySelector('.estancia-detalle, #estanciaDetalle, main, .est-contenido');
  // abajo de anuncios y noticias — si la seccion todavia no llega, reintenta un momento
  let ancla = null;
  document.querySelectorAll('h3').forEach((h) => {
    if (/anuncios y noticias/i.test(h.textContent)) ancla = h.parentElement;
  });
  if (!ancla && (intentos || 0) < 8) {
    setTimeout(() => cablearReporte(p, (intentos || 0) + 1), 400);
    return;
  }
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btnReportar';
  btn.className = 'btn-reportar';
  btn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 22V4c4-2.5 8 2 12 0v11c-4 2-8-2.5-12 0"/><line x1="4" y1="22" x2="4" y2="2"/></svg> Reportar este comercio';
  btn.addEventListener('click', () => abrirModalReporte(p));
  const btnNormas = cablearNormas(p);
  let fila = document.getElementById('accionesEstancia');
  if (!fila) {
    fila = document.createElement('div');
    fila.id = 'accionesEstancia';
    fila.className = 'acciones-estancia';
    if (ancla && ancla.parentElement) {
      ancla.parentElement.insertBefore(fila, ancla.nextSibling);
    } else if (cont) {
      cont.appendChild(fila);
    }
    const stats = document.getElementById('btnEstadisticas');
    if (stats) fila.appendChild(stats);
  }
  if (btnNormas) fila.appendChild(btnNormas);
  fila.appendChild(btn);
  if (typeof reubicarReportarEnFooter === 'function') {
    reubicarReportarEnFooter();
    setTimeout(reubicarReportarEnFooter, 700);
    setTimeout(reubicarReportarEnFooter, 1800);
  }
}

function abrirModalReporte(p) {
  const viejo = document.getElementById('modalReporte');
  if (viejo) viejo.remove();

  const fondo = document.createElement('div');
  fondo.id = 'modalReporte';
  fondo.className = 'modal-backdrop open';
  fondo.innerHTML =
    '<div class="modal-card modal-reporte-carta">' +
    '<button type="button" class="modal-close" id="cerrarReporte" aria-label="Cerrar">✕</button>' +
    '<div class="modal-content" style="padding:24px;">' +
    '<h2 class="reporte-titulo">Reportar este comercio</h2>' +
    '<p class="reporte-nota">Tu reporte es serio y llega directo a la administración: al tercer reporte el comercio se bloquea temporalmente y al quinto se elimina de la plataforma.</p>' +
    '<p class="reporte-aviso-legal">Reportar en falso — por competencia desleal o para dañar un comercio que trabaja bien — puede constituir <strong>calumnia o injuria</strong> bajo los artículos 146 y 147 del Código Penal de Costa Rica, delitos castigados incluso con prisión. Reportá solo hechos reales que podás respaldar.</p>' +
    '<span class="reporte-subtitulo">¿Cuál es el motivo?</span>' +
    '<div class="reporte-etiquetas" id="reporteEtiquetas">' +
    ETIQUETAS_REPORTE.map((et) => '<button type="button" class="reporte-chip" data-etiqueta="' + et.id + '">' + et.texto + '</button>').join('') +
    '</div>' +
    '<span class="reporte-subtitulo">Contanos qué pasó</span>' +
    '<div class="reporte-herramientas">' +
    '<button type="button" data-cmd="bold" title="Negrita"><b>B</b></button>' +
    '<button type="button" data-cmd="italic" title="Cursiva"><i>I</i></button>' +
    '<button type="button" data-cmd="underline" title="Subrayado"><u>U</u></button>' +
    '<button type="button" data-cmd="insertUnorderedList" title="Lista">• Lista</button>' +
    '</div>' +
    '<div id="reporteEditor" class="reporte-editor" contenteditable="true" data-placeholder="Explicá con detalle lo sucedido — fechas, montos, lo que te dijeron..."></div>' +
    '<div id="reporteMensaje" class="reporte-mensaje"></div>' +
    '<button type="button" id="enviarReporte" class="btn-reserve" style="width:100%; margin-top:10px;">Enviar reporte a la administración</button>' +
    '</div></div>';
  document.body.appendChild(fondo);

  let etiquetaElegida = null;
  fondo.querySelectorAll('.reporte-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      fondo.querySelectorAll('.reporte-chip').forEach((c) => c.classList.remove('activo'));
      chip.classList.add('activo');
      etiquetaElegida = chip.dataset.etiqueta;
    });
  });

  fondo.querySelectorAll('.reporte-herramientas button').forEach((h) => {
    h.addEventListener('click', () => {
      document.execCommand(h.dataset.cmd, false, null);
      document.getElementById('reporteEditor').focus();
    });
  });

  document.getElementById('cerrarReporte').addEventListener('click', () => fondo.remove());
  fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });

  document.getElementById('enviarReporte').addEventListener('click', async () => {
    const editor = document.getElementById('reporteEditor');
    const mensaje = document.getElementById('reporteMensaje');
    const detalle = editor.innerHTML.trim();
    const textoPlano = editor.textContent.trim();
    if (!etiquetaElegida) {
      mensaje.textContent = 'Elegí primero el motivo del reporte.';
      mensaje.className = 'reporte-mensaje reporte-error';
      return;
    }
    if (textoPlano.length < 20) {
      mensaje.textContent = 'Contanos un poquito más — al menos un par de líneas.';
      mensaje.className = 'reporte-mensaje reporte-error';
      return;
    }
    try {
      const resp = await fetch('/api/v1/estancia/' + p.id + '/reportar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ etiqueta: etiquetaElegida, detalle: detalle }),
      });
      const data = await resp.json();
      if (data.ok) {
        fondo.querySelector('.modal-content').innerHTML =
          '<h2 class="reporte-titulo">Reporte recibido</h2>' +
          '<p class="reporte-nota">Gracias por cuidar la plataforma — la administración ya fue notificada con todos los datos y va a revisar el caso. Si el comercio acumula reportes se toman medidas automáticas.</p>' +
          '<p class="reporte-aviso-legal"><strong>Advertencia:</strong> los reportes falsos — hechos por competencia o por dañar la reputación de un comercio honrado — pueden ser constitutivos de difamación, calumnia o injuria según los artículos 146 y 147 del Código Penal de Costa Rica, con penas que incluyen prisión. Tu reporte quedó registrado con fecha y hora.</p>' +
          '<button type="button" class="btn-reserve" style="width:100%; margin-top:14px;" onclick="document.getElementById(\'modalReporte\').remove()">Entendido</button>';
        if (window.Bitacora) Bitacora.registrar('evento', 'reporte', 'comercio reportado: ' + (p.nombre || p.id) + ' — ' + etiquetaElegida);
      } else {
        mensaje.textContent = data.mensaje || 'No se pudo enviar — intentá de nuevo.';
        mensaje.className = 'reporte-mensaje reporte-error';
      }
    } catch (err) {
      mensaje.textContent = 'Sin conexión — el reporte no se envió. Intentá cuando tengas internet.';
      mensaje.className = 'reporte-mensaje reporte-error';
      if (window.Bitacora) Bitacora.registrar('error', 'reporte', 'fallo el envio del reporte: ' + err.message);
    }
  });
}

// conteo de uso — alimenta las estadisticas privadas del dueño
function contarEvento(idEstancia, tipo) {
  fetch('/api/v1/estancia/' + idEstancia + '/evento', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tipo: tipo }),
  }).catch(() => {});
}

// el boton de estadisticas solo aparece si la sesion es la dueña del comercio
// la bandera de reporte tarda en llegar — el boton espera su lugar sin caer al fondo del body
function colocarBotonEstadisticas(btn, intentos) {
  if (document.getElementById('btnEstadisticas') !== btn && document.getElementById('btnEstadisticas')) return;
  const bandera = document.getElementById('btnReportar');
  if (bandera && bandera.parentElement) {
    // ambos viven en una fila de acciones con aire entre ellos — reporte centrado abajo
    let fila = document.getElementById('accionesEstancia');
    if (!fila) {
      fila = document.createElement('div');
      fila.id = 'accionesEstancia';
      fila.className = 'acciones-estancia';
      bandera.parentElement.insertBefore(fila, bandera);
      fila.appendChild(btn);
      fila.appendChild(bandera);
    }
    return;
  }
  if (intentos < 12) {
    setTimeout(() => colocarBotonEstadisticas(btn, intentos + 1), 400);
    return;
  }
  // ultimo recurso — junto al contenido de la estancia, nunca perdido en el body
  const cont = document.querySelector('.estancia-detalle, #estanciaDetalle, main');
  if (cont) cont.appendChild(btn);
}


// indice de administracion — modal con las secciones del formulario de edicion.
// cada opcion lleva a /registro?editar=<id>&seccion=<clave> y aterriza exacto ahi (orden 2026-12-14)
function abrirIndiceAdministrar(p) {
  const viejo = document.getElementById('modalIndiceAdm');
  if (viejo) viejo.remove();
  const secciones = [
    ['tipo', 'Tipo de alojamiento', 'no se puede cambiar — un hotel no se convierte en cabañas'],
    ['instalaciones', 'Información de las instalaciones', 'nombre, teléfono y descripción'],
    ['ubicacion', '¿Dónde está ubicado?', 'provincia, cantón y dirección'],
    ['mapa', 'Ubicación exacta en el mapa', 'protegida — pide triple confirmación'],
    ['precios', 'Precios y pagos', 'tarifas, sinpe y cuentas bancarias'],
    ['temporada', 'Promoción de temporada', 'descuentos y rangos de fechas'],
    ['horario', 'Horarios de atención', 'check-in, check-out y avisos especiales'],
    ['habitaciones', 'Habitaciones y camas', 'capacidad y distribución'],
    ['amenidades', 'Accesibilidad y amenidades', 'ley 7600, wifi, parqueo y más'],
    ['normas', 'Normas e instrucciones', 'reglas de la casa con formato'],
    ['redes', 'Redes sociales', 'facebook, instagram y demás'],
    ['foto', 'Foto de la estancia', 'la imagen principal de tu comercio'],
  ];
  const capa = document.createElement('div');
  capa.id = 'modalIndiceAdm';
  capa.style.cssText = 'position:fixed; inset:0; z-index:4100; background:rgba(20,14,8,0.55); display:flex; align-items:center; justify-content:center; padding:18px;';
  let items = '';
  secciones.forEach((s) => {
    items += '<button type="button" class="indice-adm-item" data-sec="' + s[0] + '" style="display:flex; flex-direction:column; align-items:flex-start; gap:2px; width:100%; text-align:left; border:1px solid rgba(160,125,58,0.25); background:var(--bg-secondary,#faf6f1); border-radius:12px; padding:10px 14px; cursor:pointer; font-family:inherit;">' +
      '<strong style="font-size:0.92rem; color:var(--text-primary,#3d3225);">' + s[1] + '</strong>' +
      '<span style="font-size:0.76rem; color:var(--text-secondary,#8a7c68);">' + s[2] + '</span>' +
      '</button>';
  });
  capa.innerHTML = '<div style="background:var(--bg-primary,#fffdf9); border-radius:20px; max-width:460px; width:100%; max-height:86vh; overflow-y:auto; padding:22px 20px 18px; box-shadow:0 18px 60px rgba(0,0,0,0.35); position:relative;">' +
    '<button type="button" id="modalIndiceAdmX" style="position:absolute; top:10px; right:12px; border:none; background:none; font-size:1.35rem; cursor:pointer; color:var(--text-secondary,#8a7c68); line-height:1;">&times;</button>' +
    '<div style="font-family:Ronda,Lora,serif; font-size:1.25rem; font-weight:800; color:var(--accent-primary,#7a5230); margin-bottom:3px;">¿Qué necesitás modificar?</div>' +
    '<div style="font-size:0.8rem; color:var(--text-secondary,#8a7c68); margin-bottom:14px;">Tocá una sección y te llevo directo a esa parte del formulario</div>' +
    '<div style="display:flex; flex-direction:column; gap:8px;">' + items + '</div>' +
    '</div>';
  capa.addEventListener('click', (e) => {
    if (e.target === capa || e.target.id === 'modalIndiceAdmX') { capa.remove(); return; }
    const item = e.target.closest('.indice-adm-item');
    if (item) {
      window.location.href = '/registro?editar=' + encodeURIComponent(p.id) + '&seccion=' + encodeURIComponent(item.getAttribute('data-sec'));
    }
  });
  document.body.appendChild(capa);
}

async function revisarSiEsMia(p) {
  try {
    const r = await fetch('/api/v1/estancia/' + p.id + '/es-mia');
    const d = await r.json();
    // boton administrar — dueño o superusuario, a la derecha de la fila de acciones (orden 2026-12-14)
    try {
      const ry = await fetch('/api/v1/yo');
      const dy = await ry.json();
      const esSuper = dy && (dy.rol === 'super' || dy.rol === 'superusuario');
      if (false) { // pildora eliminada — el engranaje flotante arriba de whatsapp es el unico camino (orden 2026-12-18)

        // pildora administrar a la izquierda de la campana de notificaciones (orden 2026-12-14)
        const colocarPildora = (vez) => {
          if (document.getElementById('pillAdministrar')) return;
          const campana = document.getElementById('campanaNoti');
          const pillA = document.createElement('button');
          pillA.type = 'button';
          pillA.id = 'pillAdministrar';
          pillA.className = 'campana-noti pill-administrar';
          pillA.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg><span>Administrar</span>';
          pillA.addEventListener('click', (ev) => { ev.stopPropagation(); abrirIndiceAdministrar(p); });
          if (campana && campana.parentNode) {
            campana.parentNode.insertBefore(pillA, campana);
            // si la campana flota fija (paginas sin barra de plataforma) la pildora
            // flota con ella, pegada a su izquierda — jamas en el flujo de la pagina (orden 2026-12-14)
            if (getComputedStyle(campana).position === 'fixed') {
              const rect = campana.getBoundingClientRect();
              const anchoCampana = rect.width || 130;
              pillA.style.cssText = 'position:fixed; top:14px; right:' + (Math.round(window.innerWidth - rect.left) + 8) + 'px; z-index:1200; box-shadow:0 4px 14px rgba(160,125,58,0.35);';
            }
          } else if (vez < 20) {
            setTimeout(() => colocarPildora(vez + 1), 400);
            return;
          } else {
            pillA.style.cssText = 'position:fixed; top:14px; right:14px; z-index:1200;';
            document.body.appendChild(pillA);
          }
        };
        colocarPildora(0);
      }
    } catch (errAdm) { /* sin sesion no hay boton de administrar */ }
    if (!d.mia) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btnEstadisticas';
    btn.className = 'btn-estadisticas';
    btn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg> Estadísticas de tu comercio';
    btn.addEventListener('click', () => abrirEstadisticas(p));
    colocarBotonEstadisticas(btn, 0);
  } catch (err) { /* sin sesion o sin red — el boton simplemente no aparece */ }
}

async function abrirEstadisticas(p) {
  const viejo = document.getElementById('modalEstadisticas');
  if (viejo) viejo.remove();
  let d;
  try {
    const r = await fetch('/api/v1/estancia/' + p.id + '/estadisticas');
    d = await r.json();
    if (!d.ok) throw new Error(d.error || 'sin permiso');
  } catch (err) {
    const aviso = document.createElement('div');
    aviso.className = 'aviso-flotante-tema';
    aviso.textContent = 'No se pudieron cargar las estadísticas — ' + err.message;
    document.body.appendChild(aviso);
    setTimeout(() => aviso.classList.add('visible'), 30);
    setTimeout(() => { aviso.classList.remove('visible'); setTimeout(() => aviso.remove(), 400); }, 3400);
    return;
  }
  const cal = d.calificaciones || {};
  const totalVotos = cal.total || cal.votos || 0;
  const promedio = cal.promedio ? Number(cal.promedio).toFixed(1) : '—';

  const tarjetas = [
    ['consultas', d.consultas, 'personas viendo tu página'],
    ['llamadas', d.llamadas, 'toques para llamarte'],
    ['mapa', d.busquedas_mapa, 'rutas abiertas desde tu página'],
    ['compartidos', d.compartidos, 'veces que te compartieron'],
    ['reservas', d.reservas_activas, 'reservaciones activas'],
    ['cancelaciones', d.cancelaciones, 'reservaciones canceladas'],
    ['calificación', promedio, totalVotos + ' calificaciones recibidas'],
  ].map((t) =>
    '<div class="estad-carta"><span class="estad-numero">' + t[1] + '</span><span class="estad-nombre">' + t[0] + '</span><span class="estad-detalle">' + t[2] + '</span></div>'
  ).join('');
