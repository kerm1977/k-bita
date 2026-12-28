# ============================================================================
# API PUBLICA — el 100% de la informacion del sitio para conectar otros
# servicios (orden literal 2026-12-22). Solo lectura, sin llaves, con CORS
# abierto: cualquier servicio aliado puede consumir la oferta de estancias
# de Costa Rica. Datos de personas jamas — solo lo publico del negocio.
# ============================================================================
import json
from flask import Blueprint, jsonify, request

pub = Blueprint('pub', __name__)

CAMPOS_JSON = ['filtros', 'amenidades', 'fotos', 'habitaciones', 'camas',
               'cuentas', 'normas', 'pagos', 'alojamiento_extra']
CAMPOS_PRIVADOS = ['dueno', 'correo_dueno', 'email']


@pub.after_request
def cors_abierto(resp):
    resp.headers['Access-Control-Allow-Origin'] = '*'
    resp.headers['Access-Control-Allow-Methods'] = 'GET'
    return resp


def _limpiar(p):
    """cada estancia sale completa y ordenada: los campos json se entregan
    como json de verdad y lo privado del dueno no sale por aqui"""
    limpia = {}
    for clave, valor in p.items():
        if clave in CAMPOS_PRIVADOS:
            continue
        if clave in CAMPOS_JSON and isinstance(valor, str):
            try:
                valor = json.loads(valor)
            except Exception:
                pass
        limpia[clave] = valor
    limpia['verificado'] = bool(p.get('verificado_admin') == 'si')
    return limpia


def _todas():
    from acceso_db import buscar_propiedades
    crudas = buscar_propiedades(limite=500)  # mismo criterio del home: todo menos rechazada
    vistos = set()
    salida = []
    for p in crudas:
        llave = str(p.get('id'))
        if llave in vistos:
            continue
        vistos.add(llave)
        salida.append(_limpiar(p))
    return salida


@pub.route('/api/publica/estancias')
def estancias():
    """la oferta completa — filtros opcionales: provincia, canton, tipo,
    precio_min, precio_max"""
    lista = _todas()
    provincia = (request.args.get('provincia') or '').lower()
    canton = (request.args.get('canton') or '').lower()
    tipo = (request.args.get('tipo') or '').lower()
    precio_min = request.args.get('precio_min', type=int)
    precio_max = request.args.get('precio_max', type=int)
    if provincia:
        lista = [p for p in lista if provincia in str(p.get('provincia') or '').lower()]
    if canton:
        lista = [p for p in lista if canton in str(p.get('canton') or '').lower()]
    if tipo:
        lista = [p for p in lista if tipo in str(p.get('tipo') or '').lower()]
    if precio_min is not None:
        lista = [p for p in lista if (p.get('precio_crc') or 0) >= precio_min]
    if precio_max is not None:
        lista = [p for p in lista if (p.get('precio_crc') or 10**12) <= precio_max]
    return jsonify({'ok': True, 'total': len(lista), 'estancias': lista})


@pub.route('/api/publica/estancias/<id_estancia>')
def estancia_detalle(id_estancia):
    for p in _todas():
        if str(p.get('id')) == str(id_estancia) or str(p.get('slug')) == str(id_estancia):
            return jsonify({'ok': True, 'estancia': p})
    return jsonify({'ok': False, 'error': 'no existe esa estancia'}), 404


@pub.route('/api/publica/provincias')
def provincias():
    """cuantas estancias hay por provincia — para mapas y directorios"""
    conteo = {}
    for p in _todas():
        prov = p.get('provincia') or 'sin provincia'
        conteo[prov] = conteo.get(prov, 0) + 1
    return jsonify({'ok': True, 'provincias': conteo})


@pub.route('/api/publica/tipos')
def tipos():
    conteo = {}
    for p in _todas():
        t = p.get('tipo') or 'sin tipo'
        conteo[t] = conteo.get(t, 0) + 1
    return jsonify({'ok': True, 'tipos': conteo})


@pub.route('/api/publica/resumen')
def resumen():
    """la plataforma en numeros — total de la oferta y cobertura"""
    lista = _todas()
    provs = {p.get('provincia') for p in lista if p.get('provincia')}
    verificadas = sum(1 for p in lista if p.get('verificado'))
    return jsonify({'ok': True, 'estancias': len(lista),
                    'provincias_cubiertas': len(provs),
                    'verificadas': verificadas,
                    'sitio': 'https://kabita.top',
                    'descripcion': 'Kábita — tierra de alojamientos de Costa Rica'})


@pub.route('/api/publica/documentacion')
def documentacion():
    """la api se explica sola — cada servicio aliado empieza aqui"""
    return jsonify({'ok': True, 'api': 'Kábita pública v1', 'base': 'https://kabita.top',
                    'endpoints': {
                        '/api/publica/estancias': 'oferta completa — filtros: provincia, canton, tipo, precio_min, precio_max',
                        '/api/publica/estancias/<id>': 'detalle completo de una estancia',
                        '/api/publica/provincias': 'conteo por provincia',
                        '/api/publica/tipos': 'conteo por tipo de alojamiento',
                        '/api/publica/resumen': 'la plataforma en números',
                        '/api/voz/diccionario': 'frases humanizadas que entiende la voz'}})
