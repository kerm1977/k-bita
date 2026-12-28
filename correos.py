# correos.py — el gmail interno de kabita (orden literal 2026-12-21, etapa 2)
# bandejas de recibidos, enviados, bloqueados y eliminados. redactor con varios
# destinatarios por coma, cc oculta y cuerpo html del wysiwyg — cada correo
# interno tambien dispara el correo real por smtp al destinatario
import time
import uuid
from html.parser import HTMLParser
from flask import Blueprint, jsonify, request, session

corr_interno = Blueprint('corr_interno', __name__)

def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    return conexion_nucleo()

def _tablas(con):
    con.execute("""CREATE TABLE IF NOT EXISTS correos_internos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        de TEXT, para TEXT, asunto TEXT, cuerpo TEXT,
        momento INTEGER, leido INTEGER DEFAULT 0,
        eliminado_de INTEGER DEFAULT 0, eliminado_para INTEGER DEFAULT 0)""")
    for columna, tipo in (('grupo', 'TEXT'), ('copia', 'INTEGER DEFAULT 0'), ('destinatarios', 'TEXT'), ('archivado_de', 'INTEGER DEFAULT 0'), ('archivado_para', 'INTEGER DEFAULT 0'), ('etiqueta', "TEXT DEFAULT ''")):
        try:
            con.execute('ALTER TABLE correos_internos ADD COLUMN ' + columna + ' ' + tipo)
        except Exception:
            pass
    con.execute('CREATE INDEX IF NOT EXISTS idx_corr_para ON correos_internos (para, momento)')
    con.execute('CREATE INDEX IF NOT EXISTS idx_corr_de ON correos_internos (de, momento)')
    con.execute("""CREATE TABLE IF NOT EXISTS correos_bloqueados (
        usuario TEXT, bloqueado TEXT, momento INTEGER,
        PRIMARY KEY (usuario, bloqueado))""")
    con.execute("""CREATE TABLE IF NOT EXISTS correos_adjuntos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        grupo TEXT, nombre TEXT, tipo TEXT, datos BLOB, momento INTEGER)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_adj_grupo ON correos_adjuntos (grupo)')
    con.execute("""CREATE TABLE IF NOT EXISTS correos_contactos (
        usuario TEXT, contacto TEXT, momento INTEGER,
        PRIMARY KEY (usuario, contacto))""")
    con.commit()

ETIQUETAS_OK = {'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'ul', 'ol', 'li',
                'blockquote', 'br', 'p', 'div', 'span', 'font', 'h3', 'h4', 'hr'}

class _Limpiador(HTMLParser):
    """lista blanca para el html del wysiwyg — nada de scripts ni atributos raros"""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.partes = []

    def handle_starttag(self, tag, attrs):
        if tag not in ETIQUETAS_OK:
            return
        limpio = ''
        if tag == 'font':
            size = next((v for k, v in attrs if k == 'size'), '')
            if size:
                limpio = ' size="' + size + '"'
        if tag == 'span':
            estilo = next((v for k, v in attrs if k == 'style'), '')
            if 'font-size' in estilo:
                pedazo = estilo.split('font-size')[1].split(';')[0].strip(': ')
                limpio = ' style="font-size:' + pedazo.replace('"', '').replace("'", '') + '"'
        self.partes.append('<' + tag + limpio + '>')

    def handle_endtag(self, tag):
        if tag in ETIQUETAS_OK:
            self.partes.append('</' + tag + '>')

    def handle_data(self, data):
        self.partes.append(data.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;'))

    def handle_entityref(self, nombre):
        self.partes.append('&' + nombre + ';')

    def handle_charref(self, nombre):
        self.partes.append('&#' + nombre + ';')

def limpiar_html(html):
    limpiador = _Limpiador()
    try:
        limpiador.feed(html or '')
    except Exception:
        pass
    return ''.join(limpiador.partes)

def insertar_correo(de, para, asunto, cuerpo, con_email=True, grupo=None, copia=0, destinatarios='', etiqueta='', adjuntos=None):
    """un solo camino para todo correo interno — lo usan la bandeja, el chat y la plataforma"""
    con = _con()
    _tablas(con)
    con.execute('INSERT INTO correos_internos (de, para, asunto, cuerpo, momento, grupo, copia, destinatarios, etiqueta) VALUES (?,?,?,?,?,?,?,?,?)',
                (de, para, asunto, cuerpo, int(time.time()), grupo or str(uuid.uuid4()), copia, destinatarios, etiqueta))
    # contactos automaticos — quien escribe y quien recibe quedan guardados mutuamente (orden literal 2026-12-21)
    if de != 'un visitante sin cuenta' and de != para:
        con.execute('INSERT OR IGNORE INTO correos_contactos (usuario, contacto, momento) VALUES (?,?,?)',
                    (para, de, int(time.time())))
    if '@' in para:
        con.execute('INSERT OR IGNORE INTO correos_contactos (usuario, contacto, momento) VALUES (?,?,?)',
                    (de, para, int(time.time())))
    con.commit()
    if con_email and '@' in para:
        try:
            from correo import enviar, plantilla
            enviar(para, (asunto or 'Tenés un correo nuevo') + ' — Kábita', plantilla(
                asunto or 'Correo nuevo', cuerpo,
                'Leélo y respondelo en tu bandeja de Kábita — entrá a la plataforma, sección Correos.'),
                adjuntos=adjuntos)
        except Exception:
            pass
        # el batch de recibido — notificacion en la plataforma para quien recibe (orden literal 2026-12-21)
        try:
            con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                        (para, 'correo', 'Te llegó un correo de ' + de + (': ' + asunto if asunto else ''), int(time.time())))
            con.commit()
        except Exception:
            pass

def _bloqueados_de(con, usuario):
    return {f[0] for f in con.execute('SELECT bloqueado FROM correos_bloqueados WHERE usuario=?', (usuario,)).fetchall()}

def _fila_a_json(f, bloqueados, adjuntos=None):
    return {'id': f[0], 'de': f[1], 'para': f[2], 'asunto': f[3] or '',
            'cuerpo': f[4] or '', 'momento': f[5], 'leido': f[6],
            'bloqueado': f[1] in bloqueados, 'copia': f[7] or 0, 'destinatarios': f[8] or f[2],
            'grupo': f[9] or '', 'etiqueta': (f[10] or '') if len(f) > 10 else '', 'adjuntos': adjuntos or []}

def _adjuntos_de_grupo(con, grupo):
    if not grupo:
        return []
    return [{'id': a[0], 'nombre': a[1], 'tipo': a[2]}
            for a in con.execute('SELECT id, nombre, tipo FROM correos_adjuntos WHERE grupo=?', (grupo,)).fetchall()]

COLUMNAS = 'id, de, para, asunto, cuerpo, momento, leido, copia, destinatarios, grupo, etiqueta'

@corr_interno.route('/api/correos')
def listar_correos():
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    bandeja = request.args.get('bandeja', 'recibidos')
    con = _con()
    _tablas(con)
    bloqueados = _bloqueados_de(con, usu)
    if bandeja == 'bloqueados':
        return jsonify(ok=True, correos=[], bloqueados=sorted(bloqueados))
    if bandeja == 'recibidos':
        filas = con.execute('SELECT ' + COLUMNAS + ' FROM correos_internos WHERE para=? AND eliminado_para=0 AND archivado_para=0 AND (etiqueta IS NULL OR etiqueta != ?) ORDER BY momento DESC LIMIT 300', (usu, 'soporte')).fetchall()
    elif bandeja == 'enviados':
        filas = con.execute('SELECT ' + COLUMNAS + ' FROM correos_internos WHERE de=? AND eliminado_de=0 AND archivado_de=0 ORDER BY momento DESC LIMIT 300', (usu,)).fetchall()
    else:
        if bandeja == 'errores':
            filas = con.execute('SELECT ' + COLUMNAS + ' FROM correos_internos WHERE para=? AND eliminado_para=0 AND archivado_para=0 AND etiqueta=? ORDER BY momento DESC LIMIT 300', (usu, 'soporte')).fetchall()
        elif bandeja == 'archivados':
            filas = con.execute('SELECT ' + COLUMNAS + ' FROM correos_internos WHERE ((para=? AND archivado_para=1 AND eliminado_para=0) OR (de=? AND archivado_de=1 AND eliminado_de=0)) ORDER BY momento DESC LIMIT 300', (usu, usu)).fetchall()
        else:
            filas = con.execute('SELECT ' + COLUMNAS + ' FROM correos_internos WHERE (para=? AND eliminado_para=1) OR (de=? AND eliminado_de=1) ORDER BY momento DESC LIMIT 300', (usu, usu)).fetchall()
    salida = []
    vistos = set()
    for f in filas:
        if bandeja == 'recibidos' and f[1] in bloqueados:
            continue
        if bandeja == 'enviados':
            # un envio a varios destinatarios es un solo correo en enviados
            clave = f[9] or str(f[5])
            if clave in vistos:
                continue
            vistos.add(clave)
        salida.append(_fila_a_json(f, bloqueados, _adjuntos_de_grupo(con, f[9])))
    sin_leer = con.execute(
        'SELECT COUNT(*) FROM correos_internos WHERE para=? AND leido=0 AND eliminado_para=0', (usu,)).fetchone()[0]
    return jsonify(ok=True, correos=salida, sin_leer=sin_leer, bloqueados=sorted(bloqueados))

def _partir_lista(texto):
    return [p.strip().lower() for p in (texto or '').replace(';', ',').split(',') if p.strip() and '@' in p]

@corr_interno.route('/api/correos/enviar', methods=['POST'])
def enviar_correo_interno():
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    asunto = (b.get('asunto') or '').strip()[:150]
    cuerpo = limpiar_html((b.get('cuerpo') or '')[:8000])
    lista_para = _partir_lista(b.get('para'))
    lista_cc = [c for c in _partir_lista(b.get('cc')) if c not in lista_para]
    if not lista_para:
        return jsonify(ok=False, error='escribí al menos un destinatario válido'), 400
    if not cuerpo.strip():
        return jsonify(ok=False, error='el mensaje está vacío'), 400
    import basedatos
    base = basedatos.db_usuarios()
    inexistentes = []
    for destino in lista_para + lista_cc:
        if not base.execute('SELECT usuario FROM usuarios WHERE usuario=?', (destino,)).fetchone():
            inexistentes.append(destino)
    if inexistentes:
        return jsonify(ok=False, error='no registrados en Kábita: ' + ', '.join(inexistentes), inexistentes=inexistentes), 404
    con = _con()
    _tablas(con)
    bloquearon = []
    for destino in lista_para + lista_cc:
        if usu in _bloqueados_de(con, destino):
            bloquearon.append(destino)
    if bloquearon:
        return jsonify(ok=False, error='estas cuentas bloquearon tus mensajes: ' + ', '.join(bloquearon)), 403
    grupo = str(uuid.uuid4())
    todos = lista_para + lista_cc
    adjuntos = b.get('adjuntos') or []
    for destino in todos:
        insertar_correo(usu, destino, asunto, cuerpo, grupo=grupo,
                        copia=1 if destino in lista_cc else 0, destinatarios=', '.join(todos),
                        adjuntos=adjuntos)
    if isinstance(adjuntos, list) and adjuntos:
        import base64
        con_adj = _con()
        for adj in adjuntos[:5]:
            try:
                datos = base64.b64decode((adj.get('datos') or '').split(',')[-1])
            except Exception:
                continue
            if not datos or len(datos) > 3 * 1024 * 1024:
                continue
            nombre = (adj.get('nombre') or 'archivo')[:120].replace('/', '').replace('\\', '')
            tipo = (adj.get('tipo') or 'application/octet-stream')[:80]
            con_adj.execute('INSERT INTO correos_adjuntos (grupo, nombre, tipo, datos, momento) VALUES (?,?,?,?,?)',
                            (grupo, nombre, tipo, datos, int(time.time())))
        con_adj.commit()
    return jsonify(ok=True, mensaje='correo enviado', destinatarios=len(todos))

@corr_interno.route('/api/correos/<int:id_corr>/leer', methods=['POST'])
def leer_correo(id_corr):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _tablas(con)
    con.execute('UPDATE correos_internos SET leido=1 WHERE id=? AND para=?', (id_corr, usu))
    con.commit()
    return jsonify(ok=True)

@corr_interno.route('/api/correos/<int:id_corr>/eliminar', methods=['POST'])
def eliminar_correo(id_corr):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _tablas(con)
    con.execute('UPDATE correos_internos SET eliminado_para=1 WHERE id=? AND para=?', (id_corr, usu))
    con.execute('UPDATE correos_internos SET eliminado_de=1 WHERE id=? AND de=?', (id_corr, usu))
    con.commit()
    return jsonify(ok=True)

@corr_interno.route('/api/correos/<int:id_corr>/restaurar', methods=['POST'])
def restaurar_correo(id_corr):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _tablas(con)
    con.execute('UPDATE correos_internos SET eliminado_para=0 WHERE id=? AND para=?', (id_corr, usu))
    con.execute('UPDATE correos_internos SET eliminado_de=0 WHERE id=? AND de=?', (id_corr, usu))
    con.commit()
    return jsonify(ok=True)

@corr_interno.route('/api/correos/bloquear', methods=['POST'])
def bloquear_remitente():
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    quien = (b.get('correo') or '').strip().lower()
    if not quien:
        return jsonify(ok=False, error='falta el correo a bloquear'), 400
    con = _con()
    _tablas(con)
    if b.get('desbloquear'):
        con.execute('DELETE FROM correos_bloqueados WHERE usuario=? AND bloqueado=?', (usu, quien))
    else:
        con.execute('INSERT OR REPLACE INTO correos_bloqueados (usuario, bloqueado, momento) VALUES (?,?,?)',
                    (usu, quien, int(time.time())))
    con.commit()
    return jsonify(ok=True)
@corr_interno.route('/api/correos/adjunto/<int:id_adj>')
def descargar_adjunto(id_adj):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _tablas(con)
    fila = con.execute('SELECT grupo, nombre, tipo, datos FROM correos_adjuntos WHERE id=?', (id_adj,)).fetchone()
    if not fila:
        return jsonify(ok=False, error='adjunto no encontrado'), 404
    participa = con.execute('SELECT id FROM correos_internos WHERE grupo=? AND (de=? OR para=?) LIMIT 1',
                            (fila[0], usu, usu)).fetchone()
    if not participa:
        return jsonify(ok=False, error='ese adjunto no es tuyo'), 403
    from flask import Response
    return Response(fila[3], mimetype=fila[2] or 'application/octet-stream',
                    headers={'Content-Disposition': 'inline; filename="' + (fila[1] or 'archivo').replace('"', '') + '"'})
@corr_interno.route('/api/correos/<int:id_corr>/archivar', methods=['POST'])
def archivar_correo(id_corr):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    valor = 0 if b.get('desarchivar') else 1
    con = _con()
    _tablas(con)
    con.execute('UPDATE correos_internos SET archivado_para=? WHERE id=? AND para=?', (valor, id_corr, usu))
    con.execute('UPDATE correos_internos SET archivado_de=? WHERE id=? AND de=?', (valor, id_corr, usu))
    con.commit()
    return jsonify(ok=True)
@corr_interno.route('/api/correos/contactos')
def listar_contactos():
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _tablas(con)
    filas = con.execute(
        'SELECT contacto, MAX(momento) FROM correos_contactos WHERE usuario=? GROUP BY contacto ORDER BY MAX(momento) DESC LIMIT 500',
        (usu,)).fetchall()
    import basedatos
    import json as js
    base = basedatos.db_usuarios()
    salida = []
    for f in filas:
        contacto = f[0]
        nombre = ''
        if '@' in contacto:
            try:
                reg = base.execute('SELECT datos FROM usuarios WHERE usuario=?', (contacto,)).fetchone()
                if reg:
                    nombre = js.loads(reg[0] or '{}').get('nombre') or ''
            except Exception:
                pass
        salida.append({'contacto': contacto, 'nombre': nombre, 'registrado': bool(nombre)})
    return jsonify(ok=True, contactos=salida)
