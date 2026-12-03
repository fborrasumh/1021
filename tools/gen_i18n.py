#!/usr/bin/env python3
"""Genera src/i18n.js a partir de la portada de app.json y de tools/traducciones.py."""
import json, sys, pathlib, re, html
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from traducciones import TR
R = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((R/'app.json').read_text(encoding='utf-8'))
def hero(l):
    tr = cfg['i18n'][l]; h1 = re.sub(r'\*(.+?)\*', r'<em>\1</em>', html.escape(tr['h1'], quote=False))
    return {'title': tr['title'], 'hero.eyebrow': html.escape(tr['eyebrow'], quote=False), 'hero.h1': h1, 'hero.lede': html.escape(tr['lede'], quote=False)}
out = {}
for i, l in enumerate(('en', 'pt')):
    d = hero(l)
    for k, v in TR.items(): d[k] = v[i]
    out[l] = d
js = '''/* ══ Diccionarios de la app (generado por tools/gen_i18n.py a partir de tools/traducciones.py y app.json). Español = idioma de origen. ══ */
const I18N = ''' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
(R/'src'/'i18n.js').write_text(js, encoding='utf-8'); print('i18n.js', len(TR), 'claves por idioma')
