# chat en vivo — socketio con minibot de respaldo y aviso al dueno
# el bot NUNCA reemplaza la atencion personal: solo cubre y avisa
import time
from flask_socketio import SocketIO, emit
from flask import request
from chat_bot import respuesta_bot

socketio = SocketIO(cors_allowed_origins='*', async_mode='threading')

# estado en memoria — las sesiones activas de conversacion
sesiones = {}
dueno_conectado = {'activo': False, 'sid': None}

@socketio.on('connect')
def al_conectar():
    emit('estado_dueno', {'en_linea': dueno_conectado['activo']})

@socketio.on('soy_dueno')
def dueno_entra(data):
    clave = data.get('clave', '')
    # la clave del dueno la define el servidor — ver chat_config en app.py
    from flask import current_app
    if clave != current_app.config.get('CLAVE_DUENO_CHAT', 'tribu-libre'):
        emit('error_auth', {'mensaje': 'clave incorrecta'})
        return
    dueno_conectado['activo'] = True
    dueno_conectado['sid'] = request.sid
    # avisar a todos que el dueno llego — el bot se retira
    socketio.emit('estado_dueno', {'en_linea': True})
    emit('dueno_ok', {'sesiones': [
        {'id': sid, 'mensajes': s['mensajes'][-30:], 'pendientes': s['pendientes']}
        for sid, s in sesiones.items() if s['mensajes']
    ]})

@socketio.on('dueno_salio')
def dueno_sale():
    dueno_conectado['activo'] = False
    socketio.emit('estado_dueno', {'en_linea': False})

@socketio.on('mensaje_visitante')
def visitante_escribe(data):
    texto = (data.get('texto') or '').strip()[:500]
    if not texto:
        return
    sid = request.sid
    if sid not in sesiones:
        sesiones[sid] = {'mensajes': [], 'pendientes': 0, 'nombre': data.get('nombre', 'Visitante')}
    sesiones[sid]['mensajes'].append({'de': 'visitante', 'texto': texto, 'hora': int(time.time())})
    sesiones[sid]['pendientes'] += 1
    guardar_historial_si_aplica(sid)

    if dueno_conectado['activo'] and dueno_conectado['sid']:
        # el dueno esta — notificacion inmediata con la pregunta nueva
        socketio.emit('nueva_pregunta', {
            'sesion': sid, 'texto': texto,
            'nombre': sesiones[sid]['nombre'],
            'pendientes': sesiones[sid]['pendientes'],
        }, to=dueno_conectado['sid'])
        emit('mensaje_propio', {'texto': texto, 'en_linea': True})
    else:
        # el dueno no esta — el bot cubre, pero la pregunta queda registrada
        emit('mensaje_propio', {'texto': texto, 'en_linea': False})
        time.sleep(0.6)
        emit('mensaje_bot', {'texto': respuesta_bot(texto)})
        sesiones[sid]['mensajes'].append({'de': 'bot', 'texto': respuesta_bot(texto), 'hora': int(time.time())})

@socketio.on('adjunto_visitante')
def adjunto_visitante(data):
    sid = request.sid
    if sid not in sesiones:
        sesiones[sid] = {'mensajes': [], 'pendientes': 0, 'nombre': 'Visitante'}
    nombre = (data.get('nombre') or 'archivo')[:80]
    sesiones[sid]['mensajes'].append({'de': 'visitante', 'texto': '📎 ' + nombre, 'hora': int(time.time()), 'adjunto': True})
    sesiones[sid]['pendientes'] += 1
    guardar_historial_si_aplica(sid)
    if dueno_conectado['activo'] and dueno_conectado['sid']:
        socketio.emit('nueva_pregunta', {
            'sesion': sid, 'texto': '📎 adjunto: ' + nombre,
            'nombre': sesiones[sid]['nombre'],
            'pendientes': sesiones[sid]['pendientes'],
        }, to=dueno_conectado['sid'])


def guardar_historial_si_aplica(sid):
    """historial persistente solo si el visitante tiene sesion de usuario activa —
    invitados: el chat es volatil y muere al cerrar"""
    try:
        from flask import session as sesion_flask
        if not sesion_flask.get('usuario'):
            return  # invitado — nada se guarda, volatil por diseño
        from acceso_db import conexion_consultas
        import json as js
        conexion_consultas().execute(
            'INSERT INTO eventos (tipo, detalle, momento) VALUES (?,?,?)',
            ('chat_historial', js.dumps({'usuario': sesion_flask['usuario'], 'mensajes': sesiones.get(sid, {}).get('mensajes', [])[-50:]}, ensure_ascii=False), int(time.time())))
        conexion_consultas().commit()
    except Exception:
        pass


@socketio.on('respuesta_dueno')
def dueno_responde(data):
    if request.sid != dueno_conectado.get('sid'):
        return
    objetivo = data.get('sesion')
    texto = (data.get('texto') or '').strip()[:500]
    if objetivo in sesiones and texto:
        sesiones[objetivo]['mensajes'].append({'de': 'dueno', 'texto': texto, 'hora': int(time.time())})
        sesiones[objetivo]['pendientes'] = 0
        socketio.emit('mensaje_dueno', {'texto': texto}, to=objetivo)

@socketio.on('escribiendo_visitante')
def visitante_escribiendo(data):
    if dueno_conectado['activo'] and dueno_conectado['sid']:
        socketio.emit('visitante_escribiendo', {'sesion': request.sid}, to=dueno_conectado['sid'])

@socketio.on('escribiendo_dueno')
def dueno_escribiendo(data):
    if request.sid != dueno_conectado.get('sid'):
        return
    objetivo = data.get('sesion')
    if objetivo in sesiones:
        socketio.emit('dueno_escribiendo', {}, to=objetivo)

@socketio.on('leido_visitante')
def leido_por_visitante(data):
    if dueno_conectado['activo'] and dueno_conectado['sid']:
        socketio.emit('leido_visitante', {'sesion': request.sid}, to=dueno_conectado['sid'])

@socketio.on('leido_dueno')
def leido_por_dueno(data):
    if request.sid != dueno_conectado.get('sid'):
        return
    objetivo = data.get('sesion')
    if objetivo in sesiones:
        socketio.emit('leido_dueno', {}, to=objetivo)

@socketio.on('disconnect')
def al_salir():
    if request.sid == dueno_conectado.get('sid'):
        dueno_conectado['activo'] = False
        socketio.emit('estado_dueno', {'en_linea': False})
