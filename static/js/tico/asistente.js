// dentro del modal de seccion el asistente no existe (orden 2026-12-14)
if (new URLSearchParams(location.search).get('embebido')) { /* fuera */ } else {
// asistente de registro — guia paso a paso con secciones parpadeando y tooltips con flecha
// cero CDNs: todo dibujado por la plataforma. Solo vive en la pagina de registro.
(function () {
  if (!document.getElementById('formRegistro')) return;

  const css = document.createElement('style');
  css.textContent = `
  #btnAsistente{position:fixed;bottom:92px;right:18px;z-index:960;width:56px;height:56px;border-radius:50%;border:none;background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;cursor:pointer;box-shadow:0 6px 18px rgba(122,82,48,0.4);display:flex;align-items:center;justify-content:center;transition:transform 0.15s}
  #btnAsistente:hover{transform:scale(1.07)}
  #btnAsistente .asis-saludo{position:absolute;right:64px;top:50%;transform:translateY(-50%);background:var(--bg-card,#fff);border:1px solid rgba(160,125,58,0.4);color:var(--text-primary,#333);padding:7px 13px;border-radius:12px;font-size:0.75rem;font-weight:600;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,0.12);animation:asisSaludo 4s ease forwards;pointer-events:none}
  @keyframes asisSaludo{0%{opacity:0;transform:translateY(-50%) translateX(8px)}12%{opacity:1;transform:translateY(-50%) translateX(0)}80%{opacity:1}100%{opacity:0}}
  @keyframes asisParpadeo{0%,100%{box-shadow:0 0 0 3px rgba(212,175,110,0.9),0 0 22px rgba(212,175,110,0.55)}50%{box-shadow:0 0 0 3px rgba(212,175,110,0.25),0 0 6px rgba(212,175,110,0.15)}}
  .asis-destacada{animation:asisParpadeo 1.1s ease-in-out infinite;border-radius:18px;position:relative;z-index:5}
  #asisTooltip{position:fixed;transform:none;z-index:990;width:min(330px,calc(100vw - 32px));background:rgba(255,253,248,0.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1.5px solid rgba(160,125,58,0.55);border-radius:16px;box-shadow:0 14px 40px rgba(60,45,25,0.28);padding:16px 16px 12px;font-size:0.86rem;color:var(--text-primary,#333);animation:asisFlote 2.6s ease-in-out infinite,asisDestello 3.2s ease-in-out infinite;overflow:hidden}
  @keyframes asisFlote{0%,100%{margin-top:0}50%{margin-top:-7px}}
  @keyframes asisDestello{0%,100%{box-shadow:0 14px 40px rgba(60,45,25,0.28)}50%{box-shadow:0 14px 40px rgba(60,45,25,0.28),0 0 26px rgba(212,175,55,0.55)}}
  #asisTooltip::after{content:'';position:absolute;top:-60%;left:-80%;width:45%;height:220%;background:linear-gradient(105deg,transparent,rgba(255,255,255,0.5),transparent);transform:rotate(18deg);animation:asisBrillo 3.4s ease-in-out infinite;pointer-events:none}
  @keyframes asisBrillo{0%{left:-80%}45%,100%{left:130%}}
  #asisTooltip .asis-titulo{font-weight:800;font-size:0.92rem;margin:0 0 6px;color:var(--accent-primary,#7a5230)}
  #asisTooltip .asis-texto{margin:0 0 12px;line-height:1.45}
  #asisTooltip .asis-texto em{color:var(--accent-primary,#7a5230);font-style:normal;font-weight:700}
  #asisTooltip .asis-flecha{position:absolute;width:14px;height:14px;background:inherit;border:inherit;transform:rotate(45deg)}
  #asisTooltip .asis-flecha.arriba{top:-8px;border-right:none;border-bottom:none}
  #asisTooltip .asis-flecha.abajo{bottom:-8px;border-left:none;border-top:none}
  .asis-controles{display:flex;align-items:center;gap:8px}
  .asis-controles button{border:none;cursor:pointer;font-weight:700;border-radius:999px;font-size:0.76rem;padding:7px 14px}
  .asis-siguiente{background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;flex:1}
  .asis-atras{background:rgba(122,82,48,0.1);color:var(--accent-primary,#7a5230)}
  .asis-salir{background:none;color:var(--text-secondary,#888);font-weight:600;font-size:0.72rem;padding:6px 8px;margin-left:auto}
  .asis-foco-elemento{outline:3px solid rgba(212,175,55,0.9) !important;outline-offset:2px;border-radius:12px;box-shadow:0 0 0 6px rgba(212,175,55,0.25) !important}
  .asis-progreso{font-size:0.7rem;color:var(--text-secondary,#888);font-weight:700;letter-spacing:0.5px;white-space:nowrap}
  `;
  document.head.appendChild(css);

  // el boton — a la par del chat, apilado encima
  const btn = document.createElement('button');
  btn.id = 'btnAsistente';
  btn.type = 'button';
  btn.title = 'Asistente de registro — te guío paso a paso';
  btn.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="9" r="3.4"/><path d="M6.5 20.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><path d="M5 11.5V10a7 7 0 0114 0v1.5" stroke-width="1.9"/><rect x="4" y="10.5" width="2.4" height="4" rx="1.2" fill="currentColor" stroke="none"/><rect x="17.6" y="10.5" width="2.4" height="4" rx="1.2" fill="currentColor" stroke="none"/><path d="M18.8 14.5c0 2.2-1.8 3.4-4 3.4" stroke-width="1.7"/><circle cx="13.6" cy="17.9" r="1.1" fill="currentColor" stroke="none"/></svg>';
  const saludo = document.createElement('span');
  saludo.className = 'asis-saludo';
  saludo.textContent = '¿Te guío paso a paso?';
  btn.appendChild(saludo);
  document.body.appendChild(btn);

  // encontrar la seccion por el texto de su titulo
  function seccionPorTitulo(texto) {
    const h2s = document.querySelectorAll('.registro-seccion h2, .registro-seccion h3');
    for (const h of h2s) {
      if (h.textContent.toLowerCase().includes(texto.toLowerCase())) return h.closest('.registro-seccion');
    }
    return null;
  }

  const PASOS = [
    { titulo: '¿Qué es tu alojamiento?', texto: 'Empezá seleccionando <em>qué es lo tuyo</em>: una cabina, un hotel, una cabaña, glamping… Tocá una de las tarjetas — es lo que los huéspedes usarán para filtrarte.', seccion: '¿Qué es tu alojamiento?' },
    { titulo: 'El nombre de tu comercio', texto: 'Ahora escribí <em>el nombre de tu comercio</em> tal como lo conocen tus huéspedes — es el que aparecerá grande en el mapa y en las tarjetas.', selector: '#nombre' },
    { titulo: 'Teléfono de contacto', texto: 'Tu <em>teléfono visible para huéspedes</em> — si tiene WhatsApp, te escriben directo con un toque. Sin intermediarios: la consulta llega directo a vos.', selector: '#telefono' },
    { titulo: 'Registro ante el ICT', texto: 'Si tu alojamiento está <em>registrado ante el Instituto Costarricense de Turismo</em>, marcalo — eso te da el sello de verificado que los huéspedes buscan. Si no, no pasa nada: marcá que no.', texto2: true, seccion: '¿Qué es tu alojamiento?', selector: 'input[name="ict"]' },
    { titulo: 'La descripción', texto: 'Contales qué van a vivir: <em>qué hace especial tu estancia</em>. El bosque, la vista, el desayuno, la familia que atiende — con tus palabras, como se lo contarías a un amigo.', selector: '#descripcion' },
    { titulo: 'La ubicación exacta', texto: 'Aquí va tu <em>provincia y cantón</em>, y el punto exacto en el mapa. Tocá <em>"usar mi ubicación actual"</em> si estás en el comercio, o arrastrá el pin hasta donde queda. Los enlaces de Waze y Google Maps son opcionales pero ayudan muchísimo.', seccion: '¿Dónde está?' },
    { titulo: 'Cómo llegar — opcional', texto: 'Las <em>indicaciones para tus huéspedes son opcionales</em>: si la casa cambió de color, sembraron árboles nuevos o hay un segundo piso que antes no estaba, contalo aquí. Si no, podés dejarlo vacío sin problema.', selector: '#como_llegar' },
    { titulo: 'Precios y pagos', texto: 'Tu <em>precio por noche en colones</em> — lo que ves es lo que el huésped te paga. El SINPE y las cuentas son para que te puedan adelantar la reservación.', seccion: 'Precios y pagos' },
    { titulo: 'Promociones de temporada', texto: '<em>¿Qué son las promociones temporales?</em> Son precios especiales que vos, como dueño, ponés en ciertas fechas. Ejemplo: del 1 de febrero al 1 de marzo tu noche baja de <em>₡28.000 a ₡20.000</em> — y la plataforma lo muestra solo en esas fechas. Igual con la temporada alta y la baja. Si no tenés promociones, saltá esta sección tranquilo.', seccion: 'Promociones y temporadas' },
    { titulo: 'Horario de atención', texto: 'A qué horas atendés consultas y check-in. También es <em>opcional</em>, pero los huéspedes lo agradecen para no llamarte a las 2 de la mañana.', seccion: 'Horario de atención' },
    { titulo: 'Habitaciones y camas', texto: 'Cuántas habitaciones, qué camas y para cuánta gente. Esto alimenta los filtros de búsqueda — entre más completo, <em>más fácil te encuentran</em>.', seccion: 'Habitaciones y camas' },
    { titulo: 'Servicios y accesibilidad', texto: 'Piscina, wifi, parqueo, acceso Ley 7600, pet friendly… Marcá todo lo que tengás — <em>cada tilde es un filtro que te acerca huéspedes</em> que buscan exactamente eso.', seccion: 'Servicios y accesibilidad' },
    { titulo: 'Redes sociales — opcional', texto: 'Instagram, Facebook, TikTok… <em>opcional</em>, pero quien te sigue en redes confía más rápido. Si no tenés, sin problema.', seccion: 'Redes sociales' },
    { titulo: 'Las fotos', texto: 'Las fotos venden más que mil palabras: la fachada, los cuartos, la vista, el desayuno. <em>La primera será la portada</em> de tu tarjeta.', seccion: 'Fotos de tu estancia' },
    { titulo: 'Tu cuenta de anfitrión', texto: 'Lo último e <em>indispensable</em>: con estos datos nace tu cuenta — queda creada y verificada de una vez al publicar. Si ya tenés cuenta, tocá <em>ingresá acá</em> y esta parte desaparece.', seccion: 'Tu cuenta de anfitrión' },
    { titulo: 'Publicar', texto: '¡Listo! Tocá <em>Publicar mi estancia gratis</em> y tu comercio entra en revisión — el equipo la activa rapidito. Bienvenido a la tribu.', selector: '.registro-acciones' },
  ];

  let pasoActual = -1;
  let tooltip = null;
  let destacada = null;

  function limpiar() {
    if (tooltip) { tooltip.remove(); tooltip = null; }
    if (destacada) { destacada.classList.remove('asis-destacada'); destacada = null; }
    document.querySelectorAll('.asis-foco-elemento').forEach((x) => x.classList.remove('asis-foco-elemento'));
  }

  function encontrarObjetivo(paso) {
    if (paso.selector) {
      const el = document.querySelector(paso.selector);
      if (el) return el;
    }
    if (paso.seccion) return seccionPorTitulo(paso.seccion);
    return null;
  }

  function mostrarPaso(indice) {
    limpiar();
    if (indice < 0 || indice >= PASOS.length) { pasoActual = -1; return; }
    pasoActual = indice;
    const paso = PASOS[indice];
    let objetivo = encontrarObjetivo(paso);
    if (!objetivo) {
      // la seccion no existe (ej: cuenta oculta por sesion) — saltar al siguiente
      mostrarPaso(indice + 1);
      return;
    }
    // el resaltado lo lleva la seccion completa aunque el paso apunte a un campo
    const seccion = objetivo.closest('.registro-seccion') || objetivo.closest('.registro-acciones') || objetivo;
    destacada = seccion;
    seccion.classList.add('asis-destacada');
    // el centro de atencion es el primer elemento de trabajo — jamas un borde de la seccion
    let centro = null;
    if (indice === 0) {
      centro = seccion.querySelector('.tipo-card');
    }
    if (!centro && paso.selector) {
      const campo = document.querySelector(paso.selector);
      if (campo) centro = campo.closest('label') && campo.type === 'radio' ? campo.closest('label') : campo;
    }
    if (!centro) {
      centro = seccion.querySelector('input, textarea, select, button, .tipo-card') || seccion;
    }
    centro.scrollIntoView({ behavior: 'smooth', block: 'center' });

    tooltip = document.createElement('div');
    tooltip.id = 'asisTooltip';
    const esUltimo = indice === PASOS.length - 1;
    tooltip.innerHTML =
      '<div class="asis-flecha arriba"></div>' +
      '<p class="asis-titulo">' + paso.titulo + '</p>' +
      '<p class="asis-texto">' + paso.texto + '</p>' +
      '<div class="asis-controles">' +
      '<span class="asis-progreso">' + (indice + 1) + ' de ' + PASOS.length + '</span>' +
      (indice > 0 ? '<button type="button" class="asis-atras">Atrás</button>' : '') +
      '<button type="button" class="asis-siguiente">' + (esUltimo ? 'Terminar' : 'Siguiente') + '</button>' +
      '</div>' +
      '<button type="button" class="asis-cerrar" title="Cerrar la guía">✕</button>';
    document.body.appendChild(tooltip);

    // posicionar SIN COLISION — el tooltip jamas se monta sobre la seccion de trabajo:
    // va arriba o abajo segun el espacio, y si ninguno cabe se fija al borde inferior de la pantalla.
    // la colision se verifica con rectangulos reales — no es una promesa, es una comprobacion
    setTimeout(() => {
      if (!tooltip) return;
      const rect = centro.getBoundingClientRect();
      const tH = tooltip.offsetHeight;
      const tW = tooltip.offsetWidth;
      const margen = 14;
      const ancho = window.innerWidth;

      const centroX = Math.min(Math.max(rect.left + rect.width / 2, tW / 2 + 12), ancho - tW / 2 - 12);
      let left = Math.max(12, Math.min(centroX - tW / 2, ancho - tW - 12));

      const seMonta = (top) => {
        // rectangulo del tooltip en esa posicion vs rectangulo de la seccion — interseccion real
        const tArriba = top, tAbajo = top + tH;
        const sArriba = rect.top, sAbajo = rect.bottom;
        return tAbajo > sArriba + 4 && tArriba < sAbajo - 4;
      };

      let top;
      const flecha = tooltip.querySelector('.asis-flecha');
      // candidato 1: debajo de la seccion
      let candidato = rect.bottom + margen;
      if (candidato + tH < window.innerHeight - 8 && !seMonta(candidato)) {
        top = candidato;
        flecha.className = 'asis-flecha arriba';
      } else {
        // candidato 2: arriba de la seccion
        candidato = rect.top - tH - margen;
        if (candidato > 8 && !seMonta(candidato)) {
          top = candidato;
          flecha.className = 'asis-flecha abajo';
        } else {
          // ninguno cabe sin montarse — barra fija al borde inferior, la seccion sigue libre
          top = window.innerHeight - tH - 10;
          flecha.style.display = 'none';
          // si aun asi tapara la seccion, empujamos el scroll para que la seccion quede libre arriba
          if (seMonta(top)) {
            const objetivoY = window.scrollY + rect.top - 24;
            window.scrollTo({ top: Math.max(0, objetivoY - (window.innerHeight - tH - rect.height - 40)), behavior: 'smooth' });
          }
        }
      }
      tooltip.style.top = top + 'px';
      tooltip.style.left = left + 'px';
      flecha.style.left = Math.max(20, Math.min(rect.left + rect.width / 2 - left - 7, tW - 40)) + 'px';

      // enfoque real — el cursor cae en el campo del paso, o se destaca la primera tarjeta
      document.querySelectorAll('.asis-foco-elemento').forEach((x) => x.classList.remove('asis-foco-elemento'));
      if (paso.selector) {
        const campo = document.querySelector(paso.selector);
        if (campo && (campo.tagName === 'INPUT' || campo.tagName === 'TEXTAREA' || campo.tagName === 'SELECT') && campo.type !== 'radio' && campo.type !== 'checkbox') {
          campo.classList.add('asis-foco-elemento');
          try { campo.focus({ preventScroll: true }); } catch (e) { campo.focus(); }
        }
      } else if (centro && centro !== seccion) {
        centro.classList.add('asis-foco-elemento');
      }
    }, 380);

    // avance por interaccion — la persona lee, toca la seccion y el asistente brinca solo al siguiente paso
    if (!esUltimo) {
      let avanzado = false;
      const avanzarPorUso = () => {
        if (avanzado || pasoActual !== indice) return;
        avanzado = true;
        setTimeout(() => mostrarPaso(indice + 1), 700);
      };
      seccion.addEventListener('input', avanzarPorUso, { once: true });
      seccion.addEventListener('change', avanzarPorUso, { once: true });
      // las tarjetas de tipo y los radios — un toque basta
      seccion.querySelectorAll('.tipo-card input, input[type=radio]').forEach((entrada) => {
        entrada.addEventListener('click', avanzarPorUso, { once: true });
      });
    }

    tooltip.querySelector('.asis-siguiente').addEventListener('click', () => {
      if (esUltimo) { terminarTour(); }
      else mostrarPaso(indice + 1);
    });
    const atras = tooltip.querySelector('.asis-atras');
    if (atras) atras.addEventListener('click', () => mostrarPaso(indice - 1));
    tooltip.querySelector('.asis-cerrar').addEventListener('click', () => { limpiar(); pasoActual = -1; });
  }

  function terminarTour() {
    limpiar();
    pasoActual = -1;
    document.body.classList.remove('tour-activo');
  }

  btn.addEventListener('click', () => {
    if (pasoActual >= 0) { terminarTour(); return; }
    document.body.classList.add('tour-activo');
    quitarLlamada();
    mostrarPaso(0);
  });

  // la llamada desde el boton de ayuda — parpadeo fuerte + manita señalando
  let manita = null;
  function quitarLlamada() {
    btn.classList.remove('asis-llamada');
    if (manita) { manita.remove(); manita = null; }
  }
  window.llamarAsistente = function () {
    btn.classList.add('asis-llamada');
    if (!manita) {
      manita = document.createElement('div');
      manita.id = 'manitaAsistente';
      manita.innerHTML = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#d4af37" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 2px 4px rgba(122,82,48,0.45));"><path d="M4 4l13 13" stroke-width="2.8"/><path d="M17 11v6h-6" stroke-width="2.8"/><path d="M4 4l13 13" stroke="#7a5230" stroke-width="1.2"/><path d="M17 11v6h-6" stroke="#7a5230" stroke-width="1.2"/></svg>';
      document.body.appendChild(manita);
    }
    const r = btn.getBoundingClientRect();
    manita.style.left = (r.left - 34) + 'px';
    manita.style.top = (r.top - 40) + 'px';
    btn.scrollIntoView({ behavior: 'smooth', block: 'end' });
  };

})();

}
