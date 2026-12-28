// chats.js — 5 variantes de chat en tiempo real via Socket.IO.
// PythonAnywhere es SOLO puente peer-to-peer (relay por sala) — nada se almacena ahi.
// Uso: crearChat('burbuja'|'completo'|'lateral'|'whatsapp'|'mini', {sala, nombre})
(function(){
var PA_WS='';
function conectar(sala){
  if(typeof io!=='function'){console.warn('[chat] socket.io.min.js no cargado');return null}
  try{
    var s=io(PA_WS,{transports:['polling','websocket'],reconnectionDelayMax:8000});
    s.emit('unirse',{sala:sala});
    return s;
  }catch(e){console.warn('[chat]',e);return null}
}
function burbujaCSS(){
  if(document.getElementById('chatcss'))return;
  var st=document.createElement('style');st.id='chatcss';
  st.textContent='.cht-fab{position:fixed;right:16px;bottom:86px;width:52px;height:52px;border-radius:50%;background:linear-gradient(135deg,var(--acc1,#6366f1),var(--acc2,#22d3ee));border:0;color:#fff;font-size:1.3rem;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35);z-index:9990}.cht-burbuja{position:fixed;right:16px;bottom:148px;width:290px;max-height:380px;border-radius:18px;background:rgba(30,41,59,.96);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.18);z-index:9991;display:none;flex-direction:column;overflow:hidden;color:#e2e8f0}.cht-burbuja.abierto{display:flex}.cht-msgs{flex:1;overflow-y:auto;padding:10px;display:flex;flex-direction:column;gap:6px;min-height:120px}.cht-m{max-width:82%;padding:7px 11px;border-radius:14px;font-size:.78rem;line-height:1.35;word-wrap:break-word}.cht-m.propio{align-self:flex-end;background:linear-gradient(135deg,var(--acc1,#6366f1),var(--acc2,#22d3ee));color:#fff;border-bottom-right-radius:4px}.cht-m.ajeno{align-self:flex-start;background:rgba(255,255,255,.1);border-bottom-left-radius:4px}.cht-m small{display:block;font-size:.58rem;opacity:.65;margin-bottom:2px}.cht-input{display:flex;gap:6px;padding:8px;border-top:1px solid rgba(255,255,255,.12)}.cht-input input{flex:1;padding:8px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;font-size:.8rem}.cht-input button{border:0;border-radius:10px;padding:8px 12px;background:linear-gradient(135deg,var(--acc1,#6366f1),var(--acc2,#22d3ee));color:#fff;cursor:pointer}.cht-head{padding:9px 12px;font-size:.8rem;font-weight:600;border-bottom:1px solid rgba(255,255,255,.12);display:flex;align-items:center;gap:6px}.cht-head::before{content:"●";color:#34d399;font-size:.6rem}';
  document.head.appendChild(st);
}
function crearChat(variante,opciones){
  opciones=opciones||{};
  var sala=opciones.sala||'general';
  var nombre=opciones.nombre||('Usuario'+Math.floor(Math.random()*900+100));
  burbujaCSS();
  var sock=conectar(sala);
  function armar(caja,estilo){
    var msgs=caja.querySelector('.cht-msgs'),inp=caja.querySelector('.cht-input input'),btn=caja.querySelector('.cht-input button');
    function agregar(m,propio){
      var d=document.createElement('div');
      d.className='cht-m '+(propio?'propio':'ajeno');
      d.innerHTML='<small></small><span></span>';
      d.querySelector('small').textContent=m.nombre||'?';
      d.querySelector('span').textContent=m.texto||'';
      msgs.appendChild(d);msgs.scrollTop=msgs.scrollHeight;
    }
    function enviar(){
      var t=inp.value.trim();if(!t||!sock)return;
      sock.emit('mensaje',{sala:sala,nombre:nombre,texto:t});
      agregar({nombre:nombre,texto:t},true);inp.value='';
    }
    btn.onclick=enviar;
    inp.addEventListener('keydown',function(e){if(e.key==='Enter')enviar()});
    if(sock)sock.on('mensaje',function(m){if(m.sala===sala)agregar(m,false)});
  }
  if(variante==='burbuja'){
    var fab=document.createElement('button');fab.className='cht-fab';fab.textContent='💬';
    var caja=document.createElement('div');caja.className='cht-burbuja';
    caja.innerHTML='<div class="cht-head">Chat — '+sala+'</div><div class="cht-msgs"></div><div class="cht-input"><input placeholder="Escribí…" maxlength="500"><button>➤</button></div>';
    document.body.appendChild(fab);document.body.appendChild(caja);
    fab.onclick=function(){caja.classList.toggle('abierto')};
    armar(caja);return caja;
  }
  if(variante==='completo'||variante==='whatsapp'){
    var cont=typeof opciones.contenedor==='string'?document.querySelector(opciones.contenedor):opciones.contenedor;
    cont=cont||document.body;
    var c2=document.createElement('div');
    c2.className='cht-burbuja abierto';
    c2.style.cssText='position:relative;right:auto;bottom:auto;width:100%;max-width:480px;max-height:none;height:'+(variante==='completo'?'70vh':'78vh')+';margin:10px auto;display:flex';
    if(variante==='whatsapp')c2.style.background='#0b141a';
    c2.innerHTML='<div class="cht-head">Chat — '+sala+'</div><div class="cht-msgs"></div><div class="cht-input"><input placeholder="Escribí…" maxlength="500"><button>➤</button></div>';
    cont.appendChild(c2);armar(c2);return c2;
  }
  if(variante==='lateral'){
    var c3=document.createElement('div');
    c3.className='cht-burbuja abierto';
    c3.style.cssText='right:0;bottom:0;top:0;width:min(320px,85vw);max-height:none;height:100vh;border-radius:0;display:flex;transform:translateX(105%);transition:transform .25s';
    document.body.appendChild(c3);
    c3.innerHTML='<div class="cht-head">Chat — '+sala+'</div><div class="cht-msgs"></div><div class="cht-input"><input placeholder="Escribí…" maxlength="500"><button>➤</button></div>';
    var pest=document.createElement('button');pest.textContent='💬';
    pest.style.cssText='position:fixed;right:0;top:45%;z-index:9992;border:0;border-radius:12px 0 0 12px;padding:12px 8px;background:linear-gradient(135deg,var(--acc1,#6366f1),var(--acc2,#22d3ee));color:#fff;cursor:pointer';
    document.body.appendChild(pest);
    var abierto=false;
    pest.onclick=function(){abierto=!abierto;c3.style.transform=abierto?'none':'translateX(105%)'};
    armar(c3);return c3;
  }
  // mini — consola compacta de una linea expandible
  var c4=document.createElement('div');
  c4.className='cht-burbuja';
  c4.style.cssText='right:16px;bottom:16px;left:16px;width:auto;max-height:200px';
  c4.innerHTML='<div class="cht-head">Chat — '+sala+'</div><div class="cht-msgs"></div><div class="cht-input"><input placeholder="Escribí…" maxlength="500"><button>➤</button></div>';
  document.body.appendChild(c4);
  c4.querySelector('.cht-head').onclick=function(){c4.classList.toggle('abierto')};
  armar(c4);return c4;
}
window.crearChat=crearChat;
console.log('[chat] modulo listo — 5 variantes: burbuja, completo, lateral, whatsapp, mini');
})();
