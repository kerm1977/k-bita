# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _aviso_dueno, _slug_de_estancia, _slug_desde_nombre, normalizar_propiedad
from api_aux import _capacidad_estancia, _conexion_bitacora, _correo_supers, _datos, _es_dueno_o_super, _migrar_slug, _tabla_reportes, resumen_calificaciones



@api_v1.route('/estancia/<int:id_estancia>/gpx')
def gpx_estancia(id_estancia):
    """archivo gpx descargable con el punto exacto de la estancia — lo abren las apps de mapas del celular"""
    import acceso_db
    props = acceso_db.buscar_propiedades(limite=1000)
    est = next((p for p in props if int(p.get('id') or 0) == id_estancia), None)
    if not est or not est.get('lat') or not est.get('lng'):
        return jsonify({'ok': False, 'mensaje': 'estancia sin coordenadas'}), 404
    nombre = (est.get('nombre') or 'estancia').replace('&', '&amp;').replace('<', '&lt;')
    gpx = ('<?xml version="1.0" encoding="UTF-8"?>\n'
           '<gpx version="1.1" creator="Kábita CR" xmlns="http://www.topografix.com/GPX/1/1">\n'
           '  <wpt lat="' + str(est['lat']) + '" lon="' + str(est['lng']) + '">\n'
           '    <name>' + nombre + '</name>\n'
           '    <desc>' + (est.get('direccion') or '').replace('&', '&amp;').replace('<', '&lt;') + '</desc>\n'
           '  </wpt>\n'
           '</gpx>')
    from flask import Response
    return Response(gpx, mimetype='application/gpx+xml', headers={
        'Content-Disposition': 'attachment; filename="estancia-' + str(id_estancia) + '.gpx"'
    })



@api_v1.route('/bitacora', methods=['POST'])
def bitacora_recibir():
    """recibe errores del navegador — soporte tecnico los consulta despues"""
    datos = request.get_json(force=True, silent=True) or {}
    try:
        con = _conexion_bitacora()
        con.execute('INSERT INTO bitacora (hora, nivel, origen, mensaje, momento) VALUES (?,?,?,?,?)',
                    (str(datos.get('hora', ''))[:12], str(datos.get('nivel', 'error'))[:12],
                     str(datos.get('origen', ''))[:30], str(datos.get('mensaje', ''))[:500], int(time.time())))
        con.commit()
    except Exception:
        pass
    return jsonify({'ok': True})



@api_v1.route('/bitacora')
def bitacora_leer():
    """los errores recientes — solo superusuarios"""
    correo = session.get('correo', '')
    if correo not in SUPERUSUARIOS:
        return jsonify({'ok': False, 'mensaje': 'solo superusuarios'}), 403
    try:
        con = _conexion_bitacora()
        filas = con.execute('SELECT hora, nivel, origen, mensaje, momento FROM bitacora ORDER BY id DESC LIMIT 200').fetchall()
        return jsonify({'ok': True, 'registros': [
            {'hora': f[0], 'nivel': f[1], 'origen': f[2], 'mensaje': f[3], 'momento': f[4]} for f in filas
        ]})
    except Exception as e:
        return jsonify({'ok': False, 'mensaje': str(e)})



