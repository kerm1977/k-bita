# endpoints de api v1 — check-in por QR y gestion de huespedes (orden 2026-12-19)
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_aux import _es_super_sesion

def _con():
    from motor_db import conexion_nucleo
    return conexion_nucleo()

def _es_dueno_o_super(con, propiedad):
    """solo el dueno de la estancia o un superusuario ven los datos de huespedes"""
    if _es_super_sesion():
        return True
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return False
    fila = con.execute('SELECT dueno FROM propiedades WHERE id=?', (str(propiedad),)).fetchone()
    return bool(fila and (fila[0] or '').strip().lower() == usu)

def _precio_reserva(con, propiedad, entrada, salida, personas):
    """precio estimado: la tarifa por noche multiplicada por las noches —
    con las temporadas aplicadas si existen"""
    from datetime import date, timedelta
    import json as _j
    fila = con.execute('SELECT precio_crc, precio_nino, temporada_baja, temporada_alta, rangos FROM propiedades WHERE id=?', (str(propiedad),)).fetchone()
    if not fila:
        return 0, 0
    normal = int(fila[0] or 0)
    try:
        baja = _j.loads(fila[2] or '{}')
    except Exception:
        baja = {}
    if not isinstance(baja, dict):
        baja = {}
    try:
        alta = _j.loads(fila[3] or '{}')
    except Exception:
        alta = {}
    if not isinstance(alta, dict):
        alta = {}
    try:
        d = date.fromisoformat(entrada)
        f = date.fromisoformat(salida)
    except Exception:
        return 0, 0
    noches = (f - d).days
    total = 0
    dd = d
    while dd < f:
        clave = dd.isoformat()
        precio = normal
        if alta.get('precio') and alta.get('desde', '') <= clave <= alta.get('hasta', '9999'):
            precio = int(alta['precio'])
        elif baja.get('precio') and baja.get('desde', '') <= clave <= baja.get('hasta', '9999'):
            precio = int(baja['precio'])
        total += precio
        dd += timedelta(days=1)
    return total, noches

def _datos_huesped(con, correo):
    """nombre y telefono del huesped desde la tabla de usuarios"""
    import json as _j
    try:
        import basedatos
        fila = basedatos.db_usuarios().execute('SELECT datos FROM usuarios WHERE usuario=?', (correo,)).fetchone()
        if fila:
            datos = _j.loads(fila[0] or '{}')
            return {'nombre': datos.get('nombre') or '', 'telefono': datos.get('telefono') or ''}
    except Exception:
        pass
    return {'nombre': '', 'telefono': ''}

def _asignacion_de(con, id_reserva):
    """la asignacion de habitacion guardada — json o vacio"""
    import json as _j2
    try:
        fila = con.execute('SELECT asignacion FROM reservaciones WHERE id=?', (id_reserva,)).fetchone()
        if fila and fila[0]:
            return _j2.loads(fila[0])
    except Exception:
        pass
    return None

