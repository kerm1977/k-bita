// hero temporizado — visible un minuto, luego se esconde. el ojito lo apaga para siempre:
// con sesion la preferencia vive en el servidor (vale en cualquier dispositivo);
// sin sesion vive solo en este navegador.
(function () {
  const CLAVE = 'hero_oculto_hasta';
  const NUNCA = 'hero_nunca_mas';
  const MINUTO = 60 * 1000;
  const HORAS48 = 48 * 3600 * 1000;

  function esconder(objetivos, instantaneo) {
    objetivos.forEach((el) => {
      if (instantaneo) {
        el.style.display = 'none';
        return;
      }
      el.style.transition = 'opacity 1.2s ease, max-height 1.2s ease';
      el.style.opacity = '0';
      el.style.maxHeight = '0';
      el.style.overflow = 'hidden';
      setTimeout(() => { el.style.display = 'none'; }, 1300);
    });
  }

  function inyectarOjito(titulo, objetivos) {
    if (document.getElementById('heroOjito')) return;
    const ojo = document.createElement('button');
    ojo.type = 'button';
    ojo.id = 'heroOjito';
    ojo.setAttribute('aria-label', 'No volver a mostrar este mensaje');
    ojo.title = 'No volver a mostrar';
    ojo.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
    ojo.style.cssText = 'display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; margin-left:8px; border-radius:50%; border:1px solid rgba(122,82,48,0.25); background:none; color:var(--text-secondary,#8a7c68); cursor:pointer; vertical-align:middle; transition:all 0.2s; padding:0;';
    ojo.addEventListener('mouseenter', () => { ojo.style.color = 'var(--accent-secondary,#a07d3a)'; ojo.style.borderColor = 'var(--accent-secondary,#a07d3a)'; });
    ojo.addEventListener('mouseleave', () => { ojo.style.color = 'var(--text-secondary,#8a7c68)'; ojo.style.borderColor = 'rgba(122,82,48,0.25)'; });
    ojo.addEventListener('click', async () => {
      esconder(objetivos, false);
      localStorage.setItem(NUNCA, '1');
      try {
        const r = await fetch('/api/v1/yo');
        const d = await r.json();
        if (d.usuario) {
          // con sesion — se guarda en la cuenta del servidor y no vuelve jamas
          await fetch('/api/auth/preferencia', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ clave: 'hero_oculto', valor: 'nunca' }),
          });
        }
      } catch (e) {}
    });
    titulo.appendChild(ojo);
  }

  async function aplicar() {
    const titulo = document.querySelector('.hero-title');
    const desc = document.querySelector('.hero-desc');
    if (!titulo) return;
    const ceja = document.querySelector('.hero-eyebrow');
    const objetivos = [ceja, titulo, desc].filter(Boolean);

    // prioridad uno: el "nunca mas" — local o de la cuenta
    if (localStorage.getItem(NUNCA)) {
      esconder(objetivos, true);
      return;
    }
    let preferencias = {};
    try {
      const r = await fetch('/api/v1/yo');
      const d = await r.json();
      preferencias = d.preferencias || {};
    } catch (e) {}
    if (preferencias.hero_oculto === 'nunca') {
      esconder(objetivos, true);
      localStorage.setItem(NUNCA, '1');
      return;
    }

    const hasta = parseInt(localStorage.getItem(CLAVE) || '0', 10);
    if (hasta > Date.now()) {
      esconder(objetivos, true);
      return;
    }

    inyectarOjito(titulo, objetivos);
    setTimeout(() => {
      esconder(objetivos, false);
      localStorage.setItem(CLAVE, String(Date.now() + HORAS48));
    }, MINUTO);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', aplicar);
  else aplicar();
})();
