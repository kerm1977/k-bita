# Cabinasymas — aplicacion web Flask generada por AppFactory.
# Base de datos: db.db (SQLite real, en esta misma carpeta).
# Estructura modular: ningun archivo supera las 250 lineas.
import os
import sqlite3
import time
from flask import Flask, render_template, request, jsonify, g, send_from_directory
from flask_bcrypt import Bcrypt

app = Flask(__name__, static_folder=None)
# tras el proxy TLS (fly.io / pythonanywhere) flask creia que todo era http y
# el redirect_uri de google salia http:// — redirect_uri_mismatch siempre.
from werkzeug.middleware.proxy_fix import ProxyFix
app.wsgi_app = ProxyFix(app.wsgi_app, x_proto=1, x_host=1)
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config['CLAVE_DUENO_CHAT'] = 'tribu-libre'
# la clave persiste en archivo local — las sesiones sobreviven los reinicios (reparacion 2026-12-19)
# jamas se sube al repo: esta en .gitignore
def _clave_sesion_persistente():
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_clave_sesion')
    try:
        if os.path.exists(ruta):
            with open(ruta, 'rb') as f:
                clave = f.read()
                if len(clave) >= 32:
                    return clave
        clave = os.urandom(32)
        with open(ruta, 'wb') as f:
            f.write(clave)
        return clave
    except Exception:
        return os.urandom(32)
app.secret_key = os.environ.get('KABITA_SECRET', '').encode() or _clave_sesion_persistente()
from seguridad import seg, sembrar_superusuarios, usuario_actual
from api_v1 import api_v1
app.register_blueprint(seg)
from googleauth import gg
app.register_blueprint(gg)
from actualizacion import act
app.register_blueprint(act)
from monetizacion import mon
app.register_blueprint(mon)
from administracion import adm
app.register_blueprint(adm)
from administracion2 import adm2
app.register_blueprint(adm2)

from estructura import est
app.register_blueprint(est)

from reserva_pagina import respag
app.register_blueprint(respag)
from correo import corr
app.register_blueprint(corr)
from correos import corr_interno
app.register_blueprint(corr_interno)
# seo programatico — capa aditiva, no modifica nada existente (orden literal 2026-12-21)
try:
    from seo_paginas import instalar_seo
    instalar_seo(app)
except Exception:
    pass
from registro_props import reg
app.register_blueprint(reg)
from anuncios import anun
app.register_blueprint(anun)
from vistas import vis
app.register_blueprint(vis)
from sincronizacion import sinc
app.register_blueprint(sinc)
from verificacion import ver
app.register_blueprint(ver)
app.register_blueprint(api_v1)
from diccionario_api import dic
app.register_blueprint(dic)
# informacion de las estancias: respaldo json, importacion y copia diaria al correo (orden literal 2026-12-27)
from respaldo import res as _respaldo_bp, arrancar_vigilante as _arrancar_respaldo
app.register_blueprint(_respaldo_bp)
_arrancar_respaldo()
from chat_http import chat_http
app.register_blueprint(chat_http)
from voz_ojos import voz
app.register_blueprint(voz)
from voz_habla import habla
app.register_blueprint(habla)
from api_publica import pub
app.register_blueprint(pub)
from ficticios import fic
app.register_blueprint(fic)
sembrar_superusuarios()
bcrypt = Bcrypt(app)
DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'db.db')

import basedatos

def db():
    # db.db endurecida: WAL + secure_delete + foreign_keys + mmap (basedatos.py)
    return basedatos.db()

# ---------------------------------------------------------------------------
# rendimiento — orden 2026-12-14 (refactor de velocidad, sin tocar funciones)
# 1) cache de estaticos: el navegador guarda js/css/vendor por dias y no los
#    vuelve a pedir. las plantillas ya usan ?v= para forzar recarga si hace falta.
# 2) gzip: todo texto mayor a 1KB viaja comprimido — clave en conexiones lentas.
#    se salta socket.io y respuestas en streaming para no romper el chat en vivo.
# ---------------------------------------------------------------------------
app.config['SEND_FILE_MAX_AGE_DEFAULT'] = 60 * 60 * 24 * 7

