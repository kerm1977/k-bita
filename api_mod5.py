# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _tabla_favoritos
from api_aux import _correo_supers, _es_dueno_o_super



@api_v1.route('/estancias/<id_estancia>/anuncios/<int:id_anuncio>', methods=['DELETE'])
def borrar_anuncio(id_estancia, id_anuncio):
    """el dueño cancela un anuncio programado cuando ya no aplica"""
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueño puede cancelar anuncios'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute('DELETE FROM anuncios WHERE id=? AND propiedad=?', (id_anuncio, str(id_estancia)))
    con.commit()
    return jsonify({'ok': True})




@api_v1.route('/estancia/<int:id_estancia>/es-mia')
def es_mi_estancia(id_estancia):
    """el frontend pregunta si la sesion actual es la dueña — para mostrar el boton de estadisticas"""
    return jsonify({'ok': True, 'mia': _es_dueno_o_super(id_estancia)})



@api_v1.route('/estancia/<int:id_estancia>/eliminar', methods=['POST'])
def eliminar_comercio(id_estancia):
    """eliminacion total del comercio — solo dueño o super. irreversible: se pierde todo lo registrado"""
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueño puede eliminar su comercio'}), 403
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute("UPDATE propiedades SET estado='eliminada' WHERE id=?", (id_estancia,))
    con.execute("UPDATE reservaciones SET estado='cancelada' WHERE propiedad=?", (str(id_estancia),))
    con.execute('DELETE FROM anuncios WHERE propiedad=?', (str(id_estancia),))
    con.commit()
    return jsonify({'ok': True})




@api_v1.route('/estancia/<int:id_estancia>/favorito', methods=['POST'])
def favorito_toggle(id_estancia):
    """guardar o quitar de favoritos — requiere sesion. el dueño jamas sabe quien, solo cuantos"""
    usuario = session.get('usuario')
    if not usuario:
        return jsonify({'ok': False, 'error': 'iniciá sesión para guardar favoritos', 'requiere_sesion': True}), 401
    con = _tabla_favoritos()
    existe = con.execute('SELECT id FROM favoritos WHERE estancia=? AND usuario=?', (str(id_estancia), usuario)).fetchone()
    if existe:
        con.execute('DELETE FROM favoritos WHERE id=?', (existe[0],))
        con.commit()
        guardado = False
    else:
        con.execute('INSERT INTO favoritos (estancia, usuario, momento) VALUES (?,?,?)', (str(id_estancia), usuario, int(time.time())))
        con.commit()
        guardado = True
        try:
            from vigia import avisar_supers, nombre_de_usuario, nombre_estancia
            avisar_supers('favorito', nombre_de_usuario(usuario) + ' guardó en favoritos ' + nombre_estancia(con, id_estancia))
        except Exception:
            pass
    total = con.execute('SELECT COUNT(*) FROM favoritos WHERE estancia=?', (str(id_estancia),)).fetchone()[0]
    return jsonify({'ok': True, 'guardado': guardado, 'total': total})




@api_v1.route('/estancia/<int:id_estancia>/es-favorito')
def es_favorito(id_estancia):
    """el corazon del detalle sabe si la sesion ya lo guardo"""
    usuario = session.get('usuario')
    if not usuario:
        return jsonify({'ok': True, 'guardado': False})
    con = _tabla_favoritos()
    existe = con.execute('SELECT id FROM favoritos WHERE estancia=? AND usuario=?', (str(id_estancia), usuario)).fetchone()
    return jsonify({'ok': True, 'guardado': bool(existe)})




# ===== centro de perfil del anfitrion — solo su propia informacion =====

