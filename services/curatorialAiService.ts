import { ArtWork, Itinerary, UserRole } from '../types';
import { ARTWORKS_DATA } from '../data/artworks';
import { ARTWORK_LOCATIONS, LEVEL_INFO } from '../data/museumMap';

export interface CuratorialCard {
  icon: 'palette' | 'history' | 'eye' | 'brain' | 'technique' | 'compass';
  title: string;
  content: string;
}

export interface CuratorialAiResponse {
  headline: string;
  summary: string;
  matchedArtworkIds: string[];
  cards: CuratorialCard[];
  curiosity?: string;
  followUp: string[];
  suggestedTour?: {
    title: string;
    description: string;
    duration: number;
  };
  source?: 'gemini' | 'curatorial-engine';
}

export interface PalauMessage {
  id: string;
  role: 'user' | 'model';
  content: string | CuratorialAiResponse;
  contextArtworkId?: string;
  timestamp: string;
}

const SESSION_STORAGE_KEY = 'mnac_palau_thread_v1';

export function loadPalauThread(): PalauMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePalauThread(messages: PalauMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    window.dispatchEvent(new CustomEvent('mnac-palau-updated'));
  } catch {
    // Ignore storage quota issues
  }
}

export function clearPalauThread(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('mnac-palau-updated'));
  } catch {
    // Ignore
  }
}

export function getMuseumPointIdForArtwork(artworkId: string): string {
  const art = ARTWORKS_DATA.find((a) => a.id === artworkId);
  if (!art) return 'p0-romanesque';
  switch (art.period) {
    case 'Románico':
      return 'p0-romanesque';
    case 'Gótico':
      return 'p0-gothic';
    case 'Renacimiento':
      return 'p0-renaissance';
    case 'Barroco':
      return 'p0-baroque';
    case 'Realismo':
      return 'p1-realism';
    case 'Modernismo':
      return artworkId === 'art-11' ? 'p1-sculpture' : 'p1-modernism';
    default:
      return ARTWORK_LOCATIONS[artworkId]?.level === 1 ? 'p1-modernism' : 'p0-romanesque';
  }
}

/**
 * Ordena las paradas de forma ergonómica para la visita física:
 * primero Planta 0 (Ala Oeste -> Ala Este) y luego Planta 1 (Ala Oeste -> Ala Este).
 */
export function sortStopsSpatially(artworkIds: string[]): string[] {
  const unique = Array.from(new Set(artworkIds)).filter((id) =>
    ARTWORKS_DATA.some((a) => a.id === id)
  );
  return unique.sort((a, b) => {
    const locA = ARTWORK_LOCATIONS[a];
    const locB = ARTWORK_LOCATIONS[b];
    if (!locA || !locB) return 0;
    if (locA.level !== locB.level) return locA.level - locB.level;
    if (locA.wing !== locB.wing) return locA.wing === 'Ala Oeste' ? -1 : 1;
    return locB.y - locA.y;
  });
}

export function buildCustomItinerary(
  artworkIds: string[],
  title: string,
  description?: string
): Itinerary {
  const stops = sortStopsSpatially(artworkIds);
  const finalStops = stops.length > 0 ? stops : ['art-0', 'art-3', 'art-8', 'art-1'];
  const firstArt = ARTWORKS_DATA.find((a) => a.id === finalStops[0]) || ARTWORKS_DATA[0];
  const duration = Math.max(12, finalStops.length * 7);

  const customTour: Itinerary = {
    id: 'custom',
    title: title || 'Recorrido Curatorial a Medida',
    description:
      description ||
      `Ruta personalizada de ${finalStops.length} paradas ordenada por plantas para recorrer el Palau Nacional sin rodeos.`,
    duration,
    difficulty: finalStops.length > 4 ? 'Media' : 'Baja',
    tags: ['IA Curatorial', 'A Medida'],
    stops: finalStops,
    coverImage: firstArt.imageUrl,
    type: 'AI-Generated'
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem('custom_tour_data', JSON.stringify(customTour));
    } catch {
      // Ignore storage error
    }
  }

  return customTour;
}

export function getArtworkContextualPrompts(artwork: ArtWork, role: UserRole): string[] {
  if (role === 'teacher') {
    return [
      `¿Cómo trabajar "${artwork.title}" en el aula?`,
      `Claves técnicas e iconográficas de ${artwork.artist}`,
      `¿Con qué otras obras del MNAC compararla?`
    ];
  }
  return [
    `¿Qué detalles ocultos tiene "${artwork.title}"?`,
    `¿Por qué es importante esta obra de ${artwork.artist}?`,
    `Obras parecidas a "${artwork.title}" en el museo`
  ];
}

// Metadatos curatoriales enriquecidos por obra para respuestas precisas sin depender de red
const ARTWORK_CURATORIAL_NOTES: Record<
  string,
  { detail: string; technique: string; provenance: string; curiosity: string }
