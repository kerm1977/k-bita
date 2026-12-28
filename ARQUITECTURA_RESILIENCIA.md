# Arquitectura de resiliencia Kábita — la cadena de emergencia

> Decisión de diseño 2026-12-22 — guardada en el repo para que nunca se pierda.
> Si sos una IA trabajando en este proyecto, leé esto antes de tocar infraestructura.

## La cascada — tres pisos, el sitio nunca muere

1. **PRIMERO — equipo local dedicado** (encendido siempre, internet constante):
   - expuesto al mundo por **Cloudflare Tunnel** (gratis, sin abrir puertos del router)
   - aquí corre la versión COMPLETA: whisper modelo grande + voz piper juntos,
     porque en el equipo local sí hay memoria para todo — la comprensión de las
     personas ciegas llega a su techo real sin pagar mensualidad
   - requisitos del equipo: sin suspensión, Windows sin reinicios automáticos por
     actualizaciones, cloudflared como servicio, idealmente UPS contra cortes de luz

2. **SEGUNDO — Fly.io** (respaldo automático):
   - si el vigilante detecta la casa caída (luz, internet, reinicio), repunta
     kabita.top a Fly por la API de Cloudflare en menos de 2 minutos
   - sirve la versión ligera: whisper base + voz con respaldo del aparato
   - cuando el local revive, el dominio regresa solo

3. **TERCERO — PythonAnywhere** (último piso, ya existe como espejo):
   - si hasta Fly falla, kabita.pythonanywhere.com sigue vivo
   - jamás destruirlo — orden permanente del dueño

## Piezas por construir

- [ ] Cuenta Cloudflare + DNS de kabita.top movido ahí (paso del dueño, guiado)
- [ ] cloudflared instalado como servicio en el equipo local
- [ ] Vigilante de emergencia: chequeo cada minuto + brinco automático de DNS
- [ ] Configuración del equipo local: energía, servicios, arranque automático de la app
- [ ] Modelo de voz grande (small) + piper simultáneos en el equipo local

## Estado actual (2026-12-22)

- Producción: Fly.io **trial** — se reinicia cada ~5 minutos hasta agregar tarjeta
- Espejo: PythonAnywhere — intacto y sincronizado
- Voz: whisper base int8 + piper es_MX, modelos perezosos con descarga al ocio
- API pública v1 viva en /api/publica/documentacion

## Órdenes permanentes del dueño

- No sobras: esto es para personas con discapacidad — calidad de vida, no migajas
- PythonAnywhere jamás se destruye
- El sitio web es sagrado: los módulos nuevos no tocan lo que funciona
