/* ══ Revisión de cada contenido por el responsable de la asignatura ══
   REVISABLES se genera a partir de los datos (nunca a mano). Estado de cada id: revisado · pendiente · corregir · retirado.
   Origen: revision.json (publicado junto a la app) y, por encima, las decisiones guardadas en este navegador (IndexedDB). Sin red → todo «pendiente». */
const EN_REVISION = true;
const ENVIO_REVISION = 'https://script.google.com/macros/s/AKfycbzAlgbIgOVg9YyXIPZUIOU1WXy2nxeSLz1rHAXD7DlljEjrUd063TpbuiE0gggbsjvhwA/exec';
const CODIGO_ASIGNATURA = '1021';
const PATRON_DE = {item: 'repaso', imagen: 'imagen', caso: 'tutor'};
const REVISABLES = [
  ...BANCO.map(x => ({id: x.id, tipo: 'item', titulo: x.q.slice(0, 90), patron: 'repaso', ra: x.ra})),
  ...IMAGENES.map(x => ({id: x.id, tipo: 'imagen', titulo: x.region + ' · ' + x.plano.slice(0, 80), patron: 'imagen', ra: x.ra})),
  ...CASOS.map(x => ({id: x.id, tipo: 'caso', titulo: x.titulo, patron: 'tutor', ra: x.ra}))
];
const REV_ESTADOS = ['revisado', 'pendiente', 'corregir', 'retirado'];
let REV_REMOTA = null;      // contenido de revision.json, o null si no se pudo leer
let REV_LOCAL = {};         // decisiones de este navegador: {id: {estado, nota, t}}
const revKv = {
  guarda: () => kv('readwrite', s => s.put(REV_LOCAL, 'revision')).catch(() => toast(t('No se pudo guardar en el navegador'))),
  carga: async () => { try { return (await kv('readonly', s => s.get('revision'))) || {}; } catch { return {}; } }
};
async function cargaRevision() {
  REV_REMOTA = null;
  try {
    const r = await fetch('./revision.json', {cache: 'no-store'});
    if (r.ok) { const j = await r.json(); if (j && j.formato === 'revision/1' && j.items && typeof j.items === 'object') REV_REMOTA = j; }
  } catch { REV_REMOTA = null; }
  REV_LOCAL = await revKv.carga();
}
const estadoDe = id => (REV_LOCAL[id] && REV_ESTADOS.includes(REV_LOCAL[id].estado)) ? REV_LOCAL[id].estado : ((REV_REMOTA && REV_REMOTA.items[id] && REV_ESTADOS.includes(REV_REMOTA.items[id].estado)) ? REV_REMOTA.items[id].estado : 'pendiente');
const notaDe = id => (REV_LOCAL[id] && REV_LOCAL[id].nota) || (REV_REMOTA && REV_REMOTA.items[id] && REV_REMOTA.items[id].nota) || '';
const visibleRev = id => { const e = estadoDe(id); return e === 'revisado' || e === 'pendiente'; };   // «corregir» y «retirado» no se muestran al alumnado
const cuentaRev = id => estadoDe(id) === 'revisado';                                                    // solo lo revisado cuenta para algo evaluable
const pendRev = id => estadoDe(id) === 'pendiente';
const etiquetaPend = id => pendRev(id) ? `<span class="fa-chip aviso">${esc(t('Pendiente de revisión por el responsable'))}</span>` : '';
const ETQ_ESTADO = {revisado: 'Revisado', pendiente: 'Pendiente', corregir: 'Corregir', retirado: 'Retirado'};
const ETQ_TIPO = {item: 'Pregunta de repaso', imagen: 'Imagen', caso: 'Caso'};

function decide(id, estado, nota) {
  const prev = REV_LOCAL[id] || {};
  REV_LOCAL[id] = {estado, nota: nota !== undefined ? nota : (prev.nota || ''), t: Date.now()};
  return revKv.guarda();
}
const resumenRev = () => { const c = {revisado: 0, pendiente: 0, corregir: 0, retirado: 0}; REVISABLES.forEach(r => c[estadoDe(r.id)]++); return c; };

