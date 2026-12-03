# RutaAnatomIA

Práctica formativa y **sin nota** para la asignatura **1021 ANATOMÍA HUMANA I** (Grado en Medicina. Plan 2024, Universidad Miguel Hernández de Elche): repaso espaciado con ruta explicable, reconocimiento de estructuras en esquemas seccionales sin etiquetas y casos con pistas que no dan la solución. Aplicación web de **un solo fichero** (`index.html`), sin servidor.

> **Versión pendiente de revisión por el responsable de la asignatura.** Todas las preguntas, esquemas y casos son contenido generado y están marcados «pendiente de revisión». El aviso se controla con la constante `EN_REVISION` de `index.html`; mientras valga `true` se muestra en la portada en los tres idiomas.

**Idiomas de la interfaz:** español (por defecto), inglés y portugués; selector en la barra superior o `?lang=en` / `?lang=pt` en la URL. Los enunciados y la terminología anatómica están en castellano (idioma de la asignatura); el ejemplo de demostración sí existe en los tres idiomas.

## Qué hace

- **Repaso espaciado (67 preguntas de opción múltiple):** cada pregunta tiene tema de la guía, resultado de aprendizaje (RA), nivel de Bloom y uno de los cinco bloques priorizados en la ficha de rediseño (embriología y cronología, orientación y planos, relaciones topográficas, nómina anatómica y biomecánica). La ruta es determinista y **explica por qué te toca cada pregunta**: diagnóstico inicial (una por bloque), repaso vencido, bloque con menor dominio estimado, o adelantar el repaso más próximo. Los aciertos pasan por cajas (1, 3, 7, 16 y 35 días); un fallo vuelve en unos 10 minutos.
- **Dominio estimado** por RA y por bloque (modelo tipo Elo con olvido de 30 días de semivida). Es una orientación para estudiar, **no una nota**.
- **Reconocer sin etiquetas:** 2 esquemas seccionales esquemáticos (cuello y abdomen) con puntos numerados; se nombra la estructura señalada. Cada punto entra en el mismo sistema de repaso espaciado. Los esquemas son **ilustrativos, no a escala** y no sustituyen a un atlas.
- **Casos con pistas (7):** razonamiento anatomofuncional con tres niveles de pistas locales que no nombran la solución; las opciones erróneas se tachan sin revelar la solución.
- **IA opcional (con tu propia clave):** reformula la última pista y explica las relaciones tras resolver. **Nunca califica.**
- **Progreso local:** Word, CSV y copia JSON recuperable.
- **Panel del profesorado:** cobertura del banco (RA × nivel de Bloom, temas sin ítems), revisión local del contenido, exportación a **Moodle XML, GIFT y CSV**, y carga de material propio (fotos/esquemas con puntos marcados) como paquete JSON validado.
- **Sin clave y sin red:** repaso, reconocimiento, casos con pistas locales, progreso y descargas funcionan sin clave de IA y sin conexión. Solo la IA necesita red.

## Qué comprueba el código (y qué hace la IA)

La IA **propone**, el código **comprueba**:

- **Corrección:** toda pregunta, punto y caso se corrige por código, nunca por IA.
- **Pistas de la IA:** no recibe las opciones ni la solución; el código elimina de su respuesta las frases que nombran la solución (nombre completo o una palabra exclusiva de ella) o indican «la opción X», y las que contienen calificaciones.
- **Explicación de relaciones:** cada relación lleva una cita literal de los objetivos del tema de la guía; el código **verifica la cita** contra el texto, **recuenta** las relaciones verificadas (gana el código sobre lo que declare la IA), descarta la explicación si cita una respuesta distinta de la correcta, elimina notas/porcentajes y señala cifras que no estén en el caso ni en la guía. La cita comprueba que el aspecto procede de la guía, no que la afirmación clínica sea correcta.
- **Paquetes del profesorado:** se validan (formato, ids, tema 1-40, RA, opciones distintas, imágenes solo `data:image` PNG/JPEG/WebP ≤ 1,5 MB) antes de aceptarse.

## Privacidad

- Todo se guarda en el navegador (IndexedDB) y **no se envía a nadie**. No hay registro de investigación, ni cuentas, ni analítica remota.
- La clave de IA se guarda solo en este navegador (localStorage) y se envía únicamente al proveedor elegido (OpenAI, Google Gemini o Anthropic Claude). **No hay IA local.** Cada estudiante usa y paga la suya.
- Solo si pides una pista o explicación con IA sale hacia el proveedor el enunciado del caso (y, para la explicación, el fragmento de la guía y la respuesta correcta), con datos personales enmascarados, tras un aviso previo con muestra y casilla de confirmación.
- No escribas datos identificables ni de pacientes reales en ningún campo.

