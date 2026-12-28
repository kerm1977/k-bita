# googleauth.py — login/registro con Google OAuth, server-side.
# Extraido de la matriz (Emprendedores) y generalizado por AppFactory.
# Dos caminos:
#   1) Web (cero CDNs): /api/auth/google/inicio redirige a Google y el callback
#      intercambia el codigo por tokens — el navegador jamas carga JS de Google.
#   2) APK Capacitor: el plugin nativo entrega un idToken que se verifica
#      contra tokeninfo de Google en /api/auth/google/token.
# Antiduplicidad: merge por correo — nunca duplica la misma persona.
# Configuracion por variables de entorno: GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET.
import os, json, time, urllib.request, urllib.parse
from flask import Blueprint, request, jsonify, session, redirect
import basedatos
from seguridad import hash_bcrypt

gg = Blueprint('googleauth', __name__)

def _cargar_env():
    """Flask no carga .env al ejecutarse con python app.py — lo leemos directo."""
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.env')
    if not os.path.exists(ruta):
        return
    for linea in open(ruta, encoding='utf-8', errors='replace'):
        if '=' in linea and not linea.strip().startswith('#'):
            k, v = linea.split('=', 1)
            os.environ.setdefault(k.strip(), v.strip())


_cargar_env()
CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')
CLIENT_SECRET = os.environ.get('GOOGLE_CLIENT_SECRET', '')
AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
TOKEN_URL = 'https://oauth2.googleapis.com/token'
TOKENINFO = 'https://oauth2.googleapis.com/tokeninfo?id_token='


def configurado():
    return bool(CLIENT_ID and CLIENT_SECRET)


def usuarios_db():
    return basedatos.db_usuarios()


def merge_o_crear(email, nombre, apellido, foto):
    """Antiduplicidad por correo: si ya existe refresca foto/datos, si no crea."""
    c = usuarios_db()
    fila = c.execute('SELECT usuario, datos FROM usuarios WHERE usuario=?', (email,)).fetchone()
    if fila:
        try:
            datos = json.loads(fila[1] or '{}')
        except Exception:
            datos = {}
        if foto:
            datos['foto'] = foto
        datos['google'] = True
        c.execute('UPDATE usuarios SET datos=? WHERE usuario=?',
                  (json.dumps(datos, ensure_ascii=False), email))
        c.commit(); c.close()
        return 'vinculado'
    datos = {'nombre': nombre, 'apellido': apellido, 'foto': foto, 'google': True}
    # clave inutilizable: solo entra por Google o por recuperacion
    h = hash_bcrypt('google-' + os.urandom(12).hex())
    c.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
              (email, h, 'user', json.dumps(datos, ensure_ascii=False), int(time.time())))
    c.commit(); c.close()
    return 'creado'


def entrar(email):
    session['usuario'] = email
    session['rol'] = 'user'


def canonica_oauth():
    """la uri exacta registrada en google — http solo en la pc de desarrollo"""
    host = request.host.lower()
    es_local = host.startswith(('localhost', '127.', '192.168.', '10.', '172.'))
    if es_local:
        return 'http://localhost:20716'
    return 'https://' + host.split(':')[0]


@gg.route('/api/auth/google/inicio')
def inicio():
    """Camino web: redirige a Google — cero JavaScript de terceros en el cliente."""
    if not configurado():
        return jsonify(ok=False, error='Google OAuth no configurado'), 503
    # ============================================================================
    # BLINDAJE GOOGLE OAUTH — NO TOCAR (orden directa 2026-12-17)
    # la consola de google tiene registrada EXACTAMENTE http://localhost:20716.
    # la uri de redireccion se clava a esa canonica sin importar por que host
    # entre el usuario (127.0.0.1, ip de red, lo que sea) — si se vuelve dinamica
    # regresa el error 400 redirect_uri_mismatch. PROHIBIDO modificar esto.
    # ============================================================================
    # excepcion de despliegue (2026-12-20): el blindaje de arriba aplica a la PC —
    # en el servidor publico la canonica es el propio host o google jamas vuelve aca
    canonica = canonica_oauth()
    retorno = urllib.parse.quote(canonica, safe='')
    params = ('?client_id=' + CLIENT_ID +
              '&redirect_uri=' + retorno +
              '&response_type=code&scope=openid%20email%20profile')
    return redirect(AUTH_URL + params)


@gg.route('/api/auth/google/callback')
def callback():
    return procesar_callback()


def procesar_callback():
    """logica del callback reutilizable — la usa la ruta propia y la raiz cuando llega el codigo"""
    if not configurado():
        return jsonify(ok=False, error='Google OAuth no configurado'), 503
    codigo = request.args.get('code', '')
    if not codigo:
        return jsonify(ok=False, error='Google no devolvio codigo'), 400
    redirect_uri = canonica_oauth()
    cuerpo = urllib.parse.urlencode({
        'code': codigo, 'client_id': CLIENT_ID, 'client_secret': CLIENT_SECRET,
        'redirect_uri': redirect_uri, 'grant_type': 'authorization_code'}).encode()
    try:
        res = urllib.request.urlopen(urllib.request.Request(TOKEN_URL, data=cuerpo), timeout=10)
        tokens = json.loads(res.read())
    except Exception:
        return jsonify(ok=False, error='canje de codigo fallido'), 502
    id_token = tokens.get('id_token', '')
    if not id_token:
        return jsonify(ok=False, error='sin id_token'), 502
    try:
        info = json.loads(urllib.request.urlopen(TOKENINFO + id_token, timeout=8).read())
    except Exception:
        return jsonify(ok=False, error='token Google invalido'), 401
    email = (info.get('email') or '').strip().lower()
    if not email:
        return jsonify(ok=False, error='Google no entrego correo'), 400
    estado = merge_o_crear(email, info.get('given_name') or '', info.get('family_name') or '', info.get('picture') or '')
    entrar(email)
    return redirect('/')


@gg.route('/api/auth/google/token', methods=['POST'])
def por_token():
    """Camino APK: el plugin nativo entrega el idToken ya obtenido en el telefono."""
    b = request.get_json(force=True, silent=True) or {}
    token = str(b.get('idToken') or '')
    if not token:
        return jsonify(ok=False, error='token faltante'), 400
    try:
        info = json.loads(urllib.request.urlopen(TOKENINFO + token, timeout=8).read())
    except Exception:
        return jsonify(ok=False, error='token Google invalido'), 401
    email = (info.get('email') or '').strip().lower()
    if not email:
        return jsonify(ok=False, error='Google no entrego correo'), 400
    estado = merge_o_crear(email, info.get('given_name') or '', info.get('family_name') or '',
                           str(b.get('foto') or info.get('picture') or '')[:500])
    entrar(email)
    return jsonify(ok=True, usuario=email, estado=estado)


@gg.route('/api/auth/google/estado')
def estado_configuracion_google():
    """El frontend consulta esto para saber si mostrar el boton de Google."""
    return jsonify(ok=True, configurado=configurado())
