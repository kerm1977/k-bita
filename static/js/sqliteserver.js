// Conector SQLite server-side para apps Flask — generado por AppFactory.
// La base db.db vive dentro de la aplicación Flask; el navegador usa la API integrada.
(function(){
var PORT='19716',TOKEN='80006288329141fa968437f42e47931c3660eec3fd59495a';
var original=window.fetch?window.fetch.bind(window):null;
function esSync(u){
  return new RegExp('^(https?:)?//[^/]+:'+PORT+'/(ping|api/)').test(u)||u.indexOf('localhost:'+PORT)>=0||u.indexOf('127.0.0.1:'+PORT)>=0;
}
function relativo(u){
  try{var x=new URL(u,location.origin);return location.origin+x.pathname+x.search}catch(e){return u}
}
window.fetch=function(url,opts){
  var u=String(url&&url.url||url);
  if(esSync(u))return original(relativo(u),opts);
  return original(url,opts);
};
function api(path,opts,binario){
  opts=opts||{};
  var h=opts.headers||{};
  if(TOKEN&&!h['X-App-Token'])h['X-App-Token']=TOKEN;
  opts.headers=h;
  return original(path,opts).then(function(r){
    if(binario)return r.arrayBuffer();
    return r.json();
  });
}
function postJson(path,data){
  return api(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data||{})});
}
window.AFSQLITE={
  engine:'sqlite',embedded:false,server:true,file:'db.db',
  all:function(){return api('/api/sync/all')},
  put:function(store,id,data){return postJson('/api/sync/put',{store:store,id:id,data:data}).then(function(){return true})},
  del:function(store,id){return postJson('/api/sync/del',{store:store,id:id}).then(function(){return true})},
  query:function(sql,params){return postJson('/api/sqlite/query',{sql:sql,params:params||[]}).then(function(j){return j.rows||[]})},
  run:function(sql,params){return postJson('/api/sqlite/run',{sql:sql,params:params||[]}).then(function(){return true})},
  exportBytes:function(){return api('/api/sqlite/export',{},true).then(function(b){return new Uint8Array(b)})},
  importBytes:function(bytes){return api('/api/sqlite/import',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:bytes},true).then(function(){return true})},
  flush:function(){return Promise.resolve(true)},
  stats:function(){return api('/api/sqlite/stats')}
};
window.AFSQLITE_INIT=function(){return Promise.resolve(window.AFSQLITE)};
})();
