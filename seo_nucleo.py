# -*- coding: utf-8 -*-
# seo_nucleo.py — NUCLEO DE SEO PROGRAMATICO DE LA MATRIZ APPFACTORY
# capa completamente aditiva: no toca ni una linea del codigo existente.
# cualquier app flask de la fabrica lo monta con dos lineas y nace con:
#   - inyeccion de datos estructurados JSON-LD en el <head> sin editar plantillas
#   - encabezados de cache agresivos para estaticos (offline first, cero cdns)
#   - constructores de esquemas: BreadcrumbList, LodgingBusiness/VacationRental,
#     ItemList con AggregateOffer, FAQPage
# la aplicacion solo aporta un "proveedor" que traduce rutas a esquemas.
import json
import re
import unicodedata


def slugify(texto):
    """slug limpio ascii — 'San José del Sur' -> 'san-jose-del-sur'"""
    texto = unicodedata.normalize('NFKD', str(texto or '')).encode('ascii', 'ignore').decode('ascii')
    texto = re.sub(r'[^a-zA-Z0-9]+', '-', texto.lower()).strip('-')
    return re.sub(r'-+', '-', texto) or 'x'


def ld_json(diccionario):
    """serializa un esquema en la etiqueta script lista para inyectar"""
    return '<script type="application/ld+json">' + json.dumps(diccionario, ensure_ascii=False) + '</script>'


def esquema_breadcrumb(pasos, base):
    """BreadcrumbList — pasos: lista de (nombre, ruta_relativa) desde el inicio"""
    return {
        '@context': 'https://schema.org', '@type': 'BreadcrumbList',
        'itemListElement': [
            {'@type': 'ListItem', 'position': i + 1, 'name': nombre,
             'item': base + ruta}
            for i, (nombre, ruta) in enumerate(pasos)
        ],
    }


def esquema_alojamiento(nombre, descripcion, url, imagen=None, direccion=None,
                        lat=None, lng=None, precio=None, moneda='CRC', telefono=None,
                        capacidad=None, tipo='VacationRental'):
    """VacationRental/LodgingBusiness de una ficha individual"""
    esq = {
        '@context': 'https://schema.org', '@type': tipo,
        'name': nombre, 'description': (descripcion or '')[:300], 'url': url,
    }
    if imagen:
        esq['image'] = imagen
    if telefono:
        esq['telephone'] = telefono
    if direccion:
        esq['address'] = {'@type': 'PostalAddress', 'streetAddress': direccion, 'addressCountry': 'CR'}
    if lat and lng:
        esq['geo'] = {'@type': 'GeoCoordinates', 'latitude': lat, 'longitude': lng}
    if precio:
        esq['priceRange'] = str(precio) + ' ' + moneda + ' por noche'
        esq['offers'] = {'@type': 'Offer', 'price': precio, 'priceCurrency': moneda,
                         'availability': 'https://schema.org/InStock', 'url': url}
    if capacidad:
        esq['occupancy'] = {'@type': 'QuantitativeValue', 'maxValue': capacidad}
    return esq


def esquema_lista(nombre, url, elementos):
    """ItemList + AggregateOffer para listados programaticos —
    elementos: lista de dicts con nombre, url, precio opcional, imagen opcional"""
    items = []
    precios = []
    for i, el in enumerate(elementos):
        item = {'@type': 'ListItem', 'position': i + 1, 'name': el.get('nombre', ''), 'url': el.get('url', '')}
        if el.get('precio'):
            precios.append(el['precio'])
            item['offers'] = {'@type': 'Offer', 'price': el['precio'], 'priceCurrency': el.get('moneda', 'CRC')}
        items.append(item)
    esq = {'@context': 'https://schema.org', '@type': 'ItemList', 'name': nombre, 'url': url,
           'numberOfItems': len(items), 'itemListElement': items}
    if precios:
        esq['offers'] = {'@type': 'AggregateOffer', 'priceCurrency': 'CRC',
                         'lowPrice': min(precios), 'highPrice': max(precios), 'offerCount': len(precios)}
    return esq


def esquema_faq(preguntas):
    """FAQPage — preguntas: lista de (pregunta, respuesta)"""
    return {
        '@context': 'https://schema.org', '@type': 'FAQPage',
        'mainEntity': [
            {'@type': 'Question', 'name': p,
             'acceptedAnswer': {'@type': 'Answer', 'text': r}}
            for p, r in preguntas
        ],
    }


def inyectar_head(html, inyecciones):
    """inserta html extra antes de </head> — jamas rompe si no hay head"""
    if '</head>' not in html:
        return html
    return html.replace('</head>', ''.join(inyecciones) + '</head>', 1)


def instalar_cache_estaticos(app, dias=30):
    """cache agresivo para estaticos versionados — la app sigue offline first:
    todo asset es local, el navegador lo guarda y la segunda visita no descarga nada.
    las imagenes subidas por usuarios caducan en 1 dia por si se reemplazan."""
    segundos = dias * 86400

    @app.after_request
    def _cache_estaticos(respuesta):
        try:
            ruta = getattr(__import__('flask').request, 'path', '') or ''
            if ruta.startswith('/static/uploads/'):
                respuesta.headers['Cache-Control'] = 'public, max-age=86400'
            elif ruta.startswith('/static/') and respuesta.status_code == 200:
                # sw.js y manifest jamas se congelan — controlan la actualizacion misma
                if ruta.endswith(('sw.js', 'manifest.json', 'pwa.js')):
                    respuesta.headers['Cache-Control'] = 'no-cache'
                else:
                    respuesta.headers['Cache-Control'] = 'public, max-age=' + str(segundos) + ', immutable'
        except Exception:
            pass
        return respuesta


def instalar_inyeccion_seo(app, proveedor):
    """middleware aditivo: por cada respuesta html pregunta al proveedor que
    esquemas y metas lleva esa ruta y los inyecta antes de </head>.
    el proveedor devuelve lista de strings html (ld_json + metas) o None."""

    @app.after_request
    def _inyectar_seo(respuesta):
        try:
            from flask import request
            if respuesta.status_code != 200 or not request.method == 'GET':
                return respuesta
            tipo = respuesta.content_type or ''
            if 'text/html' not in tipo:
                return respuesta
            if getattr(respuesta, 'is_streamed', False):
                return respuesta
            inyecciones = proveedor(request.path)
            if not inyecciones:
                return respuesta
            html = respuesta.get_data(as_text=True)
            respuesta.set_data(inyectar_head(html, inyecciones))
            respuesta.headers['Content-Length'] = str(len(respuesta.get_data()))
        except Exception:
            pass
        return respuesta
