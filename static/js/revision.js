// ============================================================================
// BLINDAJE — ORDEN DIRECTA DE KENNETH (2026-12-18)
// Sistema de verificacion de comercios — PROHIBIDO modificar, mover o eliminar
// cualquier parte de este archivo. Cualquier cambio requiere orden explicita.
// ============================================================================
// revision.js — pagina de verificacion de un comercio: contacto del anfitrion,
// mensajes editables, triple confirmacion y registro inmutable (orden 2026-12-18)
(async function () {
  const $ = (id) => document.getElementById(id);
  const idEstancia = window.REVISION_ID;
  if (!idEstancia) return;

  const resp = await fetch('/api/v1/estancia/' + idEstancia + '/revision').then((r) => r.json()).catch(() => null);
  if (!resp || !resp.ok) {
    $('resumenEstancia').textContent = (resp && resp.mensaje) || 'No se pudo cargar la verificación.';
    return;
  }
  const est = resp.estancia;
  const contacto = resp.contacto || {};

  $('resumenEstancia').innerHTML =
    '<strong>' + est.nombre + '</strong> — ' + (est.tipo || '') + ' · ' + (est.canton || '') + ', ' + (est.provincia || '') +
    ' · identificación N.º ' + est.id;

  // cuadro del anfitrion — todo lo que sirva para contactarlo y confirmar que es real
  const filas = [];
  if (contacto.nombre) filas.push(['Nombre del anfitrión', contacto.nombre]);
  if (est.dueno) filas.push(['Correo electrónico', '<a href="mailto:' + est.dueno + '">' + est.dueno + '</a>']);
  const telHost = contacto.telefono || est.telefono || '';
  if (telHost) {
    const digitos = String(telHost).replace(/\D/g, '').replace(/^506/, '');
    filas.push(['Teléfono', '<a href="https://wa.me/506' + digitos + '" target="_blank" rel="noopener">WhatsApp ' + telHost + '</a> · <a href="tel:' + telHost + '">llamar</a>']);
  }
  if (est.direccion) filas.push(['Dirección', est.direccion]);
  filas.push(['Ubicación', (est.canton || '') + ', ' + (est.provincia || '') + (est.lat ? ' — ' + Number(est.lat).toFixed(5) + ', ' + Number(est.lng).toFixed(5) : '')]);
  filas.push(['Estado actual', est.verificado ? '<strong style="color:#2d6a3f;">verificado ✓</strong>' : 'en revisión']);
  if (resp.ultima_verificacion) {
    const u = resp.ultima_verificacion;
    const fecha = new Date(u.momento * 1000);
    filas.push(['Última acción', u.accion + ' por <strong>' + u.superusuario + '</strong> el ' + fecha.toLocaleDateString('es-CR') + ' a las ' + fecha.toLocaleTimeString('es-CR')]);
  }
  $('datosAnfitrion').innerHTML = filas.map((f) =>
    '<div class="dato-fila"><strong>' + f[0] + '</strong><span>' + f[1] + '</span></div>').join('');

  // mapa con el punto exacto del comercio
  if (est.lat && est.lng && window.maplibregl) {
    const mapa = new maplibregl.Map({
      container: 'mapaRevision',
      style: 'https://tiles.openfreemap.org/styles/liberty',
      center: [est.lng, est.lat],
      zoom: 13,
    });
    mapa.on('load', () => {
      new maplibregl.Marker({ color: '#7a5230' }).setLngLat([est.lng, est.lat]).addTo(mapa);
    });
  } else {
    $('mapaRevision').style.display = 'none';
  }

  // mensajes editables
  $('mensajeContacto').value = resp.mensajes.contacto;
  $('mensajeEscudo').value = resp.mensajes.escudo;

  const avisar = (el, texto, malo) => {
    el.textContent = texto;
    el.style.color = malo ? '#a03c30' : '#2d6a3f';
  };

  $('btnCopiarMensaje').onclick = async () => {
    const texto = $('mensajeContacto').value.split('{superusuario}').join(resp.superusuario || 'el administrador');
    try {
      await navigator.clipboard.writeText(texto);
      avisar($('avisoContacto'), 'Mensaje copiado — pegalo en WhatsApp, mensajería o correo.');
    } catch (e) {
      const area = document.createElement('textarea');
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand('copy');
      area.remove();
      avisar($('avisoContacto'), 'Mensaje copiado.');
    }
  };

  async function guardarMensajes(campo, avisoEl) {
    const datos = {};
    datos[campo] = campo === 'contacto' ? $('mensajeContacto').value : $('mensajeEscudo').value;
    const r = await fetch('/api/v1/verificacion/mensajes', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    }).then((x) => x.json()).catch(() => null);
    avisar(avisoEl, r && r.ok ? 'Guardado como predeterminado.' : 'No se pudo guardar.', !(r && r.ok));
  }
  $('btnGuardarContacto').onclick = () => guardarMensajes('contacto', $('avisoContacto'));
  $('btnGuardarEscudo').onclick = () => guardarMensajes('escudo', $('avisoEscudo'));

  // zona de verificar — boton grande + triple confirmacion en serio
  function pintarZona() {
    const zona = $('zonaVerificar');
    if (!est.verificado) {
      zona.innerHTML =
        '<button type="button" class="btn-rev btn-verificar-grande" id="btnVerificar">VERIFICADO — confirmar que este comercio es real</button>' +
        '<p class="revision-sub" style="margin-top:8px;">Tocá esto únicamente después de haber confirmado con la persona, por videollamada o contacto directo, que el comercio existe de verdad.</p>';
      $('btnVerificar').onclick = tripleConfirmacion;
    } else {
      zona.innerHTML =
        '<p style="font-weight:800;color:#2d6a3f;font-size:1rem;margin:0 0 6px;">Este comercio está verificado ✓</p>' +
        '<button type="button" class="btn-rev btn-quitar-verif" id="btnQuitarVerif" style="font-size:0.8rem;padding:8px 14px;">Quitar la verificación</button>';
      $('btnQuitarVerif').onclick = tripleConfirmacion;
    }
  }

  // triple confirmacion — tres pasos, cada uno mas serio que el anterior
  function tripleConfirmacion() {
    const accionVerificar = !est.verificado;
    const pasos = accionVerificar ? [
      ['¿Confirmás la verificación?', 'Estás a punto de marcar este comercio como verificado. Esto mostrará el escudo verde de confianza a todas las personas que visiten Kábita.'],
      ['Paso 2 de 3 — la integridad del sitio', 'Una verificación falsa pone en riesgo la integridad de toda la plataforma y la confianza de quienes reservan. ¿Confirmás que hablaste con el anfitrión y el comercio es real?'],
      ['Último paso — verificación definitiva', 'Aceptás personalmente que este comercio fue verificado de verdad. Tu nombre, la fecha y la hora quedarán asentados en el registro inmutable.'],
    ] : [
      ['¿Quitar la verificación?', 'El comercio perderá el escudo verde en todo el sitio.'],
      ['Paso 2 de 3', 'Quitar una verificación también queda asentado en el registro inmutable con tu nombre.'],
      ['Último paso', '¿Confirmás que querés quitar la verificación de este comercio?'],
    ];
    let paso = 0;
    const capa = document.createElement('div');
    capa.className = 'tri-modal';
    document.body.appendChild(capa);
    function pintarPaso() {
      capa.innerHTML =
        '<div class="tri-caja">' +
        '<h3>' + pasos[paso][0] + '</h3>' +
        '<div class="tri-pasos">' + pasos.map((_, i) => '<div class="tri-paso' + (i <= paso ? ' hecho' : '') + '"></div>').join('') + '</div>' +
        '<p>' + pasos[paso][1] + '</p>' +
        '<div style="display:flex;gap:8px;margin-top:14px;">' +
        '<button type="button" id="triSi" class="btn-rev" style="flex:1;background:' + (paso === 2 ? '#2d6a3f' : '#7a5230') + ';color:#fff;">' + (paso === 2 ? 'Confirmo definitivamente' : 'Continuar') + '</button>' +
        '<button type="button" id="triNo" class="btn-rev btn-copiar" style="flex:1;">Cancelar</button>' +
        '</div></div>';
      capa.querySelector('#triNo').onclick = () => capa.remove();
      capa.querySelector('#triSi').onclick = async () => {
        paso += 1;
        if (paso < pasos.length) {
          pintarPaso();
        } else {
          capa.remove();
          const r = await fetch('/api/v1/estancia/' + idEstancia + '/verificar', { method: 'POST' }).then((x) => x.json()).catch(() => null);
          if (r && r.ok) {
            est.verificado = r.verificado;
            pintarZona();
            cargarRegistro();
          }
        }
      };
    }
    pintarPaso();
  }
  pintarZona();

  // registro inmutable — tabla y respaldo json
  async function cargarRegistro() {
    const r = await fetch('/api/v1/verificacion/registro').then((x) => x.json()).catch(() => null);
    if (!r || !r.ok) return;
    const propias = r.registro;
    if (!propias.length) {
      $('tablaRegistro').innerHTML = '<p class="revision-sub">Todavía no hay verificaciones asentadas.</p>';
      return;
    }
    $('tablaRegistro').innerHTML = '<table class="registro-tabla"><thead><tr><th>Comercio</th><th>Acción</th><th>Administrador</th><th>Fecha y hora</th></tr></thead><tbody>' +
      propias.slice(0, 30).map((f) => {
        const fecha = new Date(f.momento * 1000);
        return '<tr><td>' + (f.nombre_estancia || 'N.º ' + f.estancia) + '</td><td>' + f.accion + '</td><td>' + f.superusuario + '</td><td>' +
          fecha.toLocaleDateString('es-CR') + ' ' + fecha.toLocaleTimeString('es-CR') + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  cargarRegistro();

  $('btnExportarRegistro').onclick = async () => {
    const r = await fetch('/api/v1/verificacion/exportar').then((x) => x.json()).catch(() => null);
    if (!r || !r.ok) return;
    const enlace = document.createElement('a');
    enlace.download = 'verificaciones-kbita.json';
    enlace.href = 'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(r, null, 2));
    enlace.click();
  };

  $('btnImportarRegistro').onclick = () => $('archivoImportar').click();
  $('archivoImportar').addEventListener('change', async (ev) => {
    const archivo = ev.target.files[0];
    if (!archivo) return;
    try {
      const datos = JSON.parse(await archivo.text());
      const r = await fetch('/api/v1/verificacion/importar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos),
      }).then((x) => x.json()).catch(() => null);
      if (r && r.ok) cargarRegistro();
    } catch (e) { /* archivo invalido — no pasa nada */ }
    ev.target.value = '';
  });
})();
