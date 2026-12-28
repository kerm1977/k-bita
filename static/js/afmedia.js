// afmedia.js — capacidades multimedia obligatorias AppFactory. Offline, cero CDNs.
// APIs: afZip, afEpub, afHeic, afGrafico, afConvert (ffmpeg.wasm bajo demanda).
(function(){
// ---- ZIP (JSZip en vendor/libs/jszip.min.js) ----
window.afZip={
  crear:function(nombre,archivos){
    // archivos: [{nombre:'a.txt',datos:Blob|string}] → Promise<Blob zip>
    var z=new JSZip();
    archivos.forEach(function(a){z.file(a.nombre,a.datos)});
    return z.generateAsync({type:'blob',compression:'DEFLATE'});
  },
  leer:function(blob){
    // → Promise<[{{nombre, datos:Promise<Blob>}|texto:Promise<string>}]>
    return JSZip.loadAsync(blob).then(function(z){
      var out=[];
      z.forEach(function(rel,f){
        out.push({nombre:rel,dir:f.dir,blob:function(){return f.async('blob')},texto:function(){return f.async('string')}});
      });
      return out;
    });
  },
  descomprimir:function(blob,carpeta){
    return afZip.leer(blob);
  }
};
// ---- EPUB (epub.js en vendor/libs/epub.min.js) — lector de libros ----
window.afEpub={
  abrir:function(datos,contenedor,ancho,alto){
    // datos: Blob/ArrayBuffer del .epub; contenedor: elemento donde se pinta.
    // devuelve {libro,rendicion,irA,siguiente,anterior}
    return datos.arrayBuffer().then(function(buf){
      var libro=ePub(buf);
      var r=libro.renderTo(contenedor,{width:ancho||'100%',height:alto||'100%',flow:'paginated'});
      r.display();
      return {libro:libro,rendicion:r,
        irA:function(dest){return r.display(dest)},
        siguiente:function(){return r.next()},
        anterior:function(){return r.prev()}};
    });
  }
};
// ---- HEIC (heic2any en vendor/libs/heic2any.js) — fotos de iPhone ----
window.afHeic={
  aImagen:function(blob,formato,calidad){
    // convierte HEIC → Blob png/jpeg para verla o trabajarla
    return heic2any({blob:blob,toType:formato||'image/png',quality:calidad||0.92});
  },
  esHeic:function(archivo){
    var n=(archivo.name||'').toLowerCase();
    return n.endsWith('.heic')||n.endsWith('.heif')||archivo.type==='image/heic'||archivo.type==='image/heif';
  },
  preparar:function(blob){
    // si es heic la convierte; si no, la devuelve tal cual — usar antes de <img>
    if(!afHeic.esHeic(blob))return Promise.resolve(blob);
    return afHeic.aImagen(blob);
  }
};
// ---- GRAFICOS (Chart.js en vendor/libs/chart.umd.min.js) ----
window.afGrafico=function(canvas,tipo,etiquetas,series,opciones){
  // tipo: 'bar'|'line'|'pie'|'doughnut'|'radar'|'polarArea'
  // series: [{nombre, datos:[..], color}]
  var ds=series.map(function(s){
    return {label:s.nombre||'',data:s.datos||[],backgroundColor:s.color||undefined,borderColor:s.color||undefined,fill:tipo!=='line'};
  });
  var cfg={type:tipo,data:{labels:etiquetas,datasets:ds},options:opciones||{responsive:true,maintainAspectRatio:false}};
  return new Chart(canvas.getContext?canvas.getContext('2d'):canvas,cfg);
};
// ---- FFMPEG WASM — conversion real de audio/video/imagenes, carga bajo demanda ----
var _ffProm=null;
window.afConvert={
  cargar:function(){
    if(_ffProm)return _ffProm;
    _ffProm=new Promise(function(res,rej){
      if(window.FFmpegWASM)return res();
      var s=document.createElement('script');
      s.src='vendor/ffmpeg/ffmpeg-core.js';
      s.onload=function(){res()};s.onerror=function(){rej(new Error('ffmpeg-core no disponible'))};
      document.head.appendChild(s);
    });
    return _ffProm;
  },
  convertir:function(entrada,nombreEntrada,nombreSalida,args){
    // args ej: ['-i','in.mp4','-b:a','128k','out.mp3'] — corre ffmpeg real en wasm
    return afConvert.cargar().then(function(){
      var FF=window.FFmpegWASM;
      var core=new FF.FFmpegCore?null:null;
      // API umd: createFFmpegCore del core directo
      return FF.createFFmpegCore?FF.createFFmpegCore({mainScriptUrlOrBlob:'vendor/ffmpeg/ffmpeg-core.js'}):Promise.reject(new Error('core incompatible'));
    }).then(function(core){
      return entrada.arrayBuffer().then(function(buf){
        core.FS.writeFile(nombreEntrada,new Uint8Array(buf));
        return core.exec.apply(core,args.concat?args:args).then(function(){
          var out=core.FS.readFile(nombreSalida);
          var ext=nombreSalida.split('.').pop().toLowerCase();
          var mime={mp4:'video/mp4',mp3:'audio/mpeg',webm:'video/webm',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',wav:'audio/wav',ogg:'audio/ogg'}[ext]||'application/octet-stream';
          return new Blob([out.buffer],{type:mime});
        });
      });
    });
  },
  info:function(){return window.ffmpegInfo?ffmpegInfo():[]}
};
})();
