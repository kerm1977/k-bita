# BLINDAJE — Cabinas y Estadías Costa Rica
> Documento de protección de la plataforma. **TODO lo aquí descrito está verificado en producción y NO se puede modificar, mover ni eliminar** salvo orden explícita y directa de Kenneth. Si una mejora futura toca cualquiera de estas piezas, primero se lee este documento y se preserva el comportamiento exacto descrito.

---

## 1. Consola de diagnóstico (bitácora) — `static/js/bitacora.js`

**Comportamiento blindado:**
- La consola **NUNCA aparece por sí sola**. El botón `#bitacoraBoton` nace con `display:none` y permanece invisible en la pantalla para cualquier usuario normal.
- **Solo dos caminos la despiertan:**
  1. El enlace de soporte `/?soporte` — al abrir la página con ese parámetro la consola aparece y se abre directo en el panel.
  2. El acceso secreto: **10 toques seguidos** (con menos de 1.5 segundos entre cada uno) sobre el título "Cabinas y Estadías" muestran el botón; otros 10 toques lo esconden de nuevo. La cuenta se reinicia si pasan más de 1.5 segundos sin tocar.
- El registro silencioso funciona **siempre por detrás**, visible o no: errores de JavaScript con archivo y línea, promesas rechazadas, errores/avisos de consola del navegador, respuestas HTTP 404/500, fallos de red, clics en botones, cambio de tema, cambio de moneda, estado de sesión.
- Los errores viajan al servidor vía `POST /api/v1/bitacora` y se guardan en SQLite para soporte técnico.
- El panel trae el botón verde **WhatsApp** — envía los errores (o los últimos registros) junto con la página y el navegador al **+506 8622 7500** vía enlace `wa.me` en formato internacional: abre igual desde Costa Rica, Estados Unidos, China o cualquier país con WhatsApp. El número y el formato mundial no se cambian.
- **REGLA DE ORO — jamás tocar:** la bitácora NO registra ni re-reporta sus propios errores ni las peticiones a URLs de bitácora. Romper esto causa una tormenta infinita de peticiones (ya ocurrió una vez). Las funciones `reportar()` y el wrapper de `fetch` **deben seguir excluyendo las URLs de bitácora siempre**.

## 2. Chat — `static/js/chat_widget.js` + `chat_socket.py`

**Comportamiento blindado:**
- La ventana `#chatVentana` abre **100% centrada** horizontal y vertical (translate -50%,-50%), tamaño 380x560px.
- Al abrirse aparece el **velo difuminado** `#chatVelo` con blur(7px) detrás, controlado por `sincronizarVelo()` — cualquier cambio en el chat debe mantener esa sincronización.
- El **badge rojo** `#chatBadge` cuenta mensajes recibidos con el chat cerrado (hasta 9+) y se limpia solo al abrir.
- **Barra permanente de 4 botones** arriba del campo de texto: 👤 Administrador / 🏨 Empresa directa / 🛠 Soporte técnico / ☰ Menú. No se quita ninguno.
- **Soporte técnico guía 3 pasos exactos:** (1) abrir el enlace `/?soporte` que el bot deja cliqueable, (2) filtrar por errores o avisos en la consola, (3) copiar y pegar en el chat.
- **El buscador del bot consulta SQLite real** (`buscar_estancias` en chat_socket.py): normalización sin tildes ni mayúsculas, plural/singular, distancia de edición ≤1/≤2, prefijo-4. Busca en nombre, tipo, cantón, provincia y descripción.
- Las respuestas con estancias incluyen **enlaces de ruta**: Google Maps y Waze con las coordenadas exactas, y descarga GPX `/api/v1/estancia/<id>/gpx`.
- `enlazar()` convierte rutas internas en enlaces cliqueables — **los enlaces son relativos** para que funcionen en PC, celular LAN y cualquier host.

## 3. Sistema de reportes — `api_v1.py` + `static/js/estancia.js`

**Comportamiento blindado:**
- Botón `#btnReportar` (bandera roja) **abajo de la sección Anuncios y noticias**, inyectado por `cablearReporte()` con reintentos hasta que la sección exista.
- Modal con 8 etiquetas: fraude o estafa, publicidad engañosa, precios falsos, maltrato al huésped, insalubridad, cobros indebidos, discriminación, otro motivo.
- Editor WYSIWYG con negrita/cursiva/subrayado/listas.
- **Advertencia legal blindada:** calumnia o injuria, artículos 146 y 147 del Código Penal de Costa Rica — en el modal antes de enviar y en la confirmación. No se suaviza ni se quita.
- Validaciones: motivo obligatorio, texto mínimo 20 caracteres.
- **Escalado automático en el servidor:** 3er reporte → `bloqueada_temporal`; 5to → `eliminada`. Ambos estados excluyen la estancia del listado público.
- Cada reporte inserta notificación a **todos los superusuarios** con: identificador del comercio, nombre, responsable, teléfono, motivo y detalle.
- El endpoint devuelve `{ok, total}` — el conteo de reportes es la fuente de verdad del escalado.

## 4. Encabezado — `static/js/sesion.js` + `css/tico/tico_4_1.css`

**Comportamiento blindado:**
- La marca "Cabinas y Estadías / Costa Rica" **jamás queda debajo ni tapada por los botones**: se encoge proporcionalmente (clamp) y los botones la empujan en flujo flex normal.
- El botón de sesión es **ícono redondo sin palabra** (`.btn-icono-redondo`): puerta-entrar cuando no hay sesión, puerta-salir cuando la hay. Un toque en salir cierra sesión.
- La bienvenida con nombre `#pillBienvenida` existe solo en pantallas ≥900px; debajo se esconde sola.
- Moneda en pantallas chicas muestra solo símbolo ₡/$.