> = {
  'art-0': {
    detail: 'Observa las letras griegas Alfa y Omega a los lados: simbolizan el principio y el fin del tiempo cósmico, mientras la mano derecha bendice y la izquierda sostiene el libro con "Ego Sum Lux Mundi".',
    technique: 'Pintura al fresco trasladada a lienzo mediante la técnica italiana del "strappo" en 1919 para evitar su expolio.',
    provenance: 'Ábside central de la iglesia pirenaica de Sant Climent de Taüll (Vall de Boí, Lleida), consagrada en 1123.',
    curiosity: 'Los pigmentos azules originales provenían de aerinita, un mineral local del Pirineo mucho más accesible que el costoso lapislázuli.'
  },
  'art-1': {
    detail: 'El pequeño libro amarillo sobre el diván alude a la literatura francesa "fin de siècle", símbolo de emancipación e inquietud intelectual femenina.',
    technique: 'Óleo sobre lienzo de pincelada suelta y encuadre diagonal inspirado en Degas y el cartelismo parisino.',
    provenance: 'Pintado en Barcelona en 1899 con Madeleine Boisguillaume, musa y futura esposa del pintor, como modelo.',
    curiosity: 'En su estreno escandalizó al público conservador porque mostraba a una joven burguesa sin corsé rígido y desplomada con total naturalidad.'
  },
  'art-2': {
    detail: 'La tapia verde encierra el espacio como un refugio espiritual frente al ruido industrial de la metrópoli moderna.',
    technique: 'Óleo de gama cromática contenida (verdes agrisados y ocres húmedos) que captura la luz tamizada de París.',
    provenance: 'Realizado durante la estancia bohemia de Rusiñol junto a Ramon Casas cerca del Moulin de la Galette en Montmartre.',
    curiosity: 'Este cuadro inicia la obsesión de Rusiñol por los jardines silenciosos, tema que marcaría toda la literatura y pintura simbolista catalana.'
  },
  'art-3': {
    detail: 'Fíjate en las mitras episcopales y capas pluviales: tienen volumen físico real modelado en yeso antes de aplicar el oro.',
    technique: 'Temple, relieves de estuco y pan de oro bruñido sobre tabla monumental de pino.',
    provenance: 'Encargado por el poderoso gremio de curtidores de Barcelona para el convento de Sant Agustí Vell (1463–1470).',
    curiosity: 'El gremio tardó más de veinte años en reunir el dinero necesario debido al altísimo coste del pan de oro empleado por el taller de Huguet.'
  },
  'art-4': {
    detail: 'En primer plano, un torero espera discretamente sentado mientras los novios firman las capitulaciones matrimoniales en la sacristía.',
    technique: 'Óleo sobre tabla con pincelada microscópica y chispeante ("tableautin"), capaz de sugerir encajes, sedas y metales a pocos milímetros.',
    provenance: 'Iniciado en Roma y culminado en París en 1870; su exhibición en la galería Goupil convirtió a Fortuny en celebridad internacional.',
    curiosity: 'En 1922 se organizó una suscripción popular en toda Cataluña para comprar la obra y traerla de vuelta al museo.'
  },
  'art-5': {
    detail: 'Sobre la repisa oscura no hay halos dorados ni ángeles: solo la quietud absoluta del animal atado por las patas sobre un fondo neutro.',
    technique: 'Óleo tenebrista con foco de luz lateral rasante que esculpe cada rizo de lana mediante empastes precisos.',
    provenance: 'Pintado hacia 1635–1640 en Sevilla durante la etapa de plenitud de Francisco de Zurbarán.',
    curiosity: 'Zurbarán realizó apenas seis versiones autógrafas de este motivo; cada una presenta sutiles variaciones en la luz y expresión.'
  },
  'art-6': {
    detail: 'El gran vacío circular de adoquines en el centro de la plaza multiplica la sensación de vértigo y aislamiento del obrero caído.',
    technique: 'Óleo monumental (casi 3 × 4,7 metros) con encuadre panorámico ligeramente picado, casi cinematográfico.',
    provenance: 'Presentado originalmente con el título "Barcelona 1902", evocando la huelga general obrera de aquel año.',
    curiosity: 'Casas pintó el lienzo inicialmente en París en 1899 y lo reelaboró tras los sucesos reales de 1902 añadiendo al fondo las chimeneas del Paral·lel.'
  },
  'art-7': {
    detail: 'Las sillas vacías y el sifón sobre el velador desplazan a la protagonista hacia un lateral, rompiendo todas las reglas académicas.',
    technique: 'Óleo al aire libre con luz fría matinal y encuadre fotográfico instantáneo.',
    provenance: 'Adquirido por el Museo de Bellas Artes de Barcelona apenas un año después de su creación en 1890.',
    curiosity: 'Fue una de las primeras obras impresionistas/modernistas en entrar en una colección pública en España.'
  },
  'art-8': {
    detail: 'San Pedro (izquierda, llaves de la Iglesia) muestra duda humana, mientras San Pablo (derecha, espada y libro) sostiene el gesto firme del predicador.',
    technique: 'Óleo manierista con figuras estilizadas y contrastes cromáticos ácidos entre carmín, verde esmeralda y ocre.',
    provenance: 'Legado al museo gracias a la célebre Colección Francesc Cambó.',
    curiosity: 'Muchos historiadores identifican el rostro pensativo de San Pablo como un autorretrato espiritual del propio El Greco en Toledo.'
  },
  'art-9': {
    detail: 'En el compartimento central, la Virgen con el Niño está flanqueada por escenas narrativas como la Anunciación y la Epifanía separadas por arquerías.',
    technique: 'Temple sobre madera de pino con relieves de yeso que imitan orfebrería y piedras preciosas.',
    provenance: 'Iglesia románica de Santa Maria d’Avià (Berguedà), datado hacia el año 1200.',
    curiosity: 'Los frontales de madera eran la alternativa creativa de las parroquias rurales que no podían costear un frontal de oro y esmaltes.'
  },
  'art-10': {
    detail: 'El rostro queda casi en penumbra: toda la emoción recae en la curvatura de los hombros y en el mantón que envuelve el cuerpo.',
    technique: 'Óleo con pinceladas oblicuas y rítmicas en verdes profundos, tierras y ocres.',
    provenance: 'Serie de retratos de mujeres gitanas pintada por Nonell en su estudio barcelonés de la calle Sant Марc.',
    curiosity: 'La exposición de Nonell en París en 1901 impactó directamente a su amigo Pablo Picasso en el arranque de su Época Azul.'
  },
  'art-11': {
    detail: 'La cabellera sinuosa se funde con la roca sin pulir, de modo que la figura parece brotar orgánicamente del propio bloque.',
    technique: 'Talla en mármol blanco que contrasta la piel sedosa y pulida con la piedra rugosa de la base (herencia de Rodin).',
    provenance: 'Premio de Honor en la V Exposición Internacional de Bellas Artes de Barcelona de 1907.',
    curiosity: 'Existe una popular copia en el estanque del Parque de la Ciutadella, pero el mármol original de Llimona se conserva aquí en la Planta 1.'
  },
  'art-12': {
    detail: 'Si te acercas verás más de cuarenta especies reales de plantas, mariposas, lagartijas y aves pintadas con rigor de naturalista.',
    technique: 'Óleo sobre tabla hispanoflamenco, pionero en el dominio de las veladuras translúcidas para crear tormentas y luces crepusculares.',
    provenance: 'Capilla privada del arcediano Lluís Desplà (retratado de rodillas a la derecha sin idealizar, con barba incipiente y verrugas).',
    curiosity: 'Durante su restauración reciente se descubrieron diminutos insectos ocultos entre las hierbas que habían permanecido invisibles bajo barnices oxidados.'
  },
  'art-13': {
    detail: 'En la franja inferior del paisaje traslúcido asoman símbolos marianos como la torre de marfil, el espejo sin mancha y el ciprés.',
    technique: 'Óleo barroco de iluminación dorada envolvente y modelado escultórico de los pliegues blancos.',
    provenance: 'Pintada en 1632, cuando la Inmaculada era el emblema devocional más debatido y celebrado en Sevilla.',
    curiosity: 'A diferencia de sus obras más oscuras, aquí Zurbarán despliega un halo de cabezas de querubines difuminados en la propia luz ámbar.'
  },
  'art-14': {
    detail: 'El dragón herido sangra sobre una cueva repleta de huesos y calaveras mientras en lo alto del castillo los reyes observan la escena.',
    technique: 'Temple y estuco dorado en relieve para la armadura y el arnés del caballo sobre tabla gótica.',
    provenance: 'Tabla central del antiguo retablo de Sant Jordi (h. 1434); las tablas laterales se conservan hoy en el Museo del Louvre.',
    curiosity: 'Es la imagen más icónica de la leyenda de Sant Jordi en Cataluña, llena de guiños de moda cortesana del siglo XV.'
  },
  'art-15': {
    detail: 'Cristo no cuelga vencido por el dolor, sino erguido, coronado implícitamente por su túnica decorada con medallones orientales.',
    technique: 'Talla en madera de ciprés policromada al temple con motivos geométricos inspirados en sedas islámicas y bizantinas.',
    provenance: 'Procedente de la comarca de la Garrotxa / talleres de Ripoll a mediados del siglo XII.',
    curiosity: 'La túnica imita los lujosos tejidos de seda de Almería que circulaban como tesoros diplomáticos en la Edad Media.'
  }
};

