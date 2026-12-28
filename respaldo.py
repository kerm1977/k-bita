# -*- coding: utf-8 -*-
# respaldo.py — informacion de las estancias para superusuarios (orden literal Kenneth 2026-12-27)
# todo lo que los anfitriones incrustan al crear su estancia queda respaldado en json:
# se consulta, se exporta, se importa y se envia copia diaria al correo a medianoche.
import json
import os
import threading
import time

from flask import Blueprint, jsonify, request, session, Response

from roles import rol_efectivo

res = Blueprint('respaldo', __name__)

TABLAS = ('propiedades', 'reservaciones', 'anuncios')


def _es_super():
    return rol_efectivo(session.get('usuario'), session.get('rol')) == 'super'


def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    return conexion_nucleo()


def volcado_completo():
    """todo lo que los anfitriones generaron — cada columna de cada tabla, sin recorte"""
    con = _con()
    datos = {}
    for tabla in TABLAS:
        try:
            filas = con.execute('SELECT * FROM ' + tabla).fetchall()
            columnas = [d[0] for d in con.execute('SELECT * FROM ' + tabla + ' LIMIT 0').description or []]
            datos[tabla] = [dict(zip(columnas, fila)) for fila in filas]
        except Exception:
            datos[tabla] = []
    return {
        'plataforma': 'Kábita Costa Rica',
        'generado': time.strftime('%Y-%m-%d %H:%M:%S'),
        'contenido': datos,
    }


@res.route('/api/admin/estancias/respaldo')
def respaldo_json():
    """la informacion completa de las estancias — solo superusuarios"""
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    datos = volcado_completo()
    if request.args.get('formato') == 'txt':
        cuerpo = json.dumps(datos, ensure_ascii=False, indent=2)
        return Response(cuerpo, mimetype='text/plain; charset=utf-8', headers={
            'Content-Disposition': 'attachment; filename=respaldo-estancias-kabita.txt'})
    if request.args.get('descargar') == '1':
        cuerpo = json.dumps(datos, ensure_ascii=False, indent=2)
        return Response(cuerpo, mimetype='application/json; charset=utf-8', headers={
            'Content-Disposition': 'attachment; filename=respaldo-estancias-kabita.json'})
    return jsonify(ok=True, respaldo=datos)


@res.route('/api/admin/estancias/importar', methods=['POST'])
def importar_respaldo():
    """restaura desde un json de respaldo — inserta lo que falta, jamas borra ni pisa nada"""
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    datos = request.get_json(force=True) or {}
    contenido = (datos.get('respaldo') or datos).get('contenido') or {}
    con = _con()
    insertados = 0
    saltados = 0
    for tabla in TABLAS:
        filas = contenido.get(tabla) or []
        if not isinstance(filas, list):
            continue
        for fila in filas:
            if not isinstance(fila, dict) or 'id' not in fila:
                continue
            try:
                ya = con.execute('SELECT 1 FROM ' + tabla + ' WHERE id=?', (fila['id'],)).fetchone()
                if ya:
                    saltados += 1
                    continue
                columnas = list(fila.keys())
                valores = [fila[c] for c in columnas]
                sql = 'INSERT INTO ' + tabla + ' (' + ','.join(columnas) + ') VALUES (' + ','.join(['?'] * len(columnas)) + ')'
                con.execute(sql, valores)
                insertados += 1
            except Exception:
                saltados += 1
    con.commit()
    return jsonify(ok=True, insertados=insertados, saltados=saltados)


def _tabla_config(con):
    con.execute('CREATE TABLE IF NOT EXISTS respaldo_config (clave TEXT PRIMARY KEY, valor TEXT)')
    con.commit()


SEMILLA_CORREOS = 'lthikingcr@gmail.com,kenth1977@gmail.com,jceciliano69@gmail.com'