## 5. Hero temporizado — `static/js/hero_temporizado.js`

**Comportamiento blindado:**
- Eyebrow + título + descripción visibles **1 minuto** para usuarios sin sesión, luego ocultos 48 horas (localStorage `hero_oculto_hasta`).
- El **ojito** `#heroOjito` esconde las tres piezas **para siempre**: con sesión se guarda en el servidor (`POST /api/auth/preferencia` clave `hero_oculto` valor `nunca`) para que aplique en todos los dispositivos; sin sesión cae a localStorage `hero_nunca_mas`.
- Las **tres piezas se esconden juntas siempre** — nunca una sola.

## 6. Carrusel — `static/js/carrusel.js`

**Comportamiento blindado:**
- **Arrastrar NUNCA abre tarjetas:** movimiento >7px con mouse o >10px horizontal en táctil es arrastre y solo desplaza. Solo un toque limpio abre la tarjeta. La supresión del clic va en fase de captura — no se reemplaza por preventDefault en mousedown (eso rompe el scroll nativo).
- Velocidad de flujo 0.55 px/frame. Las pestañas de categorías (`js/tabs_flujo.js`) fluyen **derecha a izquierda** a 0.18 px/frame — siempre más lentas que el carrusel.

## 7. Filtros y mapa — `static/js/mapa_busqueda.js` + `js/tico_precios.js` + `js/mapa.js`

**Comportamiento blindado:**
- `cumpleFiltrosMapa()` entiende **las dos formas de datos**: muestras (tags{}) y registradas (filtros[], coordenadas lat/lng directas). No se simplifica a una sola forma sin migrar los datos.
- `window.refiltrarMapa()` se llama **al inicio de cada `renderCards()`** — los pines obedecen TODOS los filtros siempre: precio (piso ₡5.000), categoría, zona, provincia, cantón, accesibilidades.
- El rango de precios vive **dentro del panel del mapa**, arranca en ₡5.000, y mientras esté en el piso no filtra nada.
- Popups de pines: Google Maps, Waze, WhatsApp (si hay teléfono) y Ver detalles — con las coordenadas exactas.
- **La caja de atribución del mapa está eliminada para siempre** (`.maplibregl-ctrl-attrib{display:none!important}`) — jamás reaparece.
- Fechas ancladas a **Costa Rica UTC-6** (`hoyCostaRica()`): entrada mínima hoy, máximo mañana; salida por defecto +4 noches.

## 8. Detalles de estancia — `static/js/estancia.js`

**Comportamiento blindado:**
- Botones **Cómo llegar — Google Maps / Waze** debajo del mapa, construidos desde coordenadas registradas (fallback a enlaces manuales).
- **NO existe botón "Contactar por WhatsApp Directo"** — fue eliminado por duplicado; solo queda "Compartir por WhatsApp". No reintroducir.
- **Estadísticas del dueño** — botón "Estadísticas de tu comercio" visible solo para el dueño registrado o superusuario (endpoint `/es-mia` decide, jamás el cliente). Conteo de vista/llamada/compartir/mapa en `estancia_eventos` (consultas.db), reservas activas con cancelación, cancelaciones, calificaciones y anuncios con eliminación.
- **Privilegio de gestión de reservas** — solo quien creó la reservación (huesped registrado), el dueño de la estancia o un superusuario pueden ver el menú de gestión y ejecutar cancelar/mover/eliminar. Se enforcea en el SERVIDOR (`_puede_gestionar_reserva`, 403) y la bandera `gestionable` viene en disponibilidad — cualquier otra persona solo ve el aviso de días reservados, jamás los botones.
- **Modal de reservación rediseñado** — JAMÁS alerts/confirms nativos: toda confirmación usa `confirmarTema`/`avisoTema` del tema, y cancelar exige doble confirmación con la regla de las 48h dentro del propio modal. No existen los botones adelantar/atrasar día. "Reemplazar estas fechas" hace parpadear los días viejos en el calendario y al escoger el rango nuevo las viejas se liberan solas; "Agregar más noches" mantiene las viejas intactas y reserva las nuevas aparte.
- La bandera de reporte va abajo de Anuncios y noticias — no junto a compartir.

## 9. Estética fija

- Cápsula de búsqueda fondo `#F3EDE3` (claro) / `#0d1013` (oscuro) — apenas más oscura que el lienzo.
- Footer: marca centrada coronando (Lora), manifiesto **sin** la pastilla "Sin Google" (fue eliminada a petición — no reintroducir), compromiso con viñetas doradas, línea de la Tribu centrada.
- Modal de provincias: tarjetas temáticas con íconos y descripciones, dos niveles provincia→cantón. `#destinationSelect` es un botón, no un select.
- Botón "Promociónate gratis" **sin ícono de casita** — solo texto.

## 10. Datos de muestra

- 6 estancias sembradas en SQLite real (ids 2-7, estado `aprobada`) + Los Santillos (id 1). **Deben limpiarse antes del lanzamiento** — son desarrollo, no producción.

## 11. Reglas operativas blindadas

- Puerto 20716 fijo. Al reiniciar: `netstat -ano | grep ':20716' | grep 'LISTENING'` — el grep LISTENING es **obligatorio** o se mata Firefox por accidente.
- Jamás reiniciar Firefox ni tocar puertos ajenos.
- Jamás `del` en la PC de Kenneth.
- Jamás tocar: módulos de exportar/importar Java, permisos, conexión SQLite interna directa, OTA/actualizaciones/notificaciones — salvo orden explícita.
- Toda mejora de infraestructura va SOLO en la matriz — nunca parches en apps individuales.
- localStorage/IndexedDB solo como emergencia sin internet; SQLite es la base principal siempre.