interface SemanticCluster {
  keywords: string[];
  headline: string;
  summary: string;
  teacherSummary: string;
  artworkIds: string[];
  cards: CuratorialCard[];
  curiosity: string;
  followUp: string[];
  tourTitle: string;
}

const SEMANTIC_CLUSTERS: SemanticCluster[] = [
  {
    keywords: ['dragon', 'dragón', 'dragones', 'bestia', 'bestias', 'monstruo', 'sant jordi', 'san jorge', 'caballero', 'leyenda', 'fantasia', 'misterio'],
    headline: 'Bestiario, Dragones y Símbolos Ocultos',
    summary: 'En el arte medieval del MNAC las criaturas fantásticas y los símbolos sagrados eran el lenguaje visual con el que se narraba la lucha entre el caos y la luz.',
    teacherSummary: 'Selección ideal para trabajar narrativa visual medieval, simbología apocalíptica y cultura caballeresca entre el Románico (s. XII) y el Gótico Internacional (s. XV).',
    artworkIds: ['art-14', 'art-0', 'art-9', 'art-15'],
    cards: [
      {
        icon: 'eye',
        title: 'Lectura Visual',
        content: 'En "San Jorge matando al dragón" (P0 · Sala 22), Martorell convierte el monstruo en un reptil anatómicamente creíble rodeado de huesos.'
      },
      {
        icon: 'history',
        title: 'Del Muro a la Tabla',
        content: 'Compara la solemnidad simbólica del Pantocrátor de Taüll con el dramatismo caballeresco del Gótico cuatro siglos después.'
      }
    ],
    curiosity: 'Las tablas laterales que acompañaban al San Jorge de Bernat Martorell se encuentran hoy en el Museo del Louvre de París.',
    followUp: [
      '¿Qué detalles ocultos tiene "San Jorge matando al dragón"?',
      '¿Qué significa el Pantocrátor de Taüll?',
      'Obras con pan de oro en la Planta 0'
    ],
    tourTitle: 'Ruta de Dragones y Símbolos Medievales'
  },
  {
    keywords: ['triste', 'tristeza', 'melancolia', 'melancolía', 'soledad', 'calma', 'silencio', 'emocion', 'emoción', 'intimo', 'íntimo', 'paz', 'llorar', 'dolor'],
    headline: 'Geografía de la Melancolía y el Silencio',
    summary: 'Desde el duelo dramático del Gótico tardío hasta el spleen bohemio de 1900, estas obras exploran la intimidad humana a través del gesto contenido y el color.',
    teacherSummary: 'Eje transversal sobre la expresión emocional en la historia del arte: del "pathos" religioso hispanoflamenco al simbolismo psicológico modernista.',
    artworkIds: ['art-11', 'art-1', 'art-2', 'art-10', 'art-12'],
    cards: [
      {
        icon: 'brain',
        title: 'Atmósfera Emocional',
        content: '"Desconsol" de Llimona y "Joven Decadente" de Casas capturan el cansancio espiritual del cambio de siglo sin recurrir al melodrama.'
      },
      {
        icon: 'palette',
        title: 'El Color del Ánimo',
        content: 'Los verdes húmedos de Rusiñol y los tonos terrosos de Nonell anticipan directamente la sensibilidad de la Época Azul de Picasso.'
      }
    ],
    curiosity: 'Isidre Nonell pintaba en Barcelona a mujeres marginadas cuya fuerza silenciosa transformó al joven Picasso en 1901.',
    followUp: [
      '¿Qué historia esconde "Desconsol" de Josep Llimona?',
      '¿Cómo influyó Nonell en Pablo Picasso?',
      'Jardines y paisajes tranquilos del museo'
    ],
    tourTitle: 'Emoción, Silencio y Melancolía'
  },
  {
    keywords: ['mujer', 'mujeres', 'femenino', 'femenina', 'retrato', 'retratos', 'protagonista', 'genero', 'género'],
    headline: 'Miradas y Protagonistas Femeninas en el MNAC',
    summary: 'Un recorrido por cómo cambia la representación de la mujer: de icono sagrado medieval y barroco a ciudadana moderna, lectora y sujeto social en la Barcelona de 1900.',
    teacherSummary: 'Itinerario con perspectiva de género para contrastar arquetipos iconográficos tradicionales frente a la modernidad urbana y la denuncia social de Nonell.',
    artworkIds: ['art-1', 'art-7', 'art-10', 'art-11', 'art-13'],
    cards: [
      {
        icon: 'history',
        title: 'Modernidad Urbana',
        content: 'En "Plein Air" y "Joven Decadente", Ramon Casas retrata a mujeres autónomas en terrazas y salones modernos.'
      },
      {
        icon: 'eye',
        title: 'Contraste Social',
        content: 'A pocos metros en la Planta 1, "Estudi (La Gitana)" de Nonell contrapone la dignidad de las mujeres excluidas del progreso burgués.'
      }
    ],
    curiosity: 'Madeleine Boisguillaume, modelo de "Joven Decadente", acabaría casándose con Ramon Casas años más tarde.',
    followUp: [
      '¿Qué simboliza el libro amarillo en "Joven Decadente"?',
      'Diferencias entre Casas e Isidre Nonell',
      'Ver obras del Modernismo en Planta 1'
    ],
    tourTitle: 'Mujeres y Modernidad en la Colección'
  },
  {
    keywords: ['oro', 'dorado', 'lujo', 'retablo', 'retablos', 'gotico', 'gótico', 'brillo', 'religión', 'religion'],
    headline: 'Luz Divina: Oro, Estuco y Retablos Góticos',
    summary: 'En la Corona de Aragón de los siglos XIV y XV, el pan de oro no era mera decoración: transformaba las capillas en penumbra en espacios resplandecientes a la luz de los cirios.',
    teacherSummary: 'Análisis material y socioeconómico de los talleres góticos, el mecenazgo gremial y la transición hacia el óleo flamenco de Bartolomé Bermejo.',
    artworkIds: ['art-3', 'art-14', 'art-12', 'art-9'],
    cards: [
      {
        icon: 'technique',
        title: 'Oro y Relieve',
        content: 'Jaume Huguet y Bernat Martorell modelaban relieves en yeso (estuco) antes de aplicar finísimas láminas de oro batido.'
      },
      {
        icon: 'palette',
        title: 'Revolución del Óleo',
        content: 'En "La Piedad Desplà" (1490), Bermejo sustituye el fondo dorado por un cielo tormentoso realista gracias al óleo flamenco.'
      }
    ],
    curiosity: 'En "La Piedad Desplà" aparecen pintadas más de 40 especies botánicas e insectos diminutos con rigor casi científico.',
    followUp: [
      '¿Qué insectos y plantas oculta "La Piedad Desplà"?',
      '¿Cómo se hacía el pan de oro en "Consagración de San Agustín"?',
      'Comparar Románico y Gótico en Planta 0'
    ],
    tourTitle: 'Esplendor Gótico: Oro y Detalle'
  },
  {
    keywords: ['romanico', 'románico', 'taull', 'taüll', 'pantocrator', 'pantocrátor', 'fresco', 'mural', 'pirineo', 'edad media', 'medieval'],
    headline: 'El Milagro del Románico Pirenaico',
    summary: 'El MNAC custodia el conjunto de pintura mural románica más singular del mundo: ábsides enteros rescatados de pequeñas iglesias del Pirineo catalán entre los siglos XI y XIII.',
    teacherSummary: 'Núcleo patrimonial del museo: geometría sagrada, función didáctica de la imagen mural y la operación histórica de salvamento de 1919–1923.',
    artworkIds: ['art-0', 'art-15', 'art-9'],
    cards: [
      {
        icon: 'technique',
        title: 'Técnica del Strappo',
        content: 'Entre 1919 y 1923, restauradores italianos despegaron la capa pictórica de los muros pirenaicos con telas y cola caliente para evitar su venta al extranjero.'
      },
      {
        icon: 'eye',
        title: 'Simetría e Hipnosis',
        content: 'El Maestro de Taüll construye el rostro del Pantocrátor mediante ejes geométricos perfectos que fijan la mirada sobre el espectador.'
      }
    ],
    curiosity: 'Hoy en la iglesia original de Sant Climent de Taüll se proyecta un video-mapping que recrea cómo lucían estos frescos en 1123.',
    followUp: [
      '¿Qué significan las letras Alfa y Omega en el Pantocrátor?',
      '¿Por qué Cristo tiene los ojos abiertos en la "Majestat Batlló"?',
      '¿Dónde están las salas de Románico?'
    ],
    tourTitle: 'Tesoros del Románico en Planta 0'
  },
  {
    keywords: ['modernismo', 'modernisme', 'casas', 'rusiñol', 'rusinol', '1900', 'paris', 'parís', 'bohemia', 'gaudi', 'gaudí', 'burguesia'],
    headline: 'Barcelona 1900: Modernismo, París y Bohemia',
    summary: 'A finales del siglo XIX, Barcelona vive una fiebre creativa que conecta los cafés de Montmartre con el Eixample modernista a través de Casas, Rusiñol, Nonell y Llimona.',
    teacherSummary: 'Transformación urbana, recepción del Impresionismo/Simbolismo europeo y tensiones sociales en la Cataluña industrial del cambio de siglo.',
    artworkIds: ['art-1', 'art-7', 'art-2', 'art-10', 'art-11'],
    cards: [
      {
        icon: 'compass',
        title: 'Puente París–Barcelona',
        content: 'Casas y Rusiñol importaron el encuadre fotográfico y la pintura al aire libre desde Montmartre hasta la cervecería Els Quatre Gats.'
      },
      {
        icon: 'palette',
        title: 'Pintura y Escultura',
        content: 'En la Planta 1 (Ala Oeste) dialogan los lienzos urbanos de Casas con el mármol simbolista de Josep Llimona.'
      }
    ],
    curiosity: '"Plein Air" (1890) de Ramon Casas entró en la colección pública barcelonesa apenas un año después de pintarse.',
    followUp: [
      '¿Qué cuenta "La Carga (Barcelona 1902)" de Ramon Casas?',
      'Explorar "Jardín de Montmartre" de Santiago Rusiñol',
      '¿Dónde está la Planta 1 de Modernismo?'
    ],
    tourTitle: 'Esencia del Modernismo en Planta 1'
  },
  {
    keywords: ['luz', 'sombra', 'sombras', 'claroscuro', 'tenebrismo', 'barroco', 'renacimiento', 'zurbaran', 'zurbarán', 'greco', 'siglo de oro'],
    headline: 'Luz, Sombra y Espiritualidad: Del Greco a Zurbarán',
    summary: 'En el Ala Este de la Planta 0, el color eléctrico del Manierismo da paso al silencio táctil del Barroco español, donde la luz esculpe volúmenes sobre la penumbra.',
    teacherSummary: 'Comparativa formal entre la deformación expresiva manierista (El Greco, 1590) y el naturalismo tenebrista contrarreformista (Zurbarán, 1632–1635).',
    artworkIds: ['art-8', 'art-5', 'art-13'],
    cards: [
      {
        icon: 'palette',
        title: 'Dos Formas de Luz',
        content: 'El Greco usa destellos fríos y antinaturales; Zurbarán emplea un foco cálido y dirigido que hace casi palpable la lana del Agnus Dei.'
      },
      {
        icon: 'eye',
        title: 'Psicología del Gesto',
        content: 'Observa las manos entrelazadas y distintas de San Pedro y San Pablo: diálogo entre acción e introspección.'
      }
    ],
    curiosity: 'El rostro del San Pablo del Greco se considera un autorretrato espiritual del pintor cretense en su etapa toledana.',
    followUp: [
      '¿Por qué parece tan real la lana en "Agnus Dei"?',
      'Simbolismo oculto en "San Pedro y San Pablo"',
      '¿Cómo llegar al Ala Este de Planta 0?'
    ],
    tourTitle: 'Maestros de la Luz: Greco y Zurbarán'
  },
  {
    keywords: ['barcelona', 'ciudad', 'historia', 'social', 'huelga', 'multitud', 'realismo', 'fortuny', 'siglo xix'],
    headline: 'Crónica Viva: Sociedad, Multitud y Virtuosismo',
    summary: 'Dos caras del siglo XIX y principios del XX: del detallismo deslumbrante de Marià Fortuny a la tensión social en las calles industriales de Barcelona.',
    teacherSummary: 'Contraste entre la pintura de gabinete burguesa ("La Vicaría", 1870) y la pintura de historia contemporánea ("La Carga", 1903).',
    artworkIds: ['art-6', 'art-4', 'art-1', 'art-10'],
    cards: [
      {
        icon: 'history',
        title: 'Documento Histórico',
        content: '"La Carga" retrata el conflicto obrero en la Barcelona industrial con un encuadre digno del cine moderno.'
      },
      {
        icon: 'technique',
        title: 'Escala Opuesta',
        content: 'Compara los casi cinco metros de anchura de "La Carga" con la minuciosidad de joyero de "La Vicaría" de Fortuny en la misma ala.'
      }
    ],
    curiosity: '"La Vicaría" regresó a Barcelona en 1922 gracias a una colecta ciudadana masiva.',
    followUp: [
      'Detalles curiosos dentro de "La Vicaría"',
      '¿Por qué dejó Casas el centro vacío en "La Carga"?',
      'Obras imprescindibles para una primera visita'
    ],
    tourTitle: 'Sociedad y Mirada Moderna'
  }
];

