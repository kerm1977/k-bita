# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _tabla_favoritos
from api_aux import _tabla_notificaciones, _tabla_reportes

@api_v1.route('/perfil/favoritos')
def perfil_favoritos():
    """los comercios que la persona guardo con el corazon — solo los suyos"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    con = _tabla_favoritos()
    ids = [r[0] for r in con.execute('SELECT estancia FROM favoritos WHERE usuario=? ORDER BY momento DESC', (usuario,))]
    salida = []
    if ids:
        from acceso_db import buscar_propiedades
        props = buscar_propiedades(limite=1000)
        for idf in ids:
            est = next((p for p in props if str(p.get('id')) == str(idf)), None)
            if est and est.get('estado') != 'eliminada':
                salida.append({
                    'id': est.get('id'),
                    'nombre': est.get('nombre'),
                    'tipo': est.get('tipo'),
                    'canton': est.get('canton', ''),
                    'provincia': est.get('provincia', ''),
                    'precio_crc': est.get('precio_crc', 0),
                    'foto': (est.get('fotos') or [''])[0] if est.get('fotos') else '',
                })
    return jsonify({'ok': True, 'favoritos': salida})

@api_v1.route('/perfil/notificaciones')
def perfil_notificaciones():
    """las notificaciones de la persona — mensajes del superusuario y avisos de la plataforma"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    con = _tabla_notificaciones()
    try:
        con.execute('ALTER TABLE notificaciones ADD COLUMN meta TEXT')
        con.commit()
    except Exception:
        pass
    filas = []
    for r in con.execute(
'SELECT id, tipo, texto, momento, leido, meta FROM notificaciones WHERE usuario=? ORDER BY momento DESC LIMIT 40', (usuario,)):
        filas.append({'id': r[0], 'emisor': r[1], 'mensaje': r[2], 'momento': r[3], 'leida': bool(r[4]), 'meta': r[5] or ''})
    return jsonify({'ok': True, 'notificaciones': filas, 'sin_leer': sum(1 for f in filas if not f['leida'])})

@api_v1.route('/perfil/notificaciones/leer', methods=['POST'])
def notificaciones_leer():
    """marcar todas como leidas al abrir la seccion"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False}), 401
    con = _tabla_notificaciones()
    con.execute('UPDATE notificaciones SET leido=1 WHERE usuario=?', (usuario,))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/perfil/notificaciones/<int:id_notif>/borrar', methods=['POST', 'DELETE'])
def notificacion_borrar(id_notif):
    """borrar una notificacion propia — el super puede borrar cualquiera"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False}), 401
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    con = _tabla_notificaciones()
    if es_super:
        con.execute('DELETE FROM notificaciones WHERE id=?', (id_notif,))
    else:
        con.execute('DELETE FROM notificaciones WHERE id=? AND usuario=?', (id_notif, usuario))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/perfil/notificaciones/limpiar', methods=['POST'])
def notificaciones_limpiar():
    """borrar todas las notificaciones leidas de la persona"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False}), 401
    con = _tabla_notificaciones()
    con.execute('DELETE FROM notificaciones WHERE usuario=? AND leido=1', (usuario,))
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/perfil/notificaciones/importar', methods=['POST'])
def notificaciones_importar():
    """restaurar notificaciones desde un respaldo JSON — sin duplicar las que ya existen"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False}), 401
    b = request.get_json(force=True, silent=True) or {}
    lista = b.get('notificaciones') or []
    if not isinstance(lista, list) or not lista:
        return jsonify({'ok': False, 'mensaje': 'el archivo no trae notificaciones'}), 400
    con = _tabla_notificaciones()
    importadas = 0
    for n in lista[:200]:
        mensaje = str(n.get('mensaje') or '')[:1200]
        if not mensaje:
            continue
        emisor = str(n.get('emisor') or 'plataforma')[:80]
        leida = 1 if n.get('leida') else 0
        fecha_txt = str(n.get('fecha') or '')
        momento = int(time.time())
        try:
            from datetime import datetime as _dt
            momento = int(_dt.fromisoformat(fecha_txt.replace('Z', '+00:00')).timestamp())
        except Exception:
            pass
        # no duplicar: mismo texto y mismo momento ya importado antes
        ya = con.execute('SELECT id FROM notificaciones WHERE usuario=? AND texto=? AND momento=?',
                         (usuario, mensaje, momento)).fetchone()
        if ya:
            continue
        con.execute('INSERT INTO notificaciones (usuario, tipo, texto, leido, momento) VALUES (?,?,?,?,?)',
                    (usuario, emisor, mensaje, leida, momento))
        importadas += 1
    con.commit()
    return jsonify({'ok': True, 'importadas': importadas})

