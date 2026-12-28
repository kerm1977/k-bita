# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _migrar_personas, _personas_reserva, _tabla_eventos
from api_aux import _capacidad_estancia, _es_dueno_o_super, _puede_gestionar_reserva, _tabla_delegados

@api_v1.route('/estancias/<id_estancia>/reservas/<int:id_reserva>/mover', methods=['POST'])
def mover_reserva(id_estancia, id_reserva):
    """adelanta o atrasa fechas — rechaza si el nuevo rango choca con otra reserva"""
    if not _puede_gestionar_reserva(id_reserva):
        return jsonify({'ok': False, 'error': 'solo quien creó la reservación, el dueño de la estancia o la administración pueden cambiarla'}), 403
    from flask import request as req
    from motor_db import conexion_nucleo, inicializar
    from datetime import date, timedelta
    datos = req.get_json(force=True, silent=True) or {}
    entrada = datos.get('entrada', '')
    salida = datos.get('salida', '')
    try:
        d = date.fromisoformat(entrada)
        f = date.fromisoformat(salida)
        if f <= d:
            raise ValueError('invertido')
    except Exception:
        return jsonify({'ok': False, 'error': 'fechas inválidas'}), 400
    inicializar()
    con = conexion_nucleo()
    _migrar_personas(con)
    capacidad = _capacidad_estancia(id_estancia)
    fila_propia = con.execute('SELECT personas FROM reservaciones WHERE id=?', (id_reserva,)).fetchone()
    personas_propias = _personas_reserva(fila_propia[0] if fila_propia else None, capacidad)
    conteo_dias = {}
    for rid, e, s, pers in con.execute("SELECT id, entrada, salida, personas FROM reservaciones WHERE propiedad=? AND estado='confirmada' AND id<>?", (str(id_estancia), id_reserva)):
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
    dd = d
    choque = False
    while dd < f:
        if conteo_dias.get(dd.isoformat(), 0) + personas_propias > capacidad:
            choque = True
            break
        dd += timedelta(days=1)
    if choque:
        return jsonify({'ok': False, 'error': 'el nuevo rango no tiene cupo suficiente — choca con el cupo de otras reservaciones'}), 409
    con.execute('UPDATE reservaciones SET entrada=?, salida=? WHERE id=? AND propiedad=?', (entrada, salida, id_reserva, str(id_estancia)))
    con.commit()
    if tipo.startswith('compartir'):
        try:
            from api_nucleo import _aviso_dueno
            _aviso_dueno(id_estancia, 'compartir', 'Alguien compartió {nombre} — tu estancia está viajando de mano en mano')
        except Exception:
            pass
    return jsonify({'ok': True})

@api_v1.route('/estancias/<id_estancia>/anuncios', methods=['GET'])
def ver_anuncios(id_estancia):
    """anuncios programados del alojamiento — visibles para todos"""
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    for col in ('titulo', 'imagen'):
        try:
            con.execute('ALTER TABLE anuncios ADD COLUMN ' + col + " TEXT DEFAULT ''")
        except Exception:
            pass
    filas = [{'id': r[0], 'fecha': r[1], 'tipo': r[2], 'texto': r[3], 'momento': r[4], 'titulo': r[5], 'imagen': r[6]} for r in con.execute(
        'SELECT id, fecha, tipo, texto, momento, titulo, imagen FROM anuncios WHERE propiedad=? ORDER BY momento DESC', (str(id_estancia),))]
    return jsonify({'ok': True, 'anuncios': filas})

@api_v1.route('/estancias/<id_estancia>/anuncios', methods=['POST'])
def crear_anuncio(id_estancia):
    """solo el dueño programa anuncios — mantenimiento, tormenta, open house"""
    from flask import request as req, session
    from motor_db import conexion_nucleo, inicializar
    from acceso_db import buscar_propiedades
    usuario = session.get('usuario')
    if not usuario:
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    es_dueno = session.get('rol') == 'super'
    for p in buscar_propiedades(limite=500):
        if str(p.get('id')) == str(id_estancia) and p.get('dueno') == usuario:
            es_dueno = True
    if not es_dueno:
        return jsonify({'ok': False, 'error': 'solo el dueño de esta estancia puede anunciar'}), 403
    datos = req.get_json(force=True, silent=True) or {}
    fecha = datos.get('fecha', '')
    tipo = datos.get('tipo', 'noticia')
    texto = (datos.get('texto') or '').strip()[:500]
    titulo = (datos.get('titulo') or '').strip()[:120]
    imagen = (datos.get('imagen') or '')[:700000]
    if not fecha:
        return jsonify({'ok': False, 'error': 'la fecha es obligatoria'}), 400
    inicializar()
    con = conexion_nucleo()
    for col in ('titulo', 'imagen'):
        try:
            con.execute('ALTER TABLE anuncios ADD COLUMN ' + col + " TEXT DEFAULT ''")
        except Exception:
            pass
    con.execute('INSERT INTO anuncios (propiedad, fecha, tipo, texto, momento, titulo, imagen) VALUES (?,?,?,?,?,?,?)',
                (str(id_estancia), fecha, tipo, texto, int(time.time()), titulo, imagen))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancias/<id_estancia>/anuncios/<int:id_anuncio>', methods=['PUT'])