import gzip as _gzip
import mimetypes as _mimetypes

CARPETA_STATIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static')
_EXT_COMPRIMIBLES = ('.js', '.css', '.html', '.svg', '.json', '.map', '.webmanifest', '.txt', '.xml')

def _asegurar_gzip(original):
    # genera el .gz hermano si no existe o esta viejo — corre por peticion, baratisimo (dos stat)
    destino = original + '.gz'
    try:
        if os.path.exists(destino) and os.path.getmtime(destino) >= os.path.getmtime(original):
            return True
        if os.path.getsize(original) < 1000:
            return False
        with open(original, 'rb') as f:
            datos = f.read()
        with open(destino, 'wb') as f:
            f.write(_gzip.compress(datos, compresslevel=9))
        return True
    except OSError:
        return False

# ---------------- paquetes de velocidad — una sola peticion por pagina (orden 2026-12-14) ----------------
def _construir_paquete(nombre, archivos, tipo):
    """concatena los archivos en su orden exacto y devuelve la ruta del paquete con huella.
    js lleva separador de sentencia para que un archivo sin punto y coma final jamas
    se pegue con el siguiente; css viaja solo con saltos de linea."""
    import hashlib as _hl
    partes = []
    for a in archivos:
        ruta = os.path.join(CARPETA_STATIC, a)
        try:
            with open(ruta, 'r', encoding='utf-8') as f:
                partes.append(f.read())
        except OSError:
            print('PAQUETE ROTO — falta archivo:', a, flush=True)
            partes.append('')
    separador = '\n;\n' if tipo == 'js' else '\n'
    contenido = separador.join(partes)
    huella = _hl.sha256(contenido.encode('utf-8')).hexdigest()[:10]
    salida = 'build/' + nombre + '_' + huella + '.' + tipo
    destino = os.path.join(CARPETA_STATIC, salida)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    if not os.path.exists(destino):
        with open(destino, 'w', encoding='utf-8', newline='\n') as f:
            f.write(contenido)
    return '/static/' + salida

_JS_HOME = ['js/almacen.js', 'js/tico/tico_datos.js', 'js/tico/tico_estado.js', 'js/tico/tico_escenas.js',
            'js/tico/tico_nucleo.js', 'js/tico/tico_render.js', 'js/tico/tico_precios.js', 'js/tico/tico_cantones.js',
            'js/tico/tico_eventos.js', 'js/tico/tico_destino.js', 'vendor/socket.io.min.js', 'vendor/maplibre-gl.js',
            'js/mapa_parte1.js', 'js/mapa_parte2.js', 'js/mapa_parte3.js', 'js/mapa_controles.js', 'js/mapa_busqueda.js', 'js/chat_widget.js', 'js/bitacora_parte1.js', 'js/bitacora_parte2.js', 'js/bitacora_parte3.js', 'js/verificado_modal.js',
            'js/carrusel.js', 'js/tabs_flujo.js', 'js/arrastre_tabs.js', 'js/sesion.js', 'js/notificaciones.js',
            'js/hero_temporizado.js', 'js/anuncios_home.js', 'js/respaldo_local.js', 'js/vivo.js', 'js/accesibilidad.js', 'js/accesibilidad_escucha.js', 'js/accesibilidad_voz.js', 'js/accesibilidad_comandos.js', 'js/accesibilidad_dialogo.js', 'js/accesibilidad_modo.js', 'js/traductor.js']
