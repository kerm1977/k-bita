# -*- coding: utf-8 -*-
# seo_datos.py — lectura de la base actual para el seo programatico de kabita.
# solo LEE: jamas escribe ni altera nada de lo que existe (orden 2026-12-21)
import json

from seo_nucleo import slugify

VISIBLES = "estado NOT IN ('rechazada', 'eliminada', 'pendiente_revision')"
MINIMO_INDEXABLE = 3  # regla anti-canibalizacion: menos de 3 propiedades = noindex


def _con():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    return conexion_nucleo()


def _json_lista(texto):
    """las columnas json de la base pueden traer lista de strings o de dicts"""
    try:
        datos = json.loads(texto or '[]')
        if isinstance(datos, list):
            salida = []
            for el in datos:
                if isinstance(el, dict):
                    salida.append(str(el.get('nombre') or el.get('id') or ''))
                else:
                    salida.append(str(el))
            return [s for s in salida if s]
    except Exception:
        pass
    return []


def propiedades_visibles(provincia=None, canton=None, tipo=None, limite=200):
    con = _con()
    sql = ('SELECT id, nombre, tipo, descripcion, provincia, canton, precio_crc, capacidad,'
           ' amenidades, filtros, fotos, slug, lat, lng, telefono, direccion FROM propiedades'
           ' WHERE ' + VISIBLES)
    params = []
    if provincia:
        sql += ' AND LOWER(provincia) = LOWER(?)'
        params.append(provincia)
    if canton:
        sql += ' AND LOWER(canton) = LOWER(?)'
        params.append(canton)
    if tipo:
        sql += ' AND LOWER(tipo) = LOWER(?)'
        params.append(tipo)
    sql += ' ORDER BY verificado_admin DESC, creado DESC LIMIT ?'
    params.append(limite)
    filas = con.execute(sql, params).fetchall()
    columnas = ['id', 'nombre', 'tipo', 'descripcion', 'provincia', 'canton', 'precio_crc',
                'capacidad', 'amenidades', 'filtros', 'fotos', 'slug', 'lat', 'lng', 'telefono', 'direccion']
    salida = []
    for f in filas:
        prop = dict(zip(columnas, f))
        prop['amenidades_lista'] = _json_lista(prop['amenidades']) + _json_lista(prop['filtros'])
        prop['fotos_lista'] = _json_lista(prop['fotos'])
        salida.append(prop)
    return salida


def propiedad_por_slug(slug):
    con = _con()
    fila = con.execute(
        'SELECT id, nombre, tipo, descripcion, provincia, canton, precio_crc, capacidad,'
        ' amenidades, fotos, slug, lat, lng, telefono, direccion FROM propiedades WHERE slug=? LIMIT 1',
        (slug,)).fetchone()
    if not fila:
        return None
    columnas = ['id', 'nombre', 'tipo', 'descripcion', 'provincia', 'canton', 'precio_crc',
                'capacidad', 'amenidades', 'fotos', 'slug', 'lat', 'lng', 'telefono', 'direccion']
    prop = dict(zip(columnas, fila))
    prop['fotos_lista'] = _json_lista(prop['fotos'])
    prop['amenidades_lista'] = _json_lista(prop['amenidades'])
    return prop


def arbol_ubicaciones():
    """provincias y cantones con conteo de visibles — la jerarquia real del sitio"""
    con = _con()
    filas = con.execute(
        'SELECT provincia, canton, COUNT(*) FROM propiedades WHERE ' + VISIBLES +
        ' GROUP BY provincia, canton').fetchall()
    arbol = {}
    for prov, canton, n in filas:
        prov = prov or 'Costa Rica'
        canton = canton or 'Zona general'
        arbol.setdefault(prov, {})[canton] = n
    return arbol


def tipos_en_zona(provincia, canton):
    con = _con()
    sql = ('SELECT tipo, COUNT(*) FROM propiedades WHERE ' + VISIBLES +
           ' AND LOWER(provincia) = LOWER(?) AND LOWER(canton) = LOWER(?) GROUP BY tipo')
    return con.execute(sql, (provincia, canton)).fetchall()


def amenidades_en_zona(provincia, canton):
    """amenidades presentes en la zona con su conteo — leyendo lo que ya existe"""
    conteo = {}
    for prop in propiedades_visibles(provincia, canton):
        for am in prop['amenidades_lista']:
            llave = slugify(am)
            if llave not in conteo:
                conteo[llave] = {'nombre': am, 'n': 0}
            conteo[llave]['n'] += 1
    return conteo


def filtrar_por_amenidad(propiedades, slug_amenidad):
    return [p for p in propiedades
            if slug_amenidad in {slugify(a) for a in p['amenidades_lista']}]


def resumen_precios(propiedades):
    precios = [p['precio_crc'] for p in propiedades if p.get('precio_crc')]
    if not precios:
        return None
    return {'min': min(precios), 'max': max(precios), 'n': len(precios)}
