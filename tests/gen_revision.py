#!/usr/bin/env python3
"""Genera revision.json a partir de REVISABLES (los datos de la app, nunca a mano). Todo «pendiente».
Si ya existe revision.json conserva el estado y la nota de los id existentes (los id nunca cambian)."""
import asyncio, json, pathlib
from playwright.async_api import async_playwright
R = pathlib.Path(__file__).resolve().parent.parent
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page()
        await pg.goto((R / 'index.html').as_uri()); await pg.wait_for_timeout(500)
        rev = await pg.evaluate('REVISABLES'); await b.close()
    f = R / 'revision.json'; ant = json.loads(f.read_text(encoding='utf-8')) if f.exists() else {'items': {}, 'historial': []}
    items = {}
    for r in rev:
        v = {'estado': 'pendiente', 'tipo': r['tipo'], 'titulo': r['titulo'], 'patron': r['patron'], 'ra': r['ra']}
        old = ant['items'].get(r['id'])
        if old: v['estado'] = old.get('estado', 'pendiente'); v.update({k: old[k] for k in ('nota',) if k in old})
        items[r['id']] = v
    assert len(items) == len(rev), 'id repetidos'
    f.write_text(json.dumps({'formato': 'revision/1', 'codigo': '1021', 'items': items, 'historial': ant.get('historial', [])}, ensure_ascii=False, indent=1), encoding='utf-8')
    print(len(items), 'contenidos revisables')
asyncio.run(main())
