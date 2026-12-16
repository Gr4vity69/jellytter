import type { Estado } from "../state/store";

export interface CriterioDef {
  id: string;
  texto: string;
  /** Si está definido, la app calcula el respaldo con datos reales de los módulos. */
  auto?: (estado: Estado) => { progreso: string; cumplido: boolean };
}

export interface NivelDef {
  numero: number;
  titulo: string;
  resumen: string;
  rango: string;
  leccion: string[];
  practica: string[];
  criterios: CriterioDef[];
  practicar?: { destino: string; label: string };
  escrito: boolean;
}

export const RANGOS: { nombre: string; desde: number; hasta: number }[] = [
  { nombre: "Iniciado", desde: 1, hasta: 5 },
  { nombre: "Hacker", desde: 6, hasta: 9 },
  { nombre: "Eudaemon", desde: 10, hasta: 14 },
  { nombre: "Astralmanta", desde: 15, hasta: 19 },
  { nombre: "Hierofante", desde: 20, hasta: 23 },
];

function diasSeguidosSuenos(estado: Estado): number {
  const fechas = new Set(
    estado.bitacora.filter((e) => e.tipo === "sueno" && e.fraseFijaDicha).map((e) => e.fecha)
  );
  if (fechas.size === 0) return 0;
  const ordenadas = [...fechas].sort();
  let racha = 1;
  let mejor = 1;
  for (let i = 1; i < ordenadas.length; i++) {
    const prev = new Date(ordenadas[i - 1] + "T12:00:00").getTime();
    const act = new Date(ordenadas[i] + "T12:00:00").getTime();
    if (act - prev === 86400000) {
      racha++;
      mejor = Math.max(mejor, racha);
    } else racha = 1;
  }
  return mejor;
}

function sesionesPeldano(estado: Estado, peldano: number, minMin: number) {
  return estado.meditacion.sesiones.filter(
    (s) => s.peldano === peldano && s.duracionMin >= minMin && s.quietud !== "no"
  ).length;
}

const autoSuenos7 = (estado: Estado) => {
  const conFrase = estado.bitacora.filter((e) => e.tipo === "sueno" && e.fraseFijaDicha).length;
  return { progreso: `${conFrase} registro${conFrase === 1 ? "" : "s"} con frase fija`, cumplido: conFrase >= 7 };
};

const autoInterpretacion = (estado: Estado) => {
  const n = estado.bitacora.filter((e) => e.tipo === "sueno" && (e.tags.length > 0 || (e.meta?.interpretacion ?? "").length > 20)).length;
  return { progreso: `${n} interpretación${n === 1 ? "" : "es"} registrada${n === 1 ? "" : "s"}`, cumplido: n >= 1 };
};

const autoPeldano = (peldano: number, minMin: number, necesarias: number) => (estado: Estado) => {
  const n = sesionesPeldano(estado, peldano, minMin);
  return {
    progreso: `${n}/${necesarias} sesiones de ${minMin}+ min en el peldaño ${peldano}`,
    cumplido: n >= necesarias,
  };
};

