const APP="1021";const APP_NAME="DiseccIA";const LOGO_ICON="bulb";const LANGS_ON=["es", "en", "pt"];
"use strict";
/* ── utilidades comunes (todas las apps Forja) ──────────────────────────────
   Requiere que la app defina antes:  const APP = 'miapp';  (prefijo de almacenamiento)  */
const $ = id => document.getElementById(id), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ico = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uid = (p = '') => p + Math.random().toString(36).slice(2, 8);
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const wc = s => (String(s || '').trim().match(/[\p{L}\p{N}]+/gu) || []).length;
const chunk = (a, n) => { const o = []; for (let i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; };
const nf = n => Math.round(n).toLocaleString(typeof locale === 'function' ? locale() : 'es-ES');
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const slug = s => norm(s).replace(/ /g, '_').slice(0, 40) || 'x';
function toast(m, ms = 4200) { const t = $('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('on'), ms); }
function dl(nombre, contenido, tipo) { const b = contenido instanceof Blob ? contenido : new Blob([contenido], {type: tipo}); const u = URL.createObjectURL(b); const a = document.createElement('a'); a.href = u; a.download = nombre; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2500); }

/* librerías externas (solo para LEER ficheros: Word, PDF, PowerPoint). Escribir Word/ZIP no necesita ninguna (70-report).
   Cada librería tiene un espejo: si cdnjs falla (URL retirada, bloqueador, proxy), se prueba jsDelivr con la misma versión.
   La CSP de build.py admite los dos orígenes. Las URLs están comprobadas contra el paquete npm de esa versión. */
const LIB = {
  mammoth: 'https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.6.0/mammoth.browser.min.js',
  jszip: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
  pdf: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  pdfw: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  docx: 'https://cdn.jsdelivr.net/npm/docx@8.5.0/build/index.umd.js'   // obsoleto: usa wordDeMarkdown / wordDeXml (sin red)
};
const LIB_ESPEJO = {
  [LIB.mammoth]: 'https://cdn.jsdelivr.net/npm/mammoth@1.6.0/mammoth.browser.min.js',
  [LIB.jszip]: 'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js',
  [LIB.pdf]: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',
  [LIB.pdfw]: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js'
};
const LIB_GLOBAL = {[LIB.mammoth]: 'mammoth', [LIB.jszip]: 'JSZip', [LIB.pdf]: 'pdfjsLib', [LIB.docx]: 'docx'};
const _libNombre = u => (u.match(/\/(?:libs|npm)\/([^/@]+)/) || [, 'externa'])[1];
const _cargaScript = u => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = u; const tm = setTimeout(() => { s.remove(); ko(); }, 20000); s.onload = () => { clearTimeout(tm); ok(); }; s.onerror = () => { clearTimeout(tm); s.remove(); ko(); }; document.head.appendChild(s); });
const _libCargadas = {};
/* cargaLib([LIB.x, …]) carga en orden; cada una prueba cdnjs y luego su espejo; no recarga lo ya cargado */
async function cargaLib(urls) {
  for (const u of urls) {
    const g = LIB_GLOBAL[u]; if ((g && window[g]) || _libCargadas[u]) continue;
    let hecho = false, v_ok = u;
    for (const v of [u, LIB_ESPEJO[u]].filter(Boolean)) { try { await _cargaScript(v); hecho = true; v_ok = v; break; } catch {} }
    if (!hecho) throw new Error(navigator.onLine === false ? t('Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.') : t('No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.', _libNombre(u)));
    _libCargadas[u] = v_ok;
  }
}

/* huella SHA-256 (con alternativa para file:// sin contexto seguro) y canonización estable */
const canon = v => v === null || typeof v !== 'object' ? JSON.stringify(v) : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']' : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
function sha256js(bytes) {
  const pr = []; for (let n = 2; pr.length < 64; n++) if (pr.every(p => n % p)) pr.push(n);
  const fr = x => Math.floor((x - Math.floor(x)) * 4294967296), K = pr.map(p => fr(Math.cbrt(p))), H = pr.slice(0, 8).map(p => fr(Math.sqrt(p)));
  const l = bytes.length, pad = new Uint8Array(((l + 9 + 63) >> 6) << 6); pad.set(bytes); pad[l] = 0x80;
  const dv = new DataView(pad.buffer); dv.setUint32(pad.length - 8, Math.floor(l * 8 / 4294967296)); dv.setUint32(pad.length - 4, (l * 8) >>> 0);
  const rr = (x, n) => (x >>> n) | (x << (32 - n)), W = new Uint32Array(64);
  for (let i = 0; i < pad.length; i += 64) {
    for (let t = 0; t < 16; t++) W[t] = dv.getUint32(i + t * 4);
    for (let t = 16; t < 64; t++) { const s0 = rr(W[t - 15], 7) ^ rr(W[t - 15], 18) ^ (W[t - 15] >>> 3), s1 = rr(W[t - 2], 17) ^ rr(W[t - 2], 19) ^ (W[t - 2] >>> 10); W[t] = (W[t - 16] + s0 + W[t - 7] + s1) >>> 0; }
    let [a, b, c, d, e, f, g, hh] = H;
    for (let t = 0; t < 64; t++) { const S1 = rr(e, 6) ^ rr(e, 11) ^ rr(e, 25), ch = (e & f) ^ (~e & g), t1 = (hh + S1 + ch + K[t] + W[t]) >>> 0, S0 = rr(a, 2) ^ rr(a, 13) ^ rr(a, 22), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) >>> 0; hh = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0; }
    [a, b, c, d, e, f, g, hh].forEach((v, j) => H[j] = (H[j] + v) >>> 0);
  }
  return H.map(v => v.toString(16).padStart(8, '0')).join('');
}
async function sha256(str) {
  const b = new TextEncoder().encode(str);
  if (window.crypto?.subtle) { try { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join(''); } catch {} }
  return sha256js(b);
}

