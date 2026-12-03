// Lógica pura en Node (vm): datos, barajado, repetición espaciada, ruta, filtro de la IA y verificación del consejo.
const fs = require('fs'), vm = require('vm'), assert = require('assert'), path = require('path');
const R = p => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
const ctx = {document: {getElementById: () => null}, localStorage: {getItem: () => null}, console, Math, Date};
vm.createContext(ctx);
const code = ['forja/js/00-utils.js', 'forja/js/30-verify.js', 'src/curriculum.js', 'src/datos-repaso.js', 'src/datos-imagen.js', 'src/datos-casos.js', 'src/nucleo.js'].map(R).join('\n');
vm.runInContext(code + '\nthis.X={BANCO,IMAGENES,CASOS,RA_LISTA,TEMAS,barajaOpc,actualizaCaja,dominio,eligeSiguiente,filtraIA,verificaConsejo,estadisticas,GUIA_TEXTO,DIA,INTERVALOS};', ctx);
const X = ctx.X; let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };
const todos = [...X.BANCO, ...X.IMAGENES, ...X.CASOS];
ok(new Set(todos.map(x => x.id)).size === todos.length, 'ids únicos'); ok(todos.every(x => /^[a-z0-9-]+$/.test(x.id)), 'ids con formato');
ok(X.BANCO.length >= 60 && X.IMAGENES.length >= 12 && X.CASOS.length >= 12, 'mínimos');
for (const b of X.BANCO) { ok(b.o.length === 4 && new Set(b.o).size === 4, 'opciones distintas ' + b.id); ok(b.e.length > 40, 'solución explicada ' + b.id); }
ok(new Set(X.BANCO.map(b => b.q)).size === X.BANCO.length, 'enunciados distintos');
for (const c of X.CASOS) { ok(c.pistas.length === 3 && c.o.length === 4, c.id); ok(c.tabu.length > 0, 'tabú ' + c.id); const n1 = X.filtraIA(c.pistas.join(' '), c.tabu); ok(n1.quitado === 0, 'las pistas locales no contienen el tabú ' + c.id + ' ' + JSON.stringify(n1)); }
for (const i of X.IMAGENES) { ok(i.o.length === 4 && i.est.length >= 4, i.id); ok(i.tip.length === 2 && i.de.length === 2, i.id); }
// barajado: estable y con exactamente una correcta
const pos = X.BANCO.map(b => X.barajaOpc(b).findIndex(o => o.ok)); ok(X.BANCO.every(b => X.barajaOpc(b).filter(o => o.ok).length === 1), 'una correcta');
ok(JSON.stringify(X.barajaOpc(X.BANCO[3])) === JSON.stringify(X.barajaOpc(X.BANCO[3])), 'barajado estable');
ok([0, 1, 2, 3].every(k => pos.filter(p => p === k).length >= 8), 'la correcta no se concentra en una posición: ' + [0, 1, 2, 3].map(k => pos.filter(p => p === k).length));
// cajas de Leitner
let c = X.actualizaCaja(null, true, 0); ok(c.b === 1 && c.due === 1 * X.DIA, 'acierto → caja 1 en 1 día'); c = X.actualizaCaja(c, true, c.due); ok(c.b === 2 && c.due - c.last === 3 * X.DIA, 'segundo acierto → 3 días'); c = X.actualizaCaja(c, false, c.due); ok(c.b === 0 && c.due === c.last, 'fallo → caja 0, repasar ya');
// ruta determinista y explicable
const t0 = 1e12, items = X.BANCO, ev = [], cajas = {};
const a = X.eligeSiguiente({items, cajas, eventos: ev, ahora: t0}); ok(a.motivo.tipo === 'nuevo' && a.item.id, 'primero: nuevo');
const e1 = [{t: t0 - 5 * X.DIA, id: 'item-04-01', ra: ['04'], ok: true}, {t: t0 - 4 * X.DIA, id: 'item-02-01', ra: ['02'], ok: false}];
const dom = r => X.dominio(e1, r, t0, () => true).valor; ok(dom('02') < dom('04'), 'fallar baja el dominio');
const r1 = X.eligeSiguiente({items, cajas: {}, eventos: e1, ahora: t0}), r2 = X.eligeSiguiente({items, cajas: {}, eventos: e1, ahora: t0});
ok(JSON.stringify(r1) === JSON.stringify(r2), 'mismos eventos → misma ruta'); ok(r1.motivo.tipo === 'nuevo' && r1.motivo.ra !== '04', 'va al RA con menor dominio, no al mejor: ' + r1.motivo.ra);
const cj = {'item-01-05': {b: 1, due: t0 - 3 * X.DIA, n: 1, ac: 1}, 'item-01-06': {b: 2, due: t0 - 1 * X.DIA, n: 1, ac: 1}};
const v = X.eligeSiguiente({items, cajas: cj, eventos: [], ahora: t0}); ok(v.motivo.tipo === 'vencido' && v.item.id === 'item-01-05', 'el más atrasado primero');
// dominio: solo cuenta lo revisado
ok(X.dominio(e1, '02', t0, id => false).n === 0, 'sin contenido revisado no hay dominio contado');
// filtro IA (patrón 15)
const f1 = X.filtraIA('Piensa en la rama que rodea el cuello del peroné. Es el nervio fibular común. ¿Qué músculos fallan?', ['fibular', 'peroneo']); ok(f1.quitado === 1 && !/fibular/i.test(f1.texto) && /músculos fallan/.test(f1.texto), 'quita la frase con la solución');
ok(X.filtraIA('La opción B es la correcta.', []).texto === '', 'quita «opción B»'); ok(X.filtraIA('Mira L5 y S1.', ['l5']).texto === '', 'tabú corto con límites de palabra'); ok(X.filtraIA('Mira el nivel l50.', ['l5']).texto !== '', 'sin falsos positivos por subcadena');
// verificación del consejo
const ev2 = [{t: t0, id: 'item-01-01', ra: ['01'], ok: true}, {t: t0, id: 'item-02-01', ra: ['02'], ok: false}, {t: t0, id: 'item-04-01', ra: ['04'], ok: true}];
const st = X.estadisticas(ev2, t0, () => true); ok(st.total === 3 && st.aciertos === 2 && st.raPrioritario === '02', 'estadísticas: ' + JSON.stringify(st));
const bueno = X.verificaConsejo({consejo: 'x', cita: 'Conocer y usar de forma razonada la nómina anatómica', recuento: {respondidas: 3, aciertos: 2}, ra_prioritario: '02'}, st, X.GUIA_TEXTO);
ok(bueno.citaOk && bueno.recOk && bueno.raOk, 'consejo correcto verificado');
const malo = X.verificaConsejo({consejo: 'x', cita: 'La anatomía es la base de toda la medicina moderna y debe aprenderse de memoria', recuento: {respondidas: 9, aciertos: 2}, ra_prioritario: 'RA04'}, st, X.GUIA_TEXTO);
ok(!malo.citaOk && !malo.recOk && !malo.raOk, 'cita inventada, recuento erróneo y RA distinto se detectan');
ok(X.verificaConsejo({cita: 'Describir los detalles morfológicos, identifcar con sus nombres y situar en el organismo', recuento: {respondidas: 3, aciertos: 2}, ra_prioritario: '2'}, st, X.GUIA_TEXTO).citaOk, 'la cita literal de la guía (con su errata) se acepta');
console.log('test_nucleo: ' + n + ' comprobaciones OK');
