# endpoints de autenticacion — vivian en seguridad.py
from seguridad_nucleo import seg, request, jsonify, session, os, time, json, hashlib, wraps, Bcrypt, basedatos, CODIGO_EMERGENCIA
from seguridad_nucleo import con, hash_bcrypt, verificar, digitos, tel_local, sembrar_superusuarios, usuario_actual, requiere_login, misma_persona, _fabricar_llave, _datos_de




@seg.route('/api/auth/registro', methods=['POST'])
def registro():
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower(); p = b.get('password') or ''
    if len(u) < 3 or len(p) < 4:
        return jsonify(ok=False, error='usuario o contrasena muy cortos'), 400
    pin = (b.get('pin') or '').strip()
    if not pin.isalnum() or len(pin) != 6:
        return jsonify(ok=False, error='el PIN de seguridad debe tener exactamente 6 caracteres alfanumericos'), 400
    datos = {k: v for k, v in b.items() if k not in ('usuario', 'password', 'pin')}
    c = con()
    fila = c.execute('SELECT usuario, hash, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if fila:
        # ANTIDUPLICIDAD: nunca duplica — misma persona fusiona, otra persona rechaza
        if not misma_persona(fila, datos):
            c.close()
            return jsonify(ok=False, error='usuario ya registrado por otra persona'), 409
        try:
            guardados = json.loads(fila[2] or '{}')
        except Exception:
            guardados = {}
        import secrets as _sec
        for k, v in datos.items():
            if not guardados.get(k):
                guardados[k] = v
        guardados['pin_hash'] = hash_bcrypt(pin)
        guardados['pin_digitos'] = pin
        if not guardados.get('sello'):
            guardados['sello'] = _sec.token_hex(16)
        c.execute('UPDATE usuarios SET hash=?, datos=? WHERE usuario=?',
                  (hash_bcrypt(p), json.dumps(guardados, ensure_ascii=False), u))
        c.commit(); c.close()
        session['usuario'] = u
        return jsonify(ok=True, usuario=u, fusionado=True, llave=_fabricar_llave(u, guardados))
    import secrets as _sec
    sello = _sec.token_hex(16)
    datos['pin_hash'] = hash_bcrypt(pin)
    datos['sello'] = sello
    datos['pin_digitos'] = pin  # necesario para regenerar la llave — nunca sale al navegador por otra via
    c.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
              (u, hash_bcrypt(p), 'user', json.dumps(datos, ensure_ascii=False), int(time.time())))
    c.commit(); c.close()
    try:
        from vigia import avisar_supers
        avisar_supers('cuenta', (datos.get('nombre') or u.split('@')[0]) + ' (' + u + ') creó una cuenta nueva en Kábita')
    except Exception:
        pass
    session['usuario'] = u
    return jsonify(ok=True, usuario=u, llave=_fabricar_llave(u, datos))




@seg.route('/api/auth/existe')
def existe_usuario():
    # consulta minima para el flujo de nueva estancia — solo dice si el correo
    # tiene cuenta y devuelve nombre/telefono para prellenar el formulario (orden 2026-12-14)
    u = (request.args.get('correo') or '').strip().lower()
    if not u or '@' not in u:
        return jsonify(ok=True, existe=False)
    c = con()
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    c.close()
    if not fila:
        return jsonify(ok=True, existe=False)
    try:
        datos = json.loads(fila[0] or '{}')
    except Exception:
        datos = {}
    return jsonify(ok=True, existe=True, nombre=datos.get('nombre') or '', telefono=datos.get('telefono') or datos.get('whatsapp') or '')




