// boleto reimpreso — separado del checkin compartido por la regla de 350 lineas
// ============================================================================
// REIMPRESION DEL BOLETO — el mismo canvas del boleto original con su QR, para
// descargarlo en PNG o reenviarlo por whatsapp si la persona lo perdio
// (orden explicita 2026-12-19)
// ============================================================================
window._abrirBoletoReimpreso = (r, fmtFecha) => {
  const viejoB = document.getElementById('modalBoletoReimpreso');
  if (viejoB) viejoB.remove();
    const capa = document.createElement('div');
  capa.id = 'modalBoletoReimpreso';
  capa.style.cssText = 'position:fixed;inset:0;background:rgba(20,12,4,0.65);z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;';
  const caja = document.createElement('div');
  caja.style.cssText = 'background:var(--bg-surface,#fff);border-radius:18px;padding:18px;max-width:460px;width:100%;text-align:center;max-height:92vh;overflow-y:auto;';
  capa.appendChild(caja);
  document.body.appendChild(capa);
  capa.addEventListener('click', (ev) => { if (ev.target === capa) capa.remove(); });

  // el boleto identico al que recibio la persona al reservar
  const lienzo = document.createElement('canvas');
  lienzo.width = 840;
  lienzo.height = 420;
  const ctx = lienzo.getContext('2d');
  ctx.fillStyle = '#f6f0e7';
  ctx.fillRect(0, 0, 840, 420);
  const degradado = ctx.createLinearGradient(0, 0, 840, 0);
  degradado.addColorStop(0, '#a07d3a');
  degradado.addColorStop(1, '#7a5230');
  ctx.fillStyle = degradado;
  ctx.fillRect(0, 0, 840, 86);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('KÁBITA', 34, 44);
  ctx.font = '400 17px system-ui, sans-serif';
  ctx.fillText('Boleto de reservación — Kábita', 34, 70);
  ctx.strokeStyle = 'rgba(122,82,48,0.4)';
  ctx.setLineDash([7, 7]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(580, 96);
  ctx.lineTo(580, 410);
  ctx.stroke();
  ctx.setLineDash([]);
  const MESES_B = ['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];
  const fE = new Date(r.entrada + 'T12:00:00');
  const fS = new Date(r.salida + 'T12:00:00');
  ctx.fillStyle = '#2c2418';
  ctx.font = '800 26px system-ui, sans-serif';
  ctx.fillText((r.estancia || '').slice(0, 32), 34, 140);
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillStyle = '#8a7c68';
  ctx.fillText('ENTRADA', 34, 185);
  ctx.fillText('SALIDA', 250, 185);
  ctx.fillText('NOCHES', 450, 185);
  ctx.fillStyle = '#7a5230';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(fE.getDate() + ' ' + MESES_B[fE.getMonth()], 34, 216);
  ctx.fillText(fS.getDate() + ' ' + MESES_B[fS.getMonth()], 250, 216);
  ctx.fillText(String(r.noches || ''), 450, 216);
  ctx.fillStyle = '#8a7c68';
  ctx.font = '400 15px system-ui, sans-serif';
  ctx.fillText('PERSONAS', 34, 262);
  ctx.fillText('TOTAL ESTIMADO', 250, 262);
  ctx.fillStyle = '#2c2418';
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(String(r.personas || ''), 34, 293);
  if (r.precio_total) ctx.fillText('₡' + (r.precio_total || 0).toLocaleString('es-CR'), 250, 293);
  ctx.fillStyle = '#8a7c68';
  ctx.font = '400 13px system-ui, sans-serif';
  ctx.fillText('El anfitrión confirma tu estadía al recibir el comprobante por WhatsApp.', 34, 345);
  ctx.fillStyle = '#7a5230';
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('REFERENCIA', 610, 140);
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText(r.referencia, 610, 170);
  try {
    const qr = qrcode(0, 'M');
    qr.addData(r.referencia);
    qr.make();
    const modulos = qr.getModuleCount();
    const margen = 3;
    const celda = Math.max(4, Math.floor(150 / (modulos + margen * 2)));
    const lado = celda * modulos;
    const cajaQr = lado + celda * margen * 2;
    const x0 = 610 + Math.floor((180 - cajaQr) / 2) + celda * margen;
    const y0 = 196 + celda * margen;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x0 - celda * margen, y0 - celda * margen, cajaQr, cajaQr);
    ctx.fillStyle = '#2c2418';
    for (let filaQ = 0; filaQ < modulos; filaQ++) {
      for (let colQ = 0; colQ < modulos; colQ++) {
        if (qr.isDark(filaQ, colQ)) ctx.fillRect(x0 + colQ * celda, y0 + filaQ * celda, celda, celda);
      }
    }
    ctx.fillStyle = '#8a7c68';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('ESCANEÁ TU RESERVA', x0 - celda * margen, y0 + lado + celda * margen + 16);
  } catch (e) {
    ctx.fillStyle = '#8a7c68';
    ctx.font = '400 12px system-ui, sans-serif';
    ctx.fillText('presentá esta referencia al llegar', 610, 260);
  }
  ctx.font = '400 12px system-ui, sans-serif';
  ctx.fillStyle = '#8a7c68';
  ctx.fillText(fmtFecha(r.entrada) + ' — ' + fmtFecha(r.salida), 34, 390);
  ctx.fillText('kábita · costa rica', 610, 390);

  const imagen = document.createElement('img');
  imagen.src = lienzo.toDataURL('image/png');
  // el archivo queda listo desde ya — compartir exige el gesto del toque y si la
  // conversion ocurre dentro del click, el navegador lo bloquea y no adjunta nada
  let archivoBoleto = null;
  try {
    lienzo.toBlob((blob) => {
      if (blob) archivoBoleto = new File([blob], 'boleto-' + r.referencia + '.png', { type: 'image/png' });
    }, 'image/png');
  } catch (e) { archivoBoleto = null; }
  imagen.style.cssText = 'width:100%;border-radius:12px;border:1px solid rgba(140,110,70,0.3);';
  caja.appendChild(imagen);

  const filaBtn = document.createElement('div');
  filaBtn.style.cssText = 'display:flex;gap:8px;margin-top:12px;flex-wrap:wrap;';
  const btnDesc = document.createElement('button');
  btnDesc.type = 'button';
  btnDesc.textContent = 'Descargar PNG';
  btnDesc.style.cssText = 'flex:1;min-width:120px;padding:10px;border-radius:11px;border:1.5px solid rgba(160,125,58,0.5);background:transparent;color:inherit;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.84rem;';
  btnDesc.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = lienzo.toDataURL('image/png');
    a.download = 'boleto-' + r.referencia + '.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  const btnWa = document.createElement('button');
  btnWa.type = 'button';
  btnWa.textContent = 'Reenviar por WhatsApp';
  btnWa.style.cssText = 'flex:1;min-width:120px;padding:10px;border-radius:11px;border:none;background:#25d366;color:#fff;font-weight:700;cursor:pointer;font-family:inherit;font-size:0.84rem;';
  btnWa.addEventListener('click', () => {
    const telDigits = (r.huesped_telefono || '').replace(/\D/g, '');
    const telWa = telDigits.length === 8 ? '506' + telDigits : telDigits;
    const lineas = [
      'Tu boleto — ' + (r.estancia || ''),
      '',
      'Hola' + (r.huesped_nombre ? ' ' + r.huesped_nombre : '') + ', te reenviamos tu boleto de reservación:',
      'referencia ' + r.referencia,
      'entrada ' + fmtFecha(r.entrada) + ' — salida ' + fmtFecha(r.salida),
    ];
    const texto = lineas.join('\n');
    const descargarYAvisar = () => {
      // whatsapp no acepta archivos por enlace — la jugada real en pc: la imagen
      // queda copiada en el portapapeles y se pega con ctrl+v directo en el chat;
      // ademas se descarga el png por si el portapapeles falla (orden explicita 2026-12-19)
      let copiada = false;
      const abrirWhats = () => {
        const extra = copiada
          ? '\n\n(el boleto ya quedó copiado — pegalo acá mismo con Ctrl+V)'
          : '\n\n(adjuntá el boleto que se acaba de descargar: boleto-' + r.referencia + '.png)';
        window.open('https://wa.me/' + (telWa || '') + '?text=' + encodeURIComponent(texto + extra), '_blank');
      };
      const despues = () => {
        if (archivoBoleto) {
          const a = document.createElement('a');
          a.href = URL.createObjectURL(archivoBoleto);
          a.download = archivoBoleto.name;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
        }
        abrirWhats();
      };
      if (archivoBoleto && navigator.clipboard && window.ClipboardItem) {
        try {
          navigator.clipboard.write([new ClipboardItem({ 'image/png': archivoBoleto })]).then(() => {
            copiada = true;
            despues();
          }).catch(despues);
          return;
        } catch (e) { /* sin portapapeles de imagen — sigue descarga */ }
      }
      despues();
    };
    // comparticion nativa con el archivo ya listo — adjunta la imagen directo en whatsapp
    const compartir = () => {
      if (archivoBoleto && navigator.canShare && navigator.canShare({ files: [archivoBoleto] })) {
        navigator.share({ files: [archivoBoleto], text: texto, title: 'Boleto ' + r.referencia }).catch((e) => {
          if (e && e.name !== 'AbortError') descargarYAvisar();
        });
      } else {
        descargarYAvisar();
      }
    };
    if (archivoBoleto) compartir();
    else {
      try {
        lienzo.toBlob((blob) => {
          if (blob) archivoBoleto = new File([blob], 'boleto-' + r.referencia + '.png', { type: 'image/png' });
          compartir();
        }, 'image/png');
      } catch (e) { compartir(); }
    }
  });
  const btnX = document.createElement('button');
  btnX.type = 'button';
  btnX.textContent = 'Cerrar';
  btnX.style.cssText = 'flex:1;min-width:90px;padding:10px;border-radius:11px;border:none;background:transparent;color:inherit;cursor:pointer;font-family:inherit;font-size:0.84rem;opacity:0.7;';
  btnX.addEventListener('click', () => capa.remove());
  filaBtn.appendChild(btnDesc);
  filaBtn.appendChild(btnWa);
  filaBtn.appendChild(btnX);
  caja.appendChild(filaBtn);
};
