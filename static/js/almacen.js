// almacenamiento offline — IndexedDB como motor principal,
// localStorage como respaldo automatico si IndexedDB no esta disponible o falla
const AlmacenLocal = (() => {
  const DB_NOMBRE = 'cabinas_estadias_db';
  const DB_VERSION = 1;
  const ALMACEN = 'datos';
  let db = null;
  let usandoIndexedDB = false;

  function abrirDB() {
    return new Promise((resolve) => {
      if (!window.indexedDB) return resolve(null);
      try {
        const req = indexedDB.open(DB_NOMBRE, DB_VERSION);
        req.onupgradeneeded = (e) => {
          const base = e.target.result;
          if (!base.objectStoreNames.contains(ALMACEN)) {
            base.createObjectStore(ALMACEN);
          }
        };
        req.onsuccess = (e) => resolve(e.target.result);
        req.onerror = () => resolve(null);
      } catch (err) {
        resolve(null);
      }
    });
  }

  async function init() {
    db = await abrirDB();
    usandoIndexedDB = !!db;
    return usandoIndexedDB;
  }

  function tx(modo) {
    return db.transaction(ALMACEN, modo).objectStore(ALMACEN);
  }

  async function guardar(clave, valor) {
    if (usandoIndexedDB) {
      try {
        await new Promise((resolve, reject) => {
          const req = tx('readwrite').put(valor, clave);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
        return true;
      } catch (err) {
        // caida de indexeddb a mitad de camino — respaldo localStorage
      }
    }
    try {
      localStorage.setItem('ce_' + clave, JSON.stringify(valor));
      return true;
    } catch (err) {
      return false;
    }
  }

  async function leer(clave) {
    if (usandoIndexedDB) {
      try {
        const valor = await new Promise((resolve, reject) => {
          const req = tx('readonly').get(clave);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (valor !== undefined) return valor;
      } catch (err) {
        // sigue al respaldo
      }
    }
    try {
      const crudo = localStorage.getItem('ce_' + clave);
      return crudo !== null ? JSON.parse(crudo) : undefined;
    } catch (err) {
      return undefined;
    }
  }

  async function borrar(clave) {
    if (usandoIndexedDB) {
      try {
        await new Promise((resolve) => {
          const req = tx('readwrite').delete(clave);
          req.onsuccess = () => resolve();
          req.onerror = () => resolve();
        });
      } catch (err) {}
    }
    try {
      localStorage.removeItem('ce_' + clave);
    } catch (err) {}
  }

  function motorActivo() {
    return usandoIndexedDB ? 'indexeddb' : 'localstorage';
  }

  return { init, guardar, leer, borrar, motorActivo };
})();
