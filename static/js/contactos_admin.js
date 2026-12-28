// contactos_admin.js — area de Contactos: asignacion de roles y privilegios.
// Jerarquia: fundador > super ascendido > administrador > usuario.
(function () {
  const NOMBRES_PRIV = {
    contactos_agregar: 'Agregar contactos',
    contactos_bloquear: 'Bloquear contactos',
    contactos_editar: 'Editar contactos',
    contactos_eliminar: 'Eliminar contactos',
    estancias_editar: 'Editar estancias',
    estancias_eliminar: 'Eliminar estancias',
    anuncios: 'Anuncios',
  };
  const NOMBRES_ROL = { super: 'superusuario', admin: 'administrador', user: 'usuario' };
  let datos = null;

  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, (c) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }

  async function api(ruta, cuerpo) {
    const r = await fetch(ruta, {
      method: cuerpo ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
    return r.json();
  }

  function aviso(msg, malo) {
    const el = document.getElementById('contactosAviso');
    if (!el) return;
    el.textContent = msg;
    el.style.color = malo ? '#c0392b' : '#218838';
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => { el.textContent = ''; }, 4000);
  }

  function opcionesRol(c) {
    const esFundadorActor = datos.actor_es_fundador;
    const ops = [];
    const puede = (rol) => {
      if (c.fundador) return rol === 'super';
      if (esFundadorActor) return true;
      return rol !== 'super';
    };
    ['user', 'admin', 'super'].forEach((rol) => {
      if (!puede(rol)) return;
      ops.push(`<option value="${rol}"${c.rol === rol ? ' selected' : ''}>${NOMBRES_ROL[rol]}</option>`);
    });
    return ops.join('');
  }

  function tarjetaContacto(c) {
    const esFund = c.fundador;
    const corona = esFund ? ' <span title="fundador — intocable" style="color:#b8860b">♛</span>' : '';
    const apercibido = c.apercibimiento ? ` <span style="color:#c0392b;font-size:11px" title="${esc(c.apercibimiento)}">⚠ apercibido</span>` : '';
    let controles = '';
    if (!esFund) {
      controles = `<select class="cto-rol" data-u="${esc(c.usuario)}" style="font-size:12px;padding:4px 6px;border-radius:6px;border:1px solid #ccc">${opcionesRol(c)}</select>`;
    } else {
      controles = '<span style="font-size:12px;color:#b8860b">fundador — intocable</span>';
    }
    let privs = '';
    if (c.rol === 'admin') {
      privs = '<div class="cto-privs" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">'
        + datos.catalogo_privilegios.map((p) => {
            const on = c.privilegios.includes(p);
            return `<button type="button" class="cto-priv" data-u="${esc(c.usuario)}" data-p="${p}" style="font-size:11px;padding:4px 10px;border-radius:20px;border:1px solid ${on ? '#218838' : '#bbb'};background:${on ? '#e6f4ea' : '#f5f5f5'};color:${on ? '#1e7e34' : '#888'};cursor:pointer">${on ? '● ' : '○ '}${NOMBRES_PRIV[p] || p}</button>`;
          }).join('') + '</div>';
    }
    const tel = c.telefono ? ` · ${esc(c.telefono)}` : '';
    return `<div class="cto-card" style="border:1px solid #e3e3e3;border-radius:10px;padding:10px 12px;margin:8px 0;background:#fff">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap">
        <div style="min-width:0">
          <strong style="font-size:14px">${esc(c.nombre || c.usuario)}</strong>${corona}${apercibido}
          <div style="font-size:12px;color:#777">${esc(c.usuario)}${tel}</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${controles}${esFund ? '' : `
          <button type="button" class="cto-acc" data-acc="bloquear" data-u="${esc(c.usuario)}" title="bloquear/desbloquear" style="font-size:11px;padding:4px 8px;border-radius:6px;border:1px solid ${c.bloqueado ? '#c0392b' : '#bbb'};background:${c.bloqueado ? '#fdecea' : '#fff'};cursor:pointer">${c.bloqueado ? '🚫 bloqueado' : 'bloquear'}</button>
          <button type="button" class="cto-acc" data-acc="editar" data-u="${esc(c.usuario)}" style="font-size:11px;padding:4px 8px;border-radius:6px;border:1px solid #bbb;background:#fff;cursor:pointer">editar</button>
          <button type="button" class="cto-acc" data-acc="eliminar" data-u="${esc(c.usuario)}" style="font-size:11px;padding:4px 8px;border-radius:6px;border:1px solid #c0392b;color:#c0392b;background:#fff;cursor:pointer">eliminar</button>`}</div>
      </div>${privs}</div>`;
  }

  function pintar() {
    const caja = document.getElementById('contactosContenido');
    if (!caja || !datos) return;
    const grupos = { super: [], admin: [], user: [] };
    datos.contactos.forEach((c) => { (grupos[c.rol] || grupos.user).push(c); });
    let html = '';
    const bloque = (titulo, arr, color) => {
      if (!arr.length) return '';
      return `<h3 style="font-size:13px;color:${color};margin:14px 0 4px">${titulo} (${arr.length})</h3>`
        + arr.map(tarjetaContacto).join('');
    };
    html += bloque('Superusuarios', grupos.super, '#b8860b');
    html += bloque('Administradores', grupos.admin, '#2050a0');
    html += bloque('Usuarios', grupos.user, '#666');
    caja.innerHTML = html || '<p class="nota-campo">sin usuarios todavía</p>';
    caja.querySelectorAll('.cto-rol').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const r = await api('/api/admin/rol', { usuario: sel.dataset.u, rol: sel.value });
        if (r.ok) { aviso('rol actualizado'); await cargar(); }
        else { aviso(r.error || 'error', true); await cargar(); }
      });
    });
    caja.querySelectorAll('.cto-acc').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const u = btn.dataset.u;
        const acc = btn.dataset.acc;
        if (acc === 'bloquear') {
          const r = await api('/api/admin/bloquear', { usuario: u });
          if (r.ok) { aviso(r.bloqueado ? 'cuenta bloqueada' : 'cuenta desbloqueada'); await cargar(); }
          else aviso(r.error || 'error', true);
        } else if (acc === 'editar') {
          editarContacto(u);
        } else if (acc === 'eliminar') {
          confirmarEliminar(u);
        }
      });
    });
    caja.querySelectorAll('.cto-priv').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const c = datos.contactos.find((x) => x.usuario === btn.dataset.u);
        if (!c) return;
        const actuales = new Set(c.privilegios);
        if (actuales.has(btn.dataset.p)) actuales.delete(btn.dataset.p);
        else actuales.add(btn.dataset.p);
        const r = await api('/api/admin/privilegios', { usuario: btn.dataset.u, privilegios: [...actuales] });
        if (r.ok) { aviso('privilegios actualizados'); await cargar(); }
        else aviso(r.error || 'error', true);
      });
    });
  }

  async function cargar() {
    const r = await api('/api/admin/contactos');
    if (!r.ok) return;
    datos = r;
    datos.contactos.forEach((c) => { c.apercibimiento = c.apercibimiento || ''; });
    pintar();
  }

  function instalarColapso() {
    const titulo = document.getElementById('tituloContactos');
    const cuerpo = document.getElementById('cuerpoContactos');
    const chevron = document.getElementById('chevronContactos');
    if (!titulo || !cuerpo) return;
    let cargado = false;
    titulo.addEventListener('click', () => {
      const abierto = cuerpo.style.display !== 'none';
      cuerpo.style.display = abierto ? 'none' : '';
      if (chevron) chevron.classList.toggle('abierto', !abierto);
      titulo.setAttribute('aria-expanded', String(!abierto));
      if (!abierto && !cargado) { cargado = true; cargar(); }
    });
  }

  function modalSimple(titulo, inner, onOk, textoOk) {
    const m = document.createElement('div');
    m.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px';
    m.innerHTML = `<div style="background:#fff;border-radius:12px;padding:18px;max-width:380px;width:100%">
      <h3 style="margin:0 0 10px;font-size:16px">${titulo}</h3>${inner}
      <div style="display:flex;gap:8px;margin-top:14px">
        <button type="button" class="m-ok" style="flex:1;padding:9px;border:0;border-radius:8px;background:#218838;color:#fff;cursor:pointer">${textoOk || 'Guardar'}</button>
        <button type="button" class="m-x" style="flex:1;padding:9px;border:0;border-radius:8px;background:#eee;cursor:pointer">Cancelar</button>
      </div></div>`;
    document.body.appendChild(m);
    m.querySelector('.m-x').onclick = () => m.remove();
    m.querySelector('.m-ok').onclick = () => onOk(m);
    return m;
  }

  function editarContacto(u) {
    const c = datos.contactos.find((x) => x.usuario === u);
    if (!c) return;
    modalSimple('Editar contacto',
      `<label style="font-size:12px;color:#777">nombre</label>
       <input id="ed-nombre" value="${esc(c.nombre || '')}" style="width:100%;padding:8px;margin:2px 0 8px;border:1px solid #ccc;border-radius:6px;box-sizing:border-box">
       <label style="font-size:12px;color:#777">teléfono</label>
       <input id="ed-tel" value="${esc(c.telefono || '')}" style="width:100%;padding:8px;margin:2px 0;border:1px solid #ccc;border-radius:6px;box-sizing:border-box">`,
      async (m) => {
        const r = await api('/api/admin/editar_contacto', {
          usuario: u,
          nombre: m.querySelector('#ed-nombre').value,
          telefono: m.querySelector('#ed-tel').value,
        });
        if (r.ok) { m.remove(); aviso('contacto actualizado'); await cargar(); }
        else aviso(r.error || 'error', true);
      });
  }

  function confirmarEliminar(u) {
    modalSimple('¿Eliminar esta cuenta?',
      `<p style="font-size:13px;color:#444;margin:0">Vas a eliminar <strong>${esc(u)}</strong> del todo. Esta acción no se puede deshacer.</p>`,
      (m) => {
        m.remove();
        modalSimple('Confirmación final',
          `<p style="font-size:13px;color:#c0392b;margin:0">¿Seguro? Se borra la cuenta de <strong>${esc(u)}</strong> permanentemente.</p>`,
          async (m2) => {
            const r = await api('/api/admin/eliminar', { usuario: u });
            if (r.ok) { m2.remove(); aviso('cuenta eliminada'); await cargar(); }
            else { m2.remove(); aviso(r.error || 'error', true); }
          }, 'Sí, eliminar');
      }, 'Continuar');
  }

  window.contactosAdmin = {
    mostrar() {
      const sec = document.getElementById('seccionContactos');
      if (sec) sec.style.display = '';
      instalarColapso();
    },
  };
})();