_CSS_HOME = ['css/tico/tico_0_0.css', 'css/tico/tico_1_0.css', 'css/tico/tico_1_1.css', 'css/tico/tico_2_0.css',
             'css/tico/tico_2_1.css', 'css/tico/tico_3_0.css', 'css/tico/tico_4_0.css', 'css/tico/tico_4_1_parte1.css', 'css/tico/tico_4_1_parte2.css', 'css/tico/tico_4_1_parte3.css', 'css/tico/tico_4_1_parte4.css', 'css/tico/tico_4_1_parte5.css',
             'vendor/maplibre-gl.css']

_PAQUETES = {}

def paquetes_home():
    """rutas de los paquetes del home — se construyen una sola vez por arranque"""
    if 'home' not in _PAQUETES:
        _PAQUETES['home'] = {
            'js': _construir_paquete('home', _JS_HOME, 'js'),
            'css': _construir_paquete('home', _CSS_HOME, 'css'),
        }
    return _PAQUETES['home']

def paquetes_todas():
    """paquetes de cada pagina — las listas vienen del orden documental exacto
    de cada template, verificado sin colisiones de identificadores (orden 2026-12-14)"""
    try:
        from paquetes_listas import LISTAS
    except Exception:
        return {}
    for nombre, archivos in LISTAS.items():
        if nombre not in _PAQUETES:
            _PAQUETES[nombre] = {
                'js': _construir_paquete(nombre, archivos.get('js') or [], 'js'),
                'css': _construir_paquete(nombre, archivos.get('css') or [], 'css'),
            }
    return {k: _PAQUETES[k] for k in LISTAS if k in _PAQUETES}

@app.context_processor
def inyectar_paquetes():
    try:
        pq = paquetes_home()
        variables = {'PAQUETE_HOME_JS': pq['js'], 'PAQUETE_HOME_CSS': pq['css']}
    except Exception:
        variables = {'PAQUETE_HOME_JS': '', 'PAQUETE_HOME_CSS': ''}
    try:
        for nombre, rutas in (paquetes_todas() or {}).items():
            variables['PAQUETE_' + nombre.upper() + '_JS'] = rutas['js']
            variables['PAQUETE_' + nombre.upper() + '_CSS'] = rutas['css']
    except Exception:
        pass
    return variables

@app.route('/static/<path:filename>', endpoint='static')
def servir_estatico(filename):
    # sirve la version .gz pre-comprimida cuando el navegador acepta gzip —
    # la compresion se hace una sola vez en disco, no en cada peticion
    acepta = 'gzip' in request.headers.get('Accept-Encoding', '')
    es_texto = filename.lower().endswith(_EXT_COMPRIMIBLES) and not filename.endswith('.gz')
    if acepta and es_texto:
        original = os.path.join(CARPETA_STATIC, filename)
        if os.path.exists(original) and _asegurar_gzip(original):
            resp = send_from_directory(CARPETA_STATIC, filename + '.gz')
            tipo = _mimetypes.guess_type(filename)[0]
            if tipo:
                resp.content_type = tipo
            resp.headers['Content-Encoding'] = 'gzip'
            resp.headers['Vary'] = 'Accept-Encoding'
            return resp
    return send_from_directory(CARPETA_STATIC, filename)

_TIPOS_COMPRIMIBLES = ('text/', 'application/javascript', 'application/json', 'image/svg')

@app.after_request
def comprimir_respuesta(resp):
    if request.path.startswith('/socket.io'):
        return resp
    # el html dinamico nunca se cachea en el navegador — siempre revalida con el servidor;
    # sin esto el navegador mostraba paginas viejas sin siquiera pedirlas (orden 2026-12-14)
    if 'text/html' in (resp.content_type or ''):
        resp.headers['Cache-Control'] = 'no-cache, must-revalidate'
    if request.path.endswith('sw.js') or request.path.endswith('manifest.json'):
        resp.headers['Cache-Control'] = 'no-cache, must-revalidate'
    if resp.status_code != 200 or resp.direct_passthrough:
        return resp
    if resp.headers.get('Content-Encoding'):
        return resp
    if not any(t in (resp.content_type or '') for t in _TIPOS_COMPRIMIBLES):
        return resp
    if 'gzip' not in request.headers.get('Accept-Encoding', ''):
        return resp
    datos = resp.get_data()
    if len(datos) < 1000:
        return resp
    comprimido = _gzip.compress(datos, compresslevel=6)
    resp.set_data(comprimido)
    resp.headers['Content-Encoding'] = 'gzip'
    resp.headers['Content-Length'] = str(len(comprimido))
    resp.headers['Vary'] = 'Accept-Encoding'
    return resp

