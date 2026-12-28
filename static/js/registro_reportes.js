// reportes del anfitrion — vistas de la estancia, reservas concretadas, canceladas y eliminadas (orden literal 2026-12-25)
(function reportesAdministrar() {
  const idEditar = new URLSearchParams(location.search).get('editar');
  if (!idEditar) return;

  const fmtDia = (iso) => {
    try {
      const f = new Date((iso || '') + 'T12:00:00');
      const M = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
      return f.getDate() + ' ' + M[f.getMonth()] + ' ' + f.getFullYear();
    } catch (e) { return iso || ''; }
  };
  const fmtMomento = (ts) => {
    if (!ts) return '';
    try {
      return new Date(ts * 1000).toLocaleString('es-CR', { timeZone: 'America/Costa_Rica', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
    } catch (e) { return ''; }
  };

  const arrancar = () => {
    const zonaH = document.getElementById('zonaHuespedes');
    const form = document.getElementById('formRegistro');
    if (!form || document.getElementById('zonaReportes')) return;

    const zona = document.createElement('div');
    zona.id = 'zonaReportes';
    zona.style.cssText = 'margin: 4px auto 14px;';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = 'display:flex; align-items:center; justify-content:center; gap:8px; width:100%; padding:13px 18px; border-radius:14px; border:1.5px solid rgba(160,125,58,0.45); background:linear-gradient(135deg, rgba(122,82,48,0.14), rgba(160,125,58,0.14)); color:inherit; font-weight:700; font-size:0.95rem; cursor:pointer; font-family:inherit;';
    btn.innerHTML = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><rect x="7" y="12" width="3" height="6"/><rect x="12" y="8" width="3" height="10"/><rect x="17" y="4" width="3" height="14"/></svg><span>Reportes</span>';
    zona.appendChild(btn);

    const panel = document.createElement('div');
    panel.id = 'panelReportes';
    panel.style.cssText = 'display:none; margin-top:10px; border:1px solid rgba(160,125,58,0.3); border-radius:16px; padding:14px; background:rgba(160,125,58,0.05);';
    zona.appendChild(panel);

    if (zonaH) zonaH.parentElement.insertBefore(zona, zonaH.nextSibling);
    else form.parentElement.insertBefore(zona, form);

    let cargado = false;
    btn.addEventListener('click', async () => {
      const abierto = panel.style.display !== 'none';
      if (abierto) { panel.style.display = 'none'; return; }
      panel.style.display = 'block';
      if (cargado) return;
      cargado = true;
      panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;opacity:0.7;margin:8px 0;">cargando reportes…</p>';
      try {
        const r = await fetch('/api/v1/estancias/' + encodeURIComponent(idEditar) + '/reportes');
        const d = await r.json();
        if (!d.ok) {
          panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;color:#a03c30;">' + (d.error || 'no se pudieron cargar') + '</p>';
          cargado = false;
          return;
        }
        pintarReportes(panel, d);
      } catch (e) {
        panel.innerHTML = '<p style="text-align:center;font-size:0.85rem;opacity:0.7;">sin conexión — intentá de nuevo</p>';
        cargado = false;
      }
    });
  };

  const seccion = (titulo, color, items, pintarItem) => {
    if (!items.length) {
      return '<div style="margin-top:12px;"><strong style="font-size:0.86rem;color:' + color + ';">' + titulo + ' (0)</strong>' +
        '<p style="font-size:0.8rem;opacity:0.65;margin:5px 0;">ninguna todavía</p></div>';
    }
    return '<div style="margin-top:12px;"><strong style="font-size:0.86rem;color:' + color + ';">' + titulo + ' (' + items.length + ')</strong>' +
      items.map(pintarItem).join('') + '</div>';
  };

  const filaRep = (h, extra) =>
    '<div style="background:var(--bg-surface,#fff);border:1px solid rgba(160,125,58,0.22);border-radius:11px;padding:9px 11px;margin-top:7px;font-size:0.82rem;">' +
    '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
    '<strong>' + (h.huesped || '') + '</strong>' +
    '<span style="opacity:0.7;">' + (h.referencia || '') + '</span></div>' +
    '<div style="margin-top:3px;opacity:0.85;">' + fmtDia(h.entrada) + ' → ' + fmtDia(h.salida) +
    (h.personas ? ' · ' + h.personas + (h.personas > 1 ? ' personas' : ' persona') : '') +
    (extra || '') + '</div></div>';

  const pintarReportes = (panel, d) => {
    panel.innerHTML =
      '<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:4px;">' +
      '<div style="flex:1;min-width:110px;text-align:center;background:linear-gradient(135deg,rgba(160,125,58,0.16),rgba(122,82,48,0.16));border-radius:12px;padding:11px 8px;">' +
      '<div style="font-size:1.4rem;font-weight:800;color:#7a5230;">' + (d.vistas || 0) + '</div>' +
      '<div style="font-size:0.75rem;opacity:0.8;">personas vieron<br>la estancia</div></div>' +
      '<div style="flex:1;min-width:110px;text-align:center;background:rgba(74,122,61,0.13);border-radius:12px;padding:11px 8px;">' +
      '<div style="font-size:1.4rem;font-weight:800;color:#4a7a3d;">' + (d.concretadas || []).length + '</div>' +
      '<div style="font-size:0.75rem;opacity:0.8;">reservas<br>concretadas</div></div>' +
      '<div style="flex:1;min-width:110px;text-align:center;background:rgba(160,60,48,0.11);border-radius:12px;padding:11px 8px;">' +
      '<div style="font-size:1.4rem;font-weight:800;color:#a03c30;">' + ((d.canceladas || []).length + (d.eliminadas || []).length) + '</div>' +
      '<div style="font-size:0.75rem;opacity:0.8;">canceladas<br>o eliminadas</div></div>' +
      '</div>' +
      seccion('Concretadas', '#4a7a3d', d.concretadas || [], (h) => filaRep(h, '')) +
      seccion('Canceladas', '#a03c30', d.canceladas || [], (h) => filaRep(h, ' · cancelada')) +
      seccion('Eliminadas', '#7a3030', d.eliminadas || [], (h) => filaRep(h, ' · eliminada el ' + fmtMomento(h.momento)));
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
