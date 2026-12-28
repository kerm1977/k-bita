# entrada de produccion — envuelve la app con el socketio si la libreria existe;
# si no, la app funciona exactamente igual que antes (orden 2026-12-21)
from app import app

application = app
try:
    import socketio as socketio_pkg
    from chat_presencia import socketio as sio, cablear
    if sio is not None and cablear(app):
        # flask_socketio envuelve el servidor real — el middleware necesita el de adentro
        servidor_real = getattr(sio, 'server', None) or sio
        application = socketio_pkg.WSGIApp(servidor_real, app)
except Exception:
    application = app
