/* ══ Lógica pura (sin DOM): barajado estable, repetición espaciada (cajas de Leitner con olvido), dominio por RA, ruta explicable,
   filtro de las pistas de la IA y verificación del consejo de la IA. Se prueba en Node con vm. ══ */
const DIA = 86400000;
const INTERVALOS = [0, 1, 3, 7, 16, 35];   // días hasta la próxima revisión, por caja (0-5)
function hash(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* opciones barajadas con semilla estable por id: la correcta es o[0] en los datos; aquí se devuelve {t, ok} */
function barajaOpc(it) {
  const o = it.o.map((t, i) => ({t, ok: i === 0})), r = rng(hash(it.id));
  for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
/* caja de Leitner tras una respuesta */
function actualizaCaja(c, ok, ahora) {
  c = c ? {...c} : {b: 0, due: 0, n: 0, ac: 0};
  c.n++; if (ok) c.ac++;
  c.b = ok ? Math.min(5, c.b + 1) : 0;
  c.due = ahora + INTERVALOS[c.b] * DIA; c.last = ahora;
  return c;
}
/* dominio por RA (0-1): media móvil de aciertos por evento, con olvido hacia 0,5 con el tiempo (vida media ≈ 21 días). Solo cuentan los eventos de ids que pasan el filtro «cuenta». */
function dominio(eventos, ra, ahora, cuenta = () => true) {
  let m = 0.5, n = 0, ult = null;
  for (const e of eventos.filter(e => e.ra.includes(ra) && cuenta(e.id)).sort((a, b) => a.t - b.t)) {
    if (ult !== null) m = 0.5 + (m - 0.5) * Math.pow(0.5, (e.t - ult) / (21 * DIA));
    m += 0.2 * ((e.ok ? 1 : 0) - m); ult = e.t; n++;
  }
  if (ult !== null) m = 0.5 + (m - 0.5) * Math.pow(0.5, Math.max(0, ahora - ult) / (21 * DIA));
  return {valor: m, n};
}
/* siguiente ítem del repaso. Reglas deterministas: 1) el vencido más atrasado; 2) un ítem nuevo del RA con menor dominio (a igualdad, el primero en el orden de la guía); 3) el que vence antes. */
function eligeSiguiente({items, cajas, eventos, ahora, cuenta = () => true, raFiltro = null}) {
  const lista = items.filter(i => !raFiltro || i.ra.includes(raFiltro));
  if (!lista.length) return null;
  const vencidos = lista.filter(i => cajas[i.id] && cajas[i.id].due <= ahora).sort((a, b) => cajas[a.id].due - cajas[b.id].due || a.id.localeCompare(b.id));
  if (vencidos.length) { const i = vencidos[0]; return {item: i, motivo: {tipo: 'vencido', ra: i.ra[0], dias: Math.max(0, Math.round((ahora - cajas[i.id].due) / DIA)), caja: cajas[i.id].b}}; }
  const nuevos = lista.filter(i => !cajas[i.id]);
  if (nuevos.length) {
    const ras = [...new Set(nuevos.flatMap(i => i.ra))].sort(), dom = Object.fromEntries(ras.map(r => [r, dominio(eventos, r, ahora, cuenta)]));
    ras.sort((a, b) => dom[a].valor - dom[b].valor || a.localeCompare(b));
    const ra = ras[0], i = nuevos.filter(x => x.ra.includes(ra)).sort((a, b) => a.tema - b.tema || a.id.localeCompare(b.id))[0];
    return {item: i, motivo: {tipo: 'nuevo', ra, dominio: Math.round(dom[ra].valor * 100)}};
  }
  const i = [...lista].sort((a, b) => cajas[a.id].due - cajas[b.id].due || a.id.localeCompare(b.id))[0];
  return {item: i, motivo: {tipo: 'adelanto', ra: i.ra[0], dias: Math.max(0, Math.round((cajas[i.id].due - ahora) / DIA))}};
}
/* filtro de la IA tutora (patrón 15): descarta las frases que contengan términos de la solución o indiquen la opción */
function filtraIA(texto, tabu) {
  const frases = String(texto || '').replace(/\s+/g, ' ').split(/(?<=[.!?¿?])\s+/).filter(Boolean);
  const bad = f => { const n = norm(f); return /\b(opcion|alternativa|respuesta)\s*(correcta|[a-d1-4]\b)|\bla respuesta es\b|\bes la (a|b|c|d)\b/.test(n) || (tabu || []).some(w => { const q = norm(w); return q.length <= 3 ? new RegExp('\\b' + q + '\\b').test(n) : n.includes(q); }); };
  const ok = frases.filter(f => !bad(f));
  return {texto: ok.join(' ').trim(), quitado: frases.length - ok.length};
}
/* consejo de estudio de la IA: el código comprueba la cita (literal de la guía), los recuentos y el RA prioritario frente a sus propios cálculos */
function verificaConsejo(raw, stats, material) {
  const cita = String(raw.cita || '').trim(), rc = raw.recuento || {};
  const citaOk = cita.length >= 12 && esFiel(material, cita);
  const recOk = Number(rc.respondidas) === stats.total && Number(rc.aciertos) === stats.aciertos;
  const raIA = String(raw.ra_prioritario || '').replace(/\D/g, '').padStart(2, '0');
  return {texto: String(raw.consejo || '').trim(), cita, citaOk, recuento: {respondidas: Number(rc.respondidas), aciertos: Number(rc.aciertos)}, recOk, raIA, raOk: raIA === stats.raPrioritario, raCalc: stats.raPrioritario};
}
/* estadísticas para el consejo: solo eventos de contenido revisado */
function estadisticas(eventos, ahora, cuenta) {
  const ev = eventos.filter(e => cuenta(e.id)), ras = RA_LISTA.map(r => r.id);
  const porRA = Object.fromEntries(ras.map(r => { const x = ev.filter(e => e.ra.includes(r)); return [r, {n: x.length, ok: x.filter(e => e.ok).length, dom: Math.round(dominio(eventos, r, ahora, cuenta).valor * 100)}]; }));
  const conDatos = ras.filter(r => porRA[r].n); 
  const prior = (conDatos.length ? conDatos : ras).slice().sort((a, b) => porRA[a].dom - porRA[b].dom || a.localeCompare(b))[0];
  return {total: ev.length, aciertos: ev.filter(e => e.ok).length, porRA, raPrioritario: prior};
}
