# api publica v1 — contrato para la aplicacion movil/web gemela
# misma data, mismo formato, lista para consumo externo
from flask import Blueprint, jsonify, request, session, Response
import time

SUPERUSUARIOS = {'kenth1977@gmail.com', 'lthikingcr@gmail.com'}

api_v1 = Blueprint('api_v1', __name__, url_prefix='/api/v1')

def _cuenta_anuncios(id_prop):
    """1 si tiene anuncios de hoy en adelante — el simbolito de novedad en la tarjeta"""
    try:
        from motor_db import conexion_nucleo, inicializar
        from datetime import date
        inicializar()
        con = conexion_nucleo()
        return con.execute('SELECT COUNT(*) FROM anuncios WHERE propiedad=? AND fecha>=?',
                           (str(id_prop), date.today().isoformat())).fetchone()[0]
    except Exception:
        return 0

def normalizar_propiedad(p):
    """formato canonico de una estancia para la app gemela"""
    return {
        'id': p.get('id'),
        'nombre': p.get('nombre'),
        'tipo': p.get('tipo'),
        'descripcion': p.get('descripcion', ''),
        'provincia': p.get('provincia'),
        'canton': p.get('canton'),
        'direccion': p.get('direccion', ''),
        'lat': p.get('lat'),
        'lng': p.get('lng'),
        'precio_crc': p.get('precio_crc'),
        'precio_nino': p.get('precio_nino') or 0,
        'ict': p.get('ict', ''),
        'precio_usd': p.get('precio_usd'),
        'comision': p.get('comision', 'no'),
        'pagos': p.get('pagos', []),
        'filtros': p.get('filtros', []),
        'amenidades': p.get('amenidades', []),
        'habitaciones': p.get('habitaciones', {}),
        'alojamiento_extra': p.get('alojamiento_extra') if isinstance(p.get('alojamiento_extra'), dict) else {},
        'camas': p.get('camas', []),
        'fotos': p.get('fotos', []),
        'estado': p.get('estado', 'pendiente_revision'),
        'verificado': bool(p.get('verificado_admin') == 'si'),
        'pagos_publicos': p.get('pagos_publicos', 'si'),
        'sinpe_numero': p.get('sinpe_numero', '') if p.get('pagos_publicos') == 'si' else '',
        'cuenta_crc': p.get('cuenta_crc', '') if p.get('pagos_publicos') == 'si' else '',
        'cuenta_usd': p.get('cuenta_usd', '') if p.get('pagos_publicos') == 'si' else '',
        'cuentas': p.get('cuentas', []) if p.get('pagos_publicos') == 'si' else [],
        'maps': p.get('maps', ''),
        'waze': p.get('waze', ''),
        'telefono': p.get('telefono', ''),
        'redes_sociales': p.get('redes_sociales', {}),
        'dueno': p.get('dueno', ''),
        'promos': p.get('promos', {}) if isinstance(p.get('promos'), dict) else {},
        'temporada_baja': p.get('temporada_baja', {}) if isinstance(p.get('temporada_baja'), dict) else {},
        'temporada_alta': p.get('temporada_alta', {}) if isinstance(p.get('temporada_alta'), dict) else {},
        'rangos': p.get('rangos', []) if isinstance(p.get('rangos'), list) else [],
        'descuento': p.get('descuento', {}) if isinstance(p.get('descuento'), dict) else {},
        'capacidad': int(p.get('capacidad') or 0),
        'tiene_anuncio': _cuenta_anuncios(p.get('id')),
        'es_nueva': bool(p.get('creado') and (int(time.time()) - int(p.get('creado'))) < 7 * 86400),
        'horario': p.get('horario', {}),
        'servicios': p.get('servicios', p.get('amenidades', [])),
        'normas': p.get('normas') or {},
    }

def _personas_reserva(fila_personas, capacidad):
    # las reservas viejas sin dato de personas cuentan como dos — la pareja tipica.
    # jamas como cupo completo: esa regla bloqueaba las fechas para todos los demas
    if fila_personas is None:
        return 2
    try:
        n = int(fila_personas)
        return n if n > 0 else 2
    except Exception:
        return 2

