# ============================================================
# BLINDAJE — EDICION DE ESTANCIAS (2026-12-14)
# Orden directa de Kenneth: lo que no venga en el cuerpo del guardado NO se toca
# (conservacion total), el tipo de alojamiento jamas se edita, y solo el dueño
# o un superusuario puede editar. INTOCABLE salvo orden que mencione el blindaje.
# ============================================================
# registro_props.py — recepcion server-side de propiedades registradas por anfitriones.
# guarda en sqlite del motor con el dueño de la sesion — solo el dueño modifica su alojamiento
import time
from flask import Blueprint, request, jsonify, session
from acceso_db import guardar_propiedad, buscar_propiedades, detectar_duplicado

reg = Blueprint('registro_props', __name__)


@reg.route('/api/propiedades/registro', methods=['POST'])
def registrar_propiedad():
    b = request.get_json(force=True)
    nombre = (b.get('nombre') or '').strip()
    if len(nombre) < 3:
        return jsonify(ok=False, error='el nombre del lugar es obligatorio'), 400
    # con pin en el mapa provincia y canton quedan opcionales — el pin manda (orden 2026-12-14)
    hay_pin = bool(b.get('lat'))
    if (not b.get('provincia') or not b.get('canton')) and not hay_pin:
        return jsonify(ok=False, error='provincia y canton son obligatorios — o cargá la ubicación en el mapa y quedan opcionales'), 400
    precio = int(b.get('precio_crc') or 0)
    if precio < 1000:
        return jsonify(ok=False, error='el precio por noche debe ser realista'), 400
    datos = dict(b)
    # la relacion usuario-alojamiento — solo el dueño modifica su estancia
    datos['dueno'] = session.get('usuario') or 'invitado'
    datos['estado'] = 'pendiente_revision'

    # las fotos — se comprimen a webp y se guardan en disco, jamas base64 en la base
    fotos_rutas = []
    fotos_b64 = b.get('fotos') or []
    if isinstance(fotos_b64, list) and fotos_b64:
        import os, base64, hashlib, io
        try:
            from PIL import Image
            tiene_pillow = True
        except Exception:
            tiene_pillow = False
        raiz = os.path.dirname(os.path.abspath(__file__))
        carpeta = os.path.join(raiz, 'static', 'uploads', 'fotos')
        os.makedirs(carpeta, exist_ok=True)
        for item in fotos_b64[:5]:
            try:
                if not isinstance(item, str) or ',' not in item:
                    continue
                crudo = base64.b64decode(item.split(',', 1)[1])
                if len(crudo) > 8 * 1024 * 1024:
                    continue
                if tiene_pillow:
                    img = Image.open(io.BytesIO(crudo)).convert('RGB')
                    if max(img.size) > 1400:
                        img.thumbnail((1400, 1400), Image.LANCZOS)
                    memoria = io.BytesIO()
                    img.save(memoria, 'WEBP', quality=75, method=6)
                    crudo = memoria.getvalue()
                    ext = '.webp'
                else:
                    ext = '.jpg'
                nombre_archivo = hashlib.sha256(crudo).hexdigest()[:20] + ext
                with open(os.path.join(carpeta, nombre_archivo), 'wb') as fh:
                    fh.write(crudo)
                fotos_rutas.append('/static/uploads/fotos/' + nombre_archivo)
            except Exception:
                continue
    datos['fotos'] = fotos_rutas

    # motor antiduplicidad — jamas dos estancias identicas en gps+tipo+instalaciones (orden 2026-12-20)
    copia = detectar_duplicado(datos)
    if copia:
        return jsonify(ok=False, duplicado=True, error='Ya existe una estancia registrada con exactamente la misma ubicación, tipo de alojamiento e instalaciones («' + (copia.get('nombre') or '') + '»). Si es tuya, administrála desde tu perfil en vez de crearla de nuevo.'), 409
    nuevo_id = guardar_propiedad(datos)

    # la matricula nueva llega al correo de los superusuarios — se enteran de cada comercio que nace
    try:
        import correo
        if correo.configurado():
            supers = {'kenth1977@gmail.com', 'lthikingcr@gmail.com'}
            tipo = datos.get('tipo') or 'estancia'
            zona = (datos.get('canton') or '') + (', ' + datos.get('provincia') if datos.get('provincia') else '')
            cuerpo = ('<div style="font-family:sans-serif; max-width:520px;">'
                      '<h2 style="color:#2d8a4e;">Nuevo comercio registrado</h2>'
                      '<p><strong>' + nombre + '</strong> — ' + tipo + '</p>'
                      '<p><strong>Zona:</strong> ' + (zona.strip(', ') or 'sin indicar') + '</p>'
                      '<p><strong>Registrado por:</strong> ' + datos.get('dueno', 'invitado') + '</p>'
                      '<p><strong>Precio por noche:</strong> ₡' + '{:,.0f}'.format(precio) + '</p>'
                      '<p style="color:#888; font-size:12px;">Revisalo en la plataforma — queda pendiente de revision y verificacion.</p>'
                      '</div>')
            for correo_super in supers:
                correo.enviar(correo_super, 'Nueva matrícula — ' + nombre + ' — Kábita', cuerpo)
    except Exception:
        pass
    return jsonify(ok=True, id=str(nuevo_id))


