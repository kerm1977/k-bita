// horario semanal — dia por dia con apertura, cierre o cerrado
(function () {
  const DIAS = [
    ['lunes', 'Lunes'], ['martes', 'Martes'], ['miercoles', 'Miércoles'],
    ['jueves', 'Jueves'], ['viernes', 'Viernes'], ['sabado', 'Sábado'], ['domingo', 'Domingo'],
  ];

  function construir() {
    const cont = document.getElementById('horarioSemana');
    if (!cont) return;
    cont.innerHTML = DIAS.map(([clave, nombre]) => {
      const finSemana = clave === 'sabado' || clave === 'domingo';
      return '<div class="dia-horario' + (finSemana ? ' dia-cerrado' : '') + '" data-dia="' + clave + '">' +
        '<div class="dia-nombre">' + nombre + ' <span class="dia-flag-cerrado">cerrado</span></div>' +
        '<label class="dia-toggle"><input type="checkbox" name="dia_' + clave + '" ' + (finSemana ? '' : 'checked') + '> <span class="dia-estado">' + (finSemana ? 'cerrado' : 'abierto') + '</span></label>' +
        '<div class="dia-horas" style="display:' + (finSemana ? 'none' : 'flex') + '">' +
        '<input type="time" name="apertura_' + clave + '" value="08:00" aria-label="apertura ' + nombre + '">' +
        '<span class="dia-sep">a</span>' +
        '<input type="time" name="cierre_' + clave + '" value="18:00" aria-label="cierre ' + nombre + '">' +
        '</div></div>';
    }).join('');

    cont.querySelectorAll('.dia-toggle input').forEach((chk) => {
      chk.addEventListener('change', () => {
        const fila = chk.closest('.dia-horario');
        const horas = fila.querySelector('.dia-horas');
        const estado = fila.querySelector('.dia-estado');
        horas.style.display = chk.checked ? 'flex' : 'none';
        estado.textContent = chk.checked ? 'abierto' : 'cerrado';
        fila.classList.toggle('dia-cerrado', !chk.checked);
      });
    });
  }

  // los dias por separado solo aparecen con "personalizado" — la vista no se satura.
  // 24 horas o 365 dias tapan el personalizado porque ya esta abierto siempre
  function cablearDisponibilidad() {
    const cajas = document.querySelectorAll('input[name="disponibilidad"]');
    const cont = document.getElementById('horarioSemana');
    const nota = document.getElementById('notaHorario');
    if (!cajas.length || !cont) return;
    function revisar() {
      // abierto 24/7 es un solo boton fusionado — mientras este activo el
      // personalizado queda deshabilitado porque no tiene sentido (orden 2026-12-20)
      const siempre = Array.from(cajas).some((c) => c.checked && c.value.indexOf('24/7') !== -1);
      const cajaPersonalizado = Array.from(cajas).find((c) => c.value === 'personalizado');
      if (cajaPersonalizado) {
        cajaPersonalizado.disabled = siempre;
        const tarjeta = cajaPersonalizado.closest('.check-card');
        if (tarjeta) {
          tarjeta.style.opacity = siempre ? '0.45' : '';
          tarjeta.style.pointerEvents = siempre ? 'none' : '';
        }
        if (siempre) cajaPersonalizado.checked = false;
      }
      const personalizado = Array.from(cajas).some((c) => c.checked && c.value === 'personalizado');
      const mostrarDias = personalizado && !siempre;
      cont.style.display = mostrarDias ? '' : 'none';
      if (nota) {
        nota.style.display = mostrarDias ? '' : 'none';
        nota.textContent = 'Configurá cada día por separado — si un día no abrís, marcá "cerrado".';
      }
      // si elige 24h o 365 el personalizado se apaga solo — no tienen sentido juntos
      if (siempre && personalizado) {
        if (cajaPersonalizado) {
          cajaPersonalizado.checked = false;
          cont.style.display = 'none';
          if (nota) nota.style.display = 'none';
        }
      }
      // y al reves: si marca personalizado, el 24/7 se apaga — uno manda
      if (personalizado && !siempre) {
        cajas.forEach((c) => {
          if (c.value.indexOf('24/7') !== -1 && c.checked) c.checked = false;
        });
      }
    }
    cajas.forEach((c) => c.addEventListener('change', revisar));
    revisar();
  }

  function iniciar() {
    construir();
    cablearDisponibilidad();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

/* fechas especiales personalizadas */
var especialesFechas = [];

function renderEspeciales() {
  var lista = document.getElementById('listaEspeciales');
  if (!lista) return;
  lista.innerHTML = '';
  var tiposTxt = { cerrado: 'Cerrado', mantenimiento: 'Mantenimiento', medio: 'Medio servicio', limitada: 'Afluencia limitada' };
  especialesFechas.forEach(function (esp, i) {
    var li = document.createElement('li');
    li.innerHTML = '<strong>' + esp.fecha + '</strong> · ' + (tiposTxt[esp.tipo] || esp.tipo) + (esp.nota ? ' — ' + esp.nota : '') +
      ' <button type="button" class="esp-quitar" data-i="' + i + '" aria-label="Quitar">×</button>';
    lista.appendChild(li);
  });
  lista.querySelectorAll('.esp-quitar').forEach(function (btn) {
    btn.addEventListener('click', function () {
      especialesFechas.splice(parseInt(btn.dataset.i, 10), 1);
      renderEspeciales();
    });
  });
}

function initEspeciales() {
  var btn = document.getElementById('btnEspAgregar');
  if (!btn) return;
  btn.addEventListener('click', function () {
    var fecha = document.getElementById('espFecha').value;
    if (!fecha) return;
    especialesFechas.push({
      fecha: fecha,
      tipo: document.getElementById('espTipo').value,
      nota: document.getElementById('espNota').value.trim()
    });
    document.getElementById('espFecha').value = '';
    document.getElementById('espNota').value = '';
    renderEspeciales();
  });
}
