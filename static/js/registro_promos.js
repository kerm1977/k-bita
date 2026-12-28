// activador de descuentos — el porcentaje solo aparece si esta activo
(function () {
  const activo = document.getElementById('descuento_activo');
  const campo = document.getElementById('campoPorcentaje');
  if (activo && campo) {
    activo.addEventListener('change', () => {
      campo.style.display = activo.checked ? 'block' : 'none';
    });
  }
})();

// calendario de promociones del registro — el anfitrion elige dias con descuento
(function () {
  const cont = document.getElementById('promoCalendario');
  if (!cont) return;
  const lista = document.getElementById('promoLista');
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  let mesVisto = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  window._promosRegistro = window._promosRegistro || {};

  function precioNormal() {
    const campo = document.getElementById('precio_crc');
    return campo ? (parseInt(campo.value, 10) || 0) : 0;
  }

  function pintar() {
    const anno = mesVisto.getFullYear();
    const mes = mesVisto.getMonth();
    const primero = new Date(anno, mes, 1);
    const diasEnMes = new Date(anno, mes + 1, 0).getDate();
    const desface = (primero.getDay() + 6) % 7;
    let celdas = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((n) => '<div class="res-cal-dia-nombre">' + n + '</div>').join('');
    for (let i = 0; i < desface; i++) celdas += '<div class="res-dia vacio"></div>';
    for (let dia = 1; dia <= diasEnMes; dia++) {
      const f = new Date(anno, mes, dia);
      const clave = iso(f);
      let clases = 'res-dia';
      if (f < hoy) clases += ' pasado';
      if (window._promosRegistro[clave]) clases += ' en-promo';
      celdas += '<div class="' + clases + '" data-fecha="' + clave + '">' + dia + '</div>';
    }
    cont.innerHTML =
      '<div class="res-nav"><button type="button" id="promoAnt">‹</button><strong>' + MESES[mes] + ' ' + anno + '</strong><button type="button" id="promoSig">›</button></div>' +
      '<div class="res-cal">' + celdas + '</div>' +
      '<p class="nota-campo" style="margin-top:6px;">Tocá un día para ponerle precio de descuento — en verde los que ya tienen promo.</p>';
    document.getElementById('promoAnt').onclick = () => { mesVisto = new Date(anno, mes - 1, 1); pintar(); };
    document.getElementById('promoSig').onclick = () => { mesVisto = new Date(anno, mes + 1, 1); pintar(); };
    cont.querySelectorAll('.res-dia[data-fecha]').forEach((el) => {
      el.addEventListener('click', () => {
        if (el.classList.contains('pasado')) return;
        abrirModalPromo(el.dataset.fecha);
      });
    });
    pintarLista();
  }

  function abrirModalPromo(fecha) {
    const viejo = document.getElementById('modalPromo');
    if (viejo) viejo.remove();
    const actual = window._promosRegistro[fecha];
    const normal = precioNormal();
    const modal = document.createElement('div');
    modal.id = 'modalPromo';
    modal.style.cssText = 'position:fixed; inset:0; background:rgba(30,25,15,0.55); display:flex; align-items:center; justify-content:center; z-index:9999; padding:16px;';
    modal.innerHTML =
      '<div style="background:var(--bg-card,#fff); border-radius:16px; padding:20px; max-width:380px; width:100%; box-shadow:0 20px 50px rgba(0,0,0,0.3);">' +
        '<h3 style="margin:0 0 6px; font-size:1.02rem;">Descuento para el ' + fecha + '</h3>' +
        '<p style="font-size:0.86rem; color:var(--text-secondary,#8a7c68); margin:0 0 12px;">Precio normal: <strong>₡' + (normal ? normal.toLocaleString('es-CR') : '—') + '</strong> por noche' +
        (actual ? ' — este día ya tiene promo de <strong>₡' + Number(actual).toLocaleString('es-CR') + '</strong>' : '') + '</p>' +
        '<label style="font-size:0.85rem; display:block; margin-bottom:4px;">Precio con descuento en colones</label>' +
        '<input type="number" id="promoPrecioInput" min="1000" step="500" placeholder="15000" value="' + (actual || '') + '" style="width:100%; padding:9px; border:1px solid rgba(0,0,0,0.15); border-radius:8px; font-size:0.95rem; box-sizing:border-box;">' +
        '<div style="display:flex; flex-direction:column; gap:8px; margin-top:14px;">' +
          '<button type="button" id="promoGuardar" class="res-boton" style="margin:0;">Guardar descuento</button>' +
          (actual ? '<button type="button" id="promoQuitar" class="res-boton" style="margin:0; background:#a03c30;">Quitar el descuento de este día</button>' : '') +
          '<button type="button" id="promoCerrar" class="res-boton" style="margin:0; background:none; color:var(--text-secondary,#8a7c68); border:1px solid rgba(0,0,0,0.15);">Cerrar</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(modal);
    modal.querySelector('#promoCerrar').onclick = () => modal.remove();
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    modal.querySelector('#promoGuardar').onclick = () => {
      const valor = parseInt(modal.querySelector('#promoPrecioInput').value, 10);
      if (!valor || valor < 500) { modal.querySelector('#promoPrecioInput').focus(); return; }
      window._promosRegistro[fecha] = valor;
      modal.remove();
      pintar();
    };
    const quitar = modal.querySelector('#promoQuitar');
    if (quitar) quitar.onclick = () => {
      delete window._promosRegistro[fecha];
      modal.remove();
      pintar();
    };
  }

  function pintarLista() {
    const claves = Object.keys(window._promosRegistro).sort();
    if (!claves.length) {
      lista.innerHTML = '';
      return;
    }
    lista.innerHTML = '<span class="grupo-titulo" style="margin-top:8px;">Días con descuento (' + claves.length + ')</span>' +
      claves.map((f) =>
        '<div class="promo-item"><span>' + f + '</span><strong>₡' + Number(window._promosRegistro[f]).toLocaleString('es-CR') + '</strong>' +
        '<button type="button" class="promo-quitar" data-fecha="' + f + '" aria-label="quitar">×</button></div>').join('');
    lista.querySelectorAll('.promo-quitar').forEach((b) => {
      b.addEventListener('click', () => {
        delete window._promosRegistro[b.dataset.fecha];
        pintar();
      });
    });
  }

  pintar();
})();
// rangos promocionales por dia de semana — recurrentes entre dos fechas
(function () {
  window._rangosRegistro = window._rangosRegistro || [];
  const boton = document.getElementById('btnAgregarRango');
  if (!boton) return;
  const lista = document.getElementById('rangoLista');
  const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];

  function pintarRangos() {
    if (!window._rangosRegistro.length) {
      lista.innerHTML = '';
      return;
    }
    lista.innerHTML = '<span class="grupo-titulo" style="margin-top:8px;">Rangos activos (' + window._rangosRegistro.length + ')</span>' +
      window._rangosRegistro.map((r, i) =>
        '<div class="promo-item"><span>' + r.dias.map((d) => DIAS[d]).join(', ') + ' · ' + r.desde + ' → ' + r.hasta + '</span>' +
        '<strong>₡' + Number(r.precio).toLocaleString('es-CR') + '</strong>' +
        '<button type="button" class="promo-quitar" data-indice="' + i + '" aria-label="quitar">×</button></div>').join('');
    lista.querySelectorAll('.promo-quitar').forEach((b) => {
      b.addEventListener('click', () => {
        window._rangosRegistro.splice(parseInt(b.dataset.indice, 10), 1);
        pintarRangos();
      });
    });
  }

  boton.addEventListener('click', () => {
    const dias = Array.from(document.querySelectorAll('.rango-dia:checked')).map((x) => parseInt(x.value, 10));
    const desde = document.getElementById('rango_desde').value;
    const hasta = document.getElementById('rango_hasta').value;
    const precio = parseInt(document.getElementById('rango_precio').value, 10) || 0;
    if (!dias.length || !desde || !hasta || precio < 500) {
      boton.textContent = 'Faltan datos — días, fechas y precio';
      setTimeout(() => { boton.textContent = 'Agregar rango'; }, 1800);
      return;
    }
    window._rangosRegistro.push({ dias, desde, hasta, precio });
    document.querySelectorAll('.rango-dia:checked').forEach((x) => { x.checked = false; });
    document.getElementById('rango_precio').value = '';
    pintarRangos();
  });
  pintarRangos();
})();
