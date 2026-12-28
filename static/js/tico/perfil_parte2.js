// ORDEN 2026-12-21 — el modal con indices murio para siempre: el boton administrar
// abre la misma pagina de administrar tu sitio que abre el engranaje flotante,
// exactamente la misma — /registro?editar=<id>. nunca mas un indice aparte.
  lista.querySelectorAll('[data-adm]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      location.href = '/registro?editar=' + encodeURIComponent(btn.getAttribute('data-adm'));
    });
  });
  lista.querySelectorAll('[data-abrir]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const detalle = document.getElementById('detalle-' + btn.dataset.abrir);
      const abierto = detalle.style.display !== 'none';
      lista.querySelectorAll('.mi-estancia-detalle').forEach((d) => { d.style.display = 'none'; });
      detalle.style.display = abierto ? 'none' : 'block';
    });
  });

  // guardar los cambios de una estancia
  lista.querySelectorAll('.btn-guardar-estancia').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.id;
      const avisoEd = document.getElementById('aviso_ed_' + id);
      avisoEd.textContent = 'Guardando…';
      avisoEd.style.color = 'var(--text-secondary)';
      const promoTexto = document.getElementById('ed_promo_' + id).value.trim();
      const horarioTexto = document.getElementById('ed_horario_' + id).value.trim();
      const paquete = {
        telefono: document.getElementById('ed_tel_' + id).value.trim(),
        descripcion: document.getElementById('ed_desc_' + id).value.trim(),
        precio_crc: parseInt(document.getElementById('ed_precio_' + id).value || '0', 10),
      };
      if (horarioTexto) paquete.horario = { general: horarioTexto };
      if (promoTexto) paquete.promos = { temporada: promoTexto, actualizada: Date.now() };
      try {
        const res = await fetch('/api/v1/estancia/' + id + '/editar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(paquete),
        });
        const r = await res.json();
        avisoEd.textContent = r.ok ? 'Cambios guardados — ya se ven en tu página pública.' : (r.mensaje || 'No se pudo guardar.');
        avisoEd.style.color = r.ok ? '#2d6a3f' : '#a03c30';
      } catch (e) {
        avisoEd.textContent = 'Sin conexión — intentá de nuevo.';
        avisoEd.style.color = '#a03c30';
      }
    });
  });

  }

  // eliminar un comercio — cuatro confirmaciones, la ultima escribiendo ELIMINAR en mayuscula
  function modalEliminar(id, nombre) {
    const viejo = document.getElementById('modalEliminar');
    if (viejo) viejo.remove();
    const fondo = document.createElement('div');
    fondo.className = 'modal-perfil';
    fondo.id = 'modalEliminar';
    fondo.innerHTML =
      '<div class="modal-perfil-caja">' +
      '<button type="button" class="modal-perfil-x" id="xEliminar">✕</button>' +
      '<h3 style="color:#a03c30;">Eliminar ' + nombre.replace(/</g, '&lt;') + '</h3>' +
      '<div id="pasosEliminar"></div>' +
      '</div>';
    document.body.appendChild(fondo);
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
    fondo.querySelector('#xEliminar').addEventListener('click', () => fondo.remove());
    const pasos = $('pasosEliminar');

    const confirmacion = (numero, texto, continuar) => {
      pasos.innerHTML =
        '<p class="eliminar-paso-contador">confirmación ' + numero + ' de 4</p>' +
        '<p class="eliminar-texto">' + texto + '</p>' +
        '<div class="perfil-botones-fila" style="justify-content:center;">' +
        '<button type="button" class="btn-eliminar-si">Sí, continuar</button>' +
        '<button type="button" class="btn-eliminar-no">Cancelar</button>' +
        '</div>';
      pasos.querySelector('.btn-eliminar-si').addEventListener('click', continuar);
      pasos.querySelector('.btn-eliminar-no').addEventListener('click', () => fondo.remove());
    };

    confirmacion(1, '¿Estás seguro de que querés eliminar <strong>' + nombre.replace(/</g, '&lt;') + '</strong>? Esta es la primera de cuatro confirmaciones.', () => {
      confirmacion(2, '<strong>Pensalo bien:</strong> si eliminás este comercio, se pierde <strong>toda la información registrada</strong> — fotos, precios, promociones, horarios y estadísticas.', () => {
        confirmacion(3, 'Las reservaciones activas se cancelarán y el comercio desaparecerá del mapa y de las búsquedas. <strong>No hay vuelta atrás.</strong>', () => {
          pasos.innerHTML =
            '<p class="eliminar-paso-contador">confirmación 4 de 4 — la última</p>' +
            '<p class="eliminar-texto">Para confirmar la eliminación total, escribí <strong>ELIMINAR</strong> en mayúscula:</p>' +
            '<input type="text" id="txtEliminar" class="input-eliminar" placeholder="ELIMINAR" autocomplete="off">' +
            '<div class="perfil-botones-fila" style="justify-content:center;">' +
            '<button type="button" class="btn-eliminar-final" id="btnEliminarFinal" disabled>Eliminar para siempre</button>' +
            '<button type="button" class="btn-eliminar-no">Cancelar</button>' +
            '</div>' +
            '<p class="nota-campo" id="avisoEliminar"></p>';
          const txt = $('txtEliminar');
          const final = $('btnEliminarFinal');
          txt.focus();
          txt.addEventListener('input', () => { final.disabled = txt.value !== 'ELIMINAR'; });
          pasos.querySelector('.btn-eliminar-no').addEventListener('click', () => fondo.remove());
          final.addEventListener('click', async () => {
            final.disabled = true;
            $('avisoEliminar').textContent = 'Eliminando…';
            try {
              const res = await fetch('/api/v1/estancia/' + id + '/eliminar', { method: 'POST' });
              const r = await res.json();
              if (r.ok) {
                pasos.innerHTML = '<p class="eliminar-texto" style="text-align:center;">El comercio fue eliminado. Toda su información se perdió.</p>';
                setTimeout(() => window.location.reload(), 1800);
              } else {
                $('avisoEliminar').textContent = r.error || 'No se pudo eliminar.';
                final.disabled = false;
              }
            } catch (e2) {
              $('avisoEliminar').textContent = 'Sin conexión — intentá de nuevo.';
              final.disabled = false;
            }
          });
        });
      });
    });
  }

  lista.querySelectorAll('.btn-eliminar-comercio').forEach((btn) => {
    btn.addEventListener('click', () => modalEliminar(btn.dataset.id, btn.dataset.nombre));
  });

