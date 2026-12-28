# correo.py — envio de correos de la plataforma por la Gmail API (orden 2026-12-21)
# "todas las reservaciones, cancelaciones y notificaciones se envian al correo de
#  cada usuario" — el remitente es el mismo correo con que se configuro el OAuth.
# el flujo: el dueno autoriza UNA sola vez con el boton de autorizacion; google
# devuelve un refresh token que se guarda en la base y renueva access tokens solo.
import json
import os
import threading
import urllib.parse
import urllib.request
import base64
import time

from flask import Blueprint, request, redirect, jsonify, session

CLIENT_ID = os.environ.get('GOOGLE_CLIENT_ID', '')
CLIENT_SECRET = os.environ.get('GOOGLE_CLIENT_SECRET', '')
TOKEN_URL = 'https://oauth2.googleapis.com/token'
GMAIL_ENVIO = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send'


def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    return conexion_nucleo()


def _tabla(con):
    con.execute('CREATE TABLE IF NOT EXISTS correo_config (clave TEXT PRIMARY KEY, valor TEXT)')
    con.commit()


def guardar_token(refresh_token, correo_remitente):
    con = _con()
    _tabla(con)
    con.execute('INSERT OR REPLACE INTO correo_config (clave, valor) VALUES (?,?)', ('refresh_token', refresh_token))
    con.execute('INSERT OR REPLACE INTO correo_config (clave, valor) VALUES (?,?)', ('remitente', correo_remitente))
    con.commit()


def leer_config():
    try:
        con = _con()
        _tabla(con)
        filas = dict(con.execute('SELECT clave, valor FROM correo_config').fetchall())
        return filas.get('refresh_token', ''), filas.get('remitente', '')
    except Exception:
        return '', ''


def configurado():
    usu, clave = _smtp_config()
    if usu and clave:
        return True
    rt, _rem = leer_config()
    return bool(CLIENT_ID and CLIENT_SECRET and rt)


def _access_token():
    refresh_token, _rem = leer_config()
    if not refresh_token:
        return ''
    cuerpo = urllib.parse.urlencode({
        'client_id': CLIENT_ID, 'client_secret': CLIENT_SECRET,
        'refresh_token': refresh_token, 'grant_type': 'refresh_token'}).encode()
    try:
        res = urllib.request.urlopen(urllib.request.Request(TOKEN_URL, data=cuerpo), timeout=10)
        return json.loads(res.read()).get('access_token', '')
    except Exception:
        return ''


def _smtp_config():
    """la cuenta puente por variables de entorno del servidor — jamas en el codigo"""
    usu = os.environ.get('SMTP_USER', '').strip().lower()
    clave = os.environ.get('SMTP_PASS', '').replace(' ', '')
    if usu and clave:
        return usu, clave
    try:
        con = _con()
        _tabla(con)
        filas = dict(con.execute('SELECT clave, valor FROM correo_config').fetchall())
        usu = (filas.get('smtp_user') or '').strip().lower()
        clave = (filas.get('smtp_pass') or '').replace(' ', '')
        return usu, clave
    except Exception:
        return '', ''


def _construir_mime(de, para, asunto, cuerpo_html, adjuntos=None):
    """mime multipart correcto — texto html + adjuntos binarios reales"""
    from email.message import EmailMessage
    msg = EmailMessage()
    msg['From'] = de
    msg['To'] = para
    msg['Subject'] = asunto
    msg.set_content('Este correo se ve mejor en un cliente con HTML.')
    msg.add_alternative(cuerpo_html or '', subtype='html')
    for adj in (adjuntos or [])[:5]:
        try:
            datos = adj.get('datos_crudos') or base64.b64decode((adj.get('datos') or '').split(',')[-1])
        except Exception:
            continue
        if not datos:
            continue
        tipo = (adj.get('tipo') or 'application/octet-stream')
        principal, _, sub = tipo.partition('/')
        if not sub:
            principal, sub = 'application', 'octet-stream'
        nombre = (adj.get('nombre') or 'archivo')[:120].replace('/', '').replace('\\', '')
        msg.add_attachment(datos, maintype=principal, subtype=sub, filename=nombre)
    return msg


def _enviar_smtp(para, asunto, cuerpo_html, adjuntos=None):
    """smtp directo — la via principal, sin oauth ni permisos que caducan"""
    import smtplib
    usu, clave = _smtp_config()
    if not usu or not clave:
        return False
    servidor = os.environ.get('SMTP_HOST', 'smtp.gmail.com')
    puerto = int(os.environ.get('SMTP_PORT', '465'))
    msg = _construir_mime('Kábita <' + usu + '>', para, asunto, cuerpo_html, adjuntos)
    con_smtp = smtplib.SMTP_SSL(servidor, puerto, timeout=15)
    try:
        con_smtp.login(usu, clave)
        con_smtp.sendmail(usu, para, msg.as_bytes())
    finally:
        try:
            con_smtp.quit()
        except Exception:
            pass
    return True


