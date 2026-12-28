# ============================================================================
# BLINDAJE — ORDEN DIRECTA DE KENNETH (2026-12-18)
# Sistema de verificacion de comercios — PROHIBIDO modificar, mover o eliminar
# cualquier parte de este archivo. Cualquier cambio aqui requiere orden
# explicita del usuario. El registro es inmutable por diseno.
# ============================================================================
# verificacion.py — sistema de verificacion de comercios: registro inmutable,
# mensajes editables y datos de contacto para la pagina de revision
# (orden 2026-12-18 — el registro es append-only: jamas se edita ni se borra)
import time
import json as _json
from flask import Blueprint, jsonify, request, session

from api_base import SUPERUSUARIOS

ver = Blueprint('verificacion', __name__, url_prefix='/api/v1')

MENSAJE_CONTACTO_DEFECTO = ('Hola, mi nombre es {superusuario}, soy administrador de Kábita Costa Rica. '
                            'Necesitamos verificar que su negocio es real, por lo tanto me permito solicitarle '
                            'un minuto de su tiempo para terminar de confirmar los siguientes pasos. Muchas gracias.')
MENSAJE_ESCUDO_DEFECTO = ('Kábita Costa Rica hace constar que los administradores tuvieron la oportunidad '
                          'de verificar que esta estancia es real y es de confianza.')

def _es_super():
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return None
    if usuario in SUPERUSUARIOS or session.get('rol') == 'super':
        return usuario
    return None

def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    return conexion_nucleo()

def _tabla_verificaciones(con):
    con.execute('''CREATE TABLE IF NOT EXISTS verificaciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        estancia TEXT NOT NULL,
        nombre_estancia TEXT DEFAULT '',
        superusuario TEXT NOT NULL,
        accion TEXT NOT NULL,
        momento INTEGER NOT NULL,
        datos TEXT DEFAULT '{}')''')
    con.execute('''CREATE TABLE IF NOT EXISTS ajustes_verificacion (
        clave TEXT PRIMARY KEY,
        valor TEXT DEFAULT '')''')
    con.commit()
    return con

def _ajuste(con, clave, defecto):
    fila = con.execute('SELECT valor FROM ajustes_verificacion WHERE clave=?', (clave,)).fetchone()
    if fila and fila[0]:
        return fila[0]
    return defecto

@ver.route('/estancia/<int:id_estancia>/revision')
def datos_revision(id_estancia):
    """todo lo que el superusuario necesita para verificar: contacto del anfitrion,
    ubicacion, estado de verificacion y los mensajes editables"""
    if not _es_super():
        return jsonify({'ok': False, 'mensaje': 'solo administradores'}), 403
    import acceso_db
    props = acceso_db.buscar_propiedades(limite=1000)
    p = next((x for x in props if int(x.get('id') or 0) == id_estancia), None)
    if not p:
        return jsonify({'ok': False, 'mensaje': 'estancia no encontrada'}), 404
    con = _tabla_verificaciones(_con())
    # contacto del anfitrion desde la base de usuarios
    contacto = {}
    try:
        import basedatos
        c = basedatos.db_usuarios()
        dueno = p.get('dueno') or ''
        fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (dueno,)).fetchone()
        if fila:
            try:
                d = _json.loads(fila[0] or '{}')
                contacto = {
                    'nombre': d.get('nombre') or d.get('nombre_completo') or '',
                    'telefono': d.get('telefono') or '',
                    'correo': dueno,
                }
            except Exception:
                contacto = {'correo': dueno}
    except Exception:
        pass
    ultima = con.execute(
        'SELECT superusuario, momento, accion FROM verificaciones WHERE estancia=? ORDER BY momento DESC LIMIT 1',
        (str(id_estancia),)).fetchone()
    return jsonify({
        'ok': True,
        'estancia': {
            'id': p.get('id'),
            'nombre': p.get('nombre'),
            'tipo': p.get('tipo'),
            'provincia': p.get('provincia'),
            'canton': p.get('canton'),
            'direccion': p.get('direccion') or '',
            'lat': p.get('lat'),
            'lng': p.get('lng'),
            'telefono': p.get('telefono') or '',
            'dueno': p.get('dueno') or '',
            'verificado': bool(p.get('verificado_admin') == 'si'),
        },
        'contacto': contacto,
        'ultima_verificacion': {'superusuario': ultima[0], 'momento': ultima[1], 'accion': ultima[2]} if ultima else None,
        'mensajes': {
            'contacto': _ajuste(con, 'mensaje_contacto', MENSAJE_CONTACTO_DEFECTO),
            'escudo': _ajuste(con, 'mensaje_escudo', MENSAJE_ESCUDO_DEFECTO),
        },
        'superusuario': _es_super(),
    })