@api_v1.route('/estancia/<int:id_estancia>/reportar', methods=['POST'])
def reportar_estancia(id_estancia):
    """reporte de un comercio — al tercero se bloquea temporal, al quinto se elimina"""
    datos = request.get_json(force=True, silent=True) or {}
    etiqueta = str(datos.get('etiqueta', 'otro'))[:60]
    detalle = str(datos.get('detalle', ''))[:1200].strip()
    if not detalle:
        return jsonify({'ok': False, 'mensaje': 'contanos el motivo del reporte'}), 400

    import acceso_db
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    props = acceso_db.buscar_propiedades(limite=1000)
    est = next((p for p in props if int(p.get('id') or 0) == id_estancia), None)
    if not est:
        return jsonify({'ok': False, 'mensaje': 'estancia no encontrada'}), 404

    reportante = session.get('correo', 'anonimo')
    con = conexion_nucleo()
    _tabla_reportes(con)
    con.execute('INSERT INTO reportes (propiedad, reportante, etiqueta, detalle, momento) VALUES (?,?,?,?,?)',
                (id_estancia, reportante, etiqueta, detalle, int(time.time())))
    con.commit()

    total = con.execute('SELECT COUNT(*) FROM reportes WHERE propiedad=?', (id_estancia,)).fetchone()[0]
    consecuencia = ''
    if total >= 5:
        con.execute("UPDATE propiedades SET estado='eliminada' WHERE id=?", (id_estancia,))
        consecuencia = 'eliminada'
    elif total >= 3:
        con.execute("UPDATE propiedades SET estado='bloqueada_temporal' WHERE id=?", (id_estancia,))
        consecuencia = 'bloqueada temporalmente'
    con.commit()

    # notificar a cada superusuario — con el identificador, el responsable, telefonos y el detalle
    dueno = est.get('dueno') or 'sin registrar'
    telefono = est.get('telefono') or 'sin telefono'
    texto = ('REPORTE #' + str(total) + ' — comercio ' + str(id_estancia) + ': ' + (est.get('nombre') or '') +
             ' | responsable: ' + dueno + ' | tel: ' + telefono +
             ' | motivo: ' + etiqueta + ' | detalle: ' + detalle[:300] +
             ' | reportado por: ' + reportante +
             (' | CONSECUENCIA: ' + consecuencia if consecuencia else ''))
    import json as _json
    try:
        con.execute('ALTER TABLE notificaciones ADD COLUMN meta TEXT')
    except Exception:
        pass
    id_reporte = con.execute('SELECT MAX(id) FROM reportes WHERE propiedad=?', (id_estancia,)).fetchone()[0]
    meta = _json.dumps({
        'reporte_id': id_reporte, 'estancia_id': id_estancia,
        'nombre': est.get('nombre') or '', 'telefono': est.get('telefono') or '',
        'motivo': etiqueta, 'reportante': reportante, 'numero': total,
    })
    for correo in SUPERUSUARIOS:
        con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento, meta) VALUES (?,?,?,?,?)',
                    (correo, 'reporte', texto, int(time.time()), meta))
    con.commit()

    # el reporte tambien llega al correo — los supers se enteran aunque no esten en la plataforma
    try:
        cuerpo = ('<div style="font-family:sans-serif; max-width:520px;">'
                  '<h2 style="color:#a04a3c;">Reporte #' + str(total) + ' recibido</h2>'
                  '<p><strong>Comercio:</strong> ' + (est.get('nombre') or '') + ' (#' + str(id_estancia) + ')</p>'
                  '<p><strong>Responsable:</strong> ' + dueno + ' — ' + telefono + '</p>'
                  '<p><strong>Motivo:</strong> ' + etiqueta + '</p>'
                  '<p><strong>Detalle:</strong> ' + detalle[:600] + '</p>'
                  + ('<p style="color:#a04a3c;"><strong>Consecuencia automatica:</strong> ' + consecuencia + '</p>' if consecuencia else '') +
                  '<p style="color:#888; font-size:12px;">Gestioná este reporte desde tus notificaciones en la plataforma — ahí tenés el botón de WhatsApp del comercio y las opciones de resolución.</p>'
                  '</div>')
        _correo_supers('Reporte #' + str(total) + ' — ' + (est.get('nombre') or 'comercio') + ' — Kábita', cuerpo)
    except Exception:
        pass

    return jsonify({'ok': True, 'mensaje': 'reporte recibido — gracias por cuidar la plataforma', 'total': total})



@api_v1.route('/estancias')
def estancias():
    """listado con filtros: provincia, canton, tipo, ley7600, senior, pet, adultos"""
    leer_docs = _datos()
    props = [normalizar_propiedad(p) for p in leer_docs('propiedades')]
    props = [p for p in props if p['estado'] not in ('rechazada', 'eliminada', 'bloqueada_temporal')]
    q = request.args
    if q.get('provincia'):
        props = [p for p in props if p['provincia'] == q['provincia']]
    if q.get('canton'):
        props = [p for p in props if p['canton'] == q['canton']]
    if q.get('tipo'):
        props = [p for p in props if p['tipo'] == q['tipo']]
    for filtro, param in [('ley7600', 'ley7600'), ('senior', 'senior'), ('petFriendly', 'pet'), ('adultsOnly', 'adultos')]:
        if q.get(param) == '1':
            props = [p for p in props if filtro in p['filtros']]
    return jsonify({'ok': True, 'total': len(props), 'estancias': props, 'generado': int(time.time())})




