# ficticios.py — usuarios y cabinas de mentira para probar la plataforma.
# Regla sagrada: los ficticios llevan el dominio @ficticio.kabita y SOLO ellos
# se borran — jamas un usuario real ni un superusuario (orden 2026-12-19).
import time, json
from flask import Blueprint, jsonify
import basedatos
import acceso_db
from motor_db import conexion_nucleo
from administracion import requiere_super

fic = Blueprint('ficticios', __name__)
DOMINIO = '@ficticio.kabita'

PERSONAS = [
    dict(usuario='maria.campos', nombre='María Campos Rojas', telefono='7011-2233'),
    dict(usuario='jose.mora', nombre='José Mora Solís', telefono='7022-3344'),
    dict(usuario='ana.vargas', nombre='Ana Vargas Mena', telefono='7033-4455'),
    dict(usuario='luis.vega', nombre='Luis Vega Cordero', telefono='7044-5566'),
    dict(usuario='carmen.rios', nombre='Carmen Ríos Araya', telefono='7055-6677'),
    dict(usuario='pablo.zuniga', nombre='Pablo Zúñiga Blanco', telefono='7066-7788'),
]

CABINAS = [
    dict(nombre='Cabinas Bosque Nuboso Monteverde', tipo='Cabañas Glamping', provincia='Puntarenas', canton='Monteverde',
         direccion='A 900m de Reserva Santa Elena', lat=10.3180, lng=-84.8250, precio_crc=19500, precio_usd=38,
         descripcion='Cabinas independientes rodeadas de bosque nuboso con rampas de acceso continuo Ley 7600, senderos planos ideales para adultos mayores.',
         filtros=['ley7600', 'senior', 'sinpe'], amenidades=['wifi', 'parqueo']),
    dict(nombre='Refugio de Montaña Quetzal Real', tipo='Hoteles de Montaña', provincia='San José', canton='Dota',
         direccion='Valle del Río Savegre, 2200 m.s.n.m.', lat=9.5660, lng=-83.7240, precio_crc=28000, precio_usd=54,
         descripcion='Hotel de montaña acogedor con habitaciones térmicas, jardines pet-friendly cercados y atención personalizada.',
         filtros=['senior', 'petFriendly', 'sinpe'], amenidades=['wifi', 'restaurante']),
    dict(nombre='Casa Caribeña Bambú & Mar', tipo='Apartamentos', provincia='Limón', canton='Talamanca',
         direccion='A 300m de Playa Cocles', lat=9.6540, lng=-82.7549, precio_crc=22000, precio_usd=43,
         descripcion='Apartamento ventilado de arquitectura caribeña en bambú, terraza privada con hamaca y patio cerrado pet-friendly.',
         filtros=['petFriendly', 'sinpe'], amenidades=['wifi', 'cocina']),
    dict(nombre='Mirador Volcán Arenal Lodge', tipo='Hoteles de Montaña', provincia='Alajuela', canton='San Carlos',
         direccion='Vista panorámica al Volcán Arenal, La Fortuna', lat=10.4678, lng=-84.6427, precio_crc=32000, precio_usd=62,
         descripcion='Habitaciones espaciosas en planta baja con puertas anchas Ley 7600, parqueo frente a la habitación.',
         filtros=['ley7600', 'senior', 'sinpe'], amenidades=['wifi', 'parqueo', 'piscina']),
    dict(nombre='Estudio Minimalista Manuel Antonio', tipo='Apartamentos', provincia='Puntarenas', canton='Quepos',
         direccion='A 6 min del Parque Nacional Manuel Antonio', lat=9.4092, lng=-84.1553, precio_crc=24000, precio_usd=47,
         descripcion='Estudio tranquilo para adultos que buscan descanso silencioso cerca de la costa, cocina equipada y fibra óptica.',
         filtros=['adultsOnly', 'sinpe'], amenidades=['wifi', 'cocina']),
    dict(nombre='Cabinas Rústicas Cerro de la Muerte', tipo='Cabañas Glamping', provincia='San José', canton='Dota',
         direccion='Ruta Interamericana Sur, Km 80', lat=9.5800, lng=-83.7500, precio_crc=16500, precio_usd=32,
         descripcion='Cabinas económicas de montaña con chimenea de leña, acceso directo sin gradas y zonas verdes pet-friendly.',
         filtros=['senior', 'petFriendly', 'sinpe'], amenidades=['parqueo', 'chimenea']),
]

