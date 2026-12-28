# -*- coding: utf-8 -*-
# seo_paginas.py — seo programatico de kabita.top (orden literal 2026-12-21)
# capa aditiva: rutas /cr/... de aterrizaje, sitemap.xml, robots.txt y la
# inyeccion de esquemas en las paginas de propiedad. nada existente se toca.
from flask import Blueprint, render_template, request, Response, abort

from seo_nucleo import (slugify, ld_json, esquema_breadcrumb, esquema_alojamiento,
                        esquema_lista, esquema_faq)
from seo_datos import (propiedades_visibles, propiedad_por_slug, arbol_ubicaciones,
                       tipos_en_zona, amenidades_en_zona, filtrar_por_amenidad,
                       resumen_precios, MINIMO_INDEXABLE)

seo = Blueprint('seo', __name__)

BASE = 'https://kabita.top'


def _base_url():
    return 'https://' + (request.host or 'kabita.top')


def _url_prop(prop):
    return '/c/' + prop['slug'] if prop.get('slug') else '/estancia/' + str(prop['id'])


def _resuelve_zona(provincia, zona):
    """las urls van en slug — hay que encontrar el nombre real en la base"""
    arbol = arbol_ubicaciones()
    prov_real = next((p for p in arbol if slugify(p) == provincia), None)
    if not prov_real:
        return None, None
    if zona is None:
        return prov_real, None
    zona_real = next((c for c in arbol.get(prov_real, {}) if slugify(c) == zona), None)
    return prov_real, zona_real


def _resuelve_tipo(provincia, canton, slug_tipo):
    for tipo, n in tipos_en_zona(provincia, canton):
        if slugify(tipo or 'estancia') == slug_tipo:
            return tipo
    return None


def _pagina(titulo, descripcion, propiedades, pasos, faqs, enlaces, canonico, subtitulo=''):
    """render de una landing programatica con sus esquemas y reglas anti-canibalismo"""
    base = _base_url()
    indexable = len(propiedades) >= MINIMO_INDEXABLE
    elementos = [{'nombre': p['nombre'], 'url': base + _url_prop(p), 'precio': p.get('precio_crc')}
                 for p in propiedades[:60]]
    esquemas = [
        esquema_breadcrumb(pasos, base),
        esquema_lista(titulo, base + canonico, elementos),
    ]
    if faqs:
        esquemas.append(esquema_faq(faqs))
    resumen = resumen_precios(propiedades)
    return render_template(
        'seo_landing.html', titulo=titulo, subtitulo=subtitulo, descripcion=descripcion,
        propiedades=propiedades, esquemas=[ld_json(e) for e in esquemas], faqs=faqs,
        indexable=indexable, canonico=base + canonico, enlaces=enlaces,
        resumen=resumen, url_prop=_url_prop, total=len(propiedades))


@seo.route('/cr')
def seo_pais():
    arbol = arbol_ubicaciones()
    props = propiedades_visibles(limite=12)
    titulo = 'Alojamientos en Costa Rica — Kábita'
    enlaces = [{'nombre': p, 'url': '/cr/' + slugify(p), 'detalle': str(sum(z.values())) + ' alojamientos'}
               for p, z in sorted(arbol.items())]
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr')]
    faqs = [('¿Qué es Kábita?', 'Kábita es la plataforma costarricense de alojamientos donde reservás '
             'directamente con el anfitrión — tierra de alojamientos, sin intermediarios.')]
    return _pagina(titulo, 'Todas las provincias de Costa Rica con cabinas, hoteles y estancias '
                   'verificadas — reservación directa en Kábita.',
                   props, pasos, faqs, enlaces, '/cr', subtitulo='Tierra de alojamientos')


@seo.route('/cr/<provincia>')
def seo_provincia(provincia):
    prov_real, _ = _resuelve_zona(provincia, None)
    if not prov_real:
        abort(404)
    props = propiedades_visibles(provincia=prov_real)
    arbol = arbol_ubicaciones()
    zonas = sorted(arbol.get(prov_real, {}).items())
    titulo = 'Alojamientos en ' + prov_real + ', Costa Rica'
    faqs = _faqs_zona(prov_real, None, props)
    enlaces = [{'nombre': c, 'url': '/cr/' + slugify(prov_real) + '/' + slugify(c), 'detalle': str(n) + ' alojamientos'}
               for c, n in zonas]
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr'), (prov_real, '/cr/' + slugify(prov_real))]
    return _pagina(titulo, 'Encontrá cabinas, hoteles y estancias verificadas en ' + prov_real +
                   '. Precios reales, reservación directa con el anfitrión y sin intermediarios.',
                   props, pasos, faqs, enlaces, '/cr/' + slugify(prov_real),
                   subtitulo=str(len(props)) + ' alojamientos verificados en la provincia')


