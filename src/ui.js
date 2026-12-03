/* ══ Interfaz de RutaAnatomIA. La lógica está en nucleo.js (pura) y los datos en curriculum.js.
   Patrón: la IA propone, el código comprueba. Todo lo evaluable se corrige por código y funciona sin clave. La IA nunca califica. ══ */
const EN_REVISION = true;
const C = CURRICULUM;
const STEPS = ['Inicio', 'Repaso', 'Reconocer', 'Casos', 'Progreso'];
const HUBS = ['Profesorado'];
const NAV = [['Empezar', 'Prueba el ejemplo: no necesita clave.'], ['Siguiente: reconocer', 'Responde y comprueba; la ruta se adapta.'], ['Siguiente: casos', 'Nombra la estructura señalada por cada punto.'], ['Siguiente: progreso', 'Razona el caso; las pistas no dan la solución.'], ['Volver al inicio', 'Tu progreso es una orientación, no una nota.']];
const RENDER = {0: pintaInicio, 1: pintaRepaso, 2: pintaImagenes, 3: pintaCasos, 4: pintaProgreso, 5: pintaProf};
const GLOS = [
  ['¿Qué hace?', 'Es una práctica formativa y sin nota para Anatomía Humana I: repaso espaciado de preguntas, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. Todo se corrige por código.'],
  ['Ruta explicable', 'Cada pregunta del repaso viene con su motivo: diagnóstico inicial, repaso vencido o bloque con menor dominio estimado. Las reglas son fijas: mismos datos, misma ruta.'],
  ['Repetición espaciada', 'Si aciertas, la pregunta vuelve en 1, 3, 7, 16 y 35 días; si fallas, vuelve en unos 10 minutos. Recuperar de memoria y distribuir el estudio en el tiempo mejora la retención (Roediger y Karpicke, 2006, doi:10.1111/j.1467-9280.2006.01693.x; Cepeda et al., 2006, doi:10.1037/0033-2909.132.3.354; Dunlosky et al., 2013, doi:10.1177/1529100612453266).'],
  ['Dominio estimado', 'Es una estimación orientativa por resultado de aprendizaje (RA) y bloque, con olvido de media vida de 30 días. No es una nota ni predice el examen.'],
  ['La IA', 'Es opcional: da pistas por niveles (sin nombrar la solución, lo comprueba el código) y explica relaciones con citas de la guía que el código verifica. Nunca pone nota. Funciona con OpenAI, Gemini o Claude con tu propia clave.'],
  ['Contenido pendiente de revisión', 'Todas las preguntas, esquemas y casos están pendientes de revisión por el responsable de la asignatura. Los esquemas son ilustrativos, no están a escala y no sustituyen a un atlas.'],
  ['Idioma del contenido', 'La interfaz está en español, inglés y portugués. Los enunciados y la terminología anatómica están en castellano, el idioma de la asignatura (el ejemplo sí está en los tres idiomas).'],
  ['Límites', 'No sustituye a la disección ni a las clases. No hay datos de investigación ni de seguimiento: no se envía nada de tu progreso.']
];
const ahora = () => (typeof window.__AHORA === 'number' ? window.__AHORA : Date.now());
const ABC = 'ABCDE';

/* ── estado ── */
let S = {P: progresoNuevo(), Pej: progresoNuevo(), sesion: {k: 0, ok: 0, max: 10, cur: null, resp: null}, img: {sel: 'S01', cur: null, resp: null}, caso: {id: null, fallos: [], nivel: 0, resp: null, ia: {}}, extra: {imagenes: [], items: []}, rev: {}, esEjemplo: false, ej: {k: 0}};
let ENVIO_OK = false;
const P = () => (S.esEjemplo ? S.Pej : S.P);
const L = x => (x && typeof x === 'object' && !Array.isArray(x) && (LANG in x || 'es' in x) ? (x[LANG] ?? x.es) : x);
const catNombre = id => t((C.categorias.find(c => c.id === id) || {nombre: id}).nombre);
const pct = x => Math.round(x * 100) + ' %';
const temaDe = n => C.temas.find(x => x.n === n);
const itemLoc = it => (typeof it.q === 'object' ? {...it, q: L(it.q), op: L(it.op), why: L(it.why)} : it);
const todosItems = () => [...C.items, ...S.extra.items];
const todasImagenes = () => [...C.imagenes, ...S.extra.imagenes];
const revisado = x => !!S.rev[x.id] || x.rev === true;
const aviso = x => (revisado(x) ? '' : `<span class="fa-chip aviso">${esc(t('Pendiente de revisión por el responsable'))}</span>`);
const NOTA_IDIOMA = () => (LANG === 'es' ? '' : `<p class="help">${esc(t('Contenido anatómico en castellano, el idioma de la asignatura.'))}</p>`);

/* puntos de un esquema como ítems (id «S01:cuerpo»): entran en el mismo sistema de repaso */
function puntosDe(im) {
  const nombres = im.estructuras.map(e => e.nombre);
  return im.estructuras.map((e, i) => {
    const otros = nombres.filter((_, j) => j !== i), ord = ordenSemilla(otros.length, im.id + ':' + e.id);
    return {id: im.id + ':' + e.id, tema: im.tema, ra: im.ra, cat: im.cat, bloom: 'comprender', q: '', op: [e.nombre, ...ord.slice(0, 3).map(k => otros[k])], why: '', num: i + 1, ord: i, im: im.id};
  });
}
const todosPuntos = () => todasImagenes().flatMap(puntosDe);
const bancoRepaso = () => (S.esEjemplo ? C.ejemplo.items : todosItems());
const buscaItem = id => bancoRepaso().find(x => x.id === id) || todosItems().find(x => x.id === id) || todosPuntos().find(x => x.id === id);

/* ── motivo de la ruta, redactado al pintar (datos, no frases guardadas) ── */
function razonTxt(r) {
  if (!r) return '';
  if (r.k === 'diag') return t('Diagnóstico inicial: aún no tengo datos de «{0}». Una pregunta de cada bloque ayuda a calibrar tu ruta.', catNombre(r.cat));
  if (r.k === 'vencido') return t('Toca repasar: la respondiste hace {0} día(s), está en la caja {1} de 5 y tienes {2} repaso(s) vencido(s).', r.dias, r.caja, r.pendientes);
  if (r.k === 'nuevo') return t('Pregunta nueva de «{0}», tu bloque con menor dominio estimado ({1}).', catNombre(r.cat), r.dom == null ? t('sin datos') : pct(r.dom));
  if (r.k === 'adelanta') return t('No hay nada vencido ni nuevo: se adelanta el repaso que antes toca (en unas {0} h).', r.horas);
  if (r.k === 'ejemplo') return t('Ejemplo de demostración: no cambia tu progreso real.');
  return '';
}

