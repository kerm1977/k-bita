// servicios — botones tocables que arman la lista ordenada en vivo
// y servicios personalizados agregables por el anfitrion
(function () {
  const NOMBRES_SERVICIO = {
    ley7600: 'Acceso Ley 7600 — discapacidad',
    senior: 'Ideal adultos mayores',
    petFriendly: 'Pet-friendly',
    adultsOnly: 'Solo adultos',
    libre_tabaco: 'Libre de tabaco',
    rampas: 'Rampas de acceso',
    bano_adaptado: 'Baño adaptado',
    parqueo_accesible: 'Parqueo accesible',
    primer_nivel: 'Habitaciones en primer nivel',
    wifi: 'Wi-Fi',
    parqueo: 'Parqueo',
    desayuno: 'Desayuno',
    piscina: 'Piscina',
    cocina: 'Cocina equipada',
    alimentacion_especial: 'Alimentación especial — celíacos, veganos',
    agua_caliente: 'Agua caliente',
    tv: 'TV / Cable',
    mirador: 'Mirador / Vista',
  };

  function nombreDe(input) {
    if (input.dataset.nombrePersonalizado) return input.dataset.nombrePersonalizado;
    return NOMBRES_SERVICIO[input.value] || input.value;
  }

  function refrescarLista() {
    const lista = document.getElementById('listaServicios');
    if (!lista) return;
    const marcados = Array.from(document.querySelectorAll('input[name="filtros"]:checked, input[name="amenidades"]:checked'));
    if (!marcados.length) {
      lista.innerHTML = '<li class="lista-vacia">Todavía no has marcado ningún servicio — tocá los botones de arriba.</li>';
      return;
    }
    lista.innerHTML = marcados.map((inp) => '<li>' + nombreDe(inp) + '</li>').join('');
  }

  // presion larga sobre etiquetas creadas por el usuario — editar o eliminar
  // (solo etiquetas personalizadas, jamas las del catalogo)
  function engancharPresionLarga(label) {
    let temporizador = null;
    const abrir = (ev) => {
      ev.preventDefault();
      abrirModalEtiqueta(label);
    };
    label.addEventListener('contextmenu', abrir);
    label.addEventListener('touchstart', () => {
      temporizador = setTimeout(() => abrirModalEtiqueta(label), 600);
    }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach((ev) => {
      label.addEventListener(ev, () => clearTimeout(temporizador), { passive: true });
    });
  }

  function abrirModalEtiqueta(label) {
    const input = label.querySelector('input');
    const nombre = input.dataset.nombrePersonalizado || input.value;
    const capa = document.createElement('div');
    capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.5);z-index:2600;display:flex;align-items:center;justify-content:center;padding:20px;';
    const caja = document.createElement('div');
    caja.style.cssText = 'background:var(--surface,#f6f0e7);border-radius:18px;padding:22px;max-width:340px;width:100%;box-shadow:0 12px 40px rgba(20,12,4,0.35);';
    caja.innerHTML = '<h3 style="margin:0 0 6px;font-family:inherit;">Etiqueta creada por vos</h3>'
      + '<p style="margin:0 0 16px;font-size:14px;opacity:0.8;">"' + nombre + '"</p>'
      + '<button type="button" class="btn-editar-etiqueta btn-whatsapp" style="width:100%;padding:11px;border-radius:12px;font-weight:600;margin-bottom:10px;">Editar contenido</button>'
      + '<button type="button" class="btn-borrar-etiqueta" style="width:100%;padding:11px;border-radius:12px;font-weight:600;border:none;background:#a4443c;color:#fff;cursor:pointer;">Eliminar etiqueta</button>'
      + '<button type="button" class="btn-cerrar-etiqueta" style="width:100%;padding:10px;margin-top:10px;border:none;background:transparent;cursor:pointer;opacity:0.7;">Cancelar</button>';
    capa.appendChild(caja);
    document.body.appendChild(capa);
    caja.querySelector('.btn-cerrar-etiqueta').addEventListener('click', () => capa.remove());
    capa.addEventListener('click', (ev) => { if (ev.target === capa) capa.remove(); });
    caja.querySelector('.btn-editar-etiqueta').addEventListener('click', () => {
      capa.remove();
      editarEtiqueta(label);
    });
    caja.querySelector('.btn-borrar-etiqueta').addEventListener('click', () => {
      capa.remove();
      confirmarBorrado(label, 1);
    });
  }

  function editarEtiqueta(label) {
    const input = label.querySelector('input');
    const actual = input.dataset.nombrePersonalizado || input.value;
    const capa = document.createElement('div');
    capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.5);z-index:2600;display:flex;align-items:center;justify-content:center;padding:20px;';
    const caja = document.createElement('div');
    caja.style.cssText = 'background:var(--surface,#f6f0e7);border-radius:18px;padding:22px;max-width:340px;width:100%;box-shadow:0 12px 40px rgba(20,12,4,0.35);';
    caja.innerHTML = '<h3 style="margin:0 0 14px;font-family:inherit;">Editar etiqueta</h3>'
      + '<input type="text" class="input-editar-etiqueta" maxlength="60" value="' + actual.replace(/"/g, '') + '" style="width:100%;padding:12px 14px;border:1.5px solid rgba(160,125,58,0.4);border-radius:12px;font-size:15px;font-family:inherit;background:var(--surface,#fff);box-sizing:border-box;margin-bottom:12px;">'
      + '<button type="button" class="btn-guardar-edicion btn-whatsapp" style="width:100%;padding:11px;border-radius:12px;font-weight:600;">Guardar</button>'
      + '<button type="button" class="btn-cerrar-edicion" style="width:100%;padding:10px;margin-top:10px;border:none;background:transparent;cursor:pointer;opacity:0.7;">Cancelar</button>';
    capa.appendChild(caja);
    document.body.appendChild(capa);
    caja.querySelector('.btn-cerrar-edicion').addEventListener('click', () => capa.remove());
    caja.querySelector('.btn-guardar-edicion').addEventListener('click', () => {
      const nuevo = caja.querySelector('.input-editar-etiqueta').value.trim();
      if (nuevo) {
        input.value = nuevo;
        input.dataset.nombrePersonalizado = nuevo;
        label.childNodes.forEach((n) => { if (n.nodeType === 3) n.remove(); });
        label.appendChild(document.createTextNode(' ' + nuevo));
        refrescarLista();
      }
      capa.remove();
    });
  }

  function confirmarBorrado(label, paso) {
    const input = label.querySelector('input');
    const nombre = input.dataset.nombrePersonalizado || input.value;
    const capa = document.createElement('div');
    capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.5);z-index:2600;display:flex;align-items:center;justify-content:center;padding:20px;';
    const caja = document.createElement('div');
    caja.style.cssText = 'background:var(--surface,#f6f0e7);border-radius:18px;padding:22px;max-width:340px;width:100%;box-shadow:0 12px 40px rgba(20,12,4,0.35);';
    const texto = paso === 1
      ? '¿Seguro que querés eliminar la etiqueta "' + nombre + '"? Esta es tu primera confirmación.'
      : '¿Completamente seguro? Esta etiqueta va a desaparecer de tu comercio — última confirmación.';
    caja.innerHTML = '<h3 style="margin:0 0 10px;font-family:inherit;">Eliminar etiqueta (' + paso + ' de 2)</h3>'
      + '<p style="margin:0 0 16px;font-size:14px;">' + texto + '</p>'
      + '<button type="button" class="btn-confirma-borrado" style="width:100%;padding:11px;border-radius:12px;font-weight:600;border:none;background:#a4443c;color:#fff;cursor:pointer;">Sí, eliminar</button>'
      + '<button type="button" class="btn-cancela-borrado" style="width:100%;padding:10px;margin-top:10px;border:none;background:transparent;cursor:pointer;opacity:0.7;">Cancelar</button>';
    capa.appendChild(caja);
    document.body.appendChild(capa);
    caja.querySelector('.btn-cancela-borrado').addEventListener('click', () => capa.remove());
    caja.querySelector('.btn-confirma-borrado').addEventListener('click', () => {
      capa.remove();
      if (paso === 1) { confirmarBorrado(label, 2); return; }
      label.remove();
      refrescarLista();
    });
  }

  function iniciar() {
    document.querySelectorAll('input[name="filtros"], input[name="amenidades"]').forEach((inp) => {
      inp.addEventListener('change', refrescarLista);
    });

    // etiquetas personalizadas por grupo — el boton revela el input,
    // y la etiqueta nueva aparece arriba del control dentro de su propio grupo
    document.querySelectorAll('.agrega-etiqueta').forEach((wrap) => {
      const grupo = wrap.dataset.grupo || 'amenidades';
      const btnAbre = wrap.querySelector('.btn-agrega-etiqueta');
      const cajaInput = wrap.querySelector('.etiqueta-input-wrap');
      const campo = wrap.querySelector('.etiqueta-texto');
      const btnAgrega = wrap.querySelector('.btn-confirma-etiqueta');
      if (!btnAbre || !cajaInput || !campo || !btnAgrega) return;
      btnAbre.addEventListener('click', () => {
        cajaInput.style.display = 'flex';
        btnAbre.style.display = 'none';
        campo.focus();
      });
      const agregar = () => {
        const texto = campo.value.trim();
        if (!texto) return;
        // el valor es el texto mismo — el nombre se guarda directo en la base de datos
        const valor = texto;
        const existe = Array.from(document.querySelectorAll('input[data-nombre-personalizado]')).some((i) => i.value.toLowerCase() === texto.toLowerCase());
        if (existe) {
          campo.value = '';
          return;
        }
        const label = document.createElement('label');
        label.className = 'check-card servicio-personalizado';
        label.innerHTML = '<input type="checkbox" name="' + grupo + '" value="' + valor + '" checked data-nombre-personalizado="' + texto.replace(/"/g, '') + '"> <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> ' + texto;
        label.querySelector('input').addEventListener('change', refrescarLista);
        engancharPresionLarga(label);
        // arriba del control agrega-tu-etiqueta, dentro del mismo grupo
        wrap.parentElement.insertBefore(label, wrap);
        campo.value = '';
        cajaInput.style.display = 'none';
        btnAbre.style.display = '';
        if (window.narra) narra('interfaz', 'etiqueta personalizada agregada en ' + grupo + ': ' + texto);
        refrescarLista();
      };
      btnAgrega.addEventListener('click', agregar);
      campo.addEventListener('keydown', (e2) => {
        if (e2.key === 'Enter') { e2.preventDefault(); agregar(); }
      });
    });

    // compatibilidad con el campo viejo si existiera en algun html cacheado
    const btn = document.getElementById('btnAgregarServicio');
    const campo = document.getElementById('servicioPersonalizado');
    if (btn && campo) {
      btn.addEventListener('click', () => {
        const texto = campo.value.trim();
        if (!texto) return;
        const valor = 'personalizado_' + texto.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40);
        if (document.querySelector('input[value="' + valor + '"]')) {
          campo.value = '';
          return;
        }
        const label = document.createElement('label');
        label.className = 'check-card servicio-personalizado';
        label.innerHTML = '<input type="checkbox" name="amenidades" value="' + valor + '" checked data-nombre-personalizado="' + texto.replace(/"/g, '') + '"> <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg> ' + texto;
        label.querySelector('input').addEventListener('change', refrescarLista);
        const grid = document.querySelectorAll('.checks-grid');
        if (grid.length) grid[grid.length - 1].appendChild(label);
        campo.value = '';
        refrescarLista();
      });
      campo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          btn.click();
        }
      });
    }
    refrescarLista();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
