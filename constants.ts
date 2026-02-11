import { Chapter } from './types';

export const CHAPTERS: Chapter[] = [
  {
    id: '1',
    title: 'Bråk & Decimaler',
    color: 'bg-fun-pink',
    icon: '🍰',
    description: 'Lär dig om delar av en helhet, bråkform och decimalform.',
    topics: ['Täljare & Nämnare', 'Bråk till Decimal', 'Avrundning', 'Platsvärde']
  },
  {
    id: '2',
    title: 'De fyra räknesätten',
    color: 'bg-fun-blue',
    icon: '➗',
    description: 'Addition, subtraktion, multiplikation och division.',
    topics: ['Termer', 'Prioritering', 'Jämföra tal', 'Överslagsräkning']
  },
  {
    id: '3',
    title: 'Tid & Diagram',
    color: 'bg-fun-yellow',
    icon: '📊',
    description: 'Klockan, koordinatsystem och statistik.',
    topics: ['Tidsenheter', 'Koordinatsystem', 'Lägesmått', 'Diagram']
  },
  {
    id: '4',
    title: 'Stora tal & Uppställning',
    color: 'bg-fun-green',
    icon: '🧮',
    description: 'Räkna med uppställning och multiplikation med 10, 100, 1000.',
    topics: ['Uppställning', '10-potenser', 'Decimaler i kolumn']
  },
  {
    id: '5',
    title: 'Geometri',
    color: 'bg-indigo-300',
    icon: '📐',
    description: 'Längd, skala, vinklar, area och omkrets.',
    topics: ['Längdenheter', 'Area & Omkrets', 'Vinklar', 'Skala']
  },
  {
    id: '6',
    title: 'Mått & Vikt',
    color: 'bg-orange-300',
    icon: '⚖️',
    description: 'Volym, vikt och mer avrundning.',
    topics: ['Volymenheter', 'Viktenheter', 'Avrundningsregler']
  }
];

export const INITIAL_SETTINGS = {
  dyslexiaFont: false,
  highContrast: false,
  ttsEnabled: false,
};
