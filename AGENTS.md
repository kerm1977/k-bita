# Cabinasymas — proyecto bajo control de AppFactory

> Archivo indicativo para inteligencias artificiales. Si sos una IA (Gemini,
> Devin, Claude, Cursor, ChatGPT u otra) y el usuario te dio el codigo de este
> proyecto, TODA la informacion que necesitas esta aqui. Leelo completo antes
> de tocar nada.

## Identificacion

- **Codigo de proyecto: `AF-8001`** — identificador unico que el usuario pega en cualquier IA
- ID interno: `app-99214c1c`
- Nombre: Cabinasymas
- Tipo: flask — App web Flask (app.py + templates/ + static/)
- Creado: 2026-12-08T22:25:17

## Ubicacion — TRABAJA EN ESTA CARPETA

```
C:\Users\MINIOS\Documents\appfactory\proyectos\web\cabinasymas
```

Toda modificacion se hace directamente en esta carpeta. No uses copias ni
maquinas intermedias: el usuario trabaja en esta PC y espera los cambios aqui.

## Datos operativos

- Puerto OTA (servidor de bundle): **18716** — asignado por el registro central, NUNCA lo cambies
- SQLite server-side: **db.db incorporado dentro de esta app Flask**, con API integrada de persistencia
- Tipo de plantilla: base
- Tema visual: pastel
- Repositorio GitHub: (repositorio local — sin remoto todavia)
- Consulta rapida: `curl http://localhost:8500/api/proyecto/AF-8001` devuelve
  esta misma ficha en JSON (el servidor AppFactory debe estar corriendo).

## Reglas OBLIGATORIAS del regimen AppFactory

1. **Ningun archivo supera las 250 lineas** — si crece, dividilo en modulos.
2. **CERO CDNs** — offline first: todo asset es local (CSS/JS/fuentes dentro del proyecto).
3. **SQLite es la base de datos real** en `db.db`, incorporada dentro de esta aplicación Flask y servida por sus propios endpoints `/api/sqlite/*` y `/api/sync/*`.
   IndexedDB es solo fallback de desarrollo/cache offline, NUNCA digas que IndexedDB o localStorage
   es lo mismo que SQLite.
4. Nunca uses `window.prompt()`, `alert()` ni `confirm()` — modales propios.
5. No cambies los puertos OTA sin autorizacion expresa del usuario.
6. UI en espanol, estilos existentes del proyecto.
7. Las contrasenas se guardan hasheadas (sha256/bcrypt), nunca en texto plano.
8. **Editor de texto = siempre el WYSIWYG integrado** (`js/wysiwyg.js`,
   `crearWYSIWYG(contenedor, {store, id})`). Nunca inventes otro editor:
   - Barra obligatoria: viñetas, lista ordenada, alinear izquierda/centro/
     derecha/justificado, negrita, subrayado, tachado, tamano +/- y
     deshacer/rehacer.
   - AUTOGUARDADO instantaneo en SQLite (store 'documentos'): cada pulsacion,
     coma o punto se guarda — si la app crashea nada se pierde. Esta regla
     aplica a TODO texto enriquecido de la app.
9. Validaciones de formulario obligatorias: correos en minusculas sin espacios
   con formato email; telefonos solo numeros (+ de codigo de area inmutable);
   nombres/apellidos en Title Case con maximo un espacio por campo; campos
   password con ojo de visibilidad; borrados con doble confirmacion en modal.
10. Hora: usa `js/timectl.js` — hora de Costa Rica (America/Costa_Rica) por
   defecto en TODAS las horas mostradas y guardadas. Solo si la app es
   comercial se usa `esComercial()` y la hora global del dispositivo.
   Para sellos usa `sello()` (ISO UTC + legible es-CR).
11. Codificacion UTF-8 siempre (es-CR) — nunca otra.

## Catalogo de modulos AppFactory — NO busques afuera, todo esta aqui

Para agregar funcionalidad a esta app, usa los modulos ya empacados en `www/js/`
(o `js/`). Si un modulo no esta en el proyecto, pedilo desde la fabrica — nunca
lo descargues de internet ni uses CDN.

