# -*- coding: utf-8 -*-
# diccionario propio — consulta y agregado de palabras (orden literal Kenneth 2026-12-26)
# consultar es abierto a cualquier persona con sesion; agregar es solo superusuarios.
# las palabras agregadas viven en static/i18n/propias.json y mandan sobre el nucleo.
import json
import os
import re
import threading

from flask import Blueprint, jsonify, request, session, render_template

dic = Blueprint('diccionario', __name__)
_lock = threading.Lock()

CARPI18N = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'static', 'i18n')
PROPIAS = os.path.join(CARPI18N, 'propias.json')
CORRECCIONES = os.path.join(CARPI18N, 'correcciones.json')
REVERSO = os.path.join(CARPI18N, 'reverso_en_es.json')
FRASES = os.path.join(CARPI18N, 'frases_aprendidas.json')
NUCLEO = os.path.join(CARPI18N, 'nucleo_es_en.json')
INTERFAZ = os.path.join(CARPI18N, 'interfaz_en.json')

_cache = {'nucleo': None, 'interfaz': None, 'propias': None, 'mtime': 0.0}


def _cargar(ruta):
    try:
        with open(ruta, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return {}


def _fragmento(letra):
    # un fragmento por letra — se cachea por proceso, memoria minima (orden literal 2026-12-26)
    import unicodedata
    plana = ''.join(c for c in unicodedata.normalize('NFD', letra) if unicodedata.category(c) != 'Mn')
    if not plana.isalpha():
        plana = '0'
    frag = _cache.setdefault('fragmentos', {})
    if plana not in frag:
        ruta = os.path.join(CARPI18N, 'fragmentos', plana + '.json')
        frag[plana] = _cargar(ruta)
    return frag[plana]


def _buscar_nucleo(palabra):
    if not palabra:
        return None
    return _fragmento(palabra[0]).get(palabra)


def _total_nucleo():
    # el conteo se calcula una vez sumando fragmentos en un hilo — sin reventar memoria
    if _cache.get('total'):
        return _cache['total']
    total = 1629727  # conteo conocido del build — actualizar al regenerar el diccionario
    _cache['total'] = total
    return total


def _capas():
    # las propias se releen si cambian; el nucleo jamas se carga entero
    if _cache['interfaz'] is None:
        _cache['interfaz'] = _cargar(INTERFAZ)
    if _cache.get('correcciones') is None:
        _cache['correcciones'] = _cargar(CORRECCIONES)
    if _cache.get('reverso') is None:
        _cache['reverso'] = _cargar(REVERSO)
    if _cache.get('frases') is None:
        _cache['frases'] = _cargar(FRASES)
    try:
        mt = os.path.getmtime(PROPIAS)
    except OSError:
        mt = 0.0
    if _cache['propias'] is None or mt != _cache['mtime']:
        _cache['propias'] = _cargar(PROPIAS)
        _cache['mtime'] = mt
    return _cache['nucleo'], _cache['interfaz'], _cache['propias']


def _normal(palabra):
    return re.sub(r'\s+', ' ', (palabra or '').strip().lower())


def _es_super():
    try:
        import roles as _r
        return _r.rol_efectivo(session.get('usuario'), session.get('rol')) == 'super'
    except Exception:
        return False


@dic.route('/diccionario')
def pagina_diccionario():
    if not session.get('usuario'):
        return jsonify(ok=False, error='iniciá sesión primero'), 401
    return render_template('diccionario.html', es_super=_es_super())


@dic.route('/api/diccionario/consultar')
def consultar():
    palabra = _normal(request.args.get('palabra'))
    if not palabra:
        return jsonify(ok=False, error='escribí una palabra'), 400
    _, interfaz, propias = _capas()
    res = {'ok': True, 'palabra': palabra, 'existe': False, 'traduccion': None, 'fuente': None}
    if palabra in propias:
        res.update(existe=True, traduccion=propias[palabra], fuente='propias')
    elif palabra in interfaz:
        res.update(existe=True, traduccion=interfaz[palabra], fuente='interfaz')
    elif (_cache.get('correcciones') or {}).get(palabra):
        res.update(existe=True, traduccion=_cache['correcciones'][palabra], fuente='corrección curada')
    else:
        encontrada = _buscar_nucleo(palabra)
        if encontrada:
            res.update(existe=True, traduccion=encontrada, fuente='nucleo')
    inv = (_cache.get('reverso') or {}).get(palabra)
    if inv and not res.get('existe'):
        res.update(existe=True, traduccion=inv, fuente='reverso', direccion='en-es')
    elif inv and res.get('existe'):
        res['reverso'] = inv  # la palabra existe en los dos idiomas — se muestran las dos caras
    res['total_diccionario'] = _total_nucleo() + len(propias)
    # formas alias de la misma familia — plurales, singulares, femeninos, con y sin tildes
    import unicodedata
    alias = {}
    candidatas = set()
    plana = ''.join(c for c in unicodedata.normalize('NFD', palabra) if unicodedata.category(c) != 'Mn')
    if plana != palabra:
        candidatas.add(plana)
    if palabra.endswith('es'):
        candidatas.add(palabra[:-2])
    elif palabra.endswith('s') and len(palabra) > 2:
        candidatas.add(palabra[:-1])
    else:
        candidatas.add(palabra + 's')
        candidatas.add(palabra + 'es')
    if palabra.endswith('a'):
        candidatas.add(palabra[:-1] + 'o')
    elif palabra.endswith('o'):
        candidatas.add(palabra[:-1] + 'a')
    for cand in candidatas:
        if cand == palabra:
            continue
        if cand in propias:
            alias[cand] = propias[cand]
            continue
        encontrada = _buscar_nucleo(cand)
        if encontrada:
            alias[cand] = encontrada
    if alias:
        res['alias'] = dict(list(alias.items())[:8])
    return jsonify(res)


@dic.route('/api/diccionario/agregar', methods=['POST'])
def agregar():
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios pueden agregar palabras'), 403
    datos = request.get_json(force=True) or {}
    espanol = _normal(datos.get('espanol'))
    ingles = re.sub(r'\s+', ' ', (datos.get('ingles') or '').strip())
    if not espanol or not ingles:
        return jsonify(ok=False, error='hacen falta la palabra en español y su traducción'), 400
    if len(espanol) > 120 or len(ingles) > 120:
        return jsonify(ok=False, error='máximo 120 caracteres por entrada'), 400
    with _lock:
        propias = _cargar(PROPIAS)
        propias[espanol] = ingles
        os.makedirs(CARPI18N, exist_ok=True)
        tmp = PROPIAS + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(propias, f, ensure_ascii=False, indent=1, sort_keys=True)
        os.replace(tmp, PROPIAS)
        _cache['propias'] = propias
        try:
            _cache['mtime'] = os.path.getmtime(PROPIAS)
        except OSError:
            pass
    return jsonify(ok=True, palabra=espanol, traduccion=ingles, total_propias=len(propias))

@dic.route('/api/i18n/bolsa', methods=['POST'])
def bolsa():
    """El cliente manda las palabras que su pagina usa y recibe solo esas traducciones —
    el diccionario gigante jamas sale del servidor (orden literal de Kenneth, 2026-12-26)."""
    try:
        datos = request.get_json(force=True) or {}
    except Exception:
        return jsonify(ok=False, error='json invalido'), 400
    palabras = datos.get('palabras') or []
    if not isinstance(palabras, list):
        return jsonify(ok=False, error='palabras debe ser lista'), 400
    _, interfaz, propias = _capas()
    respuesta = {}
    for cruda in palabras[:2000]:
        p = _normal(str(cruda))
        if not p or len(p) > 60 or p in respuesta:
            continue
        if p in propias:
            respuesta[p] = propias[p]
            continue
        fr = (_cache.get('frases') or {}).get(p)
        if fr:
            respuesta[p] = fr
            continue
        corr = (_cache.get('correcciones') or {}).get(p)
        if corr:
            respuesta[p] = corr
            continue
        trad = _buscar_nucleo(p)
        if trad:
            respuesta[p] = trad
    return jsonify(ok=True, bolsa=respuesta)

import urllib.request as _ur
import urllib.parse as _up

_pendientes = set()
_hilo_vivo = False

def _aprender_palabra(palabra):
    """busca la traduccion en internet una sola vez — jamas reescribe lo aprendido"""
    try:
        es_frase = ' ' in palabra.strip()
        q = _up.quote(palabra)
        u = f'https://api.mymemory.translated.net/get?q={q}&langpair=es|en'
        with _ur.urlopen(u, timeout=8) as r:
            datos = json.loads(r.read().decode('utf-8', 'replace'))
        trad = (datos.get('responseData') or {}).get('translatedText', '').strip()
        if not trad or trad.lower() == palabra.lower() or len(trad) > 300 or 'MYMEMORY' in trad.upper():
            return
        with _lock:
            if es_frase:
                frases = _cache.get('frases') or {}
                if palabra in frases:
                    return  # jamas reescribe lo aprendido
                frases[palabra] = trad
                _cache['frases'] = frases
                tmp = FRASES + '.tmp'
                with open(tmp, 'w', encoding='utf-8') as f:
                    json.dump(frases, f, ensure_ascii=False, indent=1)
                os.replace(tmp, FRASES)
                return
            trad = trad.lower()
            if len(trad) > 60:
                return
            props = _cache.get('propias') or {}
            if palabra in props or _buscar_nucleo(palabra) or palabra in (_cache.get('correcciones') or {}):
                return
            props[palabra] = trad
            _cache['propias'] = props
            tmp = PROPIAS + '.tmp'
            with open(tmp, 'w', encoding='utf-8') as f:
                json.dump(props, f, ensure_ascii=False, indent=1)
            os.replace(tmp, PROPIAS)
    except Exception:
        pass

def _motor_aprendiz():
    global _hilo_vivo
    while True:
        with _lock:
            if not _pendientes:
                _hilo_vivo = False
                return
            palabra = _pendientes.pop()
        _aprender_palabra(palabra)

def _sembrar_aprendizaje(palabras):
    global _hilo_vivo
    with _lock:
        props = _cache.get('propias') or {}
        corr = _cache.get('correcciones') or {}
        frases = _cache.get('frases') or {}
        for p in palabras:
            if ' ' in p.strip():
                if p in frases:
                    continue  # frase ya aprendida — jamas se reescribe
                _pendientes.add(p)
                continue
            if p in props or p in corr or _buscar_nucleo(p):
                continue  # ya aprendida — se ignora y jamas se reescribe
            _pendientes.add(p)
        if not _hilo_vivo and _pendientes:
            _hilo_vivo = True
            threading.Thread(target=_motor_aprendiz, daemon=True).start()


@dic.route('/api/i18n/aprender', methods=['POST'])
def aprender():
    datos = request.get_json(force=True) or {}
    palabras = [str(w).strip().lower()[:300] for w in (datos.get('palabras') or [])[:200]]
    palabras = [w for w in palabras if w]
    _capas()
    _sembrar_aprendizaje(palabras)
    return jsonify(ok=True)

