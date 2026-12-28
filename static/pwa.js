// PWA — La Matriz: service worker + boton redondo de instalacion + permisos completos.
// Autocontenido: crea su propio boton sin depender del HTML de la app.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function(){
    navigator.serviceWorker.register('sw.js').catch(function(){});
  });
}

// --- android: si no estas en chrome, la pagina se abre sola en chrome para instalar (orden literal 2026-12-25) ---
(function(){
  function esAndroid(){ return /android/i.test(navigator.userAgent || ''); }
  function esChrome(){
    var ua = navigator.userAgent || '';
    return /chrome\//i.test(ua) && !/edg\//i.test(ua) && !/opr\//i.test(ua) && !/samsungbrowser/i.test(ua) && !/firefox/i.test(ua);
  }
  function yaInstalada2(){
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }
  if (esAndroid() && !esChrome() && !yaInstalada2()){
    // intent de android: abre esta misma url directo en google chrome sin pasos del usuario
    var urlSin = location.href.replace(/^https?:\/\//, '');
    var intento = 'intent://' + urlSin + '#Intent;scheme=' + location.protocol.replace(':','') + ';package=com.android.chrome;end';
    setTimeout(function(){ window.location.href = intento; }, 600);
  }
})();

// --- boton redondo de instalar: arriba a la izquierda, se oculta al instalarse ---
(function(){
  var promptInstalacion = null;

  function yaInstalada(){
    return window.matchMedia('(display-mode: standalone)').matches ||
           window.navigator.standalone === true;
  }

  function crearBoton(){
    if (window.Capacitor) return; // en APK la app ya esta instalada — el boton no aplica
    if (document.getElementById('pwa-instalar-btn')) return;
    if (yaInstalada()) return;
    var b = document.createElement('button');
    b.id = 'pwa-instalar-btn';
    b.title = 'Instalar PWA en Google Chrome';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/></svg>';
    b.style.cssText = 'position:fixed;top:14px;left:14px;z-index:99999;width:46px;height:46px;' +
      'border-radius:50%;border:none;cursor:pointer;background:#f97316;color:#fff;' +
      'display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,.25);' +
      'transition:transform .15s ease,box-shadow .15s ease;';
    b.onmouseenter = function(){ b.style.transform = 'scale(1.08)'; };
    b.onmouseleave = function(){ b.style.transform = 'scale(1)'; };
    b.onclick = instalar;
    document.body.appendChild(b);
  }

  function ocultarBoton(){
    var b = document.getElementById('pwa-instalar-btn');
    if (b) b.remove();
  }

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    promptInstalacion = e;
    crearBoton();
    // android+chrome: el instalador se ofrece solo, sin que el usuario busque nada (orden literal 2026-12-25)
    if (/android/i.test(navigator.userAgent || '') && !yaInstalada()){
      setTimeout(function(){ if (promptInstalacion) instalar(); }, 2500);
    }
  });

  window.addEventListener('appinstalled', function(){
    promptInstalacion = null;
    ocultarBoton();  // apenas instalada se oculta — orden del usuario
  });

  async function instalar(){
    if (promptInstalacion){
      // un solo toque — el dialogo nativo de android aparece directo, sin paso a paso (orden literal 2026-12-21)
      promptInstalacion.prompt();
      var eleccion = null;
      try { eleccion = await promptInstalacion.userChoice; } catch(e){}
      promptInstalacion = null;
      if (eleccion && eleccion.outcome === 'accepted'){
        ocultarBoton();
        solicitarPermisos();
      }
      return;
    }
    // respaldo cuando el navegador no ofrece el dialogo — guia minima de una linea
    var aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:99999;background:#2c2418;color:#FCF9F5;padding:11px 18px;border-radius:12px;font-size:.84rem;max-width:86vw;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.3);font-family:inherit;';
    aviso.textContent = 'En este navegador: tocá el menú ⋮ y elegí «Instalar aplicación» o «Añadir a pantalla de inicio».';
    document.body.appendChild(aviso);
    setTimeout(function(){ aviso.remove(); }, 6000);
  }

  // si el navegador no dispara beforeinstallprompt pero no esta instalada,
  // el boton igual aparece: al tocarlo pide los permisos y guia la instalacion
  window.addEventListener('load', function(){
    setTimeout(function(){
      if (!yaInstalada()) crearBoton();
    }, 1500);
  });
})();

function permLog(txt){
  var el = document.getElementById('perm-status');
  if (el) el.innerHTML += '<div>' + txt + '</div>';
}

async function solicitarPermisos(){
  var st = document.getElementById('perm-status');
  if (st) st.innerHTML = '';
  // notificaciones
  try{
    if ('Notification' in window){
      var n = await Notification.requestPermission();
      permLog('Notificaciones: ' + n);
    } else permLog('Notificaciones: no soportado');
  }catch(e){ permLog('Notificaciones: error'); }
  // ubicacion
  try{
    if (navigator.geolocation){
      navigator.geolocation.getCurrentPosition(
        function(){ permLog('Ubicacion: concedido'); },
        function(){ permLog('Ubicacion: denegado'); },
        {timeout: 8000}
      );
    } else permLog('Ubicacion: no soportado');
  }catch(e){ permLog('Ubicacion: error'); }
  // camara y microfono
  try{
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia){
      var stream = await navigator.mediaDevices.getUserMedia({video: true, audio: true});
      stream.getTracks().forEach(function(t){ t.stop(); });
      permLog('Camara y microfono: concedido');
    } else permLog('Camara y microfono: no soportado');
  }catch(e){ permLog('Camara y microfono: denegado'); }
  // almacenamiento persistente
  try{
    if (navigator.storage && navigator.storage.persist){
      var p = await navigator.storage.persist();
      permLog('Almacenamiento persistente: ' + (p ? 'concedido' : 'denegado'));
    }
  }catch(e){}
  // portapapeles
  try{
    if (navigator.permissions){
      var r = await navigator.permissions.query({name: 'clipboard-read'});
      permLog('Portapapeles: ' + r.state);
    }
  }catch(e){}
  // estado de sensores via Permissions API
  try{
    if (navigator.permissions && navigator.permissions.query){
      var lista = ['geolocation','notifications','camera','microphone','accelerometer','gyroscope','magnetometer'];
      for (var i = 0; i < lista.length; i++){
        try{
          var r2 = await navigator.permissions.query({name: lista[i]});
          permLog('Estado ' + lista[i] + ': ' + r2.state);
        }catch(e2){}
      }
    }
  }catch(e){}
}
