export interface ArtworkCuratorialSheet {
  inventoryNumber: string;
  cartelaCode: string;
  technique: string;
  dimensions: string;
  provenance: string;
  acquisition: string;
}

export const ARTWORK_CURATORIAL_SHEETS: Record<string, ArtworkCuratorialSheet> = {
  'art-0': {
    inventoryNumber: 'MNAC 015966-000',
    cartelaCode: '101',
    technique: 'Pintura al fresco traspasada a lienzo (azul de aerinita y tierras naturales)',
    dimensions: '620 × 360 × 180 cm',
    provenance: 'Ábside central de la iglesia de Sant Climent de Taüll (Vall de Boí, Alta Ribagorça)',
    acquisition: 'Campaña de salvamento de la Junta de Museus, 1919–1923'
  },
  'art-1': {
    inventoryNumber: 'MNAC 010903-000',
    cartelaCode: '201',
    technique: 'Óleo sobre lienzo',
    dimensions: '46,5 × 56 cm',
    provenance: 'París / Barcelona · Colección particular Lluís Plandiura',
    acquisition: 'Adquisición de la Colección Plandiura, 1932'
  },
  'art-2': {
    inventoryNumber: 'MNAC 010895-000',
    cartelaCode: '202',
    technique: 'Óleo sobre lienzo',
    dimensions: '50 × 65 cm',
    provenance: 'París (etapa del Moulin de la Galette, Montmartre)',
    acquisition: 'Adquisición de la Junta de Museus, 1907'
  },
  'art-3': {
    inventoryNumber: 'MNAC 024140-000',
    cartelaCode: '104',
    technique: 'Temple, relieves de estuco y dorado con hoja de oro sobre tabla',
    dimensions: '250 × 193 cm',
    provenance: 'Gremio de Curtidores · Convento de Sant Agustí Vell, Barcelona',
    acquisition: 'Depósito de la Reial Acadèmia Catalana de Belles Arts de Sant Jordi, 1927'
  },
  'art-4': {
    inventoryNumber: 'MNAC 010698-000',
    cartelaCode: '205',
    technique: 'Óleo sobre tabla (tableautin)',
    dimensions: '60 × 93,5 cm',
    provenance: 'Roma / París · Galería Goupil',
    acquisition: 'Suscripción popular y aportación institucional, 1922'
  },
  'art-5': {
    inventoryNumber: 'MNAC 064993-000',
    cartelaCode: '108',
    technique: 'Óleo sobre lienzo',
    dimensions: '35,5 × 52 cm',
    provenance: 'Sevilla · Colección Gil de Bernabé / Legado Cambó',
    acquisition: 'Legado Francesc Cambó, 1949'
  },
  'art-6': {
    inventoryNumber: 'MNAC 010908-000',
    cartelaCode: '206',
    technique: 'Óleo sobre lienzo de gran formato',
    dimensions: '298 × 470,5 cm',
    provenance: 'Exposición Nacional de Bellas Artes de Madrid (Medalla de Primera Clase, 1904)',
    acquisition: 'Depósito estatal / Colección Arte Moderno'
  },
  'art-7': {
    inventoryNumber: 'MNAC 010397-000',
    cartelaCode: '203',
    technique: 'Óleo sobre lienzo',
    dimensions: '51 × 66 cm',
    provenance: 'Montmartre, París',
    acquisition: 'Adquisición en la Primera Exposición General de Bellas Artes de Barcelona, 1891'
  },
  'art-8': {
    inventoryNumber: 'MNAC 005083-000',
    cartelaCode: '107',
    technique: 'Óleo sobre lienzo',
    dimensions: '116 × 91,8 cm',
    provenance: 'Toledo · Colección José Cañaveral / Colección Lluís Plandiura',
    acquisition: 'Adquisición de la Colección Plandiura, 1932'
  },
  'art-9': {
    inventoryNumber: 'MNAC 015784-000',
    cartelaCode: '102',
    technique: 'Temple sobre madera de álamo con corladura y restos de estuco',
    dimensions: '92 × 157 × 6,5 cm',
    provenance: 'Iglesia de Santa Maria d’Avià (Berguedà)',
    acquisition: 'Adquisición de la Junta de Museus, 1903'
  },
  'art-10': {
    inventoryNumber: 'MNAC 004096-000',
    cartelaCode: '207',
    technique: 'Óleo sobre lienzo',
    dimensions: '66 × 54 cm',
    provenance: 'Estudio de la calle Comerç, Barcelona',
    acquisition: 'Adquisición de la Junta de Museus, 1920'
  },
  'art-11': {
    inventoryNumber: 'MNAC 010861-000',
    cartelaCode: '208',
    technique: 'Talla directa y pulido sobre mármol blanco de Carrara',
    dimensions: '76 × 67 × 68 cm',
    provenance: 'V Exposición Internacional de Arte de Barcelona (Premio de Honor, 1907)',
    acquisition: 'Adquisición del Ayuntamiento de Barcelona, 1909'
  },
  'art-12': {
    inventoryNumber: 'MNAC 015872-000',
    cartelaCode: '105',
    technique: 'Óleo y temple graso sobre tabla de roble',
    dimensions: '175 × 189 cm',
    provenance: 'Capilla privada del arcediano Lluís Desplà · Catedral de Barcelona',
    acquisition: 'Colección capitular / Referencia histórica del Gótico Hispanoflamenco'
  },
  'art-13': {
    inventoryNumber: 'MNAC 065578-000',
    cartelaCode: '109',
    technique: 'Óleo sobre lienzo',
    dimensions: '252 × 170 cm',
    provenance: 'Sevilla · Colección Marqués de Salamanca',
    acquisition: 'Adquisición del Ayuntamiento de Barcelona, 1956'
  },
  'art-14': {
    inventoryNumber: 'MNAC 064042-000',
    cartelaCode: '106',
    technique: 'Temple y óleo con relieves de estuco dorado sobre tabla',
    dimensions: '142,5 × 97 cm',
    provenance: 'Capilla del Palau de la Generalitat de Catalunya (atribuido)',
    acquisition: 'Colección de Arte Gótico Catalán'
  },
  'art-15': {
    inventoryNumber: 'MNAC 015937-000',
    cartelaCode: '103',
    technique: 'Madera de ciprés tallada y policromada al temple',
    dimensions: '94 × 96 × 17 cm',
    provenance: 'Comarca de la Garrotxa · Colección Enric Batlló',
    acquisition: 'Donación de Enric Batlló a la Diputación de Barcelona, 1914'
  }
};
