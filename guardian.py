# guardian de cabinasymas — mantiene el servidor vivo siempre
# si el puerto 20716 deja de responder, lo levanta solo en segundos
import subprocess, time, os, sys
import urllib.request

PUERTO = '20716'
CARPETA = os.path.dirname(os.path.abspath(__file__))
PYTHON = os.path.join(CARPETA, 'env', 'Scripts', 'python.exe')
LOG = os.path.join(CARPETA, 'guardian.log')

def servidor_vivo():
    try:
        urllib.request.urlopen('http://127.0.0.1:' + PUERTO + '/', timeout=3)
        return True
    except Exception:
        return False

def registrar(texto):
    try:
        with open(LOG, 'a', encoding='utf-8') as f:
            f.write(time.strftime('%Y-%m-%d %H:%M:%S') + ' ' + texto + '\n')
    except Exception:
        pass

def levantar():
    env = dict(os.environ)
    env['PORT'] = PUERTO
    subprocess.Popen(
        [PYTHON, 'app.py'],
        cwd=CARPETA,
        env=env,
        stdout=open(os.path.join(CARPETA, 'flask.log'), 'a'),
        stderr=subprocess.STDOUT,
        creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0),
    )
    registrar('servidor levantado por el guardian')

if __name__ == '__main__':
    registrar('guardian iniciado')
    while True:
        if not servidor_vivo():
            registrar('servidor caido — reviviendo')
            levantar()
            time.sleep(5)
        time.sleep(10)
