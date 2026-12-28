// ============================================================================
// BLINDAJE — ORDEN DIRECTA DE KENNETH (2026-12-18)
// Sistema de verificacion de comercios — PROHIBIDO modificar, mover o eliminar
// cualquier parte de este archivo. Cualquier cambio requiere orden explicita.
// ============================================================================
// verificado_modal.js — el modal del escudito verde: mensaje editable por la
// administracion, igual en home que en el detalle (orden 2026-12-18)
(function () {
  let mensajeCache = null;

  async function textoEscudo() {
    if (mensajeCache) return mensajeCache;
    const defecto = 'Kábita Costa Rica hace constar que los administradores tuvieron la oportunidad de verificar que esta estancia es real y es de confianza.';
    try {
      const r = await fetch('/api/v1/verificacion/mensajes').then((x) => x.json());
      mensajeCache = (r && r.escudo) || defecto;
    } catch (e) {
      mensajeCache = defecto;
    }
    return mensajeCache;
  }

  window.modalVerificado = async function (nombre) {
    const viejo = document.getElementById('modalEscudoVerde');
    if (viejo) viejo.remove();
    const texto = await textoEscudo();
    const fondo = document.createElement('div');
    fondo.id = 'modalEscudoVerde';
    fondo.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.5);display:flex;align-items:center;justify-content:center;z-index:9999;padding:18px;';
    fondo.innerHTML =
      '<div style="background:var(--surface,#fff);border-radius:20px;padding:26px;max-width:400px;width:100%;box-shadow:0 12px 44px rgba(20,12,4,0.3);text-align:center;">' +
      '<div style="width:52px;height:52px;border-radius:50%;background:#2d8a4e;color:#fff;display:inline-flex;align-items:center;justify-content:center;margin-bottom:12px;">' +
      '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/></svg>' +
      '</div>' +
      '<h3 style="margin:0 0 8px;font-size:1.05rem;color:var(--text-primary,#2c2418);">Comercio verificado</h3>' +
      (nombre ? '<p style="margin:0 0 8px;font-weight:800;color:#2d8a4e;font-size:0.95rem;">' + nombre.replace(/</g, '&lt;') + '</p>' : '') +
      '<p style="margin:0;font-size:0.9rem;color:var(--text-secondary,#8a7c68);line-height:1.55;">' + texto.replace(/</g, '&lt;') + '</p>' +
      '<button type="button" id="btnCierraEscudo" style="margin-top:16px;padding:10px 26px;border-radius:999px;border:none;background:#2d8a4e;color:#fff;font-weight:800;font-family:inherit;cursor:pointer;font-size:0.9rem;">Entendido</button>' +
      '</div>';
    document.body.appendChild(fondo);
    fondo.querySelector('#btnCierraEscudo').onclick = () => fondo.remove();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) fondo.remove(); });
  };
})();
