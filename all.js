const APP="1021";const APP_NAME="RutaAnatomIA";const LOGO_ICON="target";const LANGS_ON=["es", "en", "pt"];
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

/* ══ Diccionarios de la app (generado por tools/gen_i18n.py a partir de tools/traducciones.py y app.json). Español = idioma de origen. ══ */
const I18N = {
 "en": {
  "title": "RutaAnatomIA · Spaced practice, unlabelled sectional diagrams and hint-based cases for Human Anatomy I",
  "hero.eyebrow": "1021 Human Anatomy I · Degree in Medicine · Miguel Hernández University of Elche",
  "hero.h1": "Walk through the human body <em>without labels</em>: review, recognise and reason",
  "hero.lede": "Formative, ungraded practice for Human Anatomy I: spaced review with a route that tells you why each question comes up, unlabelled sectional diagrams by region, and cases with hints that never give away the answer. Everything assessable is marked by code and works without an AI key.",
  "s.empezar": "Start",
  "s.ejemplo": "See an example",
  "s.en_revision": "Version pending review by the person responsible for the subject",
  "s.j1b": "You review with a route",
  "s.j1s": "Questions with spaced repetition: the app tells you why each one comes up.",
  "s.j2b": "You recognise without labels",
  "s.j2s": "Sectional diagrams by region: name the structure being pointed at.",
  "s.j3b": "You reason with hints",
  "s.j3s": "Anatomo-functional cases with hints that never give away the solution.",
  "s.zl": "<li>Your progress and your answers, stored in this browser</li><li>Your AI key, if you use one</li><li>The marking of questions, diagrams and cases, done by code</li>",
  "s.zn": "<li>Only if you ask for an AI hint or explanation: the case statement and an excerpt of the guide</li><li>Before the first send you see what goes out</li><li>The AI never grades</li>",
  "s.prof": "Teacher panel",
  "s.prof.paso": "Separate section",
  "s.prof.lede": "Bank coverage, content review, export and own material. It has no password and collects no student data.",
  "s.paso1": "Step 1 of 4",
  "s.paso2": "Step 2 of 4",
  "s.paso3": "Step 3 of 4",
  "s.paso4": "Step 4 of 4",
  "s.repaso": "Spaced review",
  "s.repaso.lede": "Answer first and check afterwards: recalling without looking fixes more than re-reading. The route is recalculated after every answer.",
  "s.reconocer": "Recognise without labels",
  "s.reconocer.lede": "Sectional diagrams by region. Each numbered point marks a structure: tell the app which one it is.",
  "s.casos": "Cases with hints",
  "s.casos.lede": "Reason through the anatomo-functional relationship. Hints guide you but never name the solution.",
  "s.progreso": "My progress",
  "s.progreso.lede": "Where you stand and what to review. It is a guide for studying, not a grade.",
  "s.enviar": "Send",
  "f.pie": "Formative, ungraded practice tool: the AI can make mistakes, never grades, and all content is pending review by the person responsible for the subject. Your progress is stored only in this browser.",
  "Repaso": "Review",
  "Reconocer": "Recognise",
  "Casos": "Cases",
  "Progreso": "Progress",
  "Profesorado": "Teachers",
  "Empezar": "Start",
  "Prueba el ejemplo: no necesita clave.": "Try the example: no key needed.",
  "Siguiente: reconocer": "Next: recognise",
  "Responde y comprueba; la ruta se adapta.": "Answer and check; the route adapts.",
  "Siguiente: casos": "Next: cases",
  "Nombra la estructura señalada por cada punto.": "Name the structure marked by each point.",
  "Siguiente: progreso": "Next: progress",
  "Razona el caso; las pistas no dan la solución.": "Reason through the case; hints do not give the solution.",
  "Tu progreso es una orientación, no una nota.": "Your progress is a guide, not a grade.",
  "¿Qué hace?": "What does it do?",
  "Es una práctica formativa y sin nota para Anatomía Humana I: repaso espaciado de preguntas, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. Todo se corrige por código.": "It is formative, ungraded practice for Human Anatomy I: spaced review of questions, recognition of structures in unlabelled diagrams and cases with hints. Everything is marked by code.",
  "Ruta explicable": "Explainable route",
  "Cada pregunta del repaso viene con su motivo: diagnóstico inicial, repaso vencido o bloque con menor dominio estimado. Las reglas son fijas: mismos datos, misma ruta.": "Every review question comes with its reason: initial diagnosis, overdue review or the block with the lowest estimated mastery. The rules are fixed: same data, same route.",
  "Repetición espaciada": "Spaced repetition",
  "Si aciertas, la pregunta vuelve en 1, 3, 7, 16 y 35 días; si fallas, vuelve en unos 10 minutos. Recuperar de memoria y distribuir el estudio en el tiempo mejora la retención (Roediger y Karpicke, 2006, doi:10.1111/j.1467-9280.2006.01693.x; Cepeda et al., 2006, doi:10.1037/0033-2909.132.3.354; Dunlosky et al., 2013, doi:10.1177/1529100612453266).": "If you get it right, the question returns after 1, 3, 7, 16 and 35 days; if you get it wrong, it returns in about 10 minutes. Recalling from memory and spreading study over time improves retention (Roediger and Karpicke, 2006, doi:10.1111/j.1467-9280.2006.01693.x; Cepeda et al., 2006, doi:10.1037/0033-2909.132.3.354; Dunlosky et al., 2013, doi:10.1177/1529100612453266).",
  "Dominio estimado": "Estimated mastery",
  "Es una estimación orientativa por resultado de aprendizaje (RA) y bloque, con olvido de media vida de 30 días. No es una nota ni predice el examen.": "It is an indicative estimate per learning outcome (LO) and block, with forgetting at a 30-day half-life. It is not a grade and does not predict the exam.",
  "La IA": "The AI",
  "Es opcional: da pistas por niveles (sin nombrar la solución, lo comprueba el código) y explica relaciones con citas de la guía que el código verifica. Nunca pone nota. Funciona con OpenAI, Gemini o Claude con tu propia clave.": "It is optional: it gives hints by level (without naming the solution, which the code checks) and explains relationships with quotes from the guide that the code verifies. It never grades. It works with OpenAI, Gemini or Claude using your own key.",
  "Contenido pendiente de revisión": "Content pending review",
  "Todas las preguntas, esquemas y casos están pendientes de revisión por el responsable de la asignatura. Los esquemas son ilustrativos, no están a escala y no sustituyen a un atlas.": "All questions, diagrams and cases are pending review by the person responsible for the subject. The diagrams are illustrative, not to scale, and do not replace an atlas.",
  "Idioma del contenido": "Content language",
  "La interfaz está en español, inglés y portugués. Los enunciados y la terminología anatómica están en castellano, el idioma de la asignatura (el ejemplo sí está en los tres idiomas).": "The interface is in Spanish, English and Portuguese. The question statements and anatomical terminology are in Spanish, the language of the subject (the example is in all three languages).",
  "Límites": "Limits",
  "No sustituye a la disección ni a las clases. No hay datos de investigación ni de seguimiento: no se envía nada de tu progreso.": "It does not replace dissection or classes. There is no research or tracking data: nothing about your progress is sent anywhere.",
  "Embriología y cronología": "Embryology and chronology",
  "Orientación y planos": "Orientation and planes",
  "Relaciones topográficas": "Topographic relations",
  "Nómina anatómica": "Anatomical terminology",
  "Biomecánica": "Biomechanics",
  "recordar": "remember",
  "comprender": "understand",
  "aplicar": "apply",
  "analizar": "analyse",
  "Cuello": "Neck",
  "Abdomen": "Abdomen",
  "Corte transversal esquemático del cuello": "Schematic transverse section of the neck",
  "Corte transversal esquemático del abdomen (nivel lumbar)": "Schematic transverse section of the abdomen (lumbar level)",
  "Pendiente de revisión por el responsable": "Pending review by the person responsible",
  "Contenido anatómico en castellano, el idioma de la asignatura.": "Anatomical content in Spanish, the language of the subject.",
  "Diagnóstico inicial: aún no tengo datos de «{0}». Una pregunta de cada bloque ayuda a calibrar tu ruta.": "Initial diagnosis: I have no data yet on “{0}”. One question from each block helps calibrate your route.",
  "Toca repasar: la respondiste hace {0} día(s), está en la caja {1} de 5 y tienes {2} repaso(s) vencido(s).": "Time to review: you answered it {0} day(s) ago, it is in box {1} of 5 and you have {2} overdue review(s).",
  "Pregunta nueva de «{0}», tu bloque con menor dominio estimado ({1}).": "New question from “{0}”, your block with the lowest estimated mastery ({1}).",
  "sin datos": "no data",
  "No hay nada vencido ni nuevo: se adelanta el repaso que antes toca (en unas {0} h).": "Nothing is overdue or new: the review that is due soonest is brought forward (in about {0} h).",
  "Ejemplo de demostración: no cambia tu progreso real.": "Demonstration example: it does not change your real progress.",
  "Vuelve a salir enseguida.": "It will come up again soon.",
  "Vuelve a salir en unos {0} min.": "It will come up again in about {0} min.",
  "Vuelve a salir en unos {0} día(s).": "It will come up again in about {0} day(s).",
  "Llevas {0} elemento(s) practicados y {1} repaso(s) vencido(s).": "You have practised {0} item(s) and have {1} overdue review(s).",
  "Seguir con el repaso": "Continue reviewing",
  "Ejemplo de demostración, sin usar la IA y sin tocar tu progreso": "Demonstration example, without using the AI and without touching your progress",
  "Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.": "About {0} characters will be sent to {1}. {2} personal data item(s) have been masked.",
  "Muestra del envío:": "Sample of what will be sent:",
  "Salir del ejemplo": "Leave the example",
  "Sesión terminada": "Session finished",
  "Has acertado {0} de {1} a la primera. Es un dato para orientarte, no una calificación.": "You got {0} of {1} right first time. It is a data point to guide you, not a grade.",
  "Nueva sesión": "New session",
  "Ver mi progreso": "See my progress",
  "No hay preguntas en el banco.": "There are no questions in the bank.",
  "Pregunta {0} de {1}": "Question {0} of {1}",
  "tema {0}": "topic {0}",
  "Por qué te toca esta pregunta": "Why this question comes up",
  "Siguiente pregunta": "Next question",
  "Comprobar": "Check",
  "Correcto.": "Correct.",
  "No es esa.": "Not that one.",
  "La respuesta correcta es: {0}": "The correct answer is: {0}",
  "Elige una opción primero": "Choose an option first",
  "Esquema seccional sin etiquetas: «{0}». Señalado el punto {1} de {2}.": "Unlabelled sectional diagram: “{0}”. Point {1} of {2} is marked.",
  "Anterior": "Anterior",
  "Posterior": "Posterior",
  "Derecha": "Right",
  "Izquierda": "Left",
  "Región": "Region",
  "Recorrido de la región: {0} punto(s); {1} ya bien asentado(s).": "Route through the region: {0} point(s); {1} already well established.",
  "Esquema ilustrativo, no a escala.": "Illustrative diagram, not to scale.",
  "Por qué te toca este punto": "Why this point comes up",
  "¿Qué estructura señala el punto {0}?": "Which structure does point {0} mark?",
  "Siguiente punto": "Next point",
  "Era el punto {0}: {1}.": "It was point {0}: {1}.",
  "Elige un caso": "Choose a case",
  "resuelto": "solved",
  "sin resolver": "unsolved",
  "Pista {0}": "Hint {0}",
  "Pista de la IA, pendiente de revisión": "AI hint, pending review",
  "Se quitó {0} frase(s) que nombraban la solución.": "{0} sentence(s) that named the solution were removed.",
  "Todos los casos": "All cases",
  "Pistas": "Hints",
  "Pedir una pista": "Ask for a hint",
  "Reformular la última pista con IA": "Rephrase the last hint with AI",
  "Ver la solución": "See the solution",
  "Esa no es. Pide una pista o prueba otra opción.": "That is not it. Ask for a hint or try another option.",
  "Solución": "Solution",
  "La respuesta es: {0}": "The answer is: {0}",
  "Ver una explicación de IA de ejemplo (simulada)": "See an example AI explanation (simulated)",
  "Explicar las relaciones con IA": "Explain the relationships with AI",
  "Repetir el caso": "Repeat the case",
  "La IA citó una respuesta distinta a la correcta: se descarta su explicación.": "The AI quoted an answer different from the correct one: its explanation is discarded.",
  "La explicación contenía una calificación: se ha eliminado (la IA no califica).": "The explanation contained a grade: it has been removed (the AI does not grade).",
  "Recontado por el código: {0} relación(es) con cita verificada en la guía (la IA declaró {1}).": "Recounted by the code: {0} relationship(s) with a quote verified in the guide (the AI claimed {1}).",
  "Menos de {0} relaciones verificadas: toma esta explicación solo como orientación.": "Fewer than {0} relationships verified: take this explanation only as guidance.",
  "Cifras que no están en el caso ni en la guía: {0}.": "Figures that are not in the case or the guide: {0}.",
  "Explicación de la IA": "AI explanation",
  "pendiente de revisión por el responsable": "pending review by the person responsible",
  "Sin cita de la guía que se pueda verificar.": "No quote from the guide that can be verified.",
  "La cita comprueba que cada aspecto procede de los objetivos de la guía; no garantiza que la afirmación clínica sea correcta.": "The quote checks that each aspect comes from the objectives of the guide; it does not guarantee the clinical statement is correct.",
  "Pensando una pista…": "Thinking of a hint…",
  "La pista de la IA se descartó por nombrar la solución; usa la pista de la app.": "The AI hint was discarded because it named the solution; use the app hint.",
  "Explicando…": "Explaining…",
  "Resumen": "Summary",
  "Elementos practicados: {0}. Respuestas: {1}, de ellas correctas: {2}.": "Items practised: {0}. Answers: {1}, of which correct: {2}.",
  "Repasos vencidos: {0}. Repasos en los próximos 7 días: {1}.": "Overdue reviews: {0}. Reviews in the next 7 days: {1}.",
  "Casos resueltos: {0} de {1}.": "Cases solved: {0} of {1}.",
  "Dominio estimado: orientación por RA y bloque, con olvido de 30 días de semivida. No es una nota.": "Estimated mastery: guidance per learning outcome and block, with a 30-day half-life of forgetting. It is not a grade.",
  "Dominio por resultado de aprendizaje": "Mastery by learning outcome",
  "Dominio": "Mastery",
  "Dominio por bloque": "Mastery by block",
  "Bloque": "Block",
  "Llévate tu progreso": "Take your progress with you",
  "Tu progreso solo está en este navegador. Puedes guardarlo en un fichero y recuperarlo; no se envía a nadie.": "Your progress is only in this browser. You can save it to a file and restore it; it is not sent to anyone.",
  "Guardar copia (JSON)": "Save a copy (JSON)",
  "Recuperar copia": "Restore a copy",
  "Borrar mi progreso": "Delete my progress",
  "Elementos practicados: {0}": "Items practised: {0}",
  "bloque": "block",
  "respuestas": "answers",
  "aciertos": "correct",
  "próximo_repaso": "next_review",
  "Generado con {0}. Es una orientación para estudiar, no una calificación.": "Generated with {0}. It is a study guide, not a grade.",
  "¿Borrar todo tu progreso de este navegador?": "Delete all your progress from this browser?",
  "Progreso borrado": "Progress deleted",
  "Progreso recuperado": "Progress restored",
  "El fichero no es una copia válida de RutaAnatomIA.": "The file is not a valid RutaAnatomIA copy.",
  "JSON no válido": "Invalid JSON",
  "Este panel no tiene contraseña ni recoge datos del alumnado: trabaja con el banco y con los datos de este navegador.": "This panel has no password and collects no student data: it works with the bank and with the data in this browser.",
  "Alineación con la guía": "Alignment with the guide",
  "Evaluación según la guía: teoría = examen final 80 % + evaluación continua 20 %; práctica = examen final en la sala de disección 80 % + evaluación continua 20 %. Esta app es práctica formativa y no puntúa en ninguna de las dos.": "Assessment according to the guide: theory = final exam 80 % + continuous assessment 20 %; practical = final exam in the dissection room 80 % + continuous assessment 20 %. This app is formative practice and counts towards neither.",
  "Pendiente de decidir por el responsable: si habrá pruebas online puntuables en la app y con qué porcentaje.": "Pending decision by the person responsible: whether there will be scored online tests in the app and with what percentage.",
  "Cobertura del banco": "Bank coverage",
  "Temas sin ningún ítem: {0}.": "Topics with no item: {0}.",
  "ninguno": "none",
  "El RA 02 incluye «bases moleculares de la morfogénesis»: ningún tema de la guía las trata y el banco no las cubre.": "LO 02 includes “molecular bases of morphogenesis”: no topic in the guide covers them and the bank does not either.",
  "Revisión del contenido": "Content review",
  "Pendientes de revisión: {0} de {1} (ítems, casos y esquemas).": "Pending review: {0} of {1} (items, cases and diagrams).",
  "Marcar como revisado solo afecta a este navegador. Para que la marca llegue a todo el alumnado hay que incorporarla al banco y publicar una versión nueva.": "Marking as reviewed only affects this browser. For the mark to reach all students it must be incorporated into the bank and a new version published.",
  "Marcar elementos como revisados": "Mark items as reviewed",
  "Descargar lista de revisados (JSON)": "Download list of reviewed items (JSON)",
  "Exportar el banco": "Export the bank",
  "Material propio (fotos, esquemas)": "Own material (photos, diagrams)",
  "Carga un paquete JSON «rutaanatomia-paquete/1» con imágenes (data:image PNG/JPEG/WebP, hasta 1,5 MB) y puntos marcados, o preguntas nuevas. Se valida antes de aceptarlo y queda pendiente de revisión. Lo que cargues se guarda solo en este navegador.": "Load a JSON package “rutaanatomia-paquete/1” with images (data:image PNG/JPEG/WebP, up to 1.5 MB) and marked points, or new questions. It is validated before being accepted and remains pending review. What you load is stored only in this browser.",
  "Cargar paquete": "Load package",
  "Paquete aceptado: {0} pregunta(s) y {1} imagen(es).": "Package accepted: {0} question(s) and {1} image(s).",
  "Paquete rechazado:": "Package rejected:",
  "Material cargado: {0} pregunta(s), {1} imagen(es).": "Material loaded: {0} question(s), {1} image(s).",
  "Quitar el material cargado": "Remove loaded material",
  "Analítica de ítems de este navegador": "Item analytics from this browser",
  "Solo con las respuestas dadas en este navegador (por ejemplo, al probar el banco). No se recogen datos del alumnado.": "Only from the answers given in this browser (for example, when testing the bank). No student data is collected.",
  "Respuestas": "Answers",
  "Dificultad": "Difficulty",
  "Distractores nunca elegidos": "Distractors never chosen",
  "Aún no hay respuestas en este navegador.": "There are no answers in this browser yet.",
  "enunciado": "statement",
  "correcta": "correct",
  "distractor 1": "distractor 1",
  "distractor 2": "distractor 2",
  "distractor 3": "distractor 3",
  "revisado": "reviewed",
  "sí": "yes",
  "no": "no"
 },
 "pt": {
  "title": "RutaAnatomIA · Prática espaçada, esquemas seccionais sem legendas e casos com pistas para Anatomia Humana I",
  "hero.eyebrow": "1021 Anatomia Humana I · Licenciatura em Medicina · Universidade Miguel Hernández de Elche",
  "hero.h1": "Percorra o corpo humano <em>sem legendas</em>: reveja, reconheça e raciocine",
  "hero.lede": "Prática formativa e sem nota para Anatomia Humana I: revisão espaçada com um percurso que lhe explica porque surge cada pergunta, esquemas seccionais sem legendas por regiões e casos com pistas que não revelam a solução. Tudo o que é avaliável é corrigido por código e funciona sem chave de IA.",
  "s.empezar": "Começar",
  "s.ejemplo": "Ver um exemplo",
  "s.en_revision": "Versão pendente de revisão pelo responsável da disciplina",
  "s.j1b": "Revê com um percurso",
  "s.j1s": "Perguntas com repetição espaçada: a app diz-lhe porque surge cada uma.",
  "s.j2b": "Reconhece sem legendas",
  "s.j2s": "Esquemas seccionais por regiões: nomeie a estrutura assinalada.",
  "s.j3b": "Raciocina com pistas",
  "s.j3s": "Casos anatomofuncionais com pistas que não revelam a solução.",
  "s.zl": "<li>O seu progresso e as suas respostas, guardados neste navegador</li><li>A sua chave de IA, se a usar</li><li>A correção de perguntas, esquemas e casos, feita pelo código</li>",
  "s.zn": "<li>Só se pedir uma pista ou explicação com IA: o enunciado do caso e um excerto do guia</li><li>Antes do primeiro envio vê o que sai</li><li>A IA nunca atribui nota</li>",
  "s.prof": "Painel do professorado",
  "s.prof.paso": "Secção à parte",
  "s.prof.lede": "Cobertura do banco, revisão do conteúdo, exportação e material próprio. Não tem palavra-passe nem recolhe dados dos estudantes.",
  "s.paso1": "Passo 1 de 4",
  "s.paso2": "Passo 2 de 4",
  "s.paso3": "Passo 3 de 4",
  "s.paso4": "Passo 4 de 4",
  "s.repaso": "Revisão espaçada",
  "s.repaso.lede": "Responda primeiro e verifique depois: recordar sem olhar fixa melhor do que reler. O percurso é recalculado após cada resposta.",
  "s.reconocer": "Reconhecer sem legendas",
  "s.reconocer.lede": "Esquemas seccionais por regiões. Cada ponto numerado assinala uma estrutura: diga à app qual é.",
  "s.casos": "Casos com pistas",
  "s.casos.lede": "Raciocine a relação anatomofuncional. As pistas orientam-no mas não nomeiam a solução.",
  "s.progreso": "O meu progresso",
  "s.progreso.lede": "Onde está e o que rever. É uma orientação para estudar, não uma nota.",
  "s.enviar": "Enviar",
  "f.pie": "Ferramenta de prática formativa e sem nota: a IA pode enganar-se, nunca atribui nota, e todo o conteúdo está pendente de revisão pelo responsável da disciplina. O seu progresso fica guardado apenas neste navegador.",
  "Repaso": "Revisão",
  "Reconocer": "Reconhecer",
  "Casos": "Casos",
  "Progreso": "Progresso",
  "Profesorado": "Professorado",
  "Empezar": "Começar",
  "Prueba el ejemplo: no necesita clave.": "Experimente o exemplo: não precisa de chave.",
  "Siguiente: reconocer": "Seguinte: reconhecer",
  "Responde y comprueba; la ruta se adapta.": "Responda e verifique; o percurso adapta-se.",
  "Siguiente: casos": "Seguinte: casos",
  "Nombra la estructura señalada por cada punto.": "Nomeie a estrutura assinalada por cada ponto.",
  "Siguiente: progreso": "Seguinte: progresso",
  "Razona el caso; las pistas no dan la solución.": "Raciocine o caso; as pistas não dão a solução.",
  "Tu progreso es una orientación, no una nota.": "O seu progresso é uma orientação, não uma nota.",
  "¿Qué hace?": "O que faz?",
  "Es una práctica formativa y sin nota para Anatomía Humana I: repaso espaciado de preguntas, reconocimiento de estructuras en esquemas sin etiquetas y casos con pistas. Todo se corrige por código.": "É prática formativa e sem nota para Anatomia Humana I: revisão espaçada de perguntas, reconhecimento de estruturas em esquemas sem legendas e casos com pistas. Tudo é corrigido por código.",
  "Ruta explicable": "Percurso explicável",
  "Cada pregunta del repaso viene con su motivo: diagnóstico inicial, repaso vencido o bloque con menor dominio estimado. Las reglas son fijas: mismos datos, misma ruta.": "Cada pergunta da revisão traz o seu motivo: diagnóstico inicial, revisão em atraso ou bloco com menor domínio estimado. As regras são fixas: mesmos dados, mesmo percurso.",
  "Repetición espaciada": "Repetição espaçada",
  "Si aciertas, la pregunta vuelve en 1, 3, 7, 16 y 35 días; si fallas, vuelve en unos 10 minutos. Recuperar de memoria y distribuir el estudio en el tiempo mejora la retención (Roediger y Karpicke, 2006, doi:10.1111/j.1467-9280.2006.01693.x; Cepeda et al., 2006, doi:10.1037/0033-2909.132.3.354; Dunlosky et al., 2013, doi:10.1177/1529100612453266).": "Se acertar, a pergunta volta ao fim de 1, 3, 7, 16 e 35 dias; se falhar, volta em cerca de 10 minutos. Recuperar da memória e distribuir o estudo no tempo melhora a retenção (Roediger e Karpicke, 2006, doi:10.1111/j.1467-9280.2006.01693.x; Cepeda et al., 2006, doi:10.1037/0033-2909.132.3.354; Dunlosky et al., 2013, doi:10.1177/1529100612453266).",
  "Dominio estimado": "Domínio estimado",
  "Es una estimación orientativa por resultado de aprendizaje (RA) y bloque, con olvido de media vida de 30 días. No es una nota ni predice el examen.": "É uma estimativa indicativa por resultado de aprendizagem (RA) e bloco, com esquecimento de meia-vida de 30 dias. Não é uma nota nem prevê o exame.",
  "La IA": "A IA",
  "Es opcional: da pistas por niveles (sin nombrar la solución, lo comprueba el código) y explica relaciones con citas de la guía que el código verifica. Nunca pone nota. Funciona con OpenAI, Gemini o Claude con tu propia clave.": "É opcional: dá pistas por níveis (sem nomear a solução, o que o código verifica) e explica relações com citações do guia que o código verifica. Nunca atribui nota. Funciona com OpenAI, Gemini ou Claude com a sua própria chave.",
  "Contenido pendiente de revisión": "Conteúdo pendente de revisão",
  "Todas las preguntas, esquemas y casos están pendientes de revisión por el responsable de la asignatura. Los esquemas son ilustrativos, no están a escala y no sustituyen a un atlas.": "Todas as perguntas, esquemas e casos estão pendentes de revisão pelo responsável da disciplina. Os esquemas são ilustrativos, não estão à escala e não substituem um atlas.",
  "Idioma del contenido": "Idioma do conteúdo",
  "La interfaz está en español, inglés y portugués. Los enunciados y la terminología anatómica están en castellano, el idioma de la asignatura (el ejemplo sí está en los tres idiomas).": "A interface está em espanhol, inglês e português. Os enunciados e a terminologia anatómica estão em castelhano, o idioma da disciplina (o exemplo está nos três idiomas).",
  "Límites": "Limites",
  "No sustituye a la disección ni a las clases. No hay datos de investigación ni de seguimiento: no se envía nada de tu progreso.": "Não substitui a dissecção nem as aulas. Não há dados de investigação nem de acompanhamento: nada do seu progresso é enviado.",
  "Embriología y cronología": "Embriologia e cronologia",
  "Orientación y planos": "Orientação e planos",
  "Relaciones topográficas": "Relações topográficas",
  "Nómina anatómica": "Nomenclatura anatómica",
  "Biomecánica": "Biomecânica",
  "recordar": "recordar",
  "comprender": "compreender",
  "aplicar": "aplicar",
  "analizar": "analisar",
  "Cuello": "Pescoço",
  "Abdomen": "Abdómen",
  "Corte transversal esquemático del cuello": "Corte transversal esquemático do pescoço",
  "Corte transversal esquemático del abdomen (nivel lumbar)": "Corte transversal esquemático do abdómen (nível lombar)",
  "Pendiente de revisión por el responsable": "Pendente de revisão pelo responsável",
  "Contenido anatómico en castellano, el idioma de la asignatura.": "Conteúdo anatómico em castelhano, o idioma da disciplina.",
  "Diagnóstico inicial: aún no tengo datos de «{0}». Una pregunta de cada bloque ayuda a calibrar tu ruta.": "Diagnóstico inicial: ainda não tenho dados sobre «{0}». Uma pergunta de cada bloco ajuda a calibrar o seu percurso.",
  "Toca repasar: la respondiste hace {0} día(s), está en la caja {1} de 5 y tienes {2} repaso(s) vencido(s).": "Hora de rever: respondeu-lhe há {0} dia(s), está na caixa {1} de 5 e tem {2} revisão(ões) em atraso.",
  "Pregunta nueva de «{0}», tu bloque con menor dominio estimado ({1}).": "Pergunta nova de «{0}», o seu bloco com menor domínio estimado ({1}).",
  "sin datos": "sem dados",
  "No hay nada vencido ni nuevo: se adelanta el repaso que antes toca (en unas {0} h).": "Não há nada em atraso nem novo: antecipa-se a revisão que está mais próxima (dentro de cerca de {0} h).",
  "Ejemplo de demostración: no cambia tu progreso real.": "Exemplo de demonstração: não altera o seu progresso real.",
  "Vuelve a salir enseguida.": "Voltará a surgir em breve.",
  "Vuelve a salir en unos {0} min.": "Voltará a surgir dentro de cerca de {0} min.",
  "Vuelve a salir en unos {0} día(s).": "Voltará a surgir dentro de cerca de {0} dia(s).",
  "Llevas {0} elemento(s) practicados y {1} repaso(s) vencido(s).": "Já praticou {0} elemento(s) e tem {1} revisão(ões) em atraso.",
  "Seguir con el repaso": "Continuar a revisão",
  "Ejemplo de demostración, sin usar la IA y sin tocar tu progreso": "Exemplo de demonstração, sem usar a IA e sem tocar no seu progresso",
  "Se enviarán unos {0} caracteres a {1}. Se han enmascarado {2} dato(s) personales.": "Serão enviados cerca de {0} caracteres para {1}. Foram mascarados {2} dado(s) pessoais.",
  "Muestra del envío:": "Amostra do envio:",
  "Salir del ejemplo": "Sair do exemplo",
  "Sesión terminada": "Sessão terminada",
  "Has acertado {0} de {1} a la primera. Es un dato para orientarte, no una calificación.": "Acertou {0} de {1} à primeira. É um dado para o orientar, não uma classificação.",
  "Nueva sesión": "Nova sessão",
  "Ver mi progreso": "Ver o meu progresso",
  "No hay preguntas en el banco.": "Não há perguntas no banco.",
  "Pregunta {0} de {1}": "Pergunta {0} de {1}",
  "tema {0}": "tema {0}",
  "Por qué te toca esta pregunta": "Porque surge esta pergunta",
  "Siguiente pregunta": "Pergunta seguinte",
  "Comprobar": "Verificar",
  "Correcto.": "Correto.",
  "No es esa.": "Não é essa.",
  "La respuesta correcta es: {0}": "A resposta correta é: {0}",
  "Elige una opción primero": "Escolha primeiro uma opção",
  "Esquema seccional sin etiquetas: «{0}». Señalado el punto {1} de {2}.": "Esquema seccional sem legendas: «{0}». Assinalado o ponto {1} de {2}.",
  "Anterior": "Anterior",
  "Posterior": "Posterior",
  "Derecha": "Direita",
  "Izquierda": "Esquerda",
  "Región": "Região",
  "Recorrido de la región: {0} punto(s); {1} ya bien asentado(s).": "Percurso da região: {0} ponto(s); {1} já bem consolidado(s).",
  "Esquema ilustrativo, no a escala.": "Esquema ilustrativo, fora de escala.",
  "Por qué te toca este punto": "Porque surge este ponto",
  "¿Qué estructura señala el punto {0}?": "Que estrutura assinala o ponto {0}?",
  "Siguiente punto": "Ponto seguinte",
  "Era el punto {0}: {1}.": "Era o ponto {0}: {1}.",
  "Elige un caso": "Escolha um caso",
  "resuelto": "resolvido",
  "sin resolver": "por resolver",
  "Pista {0}": "Pista {0}",
  "Pista de la IA, pendiente de revisión": "Pista da IA, pendente de revisão",
  "Se quitó {0} frase(s) que nombraban la solución.": "Foi removida(s) {0} frase(s) que nomeavam a solução.",
  "Todos los casos": "Todos os casos",
  "Pistas": "Pistas",
  "Pedir una pista": "Pedir uma pista",
  "Reformular la última pista con IA": "Reformular a última pista com IA",
  "Ver la solución": "Ver a solução",
  "Esa no es. Pide una pista o prueba otra opción.": "Essa não é. Peça uma pista ou tente outra opção.",
  "Solución": "Solução",
  "La respuesta es: {0}": "A resposta é: {0}",
  "Ver una explicación de IA de ejemplo (simulada)": "Ver uma explicação de IA de exemplo (simulada)",
  "Explicar las relaciones con IA": "Explicar as relações com IA",
  "Repetir el caso": "Repetir o caso",
  "La IA citó una respuesta distinta a la correcta: se descarta su explicación.": "A IA citou uma resposta diferente da correta: a sua explicação é descartada.",
  "La explicación contenía una calificación: se ha eliminado (la IA no califica).": "A explicação continha uma classificação: foi eliminada (a IA não classifica).",
  "Recontado por el código: {0} relación(es) con cita verificada en la guía (la IA declaró {1}).": "Recontado pelo código: {0} relação(ões) com citação verificada no guia (a IA declarou {1}).",
  "Menos de {0} relaciones verificadas: toma esta explicación solo como orientación.": "Menos de {0} relações verificadas: tome esta explicação apenas como orientação.",
  "Cifras que no están en el caso ni en la guía: {0}.": "Números que não estão no caso nem no guia: {0}.",
  "Explicación de la IA": "Explicação da IA",
  "pendiente de revisión por el responsable": "pendente de revisão pelo responsável",
  "Sin cita de la guía que se pueda verificar.": "Sem citação do guia que se possa verificar.",
  "La cita comprueba que cada aspecto procede de los objetivos de la guía; no garantiza que la afirmación clínica sea correcta.": "A citação verifica que cada aspeto provém dos objetivos do guia; não garante que a afirmação clínica esteja correta.",
  "Pensando una pista…": "A pensar numa pista…",
  "La pista de la IA se descartó por nombrar la solución; usa la pista de la app.": "A pista da IA foi descartada por nomear a solução; use a pista da app.",
  "Explicando…": "A explicar…",
  "Resumen": "Resumo",
  "Elementos practicados: {0}. Respuestas: {1}, de ellas correctas: {2}.": "Elementos praticados: {0}. Respostas: {1}, das quais corretas: {2}.",
  "Repasos vencidos: {0}. Repasos en los próximos 7 días: {1}.": "Revisões em atraso: {0}. Revisões nos próximos 7 dias: {1}.",
  "Casos resueltos: {0} de {1}.": "Casos resolvidos: {0} de {1}.",
  "Dominio estimado: orientación por RA y bloque, con olvido de 30 días de semivida. No es una nota.": "Domínio estimado: orientação por RA e bloco, com esquecimento de meia-vida de 30 dias. Não é uma nota.",
  "Dominio por resultado de aprendizaje": "Domínio por resultado de aprendizagem",
  "Dominio": "Domínio",
  "Dominio por bloque": "Domínio por bloco",
  "Bloque": "Bloco",
  "Llévate tu progreso": "Leve o seu progresso consigo",
  "Tu progreso solo está en este navegador. Puedes guardarlo en un fichero y recuperarlo; no se envía a nadie.": "O seu progresso está apenas neste navegador. Pode guardá-lo num ficheiro e recuperá-lo; não é enviado a ninguém.",
  "Guardar copia (JSON)": "Guardar cópia (JSON)",
  "Recuperar copia": "Recuperar cópia",
  "Borrar mi progreso": "Apagar o meu progresso",
  "Elementos practicados: {0}": "Elementos praticados: {0}",
  "bloque": "bloco",
  "respuestas": "respostas",
  "aciertos": "acertos",
  "próximo_repaso": "próxima_revisão",
  "Generado con {0}. Es una orientación para estudiar, no una calificación.": "Gerado com {0}. É uma orientação para estudar, não uma classificação.",
  "¿Borrar todo tu progreso de este navegador?": "Apagar todo o seu progresso deste navegador?",
  "Progreso borrado": "Progresso apagado",
  "Progreso recuperado": "Progresso recuperado",
  "El fichero no es una copia válida de RutaAnatomIA.": "O ficheiro não é uma cópia válida da RutaAnatomIA.",
  "JSON no válido": "JSON inválido",
  "Este panel no tiene contraseña ni recoge datos del alumnado: trabaja con el banco y con los datos de este navegador.": "Este painel não tem palavra-passe nem recolhe dados dos estudantes: trabalha com o banco e com os dados deste navegador.",
  "Alineación con la guía": "Alinhamento com o guia",
  "Evaluación según la guía: teoría = examen final 80 % + evaluación continua 20 %; práctica = examen final en la sala de disección 80 % + evaluación continua 20 %. Esta app es práctica formativa y no puntúa en ninguna de las dos.": "Avaliação segundo o guia: teoria = exame final 80 % + avaliação contínua 20 %; prática = exame final na sala de dissecção 80 % + avaliação contínua 20 %. Esta app é prática formativa e não pontua em nenhuma das duas.",
  "Pendiente de decidir por el responsable: si habrá pruebas online puntuables en la app y con qué porcentaje.": "Pendente de decisão pelo responsável: se haverá provas online avaliadas na app e com que percentagem.",
  "Cobertura del banco": "Cobertura do banco",
  "Temas sin ningún ítem: {0}.": "Temas sem nenhum item: {0}.",
  "ninguno": "nenhum",
  "El RA 02 incluye «bases moleculares de la morfogénesis»: ningún tema de la guía las trata y el banco no las cubre.": "O RA 02 inclui «bases moleculares da morfogénese»: nenhum tema do guia as trata e o banco também não as cobre.",
  "Revisión del contenido": "Revisão do conteúdo",
  "Pendientes de revisión: {0} de {1} (ítems, casos y esquemas).": "Pendentes de revisão: {0} de {1} (itens, casos e esquemas).",
  "Marcar como revisado solo afecta a este navegador. Para que la marca llegue a todo el alumnado hay que incorporarla al banco y publicar una versión nueva.": "Marcar como revisto só afeta este navegador. Para que a marca chegue a todos os estudantes é preciso incorporá-la no banco e publicar uma nova versão.",
  "Marcar elementos como revisados": "Marcar elementos como revistos",
  "Descargar lista de revisados (JSON)": "Descarregar lista de revistos (JSON)",
  "Exportar el banco": "Exportar o banco",
  "Material propio (fotos, esquemas)": "Material próprio (fotos, esquemas)",
  "Carga un paquete JSON «rutaanatomia-paquete/1» con imágenes (data:image PNG/JPEG/WebP, hasta 1,5 MB) y puntos marcados, o preguntas nuevas. Se valida antes de aceptarlo y queda pendiente de revisión. Lo que cargues se guarda solo en este navegador.": "Carregue um pacote JSON «rutaanatomia-paquete/1» com imagens (data:image PNG/JPEG/WebP, até 1,5 MB) e pontos marcados, ou perguntas novas. É validado antes de ser aceite e fica pendente de revisão. O que carregar fica guardado apenas neste navegador.",
  "Cargar paquete": "Carregar pacote",
  "Paquete aceptado: {0} pregunta(s) y {1} imagen(es).": "Pacote aceite: {0} pergunta(s) e {1} imagem(ns).",
  "Paquete rechazado:": "Pacote rejeitado:",
  "Material cargado: {0} pregunta(s), {1} imagen(es).": "Material carregado: {0} pergunta(s), {1} imagem(ns).",
  "Quitar el material cargado": "Remover o material carregado",
  "Analítica de ítems de este navegador": "Análise de itens deste navegador",
  "Solo con las respuestas dadas en este navegador (por ejemplo, al probar el banco). No se recogen datos del alumnado.": "Apenas com as respostas dadas neste navegador (por exemplo, ao testar o banco). Não se recolhem dados dos estudantes.",
  "Respuestas": "Respostas",
  "Dificultad": "Dificuldade",
  "Distractores nunca elegidos": "Distratores nunca escolhidos",
  "Aún no hay respuestas en este navegador.": "Ainda não há respostas neste navegador.",
  "enunciado": "enunciado",
  "correcta": "correta",
  "distractor 1": "distrator 1",
  "distractor 2": "distrator 2",
  "distractor 3": "distrator 3",
  "revisado": "revisto",
  "sí": "sim",
  "no": "não"
 }
};