@seg.route('/api/auth/login', methods=['POST'])
def login():
    b = request.get_json(force=True)
    u = (b.get('usuario') or '').strip().lower(); p = b.get('password') or ''
    c = con()
    fila = c.execute('SELECT hash, rol, datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila or not verificar(fila[0], p):
        c.close()
        return jsonify(ok=False, error='credenciales invalidas'), 401
    try:
        import json as _j
        if _j.loads(fila[2] or '{}').get('bloqueado'):
            c.close()
            return jsonify(ok=False, error='esta cuenta está bloqueada — contactá al administrador del sitio'), 403
    except Exception:
        pass
    # legacy sha256: migra a bcrypt en el primer login exitoso
    if fila[0].startswith('sha256:'):
        c.execute('UPDATE usuarios SET hash=? WHERE usuario=?', (hash_bcrypt(p), u))
        c.commit()
    c.close()
    import roles as _r
    rol_real = _r.rol_efectivo(u, fila[1])
    if rol_real != fila[1]:
        try:
            c2 = con()
            c2.execute('UPDATE usuarios SET rol=? WHERE usuario=?', (rol_real, u))
            c2.commit(); c2.close()
        except Exception:
            pass
    session['usuario'] = u; session['rol'] = rol_real
    if b.get('recordar'):
        session.permanent = True
    datos = {}
    try: datos = json.loads(fila[2] or '{}')
    except Exception: pass
    for k in ('clave', 'password', 'hash', 'pass_sha256', 'pin_sha256'):
        datos.pop(k, None)
    for k in ('pin_digitos', 'sello', 'pin_hash'):
        datos.pop(k, None)
    return jsonify(ok=True, usuario=u, rol=fila[1], datos=datos)




@seg.route('/api/auth/recuperar', methods=['POST'])
def recuperar():
    """Recuperacion por codigo de emergencia — resetea la contrasena de cualquier cuenta."""
    if not CODIGO_EMERGENCIA:
        return jsonify(ok=False, error='recuperacion no configurada'), 503
    b = request.get_json(force=True)
    if (b.get('codigo') or '') != CODIGO_EMERGENCIA:
        return jsonify(ok=False, error='codigo incorrecto'), 403
    u = (b.get('usuario') or '').strip().lower(); p = b.get('password') or ''
    if len(u) < 3 or len(p) < 4:
        return jsonify(ok=False, error='usuario o contrasena muy cortos'), 400
    c = con()
    fila = c.execute('SELECT 1 FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(ok=False, error='usuario no existe'), 404
    c.execute('UPDATE usuarios SET hash=? WHERE usuario=?', (hash_bcrypt(p), u))
    c.commit(); c.close()
    session['usuario'] = u
    return jsonify(ok=True, usuario=u)




@seg.route('/api/auth/validar_llave', methods=['POST'])
def validar_llave():
    """Valida la llave subida + pin + correo + telefono — habilita el restablecimiento."""
    b = request.get_json(force=True)
    llave = b.get('llave') or {}
    u = (llave.get('usuario') or '').strip().lower()
    pin = (b.get('pin') or '').strip()
    correo = (b.get('correo') or '').strip().lower()
    telefono = tel_local(b.get('telefono') or '')
    if not u or not llave.get('sello'):
        return jsonify(ok=False, error='el archivo no es una llave valida'), 400
    c = con()
    datos = _datos_de(c, u)
    if datos is None:
        c.close()
        return jsonify(ok=False, error='esa cuenta no existe'), 404
    if correo != u:
        c.close()
        return jsonify(ok=False, error='el correo no coincide con la llave'), 403
    if telefono and tel_local(datos.get('telefono') or '') != telefono:
        c.close()
        return jsonify(ok=False, error='el telefono no coincide'), 403
    if llave.get('sello') != datos.get('sello'):
        c.close()
        return jsonify(ok=False, error='esa llave ya fue reemplazada — usá la más reciente'), 403
    if not verificar(datos.get('pin_hash', ''), pin):
        c.close()
        return jsonify(ok=False, error='el PIN no coincide'), 403
    c.close()
    session['recuperando'] = u
    return jsonify(ok=True)




@seg.route('/api/auth/restablecer', methods=['POST'])
def restablecer():
    """Nueva contrasena tras validar la llave — regenera la llave porque el sello cambia."""
    u = session.get('recuperando')
    if not u:
        return jsonify(ok=False, error='primero validá tu llave'), 403
    b = request.get_json(force=True)
    p = b.get('password') or ''
    if len(p) < 4:
        return jsonify(ok=False, error='contrasena muy corta'), 400
    import secrets as _sec
    c = con()
    datos = _datos_de(c, u) or {}
    datos['sello'] = _sec.token_hex(16)
    c.execute('UPDATE usuarios SET hash=?, datos=? WHERE usuario=?',
              (hash_bcrypt(p), json.dumps(datos, ensure_ascii=False), u))
    c.commit(); c.close()
    session.pop('recuperando', None)
    session['usuario'] = u
    return jsonify(ok=True, usuario=u, llave=_fabricar_llave(u, datos))




@seg.route('/api/auth/cambiar_clave', methods=['POST'])
@requiere_login
def cambiar_clave():
    b = request.get_json(force=True)
    actual = b.get('actual') or ''
    nueva = b.get('nueva') or ''
    if len(nueva) < 4:
        return jsonify(ok=False, error='la nueva contrasena es muy corta'), 400
    u = usuario_actual()
    c = con()
    fila = c.execute('SELECT hash FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila or not verificar(fila[0], actual):
        c.close()
        return jsonify(ok=False, error='la contrasena actual no coincide'), 403
    c.execute('UPDATE usuarios SET hash=? WHERE usuario=?', (hash_bcrypt(nueva), u))
    c.commit(); c.close()
    return jsonify(ok=True)




@seg.route('/api/auth/cambiar_pin', methods=['POST'])
@requiere_login
def cambiar_pin():
    b = request.get_json(force=True)
    actual = b.get('actual') or ''
    pin = (b.get('pin') or '').strip()
    if not pin.isalnum() or len(pin) != 6:
        return jsonify(ok=False, error='el PIN debe tener exactamente 6 caracteres alfanumericos'), 400
    u = usuario_actual()
    c = con()
    fila = c.execute('SELECT hash FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila or not verificar(fila[0], actual):
        c.close()
        return jsonify(ok=False, error='la contrasena actual no coincide'), 403
    datos = _datos_de(c, u) or {}
    datos['pin_hash'] = hash_bcrypt(pin)
    datos['pin_digitos'] = pin
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (json.dumps(datos, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True, llave=_fabricar_llave(u, datos))




@seg.route('/api/auth/mi_llave')
@requiere_login
def mi_llave():
    """Descargar de nuevo la llave estando logueado — mismo sello, datos frescos."""
    u = usuario_actual()
    c = con()
    datos = _datos_de(c, u) or {}
    c.close()
    if not datos.get('sello'):
        return jsonify(ok=False, error='tu cuenta es anterior a las llaves — restablecé el PIN'), 400
    return jsonify(ok=True, llave=_fabricar_llave(u, datos))




@seg.route('/api/auth/preferencia', methods=['POST'])
@requiere_login
def guardar_preferencia():
    """Preferencias visuales por cuenta — se guardan en SQLite del servidor."""
    b = request.get_json(force=True)
    clave = (b.get('clave') or '').strip()
    if not clave or len(clave) > 40:
        return jsonify(ok=False, error='clave invalida'), 400
    u = usuario_actual()
    c = con()
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    try:
        datos = json.loads(fila[0] or '{}') if fila else {}
    except Exception:
        datos = {}
    prefs = datos.get('preferencias') or {}
    prefs[clave] = b.get('valor')
    datos['preferencias'] = prefs
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (json.dumps(datos, ensure_ascii=False), u))
    c.commit(); c.close()
    return jsonify(ok=True)




@seg.route('/api/auth/logout', methods=['POST'])
def logout():
    session.clear()
    return jsonify(ok=True)




@seg.route('/api/auth/yo')
def yo():
    u = usuario_actual()
    if not u:
        return jsonify(ok=True, usuario=None)
    return jsonify(ok=True, usuario=u, rol=session.get('rol', 'user'))



@seg.route('/api/auth/perdi_todo', methods=['POST'])
def perdi_todo():
    """recuperacion total — solo el correo. Envia enlace firmado con vencimiento de 1 hora.
    la respuesta es siempre la misma exista o no la cuenta — nadie adivina correos ajenos."""
    b = request.get_json(force=True, silent=True) or {}
    u = (b.get('correo') or '').strip().lower()
    respuesta_neutra = {'ok': True, 'mensaje': 'si ese correo esta registrado, el enlace de recuperacion va en camino — revisá tu bandeja (y el spam)'}
    if not u or '@' not in u:
        return jsonify(respuesta_neutra)
    c = con()
    fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (u,)).fetchone()
    if not fila:
        c.close()
        return jsonify(respuesta_neutra)  # neutra — no revelamos si existe
    try:
        datos = json.loads(fila[0] or '{}')
    except Exception:
        datos = {}
    # token de un solo uso con vencimiento — se guarda el hash, nunca el token plano
    import secrets as _sec, hashlib
    token = _sec.token_urlsafe(32)
    datos['reset_hash'] = hashlib.sha256(token.encode()).hexdigest()
    datos['reset_vence'] = int(time.time()) + 3600
    c.execute('UPDATE usuarios SET datos=? WHERE usuario=?', (json.dumps(datos, ensure_ascii=False), u))
    c.commit(); c.close()

    enlace = request.url_root.rstrip('/') + '/recuperar?token=' + token
    import correo
    nombre = datos.get('nombre') or 'anfitrión'
    plantilla = (
        '<div style="font-family:Georgia,serif;max-width:480px;margin:0 auto;padding:24px;background:#faf7f2;border-radius:14px;">'
        '<h2 style="color:#7a5230;margin:0 0 12px;">Recuperación de tu cuenta</h2>'
        '<p>Hola NOMBRE_ACA,</p>'
        '<p>Nos pediste recuperar el acceso a tu cuenta de <strong>Kábita Costa Rica</strong>. '
        'Tocá el botón para crear una contraseña nueva — el enlace vence en una hora y sirve una sola vez:</p>'
        '<p style="text-align:center;margin:22px 0;">'
        '<a href="ENLACE_ACA" style="background:linear-gradient(135deg,#a07d3a,#7a5230);color:#fff;'
        'padding:13px 28px;border-radius:999px;text-decoration:none;font-weight:700;">Crear mi contraseña nueva</a></p>'
        '<p style="font-size:0.82rem;color:#777;">Si no pediste esto, ignorá este correo — tu cuenta sigue segura y nada cambia.</p>'
        '<p style="font-size:0.78rem;color:#999;">— la Tribu de los Libres</p>'
        '</div>')
    html = plantilla.replace('NOMBRE_ACA', nombre).replace('ENLACE_ACA', enlace)
    ok, razon = correo.enviar(u, 'Recuperación de tu cuenta — Kábita', html,
                              'Tocá este enlace para crear tu contraseña nueva (vence en 1 hora): ' + enlace)
    if not ok:
        return jsonify(ok=False, error='el correo no pudo salir — avisale al administrador por WhatsApp'), 502
    return jsonify(respuesta_neutra)
