# configuracion global del sitio — valores ajustables por superusuarios
import json, os, threading

_ARCHIVO = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'configuracion.json')
_candado = threading.Lock()

DEFECTOS = {
    'economico_tope': 15000,
}

def leer_config():
    try:
        with open(_ARCHIVO, encoding='utf-8') as f:
            datos = json.load(f)
    except Exception:
        datos = {}
    salida = dict(DEFECTOS)
    for k in DEFECTOS:
        if k in datos:
            salida[k] = datos[k]
    return salida

def guardar_config(cambios):
    with _candado:
        datos = leer_config()
        for k, v in cambios.items():
            if k in DEFECTOS:
                datos[k] = v
        tmp = _ARCHIVO + '.tmp'
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(datos, f, ensure_ascii=False, indent=1)
        os.replace(tmp, _ARCHIVO)
    return leer_config()