@api_v1.route('/estancias/<id_estancia>')
def estancia_detalle(id_estancia):
    leer_docs = _datos()
    for p in leer_docs('propiedades'):
        if str(p.get('id')) == str(id_estancia):
            salida = normalizar_propiedad(p)
            salida['calificaciones'] = resumen_calificaciones(id_estancia)
            try:
                salida['capacidad_total'] = _capacidad_estancia(id_estancia)
            except Exception:
                pass
            _aviso_dueno(id_estancia, 'visita', 'Alguien está viendo el perfil de {nombre}')
            return jsonify({'ok': True, 'estancia': salida})
    # las estancias de muestra no estan en sqlite — el resumen si aplica
    return jsonify({'ok': False, 'error': 'no encontrada', 'calificaciones': resumen_calificaciones(id_estancia)}), 404




@api_v1.route('/estancias/<id_estancia>/calificar', methods=['POST'])
def calificar(id_estancia):
    """un voto por persona registrada — puede subirlo o bajarlo, nunca duplicarlo"""
    from flask import request as req, session
    from motor_db import conexion_nucleo, inicializar
    datos0 = req.get_json(force=True, silent=True) or {}
    votante = session.get('usuario')
    if not votante:
        invitado = str(datos0.get('invitado', ''))[:40]
        if len(invitado) >= 8:
            votante = 'invitado:' + invitado
        else:
            return jsonify({'ok': False, 'error': 'tenés que iniciar sesión para calificar', 'requiere_sesion': True}), 401
    datos = datos0
    try:
        estrellas = int(datos.get('estrellas', 0))
    except Exception:
        estrellas = 0
    if estrellas < 0 or estrellas > 5:
        return jsonify({'ok': False, 'error': 'las estrellas van de 1 a 5'}), 400
    solo_comentario = estrellas == 0
    inicializar()
    con = conexion_nucleo()
    # el dueno jamas se autocalifica — candado de servidor, no solo visual (orden 2026-12-20)
    fila_dueno = con.execute('SELECT dueno FROM propiedades WHERE id=?', (str(id_estancia),)).fetchone()
    if fila_dueno and fila_dueno[0] and not votante.startswith('invitado:'):
        if str(fila_dueno[0]).strip().lower() == str(votante).strip().lower():
            con.close()
            return jsonify({'ok': False, 'error': 'el anfitrión no puede calificar su propia estancia'}), 403
    # comentarios de retroalimentacion — privados para el anfitrion, publicos solo con doble condicion
    con.execute("""CREATE TABLE IF NOT EXISTS comentarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        propiedad TEXT NOT NULL,
        votante TEXT NOT NULL,
        comentario TEXT DEFAULT '',
        estrellas INTEGER NOT NULL,
        publico INTEGER DEFAULT 0,
        momento INTEGER NOT NULL)""")
    comentario = str(datos.get('comentario', ''))[:800].strip()
    publico = 1 if (datos.get('publico') and comentario and estrellas >= 4) else 0
    anterior = con.execute('SELECT id FROM calificaciones WHERE propiedad=? AND votante=?', (str(id_estancia), votante)).fetchone()
    if not solo_comentario:
        if anterior:
            con.execute('UPDATE calificaciones SET estrellas=?, momento=? WHERE id=?', (estrellas, int(time.time()), anterior[0]))
        else:
            con.execute('INSERT INTO calificaciones (propiedad, estrellas, votante, momento) VALUES (?,?,?,?)',
                        (str(id_estancia), estrellas, votante, int(time.time())))
            try:
                from vigia import avisar_supers, nombre_de_usuario, nombre_estancia
                avisar_supers('like', nombre_de_usuario(votante) + ' le dio ' + str(estrellas) + ' estrellas a ' + nombre_estancia(con, id_estancia))
            except Exception:
                pass
        con.commit()
    propio = con.execute('SELECT estrellas FROM calificaciones WHERE propiedad=? AND votante=?', (str(id_estancia), votante)).fetchone()
    if estrellas >= 4:
        _aviso_dueno(id_estancia, 'like', 'Recibiste un like de ' + str(estrellas) + ' estrellas en {nombre}')
    if comentario:
        con.execute('INSERT INTO comentarios (propiedad, votante, comentario, estrellas, publico, momento) VALUES (?,?,?,?,?,?)',
                    (str(id_estancia), votante, comentario, estrellas, publico, int(time.time())))
        con.commit()
        # el comentario es privado — le llega al anfitrion como notificacion completa
        _aviso_dueno(id_estancia, 'comentario', 'Retroalimentacion de un huesped (' + str(estrellas) + ' estrellas) en {nombre}: ' + comentario[:400])
    return jsonify({'ok': True, 'calificaciones': resumen_calificaciones(id_estancia), 'mi_voto': propio[0] if propio else 0})




