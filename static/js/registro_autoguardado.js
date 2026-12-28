// autoguardado del formulario de registro en IndexedDB — orden 2026-12-14
// cada cambio se guarda local; si la pagina se cierra o se sale, al volver todo sigue ahi.
// solo se sube a la base de datos cuando la persona pulsa "publicar mi estancia gratis".
// se limpia el borrador cuando la publicacion es exitosa (gancho window._limpiarBorradorRegistro).
(function () {
  const CLAVE = 'registro_borrador';
  const form = document.getElementById('formRegistro');
  if (!form || typeof AlmacenLocal === 'undefined') return;

  function serializar() {
    const datos = { campos: {}, fotos: null, cuentas: null };
    const procesados = {};
    form.querySelectorAll('input[name], select[name], textarea[name]').forEach((el) => {
      const n = el.name;
      if (!n || el.type === 'file') return;
      if (el.type === 'radio') {
        if (procesados[n]) return;
        procesados[n] = true;
        const marcado = form.querySelector('input[name="' + n + '"]:checked');
        datos.campos[n] = { tipo: 'radio', valor: marcado ? marcado.value : null };
        return;
      }
      if (el.type === 'checkbox') {
        if (procesados[n]) return;
        procesados[n] = true;
        const marcados = Array.from(form.querySelectorAll('input[name="' + n + '"]:checked')).map((c) => c.value);
        datos.campos[n] = { tipo: 'checkboxes', valor: marcados };
        return;
      }
      datos.campos[n] = { tipo: 'valor', valor: el.value };
    });
    try {
      if (typeof fotosBase64 !== 'undefined' && fotosBase64.length) datos.fotos = fotosBase64.slice();
    } catch (e) {}
    if (window._cuentasRegistro && window._cuentasRegistro.length) {
      datos.cuentas = window._cuentasRegistro.map((c) => ({ banco: c.banco, numero: c.numero, titular: c.titular, moneda: c.moneda }));
    }
    return datos;
  }

  let temporizador = null;
  function guardarPronto() {
    if (temporizador) clearTimeout(temporizador);
    temporizador = setTimeout(async () => {
      try {
        await AlmacenLocal.init();
        await AlmacenLocal.guardar(CLAVE, serializar());
      } catch (e) {}
    }, 700);
  }

  function disparar(el, evento) {
    el.dispatchEvent(new Event(evento, { bubbles: true }));
  }

  async function restaurar() {
    try {
      await AlmacenLocal.init();
      const datos = await AlmacenLocal.leer(CLAVE);
      if (!datos || !datos.campos) return;
      Object.keys(datos.campos).forEach((n) => {
        const item = datos.campos[n];
        if (!item) return;
        if (item.tipo === 'valor') {
          const el = form.querySelector('[name="' + n + '"]');
          if (el && el.type !== 'file' && el.value !== item.valor) {
            el.value = item.valor;
            disparar(el, 'input');
            disparar(el, 'change');
          }
        } else if (item.tipo === 'radio' && item.valor != null) {
          const opciones = form.querySelectorAll('input[name="' + n + '"]');
          opciones.forEach((el) => {
            if (el.value === item.valor && !el.checked) {
              el.checked = true;
              disparar(el, 'change');
            }
          });
        } else if (item.tipo === 'checkboxes') {
          form.querySelectorAll('input[name="' + n + '"]').forEach((el) => {
            const debeEstar = item.valor.indexOf(el.value) >= 0;
            if (el.checked !== debeEstar) {
              el.checked = debeEstar;
              disparar(el, 'change');
            }
          });
        }
      });
      if (datos.cuentas && window._cuentasRegistro) {
        datos.cuentas.forEach((c) => window._cuentasRegistro.push(c));
        if (typeof window._renderCuentasRegistro === 'function') window._renderCuentasRegistro();
      }
      if (datos.fotos && typeof fotosBase64 !== 'undefined' && typeof pintarPrevias === 'function') {
        datos.fotos.forEach((f) => fotosBase64.push(f));
        pintarPrevias();
      }
    } catch (e) {}
  }

  window._limpiarBorradorRegistro = async function () {
    try {
      await AlmacenLocal.init();
      await AlmacenLocal.guardar(CLAVE, null);
    } catch (e) {}
  };

  form.addEventListener('input', guardarPronto, true);
  form.addEventListener('change', guardarPronto, true);
  form.addEventListener('click', guardarPronto, true);

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', restaurar);
  } else {
    restaurar();
  }
})();