def correos_respaldo():
    """los correos que reciben la copia de medianoche — editables desde el panel (orden literal 2026-12-27)"""
    try:
        con = _con()
        _tabla_config(con)
        fila = con.execute('SELECT valor FROM respaldo_config WHERE clave=?', ('correos',)).fetchone()
        if fila and fila[0].strip():
            return [c.strip() for c in fila[0].split(',') if '@' in c]
        con.execute('INSERT OR REPLACE INTO respaldo_config (clave, valor) VALUES (?,?)', ('correos', SEMILLA_CORREOS))
        con.commit()
    except Exception:
        pass
    return [c.strip() for c in SEMILLA_CORREOS.split(',')]


@res.route('/api/admin/estancias/respaldo/enviar-ahora', methods=['POST'])
def enviar_ahora():
    """copia inmediata de prueba — el super confirma que el correo llega de verdad"""
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    try:
        enviar_respaldo_diario()
        return jsonify(ok=True)
    except Exception as e:
        return jsonify(ok=False, error='falló el envío')


@res.route('/api/admin/estancias/respaldo/correos')
def ver_correos():
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    return jsonify(ok=True, correos=correos_respaldo())


@res.route('/api/admin/estancias/respaldo/correos', methods=['POST'])
def cambiar_correos():
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    datos = request.get_json(force=True) or {}
    limpios = [str(c).strip().lower() for c in (datos.get('correos') or []) if '@' in str(c)]
    con = _con()
    _tabla_config(con)
    con.execute('INSERT OR REPLACE INTO respaldo_config (clave, valor) VALUES (?,?)', ('correos', ','.join(limpios)))
    con.commit()
    return jsonify(ok=True, correos=limpios)


def _ruta_db():
    try:
        import motor_db
        for attr in ('RUTA_DB', 'DB_PATH', 'DB'):
            ruta = getattr(motor_db, attr, '')
            if ruta and os.path.isfile(ruta):
                return ruta
    except Exception:
        pass
    for candidata in ('nucleo.db', 'db.db'):
        if os.path.isfile(candidata):
            return os.path.abspath(candidata)
    return ''


def enviar_respaldo_diario():
    """la copia de medianoche — json + txt + la base .db completa a cada correo configurado (orden literal 2026-12-27)"""
    from correo import enviar
    datos = volcado_completo()
    cuerpo = json.dumps(datos, ensure_ascii=False, indent=2)
    total = sum(len(v) for v in datos['contenido'].values())
    adjuntos = [
        {'nombre': 'respaldo-estancias-kabita.json', 'datos_crudos': cuerpo.encode('utf-8'),
         'tipo': 'application/json'},
        {'nombre': 'respaldo-estancias-kabita.txt', 'datos_crudos': cuerpo.encode('utf-8'),
         'tipo': 'text/plain'},
    ]
    ruta_db = _ruta_db()
    if ruta_db:
        try:
            with open(ruta_db, 'rb') as f:
                adjuntos.append({'nombre': 'respaldo-base-kabita.db', 'datos_crudos': f.read(),
                                 'tipo': 'application/octet-stream'})
        except Exception:
            pass
    html = ('<h2>Respaldo diario de Kábita</h2>'
            '<p>Copia automática de medianoche con toda la información de la plataforma: '
            + str(total) + ' registros en JSON y TXT, más la base de datos completa (.db). '
            'Si el sitio falla, todo se restaura desde cualquiera de estos archivos.</p>')
    for correo in correos_respaldo():
        enviar(correo, 'Respaldo diario de Kábita — ' + datos['generado'][:10], html, adjuntos=adjuntos)


def _vigilante_medianoche():
    """duerme hasta la proxima medianoche y dispara la copia — ciclo perpetuo"""
    while True:
        ahora = time.time()
        cr = ahora - 6 * 3600  # costa rica utc-6 siempre
        medianoche_cr = (int(cr // 86400) + 1) * 86400 + 6 * 3600
        time.sleep(max(30, medianoche_cr - ahora + 5))
        try:
            enviar_respaldo_diario()
        except Exception:
            pass


_hilo = None


def arrancar_vigilante():
    global _hilo
    if _hilo is None:
        _hilo = threading.Thread(target=_vigilante_medianoche, daemon=True)
        _hilo.start()
