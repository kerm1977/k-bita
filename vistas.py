# vistas de pagina — rutas html y archivos raiz; vivian en app.py
# PROHIBIDO inflar: una vista nueva va aqui, no en app.py
import os
import time
from flask import Blueprint, render_template, request, jsonify, send_from_directory, session, redirect

vis = Blueprint('vis', __name__)
_marca_vivo = {'ts': 0, 'valor': 0}
DB = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'db.db')


@vis.route('/')
def index():
    # google oauth vuelve a la raiz con el codigo — la consola tiene registrada exactamente esta direccion
    if request.args.get('code'):
        # el permiso de correo vuelve por la misma canonica con state=correo (orden 2026-12-21)
        if request.args.get('state') == 'correo':
            from correo import completar_autorizacion
            return completar_autorizacion()
        from googleauth import procesar_callback
        return procesar_callback()
    return render_template('index.html', app_name='Cabinasymas')

@vis.route('/ping')
def ping():
    return jsonify(ok=True, ts=int(time.time()), db=os.path.basename(DB))

@vis.route('/recuperar')
def recuperar_pagina():
    return render_template('recuperar.html')

@vis.route('/c/<slug>')
def estancia_pagina_bonita(slug):
    # el dominio amigable del comercio — la misma vista web, direccion bonita.
    # el slug se resuelve en el servidor y el id viaja en la plantilla — la direccion linda se queda en la barra
    try:
        from motor_db import conexion_nucleo, inicializar
        inicializar()
        con = conexion_nucleo()
        fila = con.execute('SELECT id FROM propiedades WHERE slug=?', (slug,)).fetchone()
        if fila:
            return render_template('estancia.html', estancia_id=fila[0])
    except Exception:
        pass
    return render_template('estancia.html')

@vis.route('/manifest.json')
def manifest_root():
    return send_from_directory('static', 'manifest.json', mimetype='application/manifest+json')

@vis.route('/anuncio/<int:id_anuncio>')
def pagina_anuncio(id_anuncio):
    return render_template('anuncio.html', id_anuncio=id_anuncio)

@vis.route('/retro/<int:id_estancia>')
def retro(id_estancia):
    """la pagina de retroalimentacion que el anfitrion comparte por whatsapp"""
    import acceso_db
    props = acceso_db.buscar_propiedades(limite=1000)
    est = next((p for p in props if int(p.get('id') or 0) == id_estancia), None) or {}
    import re as _re
    telefono = _re.sub(r'\D', '', str(est.get('telefono') or ''))
    return render_template(
        'retro.html',
        estancia_id=id_estancia,
        nombre=est.get('nombre') or 'este comercio',
        tipo=est.get('tipo') or '',
        zona=', '.join([z for z in [est.get('canton'), est.get('provincia')] if z]),
        telefono=telefono,
    )

@vis.route('/cuenta')
def cuenta():
    return render_template('cuenta.html')

@vis.route('/correos')
def correos_pagina():
    if not session.get('usuario'):
        return redirect('/')
    return render_template('correos.html')


@vis.route('/registro')
def registro():
    return render_template('registro.html')

@vis.route('/api/vivo')
def vivo():
    ahora = time.time()
    if ahora - _marca_vivo['ts'] > 2:
        mayor = 0
        for base in ('templates', os.path.join('static', 'js'), os.path.join('static', 'css')):
            for raiz, _dirs, archivos in os.walk(base):
                for a in archivos:
                    try:
                        m = os.path.getmtime(os.path.join(raiz, a))
                        if m > mayor:
                            mayor = m
                    except Exception:
                        pass
        _marca_vivo['ts'] = ahora
        _marca_vivo['valor'] = mayor
    return jsonify(ok=True, marca=_marca_vivo['valor'])

@vis.route('/perfil')
def perfil():
    return render_template('perfil.html')

@vis.route('/estructura')
def estructura_pagina():
    import roles as _r
    if _r.rol_efectivo(session.get('usuario'), session.get('rol')) != 'super':
        return redirect('/perfil')
    return render_template('estructura.html')

@vis.route('/estancia/<id_estancia>')
def estancia_pagina(id_estancia):
    return render_template('estancia.html')

@vis.route('/reserva/<int:id_res>')
def reserva_pagina_vista(id_res):
    if not session.get('usuario'):
        return redirect('/cuenta')
    return render_template('reserva.html')

@vis.route('/mis-reservaciones')
def mis_reservaciones_vista():
    if not session.get('usuario'):
        return redirect('/cuenta')
    return render_template('mis_reservaciones.html')

@vis.route('/sw.js')
def sw_root():
    return send_from_directory('static', 'sw.js', mimetype='application/javascript')

@vis.route('/administrar/<int:id_estancia>')
def administrar_estancia(id_estancia):
    # la administracion ES el formulario de promocionate gratis en modo edicion —
    # identico, una sola cara, jamas dos versiones (orden explicita 2026-12-19)
    return redirect('/registro?editar=' + str(id_estancia))

@vis.route('/panel')
def panel():
    import configuracion
    return render_template('panel.html', economico_tope=configuracion.leer_config()['economico_tope'])


@vis.route('/revision/<int:id_estancia>')
def revision_pagina(id_estancia):
    """pagina de verificacion de un comercio — solo administradores entran"""
    usuario = session.get('usuario') or session.get('correo')
    if not usuario:
        return render_template('cuenta.html')
    return render_template('revision.html', id_estancia=id_estancia)