@api_v1.route('/comentario/<int:id_comentario>', methods=['DELETE'])
def eliminar_comentario(id_comentario):
    # moderacion — solo superusuarios pueden eliminar un comentario que infrinja las normas
    from flask import session
    usuario = session.get('usuario')
    if not usuario or (session.get('rol') not in ('super', 'admin') and usuario not in SUPERUSUARIOS):
        return jsonify({'ok': False, 'error': 'solo la administracion puede eliminar comentarios'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute('DELETE FROM comentarios WHERE id=?', (id_comentario,))
    con.commit()
    return jsonify({'ok': True})




@api_v1.route('/yo')
def yo():
    """quien esta en sesion — para que la interfaz sepa si puede votar"""
    from flask import session
    nombre = ''
    telefono = ''
    preferencias = {}
    if session.get('usuario'):
        try:
            import basedatos
            fila = basedatos.db_usuarios().execute('SELECT datos FROM usuarios WHERE usuario=?', (session['usuario'],)).fetchone()
            if fila:
                import json as _j2
                _datos = _j2.loads(fila[0] or '{}')
                nombre = (_datos.get('nombre') or '').strip()
                telefono = (_datos.get('telefono') or '').strip()
                preferencias = _datos.get('preferencias') or {}
        except Exception:
            pass
    # es_super en la respuesta — los botones privilegiados del cliente dependen de este dato (reparacion 2026-12-19)
    try:
        from api_aux import _es_super_sesion
        es_super = bool(_es_super_sesion())
    except Exception:
        es_super = False
    return jsonify({'ok': True, 'usuario': session.get('usuario') or '', 'rol': session.get('rol') or '', 'nombre': nombre, 'preferencias': preferencias, 'es_super': es_super, 'telefono': telefono})




@api_v1.route('/salud')
def salud():
    """latido de la api — la app gemela verifica conexion antes de sincronizar"""
    return jsonify({'ok': True, 'api': 'v1', 'servicio': 'cabinas-y-estadias', 'hora': int(time.time())})




@api_v1.route('/estancia/<int:id_estancia>/slug', methods=['GET', 'POST'])
def slug_estancia(id_estancia):
    """el dominio amigable del comercio — lectura publica, escritura solo del dueño o super"""
    from flask import request as req, session
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _migrar_slug(con)
    if req.method == 'GET':
        slug = _slug_de_estancia(con, id_estancia)
        if not slug:
            return jsonify({'ok': False, 'error': 'estancia no encontrada'}), 404
        return jsonify({'ok': True, 'slug': slug, 'enlace': '/c/' + slug})
    # personalizar — solo el dueño o la administracion
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el anfitrión del comercio o la administración pueden personalizar el dominio'}), 403
    datos = req.get_json(force=True, silent=True) or {}
    deseado = _slug_desde_nombre(datos.get('slug') or '')
    if len(deseado) < 3:
        return jsonify({'ok': False, 'error': 'el dominio necesita al menos 3 letras o números'}), 400
    existente = con.execute('SELECT id FROM propiedades WHERE slug=?', (deseado,)).fetchone()
    if existente and str(existente[0]) != str(id_estancia):
        return jsonify({'ok': False, 'error': 'ese dominio ya lo tiene otro comercio — probá con una variante'}), 409
    con.execute('UPDATE propiedades SET slug=? WHERE id=?', (deseado, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True, 'slug': deseado, 'enlace': '/c/' + deseado})




@api_v1.route('/slug/<slug>')
def resolver_slug(slug):
    """del dominio amigable al id de la estancia — la pagina web del comercio lo usa"""
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _migrar_slug(con)
    fila = con.execute('SELECT id FROM propiedades WHERE slug=?', (slug,)).fetchone()
    if not fila:
        return jsonify({'ok': False, 'error': 'no encontrado'}), 404
    return jsonify({'ok': True, 'id': fila[0]})
