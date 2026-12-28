# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _aviso_dueno, _migrar_personas, _personas_reserva
from api_aux import _capacidad_estancia, _datos, _puede_gestionar_reserva



@api_v1.route('/ubicacion/resolver')
def resolver_enlace_mapa():
    """resuelve enlaces cortos de google maps y waze — los enlaces que la gente
    comparte desde el telefono (maps.app.goo.gl, goo.gl) no traen las coordenadas
    visibles: hay que seguir el redirect y leer el url final"""
    from flask import request as req
    import re as regex
    enlace = (req.args.get('enlace') or '').strip()
    if not enlace:
        return jsonify({'ok': False, 'error': 'falta el enlace'}), 400
    def extraer(texto):
        m = regex.search(r'@(-?\d+\.\d+),(-?\d+\.\d+)', texto)
        if m:
            return {'lat': float(m.group(1)), 'lng': float(m.group(2))}
        m = regex.search(r'!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)', texto)
        if m:
            return {'lat': float(m.group(1)), 'lng': float(m.group(2))}
        m = regex.search(r'/maps/(?:search|place)/(?:[^/]+/)?(-?\d+\.\d+),\+?(-?\d+\.\d+)', texto)
        if m:
            return {'lat': float(m.group(1)), 'lng': float(m.group(2))}
        m = regex.search(r'[?&]q=(-?\d+\.\d+),(-?\d+\.\d+)', texto)
        if m:
            return {'lat': float(m.group(1)), 'lng': float(m.group(2))}
        m = regex.search(r'll=(-?\d+\.\d+)(?:%2C|,)(-?\d+\.\d+)', texto)
        if m:
            return {'lat': float(m.group(1)), 'lng': float(m.group(2))}
        return None
    # primero el intento directo — los enlaces largos ya traen las coordenadas
    directo = extraer(enlace)
    if directo:
        return jsonify({'ok': True, 'lat': directo['lat'], 'lng': directo['lng'], 'resuelto': 'directo'})
    # los cortos hay que resolverlos siguiendo el redirect
    try:
        import urllib.request
        peticion = urllib.request.Request(enlace, headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'})
        respuesta = urllib.request.urlopen(peticion, timeout=10)
        final = respuesta.geturl()
        coords = extraer(final)
        if coords:
            return jsonify({'ok': True, 'lat': coords['lat'], 'lng': coords['lng'], 'resuelto': 'redirect'})
        # ultima instancia — las coordenadas a veces vienen en el html de la pagina
        try:
            html = respuesta.read().decode('utf-8', 'replace')[:200000]
            coords = extraer(html)
            if coords:
                return jsonify({'ok': True, 'lat': coords['lat'], 'lng': coords['lng'], 'resuelto': 'html'})
        except Exception:
            pass
        return jsonify({'ok': False, 'error': 'el enlace se abrió pero no trae coordenadas reconocibles — probá con el enlace completo desde la computadora, o con ubicación actual'}), 404
    except Exception as e:
        return jsonify({'ok': False, 'error': 'no se pudo abrir el enlace — revisá que esté completo y sea de Google Maps o Waze'}), 400




@api_v1.route('/estancias/<id_estancia>/disponibilidad')
def disponibilidad(id_estancia):
    """dias ocupados del mes — el calendario los pinta bloqueados"""
    from flask import request as req
    from motor_db import conexion_nucleo, inicializar
    mes = req.args.get('mes', '')  # formato YYYY-MM
    inicializar()
    con = conexion_nucleo()
    _migrar_personas(con)
    capacidad = _capacidad_estancia(id_estancia)
    filas = list(con.execute(
        "SELECT entrada, salida, personas FROM reservaciones WHERE propiedad=? AND estado='confirmada'",
        (str(id_estancia),)))
    reservas_lista = [{'id': r[0], 'entrada': r[1], 'salida': r[2], 'personas': r[3], 'gestionable': _puede_gestionar_reserva(r[0])} for r in con.execute(
        "SELECT id, entrada, salida, personas FROM reservaciones WHERE propiedad=? AND estado='confirmada' ORDER BY entrada",
        (str(id_estancia),))]
    ocupados = set()
    llenos = set()
    conteo_dias = {}
    from datetime import date, timedelta
    for entrada, salida, pers in filas:
        n_pers = _personas_reserva(pers, capacidad)
        try:
            d = date.fromisoformat(entrada)
            f = date.fromisoformat(salida)
            while d < f:
                clave = d.isoformat()
                conteo_dias[clave] = conteo_dias.get(clave, 0) + n_pers
                if not mes or clave.startswith(mes):
                    ocupados.add(clave)
                d += timedelta(days=1)
        except Exception:
            pass
    restantes = {}
    for clave, total in conteo_dias.items():
        if not mes or clave.startswith(mes):
            restantes[clave] = max(capacidad - total, 0)
        if total >= capacidad and (not mes or clave.startswith(mes)):
            llenos.add(clave)
    # precios por dia — promo exacta > rango semanal > temporada alta > temporada baja > normal
    precios_dias = {}
    leer_docs2 = _datos()
    prop = None
    for p in leer_docs2('propiedades'):
        if str(p.get('id')) == str(id_estancia):
            prop = p
            break
    descuento_info = None
    if prop:
        import json as _j
        def obj(x):
            if isinstance(x, str):
                try:
                    x = _j.loads(x)
                except Exception:
                    return {}
            # solo diccionarios — un json de lista viejo jamas rompe el calendario
            return x if isinstance(x, dict) else {}
        promos = obj(prop.get('promos'))
        alta = obj(prop.get('temporada_alta'))
        baja = obj(prop.get('temporada_baja'))
        rangos = prop.get('rangos') or []
        descuento_raw = prop.get('descuento') or {}
        if isinstance(descuento_raw, str):
            try:
                descuento_raw = _j.loads(descuento_raw)
            except Exception:
                descuento_raw = {}
        if isinstance(rangos, str):
            try:
                rangos = _j.loads(rangos)
            except Exception:
                rangos = []
        normal = int(prop.get('precio_crc') or 0)
        from datetime import date, timedelta
        base = date.today().replace(day=1)
        for salto in range(14):
            mes = base.month + salto
            anno = base.year + (mes - 1) // 12
            mes = (mes - 1) % 12 + 1
            d2 = date(anno, mes, 1)
            while d2.month == mes:
                clave = d2.isoformat()
                precio = None
                tipo = ''
                if clave in promos:
                    precio = int(promos[clave])
                    tipo = 'promo'
                else:
                    for r in (rangos if isinstance(rangos, list) else []):
                        try:
                            if r.get('desde', '') <= clave <= r.get('hasta', '9999') and d2.weekday() in (r.get('dias') or []):
                                precio = int(r.get('precio') or 0)
                                tipo = 'rango'
                                break
                        except Exception:
                            pass
                    if not precio:
                        if alta.get('precio') and alta.get('desde', '') <= clave <= alta.get('hasta', '9999'):
                            precio = int(alta['precio'])
                            tipo = 'alta'
                        elif baja.get('precio') and baja.get('desde', '') <= clave <= baja.get('hasta', '9999'):
                            precio = int(baja['precio'])
                            tipo = 'temporada'
                        elif baja.get('precio') and mes in (baja.get('meses') or []):
                            precio = int(baja['precio'])
                            tipo = 'temporada'
                if precio and normal and precio != normal:
                    precios_dias[clave] = {'precio': precio, 'tipo': tipo}
                d2 += timedelta(days=1)
        return jsonify({'ok': True, 'ocupados': sorted(ocupados), 'llenos': sorted(llenos), 'capacidad': capacidad, 'conteo': conteo_dias, 'restantes': restantes, 'reservas': reservas_lista, 'precios': precios_dias, 'descuento': descuento_raw if isinstance(descuento_raw, dict) else {}})




@api_v1.route('/estancias/<id_estancia>/reservar', methods=['POST'])
def reservar(id_estancia):
    """reserva un rango de fechas — rechaza si alguna noche ya esta ocupada"""
    from flask import request as req, session
    from motor_db import conexion_nucleo, inicializar
    from datetime import date, timedelta
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'tenés que registrarte o ingresar para reservar', 'requiere_sesion': True}), 401
    datos = req.get_json(force=True, silent=True) or {}
    entrada = datos.get('entrada', '')
    salida = datos.get('salida', '')
    try:
        personas = int(datos.get('personas') or 0)
    except Exception:
        personas = 0
    if personas < 1:
        return jsonify({'ok': False, 'error': 'indicanos para cuántas personas es la estadía'}), 400
    try:
        d = date.fromisoformat(entrada)
        f = date.fromisoformat(salida)
        if f <= d:
            raise ValueError('rango invertido')
    except Exception:
        return jsonify({'ok': False, 'error': 'fechas inválidas — la salida tiene que ser después de la entrada'}), 400
    inicializar()
    con = conexion_nucleo()
    _migrar_personas(con)
    capacidad = _capacidad_estancia(id_estancia)
    # conteo de personas por dia — varias reservas pueden compartir fechas mientras el cupo aguante
    conteo_dias = {}
    for e, s, pers in con.execute("SELECT entrada, salida, personas FROM reservaciones WHERE propiedad=? AND estado='confirmada'", (str(id_estancia),)):
        n_pers = _personas_reserva(pers, capacidad)
        try:
            dd = date.fromisoformat(e)
            ff = date.fromisoformat(s)
            while dd < ff:
                clave = dd.isoformat()
                conteo_dias[clave] = conteo_dias.get(clave, 0) + n_pers
                dd += timedelta(days=1)
        except Exception:
            pass
    # el cupo jamas se sobrepasa — si un solo dia no alcanza, la reserva no entra
    sin_cupo = []
    dd = d
    while dd < f:
        clave = dd.isoformat()
        usados = conteo_dias.get(clave, 0)
        if usados + personas > capacidad:
            sin_cupo.append({'dia': clave, 'libres': max(capacidad - usados, 0)})
        dd += timedelta(days=1)
    if sin_cupo:
        return jsonify({'ok': False, 'error': 'no hay cupo suficiente para ' + str(personas) + ' personas en esas fechas', 'sin_cupo': sin_cupo, 'capacidad': capacidad}), 409
    # la referencia del boleto nace en el servidor — el escaner del anfitrion la consulta (orden 2026-12-19)
    import secrets as _secr
    referencia = 'CE-' + _secr.token_hex(4).upper()
    try:
        con.execute('INSERT INTO reservaciones (propiedad, entrada, salida, huesped, momento, personas, referencia) VALUES (?,?,?,?,?,?,?)',
                    (str(id_estancia), entrada, salida, session.get('usuario') or 'invitado', int(time.time()), personas, referencia))
    except Exception:
        con.execute('ALTER TABLE reservaciones ADD COLUMN referencia TEXT')
        con.execute('INSERT INTO reservaciones (propiedad, entrada, salida, huesped, momento, personas, referencia) VALUES (?,?,?,?,?,?,?)',
                    (str(id_estancia), entrada, salida, session.get('usuario') or 'invitado', int(time.time()), personas, referencia))
    con.commit()
    # correo automatico al huesped y al anfitrion (orden 2026-12-21)
    try:
        from correo import aviso_reserva_nueva
        prop_c = con.execute('SELECT nombre, propietario FROM propiedades WHERE id=?', (str(id_estancia),)).fetchone()
        nombre_est = (prop_c[0] if prop_c else '') or 'tu estancia'
        correo_anf = ''
        if prop_c and prop_c[1] and prop_c[1] != (session.get('usuario') or ''):
            correo_anf = prop_c[1]
        total_c = 0
        try:
            from api_mod7 import _precio_reserva
            total_c, _nc = _precio_reserva(con, str(id_estancia), entrada, salida, personas)
        except Exception:
            total_c = 0
        aviso_reserva_nueva(session.get('usuario') or '', nombre_est, entrada, salida, personas, referencia, total_c, correo_anf)
    except Exception:
        pass
    noches = (f - d).days
    # espacios que quedan despues de esta reserva — el minimo de los dias del rango
    espacios = capacidad
    dias_llenos = []
    dd = d
    while dd < f:
        clave = dd.isoformat()
        restantes = capacidad - conteo_dias.get(clave, 0) - personas
        if restantes < espacios:
            espacios = restantes
        if restantes <= 0:
            dias_llenos.append(clave)
        dd += timedelta(days=1)
    _aviso_dueno(id_estancia, 'reserva', 'Nueva reservación en {nombre}: del ' + entrada + ' al ' + salida + ' — ' + str(personas) + ' persona' + ('s' if personas > 1 else '') + ', ' + str(noches) + ' noche' + ('s' if noches > 1 else ''))
    if dias_llenos:
        _aviso_dueno(id_estancia, 'cupo_lleno', 'Tu comercio {nombre} tiene el cupo lleno para ' + ('los días ' if len(dias_llenos) > 1 else 'el día ') + ', '.join(dias_llenos) + ' — ya no entran más reservas en esas fechas')
    # los datos de pago se desbloquean aqui — solo quien acaba de reservar los recibe.
    # antes de reservar jamas viajan al navegador si el anfitrion los marco ocultos
    pagos_info = {}
    try:
        fila = con.execute('SELECT nombre, telefono, sinpe_numero, cuenta_crc, cuenta_usd, cuentas, pagos, precio_crc FROM propiedades WHERE id=?', (str(id_estancia),)).fetchone()
        if fila:
            import json as _json
            cuentas_lista = []
            try:
                cuentas_lista = _json.loads(fila['cuentas'] or '[]')
            except Exception:
                cuentas_lista = []
            pagos_info = {
                'nombre': fila['nombre'],
                'telefono': fila['telefono'] or '',
                'sinpe': fila['sinpe_numero'] or '',
                'cuenta_crc': fila['cuenta_crc'] or '',
                'cuenta_usd': fila['cuenta_usd'] or '',
                'cuentas': cuentas_lista,
                'metodos': _json.loads(fila['pagos'] or '[]'),
                'precio_noche': fila['precio_crc'] or 0,
            }
    except Exception:
        pagos_info = {}
    return jsonify({'ok': True, 'noches': noches, 'espacios': espacios, 'capacidad': capacidad, 'pagos': pagos_info, 'referencia': referencia})



@api_v1.route('/estancias/<id_estancia>/reservas/<int:id_reserva>/eliminar', methods=['POST'])
def eliminar_reserva(id_estancia, id_reserva):
    """cancela la reservacion completa — todos sus dias quedan libres"""
    if not _puede_gestionar_reserva(id_reserva):
        return jsonify({'ok': False, 'error': 'solo quien creó la reservación, el dueño de la estancia o la administración pueden eliminarla'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute("UPDATE reservaciones SET estado='cancelada' WHERE id=? AND propiedad=?", (id_reserva, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True})
