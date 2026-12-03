#!/usr/bin/env python3
"""Genera src/curriculum.js a partir de la Guía Docente (texto literal) y del banco de ítems (banco.py).
Uso:  python3 tools/gen_curriculum.py ../entrada/guia-docente.txt ../entrada/ficha.json src/curriculum.js
Otra universidad adopta la app cambiando este fichero (y los datos de partida), no el código."""
import re, sys, json, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import banco

guia, ficha, salida = sys.argv[1:4]
txt = pathlib.Path(guia).read_text(encoding='utf-8')
fi = json.loads(pathlib.Path(ficha).read_text(encoding='utf-8'))
lines = [l for l in txt.split('\n') if not re.match(r'^3/12/26|^https://www\.umh', l)]

def campo(nombre, sig=1):
    i = lines.index(nombre); return lines[i + sig].strip()

# ── temas de teoría ──
a = lines.index('Temas de teoría'); fin = [i for i, l in enumerate(lines) if l.startswith('Temas de práctica')]
bloques = []
u1 = ' '.join(l.strip() for l in lines[a + 1:fin[0]] if l.strip())
u2i = lines.index('U2 .   EXTREMIDAD INFERIOR'); a2 = [i for i, l in enumerate(lines) if l == 'Temas de teoría'][1]
u2 = ' '.join(l.strip() for l in lines[a2 + 1:fin[1]] if l.strip())
temas = []
for u, bloque in (('U1', u1), ('U2', u2)):
    partes = re.split(r'(?=TEMA\s+\d+\s*\.\s*-)', bloque)
    for p in partes:
        m = re.match(r'TEMA\s+(\d+)\s*\.\s*-\s*(.*)', p.strip())
        if not m: continue
        resto = m.group(2); k = resto.index(':')
        temas.append({'n': int(m.group(1)), 'u': u, 'titulo': resto[:k].strip(), 'texto': resto[k + 1:].strip()})
assert [t['n'] for t in temas] == list(range(1, 41)), [t['n'] for t in temas]

practicas = []
for l in lines:
    m = re.match(r'(PR[ÁA]CTICA|PRACTICA|SEMINARIO)\s+(\d+):\s*(.*)', l.strip())
    if m: practicas.append({'tipo': 'seminario' if m.group(1) == 'SEMINARIO' else 'practica', 'n': int(m.group(2)), 'texto': m.group(3).strip()})

ra_literal = {'01': 'Describir los detalles morfológicos, identifcar con sus nombres y situar en el organismo las estructuras anatómicas.',
  '02': 'Explicar el desarrollo ontogenético de cada órgano y sistema corporal. Entender las bases moleculares de la morfogénesis de las regiones corporales, órganos y sistemas.',
  '03': 'Describir las relaciones anatomofuncionales de los tejidos, los óganos y sistemas, como base para entender la estructrua y función del cuerpo humano.',
  '04': 'Conocer y usar de forma razonada la nómina anatómica'}
for k, v in ra_literal.items(): assert re.sub(r'\s+', ' ', v) in re.sub(r'\s+', ' ', txt), k
ra = [{'id': r['id'], 'texto': r['texto'], 'literal': ra_literal[r['id']]} for r in fi['ra']]

evaluacion = [{'id': 'T80', 'parte': 'teoria', 'instrumento': 'Examen final teórico', 'peso': 80},
 {'id': 'T20', 'parte': 'teoria', 'instrumento': 'Evaluación continua teórica', 'peso': 20},
 {'id': 'P80', 'parte': 'practica', 'instrumento': 'Examen final práctico en la sala de disección', 'peso': 80},
 {'id': 'P20', 'parte': 'practica', 'instrumento': 'Evaluación continua práctica', 'peso': 20}]
for parte in ('teoria', 'practica'): assert sum(e['peso'] for e in evaluacion if e['parte'] == parte) == 100

BLOOM = {'R': 'recordar', 'C': 'comprender', 'A': 'aplicar', 'N': 'analizar'}
items = []
for i, (tema, r, b, cat, q, ok, ds, why) in enumerate(banco.ITEMS, 1):
    assert 1 <= tema <= 40
    items.append({'id': 'I%03d' % i, 'tema': tema, 'ra': r, 'bloom': BLOOM[b], 'cat': cat, 'q': q, 'op': [ok] + ds, 'why': why, 'rev': False})
casos = []
for c in banco.CASOS:
    d = dict(c); d['rev'] = False; casos.append(d)