/* ── piezas de interfaz comunes ── */
function htmlOpciones(ops, orden, resp, nombre) {
  return `<div class="ra-ops" role="radiogroup">` + orden.map((o, pos) => {
    const sel = resp ? resp.eleccion === o : false, cls = resp ? (o === 0 ? 'ok' : sel ? 'mal' : '') : '';
    const marca = resp ? (o === 0 ? '✓ ' : sel ? '✗ ' : '') : '';
    return `<label class="ra-op ${cls}"><input type="radio" name="${nombre}" value="${o}" ${resp ? 'disabled' : ''} ${sel ? 'checked' : ''}><span><b>${ABC[pos]}.</b> ${marca}${esc(ops[o])}</span></label>`;
  }).join('') + '</div>';
}
const eleccionActual = nombre => { const r = document.querySelector(`input[name="${nombre}"]:checked`); return r ? +r.value : null; };
function proximoRepaso(e) { if (!e) return ''; const d = e.due - ahora(); return d <= 0 ? t('Vuelve a salir enseguida.') : d < 3600000 * 20 ? t('Vuelve a salir en unos {0} min.', Math.max(1, Math.round(d / 60000))) : t('Vuelve a salir en unos {0} día(s).', Math.max(1, Math.round(d / 86400000))); }
function foco(id) { const e = $(id); if (e) { e.setAttribute('tabindex', '-1'); e.focus({preventScroll: false}); } }

/* ── pantalla 0 ── */
function pintaInicio() {
  $('avisoRev').hidden = !EN_REVISION;
  const n = Object.keys(S.P.items).length, venc = Object.values(S.P.items).filter(e => e.caja > 0 && e.due <= ahora()).length;
  $('inicioProj').innerHTML = n ? `${esc(t('Llevas {0} elemento(s) practicados y {1} repaso(s) vencido(s).', n, venc))} <button class="btn btn-ghost btn-sm" id="btnCont" type="button">${esc(t('Seguir con el repaso'))}</button>` : '';
}
$('btnStart').onclick = () => { S.esEjemplo = false; guarda(); go(1); };
$('btnProf').onclick = () => go(5);
$('btnEjemplo').onclick = () => { S.esEjemplo = true; S.Pej = progresoNuevo(); S.ej = {k: 0}; S.sesion = {k: 0, ok: 0, max: C.ejemplo.items.length, cur: null, resp: null}; S.img = {sel: 'S01', cur: null, resp: null}; S.caso = {id: null, fallos: [], nivel: 0, resp: null, ia: {}}; guarda(); go(1); toast(t('Ejemplo de demostración, sin usar la IA y sin tocar tu progreso')); };
document.addEventListener('click', e => { if (e.target.id === 'btnCont') { S.esEjemplo = false; go(1); } });

/* ── aviso previo al envío (una vez por sesión) ── */
let envioRes = null;
function pideEnvio(textoEnviado, masks) {
  if (ENVIO_OK) return Promise.resolve(true);
  $('envioInfo').innerHTML = `<p class="sub" style="margin-top:0">${esc(t('Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.', nf(textoEnviado.length), PROV[getProv()].n, masks))}</p><p class="help">${esc(t('Muestra del envío:'))}</p>`;
  $('envioTxt').textContent = textoEnviado.slice(0, 3000) + (textoEnviado.length > 3000 ? '\n…' : '');
  $('envioOk').checked = false; $('envioSi').disabled = true; $('mEnvio').classList.add('on'); $('envioOk').focus();
  return new Promise(r => { envioRes = r; });
}
function cierraEnvio(v) { $('mEnvio').classList.remove('on'); if (envioRes) { const r = envioRes; envioRes = null; if (v) ENVIO_OK = true; r(v); } }
_cierres.mEnvio = () => cierraEnvio(false);
$('envioOk').onchange = () => { $('envioSi').disabled = !$('envioOk').checked; };
$('envioSi').onclick = () => cierraEnvio(true); $('envioNo').onclick = () => cierraEnvio(false);

