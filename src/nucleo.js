/* ══ Núcleo: lógica PURA (sin DOM) de RutaAnatomIA. Se prueba en Node (tests/logic_test.js).
   · Repetición espaciada tipo Leitner (cajas con intervalos crecientes) + modelo de dominio por RA y por categoría (tipo Elo con olvido).
   · La ruta es determinista: mismos eventos y misma hora → misma pregunta, y cada elección devuelve su motivo.
   · Filtros que comprueban a la IA: no chivarse la solución, citas literales, recuento de relaciones, sin notas. ══ */
const DIA = 86400000;
const BOX_DIAS = [0, 1, 3, 7, 16, 35];            // días hasta el siguiente repaso según la caja (1..5)
const REPASO_FALLO = 10 * 60 * 1000;              // un fallo vuelve a salir en unos 10 minutos
const BLOOM_ORD = ['recordar', 'comprender', 'aplicar', 'analizar'];
const BLOOM_DIF = {recordar: -100, comprender: 0, aplicar: 100, analizar: 200};
const ELO_BASE = 1000, ELO_K = 40, SEMIVIDA_DIAS = 30;
const CAT_ORDEN = ['embrio', 'orient', 'topo', 'nomina', 'biomec'];

function hashStr(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* orden determinista de n elementos para una semilla (texto) */
function ordenSemilla(n, semilla) { const r = mulberry32(hashStr(semilla)), a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

const progresoNuevo = () => ({items: {}, dom: {}, hist: [], n: 0, casos: {}});
const itemEst = (P, id) => P.items[id] || {caja: 0, due: 0, n: 0, ok: 0, ult: 0, el: [0, 0, 0, 0], ra: '', cat: ''};
const thetaEf = (d, ahora) => d ? ELO_BASE + (d.v - ELO_BASE) * Math.pow(0.5, Math.max(0, (ahora - d.ult) / DIA) / SEMIVIDA_DIAS) : ELO_BASE;
const probExito = (theta, dif) => 1 / (1 + Math.pow(10, (dif - theta) / 400));
/* dominio estimado (0..1) de una clave 'ra:01' o 'cat:topo'; null si no hay datos */
function dominio(P, clave, ahora) { const d = P.dom[clave]; if (!d || !d.n) return null; return probExito(thetaEf(d, ahora), ELO_BASE); }

/* registra una respuesta. eleccion = índice original de la opción elegida (0 = la correcta). Devuelve P modificado (mutación explícita). */
function registra(P, item, eleccion, ahora) {
  const ok = eleccion === 0, e = P.items[item.id] || (P.items[item.id] = {caja: 0, due: 0, n: 0, ok: 0, ult: 0, el: [0, 0, 0, 0], ra: item.ra, cat: item.cat});
  e.n++; e.ult = ahora; if (ok) e.ok++; if (eleccion >= 0 && eleccion < 4) e.el[eleccion]++;
  if (ok) { e.caja = Math.min(5, e.caja + 1); e.due = ahora + BOX_DIAS[e.caja] * DIA; } else { e.caja = 1; e.due = ahora + REPASO_FALLO; }
  const dif = ELO_BASE + (BLOOM_DIF[item.bloom] ?? 0);
  for (const k of ['ra:' + item.ra, 'cat:' + item.cat]) {
    const d = P.dom[k] || (P.dom[k] = {v: ELO_BASE, n: 0, ult: ahora}), th = thetaEf(d, ahora);
    d.v = th + ELO_K * ((ok ? 1 : 0) - probExito(th, dif)); d.n++; d.ult = ahora;
  }
  P.hist.push(item.id); if (P.hist.length > 200) P.hist.shift(); P.n++;
  return P;
}

/* Elige la siguiente actividad con reglas deterministas y devuelve el MOTIVO (para enseñárselo a la persona).
   banco: [{id, cat, ra, bloom}]. Orden de reglas: diagnóstico (categorías sin datos) → repasos vencidos → nuevas de la categoría más floja → adelantar repaso. */
function siguiente(P, banco, ahora) {
  if (!banco.length) return null;
  const vistos = new Set(Object.keys(P.items)), ultimaCat = P.hist.length ? (banco.find(b => b.id === P.hist[P.hist.length - 1]) || {}).cat : null;
  const nuevos = banco.filter(b => !vistos.has(b.id)).sort((a, b) => BLOOM_ORD.indexOf(a.bloom) - BLOOM_ORD.indexOf(b.bloom) || (a.ord ?? 0) - (b.ord ?? 0) || (a.id < b.id ? -1 : 1));
  // 1) diagnóstico inicial: una pregunta de cada categoría sin datos
  const cats = CAT_ORDEN.filter(c => banco.some(b => b.cat === c));
  for (const c of cats) { if (!(P.dom['cat:' + c] && P.dom['cat:' + c].n)) { const it = nuevos.find(b => b.cat === c); if (it) return {item: it, razon: {k: 'diag', cat: c}}; } }
  // 2) repasos vencidos: el más atrasado primero
  const vencidos = banco.filter(b => { const e = P.items[b.id]; return e && e.caja > 0 && e.due <= ahora; }).sort((a, b) => P.items[a.id].due - P.items[b.id].due || (a.id < b.id ? -1 : 1));
  if (vencidos.length) { const it = vencidos[0], e = P.items[it.id]; return {item: it, razon: {k: 'vencido', dias: Math.max(0, Math.round((ahora - e.ult) / DIA)), caja: e.caja, pendientes: vencidos.length}}; }
  // 3) nuevas, de la categoría con menor dominio (intercalando: se penaliza repetir la categoría anterior)
  if (nuevos.length) {
    const pen = c => (dominio(P, 'cat:' + c, ahora) ?? 0.5) + (c === ultimaCat ? 0.1 : 0);
    const orden = cats.filter(c => nuevos.some(b => b.cat === c)).sort((a, b) => pen(a) - pen(b) || CAT_ORDEN.indexOf(a) - CAT_ORDEN.indexOf(b));
    const c = orden[0], it = nuevos.find(b => b.cat === c); return {item: it, razon: {k: 'nuevo', cat: c, dom: dominio(P, 'cat:' + c, ahora)}};
  }
  // 4) todo visto y nada vencido: adelantar el repaso del que antes toca
  const prox = banco.filter(b => P.items[b.id]).sort((a, b) => P.items[a.id].due - P.items[b.id].due || (a.id < b.id ? -1 : 1))[0];
  return prox ? {item: prox, razon: {k: 'adelanta', horas: Math.max(0, Math.round((P.items[prox.id].due - ahora) / 3600000))}} : null;
}

/* ── analítica de ítems (sobre los datos locales de ESTE navegador; no hay envío de datos) ── */
function analiticaItems(P, banco) {
  return banco.map(b => { const e = P.items[b.id]; if (!e || !e.n) return {id: b.id, n: 0}; const nunca = e.el.map((c, i) => i > 0 && c === 0 ? i : -1).filter(i => i > 0);
    return {id: b.id, n: e.n, aciertos: e.ok, dificultad: 1 - e.ok / e.n, elegidos: e.el.slice(), distractoresNuncaElegidos: e.n >= 3 ? nunca : []}; });
}
/* cobertura: nº de ítems por RA × Bloom, temas sin ningún ítem y RA sin ítems */
function cobertura(C, items) {
  const raBloom = {}; C.ra.forEach(r => { raBloom[r.id] = {}; BLOOM_ORD.forEach(b => raBloom[r.id][b] = 0); });
  items.forEach(i => { if (raBloom[i.ra]) raBloom[i.ra][i.bloom]++; });
  const porTema = {}; C.temas.forEach(t => porTema[t.n] = 0); items.forEach(i => { if (i.tema in porTema) porTema[i.tema]++; });
  return {raBloom, porTema, sinItems: C.temas.filter(t => !porTema[t.n]).map(t => t.n), raSinItems: C.ra.filter(r => !BLOOM_ORD.some(b => raBloom[r.id][b])).map(r => r.id)};
}

/* ── comprobación de lo que dice la IA ── */
const _norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const PARADA = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'con', 'por', 'para', 'una', 'uno', 'que', 'nervio', 'musculo', 'ligamento', 'arteria', 'vena', 'tras', 'entre', 'sobre']);
const frases = txt => String(txt || '').split(/(?<=[.!?¿?:;])\s+|\n+/).map(s => s.trim()).filter(Boolean);
/* Elimina de una pista las frases que nombran la solución (nombre completo o una palabra exclusiva de la solución) o que indican «la opción 2». */
function filtraPista(texto, caso) {
  const sol = _norm(caso.opciones[0]), ctx = _norm(caso.enun + ' ' + caso.preg);
  const otras = new Set(caso.opciones.slice(1).flatMap(o => _norm(o).split(' ')));
  const claves = sol.split(' ').filter(w => w.length >= 5 && !PARADA.has(w) && !otras.has(w) && !ctx.split(' ').includes(w));
  const cola = /\b(opcion|alternativa|respuesta correcta|la correcta|elige la|es la [a-e]\b|opcion [a-e1-5])\b/;
  const ok = [], quitadas = [];
  for (const f of frases(texto)) { const n = ' ' + _norm(f) + ' '; if (n.includes(' ' + sol + ' ') || claves.some(w => n.includes(' ' + w + ' ')) || cola.test(n)) quitadas.push(f); else ok.push(f); }
  return {texto: ok.join(' '), quitadas};
}
/* detecta calificaciones en el feedback (la IA no pone nota) */
const tieneNota = s => /\b\d{1,3}\s?%|\b\d+([.,]\d+)?\s?\/\s?(10|100)\b|\b(aprobad[oa]|suspens[oa]|suspendid[oa]|calificaci[oó]n|nota final|puntos?)\b|\b(passed|failed|grade|score)\b|\b(aprovad[oa]|reprovad[oa]|classifica[cç][aã]o)\b/i.test(String(s));
/* Verifica la explicación de relaciones de la IA. raw: {respuesta_correcta, explicacion, relaciones:[{texto,cita}], n_relaciones}
   fuente: texto literal de la guía en el que deben aparecer las citas. Gana el código: recuenta y descarta lo no verificable. */