# registro de concurrencia — cada entrada al sitio queda contada con su fuente:
# directo (escribieron el dominio), redes sociales, buscadores o enlaces compartidos
def _fuente_visita(referrer, host_propio):
    if not referrer:
        return 'directo'
    r = referrer.lower()
    if host_propio and host_propio in r:
        return 'interna'
    if 'facebook' in r or 'fb.com' in r or 'fb.me' in r:
        return 'facebook'
    if 'instagram' in r or 'l.instagram' in r:
        return 'instagram'
    if 'whatsapp' in r or 'wa.me' in r:
        return 'whatsapp'
    if 'tiktok' in r:
        return 'tiktok'
    if 't.co/' in r or 'twitter' in r or 'x.com' in r:
        return 'x/twitter'
    if 'google.' in r or 'bing.' in r or 'duckduckgo' in r or 'yahoo' in r:
        return 'buscador'
    return 'otro-sitio'

def _tabla_visitas():
    from motor_db import conexion_consultas
    con = conexion_consultas()
    con.execute("""CREATE TABLE IF NOT EXISTS visitas_sitio (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        momento INTEGER NOT NULL,
        pagina TEXT,
        fuente TEXT,
        referrer TEXT)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_visitas_momento ON visitas_sitio(momento)')
    con.commit()
    return con

# el conteo de entradas reales vive en conteo_entradas.py — bots y escaneres
# jamas cuentan como gente (orden metricas reales 2026-12-21)
try:
    from conteo_entradas import instalar_conteo
    instalar_conteo(app)
except Exception:
    pass

# ---- SQLite incorporado en esta misma aplicación Flask ----
APP_TOKEN = '80006288329141fa968437f42e47931c3660eec3fd59495a'

@app.route('/api/sqlite/query', methods=['POST'])
def sqlite_query():
    bad = token_requerido()
    if bad:
        return bad
    b = request.get_json(force=True)
    sql = str(b.get('sql', '')).strip()
    if not sql.lower().startswith('select'):
        return jsonify(ok=False, error='solo SELECT'), 400
    con = db()
    cur = con.execute(sql, b.get('params', []))
    cols = [x[0] for x in (cur.description or [])]
    rows = [dict(zip(cols, row)) for row in cur.fetchall()]
    con.close()
    return jsonify(ok=True, rows=rows)

@app.route('/api/sqlite/run', methods=['POST'])
def sqlite_run():
    bad = token_requerido()
    if bad:
        return bad
    b = request.get_json(force=True)
    con = db()
    con.execute(str(b.get('sql', '')), b.get('params', []))
    con.commit()
    con.close()
    return jsonify(ok=True)

@app.route('/api/sqlite/stats')
def sqlite_stats():
    bad = token_requerido()
    if bad:
        return bad
    con = db()
    n = con.execute('SELECT COUNT(*) FROM doc').fetchone()[0]
    con.close()
    return jsonify(ok=True, documentos=n, bytes=os.path.getsize(DB) if os.path.exists(DB) else 0, file='db.db', server=True)

@app.route('/favicon.ico')
def favicon():
    return send_from_directory(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static'), 'favicon.ico')

if __name__ == '__main__':
    port = int(os.environ.get('PORT', '5000'))
    app.run(host='0.0.0.0', port=port, threaded=True)