/* ── pantalla 1: repaso espaciado ── */
function eligeRepaso() {
  const s = S.sesion; if (s.cur || s.k >= s.max) return;
  if (S.esEjemplo) { const it = C.ejemplo.items[s.k]; s.cur = {id: it.id, orden: ordenSemilla(4, it.id), razon: {k: 'ejemplo'}}; return; }
  const sig = siguiente(P(), bancoRepaso(), ahora()); if (!sig) return;
  s.cur = {id: sig.item.id, orden: ordenSemilla(4, sig.item.id + ':' + P().n), razon: sig.razon};
}
function pintaRepaso() {
  const s = S.sesion, cont = $('repaso'); eligeRepaso();
  const banner = S.esEjemplo ? `<div class="aviso ra-rev" role="note">${esc(t('Ejemplo de demostración: no cambia tu progreso real.'))} <button class="btn btn-ghost btn-sm" id="btnSalirEj" type="button">${esc(t('Salir del ejemplo'))}</button></div>` : '';
  if (s.k >= s.max) {
    cont.innerHTML = banner + `<div class="card" id="repFin"><h3>${esc(t('Sesión terminada'))}</h3><p>${esc(t('Has acertado {0} de {1} a la primera. Es un dato para orientarte, no una calificación.', s.ok, s.max))}</p><div class="actions"><button class="btn btn-primary" id="btnNuevaSes" type="button">${esc(t('Nueva sesión'))}</button><button class="btn btn-ghost" id="btnVerProg" type="button">${esc(t('Ver mi progreso'))}</button></div></div>`; return;
  }
  if (!s.cur) { cont.innerHTML = banner + `<div class="card"><p class="empty">${esc(t('No hay preguntas en el banco.'))}</p></div>`; return; }
  const it = itemLoc(buscaItem(s.cur.id)), resp = s.resp;
  cont.innerHTML = banner + `<div class="card"><p class="help" id="repProg">${esc(t('Pregunta {0} de {1}', s.k + 1, s.max))} · ${esc(catNombre(it.cat))} · RA ${esc(it.ra)} · ${esc(t('tema {0}', it.tema))} ${aviso(it)}</p>
    <div class="ra-razon" role="note"><b>${esc(t('Por qué te toca esta pregunta'))}:</b> ${esc(razonTxt(s.cur.razon))}</div>
    <fieldset class="ra-fs"><legend id="repQ">${esc(it.q)}</legend>${htmlOpciones(it.op, s.cur.orden, resp, 'rep')}</fieldset>${NOTA_IDIOMA()}
    <div class="actions">${resp ? `<button class="btn btn-primary" id="btnSigRep" type="button">${esc(t('Siguiente pregunta'))}</button>` : `<button class="btn btn-primary" id="btnCompRep" type="button">${esc(t('Comprobar'))}</button>`}</div>
    <div id="repFb" role="status" aria-live="polite" tabindex="-1">${resp ? fbItem(it, resp) : ''}</div></div>`;
}
function fbItem(it, resp) {
  const ok = resp.eleccion === 0, e = P().items[it.id];
  return `<div class="${ok ? 'okbox' : 'aviso'}"><b>${ok ? '✓ ' + esc(t('Correcto.')) : '✗ ' + esc(t('No es esa.'))}</b> ${ok ? '' : esc(t('La respuesta correcta es: {0}', it.op[0]))}<br>${esc(it.why || '')}<br><small>${esc(proximoRepaso(e))}</small></div>`;
}
document.addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'btnCompRep') { const el = eleccionActual('rep'); if (el === null) return toast(t('Elige una opción primero')); const s = S.sesion, it = itemLoc(buscaItem(s.cur.id)); registra(P(), it, el, ahora()); s.resp = {eleccion: el}; if (el === 0) s.ok++; guardaYa(); pintaRepaso(); foco('btnSigRep'); }
  if (id === 'btnSigRep') { const s = S.sesion; s.k++; s.cur = null; s.resp = null; guardaYa(); pintaRepaso(); foco('repProg'); }
  if (id === 'btnNuevaSes') { S.sesion = {k: 0, ok: 0, max: S.esEjemplo ? C.ejemplo.items.length : 10, cur: null, resp: null}; guarda(); pintaRepaso(); }
  if (id === 'btnVerProg') go(4);
  if (id === 'btnSalirEj') { S.esEjemplo = false; S.sesion = {k: 0, ok: 0, max: 10, cur: null, resp: null}; S.img = {sel: 'S01', cur: null, resp: null}; S.caso = {id: null, fallos: [], nivel: 0, resp: null, ia: {}}; guarda(); go(0); }
});

/* ── pantalla 2: reconocer en esquemas sin etiquetas ── */
const CONTORNO = {S01: [150, 168, 110, 100], S02: [150, 170, 125, 100]};
const fy = y => 340 - y;   // anterior arriba, como en un corte visto desde los pies
function svgEsquema(im, activo, mostrarTodos) {
  const num = (i, x, y, act) => `<g><circle cx="${x}" cy="${y}" r="11" class="ra-pt ${act ? 'on' : ''}"/><text x="${x}" y="${y + 4}" text-anchor="middle" class="ra-num ${act ? 'on' : ''}">${i + 1}</text></g>`;
  if (im.src) {   // imagen del profesorado (paquete): puntos en % del ancho/alto
    return `<svg viewBox="0 0 300 220" class="ra-svg" role="img" aria-label="${esc(im.alt || im.titulo)}"><image href="${im.src}" x="0" y="0" width="300" height="220" preserveAspectRatio="xMidYMid meet"/>` +
      im.estructuras.map((e, i) => (mostrarTodos || i === activo) ? num(i, e.x * 3, e.y * 2.2, i === activo) : '').join('') + '</svg>';
  }
  const [cx, cy, rx, ry] = CONTORNO[im.id] || [150, 170, 120, 100];
  const formas = im.estructuras.map(e => `<ellipse cx="${e.forma[1]}" cy="${fy(e.forma[2])}" rx="${e.forma[3]}" ry="${e.forma[4]}" fill="${e.forma[5]}" stroke="#4A5A6A" stroke-width="1"/>`).join('');
  const pts = im.estructuras.map((e, i) => (mostrarTodos || i === activo) ? num(i, e.forma[1], fy(e.forma[2]), i === activo) : '').join('');
  return `<svg viewBox="-50 55 400 240" class="ra-svg" role="img" aria-label="${esc(t('Esquema seccional sin etiquetas: «{0}». Señalado el punto {1} de {2}.', t(im.titulo), activo + 1, im.estructuras.length))}"><ellipse cx="${cx}" cy="${fy(cy)}" rx="${rx}" ry="${ry}" fill="#F4E4D4" stroke="#4A5A6A" stroke-width="2"/>${formas}${pts}
    <text x="150" y="68" text-anchor="middle" class="ra-ori">${esc(t('Anterior'))}</text><text x="150" y="292" text-anchor="middle" class="ra-ori">${esc(t('Posterior'))}</text><text x="-46" y="180" class="ra-ori">${esc(t('Derecha'))}</text><text x="346" y="180" text-anchor="end" class="ra-ori">${esc(t('Izquierda'))}</text></svg>`;
}
function pintaImagenes() {
  const g = S.img, ims = todasImagenes(), cont = $('imagenes'); if (!ims.find(x => x.id === g.sel)) { g.sel = ims[0].id; g.cur = null; g.resp = null; }
  const im = ims.find(x => x.id === g.sel), pts = puntosDe(im);
  if (!g.cur) { const sig = siguiente(P(), pts, ahora()); g.cur = {id: sig.item.id, orden: ordenSemilla(4, sig.item.id + ':' + P().n), razon: sig.razon}; g.resp = null; }
  const pt = pts.find(x => x.id === g.cur.id), idx = pt.num - 1, dominados = pts.filter(p => (P().items[p.id] || {}).caja >= 3).length;
  const tabs = ims.map(x => `<button type="button" class="ra-tab" data-img="${esc(x.id)}" aria-pressed="${x.id === g.sel}">${esc(t(x.region.charAt(0).toUpperCase() + x.region.slice(1)))}</button>`).join('');
  cont.innerHTML = `<div class="card"><div class="ra-tabs" role="group" aria-label="${esc(t('Región'))}">${tabs}</div>
    <h3 class="ra-h3">${esc(t(im.titulo))} ${aviso(im)}</h3>
    <p class="help">${esc(t('Recorrido de la región: {0} punto(s); {1} ya bien asentado(s).', pts.length, dominados))} · ${esc(t('Esquema ilustrativo, no a escala.'))}</p>
    <div class="ra-razon" role="note"><b>${esc(t('Por qué te toca este punto'))}:</b> ${esc(razonTxt(g.cur.razon))}</div>
    <div class="ra-imgwrap">${svgEsquema(im, idx, !!g.resp)}</div>
    <fieldset class="ra-fs"><legend id="imgQ">${esc(t('¿Qué estructura señala el punto {0}?', pt.num))}</legend>${htmlOpciones(pt.op, g.cur.orden, g.resp, 'img')}</fieldset>
    <div class="actions">${g.resp ? `<button class="btn btn-primary" id="btnSigImg" type="button">${esc(t('Siguiente punto'))}</button>` : `<button class="btn btn-primary" id="btnCompImg" type="button">${esc(t('Comprobar'))}</button>`}</div>
    <div id="imgFb" role="status" aria-live="polite" tabindex="-1">${g.resp ? fbItem({...pt, why: t('Era el punto {0}: {1}.', pt.num, pt.op[0])}, g.resp) : ''}</div></div>`;
}
document.addEventListener('click', e => {
  const id = e.target.id, b = e.target.closest && e.target.closest('[data-img]');
  if (b) { S.img = {sel: b.dataset.img, cur: null, resp: null}; guarda(); pintaImagenes(); return; }
  if (id === 'btnCompImg') { const el = eleccionActual('img'); if (el === null) return toast(t('Elige una opción primero')); const pt = todosPuntos().find(x => x.id === S.img.cur.id); registra(P(), pt, el, ahora()); S.img.resp = {eleccion: el}; guardaYa(); pintaImagenes(); foco('btnSigImg'); }
  if (id === 'btnSigImg') { S.img.cur = null; S.img.resp = null; guardaYa(); pintaImagenes(); foco('imgQ'); }
});

