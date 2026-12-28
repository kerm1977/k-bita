# endpoints de api v1 — modulo generado por dominio; nucleo en api_nucleo.py
from api_nucleo import api_v1, SUPERUSUARIOS, jsonify, request, session, Response, time
from api_nucleo import _tabla_eventos
from api_aux import _es_dueno_o_super, _es_super_sesion, _tabla_reportes, resumen_calificaciones



@api_v1.route('/estancia/<int:id_estancia>/estadisticas')
def estadisticas_comercio(id_estancia):
    """panel privado del dueño: consultas, llamadas, mapa, compartidos, reservas, cancelaciones, calificaciones y anuncios"""
    if not _es_dueno_o_super(id_estancia):
        return jsonify({'ok': False, 'error': 'solo el dueño de esta estancia puede ver sus estadísticas'}), 403
    _tabla_eventos()
    from motor_db import conexion_nucleo, conexion_consultas, inicializar
    inicializar()
    consultas = conexion_consultas()
    conteos = {}
    for tipo, n in consultas.execute(
            'SELECT tipo, COUNT(*) FROM estancia_eventos WHERE estancia=? GROUP BY tipo', (str(id_estancia),)):
        conteos[tipo] = n
    nucleo = conexion_nucleo()
    reservas = [{'id': r[0], 'entrada': r[1], 'salida': r[2], 'huesped': r[3] or 'sin nombre'} for r in nucleo.execute(
        "SELECT id, entrada, salida, huesped FROM reservaciones WHERE propiedad=? AND estado='confirmada' ORDER BY entrada",
        (str(id_estancia),))]
    canceladas = nucleo.execute(
        "SELECT COUNT(*) FROM reservaciones WHERE propiedad=? AND estado='cancelada'", (str(id_estancia),)).fetchone()[0]
    cal = resumen_calificaciones(id_estancia)
    anuncios = [{'id': r[0], 'fecha': r[1], 'tipo': r[2], 'texto': r[3]} for r in nucleo.execute(
        'SELECT id, fecha, tipo, texto FROM anuncios WHERE propiedad=? ORDER BY fecha', (str(id_estancia),))]
    # reportes recibidos — el dueño ve cuantos, el contenido lo modera la plataforma
    _tabla_reportes(nucleo)
    total_reportes = nucleo.execute('SELECT COUNT(*) FROM reportes WHERE propiedad=?', (id_estancia,)).fetchone()[0]
    # favoritos — cuantos, jamas quienes
    con.execute("CREATE TABLE IF NOT EXISTS favoritos (id INTEGER PRIMARY KEY AUTOINCREMENT, estancia TEXT NOT NULL, usuario TEXT NOT NULL, momento INTEGER NOT NULL, UNIQUE(estancia, usuario))") if False else None
    try:
        total_favoritos = nucleo.execute('SELECT COUNT(*) FROM favoritos WHERE estancia=?', (str(id_estancia),)).fetchone()[0]
    except Exception:
        total_favoritos = 0
    # modificaciones con fecha
    try:
        try:
            modificaciones = [{'momento': r[0], 'campos': r[1], 'quien': r[2]} for r in nucleo.execute(
                'SELECT momento, campos, quien FROM modificaciones WHERE estancia=? ORDER BY momento DESC LIMIT 60', (str(id_estancia),))]
        except Exception:
            modificaciones = [{'momento': r[0], 'campos': r[1], 'quien': ''} for r in nucleo.execute(
                'SELECT momento, campos FROM modificaciones WHERE estancia=? ORDER BY momento DESC LIMIT 60', (str(id_estancia),))]
    except Exception:
        modificaciones = []
    # fecha de publicacion
    creado = 0
    try:
        from acceso_db import buscar_propiedades
        est = next((p for p in buscar_propiedades(limite=1000) if int(p.get('id') or 0) == id_estancia), None)
        if est:
            creado = int(est.get('creado') or 0)
    except Exception:
        pass
    # comentarios de huespedes — cuantos llegaron al comercio
    try:
        total_comentarios = nucleo.execute('SELECT COUNT(*) FROM comentarios WHERE propiedad=?', (str(id_estancia),)).fetchone()[0]
    except Exception:
        total_comentarios = 0
    # serie mensual de visitas — la grafica estilo etoro
    serie_mensual = {}
    for momento, in consultas.execute(
            'SELECT momento FROM estancia_eventos WHERE estancia=? AND tipo=?', (str(id_estancia), 'vista')):
        import datetime as _dt
        clave = _dt.datetime.fromtimestamp(momento).strftime('%Y-%m')
        serie_mensual[clave] = serie_mensual.get(clave, 0) + 1
    # causas de los reportes — cuantos por motivo, jamas quien reporto (orden 2026-12-14)
    reportes_causas = {}
    try:
        for etq, n in nucleo.execute('SELECT etiqueta, COUNT(*) FROM reportes WHERE propiedad=? GROUP BY etiqueta', (id_estancia,)):
            reportes_causas[etq or 'otro'] = n
    except Exception:
        pass
    # personas distintas que lo vieron — huellas de ip anonimas (orden 2026-12-14)
    personas_distintas = 0
    try:
        personas_distintas = consultas.execute(
            "SELECT COUNT(DISTINCT ip) FROM estancia_eventos WHERE estancia=? AND tipo='vista' AND ip != ''", (str(id_estancia),)).fetchone()[0]
    except Exception:
        pass
    # verificado — el sellito de los superusuarios (orden 2026-12-14)
    verificado = False
    try:
        if est:
            verificado = bool(est.get('verificado'))
    except Exception:
        pass
    # comentarios recientes con estrellas — son publicos, se resumen aqui (orden 2026-12-14)
    comentarios_detalle = []
    try:
        for estre, texto, momento in nucleo.execute(
                'SELECT estrellas, texto, momento FROM comentarios WHERE propiedad=? ORDER BY momento DESC LIMIT 10', (str(id_estancia),)):
            comentarios_detalle.append({'estrellas': estre, 'texto': (texto or '')[:160]})
    except Exception:
        pass
    return jsonify({
        'ok': True,
        'consultas': conteos.get('vista', 0),
        'llamadas': conteos.get('llamada', 0),
        'compartidos': conteos.get('compartir', 0),
        'busquedas_mapa': conteos.get('mapa', 0),
        'reservas_activas': len(reservas),
        'reservas': reservas,
        'cancelaciones': canceladas,
        'calificaciones': cal,
        'anuncios': anuncios,
        'reportes': total_reportes,
        'favoritos': total_favoritos,
        'comentarios': total_comentarios,
        'creado': creado,
        'modificaciones': modificaciones,
        'serie_mensual': serie_mensual,
        'verificado': verificado,
        'reportes_causas': reportes_causas,
        'personas_distintas': personas_distintas,
        'compartir_whatsapp': conteos.get('compartir_whatsapp', 0),
        'compartir_correo': conteos.get('compartir_correo', 0),
        'compartir_enlace': conteos.get('compartir_enlace', 0),
        'comentarios_detalle': comentarios_detalle,
    })




