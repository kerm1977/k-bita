// escaner de check-in QR — la camara lee el boleto y el panel compartido
// (checkin_compartido.js) muestra la reserva con la asignacion (orden 2026-12-19)
(function escanerCheckin() {
  const abrirEscaner = async () => {
    const viejoS = document.getElementById('modalEscanerQr');
    if (viejoS) viejoS.remove();
    const fondo = document.createElement('div');
    fondo.id = 'modalEscanerQr';
    fondo.className = 'modal-backdrop open';
    fondo.innerHTML =
      '<div class="modal-card" style="max-width:420px;">' +
      '<div style="background:linear-gradient(135deg,#3d2f1e,#6b4e2a);color:#fff;padding:16px 20px;border-radius:20px 20px 0 0;">' +
      '<h3 style="margin:0;font-size:1.05rem;">Escanear boleto del huésped</h3>' +
      '</div>' +
      '<div class="modal-content" style="padding:18px 20px;">' +
      '<div id="zonaCamaraQr" style="border-radius:14px;overflow:hidden;background:#1a120a;aspect-ratio:4/3;display:flex;align-items:center;justify-content:center;color:#d9b878;font-size:0.85rem;margin-bottom:12px;">activando cámara…</div>' +
      '<p id="avisoEscanerQr" class="nota-campo" style="min-height:1.1em;text-align:center;"></p>' +
      '<div style="display:flex;gap:8px;align-items:center;">' +
      '<input type="text" id="refManualQr" placeholder="o escribí la referencia — CE-…" style="flex:1;padding:10px 12px;border-radius:10px;border:1px solid rgba(140,110,70,0.35);background:rgba(255,255,255,0.06);color:inherit;text-transform:uppercase;" maxlength="20">' +
      '<button type="button" id="btnRefManualQr" class="btn-reserve" style="padding:10px 16px;width:auto;">Ver</button>' +
      '</div>' +
      '<button type="button" id="btnCerrarEscanerQr" style="width:100%;padding:10px;margin-top:12px;border:none;background:transparent;cursor:pointer;opacity:0.7;font-family:inherit;font-size:0.85rem;">Cerrar</button>' +
      '</div></div>';
    document.body.appendChild(fondo);
    const aviso = fondo.querySelector('#avisoEscanerQr');
    fondo.querySelector('#btnCerrarEscanerQr').onclick = () => window._cerrarEscanerQr();
    fondo.addEventListener('click', (ev) => { if (ev.target === fondo) window._cerrarEscanerQr(); });
    fondo.querySelector('#btnRefManualQr').onclick = () => {
      const ref = fondo.querySelector('#refManualQr').value;
      if (ref.trim()) window._consultarReferenciaQr(ref, aviso);
    };
    fondo.querySelector('#refManualQr').addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        const ref = ev.target.value;
        if (ref.trim()) window._consultarReferenciaQr(ref, aviso);
      }
    });

    // camara + lector de codigos — jsqr empacado en la app lee en cualquier navegador,
    // el lector nativo se usa si existe porque es mas rapido (orden 2026-12-19: siempre funciona)
    const zona = fondo.querySelector('#zonaCamaraQr');
    const detectorNativo = ('BarcodeDetector' in window) ? new BarcodeDetector({ formats: ['qr_code'] }) : null;
    if (!detectorNativo && typeof jsQR === 'undefined') {
      zona.textContent = 'no se pudo cargar el lector — usá la referencia manual';
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const video = document.createElement('video');
      video.style.cssText = 'width:100%;height:100%;object-fit:cover;';
      video.setAttribute('playsinline', '');
      video.srcObject = stream;
      zona.textContent = '';
      zona.appendChild(video);
      await video.play();
      let viva = true;
      const leer = async () => {
        if (!viva || !document.getElementById('modalEscanerQr')) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        try {
          let texto = '';
          if (detectorNativo) {
            const codigos = await detectorNativo.detect(video);
            if (codigos.length) texto = (codigos[0].rawValue || '').trim();
          } else if (typeof jsQR !== 'undefined' && video.videoWidth) {
            if (!leer._lienzo) {
              leer._lienzo = document.createElement('canvas');
              leer._ctx = leer._lienzo.getContext('2d', { willReadFrequently: true });
            }
            leer._lienzo.width = video.videoWidth;
            leer._lienzo.height = video.videoHeight;
            leer._ctx.drawImage(video, 0, 0);
            const imagen = leer._ctx.getImageData(0, 0, leer._lienzo.width, leer._lienzo.height);
            const hallado = jsQR(imagen.data, imagen.width, imagen.height, { inversionAttempts: 'dontInvert' });
            if (hallado && hallado.data) texto = hallado.data.trim();
          }
          if (texto) {
            viva = false;
            stream.getTracks().forEach((tr) => tr.stop());
            window._consultarReferenciaQr(texto, aviso);
            return;
          }
        } catch (e) {}
        setTimeout(leer, 350);
      };
      leer();
    } catch (e) {
      zona.textContent = 'sin acceso a la cámara — usá la referencia manual';
    }
  };

  // cablear el boton sagrado del qr — aparece cuando el boton existe en el dom
  const cablearBoton = () => {
    const btn = document.getElementById('btnQrFlotante');
    if (btn && !btn.dataset.escanerCableado) {
      btn.dataset.escanerCableado = '1';
      btn.addEventListener('click', abrirEscaner);
    }
  };
  cablearBoton();
  new MutationObserver(cablearBoton).observe(document.body, { childList: true, subtree: true });

})();