function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getCatalogSummaryForPrompt(): string {
  return ARTWORKS_DATA.map((art) => {
    const loc = ARTWORK_LOCATIONS[art.id];
    const locLabel = loc ? `${loc.roomCode} (${loc.wing})` : 'MNAC';
    return `- ${art.id}: "${art.title}" por ${art.artist} (${art.year}, ${art.period}, ${locLabel}) | Tags: ${art.tags.join(', ')} | ${art.description}`;
  }).join('\n');
}

/**
 * Motor curatorial local determinista (0ms, 100% disponible sin API Key ni red).
 */
export function runLocalCuratorialEngine(
  query: string,
  role: UserRole,
  contextArtworkId?: string,
  easyReading?: boolean
): CuratorialAiResponse {
  const qNorm = normalizeText(query);

  // 1. Preguntas prácticas de visita / orientación
  if (
    /\b(horario|horarios|entrada|entradas|precio|ticket|tickets|gratis|bano|banos|aseo|cafeteria|restaurante|mirador|terraza|accesibilidad|ascensor|silla)\b/.test(
      qNorm
    )
  ) {
    return {
      headline: 'Información Práctica en el Palau Nacional',
      summary:
        'El museo se organiza en dos niveles conectados por escaleras mecánicas y ascensor central sin barreras junto a la Sala Oval. En Planta 0 tienes Taquillas, Consigna gratuita, Tienda Laie y arte medieval/clásico; en Planta 1 están el Modernismo, el restaurante Òleum y el Mirador 360°.',
      matchedArtworkIds: ['art-0', 'art-1'],
      cards: [
        {
          icon: 'compass',
          title: 'Orientación Rápida',
          content: 'Planta 0: Románico y Gótico (Ala Oeste) · Renacimiento y Barroco (Ala Este). Planta 1: Modernismo (Ala Oeste) · Realismo y Mirador (Ala Este/Centro).'
        },
        {
          icon: 'history',
          title: 'Consejo de Visita',
          content: 'Los sábados desde las 15:00 h y el primer domingo de cada mes la entrada general es gratuita con reserva previa.'
        }
      ],
      curiosity: 'Desde las Terrazas-Mirador de la Planta 1 tendrás una panorámica de 360° sobre toda Barcelona, desde Montjuïc hasta la Sagrada Família.',
      followUp: [
        '¿Qué 5 obras no me puedo perder si tengo 40 minutos?',
        '¿Qué significa el Pantocrátor de Taüll?',
        'Ruta de dragones y símbolos medievales'
      ],
      suggestedTour: {
        title: 'Esenciales en Dos Plantas',
        description: 'Las dos grandes joyas que resumen Planta 0 y Planta 1.',
        duration: 20
      },
      source: 'curatorial-engine'
    };
  }

  // 2. Detectar si el usuario pregunta por una obra concreta (por texto o por contexto activo)
  const explicitArtMatch = ARTWORKS_DATA.find((art) => {
    const titleNorm = normalizeText(art.title);
    const artistNorm = normalizeText(art.artist);
    return (
      qNorm.includes(titleNorm) ||
      (titleNorm.split(' ').filter((w) => w.length > 4).some((w) => qNorm.includes(w)) &&
        !qNorm.includes('parecid') &&
        !qNorm.includes('similar')) ||
      (artistNorm.length > 5 && qNorm.includes(artistNorm) && ARTWORKS_DATA.filter((a) => a.artist === art.artist).length === 1)
    );
  });

  const targetArtwork =
    explicitArtMatch ||
    (contextArtworkId ? ARTWORKS_DATA.find((a) => a.id === contextArtworkId) : undefined);

  // Si pregunta por obras similares/parecidas teniendo una obra objetivo
  if (targetArtwork && /\b(parecid|similar|comparar|otras obras|relacionad)\b/.test(qNorm)) {
    const related = ARTWORKS_DATA.filter(
      (a) =>
        a.id !== targetArtwork.id &&
        (a.period === targetArtwork.period ||
          a.artist === targetArtwork.artist ||
          a.tags.some((t) => targetArtwork.tags.includes(t)))
    ).slice(0, 4);
    const ids = [targetArtwork.id, ...related.map((r) => r.id)];
    const loc = ARTWORK_LOCATIONS[targetArtwork.id];

    return {
      headline: `Diálogos con "${targetArtwork.title}"`,
      summary: `A partir de "${targetArtwork.title}" (${targetArtwork.period}, ${loc?.roomCode || 'MNAC'}), estas piezas comparten época, sensibilidad estética o claves simbólicas dentro de la colección.`,
      matchedArtworkIds: ids,
      cards: [
        {
          icon: 'compass',
          title: 'Conexión en Sala',
          content: `Puedes continuar en ${loc?.wing || 'la misma planta'} para comparar directamente la evolución técnica y cromática.`
        },
        {
          icon: 'palette',
          title: 'Hilo Conductor',
          content: `Comparten afinidades en torno a ${targetArtwork.tags.slice(0, 3).join(', ').toLowerCase()}.`
        }
      ],
      curiosity: ARTWORK_CURATORIAL_NOTES[targetArtwork.id]?.curiosity,
      followUp: [
        `¿Qué detalles ocultos tiene "${targetArtwork.title}"?`,
        `¿Qué caracteriza el periodo ${targetArtwork.period} en el MNAC?`,
        'Crear ruta rápida de 30 minutos'
      ],
      suggestedTour: {
        title: `En torno a ${targetArtwork.title}`,
        description: `Recorrido temático conectado con ${targetArtwork.artist} y el ${targetArtwork.period}.`,
        duration: ids.length * 7
      },
      source: 'curatorial-engine'
    };
  }

  // Respuesta profunda sobre una obra concreta
  if (targetArtwork && (explicitArtMatch || !/\b(ruta|recorrido|itinerario|todas)\b/.test(qNorm))) {
    const notes = ARTWORK_CURATORIAL_NOTES[targetArtwork.id];
    const loc = ARTWORK_LOCATIONS[targetArtwork.id];
    const siblingIds = ARTWORKS_DATA.filter(
      (a) => a.id !== targetArtwork.id && (a.period === targetArtwork.period || a.artist === targetArtwork.artist)
    )
      .slice(0, 2)
      .map((a) => a.id);

    const baseSummary = easyReading
      ? targetArtwork.simpleDescription
      : role === 'teacher' && targetArtwork.teacherDescription
      ? targetArtwork.teacherDescription
      : targetArtwork.description;

    return {
      headline: `${targetArtwork.title} (${targetArtwork.year})`,
      summary: `${baseSummary} Se exhibe actualmente en ${loc ? `${loc.roomCode} (${loc.wing}, ${LEVEL_INFO[loc.level].short})` : 'la colección permanente'}.`,
      matchedArtworkIds: [targetArtwork.id, ...siblingIds],
      cards: [
        {
          icon: 'eye',
          title: 'En qué fijarse de cerca',
          content: notes?.detail || targetArtwork.simpleDescription
        },
        {
          icon: 'technique',
          title: role === 'teacher' ? 'Clave Técnica y Didáctica' : 'Técnica y Procedencia',
          content: notes ? `${notes.technique} ${notes.provenance}` : `Obra clave de ${targetArtwork.artist} dentro del ${targetArtwork.period}.`
        }
      ],
      curiosity: notes?.curiosity,
      followUp: [
        `Obras parecidas a "${targetArtwork.title}" en el museo`,
        `Más obras del ${targetArtwork.period}`,
        role === 'teacher'
          ? `¿Cómo comparar ${targetArtwork.period} con otra época?`
          : '¿Qué otras obras maestras hay cerca de esta sala?'
      ],
      suggestedTour:
        siblingIds.length > 0
          ? {
              title: `Contexto de ${targetArtwork.title}`,
              description: `Visita "${targetArtwork.title}" junto a obras clave de su mismo contexto histórico.`,
              duration: (1 + siblingIds.length) * 7
            }
          : undefined,
      source: 'curatorial-engine'
    };
  }

  // 3. Coincidencia con clusters semánticos (emociones, temas, épocas, autores con varias obras)
  let bestCluster: SemanticCluster | null = null;
  let bestClusterScore = 0;

  for (const cluster of SEMANTIC_CLUSTERS) {
    let score = 0;
    for (const kw of cluster.keywords) {
      if (qNorm.includes(normalizeText(kw))) score += 2;
    }
    if (score > bestClusterScore) {
      bestClusterScore = score;
      bestCluster = cluster;
    }
  }

  if (bestCluster && bestClusterScore > 0) {
    return {
      headline: bestCluster.headline,
      summary: role === 'teacher' ? bestCluster.teacherSummary : bestCluster.summary,
      matchedArtworkIds: bestCluster.artworkIds,
      cards: bestCluster.cards,
      curiosity: bestCluster.curiosity,
      followUp: bestCluster.followUp,
      suggestedTour: {
        title: bestCluster.tourTitle,
        description: bestCluster.summary,
        duration: bestCluster.artworkIds.length * 7
      },
      source: 'curatorial-engine'
    };
  }

  // 4. Búsqueda léxica abierta sobre título, autor, periodo, tags y descripciones
  const tokens = qNorm.split(/\s+/).filter((t) => t.length > 2);
  const scoredArtworks = ARTWORKS_DATA.map((art) => {
    const haystack = normalizeText(
      `${art.title} ${art.artist} ${art.period} ${art.tags.join(' ')} ${art.description}`
    );
    let score = 0;
    for (const tk of tokens) {
      if (haystack.includes(tk)) score += 1;
    }
    return { art, score };
  })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scoredArtworks.length > 0) {
    const topArts = scoredArtworks.slice(0, 4).map((s) => s.art);
    const primary = topArts[0];
    return {
      headline: `Selección Curatorial: "${query.trim()}"`,
      summary: `He seleccionado ${topArts.length} ${topArts.length === 1 ? 'obra' : 'obras'} de la colección conectadas con tu búsqueda, encabezadas por "${primary.title}" de ${primary.artist}.`,
      matchedArtworkIds: topArts.map((a) => a.id),
      cards: [
        {
          icon: 'eye',
          title: primary.title,
          content: ARTWORK_CURATORIAL_NOTES[primary.id]?.detail || primary.description
        },
        {
          icon: 'compass',
          title: 'Ubicación en el Museo',
          content: topArts
            .slice(0, 2)
            .map((a) => `${a.title}: ${ARTWORK_LOCATIONS[a.id]?.roomCode || 'MNAC'}`)
            .join(' · ')
        }
      ],
      curiosity: ARTWORK_CURATORIAL_NOTES[primary.id]?.curiosity,
      followUp: [
        `¿Qué detalles ocultos tiene "${primary.title}"?`,
        'Ruta de dragones y símbolos medievales',
        'Obras imprescindibles del MNAC'
      ],
      suggestedTour:
        topArts.length >= 2
          ? {
              title: `Ruta: ${query.trim().slice(0, 32)}`,
              description: `Recorrido personalizado de ${topArts.length} obras según tu consulta.`,
              duration: topArts.length * 7
            }
          : undefined,
      source: 'curatorial-engine'
    };
  }

  // 5. Respuesta curatorial general (Imprescindibles / primera visita / consulta abierta)
  const essentialIds = ['art-0', 'art-3', 'art-14', 'art-8', 'art-1', 'art-11'];
  return {
    headline: 'Los Imprescindibles de Mil Años de Arte',
    summary:
      role === 'teacher'
        ? 'Te propongo una selección vertebral para recorrer la evolución artística desde el fresco románico del siglo XII hasta la escultura y pintura modernista del siglo XX.'
        : 'Si quieres descubrir lo mejor del MNAC o diseñar tu propio recorrido, estas 6 obras maestras conectan las dos plantas del Palau Nacional en una ruta inolvidable.',
    matchedArtworkIds: essentialIds,
    cards: [
      {
        icon: 'history',
        title: 'Planta 0 · Edad Media y Clásicos',
        content: 'Empieza en el Ala Oeste con el Pantocrátor de Taüll, el Gótico de Huguet y Sant Jordi; cruza al Ala Este para ver a El Greco.'
      },
      {
        icon: 'palette',
        title: 'Planta 1 · Barcelona 1900',
        content: 'Sube a la primera planta para descubrir "Joven Decadente" de Casas y el mármol de "Desconsol" de Llimona.'
      }
    ],
    curiosity: 'El edificio del Palau Nacional se construyó para la Exposición Internacional de 1929 y su Gran Sala Oval tiene cabida para miles de personas.',
    followUp: [
      '¿Qué significa el Pantocrátor de Taüll?',
      'Ruta de dragones y bestias medievales',
      'Obras sobre melancolía y silencio'
    ],
    suggestedTour: {
      title: 'Ruta Esencial por las Dos Plantas',
      description: 'Las 6 obras cumbre ordenadas de Planta 0 a Planta 1 con audioguía neuronal.',
      duration: 40
    },
    source: 'curatorial-engine'
  };
}