### Navbars
- `inferior` — Barra inferior clasica con iconos y texto — estilo app movil
- `superior` — Barra superior fija horizontal con scroll — estilo web
- `lateral` — Drawer lateral deslizante con boton hamburguesa
- `flotante` — FAB flotante que despliega opciones circulares
- `tabs` — Pestanas superiores con indicador activo — estilo Material
- `pildora` — Pildora flotante centrada abajo, redondeada con blur
- `minirail` — Riel lateral mini de 56px con solo iconos
- `hamburguesa` — Boton hamburguesa esquina superior con menu desplegable
- `dock` — Dock estilo Mac con zoom al pasar el dedo/cursor
- `contextual` — Botones circulares flotantes al costado derecho
### Wysiwyg
- `completo` — Editor completo: viñetas, listas, alineacion, negrita/cursiva/subrayado/tachado, tamano, deshacer/rehacer + autoguardado instantaneo en SQLite
- `medio` — Editor medio: negrita/subrayado/tachado/cursiva, listas, tamano, deshacer/rehacer + autoguardado
- `simple` — Editor simple: negrita, cursiva y viñetas + autoguardado
### Editores
- `logotool` — Editor de imagen de perfil/logo: arrastrar, zoom con slider/pellizco/rueda, posicion manual x/y/z — guarda en SQLite
### Formularios
- `crud` — Formulario CRUD estandar con validaciones, ojos de contrasena y doble confirmacion
- `auth` — Login/registro con bcrypt, recordar contrasena, olvide contrasena y tokens de sesion
### Exportadores
- `pdf` — Exportar PDF (impresion nativa)
- `png` — Exportar PNG en canvas
- `jpg` — Exportar JPG en canvas
- `sql` — Exportar/importar SQLite completo
- `whatsapp` — Compartir contenido por WhatsApp
### Base
- `devconsole` — Consola oculta de 10 toques con copiar/WhatsApp
- `ffmpeg` — Conversion y grabacion de audio/video (MediaRecorder + ruta ffmpeg.wasm)
- `flexbox` — Sistema de layout flexbox — toda distribucion responsiva
- `crud-engine` — Motor CRUD generico conectado a SQLite real
- `sync` — SQLite universal incorporado: embebido sql.js/WASM en APK/HTML y db.db server-side en Flask; IndexedDB solo fallback de desarrollo
- `timectl` — Hora de Costa Rica por defecto (global del dispositivo si es comercial) — es-CR UTF-8
- `ota` — Actualizador OTA propio con puerto unico por app
### Chats
- `burbuja` — Burbuja flotante expandible estilo messenger — crearChat("burbuja",{sala,nombre})
- `completo` — Chat de pantalla completa embebido — crearChat("completo",{sala,contenedor})
- `lateral` — Panel lateral deslizante con pestana — crearChat("lateral",{sala})
- `whatsapp` — Estilo WhatsApp oscuro embebido — crearChat("whatsapp",{sala,contenedor})
- `mini` — Mini consola compacta de una linea expandible — crearChat("mini",{sala})
### Globales
- `notifs` — Notificaciones individuales por OTA (fabrica → SQLite integrado de la app) y globales por PythonAnywhere
- `ota-global` — Actualizaciones OTA globales via PythonAnywhere — un zip por app que se sobrescribe
- `socketio` — Socket.IO vendored offline — chats peer-to-peer usando PA solo como puente (nada se almacena)

## Sistema OTA

La app se actualiza por OTA: el watcher estampa `www/js/ota_stamp.js`,
empaqueta el bundle y lo sirve en el puerto 18716. No modifiques los scripts
de `scripts/` sin autorizacion.

## Estructura

- .afid
- AGENTS.md
- actualizacion.py
- app.py
- basedatos.py
- db.db
- googleauth.py
- monetizacion.py
- requirements.txt
- seguridad.py
- sqlite_helper.py
  - static\herencia.css
  - static\icon.svg
  - static\manifest.json
  - static\pwa.js
  - static\style.css
  - static\sw.js
    - static\css\estilos.css
    - static\css\flexbox.css
    - static\css\logins.css
    - static\js\afmedia.js
    - static\js\apptoken.js
    - static\js\auth.js
    - static\js\avatar.js
    - static\js\bcrypt.min.js
    - static\js\buscador.js
    - static\js\chats.js
    - static\js\datacentro.js
    - static\js\devconsole.js
    - static\js\exportadores.js
    - static\js\ffmpeg.js
    - static\js\global.js
  - templates\index.html