## Perfil del anfitrión (intocable)
- `/perfil` es el centro del anfitrión: datos personales editables (nombre/teléfono), cambio de contraseña verificando la actual, y la lista de SUS estancias con número de identificación. El superusuario ve todas; el anfitrión solo las suyas — el servidor lo enforcea, no la pantalla.
- `/api/v1/estancia/<id>/editar` solo acepta campos de la lista blanca (horario, promos, temporadas, teléfono, descripción, precios) y solo del dueño o super — jamás abrirla a otros campos ni otros roles.
- El PIN y la llave de recuperación NUNCA se tocan desde el perfil.
- El botón "Ver mi perfil" del encabezado solo existe con sesión; en pantalla angosta se compacta a círculo.

## Registro unificado (intocable)
- La sección "Tu cuenta de anfitrión" NACE OCULTA en el HTML y solo aparece cuando el servidor confirma que NO hay sesión. Jamás debe parpadear visible para un anfitrión logueado.
- El login en línea intercambia el contenido DENTRO de la misma sección — nunca se sale de la página ni se pierde un dato digitado.
- El borde iluminado giratorio (conic-gradient + @property) marca la sección como indispensable — no quitarlo.
- La clasificación de alojamientos es la lista de 11 tipos (Hotel, Cabina, Cabaña/Chalé, Hostal, Apartotel/Apartamento, Glamping, Zona de camping, Villa/Casa de vacaciones, Eco-lodge, Bed & Breakfast, Estancia económica) — misma lista en registro, pestañas y TIPOS_PIN del mapa. La playa/montaña la resuelven los filtros de zona, NUNCA duplicando tipos.

## Mapa progresivo (intocable)
- NUNCA se pintan todos los pines de golpe: lejos una muestra (~55), al acercarse más (90, 160), y bien cerca (zoom 11+) todo lo visible.
- La selección prioriza SIEMPRE el precio medio (cercanía a la mediana) — ni los caros ni los baratos se adelantan.
- Los pines se repintan por diferencia de claves: los que siguen no se tocan; los nuevos brotan con burbujita WebAudio; los que salen se hunden 340ms.

## Asistente de registro (intocable)
- El botón "?" va apilado sobre la burbuja del chat, solo en /registro. Guía en 16 pasos con secciones parpadeando (clase asis-destacada) y tooltip con flecha — cero CDNs.
- El asistente explica qué es opcional (cómo llegar, redes, horario) y qué no — no convertirlo en validador.

## Chat omnipresente (intocable)
- El chat va en TODAS las páginas (index, registro, cuenta, perfil, estancia) — quitarlo de alguna es romper el contrato.
- La barra son píldoras pequeñas repartidas a lo ancho: Administrador, Empresa directa, Ayuda para registrarme, Soporte técnico, Menú — no volver a botones cuadrados saturados.
- El bot de respaldo responde y avisa al dueño, NUNCA reemplaza la atención personal.

## Ingreso con Google (intocable)
- El botón "Continuar con Google" va arriba de las pestañas en /cuenta — flujo server-side en googleauth.py (cero JS de Google en el navegador). El secreto vive en .env y NUNCA se commitea.

## Ayuda al registro (intocable)
- El bloque "¿Te cuesta la tecnología?" con el botón verde de WhatsApp (+506 8622 7500) va al final del formulario — quien no puede solo, recibe guía o registro asistido.

---

## 12. Retroalimentación de huéspedes — SISTEMA COMPLETO BLINDADO: botón compartir, comentarios, estrellas y página /retro — `static/js/estancia.js` + `api_v1.py` + `templates/retro.html` (BLINDADO TOTAL — PROHIBIDO volver a tocar ni el botón, ni los comentarios, ni las estrellas, ni la página que se envía)

**Comportamiento blindado:**
- Sección **"Lo que dicen los huéspedes"** al final de los detalles: orden vertical obligatorio Anuncios y noticias → huéspedes → reportar (reportar siempre lo último de la página, reubicado por `moverReportarAlFinal` aunque cargue tarde).
- Encabezado de la sección: **hr fino difuminado** (gradiente transparente→dorado→transparente), luego la **puntuación grande** (número dorado 2rem + 5 estrellas rellenas según promedio + conteo de votos) leída de `calificaciones` de la API.
- Solo se publican comentarios con **doble condición exacta**: 4-5 estrellas Y comentario escrito Y consentimiento explícito del huésped. Con 3 estrellas o menos, o sin texto, la pregunta de publicar **jamás aparece**.
- El comentario **siempre es privado para el anfitrión** (tabla `comentarios` + notificación al dueño); `publico=1` solo cuando el huésped consintió.
- En detalles: la sección Califícanos completa **no existe para usuarios sin sesión** — ni estrellas, ni campo, ni botones. Con sesión: estrellas, textarea, caja punteada verde de consentimiento (visible solo con doble condición, reacciona en vivo al escribir), botón dorado **"Enviar comentario"** que aparece al escribir y empuja el comentario sin inventar estrellas (estrellas=0 si no votó — no altera el promedio).
- **Página `/retro/<id>`** — la que el anfitrión comparte por WhatsApp: ficha del local arriba (nombre, tipo, zona, teléfono con botón verde wa.me), agradecimiento personalizado, estrellitas, comentario, misma doble condición, huella de navegador `retro_huella` para voto único sin cuenta. Las estrellas siempre suman al mismo promedio del comercio.
- Botón **"Compartir por WhatsApp la calificación"** en la fila de acciones — visible solo para el dueño de la estancia o superusuario (decidido en servidor).


