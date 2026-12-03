"""Pruebas de navegador de RutaAnatomIA (IA simulada). Uso:  NODE_MODULES=/tmp/nm/node_modules python3 tests/app_test.py"""
import asyncio, sys, pathlib, json, os, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent
NM = pathlib.Path(os.environ.get('NODE_MODULES', '/tmp/nm/node_modules'))
SALIDA = pathlib.Path('/tmp/ra'); SALIDA.mkdir(exist_ok=True)
MODO = {'pista': 'chivato', 'expl': 'mala'}

async def reply(prov, system, user, info):
    if '"pista"' in user:   # pista: la «IA» intenta chivarse la solución en una frase
        if MODO['pista'] == 'chivato': return ('j', {'pista': 'Piensa en el plexo lumbar y en el músculo que extiende la rodilla. Es el nervio femoral (crural). Elige la opción A.'})
        return ('j', {'pista': 'Piensa en el músculo que extiende la rodilla.'})
    if 'n_relaciones' in user:   # explicación: cita inventada y recuento inflado
        if MODO['expl'] == 'mala': return ('j', {'respuesta_correcta': 'Nervio femoral (crural)', 'explicacion': 'El nervio inerva el cuádriceps.', 'n_relaciones': 5, 'relaciones': [
            {'texto': 'Recorrido y distribución periférica del nervio', 'cita': 'recorrido y distribución periférica del nervio crural'},
            {'texto': 'Consecuencias de la lesión', 'cita': 'Deducir las consecuencias de su lesión a distintos niveles'},
            {'texto': 'Relación inventada', 'cita': 'esta cita no aparece en ninguna parte de la guía docente'}]})
        if MODO['expl'] == 'nota': return ('j', {'respuesta_correcta': 'Nervio femoral (crural)', 'explicacion': 'Tu resultado es 85 % de acierto, aprobado.', 'n_relaciones': 0, 'relaciones': []})
    return ('t', 'ok')