@api_v1.route('/reservas/mias')
def reservas_mias():
    """las reservas del huesped logueado — nombre de la estancia, fechas, precio y
    referencia para el comprobante que presenta en el hotel (orden 2026-12-21)"""
    usu = (session.get('usuario') or '').strip().lower()
    if not usu:
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    try:
        filas = con.execute(
            "SELECT id, propiedad, entrada, salida, personas, referencia, momento FROM reservaciones WHERE lower(huesped)=? AND (estado IS NULL OR estado != 'cancelada') ORDER BY entrada DESC",
            (usu,)
        ).fetchall()
    except Exception:
        filas = []
    # nombre y telefono del huesped salen de su ficha de usuario — el comprobante los lleva (orden literal 2026-12-25)
    import basedatos as _bd, json as _js
    nombre_h, tel_h = '', ''
    try:
        cu = _bd.db_usuarios()
        fu = cu.execute('SELECT datos FROM usuarios WHERE usuario=?', (usu,)).fetchone()
        cu.close()
        if fu:
            dd = _js.loads(fu[0] or '{}')
            nombre_h = dd.get('nombre') or ''
            tel_h = dd.get('telefono') or ''
    except Exception:
        pass
    salida = []
    for f in filas:
        prop = con.execute('SELECT nombre FROM propiedades WHERE id=?', (f[1],)).fetchone()
        total, noches = _precio_reserva(con, f[1], f[2], f[3], f[4])
        salida.append({
            'id': f[0], 'propiedad': f[1], 'estancia': (prop[0] if prop else '') or '',
            'entrada': f[2], 'salida': f[3], 'personas': f[4],
            'referencia': f[5] or '', 'precio': total, 'noches': noches, 'momento': (f[6] if len(f) > 6 else 0) or 0,
            'huesped_nombre': nombre_h, 'huesped_correo': usu, 'huesped_telefono': tel_h
        })
    return jsonify({'ok': True, 'reservas': salida})

