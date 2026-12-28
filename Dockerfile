# Kábita en Fly.io — Flask + SQLite persistente, igualito a como corre hoy (orden 2026-12-20)
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1 \
    PORT=8080

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# modelo whisper tiny pre-descargado en la imagen — la primera
# escucha arranca al instante en vez de bajar 75MB en vivo (modulo Ojos)
RUN python -c "from faster_whisper import WhisperModel; WhisperModel('base', device='cpu', compute_type='int8')"

# voz piper humana en espanol (es_MX claude) horneada en la imagen — el sitio
# habla con voz propia, no con la prestada del telefono (modulo Ojos)
RUN python -c "import urllib.request; urllib.request.urlretrieve('https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_MX/claude/high/es_MX-claude-high.onnx', '/app/voz_piper.onnx'); urllib.request.urlretrieve('https://huggingface.co/rhasspy/piper-voices/resolve/main/es/es_MX/claude/high/es_MX-claude-high.onnx.json', '/app/voz_piper.onnx.json')"

COPY . .

# el volumen de fly se monta en /data — ahi viven las bases y las fotos para
# que sobrevivan a cada despliegue; el entrypoint las enlaza adentro de la app
COPY docker-entrypoint.sh /docker-entrypoint.sh
RUN sed -i 's/\r$//' /docker-entrypoint.sh && chmod +x /docker-entrypoint.sh

EXPOSE 8080
ENTRYPOINT ["/docker-entrypoint.sh"]