def _migrar_personas(con):
    # la columna personas en reservaciones — migracion segura e idempotente
    try:
        con.execute('SELECT personas FROM reservaciones LIMIT 1')
    except Exception:
        try:
            con.execute('ALTER TABLE reservaciones ADD COLUMN personas INTEGER')
            con.commit()
        except Exception:
            pass

def _slug_desde_nombre(nombre):
    # los santillos -> los-santillos, cabanas nubosas -> cabanas-nubosas
    import unicodedata, re as regex
    texto = unicodedata.normalize('NFKD', str(nombre or '')).encode('ascii', 'ignore').decode('ascii')
    texto = regex.sub(r'[^a-zA-Z0-9\s-]', '', texto).strip().lower()
    texto = regex.sub(r'[\s-]+', '-', texto)
    return texto[:60] or 'comercio'

def _slug_unico(con, base, excluir_id=None):
    # si el slug ya lo tiene otro comercio, se agrega -2, -3...
    slug = base
    n = 2
    while True:
        fila = con.execute('SELECT id FROM propiedades WHERE slug=?', (slug,)).fetchone()
        if not fila or (excluir_id is not None and str(fila[0]) == str(excluir_id)):
            return slug
        slug = base + '-' + str(n)
        n += 1
        if n > 99:
            return base + '-' + str(int(time.time()))

def _slug_de_estancia(con, id_estancia):
    # lee el slug o lo genera del nombre si la estancia aun no tiene
    fila = con.execute('SELECT nombre, slug FROM propiedades WHERE id=?', (str(id_estancia),)).fetchone()
    if not fila:
        return None
    if fila[1]:
        return fila[1]
    base = _slug_desde_nombre(fila[0])
    slug = _slug_unico(con, base, excluir_id=id_estancia)
    try:
        con.execute('UPDATE propiedades SET slug=? WHERE id=?', (slug, str(id_estancia)))
        con.commit()
    except Exception:
        pass
    return slug

def _aviso_dueno(id_estancia, tipo, texto):
    """notificacion inmediata para el dueño del alojamiento"""
    from motor_db import conexion_nucleo, inicializar
    from acceso_db import buscar_propiedades
    try:
        inicializar()
        dueno = ''
        nombre = ''
        for p in buscar_propiedades(limite=500):
            if str(p.get('id')) == str(id_estancia):
                dueno = p.get('dueno') or ''
                nombre = p.get('nombre') or ''
                break
        if not dueno or dueno == 'invitado':
            return
        con = conexion_nucleo()
        con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                    (dueno, tipo, texto.replace('{nombre}', nombre), int(time.time())))
        # la notificacion tambien viaja al correo (orden 2026-12-21)
        try:
            from correo import aviso_notificacion
            aviso_notificacion(dueno, texto.replace('{nombre}', nombre))
        except Exception:
            pass
        con.commit()
    except Exception:
        pass

# ============================================================================
# estadisticas del comercio — solo el dueño (o superusuario) las consulta
# ============================================================================
def _tabla_eventos():
    """eventos de uso por estancia — en consultas.db, donde viven las metricas"""
    from motor_db import conexion_consultas
    con = conexion_consultas()
    con.execute("""CREATE TABLE IF NOT EXISTS estancia_eventos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        estancia TEXT NOT NULL,
        tipo TEXT NOT NULL,
        momento INTEGER NOT NULL)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_eventos_estancia ON estancia_eventos(estancia, tipo)')
    con.commit()

def _tabla_favoritos():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute("""CREATE TABLE IF NOT EXISTS favoritos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        estancia TEXT NOT NULL,
        usuario TEXT NOT NULL,
        momento INTEGER NOT NULL,
        UNIQUE(estancia, usuario)
    )""")
    con.execute("""CREATE TABLE IF NOT EXISTS modificaciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        estancia TEXT NOT NULL,
        momento INTEGER NOT NULL,
        campos TEXT NOT NULL
    )""")
    con.commit()
    return con