@api_v1.route('/perfil')
def perfil_datos():
    """toda la informacion del usuario en sesion + las estancias que registro"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    import basedatos, json as _json
    c = basedatos.db_usuarios()
    fila = c.execute('SELECT usuario, rol, datos, creado FROM usuarios WHERE usuario=?', (usuario,)).fetchone()
    if not fila:
        return jsonify({'ok': False, 'mensaje': 'usuario no encontrado'}), 404
    try:
        datos = _json.loads(fila[2] or '{}')
    except Exception:
        datos = {}
    datos.pop('pin_hash', None)
    datos.pop('pin_digitos', None)
    datos.pop('sello', None)

    import acceso_db
    es_super = usuario in SUPERUSUARIOS or fila[1] == 'super'
    props = acceso_db.buscar_propiedades(limite=1000)
    if es_super:
        mias = list(props)
    else:
        mias = [p for p in props if p.get('dueno') == usuario]
    lista = []
    for p in mias:
        fotos = p.get('fotos') or []
        lista.append({
            'id': p.get('id'),
            'nombre': p.get('nombre'),
            'tipo': p.get('tipo'),
            'provincia': p.get('provincia'),
            'canton': p.get('canton'),
            'precio_crc': p.get('precio_crc'),
            'precio_usd': p.get('precio_usd'),
            'estado': p.get('estado', ''),
            'verificado': bool(p.get('verificado_admin') == 'si'),
            'foto': fotos[0] if fotos else '',
            'telefono': p.get('telefono', ''),
            'capacidad': p.get('capacidad') or 0,
            'descripcion': p.get('descripcion', ''),
            'dueno': p.get('dueno', ''),
        })
    verif = {}
    try:
        from motor_db import conexion_nucleo, inicializar
        inicializar()
        conx = conexion_nucleo()
        for f in conx.execute('SELECT estancia, superusuario, momento FROM verificaciones WHERE accion=? ORDER BY momento DESC', ('verificada',)).fetchall():
            if f[0] not in verif:
                verif[f[0]] = {'superusuario': f[1], 'momento': f[2]}
    except Exception:
        pass
    for item in lista:
        item['verificacion'] = verif.get(str(item['id']))
    respuesta = {
        'ok': True,
        'usuario': fila[0],
        'rol': fila[1],
        'datos': datos,
        'creado': fila[3],
        'estancias': lista,
        'es_super': es_super,
    }
    if es_super:
        # contacto de quien registro cada estancia — control absoluto del superusuario
        import json as _json2
        contactos = {}
        for correo_dueno in {e['dueno'] for e in lista if e.get('dueno')}:
            fila_dueno = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (correo_dueno,)).fetchone()
            info = {'correo': correo_dueno, 'nombre': '', 'telefono': '', 'registrado': bool(fila_dueno)}
            if fila_dueno:
                try:
                    datos_dueno = _json2.loads(fila_dueno[0] or '{}')
                    info['nombre'] = datos_dueno.get('nombre', '')
                    info['telefono'] = datos_dueno.get('telefono', '')
                except Exception:
                    pass
            contactos[correo_dueno] = info
        respuesta['contactos_duenos'] = contactos
        respuesta['total_estancias'] = len(lista)
    return jsonify(respuesta)




@api_v1.route('/perfil/datos', methods=['POST'])
def perfil_actualizar():
    """el usuario actualiza su nombre y telefono — jamas el pin ni la llave"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    import basedatos, json as _json
    b = request.get_json(force=True, silent=True) or {}
    c = basedatos.db_usuarios()
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (usuario,)).fetchone()
    if not fila:
        return jsonify({'ok': False, 'mensaje': 'usuario no encontrado'}), 404
    try:
        datos = _json.loads(fila[0] or '{}')
    except Exception:
        datos = {}
    nombre = str(b.get('nombre', '')).strip()[:90]
    telefono = ''.join(ch for ch in str(b.get('telefono', '')) if ch.isdigit())[:12]
    if nombre:
        datos['nombre'] = nombre
    if telefono:
        datos['telefono'] = telefono
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (_json.dumps(datos, ensure_ascii=False), usuario))
    c.commit()
    return jsonify({'ok': True})