/**
 * Normaliza y enriquece cualquier respuesta (venga de Gemini o string) garantizando
 * IDs válidos de ARTWORKS_DATA, followUps y ruta sugerida.
 */
export function normalizeCuratorialResponse(
  raw: any,
  fallbackQuery: string,
  role: UserRole,
  contextArtworkId?: string,
  easyReading?: boolean
): CuratorialAiResponse {
  const localFallback = runLocalCuratorialEngine(fallbackQuery, role, contextArtworkId, easyReading);

  if (!raw) return localFallback;

  let parsed = raw;
  if (typeof raw === 'string') {
    try {
      parsed = JSON.parse(raw);
    } catch {
      // Si llegó texto libre de Gemini, lo envolvemos con las obras relevantes del motor local
      if (raw.trim().length > 15 && !raw.includes('Modo Offline')) {
        return {
          ...localFallback,
          summary: raw.trim(),
          source: 'gemini'
        };
      }
      return localFallback;
    }
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    parsed.headline === 'Modo Offline' ||
    (!parsed.headline && !parsed.summary)
  ) {
    return localFallback;
  }

  const validIds = Array.isArray(parsed.matchedArtworkIds)
    ? parsed.matchedArtworkIds.filter((id: string) => ARTWORKS_DATA.some((a) => a.id === id))
    : [];

  const finalIds = validIds.length > 0 ? validIds : localFallback.matchedArtworkIds;

  const validCards: CuratorialCard[] =
    Array.isArray(parsed.cards) && parsed.cards.length > 0
      ? parsed.cards.slice(0, 4).map((c: any) => ({
          icon: ['palette', 'history', 'eye', 'brain', 'technique', 'compass'].includes(c?.icon)
            ? c.icon
            : 'eye',
          title: String(c?.title || 'Clave Curatorial'),
          content: String(c?.content || '')
        }))
      : localFallback.cards;

  const validFollowUp: string[] =
    Array.isArray(parsed.followUp) && parsed.followUp.length > 0
      ? parsed.followUp.slice(0, 3).map(String)
      : localFallback.followUp;

  return {
    headline: String(parsed.headline || localFallback.headline),
    summary: String(parsed.summary || localFallback.summary),
    matchedArtworkIds: finalIds,
    cards: validCards,
    curiosity: parsed.curiosity ? String(parsed.curiosity) : localFallback.curiosity,
    followUp: validFollowUp,
    suggestedTour:
      parsed.suggestedTour?.title
        ? {
            title: String(parsed.suggestedTour.title),
            description: String(parsed.suggestedTour.description || localFallback.summary),
            duration: Number(parsed.suggestedTour.duration) || finalIds.length * 7
          }
        : localFallback.suggestedTour,
    source: 'gemini'
  };
}
