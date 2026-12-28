# importar respaldo de huespedes — separado de mod7 por la regla de 350 lineas
# ============================================================================
# IMPORTAR HUESPEDES — el respaldo JSON/TXT se sube desde administrar; cada
# registro se empareja por la referencia del boleto y actualiza notas y
# asignacion. NO crea reservas nuevas: el motor de reservas es intocable
# (orden explicita 2026-12-19)
# ============================================================================
from api_nucleo import api_v1, jsonify, request, session
from api_mod7 import _con, _es_dueno_o_super


@api_v1.route('/estancias/<id_estancia>/huespedes/importar', methods=['POST'])
def importar_huespedes(id_estancia):
    """restaura el respaldo de huespedes — solo actualiza registros cuya
    referencia ya existe; las demas se reportan como sin encontrar"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        con.close()
        return jsonify({'ok': False, 'error': 'solo el anfitrión puede importar'}), 403
    import json as _j
    datos = request.get_json(force=True, silent=True) or {}
    registros = datos.get('registros') or []
    if not isinstance(registros, list) or len(registros) > 500:
        con.close()
        return jsonify({'ok': False, 'error': 'el archivo no trae una lista válida'}), 400
    actualizadas = 0
    sin_encontrar = 0
    for reg in registros:
        if not isinstance(reg, dict):
            continue
        ref = (reg.get('referencia') or '').strip().upper()
        if not ref:
            continue
        fila = con.execute('SELECT id FROM reservaciones WHERE referencia=? AND propiedad=?', (ref, str(id_estancia))).fetchone()
        if not fila:
            sin_encontrar += 1
            continue
        notas = (reg.get('notas') or '')[:400]
        # la asignacion se reconstruye con lo que traiga el respaldo
        asignacion = {
            'codigo': ''.join(ch for ch in str(reg.get('habitacion') or '').upper() if ch.isalnum())[:5],
            'nota': (reg.get('nota_habitacion') or '')[:300],
            'recordame': bool(reg.get('recordame')),
            'recordatorio_horas': max(1, min(24, int(reg.get('recordatorio_horas') or 2))) if str(reg.get('recordatorio_horas') or '').strip() else 2,
        }
        try:
            if str(reg.get('recordame') or '').strip().lower() in ('false', '0', 'no'):
                asignacion['recordame'] = False
        except Exception:
            pass
        if not asignacion['codigo']:
            con.execute('UPDATE reservaciones SET notas=? WHERE id=?', (notas, fila[0]))
        else:
            # conservar telefono y amenidades de la asignacion actual si existen
            previa = {}
            try:
                fila_a = con.execute('SELECT asignacion FROM reservaciones WHERE id=?', (fila[0],)).fetchone()
                if fila_a and fila_a[0]:
                    previa = _j.loads(fila_a[0])
            except Exception:
                previa = {}
            for clave in ('tiene_telefono', 'telefono_extension', 'amenidades', 'accesibilidad', 'momento'):
                if clave in previa and clave not in asignacion:
                    asignacion[clave] = previa[clave]
            con.execute('UPDATE reservaciones SET notas=?, asignacion=? WHERE id=?', (notas, _j.dumps(asignacion, ensure_ascii=False), fila[0]))
        actualizadas += 1
    con.commit()
    con.close()
    return jsonify({'ok': True, 'actualizadas': actualizadas, 'sin_encontrar': sin_encontrar})


def _tabla_plantillas(con):
    try:
        con.execute('CREATE TABLE IF NOT EXISTS plantillas (estancia TEXT, tipo TEXT, texto TEXT, PRIMARY KEY (estancia, tipo))')
        con.commit()
    except Exception:
        pass


@api_v1.route('/estancias/<id_estancia>/plantilla/<tipo>', methods=['GET', 'POST'])
def plantilla_mensaje(id_estancia, tipo):
    """mensaje personalizado del checkout por estancia — el anfitrion escribe el
    suyo y ese exacto es el que viaja por whatsapp (orden explicita 2026-12-19)"""
    if not session.get('usuario'):
        return jsonify({'ok': False, 'error': 'iniciá sesión'}), 401
    con = _con()
    if not _es_dueno_o_super(con, id_estancia):
        con.close()
        return jsonify({'ok': False, 'error': 'solo el anfitrión puede personalizar'}), 403
    if tipo not in ('checkout',):
        con.close()
        return jsonify({'ok': False, 'error': 'tipo desconocido'}), 400
    _tabla_plantillas(con)
    if request.method == 'POST':
        datos = request.get_json(force=True, silent=True) or {}
        texto = (datos.get('texto') or '').strip()[:900]
        if not texto:
            con.execute('DELETE FROM plantillas WHERE estancia=? AND tipo=?', (str(id_estancia), tipo))
        else:
            con.execute('INSERT OR REPLACE INTO plantillas (estancia, tipo, texto) VALUES (?,?,?)', (str(id_estancia), tipo, texto))
        con.commit()
        con.close()
        return jsonify({'ok': True, 'texto': texto})
    fila = con.execute('SELECT texto FROM plantillas WHERE estancia=? AND tipo=?', (str(id_estancia), tipo)).fetchone()
    con.close()
    return jsonify({'ok': True, 'texto': (fila[0] or '') if fila else ''})
