// traductor propio de kabita — 100% independiente, cero dependencia de terceros (orden literal 2026-12-25)
// un diccionario JSON propio de 25 mil palabras + frases de interfaz exactas; las palabras
// nuevas aprendidas se guardan en el dispositivo y el sistema nunca depende de internet.
(function traductorKabita() {
  const CLAVE_IDIOMA = 'kabita-idioma';
  let diccionario = null;
  let interfaz = null;
  let aprendidas = {};
  const originales = new WeakMap();
  let observador = null;
  let activo = false;

  // las palabras de funcion mas frecuentes con traduccion humana exacta — el diccionario
  // invertido trae ruido en articulos y preposiciones y estas mandan sobre el (orden literal 2026-12-25)
  const FUNCION = {
    el: 'the', la: 'the', los: 'the', las: 'the', un: 'a', una: 'a', unos: 'some', unas: 'some',
    y: 'and', o: 'or', ni: 'nor', pero: 'but', porque: 'because', que: 'that', si: 'if',
    en: 'in', de: 'of', del: 'of the', a: 'to', al: 'to the', con: 'with', sin: 'without',
    por: 'for', para: 'for', sobre: 'about', entre: 'between', hasta: 'until', desde: 'from',
    es: 'is', son: 'are', esta: 'is', estan: 'are', ser: 'to be', estar: 'to be', era: 'was', eran: 'were', fue: 'was',
    tiene: 'has', tienen: 'have', hay: 'there is', tengo: 'I have',
    muy: 'very', mas: 'more', menos: 'less', mucho: 'a lot', muchos: 'many', muchas: 'many', poco: 'little', poca: 'little',
    todo: 'all', toda: 'all', todos: 'all', todas: 'all', cada: 'each', otro: 'other', otra: 'other', otros: 'others', otras: 'others',
    como: 'as', cuando: 'when', donde: 'where', quien: 'who', cual: 'which',
    tambien: 'also', solo: 'only', solamente: 'only', ya: 'already', aun: 'still', ahora: 'now', despues: 'after', antes: 'before',
    aqui: 'here', ahi: 'there', alli: 'there', cerca: 'near', lejos: 'far',
    este: 'this', esta2: 'this', estos: 'these', estas: 'these', ese: 'that', esa: 'that', esos: 'those', esas: 'those',
    su: 'their', sus: 'their', tu: 'your', tus: 'your', mi: 'my', mis: 'my', nuestro: 'our', nuestra: 'our',
    no: 'no', nunca: 'never', jamas: 'never', siempre: 'always', se: '', lo: 'it',
    plataforma: 'platform', equipo: 'team', nino: 'child', ninos: 'children', nina: 'child',
    seguro: 'safe', segura: 'safe', cupo: 'availability', cancha: 'court', canchas: 'courts',
    enlace: 'link', enlaces: 'links', uso: 'use', brevedad: 'promptness',
    acuerdo: 'agreement', acuerdos: 'agreements', estafa: 'scam', estafas: 'scams', fraude: 'fraud', fraudes: 'fraud',
    dano: 'damage', danos: 'damages', perjuicios: 'harm', incumplimientos: 'non-compliance',
    usuarios: 'users', usuario: 'user', imagenes: 'images', imagen: 'image', textos: 'texts', texto: 'text',
    descripciones: 'descriptions', descripcion: 'description', contenido: 'content', publicados: 'published',
    responsable: 'responsible', responsables: 'responsible', unico: 'sole', derecho: 'right',
    intermediacion: 'intermediation', partes: 'parties', denuncia: 'complaint', denuncias: 'complaints',
    formal: 'formal', conocimiento: 'knowledge', situacion: 'situation', hechos: 'facts',
    canales: 'channels', canal: 'channel', contacto: 'contact', sitio: 'site', tecnologica: 'technology',
    conecta: 'connects', acepta: 'accepts', tratos: 'dealings', ocurren: 'happen', directamente: 'directly',
    fundadores: 'founders', administradores: 'administrators', duenos: 'owners', cualquier: 'any',
    usar: 'use', usarla: 'use it', fotos: 'photos', foto: 'photo', mapa: 'map', mapas: 'maps',
    tarifas: 'rates', tarifa: 'rate', comercio: 'business', pagina: 'page', completa: 'complete',
    calificaciones: 'ratings', votos: 'votes', anuncios: 'announcements', programados: 'scheduled',
    anfitrion: 'host', anfitriones: 'hosts', mantenimiento: 'maintenance', cierres: 'closures',
    publicar: 'publish', seccion: 'section', misma: 'same', ubicacion: 'location', direccion: 'address',
    servicios: 'services', testimonios: 'testimonials', llegar: 'get there', estadia: 'stay', fecha: 'date',
    total: 'total', desglose: 'breakdown', despues: 'then', confirmar: 'confirm', forma: 'method',
    formas: 'methods', pago: 'payment', pagos: 'payments', efectivo: 'cash', transferencia: 'transfer',
    bancaria: 'bank', tarjeta: 'card', movil: 'mobile', accesibilidad: 'accessibility',
    amenidades: 'amenities', caliente: 'hot', agua: 'water', adultos: 'adults', mayores: 'seniors',
    ideal: 'ideal', rampas: 'ramps', acceso: 'access', bano: 'bathroom', adaptado: 'adapted',
    accesible: 'accessible', mascotas: 'pets', compartir: 'share', comparti: 'share', copiar: 'copy',
    copiado: 'copied', correo: 'email', llamar: 'call', toca: 'tap', hola: 'hello', bien: 'well',
    somos: 'we are', consultar: 'inquire', estrellas: 'stars', estrella: 'star', voto: 'vote',
    cancelar: 'cancel', reportar: 'report', normas: 'rules', guardar: 'save', escanear: 'scan',
    administrar: 'manage', cerrar: 'close', abrir: 'open', nuevo: 'new', nueva: 'new',
    nombre: 'name', telefono: 'phone', canton: 'canton', provincia: 'province',
    ubicado: 'located', ubicada: 'located', exacta: 'exact', completo: 'complete',
    favoritos: 'favorites', instrucciones: 'instructions', horarios: 'hours', atencion: 'service',
    informacion: 'information', instalaciones: 'facilities', habitaciones2: 'rooms',
    alojamiento: 'lodging', temporada: 'season', aeropuerto: 'airport', transporte: 'transportation',
    privado: 'private', guiados: 'guided', normal: 'normal', enganosa: 'misleading', falsos: 'fake',
    maltrato: 'mistreatment', indebidos: 'undue', cobros: 'charges', tabaco: 'tobacco', libre: 'free',
    primer: 'first', nivel: 'level', recreacion: 'recreation', juegos: 'games', area: 'area',
    tenis: 'tennis', futbol: 'soccer', basquetbol: 'basketball', camping: 'camping',
    wifi: 'wifi', scroll: 'scroll', dedos: 'fingers', acercar: 'zoom', mover: 'move',
    disponible: 'available', seleccion: 'selection', lleno: 'full', llena: 'full',
    capacidad: 'capacity', distribucion: 'layout', descuentos: 'discounts', rangos: 'ranges',
    reserva: 'reservation', reservas: 'reservations', anuncio: 'announcement', novedades: 'news',
    calificanos: 'rate us', quien: 'who', querás: 'want', mandásela: 'send it',
    dias: 'days', dia: 'day', mes: 'month', meses: 'months', ano: 'year', anos: 'years',
    hoy: 'today', manana: 'tomorrow', ayer: 'yesterday', hora: 'hour', horas: 'hours',
    minutos: 'minutes', disponibilidad: 'availability', confirmada: 'confirmed', cancelada: 'cancelled',
    enero: 'January', febrero: 'February', marzo: 'March', abril: 'April', mayo: 'May', junio: 'June',
    julio: 'July', agosto: 'August', septiembre: 'September', setiembre: 'September', octubre: 'October',
    noviembre: 'November', diciembre: 'December',
    huespedes: 'guests', huesped: 'guest', noches: 'nights', noche: 'night', personas: 'people', persona: 'person',
    estancias: 'stays', estancia: 'stay', reservaciones: 'reservations', reservacion: 'reservation',
    habitaciones: 'rooms', habitacion: 'room', camas: 'beds', cama: 'bed',
    precio: 'price', precios: 'prices', gratis: 'free', entrada: 'check-in', salida: 'check-out',
    vista: 'view', mar: 'sea', playa: 'beach', montana: 'mountain', rio: 'river',
    desayuno: 'breakfast', incluido: 'included', incluye: 'includes', privada: 'private', privado: 'private',
    aire: 'air', acondicionado: 'conditioning', piscina: 'pool', cocina: 'kitchen', parqueo: 'parking',
  };

  const idiomaActual = () => {
    try { return localStorage.getItem(CLAVE_IDIOMA) || 'es'; } catch (e) { return 'es'; }
  };

  // normaliza para buscar similitudes: sin tildes, minusculas
  const clave = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[́-ͯ]/g, '').trim();

  const CLAVE_BOLSA = 'kabita-bolsa-en';

  async function cargarDiccionarios() {
    if (diccionario) return;
    diccionario = {};
    Object.keys(FUNCION).forEach((k) => { diccionario[k] = FUNCION[k]; });
    try {
      const bolsaGuardada = JSON.parse(localStorage.getItem(CLAVE_BOLSA) || '{}');
      Object.keys(bolsaGuardada).forEach((k) => { diccionario[k] = bolsaGuardada[k]; });
    } catch (e) { /* bolsa nueva */ }
    try {
      interfaz = await fetch('/static/i18n/interfaz_en.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('sin static')))).catch(() => fetch('i18n/interfaz_en.json', { cache: 'no-cache' }).then((r) => r.json()));
    } catch (e) { interfaz = {}; }
    try {
      aprendidas = JSON.parse(localStorage.getItem('kabita-traducciones-nuevas') || '{}');
    } catch (e) { aprendidas = {}; }
  }

  function guardarBolsa() {
    try {
      const solo = {};
      Object.keys(diccionario).forEach((k) => { if (!FUNCION[k]) solo[k] = diccionario[k]; });
      const texto = JSON.stringify(solo);
      if (texto.length < 4000000) localStorage.setItem(CLAVE_BOLSA, texto);
    } catch (e) { /* almacenamiento lleno — la bolsa sigue en memoria */ }
  }

  // extrae las palabras candidatas de un texto — con y sin tildes para la bolsa
  function palabrasDe(texto) {
    const salida = [];
    const piezas = (texto || '').split(/([^A-Za-zÁÉÍÓÚÑÜáéíóúñü]+)/);
    piezas.forEach((pieza) => {
      if (!pieza || pieza.length < 2 || !/^[A-Za-zÁÉÍÓÚÑÜáéíóúñü]+$/.test(pieza)) return;
      const bajo = pieza.toLowerCase();
      const c = clave(pieza);
      if (!diccionario[bajo] && !diccionario[c] && !FUNCION[c]) salida.push(bajo);
    });
    return salida;
  }

  // pide al servidor solo las palabras que la pagina usa — el millon y medio jamas
  // viaja completo; la bolsa crece sola con el contenido nuevo (orden literal 2026-12-26)
  let servidorBolsa = true;
  async function cargarCompletoLocal() {
    if (servidorBolsa) return;
    try {
      const nuc = await fetch('/static/i18n/nucleo_es_en.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error('sin static')))).catch(() => fetch('i18n/nucleo_es_en.json', { cache: 'no-cache' }).then((r) => r.json()));
      Object.keys(nuc).forEach((k) => { diccionario[clave(k)] = nuc[k]; });
    } catch (e) { /* sin diccionario local */ }
  }

  let pedidoEnCurso = null;
  const aprendizajeReportado = {};  // una sola busqueda por palabra — jamas reescribe lo aprendido (orden literal 2026-12-26)
  async function pedirBolsa(palabras) {
    const faltantes = [...new Set(palabras)].filter((p) => !diccionario[p]);
    if (!faltantes.length) return;
    if (pedidoEnCurso) await pedidoEnCurso;
    pedidoEnCurso = (async () => {
      try {
        for (let i = 0; i < faltantes.length; i += 500) {
          const trozo = faltantes.slice(i, i + 500);
          if (!servidorBolsa) break;
          const r = await fetch('/api/i18n/bolsa', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ palabras: trozo }),
          });
          if (r.status === 404) {
            servidorBolsa = false;
            await cargarCompletoLocal();
            break;
          }
          if (!r.ok) break;
          const d = await r.json();
          if (d && d.bolsa) Object.keys(d.bolsa).forEach((k) => { diccionario[k] = d.bolsa[k]; });
          // lo que falta se reporta una sola vez — el motor aprende en internet y queda para siempre (orden literal 2026-12-26)
          const sinTraducir = trozo.filter((w) => !(d && d.bolsa && d.bolsa[w]) && !aprendizajeReportado[w]);
          if (sinTraducir.length) {
            sinTraducir.forEach((w) => { aprendizajeReportado[w] = 1; });
            fetch('/api/i18n/aprender', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ palabras: sinTraducir }),
            }).catch(() => {});
          }
        }
        guardarBolsa();
        const frasesNuevas = faltantes.filter((w) => w.indexOf(' ') !== -1 && !diccionario[w] && !aprendizajeReportado[w]);
        if (frasesNuevas.length && servidorBolsa) {
          frasesNuevas.forEach((w) => { aprendizajeReportado[w] = 1; });
          for (let j = 0; j < frasesNuevas.length; j += 100) {
            fetch('/api/i18n/aprender', {
              method: 'POST', headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ palabras: frasesNuevas.slice(j, j + 100) }),
            }).catch(() => {});
          }
        }
      } catch (e) { /* sin internet — traduce lo que la bolsa ya tenga */ }
      pedidoEnCurso = null;
    })();
    await pedidoEnCurso;
  }

  function recolectarPalabras(raiz) {
    const walker = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && esNodoVisible(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const palabras = [];
    while (walker.nextNode()) {
      const crudo = walker.currentNode.nodeValue;
      palabras.push(...palabrasDe(crudo));
      const frase = (crudo || '').trim().toLowerCase();
      if (frase.indexOf(' ') !== -1 && frase.length < 280 && frase.length > 4) palabras.push(frase);
    }
    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((inp) => {
      palabras.push(...palabrasDe(inp.placeholder));
      const fraseInp = (inp.placeholder || '').trim().toLowerCase();
      if (fraseInp.indexOf(' ') !== -1 && fraseInp.length < 280 && fraseInp.length > 4) palabras.push(fraseInp);
    });
    return palabras;
  }

  // traduce una frase completa: primero coincidencia exacta de interfaz, luego frases
  // largas del diccionario, luego palabra por palabra con similitud de formas (orden literal)
  function traducirTexto(texto) {
    if (!texto || !texto.trim()) return texto;
    const limpio = texto.trim();
    const exacta = interfaz[limpio] || interfaz[limpio.toLowerCase()];
    if (exacta) return preservarMayusculas(texto, exacta);
    const enMemoria = aprendidas[clave(limpio)];
    if (enMemoria) return preservarMayusculas(texto, enMemoria);
    if (limpio.indexOf(' ') !== -1) {
      const fraseBolsa = diccionario[limpio.toLowerCase()];
      if (fraseBolsa) return preservarMayusculas(texto, fraseBolsa);
    }
    // frases exactas dentro del texto: se reemplaza primero la mas larga que contenga
    if (!traducirTexto._frasesOrden) {
      traducirTexto._frasesOrden = Object.keys(interfaz).filter((k) => k.length > 6).sort((a, b) => b.length - a.length);
    }
    const traducciones = [];
    let conFrases = texto;
    traducirTexto._frasesOrden.forEach((frase) => {
      if (conFrases.indexOf(frase) !== -1) {
        const marca = '\uE000' + traducciones.length + '\uE001';
        traducciones.push(interfaz[frase]);
        conFrases = conFrases.split(frase).join(marca);
      }
    });
    if (traducciones.length) {
      const segmentos = conFrases.split(/(\uE000\d+\uE001)/);
      let armado = '';
      segmentos.forEach((seg) => {
        const hallada = seg.match(/^\uE000(\d+)\uE001$/);
        if (hallada) armado += traducciones[parseInt(hallada[1], 10)];
        else if (seg.trim()) armado += traducirPalabras(seg);
        else armado += seg;
      });
      return armado;
    }
    return traducirPalabras(texto);
  }

  // lugares de costa rica — jamas se traducen aunque el diccionario tenga ruido (Cartago != carthage)
  const LUGARES_CR = new Set(('san jose,cartago,heredia,alajuela,puntarenas,limon,guanacaste,liberia,quepos,jaco,manuel antonio,monteverde,la fortuna,tamarindo,puerto viejo,dominical,uvita,ospenal,pavones,santa teresa,montezuma,nosara,samara,nicoya,ojochal,golfito,turrialba,guapiles,siquirres,parismina,tortuguero,sarapiqui,zarcero,ciudad quesada,la union,carthago,paraiso,orosi,paraíso').split(','));
  const esLugarCR = (c) => LUGARES_CR.has(c);

  // una palabra es traducible si el diccionario la cubre directamente o por similitud de formas
  function traducible(c) {
    if (!/^[a-záéíóúñü]+$/.test(c)) return false;
    if (diccionario[c]) return true;
    if (c.endsWith('es') && diccionario[c.slice(0, -2)]) return true;
    if (c.endsWith('s') && diccionario[c.slice(0, -1)]) return true;
    if (c.endsWith('a') && diccionario[c.slice(0, -1) + 'o']) return true;
    return false;
  }

  // palabra por palabra conservando lo que no sea palabra (numeros, precios, signos)
  // las secuencias de palabras con mayuscula inicial seguidas son nombres propios
  // (Bajo el Sol, Costa Rica, San Jose) — jamas se traducen (orden literal 2026-12-25)
  function traducirPalabras(texto) {
    const partes = texto.split(/(\s+|[,.;:!?¿¡()«»"'\[\]—–-])/);
    const esPalabra = (x) => /^[A-ZÁÉÍÓÚÑ][a-záéíóúñü]/.test(x || '');
    const esConector = (x) => /^(el|la|los|las|de|del|y|en)$/i.test((x || '').trim());
    const vecino = (ix, paso) => {
      let j = ix + paso;
      while (j >= 0 && j < partes.length) {
        const v = partes[j];
        if (!v || !v.trim()) { j += paso; continue; }
        if (esConector(v)) { j += paso; continue; }
        return v;
      }
      return null;
    };
    const protegido = partes.map((pieza, ix) => {
      if (!pieza || !pieza.trim()) return false;
      if (esPalabra(pieza)) return esPalabra(vecino(ix, -1)) || esPalabra(vecino(ix, 1));
      if (esConector(pieza)) return esPalabra(vecino(ix, -1)) && esPalabra(vecino(ix, 1));
      return false;
    });
    partes.forEach((pieza, ix) => {
      if (protegido[ix]) return;
      const antes = partes[ix - 2];
      const despues = partes[ix + 2];
      if ((protegido[ix - 2] || esPalabra(antes)) && (protegido[ix + 2] || esPalabra(despues))) protegido[ix] = true;
    });
    const ADJETIVOS = new Set(('rojo,roja,rojos,rojas,grande,grandes,pequeño,pequeña,pequeños,pequeñas,hermoso,hermosa,hermosos,hermosas,lindo,linda,lindos,lindas,bonito,bonita,bonitos,bonitas,nuevo,nueva,nuevos,nuevas,viejo,vieja,viejos,viejas,bueno,buena,buenos,buenas,malo,mala,malos,malas,alto,alta,altos,altas,bajo,baja,bajos,bajas,largo,larga,largos,largas,corto,corta,cortos,cortas,frío,fría,caliente,calientes,fresco,fresca,seco,seca,mojado,mojada,limpio,limpia,sucio,sucia,rápido,rápida,lento,lenta,fácil,fáciles,difícil,difíciles,fuerte,fuertes,débil,suave,suaves,duro,dura,lleno,llena,vacío,vacía,abierto,abierta,cerrado,cerrada,moderno,moderna,antiguo,antigua,barato,barata,caro,cara,gratis,libre,libres,perfecto,perfecta,especial,especiales,cómodo,cómoda,amplio,amplia,tranquilo,tranquila,seguro,segura,privado,privada,público,pública,tropical,tropicales,verde,verdes,azul,azules,blanco,blanca,negro,negra,amarillo,amarilla').split(','));
    const NO_SWAP = new Set(('el,la,los,las,un,una,de,del,en,y,o,con,sin,por,para,the,a,an,and,or,of,in,on,with,for').split(','));
    const marcas = partes.map((pieza) => ADJETIVOS.has((pieza || '').toLowerCase()));
    let cambio = false;
    const traducidas = partes.map((pieza, ix) => {
      if (!pieza || !pieza.trim() || /^\d/.test(pieza)) return pieza;
      if (pieza.length < 2 && !FUNCION[clave(pieza)]) return pieza;
      if (protegido[ix]) return pieza;
      // las palabras con mayuscula inicial que no tienen traduccion por ninguna via se tratan
      // como nombres propios — Cartago, San Jose, Bajo el Sol (orden literal 2026-12-26)
      const c = clave(pieza);
      if (!/^[a-záéíóúñü]+$/.test(c)) return pieza;
      if (esLugarCR(c)) return pieza;
      if (/^[A-ZÁÉÍÓÚÑ]/.test(pieza) && !traducible(c)) return pieza;
      const originalBajo = pieza.toLowerCase();
      let trad = diccionario[originalBajo] || diccionario[c];
      if (!trad) {
        // similitud de formas: plurales y femeninos simples caen al lema
        if (c.endsWith('es') && diccionario[c.slice(0, -2)]) trad = diccionario[c.slice(0, -2)];
        else if (c.endsWith('s') && diccionario[c.slice(0, -1)]) trad = diccionario[c.slice(0, -1)];
        else if (c.endsWith('a') && diccionario[c.slice(0, -1) + 'o']) trad = diccionario[c.slice(0, -1) + 'o'];
      }
      if (trad) {
        cambio = true;
        return preservarMayusculas(pieza, trad);
      }
      return pieza;
    });
    // reordenar: el adjetivo ingles va antes del sustantivo — se intercambia con la palabra traducida anterior
    if (cambio) {
      for (let ix = 2; ix < traducidas.length; ix++) {
        if (!marcas[ix]) continue;
        const espacio = traducidas[ix - 1];
        if (espacio !== ' ') continue;
        const anteriorOriginal = (partes[ix - 2] || '').toLowerCase();
        const anteriorTrad = traducidas[ix - 2];
        if (!anteriorTrad || !/^[A-Za-z]/.test(anteriorTrad)) continue;
        if (NO_SWAP.has(anteriorOriginal) || NO_SWAP.has(anteriorTrad.toLowerCase())) continue;
        if (!/^[a-záéíóúñü]+$/.test(anteriorOriginal)) continue;
        const adj = traducidas[ix];
        traducidas[ix] = anteriorTrad;
        traducidas[ix - 2] = adj;
      }
    }
    const salida = traducidas.join('');
    return cambio ? salida : texto;
  }

  function preservarMayusculas(origen, traduccion) {
    if (!origen || !traduccion) return traduccion;
    if (origen === origen.toUpperCase() && origen.length > 1) return traduccion.toUpperCase();
    if (origen[0] === origen[0].toUpperCase()) return traduccion[0].toUpperCase() + traduccion.slice(1);
    return traduccion;
  }

  function esNodoVisible(nodo) {
    const padre = nodo.parentElement;
    if (!padre) return false;
    const tag = padre.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA') return false;
    if (padre.closest && padre.closest('#selectorIdioma, script, style')) return false;
    return true;
  }

  function caminarYTraducir(raiz, accion) {
    const walker = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.nodeValue && n.nodeValue.trim() && esNodoVisible(n) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT),
    });
    const nodos = [];
    while (walker.nextNode()) nodos.push(walker.currentNode);
    nodos.forEach(accion);
    // placeholders de inputs tambien se traducen
    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach((inp) => {
      if (accion === traducirNodo) {
        if (!inp.dataset.phOrig) inp.dataset.phOrig = inp.placeholder;
        inp.placeholder = traducirTexto(inp.dataset.phOrig);
      } else if (inp.dataset.phOrig) {
        inp.placeholder = inp.dataset.phOrig;
      }
    });
  }

  function traducirNodo(nodo) {
    if (!originales.has(nodo)) originales.set(nodo, nodo.nodeValue);
    const original = originales.get(nodo);
    const traducido = traducirTexto(original);
    if (traducido !== nodo.nodeValue) nodo.nodeValue = traducido;
  }

  function restaurarNodo(nodo) {
    if (originales.has(nodo)) nodo.nodeValue = originales.get(nodo);
  }

  let temporizadorBolsa = null;

  async function activarIngles() {
    activo = true;
    // primero pedir la bolsa de las palabras que la pagina realmente usa —
    // despues traducir con todo a la mano (orden literal 2026-12-26)
    await pedirBolsa(recolectarPalabras(document.body));
    if (!activo) return;
    caminarYTraducir(document.body, traducirNodo);
    if (!observador) {
      observador = new MutationObserver((muts) => {
        if (!activo) return;
        const nuevas = [];
        muts.forEach((m) => {
          m.addedNodes.forEach((n) => {
            if (n.nodeType === Node.ELEMENT_NODE) nuevas.push(...recolectarPalabras(n));
            else if (n.nodeType === Node.TEXT_NODE) nuevas.push(...palabrasDe(n.nodeValue));
          });
          if (m.type === 'characterData' && m.target) nuevas.push(...palabrasDe(m.target.nodeValue));
        });
        const aplicar = () => {
          muts.forEach((m) => {
            m.addedNodes.forEach((n) => {
              if (n.nodeType === Node.TEXT_NODE) traducirNodo(n);
              else if (n.nodeType === Node.ELEMENT_NODE) caminarYTraducir(n, traducirNodo);
            });
            if (m.type === 'characterData' && m.target) traducirNodo(m.target);
          });
        };
        if (nuevas.length) {
          clearTimeout(temporizadorBolsa);
          temporizadorBolsa = setTimeout(async () => {
            await pedirBolsa(nuevas);
            if (activo) aplicar();
          }, 250);
        } else {
          aplicar();
        }
      });
      observador.observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }

  function activarEspanol() {
    activo = false;
    caminarYTraducir(document.body, restaurarNodo);
  }

  function pintarSelector() {
    // el selector vive dentro del footer del sitio, jamas flotante — si la pagina
    // no tiene footer no se muestra para no tapar nada (orden literal 2026-12-25)
    if (document.getElementById('selectorIdioma')) return;
    const footer = document.querySelector('.site-footer');
    if (!footer) return;
    const caja = document.createElement('div');
    caja.id = 'selectorIdioma';
    caja.style.cssText = 'display:flex;justify-content:center;gap:10px;padding:16px 0 4px;margin-top:14px;border-top:1px solid rgba(255,255,255,0.16);font-family:inherit;';
    const actual = idiomaActual();
    const estiloBtn = (encendido) => 'border:1.5px solid rgba(255,255,255,0.45); border-radius:999px; padding:9px 18px; font-size:0.85rem; font-weight:800; cursor:pointer; font-family:inherit; transition:background 0.2s;' +
      (encendido ? 'background:linear-gradient(135deg,#a07d3a,#7a5230); color:#fff; border-color:transparent;' : 'background:transparent; color:inherit;');
    caja.innerHTML = '<button type="button" data-lang="es" style="' + estiloBtn(actual === 'es') + '">🇨🇷 Español</button>' +
      '<button type="button" data-lang="en" style="' + estiloBtn(actual === 'en') + '">🇺🇸 English</button>';
    caja.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-lang]');
      if (!b) return;
      const lang = b.dataset.lang;
      try { localStorage.setItem(CLAVE_IDIOMA, lang); } catch (e) {}
      caja.querySelectorAll('button').forEach((x) => { x.style.cssText = estiloBtn(x.dataset.lang === lang); });
      await cargarDiccionarios();
      if (lang === 'en') activarIngles();
      else activarEspanol();
    });
    footer.appendChild(caja);
  }

  async function arrancar() {
    pintarSelector();
    if (idiomaActual() === 'en') {
      await cargarDiccionarios();
      activarIngles();
    }
  }

  const vigiliaFooter = new MutationObserver(() => {
    if (!document.getElementById('selectorIdioma') && document.querySelector('.site-footer')) pintarSelector();
  });
  vigiliaFooter.observe(document.documentElement, { childList: true, subtree: true });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
