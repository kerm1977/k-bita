// redes sociales — input por red al marcar el boton
(function () {
  const NOMBRES = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', x: 'X (Twitter)', telegram: 'Telegram', signal: 'Signal', whatsapp: 'WhatsApp' };

  function iniciar() {
    const cont = document.getElementById('camposRedes');
    if (!cont) return;
    document.querySelectorAll('#gridRedes input[name="redes"]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const red = inp.value;
        const id = 'enlace_' + red;
        const existente = document.getElementById('wrap_' + red);
        if (inp.checked && !existente) {
          const wrap = document.createElement('div');
          wrap.className = 'campo campo-red';
          wrap.id = 'wrap_' + red;
          wrap.innerHTML = '<label for="' + id + '">Enlace de ' + NOMBRES[red] + '</label>' +
            '<input type="url" id="' + id + '" name="' + id + '" placeholder="https://..." maxlength="300">';
          cont.appendChild(wrap);
        } else if (!inp.checked && existente) {
          existente.remove();
        }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
