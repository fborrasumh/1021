// Pruebas de la lógica pura (nucleo.js + curriculum.js) en Node, sin navegador.  Uso:  node tests/logic_test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const R = path.join(__dirname, '..');
const ctx = vm.createContext({console, Math, Date, JSON, Set, Map, Object, Array, Number, String, RegExp, Intl});
const carga = f => vm.runInContext(fs.readFileSync(path.join(R, f), 'utf8'), ctx, {filename: f});
['forja/js/00-utils.js', 'forja/js/30-verify.js', 'src/curriculum.js', 'src/nucleo.js'].forEach(carga);
const ev = s => vm.runInContext(s, ctx);
let ok = true; const check = (n, c, x = '') => { ok = ok && !!c; console.log((c ? '✓' : '✕'), n, x); };
const C = ev('CURRICULUM');

// ── currículo: datos coherentes con la guía ──
check('40 temas numerados 1-40', C.temas.length === 40 && C.temas.every((t, i) => t.n === i + 1));
check('Unidad 1 = temas 1-19 y Unidad 2 = 20-40', C.temas.filter(t => t.u === 'U1').length === 19 && C.temas.filter(t => t.u === 'U2').length === 21);
check('4 RA con su literal de la guía', C.ra.length === 4 && C.ra.every(r => r.literal));
check('pesos de evaluación suman 100 por parte', ['teoria', 'practica'].every(p => C.evaluacion.filter(e => e.parte === p).reduce((s, e) => s + e.peso, 0) === 100));
check('10 prácticas/seminarios (sin práctica 4)', C.practicas.length === 10 && !C.practicas.some(p => p.tipo === 'practica' && p.n === 4));
check('cada ítem: 4 opciones distintas, tema 1-40, RA válido, pendiente de revisión', C.items.every(i => new Set(i.op).size === 4 && i.tema >= 1 && i.tema <= 40 && C.ra.some(r => r.id === i.ra) && i.rev === false));
check('los cinco bloques de la ficha tienen ítems', C.categorias.every(c => C.items.filter(i => i.cat === c.id).length >= 8));
check('todos los casos y esquemas pendientes de revisión', C.casos.every(c => c.rev === false) && C.imagenes.every(c => c.rev === false));
check('los casos tienen 3 pistas y solución en opciones', C.casos.every(c => c.pistas.length === 3 && c.opciones.length >= 4));

// ── determinismo y ruta ──
const run = () => { const P = ev('progresoNuevo()'); ctx.P = P; ctx.banco = C.items; let t = 1.7e12; const sec = [];
  for (let k = 0; k < 40; k++) { ctx.t0 = t; const s = ev('siguiente(P, banco, t0)'); sec.push(s.item.id + ':' + s.razon.k); ctx.it = s.item; ctx.el = (k % 3 === 2) ? 1 : 0; ctx.t0 = t; ev('registra(P, it, el, t0)'); t += 3600e3; } return {sec, P}; };
const A = run(), B = run();
check('mismos eventos → misma ruta (determinismo)', JSON.stringify(A.sec) === JSON.stringify(B.sec));
check('el diagnóstico inicial cubre los 5 bloques antes de nada más', A.sec.slice(0, 5).every(s => s.endsWith(':diag')) && new Set(A.sec.slice(0, 5).map(s => C.items.find(i => i.id === s.split(':')[0]).cat)).size === 5, A.sec.slice(0, 6).join(' '));
check('el ítem fallado en el diagnóstico reaparece como repaso vencido justo después de él', A.sec[5] === 'I026:vencido', A.sec[5]);

