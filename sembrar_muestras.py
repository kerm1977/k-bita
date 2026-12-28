# siembra de las estancias de muestra en la base real — desarrollo, se limpian antes del lanzamiento
import sys, json
sys.path.insert(0, '.')
import acceso_db
from motor_db import conexion_nucleo

MUESTRAS = [
    dict(nombre='Cabinas Bosque Nuboso Monteverde', tipo='Cabañas Glamping', provincia='Puntarenas', canton='Monteverde',
         direccion='A 900m de Reserva Santa Elena', lat=10.3180, lng=-84.8250, precio_crc=19500, precio_usd=38,
         descripcion='Cabinas independientes rodeadas de bosque nuboso con rampas de acceso continuo Ley 7600, baños adaptados sin desnivel y senderos planos ideales para adultos mayores.',
         filtros=['ley7600', 'senior', 'sinpe'], amenidades=['wifi', 'parqueo'], capacidad=4, destacado=True),
    dict(nombre='Refugio de Montaña Quetzal Real', tipo='Hoteles de Montaña', provincia='San José', canton='Dota',
         direccion='Valle del Río Savegre, 2200 m.s.n.m.', lat=9.5660, lng=-83.7240, precio_crc=28000, precio_usd=54,
         descripcion='Hotel de montaña acogedor con habitaciones térmicas en primer nivel, jardines pet-friendly cercados y atención personalizada por anfitriones locales.',
         filtros=['senior', 'petFriendly', 'sinpe'], amenidades=['wifi', 'restaurante'], capacidad=6, destacado=True),
    dict(nombre='Casa Caribeña Bambú & Mar', tipo='Apartamentos', provincia='Limón', canton='Talamanca',
         direccion='A 300m de Playa Cocles', lat=9.6540, lng=-82.7549, precio_crc=22000, precio_usd=43,
         descripcion='Apartamento ventilado de arquitectura caribeña en madera de bambú, terraza privada con hamaca y patio cerrado donde sus mascotas son bienvenidas sin recargo.',
         filtros=['petFriendly', 'sinpe'], amenidades=['wifi', 'cocina'], capacidad=3, destacado=False),
    dict(nombre='Mirador Volcán Arenal Lodge', tipo='Hoteles de Montaña', provincia='Alajuela', canton='San Carlos',
         direccion='Vista panorámica al Volcán Arenal, La Fortuna', lat=10.4678, lng=-84.6427, precio_crc=32000, precio_usd=62,
         descripcion='Habitaciones espaciosas en planta baja con puertas anchas certificadas Ley 7600, parqueo frente a la habitación y acceso tranquilo para adultos mayores.',
         filtros=['ley7600', 'senior', 'sinpe'], amenidades=['wifi', 'parqueo', 'piscina'], capacidad=8, destacado=False),
    dict(nombre='Estudio Minimalista Manuel Antonio', tipo='Apartamentos', provincia='Puntarenas', canton='Quepos',
         direccion='A 6 min del Parque Nacional Manuel Antonio', lat=9.4092, lng=-84.1553, precio_crc=24000, precio_usd=47,
         descripcion='Estudio tranquilo diseñado exclusivamente para adultos que buscan descanso silencioso cerca de la costa del Pacífico Central, con cocina equipada y fibra óptica.',
         filtros=['adultsOnly', 'sinpe'], amenidades=['wifi', 'cocina'], capacidad=2, destacado=False),
    dict(nombre='Cabinas Rústicas Cerro de la Muerte', tipo='Cabañas Glamping', provincia='San José', canton='Dota',
         direccion='Ruta Interamericana Sur, Km 80', lat=9.5800, lng=-83.7500, precio_crc=16500, precio_usd=32,
         descripcion='Cabinas económicas de montaña con chimenea de leña, acceso directo sin gradas para adultos mayores y amplias zonas verdes pet-friendly.',
         filtros=['senior', 'petFriendly', 'sinpe'], amenidades=['parqueo', 'chimenea'], capacidad=5, destacado=False),
]

sembradas = 0
existentes = [p.get('nombre') for p in acceso_db.buscar_propiedades(limite=1000)]
ids = []
for m in MUESTRAS:
    if m['nombre'] in existentes:
        print('ya existe:', m['nombre'])
        continue
    datos = dict(m)
    datos.pop('destacado', None)
    datos.setdefault('pagos', ['sinpe', 'efectivo'])
    datos.setdefault('monedas', ['colones'])
    datos['pagos_publicos'] = 'si'
    datos['sinpe_numero'] = '8888-9999'
    datos['telefono'] = '8888-9999'
    datos['como_llegar'] = m['direccion']
    nid = acceso_db.guardar_propiedad(datos)
    ids.append(nid)
    sembradas += 1
    print('sembrada:', m['nombre'], 'id', nid)

# aprobadas de una vez — las muestras no pasan por revision
con = conexion_nucleo()
for nid in ids:
    con.execute("UPDATE propiedades SET estado='aprobada' WHERE id=?", (nid,))
con.commit()
print('total sembradas:', sembradas, '| total en base:', len(acceso_db.buscar_propiedades(limite=1000)))