def enviar(para, asunto, cuerpo_html, adjuntos=None):
    """envio real — smtp primero, gmail api de respaldo. jamas bloquea ni rompe
    el flujo principal: cualquier fallo se traga porque el correo es un extra"""
    def _trabajo():
        try:
            if not para or '@' not in para:
                return
            if _enviar_smtp(para, asunto, cuerpo_html, adjuntos):
                return
            token = _access_token()
            if not token:
                return
            _rt, remitente = leer_config()
            msg = _construir_mime(remitente or 'me', para, asunto, cuerpo_html, adjuntos)
            crudo = base64.urlsafe_b64encode(msg.as_bytes()).decode()
            datos = json.dumps({'raw': crudo}).encode()
            req = urllib.request.Request(GMAIL_ENVIO, data=datos, headers={
                'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json'})
            urllib.request.urlopen(req, timeout=12)
        except Exception:
            pass
    threading.Thread(target=_trabajo, daemon=True).start()


def plantilla(titulo, cuerpo, detalle=''):
    """el sobre html de todos los correos — la marca arriba y el asunto en cuerpo legible"""
    return ('<div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;'
            'background:#f6f0e7;border-radius:14px;overflow:hidden;border:1px solid #e0d5c0;">'
            '<div style="background:linear-gradient(135deg,#a07d3a,#7a5230);padding:18px 24px;">'
            '<span style="color:#fff;font-size:22px;font-weight:800;">KÁBITA</span></div>'
            '<div style="padding:22px 24px;">'
            '<h2 style="margin:0 0 10px;color:#7a5230;font-size:19px;">' + titulo + '</h2>'
            '<p style="margin:0 0 8px;color:#3d3225;font-size:15px;line-height:1.55;">' + cuerpo + '</p>'
            + ('<p style="margin:10px 0 0;color:#8a7c68;font-size:13px;line-height:1.5;">' + detalle + '</p>' if detalle else '') +
            '</div>'
            '<div style="padding:12px 24px;border-top:1px solid #e0d5c0;color:#8a7c68;font-size:12px;">'
            'kábita · costa rica — no contestes este correo, es automático</div></div>')


def aviso_reserva_nueva(correo_huesped, estancia, entrada, salida, personas, referencia, precio, correo_anfitrion=''):
    """la reservacion nueva llega al huesped y una copia al anfitrion"""
    cuerpo = ('Tu reservación en <strong>' + estancia + '</strong> quedó registrada — del <strong>' + entrada +
              '</strong> al <strong>' + salida + '</strong> para ' + str(personas) + ' persona' + ('s' if personas != 1 else '') + '.')
    detalle = ('Referencia del comprobante: <strong>' + referencia + '</strong> — total ₡' + f'{precio:,}'.replace(',', '.') +
               '. Presentá la referencia o el comprobante al llegar al comercio.')
    enviar_correo(correo_huesped, 'Tu reservación en ' + estancia + ' — Kábita', plantilla('Reservación confirmada', cuerpo, detalle))
    if correo_anfitrion and correo_anfitrion != correo_huesped:
        enviar_correo(correo_anfitrion, 'Nueva reservación en ' + estancia + ' — Kábita',
                      plantilla('Nueva reservación recibida', cuerpo.replace('Tu reservación', 'Una reservación'), detalle))


def aviso_cancelacion(correo_huesped, estancia, entrada, salida, gratis, correo_anfitrion=''):
    texto_multa = 'La cancelación fue completamente gratis, sin ninguna multa.' if gratis else \
        'Al cancelar dentro de las últimas 48 horas se cobra el 50% del depósito y se devuelve el otro 50%.'
    cuerpo = ('La reservación en <strong>' + estancia + '</strong> del <strong>' + entrada + '</strong> al <strong>' +
              salida + '</strong> fue cancelada y los días quedaron libres. ' + texto_multa)
    enviar_correo(correo_huesped, 'Reservación cancelada en ' + estancia + ' — Kábita', plantilla('Reservación cancelada', cuerpo))
    if correo_anfitrion and correo_anfitrion != correo_huesped:
        enviar_correo(correo_anfitrion, 'Cancelación en ' + estancia + ' — Kábita', plantilla('Una reservación fue cancelada', cuerpo))