@api_v1.route('/admin/metricas')
def admin_metricas():
    """metrica total y absoluta de la plataforma — solo superusuarios:
    registros por mes, empresas activas/retiradas, reportes, menos visitadas,
    menos favoritos, quien llega y quien se retira"""
    if not _es_super_sesion():
        return jsonify({'ok': False, 'mensaje': 'solo el superusuario puede ver la métrica total'}), 403
    import datetime as _dt
    import basedatos
    from acceso_db import buscar_propiedades
    from motor_db import conexion_nucleo, conexion_consultas, inicializar
    inicializar()
    _tabla_eventos()
    nucleo = conexion_nucleo()
    consultas = conexion_consultas()
    props = buscar_propiedades(limite=2000)
    ahora = int(time.time())
    hace30 = ahora - 30 * 86400

    # los 12 ultimos meses como claves ordenadas
    hoy = _dt.datetime.now()
    meses = []
    anio, mes = hoy.year, hoy.month
    for _ in range(12):
        meses.append('%04d-%02d' % (anio, mes))
        mes -= 1
        if mes == 0:
            mes = 12
            anio -= 1
    meses.reverse()

    def clave_mes(ts):
        try:
            return _dt.datetime.fromtimestamp(int(ts or 0)).strftime('%Y-%m')
        except Exception:
            return ''

    # registros de estancias por mes + estados
    por_mes = {m: 0 for m in meses}
    por_estado = {}
    nuevas30 = []
    retiradas = []
    for p in props:
        clave = clave_mes(p.get('creado'))
        if clave in por_mes:
            por_mes[clave] += 1
        estado = p.get('estado') or 'aprobada'
        por_estado[estado] = por_estado.get(estado, 0) + 1
        creado = int(p.get('creado') or 0)
        if creado >= hace30 and estado not in ('eliminada',):
            nuevas30.append({'id': p.get('id'), 'nombre': p.get('nombre'), 'creado': creado, 'dueno': p.get('dueno') or ''})
        if estado == 'eliminada':
            retiradas.append({'id': p.get('id'), 'nombre': p.get('nombre'), 'creado': creado, 'dueno': p.get('dueno') or ''})

    # usuarios registrados por mes — quien nuevo llega
    usuarios_por_mes = {m: 0 for m in meses}
    total_usuarios = 0
    usuarios_nuevos30 = 0
    try:
        for creado_u, in basedatos.db_usuarios().execute('SELECT creado FROM usuarios'):
            total_usuarios += 1
            clave = clave_mes(creado_u)
            if clave in usuarios_por_mes:
                usuarios_por_mes[clave] += 1
            if creado_u and int(creado_u) >= hace30:
                usuarios_nuevos30 += 1
    except Exception:
        pass

    # reportes — cuantas empresas tienen y cuales son
    _tabla_reportes(nucleo)
    reportes_por_estancia = {}
    for prop, n in nucleo.execute('SELECT propiedad, COUNT(*) FROM reportes GROUP BY propiedad'):
        reportes_por_estancia[str(prop)] = n
    nombres = {str(p.get('id')): p.get('nombre') for p in props}
    con_reportes = sorted(
        [{'id': pid, 'nombre': nombres.get(pid, 'N.º ' + pid), 'reportes': n} for pid, n in reportes_por_estancia.items()],
        key=lambda x: -x['reportes'])

    # visitas y favoritos por estancia — incluyendo las que tienen cero
    visitas = {str(p.get('id')): 0 for p in props if (p.get('estado') or '') != 'eliminada'}
    for est, n in consultas.execute("SELECT estancia, COUNT(*) FROM estancia_eventos WHERE tipo='vista' GROUP BY estancia"):
        if est in visitas:
            visitas[est] = n
    favoritos = {str(p.get('id')): 0 for p in props if (p.get('estado') or '') != 'eliminada'}
    try:
        for est, n in nucleo.execute('SELECT estancia, COUNT(*) FROM favoritos GROUP BY estancia'):
            if est in favoritos:
                favoritos[est] = n
    except Exception:
        pass

    def ranking(dicc, invertir=False):
        filas = sorted(dicc.items(), key=lambda kv: kv[1], reverse=invertir)[:5]
        return [{'id': pid, 'nombre': nombres.get(pid, 'N.º ' + pid), 'cantidad': n} for pid, n in filas]

    # concurrencia del sitio — entradas reales por fuente: directo, redes, buscadores
    hace1 = ahora - 86400
    hace7 = ahora - 7 * 86400
    entradas_hoy = entradas_7d = entradas_30d = 0
    por_fuente = {}
    paginas_entrada = {}
    try:
        consultas.execute("""CREATE TABLE IF NOT EXISTS visitas_sitio (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            momento INTEGER NOT NULL, pagina TEXT, fuente TEXT, referrer TEXT)""")
        for momento, fuente, pagina in consultas.execute('SELECT momento, fuente, pagina FROM visitas_sitio WHERE momento>=?', (ahora - 30 * 86400,)):
            entradas_30d += 1
            if momento >= hace7:
                entradas_7d += 1
            if momento >= hace1:
                entradas_hoy += 1
            por_fuente[fuente] = por_fuente.get(fuente, 0) + 1
            pagina_linda = pagina if pagina != '/' else 'inicio'
            if pagina.startswith(('/estancia', '/c/', '/retro')):
                pagina_linda = 'estancias (enlaces compartidos)'
            paginas_entrada[pagina_linda] = paginas_entrada.get(pagina_linda, 0) + 1
        consultas.commit()
    except Exception:
        pass
    fuentes_ordenadas = sorted(
        [{'fuente': f, 'cantidad': n} for f, n in por_fuente.items()], key=lambda x: -x['cantidad'])

    # la agenda de personas — cada usuario registrado con su tipo y cuantas veces se conecta,
    # mas los visitantes anonimos contados por ip aunque jamas se logueen
    agenda = []
    anonimos = {'cantidad': 0, 'entradas': 0}
    try:
        import json as _json3
        conexiones = {}
        ultima = {}
        ips_anonimas = {}
        try:
            for usuario_v, ip_v, momento_v in consultas.execute('SELECT usuario, ip, momento FROM visitas_sitio'):
                if usuario_v:
                    conexiones[usuario_v] = conexiones.get(usuario_v, 0) + 1
                    if momento_v > ultima.get(usuario_v, 0):
                        ultima[usuario_v] = momento_v
                elif ip_v:
                    ips_anonimas[ip_v] = ips_anonimas.get(ip_v, 0) + 1
        except Exception:
            pass
        anonimos = {'cantidad': len(ips_anonimas), 'entradas': sum(ips_anonimas.values())}
        duenos = {p.get('dueno') for p in props if p.get('dueno')}
        for fila_u in basedatos.db_usuarios().execute('SELECT usuario, rol, datos, creado FROM usuarios'):
            correo_u = fila_u[0]
            nombre_u = ''
            try:
                nombre_u = (_json3.loads(fila_u[2] or '{}')).get('nombre', '')
            except Exception:
                pass
            es_comercio = correo_u in duenos
            agenda.append({
                'correo': correo_u,
                'nombre': nombre_u,
                'tipo': 'comercio' if es_comercio else 'visitante registrado',
                'conexiones': conexiones.get(correo_u, 0),
                'ultima': ultima.get(correo_u, 0),
                'registrado': int(fila_u[3] or 0),
            })
        agenda.sort(key=lambda x: -x['conexiones'])
    except Exception:
        pass

    # estancias por provincia — la grafica de pastel de las metricas (2026-12-20)
    _PROVINCIAS = ('San José', 'Alajuela', 'Cartago', 'Heredia', 'Guanacaste', 'Puntarenas', 'Limón')
    por_provincia = {}
    for p in props:
        if (p.get('estado') or 'aprobada') == 'eliminada':
            continue
        cruda = (p.get('provincia') or '').strip()
        canonica_p = ''
        if cruda:
            for pv in _PROVINCIAS:
                if pv.lower() == cruda.lower() or pv.lower() in cruda.lower() or cruda.lower() in pv.lower():
                    canonica_p = pv
                    break
            if not canonica_p:
                canonica_p = cruda[:1].upper() + cruda[1:]
        if not canonica_p:
            canonica_p = 'Sin provincia'
        por_provincia[canonica_p] = por_provincia.get(canonica_p, 0) + 1
    orden_provincia = [{'provincia': k, 'cantidad': n} for k, n in sorted(por_provincia.items(), key=lambda kv: -kv[1])]

    return jsonify({
        'ok': True,
        'generado': ahora,
        'meses': meses,
        'registros_por_mes': [por_mes[m] for m in meses],
        'agenda': agenda,
        'visitantes_anonimos': anonimos,
        'entradas_hoy': entradas_hoy,
        'entradas_7d': entradas_7d,
        'entradas_30d': entradas_30d,
        'por_fuente': fuentes_ordenadas,
        'paginas_entrada': sorted([{'pagina': p, 'cantidad': n} for p, n in paginas_entrada.items()], key=lambda x: -x['cantidad'])[:6],
        'usuarios_por_mes': [usuarios_por_mes[m] for m in meses],
        'total_empresas': len(props),
        'total_usuarios': total_usuarios,
        'usuarios_nuevos30': usuarios_nuevos30,
        'por_estado': por_estado,
        'por_provincia': orden_provincia,
        'nuevas30': sorted(nuevas30, key=lambda x: -x['creado']),
        'retiradas': retiradas,
        'empresas_con_reportes': len(con_reportes),
        'detalle_reportes': con_reportes[:5],
        'menos_visitadas': ranking(visitas),
        'mas_visitadas': ranking(visitas, invertir=True),
        'menos_favoritos': ranking(favoritos),
        'total_visitas': sum(visitas.values()),
        'total_favoritos': sum(favoritos.values()),
    })
