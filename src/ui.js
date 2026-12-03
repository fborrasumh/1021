/* ══ Interfaz de DiseccIA. Todo el texto en español va por t('…') o data-i18n; los datos se guardan sin traducir y se traducen al pintar. ══ */
const STEPS = ['Inicio', 'Repaso', 'Imágenes', 'Casos', 'Progreso'];
const HUBS = ['Profesorado'];
const NAV = [['Empezar', 'Prueba una pregunta: no necesita clave.'], ['Siguiente: imágenes', 'Un ítem cada vez; la ruta se recalcula tras cada respuesta.'], ['Siguiente: casos', 'Reconoce estructuras sin etiquetas.'], ['Siguiente: progreso', 'Pide las pistas de una en una.'], ['Volver al inicio', 'Solo cuenta el contenido ya revisado.']];
const RENDER = {0: pintaInicio, 1: pintaRepaso, 2: pintaImagen, 3: pintaCasos, 4: pintaProgreso, 5: pintaRevision};
const GLOS = [
  ['¿Qué es esto?', 'Práctica formativa de Anatomía Humana I (1021): repaso espaciado, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. No hay nota.'],
  ['Repaso espaciado', 'Si aciertas, el ítem vuelve más tarde (1, 3, 7, 16 y 35 días); si fallas, vuelve enseguida. La app te dice por qué te toca cada uno.'],
  ['Contenido pendiente de revisión', 'Todo el contenido lo revisa el responsable de la asignatura. Lo pendiente se puede practicar, pero no cuenta en tu progreso hasta que esté revisado.'],
  ['Los esquemas', 'Son dibujos simplificados hechos para esta app; no sustituyen a las piezas de la sala de disección ni a imágenes reales (TC, RM, radiografía).'],
  ['La IA', 'Es opcional, usa tu propia clave y solo explica: nunca corrige ni pone nota. La corrección y el progreso los calcula el código en tu navegador.'],
  ['Privacidad', 'Tu progreso se guarda solo en este navegador. A la IA solo sale lo que tú pides, sin tu nombre y tras un aviso previo.']
];
let S = {cajas: {}, eventos: []};
let ENVIO_OK = false;   // el aviso previo se pide una vez por sesión: solo en memoria
const ahora = () => Date.now();
const raDe = id => (RA_LISTA.find(r => r.id === id) || {}).texto || '';
const temaDe = n => { const x = TEMAS.find(t => t[0] === n); return x ? x[1] : ''; };
function registra(id, tipo, ra, ok, extra = {}) {
  S.eventos.push({t: ahora(), id, tipo, ra, ok, ...extra}); if (S.eventos.length > 4000) S.eventos.splice(0, S.eventos.length - 4000);
  if (tipo === 'item') S.cajas[id] = actualizaCaja(S.cajas[id], ok, ahora());
  guarda();
}
const chipPend = id => etiquetaPend(id);
const noContada = id => pendRev(id) ? `<p class="help">${esc(t('Esta respuesta no se contabiliza en tu progreso hasta que el responsable revise este contenido.'))}</p>` : '';
const opcionesHtml = (ops, resp, prefijo) => `<div class="fa-opts" role="group" aria-label="${esc(t('Opciones de respuesta'))}">${ops.map((o, i) => `<button type="button" class="fa-opt${resp !== null ? (o.ok ? ' ok' : i === resp ? ' mal' : '') : ''}" data-op="${i}" ${resp !== null ? 'aria-disabled="true"' : ''}><span class="fa-letra" aria-hidden="true">${'ABCD'[i]}</span><span>${esc(o.t)}</span>${resp !== null && o.ok ? `<b class="fa-tag">✓ ${esc(t('Correcta'))}</b>` : resp === i ? `<b class="fa-tag">✗ ${esc(t('Tu respuesta'))}</b>` : ''}</button>`).join('')}</div>`;

/* ── 0 · Inicio ── */
function pintaInicio() {
  $('avisoRev').hidden = !EN_REVISION;
  const n = S.eventos.length;
  $('inicioProj').innerHTML = n ? `${esc(t('Llevas {0} respuestas guardadas en este navegador.', n))} <button class="btn btn-ghost btn-sm" id="btnCont" type="button">${esc(t('Seguir con el repaso'))}</button>` : '';
}
$('btnStart').onclick = () => go(1);
$('btnEjemplo').onclick = () => { REP.ra = ''; sigRepaso(); go(1); toast(t('Esta pregunta funciona sin IA y sin clave')); };
$('btnProf').onclick = () => go(5);
document.addEventListener('click', e => { if (e.target.id === 'btnCont') go(1); });

