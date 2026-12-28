# vigia del sitio — avisos a superusuarios de todo lo que pasa en la plataforma
# (orden 2026-12-18: cuentas nuevas, favoritos, likes, verificaciones)
import os
import json
import time
import sqlite3

def avisar_supers(tipo, texto, meta=None):
    """inserta la notificacion para cada superusuario — nunca rompe el flujo"""
    try:
        from motor_db import conexion_nucleo, inicializar
        from api_base import SUPERUSUARIOS
        inicializar()
        con = conexion_nucleo()
        momento = int(time.time())
        carga = json.dumps(meta or {}, ensure_ascii=False)
        for correo in SUPERUSUARIOS:
            con.execute(
                'INSERT INTO notificaciones (usuario, tipo, texto, momento, meta) VALUES (?,?,?,?,?)',
                (correo, tipo, texto, momento, carga))
        # la notificacion tambien viaja al correo (orden 2026-12-21)
        try:
            from correo import aviso_notificacion
            aviso_notificacion(correo, texto)
        except Exception:
            pass
        con.commit()
    except Exception:
        pass

def nombre_de_usuario(correo):
    """el nombre visible de una cuenta — para que el aviso diga quien fue"""
    try:
        base = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'usuarios.db')
        c = sqlite3.connect(base)
        fila = c.execute('SELECT datos FROM usuarios WHERE usuario=?', (correo,)).fetchone()
        c.close()
        if fila:
            datos = json.loads(fila[0] or '{}')
            nombre = (datos.get('nombre') or '').strip()
            if not nombre:
                sub = datos.get('datos')
                if isinstance(sub, str):
                    try:
                        sub = json.loads(sub)
                    except Exception:
                        sub = {}
                if isinstance(sub, dict):
                    nombre = (sub.get('nombre') or '').strip()
            if nombre:
                return nombre
    except Exception:
        pass
    return (correo or 'alguien').split('@')[0]

def nombre_estancia(con, id_estancia):
    try:
        fila = con.execute('SELECT nombre FROM propiedades WHERE id=?', (id_estancia,)).fetchone()
        if fila and fila[0]:
            return fila[0]
    except Exception:
        pass
    return 'estancia N.º ' + str(id_estancia)
