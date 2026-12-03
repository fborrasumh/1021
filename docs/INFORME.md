# Informe de construcción · RutaAnatomIA (1021 ANATOMÍA HUMANA I)

Estado: **versión pendiente de revisión por el responsable de la asignatura** (`const EN_REVISION = true;` en `index.html`, con aviso visible en la portada en es/en/pt). No se ha publicado nada ni se ha tocado git.

## Qué hace la app
Un solo `index.html` (≈ 0,30 MB), interfaz en español (por defecto), inglés y portugués, sin IA local; solo proveedores en la nube con la clave de cada estudiante. Práctica **formativa y sin nota**:

- **Repaso espaciado** (patrón «repetición espaciada y banco adaptativo» de la ficha): 67 preguntas con tema, RA, nivel de Bloom y uno de los cinco bloques priorizados (embriología y cronología, orientación y planos, relaciones topográficas, nómina anatómica, biomecánica). Ruta determinista y explicable (diagnóstico inicial → repasos vencidos → bloque con menor dominio → adelantar). Cajas de 1/3/7/16/35 días; un fallo repite en ~10 min. Dominio por RA y por bloque con olvido (semivida 30 días).
- **Reconocer sin etiquetas** (patrón «diagnóstico por imagen»): 2 esquemas seccionales ilustrativos (cuello, abdomen; 8 y 9 puntos) integrados en el mismo sistema de repaso. Carga de **material propio** (fotos/esquemas con puntos) como paquete JSON validado, porque la ficha deja pendiente qué imágenes aportará el equipo docente.
- **Casos con pistas** (patrón «tutor de pistas que no da la solución»): 7 casos, 3 niveles de pistas locales, opciones erróneas tachadas, solución tras 2 fallos. IA opcional para reformular una pista y explicar relaciones.
- **Progreso** (Word, CSV, copia JSON recuperable) y **panel del profesorado** (cobertura RA × Bloom, temas sin ítems, revisión local, exportación Moodle XML/GIFT/CSV, analítica local de ítems, carga de paquetes).
- Decisiones: sin registro de investigación (no hay comité de ética), sin envío de datos del alumnado; usuarios = alumnado + panel del profesorado; solo se construyeron puntos de la ficha con decisión «acepto» (los cinco puntos críticos, la práctica sin etiquetas/recorridos/imágenes seccionales, los tres patrones, la evaluación formativa sin nota y el material propio).
- Ficheros: `index.html`, `README.md`, `LICENSE` (MIT), `CITATION.cff`, `AUTOPSIA.md` (Fase 0, 8 hallazgos con página; citas literales comprobadas por código), `INFORME.md`, `src/` (curriculum.js generado desde la guía, nucleo.js, ui.js, i18n.js), `tools/` (banco y generadores) y `tests/`.

## Qué comprueba el código (y qué hace la IA)
- Toda corrección (preguntas, puntos de esquema, casos) es por código y funciona **sin clave y sin red**. La IA nunca califica.
- Pistas de IA: no recibe opciones, solución ni texto de la guía (que nombra la solución); el código elimina frases que nombran la solución (nombre completo o palabra exclusiva), «la opción X» y calificaciones; si no queda nada, avisa y se usa la pista local.
- Explicación de IA (tras resolver): citas literales de los objetivos del tema comprobadas con `esFiel`; **recuento de relaciones verificadas por el código** (gana sobre lo declarado por la IA); descarta la explicación si cita una respuesta distinta de la correcta; elimina notas/porcentajes; señala cifras ajenas. Todo marcado «pendiente de revisión por el responsable». Límite: la cita prueba procedencia de la guía, no verdad clínica.
- Paquetes del profesorado validados (formato, ids, tema 1-40, RA, opciones distintas, solo `data:image` PNG/JPEG/WebP ≤ 1,5 MB). Copia de progreso JSON validada al importar.
- CSP sin orígenes de CDN (no se leen ficheros); solo OpenAI, Gemini y Anthropic para la IA; aviso previo con muestra antes del primer envío.