/* ── 1 · Repaso espaciado ── */
const REP = {cur: null, ops: null, resp: null, ra: ''};
const itemsVisibles = () => BANCO.filter(x => visibleRev(x.id));
function sigRepaso() {
  REP.cur = eligeSiguiente({items: itemsVisibles(), cajas: S.cajas, eventos: S.eventos, ahora: ahora(), cuenta: cuentaRev, raFiltro: REP.ra || null});
  REP.ops = REP.cur ? barajaOpc(REP.cur.item) : null; REP.resp = null;
}
function motivoTxt(m) {
  if (m.tipo === 'vencido') return t('Te toca repasarlo: venció hace {0} día(s) (caja {1} de 5).', m.dias, m.caja);
  if (m.tipo === 'nuevo') return t('Ítem nuevo de RA{0}: es el resultado en el que menos dominio tienes ahora ({1} %).', m.ra, m.dominio);
  return t('No hay nada vencido ni nuevo: adelantas un repaso (vence en {0} día(s)).', m.dias);
}
function pintaRepaso() {
  const sel = $('repRA'); sel.innerHTML = `<option value="">${esc(t('Todos'))}</option>` + ['01', '02', '04'].map(r => `<option value="${r}">RA${r}</option>`).join(''); sel.value = REP.ra;
  if (!REP.cur || !itemsVisibles().some(x => x.id === REP.cur.item.id)) sigRepaso();
  const hechos = itemsVisibles().filter(x => S.cajas[x.id]).length, vencen = itemsVisibles().filter(x => S.cajas[x.id] && S.cajas[x.id].due <= ahora()).length;
  $('repStats').textContent = t('Practicados: {0} de {1} · para repasar ahora: {2}', hechos, itemsVisibles().length, vencen);
  if (!REP.cur) { $('repBody').innerHTML = `<p class="empty">${esc(t('No hay ítems disponibles.'))}</p>`; return; }
  const it = REP.cur.item, r = REP.resp;
  $('repBody').innerHTML = `<p class="fa-meta"><span class="fa-chip">RA${it.ra[0]}</span> <span class="fa-chip">${esc(t('Tema'))} ${it.tema}</span> ${chipPend(it.id)}</p>
    <p class="fa-why">${esc(motivoTxt(REP.cur.motivo))}</p><h3 class="fa-q">${esc(it.q)}</h3>${opcionesHtml(REP.ops, r, 'rep')}
    ${r !== null ? `<div class="okbox fa-fb" role="status"><b>${esc(REP.ops[r].ok ? t('¡Correcto!') : t('No es esa'))}</b><p>${esc(it.e)}</p>${noContada(it.id)}</div><div class="actions"><button class="btn btn-primary" id="repSig" type="button">${esc(t('Siguiente ítem'))}</button></div>` : ''}`;
}
$('repRA').onchange = () => { REP.ra = $('repRA').value; sigRepaso(); pintaRepaso(); };
$('repBody').addEventListener('click', e => {
  const b = e.target.closest('[data-op]'), s = e.target.closest('#repSig');
  if (s) { sigRepaso(); pintaRepaso(); $('repBody').focus?.(); return; }
  if (!b || REP.resp !== null) return;
  REP.resp = +b.dataset.op; const it = REP.cur.item; registra(it.id, 'item', it.ra, REP.ops[REP.resp].ok); pintaRepaso();
});

