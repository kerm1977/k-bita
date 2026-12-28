# conteo_entradas.py — metricas REALES de quien entra a la pagina (orden literal 2026-12-21)
# reglas:
#   - solo GET de paginas html de verdad — nunca estaticos, apis, robots, sitemap ni dotfiles
#   - solo navegadores reales — escaneres, crawlers y bots jamas cuentan como gente
#   - una entrada por persona cada 30 minutos — navegar dentro del sitio no infla el contador
import time
from flask import request


def _fuente_visita(referrer, host):
    if not referrer:
        return 'directo'
    if host and host in referrer:
        return 'interna'
    if 'google' in referrer or 'bing' in referrer or 'duckduckgo' in referrer:
        return 'buscador'
    return 'otro-sitio'


def _tabla_visitas():
    from motor_db import conexion_consultas
    con = conexion_consultas()
    con.execute("""CREATE TABLE IF NOT EXISTS visitas_sitio (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        momento INTEGER NOT NULL,
        pagina TEXT,
        fuente TEXT,
        referrer TEXT)""")
    con.execute('CREATE INDEX IF NOT EXISTS idx_visitas_momento ON visitas_sitio(momento)')
    con.commit()
    return con


def es_robot(agente):
    """bots de internet: crawlers de buscadores, escaneres de vulnerabilidades,
    herramientas de linea de comandos — ninguno es una persona entrando"""
    agente = (agente or '').lower()
    if 'mozilla' not in agente and 'safari' not in agente:
        return True
    marcas = ('bot', 'crawl', 'spider', 'slurp', 'scan', 'curl', 'python', 'wget',
              'headless', 'phantom', 'nmap', 'masscan', 'zgrab', 'gobuster', 'nikto')
    return any(m in agente for m in marcas)


def instalar_conteo(app):
    @app.before_request
    def contar_entrada():
        try:
            if request.method != 'GET':
                return
            ruta = request.path or '/'
            if ruta.startswith(('/static', '/api', '/socket.io', '/sw.js', '/manifest.json',
                                '/favicon', '/robots', '/sitemap', '/.', '/google')):
                return
            agente = request.headers.get('User-Agent') or ''
            if es_robot(agente):
                return
            referrer = request.referrer or ''
            fuente = _fuente_visita(referrer, request.host)
            if fuente == 'interna':
                return
            con = _tabla_visitas()
            for col in ('usuario TEXT', 'ip TEXT', 'agente TEXT'):
                try:
                    con.execute('ALTER TABLE visitas_sitio ADD COLUMN ' + col)
                    con.commit()
                except Exception:
                    pass
            from flask import session as _sesion
            usuario_entrada = (_sesion.get('usuario') or _sesion.get('correo') or '')[:80]
            ip_entrada = (request.headers.get('X-Forwarded-For', request.remote_addr or '') or '').split(',')[0].strip()[:45]
            ahora = int(time.time())
            # una entrada por persona cada 30 minutos — como las sesiones de analytics
            if usuario_entrada:
                ya = con.execute('SELECT 1 FROM visitas_sitio WHERE usuario=? AND momento>=? LIMIT 1',
                                 (usuario_entrada, ahora - 1800)).fetchone()
            else:
                ya = con.execute("SELECT 1 FROM visitas_sitio WHERE ip=? AND usuario='' AND momento>=? LIMIT 1",
                                 (ip_entrada, ahora - 1800)).fetchone()
            if ya:
                return
            con.execute('INSERT INTO visitas_sitio (momento, pagina, fuente, referrer, usuario, ip, agente) VALUES (?,?,?,?,?,?,?)',
                        (ahora, ruta[:80], fuente, referrer[:200], usuario_entrada, ip_entrada, agente[:150]))
            con.commit()
        except Exception:
            pass
