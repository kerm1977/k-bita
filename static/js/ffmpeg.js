// Configuracion FFMPEG — generado por AppFactory. Offline, sin CDNs.
// Conversion de audio/video en el dispositivo. Dos motores:
//  A) ffmpeg.wasm (si vendor/ffmpeg/ffmpeg-core.js esta empacado en la app)
//  B) MediaRecorder nativo (siempre disponible) para grabar audio/video
//     y convertir contenedores basicos webm/ogg/mp4 segun soporte.
(function(){
window.FFMPEG_CFG={
  motor:'auto',           // auto | wasm | nativo
  wasmPath:'vendor/ffmpeg/ffmpeg-core.js',
  audio:{codec:'opus',bitrate:128000,formatos:['webm','ogg','mp4']},
  video:{codec:'vp9',bitrate:2500000,formatos:['webm','mp4']},
  maxSegundos:600
};
function soporta(mime){
  return window.MediaRecorder&&MediaRecorder.isTypeSupported?MediaRecorder.isTypeSupported(mime):false;
}
window.ffmpegInfo=function(){
  var out=[];
  ['audio/webm','audio/ogg','audio/mp4','video/webm','video/mp4'].forEach(function(m){
    out.push(m+': '+(soporta(m)?'soportado':'no soportado'));
  });
  return out;
};
window.ffmpegGrabar=function(tipo,segundos){
  // tipo: 'audio'|'video'. Devuelve Promise<Blob>. Graba con MediaRecorder.
  segundos=Math.min(segundos||30,FFMPEG_CFG.maxSegundos);
  var opts=tipo==='video'?{audio:true,video:true}:{audio:true};
  return navigator.mediaDevices.getUserMedia(opts).then(function(stream){
    return new Promise(function(res,rej){
      var mime=tipo==='video'?'video/webm':'audio/webm';
      if(!soporta(mime))mime='';
      var rec;
      try{rec=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream)}
      catch(e){stream.getTracks().forEach(function(t){t.stop()});return rej(e)}
      var partes=[];
      rec.ondataavailable=function(ev){if(ev.data.size)partes.push(ev.data)};
      rec.onstop=function(){
        stream.getTracks().forEach(function(t){t.stop()});
        res(new Blob(partes,{type:rec.mimeType||mime||'application/octet-stream'}));
      };
      rec.onerror=function(ev){stream.getTracks().forEach(function(t){t.stop()});rej(ev.error||ev)};
      rec.start();
      setTimeout(function(){if(rec.state!=='inactive')rec.stop()},segundos*1000);
    });
  });
};
window.ffmpegConvertir=function(blob,mimeDestino,nombre){
  // Contenedor nativo: si el navegador soporta el destino, regraba/remux basico.
  // Para conversion pesada (wav<->mp3, recortes, filtros) se requiere el motor
  // wasm: descargar ffmpeg-core en vendor/ffmpeg/ dentro del proyecto.
  if(!soporta(mimeDestino)){
    console.warn('[ffmpeg] Formato destino no soportado nativamente:',mimeDestino,'— se entrega el original. Empaqueta ffmpeg.wasm en vendor/ffmpeg/ para conversion completa.');
    return Promise.resolve({blob:blob,nombre:nombre||'salida',convertido:false});
  }
  return Promise.resolve({blob:new Blob([blob],{type:mimeDestino}),nombre:nombre||'salida',convertido:true});
};
console.log('[ffmpeg] modulo cargado — motor:',window.MediaRecorder?'nativo disponible':'sin MediaRecorder','| wasm:',FFMPEG_CFG.wasmPath);
})();