export const NIVELES: NivelDef[] = [
  {
    numero: 1,
    titulo: "Creer es una herramienta",
    rango: "Iniciado",
    resumen: "El diario de sueños y la frase fija: entrenar la puerta entre consciente e inconsciente.",
    escrito: true,
    leccion: [
      "Nada de esto requiere que creas en nada. La magia del caos trata las creencias como herramientas: se toman, se usan y se guardan en la caja, igual que un destornillador.",
      "Tu inconsciente te habla todo el tiempo. Lo hace en su idioma: imágenes, sueños, coincidencias que llamás atención. El problema es que casi nunca anotás lo que dice, así que la conversación es monologada.",
      "El diario de sueños no es misticismo: es instrumentación. Un sensor colocado en la única frontera que podés observar desde adentro. Anotar todos los días, aunque sea una línea, entrena tres cosas: memoria onírica, atención al material interno y, sobre todo, el hábito de tratar a tu mente como algo que se escucha en serio.",
      "La frase fija es la primera pieza de programación. Una sola oración, dicha en cada registro, hasta que deje de sonar falsa. No porque el universo la escuche: porque tu cerebro sí.",
    ],
    practica: [
      "Dejá el cuaderno (o esta app) al lado de la cama.",
      "Al despertar, antes de tocar el teléfono, anotá lo que recuerdes. Un fragmento vale. Un olor vale. \"No recuerdo nada\" también es un registro válido los primeros días.",
      "Etiquetá cómo despertaste con una palabra.",
      "Si apareció un símbolo llamativo, anotá qué te sugiere. No busques el diccionario de sueños de tu tía: la asociación es tuya.",
      "Decí tu frase fija, en voz alta o por dentro, mirando el registro. Todos los días.",
    ],
    criterios: [
      { id: "suenos7", texto: "7 registros de sueños con la frase fija dicha", auto: autoSuenos7 },
      { id: "interpretacion", texto: "1 interpretación simbólica anotada (tags o texto de qué te sugirió)", auto: autoInterpretacion },
      { id: "confirmo", texto: "Confirmo que la frase la dije en cada registro, sin copiarme" },
    ],
  },
  {
    numero: 2,
    titulo: "Gnosis",
    rango: "Iniciado",
    resumen: "La escalera de 4 peldaños: calmate, focaliza, mata el ruido, respiración. 10 → 20 → 30 minutos.",
    escrito: true,
    leccion: [
      "Gnosis es el estado alterado de turno de esta tradición: la mente quieta, el ruido interno apagado. Es la puerta de entrada de casi todo lo que viene después — cargar un sigilo es meterlo por esa puerta.",
      "La escalera tiene 4 peldaños y una sola regla de progreso: minutos estables. Empezás con 10. Cuando 10 sean aburridos —aburridos de verdad, no \"más o menos\"— pasás a 20. Después a 30. El aburrimiento es el sensor, no la sensación de progreso.",
      "Peldaño 1 — Calmate: sentate cómodo, sin NEED de postura de yoga. Dejá que el cuerpo se asiente. Eso es todo; el trabajo es resistir el impulso de hacer.",
      "Peldaño 2 — Focaliza: elegí un solo punto de atención (la respiración, una vela, un sonido) y volvé a él cada vez que te vayas. Vas a irte mil veces. Volver mil veces ES la práctica.",
      "Peldaño 3 — Mata el ruido: soltá hasta el foco. Que la mente quede en blanco por lapsos. Al principio son segundos. Contalos.",
      "Peldaño 4 — Respiración: la respiración como vehículo, no como objeto. Respiración lenta y completa hasta que el patrón se sostenga solo.",
      "Regla de integridad: si te interrumpen, la sesión empieza de nuevo. No es castigo: es control de calidad. Una sesión rota no es una sesión.",
    ],
    practica: [
      "Elegí el peldaño actual y 10 minutos (o tu duración consolidada).",
      "Modo ritual: pantalla apagada o al mínimo, teléfono en no molestar.",
      "Al terminar, registrá la sesión acá: quietud, dificultades, trampas de la mente detectadas.",
      "La app cuenta tus sesiones por peldaño; el peldaño 4 dominado abre el nivel 3.",
    ],
    criterios: [
      { id: "p1", texto: "Peldaño 1: 3 sesiones de 10+ min estables sin moverte", auto: autoPeldano(1, 10, 3) },
      { id: "p2", texto: "Peldaño 2: 3 sesiones de 20+ min con foco sostenido", auto: autoPeldano(2, 20, 3) },
      { id: "p3", texto: "Peldaño 3: 3 sesiones de 30+ min con lapsos de silencio crecientes", auto: autoPeldano(3, 30, 3) },
      { id: "p4", texto: "Peldaño 4: 3 sesiones de 30+ min con respiración consolidada", auto: autoPeldano(4, 30, 3) },
      { id: "confirmo", texto: "Confirmo honestamente: cumplo los 4 peldaños y la regla de interrupción" },
    ],
    practicar: { destino: "/gnosis", label: "Abrir el temporizador" },
  },
  {
    numero: 3,
    titulo: "El tercer ojo",
    rango: "Iniciado",
    resumen: "Abrir, visualizar y proyectar: entrenar la imagen voluntaria hasta que responda órdenes.",
    escrito: true,
    leccion: [
      "Visualizar no es \"ver\" con los ojos cerrados como en el cine. Es una habilidad muscular: al principio es el recuerdo vago de una forma; con entrenamiento, la forma se sostiene sola y obedece.",
      "El entrenamiento base es la imagen residual: mirar una forma simple de alto contraste, cerrar los ojos y cazar el negativo que queda grabado en la retina. Con practice, ese fantasma se vuelve controlable.",
      "El tercer ojo, en lenguaje de este manual, es el órgano de esa imagen: se abre practicando, no creyendo.",
    ],
    practica: [
      "Usá el trainer de visualización: forma a alto contraste 20-30 segundos, pantalla a negro, y reportá cuánto duró la imagen y qué tan nítida era.",
      "3 sesiones por semana mínimo. La nitidez sube lento y de golpe, por escalones.",
      "Cuando la imagen residual dure varios segundos y se sostenga, pasá a proyectarla: moverla, agrandarla, cambiarle color.",
    ],
    criterios: [
      { id: "residual5", texto: "5 sesiones de imagen residual registradas" },
      { id: "nitidez7", texto: "Una sesión con nitidez ≥ 7/10 sostenida varios segundos" },
      { id: "confirmo", texto: "Confirmo que puedo sostener y manipular una imagen simple" },
    ],
  },
  {
    numero: 4,
    titulo: "La mano derecha de Eris",
    rango: "Iniciado",
    resumen: "Sigilos: diseñar, programar, cargar en gnosis, borrar y olvidar.",
    escrito: true,
    leccion: [
      "Un sigilo es una intención comprimida hasta que el consciente no puede leerla. El consciente es el censor: si entiende el deseo, lo rumia, lo duda y lo mata. El sigilo esquiva al censor.",
      "El ciclo completo tiene 5 fases y la última es la que todos saltean: BORRAR. Después de cargar, se olvida a propósito. La intención guardada en la cabeza es un pensamiento auxiliar que sabotagea el trabajo.",
      "Diseñar: declará la intención en presente, afirmativo, sin negaciones. Comprimila con el método que prefieras. Programala: nombre, categoría, fecha de carga.",
      "Cargar: gnosis primero, sigilo después, en el hueco de silencio. Rírete después. En serio: reír, hacer algo absurdo, cambiar de actividad. La risa es el borrador.",
      "Olvidar: el sigilo pasa a estado \"viviendo\" y la app lo tapa, incluso de vos. Vuelve a tu vista solo cuando lo marcás cumplido o archivado, y recién ahí anotás el resultado.",
    ],
    practica: [
      "Abrí el creador de sigilos y seguí el flujo guiado paso a paso.",
      "Tu primer sigilo: algo pequeño, verificable y con fecha corta. No \"ser millonario\": \"esta semana tengo una conversación inesperada y buena\".",
      "Cargalo con el ritual integrado (mínimo 10 minutos de gnosis).",
      "Borrá. No lo mires. Dejalo vivir.",
    ],
    criterios: [
      { id: "primerSigilo", texto: "1 sigilo diseñado y programado", auto: (est) => ({ progreso: `${est.sigilos.length} sigilo(s) en la bóveda`, cumplido: est.sigilos.length >= 1 }) },
      { id: "cargado", texto: "1 ritual de carga completo ejecutado", auto: (est) => {
          const n = est.sigilos.reduce((acc, s) => acc + s.cargas.length, 0);
          return { progreso: `${n} carga(s) registrada(s)`, cumplido: n >= 1 };
        } },
      { id: "confirmo", texto: "Confirmo que borré de verdad: no lo miro todos los días" },
    ],
    practicar: { destino: "/sigilos", label: "Abrir el creador de sigilos" },
  },
  {
    numero: 5,
    titulo: "Primer gran secreto",
    rango: "Iniciado",
    resumen: "Los 8 circuitos de la conciencia: un mapa para saber en qué piso estás parado.",
    escrito: true,
    leccion: [
      "El modelo de los 8 circuitos es un mapa, no un territorio: sirve para ubicar experiencias, no para coleccionarlas.",
      "Los 4 circuitos básicos ejecutan la vida diaria: supervivencia (bio), emoción (emo), racionalidad (sem), sociedad (socio). Casi toda tu vida pasa ahí, en piloto automático.",
      "Los 4 circuitos posteriores se acceden en estados alterados: somático, éxtasis neuroeléctrico, psicogenético, iluminación neuroatómica. La gnosis es la puerta genérica a ese piso de arriba.",
      "Para qué sirve esto en la práctica: cuando una sesión te lleve a un estado raro, tener el mapa evita el pánico y la autosugestión. \"Esto es el circuito X, ya estuvo acá gente antes, está mapeado\" es un salvavidas.",
    ],
    practica: [
      "Leé el mapa con calma y anotá en la bitácora (entrada libre) qué circuitos dominan tu semana típica.",
      "En tus próximas sesiones de gnosis, después de registrar, anotá si tocó algo del piso de arriba.",
      "No fuerces estados: solo observá y etiquetá.",
    ],
    criterios: [
      { id: "entrada", texto: "1 entrada libre mapeando tus circuitos dominantes" },
      { id: "confirmo", texto: "Confirmo que puedo ubicar una experiencia propia en el mapa" },
    ],
  },
];

const PLACEHOLDER: NivelDef = {
  numero: 0,
  titulo: "",
  rango: "",
  resumen: "",
  escrito: false,
  leccion: [],
  practica: [],
  criterios: [],
};

export function nivelDef(n: number): NivelDef {
  if (n <= 5) return NIVELES[n - 1];
  return { ...PLACEHOLDER, numero: n, titulo: `Nivel ${n}`, rango: rangoDe(n) };
}

export function rangoDe(n: number): string {
  return RANGOS.find((r) => n >= r.desde && n <= r.hasta)?.nombre ?? "";
}

export function criteriosCumplidos(def: NivelDef, estado: Estado): boolean {
  if (!def.escrito || def.criterios.length === 0) return false;
  const marca = estado.camino.niveles[def.numero]?.criterios ?? {};
  return def.criterios.every((c) => marca[c.id] === true);
}

export function nivelDesbloqueado(n: number, estado: Estado): boolean {
  if (n === 1) return true;
  if (n === 3) {
    // Se desbloquea al dominar el peldaño 4 del nivel 2
    return criteriosCumplidos(NIVELES[1], estado);
  }
  return criteriosCumplidos(nivelDef(n - 1), estado);
}