## Pruebas pasadas
- `python3 build.py` y `node --check all.js`: sin errores.
- `node tests/logic_test.js`: **TODO OK** (currículo coherente con la guía; determinismo de la ruta; cajas e intervalos; dominio y olvido; cobertura; filtro de chivatazos; **cita inventada** y **recuento erróneo** detectados; notas eliminadas; paquetes válidos/maliciosos; Moodle XML y GIFT).
- `tests/app_test.py` (Playwright, IA simulada de OpenAI): **TODO OK**. Incluye: línea `EN_REVISION` exacta, aviso en los 3 idiomas, autores/ORCID en orden, CSP, `faltan_traducciones() == []`, idioma persistente, ejemplo sin clave en es/en/pt (sesión + caso + explicación simulada verificada) sin tocar el progreso real, ruta con motivo, persistencia tras recargar, viaje en el tiempo (repasos vencidos), esquema sin etiquetas, pistas de IA con chivatazo filtrado, **cita inventada y recuento erróneo en la explicación de la IA**, explicación con nota eliminada, error de saldo traducido, Word (abierto con python-docx, también con CDN bloqueado), CSV, copia JSON, panel, paquetes, sin errores de página, sin desborde horizontal en móvil (3 idiomas × 6 pantallas).
- `tests/a11y_test.py`: **TODO OK**. axe-core (WCAG 2.0/2.1/2.2 A y AA): 0 infracciones en 3 idiomas × 10 escenas × 3 ventanas; repaso completo solo con teclado y foco al botón «Siguiente»; objetivos táctiles ≥ 44 px; sin temporizadores; **sin red** (`set_offline`): repaso, reconocimiento, casos con pistas locales, progreso y descargas; **gama baja** (CPU ×4 + móvil): primera pantalla útil ≈ 0,25 s y primera pregunta ≈ 1,5 s (presupuesto: 3 s).
- Correcciones que surgieron de las pruebas: contraste (texto de ayuda, pie, botón primario), nombres accesibles del stepper y del logo, orden de foco tras comprobar, guardado inmediato tras responder.

## Qué quedó sin probar o sin resolver
- **Contenido anatómico sin revisar** (67 ítems, 7 casos, 2 esquemas): lo generó el sistema; los esquemas son aproximados y no a escala. Es el riesgo principal.
- Nunca se probó con **claves ni modelos reales** (solo IA simulada); no se verificó el comportamiento real de los tres proveedores con estos prompts. El desplegable de modelos viene de Forja y no se re-probó aquí.
- **Sin lector de pantalla real**; axe no detecta todo. No se afirma AAA; solo se aplican criterios AAA prácticos (sin límites de tiempo, objetivos táctiles grandes, foco visible).
- Solo Chromium; no Safari/Firefox ni dispositivos reales. La gama baja es una emulación de CPU.
- Contenido en castellano también en las interfaces en/pt (solo el ejemplo está traducido); las traducciones en/pt de la interfaz no las ha revisado una persona nativa.
- Sin imágenes reales (fotos, TC/RM, 3D): pendiente de que el equipo docente las concrete. Sin pruebas puntuables: la ficha deja sin decidir si habrá y con qué porcentaje.
- 9 de 40 temas sin ítems; el **RA 02 («bases moleculares de la morfogénesis») no está cubierto**, porque la guía no tiene ningún tema que lo trate.
- No se midió el efecto sobre el aprendizaje ni se recogen datos; medirlo exigiría comité de ética, consentimiento y diseño con comparación.
- Conformidad MIT: consta confirmada por el responsable en la ficha; no hay constancia específica de Fernando Borrás Rocher. `CITATION.cff` usa la URL/repositorio estándar de la fábrica y sin DOI; la fábrica debe regenerarlo al publicar. No se hizo ninguna publicación.