// ── repetición espaciada ──
ctx.P = ev('progresoNuevo()'); ctx.it = C.items[0]; const T0 = 1.7e12; ctx.T0 = T0;
for (const caja of [1, 2, 3, 4, 5, 5]) { ctx.T0 = T0; ev('registra(P, it, 0, T0)'); }
check('acierto sube de caja hasta 5 y no pasa de ahí', ev('P.items[it.id].caja') === 5);
check('intervalo de caja 5 = 35 días', ev('P.items[it.id].due - T0') === 35 * 86400000);
ev('registra(P, it, 2, T0)');
check('un fallo vuelve a la caja 1 y repite en 10 min', ev('P.items[it.id].caja') === 1 && ev('P.items[it.id].due - T0') === 600000);
ctx.banco = [C.items[0]];
check('un repaso vencido sale antes que cualquier otra cosa', ev('siguiente(P, banco, T0 + 700000)').razon.k === 'vencido');
check('si nada está vencido ni hay nuevos, se adelanta', ev('siguiente(P, banco, T0 + 1000)').razon.k === 'adelanta');

// ── dominio y olvido ──
ctx.P = ev('progresoNuevo()'); ctx.T0 = T0;
check('sin datos el dominio es null', ev("dominio(P, 'ra:01', T0)") === null);
for (let i = 0; i < 6; i++) { ctx.it = C.items.find(x => x.ra === '04'); ev('registra(P, it, 0, T0)'); }
const d0 = ev("dominio(P, 'ra:04', T0)"), d30 = ev("dominio(P, 'ra:04', T0 + 30 * 86400000)"), d300 = ev("dominio(P, 'ra:04', T0 + 300 * 86400000)");
check('el dominio sube con aciertos', d0 > 0.6, d0.toFixed(3));
check('el olvido lo acerca a 0,5 con el tiempo', d30 < d0 && d300 < d30 && d300 > 0.5 && Math.abs(d300 - 0.5) < 0.01, `${d0.toFixed(3)} → ${d30.toFixed(3)} → ${d300.toFixed(3)}`);
ev('registra(P, it, 3, T0)'); check('los fallos bajan el dominio', ev("dominio(P, 'ra:04', T0)") < d0);

// ── cobertura ──
const cob = ev('cobertura(CURRICULUM, CURRICULUM.items)');
check('cobertura detecta temas sin ítems y RA con ítems', cob.sinItems.length > 0 && cob.raSinItems.length === 0, 'sin ítems: ' + cob.sinItems.length + ' temas');

// ── la IA propone, el código comprueba ──
ctx.caso = C.casos.find(c => c.id === 'C02'); ctx.tema = C.temas.find(t => t.n === 33).texto;
const filtra = txt => ev(`filtraPista(${JSON.stringify(txt)}, caso)`);
let f = filtra('Piensa en el músculo que extiende la rodilla. Es el nervio femoral (crural). Mira la opción B.');
check('el filtro quita la frase que nombra la solución y la que indica una opción', f.quitadas.length === 2 && !/femoral|opci/i.test(f.texto), JSON.stringify(f));
f = filtra('El nervio crural pasa bajo el ligamento inguinal.'); check('el filtro pilla el sinónimo «crural» (palabra exclusiva de la solución)', f.quitadas.length === 1);
f = filtra('Piensa en qué músculo extiende la rodilla y de qué plexo recibe su nervio.'); check('una pista legítima pasa intacta', f.quitadas.length === 0 && f.texto.length > 20);
check('detecta calificaciones en el feedback', ['Tienes un 80 % de acierto', 'nota final 7/10', 'estás aprobado', 'Score: 9'].every(s => ev(`tieneNota(${JSON.stringify(s)})`)) && !ev('tieneNota("El nervio inerva el cuádriceps.")'));
const verif = raw => { ctx.raw = raw; return ev('verificaExplicacion(raw, caso, tema, esFiel, numerosNuevos)'); };
const citaOk1 = 'Deducir las consecuencias de su lesión a distintos niveles', citaOk2 = 'recorrido y distribución periférica del nervio crural';
let v = verif({respuesta_correcta: 'Nervio femoral (crural)', explicacion: 'Texto.', n_relaciones: 3, relaciones: [{texto: 'a', cita: citaOk1}, {texto: 'b', cita: citaOk2}, {texto: 'c', cita: 'Esta cita es completamente inventada y no está en la guía'}]});
check('CITA INVENTADA: se marca como no verificada', v.relaciones.map(r => r.ok).join() === 'true,true,false');
check('RECUENTO ERRÓNEO: gana el código (2 verificadas, la IA declaró 3)', v.verificadas === 2 && v.declarado === 3 && v.recontado === true && v.suficiente === true);
v = verif({respuesta_correcta: 'Nervio femoral (crural)', explicacion: 'x', n_relaciones: 5, relaciones: [{texto: 'a', cita: 'inventada inventada inventada'}, {texto: 'b', cita: citaOk1}]});
check('con una sola relación verificada la explicación no es suficiente', v.verificadas === 1 && !v.suficiente && v.recontado);
v = verif({respuesta_correcta: 'Nervio obturador', explicacion: 'x', n_relaciones: 1, relaciones: []}); check('una respuesta distinta de la correcta se marca incoherente', v.incoherente === true);
v = verif({respuesta_correcta: 'Nervio femoral (crural)', explicacion: 'El alumno saca un 85 % de nota.', n_relaciones: 0, relaciones: []}); check('una explicación con nota se elimina', v.nota === true && v.explicacion === '');
v = verif({respuesta_correcta: 'Nervio femoral (crural)', explicacion: 'La lesión ocurre en 4567 casos.', n_relaciones: 0, relaciones: []}); check('cifras ajenas al caso y a la guía se señalan', v.nuevos.includes('4567'));

