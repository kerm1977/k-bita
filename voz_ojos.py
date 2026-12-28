# ============================================================================
# VOZ OJOS — el servidor escucha por las personas ciegas (orden 2026-12-22)
# Whisper open source corriendo en el propio servidor: el telefono graba el
# audio, lo sube aqui y el texto vuelve. No depende de Google ni del navegador
# — funciona hasta en iPhone. El modelo se carga perezoso y se descarga de la
# memoria tras un rato sin uso para caber en la maquina de 512MB.
# BLINDAJE: este modulo es de las personas ciegas — nunca degradarlo.
# ============================================================================
import os
import time
import threading
import tempfile
from flask import Blueprint, request, jsonify

voz = Blueprint('voz', __name__)

import voz_idioma

_semilla_cache = None
_semilla_cuando = 0


def _semilla():
    """vocabulario completo: provincias en archivos separados + nombres
    vivos de las estancias registradas — se recalcula cada 10 minutos"""
    global _semilla_cache, _semilla_cuando
    ahora = time.time()
    if _semilla_cache and ahora - _semilla_cuando < 600:
        return _semilla_cache
    texto = voz_idioma.vocabulario()
    try:
        import basedatos
        con = basedatos.db()
        texto += voz_idioma.agregar_lugares_vivos(con)
        con.close()
    except Exception:
        pass
    _semilla_cache = texto
    _semilla_cuando = ahora
    return texto


_modelo = None
_ultimo_uso = 0
_candado = threading.Lock()
SEGUNDOS_OCIOSO = 180


def _descargar_si_ocioso():
    # si el modelo lleva 3 minutos sin usarse, lo soltamos de la memoria —
    # la maquina es pequena y la voz se usa a rachas
    global _modelo
    with _candado:
        if _modelo is not None and time.time() - _ultimo_uso > SEGUNDOS_OCIOSO:
            del _modelo
            _modelo = None
            import gc
            gc.collect()


def _cargar_modelo():
    global _modelo, _ultimo_uso
    with _candado:
        _ultimo_uso = time.time()
        if _modelo is None:
            from faster_whisper import WhisperModel
            _modelo = WhisperModel('base', device='cpu', compute_type='int8')
        return _modelo


def _vigilante():
    while True:
        time.sleep(60)
        try:
            _descargar_si_ocioso()
        except Exception:
            pass


_hilo = threading.Thread(target=_vigilante, daemon=True)
_hilo.start()


@voz.route('/api/voz/transcribir', methods=['POST'])
def transcribir():
    """recibe el audio grabado en el telefono (webm/opus de MediaRecorder o
    mp4/aac de Safari) y devuelve el texto entendido en espanol"""
    archivo = request.files.get('audio')
    if not archivo:
        return jsonify({'ok': False, 'error': 'no llegó audio'}), 400
    bruto = archivo.read()
    if len(bruto) < 200:
        return jsonify({'ok': False, 'error': 'audio vacío', 'texto': ''})
    if len(bruto) > 8 * 1024 * 1024:
        return jsonify({'ok': False, 'error': 'audio demasiado largo'}), 413
    sufijo = '.webm'
    tipo = (archivo.mimetype or '').lower()
    if 'mp4' in tipo or 'aac' in tipo:
        sufijo = '.mp4'
    elif 'ogg' in tipo:
        sufijo = '.ogg'
    tmp = tempfile.NamedTemporaryFile(delete=False, suffix=sufijo)
    try:
        tmp.write(bruto)
        tmp.close()
        modelo = _cargar_modelo()
        segmentos, _info = modelo.transcribe(
            tmp.name, language='es', beam_size=2,
            initial_prompt=_semilla(),
            vad_filter=True,
            vad_parameters={'min_silence_duration_ms': 400})
        # filtro de confianza: segmentos que whisper mismo sabe que no entendio
        # (o que casi seguro son silencio/ruido) se botan — el ruido ya no
        # inventa palabras que confunden a la persona ciega
        buenos = []
        for s in segmentos:
            if getattr(s, 'no_speech_prob', 0) > 0.6:
                continue
            if getattr(s, 'avg_logprob', 0) < -1.0:
                continue
            buenos.append(s.text)
        crudo = ' '.join(buenos).strip()
        texto = voz_idioma.corregir(crudo)
        return jsonify({'ok': True, 'texto': texto, 'crudo': crudo})
    except Exception as e:
        return jsonify({'ok': False, 'error': 'no pude entender el audio',
                        'detalle': str(e)[:120], 'texto': ''})
    finally:
        try:
            os.unlink(tmp.name)
        except Exception:
            pass


@voz.route('/api/voz/diccionario')
def diccionario():
    """cuantas frases humanizadas entiende el sistema — nacen por combinacion
    de plantillas x provincias x cantones x tipos x necesidades x tiempos x
    personas; cada combinacion es una frase real que la gente dice"""
    from voz_idioma.diccionario import contar_frases, ejemplo_frases
    return jsonify({'ok': True, 'frases_humanizadas': contar_frases(),
                    'ejemplos': ejemplo_frases(10)})


@voz.route('/api/voz/estado')
def estado():
    """salud del modulo — dice si el motor esta instalado y listo"""
    try:
        import faster_whisper  # noqa: F401
        return jsonify({'ok': True, 'motor': 'whisper base int8',
                        'modelo_cargado': _modelo is not None})
    except Exception as e:
        return jsonify({'ok': False, 'error': str(e)[:120]})
