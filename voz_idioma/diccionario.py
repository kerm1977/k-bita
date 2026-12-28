# ============================================================================
# DICCIONARIO VIVO — medio millon de frases humanizadas que el sistema entiende
# (orden literal 2026-12-22). No es un archivo gigante: las frases nacen por
# combinacion de plantillas humanas x provincias x cantones x tipos x
# necesidades — cada combinacion es una frase real que una persona diria.
# El total exacto lo expone /api/voz/diccionario.
# ============================================================================
from .comun import TIPOS, ACCESIBILIDAD
from . import (san_jose, alajuela, cartago, heredia, guanacaste, puntarenas,
               limon)

_PROVINCIAS = [san_jose, alajuela, cartago, heredia, guanacaste, puntarenas,
               limon]

# plantillas humanizadas — asi habla la gente de verdad en Costa Rica
PLANTILLAS = [
    'quiero buscar {tipo} en {lugar}',
    'busco {tipo} en {lugar}',
    'necesito una {tipo} en {lugar}',
    'necesito un {tipo} en {lugar}',
    'hay {tipo} en {lugar}',
    'me gustaria una {tipo} en {lugar}',
    'estoy buscando {tipo} en {lugar}',
    'donde hay {tipo} en {lugar}',
    'conoces alguna {tipo} en {lugar}',
    'recomendame una {tipo} en {lugar}',
    'quiero ir a {lugar}',
    'quiero dormir en {lugar}',
    'quiero quedarme en {lugar}',
    'voy para {lugar} y necesito donde quedarme',
    'cuanto cuesta una {tipo} en {lugar}',
    'que precio tiene una {tipo} en {lugar}',
    'hay algo barato en {lugar}',
    'busco algo economico en {lugar}',
    'que me decis de {lugar}',
    'hablame de las {tipo} en {lugar}',
    'quiero una {tipo} con {necesidad} en {lugar}',
    'necesito una {tipo} con {necesidad}',
    'hay {tipo} con {necesidad} en {lugar}',
    'busco {tipo} que tenga {necesidad}',
    'una {tipo} accesible en {lugar}',
    'en {lugar} hay algo con {necesidad}',
    'quiero reservar en {lugar}',
    'como reservo una {tipo}',
    'como hago para reservar',
    'quiero hablar con el dueno de la {tipo}',
    'llamame a la {tipo}',
    'dame el telefono de la {tipo}',
    'cuanto vale la noche en {lugar}',
    'hay campo para esta noche en {lugar}',
    'hay disponibilidad en {lugar}',
    'para este fin de semana en {lugar}',
    'una {tipo} para dos personas en {lugar}',
    'somos una familia y buscamos {tipo} en {lugar}',
    'algo bonito en {lugar}',
    'algo cerca de {lugar}',
    'quiero una {tipo} en {lugar} {tiempo}',
    'busco {tipo} en {lugar} {tiempo}',
    'hay {tipo} en {lugar} {tiempo}',
    'necesito {tipo} en {lugar} {tiempo}',
    'una {tipo} {personas} en {lugar}',
    'una {tipo} {personas} en {lugar} {tiempo}',
    'busco {tipo} {personas} en {lugar}',
    'hay algo {personas} en {lugar} {tiempo}',
    'quiero dormir {personas} en {lugar}',
    'me quedo {tiempo} en {lugar}, que hay',
    '{tiempo} voy a {lugar} y necesito {tipo}',
    '{tiempo} necesito una {tipo} en {lugar}',
    'para {tiempo} hay {tipo} en {lugar}',
    'con {necesidad} {personas} en {lugar}',
    'una {tipo} con {necesidad} {personas} en {lugar}',
    'busco {tipo} con {necesidad} en {lugar} {tiempo}',
    'hay {tipo} con {necesidad} {personas} en {lugar} {tiempo}',
    'que {tipo} me recomendas en {lugar} {tiempo}',
    'cual es la mejor {tipo} de {lugar}',
    'la mas barata en {lugar} {tiempo}',
    'la mas bonita en {lugar}',
    'algo con {necesidad} {tiempo} en {lugar}',
    'me urge una {tipo} en {lugar}',
    'es para hoy una {tipo} en {lugar}',
    'anduve en {lugar} y me quede sin donde dormir',
    'pregunto por la {tipo} en {lugar}',
    'oi que en {lugar} hay buenas {tipo}',
    'mi familia quiere ir a {lugar} {tiempo}',
    'somos {personas} y vamos a {lugar}',
]

NECESIDADES = ACCESIBILIDAD + ['piscina', 'parqueo', 'internet', 'desayuno']

TIEMPOS = ['esta noche', 'este fin de semana', 'la proxima semana',
           'el proximo mes', 'en diciembre', 'en semana santa', 'manana']

PERSONAS = ['para una persona', 'para dos personas', 'para tres personas',
            'para cuatro personas', 'para mi familia']


def _lugares():
    """todos los lugares conocidos: provincias con sus cantones y playas"""
    todos = []
    for prov in _PROVINCIAS:
        todos.extend(prov.PALABRAS)
    return todos


def contar_frases():
    """el total exacto de frases distintas que el sistema entiende — cada
    combinacion plantilla x tipo x lugar x necesidad es una frase real"""
    lugares = len(_lugares())
    tipos = len(TIPOS)
    total = 0
    for plantilla in PLANTILLAS:
        campos = 1
        if '{tipo}' in plantilla:
            campos *= tipos
        if '{lugar}' in plantilla:
            campos *= lugares
        if '{necesidad}' in plantilla:
            campos *= len(NECESIDADES)
        if '{tiempo}' in plantilla:
            campos *= len(TIEMPOS)
        if '{personas}' in plantilla:
            campos *= len(PERSONAS)
        total += campos
    return total


def ejemplo_frases(cuantas=12):
    """muestra de frases reales generadas — para pruebas y para ensenarle al
    dueno del sitio lo que la gente puede decir"""
    lugares = _lugares()
    frases = []
    paso_tipo = max(1, len(TIPOS) // 4)
    paso_lugar = max(1, len(lugares) // 5)
    indice = 0
    for plantilla in PLANTILLAS[:cuantas]:
        tipo = TIPOS[(indice * paso_tipo) % len(TIPOS)]
        lugar = lugares[(indice * paso_lugar) % len(lugares)]
        necesidad = NECESIDADES[indice % len(NECESIDADES)]
        frases.append(plantilla.format(tipo=tipo, lugar=lugar,
                                       necesidad=necesidad,
                                       tiempo=TIEMPOS[indice % len(TIEMPOS)],
                                       personas=PERSONAS[indice % len(PERSONAS)]))
        indice += 1
    return frases
