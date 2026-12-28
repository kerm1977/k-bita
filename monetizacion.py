# monetizacion.py — espacios pagados con confirmacion manual (SINPE).
# Extraido de la matriz (Emprendedores) y generalizado por AppFactory.
# Flujo: el usuario solicita un espacio pagado y reporta su comprobante SINPE;
# el superusuario confirma manualmente; el espacio queda vigente hasta su vencimiento.
# Capacidad limitada de espacios destacados, tarifas configurables por el super.
import json, time, uuid
from flask import Blueprint, request, jsonify, session
import basedatos

mon = Blueprint('monetizacion', __name__)

CONFIG_DEFAULT = {'capacidad': 4, 'tarifas': {'destacado_7d': 3000, 'destacado_30d': 9000},
                  'sinpe': '', 'moneda': 'CRC'}


def db():
    c = basedatos.db()
    c.execute('CREATE TABLE IF NOT EXISTS promo_config (id INTEGER PRIMARY KEY CHECK (id=1), data TEXT)')
    c.execute('CREATE TABLE IF NOT EXISTS promo_solicitudes ('
              'id TEXT PRIMARY KEY, usuario TEXT, item TEXT, tipo TEXT, monto INTEGER, '
              'comprobante TEXT, estado TEXT, creado INTEGER)')
    c.execute('CREATE TABLE IF NOT EXISTS promo_activas ('
              'id TEXT PRIMARY KEY, usuario TEXT, item TEXT, tipo TEXT, inicia INTEGER, vence INTEGER)')
    return c


def es_super():
    return session.get('rol') == 'super'


def usuario():
    return session.get('usuario')


def leer_config(c):
    fila = c.execute('SELECT data FROM promo_config WHERE id=1').fetchone()
    if fila:
        try:
            return json.loads(fila[0])
        except Exception:
            pass
    return dict(CONFIG_DEFAULT)


@mon.get('/api/promo/config')
def ver_config():
    c = db()
    cfg = leer_config(c)
    c.close()
    # publico: tarifas y capacidad, nunca datos internos
    return jsonify(ok=True, tarifas=cfg.get('tarifas', {}), capacidad=cfg.get('capacidad', 4),
                   sinpe=cfg.get('sinpe', ''), moneda=cfg.get('moneda', 'CRC'))


@mon.put('/api/promo/config')
def guardar_config():
    if not es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    b = request.get_json(force=True, silent=True) or {}
    c = db()
    actual = leer_config(c)
    capacidad = int(b.get('capacidad', actual.get('capacidad', 4)))
    vigentes = c.execute('SELECT count(*) FROM promo_activas WHERE vence>?', (int(time.time()),)).fetchone()[0]
    if vigentes > capacidad:
        c.close()
        return jsonify(ok=False, error='hay mas espacios vigentes que la nueva capacidad'), 409
    cfg = dict(actual)
    cfg['capacidad'] = capacidad
    if isinstance(b.get('tarifas'), dict):
        cfg['tarifas'] = {str(k): int(v) for k, v in b['tarifas'].items()}
    if 'sinpe' in b:
        cfg['sinpe'] = str(b['sinpe'])[:40]
    c.execute('INSERT OR REPLACE INTO promo_config VALUES (1,?)', (json.dumps(cfg, ensure_ascii=False),))
    c.commit(); c.close()
    return jsonify(ok=True, config=cfg)


@mon.post('/api/promo/solicitar')
def solicitar():
    u = usuario()
    if not u:
        return jsonify(ok=False, error='no autenticado'), 401
    b = request.get_json(force=True, silent=True) or {}
    item = str(b.get('item') or '')[:120]
    tipo = str(b.get('tipo') or '')[:40]
    comprobante = str(b.get('comprobante') or '')[:80]
    if not item or not tipo or not comprobante:
        return jsonify(ok=False, error='item, tipo y comprobante son obligatorios'), 400
    c = db()
    cfg = leer_config(c)
    monto = (cfg.get('tarifas') or {}).get(tipo)
    if monto is None:
        c.close()
        return jsonify(ok=False, error='tipo de espacio invalido'), 400
    sid = uuid.uuid4().hex[:12]
    c.execute('INSERT INTO promo_solicitudes VALUES (?,?,?,?,?,?,?,?)',
              (sid, u, item, tipo, int(monto), comprobante, 'pendiente', int(time.time())))
    c.commit(); c.close()
    return jsonify(ok=True, id=sid, monto=int(monto))


@mon.get('/api/promo/panel')
def panel():
    if not es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    c = db()
    pendientes = [dict(zip(('id', 'usuario', 'item', 'tipo', 'monto', 'comprobante', 'estado', 'creado'), f))
                  for f in c.execute("SELECT * FROM promo_solicitudes WHERE estado='pendiente' ORDER BY creado DESC")]
    activas = [dict(zip(('id', 'usuario', 'item', 'tipo', 'inicia', 'vence'), f))
               for f in c.execute('SELECT * FROM promo_activas WHERE vence>?', (int(time.time()),))]
    c.close()
    return jsonify(ok=True, pendientes=pendientes, activas=activas, ahora=int(time.time()))


@mon.post('/api/promo/aprobar')
def aprobar():
    if not es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    b = request.get_json(force=True, silent=True) or {}
    sid = str(b.get('id') or '')
    dias = int(b.get('dias') or 30)
    c = db()
    fila = c.execute("SELECT usuario, item, tipo FROM promo_solicitudes WHERE id=? AND estado='pendiente'", (sid,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='solicitud no encontrada'), 404
    vigentes = c.execute('SELECT count(*) FROM promo_activas WHERE vence>?', (int(time.time()),)).fetchone()[0]
    cfg = leer_config(c)
    if vigentes >= int(cfg.get('capacidad', 4)):
        c.close()
        return jsonify(ok=False, error='capacidad llena'), 409
    ahora = int(time.time())
    c.execute('INSERT INTO promo_activas VALUES (?,?,?,?,?,?)',
              (sid, fila[0], fila[1], fila[2], ahora, ahora + dias * 86400))
    c.execute("UPDATE promo_solicitudes SET estado='aprobada' WHERE id=?", (sid,))
    c.commit(); c.close()
    return jsonify(ok=True)


@mon.post('/api/promo/rechazar')
def rechazar():
    if not es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    b = request.get_json(force=True, silent=True) or {}
    c = db()
    c.execute("UPDATE promo_solicitudes SET estado='rechazada' WHERE id=?", (str(b.get('id') or ''),))
    c.commit(); c.close()
    return jsonify(ok=True)


@mon.get('/api/promo/activas')
def activas():
    """Publico: que items tienen espacio pagado vigente (para destacarlos)."""
    c = db()
    items = [f[0] for f in c.execute('SELECT DISTINCT item FROM promo_activas WHERE vence>?', (int(time.time()),))]
    c.close()
    return jsonify(ok=True, items=items)
