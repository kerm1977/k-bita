# api de sincronizacion sqlite — vivian en app.py; usan basedatos directo para no importar app
import os
import sqlite3
import time
from flask import Blueprint, request, jsonify, send_from_directory
import basedatos

sinc = Blueprint('sinc', __name__)
DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'db.db')


def db():
    # db.db endurecida: WAL + secure_delete + foreign_keys + mmap (basedatos.py)
    return basedatos.db()


def token_ok():
    return not APP_TOKEN or request.headers.get('X-App-Token', '') == APP_TOKEN

def token_requerido():
    if not token_ok():
        return jsonify(ok=False, error='token invalido o ausente'), 401
    return None

@sinc.route('/api/db/<store>', methods=['GET', 'POST'])
def api_store(store):
    """API minima de la base db.db — un store por coleccion de documentos."""
    import json as _j
    if request.method == 'POST':
        if not usuario_actual() and not token_ok():
            return jsonify(ok=False, error='no autorizado'), 401
        b = request.get_json(force=True)
        con = db()
        con.execute('INSERT OR REPLACE INTO doc VALUES (?,?,?,?)',
                    (store, str(b.get('id', int(time.time() * 1000))), _j.dumps(b.get('data', {})), int(time.time())))
        con.commit()
        con.close()
        return jsonify(ok=True)
    con = db()
    rows = list(con.execute('SELECT doc_id, data FROM doc WHERE store=?', (store,)))
    con.close()
    import json as _j2
    return jsonify(ok=True, docs={r[0]: _j2.loads(r[1]) for r in rows})

@sinc.route('/api/sync/all', methods=['GET', 'OPTIONS'])
def sync_all():
    if request.method == 'OPTIONS':
        return ''
    bad = token_requerido()
    if bad:
        return bad
    con = db()
    rows = list(con.execute('SELECT store,doc_id,data FROM doc'))
    con.close()
    import json as _j
    out = {}
    for store, doc_id, data in rows:
        out.setdefault(store, {})[doc_id] = _j.loads(data)
    return jsonify(out)

@sinc.route('/api/sync/put', methods=['POST', 'OPTIONS'])
def sync_put():
    if request.method == 'OPTIONS':
        return ''
    bad = token_requerido()
    if bad:
        return bad
    import json as _j
    b = request.get_json(force=True)
    con = db()
    con.execute('INSERT OR REPLACE INTO doc VALUES (?,?,?,?)', (str(b['store']), str(b['id']), _j.dumps(b.get('data')), int(time.time())))
    con.commit()
    con.close()
    return jsonify(ok=True)

@sinc.route('/api/sync/del', methods=['POST', 'OPTIONS'])
def sync_del():
    if request.method == 'OPTIONS':
        return ''
    bad = token_requerido()
    if bad:
        return bad
    b = request.get_json(force=True)
    con = db()
    con.execute('DELETE FROM doc WHERE store=? AND doc_id=?', (str(b['store']), str(b['id'])))
    con.commit()
    con.close()
    return jsonify(ok=True)

@sinc.route('/api/sync/bulk', methods=['POST', 'OPTIONS'])
def sync_bulk():
    if request.method == 'OPTIONS':
        return ''
    bad = token_requerido()
    if bad:
        return bad
    import json as _j
    b = request.get_json(force=True)
    con = db()
    for d in b.get('docs', []):
        con.execute('INSERT OR REPLACE INTO doc VALUES (?,?,?,?)', (str(d['store']), str(d['id']), _j.dumps(d.get('data')), int(time.time())))
    con.commit()
    con.close()
    return jsonify(ok=True, n=len(b.get('docs', [])))

@sinc.route('/api/sqlite/export')
def sqlite_export():
    bad = token_requerido()
    if bad:
        return bad
    con = db()
    con.commit()
    con.close()
    return send_from_directory(os.path.dirname(DB), os.path.basename(DB), as_attachment=True, download_name='db.db')

@sinc.route('/api/sqlite/import', methods=['POST'])
def sqlite_import():
    bad = token_requerido()
    if bad:
        return bad
    datos = request.get_data()
    if not datos.startswith(b'SQLite format 3'):
        return jsonify(ok=False, error='no es una base SQLite valida'), 400
    open(DB, 'wb').write(datos)
    return jsonify(ok=True)