@api_v1.route('/reserva/ref/<referencia>')
def reserva_por_referencia(referencia):
    """check-in por QR — el anfitrion escanea el boleto y ve la reserva completa:
    nombre del huesped, fechas, precio cancelado y habitaciones con capacidades (orden 2026-12-19)"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    try:
        fila = con.execute(
            'SELECT id, propiedad, entrada, salida, huesped, personas, estado, momento FROM reservaciones WHERE referencia=?',
            (referencia.strip().upper(),)
        ).fetchone()
    except Exception:
        fila = None
    if not fila:
        return jsonify({'ok': False, 'error': 'esa referencia no existe en ninguna reserva'}), 404
    if not _es_dueno_o_super(con, fila[1]):
        return jsonify({'ok': False, 'error': 'solo el anfitrión de esta estancia puede ver la reserva'}), 403
    import json as _j
    prop = con.execute('SELECT nombre, habitaciones, capacidad, amenidades, telefono, horario FROM propiedades WHERE id=?', (fila[1],)).fetchone()
    total, noches = _precio_reserva(con, fila[1], fila[2], fila[3], fila[5])
    datos_h = _datos_huesped(con, fila[4])
    habs = {}
    capacidad = 0
    nombre_est = ''
    amenidades_est = []
    telefono_est = ''
    checkout_hora = ''
    if prop:
        nombre_est = prop[0] or ''
        capacidad = int(prop[2] or 0)
        telefono_est = prop[4] or ''
        try:
            hor = _j.loads(prop[5] or '{}')
            if isinstance(hor, dict):
                checkout_hora = hor.get('checkout') or ''
        except Exception:
            checkout_hora = ''
        try:
            habs = _j.loads(prop[1] or '{}')
        except Exception:
            habs = {}
        try:
            amenidades_est = _j.loads(prop[3] or '[]')
        except Exception:
            amenidades_est = []
        if not isinstance(amenidades_est, list):
            amenidades_est = []
    # capacidades por tipo de habitacion — la cama single es 1, doble 2 y asi (orden 2026-12-19)
    camas_por_tipo = {'single': 1, 'doble': 2, 'triple': 3, 'cuadruple': 4, 'quintuple': 5, 'sextuple': 6}
    habitaciones = []
    for tipo, cantidad in habs.items():
        try:
            cant = int(cantidad or 0)
        except Exception:
            cant = 0
        if cant > 0:
            habitaciones.append({
                'tipo': tipo,
                'cantidad': cant,
                'capacidad_cada_una': camas_por_tipo.get(tipo, 1),
                'capacidad_total': camas_por_tipo.get(tipo, 1) * cant,
            })
    notas = ''
    try:
        fila_n = con.execute('SELECT notas FROM reservaciones WHERE id=?', (fila[0],)).fetchone()
        notas = (fila_n[0] or '') if fila_n else ''
    except Exception:
        notas = ''
    asig_previa = _asignacion_de(con, fila[0])
    return jsonify({
        'ok': True,
        'reserva': {
            'id': fila[0],
            'id_estancia': fila[1],
            'referencia': referencia.strip().upper(),
            'estancia': nombre_est,
            'entrada': fila[2],
            'salida': fila[3],
            'noches': noches,
            'personas': fila[5],
            'estado': fila[6],
            'huesped': fila[4],
            'huesped_nombre': datos_h['nombre'],
            'huesped_telefono': datos_h['telefono'],
            'precio_total': total,
            'notas': notas,
        },
        'habitaciones': habitaciones,
        'capacidad_total': capacidad,
        'amenidades_estancia': amenidades_est,
        'telefono_estancia': telefono_est,
        'checkout_hora': checkout_hora or '12:00',
        'asignacion': asig_previa,
    })

@api_v1.route('/estancias/<id_estancia>/huespedes')
def lista_huespedes(id_estancia):
    """todos los huespedes de la estancia para administrar — fechas, precio de la
    reserva, referencia del boleto y notas de amenidades o servicios especiales (orden 2026-12-19)"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        return jsonify({'ok': False, 'error': 'solo el anfitrión puede ver sus huéspedes'}), 403
    # las columnas nuevas se crean aqui si faltan — sin ellas la lista perderia
    # la referencia del boleto y el recordatorio de cada reserva
    for col in ('referencia', 'notas', 'asignacion'):
        try:
            con.execute('SELECT ' + col + ' FROM reservaciones LIMIT 1')
        except Exception:
            try:
                con.execute('ALTER TABLE reservaciones ADD COLUMN ' + col + ' TEXT')
                con.commit()
            except Exception:
                pass
    # ninguna reserva se queda sin boleto — las viejas sin referencia reciben
    # la suya automaticamente y su QR ya se puede escanear (orden explicita 2026-12-19)
    import secrets as _secr2
    try:
        huerfanas = con.execute("SELECT id FROM reservaciones WHERE propiedad=? AND (referencia IS NULL OR referencia='')", (str(id_estancia),)).fetchall()
        for hf in huerfanas:
            con.execute('UPDATE reservaciones SET referencia=? WHERE id=?', ('CE-' + _secr2.token_hex(4).upper(), hf[0]))
        if huerfanas:
            con.commit()
    except Exception:
        pass
    filas = []
    try:
        filas = con.execute(
            'SELECT id, entrada, salida, huesped, personas, estado, momento, referencia, notas FROM reservaciones WHERE propiedad=? ORDER BY entrada DESC',
            (str(id_estancia),)
        ).fetchall()
    except Exception:
        filas = []
    salida = []
    for fila in filas:
        rid, entrada, salida_f, huesped, personas, estado, momento = fila[:7]
        referencia = fila[7] if len(fila) > 7 else ''
        notas = fila[8] if len(fila) > 8 else ''
        total, noches = _precio_reserva(con, id_estancia, entrada, salida_f, personas)
        datos_h = _datos_huesped(con, huesped)
        salida.append({
            'id': rid,
            'entrada': entrada,
            'salida': salida_f,
            'noches': noches,
            'huesped': huesped,
            'huesped_nombre': datos_h['nombre'],
            'huesped_telefono': datos_h['telefono'],
            'personas': personas,
            'estado': estado,
            'momento': momento,
            'referencia': referencia or '',
            'precio_total': total,
            'notas': notas or '',
            'asignacion': _asignacion_de(con, rid),
        })
    return jsonify({'ok': True, 'huespedes': salida})