@ver.route('/estancia/<int:id_estancia>/verificar', methods=['POST'])
def confirmar_verificacion(id_estancia):
    """marca la verificacion tras la triple confirmacion del frontend y la asienta
    en el registro inmutable — append-only, jamas se edita ni se borra"""
    usuario = _es_super()
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'solo administradores verifican'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = _tabla_verificaciones(conexion_nucleo())
    try:
        con.execute("ALTER TABLE propiedades ADD COLUMN verificado_admin TEXT DEFAULT ''")
    except Exception:
        pass
    fila = con.execute('SELECT nombre, verificado_admin, dueno FROM propiedades WHERE id=?', (id_estancia,)).fetchone()
    if not fila:
        return jsonify({'ok': False, 'mensaje': 'estancia no encontrada'}), 404
    activar = fila[1] != 'si'
    con.execute('UPDATE propiedades SET verificado_admin=? WHERE id=?', ('si' if activar else '', id_estancia))
    momento = int(time.time())
    con.execute(
        'INSERT INTO verificaciones (estancia, nombre_estancia, superusuario, accion, momento, datos) VALUES (?,?,?,?,?,?)',
        (str(id_estancia), fila[0] or '', usuario, 'verificada' if activar else 'quitada', momento, '{}'))
    if activar and fila[2]:
        try:
            con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                        (fila[2], 'verificacion',
                         'Tu comercio fue verificado por la administración — el escudo verde ya aparece en tu tarjeta. Felicidades.',
                         momento))
            # la notificacion tambien viaja al correo (orden 2026-12-21)
            try:
                from correo import aviso_notificacion
                aviso_notificacion(fila[2], 'Tu comercio fue verificado por la administración — el escudo verde ya aparece en tu tarjeta. Felicidades.')
            except Exception:
                pass
        except Exception:
            pass
    con.commit()
    try:
        from vigia import avisar_supers, nombre_de_usuario
        quien = nombre_de_usuario(usuario)
        if activar:
            avisar_supers('verificacion', quien + ' verificó la estancia ' + (fila[0] or ('N.º ' + str(id_estancia))))
        else:
            avisar_supers('verificacion', quien + ' quitó la verificación de ' + (fila[0] or ('N.º ' + str(id_estancia))))
    except Exception:
        pass
    return jsonify({'ok': True, 'verificado': activar, 'momento': momento, 'superusuario': usuario})

@ver.route('/verificacion/mensajes', methods=['GET', 'PUT'])
def mensajes_verificacion():
    """los dos textos editables: el de contacto al anfitrion y el del escudo publico"""
    con = _tabla_verificaciones(_con())
    if request.method == 'GET':
        return jsonify({
            'ok': True,
            'contacto': _ajuste(con, 'mensaje_contacto', MENSAJE_CONTACTO_DEFECTO),
            'escudo': _ajuste(con, 'mensaje_escudo', MENSAJE_ESCUDO_DEFECTO),
        })
    if not _es_super():
        return jsonify({'ok': False, 'mensaje': 'solo administradores'}), 403
    datos = request.get_json(silent=True) or {}
    for clave in ('contacto', 'escudo'):
        texto = str(datos.get(clave) or '').strip()[:1200]
        if texto:
            con.execute('INSERT INTO ajustes_verificacion (clave, valor) VALUES (?,?) '
                        'ON CONFLICT(clave) DO UPDATE SET valor=excluded.valor',
                        ('mensaje_' + clave, texto))
    con.commit()
    return jsonify({'ok': True})

@ver.route('/verificacion/registro')
def registro_verificaciones():
    """el registro inmutable completo — lectura para la tabla futura"""
    if not _es_super():
        return jsonify({'ok': False, 'mensaje': 'solo administradores'}), 403
    con = _tabla_verificaciones(_con())
    filas = con.execute(
        'SELECT id, estancia, nombre_estancia, superusuario, accion, momento FROM verificaciones ORDER BY momento DESC').fetchall()
    lista = [{'id': f[0], 'estancia': f[1], 'nombre_estancia': f[2], 'superusuario': f[3],
              'accion': f[4], 'momento': f[5]} for f in filas]
    return jsonify({'ok': True, 'registro': lista, 'total': len(lista)})

@ver.route('/verificacion/exportar')
def exportar_verificaciones():
    """respaldo json del registro — descargable tal cual"""
    if not _es_super():
        return jsonify({'ok': False, 'mensaje': 'solo administradores'}), 403
    con = _tabla_verificaciones(_con())
    filas = con.execute(
        'SELECT id, estancia, nombre_estancia, superusuario, accion, momento, datos FROM verificaciones ORDER BY id').fetchall()
    lista = [{'id': f[0], 'estancia': f[1], 'nombre_estancia': f[2], 'superusuario': f[3],
              'accion': f[4], 'momento': f[5], 'datos': f[6]} for f in filas]
    return jsonify({'ok': True, 'formato': 'kbita-verificaciones-v1', 'registro': lista})

@ver.route('/verificacion/importar', methods=['POST'])
def importar_verificaciones():
    """restaura el registro desde un respaldo — solo agrega los que falten, jamas pisa"""
    if not _es_super():
        return jsonify({'ok': False, 'mensaje': 'solo administradores'}), 403
    datos = request.get_json(silent=True) or {}
    filas = datos.get('registro') or []
    if not isinstance(filas, list):
        return jsonify({'ok': False, 'mensaje': 'formato invalido'}), 400
    con = _tabla_verificaciones(_con())
    agregados = 0
    for f in filas:
        try:
            existe = con.execute('SELECT id FROM verificaciones WHERE estancia=? AND momento=? AND superusuario=?',
                                 (str(f.get('estancia')), int(f.get('momento') or 0), str(f.get('superusuario')))).fetchone()
            if not existe:
                con.execute(
                    'INSERT INTO verificaciones (estancia, nombre_estancia, superusuario, accion, momento, datos) VALUES (?,?,?,?,?,?)',
                    (str(f.get('estancia')), str(f.get('nombre_estancia') or ''), str(f.get('superusuario')),
                     str(f.get('accion') or 'verificada'), int(f.get('momento') or 0), str(f.get('datos') or '{}')))
                agregados += 1
        except Exception:
            pass
    con.commit()
    return jsonify({'ok': True, 'agregados': agregados})
