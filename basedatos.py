# basedatos.py — SQLite endurecido multi-dominio.
# Extraido de la matriz (Emprendedores) y generalizado por AppFactory:
# velocidad tipo MySQL + seguridad maxima en cada conexion, sin logica de negocio.
# Datos de la app en db.db — credenciales de usuarios aisladas en usuarios.db.
import os
import sqlite3

BASE = os.path.dirname(os.path.abspath(__file__))
DB_DATOS = os.environ.get('DB_DATOS', os.path.join(BASE, 'db.db'))
DB_USUARIOS = os.environ.get('DB_USUARIOS', os.path.join(BASE, 'usuarios.db'))

PRAGMAS = (
    # -- Velocidad / concurrencia --
    'PRAGMA journal_mode=WAL',       # lecturas y escrituras a la par
    'PRAGMA synchronous=NORMAL',     # fsync relajado, igual seguro en WAL
    'PRAGMA cache_size=-64000',      # 64 MB de cache en RAM
    'PRAGMA temp_store=MEMORY',      # tablas temporales en memoria
    'PRAGMA mmap_size=268435456',    # 256 MB mmap: lecturas directas
    'PRAGMA busy_timeout=5000',      # espera 5s ante bloqueos, no error
    # -- Seguridad / consistencia --
    'PRAGMA foreign_keys=ON',        # integridad referencial real
    'PRAGMA trusted_schema=OFF',     # cierra vectores de inyeccion por esquema
    'PRAGMA secure_delete=ON',       # borrado real de datos eliminados
)


def conectar(path):
    """Conexion SQLite endurecida: aplica toda la armadura de PRAGMAs."""
    con = sqlite3.connect(path, timeout=15, check_same_thread=False)
    con.row_factory = sqlite3.Row
    for p in PRAGMAS:
        con.execute(p)
    return con


def db():
    """Base de datos de la aplicacion (documentos)."""
    con = conectar(DB_DATOS)
    con.execute(
        'CREATE TABLE IF NOT EXISTS doc ('
        'store TEXT, doc_id TEXT, data TEXT, updated INTEGER, '
        'PRIMARY KEY (store, doc_id))')
    con.execute('CREATE INDEX IF NOT EXISTS idx_doc_updated ON doc(updated)')
    return con


def db_usuarios():
    """Base dedicada de usuarios: aislada, endurecida e indexada."""
    con = conectar(DB_USUARIOS)
    con.execute(
        'CREATE TABLE IF NOT EXISTS usuarios ('
        'usuario TEXT PRIMARY KEY, hash TEXT, rol TEXT, datos TEXT, creado INTEGER)')
    con.execute('CREATE INDEX IF NOT EXISTS idx_u_rol ON usuarios(rol)')
    return con


def migrar_usuarios_legacy():
    """Migra usuarios que hayan quedado en db.db (versiones viejas) hacia usuarios.db."""
    try:
        viejo = conectar(DB_DATOS)
        filas = list(viejo.execute('SELECT usuario, hash, rol, datos, creado FROM usuarios'))
    except Exception:
        return 0
    if not filas:
        return 0
    nuevo = db_usuarios()
    n = 0
    for f in filas:
        ya = nuevo.execute('SELECT 1 FROM usuarios WHERE usuario=?', (f['usuario'],)).fetchone()
        if not ya:
            nuevo.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
                          (f['usuario'], f['hash'], f['rol'], f['datos'], f['creado']))
            n += 1
    nuevo.commit()
    try:
        viejo.execute('DROP TABLE usuarios')
        viejo.commit()
    except Exception:
        pass
    viejo.close()
    nuevo.close()
    return n
