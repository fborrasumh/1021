# DiseccIA

Práctica formativa de **1021 ANATOMÍA HUMANA I** (Grado en Medicina. Plan 2024, Universidad Miguel Hernández de Elche): repaso espaciado, reconocimiento de estructuras en esquemas sin etiquetas y casos anatomofuncionales con pistas graduadas. Aplicación web de un solo fichero (`index.html`), sin servidor.

> **Versión pendiente de revisión por el responsable de la asignatura.** Todo el contenido (preguntas, esquemas, casos, explicaciones) está marcado como pendiente hasta que el responsable lo revise y lo apruebe.

**Idiomas:** español (por defecto), inglés y portugués; selector en la barra superior o `?lang=en` / `?lang=pt`. La interfaz está traducida; el contenido clínico (preguntas, casos, nombres de estructuras) está en español y se traducirá cuando el responsable lo revise.

## Qué hace

- **Repaso espaciado (RA01, RA02, RA04):** 70 preguntas con solución explicada. Cajas de Leitner con intervalos de 1, 3, 7, 16 y 35 días; un fallo vuelve a la caja 0. La ruta elige (1) el ítem vencido más atrasado, (2) un ítem nuevo del RA con menos dominio y (3) el que vence antes, y **explica por qué** te toca cada uno.
- **Imágenes sin etiquetas (RA01, RA03):** 14 esquemas vectoriales de cortes por regiones (dorso, cuello, tórax, abdomen, muslo, pierna, rodilla, pie, diafragma, pelvis). Una flecha señala una estructura; tras responder aparece la lista de estructuras del esquema. Son dibujos simplificados hechos para esta app: no sustituyen a fotos de piezas ni a TC/RM reales, que el equipo docente podrá aportar.
- **Casos con pistas (RA03):** 13 casos anatomofuncionales con tres pistas graduadas que no dan la solución y explicación de las relaciones.
- **Progreso:** dominio por RA (media móvil con olvido, vida media 21 días). Solo cuenta el contenido ya revisado.
- **IA opcional y formativa** (OpenAI, Google Gemini o Anthropic Claude, con la clave de cada estudiante, que se guarda solo en su navegador; no hay IA local): una pista extra en los casos y un consejo de estudio. **Nunca corrige ni pone nota.**
- **Panel del profesorado → Revisión:** lista todos los contenidos con su solución, filtros por estado y tipo, progreso «n de N revisados» y los botones Revisado / Corregir (nota obligatoria) / Retirar / Pendiente. Las decisiones se guardan en IndexedDB y se pueden **enviar** (POST) o descargar como JSON. Exporta el banco a GIFT (Moodle).

## Qué comprueba el código (y qué no la IA)

- La corrección de todas las preguntas, el calendario de repaso, el dominio y el progreso son código determinista: funcionan **sin clave y sin red**.
- Pistas de la IA: la IA no recibe las opciones ni la solución; el código descarta las frases que nombran la solución o indican una opción y, si no queda nada, da la siguiente pista local.
- Consejo de la IA: el código comprueba que la cita aparece literalmente en la guía, que el recuento de respuestas y aciertos coincide con el suyo y que el RA prioritario coincide con el que él calcula; lo que no coincide se marca ⚠.

## Revisión de contenidos

Cada contenido tiene un `id` estable (`item-04-01`, `img-03`, `caso-07`…) que no cambia entre versiones. `REVISABLES` se genera a partir de los datos y `revision.json` (junto a `index.html`) lleva el estado de cada `id`: **revisado** (se muestra normal), **pendiente** (se muestra con la etiqueta «Pendiente de revisión por el responsable» y no cuenta para el progreso), **corregir** y **retirado** (no se muestran). Si `revision.json` no se puede leer (sin red o abierta como fichero), todo cuenta como pendiente. Para regenerar el fichero tras añadir contenido: `python3 tests/gen_revision.py`.

## Privacidad y límites

- El progreso, las decisiones de revisión y la clave de IA se guardan solo en el navegador. A la IA solo sale lo que la persona pide, sin su nombre y tras un aviso previo con muestra.
- Contenido generado con ayuda de IA y **sin revisar**: puede contener errores. Los esquemas son simplificados.
- No hay registro de investigación ni exportación para estudios (sin comité de ética). La exportación del registro personal es voluntaria y anonimizada.
- No hay LTI, SSO ni servidor. No se ha probado con claves de IA reales.
- No se evalúa a nadie: no se ha decidido si habrá pruebas online puntuables (pendiente en la ficha).

## Adopción por otra universidad

Cambia `src/curriculum.js` (RA y temas), los datos de `src/datos-*.js` y `app.json`; ejecuta `python3 build.py` y `python3 tests/gen_revision.py`.

## Pruebas

```bash
python3 build.py && node --check all.js
node tests/test_nucleo.js
NODE_MODULES=/tmp/nm/node_modules python3 tests/test_app.py   # Playwright, IA simulada, axe-core
```

## Autoría

SALVADOR MARTÍNEZ PEREZ (Universidad Miguel Hernández de Elche, ORCID [0000-0002-9320-4103](https://orcid.org/0000-0002-9320-4103)) y Fernando Borrás Rocher (Universidad Miguel Hernández de Elche, ORCID [0000-0002-5519-4573](https://orcid.org/0000-0002-5519-4573)).

A partir de la ficha de rediseño de SALVADOR MARTÍNEZ PEREZ (programa MedicinIA).

## Cómo citar

MARTÍNEZ PEREZ, S. y Borrás Rocher, F. (2026). *DiseccIA* (v1.0.0) [Software]. Ver `CITATION.cff`. (DOI pendiente.)

## Licencia

MIT. Véase [LICENSE](LICENSE). El contenido pedagógico es software de ejemplo pendiente de revisión; el responsable decidirá si lo publica con otra licencia (p. ej. CC BY 4.0).