// ── paquetes del profesorado ──
const png = 'data:image/png;base64,iVBORw0KGgo=';
const paq = {formato: 'rutaanatomia-paquete/1', items: [{id: 'a1', tema: 5, ra: '02', cat: 'embrio', bloom: 'recordar', q: '¿Pregunta?', op: ['a', 'b', 'c', 'd'], why: 'x'}],
  imagenes: [{id: 'f1', titulo: 'Pieza', region: 'muslo', tema: 37, ra: '01', cat: 'topo', src: png, estructuras: [1, 2, 3, 4].map(n => ({id: 'e' + n, nombre: 'Estructura ' + n, x: n * 20, y: 50}))}]};
ctx.paq = paq; let r = ev('validaPaquete(paq, CURRICULUM)');
check('un paquete válido se acepta y queda pendiente de revisión', r.ok && r.ok.items[0].id === 'X-a1' && r.ok.items[0].rev === false && r.ok.imagenes.length === 1);
const mal = (f) => { const p = JSON.parse(JSON.stringify(paq)); f(p); ctx.paq = p; return ev('validaPaquete(paq, CURRICULUM)').ok === null; };
check('se rechaza un src que no es data:image', mal(p => p.imagenes[0].src = 'https://evil.example/x.png'));
check('se rechaza un svg/javascript embebido', mal(p => p.imagenes[0].src = 'data:image/svg+xml;base64,PHN2Zz4='));
check('se rechaza un tema fuera de 1-40 y opciones repetidas', mal(p => p.items[0].tema = 99) && mal(p => p.items[0].op = ['a', 'a', 'c', 'd']));
check('se rechaza un formato desconocido y menos de 4 estructuras', mal(p => p.formato = 'otro') && mal(p => p.imagenes[0].estructuras.pop()));

// ── exportación ──
const xml = ev('moodleXml(CURRICULUM.items.slice(0,3))'), gift = ev('giftDe(CURRICULUM.items.slice(0,3))');
check('Moodle XML bien formado, con categoría «pendiente de revisión» y 100 % en la correcta', /^<\?xml/.test(xml) && xml.includes('pendiente de revisión') && (xml.match(/fraction="100"/g) || []).length === 3 && xml.split('<question type=').length - 1 === 6);
check('GIFT con =correcta y ~distractores', (gift.match(/^=/gm) || []).length === 3 && (gift.match(/^~/gm) || []).length === 9);
console.log(ok ? '\nTODO OK' : '\nHAY FALLOS'); process.exit(ok ? 0 : 1);
