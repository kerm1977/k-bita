// ============ logo — editor con arrastre X/Y y zoom, re-editable tocando el logo ============
  const pintarLogo = (ruta) => {
    if (ruta) {
      $('dashLogoHero').src = ruta + '?v=' + Date.now();
      $('dashLogoHero').style.display = '';
      $('logoHeroVacio').style.display = 'none';
    }
  };
  pintarLogo(datosPerfil.datos.logo);

  const editor = {
    x: 0, y: 0, zoom: 1, base: 1, arrastrando: false, sx: 0, sy: 0,
  };

  function aplicarTransformacion() {
    $('editorImagen').style.transform = 'translate(' + editor.x + 'px, ' + editor.y + 'px) scale(' + (editor.base * editor.zoom) + ')';
  }

  function abrirEditorLogo(fuente) {
    const img = $('editorImagen');
    img.onload = () => {
      const lado = $('editorLienzo').clientWidth;
      editor.base = Math.max(lado / img.naturalWidth, lado / img.naturalHeight);
      editor.zoom = 1;
      editor.x = (lado - img.naturalWidth * editor.base) / 2;
      editor.y = (lado - img.naturalHeight * editor.base) / 2;
      $('editorZoom').value = 100;
      img.style.transformOrigin = '0 0';
      aplicarTransformacion();
      $('avisoLogo').textContent = '';
      abrirModal('modalEditorLogo');
    };
    // si la imagen anterior esta rota o no existe en este servidor, el editor abre igual
    // con la invitacion a elegir otra — jamas un clic muerto (reparacion 2026-12-21)
    img.onerror = () => {
      img.removeAttribute('src');
      $('avisoLogo').textContent = 'Tu logo anterior no se encontró en este servidor — elegí la imagen de nuevo con el botón de abajo.';
      abrirModal('modalEditorLogo');
    };
    img.src = fuente;
  }

  $('logoHero').addEventListener('click', () => {
    if (datosPerfil.datos.logo) {
      abrirEditorLogo(datosPerfil.datos.logo);
    } else {
      $('archivoLogo').click();
    }
  });

  $('archivoLogo').addEventListener('change', (ev) => {
    const archivo = ev.target.files[0];
    ev.target.value = '';
    if (!archivo) return;
    if (archivo.size > 8 * 1024 * 1024) {
      const avisoF = document.createElement('div');
      avisoF.className = 'aviso-flotante-tema';
      avisoF.textContent = 'La imagen es demasiado pesada — elegí una de menos de 8 MB.';
      document.body.appendChild(avisoF);
      setTimeout(() => avisoF.classList.add('visible'), 30);
      setTimeout(() => { avisoF.classList.remove('visible'); setTimeout(() => avisoF.remove(), 400); }, 3200);
      return;
    }
    const lector = new FileReader();
    lector.onload = () => abrirEditorLogo(lector.result);
    lector.readAsDataURL(archivo);
  });

  const iniciarArrastre = (cx, cy) => { editor.arrastrando = true; editor.sx = cx - editor.x; editor.sy = cy - editor.y; };
  const moverArrastre = (cx, cy) => {
    if (!editor.arrastrando) return;
    editor.x = cx - editor.sx;
    editor.y = cy - editor.sy;
    aplicarTransformacion();
  };
  document.addEventListener('mousedown', (ev) => {
    if ($('modalEditorLogo').style.display !== 'none' && (ev.target === $('editorImagen') || ev.target.classList.contains('editor-mascara'))) {
      ev.preventDefault();
      iniciarArrastre(ev.clientX, ev.clientY);
    }
  });
  document.addEventListener('mousemove', (ev) => moverArrastre(ev.clientX, ev.clientY));
  document.addEventListener('mouseup', () => { editor.arrastrando = false; });
  document.addEventListener('touchstart', (ev) => {
    if ($('modalEditorLogo').style.display !== 'none' && (ev.target === $('editorImagen') || ev.target.classList.contains('editor-mascara'))) {
      iniciarArrastre(ev.touches[0].clientX, ev.touches[0].clientY);
    }
  }, { passive: true });
  document.addEventListener('touchmove', (ev) => {
    if (editor.arrastrando) {
      ev.preventDefault();
      moverArrastre(ev.touches[0].clientX, ev.touches[0].clientY);
    }
  }, { passive: false });
  document.addEventListener('touchend', () => { editor.arrastrando = false; });

  $('btnElegirImagen').addEventListener('click', () => $('archivoLogo').click());

  $('editorZoom').addEventListener('input', () => {
    const antes = editor.zoom;
    editor.zoom = parseInt($('editorZoom').value, 10) / 100;
    const lado = $('editorLienzo').clientWidth;
    const factor = editor.zoom / antes;
    editor.x = lado / 2 - (lado / 2 - editor.x) * factor;
    editor.y = lado / 2 - (lado / 2 - editor.y) * factor;
    aplicarTransformacion();
  });

  $('btnGuardarLogo').addEventListener('click', async () => {
    const img = $('editorImagen');
    const lado = $('editorLienzo').clientWidth;
    const escalaTotal = editor.base * editor.zoom;
    const ladoRecorte = lado / escalaTotal;
    // el circulo guia es el 96% centrado — el recorte sale de ese cuadrado exacto
    // para que lo que se ve dentro del aro sea lo que queda de logo
    const recorteFinal = ladoRecorte * 0.96;
    const ajusteCentro = (ladoRecorte - recorteFinal) / 2;
    const sx = Math.max(0, -editor.x / escalaTotal) + ajusteCentro;
    const sy = Math.max(0, -editor.y / escalaTotal) + ajusteCentro;
    const lienzoFinal = document.createElement('canvas');
    lienzoFinal.width = 500;
    lienzoFinal.height = 500;
    lienzoFinal.getContext('2d').drawImage(img, sx, sy, recorteFinal, recorteFinal, 0, 0, 500, 500);
    const datosUrl = lienzoFinal.toDataURL('image/webp', 0.85);
    $('avisoLogo').textContent = 'Guardando…';
    try {
      const res = await fetch('/api/v1/perfil/logo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imagen: datosUrl }),
      });
      const r = await res.json();
      if (r.ok) {
        datosPerfil.datos.logo = r.logo;
        pintarLogo(r.logo);
        cerrarModal('modalEditorLogo');
      } else {
        $('avisoLogo').textContent = r.mensaje || 'No se pudo guardar.';
      }
    } catch (e) {
      $('avisoLogo').textContent = 'Sin conexión — intentá de nuevo.';
    }
  });