@seo.route('/cr/<provincia>/<zona>')
def seo_zona(provincia, zona):
    prov_real, zona_real = _resuelve_zona(provincia, zona)
    if not prov_real or not zona_real:
        abort(404)
    props = propiedades_visibles(provincia=prov_real, canton=zona_real)
    titulo = 'Alojamientos en ' + zona_real + ', ' + prov_real
    faqs = _faqs_zona(zona_real, prov_real, props)
    enlaces = [{'nombre': (tipo or 'Estancias'), 'url': '/cr/' + provincia + '/' + zona + '/' + slugify(tipo or 'estancia'),
                'detalle': str(n) + ' disponibles'}
               for tipo, n in tipos_en_zona(prov_real, zona_real)]
    amenidades = amenidades_en_zona(prov_real, zona_real)
    enlaces += [{'nombre': 'Con ' + a['nombre'], 'url': '/cr/' + provincia + '/' + zona + '/con-' + slug_am,
                 'detalle': str(a['n']) + ' alojamientos'}
                for slug_am, a in sorted(amenidades.items(), key=lambda x: -x[1]['n'])[:8]]
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr'), (prov_real, '/cr/' + provincia),
             (zona_real, '/cr/' + provincia + '/' + zona)]
    return _pagina(titulo, 'Cabinas, hoteles y alojamientos en ' + zona_real + ', ' + prov_real +
                   ' — compará precios reales y reservá directo con el anfitrión.',
                   props, pasos, faqs, enlaces, '/cr/' + provincia + '/' + zona,
                   subtitulo=str(len(props)) + ' alojamientos en la zona')


@seo.route('/cr/<provincia>/<zona>/<slug_tipo>')
def seo_tipo_o_amenidad(provincia, zona, slug_tipo):
    prov_real, zona_real = _resuelve_zona(provincia, zona)
    if not prov_real or not zona_real:
        abort(404)
    if slug_tipo.startswith('con-'):
        return _landing_amenidad(provincia, zona, prov_real, zona_real, slug_tipo[4:])
    tipo_real = _resuelve_tipo(prov_real, zona_real, slug_tipo)
    if not tipo_real:
        abort(404)
    props = propiedades_visibles(provincia=prov_real, canton=zona_real, tipo=tipo_real)
    titulo = (tipo_real or 'Alojamientos') + ' en ' + zona_real + ', ' + prov_real
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr'), (prov_real, '/cr/' + provincia),
             (zona_real, '/cr/' + provincia + '/' + zona),
             (tipo_real, '/cr/' + provincia + '/' + zona + '/' + slug_tipo)]
    faqs = _faqs_zona(zona_real, prov_real, props, tipo_real)
    enlaces = [{'nombre': 'Todos los alojamientos en ' + zona_real, 'url': '/cr/' + provincia + '/' + zona,
                'detalle': 'zona completa'}]
    return _pagina(titulo, tipo_real + ' en ' + zona_real + ' — reservá directo, sin intermediarios, '
                   'con precios en colones y confirmación inmediata.',
                   props, pasos, faqs, enlaces, '/cr/' + provincia + '/' + zona + '/' + slug_tipo,
                   subtitulo=str(len(props)) + ' en la zona')


def _landing_amenidad(provincia, zona, prov_real, zona_real, slug_amenidad):
    amenidades = amenidades_en_zona(prov_real, zona_real)
    info = amenidades.get(slug_amenidad)
    if not info:
        abort(404)
    todos = propiedades_visibles(provincia=prov_real, canton=zona_real)
    props = filtrar_por_amenidad(todos, slug_amenidad)
    nombre_am = info['nombre']
    titulo = 'Alojamientos con ' + nombre_am + ' en ' + zona_real + ', ' + prov_real
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr'), (prov_real, '/cr/' + provincia),
             (zona_real, '/cr/' + provincia + '/' + zona),
             ('Con ' + nombre_am, '/cr/' + provincia + '/' + zona + '/con-' + slug_amenidad)]
    faqs = [('¿Qué alojamientos de ' + zona_real + ' tienen ' + nombre_am + '?',
             'En Kábita hay ' + str(len(props)) + ' alojamientos con ' + nombre_am + ' en ' + zona_real +
             ', todos con reservación directa.')]
    enlaces = [{'nombre': 'Todos los alojamientos en ' + zona_real, 'url': '/cr/' + provincia + '/' + zona,
                'detalle': 'zona completa'}]
    return _pagina(titulo, 'Encontrá alojamientos con ' + nombre_am + ' en ' + zona_real +
                   ' — compará y reservá directo con el anfitrión.',
                   props, pasos, faqs, enlaces, '/cr/' + provincia + '/' + zona + '/con-' + slug_amenidad,
                   subtitulo=str(len(props)) + ' con ' + nombre_am)


