# capa de acceso a propiedades — sql puro con los indices del motor
import json
import time
from motor_db import conexion_nucleo, conexion_consultas, inicializar

def ahora():
    return int(time.time())

def fila_a_dicto(f):
    d = dict(f)
    for campo in ('pagos', 'filtros', 'amenidades', 'habitaciones', 'camas', 'fotos', 'cuentas', 'alojamiento_extra'):
        try:
            d[campo] = json.loads(d.get(campo) or ('{}' if campo == 'habitaciones' else '[]'))
        except Exception:
            d[campo] = {} if campo == 'habitaciones' else []
    # las normas del establecimiento son un objeto json — orden 2026-12-14
    try:
        d['normas'] = json.loads(d.get('normas') or '{}')
    except Exception:
        d['normas'] = {}
    if not isinstance(d.get('normas'), dict):
        d['normas'] = {}
    return d

def _asegurar_columna_cuentas(con):
    try:
        con.execute("ALTER TABLE propiedades ADD COLUMN cuentas TEXT DEFAULT '[]'")
        con.commit()
    except Exception:
        pass  # ya existe — sqlite tira error de duplicada y aqui no pasa nada

def _asegurar_columna_precio_nino(con):
    try:
        con.execute("ALTER TABLE propiedades ADD COLUMN precio_nino INTEGER DEFAULT 0")
        con.commit()
    except Exception:
        pass  # ya existe — sqlite tira error de duplicada y aqui no pasa nada

def _asegurar_columna_dueno(con):
    try:
        con.execute("ALTER TABLE propiedades ADD COLUMN dueno TEXT DEFAULT ''")
        con.commit()
    except Exception:
        pass  # ya existe — sqlite tira error de duplicada y aqui no pasa nada

def _huella_tipo(tipo):
    """tipos normalizados — la multiseleccion se guarda separada por ' · '"""
    return sorted([t.strip().lower() for t in str(tipo or '').split('·') if t.strip()])

def detectar_duplicado(datos):
    """motor antiduplicidad — nunca dos estancias identicas (orden 2026-12-20).
    duplicado = misma posicion gps (±20m) + mismo tipo de alojamiento + mismas instalaciones.
    no importa la cuenta: lo que se compara son las caracteristicas exactas."""
    try:
        lat = float(datos.get('lat') or 0)
        lng = float(datos.get('lng') or 0)
    except Exception:
        return None
    if not lat or not lng:
        return None  # sin pin no hay forma de comparar — el registro sigue
    tipos_nuevos = _huella_tipo(datos.get('tipo'))
    try:
        amen_nuevas = json.dumps(sorted(json.loads(datos.get('amenidades') if isinstance(datos.get('amenidades'), str) else json.dumps(datos.get('amenidades') or [], ensure_ascii=False))))
    except Exception:
        amen_nuevas = '[]'
    for fila in buscar_propiedades(limite=500):
        try:
            lat2 = float(fila.get('lat') or 0)
            lng2 = float(fila.get('lng') or 0)
        except Exception:
            continue
        if not lat2 or abs(lat - lat2) > 0.0002 or abs(lng - lng2) > 0.0002:
            continue  # a mas de ~20 metros — no es el mismo lugar
        if _huella_tipo(fila.get('tipo')) != tipos_nuevos:
            continue  # tipo de alojamiento distinto
        try:
            amen_viejas = json.dumps(sorted(fila.get('amenidades') if isinstance(fila.get('amenidades'), list) else json.loads(fila.get('amenidades') or '[]')))
        except Exception:
            amen_viejas = '[]'
        if amen_viejas != amen_nuevas:
            continue  # instalaciones distintas
        return fila  # las tres coinciden — duplicado exacto
    return None

def guardar_propiedad(datos):
    inicializar()
    con = conexion_nucleo()
    _asegurar_columna_cuentas(con)
    _asegurar_columna_precio_nino(con)
    _asegurar_columna_dueno(con)
    try:
        con.execute('ALTER TABLE propiedades ADD COLUMN normas TEXT')
        con.commit()
    except Exception:
        pass
    columnas = ['dueno','nombre','tipo','descripcion','telefono','provincia','canton','direccion','lat','lng',
                'precio_crc','precio_nino','precio_usd','comision','pagos','filtros','amenidades','habitaciones','camas','fotos','alojamiento_extra',
                'sinpe_numero','cuenta_crc','cuenta_usd','cuentas','pagos_publicos','enlace_pago','maps','waze','como_llegar','ict','normas']
    valores = []
    for c in columnas:
        v = datos.get(c)
        if c in ('pagos','filtros','amenidades','habitaciones','camas','fotos','cuentas','normas','alojamiento_extra'):
            v = json.dumps(v if v is not None else ({} if c in ('habitaciones', 'normas') else []), ensure_ascii=False)
        valores.append(v)
    valores.append('pendiente_revision')
    valores.append(ahora())
    sql = 'INSERT INTO propiedades (' + ','.join(columnas) + ',estado,creado) VALUES (' + ','.join(['?'] * len(columnas)) + ',?,?)'
    cur = con.execute(sql, valores)
    con.commit()
    return cur.lastrowid

def buscar_propiedades(provincia=None, canton=None, tipo=None, precio_min=None, precio_max=None,
                       filtros=None, estado=None, limite=200):
    """consulta indexada — el rango de precios se resuelve en sql, no en python"""
    inicializar()
    con = conexion_nucleo()
    sql = 'SELECT * FROM propiedades WHERE 1=1'
    params = []
    if estado:
        sql += ' AND estado = ?'
        params.append(estado)
    else:
        sql += " AND estado NOT IN ('rechazada', 'eliminada')"
    if provincia:
        sql += ' AND provincia = ?'
        params.append(provincia)
    if canton:
        sql += ' AND canton = ?'
        params.append(canton)
    if tipo:
        sql += ' AND tipo = ?'
        params.append(tipo)
    if precio_min is not None:
        sql += ' AND precio_crc >= ?'
        params.append(int(precio_min))
    if precio_max is not None:
        sql += ' AND precio_crc <= ?'
        params.append(int(precio_max))
    sql += ' ORDER BY creado DESC LIMIT ?'
    params.append(limite)
    filas = [fila_a_dicto(f) for f in con.execute(sql, params).fetchall()]
    if filtros:
        filas = [f for f in filas if all(x in f['filtros'] for x in filtros)]
    return filas

def registrar_busqueda(provincia=None, canton=None, tipo=None, precio_min=None, precio_max=None, resultados=0):
    """metricas en la base de consultas — jamas bloquea la base del negocio"""
    try:
        conexion_consultas().execute(
            'INSERT INTO busquedas (provincia,canton,tipo,precio_min,precio_max,resultados,momento) VALUES (?,?,?,?,?,?,?)',
            (provincia, canton, tipo, precio_min, precio_max, resultados, ahora()))
        conexion_consultas().commit()
    except Exception:
        pass
