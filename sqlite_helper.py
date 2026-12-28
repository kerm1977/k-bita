# sqlite_helper.py — SQLite al maximo poder, generado por La Matriz.
# WAL + pragmas de rendimiento + indices + asincronia. Importar y usar: db = abrir('midb.db')
import os, sqlite3, threading
from queue import Queue

# pragmas de rendimiento — el mayor provecho de SQLite sin cambiar una linea de la app
PRAGMAS = [
    'PRAGMA journal_mode = WAL',        # escritura sin bloquear lectura — concurrente real
    'PRAGMA synchronous = NORMAL',      # rapido y seguro en WAL
    'PRAGMA foreign_keys = ON',         # integridad referencial activa
    'PRAGMA cache_size = -16000',       # 16 MB de cache en memoria por conexion
    'PRAGMA temp_store = MEMORY',       # temporales en RAM, no en disco
    'PRAGMA mmap_size = 134217728',     # 128 MB mapeados en memoria — lecturas veloces
    'PRAGMA busy_timeout = 5000',       # espera 5s si hay bloqueo en vez de fallar
    'PRAGMA optimize',                  # el motor se autooptimiza al abrir
]

def abrir(ruta):
    """Abre la base con todo el poder activado — usar en vez de sqlite3.connect directo."""
    os.makedirs(os.path.dirname(os.path.abspath(ruta)), exist_ok=True)
    con = sqlite3.connect(ruta, timeout=10, check_same_thread=False)
    con.row_factory = sqlite3.Row
    for p in PRAGMAS:
        try:
            con.execute(p)
        except Exception:
            pass
    return con

def crear_indice(con, tabla, columnas, nombre=None, unico=False):
    """Crea un indice si no existe — las consultas vuelan."""
    if isinstance(columnas, str):
        columnas = [columnas]
    nombre = nombre or ('idx_' + tabla + '_' + '_'.join(columnas))
    u = 'UNIQUE ' if unico else ''
    sql = 'CREATE %sINDEX IF NOT EXISTS %s ON "%s" (%s)' % (u, nombre, tabla, ', '.join('"%s"' % c for c in columnas))
    con.execute(sql)
    con.commit()
    return nombre

def analizar(con):
    """ANALYZE periodico — el planificador elige los mejores caminos."""
    con.execute('ANALYZE')
    con.commit()

def vacuum(con):
    """Compacta la base — correr de madrugada o tras borrados grandes."""
    con.execute('VACUUM')

def salud(con):
    """Diagnostico de la base — modo journal, tamano de cache, integridad."""
    out = {}
    for k, q in [('journal_mode', 'PRAGMA journal_mode'), ('integridad', 'PRAGMA integrity_check'),
                 ('cache_size', 'PRAGMA cache_size'), ('foreign_keys', 'PRAGMA foreign_keys')]:
        try:
            out[k] = con.execute(q).fetchone()[0]
        except Exception as e:
            out[k] = 'error: ' + str(e)[:40]
    return out

# ---------- ASINCRONIA ----------
# conexion por hilo + cola de escritura: muchas lecturas concurrentes, escrituras serializadas
# (el patron correcto para SQLite — no pelear con locks a mano)
_local = threading.local()

def conexion_hilo(ruta):
    """Una conexion por hilo — segura para servidores con workers."""
    if not getattr(_local, 'con', None):
        _local.con = abrir(ruta)
    return _local.con

class EscritorAsync:
    """Escrituras en segundo plano con reintentos — la app no se traba esperando disco."""
    def __init__(self, ruta):
        self.ruta = ruta
        self.cola = Queue()
        self.hilo = threading.Thread(target=self._trabajar, daemon=True)
        self.hilo.start()

    def _trabajar(self):
        con = abrir(self.ruta)
        while True:
            sql, params, intentos = self.cola.get()
            try:
                con.execute(sql, params or ())
                con.commit()
            except Exception:
                if intentos < 3:
                    import time
                    time.sleep(0.5 * (intentos + 1))
                    self.cola.put((sql, params, intentos + 1))

    def escribir(self, sql, params=None):
        """Encola una escritura — vuelve al instante, se ejecuta sola con reintentos."""
        self.cola.put((sql, params, 0))

# si aiosqlite esta instalado (arsenal de la matriz) se expone el helper async nativo
try:
    import aiosqlite
    async def abrir_async(ruta):
        """Version async nativa para apps con asyncio — mismo poder, misma base."""
        con = await aiosqlite.connect(ruta)
        con.row_factory = aiosqlite.Row
        for p in PRAGMAS:
            try:
                await con.execute(p)
            except Exception:
                pass
        return con
except ImportError:
    pass
