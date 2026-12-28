# reserva_pagina.py — pagina completa de una reservacion: comprobante, huesped y forma de pago (orden literal 2026-12-25)
import json
import time

from flask import Blueprint, jsonify, request, session

respag = Blueprint('reserva_pagina', __name__)


def _con():
    from motor_db import conexion_nucleo
    return conexion_nucleo()


def _columna_pago(con):
    try:
        con.execute('SELECT pago FROM reservaciones LIMIT 1')
    except Exception:
        try:
            con.execute('ALTER TABLE reservaciones ADD COLUMN pago TEXT')
            con.commit()
        except Exception:
            pass


def _puede_ver(con, fila, usu):
    """la ve el huesped que reservo, el dueno de la estancia o un super"""
    if fila[4].lower() == usu:
        return True
    if (session.get('rol') or '') == 'super':
        return True
    try:
        prop = con.execute('SELECT dueno FROM propiedades WHERE id=?', (fila[1],)).fetchone()
        return bool(prop) and (prop[0] or '').lower() == usu
    except Exception:
        return False


def _paquete_reserva(con, fila):
    import basedatos
    rid, prop_id, entrada, salida, huesped, estado, personas, referencia = fila[:8]
    pago_raw = ''
    momento_res = 0
    if len(fila) > 9:
        pago_raw = fila[8] or ''
        momento_res = fila[9] or 0
    elif len(fila) > 8:
        momento_res = fila[8] or 0
    try:
        pago = json.loads(pago_raw) if pago_raw else {}
    except Exception:
        pago = {}
    prop = con.execute('SELECT nombre, telefono FROM propiedades WHERE id=?', (prop_id,)).fetchone()
    nombre_est = prop[0] if prop else ''
    datos_h = {'nombre': '', 'telefono': ''}
    try:
        fu = basedatos.db_usuarios().execute('SELECT datos FROM usuarios WHERE usuario=?', (huesped,)).fetchone()
        if fu:
            datos_h = json.loads(fu[0] or '{}')
    except Exception:
        pass
    from api_mod7 import _precio_reserva
    total, noches = _precio_reserva(con, prop_id, entrada, salida, personas)
    return {
        'id': rid, 'estancia': nombre_est or '', 'propiedad': prop_id,
        'entrada': entrada, 'salida': salida, 'noches': noches, 'personas': personas,
        'estado': estado or 'confirmada', 'referencia': referencia or '', 'precio': total,
        'momento': momento_res,
        'huesped_nombre': datos_h.get('nombre') or '', 'huesped_correo': huesped,
        'huesped_telefono': datos_h.get('telefono') or '', 'pago': pago,
    }


@respag.route('/api/v1/reserva-detalle/<int:id_res>')
def detalle_reserva(id_res):
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    con = _con()
    _columna_pago(con)
    try:
        fila = con.execute(
            'SELECT id, propiedad, entrada, salida, huesped, estado, personas, referencia, pago, momento FROM reservaciones WHERE id=?',
            (id_res,)).fetchone()
    except Exception:
        fila = con.execute(
            'SELECT id, propiedad, entrada, salida, huesped, estado, personas, referencia, momento FROM reservaciones WHERE id=?',
            (id_res,)).fetchone()
    if not fila:
        return jsonify(ok=False, error='esa reservación no existe'), 404
    if not _puede_ver(con, fila, usu):
        return jsonify(ok=False, error='esta reservación no es tuya'), 403
    return jsonify(ok=True, reserva=_paquete_reserva(con, fila))


