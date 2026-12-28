# chat por http — el mismo bot de siempre sin conexiones abiertas:
# el visitante pregunta, el servidor responde al instante y nada queda
# secuestrando al servidor (orden rendimiento 2026-12-19)
import time
from flask import Blueprint, jsonify, request, session as sesion_flask

chat_http = Blueprint('chat_http', __name__)

@chat_http.post('/api/chat/enviar')
def enviar_chat():
    datos = request.get_json(silent=True) or {}
    texto = (datos.get('texto') or '').strip()[:500]
    if not texto:
        return jsonify(error='texto vacio'), 400
    contacto = (datos.get('contacto') or '').strip()[:120]
    # el chat NO contesta bots — es canal directo: recibe, confirma y deposita
    # en la bandeja de los superusuarios, que responden desde el correo interno
    respuesta = ('Tu mensaje ya llegó a la administración de Kábita — te respondemos '
                 'directamente por acá o a tu contacto en cuanto lo leamos.')
    # quien escribe sin cuenta tiene que dejar correo o telefono para que le respondamos (orden literal 2026-12-21)
    if not sesion_flask.get('usuario') and not contacto:
        return jsonify(respuesta=respuesta, en_linea=False, pide_contacto=True)
    # avisa a los superusuarios que llego un mensaje — notificacion interna y correo (orden 2026-12-21)
    try:
        from api_base import SUPERUSUARIOS
        from motor_db import conexion_nucleo, inicializar
        inicializar()
        con = conexion_nucleo()
        quien = sesion_flask.get('usuario') or contacto or 'un visitante sin cuenta'
        aviso = quien + ' escribió en consultas en vivo: "' + texto[:120] + '"'
        for correo_super in SUPERUSUARIOS:
            con.execute('INSERT INTO notificaciones (usuario, tipo, texto, momento) VALUES (?,?,?,?)',
                        (correo_super, 'consulta', aviso, int(time.time())))
        con.commit()
        en_linea = 0
        try:
            from chat_presencia import supers_en_linea, avisar_supers
            en_linea = supers_en_linea()
            if en_linea:
                avisar_supers('consulta_nueva', {
                    'de': quien, 'texto': texto[:200],
                    'soporte': texto.startswith('CONSOLA')})
        except Exception:
            en_linea = 0
        # el correo externo SIEMPRE sale — es el respaldo permanente aunque el
        # mensaje ya haya llegado al instante por socket (orden literal 2026-12-21)
        try:
            from correo import aviso_notificacion
            for correo_super in SUPERUSUARIOS:
                aviso_notificacion(correo_super, aviso)
        except Exception:
            pass
        # y el mensaje entra a la bandeja de recibidos de cada super (etapa 2 — orden 2026-12-21)
        try:
            from correos import insertar_correo
            for correo_super in SUPERUSUARIOS:
                cuerpo_correo = texto if sesion_flask.get('usuario') else texto + '\n\n— contacto para responderle: ' + contacto
                es_consola = texto.startswith('CONSOLA')
                asunto_corr = 'Soporte técnico — consola' if es_consola else 'Consulta en vivo'
                insertar_correo(quien, correo_super, asunto_corr, cuerpo_correo, con_email=False,
                                etiqueta='soporte' if es_consola else '')
        except Exception:
            pass
    except Exception:
        pass
    # historial persistente solo para usuarios con sesion — invitados volatil
    try:
        if sesion_flask.get('usuario'):
            from acceso_db import conexion_consultas
            import json as js
            conexion_consultas().execute(
                'INSERT INTO eventos (tipo, detalle, momento) VALUES (?,?,?)',
                ('chat_historial', js.dumps({'usuario': sesion_flask['usuario'],
                    'mensajes': [{'de': 'visitante', 'texto': texto}, {'de': 'bot', 'texto': respuesta}]},
                    ensure_ascii=False), int(time.time())))
            conexion_consultas().commit()
    except Exception:
        pass
    return jsonify(respuesta=respuesta, en_linea=False)

@chat_http.post('/api/chat/adjunto')
def adjunto_chat():
    # los adjuntos no viajan al bot — solo confirmacion honesta
    return jsonify(respuesta='Recibi tu archivo — si necesitas enviarnos documentos o fotos, '
                             'hacelo directo por WhatsApp: https://wa.me/50686227500')