## Límites (léelos)

- **Contenido pendiente de revisión.** Los ítems, casos y esquemas los ha generado el sistema a partir de los objetivos de la guía y de conocimiento anatómico general; **ningún contenido ha sido revisado por el responsable**. Pueden contener errores.
- El **RA 02** incluye las «bases moleculares de la morfogénesis», que no tienen ningún tema en la guía: el banco no las cubre. Los temas sin ítems se listan en el panel (9 de 40 temas en esta versión).
- No hay imágenes reales (fotos de piezas, imágenes seccionales de TC/RM, modelos 3D): la ficha indica que el equipo docente «podría facilitar» este material, aún por concretar. Mientras tanto hay dos esquemas ilustrativos y la opción de cargar material propio.
- **No puntúa:** la ficha deja sin decidir si habrá pruebas online puntuables y con qué porcentaje. La app no emite notas y la IA tampoco.
- La revisión que se marca en el panel afecta **solo a ese navegador**; para llegar al alumnado debe incorporarse al banco (`tools/banco.py`) y publicarse una versión nueva. El panel no tiene contraseña.
- La app no produce «evidencia de aprendizaje» por sí sola. Medir su efecto exige diseño, comité de ética (OEP en la UMH), consentimiento y RGPD; aquí no se incluye registro de eventos ni exportación de datos de investigación.
- No hay LTI, SSO ni analítica centralizada: necesitarían servidor.
- Accesibilidad: se verificó con axe-core (reglas WCAG 2.0/2.1/2.2 A y AA) y con prueba de teclado; se aplican de forma práctica algunos criterios AAA (sin límites de tiempo, objetivos táctiles ≥ 44 px, foco visible) pero **no se declara conformidad AAA**. No se probó con lector de pantalla real.

## Fundamento de las técnicas (referencias con DOI comprobado en Crossref)

- Roediger, H. L. y Karpicke, J. D. (2006). Test-enhanced learning. *Psychological Science, 17*(3), 249-255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
- Cepeda, N. J. et al. (2006). Distributed practice in verbal recall tasks. *Psychological Bulletin, 132*(3), 354-380. https://doi.org/10.1037/0033-2909.132.3.354
- Dunlosky, J. et al. (2013). Improving students' learning with effective learning techniques. *Psychological Science in the Public Interest, 14*(1), 4-58. https://doi.org/10.1177/1529100612453266

## Estructura y adopción por otra asignatura

```
src/curriculum.js   currículo como DATOS (RA, temas con su texto literal, pesos, ítems, casos, esquemas); generado
src/nucleo.js       lógica pura: espaciado, dominio, ruta, filtros de la IA, paquetes, exportación
src/ui.js           interfaz        src/i18n.js  diccionarios en/pt (generado)
tools/              banco.py (ítems/casos/esquemas), gen_curriculum.py, traducciones.py, gen_i18n.py
tests/              logic_test.js (Node) · app_test.py y a11y_test.py (Playwright, IA simulada)
AUTOPSIA.md         análisis crítico de la Guía Docente (con página de cada hallazgo)
```

Para adaptar la app a otra asignatura: sustituir la guía y la ficha de entrada, reescribir `tools/banco.py`, ejecutar `python3 tools/gen_curriculum.py <guia.txt> <ficha.json> src/curriculum.js`, traducir con `tools/traducciones.py` + `python3 tools/gen_i18n.py` y montar con `python3 build.py` (genera `index.html` y `all.js`; comprobar con `node --check all.js`). El esqueleto viene de `forja-app-builder`.

## Autoría

SALVADOR MARTÍNEZ PEREZ (Universidad Miguel Hernández de Elche) y Fernando Borrás Rocher (Universidad Miguel Hernández de Elche).
A partir de la ficha de rediseño de SALVADOR MARTÍNEZ PEREZ (programa MedicinIA).

ORCID: SALVADOR MARTÍNEZ PEREZ [0000-0002-9320-4103](https://orcid.org/0000-0002-9320-4103) · Fernando Borrás Rocher [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)

La conformidad con la licencia MIT y con la coautoría consta como confirmada por el responsable en la ficha de rediseño. Los roles CRediT de cada autor los fijan los autores al publicar.

**Licencia de los contenidos:** MIT es una licencia de software. Para los contenidos pedagógicos (preguntas, casos, esquemas) se suele preferir CC BY 4.0; lo decide el responsable. Si no decide otra cosa, rige MIT para todo.

## Cómo citar

Martínez Perez, S. y Borrás Rocher, F. (2026). *RutaAnatomIA* (v1.0.0) [Software]. (DOI en trámite al publicar). Véase [CITATION.cff](CITATION.cff).

## Licencia

MIT. Véase [LICENSE](LICENSE).
