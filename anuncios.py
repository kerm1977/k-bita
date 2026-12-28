# anuncios de la plataforma — orden 2026-12-14
# tipo principal: imagen grande + mensaje enriquecido en el home, con pagina completa propia
# tipo cinta: avisos cortos que pasan en la cinta desplazable bajo el buscador
# solo superusuarios crean/editan/borran — cualquier visitante los ve
import time
from flask import Blueprint, request, jsonify, session

anun = Blueprint('anuncios', __name__)

SUPERUSUARIOS = {'kenth1977@gmail.com', 'lthikingcr@gmail.com'}

def _es_super():
    usuario = session.get('usuario')
    return bool(usuario) and (
        session.get('rol') == 'super'
        or usuario in SUPERUSUARIOS
        or session.get('correo') in SUPERUSUARIOS
    )

def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute("""
      CREATE TABLE IF NOT EXISTS anuncios_plataforma (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tipo TEXT NOT NULL DEFAULT 'cinta',
        titulo TEXT DEFAULT '',
        mensaje TEXT DEFAULT '',
        imagen TEXT DEFAULT '',
        enlace TEXT DEFAULT '',
        varios_dias INTEGER DEFAULT 0,
        fecha_inicio TEXT DEFAULT '',
        hora_inicio TEXT DEFAULT '',
        fecha_final TEXT DEFAULT '',
        hora_final TEXT DEFAULT '',
        activo INTEGER DEFAULT 1,
        creado REAL DEFAULT 0,
        formato TEXT DEFAULT '16x9'
      )
    """)
    # migracion suave — orden 2026-12-14: columna formato del arte
    try:
        con.execute("ALTER TABLE anuncios_plataforma ADD COLUMN formato TEXT DEFAULT '16x9'")
    except Exception:
        pass
    con.commit()
    return con

def _fila(f):
    return {
        'id': f[0], 'tipo': f[1], 'titulo': f[2] or '', 'mensaje': f[3] or '',
        'imagen': f[4] or '', 'enlace': f[5] or '', 'varios_dias': bool(f[6]),
        'fecha_inicio': f[7] or '', 'hora_inicio': f[8] or '',
        'fecha_final': f[9] or '', 'hora_final': f[10] or '',
        'activo': bool(f[11]), 'creado': f[12] or 0,
        'formato': (f[13] if len(f) > 13 and f[13] else '16x9'),
    }

@anun.route('/api/v1/anuncios')
def listar_publico():
    con = _con()
    filas = con.execute('SELECT * FROM anuncios_plataforma WHERE activo = 1 ORDER BY creado DESC').fetchall()
    todos = [_fila(f) for f in filas]
    return jsonify({
        'ok': True,
        'principal': next((a for a in todos if a['tipo'] == 'principal'), None),
        'cinta': [a for a in todos if a['tipo'] == 'cinta'],
    })

@anun.route('/api/v1/anuncios/<int:id_anuncio>')
def ver_uno(id_anuncio):
    con = _con()
    f = con.execute('SELECT * FROM anuncios_plataforma WHERE id = ?', (id_anuncio,)).fetchone()
    if not f:
        return jsonify({'ok': False, 'error': 'no existe'}), 404
    return jsonify({'ok': True, 'anuncio': _fila(f)})

@anun.route('/api/v1/admin/anuncios', methods=['GET'])
def listar_admin():
    if not _es_super():
        return jsonify({'ok': False, 'error': 'solo superusuarios'}), 403
    con = _con()
    filas = con.execute('SELECT * FROM anuncios_plataforma ORDER BY creado DESC').fetchall()
    return jsonify({'ok': True, 'anuncios': [_fila(f) for f in filas]})

def _datos_validos(d):
    tipo = d.get('tipo') if d.get('tipo') in ('principal', 'cinta') else 'cinta'
    return {
        'tipo': tipo,
        'titulo': str(d.get('titulo') or '')[:200],
        'mensaje': str(d.get('mensaje') or '')[:8000],
        'imagen': str(d.get('imagen') or ''),
        'enlace': str(d.get('enlace') or '')[:500],
        'varios_dias': 1 if d.get('varios_dias') else 0,
        'fecha_inicio': str(d.get('fecha_inicio') or '')[:20],
        'hora_inicio': str(d.get('hora_inicio') or '')[:10],
        'fecha_final': str(d.get('fecha_final') or '')[:20],
        'hora_final': str(d.get('hora_final') or '')[:10],
        'activo': 1 if d.get('activo', True) else 0,
        'formato': d.get('formato') if d.get('formato') in ('9x16', '16x9', '1x1', '3x4') else '16x9',
    }

@anun.route('/api/v1/admin/anuncios', methods=['POST'])
def crear():
    if not _es_super():
        return jsonify({'ok': False, 'error': 'solo superusuarios'}), 403
    d = _datos_validos(request.get_json(silent=True) or {})
    if not d['titulo'] and not d['mensaje']:
        return jsonify({'ok': False, 'error': 'falta el título o el mensaje'}), 400
    con = _con()
    cur = con.execute(
        'INSERT INTO anuncios_plataforma (tipo, titulo, mensaje, imagen, enlace, varios_dias, fecha_inicio, hora_inicio, fecha_final, hora_final, activo, creado, formato) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)',
        (d['tipo'], d['titulo'], d['mensaje'], d['imagen'], d['enlace'], d['varios_dias'], d['fecha_inicio'], d['hora_inicio'], d['fecha_final'], d['hora_final'], d['activo'], time.time(), d['formato'])
    )
    con.commit()
    nuevo_id = cur.lastrowid
    return jsonify({'ok': True, 'id': nuevo_id})

@anun.route('/api/v1/admin/anuncios/<int:id_anuncio>', methods=['PUT'])
def editar(id_anuncio):
    if not _es_super():
        return jsonify({'ok': False, 'error': 'solo superusuarios'}), 403
    d = _datos_validos(request.get_json(silent=True) or {})
    con = _con()
    con.execute(
        'UPDATE anuncios_plataforma SET tipo=?, titulo=?, mensaje=?, imagen=?, enlace=?, varios_dias=?, fecha_inicio=?, hora_inicio=?, fecha_final=?, hora_final=?, activo=?, formato=? WHERE id=?',
        (d['tipo'], d['titulo'], d['mensaje'], d['imagen'], d['enlace'], d['varios_dias'], d['fecha_inicio'], d['hora_inicio'], d['fecha_final'], d['hora_final'], d['activo'], d['formato'], id_anuncio)
    )
    con.commit()
    return jsonify({'ok': True})

@anun.route('/api/v1/admin/anuncios/<int:id_anuncio>', methods=['DELETE'])
def borrar(id_anuncio):
    if not _es_super():
        return jsonify({'ok': False, 'error': 'solo superusuarios'}), 403
    con = _con()
    con.execute('DELETE FROM anuncios_plataforma WHERE id = ?', (id_anuncio,))
    con.commit()
    return jsonify({'ok': True})