def _faqs_zona(nombre_zona, provincia, props, tipo=None):
    resumen = resumen_precios(props)
    faqs = []
    if resumen:
        faqs.append(('¿Cuánto cuesta hospedarse en ' + nombre_zona + '?',
                     'Los precios van de ₡' + f"{resumen['min']:,}".replace(',', '.') + ' a ₡' +
                     f"{resumen['max']:,}".replace(',', '.') + ' por noche en ' + nombre_zona + '.'))
    faqs.append(('¿Cómo reservo un alojamiento en ' + nombre_zona + '?',
                 'En Kábita reservás directamente con el anfitrión: elegís fechas, confirmás y '
                 'recibís el comprobante al instante, sin intermediarios ni comisiones ocultas.'))
    if tipo:
        faqs.append(('¿Hay ' + tipo.lower() + ' disponibles en ' + nombre_zona + '?',
                     'Sí — actualmente hay ' + str(len(props)) + ' opciones de ' + tipo.lower() +
                     ' verificadas en la zona.'))
    return faqs


@seo.route('/google<hash_verif>.html')
def verificacion_google(hash_verif):
    # archivos de verificacion de search console — viven en la raiz del proyecto
    import os
    from flask import send_from_directory
    nombre = 'google' + hash_verif + '.html'
    raiz = os.path.dirname(os.path.abspath(__file__))
    if os.path.exists(os.path.join(raiz, nombre)):
        return send_from_directory(raiz, nombre)
    abort(404)


@seo.route('/sitemap.xml')
def sitemap():
    base = _base_url()
    urls = [base + '/', base + '/cr']
    arbol = arbol_ubicaciones()
    for prov, zonas in arbol.items():
        urls.append(base + '/cr/' + slugify(prov))
        for canton, n in zonas.items():
            urls.append(base + '/cr/' + slugify(prov) + '/' + slugify(canton))
            if n >= MINIMO_INDEXABLE:
                for tipo, nt in tipos_en_zona(prov, canton):
                    if nt >= MINIMO_INDEXABLE:
                        urls.append(base + '/cr/' + slugify(prov) + '/' + slugify(canton) + '/' + slugify(tipo or 'estancia'))
                for slug_am, a in amenidades_en_zona(prov, canton).items():
                    if a['n'] >= MINIMO_INDEXABLE:
                        urls.append(base + '/cr/' + slugify(prov) + '/' + slugify(canton) + '/con-' + slug_am)
    for prop in propiedades_visibles(limite=500):
        urls.append(base + _url_prop(prop))
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    xml += ''.join('  <url><loc>' + u + '</loc></url>\n' for u in urls)
    xml += '</urlset>'
    return Response(xml, content_type='application/xml')


@seo.route('/robots.txt')
def robots():
    txt = ('User-agent: *\nAllow: /\nDisallow: /perfil\nDisallow: /correos\nDisallow: /administrar/\n'
           'Disallow: /panel\nDisallow: /registro\n\nSitemap: ' + _base_url() + '/sitemap.xml\n')
    return Response(txt, content_type='text/plain')


def proveedor_seo(ruta):
    """traduce rutas existentes a esquemas — se inyectan sin tocar las plantillas.
    hoy cubre las fichas /c/<slug>; las landings /cr ya traen los suyos en el template."""
    if not ruta.startswith('/c/'):
        return None
    slug = ruta[3:].strip('/')
    prop = propiedad_por_slug(slug)
    if not prop:
        return None
    base = BASE
    imagen = None
    if prop['fotos_lista']:
        foto = prop['fotos_lista'][0]
        imagen = base + '/static/uploads/' + foto if not foto.startswith('http') else foto
    esq_aloj = esquema_alojamiento(
        prop['nombre'], prop.get('descripcion'), base + ruta, imagen=imagen,
        direccion=prop.get('direccion'), lat=prop.get('lat'), lng=prop.get('lng'),
        precio=prop.get('precio_crc'), telefono=prop.get('telefono'), capacidad=prop.get('capacidad'))
    pasos = [('Inicio', '/'), ('Costa Rica', '/cr')]
    if prop.get('provincia'):
        pasos.append((prop['provincia'], '/cr/' + slugify(prop['provincia'])))
    if prop.get('canton') and prop.get('provincia'):
        pasos.append((prop['canton'], '/cr/' + slugify(prop['provincia']) + '/' + slugify(prop['canton'])))
    pasos.append((prop['nombre'], ruta))
    descripcion = (prop.get('descripcion') or '')[:160] or (
        prop['nombre'] + ' en ' + (prop.get('canton') or prop.get('provincia') or 'Costa Rica') +
        ' — reservá directo en Kábita.')
    return [
        ld_json(esq_aloj),
        ld_json(esquema_breadcrumb(pasos, base)),
        '<meta name="description" content="' + descripcion.replace('"', '&quot;') + '">',
    ]


def instalar_seo(app):
    """cableado completo del seo en una sola llamada — capa aditiva total"""
    try:
        from seo_nucleo import instalar_cache_estaticos, instalar_inyeccion_seo
        app.register_blueprint(seo)
        instalar_cache_estaticos(app)
        instalar_inyeccion_seo(app, proveedor_seo)
    except Exception:
        pass