@api_v1.route('/estancias/<id_estancia>/reservas/<int:id_reserva>/notas', methods=['POST'])
def guardar_notas_reserva(id_estancia, id_reserva):
    """notas del anfitrion por reserva — amenidades o servicios especiales a asignar
    al huesped para tomar en cuenta (orden 2026-12-19)"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        return jsonify({'ok': False, 'error': 'solo el anfitrión puede anotar en sus reservas'}), 403
    datos = request.get_json(force=True, silent=True) or {}
    notas = (datos.get('notas') or '').strip()[:600]
    try:
        con.execute('UPDATE reservaciones SET notas=? WHERE id=? AND propiedad=?', (notas, id_reserva, str(id_estancia)))
    except Exception:
        try:
            con.execute('ALTER TABLE reservaciones ADD COLUMN notas TEXT')
            con.execute('UPDATE reservaciones SET notas=? WHERE id=? AND propiedad=?', (notas, id_reserva, str(id_estancia)))
        except Exception:
                return jsonify({'ok': False, 'error': 'no se pudo guardar'}), 500
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancias/<id_estancia>/reservas/<int:id_reserva>/asignar', methods=['POST'])
def asignar_habitacion(id_estancia, id_reserva):
    """asignacion de habitacion en el check-in — codigo alfanumerico de hasta 5
    caracteres, nota, telefono propio con numero o extension, amenidades y
    accesibilidad seleccionadas (orden explicita 2026-12-19)"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        return jsonify({'ok': False, 'error': 'solo el anfitrión puede asignar habitaciones'}), 403
    import json as _j
    datos = request.get_json(force=True, silent=True) or {}
    codigo = ''.join(ch for ch in (datos.get('codigo') or '').strip().upper() if ch.isalnum())[:5]
    if not codigo:
        return jsonify({'ok': False, 'error': 'el código de habitación es obligatorio — hasta 5 letras o números'}), 400
    asignacion = {
        'codigo': codigo,
        'nota': (datos.get('nota') or '').strip()[:300],
        'tiene_telefono': bool(datos.get('tiene_telefono')),
        'telefono_extension': (datos.get('telefono_extension') or '').strip()[:20] if datos.get('tiene_telefono') else '',
        'amenidades': [str(a)[:60] for a in (datos.get('amenidades') or [])][:20],
        'accesibilidad': [str(a)[:60] for a in (datos.get('accesibilidad') or [])][:20],
        'recordame': bool(datos.get('recordame')),
        'recordatorio_horas': max(1, min(24, int(datos.get('recordatorio_horas') or 2))),
        'momento': int(time.time()),
    }
    try:
        con.execute('UPDATE reservaciones SET asignacion=? WHERE id=? AND propiedad=?', (_j.dumps(asignacion, ensure_ascii=False), id_reserva, str(id_estancia)))
    except Exception:
        try:
            con.execute('ALTER TABLE reservaciones ADD COLUMN asignacion TEXT')
            con.execute('UPDATE reservaciones SET asignacion=? WHERE id=? AND propiedad=?', (_j.dumps(asignacion, ensure_ascii=False), id_reserva, str(id_estancia)))
        except Exception:
                return jsonify({'ok': False, 'error': 'no se pudo guardar la asignación'}), 500
    con.commit()
    # datos del huesped para el envio por whatsapp
    fila_h = con.execute('SELECT huesped, entrada, salida FROM reservaciones WHERE id=?', (id_reserva,)).fetchone()
    nombre_h = ''
    telefono_h = ''
    if fila_h:
        dh = _datos_huesped(con, fila_h[0])
        nombre_h = dh['nombre']
        telefono_h = dh['telefono']
    prop = con.execute('SELECT nombre FROM propiedades WHERE id=?', (str(id_estancia),)).fetchone()
    return jsonify({
        'ok': True,
        'asignacion': asignacion,
        'huesped_nombre': nombre_h,
        'huesped_telefono': telefono_h,
        'huesped_correo': fila_h[0] if fila_h else '',
        'estancia': (prop[0] or '') if prop else '',
        'entrada': fila_h[1] if fila_h else '',
        'salida': fila_h[2] if fila_h else '',
    })

