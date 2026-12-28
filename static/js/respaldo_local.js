// respaldo_local.js — EMERGENCIA SOLAMENTE.
// SQLite en el servidor es siempre la base principal. IndexedDB solo se lee
// cuando no hay internet o el servidor no responde — nunca en operacion normal.
// La escritura del espejo es silenciosa y no interfiere: solo actualiza la copia
// de emergencia cuando la red si funciona.
(function () {
  const NOMBRE_DB = 'cabinasymas-emergencia';
  const VERSION = 1;
  let db = null;

  function abrir() {
    return new Promise((resolver) => {
      if (db) return resolver(db);
      const req = indexedDB.open(NOMBRE_DB, VERSION);
      req.onupgradeneeded = (e) => {
        const d = e.target.result;
        if (!d.objectStoreNames.contains('estancias')) {
          d.createObjectStore('estancias', { keyPath: 'id' });
        }
        if (!d.objectStoreNames.contains('sesion')) {
          d.createObjectStore('sesion', { keyPath: 'clave' });
        }
      };
      req.onsuccess = () => { db = req.result; resolver(db); };
      req.onerror = () => resolver(null);
    });
  }

  function leerTodos(tienda) {
    return abrir().then((d) => new Promise((resolver) => {
      if (!d) return resolver([]);
      const req = d.transaction(tienda).objectStore(tienda).getAll();
      req.onsuccess = () => resolver(req.result || []);
      req.onerror = () => resolver([]);
    })).catch(() => []);
  }

  window.respaldoLocal = {
    // escritura silenciosa — solo cuando la red funciono; mantiene fresca la copia de emergencia
    async actualizarCopia() {
      if (!navigator.onLine) return;
      try {
        const r = await fetch('/api/v1/estancias');
        if (!r.ok) return;
        const datos = await r.json();
        const lista = datos.estancias || datos.propiedades || [];
        const d = await abrir();
        if (!d) return;
        const tx = d.transaction('estancias', 'readwrite');
        lista.forEach((p) => tx.objectStore('estancias').put(p));
      } catch (e) {}
    },
    // LECTURA DE EMERGENCIA — solo se llama cuando el fetch principal ya fallo
    async estanciasDeEmergencia() {
      return leerTodos('estancias');
    },
    async sesionDeEmergencia() {
      const filas = await leerTodos('sesion');
      return filas.find((f) => f.clave === 'yo') || null;
    },
    // helper general: intenta la red primero; SOLO si falla, usa la copia local
    async estanciasConRespaldo() {
      try {
        const r = await fetch('/api/v1/estancias');
        if (!r.ok) throw new Error('servidor');
        const datos = await r.json();
        return { estancias: datos.estancias || datos.propiedades || [], desdeEmergencia: false };
      } catch (e) {
        const copia = await leerTodos('estancias');
        return { estancias: copia, desdeEmergencia: true };
      }
    },
  };

  // la copia se refresca sola estando en linea — nunca se lee en operacion normal
  window.respaldoLocal.actualizarCopia();
})();