imagenes = []
for im in banco.IMAGENES:
    d = dict(im); d['rev'] = False
    d['estructuras'] = [{'id': e[0], 'nombre': e[1], 'forma': e[2]} for e in im['estructuras']]
    imagenes.append(d)

EJEMPLO = {  # ítems de demostración en los tres idiomas (se usan sin clave y sin tocar el progreso real)
 'items': [
  {'id': 'E1', 'tema': 1, 'ra': '04', 'bloom': 'recordar', 'cat': 'orient',
   'q': {'es': '¿Qué plano divide el cuerpo en una mitad derecha y una mitad izquierda?', 'en': 'Which plane divides the body into a right and a left half?', 'pt': 'Que plano divide o corpo numa metade direita e numa metade esquerda?'},
   'op': {'es': ['Plano sagital', 'Plano frontal', 'Plano transversal', 'Plano horizontal'], 'en': ['Sagittal plane', 'Frontal plane', 'Transverse plane', 'Horizontal plane'], 'pt': ['Plano sagital', 'Plano frontal', 'Plano transversal', 'Plano horizontal']},
   'why': {'es': 'Los planos sagitales son verticales y anteroposteriores.', 'en': 'Sagittal planes are vertical and anteroposterior.', 'pt': 'Os planos sagitais são verticais e anteroposteriores.'}},
  {'id': 'E2', 'tema': 6, 'ra': '02', 'bloom': 'recordar', 'cat': 'embrio',
   'q': {'es': '¿Qué porción del somito origina las vértebras?', 'en': 'Which part of the somite gives rise to the vertebrae?', 'pt': 'Que porção do somito origina as vértebras?'},
   'op': {'es': ['Esclerotomo', 'Dermatomo', 'Miotomo', 'Epímero'], 'en': ['Sclerotome', 'Dermatome', 'Myotome', 'Epimere'], 'pt': ['Esclerótomo', 'Dermátomo', 'Miótomo', 'Epímero']},
   'why': {'es': 'Las células del esclerotomo rodean la notocorda y el tubo neural y forman la columna vertebral.', 'en': 'Sclerotome cells surround the notochord and the neural tube and form the vertebral column.', 'pt': 'As células do esclerótomo rodeiam a notocorda e o tubo neural e formam a coluna vertebral.'}},
  {'id': 'E3', 'tema': 7, 'ra': '04', 'bloom': 'comprender', 'cat': 'nomina',
   'q': {'es': 'La articulación de la cadera se clasifica como:', 'en': 'The hip joint is classified as:', 'pt': 'A articulação da anca classifica-se como:'},
   'op': {'es': ['Enartrosis (esferoidea)', 'Troclear (gínglimo)', 'Trocoide', 'Artrodia'], 'en': ['Ball-and-socket (spheroid)', 'Hinge (ginglymus)', 'Pivot (trochoid)', 'Plane (arthrodia)'], 'pt': ['Enartrose (esferoide)', 'Troclear (gínglimo)', 'Trocoide', 'Artrodia']},
   'why': {'es': 'Una cabeza esférica se encaja en el acetábulo y permite movimiento en los tres ejes.', 'en': 'A spherical head fits into the acetabulum and allows movement about three axes.', 'pt': 'Uma cabeça esférica encaixa no acetábulo e permite movimento nos três eixos.'}},
 ],
 'caso': {'id': 'EC', 'tema': 18, 'ra': '03', 'cat': 'topo',
  'titulo': {'es': 'Punción lumbar (ejemplo)', 'en': 'Lumbar puncture (example)', 'pt': 'Punção lombar (exemplo)'},
  'enun': {'es': 'Para tomar una muestra de líquido cefalorraquídeo en un adulto se punciona entre L3 y L4. Un estudiante pregunta por qué no se lesiona la médula.', 'en': 'To take a sample of cerebrospinal fluid in an adult, the needle is inserted between L3 and L4. A student asks why the spinal cord is not injured.', 'pt': 'Para colher uma amostra de líquido cefalorraquidiano num adulto, punciona-se entre L3 e L4. Um estudante pergunta porque não se lesiona a medula.'},
  'preg': {'es': '¿Qué ocupa el saco dural a ese nivel?', 'en': 'What occupies the dural sac at that level?', 'pt': 'O que ocupa o saco dural a esse nível?'},
  'opciones': {'es': ['Cola de caballo y filum terminal', 'Cono medular', 'Engrosamiento cervical', 'Médula torácica'], 'en': ['Cauda equina and filum terminale', 'Conus medullaris', 'Cervical enlargement', 'Thoracic spinal cord'], 'pt': ['Cauda equina e filum terminal', 'Cone medular', 'Intumescência cervical', 'Medula torácica']},
  'pistas': {'es': ['Recuerda dónde termina la médula en el adulto.', 'Por debajo de ese nivel el saco contiene líquido y raíces nerviosas.', 'Las raíces recuerdan a la cola de un animal.'], 'en': ['Remember where the spinal cord ends in the adult.', 'Below that level the sac holds fluid and nerve roots.', 'The roots look like the tail of an animal.'], 'pt': ['Recorde onde termina a medula no adulto.', 'Abaixo desse nível o saco contém líquido e raízes nervosas.', 'As raízes fazem lembrar a cauda de um animal.']},
  'expl': {'es': 'La médula termina hacia L1-L2; por debajo, el saco contiene la cola de caballo y el filum terminal.', 'en': 'The spinal cord ends around L1-L2; below it, the sac contains the cauda equina and the filum terminale.', 'pt': 'A medula termina por volta de L1-L2; abaixo, o saco contém a cauda equina e o filum terminal.'}}}