/* Generado por tools/gen_curriculum.py a partir de la Guía Docente 1021 y de tools/banco.py. No editar a mano.
   Todo el contenido anatómico de ítems, casos y esquemas está PENDIENTE DE REVISIÓN por el responsable de la asignatura. */
const CURRICULUM = {
 "fuente": {
  "documento": "Guía docente 1021 ANATOMÍA HUMANA I",
  "validacion": "29/06/2026",
  "curso_academico": "2026-2027",
  "ficha_rediseno": "redisenia/1 (MedicinIA)"
 },
 "asignatura": {
  "codigo": "1021",
  "nombre": "ANATOMÍA HUMANA I",
  "titulacion": "Grado en Medicina. Plan 2024",
  "curso": "Curso 1 de Grado en Medicina. Plan 2024",
  "semestre": 1,
  "tipo": "Básica",
  "idioma": "Castellano",
  "ects": 6,
  "teoria": 4,
  "practica": 2,
  "departamento": "Histología y Anatomía",
  "area": "ANATOMÍA Y EMBRIOLOGÍA HUMANA"
 },
 "ra": [
  {
   "id": "01",
   "texto": "Describir los detalles morfológicos, identificar con sus nombres y situar en el organismo las estructuras anatómicas.",
   "literal": "Describir los detalles morfológicos, identifcar con sus nombres y situar en el organismo las estructuras anatómicas."
  },
  {
   "id": "02",
   "texto": "Explicar el desarrollo ontogenético de cada órgano y sistema corporal. Entender las bases moleculares de la morfogénesis de las regiones corporales, órganos y sistemas.",
   "literal": "Explicar el desarrollo ontogenético de cada órgano y sistema corporal. Entender las bases moleculares de la morfogénesis de las regiones corporales, órganos y sistemas."
  },
  {
   "id": "03",
   "texto": "Describir las relaciones anatomofuncionales de los tejidos, los órganos y sistemas, como base para entender la estructura y función del cuerpo humano.",
   "literal": "Describir las relaciones anatomofuncionales de los tejidos, los óganos y sistemas, como base para entender la estructrua y función del cuerpo humano."
  },
  {
   "id": "04",
   "texto": "Conocer y usar de forma razonada la nómina anatómica",
   "literal": "Conocer y usar de forma razonada la nómina anatómica"
  }
 ],
 "evaluacion": [
  {
   "id": "T80",
   "parte": "teoria",
   "instrumento": "Examen final teórico",
   "peso": 80
  },
  {
   "id": "T20",
   "parte": "teoria",
   "instrumento": "Evaluación continua teórica",
   "peso": 20
  },
  {
   "id": "P80",
   "parte": "practica",
   "instrumento": "Examen final práctico en la sala de disección",
   "peso": 80
  },
  {
   "id": "P20",
   "parte": "practica",
   "instrumento": "Evaluación continua práctica",
   "peso": 20
  }
 ],
 "temas": [
  {
   "n": 1,
   "u": "U1",
   "titulo": "CONCEPTO. PLANOS Y EJES CORPORALES",
   "texto": "Conocer brevemente la evolución del concepto de la Anatomía a lo largo de la Historia hasta llegar al concepto actualmente válido de la misma. Definir la Anatomía en base a un concepto actual de la misma. . Definir la embriología en base a un concepto actual de la misma. Definir la posición anatómica y sujeto anatómico. Conocer la terminología y orientación de los ejes y planos que se consideran en el cuerpo del sujeto anatómico. Conocer la terminología y su significado referentes a las distintas direcciones en el cuerpo del sujeto anatómico."
  },
  {
   "n": 2,
   "u": "U1",
   "titulo": "DESARROLLO 1º SEMANA",
   "texto": "Desarrollo humano durante la primera semana de la gestación: Describir el mecanismo íntimo de la fecundación y sus consecuencias.   Enumerar las distintas fases por las que atraviesa el huevo fecundado durante su descenso por la trompa y estancia en el útero antes de la implantación. Describir las características de cada una de estas fases.   Enumerar los distintos tipos de implantación en la especie humana. Establecer la cronología aproximada de estas fases. Hacer un esquema de las distintas fases de este período del desarrollo."
  },
  {
   "n": 3,
   "u": "U1",
   "titulo": "DESARROLLO 2º SEMANA",
   "texto": "Describir la evolución del trofoblasto en las fases iniciales del desarrollo. Referir las características correspondientes al cito y sinticiotrofoblasto.   Describir la evolución del embrioblasto para formar el disco germinativo bilaminar. Establecer la cronología aproximada de estos estadios. Hacer un esquema del desarrollo durante este período"
  },
  {
   "n": 4,
   "u": "U1",
   "titulo": "DESARROLLO 3º SEMANA. INCURVACIÓN DEL EMBRIÓN. FORMA CORPORAL",
   "texto": "1) Tercera semana del desarrollo: Describir la aparición y significado de la línea primitiva, nudo de Hensen y prolongación cefálica y notocordal. Describir el proceso de formación de la tercera hoja germinativa (mesodermo). Establecer la cronología aproximada de estos estadios. Describir la evolución de las membranas fetales durante este período. Hacer un esquema del desarrollo durante este período. 2) Incurvación del embrión. Aparición de la forma corporal: Describir el proceso de incurvación del embrión mediante el cual va adquiriendo progresivamente la forma corporal definitiva. Describir de acuerdo con el proceso de incurvación, la conformación de la cavidad celómica intraembrionaria."
  },
  {
   "n": 5,
   "u": "U1",
   "titulo": "DERIVADOS HOJAS BLASTODÉRMICAS",
   "texto": "1) Derivados del ectodermo. Bosquejo general: Describir la evolución del ectodermo. Enumerar las estructuras derivadas del ectodermo, indicando las que proceden del epiblasto, tubo neural y cresta neural. 2) Derivados del mesodermo. Bosquejo general: Describir la evolución del mesodermo intraembrionario. Describir específicamente el mesodermo paraxial y su segmentación, los somitos y el período somítico del desarrollo. Enumerar las estructuras derivadas del mesodermo, indicando de que parte del mismo proceden. Desarrollo y evolución de las membranas fetales. Placentación. 3) Derivados del endodermo. Bosquejo general: describir la evolución del tubo endodérmico primitivo de acuerdo con la incurvación del embrión según su eje sagital. Enumerar las porciones que se distinguen en el intestino primitivo. Enumerar las estructuras derivadas del tubo endodérmico."
  },
  {
   "n": 6,
   "u": "U1",
   "titulo": "APARATO LOCOMOTOR. GENERALIDADES Y ONTOGENIA. OSTEOLOGÍA Y MIOLOGÍA",
   "texto": "1) Aparato locomotor. Generalidades y Ontogenia: Explicar el concepto de aparato locomotor teniendo en cuenta su matriz ontogénica y su función. Enumerar los sistemas que componen el aparato locomotor. Explicar las funciones del aparato locomotor. Desarrollo del aparato locomotor: Enumerar las porciones que se distinguen en el somito indicando las estructuras que derivan de cada una y la forma en que lo hacen. Describir la emigración de las células de las distintas porciones del somito. Referir las consideraciones particulares del desarrollo de los miembros. 2) Osteología y Miología. Conceptos generales: Clasificar y describir las características de los distintos tipos de huesos por su morfología. Establecer los diversos tipos de tejido muscular. Clasificar y describir los músculos esqueléticos según su morfología.   Enumerar los principales órganos musculares auxiliares y describir su morfología y significado funcional."
  },
  {
   "n": 7,
   "u": "U1",
   "titulo": "ARTROLOGÍA. CLASIFICACIÓN",
   "texto": "Definir las articulaciones. Explicar el significado funcional de las mismas. Describir el desarrollo morfogenético de las articulaciones, con especial énfasis en las diartrosis. Clasificar las sinartrosis. Enumerar los elementos constituyentes de una diartrosis. Clasificar y describir las diartrosis por su morfología y capacidad de movimiento."
  },
  {
   "n": 8,
   "u": "U1",
   "titulo": "ESTUDIO DEL TRONCO. DESARROLLO Y VÉRTEBRA TIPO",
   "texto": "Explicar la formación de la columna vertebral a partir del esclerotomo. Indicar el número de vértebras de cada región. Indicar las partes y constitución general de la vértebra tipo. Intentar realizar un esquema de los elementos de la vértebra tipo. Indicar las características regionales de las vértebras. Indicar las características individuales de las vértebras."
  },
  {
   "n": 9,
   "u": "U1",
   "titulo": "ARTICULACIONES DE LA COLUMNA VERTEBRAL. ESTUDIO EN CONJUNTO",
   "texto": "1) Articulaciones de la columna vertebral: Indicar las características generales de las articulaciones intervertebrales. Describir las características generales de las articulaciones vertebrales. Indicar la disposición de los ligamentos de la columna vertebral. Describir los elementos y disposición de las articulaciones especializadas de la columna vertebral. 2) Estudio de conjunto de la columna vertebral: Indicar la longitud y morfología de la columna vertebral en su conjunto.   Indicar el número, denominación y situación de las curvaduras de la columna vertebral en el plano sagital, denominación de las curvaduras en el plano frontal y asimetrías de la misma."
  },
  {
   "n": 10,
   "u": "U1",
   "titulo": "MÚSCULOS AUTÓCTONOS DORSALES",
   "texto": "Definir el concepto de musculatura dorsal autóctona del tronco e indicar su procedencia ontogénica. Clasificar la musculatura autóctona dorsal del tronco. Describir sistematizadamente los músculos del tractus medialis, cortos (interespinosos, sacrococcígeo, recto dorsal menor de la cabeza, recto dorsal mayor de la cabeza, oblicuo mayor de la cabeza, rotadores) y largos (multífidos, semiespinales, epiespinales). Describir sistematizadamente los músculos del tractus lateralis, cortos (intertransversos dorsales, oblicuo dorsal menor de la cabeza) y largos (sacrolumbar o iliocostal, dorsal largo, esplenio). Describir sistemáticamente los movimientos de la columna vertebral en los planos sagital, frontal y los de rotación de la columna vertebral y cabeza. La descripción sistematizada de un músculo se hará siempre refiriéndose a su origen, inserción, principales relaciones, inervación y acción."
  },
  {
   "n": 11,
   "u": "U1",
   "titulo": "PELVIS Y LIGAMENTOS",
   "texto": "Describir la ontogenia de la pelvis. Enumerar los elementos óseos que forman la pelvis y sus accidentes más importantes.   Describir sistematizadamente la articulación sacroilíaca. Clasificar morfológica y funcionalmente dicha articulación. Describir sistematizadamente la sínfisis púbica.Indicar los principales diámetros y planos de la pelvis y representarlos en un esquema. Indicar las características sexuales de la pelvis. Describir los posibles movimientos pélvicos y su función en estática y dinámica."
  },
  {
   "n": 12,
   "u": "U1",
   "titulo": "TÓRAX",
   "texto": "ONTOGENIA. ESQUELETO. ARTICULACIONES Y MÚSCULOS: 1) Tórax: Ontogenia. Esqueleto: Describir la Ontogenia del esqueleto torácico. Describir las características generales de las costillas. Describir las características individuales y regionales de las costillas.   Describir las características morfológicas del esternón. 2) Articulaciones del tórax. Músculos propios del tórax. Generalidades. Clasificación. Músculos segmentarios. Músculos no segmentarios: Describir sistematizadamente las articulaciones costo-vertebral y costo-esternal. Describir la biomecánica de las articulaciones anteriores. Clasificar ontogénicamente los músculos del tórax. Describir sistematizadamente los músculos torácicos con carácter segmentario (intercostales externos, intermedios e internos). Describir sistematizadamente los músculos que perdieron su carácter segmentario (intercostales externos largos, supracostales, serratos dorsales, triangular del esternón, subcostales)."
  },
  {
   "n": 13,
   "u": "U1",
   "titulo": "DIAFRAGMA",
   "texto": "Describir la Ontogenia del músculo toracoabdominal. Describir sistematizadamente el músculo toracoabdominal o diafragma. Indicar los principales hiatos diafragmáticos. Realizar un esquema que muestre la cara inferior del diafragma y sus principales hiatos. Describir la biomecánica de dicho músculo durante la respiración."
  },
  {
   "n": 14,
   "u": "U1",
   "titulo": "MÚSCULOS DEL ABDOMEN I",
   "texto": "GRUPOS POSTERIOR Y ANTERIOR: Clasificar ontogénica y topográficamente los músculos del abdomen. Describir sistematizadamente los grupos musculares posterior (cuadrado de los lomos) y anterior (recto mayor del abdomen, piramidal del abdomen)."
  },
  {
   "n": 15,
   "u": "U1",
   "titulo": "MÚSCULOS DEL ABDOMEN II",
   "texto": "GRUPO LATERAL. APONEUROSIS Y LIGAMENTOS. TRAYECTO INGUINAL: 1) Músculos del abdomen. Grupo lateral:   Describir sistematizadamente el grupo muscular lateral (transverso, oblicuo interno o menor y oblicuo externo o mayor del abdomen). 2) Aponeurosis y ligamentos de los músculos anchos del abdomen. Trayecto inguinal: Describir sistematizadamente los planos músculo-aponeuróticos del abdomen. Describir específicamente la constitución de la vaina del M. recto del abdomen. Describir sistematizadamente la constitución y morfología del trayecto inguinal. Indicar y delimitar los puntos débiles de la pared abdominal. Consideraciones aplicativas anatomoclínicas."
  },
  {
   "n": 16,
   "u": "U1",
   "titulo": "CUELLO I",
   "texto": "GRUPOS ESCALENO Y PREVERTEBRAL: 1) Músculos del cuello. Generalidades. Clasificación. Grupo lateral o escaleno: Clasificar los músculos anterolaterales del cuello. Describir sistematizadamente el grupo lateral o escaleno (escalenos ventral, medio y dorsal). Indicar específicamente las relaciones vasculonerviosas de los escalenos. 2) Grupo prevertebral: Describir sistematizadamente el grupo muscular prevertebral (largo de la cabeza, largo del cuello, recto lateral de la cabeza)."
  },
  {
   "n": 17,
   "u": "U1",
   "titulo": "CUELLO II",
   "texto": "GRUPO RECTO O HIOIDEO. FASCIAS DEL CUELLO: Describir sistematizadamente el grupo Recto o Hioideo (esternotirohiodeo, tirohioideo, esternocleidohioideo, genihioideo). Músculo Omohioideo: Indicar su procedencia ontogénica como músculo troncozonal ventral. Describir sistematizadamente al músculo omohioideo. Músculo Esternocleidomastoideo: Indicar la procedencia ontogénica de este músculo como craneozonal, con inserción en la clavícula. Describir sistematizadamente al músculo esternocleidomastoideo. Describir sistematizadamente y de profundidad a superficie, las fascias cervicales. Estudiar un corte ideal del cuello que muestre los grupos musculares anteriores y la disposición de las fascias cervicales."
  },
  {
   "n": 18,
   "u": "U1",
   "titulo": "GENERALIDADES MÉDULA ESPINAL Y CUBIERTAS MEDULARES. NERVIOS RAQUÍDEOS. PLEXOS",
   "texto": "Generalidades. Desarrollo y clasificación del sistema nervioso. Definir un nervio raquídeo, sus características, ramos dorsales y ventrales. Plexos. Introducción a la morfología interna y externa de la médula. Relación segmentaria entre niveles medulares y vertebrales. Hojas meníngeas y espacios que delimitan. Vascularización de la médula"
  },
  {
   "n": 19,
   "u": "U1",
   "titulo": "PLEXO CERVICAL. ART. SUBCLAVIA Y RAMAS",
   "texto": "1) Plexo cervical. Nervio espinal:   Enumerar los nervios raquídeos que intervienen en la constitución del plexo cervical. Describir la constitución del plexo cervical. Enumerar sus ramas musculares cortas e indicar su distribución periférica. Enumerar sus ramas musculares largas y describir su trayecto y distribución periféricos. 2) Arteria subclavia: Indicar los límites, situación y trayecto de la arteria subclavia. Indicar las principales relaciones topográficas de dicha arteria.Enumerar las ramas colaterales de la arteria subclavia, indicando su origen a partir de dicho tronco arterial. Describir el trayecto y distribución periférica de aquellas ramas colaterales."
  },
  {
   "n": 20,
   "u": "U2",
   "titulo": "ARTICULACIÓN DE LA CADERA",
   "texto": "Describir sistematizadamente la articulación de la cadera. Deducir los movimientos que limitan los distintos ligamentos. Describir la mecánica articular con referencia expresa a la amplitud aproximada en grados de los diversos movimientos que es capaz de realizar."
  },
  {
   "n": 21,
   "u": "U2",
   "titulo": "MÚSCULOS DE LA EXTREMIDAD INFERIOR. MÚSCULOS CADERA I",
   "texto": "ANTERIORES Y POST PLANO PROFUNDO:1) Músculos de la extremidad inferior: Generalidades. Músculos de la cadera: Clasificación. Músculos dorsales de la cadera. Grupo anterior: Clasificar ontogénicamente. Indicar la posición de la musculatura de la extremidad inferior con un criterio topográfico. Realizar un cuadro sinóptico de dichas clasificaciones. Enumerar los músculos que forman este grupo muscular.Describir sistematizadamente los músculos de este grupo ( psoas mayor, psoas menor, ilíaco, pectíneo). Deducir su actividad funcional e indicar su inervación. 2) Músculos dorsales de la cadera: Grupo Posterior plano profundo:   Enumerar los músculos que integran este grupo muscular.Describir sistematizadamente los músculos de este grupo (piramidal de la pelvis, obturador interno y géminos, cuadrado femoral). Dibujar un esquema de los mismos.Deducir su actividad funcional y describir su inervación y vascularización.Él músculo tensor de la fascia lata, perteneciente ontogénicamente a este grupo será descrito junto con los músculos dorsales del muslo, en la lección 7."
  },
  {
   "n": 22,
   "u": "U2",
   "titulo": "MÚSCULOS CADERA II",
   "texto": "POST PLANO SUPERFICIAL. GLÚTEOS: Enumerar los músculos que integran este grupo muscular. Describir sistematizadamente los músculos de este grupo (glúteo menor, glúteo mediano, glúteo mayor, tensor de la fascia lata). Deducir su actividad funcional y describir su inervación y vascularización."
  },
  {
   "n": 23,
   "u": "U2",
   "titulo": "MÚSCULOS CADERA III",
   "texto": "ANTERO-INTERNOS: Enumerar los músculos que forman este grupo muscular. Describir al músculo obturador externo. Describir sistematizadamente los mismos con un criterio topográfico (aductor mayor, menor, mediano y recto interno). Deducir su actividad funcional y describir su inervación y vascularización."
  },
  {
   "n": 24,
   "u": "U2",
   "titulo": "ARTICULACIÓN DE LA RODILLA",
   "texto": "Indicar las piezas esqueléticas que intervienen en esta articulación. Describir las superficies articulares, cápsula sinovial y meniscos de dicha articulación. Describir los ligamentos intrínsecos y extrínsecos que refuerzan la cápsula articular. Describir los ligamentos cruzados. Clasificar morfológicamente y funcionalmente la articulación de la rodilla. Indicar los movimientos que se pueden realizar en cada una de sus dos cámaras y la amplitud aproximada de los mismos. Deducir, basándose en los esquemas anteriores, los movimientos que limitan los distintos ligamentos."
  },
  {
   "n": 25,
   "u": "U2",
   "titulo": "MÚSCULOS DEL MUSLO",
   "texto": "Clasificar, basándose en criterios ontogénicos y topográficos, la musculatura del muslo. 1) Músculos dorsales del muslo: Enumerar los músculos dorsales (músculos cuadriceps femoral y sartorio). Describir las cabezas del M. cuadriceps en cuanto a sus inserciones óseas y disposición que guardan entre sí. Describir la inserción distal del M. cuadriceps. Describir sistematizadamente el M. sartorio. Describir la fascia lata, así como el músculo tensor de la fascia lata (indicar que se trata de un músculo dorsal de la cadera, grupo posterior). Indicar los límites del triángulo de Scarpa y conducto de Hunter. Indicar la inervación y acción de estos músculos. 2) Músculos ventrales del muslo: Enumerar los músculos que forman este grupo muscular. Describir sistematizadamente los mismos (poplíteo, bíceps femoral, semimembranoso y semitendinoso). Indicar los límites proximales del rombo poplíteo. Deducir su actividad funcional y describir su inervación y vascularización."
  },
  {
   "n": 26,
   "u": "U2",
   "titulo": "PIE ÓSEO",
   "texto": "Indicar los segmentos o porciones esqueléticas que integran el pie óseo. Enumerar los huesos del tarso e identificar su posición. Describir el astrágalo y el calcáneo indicando las porciones que se distinguen en los mismos y los principales detalles morfológicos existentes en cada una de sus caras. Indicar los principales detalles morfológicos de los demás huesos del tarso. Enumerar los huesos del metatarso y dedos e indicar sus principales detalles morfológicos. Indicar con quien se articula cada hueso del pie."
  },
  {
   "n": 27,
   "u": "U2",
   "titulo": "ARTICULACIONES DEL PIE",
   "texto": "1) Articulación del tobillo: Enumerar las articulaciones o cámaras articulares que componen la articulación del tobillo o garganta del pie. Describir sistematizadamente la articulación tibio- tarsiana. Describir sistematizadamente las articulaciones subastragalinas (calcáneo-astragalina y calcáneo- astrágalo-escafoidea). Deducir los movimientos que limitan dichos ligamentos o fascículos que los componen. 2) Otras articulaciones del pie: Enumerar las articulaciones intertarsianas, tarso-metatarsianas, intermetatarsianas, metatarso-falángicas e interfalángicas. Clasificar morfológica y funcionalmente dichas articulaciones. Indicar la situación de las líneas articulares intertarsiana de Chopart y tarso-metatarsiana de Lisfrank y su aplicación práctica."
  },
  {
   "n": 28,
   "u": "U2",
   "titulo": "BIOMECÁNICA DEL PIE",
   "texto": "Clasificar morfológica y funcionalmente las diartrosis que forman el complejo articular del tobillo o garganta del pie. Indicar la dirección del eje de la articulación tibio tarsiana. Indicar los movimientos que tienen lugar en la articulación tibio tarsiana y su amplitud aproximada en grados. Indicar la dirección del eje de las articulaciones subastragalinas o eje de triple oblicuidad. Indicar los movimientos que tienen lugar en estas articulaciones y amplitud aproximada en grados. Describir la biomecánica de la articulación del tobillo considerando sus cámaras articulares como una unidad funcional."
  },
  {
   "n": 29,
   "u": "U2",
   "titulo": "MÚSCULOS DE LA PIERNA I",
   "texto": "ANTERO-EXTERNOS: Músculos dorsales. Grupos anterior y lateral: Clasificar ontogénica y topográficamente los músculos de la pierna. Enumerar los músculos ontogénicamente dorsales que pertenecen al grupo anterior. Describir sistematizadamente dicho grupo muscular (tibial anterior, extensor largo de los dedos, extensor largo del dedo grueso). Enumerar los músculos ontogénicamente dorsales que pertenecen al grupo lateral.   Describir sistematizadamente dicho grupo muscular (peroneo lateral corto, peroneo lateral largo). Deducir su actividad funcional y describir su inervación y vascularización."
  },
  {
   "n": 30,
   "u": "U2",
   "titulo": "MÚSCULOS DE LA PIERNA II",
   "texto": "POSTERIORES: Músculos ventrales de la pierna:   Enumerar los músculos que componen este grupo muscular. Indicar la disposición topográfica que guardan entre sí estos músculos. Describir sistematizadamente estos músculos ( tibial posterior, flexor largo del dedo gordo, flexor largo de los dedos). Deducir, basándose en la disposición topográfica anterior, la decusaciones crural y plantar. Indicar la situación del canal calcáneo interno. Indicar la disposición de los tendones de estos músculos a su paso por el canal calcáneo interno. Enumerar los músculos que componen el grupo muscular superficial. Indicar las disposiciones topográficas que guardan entre sí estos músculos. Describir sistematizadamente dicho grupo muscular (tríceps sural: gemelos, sóleo, plantar delgado). Deducir la acción del conjunto de los músculos de la pierna, teniendo en cuenta cómo cruzan sus tendones la garganta del pie con respecto a los ejes de movimiento de la misma."
  },
  {
   "n": 31,
   "u": "U2",
   "titulo": "MÚSCULOS CORTOS DEL PIE",
   "texto": "Clasificar ontogénicamente los músculos cortos del pie. Describir sistematizadamente el músculo pédios. Enumerar las regiones de la planta del pie y los músculos que pertenecen a cada una de ellas. Describir sistematizadamente los músculos de la región plantar externa (oponente, flexor corto y abductor del quinto dedo). Describir sistematizadamente los músculos de la región plantar interna (aductor, flexor corto y abductor del dedo gordo). Describir sistematizadamente los músculos de la región plantar media (interóseos externos e internos, lumbricales, cuadrado de Sílvio, flexor corto plantar). Deducir la acción de cada uno de ellos, según su situación e inserciones."
  },
  {
   "n": 32,
   "u": "U2",
   "titulo": "PLEXO LUMBO-SACRO. RAMAS COLATERALES",
   "texto": "Enumerar los nervios raquídeos que intervienen en la constitución del plexo lumbosacro.   Definir el plexo lumbosacro y describir su constitución. Diferenciar y enumerar las ramas colaterales y terminales del mismo. Describir las ramas colaterales del plexo lumbosacro, indicando sus principales detalles morfológicos y topográficos y sus relaciones en su recorrido y destino final. Deducir las consecuencias de las lesiones de las distintas ramas estudiadas."
  },
  {
   "n": 33,
   "u": "U2",
   "titulo": "NERVIOS OBTURADOR Y CRURAL",
   "texto": "Ramas terminales del plexo lumbar: Nervios obturador y crural: Dibujar un esquema del recorrido del nervio obturador, señalando sus principales datos topográficos y el origen de sus principales ramas. Describir, basándose en el esquema anterior, el recorrido y distribución periférica de estos nervios. Deducir las consecuencias de su lesión.Describir, basándose en el esquema anterior, el recorrido y distribución periférica del nervio crural. Deducir las consecuencias de su lesión a distintos niveles."
  },
  {
   "n": 34,
   "u": "U2",
   "titulo": "NERVIOS TIBIAL Y PERONEO",
   "texto": "Ramas terminales del plexo sacro: Nervios ciático poplíteo interno y externo: Describir la formación, recorrido y relaciones topográficas del tronco ciático. Consideraciones anatomoclínicas y aplicativas. Indicar la forma y lugar de separación de ambas ramas, ciático poplíteo interno y externo. Describir el recorrido y distribución periférica del nervio ciático poplíteo interno. Deducir las consecuencias de su lesión a distintos niveles. Realizar los objetivos anteriores para el nervio ciático poplíteo externo."
  },
  {
   "n": 35,
   "u": "U2",
   "titulo": "VASCULARIZACIÓN EXT. INFERIOR I",
   "texto": "ARTERIAS FEMORAL Y POPLÍTEA: Identificar los límites de la arteria femoral. Describir el recorrido y ramas colaterales de la misma.   Indicar las relaciones de la arteria femoral y sus ramas colaterales, indicando sus territorios de distribución periférica. Identificar los límites de la arteria poplítea. Describir el recorrido y ramas colaterales de la arteria poplítea.   Indicar las relaciones de la arteria poplítea y sus ramas colaterales."
  },
  {
   "n": 36,
   "u": "U2",
   "titulo": "VASCULARIZACIÓN EXT. INFERIOR II",
   "texto": "ARTERIAS DE LA PIERNA Y EL PIE. VENAS Y LINFÁTICOS: 1) Arteria tibial anterior y pedia. Tronco tibio-peroneo y arteria tibial posterior y peronea: Dibujar el límite proximal de la arteria tibial anterior. Describir el trayecto, principales relaciones topográficas y colaterales de las arterias tibial, anterior y pedia. Indicar el límite proximal del tronco tibio peroneo y arterias tibial posterior y peronea. Describir el trayecto y principales relaciones topográficas y colaterales de estas arterias. 2) Arterias del pie y de los dedos. Venas y linfáticos del miembro inferior: Describir el trayecto y principales relaciones topográficas y colaterales de las arterias plantares interna y externa. Indicar la constitución del arco arterial plantar. Dibujar esquemáticamente las arterias del pie. Indicar las principales características del sistema venoso profundo de la extemidad inferior. Enumerar las venas superficiales del miembro inferior. Describir el origen, trayecto, principales relaciones y, donde terminan dichas venas superficiales. Enumerar las colaterales de estas venas y anastomosis existentes entre ellas. Consideraciones anatomoclínicas. Describir el drenaje linfático del miembro inferior, indicando los grupos ganglionares linfáticos a dónde llegan. Clasificar los ganglios linfáticos inguinales según su situación."
  },
  {
   "n": 37,
   "u": "U2",
   "titulo": "ANAT. TOPOGRÁFICA DE LAS REGIONES DE CADERA Y MUSLO",
   "texto": "1) Anatomía topográfica de la región glútea y posterior del muslo:   Indicar los límites de la región glútea. Describir la disposición por planos de los distintos músculos, elementos vásculo-nerviosos y formaciones aponeuróticas de esta región. Describir la disposición por planos de los distintos músculos, elementos vásculo-nerviosos y aponeuróticos de esta región.. 2) Anatomía topográfica de la región anterior del muslo: Describir el triángulo de Scarpa indicando sus límites, constitución y elementos que contiene, así como las relaciones topográficas que guardan éstos entre sí. Dibujar un esquema del triángulo de Scarpa resaltando los elementos vásculo-nerviosos existentes en él. Describir la región inguino-crural, indicando los elementos musculares y vásculo-nerviosos que contiene. Describir la disposición por planos de los distintos músculos, elementos vásculo-nerviosos y formaciones aponeuróticas del muslo. Describir el conducto de Hunter, indicando sus límites, constitución y elementos vásculo-nerviosos que lo atraviesan."
  },
  {
   "n": 38,
   "u": "U2",
   "titulo": "ANAT. TOPOGRÁFICA DE LAS REGIONES DE RODILLA Y PIERNA",
   "texto": "Describir el rombo poplíteo, indicando sus límites, constitución y elementos que contiene, así como las relaciones topográficas que guardan éstos entre sí. Describir la disposición de los músculos y elementos vásculo-nerviosos y aponeurosis de la pierna. Describir los refuerzos distales de la aponeurosis de la pierna. Indicar la disposición de los elementos tendinosos y vásculo-nerviosos a su paso por la garganta del pie y las correderas ósteo-fibrosas por las que discurren y que constituyen los ligamentos anulares del tarso."
  },
  {
   "n": 39,
   "u": "U2",
   "titulo": "ANAT. TOPOGRÁFICA DE TOBILLO Y PIE",
   "texto": "Describir la fascia dorsal del pie. Indicar la disposición de los tendones y elementos vásculo-nerviosos que discurren por el dorso del pie. Describir la aponeurosis plantar, la fascia interósea plantar, las celdas que se delimitan en la planta del pie y el contenido de cada una de ellas."
  },
  {
   "n": 40,
   "u": "U2",
   "titulo": "ANATOMÍA FUNCIONAL DEL MIEMBRO INFERIOR",
   "texto": "Indicar los elementos activos y pasivos de la cadera y rodilla. Describir las posiciones denominadas normal y económica de la cadera. Indicar el método de exploración de los movimientos de estas articulaciones.   Describir: la anteversión, retroversión, abducción, aducción y rotación del muslo, indicando su amplitud y elementos que intervienen. Describir la situación y posición de los fragmentos femorales en una fractura, explicando las desviaciones según sea en el tercio superior o inferior. Describir los movimientos de: rotación interna, externa y flexo-extensión de la rodilla, indicando su amplitud y elementos que intervienen. Describir la situación y posición de los fragmentos tibiales y fibulares en una fractura, explicando las desviaciones según el nivel de la fractura. Explicar las variaciones, en el eje de rotación y sustentación de la extremidad inferior y sus posibles consecuencias. Describir las funciones estáticas y dinámicas del pie. Describir los movimientos de: prono-supinación, flexión dorsal y plantar, y abducción tibial y fibular; indicando los elementos que intervienen en los mismos. Cinemática de la marcha."
  }
 ],
 "practicas": [
  {
   "tipo": "practica",
   "n": 1,
   "texto": "Disección de la musculatura del dorso"
  },
  {
   "tipo": "practica",
   "n": 2,
   "texto": "Disección de la musculatura del cuello y la nuca (región suboccipital)"
  },
  {
   "tipo": "practica",
   "n": 3,
   "texto": "Disección de la musculatura de las regiones pectoral y anterolateral del abdomen. Región inguinal."
  },
  {
   "tipo": "seminario",
   "n": 1,
   "texto": "Seminarios de casos clínicos en relación con los hallazgos patológicos en los cadáveres y sus"
  },
  {
   "tipo": "practica",
   "n": 5,
   "texto": "Disección de la región anterior del muslo y la región inguinofemoral (triángulo femoral o Scarpa)."
  },
  {
   "tipo": "practica",
   "n": 6,
   "texto": "Disección de la región glútea."
  },
  {
   "tipo": "practica",
   "n": 7,
   "texto": "Disección del compartimento posterior del muslo."
  },
  {
   "tipo": "practica",
   "n": 8,
   "texto": "Disección de la fosa poplítea y el compartimento posterior de la pierna."
  },
  {
   "tipo": "practica",
   "n": 9,
   "texto": "Disección de la articulación de la rodilla, los compartimentos anterior y lateral de la pierna, pie"
  },
  {
   "tipo": "practica",
   "n": 10,
   "texto": "Disección de la región plantar."
  }
 ],
 "categorias": [
  {
   "id": "embrio",
   "nombre": "Embriología y cronología",
   "ra": [
    "02"
   ]
  },
  {
   "id": "orient",
   "nombre": "Orientación y planos",
   "ra": [
    "01",
    "04"
   ]
  },
  {
   "id": "topo",
   "nombre": "Relaciones topográficas",
   "ra": [
    "01",
    "03"
   ]
  },
  {
   "id": "nomina",
   "nombre": "Nómina anatómica",
   "ra": [
    "04",
    "01"
   ]
  },
  {
   "id": "biomec",
   "nombre": "Biomecánica",
   "ra": [
    "03"
   ]
  }
 ],
 "items": [
  {
   "id": "I001",
   "tema": 2,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Qué estadio del desarrollo entra en la cavidad uterina hacia el día 3-4 tras la fecundación?",
   "op": [
    "Mórula",
    "Disco germinativo bilaminar",
    "Gástrula",
    "Embrión con somitos"
   ],
   "why": "Tras descender por la trompa, el huevo fecundado se segmenta y llega al útero como mórula; el blastocisto se forma después.",
   "rev": false
  },
  {
   "id": "I002",
   "tema": 2,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿En qué momento aproximado del desarrollo comienza la implantación del blastocisto?",
   "op": [
    "Hacia el final de la primera semana (día 6-7)",
    "Durante el primer día",
    "Hacia el día 21",
    "Al comienzo de la octava semana"
   ],
   "why": "La implantación se inicia hacia el día 6-7, al final de la primera semana, y se completa durante la segunda.",
   "rev": false
  },
  {
   "id": "I003",
   "tema": 3,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "En la segunda semana el trofoblasto se diferencia en dos capas. ¿Cuál es la capa externa, multinucleada e invasiva?",
   "op": [
    "Sincitiotrofoblasto",
    "Citotrofoblasto",
    "Epiblasto",
    "Hipoblasto"
   ],
   "why": "El sincitiotrofoblasto es la capa externa sin límites celulares que invade el endometrio; el citotrofoblasto es la capa interna de células mononucleadas.",
   "rev": false
  },
  {
   "id": "I004",
   "tema": 3,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Qué dos capas forman el disco germinativo bilaminar?",
   "op": [
    "Epiblasto e hipoblasto",
    "Ectodermo y mesodermo",
    "Citotrofoblasto y sincitiotrofoblasto",
    "Mesodermo y endodermo"
   ],
   "why": "El embrioblasto se organiza en epiblasto (dorsal) e hipoblasto (ventral) durante la segunda semana.",
   "rev": false
  },
  {
   "id": "I005",
   "tema": 4,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿En qué semana aparece la línea primitiva y se forma el mesodermo intraembrionario?",
   "op": [
    "Tercera semana",
    "Primera semana",
    "Segunda semana",
    "Sexta semana"
   ],
   "why": "En la tercera semana, durante la gastrulación, la línea primitiva da lugar a las tres hojas germinativas.",
   "rev": false
  },
  {
   "id": "I006",
   "tema": 4,
   "ra": "02",
   "bloom": "comprender",
   "cat": "embrio",
   "q": "¿Qué consecuencia tiene la incurvación del embrión sobre la hoja endodérmica?",
   "op": [
    "Forma el tubo del intestino primitivo",
    "Forma la notocorda",
    "Forma el tubo neural",
    "Forma los somitos"
   ],
   "why": "Los plegamientos cefalocaudal y laterales incorporan parte del saco vitelino al embrión y originan el intestino primitivo.",
   "rev": false
  },
  {
   "id": "I007",
   "tema": 5,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Cuál de estas estructuras deriva de la cresta neural?",
   "op": [
    "Ganglio sensitivo raquídeo",
    "Somito",
    "Notocorda",
    "Revestimiento epitelial del tubo digestivo"
   ],
   "why": "Las células de la cresta neural forman, entre otras estructuras, los ganglios sensitivos de los nervios raquídeos.",
   "rev": false
  },
  {
   "id": "I008",
   "tema": 5,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Cómo se denominan los bloques en que se segmenta el mesodermo paraxial?",
   "op": [
    "Somitos",
    "Cavidades celómicas",
    "Arcos aórticos",
    "Placas neurales"
   ],
   "why": "El mesodermo paraxial se segmenta en somitos, que definen el período somítico.",
   "rev": false
  },
  {
   "id": "I009",
   "tema": 5,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Cuál de estas estructuras deriva del endodermo?",
   "op": [
    "Revestimiento epitelial del tubo digestivo",
    "Epidermis",
    "Músculo esquelético",
    "Médula espinal"
   ],
   "why": "El endodermo origina el revestimiento epitelial del intestino primitivo y de los órganos que de él derivan.",
   "rev": false
  },
  {
   "id": "I010",
   "tema": 6,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Qué porción del somito origina las vértebras?",
   "op": [
    "Esclerotomo",
    "Dermatomo",
    "Miotomo",
    "Epímero"
   ],
   "why": "Las células del esclerotomo migran alrededor de la notocorda y el tubo neural y forman la columna vertebral.",
   "rev": false
  },
  {
   "id": "I011",
   "tema": 6,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Cuándo aparecen las yemas de los miembros?",
   "op": [
    "Durante la cuarta semana",
    "En la primera semana",
    "Al comienzo de la segunda semana",
    "Hacia la décima semana"
   ],
   "why": "Las yemas de los miembros se hacen visibles en la cuarta semana, primero la superior y poco después la inferior.",
   "rev": false
  },
  {
   "id": "I012",
   "tema": 10,
   "ra": "02",
   "bloom": "comprender",
   "cat": "embrio",
   "q": "Los músculos intrínsecos de la espalda derivan del miotomo dorsal. ¿Qué ramos nerviosos los inervan?",
   "op": [
    "Ramos dorsales de los nervios raquídeos",
    "Ramos ventrales de los nervios raquídeos",
    "Nervio frénico",
    "Nervio accesorio"
   ],
   "why": "La inervación sigue a la procedencia ontogénica: los músculos autóctonos dorsales reciben los ramos dorsales (posteriores).",
   "rev": false
  },
  {
   "id": "I013",
   "tema": 13,
   "ra": "02",
   "bloom": "recordar",
   "cat": "embrio",
   "q": "¿Qué estructura embrionaria origina el centro tendinoso del diafragma?",
   "op": [
    "Septo transverso",
    "Pliegue pleuroperitoneal",
    "Mesenterio esofágico",
    "Somito torácico"
   ],
   "why": "El septo transverso forma el centro tendinoso; los pliegues pleuroperitoneales, el mesenterio esofágico y la pared corporal contribuyen al resto.",
   "rev": false
  },
  {
   "id": "I014",
   "tema": 13,
   "ra": "02",
   "bloom": "aplicar",
   "cat": "embrio",
   "q": "El diafragma se origina a nivel cervical y desciende. ¿Cómo explica esto su inervación motora?",
   "op": [
    "Por el nervio frénico (C3-C5)",
    "Por los nervios intercostales T7-T11",
    "Por el nervio vago",
    "Por los nervios subcostales"
   ],
   "why": "Los mioblastos proceden de somitos cervicales (C3-C5) y arrastran su nervio en el descenso: el frénico.",
   "rev": false
  },
  {
   "id": "I015",
   "tema": 5,
   "ra": "02",
   "bloom": "comprender",
   "cat": "embrio",
   "q": "¿De qué hoja germinativa procede el tubo neural?",
   "op": [
    "Ectodermo",
    "Mesodermo",
    "Endodermo",
    "Trofoblasto"
   ],
   "why": "La placa neural es un engrosamiento del ectodermo que, al plegarse, forma el tubo neural.",
   "rev": false
  },
  {
   "id": "I016",
   "tema": 1,
   "ra": "04",
   "bloom": "recordar",
   "cat": "orient",
   "q": "¿Cuál es la posición anatómica?",
   "op": [
    "De pie, mirando al frente, brazos a los lados con las palmas hacia delante",
    "De pie, con las palmas hacia atrás y la mirada al suelo",
    "Tumbado boca arriba con los brazos cruzados",
    "Sentado con las rodillas flexionadas"
   ],
   "why": "En la posición anatómica el sujeto está erguido, con la mirada al frente, los miembros superiores a los lados y las palmas hacia delante.",
   "rev": false
  },
  {
   "id": "I017",
   "tema": 1,
   "ra": "04",
   "bloom": "recordar",
   "cat": "orient",
   "q": "¿Qué plano divide el cuerpo en una mitad derecha y una mitad izquierda?",
   "op": [
    "Plano sagital",
    "Plano frontal",
    "Plano transversal",
    "Plano horizontal"
   ],
   "why": "Los planos sagitales son verticales y anteroposteriores; el sagital mediano divide el cuerpo en dos mitades simétricas.",
   "rev": false
  },
  {
   "id": "I018",
   "tema": 1,
   "ra": "04",
   "bloom": "recordar",
   "cat": "orient",
   "q": "¿Qué plano separa la parte anterior de la posterior del cuerpo?",
   "op": [
    "Plano frontal (coronal)",
    "Plano sagital",
    "Plano transversal",
    "Plano sagital mediano"
   ],
   "why": "Los planos frontales son verticales y paralelos a la frente.",
   "rev": false
  },
  {
   "id": "I019",
   "tema": 1,
   "ra": "04",
   "bloom": "recordar",
   "cat": "orient",
   "q": "¿Qué plano separa una parte superior de otra inferior?",
   "op": [
    "Plano transversal (horizontal)",
    "Plano sagital",
    "Plano frontal",
    "Plano coronal"
   ],
   "why": "Los planos transversales son horizontales y perpendiculares al eje longitudinal.",
   "rev": false
  },
  {
   "id": "I020",
   "tema": 1,
   "ra": "04",
   "bloom": "aplicar",
   "cat": "orient",
   "q": "La rodilla respecto al tobillo es:",
   "op": [
    "Proximal",
    "Distal",
    "Medial",
    "Lateral"
   ],
   "why": "En los miembros, proximal significa más cercano a la raíz del miembro y distal, más alejado.",
   "rev": false
  },
  {
   "id": "I021",
   "tema": 1,
   "ra": "04",
   "bloom": "comprender",
   "cat": "orient",
   "q": "En el sujeto anatómico, el término «ventral» equivale a:",
   "op": [
    "Anterior",
    "Posterior",
    "Superior",
    "Lateral"
   ],
   "why": "En el ser humano erguido, ventral corresponde a anterior y dorsal a posterior.",
   "rev": false
  },
  {
   "id": "I022",
   "tema": 1,
   "ra": "04",
   "bloom": "aplicar",
   "cat": "orient",
   "q": "El quinto dedo del pie respecto al dedo gordo es:",
   "op": [
    "Lateral",
    "Medial",
    "Proximal",
    "Craneal"
   ],
   "why": "El dedo gordo es el más medial del pie; el quinto dedo es el más lateral.",
   "rev": false
  },
  {
   "id": "I023",
   "tema": 1,
   "ra": "04",
   "bloom": "recordar",
   "cat": "orient",
   "q": "¿Cómo se llama el eje que recorre el cuerpo de delante hacia atrás?",
   "op": [
    "Eje sagital",
    "Eje longitudinal",
    "Eje transversal",
    "Eje frontal vertical"
   ],
   "why": "El eje sagital es anteroposterior; el longitudinal es vertical y el transversal va de derecha a izquierda.",
   "rev": false
  },
  {
   "id": "I024",
   "tema": 1,
   "ra": "04",
   "bloom": "aplicar",
   "cat": "orient",
   "q": "Respecto al ombligo, el esternón es:",
   "op": [
    "Craneal (superior)",
    "Caudal (inferior)",
    "Posterior",
    "Distal"
   ],
   "why": "El esternón se sitúa por encima del ombligo, es decir, en dirección craneal.",
   "rev": false
  },
  {
   "id": "I025",
   "tema": 1,
   "ra": "01",
   "bloom": "aplicar",
   "cat": "orient",
   "q": "La flexoextensión de la rodilla se produce en el plano:",
   "op": [
    "Sagital",
    "Frontal",
    "Transversal",
    "Coronal"
   ],
   "why": "Los movimientos de flexión y extensión ocurren en el plano sagital, alrededor de un eje transversal.",
   "rev": false
  },
  {
   "id": "I026",
   "tema": 16,
   "ra": "03",
   "bloom": "recordar",
   "cat": "topo",
   "q": "La arteria subclavia pasa entre dos músculos del cuello junto con el plexo braquial. ¿Cuáles?",
   "op": [
    "Escaleno anterior y escaleno medio",
    "Esternocleidomastoideo y trapecio",
    "Largo del cuello y largo de la cabeza",
    "Escaleno anterior y esternocleidomastoideo"
   ],
   "why": "La arteria y los troncos del plexo pasan por el espacio interescalénico; la vena subclavia queda por delante del escaleno anterior.",
   "rev": false
  },
  {
   "id": "I027",
   "tema": 13,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿A qué nivel vertebral atraviesa la aorta el diafragma (hiato aórtico)?",
   "op": [
    "T12",
    "T8",
    "T10",
    "L3"
   ],
   "why": "La cava inferior cruza a nivel de T8, el esófago a nivel de T10 y la aorta a nivel de T12.",
   "rev": false
  },
  {
   "id": "I028",
   "tema": 15,
   "ra": "03",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Qué atraviesa el trayecto inguinal en la mujer?",
   "op": [
    "Ligamento redondo del útero",
    "Cordón espermático",
    "Arteria epigástrica inferior",
    "Nervio femoral"
   ],
   "why": "En la mujer, el ligamento redondo ocupa el trayecto inguinal; en el varón lo ocupa el cordón espermático.",
   "rev": false
  },
  {
   "id": "I029",
   "tema": 15,
   "ra": "01",
   "bloom": "comprender",
   "cat": "topo",
   "q": "Por debajo de la línea arqueada, las aponeurosis de los músculos anchos del abdomen pasan:",
   "op": [
    "Por delante del músculo recto del abdomen",
    "Por detrás del músculo recto del abdomen",
    "Una por delante y otra por detrás",
    "Por dentro del músculo recto del abdomen"
   ],
   "why": "Por debajo de la línea arqueada la hoja posterior de la vaina falta y todas las aponeurosis pasan por delante del recto.",
   "rev": false
  },
  {
   "id": "I030",
   "tema": 37,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Cuál es el límite lateral del triángulo femoral (de Scarpa)?",
   "op": [
    "Músculo sartorio",
    "Ligamento inguinal",
    "Músculo aductor largo",
    "Músculo pectíneo"
   ],
   "why": "El triángulo femoral está limitado por el ligamento inguinal (superior), el sartorio (lateral) y el aductor largo (medial).",
   "rev": false
  },
  {
   "id": "I031",
   "tema": 37,
   "ra": "03",
   "bloom": "recordar",
   "cat": "topo",
   "q": "De lateral a medial, ¿en qué orden se disponen los elementos vasculonerviosos en el triángulo femoral?",
   "op": [
    "Nervio, arteria, vena",
    "Vena, arteria, nervio",
    "Arteria, nervio, vena",
    "Arteria, vena, nervio"
   ],
   "why": "De lateral a medial: nervio femoral, arteria femoral y vena femoral.",
   "rev": false
  },
  {
   "id": "I032",
   "tema": 37,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Hacia qué región conduce el conducto de Hunter (conducto aductor) en su extremo distal?",
   "op": [
    "Fosa poplítea",
    "Región glútea",
    "Planta del pie",
    "Trayecto inguinal"
   ],
   "why": "El conducto aductor termina en el hiato del aductor mayor, por donde los vasos femorales pasan a la fosa poplítea.",
   "rev": false
  },
  {
   "id": "I033",
   "tema": 38,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Qué músculo forma el borde superolateral del rombo poplíteo?",
   "op": [
    "Bíceps femoral",
    "Semimembranoso",
    "Semitendinoso",
    "Sartorio"
   ],
   "why": "El bíceps femoral limita lateralmente por arriba; semitendinoso y semimembranoso, medialmente; las cabezas del gemelo, por abajo.",
   "rev": false
  },
  {
   "id": "I034",
   "tema": 38,
   "ra": "03",
   "bloom": "aplicar",
   "cat": "topo",
   "q": "En la fosa poplítea, de superficial a profundo, se encuentran:",
   "op": [
    "Nervio tibial, vena poplítea, arteria poplítea",
    "Arteria poplítea, vena poplítea, nervio tibial",
    "Vena poplítea, nervio tibial, arteria poplítea",
    "Nervio tibial, arteria poplítea, vena poplítea"
   ],
   "why": "La arteria es el elemento más profundo, apoyada contra el plano óseo; la vena es intermedia y el nervio tibial, superficial.",
   "rev": false
  },
  {
   "id": "I035",
   "tema": 34,
   "ra": "03",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Por dónde sale el tronco ciático de la pelvis respecto al músculo piriforme (piramidal)?",
   "op": [
    "Por el agujero ciático mayor, por debajo del piriforme",
    "Por el agujero ciático mayor, por encima del piriforme",
    "Por el agujero obturador",
    "Por el anillo inguinal profundo"
   ],
   "why": "En la mayoría de las personas el ciático emerge por el agujero infrapiriforme; existen variaciones.",
   "rev": false
  },
  {
   "id": "I036",
   "tema": 30,
   "ra": "01",
   "bloom": "aplicar",
   "cat": "topo",
   "q": "En el canal calcáneo interno, ¿qué tendón es el más anterior (más próximo al maléolo medial)?",
   "op": [
    "Tibial posterior",
    "Flexor largo del dedo gordo",
    "Flexor largo de los dedos",
    "Tibial anterior"
   ],
   "why": "De delante atrás: tibial posterior, flexor largo de los dedos, paquete vasculonervioso tibial posterior y flexor largo del dedo gordo.",
   "rev": false
  },
  {
   "id": "I037",
   "tema": 17,
   "ra": "01",
   "bloom": "comprender",
   "cat": "topo",
   "q": "De profundidad a superficie, ¿cuál es la fascia cervical más profunda?",
   "op": [
    "Fascia prevertebral",
    "Fascia cervical superficial",
    "Fascia pretraqueal",
    "Fascia del músculo platisma"
   ],
   "why": "La lámina prevertebral recubre la columna cervical y los músculos prevertebrales; sobre ella se disponen la pretraqueal y la superficial.",
   "rev": false
  },
  {
   "id": "I038",
   "tema": 19,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "¿Qué rama colateral de la arteria subclavia asciende por los agujeros transversos de las vértebras cervicales?",
   "op": [
    "Arteria vertebral",
    "Arteria torácica interna",
    "Arteria tirocervical",
    "Arteria intercostal suprema"
   ],
   "why": "La arteria vertebral nace de la subclavia, asciende por los agujeros transversos y entra por el agujero magno.",
   "rev": false
  },
  {
   "id": "I039",
   "tema": 18,
   "ra": "01",
   "bloom": "recordar",
   "cat": "topo",
   "q": "En el adulto, ¿a qué nivel vertebral termina la médula espinal (cono medular)?",
   "op": [
    "L1-L2",
    "T6-T7",
    "L4-L5",
    "S2-S3"
   ],
   "why": "El cono medular se sitúa hacia L1-L2; por debajo continúa la cola de caballo dentro del saco dural.",
   "rev": false
  },
  {
   "id": "I040",
   "tema": 35,
   "ra": "01",
   "bloom": "comprender",
   "cat": "topo",
   "q": "La arteria femoral penetra en el muslo bajo el ligamento inguinal. ¿Dónde?",
   "op": [
    "En el punto medio entre la espina ilíaca anterosuperior y la sínfisis del pubis",
    "Inmediatamente lateral a la espina ilíaca anterosuperior",
    "Sobre la sínfisis del pubis",
    "En el punto medio del muslo"
   ],
   "why": "La arteria se palpa en ese punto, medial al nervio y lateral a la vena.",
   "rev": false
  },
  {
   "id": "I041",
   "tema": 8,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Cuántas vértebras lumbares hay normalmente?",
   "op": [
    "5",
    "4",
    "7",
    "12"
   ],
   "why": "Son 7 cervicales, 12 torácicas (dorsales), 5 lumbares, 5 sacras fusionadas y 3-5 coccígeas.",
   "rev": false
  },
  {
   "id": "I042",
   "tema": 8,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Qué vértebra carece de cuerpo vertebral?",
   "op": [
    "Atlas (C1)",
    "Axis (C2)",
    "Vértebra prominente (C7)",
    "Vértebra L1"
   ],
   "why": "El atlas es un anillo formado por dos masas laterales y dos arcos; el cuerpo del atlas se incorporó al axis como diente.",
   "rev": false
  },
  {
   "id": "I043",
   "tema": 8,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Qué relieve del axis (C2) hace de pivote para el atlas?",
   "op": [
    "Apófisis odontoides (diente)",
    "Apófisis espinosa bífida",
    "Promontorio",
    "Apófisis mamilar"
   ],
   "why": "El diente del axis se articula con el arco anterior del atlas y permite la rotación de la cabeza.",
   "rev": false
  },
  {
   "id": "I044",
   "tema": 8,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "En una vértebra tipo, ¿qué parte une el cuerpo con las apófisis transversas y articulares?",
   "op": [
    "Pedículo",
    "Lámina",
    "Apófisis espinosa",
    "Cuerpo"
   ],
   "why": "Los pedículos unen el cuerpo con el arco posterior; las láminas continúan el arco hacia la línea media.",
   "rev": false
  },
  {
   "id": "I045",
   "tema": 12,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Qué costillas se consideran flotantes?",
   "op": [
    "11 y 12",
    "1 y 2",
    "8, 9 y 10",
    "7 y 8"
   ],
   "why": "Las costillas 1-7 son verdaderas, 8-10 falsas y 11-12 flotantes, porque no llegan al esternón ni a un cartílago superior.",
   "rev": false
  },
  {
   "id": "I046",
   "tema": 12,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "El ángulo esternal (de Louis) se sitúa entre:",
   "op": [
    "El manubrio y el cuerpo del esternón",
    "El cuerpo y el apéndice xifoides",
    "Las clavículas y el manubrio",
    "La primera costilla y la clavícula"
   ],
   "why": "Corresponde a la articulación manubrioesternal y se relaciona con el cartílago de la segunda costilla.",
   "rev": false
  },
  {
   "id": "I047",
   "tema": 26,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Cuántos huesos tiene el tarso?",
   "op": [
    "7",
    "5",
    "6",
    "8"
   ],
   "why": "Astrágalo, calcáneo, escafoides (navicular), cuboides y tres cuñas.",
   "rev": false
  },
  {
   "id": "I048",
   "tema": 26,
   "ra": "01",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Qué hueso del tarso se articula con la tibia?",
   "op": [
    "Astrágalo",
    "Calcáneo",
    "Cuboides",
    "Escafoides"
   ],
   "why": "La tróclea del astrágalo se encaja en la mortaja tibioperonea (tibia y peroné).",
   "rev": false
  },
  {
   "id": "I049",
   "tema": 27,
   "ra": "01",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Cómo se denomina la línea articular mediotarsiana (astrágalo-escafoidea y calcáneo-cuboidea)?",
   "op": [
    "Línea de Chopart",
    "Línea de Lisfranc",
    "Línea de Hunter",
    "Línea de Scarpa"
   ],
   "why": "Chopart es la mediotarsiana; Lisfranc, la tarsometatarsiana.",
   "rev": false
  },
  {
   "id": "I050",
   "tema": 25,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Cuál de estos músculos no forma parte del cuádriceps femoral?",
   "op": [
    "Sartorio",
    "Recto femoral",
    "Vasto lateral",
    "Vasto intermedio"
   ],
   "why": "El cuádriceps lo forman el recto femoral y los vastos lateral, medial e intermedio.",
   "rev": false
  },
  {
   "id": "I051",
   "tema": 15,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "En la nómina de la guía, ¿qué otro nombre recibe el músculo oblicuo externo del abdomen?",
   "op": [
    "Oblicuo mayor",
    "Oblicuo menor",
    "Transverso",
    "Piramidal"
   ],
   "why": "La guía los llama oblicuo externo o mayor y oblicuo interno o menor.",
   "rev": false
  },
  {
   "id": "I052",
   "tema": 22,
   "ra": "04",
   "bloom": "recordar",
   "cat": "nomina",
   "q": "¿Cuál es el músculo glúteo más superficial?",
   "op": [
    "Glúteo mayor",
    "Glúteo mediano",
    "Glúteo menor",
    "Piramidal"
   ],
   "why": "El glúteo mayor cubre al mediano, y este al menor.",
   "rev": false
  },
  {
   "id": "I053",
   "tema": 7,
   "ra": "04",
   "bloom": "comprender",
   "cat": "nomina",
   "q": "La articulación de la cadera se clasifica como:",
   "op": [
    "Enartrosis (esferoidea)",
    "Troclear (gínglimo)",
    "Trocoide",
    "Artrodia"
   ],
   "why": "Una cabeza esférica se encaja en una cavidad cóncava (acetábulo) y permite movimiento en los tres ejes.",
   "rev": false
  },
  {
   "id": "I054",
   "tema": 7,
   "ra": "04",
   "bloom": "comprender",
   "cat": "nomina",
   "q": "La articulación tibiotarsiana (talocrural) se clasifica como:",
   "op": [
    "Troclear (gínglimo)",
    "Enartrosis",
    "Trocoide",
    "Selar"
   ],
   "why": "Es una articulación en bisagra, con un eje transversal.",
   "rev": false
  },
  {
   "id": "I055",
   "tema": 28,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "¿Qué movimientos permite principalmente la articulación tibiotarsiana?",
   "op": [
    "Flexión dorsal y flexión plantar",
    "Inversión y eversión",
    "Rotación interna y externa",
    "Abducción y aducción"
   ],
   "why": "Su eje es aproximadamente transversal (bimaleolar): permite flexión dorsal y plantar.",
   "rev": false
  },
  {
   "id": "I056",
   "tema": 28,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "Las articulaciones subastragalinas permiten sobre todo:",
   "op": [
    "Pronosupinación (inversión y eversión)",
    "Flexión dorsal pura",
    "Rotación axial del fémur",
    "Flexión plantar pura"
   ],
   "why": "Su eje de triple oblicuidad combina varios componentes; el resultado funcional dominante es la inversión (supinación) y la eversión (pronación).",
   "rev": false
  },
  {
   "id": "I057",
   "tema": 24,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "¿Qué movimiento impide principalmente el ligamento cruzado anterior?",
   "op": [
    "Desplazamiento anterior de la tibia respecto al fémur",
    "Desplazamiento posterior de la tibia",
    "Hiperextensión de la cadera",
    "Abducción de la cadera"
   ],
   "why": "El cruzado anterior se opone al «cajón anterior»; el posterior, al desplazamiento posterior de la tibia.",
   "rev": false
  },
  {
   "id": "I058",
   "tema": 24,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "¿Con la rodilla en qué posición es posible la rotación de la tibia?",
   "op": [
    "En flexión",
    "En extensión completa",
    "Solo en hiperextensión",
    "En ninguna posición"
   ],
   "why": "En extensión los ligamentos y los cóndilos bloquean la rotación; en flexión la laxitud la permite.",
   "rev": false
  },
  {
   "id": "I059",
   "tema": 20,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "¿Qué movimiento de la cadera limita principalmente el ligamento iliofemoral?",
   "op": [
    "Extensión",
    "Flexión",
    "Aducción",
    "Rotación interna exclusivamente"
   ],
   "why": "El ligamento iliofemoral (de Bigelow) se tensa en extensión y evita que el tronco se vaya hacia atrás en bipedestación.",
   "rev": false
  },
  {
   "id": "I060",
   "tema": 13,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "Durante la inspiración tranquila el diafragma se contrae y:",
   "op": [
    "Desciende, aumentando el diámetro vertical del tórax",
    "Asciende, disminuyendo el diámetro vertical",
    "Se relaja y se aplana hacia arriba",
    "Aumenta solo el diámetro anteroposterior"
   ],
   "why": "Al contraerse, las cúpulas descienden y aumenta el volumen torácico.",
   "rev": false
  },
  {
   "id": "I061",
   "tema": 12,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "Las costillas inferiores se mueven como un «asa de cubo». ¿Qué diámetro del tórax aumenta sobre todo?",
   "op": [
    "El transversal",
    "El anteroposterior",
    "El vertical",
    "Ninguno"
   ],
   "why": "Las costillas superiores («brazo de bomba») aumentan el diámetro anteroposterior; las inferiores, el transversal.",
   "rev": false
  },
  {
   "id": "I062",
   "tema": 9,
   "ra": "03",
   "bloom": "recordar",
   "cat": "biomec",
   "q": "En el plano sagital, ¿qué curvaturas de la columna son lordosis?",
   "op": [
    "Cervical y lumbar",
    "Torácica y sacra",
    "Cervical y torácica",
    "Lumbar y sacra"
   ],
   "why": "Cervical y lumbar son lordosis (convexas hacia delante); torácica y sacra, cifosis.",
   "rev": false
  },
  {
   "id": "I063",
   "tema": 22,
   "ra": "03",
   "bloom": "aplicar",
   "cat": "biomec",
   "q": "Al apoyar una sola pierna, ¿qué músculo mantiene la pelvis horizontal?",
   "op": [
    "Glúteo mediano del lado de apoyo",
    "Glúteo mayor del lado contrario",
    "Psoas ilíaco del lado de apoyo",
    "Recto femoral del lado contrario"
   ],
   "why": "El glúteo mediano abduce y estabiliza la pelvis en apoyo monopodal; su debilidad causa la marcha de Trendelenburg.",
   "rev": false
  },
  {
   "id": "I064",
   "tema": 29,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "¿Qué acciones realiza el músculo tibial anterior?",
   "op": [
    "Flexión dorsal e inversión del pie",
    "Flexión plantar y eversión",
    "Flexión de la rodilla",
    "Extensión de la cadera"
   ],
   "why": "Pasa por delante del eje de la tibiotarsiana (flexión dorsal) y medial al eje subastragalino (inversión).",
   "rev": false
  },
  {
   "id": "I065",
   "tema": 30,
   "ra": "03",
   "bloom": "comprender",
   "cat": "biomec",
   "q": "El tríceps sural (gemelos y sóleo) produce principalmente:",
   "op": [
    "Flexión plantar",
    "Flexión dorsal",
    "Eversión pura",
    "Extensión de la rodilla"
   ],
   "why": "Sus tendones pasan por detrás del eje de la tibiotarsiana a través del tendón calcáneo.",
   "rev": false
  },
  {
   "id": "I066",
   "tema": 40,
   "ra": "03",
   "bloom": "analizar",
   "cat": "biomec",
   "q": "En una fractura del tercio superior del fémur, ¿cómo tiende a quedar el fragmento proximal?",
   "op": [
    "Flexionado, abducido y en rotación externa",
    "Extendido, aducido y en rotación interna",
    "Extendido y en rotación interna",
    "Sin desplazamiento"
   ],
   "why": "Psoas ilíaco, glúteos y rotadores externos actúan sin oposición sobre el fragmento proximal.",
   "rev": false
  },
  {
   "id": "I067",
   "tema": 24,
   "ra": "03",
   "bloom": "analizar",
   "cat": "biomec",
   "q": "Un paciente tiene positivo el «cajón posterior». ¿Qué ligamento sospechas lesionado?",
   "op": [
    "Ligamento cruzado posterior",
    "Ligamento cruzado anterior",
    "Menisco medial exclusivamente",
    "Ligamento redondo del fémur"
   ],
   "why": "El cruzado posterior evita el desplazamiento posterior de la tibia.",
   "rev": false
  }
 ],
 "casos": [
  {
   "id": "C01",
   "tema": 15,
   "ra": "03",
   "cat": "topo",
   "titulo": "Bulto inguinal que desciende al escroto",
   "enun": "Varón de 45 años con un bulto en la ingle derecha que aparece al toser y desciende hasta el escroto. Se reduce al tumbarse. En la exploración, el saco herniario entra en el trayecto inguinal lateral a los vasos epigástricos inferiores.",
   "preg": "¿Por qué abertura de la pared abdominal penetra el saco?",
   "opciones": [
    "Anillo inguinal profundo",
    "Anillo inguinal superficial",
    "Hiato safeno",
    "Canal femoral",
    "Triángulo lumbar"
   ],
   "pistas": [
    "Piensa en que el trayecto inguinal es un conducto oblicuo con dos aberturas: una de entrada, en la profundidad de la pared, y otra de salida, superficial.",
    "La relación con los vasos epigástricos inferiores te dice por dónde empieza el trayecto: la entrada queda lateral a ellos.",
    "Si el saco entra por la abertura profunda del trayecto, sigue el recorrido del cordón espermático y puede llegar al escroto."
   ],
   "expl": "El saco entra por el anillo inguinal profundo, abertura de la fascia transversalis lateral a los vasos epigástricos inferiores, recorre el trayecto inguinal junto al cordón espermático y sale por el anillo superficial, en la aponeurosis del oblicuo externo.",
   "rel": [
    "anillo profundo lateral a vasos epigástricos inferiores",
    "recorre el trayecto inguinal con el cordón espermático",
    "sale por el anillo superficial de la aponeurosis del oblicuo externo"
   ],
   "rev": false
  },
  {
   "id": "C02",
   "tema": 33,
   "ra": "03",
   "cat": "topo",
   "titulo": "No puede extender la rodilla",
   "enun": "Mujer de 60 años que, tras un hematoma en el músculo psoas ilíaco, no puede extender la rodilla, tiene el reflejo rotuliano abolido y pierde la sensibilidad en la cara anterior del muslo y en la cara medial de la pierna.",
   "preg": "¿Qué nervio está afectado?",
   "opciones": [
    "Nervio femoral (crural)",
    "Nervio obturador",
    "Nervio ciático poplíteo externo",
    "Nervio glúteo superior",
    "Nervio tibial"
   ],
   "pistas": [
    "Fíjate en qué músculo extiende la rodilla y de qué plexo recibe su nervio.",
    "El hematoma está en un músculo que discurre junto al nervio por detrás del ligamento inguinal.",
    "La sensibilidad de la cara medial de la pierna depende de la rama sensitiva más larga del nervio afectado."
   ],
   "expl": "El nervio femoral (crural), rama del plexo lumbar (L2-L4), inerva el cuádriceps (extensión de la rodilla y reflejo rotuliano) y da ramos cutáneos anteriores del muslo y el nervio safeno, para la cara medial de la pierna. Pasa junto al psoas ilíaco bajo el ligamento inguinal.",
   "rel": [
    "inerva el cuádriceps responsable de la extensión de la rodilla",
    "el nervio safeno da la sensibilidad de la cara medial de la pierna",
    "discurre junto al psoas ilíaco bajo el ligamento inguinal"
   ],
   "rev": false
  },
  {
   "id": "C03",
   "tema": 22,
   "ra": "03",
   "cat": "biomec",
   "titulo": "La pelvis cae al caminar",
   "enun": "Un paciente tras una cirugía de cadera presenta, al apoyar el pie derecho y levantar el izquierdo, un descenso de la pelvis del lado izquierdo (el que no se apoya) y desvía el tronco hacia la derecha para compensar.",
   "preg": "¿Qué músculo está debilitado?",
   "opciones": [
    "Glúteo mediano derecho",
    "Glúteo mayor izquierdo",
    "Psoas ilíaco derecho",
    "Aductor mayor izquierdo",
    "Cuádriceps derecho"
   ],
   "pistas": [
    "Piensa qué músculo mantiene horizontal la pelvis cuando se apoya solo un pie: ¿el del lado de apoyo o el del lado levantado?",
    "Es un abductor de la cadera; su acción en apoyo monopodal es estabilizar, no mover la pierna.",
    "Su nervio nace del plexo sacro y sale por encima del piriforme."
   ],
   "expl": "El glúteo mediano del lado de apoyo (derecho) estabiliza la pelvis en apoyo monopodal; si falla, la pelvis cae hacia el lado opuesto (marcha de Trendelenburg). Lo inerva el nervio glúteo superior, que sale por encima del piriforme.",
   "rel": [
    "abduce y estabiliza la pelvis en apoyo monopodal",
    "la pelvis cae hacia el lado opuesto al apoyo",
    "lo inerva el nervio glúteo superior"
   ],
   "rev": false
  },
  {
   "id": "C04",
   "tema": 34,
   "ra": "03",
   "cat": "topo",
   "titulo": "Pie caído tras una fractura de peroné",
   "enun": "Un hombre sufre una fractura de la cabeza del peroné. Ahora no puede levantar la punta del pie, arrastra los dedos al andar y pierde sensibilidad en el dorso del pie.",
   "preg": "¿Qué nervio está lesionado?",
   "opciones": [
    "Nervio peroneo común (ciático poplíteo externo)",
    "Nervio tibial",
    "Nervio femoral",
    "Nervio obturador",
    "Nervio sural"
   ],
   "pistas": [
    "El déficit principal es la flexión dorsal del pie: piensa en qué compartimento de la pierna la produce.",
    "El nervio pasa en contacto con el hueso lesionado, rodeando el cuello del peroné.",
    "Es una de las dos ramas terminales del nervio ciático, que se separan en la fosa poplítea."
   ],
   "expl": "El nervio peroneo común (ciático poplíteo externo) rodea el cuello del peroné, muy superficial y vulnerable. Inerva los compartimentos anterior y lateral (flexión dorsal y eversión) y da sensibilidad al dorso del pie; su lesión produce pie caído.",
   "rel": [
    "rodea el cuello del peroné",
    "inerva el compartimento anterior responsable de la flexión dorsal",
    "da sensibilidad al dorso del pie"
   ],
   "rev": false
  },
  {
   "id": "C05",
   "tema": 16,
   "ra": "03",
   "cat": "topo",
   "titulo": "Hormigueo en el brazo al elevarlo",
   "enun": "Una mujer de 30 años refiere hormigueo en el miembro superior y disminución del pulso radial al elevar los brazos. Se sospecha compresión del plexo braquial y de la arteria subclavia en la base del cuello.",
   "preg": "¿Entre qué dos estructuras pasan normalmente la arteria subclavia y el plexo braquial?",
   "opciones": [
    "Escaleno anterior y escaleno medio",
    "Esternocleidomastoideo y trapecio",
    "Escaleno anterior y esternocleidomastoideo",
    "Largo del cuello y largo de la cabeza",
    "Omohioideo y esternotirohioideo"
   ],
   "pistas": [
    "Piensa en el grupo muscular lateral del cuello que se inserta en las dos primeras costillas.",
    "La arteria y las raíces del plexo pasan por un espacio triangular entre dos músculos de ese grupo.",
    "La vena subclavia no pasa por ese espacio: queda por delante de uno de ellos."
   ],
   "expl": "La arteria subclavia y los troncos del plexo braquial pasan por el espacio interescalénico, entre los escalenos anterior y medio, antes de cruzar la primera costilla; la vena subclavia queda por delante del escaleno anterior.",
   "rel": [
    "pasan por el espacio interescalénico",
    "la vena subclavia queda por delante del escaleno anterior",
    "cruzan sobre la primera costilla"
   ],
   "rev": false
  },
  {
   "id": "C06",
   "tema": 27,
   "ra": "03",
   "cat": "biomec",
   "titulo": "Esguince de tobillo",
   "enun": "Tras pisar mal e inclinar el pie hacia dentro con el pie en flexión plantar, una futbolista presenta dolor e inflamación por delante y debajo del maléolo lateral.",
   "preg": "¿Qué ligamento es el que se lesiona con más frecuencia en este mecanismo?",
   "opciones": [
    "Ligamento peroneoastragalino anterior",
    "Ligamento deltoideo",
    "Ligamento cruzado anterior",
    "Ligamento plantar largo",
    "Ligamento colateral tibial de la rodilla"
   ],
   "pistas": [
    "El mecanismo es una inversión forzada: la lesión ocurre en el lado que se estira, el lateral.",
    "El ligamento más implicado va del maléolo lateral a un hueso del tarso situado por delante.",
    "Se trata del fascículo más anterior del complejo ligamentoso lateral del tobillo."
   ],
   "expl": "En la inversión con flexión plantar se tensa el complejo ligamentoso lateral; el primer fascículo en lesionarse es el ligamento peroneoastragalino anterior, que une el maléolo lateral con el astrágalo y limita la inversión y el desplazamiento anterior del astrágalo.",
   "rel": [
    "la inversión tensa el complejo ligamentoso lateral",
    "une el maléolo lateral con el astrágalo",
    "limita la inversión y la flexión plantar forzadas"
   ],
   "rev": false
  },
  {
   "id": "C07",
   "tema": 18,
   "ra": "03",
   "cat": "topo",
   "titulo": "Punción lumbar",
   "enun": "Para tomar una muestra de líquido cefalorraquídeo en un adulto se punciona entre las apófisis espinosas de L3 y L4. Un estudiante pregunta por qué no se lesiona la médula.",
   "preg": "¿Qué ocupa el saco dural a ese nivel?",
   "opciones": [
    "Cola de caballo y filum terminal",
    "Cono medular",
    "Engrosamiento cervical",
    "Ganglio simpático",
    "Médula torácica"
   ],
   "pistas": [
    "Recuerda dónde termina la médula en el adulto respecto a las vértebras lumbares.",
    "Por debajo de ese nivel, el saco contiene líquido y raíces nerviosas que descienden hasta sus agujeros de salida.",
    "Las raíces forman un conjunto que recuerda a la cola de un animal."
   ],
   "expl": "En el adulto la médula termina hacia L1-L2 (cono medular). Por debajo, el saco dural contiene la cola de caballo y el filum terminal en el líquido cefalorraquídeo, así que a nivel L3-L4 el riesgo de lesionar la médula es mínimo.",
   "rel": [
    "la médula termina hacia L1-L2",
    "por debajo contiene las raíces de la cola de caballo",
    "el saco dural llega hasta el nivel sacro"
   ],
   "rev": false
  }
 ],
 "imagenes": [
  {
   "id": "S01",
   "region": "cuello",
   "titulo": "Corte transversal esquemático del cuello",
   "tema": 17,
   "ra": "01",
   "cat": "topo",
   "estructuras": [
    {
     "id": "cuerpo",
     "nombre": "Cuerpo vertebral",
     "forma": [
      "e",
      150,
      168,
      22,
      15,
      "#E5D8B8"
     ]
    },
    {
     "id": "conducto",
     "nombre": "Conducto vertebral con médula",
     "forma": [
      "e",
      150,
      138,
      13,
      10,
      "#F2C94C"
     ]
    },
    {
     "id": "nuca",
     "nombre": "Músculos autóctonos dorsales (nuca)",
     "forma": [
      "e",
      150,
      100,
      48,
      22,
      "#C0504D"
     ]
    },
    {
     "id": "prevertebral",
     "nombre": "Músculos prevertebrales (largo del cuello)",
     "forma": [
      "e",
      150,
      196,
      32,
      9,
      "#D98880"
     ]
    },
    {
     "id": "ecm_d",
     "nombre": "Esternocleidomastoideo derecho",
     "forma": [
      "e",
      64,
      168,
      20,
      28,
      "#B03A2E"
     ]
    },
    {
     "id": "ecm_i",
     "nombre": "Esternocleidomastoideo izquierdo",
     "forma": [
      "e",
      236,
      168,
      20,
      28,
      "#B03A2E"
     ]
    },
    {
     "id": "infra",
     "nombre": "Músculos infrahioideos",
     "forma": [
      "e",
      150,
      236,
      32,
      9,
      "#CD6155"
     ]
    },
    {
     "id": "traquea",
     "nombre": "Tráquea",
     "forma": [
      "e",
      150,
      222,
      13,
      11,
      "#85C1E9"
     ]
    }
   ],
   "rev": false
  },
  {
   "id": "S02",
   "region": "abdomen",
   "titulo": "Corte transversal esquemático del abdomen (nivel lumbar)",
   "tema": 15,
   "ra": "01",
   "cat": "topo",
   "estructuras": [
    {
     "id": "cuerpo",
     "nombre": "Cuerpo vertebral lumbar",
     "forma": [
      "e",
      150,
      150,
      26,
      18,
      "#E5D8B8"
     ]
    },
    {
     "id": "conducto",
     "nombre": "Conducto vertebral",
     "forma": [
      "e",
      150,
      120,
      12,
      9,
      "#F2C94C"
     ]
    },
    {
     "id": "erector",
     "nombre": "Músculos autóctonos dorsales (erector de la columna)",
     "forma": [
      "e",
      150,
      86,
      62,
      17,
      "#C0504D"
     ]
    },
    {
     "id": "psoas_d",
     "nombre": "Psoas mayor derecho",
     "forma": [
      "e",
      112,
      168,
      14,
      18,
      "#B03A2E"
     ]
    },
    {
     "id": "psoas_i",
     "nombre": "Psoas mayor izquierdo",
     "forma": [
      "e",
      188,
      168,
      14,
      18,
      "#B03A2E"
     ]
    },
    {
     "id": "recto",
     "nombre": "Músculo recto del abdomen",
     "forma": [
      "e",
      150,
      252,
      36,
      10,
      "#CD6155"
     ]
    },
    {
     "id": "oblicuo_ext",
     "nombre": "Oblicuo externo del abdomen (derecho)",
     "forma": [
      "e",
      42,
      196,
      6,
      30,
      "#E6B0AA"
     ]
    },
    {
     "id": "oblicuo_int",
     "nombre": "Oblicuo interno del abdomen (derecho)",
     "forma": [
      "e",
      64,
      196,
      6,
      30,
      "#D98880"
     ]
    },
    {
     "id": "transverso",
     "nombre": "Transverso del abdomen (derecho)",
     "forma": [
      "e",
      86,
      196,
      6,
      30,
      "#CD6155"
     ]
    }
   ],
   "rev": false
  }
 ],
 "ejemplo": {
  "items": [
   {
    "id": "E1",
    "tema": 1,
    "ra": "04",
    "bloom": "recordar",
    "cat": "orient",
    "q": {
     "es": "¿Qué plano divide el cuerpo en una mitad derecha y una mitad izquierda?",
     "en": "Which plane divides the body into a right and a left half?",
     "pt": "Que plano divide o corpo numa metade direita e numa metade esquerda?"
    },
    "op": {
     "es": [
      "Plano sagital",
      "Plano frontal",
      "Plano transversal",
      "Plano horizontal"
     ],
     "en": [
      "Sagittal plane",
      "Frontal plane",
      "Transverse plane",
      "Horizontal plane"
     ],
     "pt": [
      "Plano sagital",
      "Plano frontal",
      "Plano transversal",
      "Plano horizontal"
     ]
    },
    "why": {
     "es": "Los planos sagitales son verticales y anteroposteriores.",
     "en": "Sagittal planes are vertical and anteroposterior.",
     "pt": "Os planos sagitais são verticais e anteroposteriores."
    }
   },
   {
    "id": "E2",
    "tema": 6,
    "ra": "02",
    "bloom": "recordar",
    "cat": "embrio",
    "q": {
     "es": "¿Qué porción del somito origina las vértebras?",
     "en": "Which part of the somite gives rise to the vertebrae?",
     "pt": "Que porção do somito origina as vértebras?"
    },
    "op": {
     "es": [
      "Esclerotomo",
      "Dermatomo",
      "Miotomo",
      "Epímero"
     ],
     "en": [
      "Sclerotome",
      "Dermatome",
      "Myotome",
      "Epimere"
     ],
     "pt": [
      "Esclerótomo",
      "Dermátomo",
      "Miótomo",
      "Epímero"
     ]
    },
    "why": {
     "es": "Las células del esclerotomo rodean la notocorda y el tubo neural y forman la columna vertebral.",
     "en": "Sclerotome cells surround the notochord and the neural tube and form the vertebral column.",
     "pt": "As células do esclerótomo rodeiam a notocorda e o tubo neural e formam a coluna vertebral."
    }
   },
   {
    "id": "E3",
    "tema": 7,
    "ra": "04",
    "bloom": "comprender",
    "cat": "nomina",
    "q": {
     "es": "La articulación de la cadera se clasifica como:",
     "en": "The hip joint is classified as:",
     "pt": "A articulação da anca classifica-se como:"
    },
    "op": {
     "es": [
      "Enartrosis (esferoidea)",
      "Troclear (gínglimo)",
      "Trocoide",
      "Artrodia"
     ],
     "en": [
      "Ball-and-socket (spheroid)",
      "Hinge (ginglymus)",
      "Pivot (trochoid)",
      "Plane (arthrodia)"
     ],
     "pt": [
      "Enartrose (esferoide)",
      "Troclear (gínglimo)",
      "Trocoide",
      "Artrodia"
     ]
    },
    "why": {
     "es": "Una cabeza esférica se encaja en el acetábulo y permite movimiento en los tres ejes.",
     "en": "A spherical head fits into the acetabulum and allows movement about three axes.",
     "pt": "Uma cabeça esférica encaixa no acetábulo e permite movimento nos três eixos."
    }
   }
  ],
  "caso": {
   "id": "EC",
   "tema": 18,
   "ra": "03",
   "cat": "topo",
   "titulo": {
    "es": "Punción lumbar (ejemplo)",
    "en": "Lumbar puncture (example)",
    "pt": "Punção lombar (exemplo)"
   },
   "enun": {
    "es": "Para tomar una muestra de líquido cefalorraquídeo en un adulto se punciona entre L3 y L4. Un estudiante pregunta por qué no se lesiona la médula.",
    "en": "To take a sample of cerebrospinal fluid in an adult, the needle is inserted between L3 and L4. A student asks why the spinal cord is not injured.",
    "pt": "Para colher uma amostra de líquido cefalorraquidiano num adulto, punciona-se entre L3 e L4. Um estudante pergunta porque não se lesiona a medula."
   },
   "preg": {
    "es": "¿Qué ocupa el saco dural a ese nivel?",
    "en": "What occupies the dural sac at that level?",
    "pt": "O que ocupa o saco dural a esse nível?"
   },
   "opciones": {
    "es": [
     "Cola de caballo y filum terminal",
     "Cono medular",
     "Engrosamiento cervical",
     "Médula torácica"
    ],
    "en": [
     "Cauda equina and filum terminale",
     "Conus medullaris",
     "Cervical enlargement",
     "Thoracic spinal cord"
    ],
    "pt": [
     "Cauda equina e filum terminal",
     "Cone medular",
     "Intumescência cervical",
     "Medula torácica"
    ]
   },
   "pistas": {
    "es": [
     "Recuerda dónde termina la médula en el adulto.",
     "Por debajo de ese nivel el saco contiene líquido y raíces nerviosas.",
     "Las raíces recuerdan a la cola de un animal."
    ],
    "en": [
     "Remember where the spinal cord ends in the adult.",
     "Below that level the sac holds fluid and nerve roots.",
     "The roots look like the tail of an animal."
    ],
    "pt": [
     "Recorde onde termina a medula no adulto.",
     "Abaixo desse nível o saco contém líquido e raízes nervosas.",
     "As raízes fazem lembrar a cauda de um animal."
    ]
   },
   "expl": {
    "es": "La médula termina hacia L1-L2; por debajo, el saco contiene la cola de caballo y el filum terminal.",
    "en": "The spinal cord ends around L1-L2; below it, the sac contains the cauda equina and the filum terminale.",
    "pt": "A medula termina por volta de L1-L2; abaixo, o saco contém a cauda equina e o filum terminal."
   }
  },
  "explicacion": {
   "respuesta_correcta": "",
   "n_relaciones": 2,
   "explicacion": {
    "es": "La médula termina hacia L1-L2, así que a nivel L3-L4 el saco dural solo contiene raíces nerviosas y líquido cefalorraquídeo.",
    "en": "The spinal cord ends around L1-L2, so at L3-L4 the dural sac contains only nerve roots and cerebrospinal fluid.",
    "pt": "A medula termina por volta de L1-L2, pelo que ao nível L3-L4 o saco dural contém apenas raízes nervosas e líquido cefalorraquidiano."
   },
   "relaciones": [
    {
     "texto": {
      "es": "Los niveles medulares no coinciden con los vertebrales: la médula es más corta que el conducto.",
      "en": "Spinal cord levels do not match vertebral levels: the cord is shorter than the canal.",
      "pt": "Os níveis medulares não coincidem com os vertebrais: a medula é mais curta que o canal."
     },
     "cita": "Relación segmentaria entre niveles medulares y vertebrales"
    },
    {
     "texto": {
      "es": "Las hojas meníngeas delimitan espacios que contienen el líquido cefalorraquídeo.",
      "en": "The meningeal layers delimit spaces that contain the cerebrospinal fluid.",
      "pt": "As folhas meníngeas delimitam espaços que contêm o líquido cefalorraquidiano."
     },
     "cita": "Hojas meníngeas y espacios que delimitan"
    }
   ]
  }
 }
};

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

