# administracion.py — gestion de roles y usuarios (solo rol 'super').
# Regla de oro: los superusuarios son intocables — se siembran desde
# superusuarios.json y NINGUN endpoint puede crearlos, editarlos ni degradarlos.
import time, json
from functools import wraps
from flask import Blueprint, request, jsonify, session

adm = Blueprint('administracion', __name__)
import basedatos


def con():
    return basedatos.db_usuarios()


def requiere_super(f):
    @wraps(f)
    def envoltura(*a, **k):
        if not session.get('usuario'):
            return jsonify(ok=False, error='no autenticado'), 401
        import roles as _r
        if _r.rol_efectivo(session.get('usuario'), session.get('rol')) != 'super':
            return jsonify(ok=False, error='se requiere rol superusuario'), 403
        return f(*a, **k)
    return envoltura


ROLES_ASIGNABLES = ('user', 'admin')  # 'super' jamas se asigna por API


@adm.route('/api/admin/usuarios')
@requiere_super
def listar_usuarios():
    c = con()
    filas = list(c.execute('SELECT usuario, rol, datos, creado FROM usuarios ORDER BY creado DESC'))
    c.close()
    usuarios = []
    for u, rol, datos, creado in filas:
        try:
            d = json.loads(datos or '{}')
        except Exception:
            d = {}
        for k in ('clave', 'password', 'hash', 'pass_sha256', 'pin_sha256'):
            d.pop(k, None)
        usuarios.append({
            'usuario': u, 'rol': rol, 'creado': creado,
            'nombre': d.get('nombre', ''), 'telefono': d.get('telefono', ''),
        })
    return jsonify(ok=True, usuarios=usuarios)


@adm.route('/api/admin/rol', methods=['POST'])
@requiere_super
def cambiar_rol():
    import roles
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    rol = (b.get('rol') or '').strip().lower()
    if not roles.rol_db_para(rol):
        return jsonify(ok=False, error='rol invalido'), 400
    actor = (session.get('usuario') or '').lower()
    actor_rol = session.get('rol') or 'user'
    c = con()
    fila = c.execute('SELECT rol FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    if not roles.puede_tocar(actor, actor_rol, u, fila[0]):
        c.close()
        return jsonify(ok=False, error='no tenés poder sobre ese usuario'), 403
    if not roles.puede_asignar(actor, actor_rol, rol):
        c.close()
        return jsonify(ok=False, error='no podés asignar ese rol'), 403
    c.execute('UPDATE usuarios SET rol=? WHERE usuario=?', (rol, u))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u, rol=rol)


@adm.route('/api/admin/eliminar', methods=['POST'])
def eliminar_usuario():
    from administracion2 import requiere_poder
    return requiere_poder('contactos_eliminar')(_eliminar_usuario_real)()


def _eliminar_usuario_real():
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    if u == session.get('usuario'):
        return jsonify(ok=False, error='no podés eliminar tu propia cuenta'), 400
    c = con()
    fila = c.execute('SELECT rol FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    import roles
    actor = (session.get('usuario') or '').lower()
    actor_rol = session.get('rol') or 'user'
    if not roles.puede_eliminar(actor, actor_rol, u, fila[0]):
        c.close()
        return jsonify(ok=False, error='no podés eliminar a ese usuario'), 403
    c.execute('DELETE FROM usuarios WHERE usuario=?', (u,))
    c.commit(); c.close()
    return jsonify(ok=True, eliminado=u)


@adm.route('/api/admin/crear', methods=['POST'])
@requiere_super
def crear_usuario():
    """El super crea cuentas admin/user manualmente — nunca super."""
    import hashlib
    from seguridad import hash_bcrypt
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    p = b.get('password') or ''
    rol = (b.get('rol') or 'user').strip().lower()
    if len(u) < 3 or len(p) < 4:
        return jsonify(ok=False, error='usuario o contrasena muy cortos'), 400
    if rol not in ROLES_ASIGNABLES:
        return jsonify(ok=False, error='rol invalido — solo user o admin'), 400
    c = con()
    ya = c.execute('SELECT 1 FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if ya:
        c.close()
        return jsonify(ok=False, error='ese usuario ya existe'), 409
    datos = {k: v for k, v in b.items() if k not in ('usuario', 'password', 'rol')}
    c.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
              (u, hash_bcrypt(p), rol, json.dumps(datos, ensure_ascii=False), int(time.time())))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u, rol=rol)


# configuracion del sitio — el tope de estancia economica lo fija el superusuario
@adm.route('/api/admin/economico', methods=['POST'])
@requiere_super
def fijar_economico():
    b = request.get_json(force=True)
    try:
        tope = int(b.get('tope', 0))
    except Exception:
        return jsonify(ok=False, error='monto invalido'), 400
    if tope < 1000 or tope > 500000:
        return jsonify(ok=False, error='el tope debe estar entre 1.000 y 500.000 colones'), 400
    import configuracion
    conf = configuracion.guardar_config({'economico_tope': tope})
    return jsonify(ok=True, economico_tope=conf['economico_tope'])


@adm.route('/api/configuracion')
def configuracion_publica():
    import configuracion
    conf = configuracion.leer_config()
    return jsonify(ok=True, economico_tope=conf['economico_tope'])


@adm.route('/api/admin/equipo')
@requiere_super
def ver_equipo():
    """superusuarios y administradores visibles en el panel"""
    c = con()
    filas = list(c.execute("SELECT usuario, rol, datos, creado FROM usuarios WHERE rol IN ('super','admin') ORDER BY rol, creado"))
    c.close()
    equipo = []
    for u, rol, datos, creado in filas:
        try:
            d = json.loads(datos or '{}')
        except Exception:
            d = {}
        equipo.append({
            'usuario': u, 'rol': rol,
            'nombre': d.get('nombre', ''),
            'creado': creado,
        })
    return jsonify(ok=True, equipo=equipo)


@adm.route('/api/admin/agregar_admin', methods=['POST'])
@requiere_super
def agregar_admin():
    """agrega un administrador con correo y nombre de pila — jamas rol super"""
    b = request.get_json(force=True)
    correo = (b.get('correo') or '').strip().lower()
    nombre = (b.get('nombre') or '').strip()[:60]
    if not correo or '@' not in correo or '.' not in correo.split('@')[-1]:
        return jsonify(ok=False, error='correo invalido'), 400
    if len(correo) > 90:
        return jsonify(ok=False, error='correo muy largo'), 400
    c = con()
    ya = c.execute('SELECT rol FROM usuarios WHERE usuario=?', (correo,)).fetchone()
    if ya:
        c.close()
        return jsonify(ok=False, error='ese correo ya esta registrado'), 409
    c.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
              (correo, '', 'admin', json.dumps({'nombre': nombre, 'correo': correo}, ensure_ascii=False), int(time.time())))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=correo, rol='admin')