EJEMPLO['explicacion'] = {'respuesta_correcta': '', 'n_relaciones': 2,
  'explicacion': {'es': 'La médula termina hacia L1-L2, así que a nivel L3-L4 el saco dural solo contiene raíces nerviosas y líquido cefalorraquídeo.', 'en': 'The spinal cord ends around L1-L2, so at L3-L4 the dural sac contains only nerve roots and cerebrospinal fluid.', 'pt': 'A medula termina por volta de L1-L2, pelo que ao nível L3-L4 o saco dural contém apenas raízes nervosas e líquido cefalorraquidiano.'},
  'relaciones': [{'texto': {'es': 'Los niveles medulares no coinciden con los vertebrales: la médula es más corta que el conducto.', 'en': 'Spinal cord levels do not match vertebral levels: the cord is shorter than the canal.', 'pt': 'Os níveis medulares não coincidem com os vertebrais: a medula é mais curta que o canal.'}, 'cita': 'Relación segmentaria entre niveles medulares y vertebrales'},
                 {'texto': {'es': 'Las hojas meníngeas delimitan espacios que contienen el líquido cefalorraquídeo.', 'en': 'The meningeal layers delimit spaces that contain the cerebrospinal fluid.', 'pt': 'As folhas meníngeas delimitam espaços que contêm o líquido cefalorraquidiano.'}, 'cita': 'Hojas meníngeas y espacios que delimitan'}]}
ficha_asig = fi['asignatura']
C = {
 'fuente': {'documento': 'Guía docente 1021 ANATOMÍA HUMANA I', 'validacion': '29/06/2026', 'curso_academico': '2026-2027', 'ficha_rediseno': 'redisenia/1 (MedicinIA)'},
 'asignatura': {'codigo': '1021', 'nombre': 'ANATOMÍA HUMANA I', 'titulacion': ficha_asig['titulacion'], 'curso': ficha_asig['curso'], 'semestre': 1, 'tipo': 'Básica', 'idioma': 'Castellano', 'ects': 6, 'teoria': 4, 'practica': 2, 'departamento': 'Histología y Anatomía', 'area': 'ANATOMÍA Y EMBRIOLOGÍA HUMANA'},
 'ra': ra, 'evaluacion': evaluacion, 'temas': temas, 'practicas': practicas,
 'categorias': [
   {'id': 'embrio', 'nombre': 'Embriología y cronología', 'ra': ['02']},
   {'id': 'orient', 'nombre': 'Orientación y planos', 'ra': ['01', '04']},
   {'id': 'topo', 'nombre': 'Relaciones topográficas', 'ra': ['01', '03']},
   {'id': 'nomina', 'nombre': 'Nómina anatómica', 'ra': ['04', '01']},
   {'id': 'biomec', 'nombre': 'Biomecánica', 'ra': ['03']}],
 'items': items, 'casos': casos, 'imagenes': imagenes, 'ejemplo': EJEMPLO,
}
js = '/* Generado por tools/gen_curriculum.py a partir de la Guía Docente 1021 y de tools/banco.py. No editar a mano.\n   Todo el contenido anatómico de ítems, casos y esquemas está PENDIENTE DE REVISIÓN por el responsable de la asignatura. */\nconst CURRICULUM = ' + json.dumps(C, ensure_ascii=False, indent=1) + ';\n'
pathlib.Path(salida).write_text(js, encoding='utf-8')
print('temas', len(temas), 'prácticas', len(practicas), 'ítems', len(items), 'casos', len(casos), 'imágenes', len(imagenes), len(js), 'bytes')
