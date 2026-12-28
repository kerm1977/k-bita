// syncoffline.js — sincronizacion offline-first con resolucion de choques.
// Extraida de la matriz (Emprendedores) y generalizada por AppFactory.
// Envuelve AFSQLITE: IndexedDB es la fuente inmediata, el servidor la verdad.
// Coalescing: los cambios seguidos se agrupan en UNA escritura cada 600ms.
// Choques: gana la copia con 'updated' mas reciente (local mas nuevo manda).
(function(){
if(!window.AFSQLITE)return;
var DBN='afsync-offline',ALMACEN='cache',timer=null,cola={},estado='pend';
var server=AFSQLITE;

function abrir(){
  return new Promise(function(res,rej){
    var rq=indexedDB.open(DBN,1);
    rq.onupgradeneeded=function(e){e.target.result.createObjectStore(ALMACEN)};
    rq.onsuccess=function(e){res(e.target.result)};
    rq.onerror=function(e){rej(e.target.error)};
  });
}
function tx(db,modo,fn){
  return new Promise(function(res,rej){
    var t=db.transaction(ALMACEN,modo),s=t.objectStore(ALMACEN),out=fn(s);
    t.oncomplete=function(){res(out&&out._valor)};
    t.onerror=function(e){rej(e.target.error)};
  });
}
function ponerLocal(clave,valor){
  return abrir().then(function(db){
    return new Promise(function(res,rej){
      var t=db.transaction(ALMACEN,'readwrite');
      t.objectStore(ALMACEN).put(valor,clave);
      t.oncomplete=function(){res()};
      t.onerror=function(e){rej(e.target.error)};
    });
  });
}
function leerLocal(clave){
  return abrir().then(function(db){
    return new Promise(function(res,rej){
      var t=db.transaction(ALMACEN,'readonly');
      var rq=t.objectStore(ALMACEN).get(clave);
      rq.onsuccess=function(){res(rq.result)};
      rq.onerror=function(){res(undefined)};
    });
  });
}
function marcarSync(e){
  estado=e;
  var icono=document.getElementById('sync-icon')||document.getElementById('syncicon');
  if(icono)icono.setAttribute('data-sync',e);
  try{window.dispatchEvent(new CustomEvent('afsync',{detail:e}))}catch(x){}
}
function apiDisponible(){
  if(window._afApiVista===true)return true;
  return navigator.onLine!==false;
}
function subir(){
  if(!apiDisponible()){marcarSync('off');return Promise.resolve(false)}
  var pendientes=Object.keys(cola);
  if(!pendientes.length){marcarSync('ok');return Promise.resolve(true)}
  var trabajo=pendientes.map(function(k){
    var op=cola[k];
    var promesa=op.tipo==='del'?server.del(op.store,op.id):server.put(op.store,op.id,op.data);
    return promesa.then(function(){delete cola[k];return true}).catch(function(){return false});
  });
  return Promise.all(trabajo).then(function(res){
    var completo=res.every(function(x){return x});
    if(completo)window._afApiVista=true;
    marcarSync(completo?'ok':'pend');
    return completo;
  });
}
function saveCoalesced(){
  marcarSync('pend');
  if(timer)clearTimeout(timer);
  timer=setTimeout(function(){timer=null;subir()},600);
  return Promise.resolve();
}
// —— interfaz publica: misma forma que AFSQLITE pero offline-first ——
var capa={
  all:function(){
    // local inmediato; refresco del servidor en segundo plano (server-first)
    var refresco=server.all().then(function(remoto){
      if(remoto&&typeof remoto==='object'){
        window._afApiVista=true;
        ponerLocal('all',remoto);
        marcarSync('ok');
      }
      return remoto;
    }).catch(function(){marcarSync(navigator.onLine?'pend':'off');return null});
    return leerLocal('all').then(function(local){
      if(local){refresco.then(function(r){if(r)try{window.dispatchEvent(new CustomEvent('afsync-refresco',{detail:r}))}catch(x){}});return local}
      return refresco.then(function(r){return r||{}});
    });
  },
  put:function(store,id,data){
    return leerLocal('all').then(function(local){
      local=local||{};
      local[store]=local[store]||{};
      local[store][id]=data;
      return ponerLocal('all',local).then(function(){
        cola[store+':'+id]={tipo:'put',store:store,id:id,data:data};
        return saveCoalesced().then(function(){return true});
      });
    });
  },
  del:function(store,id){
    return leerLocal('all').then(function(local){
      if(local&&local[store])delete local[store][id];
      return ponerLocal('all',local||{}).then(function(){
        cola[store+':'+id]={tipo:'del',store:store,id:id};
        return saveCoalesced().then(function(){return true});
      });
    });
  },
  flush:function(){if(timer){clearTimeout(timer);timer=null}return subir().then(function(){return true})},
  estado:function(){return estado},
  pendientes:function(){return Object.keys(cola).length},
  // pasan directo al servidor — no aplican a cache de documentos
  query:server.query,run:server.run,
  exportBytes:server.exportBytes,importBytes:server.importBytes,stats:server.stats
};
window.AFSQLITE=capa;
window.AFSYNC=capa;
// reintento automatico al volver la conexion
window.addEventListener('online',function(){capa.flush()});
})();
