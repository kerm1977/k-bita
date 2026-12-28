# cableado del backend — motor db + chat socketio en app.py
import re, io, sys

app_txt = open('app.py', encoding='utf-8').read()
cambios = []

# 1) importar y registrar chat socketio
if 'chat_socket' not in app_txt:
    lineas = app_txt.splitlines()
    for i, l in enumerate(lineas):
        if l.startswith('app = Flask') or l.startswith('app = flask.Flask'):
            lineas.insert(i + 1, "app.config['CLAVE_DUENO_CHAT'] = 'tribu-libre'")
            break
    app_txt = chr(10).join(lineas)
    app_txt = app_txt.replace('app.register_blueprint(api_v1)',
        'app.register_blueprint(api_v1)' + chr(10) + 'from chat_socket import socketio' + chr(10) + 'socketio.init_app(app)')
    cambios.append('chat socketio')

# 2) arranque con socketio en vez de app.run
if 'socketio.run' not in app_txt:
    app_txt = re.sub(r'app\.run\(([^)]*)\)', r'socketio.run(app, \1, allow_unsafe_werkzeug=True)', app_txt)
    cambios.append('arranque socketio')

# 3) registro de propiedades por el motor indexado
rp = open('registro_props.py', encoding='utf-8').read()
if 'acceso_db' not in rp:
    rp = rp.replace('from flask import', 'from acceso_db import guardar_propiedad, buscar_propiedades' + chr(10) + 'from flask import', 1)
    open('registro_props.py', 'w', encoding='utf-8').write(rp)
    cambios.append('registro importa acceso_db')

open('app.py', 'w', encoding='utf-8').write(app_txt)
print('cableado:', ', '.join(cambios) if cambios else 'ya estaba')
