# Informe · DiseccIA (1021 ANATOMÍA HUMANA I)

## Qué hace la app
Un `index.html` (256 kB) con tres modos de práctica formativa y sin nota, más el panel de revisión del responsable:

| Patrón | Contenido | Mínimo exigido | RA |
|---|---|---|---|
| Repaso espaciado (`repaso`) | 70 preguntas con solución explicada | 60 (≥ 8 por RA 01, 02, 04) | 01: 24 · 02: 24 · 04: 22 |
| Imágenes sin etiquetas (`imagen`) | 14 esquemas vectoriales de cortes | 12 (≥ 3 por RA 01 y 03) | 01: 7 · 03: 7 |
| Casos con pistas (`tutor`) | 13 casos con 3 pistas graduadas | 12 (≥ 3 en RA 03) | 03: 13 |

Total: **97 contenidos revisables**, cada uno con `id` estable (`item-04-01`, `img-03`, `caso-07`…), listados en `REVISABLES` (generado desde los datos) y en `revision.json` (todos «pendiente»). `python3 .fabrica/scripts/fabrica.py minimos --dir app --entrada entrada` → «mínimos de contenido cumplidos».

Otras funciones: ruta explicable del repaso (vencido → nuevo del RA con menos dominio → adelanto), dominio por RA con olvido, progreso, IA opcional (pista en los casos y consejo de estudio; clave del estudiante; sin IA local), registro personal descargable y anonimizado, panel del profesorado (revisión, envío, descarga JSON, exportación GIFT). Idiomas es/en/pt para la interfaz.

## Qué comprueba el código (no la IA)
- Corrección de todas las preguntas, calendario de repaso, dominio y progreso: determinista, sin red y sin clave.
- Solo cuenta para el progreso el contenido en estado «revisado»; «pendiente» se ve con etiqueta y nunca cuenta; «corregir» y «retirado» no se muestran.
- Pistas de IA: la IA no recibe opciones ni solución; se descartan las frases que nombran la solución (términos tabú, con límites de palabra para los cortos como «L5») o señalan una opción; si no queda nada, se da la pista local siguiente.
- Consejo de IA: cita comprobada literalmente contra la guía, recuento de respuestas/aciertos y RA prioritario contrastados con el cálculo del propio código; lo que no coincide se marca ⚠.
- El envío de la revisión valida nombre, correo `@umh.es` y que no haya «corregir» sin nota; traduce los errores `correo`, `responsable`, `sin_ficha`, `limite` y `datos`.

## Pruebas pasadas
- `python3 build.py` y `node --check all.js`: sin errores.
- `node tests/test_nucleo.js`: 231 comprobaciones (ids únicos y con formato, 4 opciones distintas y explicación en cada ítem, barajado estable y sin sesgo de posición, cajas de Leitner, ruta determinista, dominio, filtro de la IA, verificación del consejo, y que ninguna pista local contiene los términos tabú de su caso).
- `tests/test_app.py` (Chromium con Playwright, IA simulada de OpenAI, servidor HTTP local, sin red real): **101 comprobaciones, 0 fallos**:
  - línea exacta `const EN_REVISION = true;`, aviso visible en es/en/pt, CSP (`connect-src 'self'` permite `revision.json`, bloquea otros orígenes), sin claves en el HTML, sin errores de página;
  - `i18nFaltan()` = `[]` (sin traducciones pendientes);
  - IA simulada **con cita inventada, recuento erróneo (99/98) y RA distinto**: los tres se marcan ⚠; pista de IA con «la respuesta es la B» (se filtra la frase) y con el nombre del nervio (se descarta y se da la pista local); a la IA no salen opciones ni solución, ni la clave en el cuerpo; aviso previo con muestra;
  - `revision.json` simulado: «retirado» y «corregir» no se muestran ni se ofrecen en el repaso; «pendiente» lleva etiqueta y no cuenta; «revisado» sin etiqueta y cuenta; sin `revision.json` (petición abortada) todo es pendiente y el panel lo avisa;
  - panel de revisión: lista los 97, filtros por estado y tipo, «n de N revisados», «corregir» sin nota se rechaza, las decisiones persisten tras recargar (IndexedDB);
  - envío interceptado: un POST con `Content-Type: text/plain;charset=utf-8`, cuerpo `{"formato":"revision/1","codigo":"1021","responsable":{nombre,correo},"items":[{id,estado,nota}]}` para los 97 ids; correo no `@umh.es` rechazado sin enviar; los cinco errores del servidor se traducen (es y en); descarga JSON alternativa;
  - sin red (`set_offline`): repaso, casos y progreso siguen funcionando; móvil 390 px sin desborde horizontal (repaso, imágenes, panel); manejo con teclado (Enter sobre una opción);
  - accesibilidad con **axe-core** (WCAG 2.0/2.1/2.2 A y AA) en las 6 pantallas × 3 idiomas, estados respondidos y modal de IA: 0 infracciones (se corrigieron contraste y nombres accesibles del stepper en el CSS de la app);
  - gama baja: CPU ×4 (CDP), primera pantalla útil 0,65 s; HTML 256 kB (< 1,5 MB);
  - exportación GIFT con las 70 preguntas.

## Qué quedó sin probar o es limitado
- **No se probó con claves reales** de OpenAI/Gemini/Claude ni con el Apps Script real (todo interceptado). El envío usa el POST de la especificación; no se comprobó la respuesta real del servidor.
- El **contenido clínico no está revisado**: se escribió a partir del temario de la guía y debe validarlo el responsable (hay ítems de detalle discutible, p. ej. cronologías y niveles vertebrales, y los esquemas son simplificaciones).
- Los **esquemas no son imágenes reales**: son dibujos vectoriales sin etiquetas con una flecha; no hay fotos de piezas ni TC/RM (la ficha dice que el equipo docente «podría facilitarlas»; está pendiente).
- El **contenido clínico está solo en español** (la interfaz sí está en es/en/pt); la IA responde en el idioma elegido, pero las preguntas, casos y nombres de estructuras no se han traducido.
- AAA: no se afirma. Solo se verificó WCAG 2.2 AA con axe (que no cubre todo: no se probó con lector de pantalla real ni se midió el contraste 7:1).
- `Content-Type: text/plain` + Apps Script: el navegador sigue la redirección 302; no probado contra el despliegue real. No se probó Safari/Firefox.
- No hay registro de investigación (decisión: sin comité de ética) ni exportación para estudios; no hay evidencia de efecto sobre el aprendizaje.
- Pendiente de la ficha (no resuelto aquí): si habrá pruebas online puntuables y qué peso tendrían; la app es práctica formativa sin nota.
- No se ha publicado, ni creado repositorio, ni tocado git. `CITATION.cff` sin `doi`, `url` ni `repository-code` (los añade la publicación). Si se mantiene MIT para los contenidos pedagógicos es decisión del responsable (la licencia MIT es de software).

## Autopsia
`AUTOPSIA.md` (Fase 0): hallazgos con página de la guía, incluidos RA02 sin contenido molecular, descripción vs. temario (sin cabeza; unidad 2 no anunciada), práctica 4 inexistente, un único seminario, umbral «superiores a 5», penalización 0,20–0,25 imprecisa y solo 30 h autónomas de 150.