function verificaExplicacion(raw, caso, fuente, esFielFn, numerosNuevosFn) {
  const r = raw || {}, rels = (Array.isArray(r.relaciones) ? r.relaciones : []).map(x => ({texto: String((x && x.texto) || '').trim(), cita: String((x && x.cita) || '').trim()})).filter(x => x.texto);
  const vistos = new Set(), rel = [];
  for (const x of rels) { const k = _norm(x.texto); if (vistos.has(k)) continue; vistos.add(k); rel.push({...x, ok: esFielFn(fuente, x.cita)}); }
  const verificadas = rel.filter(x => x.ok).length, declarado = Number.isFinite(+r.n_relaciones) ? +r.n_relaciones : rel.length;
  const incoherente = _norm(r.respuesta_correcta) !== _norm(caso.opciones[0]);
  const expl = String(r.explicacion || '').trim(), nota = tieneNota(expl) || rel.some(x => tieneNota(x.texto));
  return {explicacion: nota ? '' : expl, relaciones: rel, verificadas, declarado, recontado: declarado !== verificadas, minimo: 2, suficiente: verificadas >= 2, incoherente, nota, nuevos: numerosNuevosFn(JSON.stringify(r), fuente + ' ' + caso.enun + ' ' + caso.expl)};
}

/* ── paquetes del profesorado (material propio): se validan antes de aceptarlos ── */
const RE_ID = /^[A-Za-z0-9_-]{1,30}$/, RE_IMG = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
function validaPaquete(obj, C) {
  const err = [], ok = {imagenes: [], items: []}, cats = C.categorias.map(c => c.id), ras = C.ra.map(r => r.id);
  if (!obj || obj.formato !== 'rutaanatomia-paquete/1') return {ok: null, errores: ['formato']};
  const txt = (s, max) => typeof s === 'string' && s.trim() && s.length <= max;
  (obj.items || []).slice(0, 300).forEach((it, i) => {
    const p = 'items[' + i + ']';
    if (!RE_ID.test(it.id || '')) return err.push(p + ': id'); if (!(Number.isInteger(it.tema) && it.tema >= 1 && it.tema <= 40)) return err.push(p + ': tema');
    if (!ras.includes(it.ra) || !cats.includes(it.cat) || !BLOOM_ORD.includes(it.bloom)) return err.push(p + ': ra/cat/bloom');
    if (!txt(it.q, 500) || !Array.isArray(it.op) || it.op.length !== 4 || !it.op.every(o => txt(o, 300)) || new Set(it.op.map(_norm)).size !== 4) return err.push(p + ': enunciado u opciones');
    ok.items.push({id: 'X-' + it.id, tema: it.tema, ra: it.ra, bloom: it.bloom, cat: it.cat, q: it.q, op: it.op.slice(), why: txt(it.why, 600) ? it.why : '', rev: false, extra: true});
  });
  (obj.imagenes || []).slice(0, 20).forEach((im, i) => {
    const p = 'imagenes[' + i + ']';
    if (!RE_ID.test(im.id || '')) return err.push(p + ': id'); if (!RE_IMG.test(im.src || '') || im.src.length > 1500000) return err.push(p + ': imagen (data:image png/jpeg/webp ≤ 1,5 MB)');
    if (!txt(im.titulo, 200) || !txt(im.region, 60) || !Number.isInteger(im.tema) || im.tema < 1 || im.tema > 40 || !ras.includes(im.ra) || !cats.includes(im.cat)) return err.push(p + ': metadatos');
    const es = (Array.isArray(im.estructuras) ? im.estructuras : []).filter(e => RE_ID.test(e.id || '') && txt(e.nombre, 120) && e.x >= 0 && e.x <= 100 && e.y >= 0 && e.y <= 100);
    if (es.length < 4 || es.length !== (im.estructuras || []).length) return err.push(p + ': se necesitan al menos 4 estructuras válidas (x, y en 0-100)');
    ok.imagenes.push({id: 'X-' + im.id, region: im.region, titulo: im.titulo, tema: im.tema, ra: im.ra, cat: im.cat, src: im.src, alt: txt(im.alt, 300) ? im.alt : im.titulo, rev: false, extra: true, estructuras: es.map(e => ({id: e.id, nombre: e.nombre, x: +e.x, y: +e.y}))});
  });
  return {ok: err.length ? null : ok, parcial: ok, errores: err};
}