/* ── 2 · Imágenes sin etiquetas ── */
function svgImagen(d, etiquetas, ctx = 'x') {
  const [tx, ty] = d.tip, [dx, dy] = d.de, ang = Math.atan2(ty - dy, tx - dx), L = 11, a1 = ang + 2.7, a2 = ang - 2.7;
  const p = [[tx, ty], [tx + L * Math.cos(a1), ty + L * Math.sin(a1)], [tx + L * Math.cos(a2), ty + L * Math.sin(a2)]].map(q => q.map(v => v.toFixed(1)).join(',')).join(' ');
  const bg = d.est.some(e => e[1].includes('s-xr')) ? 'bgx' : 'bg', tid = `st-${ctx}-${d.id}`;
  const svg = `<svg class="fa-svg" viewBox="0 0 240 180" role="img" aria-labelledby="${tid}"><title id="${tid}">${esc(t('Esquema sin etiquetas: {0}', d.plano))}</title><rect class="s-${bg}" width="240" height="180" rx="10"/>${d.est.map(e => e[1]).join('')}<g class="s-ar"><line x1="${dx}" y1="${dy}" x2="${tx}" y2="${ty}" stroke-width="3" stroke-linecap="round"/><polygon points="${p}"/></g></svg>`;
  return svg + (etiquetas ? `<p class="fa-leyenda"><b>${esc(t('Estructuras del esquema'))}:</b> ${d.est.map(e => esc(e[0])).join(' · ')}</p>` : '');
}
const IM = {i: 0, ra: '', resp: null, ops: null};
const imgsVisibles = () => IMAGENES.filter(x => visibleRev(x.id) && (!IM.ra || x.ra.includes(IM.ra)));
function pintaImagen() {
  const sel = $('imgRA'); sel.innerHTML = `<option value="">${esc(t('Todos'))}</option>` + ['01', '03'].map(r => `<option value="${r}">RA${r}</option>`).join(''); sel.value = IM.ra;
  const L = imgsVisibles(); if (IM.i >= L.length) IM.i = 0;
  if (!L.length) { $('imgBody').innerHTML = `<p class="empty">${esc(t('No hay imágenes disponibles.'))}</p>`; return; }
  const d = L[IM.i]; if (!IM.ops || IM.ops.id !== d.id) IM.ops = {id: d.id, o: barajaOpc(d)}; const r = IM.resp;
  $('imgBody').innerHTML = `<p class="fa-meta"><span class="fa-chip">${esc(t('Imagen {0} de {1}', IM.i + 1, L.length))}</span> <span class="fa-chip">RA${d.ra.join(' · RA')}</span> <span class="fa-chip">${esc(d.region)}</span> ${chipPend(d.id)}</p>
    <div class="fa-imgbox">${svgImagen(d, r !== null, 'v')}</div><p class="help">${esc(d.plano)}</p><h3 class="fa-q">${esc(d.q)}</h3>${opcionesHtml(IM.ops.o, r, 'img')}
    ${r !== null ? `<div class="okbox fa-fb" role="status"><b>${esc(IM.ops.o[r].ok ? t('¡Correcto!') : t('No es esa'))}</b><p>${esc(d.e)}</p><p class="help">${esc(t('Esquema simplificado: contrástalo con el atlas y con las piezas de la sala.'))}</p>${noContada(d.id)}</div>` : ''}
    <div class="actions"><button class="btn btn-ghost" id="imgPrev" type="button">${esc(t('Anterior'))}</button><button class="btn btn-primary" id="imgSig" type="button">${esc(t('Siguiente imagen'))}</button></div>`;
}
$('imgRA').onchange = () => { IM.ra = $('imgRA').value; IM.i = 0; IM.resp = null; pintaImagen(); };
$('imgBody').addEventListener('click', e => {
  const L = imgsVisibles(), b = e.target.closest('[data-op]');
  if (e.target.closest('#imgSig')) { IM.i = (IM.i + 1) % L.length; IM.resp = null; return pintaImagen(); }
  if (e.target.closest('#imgPrev')) { IM.i = (IM.i - 1 + L.length) % L.length; IM.resp = null; return pintaImagen(); }
  if (!b || IM.resp !== null) return;
  IM.resp = +b.dataset.op; const d = L[IM.i]; registra(d.id, 'imagen', d.ra, IM.ops.o[IM.resp].ok); pintaImagen();
});

