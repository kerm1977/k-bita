# el minibot del chat — puro, sin dependencias de socketio
# (extraido de chat_socket para que el fallback http no reviente en servidores sin flask_socketio)
SALUDOS = ('hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'saludos', 'hey', 'como estas', 'que tal', 'adios', 'gracias', 'pura vida')

TIPOS_CONOCIDOS = ['cabina', 'cabanas', 'chalé', 'hostal', 'hotel', 'apartamento', 'apartotel', 'glamping', 'camping', 'villa', 'eco-lodge', 'eco lodge', 'bed and breakfast', 'estancia', 'alojamiento']

def _buscar_en_base(t):
    """busca lo que la persona pregunta directo en la base de datos real —
    por nombre de comercio, por tipo, por canton o provincia"""
    try:
        import acceso_db
        props = [p for p in acceso_db.buscar_propiedades(limite=1000)
                 if p.get('estado') not in ('rechazada', 'eliminada', 'bloqueada_temporal')]
    except Exception:
        return None
    if not props:
        return None

    # por nombre — palabras de 4+ letras del mensaje contra los nombres reales
    palabras = [w.strip('.,?!') for w in t.split() if len(w.strip('.,?!')) >= 4]
    coincidencias = []
    for p in props:
        nombre = (p.get('nombre') or '').lower()
        if not nombre:
            continue
        aciertos = sum(1 for w in palabras if w in nombre)
        if aciertos >= 1 and any(w in nombre for w in palabras if len(w) >= 5):
            coincidencias.append(p)
        elif nombre in t or (len(nombre) >= 5 and nombre.split()[0] in t and len(nombre.split()[0]) >= 5):
            coincidencias.append(p)
    coincidencias = list({id(x): x for x in coincidencias}.values())[:3]
    if coincidencias:
        lineas = []
        for p in coincidencias:
            precio = p.get('precio_crc') or 0
            zona = (p.get('canton') or '') + (', ' + p.get('provincia') if p.get('provincia') else '')
            lineas.append(p.get('nombre') + ' — ' + (zona.strip(', ') or 'Costa Rica') +
                          (', desde ₡{:,.0f} la noche'.format(precio) if precio else '') +
                          '. Miralo completo aca: /estancia/' + str(p.get('id')))
        return ('Encontre esto en la plataforma:\n\n' + '\n\n'.join(lineas) +
                '\n\nQueres que te cuente mas de alguno?')

    # por tipo de estancia
    tipo_pedido = next((tp for tp in TIPOS_CONOCIDOS if tp in t), None)
    if tipo_pedido:
        del_tipo = [p for p in props if tipo_pedido.rstrip('s') in (p.get('tipo') or '').lower()]
        if del_tipo:
            lineas = []
            for p in del_tipo[:4]:
                precio = p.get('precio_crc') or 0
                zona = (p.get('canton') or '') + (', ' + p.get('provincia') if p.get('provincia') else '')
                lineas.append(p.get('nombre') + ' — ' + (zona.strip(', ') or 'Costa Rica') +
                              (', desde ₡{:,.0f}'.format(precio) if precio else '') +
                              ': /estancia/' + str(p.get('id')))
            return ('Tenemos estas opciones de ' + tipo_pedido + ':\n\n' + '\n\n'.join(lineas) +
                    '\n\nAlguna te llama la atencion?')
        return ('Por ahora no hay ' + tipo_pedido + ' registradas — pero la plataforma crece cada semana. '
                'Puedo mostrarte todo lo que hay en el mapa principal, o contame en que zona pensas quedarte.')

    # por zona — canton o provincia mencionada
    for p in props:
        zona = ((p.get('canton') or '') + ' ' + (p.get('provincia') or '')).lower()
        for w in palabras:
            if len(w) >= 5 and w in zona:
                en_zona = [x for x in props if w in ((x.get('canton') or '') + ' ' + (x.get('provincia') or '')).lower()][:4]
                lineas = []
                for x in en_zona:
                    precio = x.get('precio_crc') or 0
                    lineas.append(x.get('nombre') + (', desde ₡{:,.0f}'.format(precio) if precio else '') +
                                  ': /estancia/' + str(x.get('id')))
                return ('En ' + w.capitalize() + ' tenemos:\n\n' + '\n\n'.join(lineas) +
                        '\n\nQueres detalles de alguna?')
    return None

def respuesta_bot(texto):
    t = (texto or '').lower().strip()
    if not t:
        return ''

    # saludos se saludan — nada de mensajes raros
    es_saludo = any(t == s or t.startswith(s + ' ') or t.startswith(s + ',') or t.startswith(s + '!') for s in SALUDOS) or len(t) <= 12 and any(s in t for s in SALUDOS)
    if es_saludo and len(t) < 40:
        if 'gracias' in t:
            return 'Con mucho gusto — para eso estamos. Necesitas algo mas?'
        return ('Hola, gracias por comunicarte con Kábita Costa Rica — pura vida. '
                'En que te podemos ayudar? Podes preguntarme por cualquier comercio, tipo de estancia o zona del pais.')

    if 'registr' in t and ('comercio' in t or 'estancia' in t or 'cabina' in t or 'hotel' in t or 'quiero' in t or 'mi ' in t):
        return ('Con mucho gusto te ayudamos a registrar tu comercio — te guiamos paso a paso o lo hacemos por vos. '
                'Escribinos directo por WhatsApp: https://wa.me/50686227500 y queda habilitado sin que batalles con la tecnologia.')

    # primero la base de datos — la pregunta casi siempre es de estancias reales
    encontrado = _buscar_en_base(t)
    if encontrado:
        return encontrado

    if 'precio' in t or 'cuesta' in t or 'cuanto' in t or 'costo' in t:
        return ('Los precios van por noche en colones, sin comisiones — lo que ves es lo que pagas directo al anfitrion. '
                'Cada comercio muestra su precio en su tarjeta. Decime cual te interesa y te lo busco.')
    if 'reserv' in t:
        return ('Para reservar contactas directo al anfitrion por WhatsApp o telefono — cero intermediarios. '
                'Decime que comercio te interesa y te paso el enlace con sus datos de contacto.')
    if 'ubicacion' in t or 'donde' in t or 'waze' in t or 'maps' in t or 'llegar' in t:
        return ('Cada estancia muestra su ubicacion exacta en el mapa, con botones de Waze y Google Maps para llegar directo. '
                'Decime cual buscas y te ayudo.')

    # no entendio — pregunta honesta, sin inventar duenos
    return ('Gracias por comunicarte con Kábita. Contame un poquito mas: buscas algun comercio en particular, '
            'un tipo de estancia, o alguna zona del pais? Con eso te encuentro lo que necesitas.')

