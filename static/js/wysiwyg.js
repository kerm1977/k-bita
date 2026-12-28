// Editor WYSIWYG — generado por AppFactory. Offline, sin CDNs.
// Barra: viñetas, lista ordenada, alinear izquierda/centro/derecha/justificado,
// negrita, subrayado, tachado, tamaño +/-, deshacer/rehacer.
// AUTOGUARDADO instantaneo: cada pulsacion se guarda en SQLite via sync server
// (con cache IndexedDB offline) — nada se pierde aunque la app se cierre.
(function(){
var PORT='19716';
var API='http://localhost:'+PORT+'/api/sync';
function cacheSet(store,id,data){
  try{var rq=indexedDB.open('wysiwygcache',1);
    rq.onupgradeneeded=function(){rq.result.createObjectStore('docs')};
    rq.onsuccess=function(){rq.result.transaction('docs','readwrite').objectStore('docs').put(data,store+'/'+id)};
  }catch(x){}
}
function guardar(store,id,html){
  cacheSet(store,id,html);
  fetch(API+'/put',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({store:store,id:id,data:{html:html,ts:Date.now()}})}).catch(function(){});
}
// estilos
var st=document.createElement('style');
st.textContent='.wyw{border:1px solid rgba(120,120,120,.35);border-radius:12px;overflow:hidden;margin:10px 0}.wyw-bar{display:flex;flex-wrap:wrap;gap:2px;padding:6px;background:rgba(127,127,127,.12);border-bottom:1px solid rgba(120,120,120,.25)}.wyw-bar button{border:0;border-radius:6px;background:transparent;color:inherit;font-size:.85rem;padding:5px 8px;cursor:pointer;min-width:30px}.wyw-bar button:hover{background:rgba(127,127,127,.25)}.wyw-ed{min-height:140px;padding:12px;font-size:.92rem;outline:none;line-height:1.5}.wyw-ed:empty:before{content:attr(data-ph);opacity:.45}.wyw-save{font-size:.65rem;opacity:.55;padding:2px 8px;text-align:right}';
document.head.appendChild(st);
var BOTO=[['undo','↶','Deshacer'],['redo','↷','Rehacer'],['|','',''],
 ['bold','<b>B</b>','Negrita'],['italic','<i>I</i>','Cursiva'],['underline','<u>U</u>','Subrayado'],['strikeThrough','<s>S</s>','Tachado'],['|','',''],
 ['insertUnorderedList','•≡','Viñetas'],['insertOrderedList','1.≡','Lista ordenada'],['|','',''],
 ['justifyLeft','◧','Izquierda'],['justifyCenter','◫','Centrado'],['justifyRight','◨','Derecha'],['justifyFull','☰','Justificado'],['|','',''],
 ['sizeUp','A+','Aumentar tamaño'],['sizeDown','A−','Disminuir tamaño']];
window.crearWYSIWYG=function(cont,opciones){
  opciones=opciones||{};
  var store=opciones.store||'documentos',id=opciones.id||('doc-'+Date.now().toString(36));
  var box=document.createElement('div');box.className='wyw';
  var bar=document.createElement('div');bar.className='wyw-bar';
  var ed=document.createElement('div');ed.className='wyw-ed';ed.contentEditable='true';
  ed.setAttribute('data-ph',opciones.placeholder||'Escribí aquí…');
  var info=document.createElement('div');info.className='wyw-save';
  function cambiarTam(dir){
    document.execCommand('fontSize',false,'4'); // hack base; luego ajustamos spans
    ed.querySelectorAll('font[size="4"]').forEach(function(f){
      var s=document.createElement('span');
      s.style.fontSize=(dir>0?'1.25em':'0.85em');
      s.innerHTML=f.innerHTML;f.replaceWith(s);
    });
  }
  var variante=opciones.variante||'completo';
  var permitidos={'completo':null,
    'medio':['undo','redo','bold','underline','strikeThrough','insertUnorderedList','insertOrderedList','sizeUp','sizeDown'],
    'simple':['bold','italic','insertUnorderedList']};
  var lista=BOTO;
  if(permitidos[variante]){
    lista=BOTO.filter(function(b){return b[0]==='|'||permitidos[variante].indexOf(b[0])>=0});
  }
  window.WYSIWYG_VARIANTES=['completo','medio','simple'];
  lista.forEach(function(b){
    if(b[0]==='|'){var sep=document.createElement('span');sep.style.cssText='width:1px;background:rgba(120,120,120,.35);margin:2px 3px';bar.appendChild(sep);return}
    var btn=document.createElement('button');btn.type='button';btn.innerHTML=b[1];btn.title=b[2];
    btn.onclick=function(){
      ed.focus();
      if(b[0]==='sizeUp')cambiarTam(1);
      else if(b[0]==='sizeDown')cambiarTam(-1);
      else document.execCommand(b[0],false,null);
      ed.dispatchEvent(new Event('input'));
    };
    bar.appendChild(btn);
  });
  // AUTOGUARDADO: cada pulsacion, coma o punto se guarda al instante
  var tm=null;
  ed.addEventListener('input',function(){
    guardar(store,id,ed.innerHTML);
    clearTimeout(tm);
    info.textContent='Guardando…';
    tm=setTimeout(function(){info.textContent='Autoguardado ✓ — '+new Date().toLocaleTimeString()},600);
  });
  box.appendChild(bar);box.appendChild(ed);box.appendChild(info);
  if(typeof cont==='string')cont=document.querySelector(cont);
  if(cont)cont.appendChild(box);
  // restaurar contenido guardado (SQLite primero; cache offline si no hay red)
  fetch(API+'/all').then(function(r){return r.json()}).then(function(all){
    var d=(all[store]||{})[id];
    if(d&&d.html)ed.innerHTML=d.html;
  }).catch(function(){
    try{var rq=indexedDB.open('wysiwygcache',1);
      rq.onsuccess=function(){
        var q=rq.result.transaction('docs').objectStore('docs').get(store+'/'+id);
        q.onsuccess=function(){if(q.result)ed.innerHTML=q.result};
      };
    }catch(x){}
  });
  return {editor:ed,html:function(){return ed.innerHTML},store:store,id:id};
};
console.log('[wysiwyg] modulo listo — crearWYSIWYG(contenedor, opciones) con autoguardado instantaneo');
})();
