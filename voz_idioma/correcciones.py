# ============================================================================
# CORRECTOR DE PALABRAS MAL ESCUCHADAS — whisper tiny a veces oye "cuana
# caste" por Guanacaste. Aqui vive el diccionario de errores conocidos y la
# funcion que limpia el texto antes de que el sistema lo use. Cada error real
# que se descubra se agrega abajo y el sistema mejora para siempre.
# ============================================================================
import re
import unicodedata

# errores confirmados -> lo que quiso decir la persona (en minusculas y sin
# tildes porque el texto ya llega normalizado)
ERRORES = {
    'cuana caste': 'guanacaste',
    'cuana casteh': 'guanacaste',
    'guana caste': 'guanacaste',
    'guanaste': 'guanacaste',
    'edal inicio': 'inicio',
    'nicio': 'inicio',
    'cuan acaste': 'guanacaste',
    'cuanacaste': 'guanacaste',
    'cuán acaste': 'guanacaste',
    'guanacastec': 'guanacaste',
    'dalinicio': 'inicio',
    'buscarote': 'buscar',
    'buscaron': 'buscar',
    'buscando': 'buscar',
    'buscaro': 'buscar',
    'nacio': 'inicio',
    'hidale': 'inicio',
    'inisi': 'inicio',
    'vuscas': 'buscar',
    'y da el inicio': 'inicio',
    'ida inicio': 'inicio',
    'punta arenas': 'puntarenas',
    'punta rena': 'puntarenas',
    'puntarena': 'puntarenas',
    'san joseh': 'san jose',
    'ere dia': 'heredia',
    'edia': 'heredia',
    'la juela': 'alajuela',
    'bajo sol': 'bajo el sol',
    'cabinas': 'cabina',
    'cavina': 'cabina',
    'cavinas': 'cabina',
    'otele': 'hotel',
    'oteles': 'hotel',
    'lamping': 'glamping',
    'hostel': 'hostal',
    'cierta de ruedas': 'silla de ruedas',
    'silla de rueda': 'silla de ruedas',
    'sillas de ruedas': 'silla de ruedas',
}


def sin_tildes(texto):
    return ''.join(c for c in unicodedata.normalize('NFD', texto)
                   if unicodedata.category(c) != 'Mn')


def normalizar(texto):
    t = sin_tildes((texto or '').lower().strip())
    t = re.sub(r'[.,;:!?¿¡()\[\]"]', ' ', t)
    t = re.sub(r'\s+', ' ', t).strip()
    return t


def corregir(texto):
    """reemplaza errores conocidos dentro del texto normalizado en UNA sola
    pasada — asi un reemplazo nunca vuelve a caer en otra regla (ruedass)"""
    t = normalizar(texto)
    if not ERRORES:
        return t
    claves = sorted(ERRORES, key=len, reverse=True)
    patron = re.compile(r'\b(' + '|'.join(re.escape(k) for k in claves) + r')\b')
    return patron.sub(lambda m: ERRORES[m.group(0)], t)
