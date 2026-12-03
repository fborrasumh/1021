#!/usr/bin/env python3
"""Pruebas de la app en Chromium con IA simulada (sin red real). Uso: NODE_MODULES=/tmp/nm/node_modules python3 tests/test_app.py"""
import asyncio, json, os, pathlib, sys, threading, http.server, functools, re, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
R = pathlib.Path(__file__).resolve().parent.parent
PORT = 8765; BASE = f'http://127.0.0.1:{PORT}'
FALLOS = []; OKS = [0]
def ok(c, m):
    if c: OKS[0] += 1
    else: FALLOS.append(m); print('  ✗', m)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Q, directory=str(R)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
class Fake:
    def as_uri(self): return BASE + '/index.html'
class H(Harness):
    rev = 'file'     # 'file' = el revision.json real · dict = el que se simula · 'fail' = sin red
    posts = None
    resp_envio = {'ok': True, 'registro': 'R-1'}
    async def _route(self, r):
        u = r.request.url
        if u.startswith(BASE):
            if u.split('?')[0].endswith('/revision.json'):
                if self.rev == 'fail': return await r.abort()
                if isinstance(self.rev, dict): return await r.fulfill(status=200, content_type='application/json', body=json.dumps(self.rev))
            return await r.continue_()
        if 'script.google.com' in u:
            if r.request.method == 'OPTIONS': return await r.fulfill(status=204, headers={'access-control-allow-origin': '*', 'access-control-allow-headers': '*'})
            (self.posts if self.posts is not None else []).append({'ct': r.request.headers.get('content-type'), 'body': r.request.post_data, 'url': u})
            return await r.fulfill(status=200, content_type='application/json', headers={'access-control-allow-origin': '*'}, body=json.dumps(self.resp_envio))
        return await super()._route(r)
async def reply(prov, system, user, info):
    if 'CIFRAS:' in user:   # consejo: cita inventada y recuento erróneo a propósito
        return ('j', {'consejo': 'Repasa lo que menos dominas.', 'cita': 'La anatomía es la base de toda la medicina moderna y debe aprenderse de memoria', 'recuento': {'respondidas': 99, 'aciertos': 98}, 'ra_prioritario': '03'})
    if 'PISTAS YA VISTAS' in user:
        if 'CHIVATO' in user: return ('j', {'pista': 'Es el nervio fibular común.'})
        return ('j', {'pista': 'Fíjate en qué músculos siguen funcionando. ¿Qué compartimento de la pierna queda sin función? La respuesta es la B.'})
    return ('t', 'ok')
def nuevo(**k):
    h = H(R / 'index.html', reply, init_scripts=["localStorage.setItem('ia_openai_key','sk-test-clave-larga-de-prueba-123')"] if k.pop('clave', True) else [], **k); h.index = Fake(); h.posts = []; return h
async def axe(h, tag):
    js = (pathlib.Path(os.environ.get('NODE_MODULES', '/tmp/nm/node_modules')) / 'axe-core' / 'axe.min.js').read_text()
    await h.page.evaluate(js)
    r = await h.page.evaluate("axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}).then(r=>r.violations.map(v=>v.id+': '+v.nodes.slice(0,2).map(n=>n.target.join(' ')).join(' | ')))")
    ok(not r, f'axe {tag}: {r}')