/* ── contenido tal como lo ve el alumnado, con su solución, para el panel ── */
const getContenido = id => BANCO.find(x => x.id === id) || IMAGENES.find(x => x.id === id) || CASOS.find(x => x.id === id);
function contenidoRevHtml(id) {
  const x = getContenido(id), tipo = id.startsWith('item') ? 'item' : id.startsWith('img') ? 'imagen' : 'caso';
  const ops = (arr, ok) => `<ol class="fa-ops" type="A">${arr.map(o => `<li class="${o === ok ? 'fa-ok' : ''}">${esc(o)}${o === ok ? ` <b>✓ ${esc(t('Correcta'))}</b>` : ''}</li>`).join('')}</ol>`;
  if (tipo === 'item') return `<p><b>${esc(x.q)}</b></p><p class="muted">RA${esc(x.ra[0])} · ${esc(t('Tema'))} ${x.tema}</p>${ops(x.o, x.o[0])}<p class="fa-sol"><b>${esc(t('Solución explicada'))}:</b> ${esc(x.e)}</p>`;
  if (tipo === 'imagen') return `${svgImagen(x, true, 'rev')}<p class="muted">${esc(x.plano)}</p><p><b>${esc(x.q)}</b></p>${ops(x.o, x.obj)}<p class="fa-sol"><b>${esc(t('Solución explicada'))}:</b> ${esc(x.e)}</p>`;
  return `<p><b>${esc(x.enun)}</b></p><p><b>${esc(x.pregunta)}</b></p>${ops(x.o, x.o[0])}<ul>${x.pistas.map((p, i) => `<li><b>${esc(t('Pista {0}', i + 1))}:</b> ${esc(p)}</li>`).join('')}</ul><p class="fa-sol"><b>${esc(t('Relaciones explicadas'))}:</b> ${esc(x.e)}</p>`;
}
function pintaRevision() {
  const c = resumenRev(), N = REVISABLES.length;
  $('revResumen').innerHTML = `<p><b>${esc(t('{0} de {1} revisados', c.revisado, N))}</b> · ${esc(t('Pendiente'))}: ${c.pendiente} · ${esc(t('Corregir'))}: ${c.corregir} · ${esc(t('Retirado'))}: ${c.retirado}</p><div class="fa-barra" role="img" aria-label="${esc(t('{0} de {1} revisados', c.revisado, N))}"><span style="width:${Math.round(100 * c.revisado / N)}%"></span></div>${REV_REMOTA ? '' : `<p class="help">${esc(t('No se pudo leer revision.json: todo cuenta como pendiente salvo tus decisiones en este navegador.'))}</p>`}`;
  const fe = $('revFEst'), ft = $('revFTipo'), prevE = fe.value || 'todos', prevT = ft.value || 'todos';
  fe.innerHTML = `<option value="todos">${esc(t('Todos'))}</option>` + REV_ESTADOS.map(e => `<option value="${e}">${esc(t(ETQ_ESTADO[e]))}</option>`).join(''); fe.value = prevE;
  ft.innerHTML = `<option value="todos">${esc(t('Todos'))}</option>` + Object.keys(ETQ_TIPO).map(e => `<option value="${e}">${esc(t(ETQ_TIPO[e]))}</option>`).join(''); ft.value = prevT;
  const q = norm($('revFTxt').value);
  const lista = REVISABLES.filter(r => (fe.value === 'todos' || estadoDe(r.id) === fe.value) && (ft.value === 'todos' || r.tipo === ft.value) && (!q || norm(r.id + ' ' + r.titulo).includes(q)));
  $('revLista').innerHTML = `<p class="help" role="status">${esc(t('Mostrando {0} de {1}', lista.length, N))}</p>` + lista.map(r => {
    const e = estadoDe(r.id);
    return `<article class="card fa-rev" data-id="${r.id}" aria-labelledby="rt-${r.id}"><div class="fa-revhead"><h3 id="rt-${r.id}"><code>${esc(r.id)}</code> · ${esc(t(ETQ_TIPO[r.tipo]))}</h3><span class="fa-chip ${e === 'revisado' ? 'ok' : e === 'pendiente' ? '' : 'aviso'}">${esc(t(ETQ_ESTADO[e]))}</span></div>${contenidoRevHtml(r.id)}
      <div class="field"><label for="nota-${r.id}">${esc(t('Nota (obligatoria al corregir: qué hay que cambiar)'))}</label><textarea id="nota-${r.id}" rows="2" data-nota="${r.id}">${esc(notaDe(r.id))}</textarea></div>
      <div class="actions" style="margin-top:0"><button class="btn btn-sm btn-primary" type="button" data-rev="revisado">${esc(t('Revisado'))}</button><button class="btn btn-sm btn-ghost" type="button" data-rev="corregir">${esc(t('Corregir'))}</button><button class="btn btn-sm btn-ghost" type="button" data-rev="retirado">${esc(t('Retirar'))}</button><button class="btn btn-sm btn-ghost" type="button" data-rev="pendiente">${esc(t('Pendiente'))}</button></div></article>`;
  }).join('');
}
$('revLista').addEventListener('click', async e => {
  const b = e.target.closest('[data-rev]'); if (!b) return;
  const card = b.closest('[data-id]'), id = card.dataset.id, est = b.dataset.rev, ta = card.querySelector('textarea'), nota = ta.value.trim();
  if (est === 'corregir' && !nota) { toast(t('Escribe en la nota qué hay que cambiar.')); ta.focus(); return; }
  await decide(id, est, nota);
  const y = window.scrollY; pintaRevision(); window.scrollTo({top: y, behavior: 'instant'});
  const nuevo = document.querySelector(`[data-id="${id}"] [data-rev="${est}"]`); if (nuevo) nuevo.focus({preventScroll: true});
});
$('revLista').addEventListener('change', async e => { const ta = e.target.closest('[data-nota]'); if (!ta) return; const id = ta.dataset.nota; if (REV_LOCAL[id] || ta.value.trim()) await decide(id, estadoDe(id), ta.value.trim()); });
['revFEst', 'revFTipo'].forEach(i => $(i).onchange = pintaRevision); $('revFTxt').oninput = pintaRevision;

