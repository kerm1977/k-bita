# motor de datos — doble sqlite con wal, indices y alto rendimiento
# nucleo.db: empresas, usuarios, propiedades (la parte logica del negocio)
# consultas.db: busquedas, eventos, metricas de uso (datos operativos de terceros)
import sqlite3
import os
import threading
import time

CARPETA = os.path.dirname(os.path.abspath(__file__))
DB_NUCLEO = os.path.join(CARPETA, 'nucleo.db')
DB_CONSULTAS = os.path.join(CARPETA, 'consultas.db')

# un hilo no bloquea a otro — cada conexion es independiente con wal
_hilo = threading.local()

def _conectar(ruta):
    con = sqlite3.connect(ruta, timeout=15, check_same_thread=False)
    con.row_factory = sqlite3.Row
    # wal — lectores y escritores simultaneos sin bloquearse entre si
    con.execute('PRAGMA journal_mode=WAL')
    con.execute('PRAGMA synchronous=NORMAL')
    con.execute('PRAGMA cache_size=-16000')
    con.execute('PRAGMA temp_store=MEMORY')
    con.execute('PRAGMA mmap_size=30000000')
    # espera hasta 5s si otra escritura ocupa la base — sin esto, dos peticiones
    # simultaneas en el servidor tiraban SQLITE_BUSY al azar (orden velocidad 2026-12-20)
    con.execute('PRAGMA busy_timeout=5000')
    return con

def _viva(con):
    # la conexion sigue abierta? — si alguien la cerro se detecta aqui
    try:
        con.execute('SELECT 1')
        return True
    except Exception:
        return False

def conexion_nucleo():
    con = getattr(_hilo, 'nucleo', None)
    if con is None or not _viva(con):
        _hilo.nucleo = _conectar(DB_NUCLEO)
    return _hilo.nucleo

def conexion_consultas():
    con = getattr(_hilo, 'consultas', None)
    if con is None or not _viva(con):
        _hilo.consultas = _conectar(DB_CONSULTAS)
    return _hilo.consultas

def inicializar():
    con = conexion_nucleo()
    con.executescript("""
    CREATE TABLE IF NOT EXISTS propiedades (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nombre TEXT NOT NULL,
      tipo TEXT,
      descripcion TEXT DEFAULT '',
      telefono TEXT DEFAULT '',
      provincia TEXT NOT NULL,
      canton TEXT NOT NULL,
      direccion TEXT DEFAULT '',
      lat REAL, lng REAL,
      precio_crc INTEGER DEFAULT 0,
      precio_nino INTEGER DEFAULT 0,
      precio_usd INTEGER DEFAULT 0,
      comision TEXT DEFAULT 'no',
      pagos TEXT DEFAULT '[]',
      filtros TEXT DEFAULT '[]',
      amenidades TEXT DEFAULT '[]',
      habitaciones TEXT DEFAULT '{}',
      camas TEXT DEFAULT '[]',
      fotos TEXT DEFAULT '[]',
      sinpe_numero TEXT DEFAULT '',
      cuenta_crc TEXT DEFAULT '',
      cuenta_usd TEXT DEFAULT '',
      cuentas TEXT DEFAULT '[]',
      pagos_publicos TEXT DEFAULT 'si',
      enlace_pago TEXT DEFAULT '',
      maps TEXT DEFAULT '',
      waze TEXT DEFAULT '',
      como_llegar TEXT DEFAULT '',
      ict TEXT DEFAULT 'no',
      estado TEXT DEFAULT 'pendiente_revision',
      creado INTEGER DEFAULT 0
    );
    -- indices de busqueda — el motor de rangos vuela con cientos de registros
    CREATE INDEX IF NOT EXISTS idx_precio ON propiedades(precio_crc);
    CREATE INDEX IF NOT EXISTS idx_provincia ON propiedades(provincia);
    CREATE INDEX IF NOT EXISTS idx_canton ON propiedades(canton);
    CREATE INDEX IF NOT EXISTS idx_tipo ON propiedades(tipo);
    CREATE INDEX IF NOT EXISTS idx_estado ON propiedades(estado);
    CREATE INDEX IF NOT EXISTS idx_geo ON propiedades(lat, lng);
    CREATE INDEX IF NOT EXISTS idx_precio_provincia ON propiedades(provincia, precio_crc);

    -- reservaciones y calificaciones: las tablas madre de la app — nacieron en la
    -- era legacy sin CREATE en el codigo; en una base nueva no existian y nadie
    -- podia reservar (auditoria 2026-12-20). aqui quedan para siempre.
    CREATE TABLE IF NOT EXISTS reservaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      propiedad TEXT, habitacion TEXT DEFAULT '',
      entrada TEXT, salida TEXT, huesped TEXT,
      estado TEXT DEFAULT 'confirmada', momento INTEGER,
      personas INTEGER, referencia TEXT,
      notas TEXT, asignacion TEXT
    );
    CREATE INDEX IF NOT EXISTS idx_res_prop ON reservaciones(propiedad, estado);
    CREATE INDEX IF NOT EXISTS idx_res_ref ON reservaciones(referencia);
    CREATE INDEX IF NOT EXISTS idx_res_fechas ON reservaciones(propiedad, entrada, salida);
    CREATE TABLE IF NOT EXISTS anuncios (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      propiedad TEXT NOT NULL, fecha TEXT DEFAULT '',
      tipo TEXT DEFAULT 'noticia', texto TEXT DEFAULT '',
      momento INTEGER NOT NULL,
      titulo TEXT DEFAULT '', imagen TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS calificaciones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      propiedad TEXT NOT NULL, estrellas INTEGER NOT NULL,
      votante TEXT NOT NULL, momento INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_calif_prop ON calificaciones(propiedad);
    """)
    con.commit()

    # migraciones de columnas — las viejas nacieron por ALTER suelto y varias jamas
    # existieron en el codigo; en una base nueva faltaban y rompian reservas,
    # escaner qr y fichas de estancia (auditoria 2026-12-20). idempotente siempre.
    for columna, tipo in (
        ('dueno', "TEXT DEFAULT ''"), ('normas', 'TEXT'), ('slug', 'TEXT'),
        ('verificado_admin', "TEXT DEFAULT ''"), ('capacidad', 'INTEGER'),
        ('horario', 'TEXT'), ('rangos', 'TEXT'),
        ('temporada_alta', 'TEXT'), ('temporada_baja', 'TEXT'),
        ('alojamiento_extra', 'TEXT'),
    ):
        try:
            con.execute('ALTER TABLE propiedades ADD COLUMN ' + columna + ' ' + tipo)
            con.commit()
        except Exception:
            pass  # ya existe — sqlite avisa duplicada y seguimos

    con2 = conexion_consultas()
    con2.executescript("""
    CREATE TABLE IF NOT EXISTS busquedas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provincia TEXT, canton TEXT, tipo TEXT,
      precio_min INTEGER, precio_max INTEGER,
      resultados INTEGER DEFAULT 0,
      momento INTEGER DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_busquedas_momento ON busquedas(momento);
    CREATE TABLE IF NOT EXISTS eventos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tipo TEXT, detalle TEXT DEFAULT '',
      momento INTEGER DEFAULT 0
    );
    CREATE INDEX IF NOT EXISTS idx_eventos_tipo ON eventos(tipo, momento);
    """)
    con2.commit()
    return True