/* ── pantalla 3: casos con pistas ── */
const casosLista = () => (S.esEjemplo ? [C.ejemplo.caso] : C.casos);
function casoLoc(c) { return typeof c.titulo === 'object' ? {...c, titulo: L(c.titulo), enun: L(c.enun), preg: L(c.preg), opciones: L(c.opciones), pistas: L(c.pistas), expl: L(c.expl)} : c; }
const ordenCaso = c => ordenSemilla(c.opciones.length, c.id + ':orden');
function pintaCasos() {
  const g = S.caso, cont = $('casos'), lista = casosLista().map(casoLoc);
  if (!g.id || !lista.find(c => c.id === g.id)) {
    const hechos = x => (P().casos[x] || {}).resuelto;
    cont.innerHTML = `<div class="card"><h3 class="ra-h3">${esc(t('Elige un caso'))}</h3><ul class="ra-lista">${lista.map(c => `<li><button type="button" class="btn btn-ghost" data-caso="${esc(c.id)}">${esc(c.titulo)}</button> <span class="fa-chip ${hechos(c.id) ? 'ok' : ''}">${hechos(c.id) ? esc(t('resuelto')) : esc(t('sin resolver'))}</span> <small>${esc(t('tema {0}', c.tema))}</small></li>`).join('')}</ul>${NOTA_IDIOMA()}</div>`; return;
  }
  const c = lista.find(x => x.id === g.id), ord = ordenCaso(c), resuelto = g.resp && g.resp.eleccion === 0, ia = g.ia || {};
  const pistas = c.pistas.slice(0, g.nivel).map((p, i) => `<li><b>${esc(t('Pista {0}', i + 1))}:</b> ${esc(p)}${ia[i] ? `<br><span class="fa-chip aviso">${esc(t('Pista de la IA, pendiente de revisión'))}</span> ${esc(ia[i].texto)}${ia[i].quitadas ? ` <small>(${esc(t('Se quitó {0} frase(s) que nombraban la solución.', ia[i].quitadas))})</small>` : ''}` : ''}</li>`).join('');
  const ops = c.opciones; const deshabilitadas = g.fallos;
  cont.innerHTML = `<div class="card"><p class="help"><button type="button" class="btn btn-ghost btn-sm" id="btnListaCasos">${esc(t('Todos los casos'))}</button> ${esc(t('tema {0}', c.tema))} · RA ${esc(c.ra)} ${aviso(c)}</p>
    <h3 class="ra-h3">${esc(c.titulo)}</h3><p>${esc(c.enun)}</p>${NOTA_IDIOMA()}
    <fieldset class="ra-fs"><legend id="casoQ">${esc(c.preg)}</legend><div class="ra-ops" role="radiogroup">${ord.map((o, pos) => {
      const sel = g.resp && g.resp.eleccion === o, cls = g.resp ? (o === 0 ? 'ok' : sel ? 'mal' : '') : (deshabilitadas.includes(o) ? 'mal' : '');
      return `<label class="ra-op ${cls}"><input type="radio" name="caso" value="${o}" ${g.resp || deshabilitadas.includes(o) ? 'disabled' : ''} ${sel ? 'checked' : ''}><span><b>${ABC[pos]}.</b> ${g.resp ? (o === 0 ? '✓ ' : sel ? '✗ ' : '') : deshabilitadas.includes(o) ? '✗ ' : ''}${esc(ops[o])}</span></label>`; }).join('')}</div></fieldset>
    ${pistas ? `<ul class="ra-lista" aria-label="${esc(t('Pistas'))}">${pistas}</ul>` : ''}
    <div class="actions">${g.resp ? '' : `<button class="btn btn-primary" id="btnCompCaso" type="button">${esc(t('Comprobar'))}</button><button class="btn btn-ghost" id="btnPista" type="button" ${g.nivel >= c.pistas.length ? 'disabled' : ''}>${esc(t('Pedir una pista'))}</button><button class="btn btn-ghost" id="btnPistaIA" type="button" ${g.nivel < 1 || g.nivel > c.pistas.length || ia[g.nivel - 1] ? 'disabled' : ''}>${esc(t('Reformular la última pista con IA'))}</button>`}
      ${!g.resp && g.fallos.length >= 2 ? `<button class="btn btn-ghost" id="btnVerSol" type="button">${esc(t('Ver la solución'))}</button>` : ''}</div>
    <div id="casoFb" role="status" aria-live="polite" tabindex="-1">${g.resp ? fbCaso(c, g) : (g.fallos.length ? `<div class="aviso">${esc(t('Esa no es. Pide una pista o prueba otra opción.'))}</div>` : '')}</div></div>`;
}
function fbCaso(c, g) {
  const ok = g.resp.eleccion === 0, ex = g.ia && g.ia.expl;
  let h = `<div class="${ok ? 'okbox' : 'aviso'}"><b>${ok ? '✓ ' + esc(t('Correcto.')) : esc(t('Solución'))}</b> ${esc(t('La respuesta es: {0}', c.opciones[0]))}<br>${esc(c.expl)}</div>`;
  h += `<div class="actions"><button class="btn btn-ghost" id="${S.esEjemplo ? 'btnExplEj' : 'btnExplIA'}" type="button">${esc(S.esEjemplo ? t('Ver una explicación de IA de ejemplo (simulada)') : t('Explicar las relaciones con IA'))}</button><button class="btn btn-ghost" id="btnReintCaso" type="button">${esc(t('Repetir el caso'))}</button></div>`;
  if (ex) h += htmlExplicacion(ex);
  return h;
}
function htmlExplicacion(x) {
  if (x.error) return `<div class="aviso">${esc(x.error)}</div>`;
  const m = [];
  if (x.incoherente) m.push(t('La IA citó una respuesta distinta a la correcta: se descarta su explicación.'));
  if (x.nota) m.push(t('La explicación contenía una calificación: se ha eliminado (la IA no califica).'));
  if (x.recontado) m.push(t('Recontado por el código: {0} relación(es) con cita verificada en la guía (la IA declaró {1}).', x.verificadas, x.declarado));
  if (!x.suficiente && !x.incoherente) m.push(t('Menos de {0} relaciones verificadas: toma esta explicación solo como orientación.', x.minimo));
  if ((x.nuevos || []).length) m.push(t('Cifras que no están en el caso ni en la guía: {0}.', x.nuevos.join(', ')));
  return `<div class="card ra-ia"><h3 class="ra-h3">${esc(t('Explicación de la IA'))} <span class="fa-chip aviso">${esc(t('pendiente de revisión por el responsable'))}</span></h3>
    ${x.incoherente ? '' : `<p>${esc(x.explicacion)}</p>`}
    <ul class="ra-lista">${x.relaciones.map(r => `<li>${r.ok ? '✓' : '⚠'} ${esc(r.texto)}<br><small>${r.ok ? '«' + esc(r.cita) + '»' : esc(t('Sin cita de la guía que se pueda verificar.'))}</small></li>`).join('')}</ul>
    ${m.map(z => `<div class="aviso">${esc(z)}</div>`).join('')}
    <p class="help">${esc(t('La cita comprueba que cada aspecto procede de los objetivos de la guía; no garantiza que la afirmación clínica sea correcta.'))}</p></div>`;
}
function registraCaso(c, ok, sinPistas) {
  const cs = P().casos[c.id] || (P().casos[c.id] = {intentos: 0, fallos: 0, pistas: 0, resuelto: false}); cs.intentos++;
  if (!ok) cs.fallos++; cs.pistas = Math.max(cs.pistas, S.caso.nivel);
  if (ok && cs.intentos === 1) registra(P(), {id: c.id, ra: c.ra, cat: c.cat, bloom: 'analizar'}, 0, ahora());
  if (!ok && cs.fallos === 1 && cs.intentos === 1) registra(P(), {id: c.id, ra: c.ra, cat: c.cat, bloom: 'analizar'}, 1, ahora());
  if (ok) cs.resuelto = true;
}
const casoActual = () => casoLoc(casosLista().find(x => x.id === S.caso.id));
document.addEventListener('click', async e => {
  const id = e.target.id, b = e.target.closest && e.target.closest('[data-caso]'), g = S.caso;
  if (b) { S.caso = {id: b.dataset.caso, fallos: [], nivel: 0, resp: null, ia: {}}; guarda(); pintaCasos(); foco('casoQ'); return; }
  if (id === 'btnListaCasos') { S.caso = {id: null, fallos: [], nivel: 0, resp: null, ia: {}}; guarda(); pintaCasos(); }
  if (id === 'btnPista') { const c = casoActual(); g.nivel = Math.min(c.pistas.length, g.nivel + 1); guarda(); pintaCasos(); }
  if (id === 'btnCompCaso') { const el = eleccionActual('caso'); if (el === null) return toast(t('Elige una opción primero')); const c = casoActual(); if (el === 0) { g.resp = {eleccion: 0}; registraCaso(c, true); } else { g.fallos.push(el); registraCaso(c, false); } guardaYa(); pintaCasos(); foco('casoFb'); }
  if (id === 'btnVerSol') { g.resp = {eleccion: -1}; guarda(); pintaCasos(); foco('casoFb'); }
  if (id === 'btnReintCaso') { S.caso = {id: g.id, fallos: [], nivel: 0, resp: null, ia: {}}; guarda(); pintaCasos(); foco('casoQ'); }
  if (id === 'btnExplEj') { const c = casoActual(), raw = {...C.ejemplo.explicacion, explicacion: L(C.ejemplo.explicacion.explicacion), relaciones: C.ejemplo.explicacion.relaciones.map(r => ({texto: L(r.texto), cita: r.cita})), respuesta_correcta: C.ejemplo.caso.opciones.es[0]}; g.ia = {...g.ia, expl: verificaExplicacion(raw, {...c, opciones: C.ejemplo.caso.opciones.es}, temaDe(c.tema).texto, esFiel, numerosNuevos)}; guarda(); pintaCasos(); }
  if (id === 'btnPistaIA') await pistaIA();
  if (id === 'btnExplIA') await explicaIA();
});
const SISTEMA_TUTOR = 'Eres un tutor riguroso de Anatomía Humana para estudiantes de Medicina. Respondes SOLO con JSON válido. No calificas ni pones notas.';
const PROMPT_PISTA = (c, nivel) => `Das UNA pista de nivel ${nivel} (1 = muy general, 3 = más concreta) para que el estudiante razone este caso por sí mismo.
REGLAS: no nombres la estructura, el músculo, el nervio, el ligamento ni el vaso que resuelve el caso; no digas «la opción X»; no des el diagnóstico; no pongas notas, porcentajes ni puntuaciones. Una o dos frases.
Devuelve SOLO este JSON: {"pista":"..."}
CASO: ${c.enun}
PREGUNTA: ${c.preg}
${INSTR_IDIOMA()}`;
const PROMPT_EXPLICA = c => `El estudiante ya ha respondido este caso. Explica las relaciones anatomofuncionales que lo resuelven, con al menos 3 relaciones. Cada relación lleva una CITA LITERAL (de 6 a 25 palabras, copiada sin cambios) del texto de la guía que sigue.
Devuelve SOLO este JSON: {"respuesta_correcta":"copia literal de la respuesta correcta indicada","explicacion":"dos o tres frases","relaciones":[{"texto":"relación","cita":"fragmento literal de la guía"}],"n_relaciones":número de relaciones que has dado}
No pongas notas ni porcentajes. No inventes cifras.
CASO: ${c.enun}
PREGUNTA: ${c.preg}
RESPUESTA CORRECTA: ${c.opciones[0]}
TEXTO DE LA GUÍA (tema ${c.tema}): ${temaDe(c.tema).texto.slice(0, 2500)}
${INSTR_IDIOMA()}`;
async function envioIA(prompt) {
  if (!pideClave()) return null;
  const {t: tx, n} = scrub(prompt);
  if (!(await pideEnvio(tx, n))) return null;
  return {tx};
}
async function pistaIA() {
  const g = S.caso, c = casoActual(), nivel = g.nivel; if (nivel < 1) return;
  const env = await envioIA(PROMPT_PISTA(c, nivel)); if (!env) return;
  const el = $('casoFb'); el.innerHTML = '<span class="spin"></span> ' + esc(t('Pensando una pista…'));
  try {
    const raw = await llmJSON([{role: 'system', content: SISTEMA_TUTOR}, {role: 'user', content: env.tx}], {max: 600});
    let txt = String(raw.pista || ''); const f = filtraPista(txt, c); let quitadas = f.quitadas.length; txt = f.texto;
    if (tieneNota(txt)) { txt = ''; quitadas++; }
    g.ia = {...g.ia, [nivel - 1]: {texto: txt || t('La pista de la IA se descartó por nombrar la solución; usa la pista de la app.'), quitadas}};
    await guardaYa(); pintaCasos();
  } catch (e) { el.innerHTML = `<div class="aviso">${esc(e.message)}</div>`; toast(e.message, 8000); }
}
async function explicaIA() {
  const g = S.caso, c = casoActual();
  const env = await envioIA(PROMPT_EXPLICA(c)); if (!env) return;
  const el = $('casoFb'); el.insertAdjacentHTML('beforeend', '<p id="espIA"><span class="spin"></span> ' + esc(t('Explicando…')) + '</p>');
  try {
    const raw = await llmJSON([{role: 'system', content: SISTEMA_TUTOR}, {role: 'user', content: env.tx}], {max: 1800});
    g.ia = {...g.ia, expl: verificaExplicacion(raw, c, temaDe(c.tema).texto, esFiel, numerosNuevos)};
    await guardaYa(); pintaCasos();
  } catch (e) { g.ia = {...g.ia, expl: {error: e.message}}; pintaCasos(); toast(e.message, 8000); }
}

