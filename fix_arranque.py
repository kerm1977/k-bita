# repara el arranque — socketio.run ya maneja threaded internamente
import re
app_txt = open('app.py', encoding='utf-8').read()
# normalizar cualquier socketio.run mal formado
app_txt = re.sub(r'socketio\.run\(app,[^)]*\)', 'socketio.run(app, host='0.0.0.0', port=puerto, allow_unsafe_werkzeug=True)', app_txt)
open('app.py', 'w', encoding='utf-8').write(app_txt)
# verificar que exista la variable puerto o PORT en el arranque
cola = [l for l in app_txt.splitlines() if 'socketio.run' in l]
print('arranque:', cola)
import ast
ast.parse(app_txt)
print('sintaxis ok')
