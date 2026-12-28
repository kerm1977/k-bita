# ============================================================================
# VOZ IDIOMA — el vocabulario completo del modulo Ojos. Une los archivos de
# cada provincia con el lenguaje comun y arma la semilla que whisper usa para
# reconocer mejor. Para agregar palabras: tocar el archivo de la provincia.
# ============================================================================
from .comun import COMANDOS, TIPOS, ACCESIBILIDAD, FRASES_GUIA
from .correcciones import corregir, normalizar
from . import (san_jose, alajuela, cartago, heredia, guanacaste, puntarenas,
               limon)

_PROVINCIAS = [san_jose, alajuela, cartago, heredia, guanacaste, puntarenas,
               limon]


def vocabulario():
    """semilla de whisper: todas las palabras que el sistema conoce, en una
    sola frase — whisper la usa para preferir estos terminos al escuchar"""
    partes = ['Kábita, estancias de Costa Rica.']
    partes.append('Comandos: ' + ', '.join(COMANDOS) + '.')
    partes.append('Alojamientos: ' + ', '.join(TIPOS) + '.')
    partes.append('Accesibilidad: ' + ', '.join(ACCESIBILIDAD) + '.')
    for prov in _PROVINCIAS:
        partes.append(', '.join(prov.PALABRAS) + '.')
    return ' '.join(partes)


def agregar_lugares_vivos(con):
    """los nombres reales de las estancias registradas tambien entran a la
    semilla — asi el sistema aprende solo cada vez que alguien se registra.
    con: conexion sqlite abierta; si falla, no pasa nada"""
    try:
        filas = con.execute('SELECT nombre, canton FROM propiedades').fetchall()
        extras = []
        for fila in filas:
            if fila[0]:
                extras.append(fila[0])
            if fila[1]:
                extras.append(fila[1])
        if extras:
            return ' Estancias: ' + ', '.join(sorted(set(extras))) + '.'
    except Exception:
        pass
    return ''
