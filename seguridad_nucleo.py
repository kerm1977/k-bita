# seguridad.py — autenticacion server-side completa.
# Extraida de la matriz (Emprendedores) y generalizada por AppFactory:
# bcrypt + antiduplicidad + recuperacion por codigo de emergencia + legacy sha256.
# El navegador NUNCA ve las contrasenas ni los hashes.
import os, time, json, hashlib
from functools import wraps
from flask import Blueprint, request, jsonify, session
from flask_bcrypt import Bcrypt

seg = Blueprint('seguridad', __name__)
bcrypt = Bcrypt()
import basedatos

CODIGO_EMERGENCIA = os.environ.get('EMERGENCY_CODE', '')



def con():
    # usuarios.db — base aislada y endurecida (PRAGMAs completos en basedatos.py)
    return basedatos.db_usuarios()



def hash_bcrypt(clave):
    return bcrypt.generate_password_hash(clave).decode()



def verificar(hash_guardado, clave):
    """Soporta bcrypt nativo y legacy 'sha256:' sembrado por versiones viejas."""
    if not hash_guardado:
        return False
    if hash_guardado.startswith('sha256:'):
        return hash_guardado == 'sha256:' + hashlib.sha256(clave.encode()).hexdigest()
    try:
        return bcrypt.check_password_hash(hash_guardado, clave)
    except Exception:
        return False



def digitos(s):
    return ''.join(ch for ch in (s or '') if ch.isdigit())



def tel_local(s):
    """Ultimos 8 digitos — numero local CR, ignora el +506."""
    return digitos(s)[-8:]



def sembrar_superusuarios():
    """Migra superusuarios pre-incrustados a usuarios.db — una sola vez, fuera del alcance publico."""
    basedatos.migrar_usuarios_legacy()
    fuente = os.path.join(basedatos.BASE, 'superusuarios.json')
    if not os.path.exists(fuente):
        viejo = os.path.join(basedatos.BASE, 'static', 'data', 'superusuarios.json')
        if os.path.exists(viejo):
            os.replace(viejo, fuente)
    if not os.path.exists(fuente):
        return
    try:
        supers = json.load(open(fuente, encoding='utf-8'))
    except Exception:
        return
    c = con()
    for s in supers if isinstance(supers, list) else [supers]:
        u = (s.get('usuario') or s.get('user') or s.get('correo') or s.get('email') or '').strip().lower()
        if not u:
            continue
        ya = c.execute('SELECT 1 FROM usuarios WHERE usuario=?', (u,)).fetchone()
        if ya:
            continue
        # prioridad: hash bcrypt > clave plana > legacy sha256
        if s.get('hash'):
            h = s['hash']
        elif s.get('clave') or s.get('password'):
            h = hash_bcrypt(s.get('clave') or s.get('password'))
        elif s.get('pass_sha256'):
            h = 'sha256:' + s['pass_sha256']
        else:
            h = ''
        c.execute('INSERT OR REPLACE INTO usuarios VALUES (?,?,?,?,?)',
                  (u, h, 'super', json.dumps(s, ensure_ascii=False), int(time.time())))
    c.commit(); c.close()



def usuario_actual():
    return session.get('usuario')



def requiere_login(f):
    @wraps(f)
    def envoltura(*a, **k):
        if not usuario_actual():
            return jsonify(ok=False, error='no autenticado'), 401
        return f(*a, **k)
    return envoltura



def misma_persona(fila, datos):
    """Antiduplicidad: decide si el registro entrante es la misma persona."""
    try:
        guardados = json.loads(fila[2] or '{}')
    except Exception:
        guardados = {}
    tel_n = tel_local(datos.get('telefono') or datos.get('whatsapp') or '')
    tel_g = tel_local(guardados.get('telefono') or guardados.get('whatsapp') or '')
    if tel_n and tel_g and tel_n == tel_g:
        return True
    ced_n = digitos(datos.get('cedula') or '')
    ced_g = digitos(guardados.get('cedula') or '')
    if ced_n and ced_g and ced_n == ced_g:
        return True
    # sin identificadores cruzables: se considera la misma persona solo si el
    # registro original no tiene ningun identificador (cuenta vacia)
    return not tel_g and not ced_g



def _fabricar_llave(usuario, datos):
    """La llave de recuperacion — JSON descargable con los datos de la cuenta."""
    return {
        'tipo': 'llave-cabinas-estadias',
        'usuario': usuario,
        'nombre': datos.get('nombre', ''),
        'telefono': datos.get('telefono', ''),
        'sello': datos.get('sello', ''),
        'emitida': int(time.time()),
    }



def _datos_de(c, u):
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        return None
    try:
        return json.loads(fila[2 - 2] or '{}') if False else json.loads(fila[0] or '{}')
    except Exception:
        return {}
