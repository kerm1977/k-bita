# estructura.py — manual vivo de la plataforma: escaneo real de archivos + fichas editables (orden literal 2026-12-25)
import json
import os
import time

import roles
from flask import Blueprint, jsonify, request, session

est = Blueprint('estructura', __name__)

_RAIZ = os.path.dirname(os.path.abspath(__file__))
_EXT = {'.py': 'Python', '.html': 'HTML', '.css': 'CSS', '.js': 'JavaScript',
        '.json': 'JSON', '.svg': 'SVG', '.png': 'imagenes', '.jpg': 'imagenes',
        '.jpeg': 'imagenes', '.webp': 'imagenes', '.db': 'bases de datos'}
_IGNORAR = {'static/build', 'respaldo', '__pycache__', 'node_modules', '.git', 'env'}


def _con():
    import basedatos
    return basedatos.db_usuarios()


def _tabla(con):
    con.execute('CREATE TABLE IF NOT EXISTS estructura_notas (tema TEXT PRIMARY KEY, texto TEXT, momento INTEGER)')
    con.commit()


def _es_super():
    return (session.get('rol') or '') == 'super' and session.get('usuario')


@est.route('/api/admin/estructura')
def estructura():
    """escaneo en vivo del proyecto + fichas del manual + notas editables de supers"""
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    conteo = {}
    archivos = []
    for raiz, dirs, nombres in os.walk(_RAIZ):
        rel = os.path.relpath(raiz, _RAIZ).replace('\\', '/')
        if any(rel.startswith(i) or '/.' in rel + '/' for i in _IGNORAR):
            dirs[:] = []
            continue
        for n in nombres:
            ext = os.path.splitext(n)[1].lower()
            tipo = _EXT.get(ext)
            if not tipo:
                continue
            conteo[tipo] = conteo.get(tipo, 0) + 1
            if ext in ('.py', '.html', '.css', '.js'):
                ruta = (rel + '/' + n).lstrip('./')
                try:
                    with open(os.path.join(raiz, n), encoding='utf-8', errors='ignore') as f:
                        lineas = sum(1 for _ in f)
                except Exception:
                    lineas = 0
                archivos.append({'ruta': ruta, 'lineas': lineas})
    archivos.sort(key=lambda a: -a['lineas'])
    from estructura_datos import FICHAS
    con = _con()
    _tabla(con)
    notas = {f[0]: f[1] for f in con.execute('SELECT tema, texto FROM estructura_notas').fetchall()}
    con.close()
    fichas = []
    for f in FICHAS:
        fichas.append({'tema': f['tema'], 'archivos': f['archivos'], 'texto': f['texto'],
                       'nota': notas.get(f['tema'], '')})
    for tema, texto in notas.items():
        if tema.startswith('fecha:'):
            fichas.append({'tema': tema[6:], 'archivos': '', 'texto': '', 'nota': texto, 'es_fecha': True})
    return jsonify(ok=True, conteo=conteo, archivos=archivos[:400], fichas=fichas,
                   total_archivos=len(archivos))


@est.route('/api/admin/estructura/nota', methods=['POST'])
def guardar_nota():
    """los superusuarios anotan y asignan datos vivos — fechas de pago, contactos, mejoras"""
    if not _es_super():
        return jsonify(ok=False, error='solo superusuarios'), 403
    b = request.get_json(force=True, silent=True) or {}
    tema = (b.get('tema') or '').strip()[:120]
    texto = (b.get('texto') or '').strip()[:2000]
    if not tema:
        return jsonify(ok=False, error='falta el tema'), 400
    con = _con()
    _tabla(con)
    con.execute('INSERT OR REPLACE INTO estructura_notas (tema, texto, momento) VALUES (?,?,?)',
                (tema, texto, int(time.time())))
    con.commit()
    con.close()
    return jsonify(ok=True)