@api_v1.route('/admin/notificar', methods=['POST'])
def admin_notificar():
    """el superusuario le escribe a cualquier persona registrada — llega a sus notificaciones"""
    usuario = session.get('usuario') or session.get('correo')
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    if not es_super:
        return jsonify({'ok': False, 'mensaje': 'solo el superusuario puede notificar'}), 403
    b = request.get_json(force=True, silent=True) or {}
    destino = (b.get('usuario') or '').strip().lower()
    mensaje = (b.get('mensaje') or '').strip()[:600]
    if not destino or not mensaje:
        return jsonify({'ok': False, 'mensaje': 'falta el usuario destino o el mensaje'}), 400
    import basedatos
    existe = basedatos.db_usuarios().execute('SELECT usuario FROM usuarios WHERE usuario=?', (destino,)).fetchone()
    if not existe:
        return jsonify({'ok': False, 'mensaje': 'ese correo no esta registrado'}), 404
    con = _tabla_notificaciones()
    con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                (destino, 'admin:' + usuario, mensaje, int(time.time())))
    # la notificacion tambien viaja al correo (orden 2026-12-21)
    try:
        from correo import aviso_notificacion
        aviso_notificacion(destino, mensaje)
    except Exception:
        pass
    con.commit()
    return jsonify({'ok': True})

