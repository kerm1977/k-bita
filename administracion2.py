# administracion2.py — contactos: lista completa con roles y privilegios.
import json
from flask import Blueprint, request, jsonify, session
import basedatos
import roles
from administracion import requiere_super

adm2 = Blueprint('administracion2', __name__)


def requiere_poder(privilegio):
    """super entra siempre; admin solo si le prendieron ese privilegio."""
    from functools import wraps

    def decorador(f):
        @wraps(f)
        def envoltura(*a, **k):
            if not session.get('usuario'):
                return jsonify(ok=False, error='no autenticado'), 401
            rol = session.get('rol') or 'user'
            if rol == 'super':
                return f(*a, **k)
            if rol != 'admin':
                return jsonify(ok=False, error='sin poder'), 403
            c = con()
            fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?',
                             ((session.get('usuario') or '').lower(),)).fetchone()
            c.close()
            if fila and roles.tiene_privilegio('admin', session.get('usuario'), fila[0], privilegio):
                return f(*a, **k)
            return jsonify(ok=False, error='ese privilegio está desactivado para vos'), 403
        return envoltura
    return decorador


def con():
    return basedatos.db_usuarios()


@adm2.route('/api/admin/contactos')
def contactos():
    if not session.get('usuario'):
        return jsonify(ok=False, error='no autenticado'), 401
    if roles.rol_efectivo(session.get('usuario'), session.get('rol')) != 'super':
        c0 = con()
        f0 = c0.execute('SELECT rol, datos FROM usuarios WHERE usuario=?',
                        ((session.get('usuario') or '').lower(),)).fetchone()
        c0.close()
        puede = bool(f0) and any(
            roles.tiene_privilegio(f0[0], session.get('usuario'), f0[1], p)
            for p in roles.PRIVILEGIOS if p.startswith('contactos'))
        if not puede:
            return jsonify(ok=False, error='sin acceso a contactos'), 403
    """todos los usuarios con rol, privilegios y bandera de fundador."""
    actor = (session.get('usuario') or '').lower()
    c = con()
    filas = list(c.execute('SELECT usuario, rol, datos, creado FROM usuarios ORDER BY creado DESC'))
    c.close()
    lista = []
    for u, rol, datos, creado in filas:
        try:
            d = json.loads(datos or '{}')
        except Exception:
            d = {}
        for k in ('clave', 'password', 'hash', 'pass_sha256', 'pin_sha256'):
            d.pop(k, None)
        if roles.es_fundador(u) and not roles.es_fundador(actor):
            continue  # un ascendido ni siquiera ve a los fundadores
        lista.append({
            'usuario': u, 'rol': rol, 'creado': creado,
            'nombre': d.get('nombre', ''), 'telefono': d.get('telefono', ''),
            'privilegios': roles.privilegios_de(datos),
            'apercibimiento': d.get('apercibimiento', ''),
            'bloqueado': bool(d.get('bloqueado')),
            'fundador': roles.es_fundador(u),
            'nivel': roles.nivel(rol, u),
        })
    lista.sort(key=lambda x: (-x['nivel'], x['usuario']))
    return jsonify(ok=True, contactos=lista,
                   catalogo_privilegios=list(roles.PRIVILEGIOS),
                   actor_es_fundador=roles.es_fundador(actor))


@adm2.route('/api/admin/privilegios', methods=['POST'])
@requiere_super
def asignar_privilegios():
    """prende/apaga privilegios de un administrador. Solo superusuarios."""
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    nuevos = [p for p in (b.get('privilegios') or []) if p in roles.PRIVILEGIOS]
    actor = (session.get('usuario') or '').lower()
    actor_rol = session.get('rol') or 'user'
    c = con()
    fila = c.execute('SELECT rol, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    if fila[0] != 'admin':
        c.close()
        return jsonify(ok=False, error='los privilegios son solo para administradores'), 400
    if not roles.puede_tocar(actor, actor_rol, u, fila[0]):
        c.close()
        return jsonify(ok=False, error='no tenés poder sobre ese usuario'), 403
    try:
        d = json.loads(fila[1] or '{}')
    except Exception:
        d = {}
    d['privilegios'] = nuevos
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?',
              (json.dumps(d, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u, privilegios=nuevos)


@adm2.route('/api/admin/apercibimiento', methods=['POST'])
@requiere_super
def apercibir():
    """un fundador marca apercibimiento a un super ascendido — paso previo
    a la eliminacion total si continua haciendo danos."""
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    actor = (session.get('usuario') or '').lower()
    if not roles.es_fundador(actor):
        return jsonify(ok=False, error='solo un fundador apercibe'), 403
    if roles.es_fundador(u):
        return jsonify(ok=False, error='los fundadores son intocables'), 403
    c = con()
    fila = c.execute('SELECT rol, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    try:
        d = json.loads(fila[1] or '{}')
    except Exception:
        d = {}
    if b.get('quitar'):
        d.pop('apercibimiento', None)
    else:
        d['apercibimiento'] = (b.get('motivo') or '').strip()[:300] or 'sin motivo'
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?',
              (json.dumps(d, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u, apercibimiento=d.get('apercibimiento'))


@adm2.route('/api/admin/bloquear', methods=['POST'])
@requiere_poder('contactos_bloquear')
def bloquear_usuario():
    """bloquea/desbloquea la cuenta — el usuario bloqueado no puede entrar."""
    import roles as R
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    actor = (session.get('usuario') or '').lower()
    actor_rol = session.get('rol') or 'user'
    c = con()
    fila = c.execute('SELECT rol, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    if not R.puede_tocar(actor, actor_rol, u, fila[0]):
        c.close()
        return jsonify(ok=False, error='no tenés poder sobre ese usuario'), 403
    try:
        d = json.loads(fila[1] or '{}')
    except Exception:
        d = {}
    d['bloqueado'] = not bool(d.get('bloqueado'))
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?',
              (json.dumps(d, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u, bloqueado=d['bloqueado'])


@adm2.route('/api/admin/editar_contacto', methods=['POST'])
@requiere_poder('contactos_editar')
def editar_contacto():
    """edita nombre/telefono de cualquier persona de la lista."""
    import roles as R
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower()
    actor = (session.get('usuario') or '').lower()
    actor_rol = session.get('rol') or 'user'
    c = con()
    fila = c.execute('SELECT rol, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    if not R.puede_tocar(actor, actor_rol, u, fila[0]):
        c.close()
        return jsonify(ok=False, error='no tenés poder sobre ese usuario'), 403
    try:
        d = json.loads(fila[1] or '{}')
    except Exception:
        d = {}
    for campo in ('nombre', 'telefono'):
        if campo in b:
            d[campo] = str(b[campo]).strip()[:90]
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?',
              (json.dumps(d, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True, usuario=u)
