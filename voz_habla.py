# ============================================================================
# VOZ HABLA — la voz del sitio deja de ser prestada (orden 2026-12-22)
# Piper open source genera una voz humana en espanol dentro del propio
# servidor: ya no dependemos de la voz de google del telefono — suena igual
# de humana en cualquier aparato. el modelo se carga perezoso y se duerme
# cuando no se usa, para convivir con whisper en la maquina pequena.
# BLINDAJE: esta voz es de las personas ciegas — nunca degradarla.
# ============================================================================
import os
import io
import time
import wave
import threading
from flask import Blueprint, request, jsonify, Response

habla = Blueprint('habla', __name__)

MODELO_RUTA = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                           'voz_piper.onnx')

_voz = None
_ultimo_uso = 0
_candado = threading.Lock()
SEGUNDOS_OCIOSO = 120


def _descargar_si_ocioso():
    global _voz
    with _candado:
        if _voz is not None and time.time() - _ultimo_uso > SEGUNDOS_OCIOSO:
            del _voz
            _voz = None
            import gc
            gc.collect()


def _cargar_voz():
    global _voz, _ultimo_uso
    with _candado:
        _ultimo_uso = time.time()
        if _voz is None:
            if not os.path.exists(MODELO_RUTA):
                return None
            from piper import PiperVoice
            _voz = PiperVoice.load(MODELO_RUTA)
        return _voz


def _vigilante():
    while True:
        time.sleep(60)
        try:
            _descargar_si_ocioso()
        except Exception:
            pass


_hilo = threading.Thread(target=_vigilante, daemon=True)
_hilo.start()


@habla.route('/api/voz/hablar', methods=['POST'])
def hablar():
    """recibe texto y devuelve la voz humana en audio wav — si el motor no
    esta disponible contesta ok:false y el navegador usa su voz de respaldo"""
    datos = request.get_json(force=True, silent=True) or {}
    texto = (datos.get('texto') or '').strip()
    if not texto:
        return jsonify({'ok': False, 'error': 'sin texto'}), 400
    if len(texto) > 600:
        texto = texto[:600]
    try:
        voz = _cargar_voz()
    except Exception as e:
        return jsonify({'ok': False, 'error': 'motor no disponible',
                        'detalle': str(e)[:100]})
    if voz is None:
        return jsonify({'ok': False, 'error': 'voz no instalada'})
    try:
        with _candado:
            _ultimo_uso = time.time()
            memoria = io.BytesIO()
            with wave.open(memoria, 'wb') as archivo:
                voz.synthesize_wav(texto, archivo)
        memoria.seek(0)
        return Response(memoria.read(), mimetype='audio/wav',
                        headers={'Cache-Control': 'no-cache'})
    except Exception as e:
        return jsonify({'ok': False, 'error': 'no pude hablar',
                        'detalle': str(e)[:100]})


@habla.route('/api/voz/habla-estado')
def habla_estado():
    instalada = os.path.exists(MODELO_RUTA)
    try:
        import piper  # noqa: F401
        motor = True
    except Exception:
        motor = False
    return jsonify({'ok': instalada and motor, 'voz_instalada': instalada,
                    'motor': motor, 'cargada': _voz is not None})
