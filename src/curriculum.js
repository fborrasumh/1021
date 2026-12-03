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