/* ── persistencia local (IndexedDB). La app define:  let S = {...};  y opcionalmente  const KEYP = () => 'main';  ── */
const dbP = new Promise((ok, ko) => { const r = indexedDB.open(APP, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const kv = async (mode, fn) => { const d = await dbP; return new Promise((ok, ko) => { const tx = d.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = () => ok(q && q.result); tx.onerror = () => ko(tx.error); }); };
const _key = () => (typeof KEYP === 'function' ? KEYP() : 'main');
let _g;
function guarda() { clearTimeout(_g); _g = setTimeout(() => kv('readwrite', s => s.put(S, _key())).catch(() => toast(t('No se pudo guardar en el navegador (¿demasiado material?)'))), 500); }
/* guardado inmediato: úsalo justo después de pagar una llamada a la IA, para no perder el resultado si se cierra la pestaña */
const guardaYa = () => { clearTimeout(_g); return kv('readwrite', s => s.put(S, _key())).catch(() => toast(t('No se pudo guardar en el navegador'))); };
window.addEventListener('pagehide', () => { clearTimeout(_g); try { kv('readwrite', s => s.put(S, _key())); } catch {} });
async function cargaEstado(key = _key()) { try { const p = await kv('readonly', s => s.get(key)); return p || null; } catch { return null; } }

/* ── proveedores de IA con la clave de cada persona: OpenAI, Google Gemini, Anthropic Claude ──────────────
   Mensajes: [{role:'system'|'user'|'assistant', content: string | [{t:'text',v}, {t:'img',mime,data:'data:...'}]}]
   Uso:   const texto = await llm(msgs, {max: 2800});      const obj = await llmJSON(msgs, {max: 3500});
   Las claves viven solo en localStorage de este navegador. La clave de OpenAI es compartida por todo el catálogo ('ia_openai_key'). */
const PROV = {
  openai: {n: 'OpenAI', m: 'gpt-6-luna', k: 'ia_openai_key'},
  gemini: {n: 'Google Gemini', m: 'gemini-2.5-flash', k: APP + '_key_gemini'},
  anthropic: {n: 'Anthropic Claude', m: 'claude-haiku-4-5-20251001', k: APP + '_key_anthropic'}
};
const getProv = () => PROV[localStorage.getItem(APP + '_prov')] ? localStorage.getItem(APP + '_prov') : 'openai';
const getKey = (p = getProv()) => localStorage.getItem(PROV[p].k) || '';
const getMod = (p = getProv()) => localStorage.getItem(APP + '_model_' + p) || PROV[p].m;
const parseJ = tx => { tx = String(tx || '').trim().replace(/^```(?:json)?|```$/g, '').trim(); try { return JSON.parse(tx); } catch { const m = tx.match(/\{[\s\S]*\}/); if (m) try { return JSON.parse(m[0]); } catch {} } return null; };
const partes = c => typeof c === 'string' ? [{t: 'text', v: c}] : c;
function agrupa(msgs, rolA) { const o = []; for (const m of msgs.filter(m => m.role !== 'system')) { const r = m.role === 'assistant' ? rolA : 'user'; if (o.length && o.at(-1).role === r) o.at(-1).parts.push({t: 'text', v: '\n\n'}, ...partes(m.content)); else o.push({role: r, parts: [...partes(m.content)]}); } if (o.length && o[0].role !== 'user') o.unshift({role: 'user', parts: [{t: 'text', v: '.'}]}); return o; }
const sysDe = msgs => msgs.filter(m => m.role === 'system').map(m => typeof m.content === 'string' ? m.content : m.content.map(p => p.v || '').join('')).join('\n\n');
function httpErr(st, tx, pv, mod) {
  if (st === 401 || st === 403 || (pv === 'gemini' && st === 400 && /API key|API_KEY/i.test(tx))) return new Error(t('{0} no reconoce tu clave. Revísala en el botón «IA».', PROV[pv].n));
  if (st === 404 || /model_not_found|not found|does not exist/i.test(tx)) return new Error(t('Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».', mod));
  if (st === 429 && /quota|billing|credit|RESOURCE_EXHAUSTED/i.test(tx)) return new Error(t('Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.', PROV[pv].n));
  if (st === 400 && /image|vision|multimodal|modalit/i.test(tx)) return new Error(t('El modelo «{0}» no admite imágenes. Elige uno con visión.', mod));
  return new Error(`${PROV[pv].n} ${st}: ${String(tx).slice(0, 180)}`);
}
async function conReintentos(fn, pv) {
  for (let k = 0; k < 5; k++) {
    let r; try { r = await fn(); } catch { if (k >= 2) throw new Error(t('No hay conexión con {0}.', PROV[pv].n)); await sleep(1500); continue; }
    if (r.ok) return r;
    if (r.status === 429 || r.status >= 500) { const tx = await r.clone().text(); if (r.status === 429 && /quota|billing|credit/i.test(tx)) return r; await sleep(2 ** (k + 1) * 1000); continue; }
    return r;
  }
  throw new Error(t('{0} no responde ahora mismo. Inténtalo de nuevo en un momento.', PROV[pv].n));
}
async function llm(msgs, {json = false, max = 2800} = {}) {
  const pv = getProv(), key = getKey(pv), mod = getMod(pv);
  if (!key) throw new Error(t('Falta tu clave de IA. Pulsa el botón «IA», arriba.'));
  if (pv === 'openai') {
    /* los modelos nuevos rechazan max_tokens/temperature: se prueban variantes según el error */
    const razona = /^(gpt-[56]|o\d)/.test(mod), o = {json, reasoning: razona, comp: razona, temp: !razona};
    const mm = msgs.map(m => ({role: m.role, content: typeof m.content === 'string' ? m.content : m.content.map(p => p.t === 'text' ? {type: 'text', text: p.v} : {type: 'image_url', image_url: {url: p.data}})}));
    for (let k = 0; k < 6; k++) {
      const body = {model: mod, messages: mm};
      if (o.json) body.response_format = {type: 'json_object'};
      if (o.comp) body.max_completion_tokens = max * (o.reasoning ? 2 : 1); else body.max_tokens = max;
      if (o.reasoning) body.reasoning_effort = 'low';
      if (o.temp) body.temperature = 0.4;
      const r = await conReintentos(() => fetch('https://api.openai.com/v1/chat/completions', {method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + key}, body: JSON.stringify(body)}), pv);
      if (r.ok) return (await r.json()).choices?.[0]?.message?.content || '';
      const tx = await r.text();
      if (r.status === 400) {
        if (/reasoning_effort/i.test(tx) && o.reasoning) { o.reasoning = false; continue; }
        if (/max_completion_tokens/i.test(tx) && o.comp) { o.comp = false; continue; }
        if (/max_tokens/i.test(tx) && !o.comp) { o.comp = true; continue; }
        if (/temperature/i.test(tx) && o.temp) { o.temp = false; continue; }
        if (/response_format|json/i.test(tx) && o.json) { o.json = false; const u = mm.at(-1); if (typeof u.content === 'string') u.content += '\nResponde SOLO con JSON válido.'; else u.content.push({type: 'text', text: 'Responde SOLO con JSON válido.'}); continue; }
      }
      throw httpErr(r.status, tx, pv, mod);
    }
    throw new Error(t('OpenAI no responde ahora mismo.'));
  }
  if (pv === 'gemini') {
    const sys = sysDe(msgs), cont = agrupa(msgs, 'model').map(m => ({role: m.role, parts: m.parts.map(p => p.t === 'text' ? {text: p.v} : {inline_data: {mime_type: p.mime, data: p.data.split(',')[1]}})}));
    const body = {contents: cont, generationConfig: {maxOutputTokens: max, temperature: 0.4}};
    if (sys) body.systemInstruction = {parts: [{text: sys}]};
    if (json) body.generationConfig.responseMimeType = 'application/json';
    const r = await conReintentos(() => fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(mod)}:generateContent`, {method: 'POST', headers: {'Content-Type': 'application/json', 'x-goog-api-key': key}, body: JSON.stringify(body)}), pv);
    const tx = await r.text(); if (!r.ok) throw httpErr(r.status, tx, pv, mod);
    const j = JSON.parse(tx), txt = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    if (!txt && j.promptFeedback?.blockReason) throw new Error(t('El proveedor ha bloqueado la respuesta ({0}).', j.promptFeedback.blockReason));
    return txt;
  }
  const sys = sysDe(msgs), mm = agrupa(msgs, 'assistant').map(m => ({role: m.role, content: m.parts.map(p => p.t === 'text' ? {type: 'text', text: p.v} : {type: 'image', source: {type: 'base64', media_type: p.mime, data: p.data.split(',')[1]}})}));
  if (json) mm.at(-1).content.push({type: 'text', text: '\n\nResponde SOLO con un objeto JSON válido, sin texto alrededor.'});
  const r = await conReintentos(() => fetch('https://api.anthropic.com/v1/messages', {method: 'POST', headers: {'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'}, body: JSON.stringify({model: mod, max_tokens: max, system: sys, messages: mm})}), pv);
  const tx = await r.text(); if (!r.ok) throw httpErr(r.status, tx, pv, mod);
  return (JSON.parse(tx).content || []).filter(b => b.type === 'text').map(b => b.text).join('');
}
async function llmJSON(msgs, o = {}) { for (let k = 0; k < 2; k++) { const j = parseJ(await llm(msgs, {...o, json: true})); if (j && typeof j === 'object') return j; } throw new Error(t('La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.')); }
async function listaModelos(pv = getProv()) {
  const key = getKey(pv); if (!key) throw new Error(t('Primero pega tu clave.')); let r;
  try {
    if (pv === 'openai') r = await fetch('https://api.openai.com/v1/models', {headers: {Authorization: 'Bearer ' + key}});
    else if (pv === 'gemini') r = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=100', {headers: {'x-goog-api-key': key}});
    else r = await fetch('https://api.anthropic.com/v1/models?limit=100', {headers: {'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true'}});
  } catch { throw new Error(t('No hay conexión con {0}.', PROV[pv].n)); }
  const tx = await r.text(); if (!r.ok) throw httpErr(r.status, tx, pv, ''); const j = JSON.parse(tx);
  if (pv === 'openai') return (j.data || []).map(m => m.id).filter(id => /^(gpt-|o\d|chatgpt-)/.test(id) && !/(audio|realtime|transcribe|tts|image|embedding|moderation|search|instruct|whisper|dall|davinci|babbage|codex|computer-use)/i.test(id)).sort();
  if (pv === 'gemini') return (j.models || []).filter(m => (m.supportedGenerationMethods || []).includes('generateContent')).map(m => m.name.replace(/^models\//, '')).sort();
  return (j.data || []).map(m => m.id).sort();
}

/* ── verificación por código de lo que dice la IA, anonimización y Markdown seguro ──────────────────────────
   Principio: la IA propone, el código comprueba. Nunca muestres como hecho una cita, una cifra o un recuento
   que la IA afirme sin haberlo contrastado con el texto de origen. */

/* texto normalizado con mapa a las posiciones originales */
function normMap(s) {
  let n = ''; const map = []; let sp = true;
  for (let i = 0; i < s.length; i++) {
    const c = s[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/[\p{L}\p{N}]/u.test(c)) { for (const ch of c) { n += ch; map.push(i); } sp = false; }
    else if (!sp) { n += ' '; map.push(i); sp = true; }
  }
  return {n, map};
}
let _nm = null;
const nmat = mat => { if (!_nm || _nm.src !== mat) _nm = {src: mat, ...normMap(mat)}; return _nm; };
/* ¿aparece la cita (literal, ignorando mayúsculas, tildes y puntuación) en el material? */
function localiza(mat, cita, minLen = 12) { const q = norm(cita); if (q.length < minLen) return null; const m = nmat(mat), i = m.n.indexOf(q); return i < 0 ? null : [m.map[i], m.map[Math.min(i + q.length - 1, m.map.length - 1)]]; }
const esFiel = (mat, cita) => !!localiza(mat, cita);
/* extractos del material alrededor de las citas (para dar contexto sin enviar todo) */
function ventanas(mat, citas, rad = 700, tope = 4200) {
  const r = citas.map(c => localiza(mat, c)).filter(Boolean).map(([a, b]) => [Math.max(0, a - rad), Math.min(mat.length, b + rad)]).sort((x, y) => x[0] - y[0]), m = [];
  for (const v of r) { const l = m.at(-1); if (l && v[0] <= l[1]) l[1] = Math.max(l[1], v[1]); else m.push([...v]); }
  const t = m.map(([a, b]) => mat.slice(a, b).trim()).join('\n[…]\n'); return t.length > tope ? t.slice(0, tope) : t;
}
/* cifras que la IA menciona y no están en el material (ignora números pequeños) */
const numsDe = t => new Set((String(t).match(/\d+(?:[.,]\d+)?/g) || []).map(x => x.replace(',', '.')));
function numerosNuevos(texto, mat) { const m = numsDe(mat); return [...numsDe(texto)].filter(x => !m.has(x) && parseFloat(x) > 12); }

/* datos personales: se enmascaran antes de enviar nada a un proveedor externo */
const PII = [['CORREO', /[\w.+-]+@[\w-]+\.[\w.-]+/g], ['ID', /\b\d{8}[A-HJ-NP-TV-Z]\b|\b[XYZ]\d{7}[A-Z]\b/gi], ['TELÉFONO', /(?:\+\d{2}\s?)?\b[6-9]\d{2}[\s.-]?\d{3}[\s.-]?\d{3}\b/g]];
function scrub(txt, nombre = '') {
  let n = 0, t = String(txt ?? ''); PII.forEach(([tag, rx]) => { t = t.replace(rx, () => { n++; return `[${tag}]`; }); });
  const nm = new Set(norm(nombre).split(' ').filter(w => w.length >= 3));
  t = t.replace(/[\p{L}][\p{L}'’-]*/gu, w => nm.has(norm(w)) ? (n++, '[PERSONA]') : w);
  return {t, n};
}
const cuentaPII = txt => PII.reduce((n, [, rx]) => n + ((String(txt).match(rx) || []).length), 0);

/* Markdown mínimo y seguro (escapa antes de formatear) */
function md(s) {
  const inl = x => esc(x).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\n]+)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const out = []; let lst = null; const cierra = () => { if (lst) { out.push(`</${lst}>`); lst = null; } };
  for (const raw of String(s || '').split('\n')) {
    const l = raw.trimEnd(); let m; if (!l.trim()) { cierra(); continue; }
    if (m = l.match(/^#{1,4}\s+(.*)/)) { cierra(); out.push(`<h4>${inl(m[1])}</h4>`); continue; }
    if (m = l.match(/^\s*[-*•]\s+(.*)/)) { if (lst !== 'ul') { cierra(); out.push('<ul>'); lst = 'ul'; } out.push(`<li>${inl(m[1])}</li>`); continue; }
    if (m = l.match(/^\s*\d+[.)]\s+(.*)/)) { if (lst !== 'ol') { cierra(); out.push('<ol>'); lst = 'ol'; } out.push(`<li>${inl(m[1])}</li>`); continue; }
    cierra(); out.push(`<p>${inl(l)}</p>`);
  }
  cierra(); return out.join('');
}

/* ── navegación Forja: barra superior, stepper, barra inferior, ventanas, ayuda y ajustes de IA ─────────────
   La app define (en app.js; se leen al ejecutar, no al cargar el módulo) y llama a iniciaUI() al arrancar:
     const STEPS  = ['Inicio', 'Paso 1', ...];                   // etiquetas del stepper (la actual se muestra con nombre)
     const NAV    = [['Empezar',''], ['Siguiente: …','pista'], …]; // [texto del botón «siguiente», pista de la barra inferior] por pantalla
     const RENDER = {0: pintaInicio, 1: pintaX, …};               // funciones que pintan cada pantalla al entrar
     const GLOS   = [['Título','Texto'], …];                       // ayuda
   Idiomas: STEPS, NAV, GLOS y HUBS se escriben en español y se traducen con t() (módulo 65-i18n; diccionario I18N en src/i18n.js).
   Opcionales:  const CAN_NEXT = i => true|'mensaje';  // validación antes de avanzar
                const HUBS = ['Glosario', 'Progreso'];  // secciones fuera del recorrido lineal: pantallas con data-step = STEPS.length + k.
                // Al entrar en una sección el stepper muestra solo su nombre, la barra de progreso se vacía y «Atrás»/«Siguiente» vuelven al inicio. */
let step = 0;
const esHub = i => i >= STEPS.length;
function buildStepper() {
  if (esHub(step)) {
    const nombre = (typeof HUBS !== 'undefined' && HUBS[step - STEPS.length]) || '';
    $('stepper').innerHTML = `<button class="sdot" type="button" data-go="0" data-state="done"><span class="n">${ico('left')}</span><span class="lbl">${esc(t('Inicio'))}</span></button><span class="sline on"></span><button class="sdot" type="button" data-state="now" aria-current="page"><span class="n">${ico(typeof LOGO_ICON === 'string' ? LOGO_ICON : 'bulb')}</span><span class="lbl">${esc(t(nombre))}</span></button>`;
    $$('#stepper [data-go]').forEach(b => b.onclick = () => go(+b.dataset.go)); return;
  }
  $('stepper').innerHTML = STEPS.map((s, i) => `${i ? `<span class="sline${i <= step ? ' on' : ''}"></span>` : ''}<button class="sdot" type="button" data-go="${i}" data-state="${i < step ? 'done' : i === step ? 'now' : ''}" ${i === step ? 'aria-current="step"' : ''}><span class="n">${i < step ? ico('check') : i === 0 ? ico(typeof LOGO_ICON === 'string' ? LOGO_ICON : 'bulb') : i}</span><span class="lbl">${esc(t(s))}</span></button>`).join('');
  $$('#stepper [data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
}
function updateNav() { const N = NAV[step] || ['Volver al inicio', '']; $('navBack').classList.toggle('hidden', step === 0 || esHub(step)); $('navNextTxt').textContent = t(N[0]); $('navHint').textContent = N[1] ? t(N[1]) : ''; }
function go(i) {
  step = i; $$('.screen').forEach(s => s.classList.toggle('on', +s.dataset.step === i)); $('progBar').style.width = esHub(i) ? '0%' : (i / (STEPS.length - 1) * 100) + '%';
  (RENDER[i] || (() => {}))(); buildStepper(); updateNav(); window.scrollTo({top: 0, behavior: 'instant'});
}
$('goHome').onclick = () => go(0);
$('navBack').onclick = () => { if (step > 0) go(step - 1); };
$('navNext').onclick = () => { if (esHub(step)) return go(0); const ok = typeof CAN_NEXT === 'function' ? CAN_NEXT(step) : true; if (ok !== true && ok) return toast(ok); go(step === STEPS.length - 1 ? 0 : step + 1); };

/* ventanas modales (Escape y clic fuera cierran; data-close en el botón) */
const _cierres = {};   // id de modal → función a ejecutar al cerrar
$$('.modal').forEach(m => m.addEventListener('click', ev => { if (ev.target === m || ev.target.hasAttribute('data-close')) { m.classList.remove('on'); _cierres[m.id]?.(); } }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal.on').forEach(m => { m.classList.remove('on'); _cierres[m.id]?.(); }); });
/* Ajustes de IA. El modelo se elige en un <select> (no en <input list>: un <datalist> con el campo ya relleno solo muestra
   las opciones que coinciden con lo escrito, y la lista «no se carga» a ojos de la persona). «Otro modelo…» abre un campo libre. */
const OTRO_MODELO = '__otro';
function pintaModelos(pv = getProv()) {
  const sel = $('selModelo'); if (!sel) return;
  let ml = []; try { ml = JSON.parse(localStorage.getItem(APP + '_models_' + pv) || '[]'); } catch {}
  const act = getMod(pv), lista = [...new Set([act, ...ml, PROV[pv].m])].filter(Boolean);
  sel.innerHTML = lista.map(m => `<option value="${esc(m)}">${esc(m)}${m === act ? ' · ' + esc(t('actual')) : ''}${ml.length && !ml.includes(m) ? ' · ' + esc(t('no aparece en tu clave')) : ''}</option>`).join('')
    + `<option value="${OTRO_MODELO}">${esc(t('Otro modelo (escribirlo)…'))}</option>`;
  sel.value = act; $('modelo').value = act; $('modelo').hidden = true;
}
function cargaIA() { const pv = getProv(); $('selProv').value = pv; $('apiKey').value = getKey(pv); $('apiKey').placeholder = KPH[pv]; pintaModelos(pv); }
/* pide a la API del proveedor los modelos de ESA clave y los pone en el desplegable (silencio: sin mensaje si falta la clave) */
async function cargaModelos(silencio = false) {
  const st = $('iaEstado'), pv = getProv();
  if (!getKey(pv)) { if (!silencio) st.textContent = t('Primero pega tu clave.'); return []; }
  st.textContent = t('Cargando los modelos de tu clave…');
  try {
    const l = await listaModelos(pv); if (pv !== getProv()) return l;
    localStorage.setItem(APP + '_models_' + pv, JSON.stringify(l)); pintaModelos(pv);
    st.textContent = l.length ? t('{0} modelos disponibles en tu clave: elígelo en el desplegable.', l.length) : t('Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».');
    return l;
  } catch (e) { st.textContent = e.message; return []; }
}
const KPH = {openai: 'sk-proj-…', gemini: 'AIza…', anthropic: 'sk-ant-…'};
/* iniciaUI(): llámala UNA vez desde app.js, al final, justo antes de go(0). Enlaza la ayuda y los ajustes de IA.
   (No se hace al cargar el módulo porque GLOS y el resto de constantes de la app aún no existen en ese momento.) */
function iniciaUI() {
  if (typeof initI18n === 'function') initI18n();
  window.addEventListener('langchange', () => { if ($('btnHelp')) $('glos').innerHTML = (typeof GLOS !== 'undefined' ? GLOS : []).map(g => `<div><b>${esc(t(g[0]))}</b><span>${esc(t(g[1]))}</span></div>`).join(''); (RENDER[step] || (() => {}))(); buildStepper(); updateNav(); if ($('mIA') && $('mIA').classList.contains('on')) cargaIA(); });
  if ($('btnHelp')) { $('glos').innerHTML = (typeof GLOS !== 'undefined' ? GLOS : []).map(g => `<div><b>${esc(t(g[0]))}</b><span>${esc(t(g[1]))}</span></div>`).join(''); $('btnHelp').onclick = () => $('mHelp').classList.add('on'); }
  if ($('btnIA')) {
    const sinLista = () => { try { return !JSON.parse(localStorage.getItem(APP + '_models_' + getProv()) || '[]').length; } catch { return true; } };
    $('selProv').onchange = () => { localStorage.setItem(APP + '_prov', $('selProv').value); cargaIA(); if (getKey() && sinLista()) cargaModelos(true); };
    let _kt; $('apiKey').oninput = () => { const pv = getProv(); localStorage.setItem(PROV[pv].k, $('apiKey').value.trim()); localStorage.removeItem(APP + '_models_' + pv); clearTimeout(_kt); _kt = setTimeout(() => { if ($('apiKey').value.trim().length >= 20) cargaModelos(true); }, 900); };
    $('selModelo').onchange = () => { const v = $('selModelo').value; if (v === OTRO_MODELO) { $('modelo').hidden = false; $('modelo').value = ''; $('modelo').focus(); return; } $('modelo').hidden = true; localStorage.setItem(APP + '_model_' + getProv(), v); };
    $('modelo').oninput = () => localStorage.setItem(APP + '_model_' + getProv(), $('modelo').value.trim() || PROV[getProv()].m);
    $('modelo').onchange = () => pintaModelos();
    $('btnEye').onclick = () => { const k = $('apiKey'); k.type = k.type === 'password' ? 'text' : 'password'; };
    $('btnModelos').onclick = () => cargaModelos(false);
    $('btnIA').onclick = () => { cargaIA(); $('mIA').classList.add('on'); if (getKey() && sinLista()) cargaModelos(true); };
  }
}
/* ¿hay clave? si no, abre los ajustes de IA y avisa */
function pideClave() { if (getKey()) return true; if ($('mIA')) { cargaIA(); $('mIA').classList.add('on'); } toast(t('Pega tu clave de IA para continuar')); return false; }

/* ── idiomas: español (por defecto), inglés y portugués; opcionales: català, euskara y galego (app.json → langs) ─────────────────────────────────────────────────
   El español es el idioma de origen: está escrito en el HTML y en el JS. Las demás lenguas se traducen con diccionarios.
   Dos formas de marcar texto traducible (una sola función, t(), y un diccionario por idioma):
     · HTML estático:   <span data-i18n="clave">Texto en español</span>
                        <input data-i18n-attr="placeholder:clave;aria-label:otra" placeholder="…">
       En español se conserva el texto del HTML; en los demás idiomas se sustituye por I18N[lang][clave] (HTML de confianza: nunca metas
       datos de la persona en el diccionario). Envuelve en <span> solo el texto, no los iconos ni los botones enteros.
     · JavaScript:      t('Texto en español con {0} huecos', valor)   → la propia frase en español es la clave (estilo gettext)
                        t('msg.clave')                                → clave corta; su texto en español va en I18N.es['msg.clave']
   La app define (en src/i18n.js, se lee al ejecutar):   const I18N = {en: {…}, pt: {…}, es: {…solo claves cortas…}};
   Este módulo trae I18N_BASE con todo lo que ponen los módulos de Forja (errores de IA, ajustes, avisos); la app puede sobrescribirlo.
   build.py inyecta  const LANGS_ON = ["es","en","pt"]  desde app.json → langs  (con un solo idioma el selector no se muestra).
   Reglas que evitan fallos reales:
     · Guarda DATOS en el estado, no frases ya traducidas; traduce al pintar (si no, al cambiar de idioma quedan frases viejas).
     · Cada pantalla se repinta al cambiar de idioma (evento «langchange» → RENDER[step]).
     · A la IA se le pide el idioma con INSTR_IDIOMA(); las citas literales del material se copian en su idioma original. */
const LANGS = {es: 'Español', ca: 'Català', eu: 'Euskara', gl: 'Galego', en: 'English', pt: 'Português'};   // ca, eu y gl: opcionales (lenguas cooficiales de España)
const IA_LANG = {es: 'español', ca: 'català', eu: 'euskara (vasco)', gl: 'galego (gallego)', en: 'English', pt: 'português'};   // cómo se le nombra el idioma a la IA
const LOCALE = {es: 'es-ES', ca: 'ca-ES', eu: 'eu-ES', gl: 'gl-ES', en: 'en-GB', pt: 'pt-PT'};            // formatos de número y fecha
const langsOn = () => (typeof LANGS_ON !== 'undefined' ? LANGS_ON : ['es', 'en', 'pt']).filter(l => LANGS[l]);
let LANG = 'es', _D = null;
const locale = () => LOCALE[LANG] || 'es-ES';
const langIA = () => IA_LANG[LANG] || 'español';
/* frase para añadir a CADA prompt cuya respuesta ve la persona: la IA escribe en su idioma, pero ids, claves JSON y citas literales no se tocan */
const INSTR_IDIOMA = () => `Escribe todos los textos de tu respuesta (los valores de los campos JSON) en ${langIA()}. No traduzcas los nombres de las claves JSON, los identificadores ni las citas literales del material: cópialas en su idioma original, sin cambiar nada.`;

const I18N_BASE = {
  en: {
    'Inicio': 'Home', 'Ayuda': 'Help', 'IA': 'AI', 'Pasos': 'Steps', 'Atrás': 'Back', 'Siguiente': 'Next', 'Cerrar': 'Close', 'Cancelar': 'Cancel', 'Idioma': 'Language',
    'Volver al inicio': 'Back to the start', 'Inteligencia artificial': 'Artificial intelligence', 'Proveedor': 'Provider', 'Tu clave de API': 'Your API key', 'Ver': 'Show', 'Modelo': 'Model',
    'Ver los modelos de mi clave': 'Show the models available for my key',
    'f.ia.ayuda': 'The key is stored only in this browser and sent only to your provider. Each person uses their own key and pays for their own use. Choose an inexpensive model: this use does not need the most powerful one.',
    'Esto es lo que saldría hacia tu proveedor de IA': 'This is what would be sent to your AI provider',
    'f.envio.chk': 'I have reviewed the sample and confirm that it may leave my computer.',
    'Muestra del envío:': 'Sample of what is sent:', 'Realizada entre': 'Created by', 'Realizada por': 'Created by',
    'Cómo funciona': 'How it works', 'Dónde va cada cosa': 'Where everything goes',
    'Siempre en tu ordenador': 'Always on your computer', 'Sale hacia tu proveedor de IA': 'Sent to your AI provider',
    'No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.': "Could not load the {0} library. A content blocker or your institution's network may be preventing it; try another network or disable the blocker on this page.",
    'Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.': "Offline: an internet connection is needed to open this type of file the first time.",
    'No se pudo guardar en el navegador (¿demasiado material?)': 'Could not save in the browser (too much material?)', 'No se pudo guardar en el navegador': 'Could not save in the browser',
    '{0} no reconoce tu clave. Revísala en el botón «IA».': '{0} does not recognise your key. Check it with the “AI” button.',
    'Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».': 'Your key has no access to the model “{0}”. Choose another one with the “AI” button.',
    'Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.': 'Your {0} account has no balance or has reached its limit.',
    'El modelo «{0}» no admite imágenes. Elige uno con visión.': 'The model “{0}” does not accept images. Choose one with vision.',
    'No hay conexión con {0}.': 'No connection to {0}.', '{0} no responde ahora mismo. Inténtalo de nuevo en un momento.': '{0} is not responding right now. Please try again in a moment.',
    'Falta tu clave de IA. Pulsa el botón «IA», arriba.': 'Your AI key is missing. Press the “AI” button at the top.', 'OpenAI no responde ahora mismo.': 'OpenAI is not responding right now.',
    'El proveedor ha bloqueado la respuesta ({0}).': 'The provider blocked the response ({0}).',
    'La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.': 'The AI did not return a response in the expected format. Please try again.',
    'Primero pega tu clave.': 'Paste your key first.', '{0} modelos disponibles en tu clave; escribe o elige uno.': '{0} models available for your key; type or choose one.',
    'Pega tu clave de IA para continuar': 'Paste your AI key to continue',
    'El PowerPoint no tiene diapositivas': 'The PowerPoint has no slides', 'Formato no admitido (usa Word, PDF, PowerPoint, texto, imágenes, audio o vídeo)': 'Unsupported format (use Word, PDF, PowerPoint, text, images, audio or video)',
    '«{0}» pesa más de 600 MB: exporta solo el audio (MP3 o WAV) y súbelo en su lugar.': '“{0}” is larger than 600 MB: export only the audio (MP3 or WAV) and upload that instead.',
    'No se pudo leer el audio de «{0}». Prueba a exportarlo como MP3 o WAV.': 'Could not read the audio of “{0}”. Try exporting it as MP3 or WAV.',
    'Para transcribir necesitas una clave de OpenAI o de Gemini (Claude no transcribe audio). Añádela en el botón «IA».': 'To transcribe you need an OpenAI or Gemini key (Claude does not transcribe audio). Add it with the “AI” button.',
    'actual': "current",
    'no aparece en tu clave': "not available for your key",
    'Otro modelo (escribirlo)…': "Another model (type it)…",
    'Escribe el nombre exacto del modelo': "Type the exact model name",
    'Cargando los modelos de tu clave…': "Loading the models for your key…",
    '{0} modelos disponibles en tu clave: elígelo en el desplegable.': "{0} models available for your key: choose one from the drop-down list.",
    'Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».': "Your key returned no text models. Type the name with “Another model”."
  },
  pt: {
    'Inicio': 'Início', 'Ayuda': 'Ajuda', 'IA': 'IA', 'Pasos': 'Passos', 'Atrás': 'Voltar', 'Siguiente': 'Seguinte', 'Cerrar': 'Fechar', 'Cancelar': 'Cancelar', 'Idioma': 'Idioma',
    'Volver al inicio': 'Voltar ao início', 'Inteligencia artificial': 'Inteligência artificial', 'Proveedor': 'Fornecedor', 'Tu clave de API': 'A sua chave de API', 'Ver': 'Mostrar', 'Modelo': 'Modelo',
    'Ver los modelos de mi clave': 'Ver os modelos disponíveis na minha chave',
    'f.ia.ayuda': 'A chave é guardada apenas neste navegador e enviada apenas ao seu fornecedor. Cada pessoa usa a sua própria chave e paga a sua utilização. Escolha um modelo económico: esta utilização não precisa do mais potente.',
    'Esto es lo que saldría hacia tu proveedor de IA': 'Isto é o que seria enviado ao seu fornecedor de IA',
    'f.envio.chk': 'Revi a amostra e confirmo que pode sair do meu computador.',
    'Muestra del envío:': 'Amostra do que é enviado:', 'Realizada entre': 'Realizada por', 'Realizada por': 'Realizada por',
    'Cómo funciona': 'Como funciona', 'Dónde va cada cosa': 'Para onde vai cada coisa',
    'Siempre en tu ordenador': 'Sempre no seu computador', 'Sale hacia tu proveedor de IA': 'Enviado ao seu fornecedor de IA',
    'No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.': "Não foi possível carregar a biblioteca {0}. Um bloqueador ou a rede da sua instituição pode estar a impedi-la; experimente outra rede ou desative o bloqueador nesta página.",
    'Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.': "Sem ligação: é preciso internet para abrir este tipo de ficheiro pela primeira vez.",
    'No se pudo guardar en el navegador (¿demasiado material?)': 'Não foi possível guardar no navegador (demasiado material?)', 'No se pudo guardar en el navegador': 'Não foi possível guardar no navegador',
    '{0} no reconoce tu clave. Revísala en el botón «IA».': '{0} não reconhece a sua chave. Verifique-a no botão «IA».',
    'Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».': 'A sua chave não tem acesso ao modelo «{0}». Escolha outro no botão «IA».',
    'Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.': 'A sua conta {0} não tem saldo ou atingiu o limite.',
    'El modelo «{0}» no admite imágenes. Elige uno con visión.': 'O modelo «{0}» não aceita imagens. Escolha um com visão.',
    'No hay conexión con {0}.': 'Sem ligação a {0}.', '{0} no responde ahora mismo. Inténtalo de nuevo en un momento.': '{0} não está a responder neste momento. Tente novamente daqui a pouco.',
    'Falta tu clave de IA. Pulsa el botón «IA», arriba.': 'Falta a sua chave de IA. Prima o botão «IA», em cima.', 'OpenAI no responde ahora mismo.': 'A OpenAI não está a responder neste momento.',
    'El proveedor ha bloqueado la respuesta ({0}).': 'O fornecedor bloqueou a resposta ({0}).',
    'La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.': 'A IA não devolveu uma resposta no formato esperado. Tente novamente.',
    'Primero pega tu clave.': 'Cole primeiro a sua chave.', '{0} modelos disponibles en tu clave; escribe o elige uno.': '{0} modelos disponíveis na sua chave; escreva ou escolha um.',
    'Pega tu clave de IA para continuar': 'Cole a sua chave de IA para continuar',
    'El PowerPoint no tiene diapositivas': 'O PowerPoint não tem diapositivos', 'Formato no admitido (usa Word, PDF, PowerPoint, texto, imágenes, audio o vídeo)': 'Formato não suportado (use Word, PDF, PowerPoint, texto, imagens, áudio ou vídeo)',
    '«{0}» pesa más de 600 MB: exporta solo el audio (MP3 o WAV) y súbelo en su lugar.': '«{0}» tem mais de 600 MB: exporte apenas o áudio (MP3 ou WAV) e carregue-o em vez disso.',
    'No se pudo leer el audio de «{0}». Prueba a exportarlo como MP3 o WAV.': 'Não foi possível ler o áudio de «{0}». Tente exportá-lo como MP3 ou WAV.',
    'Para transcribir necesitas una clave de OpenAI o de Gemini (Claude no transcribe audio). Añádela en el botón «IA».': 'Para transcrever precisa de uma chave da OpenAI ou do Gemini (o Claude não transcreve áudio). Adicione-a no botão «IA».',
    'actual': "atual",
    'no aparece en tu clave': "não aparece na sua chave",
    'Otro modelo (escribirlo)…': "Outro modelo (escrevê-lo)…",
    'Escribe el nombre exacto del modelo': "Escreva o nome exato do modelo",
    'Cargando los modelos de tu clave…': "A carregar os modelos da sua chave…",
    '{0} modelos disponibles en tu clave: elígelo en el desplegable.': "{0} modelos disponíveis na sua chave: escolha-o na lista pendente.",
    'Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».': "A sua chave não devolveu nenhum modelo de texto. Escreva o nome com «Outro modelo»."
  },
  ca: {
    'Inicio': "Inici",
    'Ayuda': "Ajuda",
    'IA': "IA",
    'Pasos': "Passos",
    'Atrás': "Enrere",
    'Siguiente': "Següent",
    'Cerrar': "Tancar",
    'Cancelar': "Cancel·lar",
    'Idioma': "Idioma",
    'Volver al inicio': "Tornar a l’inici",
    'Inteligencia artificial': "Intel·ligència artificial",
    'Proveedor': "Proveïdor",
    'Tu clave de API': "La teva clau d’API",
    'Ver': "Veure",
    'Modelo': "Model",
    'Ver los modelos de mi clave': "Veure els models de la meva clau",
    'f.ia.ayuda': "La clau es desa només en aquest navegador i s’envia únicament al teu proveïdor. Cada persona fa servir la seva i paga el seu ús. Tria un model econòmic: aquest ús no necessita el més potent.",
    'Esto es lo que saldría hacia tu proveedor de IA': "Això és el que sortiria cap al teu proveïdor d’IA",
    'f.envio.chk': "He revisat la mostra i confirmo que pot sortir del meu ordinador.",
    'Muestra del envío:': "Mostra de l’enviament:",
    'Realizada entre': "Realitzada per",
    'Realizada por': "Realitzada per",
    'Cómo funciona': "Com funciona",
    'Dónde va cada cosa': "On va cada cosa",
    'Siempre en tu ordenador': "Sempre al teu ordinador",
    'Sale hacia tu proveedor de IA': "Surt cap al teu proveïdor d’IA",
    'No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.': "No s’ha pogut carregar la biblioteca {0}. Potser un bloquejador o la xarxa de la teua institució ho impedeix; prova una altra xarxa o desactiva el bloquejador en aquesta pàgina.",
    'Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.': "Sense connexió: cal internet per a obrir aquest tipus de fitxer la primera vegada.",
    'No se pudo guardar en el navegador (¿demasiado material?)': "No s’ha pogut desar al navegador (massa material?)",
    'No se pudo guardar en el navegador': "No s’ha pogut desar al navegador",
    '{0} no reconoce tu clave. Revísala en el botón «IA».': "{0} no reconeix la teva clau. Revisa-la al botó «IA».",
    'Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».': "La teva clau no té accés al model «{0}». Tria’n un altre al botó «IA».",
    'Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.': "El teu compte de {0} no té saldo o ha arribat al límit.",
    'El modelo «{0}» no admite imágenes. Elige uno con visión.': "El model «{0}» no admet imatges. Tria’n un amb visió.",
    'No hay conexión con {0}.': "No hi ha connexió amb {0}.",
    '{0} no responde ahora mismo. Inténtalo de nuevo en un momento.': "{0} no respon ara mateix. Torna-ho a provar d’aquí a un moment.",
    'Falta tu clave de IA. Pulsa el botón «IA», arriba.': "Falta la teva clau d’IA. Prem el botó «IA», a dalt.",
    'OpenAI no responde ahora mismo.': "OpenAI no respon ara mateix.",
    'El proveedor ha bloqueado la respuesta ({0}).': "El proveïdor ha bloquejat la resposta ({0}).",
    'La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.': "La IA no ha retornat una resposta amb el format esperat. Torna-ho a provar.",
    'Primero pega tu clave.': "Primer enganxa la teva clau.",
    '{0} modelos disponibles en tu clave; escribe o elige uno.': "{0} models disponibles amb la teva clau; escriu-ne o tria’n un.",
    'Pega tu clave de IA para continuar': "Enganxa la teva clau d’IA per continuar",
    'El PowerPoint no tiene diapositivas': "El PowerPoint no té diapositives",
    'Formato no admitido (usa Word, PDF, PowerPoint, texto, imágenes, audio o vídeo)': "Format no admès (fes servir Word, PDF, PowerPoint, text, imatges, àudio o vídeo)",
    '«{0}» pesa más de 600 MB: exporta solo el audio (MP3 o WAV) y súbelo en su lugar.': "«{0}» pesa més de 600 MB: exporta només l’àudio (MP3 o WAV) i puja’l en lloc seu.",
    'No se pudo leer el audio de «{0}». Prueba a exportarlo como MP3 o WAV.': "No s’ha pogut llegir l’àudio de «{0}». Prova d’exportar-lo com a MP3 o WAV.",
    'Para transcribir necesitas una clave de OpenAI o de Gemini (Claude no transcribe audio). Añádela en el botón «IA».': "Per transcriure necessites una clau d’OpenAI o de Gemini (Claude no transcriu àudio). Afegeix-la al botó «IA».",
    'actual': "actual",
    'no aparece en tu clave': "no apareix a la teva clau",
    'Otro modelo (escribirlo)…': "Un altre model (escriure’l)…",
    'Escribe el nombre exacto del modelo': "Escriu el nom exacte del model",
    'Cargando los modelos de tu clave…': "Carregant els models de la teva clau…",
    '{0} modelos disponibles en tu clave: elígelo en el desplegable.': "{0} models disponibles amb la teva clau: tria’l al desplegable.",
    'Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».': "La teva clau no ha retornat cap model de text. Escriu el nom amb «Un altre model»."
  },
  eu: {
    'Inicio': "Hasiera",
    'Ayuda': "Laguntza",
    'IA': "AA",
    'Pasos': "Urratsak",
    'Atrás': "Atzera",
    'Siguiente': "Hurrengoa",
    'Cerrar': "Itxi",
    'Cancelar': "Utzi",
    'Idioma': "Hizkuntza",
    'Volver al inicio': "Hasierara itzuli",
    'Inteligencia artificial': "Adimen artifiziala",
    'Proveedor': "Hornitzailea",
    'Tu clave de API': "Zure API gakoa",
    'Ver': "Ikusi",
    'Modelo': "Eredua",
    'Ver los modelos de mi clave': "Nire gakoaren ereduak ikusi",
    'f.ia.ayuda': "Gakoa nabigatzaile honetan bakarrik gordetzen da eta zure hornitzaileari bakarrik bidaltzen zaio. Pertsona bakoitzak berea erabiltzen du eta bere erabilera ordaintzen du. Aukeratu eredu merke bat: erabilera honek ez du ahaltsuena behar.",
    'Esto es lo que saldría hacia tu proveedor de IA': "Hau bidaliko litzateke zure AA hornitzailera",
    'f.envio.chk': "Lagina berrikusi dut eta baieztatzen dut nire ordenagailutik atera daitekeela.",
    'Muestra del envío:': "Bidalketaren lagina:",
    'Realizada entre': "Egileak",
    'Realizada por': "Egilea",
    'Cómo funciona': "Nola dabilen",
    'Dónde va cada cosa': "Non dagoen bakoitza",
    'Siempre en tu ordenador': "Beti zure ordenagailuan",
    'Sale hacia tu proveedor de IA': "Zure AA hornitzailera bidaltzen da",
    'No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.': "Ezin izan da {0} liburutegia kargatu. Agian blokeatzaile batek edo zure erakundearen sareak eragozten du; probatu beste sare bat edo desaktibatu blokeatzailea orri honetan.",
    'Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.': "Konexiorik gabe: internet behar da fitxategi mota hau lehen aldiz irekitzeko.",
    'No se pudo guardar en el navegador (¿demasiado material?)': "Ezin izan da nabigatzailean gorde (material gehiegi?)",
    'No se pudo guardar en el navegador': "Ezin izan da nabigatzailean gorde",
    '{0} no reconoce tu clave. Revísala en el botón «IA».': "{0}k ez du zure gakoa ezagutzen. Egiaztatu «AA» botoian.",
    'Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».': "Zure gakoak ez du «{0}» eredurako sarbiderik. Aukeratu beste bat «AA» botoian.",
    'Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.': "Zure {0} kontuak ez du saldorik edo mugara iritsi da.",
    'El modelo «{0}» no admite imágenes. Elige uno con visión.': "«{0}» ereduak ez du irudirik onartzen. Aukeratu ikusmena duen bat.",
    'No hay conexión con {0}.': "Ez dago konexiorik {0}-rekin.",
    '{0} no responde ahora mismo. Inténtalo de nuevo en un momento.': "{0}k ez du erantzuten oraintxe. Saiatu berriro geroxeago.",
    'Falta tu clave de IA. Pulsa el botón «IA», arriba.': "Zure AA gakoa falta da. Sakatu goiko «AA» botoia.",
    'OpenAI no responde ahora mismo.': "OpenAIk ez du erantzuten oraintxe.",
    'El proveedor ha bloqueado la respuesta ({0}).': "Hornitzaileak erantzuna blokeatu du ({0}).",
    'La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.': "AAk ez du espero zen formatuko erantzunik itzuli. Saiatu berriro.",
    'Primero pega tu clave.': "Lehenik itsatsi zure gakoa.",
    '{0} modelos disponibles en tu clave; escribe o elige uno.': "{0} eredu daude erabilgarri zure gakoarekin; idatzi edo aukeratu bat.",
    'Pega tu clave de IA para continuar': "Itsatsi zure AA gakoa jarraitzeko",
    'El PowerPoint no tiene diapositivas': "PowerPointak ez du diapositibarik",
    'Formato no admitido (usa Word, PDF, PowerPoint, texto, imágenes, audio o vídeo)': "Formatu onartezina (erabili Word, PDF, PowerPoint, testua, irudiak, audioa edo bideoa)",
    '«{0}» pesa más de 600 MB: exporta solo el audio (MP3 o WAV) y súbelo en su lugar.': "«{0}»k 600 MB baino gehiago ditu: esportatu audioa bakarrik (MP3 edo WAV) eta igo hori.",
    'No se pudo leer el audio de «{0}». Prueba a exportarlo como MP3 o WAV.': "Ezin izan da «{0}»ren audioa irakurri. Saiatu MP3 edo WAV gisa esportatzen.",
    'Para transcribir necesitas una clave de OpenAI o de Gemini (Claude no transcribe audio). Añádela en el botón «IA».': "Transkribatzeko OpenAI edo Gemini gako bat behar duzu (Claudek ez du audiorik transkribatzen). Gehitu «AA» botoian.",
    'actual': "oraingoa",
    'no aparece en tu clave': "ez dago zure gakoan",
    'Otro modelo (escribirlo)…': "Beste eredu bat (idatzi)…",
    'Escribe el nombre exacto del modelo': "Idatzi ereduaren izen zehatza",
    'Cargando los modelos de tu clave…': "Zure gakoaren ereduak kargatzen…",
    '{0} modelos disponibles en tu clave: elígelo en el desplegable.': "{0} eredu daude zure gakoarekin: aukeratu zabaltzen den zerrendan.",
    'Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».': "Zure gakoak ez du testu-eredurik itzuli. Idatzi izena «Beste eredu bat» aukerarekin."
  },
  gl: {
    'Inicio': "Inicio",
    'Ayuda': "Axuda",
    'IA': "IA",
    'Pasos': "Pasos",
    'Atrás': "Atrás",
    'Siguiente': "Seguinte",
    'Cerrar': "Pechar",
    'Cancelar': "Cancelar",
    'Idioma': "Idioma",
    'Volver al inicio': "Volver ao inicio",
    'Inteligencia artificial': "Intelixencia artificial",
    'Proveedor': "Provedor",
    'Tu clave de API': "A túa clave de API",
    'Ver': "Ver",
    'Modelo': "Modelo",
    'Ver los modelos de mi clave': "Ver os modelos da miña clave",
    'f.ia.ayuda': "A clave gárdase só neste navegador e envíase unicamente ao teu provedor. Cada persoa usa a súa e paga o seu uso. Escolle un modelo económico: este uso non precisa o máis potente.",
    'Esto es lo que saldría hacia tu proveedor de IA': "Isto é o que sairía cara ao teu provedor de IA",
    'f.envio.chk': "Revisei a mostra e confirmo que pode saír do meu ordenador.",
    'Muestra del envío:': "Mostra do envío:",
    'Realizada entre': "Realizada por",
    'Realizada por': "Realizada por",
    'Cómo funciona': "Como funciona",
    'Dónde va cada cosa': "Onde vai cada cousa",
    'Siempre en tu ordenador': "Sempre no teu ordenador",
    'Sale hacia tu proveedor de IA': "Sae cara ao teu provedor de IA",
    'No se pudo cargar la librería {0}. Puede que un bloqueador o la red de tu institución la impida; prueba otra red o desactiva el bloqueador en esta página.': "Non se puido cargar a biblioteca {0}. Quizais un bloqueador ou a rede da túa institución o impida; proba outra rede ou desactiva o bloqueador nesta páxina.",
    'Sin conexión: hace falta internet para abrir este tipo de fichero la primera vez.': "Sen conexión: cómpre internet para abrir este tipo de ficheiro a primeira vez.",
    'No se pudo guardar en el navegador (¿demasiado material?)': "Non se puido gardar no navegador (demasiado material?)",
    'No se pudo guardar en el navegador': "Non se puido gardar no navegador",
    '{0} no reconoce tu clave. Revísala en el botón «IA».': "{0} non recoñece a túa clave. Revísaa no botón «IA».",
    'Tu clave no tiene acceso al modelo «{0}». Elige otro en el botón «IA».': "A túa clave non ten acceso ao modelo «{0}». Escolle outro no botón «IA».",
    'Tu cuenta de {0} no tiene saldo o ha alcanzado su límite.': "A túa conta de {0} non ten saldo ou alcanzou o seu límite.",
    'El modelo «{0}» no admite imágenes. Elige uno con visión.': "O modelo «{0}» non admite imaxes. Escolle un con visión.",
    'No hay conexión con {0}.': "Non hai conexión con {0}.",
    '{0} no responde ahora mismo. Inténtalo de nuevo en un momento.': "{0} non responde agora mesmo. Ténteo de novo nun momento.",
    'Falta tu clave de IA. Pulsa el botón «IA», arriba.': "Falta a túa clave de IA. Preme o botón «IA», arriba.",
    'OpenAI no responde ahora mismo.': "OpenAI non responde agora mesmo.",
    'El proveedor ha bloqueado la respuesta ({0}).': "O provedor bloqueou a resposta ({0}).",
    'La IA no devolvió una respuesta con el formato esperado. Inténtalo de nuevo.': "A IA non devolveu unha resposta co formato esperado. Ténteo de novo.",
    'Primero pega tu clave.': "Primeiro pega a túa clave.",
    '{0} modelos disponibles en tu clave; escribe o elige uno.': "{0} modelos dispoñibles na túa clave; escribe ou escolle un.",
    'Pega tu clave de IA para continuar': "Pega a túa clave de IA para continuar",
    'El PowerPoint no tiene diapositivas': "O PowerPoint non ten diapositivas",
    'Formato no admitido (usa Word, PDF, PowerPoint, texto, imágenes, audio o vídeo)': "Formato non admitido (usa Word, PDF, PowerPoint, texto, imaxes, audio ou vídeo)",
    '«{0}» pesa más de 600 MB: exporta solo el audio (MP3 o WAV) y súbelo en su lugar.': "«{0}» pesa máis de 600 MB: exporta só o audio (MP3 ou WAV) e súbeo no seu lugar.",
    'No se pudo leer el audio de «{0}». Prueba a exportarlo como MP3 o WAV.': "Non se puido ler o audio de «{0}». Proba a exportalo como MP3 ou WAV.",
    'Para transcribir necesitas una clave de OpenAI o de Gemini (Claude no transcribe audio). Añádela en el botón «IA».': "Para transcribir precisas unha clave de OpenAI ou de Gemini (Claude non transcribe audio). Engádea no botón «IA».",
    'actual': "actual",
    'no aparece en tu clave': "non aparece na túa clave",
    'Otro modelo (escribirlo)…': "Outro modelo (escribilo)…",
    'Escribe el nombre exacto del modelo': "Escribe o nome exacto do modelo",
    'Cargando los modelos de tu clave…': "Cargando os modelos da túa clave…",
    '{0} modelos disponibles en tu clave: elígelo en el desplegable.': "{0} modelos dispoñibles na túa clave: escólleo no despregable.",
    'Tu clave no devolvió ningún modelo de texto. Escribe el nombre con «Otro modelo».': "A túa clave non devolveu ningún modelo de texto. Escribe o nome con «Outro modelo»."
  }
};

const _dict = l => ({...(I18N_BASE[l] || {}), ...((typeof I18N !== 'undefined' && I18N && I18N[l]) || {})});
const D = () => _D || (_D = _dict(LANG));
/* t(clave, ...args): traduce y rellena {0}, {1}…  Si falta la traducción devuelve el español (la clave o I18N.es[clave]): nunca texto vacío. */
function t(k, ...a) {
  let s = D()[k];
  if (s === undefined && typeof I18N !== 'undefined' && I18N && I18N.es) s = I18N.es[k];
  if (s === undefined) s = k;
  return a.length ? String(s).replace(/\{(\d+)\}/g, (m, i) => a[+i] ?? m) : String(s);
}
function applyI18n(root = document) {
  document.documentElement.lang = LANG;
  root.querySelectorAll('[data-i18n]').forEach(el => {
    if (el._es === undefined) el._es = el.innerHTML;                       // el español original, tal como está en el HTML
    const v = LANG === 'es' ? undefined : D()[el.dataset.i18n];
    el.innerHTML = v !== undefined ? v : el._es;
  });
  root.querySelectorAll('[data-i18n-attr]').forEach(el => {
    el._esA = el._esA || {};
    el.dataset.i18nAttr.split(';').forEach(par => {
      const [at, k] = par.split(':').map(x => x.trim()); if (!at || !k) return;
      if (!(at in el._esA)) el._esA[at] = el.getAttribute(at) ?? '';
      const v = LANG === 'es' ? undefined : D()[k]; el.setAttribute(at, v !== undefined ? v : el._esA[at]);
    });
  });
  if (applyI18n._tit === undefined) applyI18n._tit = document.title;
  const tit = LANG === 'es' ? undefined : D()['title']; document.title = tit !== undefined ? tit : applyI18n._tit;
}
function setLang(l) {
  if (!langsOn().includes(l)) l = langsOn()[0];
  LANG = l; _D = null; try { localStorage.setItem(APP + '_lang', l); } catch {}
  applyI18n(); const s = $('selLang'); if (s) s.value = l;
  window.dispatchEvent(new CustomEvent('langchange', {detail: l}));
}
/* llamada UNA vez desde iniciaUI(). Orden de preferencia: ?lang=xx en la URL (para compartir enlaces) → elección guardada → español. */
function initI18n() {
  let l = 'es'; try { l = localStorage.getItem(APP + '_lang') || 'es'; } catch {}
  const q = new URLSearchParams(location.search).get('lang'); if (q) l = q;
  LANG = langsOn().includes(l) ? l : 'es'; _D = null;
  const sel = $('selLang');
  if (sel) { sel.innerHTML = langsOn().map(x => `<option value="${x}">${LANGS[x]}</option>`).join(''); sel.value = LANG; sel.onchange = () => setLang(sel.value); }
  if (langsOn().length < 2 && $('langBox')) $('langBox').remove();
  applyI18n();
}
/* Para las pruebas: claves del HTML, pasos, botones y glosario que no tienen traducción en algún idioma activo ([] = completo). */
function i18nFaltan() {
  const keys = new Set(), lit = [];
  document.querySelectorAll('[data-i18n]').forEach(el => keys.add(el.dataset.i18n));
  document.querySelectorAll('[data-i18n-attr]').forEach(el => el.dataset.i18nAttr.split(';').forEach(p => { const k = (p.split(':')[1] || '').trim(); if (k) keys.add(k); }));
  if (typeof STEPS !== 'undefined') lit.push(...STEPS);
  if (typeof NAV !== 'undefined') NAV.forEach(n => lit.push(n[0], n[1]));
  if (typeof GLOS !== 'undefined') GLOS.forEach(g => lit.push(g[0], g[1]));
  if (typeof HUBS !== 'undefined') lit.push(...HUBS);
  const out = [];
  langsOn().filter(l => l !== 'es').forEach(l => { const d = _dict(l); [...keys, ...lit.filter(Boolean)].forEach(k => { if (d[k] === undefined) out.push(l + ': ' + String(k).slice(0, 60)); }); });
  return out;
}

/* ── salidas: Word, ZIP y CSV SIN LIBRERÍAS EXTERNAS ─────────────────────────────────────────────────────────
   Antes se cargaban docx y JSZip desde cdnjs al pulsar «Descargar»: si la URL de cdnjs cambiaba, si había un
   bloqueador, un proxy de la universidad o no había red, salía «No se pudo cargar una librería: ¿hay conexión?».
   Ahora el .docx y el .zip se escriben aquí mismo (Office Open XML + ZIP), funcionan sin conexión, con file:// y
   con cualquier CSP. No toques esto para volver a usar window.docx: si una app necesita algo que wordDeMarkdown
   no hace, amplía este escritor (párrafos, tablas, estilos), no añadas una dependencia de red. */

/* ZIP: crc32 + cabeceras locales y directorio central. Comprime con deflate-raw si el navegador lo permite
   (CompressionStream); si no, guarda sin comprimir (método 0), que Word y cualquier descompresor leen igual. */
const _CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = _CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
async function _bytes(c) {
  if (c instanceof Uint8Array) return c;
  if (c instanceof ArrayBuffer) return new Uint8Array(c);
  if (ArrayBuffer.isView(c)) return new Uint8Array(c.buffer, c.byteOffset, c.byteLength);
  if (c instanceof Blob) return new Uint8Array(await c.arrayBuffer());
  return new TextEncoder().encode(String(c ?? ''));
}
async function _deflate(b) {
  if (typeof CompressionStream !== 'function' || b.length < 200) return null;
  try { return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch { return null; }
}
async function zipBytes(ficheros, {comprimir = true} = {}) {
  const d = new Date(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), dt = ((Math.max(d.getFullYear(), 1980) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const loc = [], cen = []; let off = 0;
  for (const [nombre, cont] of Object.entries(ficheros)) {
    const nm = new TextEncoder().encode(nombre), raw = await _bytes(cont), crc = crc32(raw);
    const def = comprimir ? await _deflate(raw) : null, usa = def && def.length < raw.length, dat = usa ? def : raw, met = usa ? 8 : 0;
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, met, true); h.setUint16(10, tm, true); h.setUint16(12, dt, true);
    h.setUint32(14, crc, true); h.setUint32(18, dat.length, true); h.setUint32(22, raw.length, true); h.setUint16(26, nm.length, true); h.setUint16(28, 0, true);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, met, true); c.setUint16(12, tm, true); c.setUint16(14, dt, true);
    c.setUint32(16, crc, true); c.setUint32(20, dat.length, true); c.setUint32(24, raw.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    loc.push(new Uint8Array(h.buffer), nm, dat); cen.push(new Uint8Array(c.buffer), nm);
    off += 30 + nm.length + dat.length;
  }
  const tamCen = cen.reduce((s, x) => s + x.length, 0), n = Object.keys(ficheros).length, e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, n, true); e.setUint16(10, n, true); e.setUint32(12, tamCen, true); e.setUint32(16, off, true);
  return new Blob([...loc, ...cen, new Uint8Array(e.buffer)]);
}
/* zipDe({'nombre.ext': Blob|string|Uint8Array|ArrayBuffer, …}) → Blob .zip  (misma firma que la versión con JSZip) */
async function zipDe(ficheros) { const b = await zipBytes(ficheros); return new Blob([b], {type: 'application/zip'}); }

/* Word (.docx) escrito a mano: Office Open XML mínimo, válido para Word, LibreOffice, Pages y Google Docs. */
const _x = s => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
/* un «run» de texto: {text, b, i, col, s (medios puntos; null = el del estilo), font (null = el del estilo)} */
function wRun({text = '', b, i, col, s = 22, font = 'Arial'} = {}) {
  const pr = `<w:rPr>${font ? `<w:rFonts w:ascii="${font}" w:hAnsi="${font}" w:cs="${font}"/>` : ''}${b ? '<w:b/>' : ''}${i ? '<w:i/>' : ''}${col ? `<w:color w:val="${col}"/>` : ''}${s ? `<w:sz w:val="${s}"/><w:szCs w:val="${s}"/>` : ''}</w:rPr>`;   // s/font = null → los del estilo
  return String(text).split('\n').map((l, k) => (k ? '<w:br/>' : '') + `<w:t xml:space="preserve">${_x(l)}</w:t>`).map(t => `<w:r>${pr}${t}</w:r>`).join('');
}
/* **negrita**, *cursiva* y `código` en línea → runs */
function wInline(tx, base = {}) {   // base.b pone todo en negrita (cabeceras de tabla)
  return String(tx).split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)/).filter(Boolean).map(p =>
    p.startsWith('**') ? wRun({...base, text: p.slice(2, -2), b: true}) :
    p.startsWith('`') ? wRun({...base, text: p.slice(1, -1), font: 'Consolas'}) :
    /^\*[^*\s]/.test(p) && p.endsWith('*') && p.length > 2 ? wRun({...base, text: p.slice(1, -1), i: true}) :
    wRun({...base, text: p})).join('');
}
/* un párrafo: o = {h (1-3 → Título 1-3), c (centrado), after (twips), ind (sangría, twips), plain, s, b, i, col} */
function wPara(tx, o = {}) {
  const ppr = (o.h ? `<w:pStyle w:val="Heading${o.h}"/>` : '') + `<w:spacing w:after="${o.after ?? 110}"/>` + (o.ind ? `<w:ind w:left="${o.ind}" w:hanging="${o.hang ?? 0}"/>` : '') + (o.c ? '<w:jc w:val="center"/>' : '');
  const s = o.h ? null : o.s;   // los títulos toman tamaño y color de su estilo (Heading1-3)
  const runs = o.plain ? wRun({text: tx, s, b: o.b, i: o.i, col: o.col}) : wInline(tx, {s, i: o.i, col: o.col});
  return `<w:p><w:pPr>${ppr}</w:pPr>${runs}</w:p>`;
}
/* tabla a partir de filas de celdas (la primera, cabecera en negrita) */
function wTabla(filas) {
  const nc = Math.max(...filas.map(f => f.length)), w = Math.floor(9000 / nc), bd = '<w:top w:val="single" w:sz="4" w:color="BFC9D4"/><w:left w:val="single" w:sz="4" w:color="BFC9D4"/><w:bottom w:val="single" w:sz="4" w:color="BFC9D4"/><w:right w:val="single" w:sz="4" w:color="BFC9D4"/><w:insideH w:val="single" w:sz="4" w:color="BFC9D4"/><w:insideV w:val="single" w:sz="4" w:color="BFC9D4"/>';
  const fila = (f, cab) => '<w:tr>' + Array.from({length: nc}, (_, j) => `<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${cab ? '<w:shd w:val="clear" w:color="auto" w:fill="EEF2F6"/>' : ''}</w:tcPr><w:p><w:pPr><w:spacing w:after="40"/></w:pPr>${wInline(f[j] ?? '', {s: 20, b: cab})}</w:p></w:tc>`).join('') + '</w:tr>';
  return `<w:tbl><w:tblPr><w:tblW w:w="${w * nc}" w:type="dxa"/><w:tblBorders>${bd}</w:tblBorders><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${('<w:gridCol w:w="' + w + '"/>').repeat(nc)}</w:tblGrid>${filas.map((f, k) => fila(f, k === 0)).join('')}</w:tbl><w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>`;
}
/* wordDeXml(cuerpoXml, {creador, titulo}) → Blob .docx   (para apps que montan su propio cuerpo con wPara/wTabla) */
async function wordDeXml(cuerpo, {creador = '', titulo = ''} = {}) {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const hs = [[1, 32, '0F2237'], [2, 26, '0F2237'], [3, 23, '33475B']].map(([n, s, col]) => `<w:style w:type="paragraph" w:styleId="Heading${n}"><w:name w:val="heading ${n}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:uiPriority w:val="9"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="${n === 1 ? 280 : 200}" w:after="100"/><w:outlineLvl w:val="${n - 1}"/></w:pPr><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:b/><w:color w:val="${col}"/><w:sz w:val="${s}"/><w:szCs w:val="${s}"/></w:rPr></w:style>`).join('');
  const lang = typeof LANG === 'string' ? ({es: 'es-ES', ca: 'ca-ES', eu: 'eu-ES', gl: 'gl-ES', en: 'en-GB', pt: 'pt-PT'}[LANG] || 'es-ES') : 'es-ES';
  const ahora = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  return new Blob([await zipBytes({
    '[Content_Types].xml': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>',
    '_rels/.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>',
    'docProps/core.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${_x(titulo)}</dc:title><dc:creator>${_x(creador)}</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${ahora}</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">${ahora}</dcterms:modified></cp:coreProperties>`,
    'word/_rels/document.xml.rels': '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
    'word/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="${lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="110" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>${hs}</w:styles>`,
    'word/document.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${W}><w:body>${cuerpo}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1418" w:right="1418" w:bottom="1418" w:left="1418" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr></w:body></w:document>`
  })], {type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'});
}
/* wordDeMarkdown(md, {titulo, subtitulo, pie, kicker}) → Blob .docx
   Convierte #/##/### encabezados, listas, tablas Markdown (| a | b |), **negritas**, *cursivas* y `código`. */
async function wordDeMarkdown(md, {titulo = '', subtitulo = '', pie = '', kicker = ''} = {}) {
  const k = [];
  if (kicker) k.push(wPara(String(kicker).toUpperCase(), {c: true, b: true, col: 'E4572E', s: 20, plain: true}));
  if (titulo) k.push(wPara(titulo, {c: true, b: true, s: 32, plain: true}));
  if (subtitulo) k.push(wPara(subtitulo, {c: true, col: '5D7691', s: 20, after: 260, plain: true}));
  const lineas = String(md ?? '').replace(/\r\n?/g, '\n').split('\n'); let tabla = [];
  const cierraTabla = () => { if (tabla.length) { k.push(wTabla(tabla)); tabla = []; } };
  for (const l of lineas) {
    const t = l.trimEnd(); let m;
    if (/^\s*\|.*\|\s*$/.test(t)) { if (!/^\s*\|[\s:|-]+\|\s*$/.test(t)) tabla.push(t.trim().slice(1, -1).split('|').map(c => c.trim())); continue; }
    cierraTabla(); if (!t.trim() || /^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(t)) continue;
    if (m = t.match(/^(#{1,6})\s+(.*)/)) k.push(wPara(m[2], {h: Math.min(m[1].length, 3)}));
    else if (m = t.match(/^(\s*)[-*•]\s+(.*)/)) k.push(wPara('•\t' + m[2], {ind: 360 + Math.min(m[1].length, 8) * 90, hang: 240, after: 60}));
    else if (m = t.match(/^(\s*)(\d+[.)])\s+(.*)/)) k.push(wPara(m[2] + '\t' + m[3], {ind: 400 + Math.min(m[1].length, 8) * 90, hang: 320, after: 60}));
    else if (m = t.match(/^>\s?(.*)/)) k.push(wPara(m[1], {ind: 360, i: true, col: '5D7691'}));
    else k.push(wPara(t));
  }
  cierraTabla();
  if (pie) k.push(wPara(pie, {i: true, s: 16, col: '8899AA', plain: true}));
  const app = typeof APP_NAME === 'string' ? APP_NAME : (typeof APP === 'string' ? APP : '');
  return wordDeXml(k.join(''), {creador: app, titulo: titulo || app});
}
/* csv con BOM, separador «;» (Excel en español) y comillas escapadas */
const csvq = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csvDe = (cab, filas) => '\ufeff' + [cab, ...filas].map(f => f.map(csvq).join(';')).join('\r\n');

/* ══ Diccionarios de la app (español = idioma de origen, ya está en el HTML y en el JS). Generado a partir de las frases de la interfaz; el contenido clínico (preguntas, casos, esquemas) está en español y lleva su propia revisión. ══ */
const I18N = {
  en: {
    'title': "DiseccIA · Practice for Human Anatomy I",
    'hero.eyebrow': "Human Anatomy I (1021) · Medicine degree · Miguel Hernández University of Elche", 'hero.h1': "Practise anatomy <em>before you enter the dissection room</em>", 'hero.lede': "Spaced review of anatomical nomenclature, orientation and embryology; recognition of structures in unlabelled sections; and anatomo-functional cases with graded hints. Everything works without an AI key and without grades: the AI only explains.",
    "s.empezar": "Start",
    "s.ejemplo": "Try one question",
    "rev.aviso": "Version pending review by the course lead",
    "s.j1b": "Spaced review",
    "s.j1s": "Questions on nomenclature, orientation and embryology; the route explains why each one is next.",
    "s.j2b": "Unlabelled images",
    "s.j2s": "Recognise structures in schematic sections, by region, and check your answer.",
    "s.j3b": "Cases with hints",
    "s.j3s": "Anatomo-functional cases with graded hints that do not give you the solution.",
    "s.zl": "<li>Your answers and progress, stored in this browser</li><li>Your AI key</li><li>The marking of every question: it needs no AI</li>",
    "s.zn": "<li>Only if you ask the AI for help: the case or your practice figures, without your name</li><li>Before the first send you see what goes out</li>",
    "Panel del profesorado": "Teaching staff panel",
    "s.paso1": "Spaced review",
    "Repaso": "Review",
    "s.rep.lede": "Answer, read the explanation and the app schedules when you will see it again. No grades: it is practice.",
    "Resultado de aprendizaje": "Learning outcome",
    "s.paso2": "Recognition",
    "Imágenes sin etiquetas": "Unlabelled images",
    "s.img.lede": "Schematic sections by region, without names. They do not replace the specimens or the real images in the dissection room.",
    "s.paso3": "Anatomo-functional reasoning",
    "Casos con pistas": "Cases with hints",
    "s.caso.lede": "Ask for hints one at a time: none gives you the solution. Marking is automatic and needs no AI.",
    "Caso": "Case",
    "s.paso4": "Your progress",
    "Progreso": "Progress",
    "s.prog.lede": "Only content already reviewed by the course lead counts. It is formative: it is not a grade.",
    "Consejo de estudio con IA": "Study advice with AI",
    "s.cons.ayuda": "The AI writes advice from your figures; the code checks the quote from the guide, the counts and the priority outcome, and flags what does not match. It needs your AI key.",
    "Pedir consejo": "Ask for advice",
    "Descargar mi registro": "Download my record",
    "Borrar mi progreso": "Delete my progress",
    "s.paso5": "Course lead",
    "Profesorado": "Teaching staff",
    "s.prof.lede": "Review, one by one, the content students see. Decisions are saved in this browser as soon as you make them.",
    "Revisión": "Review",
    "Estado": "Status",
    "Tipo": "Type",
    "Buscar": "Search",
    "Enviar la revisión": "Submit the review",
    "Descargar la revisión (JSON)": "Download the review (JSON)",
    "Exportar el banco": "Export the bank",
    "s.gift.ayuda": "Review questions in GIFT format (Moodle): only reviewed ones, or all if you tick the box.",
    "Incluir las pendientes": "Include pending ones",
    "Descargar GIFT": "Download GIFT",
    "f.pie": "Support tool: the AI can make mistakes and the final decision is yours. Your progress is stored only in this browser. All content is pending review by the course lead until marked as reviewed.",
    "s.enviar": "Send and continue",
    "Nombre del responsable": "Name of the course lead",
    "Correo @umh.es": "Email @umh.es",
    "Enviar": "Send",
    "Descargar JSON": "Download JSON",
    "Esta respuesta no se contabiliza en tu progreso hasta que el responsable revise este contenido.": "This answer is not counted in your progress until the course lead reviews this content.",
    "Opciones de respuesta": "Answer options",
    "Correcta": "Correct",
    "Tu respuesta": "Your answer",
    "Llevas {0} respuestas guardadas en este navegador.": "You have {0} answers saved in this browser.",
    "Seguir con el repaso": "Continue the review",
    "Esta pregunta funciona sin IA y sin clave": "This question works without AI and without a key",
    "Te toca repasarlo: venció hace {0} día(s) (caja {1} de 5).": "It is due for review: it expired {0} day(s) ago (box {1} of 5).",
    "Ítem nuevo de RA{0}: es el resultado en el que menos dominio tienes ahora ({1} %).": "New item of LO{0}: it is the outcome where your mastery is lowest right now ({1} %).",
    "No hay nada vencido ni nuevo: adelantas un repaso (vence en {0} día(s)).": "Nothing is due and nothing is new: you are reviewing ahead (due in {0} day(s)).",
    "Todos": "All",
    "Practicados: {0} de {1} · para repasar ahora: {2}": "Practised: {0} of {1} · due now: {2}",
    "No hay ítems disponibles.": "No items available.",
    "Tema": "Topic",
    "¡Correcto!": "Correct!",
    "No es esa": "Not that one",
    "Siguiente ítem": "Next item",
    "Esquema sin etiquetas: {0}": "Unlabelled diagram: {0}",
    "Estructuras del esquema": "Structures in the diagram",
    "No hay imágenes disponibles.": "No images available.",
    "Imagen {0} de {1}": "Image {0} of {1}",
    "Esquema simplificado: contrástalo con el atlas y con las piezas de la sala.": "Simplified diagram: compare it with the atlas and with the specimens in the room.",
    "Anterior": "Previous",
    "Siguiente imagen": "Next image",
    "No hay casos disponibles.": "No cases available.",
    "Pista {0} de 3": "Hint {0} of 3",
    "Pista de la IA": "AI hint",
    "Se ha eliminado una parte de la respuesta de la IA porque daba la solución.": "Part of the AI answer was removed because it gave the solution.",
    "Ya has visto las 3 pistas": "You have seen all 3 hints",
    "Pedir la pista {0} de 3": "Ask for hint {0} of 3",
    "Relaciones explicadas": "Relationships explained",
    "Pistas usadas: {0}": "Hints used: {0}",
    "Repetir este caso": "Repeat this case",
    "Siguiente caso": "Next case",
    "Pedir ayuda a la IA (opcional)": "Ask the AI for help (optional)",
    "Escribe tu razonamiento (sin datos personales)": "Write your reasoning (no personal data)",
    "La IA no ve las opciones ni la solución y su respuesta se filtra por código. Usa tu clave de IA.": "The AI sees neither the options nor the solution and its answer is filtered by code. It uses your AI key.",
    "Pedir una pista a la IA": "Ask the AI for a hint",
    "Pensando…": "Thinking…",
    "La respuesta de la IA daba la solución y se ha descartado: aquí tienes la siguiente pista.": "The AI answer gave the solution and was discarded: here is the next hint.",
    "Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.": "About {0} characters will be sent to {1}. {2} personal data item(s) were masked.",
    "Dominio por resultado de aprendizaje": "Mastery by learning outcome",
    "Respondidas": "Answered",
    "Aciertos": "Correct",
    "Dominio": "Mastery",
    "Contenido ya revisado: {0} de {1}. Respuestas a contenido pendiente (no contabilizadas): {2}.": "Content already reviewed: {0} of {1}. Answers to pending content (not counted): {2}.",
    "Dominio: media móvil de tus aciertos con olvido hacia el 50 % (vida media de 21 días). Es una orientación para estudiar, no una nota.": "Mastery: moving average of your correct answers with forgetting towards 50 % (half-life of 21 days). It is a study guide, not a grade.",
    "Texto de la IA: pendiente de revisión por el responsable": "AI text: pending review by the course lead",
    "Cita verificada en la guía: «{0}»": "Quote verified in the guide: “{0}”",
    "La cita no aparece literalmente en la guía: «{0}»": "The quote does not appear literally in the guide: “{0}”",
    "Recuento verificado: {0} respondidas, {1} aciertos": "Count verified: {0} answered, {1} correct",
    "Recuento erróneo según la IA ({0} respondidas, {1} aciertos): el cálculo del código es {2} y {3}": "Wrong count according to the AI ({0} answered, {1} correct): the code calculates {2} and {3}",
    "RA prioritario coincidente: RA{0}": "Matching priority outcome: LO{0}",
    "La IA propone RA{0}, pero el cálculo del código da RA{1}": "The AI suggests LO{0}, but the code calculates LO{1}",
    "Aún no hay respuestas de contenido revisado que contar.": "There are no answers to reviewed content to count yet.",
    "¿Borrar todo tu progreso de este navegador?": "Delete all your progress from this browser?",
    "Progreso borrado": "Progress deleted",
    "Pendiente de revisión por el responsable": "Pending review by the course lead",
    "Solución explicada": "Explained solution",
    "Pista {0}": "Hint {0}",
    "{0} de {1} revisados": "{0} of {1} reviewed",
    "Pendiente": "Pending",
    "Corregir": "Fix",
    "Retirado": "Withdrawn",
    "Revisado": "Reviewed",
    "Pregunta de repaso": "Review question",
    "Imagen": "Image",
    "No se pudo leer revision.json: todo cuenta como pendiente salvo tus decisiones en este navegador.": "revision.json could not be read: everything counts as pending except your decisions in this browser.",
    "Mostrando {0} de {1}": "Showing {0} of {1}",
    "Nota (obligatoria al corregir: qué hay que cambiar)": "Note (required when fixing: what must change)",
    "Retirar": "Withdraw",
    "Escribe en la nota qué hay que cambiar.": "Write in the note what has to change.",
    "Escribe tu nombre.": "Write your name.",
    "Hay contenidos marcados «Corregir» sin nota.": "Some content marked “Fix” has no note.",
    "El correo debe ser una dirección @umh.es.": "The email must be an @umh.es address.",
    "Solo puede enviar la revisión el responsable que firmó la ficha en RediseñIA.": "Only the course lead who signed the sheet in RediseñIA can submit the review.",
    "No hay ninguna ficha registrada para esta asignatura.": "There is no sheet registered for this course.",
    "Has alcanzado el límite de envíos; inténtalo más tarde.": "You have reached the submission limit; try again later.",
    "Los datos de la revisión no son válidos.": "The review data are not valid.",
    "No se pudo enviar la revisión: {0}": "The review could not be submitted: {0}",
    "Enviando…": "Sending…",
    "Revisión enviada. Registro: {0}": "Review submitted. Record: {0}",
    "No hay conexión con el servidor de revisión. Puedes descargar el JSON.": "No connection to the review server. You can download the JSON.",
    "Empezar": "Start",
    "Inicio": "Home",
    "Imágenes": "Images",
    "Casos": "Cases",
    "Prueba una pregunta: no necesita clave.": "Try one question: no key needed.",
    "Siguiente: imágenes": "Next: images",
    "Un ítem cada vez; la ruta se recalcula tras cada respuesta.": "One item at a time; the route is recalculated after each answer.",
    "Siguiente: casos": "Next: cases",
    "Reconoce estructuras sin etiquetas.": "Recognise unlabelled structures.",
    "Siguiente: progreso": "Next: progress",
    "Pide las pistas de una en una.": "Ask for hints one at a time.",
    "Solo cuenta el contenido ya revisado.": "Only reviewed content counts.",
    "¿Qué es esto?": "What is this?",
    "Práctica formativa de Anatomía Humana I (1021): repaso espaciado, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. No hay nota.": "Formative practice for Human Anatomy I (1021): spaced review, recognition of structures in unlabelled diagrams and cases with hints. There are no grades.",
    "Repaso espaciado": "Spaced review",
    "Si aciertas, el ítem vuelve más tarde (1, 3, 7, 16 y 35 días); si fallas, vuelve enseguida. La app te dice por qué te toca cada uno.": "If you answer correctly the item returns later (1, 3, 7, 16 and 35 days); if you fail it returns soon. The app tells you why each one comes up.",
    "Contenido pendiente de revisión": "Content pending review",
    "Todo el contenido lo revisa el responsable de la asignatura. Lo pendiente se puede practicar, pero no cuenta en tu progreso hasta que esté revisado.": "All content is reviewed by the course lead. Pending content can be practised but does not count in your progress until reviewed.",
    "Los esquemas": "The diagrams",
    "Son dibujos simplificados hechos para esta app; no sustituyen a las piezas de la sala de disección ni a imágenes reales (TC, RM, radiografía).": "They are simplified drawings made for this app; they do not replace specimens in the dissection room or real images (CT, MRI, X-ray).",
    "La IA": "The AI",
    "Es opcional, usa tu propia clave y solo explica: nunca corrige ni pone nota. La corrección y el progreso los calcula el código en tu navegador.": "It is optional, uses your own key and only explains: it never marks or grades. Marking and progress are computed by code in your browser.",
    "Privacidad": "Privacy",
    "Tu progreso se guarda solo en este navegador. A la IA solo sale lo que tú pides, sin tu nombre y tras un aviso previo.": "Your progress is stored only in this browser. Only what you ask for goes to the AI, without your name and after a prior notice.",
  },
  pt: {
    'title': "DiseccIA · Prática de Anatomia Humana I",
    'hero.eyebrow': "Anatomia Humana I (1021) · Licenciatura em Medicina · Universidade Miguel Hernández de Elche", 'hero.h1': "Pratique anatomia <em>antes de entrar na sala de dissecção</em>", 'hero.lede': "Revisão espaçada de nomenclatura anatómica, orientação e embriologia; reconhecimento de estruturas em cortes sem legendas; e casos anatomofuncionais com pistas graduadas. Tudo funciona sem chave de IA e sem nota: a IA só explica.",
    "s.empezar": "Começar",
    "s.ejemplo": "Experimentar uma pergunta",
    "rev.aviso": "Versão pendente de revisão pelo responsável da disciplina",
    "s.j1b": "Revisão espaçada",
    "s.j1s": "Perguntas de nomenclatura, orientação e embriologia; a rota explica porque aparece cada uma.",
    "s.j2b": "Imagens sem legendas",
    "s.j2s": "Reconheça estruturas em esquemas de cortes, por regiões, e confirme a sua resposta.",
    "s.j3b": "Casos com pistas",
    "s.j3s": "Casos anatomofuncionais com pistas graduadas que não lhe dão a solução.",
    "s.zl": "<li>As suas respostas e o seu progresso, guardados neste navegador</li><li>A sua chave de IA</li><li>A correção de todas as perguntas: não precisa de IA</li>",
    "s.zn": "<li>Só se pedir ajuda à IA: o caso ou os seus números de prática, sem o seu nome</li><li>Antes do primeiro envio vê o que sai</li>",
    "Panel del profesorado": "Painel do corpo docente",
    "s.paso1": "Revisão espaçada",
    "Repaso": "Revisão",
    "s.rep.lede": "Responda, leia a explicação e a app programa quando voltará a vê-la. Sem nota: é prática.",
    "Resultado de aprendizaje": "Resultado de aprendizagem",
    "s.paso2": "Reconhecimento",
    "Imágenes sin etiquetas": "Imagens sem legendas",
    "s.img.lede": "Esquemas de cortes por regiões, sem nomes. Não substituem as peças nem as imagens reais da sala de dissecção.",
    "s.paso3": "Raciocínio anatomofuncional",
    "Casos con pistas": "Casos com pistas",
    "s.caso.lede": "Peça as pistas uma a uma: nenhuma lhe dá a solução. A correção é automática e não precisa de IA.",
    "Caso": "Caso",
    "s.paso4": "O seu progresso",
    "Progreso": "Progresso",
    "s.prog.lede": "Só conta o conteúdo já revisto pelo responsável da disciplina. É formativo: não é uma classificação.",
    "Consejo de estudio con IA": "Conselho de estudo com IA",
    "s.cons.ayuda": "A IA redige um conselho com os seus números; o código verifica a citação do guia, as contagens e o RA prioritário, e assinala o que não coincide. Precisa da sua chave de IA.",
    "Pedir consejo": "Pedir conselho",
    "Descargar mi registro": "Descarregar o meu registo",
    "Borrar mi progreso": "Apagar o meu progresso",
    "s.paso5": "Responsável da disciplina",
    "Profesorado": "Corpo docente",
    "s.prof.lede": "Reveja, um a um, os conteúdos que os estudantes veem. As decisões ficam guardadas neste navegador assim que as toma.",
    "Revisión": "Revisão",
    "Estado": "Estado",
    "Tipo": "Tipo",
    "Buscar": "Pesquisar",
    "Enviar la revisión": "Enviar a revisão",
    "Descargar la revisión (JSON)": "Descarregar a revisão (JSON)",
    "Exportar el banco": "Exportar o banco",
    "s.gift.ayuda": "Perguntas de revisão em formato GIFT (Moodle): só as revistas, ou todas se marcar a caixa.",
    "Incluir las pendientes": "Incluir as pendentes",
    "Descargar GIFT": "Descarregar GIFT",
    "f.pie": "Ferramenta de apoio: a IA pode enganar-se e a decisão final é sua. O seu progresso fica guardado só neste navegador. Todo o conteúdo está pendente de revisão pelo responsável até ser marcado como revisto.",
    "s.enviar": "Enviar e continuar",
    "Nombre del responsable": "Nome do responsável",
    "Correo @umh.es": "Correio @umh.es",
    "Enviar": "Enviar",
    "Descargar JSON": "Descarregar JSON",
    "Esta respuesta no se contabiliza en tu progreso hasta que el responsable revise este contenido.": "Esta resposta não conta para o seu progresso até o responsável rever este conteúdo.",
    "Opciones de respuesta": "Opções de resposta",
    "Correcta": "Correta",
    "Tu respuesta": "A sua resposta",
    "Llevas {0} respuestas guardadas en este navegador.": "Tem {0} respostas guardadas neste navegador.",
    "Seguir con el repaso": "Continuar a revisão",
    "Esta pregunta funciona sin IA y sin clave": "Esta pergunta funciona sem IA e sem chave",
    "Te toca repasarlo: venció hace {0} día(s) (caja {1} de 5).": "Tem de a rever: venceu há {0} dia(s) (caixa {1} de 5).",
    "Ítem nuevo de RA{0}: es el resultado en el que menos dominio tienes ahora ({1} %).": "Item novo de RA{0}: é o resultado em que tem menos domínio agora ({1} %).",
    "No hay nada vencido ni nuevo: adelantas un repaso (vence en {0} día(s)).": "Nada vencido nem novo: está a adiantar uma revisão (vence em {0} dia(s)).",
    "Todos": "Todos",
    "Practicados: {0} de {1} · para repasar ahora: {2}": "Praticados: {0} de {1} · para rever agora: {2}",
    "No hay ítems disponibles.": "Não há itens disponíveis.",
    "Tema": "Tema",
    "¡Correcto!": "Correto!",
    "No es esa": "Não é essa",
    "Siguiente ítem": "Item seguinte",
    "Esquema sin etiquetas: {0}": "Esquema sem legendas: {0}",
    "Estructuras del esquema": "Estruturas do esquema",
    "No hay imágenes disponibles.": "Não há imagens disponíveis.",
    "Imagen {0} de {1}": "Imagem {0} de {1}",
    "Esquema simplificado: contrástalo con el atlas y con las piezas de la sala.": "Esquema simplificado: compare-o com o atlas e com as peças da sala.",
    "Anterior": "Anterior",
    "Siguiente imagen": "Imagem seguinte",
    "No hay casos disponibles.": "Não há casos disponíveis.",
    "Pista {0} de 3": "Pista {0} de 3",
    "Pista de la IA": "Pista da IA",
    "Se ha eliminado una parte de la respuesta de la IA porque daba la solución.": "Foi removida parte da resposta da IA porque dava a solução.",
    "Ya has visto las 3 pistas": "Já viu as 3 pistas",
    "Pedir la pista {0} de 3": "Pedir a pista {0} de 3",
    "Relaciones explicadas": "Relações explicadas",
    "Pistas usadas: {0}": "Pistas usadas: {0}",
    "Repetir este caso": "Repetir este caso",
    "Siguiente caso": "Caso seguinte",
    "Pedir ayuda a la IA (opcional)": "Pedir ajuda à IA (opcional)",
    "Escribe tu razonamiento (sin datos personales)": "Escreva o seu raciocínio (sem dados pessoais)",
    "La IA no ve las opciones ni la solución y su respuesta se filtra por código. Usa tu clave de IA.": "A IA não vê as opções nem a solução e a sua resposta é filtrada por código. Usa a sua chave de IA.",
    "Pedir una pista a la IA": "Pedir uma pista à IA",
    "Pensando…": "A pensar…",
    "La respuesta de la IA daba la solución y se ha descartado: aquí tienes la siguiente pista.": "A resposta da IA dava a solução e foi descartada: aqui tem a pista seguinte.",
    "Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.": "Serão enviados cerca de {0} caracteres para {1}. Foram mascarados {2} dado(s) pessoais.",
    "Dominio por resultado de aprendizaje": "Domínio por resultado de aprendizagem",
    "Respondidas": "Respondidas",
    "Aciertos": "Acertos",
    "Dominio": "Domínio",
    "Contenido ya revisado: {0} de {1}. Respuestas a contenido pendiente (no contabilizadas): {2}.": "Conteúdo já revisto: {0} de {1}. Respostas a conteúdo pendente (não contabilizadas): {2}.",
    "Dominio: media móvil de tus aciertos con olvido hacia el 50 % (vida media de 21 días). Es una orientación para estudiar, no una nota.": "Domínio: média móvel dos seus acertos com esquecimento para 50 % (meia-vida de 21 dias). É uma orientação de estudo, não uma nota.",
    "Texto de la IA: pendiente de revisión por el responsable": "Texto da IA: pendente de revisão pelo responsável",
    "Cita verificada en la guía: «{0}»": "Citação verificada no guia: «{0}»",
    "La cita no aparece literalmente en la guía: «{0}»": "A citação não aparece literalmente no guia: «{0}»",
    "Recuento verificado: {0} respondidas, {1} aciertos": "Contagem verificada: {0} respondidas, {1} acertos",
    "Recuento erróneo según la IA ({0} respondidas, {1} aciertos): el cálculo del código es {2} y {3}": "Contagem errada segundo a IA ({0} respondidas, {1} acertos): o cálculo do código é {2} e {3}",
    "RA prioritario coincidente: RA{0}": "RA prioritário coincidente: RA{0}",
    "La IA propone RA{0}, pero el cálculo del código da RA{1}": "A IA propõe RA{0}, mas o cálculo do código dá RA{1}",
    "Aún no hay respuestas de contenido revisado que contar.": "Ainda não há respostas a conteúdo revisto para contar.",
    "¿Borrar todo tu progreso de este navegador?": "Apagar todo o seu progresso deste navegador?",
    "Progreso borrado": "Progresso apagado",
    "Pendiente de revisión por el responsable": "Pendente de revisão pelo responsável",
    "Solución explicada": "Solução explicada",
    "Pista {0}": "Pista {0}",
    "{0} de {1} revisados": "{0} de {1} revistos",
    "Pendiente": "Pendente",
    "Corregir": "Corrigir",
    "Retirado": "Retirado",
    "Revisado": "Revisto",
    "Pregunta de repaso": "Pergunta de revisão",
    "Imagen": "Imagem",
    "No se pudo leer revision.json: todo cuenta como pendiente salvo tus decisiones en este navegador.": "Não foi possível ler revision.json: tudo conta como pendente exceto as suas decisões neste navegador.",
    "Mostrando {0} de {1}": "A mostrar {0} de {1}",
    "Nota (obligatoria al corregir: qué hay que cambiar)": "Nota (obrigatória ao corrigir: o que é preciso mudar)",
    "Retirar": "Retirar",
    "Escribe en la nota qué hay que cambiar.": "Escreva na nota o que é preciso mudar.",
    "Escribe tu nombre.": "Escreva o seu nome.",
    "Hay contenidos marcados «Corregir» sin nota.": "Há conteúdos marcados «Corrigir» sem nota.",
    "El correo debe ser una dirección @umh.es.": "O correio tem de ser um endereço @umh.es.",
    "Solo puede enviar la revisión el responsable que firmó la ficha en RediseñIA.": "Só o responsável que assinou a ficha em RediseñIA pode enviar a revisão.",
    "No hay ninguna ficha registrada para esta asignatura.": "Não há nenhuma ficha registada para esta disciplina.",
    "Has alcanzado el límite de envíos; inténtalo más tarde.": "Atingiu o limite de envios; tente mais tarde.",
    "Los datos de la revisión no son válidos.": "Os dados da revisão não são válidos.",
    "No se pudo enviar la revisión: {0}": "Não foi possível enviar a revisão: {0}",
    "Enviando…": "A enviar…",
    "Revisión enviada. Registro: {0}": "Revisão enviada. Registo: {0}",
    "No hay conexión con el servidor de revisión. Puedes descargar el JSON.": "Sem ligação ao servidor de revisão. Pode descarregar o JSON.",
    "Empezar": "Começar",
    "Inicio": "Início",
    "Imágenes": "Imagens",
    "Casos": "Casos",
    "Prueba una pregunta: no necesita clave.": "Experimente uma pergunta: não precisa de chave.",
    "Siguiente: imágenes": "Seguinte: imagens",
    "Un ítem cada vez; la ruta se recalcula tras cada respuesta.": "Um item de cada vez; a rota é recalculada após cada resposta.",
    "Siguiente: casos": "Seguinte: casos",
    "Reconoce estructuras sin etiquetas.": "Reconheça estruturas sem legendas.",
    "Siguiente: progreso": "Seguinte: progresso",
    "Pide las pistas de una en una.": "Peça as pistas uma a uma.",
    "Solo cuenta el contenido ya revisado.": "Só conta o conteúdo já revisto.",
    "¿Qué es esto?": "O que é isto?",
    "Práctica formativa de Anatomía Humana I (1021): repaso espaciado, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. No hay nota.": "Prática formativa de Anatomia Humana I (1021): revisão espaçada, reconhecimento de estruturas em esquemas sem legendas e casos com pistas. Não há nota.",
    "Repaso espaciado": "Revisão espaçada",
    "Si aciertas, el ítem vuelve más tarde (1, 3, 7, 16 y 35 días); si fallas, vuelve enseguida. La app te dice por qué te toca cada uno.": "Se acertar, o item volta mais tarde (1, 3, 7, 16 e 35 dias); se errar, volta logo. A app diz-lhe porque aparece cada um.",
    "Contenido pendiente de revisión": "Conteúdo pendente de revisão",
    "Todo el contenido lo revisa el responsable de la asignatura. Lo pendiente se puede practicar, pero no cuenta en tu progreso hasta que esté revisado.": "Todo o conteúdo é revisto pelo responsável da disciplina. O pendente pode ser praticado, mas não conta para o seu progresso até ser revisto.",
    "Los esquemas": "Os esquemas",
    "Son dibujos simplificados hechos para esta app; no sustituyen a las piezas de la sala de disección ni a imágenes reales (TC, RM, radiografía).": "São desenhos simplificados feitos para esta app; não substituem as peças da sala de dissecção nem imagens reais (TC, RM, radiografia).",
    "La IA": "A IA",
    "Es opcional, usa tu propia clave y solo explica: nunca corrige ni pone nota. La corrección y el progreso los calcula el código en tu navegador.": "É opcional, usa a sua própria chave e só explica: nunca corrige nem dá nota. A correção e o progresso são calculados pelo código no seu navegador.",
    "Privacidad": "Privacidade",
    "Tu progreso se guarda solo en este navegador. A la IA solo sale lo que tú pides, sin tu nombre y tras un aviso previo.": "O seu progresso fica só neste navegador. Para a IA só sai o que pede, sem o seu nome e após um aviso prévio.",
  },
};

/* Currículo como datos, tomado de la Guía Docente 1021 (curso 2026-2027). Otra universidad adopta la app cambiando este fichero. Los textos de los RA y los títulos de los temas son literales de la guía (incluidas sus erratas). */
const CURRICULO = {"codigo": "1021", "nombre": "ANATOMÍA HUMANA I", "titulacion": "Grado en Medicina. Plan 2024", "curso": "Curso 1 de Grado en Medicina. Plan 2024", "semestre": 1, "ects": 6, "validacion": "29/06/2026", "curso_academico": "2026-2027"};
const RA_LISTA = [
 {
  "id": "01",
  "texto": "Describir los detalles morfológicos, identificar con sus nombres y situar en el organismo las estructuras anatómicas.",
  "guia": "Describir los detalles morfológicos, identifcar con sus nombres y situar en el organismo las estructuras anatómicas."
 },
 {
  "id": "02",
  "texto": "Explicar el desarrollo ontogenético de cada órgano y sistema corporal. Entender las bases moleculares de la morfogénesis de las regiones corporales, órganos y sistemas.",
  "guia": "Explicar el desarrollo ontogenético de cada órgano y sistema corporal. Entender las bases moleculares de la morfogénesis de las regiones corporales, órganos y sistemas."
 },
 {
  "id": "03",
  "texto": "Describir las relaciones anatomofuncionales de los tejidos, los órganos y sistemas, como base para entender la estructura y función del cuerpo humano.",
  "guia": "Describir las relaciones anatomofuncionales de los tejidos, los óganos y sistemas, como base para entender la estructrua y función del cuerpo humano."
 },
 {
  "id": "04",
  "texto": "Conocer y usar de forma razonada la nómina anatómica",
  "guia": "Conocer y usar de forma razonada la nómina anatómica"
 }
];
const TEMAS = [[1, "CONCEPTO. PLANOS Y EJES CORPORALES"], [2, "DESARROLLO 1º SEMANA"], [3, "DESARROLLO 2º SEMANA"], [4, "DESARROLLO 3º SEMANA. INCURVACIÓN DEL EMBRIÓN. FORMA CORPORAL"], [5, "DERIVADOS HOJAS BLASTODÉRMICAS"], [6, "APARATO LOCOMOTOR. GENERALIDADES Y ONTOGENIA. OSTEOLOGÍA Y MIOLOGÍA"], [7, "ARTROLOGÍA. CLASIFICACIÓN"], [8, "ESTUDIO DEL TRONCO. DESARROLLO Y VÉRTEBRA TIPO"], [9, "ARTICULACIONES DE LA COLUMNA VERTEBRAL. ESTUDIO EN CONJUNTO"], [10, "MÚSCULOS AUTÓCTONOS DORSALES"], [11, "PELVIS Y LIGAMENTOS"], [12, "TÓRAX"], [13, "DIAFRAGMA"], [14, "MÚSCULOS DEL ABDOMEN I"], [15, "MÚSCULOS DEL ABDOMEN II"], [16, "CUELLO I"], [17, "CUELLO II"], [18, "GENERALIDADES MÉDULA ESPINAL Y CUBIERTAS MEDULARES. NERVIOS RAQUÍDEOS. PLEXOS"], [19, "PLEXO CERVICAL. ART. SUBCLAVIA Y RAMAS"], [20, "ARTICULACIÓN DE LA CADERA"], [21, "MÚSCULOS DE LA EXTREMIDAD INFERIOR. MÚSCULOS CADERA I"], [22, "MÚSCULOS CADERA II"], [23, "MÚSCULOS CADERA III"], [24, "ARTICULACIÓN DE LA RODILLA"], [25, "MÚSCULOS DEL MUSLO"], [26, "PIE ÓSEO"], [27, "ARTICULACIONES DEL PIE"], [28, "BIOMECÁNICA DEL PIE"], [29, "MÚSCULOS DE LA PIERNA I"], [30, "MÚSCULOS DE LA PIERNA II"], [31, "MÚSCULOS CORTOS DEL PIE"], [32, "PLEXO LUMBO-SACRO. RAMAS COLATERALES"], [33, "NERVIOS OBTURADOR Y CRURAL"], [34, "NERVIOS TIBIAL Y PERONEO"], [35, "VASCULARIZACIÓN EXT. INFERIOR I"], [36, "VASCULARIZACIÓN EXT. INFERIOR II"], [37, "ANAT. TOPOGRÁFICA DE LAS REGIONES DE CADERA Y MUSLO"], [38, "ANAT. TOPOGRÁFICA DE LAS REGIONES DE RODILLA Y PIERNA"], [39, "ANAT. TOPOGRÁFICA DE TOBILLO Y PIE"], [40, "ANATOMÍA FUNCIONAL DEL MIEMBRO INFERIOR"]];
const EVALUACION = [
  {instrumento: 'Examen final teórico', peso: 80, parte: 'teoría'}, {instrumento: 'Evaluación continua teórica', peso: 20, parte: 'teoría'},
  {instrumento: 'Examen final práctico en la sala de disección', peso: 80, parte: 'práctica'}, {instrumento: 'Evaluación continua práctica', peso: 20, parte: 'práctica'}];
/* material de referencia para contrastar lo que afirme la IA: literales de la guía */
const GUIA_TEXTO = RA_LISTA.map(r => r.id + ' . ' + r.guia).join('\n') + '\n' + TEMAS.map(x => 'TEMA ' + x[0] + '.- ' + x[1]).join('\n');

/* ══ Banco de repaso (patrón «repaso»). Cada ítem: id estable · RA · tema de la guía · pregunta · opción correcta (la primera) · 3 distractores · solución explicada.
   Las opciones se barajan al pintar con una semilla estable por id. TODO este contenido está pendiente de revisión por el responsable. ══ */
const R = (id, ra, tema, q, ok, mal, e) => ({id, ra: [ra], tema, q, o: [ok, ...mal], e});
const BANCO = [
/* ── RA04 · Nómina anatómica, orientación y planos (tema 1 y sinónimos de la guía) ── */
R('item-04-01', '04', 1, '¿Cuál describe correctamente la posición anatómica?', 'De pie, mirada al frente, brazos a los lados con las palmas hacia delante y pies juntos', ['De pie, con las palmas hacia atrás y los pies separados', 'Tumbado boca arriba con los brazos sobre el abdomen', 'Sentado con la mirada al frente y las palmas apoyadas en los muslos'], 'La posición anatómica es la referencia para todo el vocabulario de direcciones. Con las palmas hacia delante el radio queda lateral y el cúbito medial; si se cambia la referencia, todos los términos se invierten.'),
R('item-04-02', '04', 1, 'El plano que divide el cuerpo en mitades derecha e izquierda y pasa por la línea media se llama…', 'Plano sagital mediano', ['Plano frontal (coronal)', 'Plano transversal (horizontal)', 'Plano oblicuo'], 'Los planos sagitales son paralelos a la sutura sagital. El que pasa por la línea media es el sagital mediano; los demás son parasagitales. El frontal separa anterior y posterior; el transversal, craneal y caudal.'),
R('item-04-03', '04', 1, 'Un plano frontal (coronal) separa el cuerpo en…', 'Una parte anterior (ventral) y otra posterior (dorsal)', ['Una mitad derecha y otra izquierda', 'Una parte superior y otra inferior', 'Una parte medial y otra lateral'], 'El plano frontal es perpendicular al sagital y paralelo a la frente: deja delante (ventral) y detrás (dorsal). Una TC de cabeza «axial» corresponde, en cambio, al plano transversal.'),
R('item-04-04', '04', 1, 'Un corte «axial» de tomografía computarizada corresponde al plano…', 'Transversal (horizontal)', ['Sagital', 'Frontal', 'Parasagital'], 'Los cortes axiales son perpendiculares al eje longitudinal del cuerpo, es decir, transversales u horizontales. Se ven de abajo arriba (desde los pies) por convenio radiológico.'),
R('item-04-05', '04', 1, 'En el miembro superior, el codo es ___ respecto de la muñeca.', 'Proximal', ['Distal', 'Medial', 'Superficial'], 'Proximal es más cerca de la raíz del miembro; distal, más lejos. El codo está más cerca del tronco que la muñeca, por tanto es proximal respecto de ella.'),
R('item-04-06', '04', 1, 'En posición anatómica, el radio es ___ respecto del cúbito.', 'Lateral', ['Medial', 'Caudal', 'Dorsal'], 'Con la palma hacia delante, el pulgar queda lateral, y con él el radio. El cúbito queda del lado medial (junto al meñique).'),
R('item-04-07', '04', 1, 'En el sujeto anatómico, el esternón es ___ respecto de la columna vertebral.', 'Ventral (anterior)', ['Dorsal (posterior)', 'Caudal', 'Lateral'], 'En el ser humano bípedo ventral equivale a anterior y dorsal a posterior. El esternón está en la cara anterior del tórax; la columna, en la posterior.'),
R('item-04-08', '04', 1, 'La piel respecto del músculo esquelético que cubre es…', 'Superficial', ['Profunda', 'Proximal', 'Medial'], 'Superficial y profundo se refieren a la distancia a la superficie corporal, sin importar la orientación del eje. La piel es más superficial que el músculo.'),
R('item-04-09', '04', 1, 'La flexión y la extensión del codo se producen en el plano ___ y alrededor de un eje ___.', 'Sagital; transversal', ['Frontal; sagital', 'Transversal; longitudinal', 'Sagital; longitudinal'], 'Flexión y extensión ocurren en el plano sagital, alrededor de un eje transversal (de lado a lado). La abducción y aducción ocurren en el plano frontal con eje sagital (anteroposterior).'),
R('item-04-10', '04', 1, 'La rotación interna del hombro se produce alrededor del eje…', 'Longitudinal', ['Transversal', 'Sagital (anteroposterior)', 'Oblicuo bimaleolar'], 'Las rotaciones giran el segmento sobre su propio eje longitudinal. Flexo-extensión: eje transversal; abducción-aducción: eje sagital.'),
R('item-04-11', '04', 1, 'La abducción es el movimiento de…', 'Alejamiento del plano sagital mediano en un miembro', ['Acercamiento al plano sagital mediano', 'Giro sobre el eje longitudinal', 'Doblar el segmento hacia delante'], 'Abducir = llevar lejos de la línea media; aducir = acercar. En los dedos de la mano la referencia es el dedo medio y en el pie, el segundo dedo.'),
R('item-04-12', '04', 33, 'El «nervio crural» de la guía es el que la Terminologia Anatomica llama…', 'Nervio femoral', ['Nervio obturador', 'Nervio safeno', 'Nervio ciático'], 'Crural y femoral son sinónimos: el nervio nace del plexo lumbar (L2-L4) y da la inervación motora del cuádriceps. El safeno es una rama sensitiva suya; el obturador es otro nervio del plexo lumbar.'),
R('item-04-13', '04', 23, 'El «recto interno» del muslo se denomina actualmente…', 'Músculo grácil', ['Músculo sartorio', 'Músculo pectíneo', 'Músculo recto femoral'], 'Recto interno = grácil, el músculo más medial del grupo aductor. No confundir con el recto femoral (cabeza del cuádriceps).'),
R('item-04-14', '04', 34, 'El «nervio ciático poplíteo externo» se corresponde con el nervio…', 'Fibular (peroneo) común', ['Tibial', 'Safeno', 'Sural'], 'El ciático se divide en ciático poplíteo interno (nervio tibial) y externo (nervio fibular o peroneo común). El externo rodea el cuello del peroné, de ahí su vulnerabilidad.'),
R('item-04-15', '04', 34, 'El «nervio ciático poplíteo interno» se corresponde con el nervio…', 'Tibial', ['Fibular (peroneo) común', 'Femoral', 'Glúteo inferior'], 'El interno es el nervio tibial, que desciende por la fosa poplítea y la cara posterior de la pierna.'),
R('item-04-16', '04', 10, 'El músculo «sacrolumbar» de la guía es el que se conoce como…', 'Iliocostal', ['Multífido', 'Dorsal largo (longísimo)', 'Esplenio'], 'La guía escribe «sacrolumbar o iliocostal»: es el elemento más lateral del tracto lateral de la musculatura dorsal autóctona.'),
R('item-04-17', '04', 15, '«Oblicuo interno o menor del abdomen» y «oblicuo menor» son…', 'La misma estructura, con dos nombres', ['Dos músculos distintos de la pared lateral', 'Un músculo y su aponeurosis', 'Un músculo del grupo posterior'], 'La guía usa sinónimos: oblicuo interno = oblicuo menor; oblicuo externo = oblicuo mayor. La nómina debe aprenderse con sus equivalentes porque los textos mezclan nomenclaturas.'),
R('item-04-18', '04', 29, 'El «extensor largo del dedo grueso» es el…', 'Extensor largo del dedo gordo (hallux)', ['Extensor largo de los dedos', 'Extensor corto del dedo gordo', 'Tibial anterior'], 'Dedo grueso, dedo gordo e hallux son sinónimos del primer dedo del pie. El extensor largo del dedo gordo pertenece al grupo anterior de la pierna.'),
R('item-04-19', '04', 27, '«Garganta del pie» es un nombre clásico de…', 'La región o articulación del tobillo (tibiotarsiana y subastragalinas)', ['La articulación de Lisfranc', 'La articulación de Chopart', 'El arco plantar'], 'La garganta del pie es el tobillo en sentido amplio: por ella pasan tendones y elementos vasculonerviosos entre la pierna y el pie. Chopart y Lisfranc son líneas articulares del pie.'),
R('item-04-20', '04', 25, 'En la clasificación ontogénica de la guía, el cuádriceps femoral es un músculo…', 'Dorsal del muslo', ['Ventral del muslo', 'Lateral del muslo', 'Posterior del muslo'], 'La guía llama «dorsales» a cuádriceps y sartorio (ontogénicamente extensores) y «ventrales» a los isquiotibiales (bíceps femoral, semimembranoso, semitendinoso) y al poplíteo. Posición adulta y ontogenia no coinciden: cuidado con la nómina.'),
R('item-04-21', '04', 29, 'En la nomenclatura anatómica internacional actual, el «peroneo lateral largo» es el músculo…', 'Fibular largo', ['Tibial posterior', 'Extensor largo de los dedos', 'Tríceps sural'], 'La Terminologia Anatomica sustituye «peroneo» por «fibular» (de fíbula). Son los mismos músculos: fibular largo y corto.'),
R('item-04-22', '04', 30, 'El tríceps sural está formado por…', 'Los gemelos (cabezas medial y lateral) y el sóleo', ['El tibial posterior y el flexor largo de los dedos', 'El plantar delgado, el poplíteo y el sóleo', 'Los fibulares largo y corto y el sóleo'], 'Tres vientres (de ahí «tríceps»): gemelo medial, gemelo lateral y sóleo. Se insertan en el calcáneo por el tendón calcáneo (de Aquiles). El plantar delgado es accesorio.'),

/* ── RA02 · Embriología y cronología (temas 2-6, 8, 12-13, 18) ── */
R('item-02-01', '02', 2, '¿Dónde se produce habitualmente la fecundación?', 'En la ampolla de la trompa uterina', ['En el cuerpo del útero', 'En el ovario', 'En el istmo cervical'], 'La fecundación ocurre en el tercio externo (ampolla) de la trompa. El cigoto desciende por la trompa dividiéndose y llega al útero como mórula/blastocisto.'),
R('item-02-02', '02', 2, 'Durante la primera semana, ¿cuál es el orden correcto?', 'Cigoto → mórula → blastocisto', ['Cigoto → blastocisto → mórula', 'Mórula → cigoto → disco bilaminar', 'Cigoto → disco bilaminar → mórula'], 'El cigoto se segmenta en blastómeros; hacia el día 3 es una mórula (masa maciza) y hacia el día 4-5 un blastocisto con cavidad (blastocele), masa celular interna (embrioblasto) y trofoblasto.'),
R('item-02-03', '02', 2, 'El tipo de implantación del embrión humano es…', 'Intersticial: el blastocisto se hunde en el endometrio', ['Superficial: queda en la luz uterina', 'Central: queda en la cavidad del útero sin contacto con el epitelio', 'Excéntrica sin invasión del endometrio'], 'En la especie humana el blastocisto se introduce por completo en el estroma endometrial (implantación intersticial), a partir del día 6-7.'),
R('item-02-04', '02', 3, 'El trofoblasto, en la segunda semana, se diferencia en…', 'Citotrofoblasto y sincitiotrofoblasto', ['Epiblasto e hipoblasto', 'Amnios y saco vitelino', 'Notocorda y somitos'], 'Citotrofoblasto (células mononucleadas que proliferan) y sincitiotrofoblasto (masa multinucleada invasiva). Epiblasto e hipoblasto proceden del embrioblasto, no del trofoblasto.'),
R('item-02-05', '02', 3, 'El disco germinativo bilaminar está formado por…', 'Epiblasto e hipoblasto', ['Ectodermo, mesodermo y endodermo', 'Citotrofoblasto y sincitiotrofoblasto', 'Amnios y corion'], 'Hacia el final de la segunda semana el embrioblasto forma dos láminas: epiblasto (dorsal, hacia la cavidad amniótica) e hipoblasto (ventral, hacia el saco vitelino). Las tres hojas aparecen en la semana 3.'),
R('item-02-06', '02', 4, 'La línea primitiva, que marca el inicio de la gastrulación, aparece en la…', 'Tercera semana', ['Primera semana', 'Segunda semana', 'Quinta semana'], 'En la tercera semana (hacia el día 15) el epiblasto forma la línea primitiva; las células migran por ella y originan el mesodermo y el endodermo definitivo.'),
R('item-02-07', '02', 4, 'El nudo de Hensen (nódulo primitivo) está situado…', 'En el extremo craneal de la línea primitiva', ['En el extremo caudal del disco, junto a la cloaca', 'En el centro del saco vitelino', 'En el borde del amnios'], 'El nudo marca el extremo craneal de la línea. De él parte la prolongación cefálica (notocordal), que originará la notocorda.'),
R('item-02-08', '02', 4, '¿Qué proceso transforma el disco bilaminar en trilaminar?', 'La gastrulación', ['La neurulación', 'La implantación', 'La somitogénesis'], 'La gastrulación crea las tres hojas (ectodermo, mesodermo, endodermo). La neurulación forma el tubo neural después, a partir del ectodermo.'),
R('item-02-09', '02', 5, '¿Cuál de estas estructuras deriva de la cresta neural?', 'Los ganglios sensitivos raquídeos y los melanocitos', ['La médula espinal', 'La epidermis', 'La notocorda'], 'La cresta neural origina ganglios sensitivos, células de Schwann, melanocitos y parte de la médula suprarrenal. La médula espinal deriva del tubo neural y la epidermis, del ectodermo superficial.'),
R('item-02-10', '02', 5, '¿De qué parte del mesodermo derivan los somitos?', 'Del mesodermo paraxial', ['Del mesodermo intermedio', 'Del mesodermo lateral', 'Del endodermo'], 'El mesodermo paraxial, a ambos lados del tubo neural, se segmenta en somitos. El intermedio da lugar al sistema urogenital y el lateral, a las serosas y la cavidad celómica.'),
R('item-02-11', '02', 6, '¿Qué tres porciones se distinguen en el somito?', 'Esclerotomo, miotomo y dermatomo', ['Epiblasto, hipoblasto y trofoblasto', 'Somatopleura, esplacnopleura y celoma', 'Prosencéfalo, mesencéfalo y rombencéfalo'], 'Esclerotomo (esqueleto axial), miotomo (músculo esquelético) y dermatomo (dermis dorsal). Estas tres porciones migran y explican la inervación segmentaria.'),
R('item-02-12', '02', 8, 'La columna vertebral se forma a partir del…', 'Esclerotomo (por resegmentación)', ['Dermatomo', 'Miotomo', 'Mesodermo lateral'], 'Las células del esclerotomo rodean la notocorda y el tubo neural; cada vértebra procede de la mitad caudal de un esclerotomo y la mitad craneal del siguiente (resegmentación).'),
R('item-02-13', '02', 8, 'El núcleo pulposo del disco intervertebral es un resto de la…', 'Notocorda', ['Cresta neural', 'Placa lateral', 'Membrana cloacal'], 'La notocorda desaparece en los cuerpos vertebrales pero persiste en los discos como núcleo pulposo. Un resto anómalo puede dar lugar a un cordoma.'),
R('item-02-14', '02', 5, 'El intestino primitivo se divide en…', 'Intestino anterior, medio y posterior', ['Intestino craneal, lateral y ventral', 'Epiblasto, mesenterio y alantoides', 'Exo-, meso- y endodermo'], 'Con el plegamiento del embrión el endodermo queda formando un tubo con tres porciones. Anterior: faringe a duodeno proximal; medio: hasta los 2/3 del colon transverso; posterior: el resto.'),
R('item-02-15', '02', 4, 'El plegamiento (incurvación) del embrión se produce en…', 'Los planos cefalocaudal (sagital) y lateral', ['Solo en el plano lateral', 'Solo en el plano horizontal', 'Ninguno: es un cambio de posición del útero'], 'El disco plano se pliega en sentido cefalocaudal y lateral, englobando parte del saco vitelino y formando la cavidad celómica intraembrionaria y la forma corporal.'),
R('item-02-16', '02', 13, 'El nervio frénico nace de C3-C5 porque el diafragma deriva en parte de…', 'El septo transverso, que se forma a nivel cervical y desciende', ['Los somitos torácicos T1-T4', 'La notocorda', 'La cresta neural craneal'], 'El septo transverso se origina cerca de los somitos cervicales C3-C5, que aportan sus mioblastos y sus fibras nerviosas; al descender con el corazón arrastra al nervio frénico, de ahí su largo trayecto.'),
R('item-02-17', '02', 6, 'Las yemas de los miembros aparecen…', 'Hacia el final de la cuarta semana', ['En la primera semana', 'En la decimosegunda semana', 'Antes de la gastrulación'], 'Las yemas de los miembros superiores aparecen hacia el día 26-27 y las inferiores poco después. Son mesodermo lateral cubierto de ectodermo con una cresta apical.'),
R('item-02-18', '02', 7, 'En una articulación sinovial, la cavidad articular se forma…', 'Por cavitación del mesénquima de la interzona', ['Por fusión de dos yemas óseas', 'Por osificación endocondral del cartílago articular', 'Por retracción de la cápsula fibrosa'], 'En la interzona entre dos primordios cartilaginosos se produce apoptosis y aparece la cavidad; el mesénquima periférico forma la cápsula y los ligamentos.'),
R('item-02-19', '02', 11, 'La pelvis ósea resulta de la fusión, en el acetábulo, de…', 'Ilion, isquion y pubis', ['Sacro, cóccix y pubis', 'Fémur, ilion y sacro', 'Ilion, ciático y sínfisis'], 'Los tres huesos coxales primarios convergen en el cartílago trirradiado del acetábulo y se fusionan al terminar el crecimiento.'),
R('item-02-20', '02', 12, '¿Qué mecanismo osifica el esternón y las costillas?', 'Osificación endocondral a partir de modelos cartilaginosos', ['Osificación membranosa directa del dermatomo', 'Mineralización de la notocorda', 'Osificación por cavitación'], 'Costillas y esternón derivan de mesodermo (costillas, de procesos costales del esclerotomo) y osifican endocondralmente. La bóveda craneal y parte de la clavícula osifican de forma membranosa.'),
R('item-02-21', '02', 18, '¿Qué señal molecular de la notocorda ventraliza el tubo neural?', 'Sonic hedgehog (SHH)', ['BMP4 solamente', 'Los genes Hox sin ninguna molécula señal', 'La hormona del crecimiento'], 'La notocorda y la placa del suelo secretan SHH, que induce las neuronas motoras ventrales. BMP/WNT desde el ectodermo dorsal inducen estructuras dorsales. (Bases moleculares: RA02.)'),
R('item-02-22', '02', 8, 'Los genes Hox determinan principalmente…', 'La identidad regional a lo largo del eje craneocaudal (por ejemplo, el tipo de vértebra)', ['La lateralidad derecha-izquierda del corazón', 'El número de dedos de la mano únicamente', 'La pigmentación de la piel'], 'Los genes Hox se expresan en patrones solapados a lo largo del eje y especifican que una vértebra sea cervical, torácica o lumbar. Mutaciones producen transformaciones homeóticas (por ejemplo, costillas en C7).'),
R('item-02-23', '02', 5, 'Las membranas fetales son…', 'Amnios, corion, saco vitelino y alantoides', ['Epiblasto, hipoblasto y notocorda', 'Citotrofoblasto, hipoblasto y somito', 'Amnios, pleura y peritoneo'], 'Son anexos extraembrionarios. La placenta es una estructura mixta: corion frondoso (fetal) y decidua basal (materna).'),
R('item-02-24', '02', 6, 'La musculatura autóctona dorsal del tronco procede del…', 'Miotomo (porción epiaxial)', ['Esclerotomo', 'Mesodermo lateral (somatopleura)', 'Ectodermo superficial'], 'Los mioblastos del miotomo se dividen en una porción epiaxial (músculos dorsales autóctonos, inervados por ramos dorsales) y otra hipoaxial (ventrolaterales, ramos ventrales).'),

/* ── RA01 · Morfología y localización (temas 6-39) ── */
R('item-01-01', '01', 8, '¿Qué partes componen una vértebra tipo?', 'Cuerpo y arco vertebral (pedículos y láminas) con apófisis espinosa, transversas y articulares', ['Solo un cuerpo con el agujero central', 'Cuerpo, diente y masas laterales', 'Cabeza, cuello y tuberosidad'], 'El agujero vertebral queda entre el cuerpo y el arco. El diente y las masas laterales son características del axis y del atlas, respectivamente.'),
R('item-01-02', '01', 8, '¿Cuántas vértebras tiene cada región de la columna (sin contar las fusionadas)?', '7 cervicales, 12 torácicas y 5 lumbares', ['12 cervicales, 7 torácicas y 5 lumbares', '5 cervicales, 12 torácicas y 7 lumbares', '7 cervicales, 10 torácicas y 6 lumbares'], 'La fórmula 7-12-5 se completa con 5 vértebras sacras fusionadas (sacro) y 3-5 coccígeas. Las variaciones (sacralización, lumbarización) son frecuentes.'),
R('item-01-03', '01', 8, '¿Qué vértebra carece de cuerpo vertebral?', 'El atlas (C1)', ['El axis (C2)', 'La vértebra prominente (C7)', 'La primera torácica (T1)'], 'El atlas es un anillo con dos masas laterales; su cuerpo se fusiona con el axis y forma el diente. El axis tiene el diente (apófisis odontoides).'),
R('item-01-04', '01', 8, 'Los agujeros transversos, por donde asciende la arteria vertebral, son característicos de las vértebras…', 'Cervicales', ['Torácicas', 'Lumbares', 'Sacras'], 'La arteria vertebral sube por los agujeros transversos de C6 a C1 (normalmente no por el de C7). En las torácicas las carillas costales sustituyen a esa función.'),
R('item-01-05', '01', 9, 'Las curvaduras de la columna en el plano sagital son…', 'Lordosis cervical, cifosis torácica, lordosis lumbar y cifosis sacra', ['Cifosis cervical, lordosis torácica y cifosis lumbar', 'Solo la lordosis lumbar', 'Escoliosis cervical y lumbar'], 'Las cifosis (primarias) son cóncavas hacia delante; las lordosis (secundarias, aparecen al sostener la cabeza y caminar) son convexas hacia delante. La escoliosis es una curvatura frontal patológica.'),
R('item-01-06', '01', 9, 'El ligamento longitudinal anterior de la columna…', 'Recorre la cara anterior de los cuerpos y limita la extensión', ['Recorre el interior del conducto y limita la flexión', 'Une las apófisis espinosas', 'Une las láminas vertebrales (ligamento amarillo)'], 'El longitudinal anterior limita la extensión; el posterior, en el conducto vertebral, limita la flexión. Los amarillos unen láminas y los interespinosos, las espinosas.'),
R('item-01-07', '01', 12, '¿Qué costillas se consideran «flotantes»?', 'Las costillas 11 y 12', ['Las costillas 1 y 2', 'Las costillas 8, 9 y 10', 'Las costillas 5 a 7'], 'Verdaderas: 1-7 (cartílago propio al esternón). Falsas: 8-10 (cartílago unido al de la superior). Flotantes: 11-12 (extremo libre).'),
R('item-01-08', '01', 12, 'El ángulo esternal (de Louis), entre manubrio y cuerpo del esternón, es útil porque…', 'A su nivel se articula la segunda costilla', ['A su nivel está la apófisis xifoides', 'Marca el nivel de la primera costilla', 'Señala el hiato esofágico'], 'Es la referencia clínica de la segunda costilla, a nivel de T4-T5 aproximadamente; permite contar espacios intercostales.'),
R('item-01-09', '01', 13, '¿A qué nivel vertebral atraviesa la vena cava inferior el diafragma?', 'T8', ['T10', 'T12', 'L2'], 'Vena cava: T8 (centro tendinoso). Esófago: T10 (porción muscular). Aorta: T12 (hiato aórtico, con el conducto torácico). Regla: 8-10-12.'),
R('item-01-10', '01', 13, '¿Qué atraviesa el hiato aórtico del diafragma?', 'La aorta y el conducto torácico', ['El esófago y los nervios vagos', 'La vena cava inferior', 'El nervio frénico izquierdo'], 'El hiato aórtico (T12) está tras el ligamento arqueado medio y deja pasar a la aorta y al conducto torácico (y a veces a la vena ácigos).'),
R('item-01-11', '01', 15, 'Por debajo de la línea arqueada, la vaina del recto del abdomen…', 'Tiene todas las aponeurosis por delante del músculo', ['Tiene todas las aponeurosis por detrás del músculo', 'Está dividida por igual delante y detrás', 'No existe'], 'Por debajo de la línea arqueada (de Douglas) las tres aponeurosis pasan por delante; por detrás solo queda la fascia transversal. Por encima, la del oblicuo interno se divide.'),
R('item-01-12', '01', 15, 'En el trayecto inguinal masculino, ¿qué atraviesa el anillo inguinal profundo?', 'El conducto deferente y el cordón espermático', ['El nervio obturador', 'La arteria femoral', 'La vena safena magna'], 'En el hombre el cordón espermático; en la mujer, el ligamento redondo del útero. El anillo profundo está en la fascia transversal y es un punto débil.'),
R('item-01-13', '01', 16, 'La arteria subclavia y el plexo braquial pasan…', 'Entre los músculos escaleno anterior y medio', ['Por delante del escaleno anterior junto con la vena', 'Por detrás del escaleno posterior', 'Por dentro del esternocleidomastoideo'], 'La vena subclavia pasa por delante del escaleno anterior; arteria y plexo, por el espacio interescalénico. Es importante en los síndromes del desfiladero torácico.'),
R('item-01-14', '01', 19, '¿Qué raíces forman el plexo cervical?', 'Ramos ventrales de C1 a C4', ['Ramos ventrales de C5 a T1', 'Ramos dorsales de C1 a C4', 'Ramos ventrales de L1 a L4'], 'C5-T1 forman el plexo braquial. El plexo cervical da ramas cutáneas y el nervio frénico (C3-C5).'),
R('item-01-15', '01', 17, 'El músculo esternocleidomastoideo se inserta distalmente en…', 'El esternón y la clavícula (y proximalmente en la mastoides)', ['En la escápula y el húmero', 'En el hioides', 'En la apófisis espinosa de C7'], 'Tiene cabezas esternal y clavicular. Está inervado por el nervio accesorio (XI) con aportes de C2-C3. Su acción bilateral flexiona la cabeza; unilateral la rota al lado contrario.'),
R('item-01-16', '01', 20, 'El ligamento iliofemoral (de Bigelow) limita principalmente…', 'La extensión de la cadera', ['La flexión de la cadera', 'La abducción solo', 'La rotación del tobillo'], 'Es el ligamento más fuerte del cuerpo y en bipedestación mantiene la cadera en extensión sin gasto muscular («posición económica»).'),
R('item-01-17', '01', 24, 'El ligamento cruzado anterior de la rodilla impide…', 'El desplazamiento anterior de la tibia respecto del fémur', ['El desplazamiento posterior de la tibia', 'La abducción pura del fémur', 'La rotación del peroné'], 'LCA: cajón anterior; LCP: cajón posterior. Se denominan por la inserción tibial. Ambos son intracapsulares pero extrasinoviales.'),
R('item-01-18', '01', 25, '¿Qué cuatro cabezas tiene el cuádriceps femoral?', 'Recto femoral, vasto medial, vasto lateral y vasto intermedio', ['Recto femoral, sartorio, vasto medial y grácil', 'Bíceps femoral, vasto medial, lateral e intermedio', 'Recto femoral, aductor largo, vasto lateral y medial'], 'Se unen en el tendón del cuádriceps, rótula y ligamento rotuliano hasta la tuberosidad tibial. El recto femoral es el único biarticular (cruza la cadera).'),
R('item-01-19', '01', 37, 'En el triángulo de Scarpa, de lateral a medial, se disponen…', 'Nervio, arteria y vena femorales', ['Vena, arteria y nervio femorales', 'Arteria, nervio y vena femorales', 'Nervio, vena y arteria femorales'], 'Regla «NAVY»: Nervio, Arteria, Vena (y «Y» de vacío/linfáticos). Se delimita por el ligamento inguinal, el sartorio y el aductor largo.'),
R('item-01-20', '01', 37, 'El conducto de Hunter (aductores) termina en…', 'El hiato del aductor mayor', ['El anillo femoral', 'El canal obturador', 'El arco del sóleo'], 'La arteria femoral lo atraviesa y pasa a ser poplítea al salir por el hiato del aductor mayor. Contiene también la vena femoral y el nervio safeno.'),
R('item-01-21', '01', 38, 'En el rombo poplíteo, de superficial a profundo, se encuentran…', 'Nervio tibial, vena poplítea y arteria poplítea', ['Arteria, vena y nervio', 'Vena, nervio y arteria', 'Nervio fibular, arteria y vena safena'], 'La arteria poplítea es la estructura más profunda (pegada al fémur y la cápsula). Está limitado por bíceps femoral, semimembranoso y semitendinoso y las dos cabezas del gastrocnemio.'),
R('item-01-22', '01', 26, '¿Cuántos huesos tiene el tarso?', '7: astrágalo, calcáneo, escafoides, cuboides y tres cuñas', ['5: astrágalo, calcáneo, cuboides y dos cuñas', '8: añade el sesamoideo medial', '6: sin escafoides'], 'Los siete huesos del tarso: astrágalo, calcáneo, escafoides (navicular), cuboides y cuñas medial, intermedia y lateral. Después vienen cinco metatarsianos y 14 falanges.'),
R('item-01-23', '01', 27, 'La articulación de Chopart (mediotarsiana) está formada por…', 'Las articulaciones astrágalo-escafoidea y calcáneo-cuboidea', ['Las articulaciones tarsometatarsianas', 'La tibioastragalina', 'Las metatarsofalángicas'], 'Chopart separa retropié y mediopié (amputación de Chopart). Lisfranc es la línea tarsometatarsiana.'),
R('item-01-24', '01', 29, 'El grupo anterior de la pierna (tibial anterior, extensor largo de los dedos y del dedo gordo) está inervado por el nervio…', 'Fibular profundo', ['Tibial', 'Fibular superficial', 'Safeno'], 'El fibular profundo inerva el compartimento anterior (dorsiflexión). Su lesión provoca el pie caído (steppage). El fibular superficial inerva los fibulares largo y corto.')
];

/* ══ Imágenes sin etiquetas (patrón «imagen»). Son ESQUEMAS vectoriales simplificados dibujados para esta app, no fotografías ni TC/RM reales:
   el equipo docente podrá sustituirlos por sus imágenes. Cada escena: estructuras [nombre, svg] + una flecha sobre la estructura objetivo.
   RA01: identificar y situar · RA03: identificar y razonar su relación o función. TODO pendiente de revisión por el responsable. ══ */
const _E = (cx, cy, rx, ry, c, r = 0) => `<ellipse class="s-${c}" cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"${r ? ` transform="rotate(${r} ${cx} ${cy})"` : ''}/>`;
const _R = (x, y, w, h, c, rx = 3) => `<rect class="s-${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;
const _P = (d, c, sw = 0) => `<path class="s-${c}" d="${d}"${sw ? ` fill="none" stroke-width="${sw}"` : ''}/>`;
const IMG_DEF = [
  {id: 'img-01', ra: ['01'], tema: 8, region: 'Dorso', plano: 'Corte axial esquemático de una vértebra lumbar (vista superior; anterior arriba)', tip: [120, 154], de: [175, 172],
   est: [['Cuerpo vertebral', _E(120, 52, 42, 26, 'h')], ['Pedículo', _E(92, 80, 10, 6, 'h', -25) + _E(148, 80, 10, 6, 'h', 25)], ['Agujero vertebral', _E(120, 100, 17, 14, 'x')], ['Lámina', _P('M98 92 Q102 130 120 132 Q138 130 142 92', 'h', 7)], ['Apófisis transversa', _E(62, 102, 24, 6, 'h', -12) + _E(178, 102, 24, 6, 'h', 12)], ['Apófisis espinosa', _E(120, 152, 7, 20, 'h')]],
   obj: 'Apófisis espinosa', mal: ['Apófisis transversa', 'Pedículo', 'Cuerpo vertebral'], q: '¿Qué estructura señala la flecha?',
   e: 'La apófisis espinosa es la prolongación posterior e impar del arco vertebral, donde se insertan ligamentos y músculos autóctonos dorsales. Las transversas son pares y laterales; los pedículos unen el cuerpo con el arco.'},
  {id: 'img-02', ra: ['01'], tema: 8, region: 'Cuello', plano: 'Corte axial esquemático de una vértebra cervical típica (vista superior; anterior arriba)', tip: [68, 72], de: [28, 30],
   est: [['Cuerpo vertebral', _E(120, 48, 28, 16, 'h')], ['Apófisis transversa', _E(70, 72, 24, 13, 'h') + _E(170, 72, 24, 13, 'h')], ['Agujero transverso', _E(68, 72, 8, 7, 'x') + _E(172, 72, 8, 7, 'x')], ['Agujero vertebral', _P('M120 68 L98 102 L142 102 Z', 'x')], ['Lámina', _P('M100 100 Q104 124 116 128 M140 100 Q136 124 124 128', 'h', 6)], ['Apófisis espinosa bífida', _E(112, 140, 4, 22, 'h') + _E(128, 140, 4, 22, 'h')]],
   obj: 'Agujero transverso', mal: ['Agujero vertebral', 'Agujero intervertebral', 'Fosita costal'], q: '¿Qué estructura señala la flecha?',
   e: 'Los agujeros transversos son típicos de las vértebras cervicales: por ellos asciende la arteria vertebral (de C6 a C1). El agujero vertebral es el central, que aloja la médula; el intervertebral se forma entre dos vértebras para el nervio raquídeo.'},
  {id: 'img-03', ra: ['01'], tema: 9, region: 'Columna', plano: 'Esquema sagital de la columna vertebral (anterior a la izquierda)', tip: [127, 99], de: [190, 70],
   est: [['Lordosis cervical', _P('M110 12 C98 30 100 52 112 70', 'h', 13)], ['Cifosis torácica', _P('M112 70 C126 92 126 112 116 128', 'h', 13)], ['Lordosis lumbar', _P('M116 128 C104 148 104 160 114 170', 'h', 13)], ['Sacro y cóccix', _P('M114 170 L136 177', 'h', 13)]],
   obj: 'Cifosis torácica', mal: ['Lordosis cervical', 'Lordosis lumbar', 'Escoliosis torácica'], q: '¿Qué curvatura de la columna señala la flecha?',
   e: 'En el plano sagital hay dos lordosis (cervical y lumbar, convexas hacia delante) y dos cifosis (torácica y sacra, convexas hacia atrás). La escoliosis es una desviación en el plano frontal y no es una curvatura normal.'},
  {id: 'img-04', ra: ['01'], tema: 15, region: 'Abdomen', plano: 'Corte axial esquemático de la pared abdominal a nivel L3 (anterior arriba)', tip: [40, 96], de: [10, 140],
   est: [['Oblicuo externo (mayor)', _E(120, 95, 104, 70, 'm1')], ['Oblicuo interno (menor)', _E(120, 95, 95, 62, 'm2')], ['Transverso del abdomen', _E(120, 95, 87, 54, 'm3')], ['Cavidad abdominal (vísceras)', _E(120, 95, 79, 46, 'o')], ['Recto del abdomen', _E(103, 28, 19, 8, 'm') + _E(137, 28, 19, 8, 'm')], ['Cuerpo vertebral', _E(120, 140, 14, 10, 'h')]],
   obj: 'Transverso del abdomen', mal: ['Oblicuo externo (mayor)', 'Oblicuo interno (menor)', 'Recto del abdomen'], q: '¿Qué músculo señala la flecha?',
   e: 'De superficial a profundo, los músculos anchos del abdomen son oblicuo externo, oblicuo interno y transverso. El transverso es el más profundo y sus fibras son horizontales. El recto del abdomen es anterior, dentro de su vaina.'},
  {id: 'img-05', ra: ['01'], tema: 17, region: 'Cuello', plano: 'Corte axial esquemático del cuello a nivel de C6 (anterior arriba)', tip: [148, 78], de: [210, 30],
   est: [['Esternocleidomastoideo', _E(40, 62, 18, 13, 'm') + _E(200, 62, 18, 13, 'm')], ['Lóbulo tiroideo', _E(92, 78, 13, 18, 'o') + _E(148, 78, 13, 18, 'o')], ['Tráquea', _E(120, 74, 11, 13, 'x')], ['Esófago', _E(121, 102, 9, 6, 'o')], ['Arteria carótida común', _E(68, 84, 6, 6, 'a') + _E(172, 84, 6, 6, 'a')], ['Vena yugular interna', _E(56, 90, 8, 7, 'v') + _E(184, 90, 8, 7, 'v')], ['Cuerpo vertebral', _E(120, 140, 22, 13, 'h')]],
   obj: 'Lóbulo tiroideo', mal: ['Esófago', 'Tráquea', 'Músculo esternocleidomastoideo'], q: '¿Qué estructura señala la flecha?',
   e: 'Los dos lóbulos tiroideos abrazan la tráquea por sus lados; lateral a ellos está la vaina carotídea (arteria carótida común, vena yugular interna y nervio vago). El esófago queda posterior a la tráquea, algo desviado a la izquierda.'},
  {id: 'img-06', ra: ['01'], tema: 26, region: 'Pie', plano: 'Esquema de una radiografía lateral del tobillo y el pie (dedos a la derecha)', tip: [119, 72], de: [50, 40],
   est: [['Tibia (extremo distal)', _R(100, 6, 36, 52, 'xr')], ['Astrágalo', _E(120, 72, 22, 13, 'xr')], ['Calcáneo', _E(105, 100, 34, 14, 'xr', 12)], ['Escafoides', _E(150, 82, 8, 11, 'xr')], ['Cuboides', _E(145, 108, 12, 10, 'xr')], ['Cuña', _E(170, 90, 10, 9, 'xr')], ['Metatarsiano', _E(207, 99, 34, 6, 'xr', 8)]],
   obj: 'Astrágalo', mal: ['Calcáneo', 'Escafoides', 'Cuboides'], q: '¿Qué hueso del tarso señala la flecha?',
   e: 'El astrágalo se articula con la tibia y el peroné (mortaja) por arriba, con el calcáneo por debajo y con el escafoides por delante. El calcáneo es el hueso posteroinferior que forma el talón.'},
  {id: 'img-07', ra: ['01'], tema: 12, region: 'Tórax', plano: 'Corte axial esquemático del tórax a nivel T8 (anterior arriba)', tip: [104, 128], de: [60, 170],
   est: [['Pulmones', _E(60, 100, 38, 50, 'lu') + _E(180, 100, 38, 50, 'lu')], ['Corazón (porción inferior)', _E(108, 68, 34, 22, 'o')], ['Esternón', _R(110, 20, 20, 6, 'h')], ['Costillas', _E(24, 108, 5, 14, 'h') + _E(216, 108, 5, 14, 'h') + _E(38, 52, 4, 12, 'h', -35) + _E(202, 52, 4, 12, 'h', 35) + _E(46, 150, 4, 12, 'h', 40) + _E(194, 150, 4, 12, 'h', -40)], ['Esófago', _E(123, 112, 6, 5, 'o2')], ['Aorta descendente', _E(104, 128, 8, 8, 'a')], ['Cuerpo vertebral', _E(120, 150, 17, 12, 'h')]],
   obj: 'Aorta descendente', mal: ['Esófago', 'Vena cava inferior', 'Conducto torácico'], q: '¿Qué estructura señala la flecha?',
   e: 'En el mediastino posterior la aorta descendente está a la izquierda y anterolateral a los cuerpos vertebrales; el esófago es más anterior y se desvía a la izquierda al acercarse al hiato esofágico. La vena cava inferior no está a este nivel en el mediastino posterior, sino cerca del hiato de T8.'},
  {id: 'img-08', ra: ['03'], tema: 34, region: 'Muslo', plano: 'Corte axial esquemático del tercio medio del muslo (anterior arriba)', tip: [130, 128], de: [200, 165],
   est: [['Fémur', _E(120, 98, 15, 15, 'h')], ['Cuádriceps femoral', _E(120, 42, 18, 12, 'm') + _E(170, 76, 22, 24, 'm') + _E(72, 76, 22, 24, 'm') + _E(120, 66, 20, 10, 'm')], ['Sartorio', _E(88, 44, 9, 6, 'm2')], ['Aductores', _E(66, 112, 16, 18, 'm2')], ['Isquiotibiales', _E(98, 148, 18, 14, 'm1') + _E(140, 150, 22, 14, 'm1')], ['Nervio ciático', _E(130, 126, 6, 5, 'n')], ['Arteria y vena femorales', _E(94, 70, 5, 5, 'a') + _E(86, 76, 6, 6, 'v')]],
   obj: 'Nervio ciático', mal: ['Nervio femoral', 'Nervio obturador', 'Nervio safeno'], q: 'La flecha señala un nervio. ¿Cuál es y qué músculos del muslo inerva?',
   fmt: {'Nervio ciático': 'Nervio ciático: inerva los isquiotibiales (compartimento posterior)', 'Nervio femoral': 'Nervio femoral: inerva el cuádriceps (compartimento anterior)', 'Nervio obturador': 'Nervio obturador: inerva los aductores (compartimento medial)', 'Nervio safeno': 'Nervio safeno: es solo sensitivo (rama del femoral)'},
   e: 'El nervio ciático discurre posterior al fémur entre los isquiotibiales, que inerva (menos la cabeza corta del bíceps, que va por el ramo fibular). Cada compartimento tiene su nervio: anterior, femoral; medial, obturador; posterior, ciático.'},
  {id: 'img-09', ra: ['03'], tema: 29, region: 'Pierna', plano: 'Corte axial esquemático del tercio medio de la pierna (anterior arriba)', tip: [128, 52], de: [200, 20],
   est: [['Tibia', _E(112, 70, 16, 12, 'h')], ['Peroné', _E(168, 86, 9, 8, 'h')], ['Membrana interósea', _P('M126 74 L160 84', 't', 3)], ['Tibial anterior', _E(128, 52, 12, 12, 'm')], ['Extensor largo de los dedos', _E(154, 60, 10, 9, 'm')], ['Fibulares', _E(186, 92, 12, 14, 'm1')], ['Tibial posterior y flexores profundos', _E(136, 92, 12, 8, 'm2') + _E(118, 98, 9, 8, 'm2')], ['Tríceps sural (sóleo y gemelos)', _E(116, 130, 38, 20, 'm1')]],
   obj: 'Tibial anterior', mal: ['Tibial posterior', 'Fibular largo', 'Sóleo'], q: 'La flecha señala un músculo. ¿Cuál es y qué acción tiene?',
   fmt: {'Tibial anterior': 'Tibial anterior: dorsiflexión y supinación del pie (n. fibular profundo)', 'Tibial posterior': 'Tibial posterior: flexión plantar e inversión (n. tibial)', 'Fibular largo': 'Fibular largo: eversión y flexión plantar (n. fibular superficial)', 'Sóleo': 'Sóleo: flexión plantar (n. tibial)'},
   e: 'El compartimento anterior contiene tibial anterior y extensores, inervados por el nervio fibular profundo; su lesión produce pie caído. Los compartimentos lateral y posterior tienen otros nervios y acciones (eversión; flexión plantar).'},
  {id: 'img-10', ra: ['03'], tema: 24, region: 'Rodilla', plano: 'Corte coronal esquemático de la rodilla derecha (visión anterior; la cara medial a la derecha de la imagen)', tip: [152, 72], de: [210, 40],
   est: [['Fémur distal', _R(78, 4, 84, 36, 'h') + _E(96, 46, 24, 16, 'h') + _E(144, 46, 24, 16, 'h')], ['Tibia proximal', _R(72, 78, 96, 14, 'h') + _R(106, 90, 28, 84, 'h')], ['Menisco lateral', _P('M72 66 L112 66 L108 78 L76 78 Z', 'c')], ['Menisco medial', _P('M128 66 L168 66 L164 78 L132 78 Z', 'c')], ['Ligamento colateral lateral (fibular)', _P('M72 48 L66 100', 't', 5)], ['Ligamento colateral medial (tibial)', _P('M168 48 L172 98', 't', 5)], ['Ligamentos cruzados', _P('M110 52 L130 78 M130 52 L110 78', 't', 3)], ['Cabeza del peroné', _E(60, 108, 10, 12, 'h')]],
   obj: 'Menisco medial', mal: ['Menisco lateral', 'Ligamento colateral medial (tibial)', 'Ligamento cruzado anterior'], q: 'La flecha señala una estructura del compartimento medial. ¿Cuál es y con qué se relaciona?',
   fmt: {'Menisco medial': 'Menisco medial: fibrocartílago en C, adherido a la cápsula y al ligamento colateral tibial', 'Menisco lateral': 'Menisco lateral: más móvil, sin adherencia al ligamento colateral fibular', 'Ligamento colateral medial (tibial)': 'Ligamento colateral tibial: refuerzo medial, limita el valgo', 'Ligamento cruzado anterior': 'Ligamento cruzado anterior: intracapsular, limita el cajón anterior'},
   e: 'El menisco medial se adhiere firmemente a la cápsula y al ligamento colateral tibial, por lo que es menos móvil y se lesiona con más frecuencia que el lateral; esta relación explica la «tríada de O’Donoghue» (LCA, colateral medial y menisco medial).'},
  {id: 'img-11', ra: ['03'], tema: 37, region: 'Muslo', plano: 'Esquema del triángulo de Scarpa derecho (visión anterior; lateral a la izquierda)', tip: [145, 66], de: [205, 30],
   est: [['Ligamento inguinal', _P('M24 16 L216 16', 't', 5)], ['Músculo sartorio', _P('M24 20 L120 168', 'm2', 9)], ['Músculo aductor largo', _P('M216 20 L120 168', 'm1', 9)], ['Nervio femoral', _E(96, 62, 6, 6, 'n')], ['Arteria femoral', _E(120, 64, 7, 7, 'a')], ['Vena femoral', _E(145, 66, 8, 8, 'v')], ['Vena safena magna', _P('M178 20 Q172 50 148 72', 'v', 3)]],
   obj: 'Vena femoral', mal: ['Arteria femoral', 'Nervio femoral', 'Vena safena magna'], q: 'La flecha señala el elemento más medial del paquete vasculonervioso. ¿Cuál es y qué recibe?',
   fmt: {'Vena femoral': 'Vena femoral: medial a la arteria; recibe a la vena safena magna', 'Arteria femoral': 'Arteria femoral: palpable bajo el ligamento inguinal; da la femoral profunda', 'Nervio femoral': 'Nervio femoral: lateral, fuera de la vaina femoral', 'Vena safena magna': 'Vena safena magna: superficial; desemboca en la vena femoral'},
   e: 'Los elementos del triángulo de Scarpa, de lateral a medial, son nervio, arteria y vena (NAVY). La vena femoral recibe a la safena magna en la desembocadura (cayado), y medial a ella queda el conducto femoral con los ganglios inguinales profundos.'},
  {id: 'img-12', ra: ['03'], tema: 13, region: 'Tronco', plano: 'Esquema del diafragma visto desde abajo (anterior arriba)', tip: [112, 100], de: [40, 40],
   est: [['Porción muscular del diafragma', _E(120, 95, 104, 74, 'm')], ['Centro tendinoso', _E(120, 70, 42, 28, 't') + _E(76, 86, 24, 20, 't') + _E(164, 86, 24, 20, 't')], ['Foramen de la vena cava', _E(146, 62, 9, 9, 'v')], ['Hiato esofágico', _E(112, 100, 8, 11, 'o2')], ['Hiato aórtico', _E(120, 134, 8, 9, 'a')], ['Pilares del diafragma', _E(104, 134, 8, 22, 'm1') + _E(136, 134, 8, 22, 'm1')], ['Cuerpo vertebral', _E(120, 164, 16, 9, 'h')]],
   obj: 'Hiato esofágico', mal: ['Foramen de la vena cava', 'Hiato aórtico', 'Centro tendinoso'], q: 'La flecha señala una abertura del diafragma. ¿Cuál es y qué la atraviesa?',
   fmt: {'Hiato esofágico': 'Hiato esofágico (T10): esófago y troncos vagales', 'Foramen de la vena cava': 'Foramen de la vena cava (T8): vena cava inferior', 'Hiato aórtico': 'Hiato aórtico (T12): aorta y conducto torácico', 'Centro tendinoso': 'Centro tendinoso: sin abertura; es el tendón central'},
   e: 'El hiato esofágico está en la porción muscular (pilar derecho) y por eso la contracción del diafragma ayuda a cerrar la unión esofagogástrica. El foramen de la vena cava está en el tendón (se abre con la inspiración) y el aórtico es retrocrural y no se comprime al respirar.'},
  {id: 'img-13', ra: ['03'], tema: 21, region: 'Pelvis', plano: 'Corte axial esquemático de la cadera derecha (anterior arriba)', tip: [96, 54], de: [30, 20],
   est: [['Cabeza femoral', _E(120, 104, 22, 22, 'h')], ['Acetábulo', _P('M92 96 Q96 140 126 134', 'h', 8)], ['Iliopsoas', _E(96, 54, 18, 11, 'm')], ['Pectíneo', _E(138, 58, 12, 8, 'm2')], ['Vasos femorales', _E(118, 48, 5, 5, 'a') + _E(128, 50, 6, 6, 'v')], ['Glúteo mayor', _E(150, 156, 34, 18, 'm1')], ['Nervio ciático', _E(112, 142, 6, 5, 'n')]],
   obj: 'Músculo iliopsoas', mal: ['Músculo pectíneo', 'Músculo glúteo mayor', 'Nervio ciático'], q: 'La flecha señala un músculo anterior a la articulación. ¿Cuál es y qué acción tiene?',
   fmt: {'Músculo iliopsoas': 'Iliopsoas: flexor de la cadera; anterior a la articulación', 'Músculo pectíneo': 'Pectíneo: flexor y aductor del muslo; medial al iliopsoas', 'Músculo glúteo mayor': 'Glúteo mayor: extensor de la cadera; posterior', 'Nervio ciático': 'Nervio ciático: posterior a la articulación; no es un músculo'},
   e: 'El iliopsoas pasa por delante de la cabeza femoral y se inserta en el trocánter menor: es el flexor principal de la cadera. El glúteo mayor es el extensor posterior; el pectíneo, más medial, aduce y flexiona.'},
  {id: 'img-14', ra: ['03'], tema: 24, region: 'Rodilla', plano: 'Corte sagital esquemático de la rodilla (anterior a la izquierda)', tip: [114, 78], de: [180, 30],
   est: [['Fémur (cóndilo)', _E(112, 40, 30, 30, 'h') + _R(98, 4, 28, 8, 'h')], ['Tibia', _R(92, 96, 44, 76, 'h')], ['Rótula', _E(60, 54, 8, 16, 'h')], ['Ligamento rotuliano', _P('M62 70 L90 100', 't', 3)], ['Ligamento cruzado anterior', _P('M124 62 L108 98', 't', 3)], ['Ligamento cruzado posterior', _P('M104 62 L128 98', 'a2', 3)]],
   obj: 'Ligamento cruzado anterior', mal: ['Ligamento cruzado posterior', 'Ligamento rotuliano', 'Tendón del cuádriceps'], q: 'La flecha señala un ligamento intracapsular. ¿Cuál es y qué movimiento limita?',
   fmt: {'Ligamento cruzado anterior': 'LCA: limita el desplazamiento anterior de la tibia', 'Ligamento cruzado posterior': 'LCP: limita el desplazamiento posterior de la tibia', 'Ligamento rotuliano': 'Ligamento rotuliano: extraarticular; continúa al tendón del cuádriceps', 'Tendón del cuádriceps': 'Tendón del cuádriceps: extraarticular; anterior'},
   e: 'El LCA va del fémur (cara medial del cóndilo lateral) hacia la parte anterior de la tibia, por eso la limita en su traslación anterior. El LCP lo hace en sentido contrario. Rotuliano y cuadricipital son extraarticulares.'}
];
/* de IMG_DEF a la forma que usa la app: opciones (la correcta es obj) y los svg compuestos */
const IMAGENES = IMG_DEF.map(d => ({id: d.id, ra: d.ra, tema: d.tema, region: d.region, plano: d.plano, q: d.q, e: d.e, tip: d.tip, de: d.de, est: d.est,
  o: [d.obj, ...d.mal].map(n => (d.fmt && d.fmt[n]) || n), obj: (d.fmt && d.fmt[d.obj]) || d.obj}));

/* ══ Casos anatomofuncionales con pistas graduadas (patrón «tutor», RA03). Cada caso: enunciado · pregunta · 4 opciones (la correcta es la primera; se barajan) · 3 pistas de menos a más ayuda
   que NO nombran la solución · explicación de las relaciones. «tabu» son las raíces de palabra que ni la pista ni la IA pueden pronunciar antes de que el estudiante responda.
   Casos ficticios con fines docentes. TODO pendiente de revisión por el responsable. ══ */
const CASOS = [
  {id: 'caso-01', ra: ['03'], tema: 34, titulo: 'Pie caído tras una fractura del cuello del peroné', enun: 'Varón de 24 años, futbolista. Tras una fractura del cuello del peroné derecho y un yeso muy ajustado, no puede levantar la punta del pie al caminar: el pie «cuelga» y arrastra los dedos (marcha en estepaje). Tiene además anestesia en el dorso del pie y en la cara lateral de la pierna. La flexión plantar está conservada.', pregunta: '¿Qué nervio está lesionado?',
   o: ['Nervio fibular (peroneo) común', 'Nervio tibial', 'Nervio femoral', 'Nervio obturador'],
   pistas: ['Piensa qué grupo muscular levanta el pie y qué músculos, en cambio, siguen funcionando (flexión plantar). ¿Qué compartimentos de la pierna están afectados?', 'El nervio ciático se divide en dos ramas por encima de la rodilla. Una de ellas rodea el cuello del peroné, muy superficial y sin protección muscular.', 'La rama que rodea el cuello del peroné se divide después en un ramo profundo (compartimento anterior) y uno superficial (compartimento lateral y piel del dorso del pie).'],
   e: 'El nervio ciático poplíteo externo (fibular común) rodea el cuello del peroné, donde es superficial y vulnerable. Su lesión paraliza los compartimentos anterior (dorsiflexión, fibular profundo) y lateral (eversión, fibular superficial), de ahí el pie caído. La flexión plantar la hace el tibial, intacto.', tabu: ['fibular', 'peroneo', 'ciático poplíteo externo']},
  {id: 'caso-02', ra: ['03'], tema: 15, titulo: 'Bulto inguinal que desciende al escroto', enun: 'Varón de 58 años con un bulto en la ingle derecha que aparece al toser y desciende hasta el escroto; se reduce al tumbarse. En la exploración, al reducir la hernia y presionar el orificio, se palpa que el saco sale lateral a los vasos epigástricos inferiores y sigue el cordón espermático.', pregunta: '¿Por qué orificio inicia su trayecto este saco herniario?',
   o: ['Por el anillo inguinal profundo, lateral a los vasos epigástricos inferiores', 'Por el triángulo de Hesselbach, medial a los vasos epigástricos inferiores', 'Por el anillo femoral, bajo el ligamento inguinal', 'Por el hiato del aductor mayor'],
   pistas: ['Repasa la pared posterior del trayecto inguinal: ¿qué estructura vascular sirve de referencia para separar los dos puntos débiles?', 'El saco acompaña al cordón espermático desde el principio de su trayecto, no atraviesa la pared por otro sitio.', 'El cordón espermático entra en el trayecto por un orificio de la fascia transversal situado lateral a los vasos epigástricos.'],
   e: 'La hernia que sale lateral a los vasos epigástricos inferiores y acompaña al cordón es indirecta: entra por el anillo inguinal profundo (en la fascia transversal). Las directas salen medialmente, por el triángulo de Hesselbach; las femorales, bajo el ligamento inguinal por el anillo femoral.', tabu: ['indirecta', 'anillo inguinal profundo']},
  {id: 'caso-03', ra: ['03'], tema: 33, titulo: 'Dificultad para subir escaleras tras una cirugía pélvica', enun: 'Mujer de 61 años tras una histerectomía con hematoma retroperitoneal. Refiere que «la rodilla se dobla» al subir escaleras y no puede extenderla contra resistencia. Hay hipoestesia en la cara anterior del muslo y en la cara medial de la pierna. El reflejo rotuliano está disminuido.', pregunta: '¿Qué nervio está afectado?',
   o: ['Nervio femoral (crural)', 'Nervio obturador', 'Nervio ciático', 'Nervio glúteo superior'],
   pistas: ['¿Qué músculo extiende la rodilla y de qué raíces recibe inervación? Relaciónalo con el reflejo rotuliano.', 'Este nervio nace del plexo lumbar (L2-L4) y discurre entre el psoas y el ilíaco, donde un hematoma puede comprimirlo.', 'Después pasa bajo el ligamento inguinal, lateral a los grandes vasos del muslo; sus ramas cutáneas terminan en el nervio safeno.'],
   e: 'El nervio femoral inerva el cuádriceps (extensión de la rodilla, reflejo rotuliano) y da sensibilidad a la cara anterior del muslo y, por el safeno, a la cara medial de la pierna. Un hematoma en la vaina del psoas lo comprime.', tabu: ['femoral', 'crural']},
  {id: 'caso-04', ra: ['03'], tema: 22, titulo: 'Cojera tras una inyección glútea', enun: 'Niño de 8 años que, tras una inyección intramuscular en la nalga, cojea. Al apoyarse sobre la pierna derecha, la pelvis izquierda desciende (signo de Trendelenburg positivo). La extensión de la cadera y la flexión de la rodilla son normales.', pregunta: '¿Qué estructura nerviosa se ha lesionado?',
   o: ['Nervio glúteo superior', 'Nervio glúteo inferior', 'Nervio ciático', 'Nervio pudendo'],
   pistas: ['Para mantener la pelvis horizontal en apoyo monopodal, ¿qué músculos abducen la cadera y de qué nervio dependen?', 'La extensión de la cadera, que depende del glúteo mayor, está conservada: por tanto no es el nervio de ese músculo.', 'Sale de la pelvis por el agujero ciático mayor por encima del piramidal, y no por debajo.'],
   e: 'Los glúteos medio y menor (abductores y estabilizadores de la pelvis) están inervados por el nervio glúteo superior, que sale por encima del piramidal. El glúteo mayor (extensor) lo inerva el glúteo inferior. La inyección debe ponerse en el cuadrante superoexterno para evitar el ciático.', tabu: ['glúteo superior', 'gluteo superior']},
  {id: 'caso-05', ra: ['03'], tema: 19, titulo: 'Elevación de un hemidiafragma tras cirugía del cuello', enun: 'Varón de 49 años operado de un tumor del cuello. En una radiografía de tórax posterior se observa elevación de la hemicúpula diafragmática izquierda y la espirometría muestra una reducción de la capacidad vital. El diafragma es un músculo del tórax, pero la lesión ocurrió en el cuello.', pregunta: '¿Qué nervio ha sido lesionado y de qué raíces procede?',
   o: ['Nervio frénico, de C3-C5', 'Nervio vago, de los pares craneales', 'Nervios intercostales, de T1-T11', 'Nervio accesorio, de C1-C5'],
   pistas: ['El diafragma se forma a partir del septo transverso, que se origina en la región cervical y desciende. ¿Qué implica para su inervación?', 'La inervación motora procede de un plexo cervical (ramos ventrales de los nervios cervicales altos).', 'Desciende por delante del músculo escaleno anterior y atraviesa el mediastino entre la pleura y el pericardio.'],
   e: 'El nervio frénico (C3-C5, plexo cervical) da inervación motora al diafragma; desciende por delante del escaleno anterior y por el mediastino. Su lesión eleva la hemicúpula y reduce la ventilación. Esta relación se explica por la ontogenia del septo transverso.', tabu: ['frénico', 'frenico']},
  {id: 'caso-06', ra: ['03'], tema: 35, titulo: 'Pie frío tras una luxación de rodilla', enun: 'Varón de 33 años con luxación posterior de la rodilla en un accidente de moto. Tras la reducción, el pie está frío y pálido, con ausencia de pulsos pedio y tibial posterior. Hay un hematoma en la fosa poplítea.', pregunta: '¿Qué vaso está más probablemente lesionado?',
   o: ['Arteria poplítea', 'Arteria femoral profunda', 'Vena safena magna', 'Arteria glútea inferior'],
   pistas: ['Mira la disposición de los elementos del rombo poplíteo, de superficial a profundo, y cuál queda pegado al fémur y a la cápsula.', 'Este vaso es una continuación de la arteria femoral al salir del hiato del aductor mayor y se divide en dos troncos bajo la rodilla.', 'Está fija en dos puntos (hiato del aductor y arco del sóleo), así que no puede «escapar» cuando la tibia se desplaza.'],
   e: 'La arteria poplítea es el elemento más profundo de la fosa poplítea, pegada a la cápsula posterior, y está anclada proximalmente (hiato del aductor) y distalmente (arco del sóleo). Una luxación posterior de la rodilla la desgarra o la comprime y deja sin pulsos distales: urgencia vascular.', tabu: ['poplítea', 'poplitea']},
  {id: 'caso-07', ra: ['03'], tema: 16, titulo: 'Hormigueo en la mano al elevar los brazos', enun: 'Mujer de 35 años, peluquera. Presenta parestesias en la mano y la cara medial del antebrazo, y debilidad del pulso radial cuando mantiene los brazos elevados. La radiografía muestra una costilla cervical.', pregunta: '¿Entre qué estructuras queda comprimido el paquete que causa los síntomas?',
   o: ['Entre los músculos escaleno anterior y escaleno medio (arteria subclavia y plexo braquial)', 'Entre el esternocleidomastoideo y el trapecio (nervio accesorio)', 'Entre el escaleno anterior y el esternocleidomastoideo (vena yugular)', 'Entre el diafragma y la pleura (nervio frénico)'],
   pistas: ['Piensa qué estructuras vasculares y nerviosas salen del cuello hacia el miembro superior y por qué espacio muscular pasan.', 'La vena subclavia pasa por delante de un músculo; arteria y nervios, por detrás de él.', 'El espacio está entre dos de los músculos del grupo lateral del cuello (escalenos).'],
   e: 'La arteria subclavia y las raíces o troncos del plexo braquial pasan por el espacio interescalénico (entre escaleno anterior y medio). Una costilla cervical o la hipertrofia de los escalenos reducen ese espacio y causan el síndrome del desfiladero torácico. La vena subclavia pasa por delante del escaleno anterior.', tabu: ['interescal', 'escaleno anterior y']},
  {id: 'caso-08', ra: ['03'], tema: 17, titulo: 'Hombro caído tras una biopsia de ganglio cervical', enun: 'Varón de 40 años al que se extirpó un ganglio de la región lateral del cuello. Desde la cirugía no puede encoger bien el hombro derecho, la escápula está caída y rotada, y al girar la cabeza hacia la izquierda hay debilidad. La sensibilidad cutánea es normal.', pregunta: '¿Qué nervio ha sido lesionado?',
   o: ['Nervio accesorio (XI par)', 'Nervio frénico', 'Nervio hipogloso', 'Nervio torácico largo'],
   pistas: ['Fíjate en qué músculos fallan (elevación del hombro y giro de la cabeza) y en que no hay déficit sensitivo: es un nervio fundamentalmente motor.', 'Uno de los músculos afectados es el esternocleidomastoideo; otro es un músculo superficial de la nuca y el dorso del hombro.', 'Es un par craneal que discurre por el triángulo posterior del cuello, muy superficial.'],
   e: 'El nervio accesorio (XI) inerva el esternocleidomastoideo y el trapecio. En el triángulo posterior del cuello es superficial y vulnerable en biopsias ganglionares. Su lesión produce hombro caído y debilidad del giro de la cabeza hacia el lado contrario.', tabu: ['accesorio']},
  {id: 'caso-09', ra: ['03'], tema: 18, titulo: 'Punción lumbar en un adulto', enun: 'Un residente va a realizar una punción lumbar a una mujer de 45 años. Su tutor le indica que la haga en el espacio L3-L4 o L4-L5 y nunca por encima de L2. La referencia palpable es la línea que une las crestas ilíacas.', pregunta: '¿Qué relación anatómica justifica esa recomendación?',
   o: ['La médula termina hacia L1-L2 (cono medular) y el saco dural llega hasta S2', 'La médula llega hasta S2, pero las raíces se agrupan en L3', 'Las vértebras lumbares no tienen apófisis espinosas', 'El líquido cefalorraquídeo solo existe por debajo de L3'],
   pistas: ['Durante el desarrollo, la columna crece más que la médula espinal. ¿Qué consecuencia tiene sobre la correspondencia entre nivel medular y nivel vertebral?', 'En el adulto, el extremo de la médula no coincide con el final del conducto vertebral: hay un conjunto de raíces nerviosas en el espacio subaracnoideo inferior.', 'Ese conjunto de raíces flota en el líquido cefalorraquídeo y se desplaza ante la aguja, mientras que la médula no.'],
   e: 'Por el ascenso aparente de la médula, el cono medular termina hacia L1-L2 en el adulto; por debajo está la cola de caballo flotando en el saco dural (hasta S2). Una punción en L3-L5 recoge líquido sin riesgo de lesionar la médula. Es un ejemplo de relación segmentaria entre niveles medulares y vertebrales.', tabu: ['cono medular', 'cola de caballo']},
  {id: 'caso-10', ra: ['03'], tema: 40, titulo: 'Anciana con la pierna acortada y girada hacia fuera', enun: 'Mujer de 82 años tras una caída. Está tumbada con el miembro inferior derecho acortado y con el pie girado hacia fuera (rotación externa). Se diagnostica una fractura del cuello femoral con ascenso del fragmento distal.', pregunta: '¿Por qué queda el miembro rotado externamente?',
   o: ['Porque, rota la continuidad ósea, los rotadores externos actúan sin oposición sobre el fragmento distal', 'Porque se ha lesionado el nervio ciático y quedan libres los rotadores internos', 'Porque el cuádriceps está paralizado', 'Porque el glúteo mayor se ha seccionado'],
   pistas: ['Piensa qué músculos están insertados en el fragmento proximal y cuáles en el distal, y en qué dirección tira cada grupo.', 'Los rotadores externos (piramidal, obturadores, géminos, cuadrado femoral) se insertan en el extremo proximal del fémur, cerca del trocánter mayor.', 'El peso del miembro también cae hacia fuera cuando no hay estabilidad ósea, y el fragmento distal asciende por la tracción de los músculos largos.'],
   e: 'En las fracturas del cuello femoral, el fragmento distal se desplaza hacia arriba por los músculos largos que cruzan la cadera (acortamiento) y los rotadores externos actúan sin oposición al perder el apoyo del cuello y de los ligamentos, de modo que el pie queda en rotación externa. El nervio ciático no tiene por qué estar lesionado.', tabu: ['rotación externa', 'rotacion externa']},
  {id: 'caso-11', ra: ['03'], tema: 27, titulo: 'Esguince de tobillo al pisar un bordillo', enun: 'Futbolista de 19 años que, al pisar el borde de un bordillo, se tuerce el pie hacia dentro (inversión con flexión plantar). Hay dolor e hinchazón delante y debajo del maléolo externo, y el cajón anterior del astrágalo es positivo.', pregunta: '¿Qué ligamento se lesiona con más frecuencia en este mecanismo?',
   o: ['Ligamento talofibular anterior', 'Ligamento deltoideo', 'Ligamento calcaneofibular posterior', 'Ligamento plantar largo'],
   pistas: ['El mecanismo (inversión + flexión plantar) tensa los ligamentos del lado lateral, no del medial. ¿Cuántos ligamentos forman el complejo lateral?', 'Es el más débil y el que primero cede del complejo ligamentoso lateral del tobillo.', 'Une el borde anterior del maléolo lateral con el cuello del astrágalo.'],
   e: 'El complejo lateral (talofibular anterior, calcaneofibular y talofibular posterior) resiste la inversión. El talofibular anterior es el más débil y se tensa con la flexión plantar, así que es el primero en lesionarse. El ligamento deltoideo (medial) es más resistente y se lesiona en la eversión.', tabu: ['talofibular anterior']},
  {id: 'caso-12', ra: ['03'], tema: 18, titulo: 'Dolor ciático por una hernia discal posterolateral L4-L5', enun: 'Varón de 44 años con lumbalgia que irradia por la cara lateral de la pierna hasta el dorso del pie y el primer dedo. Tiene debilidad para elevar el dedo gordo. La resonancia muestra una hernia discal posterolateral L4-L5.', pregunta: '¿Qué raíz nerviosa se comprime típicamente con esta hernia?',
   o: ['La raíz L5', 'La raíz L4', 'La raíz S1', 'La raíz L3'],
   pistas: ['Cada raíz sale por el agujero intervertebral bajo la vértebra de su mismo número (en la región lumbar). Para una hernia entre dos vértebras, piensa qué raíz atraviesa ese nivel y cuál pasa por debajo.', 'Una hernia posterolateral comprime la raíz que está de paso hacia el agujero inferior, no la que sale en ese mismo espacio.', 'La raíz comprimida corresponde a la vértebra inferior del disco herniado.'],
   e: 'En la columna lumbar cada raíz sale por el agujero intervertebral por debajo de la vértebra del mismo número: L4 sale por L4-L5. Una hernia posterolateral L4-L5 comprime la raíz que baja hacia el agujero siguiente, L5 (dermatoma lateral de la pierna, dorso del pie y primer dedo; extensor largo del dedo gordo).', tabu: ['l5']},
  {id: 'caso-13', ra: ['03'], tema: 33, titulo: 'No puede cruzar las piernas', enun: 'Mujer de 52 años tras una cirugía de ganglios pélvicos. Refiere dificultad para cruzar las piernas y la marcha es insegura con los muslos separados. Presenta hipoestesia en una pequeña zona de la cara medial del muslo. La extensión de la rodilla es normal.', pregunta: '¿Qué nervio está afectado?',
   o: ['Nervio obturador', 'Nervio femoral', 'Nervio ciático', 'Nervio pudendo'],
   pistas: ['¿Qué movimiento permite cruzar una pierna sobre otra y qué grupo muscular lo realiza?', 'Ese grupo ocupa el compartimento medial del muslo; el cuádriceps, normal, queda descartado.', 'Este nervio nace del plexo lumbar (L2-L4), baja por la pared lateral de la pelvis y sale por un canal óseo-fibroso de la pelvis.'],
   e: 'El nervio obturador (L2-L4) inerva los aductores del muslo (aductor largo, corto, magno parcialmente, grácil) y da una zona sensitiva medial. Pasa por el canal obturador, cerca de los ganglios pélvicos, por lo que es vulnerable en cirugía oncológica de pelvis.', tabu: ['obturador']}
];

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