def _correos_ficticios():
    return [p['usuario'] + DOMINIO for p in PERSONAS]

def _asegurar_dueno():
    try:
        conexion_nucleo().execute("ALTER TABLE propiedades ADD COLUMN dueno TEXT DEFAULT ''")
        conexion_nucleo().commit()
    except Exception:
        pass

@fic.route('/api/admin/ficticios/estado')
@requiere_super
def estado_ficticios():
    acceso_db.inicializar()
    _asegurar_dueno()
    c = basedatos.db_usuarios()
    usuarios = sum(1 for f in c.execute('SELECT usuario FROM usuarios').fetchall() if f[0].endswith(DOMINIO))
    c.close()
    con = conexion_nucleo()
    correos = _correos_ficticios()
    props = con.execute('SELECT COUNT(*) FROM propiedades WHERE dueno IN (' + ','.join(['?'] * len(correos)) + ')', correos).fetchone()[0]
    return jsonify(ok=True, usuarios=usuarios, estancias=props)

@fic.route('/api/admin/ficticios/crear', methods=['POST'])
@requiere_super
def crear_ficticios():
    from seguridad_nucleo import hash_bcrypt
    acceso_db.inicializar()
    _asegurar_dueno()
    c = basedatos.db_usuarios()
    creados = 0
    for p in PERSONAS:
        correo = p['usuario'] + DOMINIO
        ya = c.execute('SELECT 1 FROM usuarios WHERE usuario=?', (correo,)).fetchone()
        if not ya:
            c.execute('INSERT INTO usuarios VALUES (?,?,?,?,?)',
                      (correo, hash_bcrypt('ficticio123'), 'user',
                       json.dumps({'nombre': p['nombre'], 'telefono': p['telefono'], 'ficticio': True}, ensure_ascii=False),
                       int(time.time())))
            creados += 1
    c.commit(); c.close()
    # cada persona es dueña de su cabina — sin tocar las que ya existan
    con = conexion_nucleo()
    sembradas = 0
    for i, cabina in enumerate(CABINAS):
        dueno = PERSONAS[i]['usuario'] + DOMINIO
        ya = con.execute('SELECT 1 FROM propiedades WHERE nombre=? AND dueno=?', (cabina['nombre'], dueno)).fetchone()
        if ya:
            continue
        datos = dict(cabina)
        datos['dueno'] = dueno
        datos['telefono'] = PERSONAS[i]['telefono']
        datos.setdefault('pagos', ['sinpe', 'efectivo'])
        datos['pagos_publicos'] = 'si'
        datos['sinpe_numero'] = PERSONAS[i]['telefono']
        datos['como_llegar'] = cabina['direccion']
        nid = acceso_db.guardar_propiedad(datos)
        con.execute("UPDATE propiedades SET estado='aprobada' WHERE id=?", (nid,))
        sembradas += 1
    con.commit()
    return jsonify(ok=True, usuarios_creados=creados, estancias_creadas=sembradas)

@fic.route('/api/admin/ficticios/eliminar', methods=['POST'])
@requiere_super
def eliminar_ficticios():
    """borra SOLO lo ficticio — por dominio de correo, jamas por nombre ni por id suelto"""
    correos = _correos_ficticios()
    acceso_db.inicializar()
    _asegurar_dueno()
    con = conexion_nucleo()
    marca = ','.join(['?'] * len(correos))
    ids = [f[0] for f in con.execute('SELECT id FROM propiedades WHERE dueno IN (' + marca + ')', correos).fetchall()]
    if ids:
        dentro = ','.join(['?'] * len(ids))
        try:
            con.execute('DELETE FROM reservaciones WHERE propiedad IN (' + dentro + ')', ids)
        except Exception:
            pass  # la tabla de reservaciones aun no existe en una base nueva
        con.execute('DELETE FROM propiedades WHERE id IN (' + dentro + ')', ids)
    con.commit()
    c = basedatos.db_usuarios()
    borrados = c.execute("DELETE FROM usuarios WHERE usuario LIKE '%" + DOMINIO + "'").rowcount
    c.commit(); c.close()
    return jsonify(ok=True, usuarios_eliminados=max(borrados, 0), estancias_eliminadas=len(ids))
