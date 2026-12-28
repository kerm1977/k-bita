# actualizacion.py — OTA con canal beta y verificacion SHA-256.
# Extraido de la matriz (Emprendedores) y generalizado por AppFactory.
# Flujo: el dueno publica primero al canal beta (solo superusuarios lo ven),
# lo prueba en su telefono, y si esta bien lo promueve al mundo con un boton.
# El manifiesto lleva el SHA-256 del bundle: el cliente verifica antes de aplicar.
import os, re, json, time, hashlib, zipfile
from flask import Blueprint, jsonify, send_from_directory, session

act = Blueprint('actualizacion', __name__)
DESCARGAS = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'descargas')
NOMBRE_OK = re.compile(r'^[\w.\-]+$')


def es_super():
    return session.get('rol') == 'super'


def manifesto(nombre):
    ruta = os.path.join(DESCARGAS, nombre)
    try:
        with open(ruta, encoding='utf-8') as f:
            datos = json.load(f)
        cambios = datos.get('cambios')
        if not isinstance(cambios, list):
            cambios = []
        return dict(version=str(datos.get('version', '0')),
                    nombre=str(datos.get('nombre', datos.get('version', '0'))),
                    url=str(datos.get('url', '')),
                    checksum=str(datos.get('checksum', '')),
                    apk=str(datos.get('apk', '')),
                    cambios=[str(c)[:300] for c in cambios][:20])
    except (OSError, ValueError, TypeError):
        return dict(version='0', url='', checksum='', apk='', cambios=[])


@act.get('/api/version')
def version_app():
    """Manifiesto publico; los superusuarios ademas ven el canal beta."""
    datos = manifesto('version.json')
    if es_super():
        beta = manifesto('beta.json')
        if beta['version'] != '0':
            datos['beta'] = beta
    return jsonify(datos)


@act.post('/api/version/publicar')
def publicar_version():
    """Solo super: promueve la beta probada al publico — copia atomica."""
    if not es_super():
        return jsonify(error='solo superusuarios'), 403
    origen = os.path.join(DESCARGAS, 'beta.json')
    try:
        with open(origen, 'rb') as f:
            contenido = f.read()
    except OSError:
        return jsonify(error='No hay una actualizacion de prueba pendiente'), 404
    temporal = origen + '.tmp'
    with open(temporal, 'wb') as f:
        f.write(contenido)
    os.replace(temporal, os.path.join(DESCARGAS, 'version.json'))
    return jsonify(manifesto('version.json'))


@act.post('/api/version/revocar')
def revocar_version():
    """Solo super: retira la publicacion del publico y archiva el registro."""
    if not es_super():
        return jsonify(error='solo superusuarios'), 403
    ruta = os.path.join(DESCARGAS, 'version.json')
    try:
        with open(ruta, encoding='utf-8') as f:
            anterior = json.load(f)
    except (OSError, ValueError):
        return jsonify(error='No hay una publicacion activa'), 404
    os.replace(ruta, os.path.join(DESCARGAS, 'version-revocada-{}.json'.format(int(time.time()))))
    return jsonify(ok=True, version=str(anterior.get('version', '')))


@act.get('/descargas/<nombre>')
def descargar(nombre):
    if not NOMBRE_OK.match(nombre):
        return jsonify(error='Nombre invalido'), 400
    return send_from_directory(DESCARGAS, nombre, as_attachment=True)


def sha256_archivo(ruta):
    h = hashlib.sha256()
    with open(ruta, 'rb') as f:
        for bloque in iter(lambda: f.read(65536), b''):
            h.update(bloque)
    return h.hexdigest()


def empaquetar_beta(carpeta_web, version, cambios=None, base_url=''):
    """Utilidad de publicacion (correr en el servidor de la app):
    zipea la carpeta web, calcula su SHA-256 y escribe el manifiesto beta.
    Uso: python actualizacion.py <carpeta_web> <version> ["cambio 1;cambio 2"]"""
    os.makedirs(DESCARGAS, exist_ok=True)
    zipnombre = 'bundle-{}.zip'.format(version)
    zruta = os.path.join(DESCARGAS, zipnombre)
    with zipfile.ZipFile(zruta, 'w', zipfile.ZIP_DEFLATED) as z:
        for raiz, dirs, archivos in os.walk(carpeta_web):
            dirs[:] = [d for d in dirs if d not in ('__pycache__', 'node_modules', '.git')]
            for a in archivos:
                p = os.path.join(raiz, a)
                z.write(p, os.path.relpath(p, carpeta_web))
    datos = dict(version=str(version), nombre=str(version),
                 url=base_url + '/descargas/' + zipnombre,
                 checksum=sha256_archivo(zruta),
                 cambios=(cambios or []), publicado=int(time.time()))
    with open(os.path.join(DESCARGAS, 'beta.json'), 'w', encoding='utf-8') as f:
        json.dump(datos, f, ensure_ascii=False, indent=1)
    return datos


if __name__ == '__main__':
    import sys as _s
    if len(_s.argv) >= 3:
        ch = _s.argv[3].split(';') if len(_s.argv) > 3 else []
        d = empaquetar_beta(_s.argv[1], _s.argv[2], ch)
        print('beta publicada: version', d['version'], '| sha256', d['checksum'][:16] + '...')
    else:
        print('uso: python actualizacion.py <carpeta_web> <version> ["cambios separados por ;"]')
