// Centro de datos — controles visibles de persistencia, importación y exportación.
(function(){
function listo(fn){
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fn);else fn();
}
function botones(){
  return [
    ['PDF','expPDF','ex'],['PNG','expPNG','ex'],['JPG','expJPG','ex'],['JSON','expJSON','ex'],['SQL','expSQL','ex'],['SQLite','expSQLite','ex'],
    ['PDF','impPDF','im'],['JSON','impJSON','im'],['SQL','impSQL','im'],['SQLite','impSQLite','im'],['PNG/JPG','impImagen','im']
  ];
}
function host(){
  return document.querySelector('#view-inicio')||document.querySelector('#pg-home')||document.querySelector('main')||document.body;
}
function estado(txt){
  var e=document.getElementById('afdc-estado');if(e)e.textContent=txt;
}
function stats(){
  if(!window.AFSQLITE_INIT)return estado('SQLite embebido: preparando…');
  window.AFSQLITE_INIT().then(function(q){
    Promise.resolve(q.stats()).then(function(s){
      var modo=q.embedded?'SQLite embebido activo':'SQLite Flask activo';
      estado(modo+' — '+(s.documentos||0)+' registros · '+Math.round((s.bytes||0)/1024)+' KB · permanencia local');
    });
  }).catch(function(){estado('SQLite no pudo iniciar')});
}
function montar(){
  if(document.getElementById('af-datacentro'))return;
  var h=host(),sec=document.createElement('section');
  sec.id='af-datacentro';
  sec.innerHTML='<style>'+
    '#af-datacentro{margin:12px;border-radius:16px;padding:12px;background:rgba(127,127,127,.08);border:1px solid rgba(127,127,127,.22)}'+
    '#af-datacentro h2{font-size:.92rem;margin:0 0 4px}#af-datacentro .afdc-sub{font-size:.68rem;opacity:.72;margin-bottom:10px}'+
    '#af-datacentro .afdc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(82px,1fr));gap:7px}'+
    '#af-datacentro button{border:1px solid rgba(127,127,127,.28);border-radius:10px;padding:8px 6px;background:rgba(255,255,255,.08);color:inherit;font-size:.68rem;font-weight:700;cursor:pointer}'+
    '#af-datacentro button:active{transform:scale(.97)}#af-datacentro .afdc-estado{font-size:.64rem;opacity:.78;margin-top:9px}'+
    '</style><h2>Centro de datos</h2><div class="afdc-sub">Exportar e importar información real en esta aplicación</div><div class="afdc-grid">'+
    botones().map(function(b){return '<button type="button" data-afdc="'+b[1]+'">'+b[0]+'<br><small>'+(b[2]==='ex'?'exportar':'importar')+'</small></button>'}).join('')+
    '</div><div class="afdc-estado" id="afdc-estado">SQLite embebido: preparando…</div>';
  if(h.firstChild)h.insertBefore(sec,h.firstChild);else h.appendChild(sec);
  sec.addEventListener('click',function(ev){
    var b=ev.target.closest('[data-afdc]');if(!b)return;
    var fn=window[b.getAttribute('data-afdc')];
    if(typeof fn!=='function')return estado('Módulo no disponible');
    estado('Procesando…');
    Promise.resolve(fn()).then(function(r){
      if(typeof r==='number')estado('Importación completada — '+r+' archivo/registro procesado');stats();
    }).catch(function(){estado('No se pudo completar la operación')});
  });
  stats();setTimeout(stats,1200);
}
listo(montar);
})();