/* ── 3 · Casos con pistas graduadas ── */
const CS = {id: null, pistas: 0, resp: null, ops: null, ia: [], busy: false, iaOpen: false, razon: ''};
const casosVisibles = () => CASOS.filter(x => visibleRev(x.id));
const casoActual = () => casosVisibles().find(c => c.id === CS.id) || casosVisibles()[0];
function pintaCasos() {
  const L = casosVisibles(), sel = $('casoSel');
  if (!L.length) { sel.innerHTML = ''; $('casoBody').innerHTML = `<p class="empty">${esc(t('No hay casos disponibles.'))}</p>`; return; }
  const c = casoActual(); if (CS.id !== c.id) { reiniciaCaso(c.id); }
  sel.innerHTML = L.map(x => `<option value="${x.id}">${esc(x.titulo)}</option>`).join(''); sel.value = c.id;
  const r = CS.resp;
  $('casoBody').innerHTML = `<p class="fa-meta"><span class="fa-chip">RA03</span> <span class="fa-chip">${esc(t('Tema'))} ${c.tema}</span> ${chipPend(c.id)}</p>
    <p>${esc(c.enun)}</p><h3 class="fa-q">${esc(c.pregunta)}</h3>
    <div class="fa-pistas">${c.pistas.slice(0, CS.pistas).map((p, i) => `<div class="fa-pista"><b>${esc(t('Pista {0} de 3', i + 1))}</b><p>${esc(p)}</p></div>`).join('')}${CS.ia.map(m => `<div class="fa-pista ia"><b>${esc(t('Pista de la IA'))}</b><p>${esc(m.texto)}</p>${m.quitado ? `<p class="help">${esc(t('Se ha eliminado una parte de la respuesta de la IA porque daba la solución.'))}</p>` : ''}</div>`).join('')}</div>
    ${r === null ? `<div class="actions"><button class="btn btn-ghost" id="casoPista" type="button" ${CS.pistas >= 3 ? 'disabled' : ''}>${esc(CS.pistas >= 3 ? t('Ya has visto las 3 pistas') : t('Pedir la pista {0} de 3', CS.pistas + 1))}</button></div>` : ''}
    ${opcionesHtml(CS.ops, r, 'caso')}
    ${r !== null ? `<div class="okbox fa-fb" role="status"><b>${esc(CS.ops[r].ok ? t('¡Correcto!') : t('No es esa'))}</b><p><b>${esc(t('Relaciones explicadas'))}:</b> ${esc(c.e)}</p>${CS.pistas ? `<p class="help">${esc(t('Pistas usadas: {0}', CS.pistas))}</p>` : ''}${noContada(c.id)}</div>
    <div class="actions"><button class="btn btn-ghost" id="casoReint" type="button">${esc(t('Repetir este caso'))}</button><button class="btn btn-primary" id="casoSig" type="button">${esc(t('Siguiente caso'))}</button></div>` : `
    <details class="fa-ia"${CS.iaOpen ? ' open' : ''}><summary>${esc(t('Pedir ayuda a la IA (opcional)'))}</summary><div class="field"><label for="casoRazon">${esc(t('Escribe tu razonamiento (sin datos personales)'))}</label><textarea id="casoRazon" rows="3">${esc(CS.razon || '')}</textarea></div><p class="help">${esc(t('La IA no ve las opciones ni la solución y su respuesta se filtra por código. Usa tu clave de IA.'))}</p><div class="actions"><button class="btn btn-primary btn-sm" id="casoIA" type="button" ${CS.busy ? 'disabled' : ''}><svg class="i"><use href="#i-sparkles"/></svg><span>${esc(t('Pedir una pista a la IA'))}</span></button></div><p class="help" id="casoIAest" role="status"></p></details>`}`;
}
const reiniciaCaso = (id) => { CS.id = id; CS.pistas = 0; CS.resp = null; CS.ia = []; CS.razon = ''; CS.iaOpen = false; const c = CASOS.find(x => x.id === id); CS.ops = barajaOpc(c); };
$('casoBody').addEventListener('toggle', e => { if (e.target.matches('details.fa-ia')) CS.iaOpen = e.target.open; }, true);
$('casoBody').addEventListener('input', e => { if (e.target.id === 'casoRazon') CS.razon = e.target.value; });
$('casoSel').onchange = () => { reiniciaCaso($('casoSel').value); pintaCasos(); };
$('casoBody').addEventListener('click', async e => {
  const c = casoActual(), b = e.target.closest('[data-op]');
  if (e.target.closest('#casoPista')) { if (CS.pistas < 3) CS.pistas++; return pintaCasos(); }
  if (e.target.closest('#casoReint')) { reiniciaCaso(c.id); return pintaCasos(); }
  if (e.target.closest('#casoSig')) { const L = casosVisibles(), i = L.findIndex(x => x.id === c.id); reiniciaCaso(L[(i + 1) % L.length].id); return pintaCasos(); }
  if (e.target.closest('#casoIA')) return pideAyudaIA(c);
  if (!b || CS.resp !== null) return;
  CS.resp = +b.dataset.op; registra(c.id, 'caso', c.ra, CS.ops[CS.resp].ok, {p: CS.pistas}); pintaCasos();
});
/* la IA tutora NO recibe opciones ni solución; su respuesta se filtra (patrón 15) y, si no queda nada, se da la siguiente pista local */
async function pideAyudaIA(c) {
  const razon = ($('casoRazon') || {}).value || '', est = $('casoIAest');
  if (!pideClave()) return;
  const {t: tx, n} = scrub(razon.trim());   // «t» de scrub es el texto enmascarado
  const vistas = c.pistas.slice(0, CS.pistas).map((p, i) => `${i + 1}) ${p}`).join('\n') || '-';
  const user = `CASO: ${c.enun}\nPREGUNTA: ${c.pregunta}\nPISTAS YA VISTAS:\n${vistas}\nRAZONAMIENTO DE LA PERSONA: ${tx || '(no ha escrito nada)'}\n\nResponde SOLO con este JSON: {"pista":"una o dos frases que orienten el razonamiento con una pregunta o una relación anatómica, sin nombrar la estructura que responde a la pregunta ni indicar ninguna opción"}\n${INSTR_IDIOMA()}`;
  if (!(await pideEnvio(user, n))) return;
  CS.busy = true; est.innerHTML = '<span class="spin"></span> ' + esc(t('Pensando…'));
  try {
    const raw = await llmJSON([{role: 'system', content: 'Eres un tutor de anatomía humana. Guías con preguntas y relaciones; nunca das la respuesta. Respondes SOLO con JSON válido.'}, {role: 'user', content: user}], {max: 600});
    const f = filtraIA(raw.pista, c.tabu);
    if (f.texto) CS.ia.push(f); else { if (CS.pistas < 3) CS.pistas++; toast(t('La respuesta de la IA daba la solución y se ha descartado: aquí tienes la siguiente pista.')); }
  } catch (e) { toast(e.message, 8000); }
  finally { CS.busy = false; if (CS.resp === null) pintaCasos(); }
}

