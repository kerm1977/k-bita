# estructura_datos.py — manual vivo de la plataforma para superusuarios (orden literal 2026-12-25)
# cada ficha explica una parte del sistema: que archivo la maneja y como funciona

FICHAS = [
    {'tema': 'Roles y superusuarios', 'archivos': 'roles.py, administracion.py, administracion2.py, usuarios.db',
     'texto': 'La piramide de poder: fundadores (kenth1977 y lthikingcr, quemados en roles.py) > superusuarios ascendidos > administradores > usuarios. Los fundadores son intocables — nadie puede degradarlos ni verlos si no es fundador. Los privilegios de los admins se prenden y apagan por interruptores en Contactos. Bloquear un usuario impide su entrada al sitio.'},
    {'tema': 'Framework y lenguaje', 'archivos': 'app.py, requirements.txt',
     'texto': 'Flask sobre Python 3. El arranque es app.py; los blueprints se registran ahi. Gunicorn en produccion (Fly.io y PythonAnywhere). Las plantillas son Jinja2 en templates/ y el JS/CSS se empaca en bundles por paquetes_listas.py.'},
    {'tema': 'Base de datos', 'archivos': 'basedatos.py, db.db, usuarios.db',
     'texto': 'SQLite puro en modo WAL. db.db tiene estancias, reservaciones, correos y demas; usuarios.db tiene cuentas, roles y privilegios. Ambas viven junto al codigo — al respaldar la carpeta se respalda todo.'},
    {'tema': 'Dominio y hospedaje', 'archivos': 'fly.toml, Dockerfile, wsgi.py',
     'texto': 'Dominio kabita.top. Produccion principal en Fly.io (app kabita); espejo de respaldo en PythonAnywhere (kabita.pythonanywhere.com). Despliegue Fly: flyctl deploy -a kabita --remote-only desde la carpeta del proyecto.'},
    {'tema': 'Contactos y correos', 'archivos': 'correos.py, correo.py, static/js/correos.js',
     'texto': 'Buzon interno completo con adjuntos (hasta 5, 3MB cada uno), copias cc, bloqueo de remitentes y contactos automaticos. El correo real sale por SMTP (config en variables SMTP_*) con respaldo Gmail API. Los adjuntos viajan en MIME multipart.'},
    {'tema': 'Estancias y reservaciones', 'archivos': 'api_mod2.py, api_mod3.py, static/js/registro_parte*.js, static/js/reservacion*.js',
     'texto': 'El alma de la aplicacion es el calendario de reservaciones. Las estancias se registran en varias partes (registro_parte1..8), se administran con modales de edicion y cada reserva lleva referencia, huespedes y notas. NO tocar el motor del calendario ni los colores — esta blindado.'},
    {'tema': 'PWA e instalacion', 'archivos': 'static/manifest.json, static/sw.js, static/pwa.js',
     'texto': 'La app es instalable como PWA: manifest.json declara nombre e iconos, sw.js es el service worker offline-first. Todo asset es local — cero CDNs por regla del proyecto.'},
    {'tema': 'SEO y API publica', 'archivos': 'seo_nucleo.py, seo_paginas.py, seo_datos.py, api_publica.py',
     'texto': 'Paginas programaticas /cr/... para buscadores, sitemap.xml, robots.txt y JSON-LD inyectado sin tocar plantillas. La API publica v1 sirve datos de estancias en JSON para terceros.'},
    {'tema': 'Interfaz tactil y visual', 'archivos': 'static/css/*.css, static/js/tabs_flujo.js',
     'texto': 'Interfaz en espanol es-CR, tema claro, pensada para internet lento: bundles concatenados por pagina, sin frameworks pesados. timectl.js maneja la hora de Costa Rica en todo.'},
    {'tema': 'Anuncios', 'archivos': 'anuncios.py, static/js/anuncios_admin.js, static/js/anuncios_home.js',
     'texto': 'Anuncio principal en home con imagen y pagina propia /anuncio/id, mas la cinta desplazable bajo el buscador. Los superusuarios los gestionan desde el perfil.'},
    {'tema': 'Chat', 'archivos': 'chat_http.py, chat_socket.py, chat_bot.py, chat_presencia.py',
     'texto': 'Chat interno por HTTP con presencia y bot de respuestas. Socket.IO vendored local como puente cuando esta disponible.'},
    {'tema': 'Accesibilidad', 'archivos': 'static/js/accesibilidad*.js',
     'texto': 'Panel de accesibilidad con alto contraste, escala de grises y tamano de fuente. La lectura en voz alta esta oculta temporalmente hasta reconstruirla con calidad.'},
]
