# endpoints de autenticacion — vivian en seguridad.py
from seguridad_nucleo import seg, request, jsonify, session, os, time, json, hashlib, wraps, Bcrypt, basedatos, CODIGO_EMERGENCIA
from seguridad_nucleo import con, hash_bcrypt, verificar, digitos, tel_local, sembrar_superusuarios, usuario_actual, requiere_login, misma_persona, _fabricar_llave, _datos_de




@seg.route('/api/auth/restablecer_correo', methods=['POST'])
def restablecer_correo():
    """el token del correo + la contrasena nueva — un solo uso y con vencimiento."""
    b = request.get_json(force=True, silent=True) or {}
    token = (b.get('token') or '').strip()
    nueva = b.get('password') or ''
    if not token or len(nueva) < 4:
        return jsonify(ok=False, error='faltan datos o la contraseña es muy corta'), 400
    import hashlib
    sello = hashlib.sha256(token.encode()).hexdigest()
    c = con()
    filas = c.execute('SELECT usuario, datos FROM usuarios').fetchall()
    for fila in filas:
        try:
            datos = json.loads(fila[1] or '{}')
        except Exception:
            continue
        if datos.get('reset_hash') != sello:
            continue
        if int(datos.get('reset_vence') or 0) < int(time.time()):
            c.close()
            return jsonify(ok=False, error='ese enlace ya venció — pedí uno nuevo'), 403
        datos.pop('reset_hash', None)
        datos.pop('reset_vence', None)
        c.execute('UPDATE usuarios SET hash=?, datos=? WHERE usuario=?',
                  (hash_bcrypt(nueva), json.dumps(datos, ensure_ascii=False), fila[0]))
        c.commit(); c.close()
        session['usuario'] = fila[0]
        return jsonify(ok=True, usuario=fila[0])
    c.close()
    return jsonify(ok=False, error='ese enlace no es válido o ya fue usado'), 403



@seg.route('/api/auth/cambiar_credenciales', methods=['POST'])
def cambiar_credenciales():
    """cambio de contrasena o de pin — pide siempre la credencial actual (orden 2026-12-14)"""
    u = session.get('usuario')
    if not u:
        return jsonify(ok=False, error='iniciá sesión'), 401
    b = request.get_json(force=True)
    tipo = b.get('tipo')
    c = con()
    fila = c.execute('SELECT hash, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='cuenta no encontrada'), 404
    if tipo == 'password':
        actual = b.get('actual') or ''
        nueva = b.get('nueva') or ''
        if len(nueva) < 4:
            c.close()
            return jsonify(ok=False, error='la nueva contraseña necesita mínimo 4 caracteres'), 400
        if not verificar(fila[0], actual):
            c.close()
            return jsonify(ok=False, error='la contraseña actual no coincide'), 403
        try:
            datos = json.loads(fila[1] or '{}')
        except Exception:
            datos = {}
        import secrets as _sec2
        datos['sello'] = _sec2.token_hex(16)
        c.execute('UPDATE usuarios SET hash=?, datos=? WHERE usuario=?', (hash_bcrypt(nueva), json.dumps(datos, ensure_ascii=False), u))
        c.commit(); c.close()
        return jsonify(ok=True, llave=_fabricar_llave(u, datos))
    if tipo == 'pin':
        actual = (b.get('actual') or '').strip()
        nuevo = (b.get('nuevo') or '').strip()
        if not nuevo.isalnum() or len(nuevo) != 6:
            c.close()
            return jsonify(ok=False, error='el nuevo PIN debe tener exactamente 6 letras o números'), 400
        try:
            datos = json.loads(fila[1] or '{}')
        except Exception:
            datos = {}
        llave = b.get('llave') or {}
        pin_valido = bool(actual) and verificar(datos.get('pin_hash', ''), actual)
        llave_valida = bool(llave.get('sello')) and llave.get('sello') == datos.get('sello') and (llave.get('usuario') or '').strip().lower() == u
        if not pin_valido and not llave_valida:
            c.close()
            return jsonify(ok=False, error='el PIN actual no coincide — o subí tu llave descargada más reciente'), 403
        import secrets as _sec3
        datos['pin_hash'] = hash_bcrypt(nuevo)
        datos['pin_digitos'] = nuevo
        datos['sello'] = _sec3.token_hex(16)
        c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (json.dumps(datos, ensure_ascii=False), u))
        c.commit(); c.close()
        return jsonify(ok=True, llave=_fabricar_llave(u, datos))
    if tipo == 'perfil':
        try:
            datos = json.loads(fila[1] or '{}')
        except Exception:
            datos = {}
        nombre = (b.get('nombre') or '').strip()
        telefono = digitos(b.get('telefono') or '')
        if not nombre:
            c.close()
            return jsonify(ok=False, error='el nombre no puede quedar vacío'), 400
        datos['nombre'] = nombre
        if telefono:
            datos['telefono'] = telefono
        c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (json.dumps(datos, ensure_ascii=False), u))
        c.commit(); c.close()
        return jsonify(ok=True)
    c.close()
    return jsonify(ok=False, error='tipo de cambio no válido'), 400