/* aviso previo al envío: se enseña lo que sale (ya enmascarado) y se pide confirmación una vez por sesión */
let envioRes = null;
function pideEnvio(textoEnviado, masks) {
  if (ENVIO_OK) return Promise.resolve(true);
  $('envioInfo').innerHTML = `<p class="sub" style="margin-top:0">${esc(t('Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.', nf(textoEnviado.length), PROV[getProv()].n, masks))}</p><p class="help">${esc(t('Muestra del envío:'))}</p>`;
  $('envioTxt').textContent = textoEnviado.slice(0, 3000) + (textoEnviado.length > 3000 ? '\n…' : '');
  $('envioOk').checked = false; $('envioSi').disabled = true; $('mEnvio').classList.add('on');
  return new Promise(r => { envioRes = r; });
}
function cierraEnvio(v) { $('mEnvio').classList.remove('on'); if (envioRes) { const r = envioRes; envioRes = null; if (v) ENVIO_OK = true; r(v); } }
_cierres.mEnvio = () => cierraEnvio(false);
$('envioOk').onchange = () => { $('envioSi').disabled = !$('envioOk').checked; };
$('envioSi').onclick = () => cierraEnvio(true); $('envioNo').onclick = () => cierraEnvio(false);

/* ── 4 · Progreso (solo contenido revisado) ── */
let CONSEJO = null;
const estadisticasAhora = () => estadisticas(S.eventos, ahora(), cuentaRev);
function pintaProgreso() {
  const st = estadisticasAhora(), noC = S.eventos.filter(e => !cuentaRev(e.id) && visibleRev(e.id)).length, rev = REVISABLES.filter(r => cuentaRev(r.id)).length;
  $('progBody').innerHTML = `<h3>${esc(t('Dominio por resultado de aprendizaje'))}</h3><div class="tablewrap"><table><caption class="sr">${esc(t('Dominio por resultado de aprendizaje'))}</caption><thead><tr><th scope="col">RA</th><th scope="col">${esc(t('Respondidas'))}</th><th scope="col">${esc(t('Aciertos'))}</th><th scope="col">${esc(t('Dominio'))}</th></tr></thead><tbody>${RA_LISTA.map(r => { const x = st.porRA[r.id]; return `<tr><th scope="row">RA${r.id}</th><td>${x.n}</td><td>${x.ok}</td><td><div class="fa-barra" role="img" aria-label="${x.dom} %"><span style="width:${x.dom}%"></span></div> ${x.n ? x.dom + ' %' : '—'}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="help">${esc(t('Contenido ya revisado: {0} de {1}. Respuestas a contenido pendiente (no contabilizadas): {2}.', rev, REVISABLES.length, noC))}</p>
    <p class="help">${esc(t('Dominio: media móvil de tus aciertos con olvido hacia el 50 % (vida media de 21 días). Es una orientación para estudiar, no una nota.'))}</p>`;
  $('consejoOut').innerHTML = CONSEJO ? consejoHtml(CONSEJO) : '';
}
function consejoHtml(c) {
  const m = (ok, txt) => `<li>${ok ? '✓' : '⚠'} ${esc(txt)}</li>`;
  return `<div class="fa-consejo"><p><span class="fa-chip aviso">${esc(t('Texto de la IA: pendiente de revisión por el responsable'))}</span></p><p>${esc(c.texto)}</p><ul class="fa-ul">${m(c.citaOk, c.citaOk ? t('Cita verificada en la guía: «{0}»', c.cita) : t('La cita no aparece literalmente en la guía: «{0}»', c.cita))}${m(c.recOk, c.recOk ? t('Recuento verificado: {0} respondidas, {1} aciertos', c.recuento.respondidas, c.recuento.aciertos) : t('Recuento erróneo según la IA ({0} respondidas, {1} aciertos): el cálculo del código es {2} y {3}', c.recuento.respondidas, c.recuento.aciertos, c.real.total, c.real.aciertos))}${m(c.raOk, c.raOk ? t('RA prioritario coincidente: RA{0}', c.raIA) : t('La IA propone RA{0}, pero el cálculo del código da RA{1}', c.raIA, c.raCalc))}</ul></div>`;
}
$('btnConsejo').onclick = async () => {
  const st = estadisticasAhora(); if (!st.total) return toast(t('Aún no hay respuestas de contenido revisado que contar.'));
  if (!pideClave()) return;
  const cifras = JSON.stringify({respondidas: st.total, aciertos: st.aciertos, por_ra: st.porRA, ra_mas_bajo: st.raPrioritario});
  const user = `Eres un tutor de Anatomía Humana I. A partir de estas cifras de práctica, calculadas por la aplicación, escribe un consejo de estudio de unas 60 palabras. Devuelve SOLO este JSON:\n{"consejo":"texto","cita":"fragmento LITERAL (de 8 a 25 palabras) de uno de los resultados de aprendizaje de la GUÍA, copiado sin cambiar nada","recuento":{"respondidas":número,"aciertos":número},"ra_prioritario":"identificador del RA con menor dominio"}\nUsa exactamente las cifras dadas. No pongas notas ni calificaciones.\n${INSTR_IDIOMA()}\n\nCIFRAS: ${cifras}\n\nGUÍA:\n${GUIA_TEXTO}`;
  if (!(await pideEnvio(user, 0))) return;
  $('btnConsejo').disabled = true; $('consejoOut').innerHTML = '<span class="spin"></span> ' + esc(t('Pensando…'));
  try {
    const raw = await llmJSON([{role: 'system', content: 'Respondes SOLO con JSON válido.'}, {role: 'user', content: user}], {max: 900});
    CONSEJO = {...verificaConsejo(raw, st, GUIA_TEXTO), real: st}; pintaProgreso();
  } catch (e) { $('consejoOut').textContent = e.message; toast(e.message, 8000); }
  finally { $('btnConsejo').disabled = false; }
};
$('btnExporta').onclick = () => {
  if (!S.seudo) { S.seudo = uid('p-'); guarda(); }
  dl('registro-1021.json', JSON.stringify({formato: 'diseccia-registro/1', codigo: CURRICULO.codigo, seudonimo: S.seudo, nota: 'Registro voluntario y anonimizado: sin texto libre. «contabilizada» indica si el contenido estaba revisado.', eventos: S.eventos.map(e => ({t: e.t, id: e.id, tipo: e.tipo, ra: e.ra, ok: e.ok, pistas: e.p ?? null, contabilizada: cuentaRev(e.id)}))}, null, 1), 'application/json');
};
$('btnBorra').onclick = () => { if (!confirm(t('¿Borrar todo tu progreso de este navegador?'))) return; S = {cajas: {}, eventos: []}; CONSEJO = null; guardaYa(); sigRepaso(); pintaProgreso(); toast(t('Progreso borrado')); };
window.addEventListener('langchange', () => { if (CONSEJO) CONSEJO = {...CONSEJO}; });

/* ── arranque ── */
(async () => { const p = await cargaEstado(); if (p) S = {cajas: {}, eventos: [], ...p}; await cargaRevision(); iniciaUI(); go(0); })();
