// global.js — Canal global por PythonAnywhere: notificaciones y OTA globales.
// PA es solo conducto/buzon temporal; la app guarda su ultimo id en SQLite propio.
(function(){
var PA_URL='',CODIGO='AF-8001',APPNAME='cabinasymas',PORT='19716';
if(!PA_URL||PA_URL.indexOf('http')!==0)return;
var ultimo=0;
function ultimoId(cb){
  try{
    fetch('http://localhost:'+PORT+'/api/sync/all').then(function(r){return r.json()}).then(function(all){
      var m=(all.meta||{})['global_ultimo'];
      cb(m?parseInt(m.v||'0',10)||0:0);
    }).catch(function(){cb(0)});
  }catch(e){cb(0)}
}
function guardarUltimo(id){
  ultimo=id;
  try{fetch('http://localhost:'+PORT+'/api/sync/put',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({store:'meta',id:'global_ultimo',data:{v:String(id)}})});}catch(e){}
}
function mostrarNotif(n){
  if(typeof window!=='object')return;
  var viejo=document.querySelector('.ntf');if(viejo)return setTimeout(function(){mostrarNotif(n)},3000);
  var m=document.createElement('div');m.className='ntf';
  m.style.cssText='position:fixed;inset:0;background:rgba(2,6,23,.55);backdrop-filter:blur(5px);z-index:99997;display:flex;align-items:flex-start;justify-content:center;padding:70px 14px 14px';
  m.innerHTML='<div style="background:rgba(255,255,255,.14);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.3);border-radius:18px;padding:16px;max-width:340px;width:100%;color:#fff;box-shadow:0 16px 44px rgba(0,0,0,.4)"><div style="font-size:.9rem;font-weight:700;margin-bottom:5px">🌐 '+escHtml(n.titulo||'Aviso global')+'</div><div style="font-size:.8rem;line-height:1.45;white-space:pre-wrap">'+escHtml(n.mensaje||'')+'</div><button type="button" style="width:100%;margin-top:12px;padding:9px;border:0;border-radius:11px;background:rgba(255,255,255,.25);border:1px solid rgba(255,255,255,.4);color:#fff;font-size:.82rem;cursor:pointer">Entendido</button></div>';
  document.body.appendChild(m);
  m.querySelector('button').onclick=function(){m.remove()};
}
function escHtml(t){return String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
function revisar(){
  ultimoId(function(desde){
    fetch(PA_URL+'/api/buzon?app='+encodeURIComponent(CODIGO)+'&desde='+desde).then(function(r){return r.json()}).then(function(j){
      var items=(j&&j.items)||[];
      items.forEach(function(it){
        if(it.tipo==='notif')mostrarNotif(it);
        if(it.tipo==='ota'&&it.payload&&it.payload.ts)revisarOta(it.payload);
        if(it.id>ultimo)guardarUltimo(it.id);
      });
    }).catch(function(){});
  });
}
function revisarOta(pl){
  // OTA global: la app movil descarga el zip unico por app y lo aplica con Capacitor updater
  if(!(window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.CapacitorUpdater))return;
  var sello=parseInt((localStorage.getItem('ota_global_ts')||'0'),10)||0;
  if(pl.ts<=sello)return;
  var url=PA_URL+'/ota/'+encodeURIComponent(APPNAME)+'.zip';
  try{
    window.Capacitor.Plugins.CapacitorUpdater.download({url:url,version:String(pl.ts),checksum:pl.sha256||''}).then(function(b){
      return window.Capacitor.Plugins.CapacitorUpdater.set(b);
    }).then(function(){
      localStorage.setItem('ota_global_ts',String(pl.ts));
      console.log('[global-ota] actualizacion global aplicada ts',pl.ts);
    }).catch(function(e){console.warn('[global-ota] fallo',e)});
  }catch(e){console.warn('[global-ota]',e)}
}
setTimeout(revisar,9000);
setInterval(revisar,45000);
})();