def aviso_notificacion(correo, texto):
    """las notificaciones internas tambien viajan al correo del usuario"""
    enviar_correo(correo, 'Tenés una notificación — Kábita', plantilla('Notificación de Kábita', texto))


corr = Blueprint('correo', __name__)


def completar_autorizacion():
    """el regreso de google con el permiso de envio — canjea el codigo y guarda
    el refresh token una sola vez; desde ahi la plataforma envia sola (orden 2026-12-21)"""
    codigo = request.args.get('code', '')
    if not codigo:
        return jsonify(ok=False, error='Google no devolvió código'), 400
    host = request.host.lower()
    es_local = host.startswith(('localhost', '127.', '192.168.', '10.', '172.'))
    canonica = 'http://localhost:20716' if es_local else 'https://' + host.split(':')[0]
    cuerpo = urllib.parse.urlencode({
        'code': codigo, 'client_id': CLIENT_ID, 'client_secret': CLIENT_SECRET,
        'redirect_uri': canonica, 'grant_type': 'authorization_code'}).encode()
    try:
        res = urllib.request.urlopen(urllib.request.Request(TOKEN_URL, data=cuerpo), timeout=10)
        tokens = json.loads(res.read())
    except Exception:
        return jsonify(ok=False, error='canje de código fallido'), 502
    refresco = tokens.get('refresh_token', '')
    if not refresco:
        return jsonify(ok=False, error='Google no entregó el permiso permanente — repetí la autorización'), 502
    correo_remitente = ''
    acceso = tokens.get('access_token', '')
    if acceso:
        try:
            req_info = urllib.request.Request('https://www.googleapis.com/oauth2/v2/userinfo',
                                              headers={'Authorization': 'Bearer ' + acceso})
            info = json.loads(urllib.request.urlopen(req_info, timeout=8).read())
            correo_remitente = (info.get('email') or '').strip().lower()
        except Exception:
            correo_remitente = ''
    guardar_token(refresco, correo_remitente)
    return redirect('/perfil?correo=listo')


@corr.route('/api/correo/autorizar')
def autorizar():
    """lanza el permiso de envio de gmail — una sola vez, la hace el dueno del sitio"""
    host = request.host.lower()
    es_local = host.startswith(('localhost', '127.', '192.168.', '10.', '172.'))
    canonica = 'http://localhost:20716' if es_local else 'https://' + host.split(':')[0]
    retorno = urllib.parse.quote(canonica, safe='')
    alcance = urllib.parse.quote('https://www.googleapis.com/auth/gmail.send openid email', safe='')
    params = ('?client_id=' + CLIENT_ID + '&redirect_uri=' + retorno +
              '&response_type=code&scope=' + alcance +
              '&access_type=offline&prompt=consent&state=correo')
    return redirect('https://accounts.google.com/o/oauth2/v2/auth' + params)


@corr.route('/api/correo/estado')
def estado_correo():
    _rt, remitente = leer_config()
    return jsonify(ok=True, configurado=configurado(), remitente=remitente)


@corr.route('/api/correo/prueba', methods=['GET', 'POST'])
def correo_prueba():
    """correo ficticio de prueba — verifica que los correos si llegan (orden 2026-12-21)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    # momentaneamente solo supers — el boton vive o muere por orden posterior (orden 2026-12-21)
    try:
        from api_base import SUPERUSUARIOS
    except Exception:
        SUPERUSUARIOS = []
    if SUPERUSUARIOS and usu not in SUPERUSUARIOS:
        return jsonify(ok=False, error='solo la administración prueba los correos — estás con la cuenta ' + usu + ', que no es superusuario. Cerrá sesión y entrá con lthikingcr o kenth1977'), 403
    if not configurado():
        return jsonify(ok=False, error='el correo aún no está autorizado — el dueño debe autorizarlo una vez'), 503
    enviar_correo(usu, 'Correo de prueba — Kábita', plantilla(
        'Correo de prueba',
        'Este es un correo ficticio de prueba — si lo estás leyendo en tu bandeja, los correos automáticos de Kábita ya llegan correctamente.',
        'A partir de aquí, cada reservación, cancelación y notificación de la plataforma llega también a tu correo.'))
    return jsonify(ok=True, mensaje='correo de prueba enviado a ' + usu + ' — revisá tu bandeja en unos segundos')


# alias — el envio principal es enviar(); los avisos lo usan por dentro
def enviar_correo(para, asunto, cuerpo_html):
    return enviar(para, asunto, cuerpo_html)