@reg.route('/api/propiedades/lista')
def listar_propiedades():
    props = buscar_propiedades(limite=500)
    # antiduplicidad de salida — jamas se sirven dos filas identicas al home (orden 2026-12-20)
    vistos = set()
    unicas = []
    for p in props:
        llave = str(p.get('id'))
        if llave in vistos:
            continue
        vistos.add(llave)
        unicas.append(p)
    props = unicas
    # BLINDAJE 2026-12-18 — PROHIBIDO quitar esta linea: sin ella el escudo desaparece del home
    # la tarjeta del home lee 'verificado' — la columna cruda se llama verificado_admin
    for p in props:
        if isinstance(p, dict):
            p['verificado'] = bool(p.get('verificado_admin') == 'si')
    return jsonify(ok=True, propiedades=props)


@reg.route('/api/propiedades/mias')
def mis_propiedades():
    """los alojamientos del usuario en sesion — para su panel de anfitrion"""
    usuario = session.get('usuario')
    if not usuario:
        return jsonify(ok=False, error='iniciá sesión'), 401
    todas = buscar_propiedades(limite=500, estado='aprobada') + buscar_propiedades(limite=500, estado='pendiente_revision')
    correos_delegado = set()
    try:
        import sqlite3 as _sq, os as _os
        base = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'nucleo.db')
        con_d = _sq.connect(base)
        con_d.execute("CREATE TABLE IF NOT EXISTS delegados (id INTEGER PRIMARY KEY AUTOINCREMENT, propiedad TEXT NOT NULL, correo TEXT NOT NULL, nombre TEXT DEFAULT '', telefono TEXT DEFAULT '', momento INTEGER NOT NULL)")
        correos_delegado = {str(r[0]) for r in con_d.execute('SELECT propiedad FROM delegados WHERE correo=?', ((usuario or '').lower(),))}
        con_d.close()
    except Exception:
        correos_delegado = set()
    mias = [p for p in todas if p.get('dueno') == usuario or str(p.get('id')) in correos_delegado]
    return jsonify(ok=True, propiedades=mias)

SUPERS_EDICION = {'kenth1977@gmail.com', 'lthikingcr@gmail.com'}


def _procesar_fotos(fotos_b64):
    """comprime a webp y guarda en disco — igual que en el registro"""
    rutas = []
    if not isinstance(fotos_b64, list) or not fotos_b64:
        return rutas
    import os, base64, hashlib, io
    try:
        from PIL import Image
        tiene_pillow = True
    except Exception:
        tiene_pillow = False
    raiz = os.path.dirname(os.path.abspath(__file__))
    carpeta = os.path.join(raiz, 'static', 'uploads', 'fotos')
    os.makedirs(carpeta, exist_ok=True)
    for item in fotos_b64[:5]:
        try:
            if not isinstance(item, str) or ',' not in item:
                continue
            crudo = base64.b64decode(item.split(',', 1)[1])
            if len(crudo) > 8 * 1024 * 1024:
                continue
            if tiene_pillow:
                img = Image.open(io.BytesIO(crudo)).convert('RGB')
                if max(img.size) > 1400:
                    img.thumbnail((1400, 1400), Image.LANCZOS)
                memoria = io.BytesIO()
                img.save(memoria, 'WEBP', quality=75, method=6)
                crudo = memoria.getvalue()
                ext = '.webp'
            else:
                ext = '.jpg'
            nombre_archivo = hashlib.sha256(crudo).hexdigest()[:20] + ext
            with open(os.path.join(carpeta, nombre_archivo), 'wb') as fh:
                fh.write(crudo)
            rutas.append('/static/uploads/fotos/' + nombre_archivo)
        except Exception:
            continue
    return rutas