/* ── envío de la revisión ── */
function cargaUtilRevision(nombre, correo) {
  return {formato: 'revision/1', codigo: CODIGO_ASIGNATURA, responsable: {nombre, correo}, items: REVISABLES.map(r => ({id: r.id, estado: estadoDe(r.id), nota: notaDe(r.id)}))};
}
const ERR_REV = {correo: 'El correo debe ser una dirección @umh.es.', responsable: 'Solo puede enviar la revisión el responsable que firmó la ficha en RediseñIA.', sin_ficha: 'No hay ninguna ficha registrada para esta asignatura.', limite: 'Has alcanzado el límite de envíos; inténtalo más tarde.', datos: 'Los datos de la revisión no son válidos.'};
const correoOk = c => /^[^@\s]+@umh\.es$/i.test(String(c || '').trim());
function revProblemas() { return REVISABLES.filter(r => estadoDe(r.id) === 'corregir' && !notaDe(r.id)).map(r => r.id); }
async function enviaRevision(nombre, correo, fetchFn = fetch) {
  nombre = String(nombre || '').trim(); correo = String(correo || '').trim();
  if (!nombre) return {ok: false, error: 'nombre'};
  if (!correoOk(correo)) return {ok: false, error: 'correo'};
  const falta = revProblemas(); if (falta.length) return {ok: false, error: 'nota', ids: falta};
  const r = await fetchFn(ENVIO_REVISION, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify(cargaUtilRevision(nombre, correo))});
  return await r.json();
}
const msgErrRev = e => e === 'nombre' ? t('Escribe tu nombre.') : e === 'nota' ? t('Hay contenidos marcados «Corregir» sin nota.') : ERR_REV[e] ? t(ERR_REV[e]) : t('No se pudo enviar la revisión: {0}', e);
$('btnRevEnvia').onclick = () => { const c = resumenRev(); $('mRevRes').textContent = t('{0} de {1} revisados', c.revisado, REVISABLES.length); $('revEstado').textContent = ''; $('mRev').classList.add('on'); $('revNombre').focus(); };
$('revEnvia').onclick = async () => {
  const st = $('revEstado'); st.textContent = t('Enviando…'); $('revEnvia').disabled = true;
  try {
    const r = await enviaRevision($('revNombre').value, $('revCorreo').value);
    st.textContent = r && r.ok ? t('Revisión enviada. Registro: {0}', r.registro || '') : msgErrRev(r && r.error);
  } catch { st.textContent = t('No hay conexión con el servidor de revisión. Puedes descargar el JSON.'); }
  finally { $('revEnvia').disabled = false; }
};
const descargaRevision = () => dl('revision-1021.json', JSON.stringify(cargaUtilRevision($('revNombre').value.trim(), $('revCorreo').value.trim()), null, 1), 'application/json');
$('revDesc').onclick = descargaRevision;
$('btnRevDesc').onclick = descargaRevision;

/* ── exportar el banco de repaso a GIFT (Moodle) ── */
function giftDe(items) {
  const g = s => String(s).replace(/([~=#{}:])/g, '\\$1');
  return items.map(x => `// ${x.id} · RA${x.ra[0]} · tema ${x.tema}\n::${x.id}::${g(x.q)} {\n=${g(x.o[0])}\n${x.o.slice(1).map(o => '~' + g(o)).join('\n')}\n####${g(x.e)}\n}`).join('\n\n') + '\n';
}
$('btnGift').onclick = () => { const todas = $('giftTodas').checked; dl('banco-1021.gift.txt', giftDe(BANCO.filter(x => todas ? estadoDe(x.id) !== 'retirado' : cuentaRev(x.id))), 'text/plain;charset=utf-8'); };
