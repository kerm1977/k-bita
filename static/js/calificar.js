// calificanos — un voto por persona registrada, editable; sin sesion solo se ven las votaciones
function cablearCalificacion(idEstancia) {
    const estrellas = document.getElementById('califEstrellas');
    if (!estrellas) return;
    // sin sesion no se vota — solo se ven las votaciones
    fetch('/api/v1/yo').then((r) => r.json()).then((d) => {
      if (!d.usuario) {
        estrellas.style.display = 'none';
        const aviso = document.createElement('p');
        aviso.style.cssText = 'font-size:0.88rem; color:var(--text-secondary,#8a7c68); margin:0;';
        aviso.textContent = 'Iniciá sesión para calificar — un voto por persona, que podés subir o bajar cuando querás';
        estrellas.parentNode.insertBefore(aviso, estrellas);
        return;
      }
    }).catch(() => {});
    const botones = estrellas.querySelectorAll('button');
    botones.forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        const n = parseInt(btn.dataset.estrellas, 10);
        botones.forEach((b) => b.classList.toggle('encendida', parseInt(b.dataset.estrellas, 10) <= n));
      });
      btn.addEventListener('click', async () => {
        const n = parseInt(btn.dataset.estrellas, 10);
        const campoComentario = document.getElementById('califComentario');
        const consentCaja = document.getElementById('califConsent');
        const comentario = campoComentario ? campoComentario.value.trim() : '';
        // la doble condicion exacta: 4-5 estrellas Y comentario escrito — si no, jamas se pregunta
        if (consentCaja) consentCaja.style.display = (n >= 4 && comentario) ? 'block' : 'none';
        const publico = !!(document.getElementById('califPublico') && document.getElementById('califPublico').checked && n >= 4 && comentario);
        try {
          const resp = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/calificar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estrellas: n, comentario: comentario, publico: publico }),
          });
          const datos = await resp.json();
          if (datos.ok) {
            const c = datos.calificaciones;
            document.getElementById('califResumen').innerHTML = '<strong>' + c.promedio + '</strong> estrellas · ' + c.votos + ' votos · ' + c.likes + ' likes';
            document.getElementById('califGracias').textContent = 'Gracias por tu voto de ' + n + ' estrella' + (n > 1 ? 's' : '') + ' — eso ayuda un montón a la comunidad';
            botones.forEach((b) => b.classList.toggle('encendida', parseInt(b.dataset.estrellas, 10) <= n));
          }
        } catch (e) {
          document.getElementById('califGracias').textContent = 'Sin conexión — tu voto no se guardó';
        }
      });
    });
    estrellas.addEventListener('mouseleave', () => {
      // mantener encendidas solo las ya votadas — se recalcula en el siguiente voto
    });

    // resumen inicial — funciona aunque la estancia sea de muestra
    fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia))
      .then((r) => r.json())
      .then((d) => {
        const c = (d.estancia && d.estancia.calificaciones) || d.calificaciones;
        if (c && c.votos > 0) {
          document.getElementById('califResumen').innerHTML = '<strong>' + c.promedio + '</strong> estrellas · ' + c.votos + ' votos · ' + c.likes + ' likes';
        }
      })
      .catch(() => {});

    // la pregunta de publico reacciona en vivo — estrellas ya votadas + texto escrito
    const campoC = document.getElementById('califComentario');
    const btnEnviar = document.getElementById('btnEnviarComentario');
    const revisarTodo = () => {
      const votadas = Math.max(0, ...Array.from(botones).filter((b) => b.classList.contains('encendida')).map((b) => parseInt(b.dataset.estrellas, 10)));
      const hayTexto = campoC && campoC.value.trim().length > 0;
      const consentC = document.getElementById('califConsent');
      if (consentC) consentC.style.display = (votadas >= 4 && hayTexto) ? 'block' : 'none';
      if (btnEnviar) btnEnviar.style.display = hayTexto ? 'block' : 'none';
    };
    if (campoC) {
      campoC.addEventListener('input', revisarTodo);
    }
    botones.forEach((b) => b.addEventListener('click', () => setTimeout(revisarTodo, 30)));
    if (btnEnviar) {
      btnEnviar.addEventListener('click', async () => {
        const comentario = campoC ? campoC.value.trim() : '';
        if (!comentario) return;
        const votadas = Math.max(0, ...Array.from(botones).filter((b) => b.classList.contains('encendida')).map((b) => parseInt(b.dataset.estrellas, 10)));
        const estrellas = votadas || 0;
        const publico = !!(document.getElementById('califPublico') && document.getElementById('califPublico').checked && estrellas >= 4);
        btnEnviar.disabled = true;
        btnEnviar.textContent = 'Enviando…';
        try {
          // el comentario viaja con las estrellas ya votadas — si no hay voto aun, minimo 1 para registrar
          const resp = await fetch('/api/v1/estancias/' + encodeURIComponent(idEstancia) + '/calificar', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ estrellas: estrellas, comentario: comentario, publico: publico }),
          });
          const datos = await resp.json();
          if (datos.ok) {
            campoC.value = '';
            btnEnviar.style.display = 'none';
            const consentC2 = document.getElementById('califConsent');
            if (consentC2) consentC2.style.display = 'none';
            const gr = document.getElementById('califGracias');
            if (gr) gr.textContent = 'Tu comentario llegó al anfitrión — gracias por la retroalimentación';
          } else {
            btnEnviar.textContent = datos.error || 'Error — intentá de nuevo';
          }
        } catch (e) {
          btnEnviar.textContent = 'Sin conexión — intentá de nuevo';
        }
        btnEnviar.disabled = false;
        setTimeout(() => { btnEnviar.textContent = 'Enviar comentario'; }, 2400);
      });
    }
  }