@reg.route('/api/propiedades/<int:id_prop>/editar', methods=['POST'])
def editar_propiedad(id_prop):
    """edicion de una estancia existente — solo su dueño o un superusuario.
    las estructuras complejas (rangos, promos, horario.especiales) se conservan
    si llegan vacias — editar nunca borra lo que el formulario no precargo"""
    usuario = session.get('usuario')
    if not usuario:
        return jsonify(ok=False, error='iniciá sesión'), 401
    from acceso_db import conexion_nucleo
    import json as _json
    con = conexion_nucleo()
    fila = con.execute('SELECT * FROM propiedades WHERE id=?', (id_prop,)).fetchone()
    if not fila:
        return jsonify(ok=False, error='estancia no encontrada'), 404
    columnas_tabla = [c[1] for c in con.execute('PRAGMA table_info(propiedades)').fetchall()]
    actual = dict(zip(columnas_tabla, fila))
    es_delegado = False
    try:
        import sqlite3 as _sq, os as _os
        base = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'nucleo.db')
        con_d = _sq.connect(base)
        con_d.execute("CREATE TABLE IF NOT EXISTS delegados (id INTEGER PRIMARY KEY AUTOINCREMENT, propiedad TEXT NOT NULL, correo TEXT NOT NULL, nombre TEXT DEFAULT '', telefono TEXT DEFAULT '', momento INTEGER NOT NULL)")
        es_delegado = bool(con_d.execute('SELECT id FROM delegados WHERE propiedad=? AND correo=?', (str(id_prop), (usuario or '').lower())).fetchone())
        con_d.close()
    except Exception:
        es_delegado = False
    if actual.get('dueno') != usuario and usuario not in SUPERS_EDICION and not es_delegado:
        return jsonify(ok=False, error='solo el dueño puede editar esta estancia'), 403

    b = request.get_json(force=True)
    if 'nombre' in b and len((b.get('nombre') or '').strip()) < 3:
        return jsonify(ok=False, error='el nombre del lugar es obligatorio'), 400

    # el tipo de alojamiento NO se edita — hoy hotel, mañana cabañas, jamas (orden 2026-12-14)
    columnas = ['nombre','descripcion','telefono','provincia','canton','direccion','lat','lng',
                'precio_crc','precio_nino','precio_usd','comision','pagos','filtros','amenidades','habitaciones','camas','alojamiento_extra',
                'sinpe_numero','cuenta_crc','cuenta_usd','cuentas','pagos_publicos','enlace_pago','maps','waze','como_llegar','ict','normas']
    json_cols = ('pagos','filtros','amenidades','habitaciones','camas','cuentas','normas','alojamiento_extra')
    extras_json = ['promos','temporada_baja','temporada_alta','rangos','descuento','horario','monedas','tipo_cambio','capacidad','comision_desc']

    sets = []
    valores = []
    for c in columnas:
        if c not in columnas_tabla or c not in b:
            continue
        v = b.get(c)
        if c in json_cols:
            # proteccion anti-borrado — estructura vacia nunca reemplaza una con contenido
            existente = actual.get(c)
            if (v is None or v == [] or v == {}) and existente not in (None, '', '[]', '{}'):
                continue
            v = _json.dumps(v if v is not None else ([] if c != 'habitaciones' and c != 'normas' else {}), ensure_ascii=False)
        sets.append(c + '=?')
        valores.append(v)
    for c in extras_json:
        if c not in columnas_tabla or c not in b:
            continue
        v = b.get(c)
        if c in ('promos','temporada_baja','temporada_alta','descuento','horario') :
            existente = actual.get(c)
            if (v is None or v == {} or v == []) and existente not in (None, '', '[]', '{}'):
                continue
            v = _json.dumps(v if v is not None else {}, ensure_ascii=False)
        elif c == 'rangos':
            existente = actual.get(c)
            if (v is None or v == []) and existente not in (None, '', '[]', '{}'):
                continue
            v = _json.dumps(v if v is not None else [], ensure_ascii=False)
        elif c == 'monedas':
            v = _json.dumps(v if v is not None else [], ensure_ascii=False)
        sets.append(c + '=?')
        valores.append(v)

    # fotos — solo se reemplazan si llegan nuevas en base64; si no, se conservan las actuales
    fotos_nuevas = _procesar_fotos(b.get('fotos'))
    if fotos_nuevas and 'fotos' in columnas_tabla:
        sets.append('fotos=?')
        valores.append(_json.dumps(fotos_nuevas, ensure_ascii=False))

    if sets:
        valores.append(id_prop)
        con.execute('UPDATE propiedades SET ' + ','.join(sets) + ' WHERE id=?', valores)
        con.commit()
    # auditoria — quien edito y que campos toco, con fecha exacta (orden 2026-12-14)
    try:
        import sqlite3 as _sq, os as _os, json as _jm2, time as _tm
        base = _os.path.join(_os.path.dirname(_os.path.abspath(__file__)), 'nucleo.db')
        con_m = _sq.connect(base)
        con_m.execute("CREATE TABLE IF NOT EXISTS modificaciones (id INTEGER PRIMARY KEY AUTOINCREMENT, estancia TEXT NOT NULL, momento INTEGER NOT NULL, campos TEXT NOT NULL)")
        try:
            con_m.execute('ALTER TABLE modificaciones ADD COLUMN quien TEXT DEFAULT ""')
        except Exception:
            pass
        try:
            con_m.execute('INSERT INTO modificaciones (estancia, momento, campos, quien) VALUES (?,?,?,?)',
                        (str(id_prop), int(_tm.time()), _jm2.dumps(sorted([k for k in b.keys()]), ensure_ascii=False), usuario or ''))
        except Exception:
            con_m.execute('INSERT INTO modificaciones (estancia, momento, campos) VALUES (?,?,?)',
                        (str(id_prop), int(_tm.time()), _jm2.dumps(sorted([k for k in b.keys()]), ensure_ascii=False)))
        con_m.commit()
        con_m.close()
    except Exception:
        pass

    return jsonify(ok=True, id=str(id_prop))