@respag.route('/api/v1/reserva-detalle/<int:id_res>/pago', methods=['POST'])
def guardar_pago(id_res):
    """la persona registra como cancelo: sinpe con numero, transferencia con cuenta,
    o efectivo en dolares o colones (orden literal 2026-12-25)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    metodo = (b.get('metodo') or '').strip().lower()
    if metodo not in ('sinpe', 'transferencia', 'efectivo'):
        return jsonify(ok=False, error='método inválido'), 400
    detalle = (b.get('detalle') or '').strip()[:120]
    moneda = (b.get('moneda') or '').strip().lower()
    con = _con()
    _columna_pago(con)
    fila = con.execute('SELECT id, propiedad, entrada, salida, huesped, estado, personas, referencia FROM reservaciones WHERE id=?', (id_res,)).fetchone()
    if not fila:
        return jsonify(ok=False, error='esa reservación no existe'), 404
    if not _puede_ver(con, fila, usu):
        return jsonify(ok=False, error='esta reservación no es tuya'), 403
    pago = {'metodo': metodo, 'detalle': detalle, 'momento': int(time.time())}
    if metodo == 'efectivo':
        pago['moneda'] = moneda if moneda in ('colones', 'dolares') else 'colones'
    con.execute('UPDATE reservaciones SET pago=? WHERE id=?', (json.dumps(pago, ensure_ascii=False), id_res))
    con.commit()
    return jsonify(ok=True, pago=pago)


def _fila_reserva(con, id_res):
    try:
        return con.execute(
            'SELECT id, propiedad, entrada, salida, huesped, estado, personas, referencia, pago, momento FROM reservaciones WHERE id=?',
            (id_res,)).fetchone()
    except Exception:
        return con.execute(
            'SELECT id, propiedad, entrada, salida, huesped, estado, personas, referencia, momento FROM reservaciones WHERE id=?',
            (id_res,)).fetchone()


def _bitacora_reserva(con, id_res, fila, evento, actor):
    """toda cancelacion y eliminacion queda en el registro aunque la reserva desaparezca —
    los reportes del anfitrion se alimentan de aqui (orden literal 2026-12-25)"""
    con.execute("""CREATE TABLE IF NOT EXISTS reservas_eventos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        momento INTEGER NOT NULL,
        evento TEXT NOT NULL,
        reserva_id INTEGER,
        propiedad TEXT,
        entrada TEXT, salida TEXT,
        huesped TEXT, referencia TEXT,
        actor TEXT)""")
    con.execute(
        'INSERT INTO reservas_eventos (momento, evento, reserva_id, propiedad, entrada, salida, huesped, referencia, actor) VALUES (?,?,?,?,?,?,?,?,?)',
        (int(time.time()), evento, id_res, str(fila[1]), fila[2], fila[3], fila[4], fila[7] or '', actor))
    con.commit()


@respag.route('/api/v1/reserva-detalle/<int:id_res>/cancelar', methods=['POST'])
def cancelar_reserva(id_res):
    """cancelar NO borra: la reserva queda en el registro con estado cancelada,
    desaparece de la lista de reservaciones y el huesped la pierde — solo con la
    palabra CANCELAR en mayusculas despues de doble confirmacion (orden literal 2026-12-25)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    if (b.get('confirmacion') or '') != 'CANCELAR':
        return jsonify(ok=False, error='tenés que escribir CANCELAR en mayúsculas'), 400
    con = _con()
    fila = _fila_reserva(con, id_res)
    if not fila:
        return jsonify(ok=False, error='esa reservación no existe'), 404
    if not _puede_ver(con, fila, usu):
        return jsonify(ok=False, error='esta reservación no es tuya'), 403
    _bitacora_reserva(con, id_res, fila, 'cancelada', usu)
    con.execute("UPDATE reservaciones SET estado='cancelada' WHERE id=?", (id_res,))
    con.commit()
    return jsonify(ok=True, estado='cancelada')


@respag.route('/api/v1/reserva-detalle/<int:id_res>/eliminar', methods=['POST'])
def eliminar_reserva(id_res):
    """eliminar la borra de verdad — solo escribiendo la referencia exacta en mayusculas
    despues de doble confirmacion; la eliminacion queda en el registro de reportes (orden literal 2026-12-25)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True, silent=True) or {}
    con = _con()
    fila = _fila_reserva(con, id_res)
    if not fila:
        return jsonify(ok=False, error='esa reservación no existe'), 404
    if not _puede_ver(con, fila, usu):
        return jsonify(ok=False, error='esta reservación no es tuya'), 403
    if (b.get('referencia') or '') != (fila[7] or ''):
        return jsonify(ok=False, error='la referencia no coincide exactamente'), 400
    _bitacora_reserva(con, id_res, fila, 'eliminada', usu)
    con.execute('DELETE FROM reservaciones WHERE id=?', (id_res,))
    con.commit()
    return jsonify(ok=True, eliminada=True)


@respag.route('/api/v1/estancias/<id_estancia>/reportes')
def reportes_estancia(id_estancia):
    """reportes del anfitrion: cuanta gente vio la estancia, reservas concretadas,
    canceladas y eliminadas — solo el dueno o un super (orden literal 2026-12-25)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify(ok=False, error='iniciá sesión'), 401
    from api_mod7 import _es_dueno_o_super
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        return jsonify(ok=False, error='solo el anfitrión de esta estancia ve sus reportes'), 403
    vistas = 0
    try:
        from motor_db import conexion_consultas
        cc = conexion_consultas()
        vistas = cc.execute(
            "SELECT COUNT(*) FROM visitas_sitio WHERE pagina=?",
            ('/estancia/' + str(id_estancia),)).fetchone()[0]
    except Exception:
        pass
    concretadas, canceladas = [], []
    for f in con.execute(
            'SELECT id, entrada, salida, huesped, personas, estado, momento, referencia FROM reservaciones WHERE propiedad=? ORDER BY momento DESC',
            (str(id_estancia),)):
        item = {'id': f[0], 'entrada': f[1], 'salida': f[2], 'huesped': f[3],
                'personas': f[4], 'momento': f[6], 'referencia': f[7] or ''}
        if (f[5] or 'confirmada') == 'cancelada':
            canceladas.append(item)
        else:
            concretadas.append(item)
    eliminadas = []
    try:
        for ev in con.execute(
                "SELECT momento, huesped, entrada, salida, referencia, actor FROM reservas_eventos WHERE propiedad=? AND evento='eliminada' ORDER BY momento DESC",
                (str(id_estancia),)):
            eliminadas.append({'momento': ev[0], 'huesped': ev[1], 'entrada': ev[2],
                               'salida': ev[3], 'referencia': ev[4] or '', 'actor': ev[5] or ''})
    except Exception:
        pass
    return jsonify(ok=True, vistas=vistas, concretadas=concretadas,
                   canceladas=canceladas, eliminadas=eliminadas)