**Blindaje total adicional (2026-12-11):**
- El botón verde **"Compartir por WhatsApp la calificación"** vive clavado dentro de la sección Califícanos (bajo "Enviar comentario"), visible solo para dueño o superusuario vía `GET /api/v1/perfil` (es_super/estancias). Al tocarlo copia el enlace `/retro/<id>` al portapapeles y abre WhatsApp con el saludo personalizado del hotel y el enlace solo al final en línea propia.
- Las **6 etiquetas predeterminadas** de /retro (excelente, muy buena, perfecto, más o menos, no estuvo bien, prefiero no comentarlo) y la combinación etiqueta+texto libre como comentario final — intocables.

**Moderación de comentarios (regla sagrada 2026-12-11):** ni usuarios ni anfitriones pueden borrar lo que dicen los huéspedes — **solo superusuarios y administradores**, con el modal de 3 pasos que exige escribir la palabra "eliminar". La visibilidad completa de la sección Califícanos (resumen + nota + compartir) es solo para anfitrión dueño, superusuarios y administradores; los clientes y el público no la ven — solo ven los comentarios públicos de huéspedes. La calificación se hace exclusivamente desde la página /retro compartida por WhatsApp; al enviar, regresa sola a los detalles del comercio.

## 13. Anuncios y noticias — `static/js/estancia.js` (BLINDADO — no tocar nunca más)

**Comportamiento blindado (actualizado por orden explícita 2026-12-11):**
- Sección "Anuncios y noticias" en los detalles, alimentada por `/api/v1/estancias/<id>/anuncios` (ordenados por `momento` DESC — el más nuevo primero). Su posición en la página es **antes** de "Lo que dicen los huéspedes".
- **El formulario de programar anuncio jamás lo ven clientes ni usuarios sin sesión** — solo el anfitrión dueño y superusuarios.
- **Los visitantes ven la lista en texto plano**: tipo en negrita, texto del anuncio, fecha del evento, y la fecha y hora exacta de publicación en pequeño. Los anuncios publicados en los últimos 7 días llevan la **píldora verde "nuevo"**. No se mueve ni se rediseña.

## 14. Compartir la estancia — `static/js/estancia.js` (BLINDADO — no tocar nunca más)

**Comportamiento blindado:**
- Sección/botón **"Compartí esta estancia"** comparte el enlace del comercio por WhatsApp. Es la ÚNICA vía de compartir el comercio (no existe botón de contacto directo duplicado). No se altera.

## 15. Imagen del comercio — `static/js/estancia.js` + `registro_props.py` (BLINDADO — no tocar nunca más)

**Comportamiento blindado:**
- Toda estancia lleva **siempre imagen de cuerpo**: su foto real si la subieron; si no, una de las 6 ilustraciones (`monteverde, dota, caribe, arenal, pacifico, cerro`) asignada de forma **estable por id** — la misma escena para el mismo comercio en carrusel y detalles.
- Las fotos del registro se comprimen a WebP máx 1400px y se guardan en `static/uploads/fotos/` con nombre sha256 — ese pipeline no se toca.

## 16. Tarifas, pagos directos y formas de pago — `static/js/estancia.js` (BLINDADO — no tocar nunca más)

**Comportamiento blindado:**
- Las secciones de tarifas (rangos/temporadas), pagos directos y formas de pago aceptadas de los detalles quedan congeladas tal como están en producción. 0% comisión — los pagos son directos al anfitrión. No se rediseñan ni se reordenan.

## 17. Reserva tu estadía — `static/js/estancia.js` (BLINDADO — no tocar nunca más)

**ACTUALIZACIÓN POR ORDEN EXPLÍCITA (2026-12-11) — sistema de cupo por personas:**

- La capacidad del comercio es en PERSONAS unitarias, calculada desde los tipos de habitación declarados en el registro (single 1, doble 2, triple 3, cuádruple 4, quíntuple 5, séxtuple 6). Respaldo: el campo capacidad del registro.
- Varias reservas pueden compartir las mismas fechas mientras la suma de personas por día no sobrepase la capacidad — el cupo JAMÁS se sobrepasa (409 con detalle por día).
- Toda reserva exige indicar para cuántas personas es (selector en el resumen antes de confirmar, máximo = capacidad del comercio).
- La confirmación muestra los espacios libres que quedan del comercio para esas fechas.
- El calendario bloquea en rojo solo los días de CUPO LLENO — los colores no cambian (orden expresa del usuario).
- Las reservas viejas sin personas cuentan como cupo completo (comportamiento heredado).
- Cuando una fecha llega a cupo lleno, el anfitrión recibe la notificación "tu comercio tiene el cupo lleno para esos días" en su centro de notificaciones.
- El registro muestra la capacidad máxima calculada en vivo al declarar habitaciones y sincroniza el campo capacidad.
- El error de cupo detalla por día cuántos espacios libres quedan.
**Comportamiento blindado:**
- El flujo de reserva (calendario de disponibilidad, selección de rango, confirmación) queda congelado tal como está en producción, junto con el modal de gestión ya blindado en la sección 8. No se modifica.

## 18. Barra de búsqueda del hero — `templates/partials/hero.html` + `static/js/tico/tico_eventos.js` (BLINDADO 2026-12-13 — no tocar nunca más)

**Comportamiento blindado (orden explícita de Kenneth):**
- En **vista PC** la barra de búsqueda `#liveSearch` va **SIEMPRE a la par** del campo Destino / Zona dentro de `.search-grid` (dos columnas 1.25fr / 2fr). NUNCA cae a la fila de abajo.
- **Solamente en vista móvil** (≤ 640px) la grilla colapsa a una columna y el buscador se acomoda abajo — ahí sí.
- El centinela fantasma del buscador pegajoso (`buscador-fijo`) arranca con `display:none` y solo existe en pantalla ≤ 640px: es un item más de la grilla y en PC empujaba el buscador abajo — ese fue el error original, prohibido reintroducirlo.
- PROHIBIDO volver a modificar el diseño de la barra de búsqueda salvo orden explícita de Kenneth que mencione este blindaje.