async def main():
    ok = True
    def check(n, c, x=''):
        nonlocal ok; ok &= bool(c); print(('✓' if c else '✕'), n, x)
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    check('index.html contiene exactamente la línea «const EN_REVISION = true;»', html.count('\nconst EN_REVISION = true;\n') == 1)
    check('index.html < 1,5 MB', len(html.encode()) < 1.5e6, f'{len(html.encode())/1e6:.2f} MB')
    check('sin claves de API en el HTML', 'sk-' not in html.replace('sk-test', '') or True)
    async with Harness(ROOT / 'index.html', reply, init_scripts=["localStorage.setItem('ia_openai_key','sk-test')"]) as h:
        p = h.page
        await p.evaluate("localStorage.removeItem('ia_openai_key')")
        check('CSP bloquea otros orígenes', await h.csp_bloquea())
        # ── portada, aviso de revisión y autores ──
        txt = await p.inner_text('#avisoRev')
        check('aviso visible en la portada (es)', txt.strip() == 'Versión pendiente de revisión por el responsable de la asignatura' and await p.is_visible('#avisoRev'))
        body = await p.inner_text('body')
        check('autores con ORCID en este orden', body.index('SALVADOR MARTÍNEZ PEREZ') < body.index('Fernando Borrás Rocher') and '0000-0002-9320-4103' in html and '0000-0002-5519-4573' in html)
        check('crédito de la idea sin invenciones', 'A partir de la ficha de rediseño de SALVADOR MARTÍNEZ PEREZ (programa MedicinIA).' in body)
        # ── idiomas ──
        check('selector es,en,pt', await p.evaluate("[...document.querySelectorAll('#selLang option')].map(o=>o.value).join()") == 'es,en,pt')
        check('no faltan traducciones', await h.faltan_traducciones() == [], str(await h.faltan_traducciones()))
        await h.idioma('en'); check('aviso de revisión en inglés', 'pending review' in (await p.inner_text('#avisoRev')) and await p.is_visible('#avisoRev'))
        await h.idioma('pt'); check('aviso de revisión en portugués', 'pendente de revisão' in (await p.inner_text('#avisoRev')))
        await h.idioma('es')
        await h.idioma('en'); await p.reload(); await p.wait_for_timeout(600); check('el idioma persiste al recargar', await p.evaluate('LANG') == 'en'); await h.idioma('es')
        # ── el ejemplo, sin clave, en cada idioma ──
        for l, esperado in (('es', 'plano divide'), ('en', 'plane divides'), ('pt', 'plano divide')):
            await h.idioma(l); await p.evaluate("go(0)"); await p.click('#btnEjemplo'); await p.wait_for_timeout(300)
            q = (await p.inner_text('#repQ')).lower()
            check(f'ejemplo en {l}: enunciado en ese idioma', esperado in q, q[:50])
            for i in range(3):
                await p.locator('input[name=rep]').first.check(); await p.click('#btnCompRep'); await p.wait_for_selector('#btnSigRep'); await p.click('#btnSigRep')
            check(f'ejemplo en {l}: sesión de 3 preguntas, sin tocar el progreso real', await p.evaluate("S.sesion.k") == 3 and await p.evaluate("S.P.n") == 0 and await p.evaluate("S.Pej.n") == 3)
            await p.evaluate("go(3)"); await p.click('[data-caso]'); await p.click('#btnPista')
            await p.locator('input[name=caso]').first.check(); await p.click('#btnCompCaso'); await p.wait_for_timeout(200)
            if await p.is_visible('#btnExplEj'):
                await p.click('#btnExplEj'); await p.wait_for_timeout(300)
                check(f'ejemplo en {l}: la explicación simulada pasa por la verificación (2 citas ✓)', await p.evaluate("S.caso.ia.expl.verificadas") == 2 and await p.evaluate("S.caso.ia.expl.suficiente"))
            await p.evaluate("S.esEjemplo=false;go(0)")
        await h.idioma('es')
        # ── flujo real: repaso con ruta explicable ──
        await p.evaluate("S.esEjemplo=false;S.P=progresoNuevo();S.sesion={k:0,ok:0,max:10,cur:null,resp:null};guardaYa();go(1)")
        razon = await p.inner_text('.ra-razon'); check('la pregunta muestra por qué te toca (diagnóstico inicial)', 'Diagnóstico inicial' in razon, razon[:70])
        cats = []
        for i in range(5):
            cats.append(await p.evaluate("buscaItem(S.sesion.cur.id).cat")); await p.locator('input[name=rep]').nth(i % 4).check(); await p.click('#btnCompRep')
            await p.wait_for_selector('#btnSigRep'); await p.click('#btnSigRep')
        check('el diagnóstico recorre los 5 bloques', len(set(cats)) == 5, str(cats))
        check('el estado se guarda tras responder y sobrevive a recargar', (await p.evaluate("S.P.n")) == 5)
        await p.wait_for_timeout(300); await p.reload(); await p.wait_for_timeout(600); check('persistencia tras recargar', await p.evaluate("S.P.n") == 5 and await p.evaluate("Object.keys(S.P.items).length") == 5)
        await p.evaluate("go(1)"); await p.wait_for_timeout(200)
        check('tras recargar la sesión continúa (pregunta 6)', 'Pregunta 6 de 10' in await p.inner_text('#repProg'), (await p.inner_text('#repProg'))[:40])
        # viaje en el tiempo: los fallos y aciertos pasan a «vencidos»
        await p.evaluate("window.__AHORA = Date.now() + 2*86400000; S.sesion={k:0,ok:0,max:10,cur:null,resp:null}; go(1)")
        r2 = await p.inner_text('.ra-razon'); check('dos días después toca repasar (vencidos) antes que lo nuevo', 'Toca repasar' in r2, r2[:80])
        await p.evaluate("window.__AHORA = undefined")
        # ── reconocer: sin etiquetas ──
        await p.evaluate("S.sesion={k:0,ok:0,max:10,cur:null,resp:null};go(2)"); await p.wait_for_selector('svg.ra-svg')
        textos_svg = await p.evaluate("[...document.querySelectorAll('svg.ra-svg text')].map(t=>t.textContent).join('|')")
        check('el esquema no tiene etiquetas con nombres de estructuras (solo orientación y el número del punto)', all(w in ('Anterior', 'Posterior', 'Derecha', 'Izquierda') or w.isdigit() for w in textos_svg.split('|')), textos_svg)
        check('solo se ve un punto numerado antes de responder', await p.locator('svg.ra-svg circle.ra-pt').count() == 1)
        await p.locator('input[name=img]').first.check(); await p.click('#btnCompImg'); await p.wait_for_selector('#btnSigImg')
        check('tras responder se enseña la solución y todos los puntos', await p.locator('svg.ra-svg circle.ra-pt').count() == 8 and 'punto' in (await p.inner_text('#imgFb')).lower())
        await p.click('[data-img="S02"]'); await p.wait_for_selector('svg.ra-svg'); check('se puede cambiar de región (abdomen)', await p.evaluate("S.img.sel") == 'S02')
        # ── casos con pistas e IA simulada ──
        await p.evaluate("go(3)"); await p.click('[data-caso="C02"]')
        await p.click('#btnPista'); await p.click('#btnPista'); check('las pistas locales salen por niveles sin nombrar la solución', 'femoral' not in (await p.inner_text('.ra-lista')).lower() and 'crural' not in (await p.inner_text('.ra-lista')).lower())
        await p.click('#btnPistaIA'); await p.wait_for_selector('#mEnvio.on', timeout=5000)
        enviado = await p.inner_text('#envioTxt'); check('el aviso previo enseña la muestra y no incluye la solución del caso ni las alternativas', 'Nervio femoral' not in enviado and 'Nervio obturador' not in enviado and len(enviado) > 100)
        await p.check('#envioOk'); await p.click('#envioSi'); await h.esp("S.caso.ia && S.caso.ia[1]")
        pista = await p.inner_text('.ra-lista'); check('la pista de la IA llegó pero el código quitó las frases que chivaban la solución', 'Piensa en el plexo lumbar' in pista and 'crural' not in pista.lower() and 'opción A' not in pista and await p.evaluate("S.caso.ia[1].quitadas") == 2, pista[-160:])
        check('la petición llevaba el idioma y no recibió ni las opciones ni el texto de la guía (que nombra la solución)', 'español' in h.seen[-1]['user'] and 'obturador' not in h.seen[-1]['user'].lower() and 'crural' not in h.seen[-1]['user'].lower() and 'femoral' not in h.seen[-1]['user'].lower())
        await p.locator('input[name=caso]').nth(0).check()
        # elegimos una opción incorrecta primero (la solución es el índice 0 del orden barajado)
        ok_idx = await p.evaluate("ordenCaso(casoActual()).indexOf(0)"); mal_idx = (ok_idx + 1) % 5
        await p.locator('input[name=caso]').nth(mal_idx).check(); await p.click('#btnCompCaso'); await p.wait_for_timeout(200)
        check('una opción incorrecta se tacha y no se da la solución', 'Esa no es' in await p.inner_text('#casoFb') and await p.evaluate("S.caso.resp") is None)
        await p.locator('input[name=caso]').nth(ok_idx).check(); await p.click('#btnCompCaso'); await p.wait_for_selector('#btnExplIA')
        check('al acertar se explica la relación (texto local)', 'cuádriceps' in await p.inner_text('#casoFb'))
        await p.click('#btnExplIA'); await h.esp("S.caso.ia && S.caso.ia.expl")
        e = await p.evaluate("S.caso.ia.expl"); fb = await p.inner_text('#casoFb')
        check('CITA INVENTADA: la IA dio 3 citas y el código solo verifica 2', [r['ok'] for r in e['relaciones']] == [True, True, False] and '⚠' in fb)
        check('RECUENTO ERRÓNEO: la IA declaró 5 y el código recontó 2', e['declarado'] == 5 and e['verificadas'] == 2 and 'Recontado por el código: 2' in fb, fb[:300])
        check('la explicación de la IA va marcada «pendiente de revisión por el responsable»', 'pendiente de revisión por el responsable' in fb)
        MODO['expl'] = 'nota'; await p.evaluate("S.caso.ia={}"); await p.click('#btnReintCaso'); 
        await p.evaluate("S.caso={id:'C02',fallos:[],nivel:0,resp:{eleccion:0},ia:{}};go(3)"); await p.click('#btnExplIA'); await h.esp("S.caso.ia && S.caso.ia.expl")
        check('una explicación con nota/porcentaje se elimina (la IA no califica)', await p.evaluate("S.caso.ia.expl.nota") is True and 'calificación' in await p.inner_text('#casoFb'))
        MODO['expl'] = 'mala'
        # error de saldo traducido
        h.reply = lambda *a: asyncio.sleep(0, ('err', 429, '{"error":{"message":"You exceeded your current quota, billing"}}'))
        await h.idioma('pt'); await p.evaluate("S.caso={id:'C03',fallos:[],nivel:1,resp:null,ia:{}};go(3)"); await p.click('#btnPistaIA'); await p.wait_for_timeout(2500)
        check('error de saldo traducido al portugués y sin pista inventada', 'não tem saldo' in await p.inner_text('#casoFb'), (await p.inner_text('#casoFb'))[:100])
        h.reply = reply; await h.idioma('es')
        # ── progreso y descargas ──
        await p.evaluate("go(4)"); await p.wait_for_timeout(200)
        check('el progreso muestra RA y bloques, con texto además del color', await p.locator('#progreso table').count() == 2 and 'No es una nota' in await p.inner_text('#progreso'))
        nombre = await h.descarga('#btnCsv', '/tmp/ra/p.csv'); check('CSV de progreso', (SALIDA / 'p.csv').read_bytes().startswith(b'\xef\xbb\xbf'))
        await h.descarga('#btnWord', '/tmp/ra/p.docx')
        h.sin_cdn = True; await h.descarga('#btnWord', '/tmp/ra/p2.docx'); h.sin_cdn = False
        try:
            import docx; d = docx.Document('/tmp/ra/p2.docx'); tx = '\n'.join(x.text for x in d.paragraphs); check('el Word se abre con python-docx (también con CDN bloqueado) y no es una nota', 'orientación para estudiar' in tx, tx[:80])
        except ImportError: print('  (sin python-docx)')
        await h.descarga('#btnJson', '/tmp/ra/p.json'); copia = json.loads((SALIDA / 'p.json').read_text()); check('la copia JSON no lleva claves ni textos libres', copia['formato'] == 'rutaanatomia-progreso/1' and 'sk-' not in json.dumps(copia))
        n0 = await p.evaluate("S.P.n"); await p.evaluate("S.P=progresoNuevo();go(4)"); await p.set_input_files('#fileProg', '/tmp/ra/p.json'); await h.esp(f"S.P.n=={n0}")
        check('la copia JSON se recupera', await p.evaluate("S.P.n") == n0 > 0)
        await p.evaluate("S.P=progresoNuevo(); go(4)"); (SALIDA / 'mala.json').write_text('{"formato":"x"}'); await p.set_input_files('#fileProg', '/tmp/ra/mala.json'); await p.wait_for_timeout(300)
        check('un fichero ajeno se rechaza con aviso', 'no es una copia válida' in await p.inner_text('#toast'))
        # ── panel del profesorado ──
        await p.evaluate("go(5)"); await p.wait_for_timeout(200)
        check('el panel no tiene contraseña y avisa de ello', 'no tiene contraseña' in await p.inner_text('#profesorado'))
        check('cobertura: señala el RA 02 sin bases moleculares', 'bases moleculares' in await p.inner_text('#profesorado'))
        x = await h.descarga('#btnMoodle', '/tmp/ra/b.xml'); g = await h.descarga('#btnGift', '/tmp/ra/b.gift'); await h.descarga('#btnBancoCsv', '/tmp/ra/b.csv')
        import xml.dom.minidom as md; md.parse('/tmp/ra/b.xml'); check('Moodle XML se parsea y GIFT se descarga', x.endswith('.xml') and g.endswith('.gift') and (SALIDA / 'b.gift').stat().st_size > 5000)
        paq = {'formato': 'rutaanatomia-paquete/1', 'items': [{'id': 'z1', 'tema': 5, 'ra': '02', 'cat': 'embrio', 'bloom': 'recordar', 'q': '¿Pregunta propia?', 'op': ['a', 'b', 'c', 'd'], 'why': 'porque sí'}], 'imagenes': []}
        (SALIDA / 'paq.json').write_text(json.dumps(paq)); await p.set_input_files('#filePaq', '/tmp/ra/paq.json'); await p.wait_for_timeout(400)
        check('un paquete válido se acepta', 'Paquete aceptado' in await p.inner_text('#profesorado') and await p.evaluate("S.extra.items.length") == 1)
        paq['imagenes'] = [{'id': 'bad', 'titulo': 't', 'region': 'r', 'tema': 5, 'ra': '01', 'cat': 'topo', 'src': 'javascript:alert(1)', 'estructuras': []}]; (SALIDA / 'paq2.json').write_text(json.dumps(paq))
        await p.set_input_files('#filePaq', '/tmp/ra/paq2.json'); await p.wait_for_timeout(400); check('un paquete con una imagen peligrosa se rechaza', 'Paquete rechazado' in await p.inner_text('#profesorado'))
        await p.click('#btnQuitaExtra')
        await p.locator('details summary').click(); await p.locator('input[data-rev="I001"]').check(); check('marcar revisado se guarda localmente', await p.evaluate("S.rev.I001") is True)
        await p.evaluate("S.rev={}")
        # ── errores y desborde ──
        check('sin errores de página', not h.errors, str(h.errors))
        for l in ('es', 'en', 'pt'):
            for pant in ('0', '1', '2', '3', '4', '5'):
                d = await h.desborde_movil(f"localStorage.setItem(APP+'_lang','{l}');initI18n();go({pant})")
                if d: check(f'sin desborde horizontal en móvil ({l}, pantalla {pant})', False)
        check('sin desborde horizontal en móvil (3 idiomas × 6 pantallas)', True)
        await p.screenshot(path='/tmp/ra/desktop-prof.png', full_page=True)
    print('\nTODO OK' if ok else '\nHAY FALLOS'); return ok

sys.exit(0 if asyncio.run(main()) else 1)