@api_v1.route('/perfil/password', methods=['POST'])
def perfil_password():
    """cambio de contrasena verificando la actual — la llave de recuperacion no se toca"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    import basedatos
    b = request.get_json(force=True, silent=True) or {}
    actual = str(b.get('actual', ''))
    nueva = str(b.get('nueva', ''))
    if len(nueva) < 4:
        return jsonify({'ok': False, 'mensaje': 'la nueva contraseña necesita al menos 4 caracteres'}), 400
    import seguridad
    c = basedatos.db_usuarios()
    fila = c.execute('SELECT hash FROM usuarios WHERE usuario=?', (usuario,)).fetchone()
    if not fila or not seguridad.verificar(fila[0], actual):
        return jsonify({'ok': False, 'mensaje': 'la contraseña actual no coincide'}), 403
    c.execute('UPDATE usuarios SET hash=? WHERE usuario=?', (seguridad.hash_bcrypt(nueva), usuario))
    c.commit()
    # seguridad de la plataforma — si un superusuario cambia su contrasena, los demas supers se enteran
    if usuario in SUPERUSUARIOS:
        try:
            cuerpo = ('<div style="font-family:sans-serif; max-width:520px;">'
                      '<h2 style="color:#7a5230;">Cambio de contraseña de superusuario</h2>'
                      '<p>La cuenta <strong>' + usuario + '</strong> acaba de cambiar su contraseña de superusuario en la plataforma.</p>'
                      '<p>Si no fuiste vos ni lo autorizaste, actuá de inmediato — la cuenta administra verificaciones y reportes.</p>'
                      '<p style="color:#888; font-size:12px;">Este aviso solo se envía para cuentas de superusuario, nunca por usuarios normales.</p>'
                      '</div>')
            _correo_supers('Aviso de seguridad — contraseña de superusuario cambiada — Kábita', cuerpo)
        except Exception:
            pass
    return jsonify({'ok': True})




@api_v1.route('/estancia/<int:id_estancia>/editar', methods=['POST'])
def editar_estancia(id_estancia):
    """centro de administracion del comercio — solo el dueno o un superusuario"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    import acceso_db, json as _json
    props = acceso_db.buscar_propiedades(limite=1000)
    est = next((p for p in props if int(p.get('id') or 0) == id_estancia), None)
    if not est:
        return jsonify({'ok': False, 'mensaje': 'estancia no encontrada'}), 404
    es_super = usuario in SUPERUSUARIOS or session.get('rol') == 'super'
    if est.get('dueno') != usuario and not es_super:
        return jsonify({'ok': False, 'mensaje': 'solo el dueño puede editar este comercio'}), 403

    b = request.get_json(force=True, silent=True) or {}
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    campos_json = {'horario', 'promos', 'temporada_alta', 'temporada_baja', 'descuento', 'redes_sociales', 'normas'}
    campos_texto = {'telefono', 'descripcion', 'direccion', 'como_llegar'}
    campos_num = {'precio_crc', 'precio_usd'}
    cambios = []
    valores = []
    for campo, valor in b.items():
        if campo in campos_json and isinstance(valor, (dict, list)):
            cambios.append(campo + '=?')
            valores.append(_json.dumps(valor, ensure_ascii=False))
        elif campo in campos_texto and isinstance(valor, str):
            cambios.append(campo + '=?')
            valores.append(valor[:1500])
        elif campo in campos_num and isinstance(valor, (int, float)):
            cambios.append(campo + '=?')
            valores.append(max(0, int(valor)))
    if not cambios:
        return jsonify({'ok': False, 'mensaje': 'nada que actualizar'}), 400
    valores.append(id_estancia)
    con.execute('UPDATE propiedades SET ' + ','.join(cambios) + ' WHERE id=?', valores)
    con.commit()
    try:
        con.execute("CREATE TABLE IF NOT EXISTS modificaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, estancia TEXT NOT NULL, momento INTEGER NOT NULL, campos TEXT NOT NULL)")
        import json as _jm
        try:
            con.execute('ALTER TABLE modificaciones ADD COLUMN quien TEXT DEFAULT ""')
        except Exception:
            pass
        try:
            con.execute('INSERT INTO modificaciones (estancia, momento, campos, quien) VALUES (?,?,?,?)',
                        (str(id_estancia), int(time.time()), _jm.dumps(sorted(b.keys()), ensure_ascii=False), session.get('usuario') or ''))
        except Exception:
            con.execute('INSERT INTO modificaciones (estancia, momento, campos) VALUES (?,?,?)',
                        (str(id_estancia), int(time.time()), _jm.dumps(sorted(b.keys()), ensure_ascii=False)))
        con.commit()
    except Exception:
        pass
    return jsonify({'ok': True})




@api_v1.route('/perfil/logo', methods=['POST'])
def perfil_logo():
    """el logo del anfitrion — llega base64 desde el navegador ya redimensionado,
    y el servidor lo recomprime a webp de maximo 500px. 25 mil logos = ~1 GB, no un desastre"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return jsonify({'ok': False, 'mensaje': 'sin sesion'}), 401
    b = request.get_json(force=True, silent=True) or {}
    datos_url = b.get('imagen') or ''
    if not datos_url.startswith('data:image/'):
        return jsonify({'ok': False, 'mensaje': 'formato de imagen no valido'}), 400
    import base64, io, hashlib
    try:
        crudo = base64.b64decode(datos_url.split(',', 1)[1])
    except Exception:
        return jsonify({'ok': False, 'mensaje': 'imagen corrupta'}), 400
    if len(crudo) > 2 * 1024 * 1024:
        return jsonify({'ok': False, 'mensaje': 'la imagen no puede pasar de 2 MB'}), 400
    try:
        from PIL import Image
        img = Image.open(io.BytesIO(crudo)).convert('RGB')
        img.thumbnail((500, 500), Image.LANCZOS)
        salida = io.BytesIO()
        img.save(salida, 'WEBP', quality=75, method=6)
        crudo = salida.getvalue()
    except Exception:
        pass
    import os
    carpeta = os.path.join('static', 'uploads', 'logos')
    os.makedirs(carpeta, exist_ok=True)
    nombre = hashlib.sha256(usuario.encode()).hexdigest()[:20] + '.webp'
    ruta = os.path.join(carpeta, nombre)
    with open(ruta, 'wb') as f:
        f.write(crudo)
    import basedatos, json as _json
    c = basedatos.db_usuarios()
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (usuario,)).fetchone()
    datos = _json.loads(fila[0] or '{}') if fila else {}
    datos['logo'] = '/static/uploads/logos/' + nombre
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (_json.dumps(datos, ensure_ascii=False), usuario))
    c.commit()
    return jsonify({'ok': True, 'logo': datos['logo'], 'peso': len(crudo)})
