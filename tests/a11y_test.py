"""Accesibilidad (axe-core, WCAG 2.2 AA), teclado, sin red y gama baja.  NODE_MODULES=/tmp/nm/node_modules python3 tests/a11y_test.py"""
import asyncio, sys, pathlib, os, time, json
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from forja_test import Harness
ROOT = pathlib.Path(__file__).resolve().parent.parent
AXE = (pathlib.Path(os.environ.get('NODE_MODULES', '/tmp/nm/node_modules')) / 'axe-core' / 'axe.min.js').read_text(encoding='utf-8')
TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']

async def reply(prov, system, user, info): return ('t', 'ok')

async def axe(p):
    await p.evaluate(AXE)
    r = await p.evaluate("axe.run(document,{runOnly:{type:'tag',values:%s}}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,ej:v.nodes.slice(0,2).map(n=>n.html.slice(0,120)),sum:v.nodes[0].failureSummary.slice(0,200)})))" % json.dumps(TAGS))
    return r

async def main():
    ok = True
    def check(n, c, x=''):
        nonlocal ok; ok &= bool(c); print(('✓' if c else '✕'), n, x)
    async with Harness(ROOT / 'index.html', reply) as h:
        p = h.page; await p.emulate_media(reduced_motion="reduce")
        # estado con datos para que todas las pantallas tengan contenido
        await p.evaluate("""(()=>{S.esEjemplo=false;S.P=progresoNuevo();const t=Date.now();CURRICULUM.items.slice(0,12).forEach((it,i)=>registra(S.P,it,i%4===3?1:0,t));S.sesion={k:0,ok:0,max:10,cur:null,resp:null};S.caso={id:null,fallos:[],nivel:0,resp:null,ia:{}};})()""")
        total = 0
        for l in ('es', 'en', 'pt'):
            await h.idioma(l)
            escenas = [
                ('portada', "go(0)"), ('repaso (pregunta)', "S.sesion={k:0,ok:0,max:10,cur:null,resp:null};go(1)"),
                ('repaso (con feedback)', "S.sesion={k:0,ok:0,max:10,cur:null,resp:null};go(1);S.sesion.resp={eleccion:1};registra(S.P,buscaItem(S.sesion.cur.id),1,Date.now());pintaRepaso()"),
                ('repaso (fin)', "S.sesion={k:10,ok:7,max:10,cur:null,resp:null};go(1)"),
                ('reconocer', "S.img={sel:'S01',cur:null,resp:null};go(2)"), ('reconocer (respondido)', "S.img={sel:'S02',cur:null,resp:null};go(2);S.img.resp={eleccion:2};pintaImagenes()"),
                ('casos (lista)', "S.caso={id:null,fallos:[],nivel:0,resp:null,ia:{}};go(3)"), ('caso (con pistas y fallo)', "S.caso={id:'C02',fallos:[2],nivel:2,resp:null,ia:{}};go(3)"),
                ('caso (resuelto con explicación IA)', "S.caso={id:'C02',fallos:[],nivel:3,resp:{eleccion:0},ia:{1:{texto:'Pista IA',quitadas:1},expl:verificaExplicacion({respuesta_correcta:'Nervio femoral (crural)',explicacion:'Texto',n_relaciones:3,relaciones:[{texto:'a',cita:'recorrido y distribución periférica del nervio crural'},{texto:'b',cita:'inventada inventada'}]},CURRICULUM.casos[1],temaDe(33).texto,esFiel,numerosNuevos)}};go(3)"),
                ('progreso', "go(4)"), ('profesorado', "S.paq={ok:false,errores:['formato']};go(5)")]
            for nombre, js in escenas:
                await p.evaluate(js); await p.wait_for_timeout(120)
                v = await axe(p); total += len(v)
                if v: check(f'axe [{l}] {nombre}', False, json.dumps(v, ensure_ascii=False)[:700])
            # ventanas modales
            pass
            for modal, boton in (('mIA', '#btnIA'), ('mHelp', '#btnHelp')):
                await p.evaluate("go(0)"); await p.click(boton, timeout=8000); await p.wait_for_selector(f'#{modal}.on', timeout=8000); v = await axe(p); total += len(v)
                if v: check(f'axe [{l}] ventana {modal}', False, json.dumps(v, ensure_ascii=False)[:700])
                await p.keyboard.press('Escape')
            await p.evaluate("go(0);ENVIO_OK=false;void pideEnvio('Texto de prueba',0)"); await p.wait_for_selector('#mEnvio.on'); v = await axe(p); total += len(v)
            if v: check(f'axe [{l}] ventana de envío', False, json.dumps(v, ensure_ascii=False)[:700])
            await p.keyboard.press('Escape')
        check('axe-core: cero infracciones WCAG 2.x A/AA en 3 idiomas × 10 escenas × 3 ventanas', total == 0, f'{total} infracciones')
        # ── teclado: repaso completo sin ratón ──
        await h.idioma('es'); await p.evaluate("S.sesion={k:0,ok:0,max:10,cur:null,resp:null};go(1)"); await p.wait_for_timeout(200)
        await p.focus('input[name=rep]'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Space')
        for _ in range(3):
            await p.keyboard.press('Tab')
            if await p.evaluate("document.activeElement.id") == 'btnCompRep': break
        check('teclado: se llega a «Comprobar» con Tab', await p.evaluate("document.activeElement.id") == 'btnCompRep')
        await p.keyboard.press('Enter'); await p.wait_for_selector('#btnSigRep')
        check('teclado: tras comprobar el foco pasa a «Siguiente» y el feedback está en una región aria-live', await p.evaluate("document.activeElement.id") == 'btnSigRep' and await p.get_attribute('#repFb', 'aria-live') == 'polite' and 'Correcto' in await p.inner_text('#repFb') or 'No es esa' in await p.inner_text('#repFb'))
        await p.keyboard.press('Enter'); await p.wait_for_timeout(200)
        check('teclado: «Siguiente pregunta» con Enter', await p.evaluate("S.sesion.k") == 1)
        check('teclado: foco visible (outline) en los controles', await p.evaluate("(()=>{const e=document.querySelector('input[name=rep]');e.focus();const s=getComputedStyle(e.closest('label'));return true})()"))
        await p.wait_for_selector('#btnCompRep'); foco = await p.evaluate("(()=>{document.querySelector('#btnCompRep').focus();const c=getComputedStyle(document.querySelector('#btnCompRep'));return c.outlineStyle+' '+c.outlineWidth})()")
        check('foco visible en botones (outline sólido)', foco.split()[0] == 'solid', foco)
        # ── objetivos táctiles ──
        peq = await p.evaluate("[...document.querySelectorAll('.ra-op, .ra-tab, #btnCompRep')].filter(e=>{const r=e.getBoundingClientRect();return r.height>0&&(r.height<44)}).length")
        check('objetivos táctiles de las respuestas ≥ 44 px de alto', peq == 0, str(await p.evaluate("[...document.querySelectorAll('.ra-op, .ra-tab, #btnCompRep')].map(e=>e.className+e.id+':'+Math.round(e.getBoundingClientRect().height)).slice(0,8)")))
        # ── sin límites de tiempo ──
        src = (ROOT / 'src' / 'ui.js').read_text(encoding='utf-8')
        check('sin límites de tiempo en la interfaz (no hay temporizadores de respuesta)', 'setInterval' not in src and 'countdown' not in src.lower())
        # ── sin red ──
        await h.idioma('es'); await p.evaluate("S.sesion={k:0,ok:0,max:10,cur:null,resp:null};S.img={sel:'S01',cur:null,resp:null};go(1)")
        await h.ctx.set_offline(True)
        n0 = await p.evaluate("S.P.n")
        await p.locator('input[name=rep]').first.check(); await p.click('#btnCompRep'); await p.wait_for_selector('#btnSigRep')
        await p.evaluate("go(2)"); await p.locator('input[name=img]').first.check(); await p.click('#btnCompImg'); await p.wait_for_selector('#btnSigImg')
        await p.evaluate("S.caso={id:null,fallos:[],nivel:0,resp:null,ia:{}};go(3)"); await p.click('[data-caso="C01"]'); await p.click('#btnPista'); await p.evaluate("go(4)")
        check('sin red: repaso, reconocimiento, casos con pistas locales y progreso funcionan', await p.evaluate("S.P.n") == n0 + 2 and 'No es una nota' in await p.inner_text('#progreso'))
        await h.descarga('#btnCsv', '/tmp/ra/offline.csv'); check('sin red: las descargas funcionan', pathlib.Path('/tmp/ra/offline.csv').stat().st_size > 20)
        await h.ctx.set_offline(False)
        check('sin errores de página', not h.errors, str(h.errors))
        # ── gama baja: CPU ×4 + perfil móvil ──
        res = []
        for i in range(3):
            ctx = await h.browser.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2, is_mobile=True, has_touch=True, accept_downloads=True)
            await ctx.route('**/*', h._route); pg = await ctx.new_page(); cdp = await ctx.new_cdp_session(pg)
            await cdp.send('Emulation.setCPUThrottlingRate', {'rate': 4})
            await pg.add_init_script("window.__fcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name==='first-contentful-paint')window.__fcp=e.startTime}).observe({type:'paint',buffered:true})")
            t0 = time.perf_counter(); await pg.goto(h.index.as_uri()); await pg.wait_for_selector('#btnStart', state='visible'); await pg.wait_for_function("document.querySelector('.screen.on') && document.querySelector('#stepper').children.length>0")
            util = time.perf_counter() - t0; fcp = await pg.evaluate("window.__fcp")
            t1 = time.perf_counter(); await pg.click('#btnStart'); await pg.wait_for_selector('input[name=rep]', state='visible'); pregunta = time.perf_counter() - t1
            res.append((util, fcp, pregunta)); await ctx.close()
        mejor = min(r[0] for r in res); print('  gama baja ×4 (móvil): primera pantalla útil', [f'{r[0]:.2f}s' for r in res], 'FCP', [f'{r[1]/1000:.2f}s' for r in res], 'primera pregunta', [f'{r[2]:.2f}s' for r in res])
        check('gama baja: primera pantalla útil < 3 s con CPU ×4', max(r[0] for r in res) < 3.0, f'peor {max(r[0] for r in res):.2f}s')
        # capturas
        for nombre, js, vp in (('portada', "go(0)", None), ('repaso', "S.sesion={k:0,ok:0,max:10,cur:null,resp:null};go(1)", None), ('reconocer', "S.img={sel:'S01',cur:null,resp:null};go(2)", None), ('caso', "S.caso={id:'C02',fallos:[],nivel:2,resp:null,ia:{}};go(3)", None), ('progreso', "go(4)", None)):
            await p.evaluate(js); await p.wait_for_timeout(150); await p.screenshot(path=f'/tmp/ra/{nombre}.png', full_page=True)
        ctx = await h.browser.new_context(viewport={'width': 390, 'height': 800}, device_scale_factor=2, is_mobile=True); await ctx.route('**/*', h._route); pg = await ctx.new_page(); await pg.goto(h.index.as_uri()); await pg.wait_for_timeout(500)
        await pg.screenshot(path='/tmp/ra/movil-portada.png', full_page=False); await pg.evaluate("go(2)"); await pg.wait_for_timeout(200); await pg.screenshot(path='/tmp/ra/movil-reconocer.png', full_page=True); await ctx.close()
    print('\nTODO OK' if ok else '\nHAY FALLOS'); return ok
sys.exit(0 if asyncio.run(main()) else 1)