def editar_anuncio(id_estancia, id_anuncio):
    # editar un anuncio — solo el dueno o superusuario
    from flask import request as req
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueno o la administracion pueden editar anuncios'}), 403
    datos = req.get_json(force=True, silent=True) or {}
    fecha = datos.get('fecha', '')
    tipo = datos.get('tipo', 'noticia')
    texto = (datos.get('texto') or '').strip()[:500]
    if not fecha:
        return jsonify({'ok': False, 'error': 'la fecha es obligatoria'}), 400
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    titulo = (datos.get('titulo') or '').strip()[:120]
    imagen = (datos.get('imagen') or '')[:700000]
    for col in ('titulo', 'imagen'):
        try:
            con.execute('ALTER TABLE anuncios ADD COLUMN ' + col + " TEXT DEFAULT ''")
        except Exception:
            pass
    con.execute('UPDATE anuncios SET fecha=?, tipo=?, texto=?, titulo=?, imagen=? WHERE id=? AND propiedad=?',
                (fecha, tipo, texto, titulo, imagen, id_anuncio, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancias/<id_estancia>/anuncios/<int:id_anuncio>', methods=['DELETE'])
def eliminar_anuncio(id_estancia, id_anuncio):
    # eliminar un anuncio — solo el dueno o superusuario
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueno o la administracion pueden eliminar anuncios'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute('DELETE FROM anuncios WHERE id=? AND propiedad=?', (id_anuncio, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/notificaciones')
def mis_notificaciones():
    """centro de notificaciones del anfitrion — nuevas primero"""
    from flask import session
    from motor_db import conexion_nucleo, inicializar
    usuario = session.get('usuario')
    if not usuario:
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    inicializar()
    con = conexion_nucleo()
    filas = [{'id': r[0], 'tipo': r[1], 'texto': r[2], 'leido': r[3], 'momento': r[4]} for r in con.execute(
        'SELECT id, tipo, texto, leido, momento FROM notificaciones WHERE usuario=? ORDER BY momento DESC LIMIT 50', (usuario,))]
    sin_leer = con.execute('SELECT COUNT(*) FROM notificaciones WHERE usuario=? AND leido=0', (usuario,)).fetchone()[0]
    return jsonify({'ok': True, 'notificaciones': filas, 'sin_leer': sin_leer})

@api_v1.route('/notificaciones/leer', methods=['POST'])
def leer_notificaciones():
    from flask import session
    from motor_db import conexion_nucleo, inicializar
    usuario = session.get('usuario')
    if not usuario:
        return jsonify({'ok': False}), 401
    inicializar()
    con = conexion_nucleo()
    con.execute('UPDATE notificaciones SET leido=1 WHERE usuario=?', (usuario,))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/reservas/<int:id_reserva>/cancelar', methods=['POST'])
def cancelar_reserva(id_reserva):
    """Cancelacion de reservas: gratis hasta 48h antes de la entrada.
    Dentro de las ultimas 48h se cobra el 50% del deposito y se devuelve el otro 50%."""
    if not session.get('usuario'):
        return jsonify(ok=False, error='requiere_sesion'), 401
    if not _puede_gestionar_reserva(id_reserva):
        return jsonify(ok=False, error='solo quien creó la reservación, el dueño de la estancia o la administración pueden cancelarla'), 403
    from motor_db import conexion_nucleo
    from datetime import datetime
    con = conexion_nucleo()
    fila = con.execute('SELECT id, propiedad, entrada, salida, estado FROM reservaciones WHERE id=?', (id_reserva,)).fetchone()
    if not fila:
        return jsonify(ok=False, error='reserva no encontrada'), 404
    if fila[4] == 'cancelada':
        return jsonify(ok=False, error='esa reserva ya estaba cancelada'), 400
    # horas que faltan para la entrada
    try:
        entrada = datetime.strptime(fila[2], '%Y-%m-%d')
    except Exception:
        return jsonify(ok=False, error='fecha de entrada invalida'), 500
    horas = (entrada - datetime.now()).total_seconds() / 3600
    gratis = horas >= 48
    con.execute("UPDATE reservaciones SET estado='cancelada' WHERE id=?", (id_reserva,))
    con.commit()
    # correo automatico de la cancelacion (orden 2026-12-21)
    try:
        from correo import aviso_cancelacion
        prop_c = con.execute('SELECT nombre, propietario FROM propiedades WHERE id=?', (fila[1],)).fetchone()
        aviso_cancelacion(session.get('usuario') or '', (prop_c[0] if prop_c else '') or 'la estancia',
                          fila[2], fila[3], gratis, (prop_c[1] if prop_c else '') or '')
    except Exception:
        pass
    return jsonify(
        ok=True,
        cancelada=True,
        gratis=gratis,
        multa_porcentaje=0 if gratis else 50,
        devolucion_porcentaje=100 if gratis else 50,
        horas_antes=round(horas, 1),
        mensaje='Cancelada sin ninguna multa — faltaban más de 48 horas' if gratis
        else 'Cancelada — al ser dentro de las últimas 48 horas se cobra el 50% del depósito y se devuelve el otro 50%',
    )

@api_v1.route('/estancia/<int:id_estancia>/delegados', methods=['GET'])
def listar_delegados(id_estancia):
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueño administra las delegaciones'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _tabla_delegados(con)
    filas = [{'id': r[0], 'correo': r[1], 'nombre': r[2], 'telefono': r[3]} for r in con.execute(
        'SELECT id, correo, nombre, telefono FROM delegados WHERE propiedad=? ORDER BY momento', (str(id_estancia),))]
    return jsonify({'ok': True, 'delegados': filas})

@api_v1.route('/estancia/<int:id_estancia>/delegados', methods=['POST'])
def agregar_delegado(id_estancia):
    # solo el dueño real delega — un delegado no puede delegar a otros (orden 2026-12-14)
    from flask import session, request as req
    from acceso_db import buscar_propiedades
    usuario = session.get('usuario')
    es_super = session.get('rol') == 'super' or usuario in SUPERUSUARIOS
    es_dueno = False
    for p in buscar_propiedades(limite=500):
        if str(p.get('id')) == str(id_estancia) and p.get('dueno') == usuario:
            es_dueno = True
            break
    if not es_dueno and not es_super:
        return jsonify({'ok': False, 'error': 'solo el dueño de la estancia delega administradores'}), 403
    b = req.get_json(force=True, silent=True) or {}
    correo = (b.get('correo') or '').strip().lower()
    nombre = (b.get('nombre') or '').strip()
    telefono = (b.get('telefono') or '').strip()
    if not correo or '@' not in correo:
        return jsonify({'ok': False, 'error': 'el correo del administrador es obligatorio'}), 400
    if not nombre:
        return jsonify({'ok': False, 'error': 'el nombre del administrador es obligatorio'}), 400
    if correo == (usuario or '').lower():
        return jsonify({'ok': False, 'error': 'vos ya sos el dueño — no hace falta delegarte'}), 400
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _tabla_delegados(con)
    total = con.execute('SELECT COUNT(*) FROM delegados WHERE propiedad=?', (str(id_estancia),)).fetchone()[0]
    if total >= 4:
        return jsonify({'ok': False, 'error': 'máximo 4 administradores delegados por estancia'}), 400
    if con.execute('SELECT id FROM delegados WHERE propiedad=? AND correo=?', (str(id_estancia), correo)).fetchone():
        return jsonify({'ok': False, 'error': 'ese correo ya es administrador de esta estancia'}), 400
    con.execute('INSERT INTO delegados (propiedad, correo, nombre, telefono, momento) VALUES (?,?,?,?,?)',
                (str(id_estancia), correo, nombre, telefono, int(time.time())))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancia/<int:id_estancia>/delegados/<int:id_delegado>', methods=['DELETE'])
def quitar_delegado(id_estancia, id_delegado):
    from flask import session
    from acceso_db import buscar_propiedades
    usuario = session.get('usuario')
    es_super = session.get('rol') == 'super' or usuario in SUPERUSUARIOS
    es_dueno = False
    for p in buscar_propiedades(limite=500):
        if str(p.get('id')) == str(id_estancia) and p.get('dueno') == usuario:
            es_dueno = True
            break
    if not es_dueno and not es_super:
        return jsonify({'ok': False, 'error': 'solo el dueño quita administradores'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _tabla_delegados(con)
    con.execute('DELETE FROM delegados WHERE id=? AND propiedad=?', (id_delegado, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancia/<int:id_estancia>/evento', methods=['POST'])
def registrar_evento_estancia(id_estancia):
    """cada consulta, llamada, compartido o toque en el mapa queda contado — anonimo y ligero"""
    from flask import request as req
    datos = req.get_json(force=True, silent=True) or {}
    tipo = (datos.get('tipo') or '').strip()
    if tipo not in ('vista', 'llamada', 'compartir', 'compartir_whatsapp', 'compartir_correo', 'compartir_enlace', 'mapa'):
        return jsonify({'ok': False}), 400
    _tabla_eventos()
    from motor_db import conexion_consultas
    con = conexion_consultas()
    # ip anonimizada — solo el prefijo, para contar personas distintas sin guardar quienes son
    import hashlib as _hl
    ip_cruda = (req.headers.get('X-Forwarded-For') or req.remote_addr or '').split(',')[0].strip()
    ip_huella = _hl.sha256(ip_cruda.encode()).hexdigest()[:12] if ip_cruda else ''
    try:
        con.execute('ALTER TABLE estancia_eventos ADD COLUMN ip TEXT DEFAULT ""')
    except Exception:
        pass
    try:
        con.execute('INSERT INTO estancia_eventos (estancia, tipo, momento, ip) VALUES (?,?,?,?)',
                    (str(id_estancia), tipo, int(time.time()), ip_huella))
    except Exception:
        con.execute('INSERT INTO estancia_eventos (estancia, tipo, momento) VALUES (?,?,?)',
                    (str(id_estancia), tipo, int(time.time())))
    con.commit()
    return jsonify({'ok': True})