/* ── exportación del banco ── */
const _xml = s => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const _gift = s => String(s).replace(/[\\~=#{}:]/g, c => '\\' + c);
function moodleXml(items, revisado = () => false) {
  let o = '<?xml version="1.0" encoding="UTF-8"?>\n<quiz>\n';
  for (const it of items) {
    o += `<question type="category"><category><text>$course$/RutaAnatomIA/${revisado(it) ? 'revisado' : 'pendiente de revisión'}/${_xml(it.cat)}</text></category></question>\n`;
    o += `<question type="multichoice"><name><text>${_xml(it.id)}</text></name><questiontext format="html"><text>${_xml(it.q)}</text></questiontext><generalfeedback format="html"><text>${_xml(it.why || '')}</text></generalfeedback><defaultgrade>1</defaultgrade><penalty>0.3333333</penalty><single>true</single><shuffleanswers>true</shuffleanswers><answernumbering>abc</answernumbering>\n`;
    it.op.forEach((o2, i) => { o += `<answer fraction="${i === 0 ? 100 : 0}" format="html"><text>${_xml(o2)}</text></answer>\n`; });
    o += '</question>\n';
  }
  return o + '</quiz>\n';
}
function giftDe(items) {
  return items.map(it => `// ${it.id} · tema ${it.tema} · RA ${it.ra} · ${it.bloom}\n::${_gift(it.id)}:: ${_gift(it.q)} {\n=${_gift(it.op[0])}\n${it.op.slice(1).map(o => '~' + _gift(o)).join('\n')}${it.why ? '\n#### ' + _gift(it.why) : ''}\n}`).join('\n\n') + '\n';
}