/* ── pantalla 4: progreso ── */
const barra = (v, txt) => `<div class="ra-bar" role="img" aria-label="${esc(txt)}"><span style="width:${Math.round((v ?? 0) * 100)}%"></span></div>`;
function pintaProgreso() {
  const p = S.P, a = ahora(), its = Object.entries(p.items), venc = its.filter(([, e]) => e.caja > 0 && e.due <= a).length, sem = its.filter(([, e]) => e.caja > 0 && e.due > a && e.due <= a + 7 * 86400000).length;
  const tot = its.reduce((s, [, e]) => s + e.n, 0), oks = its.reduce((s, [, e]) => s + e.ok, 0);
  const fila = (k, nombre) => { const d = dominio(p, k, a); return `<tr><th scope="row">${esc(nombre)}</th><td>${d == null ? esc(t('sin datos')) : pct(d)}</td><td>${barra(d, nombre + ': ' + (d == null ? t('sin datos') : pct(d)))}</td></tr>`; };
  $('progreso').innerHTML = `<div class="card"><h3 class="ra-h3">${esc(t('Resumen'))}</h3>
    <p>${esc(t('Elementos practicados: {0}. Respuestas: {1}, de ellas correctas: {2}.', its.length, tot, oks))}</p>
    <p>${esc(t('Repasos vencidos: {0}. Repasos en los próximos 7 días: {1}.', venc, sem))}</p>
    <p>${esc(t('Casos resueltos: {0} de {1}.', Object.values(p.casos).filter(c => c.resuelto).length, C.casos.length))}</p>
    <p class="help">${esc(t('Dominio estimado: orientación por RA y bloque, con olvido de 30 días de semivida. No es una nota.'))}</p></div>
    <div class="card"><h3 class="ra-h3">${esc(t('Dominio por resultado de aprendizaje'))}</h3><div class="table-wrap"><table><thead><tr><th scope="col">RA</th><th scope="col">${esc(t('Dominio'))}</th><th scope="col"></th></tr></thead><tbody>${C.ra.map(r => fila('ra:' + r.id, 'RA ' + r.id + ' · ' + r.texto.slice(0, 70) + (r.texto.length > 70 ? '…' : ''))).join('')}</tbody></table></div></div>
    <div class="card"><h3 class="ra-h3">${esc(t('Dominio por bloque'))}</h3><div class="table-wrap"><table><thead><tr><th scope="col">${esc(t('Bloque'))}</th><th scope="col">${esc(t('Dominio'))}</th><th scope="col"></th></tr></thead><tbody>${C.categorias.map(c => fila('cat:' + c.id, t(c.nombre))).join('')}</tbody></table></div></div>
    <div class="card"><h3 class="ra-h3">${esc(t('Llévate tu progreso'))}</h3><p class="help">${esc(t('Tu progreso solo está en este navegador. Puedes guardarlo en un fichero y recuperarlo; no se envía a nadie.'))}</p>
    <div class="actions"><button class="btn btn-word" id="btnWord" type="button"><svg class="i"><use href="#i-doc"/></svg>Word</button><button class="btn btn-ghost" id="btnCsv" type="button">CSV</button><button class="btn btn-ghost" id="btnJson" type="button">${esc(t('Guardar copia (JSON)'))}</button>
    <span class="ra-fl"><label for="fileProg">${esc(t('Recuperar copia'))}</label> <input type="file" id="fileProg" accept="application/json,.json"></span><button class="btn btn-ghost" id="btnBorra" type="button">${esc(t('Borrar mi progreso'))}</button></div></div>`;
}
const progresoMd = () => { const a = ahora(); return `## ${t('Resumen')}\n- ${t('Elementos practicados: {0}', Object.keys(S.P.items).length)}\n\n## ${t('Dominio por resultado de aprendizaje')}\n${C.ra.map(r => { const d = dominio(S.P, 'ra:' + r.id, a); return `- RA ${r.id}: ${d == null ? t('sin datos') : pct(d)}`; }).join('\n')}\n\n## ${t('Dominio por bloque')}\n${C.categorias.map(c => { const d = dominio(S.P, 'cat:' + c.id, a); return `- ${t(c.nombre)}: ${d == null ? t('sin datos') : pct(d)}`; }).join('\n')}`; };
function progresoCsv() { return csvDe(['id', 'tema', 'ra', t('bloque'), t('respuestas'), t('aciertos'), 'caja', t('próximo_repaso')], Object.entries(S.P.items).map(([id, e]) => { const it = buscaItem(id) || {}; return [id, it.tema ?? '', e.ra, e.cat, e.n, e.ok, e.caja, e.due ? new Date(e.due).toISOString() : '']; })); }
function validaProgreso(o) {
  if (!o || o.formato !== 'rutaanatomia-progreso/1' || !o.P || typeof o.P.items !== 'object') return null;
  const P2 = progresoNuevo(); const num = x => (Number.isFinite(x) ? x : 0);
  for (const [id, e] of Object.entries(o.P.items)) { if (!/^[A-Za-z0-9:_-]{1,60}$/.test(id) || !e) continue; P2.items[id] = {caja: Math.min(5, Math.max(0, num(e.caja) | 0)), due: num(e.due), n: num(e.n), ok: num(e.ok), ult: num(e.ult), el: [0, 1, 2, 3].map(i => num((e.el || [])[i])), ra: String(e.ra || '').slice(0, 3), cat: String(e.cat || '').slice(0, 10)}; }
  for (const [k, d] of Object.entries(o.P.dom || {})) if (/^(ra|cat):[a-z0-9]{1,10}$/.test(k) && d) P2.dom[k] = {v: num(d.v) || 1000, n: num(d.n), ult: num(d.ult)};
  for (const [k, c] of Object.entries(o.P.casos || {})) if (/^C\d{2}$/.test(k) && c) P2.casos[k] = {intentos: num(c.intentos), fallos: num(c.fallos), pistas: num(c.pistas), resuelto: !!c.resuelto};
  P2.n = num(o.P.n); P2.hist = (o.P.hist || []).filter(x => typeof x === 'string').slice(-200); return P2;
}
document.addEventListener('click', e => {
  const id = e.target.id;
  if (id === 'btnWord') wordDeMarkdown(progresoMd(), {titulo: APP_NAME, subtitulo: new Date().toLocaleDateString(locale()), pie: t('Generado con {0}. Es una orientación para estudiar, no una calificación.', APP_NAME)}).then(b => dl('progreso.docx', b)).catch(x => toast(x.message, 7000));
  if (id === 'btnCsv') dl('progreso.csv', progresoCsv(), 'text/csv;charset=utf-8');
  if (id === 'btnJson') dl('progreso.json', JSON.stringify({formato: 'rutaanatomia-progreso/1', P: S.P}, null, 1), 'application/json');
  if (id === 'btnBorra' && confirm(t('¿Borrar todo tu progreso de este navegador?'))) { S.P = progresoNuevo(); S.sesion = {k: 0, ok: 0, max: 10, cur: null, resp: null}; S.img = {sel: 'S01', cur: null, resp: null}; guardaYa(); pintaProgreso(); toast(t('Progreso borrado')); }
});
document.addEventListener('change', async e => {
  if (e.target.id === 'fileProg' && e.target.files[0]) { try { const o = validaProgreso(JSON.parse(await e.target.files[0].text())); if (!o) throw 0; S.P = o; S.sesion = {k: 0, ok: 0, max: 10, cur: null, resp: null}; await guardaYa(); pintaProgreso(); toast(t('Progreso recuperado')); } catch { toast(t('El fichero no es una copia válida de RutaAnatomIA.'), 6000); } e.target.value = ''; }
  if (e.target.id === 'filePaq' && e.target.files[0]) { try { const r = validaPaquete(JSON.parse(await e.target.files[0].text()), C); S.paq = r.ok ? {ok: true, n: r.ok.items.length, i: r.ok.imagenes.length} : {ok: false, errores: r.errores.slice(0, 8)}; if (r.ok) { S.extra.items = [...S.extra.items.filter(x => !r.ok.items.find(y => y.id === x.id)), ...r.ok.items]; S.extra.imagenes = [...S.extra.imagenes.filter(x => !r.ok.imagenes.find(y => y.id === x.id)), ...r.ok.imagenes]; await guardaYa(); } } catch { S.paq = {ok: false, errores: [t('JSON no válido')]}; } pintaProf(); e.target.value = ''; }
  if (e.target.dataset && e.target.dataset.rev) { if (e.target.checked) S.rev[e.target.dataset.rev] = true; else delete S.rev[e.target.dataset.rev]; guarda(); }
});