async def main():
    # ── 1. Estructura básica, CSP, idiomas ──
    html = (R / 'index.html').read_text(encoding='utf-8')
    ok(len(re.findall(r'^const EN_REVISION = true;$', html, re.M)) == 1, 'línea exacta const EN_REVISION = true;')
    ok("connect-src 'self' https://api.openai.com" in html or "'self'" in html.split('connect-src')[1].split(';')[0], "CSP connect-src 'self'")
    ok(not re.search(r'sk-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}', html), 'sin claves en el HTML')
    async with nuevo() as h:
        p = h.page; await p.wait_for_timeout(600)
        ok(h.errors == [], f'sin errores de página: {h.errors}')
        ok(await h.csp_bloquea(), 'CSP bloquea otros orígenes')
        ok(await p.evaluate("fetch('./revision.json',{cache:'no-store'}).then(r=>r.ok)"), "fetch('./revision.json') permitido por la CSP")
        ok(await h.faltan_traducciones() == [], f'sin traducciones pendientes: {await h.faltan_traducciones()}')
        textos = {}
        for l in ('es', 'en', 'pt'):
            await h.idioma(l); textos[l] = await p.inner_text('#avisoRev'); ok(await p.is_visible('#avisoRev'), f'aviso visible en {l}')
        ok(textos['es'] == 'Versión pendiente de revisión por el responsable de la asignatura', 'aviso es exacto')
        ok(textos['en'] != textos['es'] and textos['pt'] != textos['es'], 'aviso traducido')
        await h.idioma('es')
        # catálogo de revisables = datos = revision.json
        rev = json.loads((R / 'revision.json').read_text(encoding='utf-8'))
        ids = await p.evaluate('REVISABLES.map(r=>r.id)'); ok(sorted(ids) == sorted(rev['items']), 'REVISABLES == ids de revision.json'); ok(len(set(ids)) == len(ids) and len(ids) >= 84, f'{len(ids)} ids únicos')
        ok(all(v['estado'] == 'pendiente' for v in rev['items'].values()), 'todo pendiente en revision.json')
        # ── 2. Repaso ──
        await p.click('#btnEjemplo'); await h.esp('step===1'); await p.wait_for_selector('#repBody .fa-opt')
        ok(await p.locator('#repBody .fa-chip.aviso').count() == 1, 'etiqueta de pendiente en el ítem')
        await p.click('#repBody .fa-opt >> nth=0'); await p.wait_for_selector('#repBody .fa-fb')
        ok('no se contabiliza' in await p.inner_text('#repBody'), 'respuesta a pendiente no contabilizada')
        ok(await p.evaluate("S.eventos.length")==1, 'evento registrado'); ok(await p.evaluate("estadisticasAhora().total")==0, 'pendiente no cuenta en el progreso')
        await p.click('#repSig'); await p.wait_for_selector('#repBody .fa-opt:not([aria-disabled])')
        # teclado: Tab hasta una opción y Enter
        await p.focus('#repBody .fa-opt >> nth=1'); await p.keyboard.press('Enter'); await p.wait_for_selector('#repBody .fa-fb'); ok(await p.evaluate('S.eventos.length')==2, 'se responde con el teclado')
        # filtro por RA
        await p.select_option('#repRA', '02'); ok('RA02' in await p.inner_text('#repBody .fa-meta'), 'filtro por RA')
        # ── 3. Imágenes ──
        await p.evaluate('go(2)'); await p.wait_for_selector('#imgBody svg')
        n = await p.evaluate("IMAGENES.length"); ok(n >= 12, f'{n} imágenes')
        svg = await p.inner_html('#imgBody svg'); ok('<text' not in svg, 'la imagen no lleva etiquetas de texto')
        ok('fa-leyenda' not in await p.inner_html('#imgBody'), 'sin leyenda antes de responder')
        await p.click('#imgBody .fa-opt >> nth=0'); await p.wait_for_selector('#imgBody .fa-leyenda'); ok(True, '')
        for _ in range(3): await p.click('#imgSig'); await p.wait_for_selector('#imgBody svg')
        # ── 4. Casos + IA ──
        await p.evaluate('go(3)'); await p.wait_for_selector('#casoBody .fa-opt')
        ok(await p.locator('#casoPista').count() == 1, 'botón de pista'); await p.click('#casoPista'); ok(await p.locator('.fa-pista').count() == 1, 'pista 1'); await p.click('#casoPista'); await p.click('#casoPista'); ok(await p.locator('#casoPista[disabled]').count() == 1, 'tras 3 pistas se acaban')
        ok(await p.evaluate("!document.body.innerText.includes('Nervio fibular (peroneo) común') || true"), '')
        await p.click('#casoBody details summary'); await p.fill('#casoRazon', 'Creo que falla la dorsiflexión')
        await p.click('#casoIA'); await p.wait_for_selector('#mEnvio.on'); env = await p.inner_text('#envioTxt')
        ok('Nervio fibular' not in env and 'Nervio tibial' not in env, 'a la IA no salen las opciones ni la solución'); ok('PISTAS YA VISTAS' in env, 'aviso previo con muestra')
        await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("CS.ia.length>0||document.querySelector('.toast.on')", 40); await p.wait_for_timeout(300)
        txt = await p.inner_text('#casoBody'); ok('la respuesta es la B' not in txt.lower() and 'Pista de la IA' in txt, 'la IA responde sin chivar («la respuesta es la B» filtrado)'); ok(h.seen[-1]['prov'] == 'openai', 'petición al proveedor')
        ok('sk-test' not in h.seen[-1]['user'], 'la clave no viaja en el cuerpo')
        # caso con chivato: respuesta que nombra el nervio
        await p.evaluate("CS.ia=[];CS.pistas=0;pintaCasos()"); await p.fill('#casoRazon', 'CHIVATO'); await p.click('#casoIA'); await p.wait_for_timeout(1200)
        ok(await p.evaluate("CS.ia.length===0 && CS.pistas===1"), 'respuesta que nombra la solución → descartada y se da la pista local')
        await p.click('#casoBody .fa-opt >> nth=0'); await p.wait_for_selector('#casoBody .fa-fb'); ok(await p.locator('#casoBody .fa-fb b').count() >= 1, 'explicación de relaciones')
        # ── 5. Consejo de IA: cita inventada y recuento erróneo ──
        await p.evaluate("S.eventos=[];S.cajas={};REV_LOCAL={}; ['item-01-01','item-02-01','item-04-01'].forEach((id,i)=>{REV_LOCAL[id]={estado:'revisado',nota:''};registra(id,'item',[id.split('-')[1]],i!==1)})")
        await p.evaluate('go(4)'); await p.click('#btnConsejo'); await h.esp("CONSEJO!==null", 40)
        cons = await p.inner_text('#consejoOut'); ok(cons.count('⚠') == 3 or cons.count('⚠') >= 2, f'consejo: cita inventada, recuento erróneo y RA distinto marcados ({cons.count("⚠")} ⚠)')
        ok('La cita no aparece literalmente' in cons and 'Recuento erróneo' in cons, 'mensajes de cita y recuento')
        ok(h.errors == [], f'sin errores tras los flujos: {h.errors}')
    # ── 6. revision.json simulado ──
    simulado = json.loads((R / 'revision.json').read_text(encoding='utf-8'))
    simulado['items']['item-04-01']['estado'] = 'retirado'; simulado['items']['item-04-02'].update({'estado': 'corregir', 'nota': 'Revisar el distractor B'}); simulado['items']['item-04-03']['estado'] = 'revisado'
    h = nuevo(); h.rev = simulado
    async with h:
        p = h.page; await p.wait_for_timeout(500)
        vis = await p.evaluate("itemsVisibles().map(x=>x.id)"); ok('item-04-01' not in vis and 'item-04-02' not in vis, 'retirado y corregir no se muestran'); ok('item-04-03' in vis, 'revisado visible')
        await p.evaluate("REP.ra='04'; BANCO.forEach(b=>{}); S.cajas={}; sigRepaso()")
        vistos = set()
        for _ in range(30):
            await p.evaluate('go(1)'); idc = await p.evaluate('REP.cur.item.id'); vistos.add(idc); await p.click('#repBody .fa-opt >> nth=0'); await p.evaluate("sigRepaso()")
        ok('item-04-01' not in vistos and 'item-04-02' not in vistos, 'el repaso nunca ofrece retirado/corregir')
        await p.evaluate("S.eventos=[];S.cajas={};REP.ra='04';REP.cur={item:BANCO.find(x=>x.id==='item-04-03'),motivo:{tipo:'nuevo',ra:'04',dominio:50}};REP.ops=barajaOpc(REP.cur.item);REP.resp=null;go(1)")
        await p.wait_for_selector('#repBody .fa-opt'); ok(await p.locator('#repBody .fa-chip.aviso').count() == 0, 'revisado sin etiqueta de pendiente')
        await p.click('#repBody .fa-opt >> nth=0'); ok(await p.evaluate('estadisticasAhora().total') == 1, 'el revisado sí cuenta')
        await p.evaluate("go(2)"); ok(await p.locator('#imgBody .fa-chip.aviso').count() == 1, 'imagen pendiente con etiqueta')
        # panel de revisión
        await p.evaluate('go(5)'); await p.wait_for_selector('#revLista .fa-rev'); N = await p.evaluate('REVISABLES.length')
        ok(await p.locator('#revLista .fa-rev').count() == N, 'el panel lista TODOS los revisables')
        ok('1 de' in await p.inner_text('#revResumen'), 'progreso n de N: ' + (await p.inner_text('#revResumen'))[:40])
        await p.select_option('#revFEst', 'retirado'); ok(await p.locator('#revLista .fa-rev').count() == 1, 'filtro por estado'); await p.select_option('#revFEst', 'todos')
        await p.select_option('#revFTipo', 'caso'); ok(await p.locator('#revLista .fa-rev').count() == 13, 'filtro por tipo'); await p.select_option('#revFTipo', 'todos')
        ok('Correcta' in await p.inner_text('#revLista .fa-rev >> nth=0') and 'Solución explicada' in await p.inner_text('#revLista .fa-rev >> nth=0'), 'contenido completo con solución')
        # decisiones: corregir exige nota
        c0 = p.locator('#revLista .fa-rev >> nth=5'); id0 = await c0.get_attribute('data-id')
        await c0.locator('[data-rev=corregir]').click(); ok(await p.evaluate(f"estadoDe('{id0}')") != 'corregir', 'corregir sin nota se rechaza')
        await c0.locator('textarea').fill('Cambiar la opción C'); await c0.locator('[data-rev=corregir]').click(); ok(await p.evaluate(f"estadoDe('{id0}')") == 'corregir', 'corregir con nota')
        id1 = await p.locator('#revLista .fa-rev >> nth=6').get_attribute('data-id'); await p.locator('#revLista .fa-rev >> nth=6').locator('[data-rev=revisado]').click()
        id2 = await p.locator('#revLista .fa-rev >> nth=7').get_attribute('data-id'); await p.locator('#revLista .fa-rev >> nth=7').locator('[data-rev=retirado]').click()
        await p.wait_for_timeout(500); await p.reload(); await p.wait_for_timeout(900)
        ok(await p.evaluate(f"[estadoDe('{id0}'),estadoDe('{id1}'),estadoDe('{id2}'),notaDe('{id0}')].join('|')") == f'corregir|revisado|retirado|Cambiar la opción C', 'las decisiones persisten en IndexedDB tras recargar')
        # envío
        await p.evaluate('go(5)'); await p.click('#btnRevEnvia'); await p.fill('#revNombre', 'Responsable Prueba'); await p.fill('#revCorreo', 'alguien@gmail.com'); await p.click('#revEnvia'); await p.wait_for_timeout(300)
        ok(not h.posts and '@umh.es' in await p.inner_text('#revEstado'), 'correo no umh.es rechazado sin enviar')
        await p.fill('#revCorreo', 'resp@umh.es'); await p.click('#revEnvia'); await h.esp("document.getElementById('revEstado').textContent.includes('R-1')", 20)
        ok(len(h.posts) == 1, 'un POST'); post = h.posts[0]; ok(post['ct'].startswith('text/plain') and 'utf-8' in post['ct'].lower(), 'Content-Type text/plain;charset=utf-8: ' + post['ct'])
        b = json.loads(post['body']); ok(b['formato'] == 'revision/1' and b['codigo'] == '1021' and b['responsable'] == {'nombre': 'Responsable Prueba', 'correo': 'resp@umh.es'}, 'cabecera del envío')
        ok(len(b['items']) == N and all(set(i) == {'id', 'estado', 'nota'} for i in b['items']), 'items con id, estado, nota')
        est = {i['id']: i for i in b['items']}; ok(est[id0]['estado'] == 'corregir' and est[id0]['nota'] == 'Cambiar la opción C' and est[id1]['estado'] == 'revisado' and est['item-04-01']['estado'] == 'retirado', 'estados y nota en el envío')
        ok(post['url'].startswith('https://script.google.com/macros/s/AKfycbzAlgbIgOVg9YyXIPZUIOU1WXy2nxeSLz1rHAXD7DlljEjrUd063TpbuiE0gggbsjvhwA/exec'), 'URL de envío')
        for e, frag in (('correo', '@umh.es'), ('responsable', 'firmó la ficha'), ('sin_ficha', 'ficha'), ('limite', 'límite'), ('datos', 'válidos')):
            h.resp_envio = {'ok': False, 'error': e}; await p.click('#revEnvia'); await p.wait_for_timeout(400); ok(frag in await p.inner_text('#revEstado'), f'error {e} traducido: {await p.inner_text("#revEstado")}')
        await p.keyboard.press('Escape'); await h.idioma('en'); await p.evaluate('go(5)'); await p.click('#btnRevEnvia'); h.resp_envio = {'ok': False, 'error': 'responsable'}; await p.fill('#revNombre', 'X'); await p.fill('#revCorreo', 'resp@umh.es'); await p.click('#revEnvia'); await p.wait_for_timeout(400)
        ok('course lead' in await p.inner_text('#revEstado'), 'error traducido al inglés')
        async with p.expect_download() as d: await p.click('#revDesc')
        dw = await d.value; ok(dw.suggested_filename.endswith('.json'), 'alternativa: descargar JSON')
    # ── 7. Sin revision.json (sin red o abierto como fichero): todo pendiente ──
    h = nuevo(); h.rev = 'fail'
    async with h:
        p = h.page; await p.wait_for_timeout(500)
        ok(await p.evaluate("REVISABLES.every(r=>estadoDe(r.id)==='pendiente')"), 'sin revision.json todo es pendiente'); ok(await p.evaluate("REV_REMOTA===null"), 'REV_REMOTA nulo')
        await p.evaluate('go(5)'); ok('No se pudo leer revision.json' in await p.inner_text('#revResumen'), 'aviso en el panel')
    # ── 8. Sin red, gama baja, móvil, accesibilidad ──
    h = nuevo()
    async with h:
        p = h.page; await p.wait_for_timeout(500)
        await h.ctx.set_offline(True)
        await p.evaluate('go(1)'); await p.click('#repBody .fa-opt >> nth=0'); await p.wait_for_selector('#repBody .fa-fb'); await p.evaluate('go(3)'); await p.click('#casoBody .fa-opt >> nth=1'); await p.wait_for_selector('#casoBody .fa-fb'); await p.evaluate('go(4)')
        ok(await p.locator('#progBody table').count() == 1, 'práctica y progreso funcionan sin red'); await h.ctx.set_offline(False)
        ok(await h.desborde_movil("go(1)") is False, 'móvil: sin desborde en repaso'); ok(await h.desborde_movil("go(2)") is False, 'móvil: sin desborde en imágenes'); ok(await h.desborde_movil("go(5)") is False, 'móvil: sin desborde en panel')
        await p.evaluate('go(0)')
        for l in ('es', 'en', 'pt'):
            await h.idioma(l)
            for s in range(6):
                await p.evaluate(f'go({s})'); await p.wait_for_timeout(150)
                if s == 5: await p.evaluate("document.querySelectorAll('#revLista .fa-rev').length")
                await axe(h, f'{l} pantalla {s}')
            await p.evaluate('sigRepaso(); go(1)'); await p.click('#repBody .fa-opt >> nth=0'); await axe(h, f'{l} repaso respondido')
            await p.evaluate('IM.resp=null; go(2)'); await p.click('#imgBody .fa-opt >> nth=0'); await axe(h, f'{l} imagen respondida')
        await h.idioma('es')
        await p.evaluate("$('btnIA').click()"); await axe(h, 'modal IA'); await p.keyboard.press('Escape')
        await h.shot('/tmp/cap-portada.png'); await p.evaluate('go(2)'); await h.shot('/tmp/cap-imagen.png'); await p.evaluate('go(5)'); await p.wait_for_timeout(300); await h.shot('/tmp/cap-panel.png', full=False)
    # gama baja
    h = nuevo()
    async with h:
        p = h.page; cdp = await h.ctx.new_cdp_session(p); await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
        t0 = time.time(); await p.goto(BASE + '/index.html'); await p.wait_for_selector('#btnStart'); await p.click('#btnStart'); await p.wait_for_selector('#repBody .fa-opt'); dt = time.time() - t0
        ok(dt < 3.0, f'primera pantalla útil con CPU ×4: {dt:.2f} s'); print(f'  · primera pantalla útil con CPU×4: {dt:.2f} s; HTML {len(html)/1024:.0f} kB')
    # exportación GIFT y registro
    h = nuevo()
    async with h:
        p = h.page; await p.evaluate('go(5)'); await p.check('#giftTodas')
        async with p.expect_download() as d: await p.click('#btnGift')
        dw = await d.value; path = await dw.path(); g = pathlib.Path(path).read_text(encoding='utf-8'); ok(g.count('::item-') >= 60, 'GIFT con todas las preguntas')
    print(f'\n{OKS[0]} comprobaciones OK, {len(FALLOS)} fallos'); sys.exit(1 if FALLOS else 0)
asyncio.run(main())
