export interface ArtworkHotspot {
  x: number; // 0..100 (% horizontal sobre el cuadro)
  y: number; // 0..100 (% vertical sobre el cuadro)
  title: string;
  detail: string;
}

export const ARTWORK_HOTSPOTS: Record<string, ArtworkHotspot[]> = {
  'art-0': [
    {
      x: 50,
      y: 26,
      title: 'Mirada Hipnótica y Simetría',
      detail: 'El rostro del Pantocrátor se traza con compás y ejes geométricos estrictos para proyectar eternidad sobre toda la nave.'
    },
    {
      x: 27,
      y: 42,
      title: 'Alfa y Omega',
      detail: 'Las letras griegas colgadas en la mandorla proclaman el principio y el fin del tiempo cósmico según el Apocalipsis.'
    },
    {
      x: 63,
      y: 55,
      title: 'Ego Sum Lux Mundi',
      detail: 'El libro abierto declara "Yo soy la luz del mundo", pintado con azul de aerinita extraída del propio Pirineo catalán.'
    }
  ],
  'art-1': [
    {
      x: 34,
      y: 66,
      title: 'El Libro Amarillo Parisiense',
      detail: 'La novela francesa sobre el diván verde simboliza lecturas modernas y la autonomía intelectual de la mujer de 1900.'
    },
    {
      x: 56,
      y: 38,
      title: 'Abandono Fin de Siglo',
      detail: 'Sin pose rígida ni corsé académico: Casas retrata el agotamiento íntimo tras el baile con pincelada veloz.'
    },
    {
      x: 72,
      y: 58,
      title: 'Encuadre Diagonal Fotográfico',
      detail: 'La perspectiva oblicua del sofá bebe directamente de Edgar Degas y la estampa japonesa coleccionada en París.'
    }
  ],
  'art-2': [
    {
      x: 48,
      y: 34,
      title: 'La Tapia como Refugio',
      detail: 'El muro tapizado de hiedra aísla el jardín del bullicio industrial de París, anticipando el simbolismo de Rusiñol.'
    },
    {
      x: 35,
      y: 68,
      title: 'Luz Húmeda de Montmartre',
      detail: 'Verdes agrisados y ocres apagados filtran la atmósfera brumosa junto al Moulin de la Galette.'
    },
    {
      x: 68,
      y: 60,
      title: 'Presencia en Silencio',
      detail: 'La quietud sin anécdota narrativa convierte el paisaje en un estado de ánimo interior.'
    }
  ],
  'art-3': [
    {
      x: 50,
      y: 30,
      title: 'Mitra y Pan de Oro en Relieve',
      detail: 'Huguet modela yeso (estuco) con volumen real antes de bruñir el oro para que brille físicamente con las velas.'
    },
    {
      x: 28,
      y: 52,
      title: 'Brocados de la Corona de Aragón',
      detail: 'Los mantos episcopales reproducen los tejidos de terciopelo y oro más caros del Mediterráneo del siglo XV.'
    },
    {
      x: 73,
      y: 62,
      title: 'Rostros Individualizados',
      detail: 'Cada clérigo y miembro del gremio de curtidores muestra facciones reales, lejos ya de la rigidez medieval.'
    }
  ],
  'art-4': [
    {
      x: 56,
      y: 48,
      title: 'La Firma de los Novios',
      detail: 'Con pinceladas de apenas milímetros, Fortuny describe encajes, casacas de seda y el gesto atento del escribano.'
    },
    {
      x: 22,
      y: 65,
      title: 'El Torero en Espera',
      detail: 'A la izquierda aguarda sentado un torero vestido de luces, contrapunto castizo frente a la aristocracia central.'
    },
    {
      x: 78,
      y: 32,
      title: 'Reja Rococó y Luz Dorada',
      detail: 'El virtuosismo metálico de la reja de sacristía consagró internacionalmente el estilo "tableautin" en París.'
    }
  ],
  'art-5': [
    {
      x: 52,
      y: 54,
      title: 'Textura Táctil de la Lana',
      detail: 'Zurbarán construye cada vellón mediante pequeños empastes secos iluminados por un único foco lateral.'
    },
    {
      x: 42,
      y: 72,
      title: 'Las Patas Atadas sobre la Piedra',
      detail: 'El cordel sobre el borde de la mensa proyecta sombra hacia el espectador, rompiendo la frontera del lienzo.'
    },
    {
      x: 64,
      y: 36,
      title: 'Silencio sin Halos',
      detail: 'Sin ángeles ni nubes: solo oscuridad barroca absoluta que transforma un estudio del natural en símbolo místico.'
    }
  ],
  'art-6': [
    {
      x: 45,
      y: 66,
      title: 'El Vacío Central de Adoquines',
      detail: 'Casas deja desierta la mitad inferior de la plaza para amplificar la vulnerabilidad del obrero caído.'
    },
    {
      x: 62,
      y: 52,
      title: 'El Caballo de la Guardia Civil',
      detail: 'El escorzo violento captura el instante previo al choque con una tensión casi cinematográfica.'
    },
    {
      x: 28,
      y: 26,
      title: 'Chimeneas Fabriles al Fondo',
      detail: 'Añadidas tras la huelga real de 1902 para situar la escena en el corazón industrial de Barcelona.'
    }
  ],
  'art-7': [
    {
      x: 32,
      y: 44,
      title: 'Protagonista Desplazada',
      detail: 'La mujer queda descentrada como en una instantánea fotográfica tomada al vuelo en una terraza parisina.'
    },
    {
      x: 62,
      y: 58,
      title: 'El Sifón y las Sillas Vacías',
      detail: 'Los objetos cotidianos del velador narran la espera urbana moderna con economía impresionista.'
    },
    {
      x: 74,
      y: 30,
      title: 'Luz Matinal Difusa',
      detail: 'Pintado directamente al aire libre con grises perlados que rompieron con la pintura oscura de estudio.'
    }
  ],
  'art-8': [
    {
      x: 34,
      y: 32,
      title: 'San Pedro: La Duda Humana',
      detail: 'Mirada húmeda y ceño introspectivo en el anciano apóstol que sostiene las llaves de la Iglesia.'
    },
    {
      x: 67,
      y: 30,
      title: 'San Pablo: Autorretrato Espiritual',
      detail: 'Frente alta y gesto decidido; muchos estudiosos reconocen aquí los rasgos del propio El Greco en Toledo.'
    },
    {
      x: 50,
      y: 68,
      title: 'Diálogo de las Manos',
      detail: 'En el cruce central, las manos estilizadas condensan el acuerdo entre temperamentos opuestos bajo colores ácidos.'
    }
  ],
  'art-9': [
    {
      x: 50,
      y: 48,
      title: 'La Virgen en Majestad',
      detail: 'Enmarcada por arcos lobulados con relieves de yeso que imitan gemas engarzadas y orfebrería.'
    },
    {
      x: 22,
      y: 32,
      title: 'Anunciación y Visitación',
      detail: 'Los pliegues fluidos y gestos elegantes revelan la llegada del refinado "Estilo 1200" de raíz bizantina.'
    },
    {
      x: 78,
      y: 70,
      title: 'Colores Minerales Intactos',
      detail: 'Bermellón y verde cobre sobre tabla de pino que servía como catecismo visual frente al altar pirenaico.'
    }
  ],
  'art-10': [
    {
      x: 48,
      y: 34,
      title: 'Rostro en Penumbra',
      detail: 'Nonell inclina la cabeza de la modelo para expresar recogimiento sin caer jamás en el pintoresquismo folclórico.'
    },
    {
      x: 52,
      y: 62,
      title: 'Pincelada Constructiva',
      detail: 'Trazos diagonales densos en verdes musgo y tierras que anticipan directamente la Época Azul de Picasso.'
    },
    {
      x: 30,
      y: 50,
      title: 'Fondo Neutro Vibrante',
      detail: 'Elimina cualquier referencia espacial para concentrar toda la gravedad humana en la silueta.'
    }
  ],
  'art-11': [
    {
      x: 48,
      y: 40,
      title: 'El Rostro Oculto en el Cabello',
      detail: 'Llimona esconde las facciones para que sea toda la espalda arqueada la que exprese el desconsuelo.'
    },
    {
      x: 56,
      y: 58,
      title: 'Piel Pulida vs. Roca Viva',
      detail: 'Inspirado en Rodin, el mármol sedoso del torso emerge sin transición del bloque rugoso sin desbastar.'
    },
    {
      x: 34,
      y: 72,
      title: ' Manto de Cabellera Modernista',
      detail: 'Las líneas ondulantes del pelo fusionan anatomía y naturaleza según la estética simbolista de 1907.'
    }
  ],
  'art-12': [
    {
      x: 50,
      y: 44,
      title: 'El Llanto Contenido de María',
      detail: 'Veladuras al óleo flamencas permiten pintar lágrimas transparentes sobre el rostro dramático de la Virgen.'
    },
    {
      x: 78,
      y: 64,
      title: 'Retrato Crudo de Lluís Desplà',
      detail: 'El canónigo comitente aparece arrodillado sin idealizar: barba de dos días, arrugas y verrugas reales.'
    },
    {
      x: 26,
      y: 80,
      title: 'Microcosmos Botánico',
      detail: 'Más de 40 especies exactas de hierbas, mariposas, caracoles y lagartijas ocultas a ras del suelo.'
    }
  ],
  'art-13': [
    {
      x: 50,
      y: 32,
      title: 'Halo de Querubines en Ámbar',
      detail: 'Decenas de rostros angélicos se funden sutilmente dentro del propio resplandor dorado celestial.'
    },
    {
      x: 48,
      y: 58,
      title: 'Volumen Escultórico Blanco',
      detail: 'Zurbarán modela la túnica como si fuese una talla policromada suspendida en el aire.'
    },
    {
      x: 32,
      y: 84,
      title: 'Símbolos de las Letanías',
      detail: 'En el paisaje inferior asoman la torre de David, el ciprés y el espejo sin mancha.'
    }
  ],
  'art-14': [
    {
      x: 46,
      y: 46,
      title: 'Armadura en Estuco Dorado',
      detail: 'La empuñadura, espuelas y arneses sobresalen en relieve físico sobre la tabla gótica.'
    },
    {
      x: 35,
      y: 76,
      title: 'El Dragón y la Cueva de Huesos',
      detail: 'Martorell combina alas de murciélago, escamas reptilianas y cráneos esparcidos con minucioso realismo.'
    },
    {
      x: 74,
      y: 28,
      title: 'La Princesa y el Castillo',
      detail: 'Con traje cortesano carmesí y armiño, mientras sus padres contemplan el combate desde las almenas.'
    }
  ],
  'art-15': [
    {
      x: 50,
      y: 24,
      title: 'Ojos Abiertos: Christus Triumphans',
      detail: 'En el Románico Cristo vence a la muerte erguido y sereno, sin signos de agonía física.'
    },
    {
      x: 50,
      y: 56,
      title: 'Túnica de Seda de Almería',
      detail: 'Los medallones rojos y azules imitan preciados tejidos islámicos que llegaban a las catedrales catalanas.'
    },
    {
      x: 24,
      y: 38,
      title: 'Policromía Original al Temple',
      detail: 'Conserva extraordinariamente los pigmentos del siglo XII sobre madera de ciprés.'
    }
  ]
};