## 19. Flujo automático de las pestañas de categoría — `static/js/tabs_flujo.js` + `static/js/arrastre_tabs.js` (BLINDADO 2026-12-13 — no tocar nunca más)

**Comportamiento blindado (orden explícita de Kenneth):**
- Las pestañas (Todas las estancias, Hotel, Cabina, Cabaña/Chalé, Hostal, Apartotel, Glamping…) se desplazan **solas de derecha a izquierda en bucle infinito, lento y suave** (0.18 px/frame, más lento que el carrusel de tarjetas a 0.55), con clones para bucle sin costura.
- Se pausa al pasar el mouse o tocarlas; arrastre orgánico con inercia en mouse y táctil.
- La posición se acumula en variable propia `posicion` — JAMÁS leyendo `scrollLeft` de vuelta para sumar: con devicePixelRatio 1 el navegador redondea scrollLeft a enteros y el paso de 0.18px nunca se acumula (ese fue el error que las congeló, prohibido reintroducirlo).
- PROHIBIDO volver a modificar el dinamismo del cruce de las pestañas/tarjetas salvo orden explícita de Kenneth que mencione este blindaje.
- Google OAuth: la redirect uri esta CLAVADA a `http://localhost:20716` en googleauth.py — es la unica registrada en la consola. PROHIBIDO hacerla dinamica: regresa el error 400 redirect_uri_mismatch (blindado 2026-12-17).

## Sistema de verificacion de comercios (2026-12-18)
PROHIBIDO modificar: verificacion.py, static/js/revision.js, static/js/verificado_modal.js,
la funcion adornarVerificacionEstancias en perfil_parte6, el css del escudito en tico_4_1_parte3,
la linea 'verificado' en listar_propiedades de registro_props y la triple confirmacion.
El registro de verificaciones es inmutable.
POSICION DEL ESCUDITO SELLADA DE POR VIDA (2026-12-22, orden literal del dueno): esquina
inferior derecha ENCIMA de la foto de la tarjeta — vive dentro de card-visual en tico_render.js
con position:absolute bottom:8px right:8px en tico_4_1_parte3.css. PROHIBIDO moverlo, quitarlo
de esa zona o cambiar bottom/right — no se vuelve a tocar jamas.

## Blindaje 2026-12-18 (terminante, orden directa del dueno)
1. PROHIBIDO volver a colocar la pildora/boton de Administrar dentro o cerca de la barra de navegacion superior (.est-nav) — el unico camino de administracion es el engranaje flotante arriba del boton de WhatsApp. La pildora pillAdministrar fue eliminada por superponerse a los enlaces.
2. PROHIBIDO volver a colocar la tarjeta de compartir (est-compartir-card) en la zona del footer — ni para anfitriones, ni superusuarios, ni nadie, jamas. Eliminada por completo de esa zona.

