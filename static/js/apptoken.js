// Token de la app — generado por AppFactory. BLINDADO: no modificar.
// Parchea fetch para que TODA llamada al sync server lleve el X-App-Token.
(function(){
var TOKEN='80006288329141fa968437f42e47931c3660eec3fd59495a',PORT='19716';
var _fetch=window.fetch.bind(window);
window.fetch=function(url,opts){
  try{
    var u=String(url&&url.url||url);
    if(u.indexOf('localhost:'+PORT)>=0||u.indexOf('127.0.0.1:'+PORT)>=0){
      opts=opts||{};
      var h=opts.headers||{};
      if(!h['X-App-Token']){
        h['X-App-Token']=TOKEN;
        opts.headers=h;
      }
    }
  }catch(e){}
  return _fetch(url,opts);
};
window.APP_TOKEN=TOKEN;
})();
