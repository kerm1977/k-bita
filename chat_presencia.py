# presencia en vivo de superusuarios por socketio (orden literal 2026-12-21)
# regla del dueno: si al menos un super esta conectado, las consultas llegan
# AL INSTANTE por socket; si todos estan offline, todo se maneja por correo.
# el modulo es completamente opcional: si flask-socketio no esta instalado
# (espejo de pythonanywhere) todo sigue funcionando por correo como siempre.
import time

socketio = None
_en_linea = {}  # sid -> correo del super conectado

try:
    from flask_socketio import SocketIO
    socketio = SocketIO(cors_allowed_origins='*', async_mode='threading')
except Exception:
    socketio = None

if socketio is not None:
    from flask import request, session as sesion_flask

    def _correo_super_actual():
        try:
            from api_base import SUPERUSUARIOS
            usu = (sesion_flask.get('usuario') or '').strip().lower()
            if usu and usu in {s.lower() for s in SUPERUSUARIOS}:
                return usu
        except Exception:
            pass
        return None

    @socketio.on('connect')
    def _al_conectar():
        correo = _correo_super_actual()
        if correo:
            _en_linea[request.sid] = correo
        socketio.emit('supers_conectados', {'cantidad': len(set(_en_linea.values()))})

    @socketio.on('disconnect')
    def _al_salir():
        if request.sid in _en_linea:
            del _en_linea[request.sid]
        socketio.emit('supers_conectados', {'cantidad': len(set(_en_linea.values()))})

    @socketio.on('ping_presencia')
    def _ping():
        # latido del cliente — mantiene la presencia fresca y confirma conexion
        correo = _correo_super_actual()
        if correo:
            _en_linea[request.sid] = correo


def supers_en_linea():
    """cuantos superusuarios distintos estan conectados ahora mismo"""
    return len(set(_en_linea.values()))


def avisar_supers(evento, datos):
    """emite un evento solo a las conexiones de los superusuarios en linea"""
    if socketio is None:
        return 0
    enviados = 0
    for sid in list(_en_linea):
        try:
            socketio.emit(evento, datos, to=sid)
            enviados += 1
        except Exception:
            pass
    return enviados


def cablear(app):
    """enchufa el socketio a la app si la libreria existe — si no, la app sigue igual"""
    if socketio is None:
        return False
    try:
        socketio.init_app(app)
        return True
    except Exception:
        return False
