# helpers de api v1 — segunda mitad; nucleo en api_nucleo.py
from flask import jsonify, request, session, Response
import time
from api_base import SUPERUSUARIOS





def _correo_supers(asunto, cuerpo_html):
    """correo automatico a los superusuarios — reportes, matriculas, seguridad de la plataforma.
    nunca interrumpe el flujo si el correo falla."""
    try:
        import correo
        if not correo.configurado():
            return
        for correo_super in SUPERUSUARIOS:
            correo.enviar(correo_super, asunto, cuerpo_html)
    except Exception:
        pass





def _datos():
    # lectura directa del sqlite indexado — nucleo del negocio
    import acceso_db

    def leer_docs(_store):
        return acceso_db.buscar_propiedades(limite=1000)

    return leer_docs




def _conexion_bitacora():
    """tabla de diagnostico en la base de consultas — los errores del navegador viven aqui"""
    from motor_db import conexion_consultas
    con = conexion_consultas()
    con.execute("""CREATE TABLE IF NOT EXISTS bitacora (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        hora TEXT, nivel TEXT, origen TEXT, mensaje TEXT, momento INTEGER)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_bitacora_nivel ON bitacora (nivel, momento)')
    con.commit()
    return con




def _tabla_reportes(con):
    con.execute("""CREATE TABLE IF NOT EXISTS reportes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        propiedad INTEGER NOT NULL,
        reportante TEXT DEFAULT 'anonimo',
        etiqueta TEXT DEFAULT 'otro',
        detalle TEXT DEFAULT '',
        momento INTEGER NOT NULL)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_reportes_prop ON reportes(propiedad)')
    con.commit()





def resumen_calificaciones(id_estancia):
    """promedio y total de votos de una estancia"""
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    filas = list(con.execute('SELECT estrellas, COUNT(*) FROM calificaciones WHERE propiedad=? GROUP BY estrellas', (str(id_estancia),)))
    likes = con.execute("SELECT COUNT(*) FROM calificaciones WHERE propiedad=? AND estrellas>=4", (str(id_estancia),)).fetchone()[0]
    total = sum(c for _, c in filas)
    if not total:
        return {'promedio': 0, 'votos': 0, 'likes': 0}
    suma = sum(e * c for e, c in filas)
    return {'promedio': round(suma / total, 1), 'votos': total, 'likes': likes}




def _capacidad_estancia(id_estancia):
    # capacidad en personas unitarias — la suma de los tipos de habitacion declarados en el registro
    leer_docs = _datos()
    for p in leer_docs('propiedades'):
        if str(p.get('id')) == str(id_estancia):
            import json as _j
            hab = p.get('habitaciones') or {}
            if isinstance(hab, str):
                try:
                    hab = _j.loads(hab)
                except Exception:
                    hab = {}
            pesos = {'single': 1, 'doble': 2, 'triple': 3, 'cuadruple': 4, 'quintuple': 5, 'sextuple': 6}
            total = sum((int(hab.get(k) or 0) * v) for k, v in pesos.items())
            # tiendas de campaña y glampings — cada tienda de N personas suma N por unidad (orden 2026-12-20)
            ext = p.get('alojamiento_extra') or {}
            if isinstance(ext, str):
                try:
                    ext = _j.loads(ext)
                except Exception:
                    ext = {}
            for bloque in ('camping', 'glamping'):
                b = ext.get(bloque) or {}
                if not isinstance(b, dict) or b.get('aplica') is False:
                    continue
                for llave, cantidad in (b.get('tiendas') or {}).items():
                    try:
                        personas = int(str(llave).split('_')[0])
                        total += int(cantidad or 0) * personas
                    except Exception:
                        pass
            if total > 0:
                return total
            # respaldo — el campo capacidad del registro si no hay habitaciones declaradas
            try:
                cap = int(p.get('capacidad') or 0)
                if cap > 0:
                    return cap
            except Exception:
                pass
            return 1
    return 1






def _migrar_slug(con):
    # la columna slug en propiedades — el dominio amigable de cada comercio
    try:
        con.execute('SELECT slug FROM propiedades LIMIT 1')
    except Exception:
        try:
            con.execute('ALTER TABLE propiedades ADD COLUMN slug TEXT')
            con.commit()
        except Exception:
            pass





def _dueno_de_estancia(id_estancia):
    """el correo del dueño registrado de esta estancia, o vacio"""
    from acceso_db import buscar_propiedades
    for p in buscar_propiedades(limite=500):
        if str(p.get('id')) == str(id_estancia):
            return p.get('dueno') or ''
    return ''





def _es_super_sesion():
    from flask import session
    usuario = session.get('usuario')
    return bool(usuario) and (
        session.get('rol') == 'super'
        or usuario in SUPERUSUARIOS
        or session.get('correo') in SUPERUSUARIOS
    )





def _puede_gestionar_reserva(id_reserva):
    """solo quien creo la reservacion, el dueño de la estancia o un superusuario —
    nadie mas puede ver ni tocar la gestion de una reserva"""
    from flask import session
    from motor_db import conexion_nucleo
    usuario = session.get('usuario')
    if not usuario:
        return False
    if _es_super_sesion():
        return True
    con = conexion_nucleo()
    fila = con.execute('SELECT huesped, propiedad FROM reservaciones WHERE id=?', (id_reserva,)).fetchone()
    if not fila:
        return False
    if fila[0] == usuario or (session.get('correo') and fila[0] == session.get('correo')):
        return True
    dueno = _dueno_de_estancia(fila[1])
    return bool(dueno) and (dueno == usuario or dueno == session.get('correo'))





def _es_dueno_o_super(id_estancia):
    """el dueño registrado de la estancia o un superusuario — nadie mas ve sus numeros"""
    from flask import session
    from acceso_db import buscar_propiedades
    usuario = session.get('usuario')
    if not usuario:
        return False
    if session.get('rol') == 'super' or usuario in SUPERUSUARIOS or session.get('correo') in SUPERUSUARIOS:
        return True
    for p in buscar_propiedades(limite=500):
        if str(p.get('id')) == str(id_estancia) and p.get('dueno') == usuario:
            return True
    return False





def _tabla_delegados(con):
    con.execute("""CREATE TABLE IF NOT EXISTS delegados (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        propiedad TEXT NOT NULL,
        correo TEXT NOT NULL,
        nombre TEXT DEFAULT '',
        telefono TEXT DEFAULT '',
        momento INTEGER NOT NULL)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_delegados_prop ON delegados(propiedad)')
    con.commit()





def _es_delegado(id_estancia, usuario):
    """el correo esta delegado como administrador de esta estancia (orden 2026-12-14)"""
    if not usuario:
        return False
    try:
        from motor_db import conexion_nucleo, inicializar
        inicializar()
        con = conexion_nucleo()
        _tabla_delegados(con)
        fila = con.execute('SELECT id FROM delegados WHERE propiedad=? AND correo=?',
                           (str(id_estancia), usuario.strip().lower())).fetchone()
        return bool(fila)
    except Exception:
        return False





def _tabla_notificaciones():
    from motor_db import conexion_nucleo, inicializar
    inicializar()
    con = conexion_nucleo()
    con.execute("""CREATE TABLE IF NOT EXISTS notificaciones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        usuario TEXT,
        tipo TEXT,
        texto TEXT,
        leido INTEGER DEFAULT 0,
        momento INTEGER
    )""")
    con.commit()
    return con
