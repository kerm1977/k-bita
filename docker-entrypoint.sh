#!/bin/bash
# enlaces de persistencia — la aplicacion escribe como siempre en su carpeta,
# pero los archivos reales viven en el volumen /data que jamas se borra
set -e
mkdir -p /data/uploads
for base in nucleo.db consultas.db usuarios.db db.db; do
  touch "/data/$base"
  ln -sf "/data/$base" "/app/$base"
done
# las fotos subidas viven en el volumen — el directorio de la app es un enlace
mkdir -p /app/static
rm -rf /app/static/uploads
ln -sfn /data/uploads /app/static/uploads
# variables de entorno opcionales del .env pasan como secrets de fly
exec waitress-serve --host 0.0.0.0 --port "${PORT:-8080}" --threads 8 wsgi:application
