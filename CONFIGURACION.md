# Kábita — Configuración de infraestructura y servicios

> Documento maestro de configuración. Todo lo que hay que saber para mantener
> la plataforma en pie. Actualizado al 21 de diciembre de 2026.
> NUNCA guardar contraseñas ni claves secretas en este archivo — las claves
> viven como secretos del servidor (Fly) o en variables de entorno (PythonAnywhere).

## Dominio permanente

- **Dominio oficial: https://kabita.top** (también responde www.kabita.top)
- Comprado en Porkbun — DNS administrado ahí mismo
- Espejo técnico que sigue funcionando: https://kabita.fly.dev
- Espejo de respaldo intacto: https://kabita.pythonanywhere.com

### Registros DNS correctos en Porkbun (kabita.top → DNS Records)

```
Tipo A     Host: @     Answer: 66.241.125.77
Tipo AAAA  Host: @     Answer: 2a09:8280:1::264:9a0c:0
Tipo CNAME Host: www   Answer: kabita.fly.dev
```

Borrar cualquier registro ALIAS o CNAME que apunte a pixie.porkbun.com
(ese es el parqueo de Porkbun, no la aplicación).

## Login con Google — URIs de redireccionamiento autorizados

Consola: https://console.cloud.google.com/apis/credentials
Proyecto: `vivid-willow-467101-i9` — cliente `458403509203-u73n95tumk94lvj93ov57k0bafcagssa`

La lista completa correcta es EXACTAMENTE así (sin barra final en ninguna):

```
http://localhost:20716
https://kabita.pythonanywhere.com
https://kabita.fly.dev
https://kabita.top
https://www.kabita.top
```

Si Google responde "Error 400: redirect_uri_mismatch", falta alguna de estas
líneas en esa pantalla — revisar que estén las cinco y guardar.

## Correo electrónico (SMTP)

- Cuenta puente: **lthikingcr@gmail.com** — envía todos los correos de la plataforma
- La contraseña de aplicación de 16 letras NO está en el código ni en este repo:
  - En Fly.io vive como secreto del servidor (`flyctl secrets`)
  - En PythonAnywhere vive en el archivo WSGI como variable de entorno
- Si hay que regenerarla: myaccount.google.com/apppasswords con esa cuenta
- Los correos automáticos salen por: reservación nueva (huésped y anfitrión),
  cancelaciones, notificaciones, reportes y mensajes de consultas en vivo

## El correo interno (Gmail interno de Kábita)

- Ruta: **/correos** — acceso también desde el perfil, botón "Correos"
- Bandejas: Recibidos, Enviados, Archivados, Eliminados y Contactos
- Conversaciones agrupadas por remitente — cada quien con su propio espacio
- Redactor en la misma ventana: WYSIWYG completo, varios destinatarios por coma
  con verificación en vivo, CC oculta y adjuntos (imágenes copiar/pegar, PDF,
  Word, Excel, PowerPoint, TXT, JSON — máximo 5 archivos de 3 MB)
- Contactos: todo emisor se guarda automáticamente (registrado o incógnito)
- Los mensajes de consultas en vivo llegan a los recibidos de TODOS los
  superusuarios con el nombre, teléfono y correo del visitante

## Consultas en vivo (chat)

- NO es un bot ni asistente — es canal directo de correo con la administración
- Botones: "Ayuda para registrarme" y "Soporte técnico" — nada más
- Cualquier persona escribe, tenga cuenta o no
- Sin cuenta: modal obligatorio de nombre + teléfono + correo antes de enviar

## Despliegue

- Producción: Fly.io, aplicación `kabita` — `flyctl deploy -a kabita --remote-only`
- Respaldo: PythonAnywhere (kabita.pythonanywhere.com) — archivos por API + reload
- Código fuente: github.com/kerm1977/appfactory, rama main, carpeta proyectos/web/cabinasymas
- Cada cambio va a los DOS servidores y al repo

## Superusuarios

- kenth1977@gmail.com
- lthikingcr@gmail.com

Reciben todas las consultas en vivo, reportes y notificaciones de la plataforma.

## Pruebas

- Correo de prueba SMTP (solo superusuarios, momentáneo): /api/correo/prueba
- Cuenta de pruebas: cogofancr@gmail.com