## Blindaje 2026-12-19 — botones sagrados del anfitrion y superusuarios (orden explicita del dueno)
1. El engranaje de administrar (#btnInfoFlotante) y el boton redondo de compartir (#btnCompartirFlotante), flotantes arriba del boton de WhatsApp en la pagina de estancia, son SAGRADOS.
2. TOTALMENTE PROHIBIDO desaparecerlos, eliminarlos, tocarlos o cambiarlos de posicion — solo una orden explicita del dueno puede moverlos.
3. Siempre visibles para el anfitrion dueno de la estancia y los superusuarios; invisibles para el resto. La visibilidad depende de /api/v1/yo con es_super — ese campo es parte del blindaje y jamas se quita.

---

## BLINDAJE 2026-12-19 (tercera ronda) — flujo de administrar COMPLETO — orden terminante del dueno

Totalmente prohibido modificar cualquiera de estos comportamientos salvo orden explicita:

1. **El engranaje de administrar abre el formulario IDENTICO al de promocionate gratis** en modo edicion (`/registro?editar=<id>`) — una sola cara, jamas dos versiones del formulario. La ruta `/administrar/<id>` solo redirige ahi.
2. **Toda la informacion va precargada** en cada una de las 12 tarjetas — el formulario llega lleno con los datos reales de la estancia y de la cuenta.
3. **La tarjeta de cuenta de anfitrion (indispensable) SIEMPRE visible en administrar** con sus 7 campos: nombre completo, correo electronico, telefono personal, PIN, verificar PIN, contrasena, verificar contrasena — la regla original de esconderla con sesion activa NO aplica en modo edicion.
4. **El correo electronico es intocable** — ese ES la cuenta. PIN y contrasena salen enmascarados y se cambian inline: PIN con pin anterior o llave descargada; contrasena con actual+nueva+verificacion. Tras cada cambio la llave JSON nueva se descarga sola y la vieja muere.
5. **Todo lo demas es editable**, incluso el tipo de alojamiento — la triple confirmacion de seguridad SOLO obedece clics reales del usuario, jamas la precarga automatica. Al entrar a administrar se pasa directo sin advertencias.
6. **Botones Expandir todo / Colapsar todo** arriba de las tarjetas; al colapsar quedan solo numero y titulo; cada tarjeta colapsa sola tocando su titulo.
7. **Titulos de las tarjetas alineados a la izquierda**, "indispensable" arriba del titulo de la cuenta.
8. El flujo de trabajo completo: entrar a la estancia → engranaje → formulario lleno → editar → guardar. Prohibido alterarlo.


## Cuarta ronda — sistema completo de huespedes, boletos y check-in (2026-12-19)

Orden explicita de Kenneth: todo esto queda blindado y totalmente prohibido modificarlo sin una orden explicita.

1. **Colapso exclusivo en administrar**: al tocar el titulo de una tarjeta, esa se abre y todas las demas se cierran solas. Nunca dos tarjetas abiertas por clicks individuales.
2. **Boletos universales**: ninguna reserva puede quedar sin referencia — el backfill automatico en la lista de huespedes es permanente.
3. **Modal de check-in compartido e identico** en estancia y administrar — una sola cara (checkin_compartido.js + checkin_boleto.js): asignacion de habitacion con codigo alfanumerico de 5, nota, telefono propio con numero o extension, amenidades y accesibilidad.
4. **Entrega de habitacion y recordatorio**: fecha y hora de entrega visible en el check-in, trigger recordame con horas o un dia antes, modal de aviso al anfitrion respetando esas horas.
5. **El formato del aviso de salida por whatsapp es sagrado**: titulo en negrita y mayuscula, CHECK-OUT, recordatorio con fecha y hora del sitio, recomendaciones en cita (barra vertical) sin apurar a nadie — objetos personales y controles en recepcion — y cierre en italica.
6. **Reimpresion y reenvio del boleto**: mismo canvas original con QR grande, descarga PNG y comparticion nativa con la imagen adjunta; en computadora descarga + arrastre porque whatsapp web no acepta archivos por enlace.
7. **Huespedes en administrar**: tarjetas ordenadas por habitacion con horas de entrada/salida, pildora verde de activo dentro del rango, sin cuadro de notas en la lista, boton ingresar y ver mas detalles.
8. **Respaldo de huespedes**: exportar/importar JSON y TXT separado por linea HR, compartir la lista por whatsapp o correo; la importacion solo actualiza por referencia — jamas crea reservas ni toca el motor de reservacion.

## Quinta ronda — tarjetas, checkout personalizable y era de produccion (2026-12-20)

Orden terminante del dueno — nada de esto se modifica sin orden explicita que mencione este blindaje:

1. **Colapso exclusivo en administrar**: una sola tarjeta abierta a la vez — al tocar un titulo esa se abre y todas las demas se cierran solas; tocarla de nuevo la cierra. SIN flechita junto al titulo (se elimino por antiestetica). Debajo del titulo va el label pequeno en formato de codigo que dice `toca para expandir` o `toca para colapsar` segun el estado.
2. **Mensaje de checkout personalizable**: boton "personalizar mensaje de checkout" arriba del de whatsapp en el check-in; editor con variables {nombre} {fecha} {hora} {estancia} y formatos de whatsapp; se guarda en el servidor por estancia y el aviso envia el mensaje exacto del anfitrion. Vacio + guardar = vuelve el original sagrado de la cuarta ronda.
3. **Reenvio del boleto**: el PNG queda pre-renderizado desde que se dibuja el boleto — el toque comparte al instante. En celular la comparticion nativa adjunta la imagen directo en whatsapp; en computadora la imagen se copia sola al portapapeles (Ctrl+V en la conversacion) y ademas se descarga el PNG.
4. **Calificacion de la tarjeta — posicion sagrada**: una sola vez, ARRIBA del nombre, con la apariencia de estrella dorada grande + numero en negrita + conteo de resenas. Prohibida abajo junto al boton. El boton "Ver detalles" queda centrado en el pie.
5. **Era de produccion — cero ficticios**: ninguna estancia de muestra, ni en las bases de datos ni quemada en el frontend. PROPERTIES nace vacio y solo entran las estancias reales registradas por anfitriones via /api/propiedades/lista. Las 6 muestras originales (bosque nuboso, quetzal real, casa caribeña, mirador arenal, estudio minimalista, cerro de la muerte) quedaron eliminadas por orden explicita — el blindaje viejo de correspondencia de ids quedo sin efecto.
6. **Icono de la barra eliminado**: no hay logo en la barra — solo queda la prevista (span oculto en hero.html) para cuando el dueno entregue uno nuevo. No restaurar ninguno de los logos anteriores.
7. **Chat por HTTP, jamas websockets**: el worker unico del servidor muere con cualquier conexion permanente (25s de secuestro por pestaña). El chat usa POST instantaneo — prohibido reintroducir socket.io o cualquier conexion abierta.
8. **Base de datos — reglas sagradas del motor**: las conexiones compartidas del nucleo y consultas NUNCA se cierran (el motor se auto-revive); las tablas madre (reservaciones, calificaciones) y las migraciones de columnas viven centralizadas en inicializar() y son idempotentes — prohibido crearlas sueltas en otros modulos.

## Sexta ronda — registro completo reestructurado, era de produccion (2026-12-20)

Orden terminante del dueno — nada de esto se modifica sin orden explicita que mencione este blindaje:

1. **Paso 4 en dos modos excluyentes**: botones "Agregar direccion por medio de enlace" y "Agregar la direccion manualmente" — uno activo apaga visualmente al otro y oculta sus campos. El modo enlace lleva la guia del flujo (buscar en google maps o waze, compartir, copiar, pegar, pin automatico); el manual lleva provincia, canton y direccion exacta. El candado de ubicacion protegida cubre los dos botones.
2. **Paso 8 horario**: "Abierto 24/7 — todos los dias" es UN solo boton fusionado que deshabilita el personalizado mientras este activo; la nota "configura cada dia" va separada de las pestañas con aire y linea punteada; cada dia deseleccionado muestra la pildora roja CERRADO junto al nombre, pc y movil.
3. **Paso 9 propio — Check-in / Check-out**: tarjeta independiente fuera del horario, con la guia tipo cita que explica en español entrada y salida y que de ahi salen los avisos automaticos. Ya no existe checkbox checkin_checkout en disponibilidad.
4. **Pasos 10/11/12 separados**: habitaciones y camas (10), tiendas de campaña (11), glamping (12) — cada uno en su tarjeta con trigger "no aplica" junto al titulo que COLAPSA el bloque entero dejando solo el titulo. Camping y glamping: tiendas de 1 a 6 personas con colchon y sin colchon, condiciones MULTISELECCION (se pueden marcar varias); glamping NO tiene opciones de techo porque lo lleva por naturaleza. La capacidad maxima suma todo lo activo; la validacion acepta cualquiera de los tres; los datos viajan en la columna alojamiento_extra.
5. **Tipo de alojamiento multiseleccion**: checkboxes — la persona puede marcar glamping y zona de camping o todas las que aplique; el valor guardado va unido con ' · '; la edicion remarca cada uno; al menos uno es obligatorio.
6. **Multicuenta clara**: con sesion activa, bajo "Promocionate gratis" aparece en apariencia de cita guia-promo los nombres de las estancias que ya tiene y el mensaje de que puede crear una o muchas bajo la misma cuenta sin otro correo; la seccion de cuenta no aparece con sesion. El texto nunca asume que ya tiene estancias.
7. **Amenidades recreativas**: area de juegos para niños, zona de recreacion, canchas de futbol y basquetbol, cancha de tenis — con su nombre bonito en la ficha publica.
8. **Guias tipo cita**: el estilo guia-promo es el estandar de las explicaciones — redes sociales explica como copiar y pegar el enlace de cada red; check-in/out explica entrada y salida; enlace de direccion explica el flujo del pin.
9. **Renumeracion final de pasos**: 1 cuenta, 2 tipo, 3 instalaciones, 4 donde esta, 5 mapa, 6 precios, 7 promos, 8 horario, 9 checkin/out, 10 habitaciones, 11 camping, 12 glamping, 13 amenidades, 14 redes, 15 foto. Prohibido reordenar.

---

# BLINDAJE — SÉPTIMA RONDA (2026-12-20)

Órdenes directas de Kenneth en esta jornada. INTOCABLE salvo orden explícita que mencione este blindaje.

1. **Tercer modo de dirección: Ubicación actual (GPS)** — paso 4 tiene TRES botones excluyentes: por enlace, manualmente y ubicación actual. Al activar uno, los otros dos se apagan. El bloque GPS lleva su guía tipo cita y el botón "Poner el pin donde estoy". El candado de ubicación protegida en edición cubre los tres botones de modo.
2. **"Zona de camping" pasó a llamarse "Camping"** en el tipo de alojamiento, en las pestañas del home y en los pines del mapa — renombre consistente en todo el sistema, jamás se revierte a la palabra zona.
3. **Guía del pin manual** — en el modo manual del paso 4 hay una cita que explica que en el paso 5 la persona planta el pin a mano exactamente donde está su estancia.
4. **El anfitrión JAMÁS se autocalifica** — la sección Calificanos no existe visualmente para el dueño de la estancia; el servidor devuelve 403 si fuerza el API; y si abre su propio enlace /retro le salta el modal "No podés autocalificarte" con botones "Volver a tu estancia" y "Volver a tu cuenta". Superusuarios y demás clientes SÍ califican.
5. **Voto único por persona** — una misma cuenta (o huella de invitado) tiene UNA calificación por estancia: recalificar EDITA la anterior, nunca duplica. Ya estaba en el servidor y queda blindado.
6. **Motor antiduplicidad** — nunca existen dos estancias idénticas: mismo GPS (±20m) + mismo tipo de alojamiento + mismas instalaciones = duplicado rechazado con 409 en la creación, sin importar la cuenta. La lista del home jamás sirve dos filas con el mismo id.

---

# BLINDAJE — OCTAVA RONDA (2026-12-25)

Órdenes directas de Kenneth en esta jornada. INTOCABLE salvo orden explícita que mencione este blindaje. Todo verificado en producción con pruebas reales end-to-end.

1. **Página completa de reservación `/reserva/<id>`** — al tocar una reservación se abre la página entera (jamás un modal) con: comprobante descargable CON el código QR escaneable de la referencia, nombre/correo/teléfono del huésped, número de reservación, fechas, noches, precio cancelado, estado, fecha y hora exacta de creación en horario de Costa Rica, y la forma de pago seleccionable: SINPE con número, transferencia con número de cuenta que la recibió, o efectivo en colones/dólares. La columna de dueño en propiedades se llama `dueno` — NUNCA `propietario` (ese error tiró un 500 en producción).
2. **Cancelar y eliminar con doble confirmación** — debajo de la forma de pago. Cancelar pide escribir `CANCELAR` en mayúsculas exactas: la reserva queda en el registro con estado cancelada pero desaparece de todas las listas. Eliminar pide la referencia exacta en mayúsculas: la borra por completo. Ambas quedan en la bitácora `reservas_eventos` para los reportes del anfitrión.
3. **Liberación de espacios blindada** — al cancelar o eliminar, los espacios se liberan del sistema de cupo y el calendario se limpia al instante (las consultas de ocupación cuentan solo `estado='confirmada'` — jamás se toca ese filtro).
4. **Página completa `/mis-reservaciones`** — tarjetas separadas con el color crema de las tarjetas del perfil (#FCF9F5, borde #DFD5C7 — NUNCA blanco puro), nombre del hotel, número de reservación, nombre/correo/teléfono del huésped, botón verde de WhatsApp directo, fecha y hora de creación hora tica, buscador en vivo por cualquier dato, paginación de a diez. Con `?estancia=<id>` muestra las reservaciones DE esa estancia para su anfitrión (título "Reservaciones de la estancia"), no las del cliente.
5. **Modal de dos caminos del engranaje** — al tocar el engranaje de la estancia se abre un modal centrado con dos botones grandes explicados: **Reservaciones** ("las reservaciones que los huéspedes hicieron en esta estancia" — nunca "mis reservaciones", es del punto de vista del anfitrión) y **Administrar estancia** ("editá la información, precios y fotos"). Se cierra tocando afuera o la ×.
6. **Botones privilegiados solo para supers y dueño** — el engranaje de administrar, el escáner QR y el compartir de la estancia los ven ÚNICAMENTE superusuarios y el dueño de esa estancia específica. El rol admin NO los ve (se quitó `rol === 'admin'` de todos los chequeos de visibilidad). Los endpoints del servidor además rechazan a cualquiera que no sea dueño o super.
7. **Volver atrás inteligente** — "volver atrás" en reservaciones, detalle y administrar regresa a la última página desde donde se entró (history.back con respaldo), jamás a un destino fijo. Tras cancelar/eliminar se vuelve a /mis-reservaciones porque la reserva ya no existe.
8. **Logo oficial en los navbars** — la palabra Kábita en texto jamás va en los navbars: es el logo oficial `logo_kabita.png` en fondos claros y `logo_kabita_blanco.png` en fondos oscuros, con el formato exacto LOGO — 🇨🇷 Costa Rica 🇨🇷 en línea horizontal, igual en home, perfil, correos y estancias.
9. **Hora de Costa Rica siempre** — toda fecha de creación de reservaciones y eventos se muestra convertida explícitamente al huso America/Costa_Rica con hora y minutos. El timestamp se guarda como epoch universal y se convierte en el cliente.
10. **Reportes del anfitrión** — botón Reportes en administrar: personas que vieron la estancia, reservas concretadas, canceladas y eliminadas con fecha y hora exactas. Solo el dueño o super acceden (el servidor rechaza al resto con 403).

---

## NOVENA RONDA — EL TRADUCTOR PROPIO DEL SITIO (blindado 2026-12-26)

El traductor es un módulo 100% independiente que no toca ni una línea de lo que ya funciona. Estas reglas son inviolables salvo orden explícita del usuario que mencione este blindaje:

1. **Arquitectura del traductor** — `static/js/traductor.js` (motor) + `static/i18n/nucleo_es_en.json` (diccionario de 74 mil palabras, propio, fusionado de apertium + wiktionary abiertos) + `static/i18n/interfaz_en.json` (273+ frases exactas de interfaz con traducción humana). CERO dependencia de terceros en tiempo de ejecución: todo se sirve desde nuestro propio repositorio. Jamás Google Translate ni APIs externas.
2. **El selector vive en el footer, jamás flotante** — los botones 🇨🇷 Español / 🇺🇸 English se insertan dentro de `.site-footer` en su propia fila final. Nunca `position:fixed` ni nada que tape contenido (tapa el botón de accesibilidad si flota). Si una página no tiene footer, el selector no aparece ahí.
3. **Revalidación anti-caché obligatoria** — los fetch del diccionario llevan `cache: 'no-cache'`. Sin esto el navegador sirve traducciones viejas aunque el servidor ya tenga las nuevas (bug real confirmado en producción). JAMÁS quitar esa opción ni volver a versiones manuales `?v=N`.
4. **Nombres propios protegidos** — las secuencias de palabras con mayúscula inicial unidas por conectores (el/la/de/del/y) jamás se traducen: "Bajo el Sol" no es "Low el Sun". Los lugares de Costa Rica en `LUGARES_CR` jamás se traducen: Cartago no es Carthage. Las palabras capitalizadas sin traducción conocida se tratan como nombres propios.
5. **Orden de traducción** — primero coincidencia exacta del nodo completo en interfaz, luego frases exactas dentro del texto (la más larga primero), luego palabra por palabra con similitud de formas (plurales y femeninos caen al lema). Las palabras de función en `FUNCION` tienen traducción humana exacta y mandan sobre el diccionario invertido.
6. **El contenido dinámico se traduce en vivo** — el MutationObserver traduce todo nodo nuevo que aparezca (estancias, modales, reservaciones). La elección de idioma se guarda en `localStorage('kabita-idioma')` y persiste entre páginas.
7. **Restauración exacta** — el texto original se guarda en un WeakMap y al volver a español se restaura byte por byte, nunca se "traduce de vuelta".

---

## DÉCIMA RONDA — el traductor propio completo (2026-12-26)

1. **El diccionario es nuestro y vive en el repo** — `static/i18n/nucleo_es_en.json` con 1.63 millones de entradas (volcado abierto de wiktionary curado + voseo tico + conjugaciones + diminutivos + costarricanismos + alias sin tildes). Jamás se vuelve a depender de un servicio de terceros para traducir.
2. **Las tildes importan** — la búsqueda del traductor prueba primero la forma exacta con tildes y luego la plana; el diccionario trae alias sin tildes. `ano` y `año` no son la misma palabra. Nunca revertir a búsqueda solo-normalizada.
3. **El sentido correcto es el primero** — la extracción usa el primer sentido del diccionario (el más común), jamás el más corto (eso produjo plataforma=pad, manifiesto=self-evident, amigo=penis). Las correcciones humanas curadas mandan siempre.
4. **El voseo tico es ciudadano de primera clase** — instalá, tenés, mirá, tocá, querés, podés y todas sus formas están en el diccionario y en la generación; ninguna limpieza futura puede quitarlas.
5. **`/diccionario` es la página oficial de consulta y agregado** — consultar con sesión, agregar solo superusuarios; las palabras propias viven en `static/i18n/propias.json` y mandan sobre el núcleo. El traductor las carga con `cache: 'no-cache'` igual que los demás.
6. **Toda app de la matriz nace con traductor** — `incrustar_traductor` en generator.py cubre capacitor (apk), flask y html; la matriz propia lo lleva en todas sus páginas. Ninguna plantilla nueva nace sin él.
7. **El gzip de estáticos es la vía de compresión** — el diccionario viaja comprimido por la infraestructura existente; no inventar otra.