@api_v1.route('/estancia/<int:id_estancia>/verificar', methods=['POST'])
def admin_verificar(id_estancia):
    """el superusuario marca el comercio como verificado — solo tras confirmar por whatsapp
    o contacto directo que la estancia existe de verdad. es lo que enciende el escudito verde"""
    usuario = session.get('usuario') or session.get('correo')
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    if not es_super:
        return jsonify({'ok': False, 'mensaje': 'solo el superusuario verifica comercios'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    try:
        con.execute("ALTER TABLE propiedades ADD COLUMN verificado_admin TEXT DEFAULT ''")
    except Exception:
        pass
    fila = con.execute('SELECT verificado_admin FROM propiedades WHERE id=?', (id_estancia,)).fetchone()
    if not fila:
        return jsonify({'ok': False, 'mensaje': 'estancia no encontrada'}), 404
    nuevo = '' if fila[0] == 'si' else 'si'
    con.execute('UPDATE propiedades SET verificado_admin=? WHERE id=?', (nuevo, id_estancia))
    con.commit()
    # avisar al dueño en sus notificaciones
    try:
        dueno = con.execute('SELECT dueno FROM propiedades WHERE id=?', (id_estancia,)).fetchone()
        if dueno and dueno[0]:
            if nuevo == 'si':
                con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                            (dueno[0], 'verificacion', 'Tu comercio fue verificado por la administración — el escudo verde ya aparece en tu tarjeta. Felicidades.', int(time.time())))
            con.commit()
    except Exception:
        pass
    return jsonify({'ok': True, 'verificado': nuevo == 'si'})

@api_v1.route('/reporte/<int:id_reporte>/resolver', methods=['POST'])
def resolver_reporte(id_reporte):
    """el superusuario resuelve un reporte:
    - resuelto: el problema se arreglo con el cliente — se archiva al json exportable
    - falsa: denuncia falsa — se elimina del conteo y se contacta al denunciante aparte
    - no_responde: el anfitrion no contesta — el reporte se queda activo"""
    usuario = session.get('usuario') or session.get('correo')
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    if not es_super:
        return jsonify({'ok': False, 'mensaje': 'solo el superusuario resuelve reportes'}), 403
    accion = str((request.get_json(force=True, silent=True) or {}).get('accion', ''))[:20]
    if accion not in ('resuelto', 'falsa', 'no_responde'):
        return jsonify({'ok': False, 'mensaje': 'accion invalida'}), 400

    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    _tabla_reportes(con)
    patron = '%"reporte_id": ' + str(id_reporte) + '%'
    fila = con.execute('SELECT id, propiedad, reportante, etiqueta, detalle, momento FROM reportes WHERE id=?', (id_reporte,)).fetchone()
    if not fila:
        # ya se resolvio — igual hay que quitar la notificacion
        con.execute("DELETE FROM notificaciones WHERE tipo='reporte' AND meta LIKE ?", (patron,))
        con.commit()
        return jsonify({'ok': True, 'accion': accion, 'ya_estaba': True})

    if accion == 'no_responde':
        # el reporte se queda — solo se marca la notificacion como atendida quitandola de la bandeja
        con.execute("DELETE FROM notificaciones WHERE tipo='reporte' AND meta LIKE ?", (patron,))
        con.commit()
        return jsonify({'ok': True, 'accion': accion})

    registro = {
        'reporte_id': fila[0], 'propiedad': fila[1], 'reportante': fila[2],
        'etiqueta': fila[3], 'detalle': fila[4], 'momento': fila[5],
        'resolucion': accion, 'resuelto_por': usuario, 'momento_resolucion': int(time.time()),
    }
    con.execute('DELETE FROM reportes WHERE id=?', (id_reporte,))
    con.execute("DELETE FROM notificaciones WHERE tipo='reporte' AND meta LIKE ?", (patron,))
    con.commit()

    if accion == 'resuelto':
        # se archiva al json exportable — historial de casos cerrados
        import os, json as _json
        ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'datos', 'reportes_archivo.json')
        os.makedirs(os.path.dirname(ruta), exist_ok=True)
        try:
            with open(ruta, 'r', encoding='utf-8') as fh:
                archivo = _json.load(fh)
        except Exception:
            archivo = []
        archivo.append(registro)
        with open(ruta, 'w', encoding='utf-8') as fh:
            _json.dump(archivo, fh, ensure_ascii=False, indent=2)

    return jsonify({'ok': True, 'accion': accion})

@api_v1.route('/reportes/archivo.json')
def reportes_archivo():
    """exportar todos los reportes resueltos como json — solo superusuario"""
    usuario = session.get('usuario') or session.get('correo')
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    if not es_super:
        return jsonify({'ok': False, 'mensaje': 'solo el superusuario exporta reportes'}), 403
    import os, json as _json
    ruta = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'datos', 'reportes_archivo.json')
    try:
        with open(ruta, 'r', encoding='utf-8') as fh:
            archivo = _json.load(fh)
    except Exception:
        archivo = []
    return Response(_json.dumps(archivo, ensure_ascii=False, indent=2),
                    mimetype='application/json',
                    headers={'Content-Disposition': 'attachment; filename=reportes_archivo.json'})

@api_v1.route('/estancia/<id_estancia>/comentarios')
def comentarios_publicos(id_estancia):
    """los comentarios que el huesped autorizo como publicos — solo 4-5 estrellas con consentimiento"""
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    try:
        filas = con.execute(
            'SELECT comentario, estrellas, momento, id, votante FROM comentarios WHERE propiedad=? AND publico=1 ORDER BY momento DESC LIMIT 20',
            (str(id_estancia),)).fetchall()
    except Exception:
        filas = []
    try:
        from vigia import nombre_de_usuario
    except Exception:
        nombre_de_usuario = None
    salida = []
    for f in filas:
        correo = f[4] or ''
        nombre = nombre_de_usuario(correo) if (nombre_de_usuario and correo) else ''
        salida.append({'comentario': f[0], 'estrellas': f[1], 'momento': f[2], 'id': f[3], 'nombre': nombre})
    return jsonify({'ok': True, 'comentarios': salida})