/* ── hub: panel del profesorado ── */
function pintaProf() {
  const cob = cobertura(C, todosItems()), todos = [...todosItems(), ...C.casos, ...todasImagenes()];
  const pend = todos.filter(x => !revisado(x)).length;
  const an = analiticaItems(S.P, [...todosItems(), ...todosPuntos()]).filter(x => x.n > 0).sort((a, b) => b.dificultad - a.dificultad).slice(0, 25);
  $('profesorado').innerHTML = `<div class="aviso" role="note">${esc(t('Este panel no tiene contraseña ni recoge datos del alumnado: trabaja con el banco y con los datos de este navegador.'))}</div>
  <div class="card"><h3 class="ra-h3">${esc(t('Alineación con la guía'))}</h3>
    <p>${esc(t('Evaluación según la guía: teoría = examen final 80 % + evaluación continua 20 %; práctica = examen final en la sala de disección 80 % + evaluación continua 20 %. Esta app es práctica formativa y no puntúa en ninguna de las dos.'))}</p>
    <p class="help">${esc(t('Pendiente de decidir por el responsable: si habrá pruebas online puntuables en la app y con qué porcentaje.'))}</p></div>
  <div class="card"><h3 class="ra-h3">${esc(t('Cobertura del banco'))}</h3><div class="table-wrap"><table><thead><tr><th scope="col">RA</th>${BLOOM_ORD.map(b => `<th scope="col">${esc(t(b))}</th>`).join('')}</tr></thead><tbody>${C.ra.map(r => `<tr><th scope="row">RA ${esc(r.id)}</th>${BLOOM_ORD.map(b => `<td>${cob.raBloom[r.id][b]}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p>${esc(t('Temas sin ningún ítem: {0}.', cob.sinItems.length ? cob.sinItems.join(', ') : t('ninguno')))}</p>
    <p class="help">${esc(t('El RA 02 incluye «bases moleculares de la morfogénesis»: ningún tema de la guía las trata y el banco no las cubre.'))}</p></div>
  <div class="card"><h3 class="ra-h3">${esc(t('Revisión del contenido'))}</h3><p>${esc(t('Pendientes de revisión: {0} de {1} (ítems, casos y esquemas).', pend, todos.length))}</p>
    <p class="help">${esc(t('Marcar como revisado solo afecta a este navegador. Para que la marca llegue a todo el alumnado hay que incorporarla al banco y publicar una versión nueva.'))}</p>
    <details><summary>${esc(t('Marcar elementos como revisados'))}</summary><div class="ra-rev-lista">${todos.map(x => `<label class="fa-chk"><input type="checkbox" data-rev="${esc(x.id)}" ${S.rev[x.id] ? 'checked' : ''}> <span>${esc(x.id)} · ${esc(String(L(x.q) || L(x.titulo) || '').slice(0, 90))}</span></label>`).join('')}</div></details>
    <div class="actions"><button class="btn btn-ghost" id="btnRevJson" type="button">${esc(t('Descargar lista de revisados (JSON)'))}</button></div></div>
  <div class="card"><h3 class="ra-h3">${esc(t('Exportar el banco'))}</h3><div class="actions"><button class="btn btn-ghost" id="btnMoodle" type="button">Moodle XML</button><button class="btn btn-ghost" id="btnGift" type="button">GIFT</button><button class="btn btn-ghost" id="btnBancoCsv" type="button">CSV</button></div></div>
  <div class="card"><h3 class="ra-h3">${esc(t('Material propio (fotos, esquemas)'))}</h3><p class="help">${esc(t('Carga un paquete JSON «rutaanatomia-paquete/1» con imágenes (data:image PNG/JPEG/WebP, hasta 1,5 MB) y puntos marcados, o preguntas nuevas. Se valida antes de aceptarlo y queda pendiente de revisión. Lo que cargues se guarda solo en este navegador.'))}</p>
    <span class="ra-fl"><label for="filePaq">${esc(t('Cargar paquete'))}</label> <input type="file" id="filePaq" accept="application/json,.json"></span>
    ${S.paq ? (S.paq.ok ? `<div class="okbox">${esc(t('Paquete aceptado: {0} pregunta(s) y {1} imagen(es).', S.paq.n, S.paq.i))}</div>` : `<div class="aviso">${esc(t('Paquete rechazado:'))} ${S.paq.errores.map(esc).join(' · ')}</div>`) : ''}
    <p>${esc(t('Material cargado: {0} pregunta(s), {1} imagen(es).', S.extra.items.length, S.extra.imagenes.length))} <button class="btn btn-ghost btn-sm" id="btnQuitaExtra" type="button">${esc(t('Quitar el material cargado'))}</button></p></div>
  <div class="card"><h3 class="ra-h3">${esc(t('Analítica de ítems de este navegador'))}</h3><p class="help">${esc(t('Solo con las respuestas dadas en este navegador (por ejemplo, al probar el banco). No se recogen datos del alumnado.'))}</p>
    ${an.length ? `<div class="table-wrap"><table><thead><tr><th scope="col">ID</th><th scope="col">${esc(t('Respuestas'))}</th><th scope="col">${esc(t('Dificultad'))}</th><th scope="col">${esc(t('Distractores nunca elegidos'))}</th></tr></thead><tbody>${an.map(x => `<tr><td>${esc(x.id)}</td><td>${x.n}</td><td>${pct(x.dificultad)}</td><td>${x.distractoresNuncaElegidos.length ? x.distractoresNuncaElegidos.join(', ') : '—'}</td></tr>`).join('')}</tbody></table></div>` : `<p class="empty">${esc(t('Aún no hay respuestas en este navegador.'))}</p>`}</div>`;
}
const dlTxt = (n, s, tipo) => dl(n, s, tipo);
document.addEventListener('click', e => {
  const id = e.target.id; if (!['btnMoodle', 'btnGift', 'btnBancoCsv', 'btnRevJson', 'btnQuitaExtra'].includes(id)) return;
  const items = todosItems();
  if (id === 'btnMoodle') dlTxt('rutaanatomia-moodle.xml', moodleXml(items, revisado), 'application/xml');
  if (id === 'btnGift') dlTxt('rutaanatomia.gift', giftDe(items), 'text/plain;charset=utf-8');
  if (id === 'btnBancoCsv') dlTxt('rutaanatomia-banco.csv', csvDe(['id', 'tema', 'ra', 'bloom', t('bloque'), t('enunciado'), t('correcta'), t('distractor 1'), t('distractor 2'), t('distractor 3'), t('revisado')], items.map(i => [i.id, i.tema, i.ra, i.bloom, i.cat, i.q, ...i.op, revisado(i) ? t('sí') : t('no')])), 'text/csv;charset=utf-8');
  if (id === 'btnRevJson') dlTxt('revisados.json', JSON.stringify({formato: 'rutaanatomia-revision/1', revisados: Object.keys(S.rev)}, null, 1), 'application/json');
  if (id === 'btnQuitaExtra') { S.extra = {imagenes: [], items: []}; S.paq = null; S.img = {sel: 'S01', cur: null, resp: null}; guardaYa(); pintaProf(); }
});

/* ── arranque ── */
window.addEventListener('langchange', () => { if (S.esEjemplo && step === 1) pintaRepaso(); });
(async () => { const p = await cargaEstado(); if (p) { const eraEj = p.esEjemplo; S = {...S, ...p, P: p.P || S.P, Pej: progresoNuevo()}; S.esEjemplo = false; if (eraEj || !(S.sesion && S.sesion.max)) { S.sesion = {k: 0, ok: 0, max: 10, cur: null, resp: null}; S.img = {sel: 'S01', cur: null, resp: null}; S.caso = {id: null, fallos: [], nivel: 0, resp: null, ia: {}}; } S.extra = p.extra || {imagenes: [], items: []}; S.rev = p.rev || {}; S.paq = null; } iniciaUI(); go(0); })();
