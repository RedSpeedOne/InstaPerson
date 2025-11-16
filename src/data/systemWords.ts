/**
 * System vocabulary - base word list loaded on first app initialization
 * 
 * To add new system words:
 * 1. Add a new entry to the array below
 * 2. Follow the format: { term, displayForm, definition, sentenceTemplate }
 * 3. Use # as placeholder in sentenceTemplate where the word should appear
 * 4. Save this file and refresh the app
 * 
 * Note: System words cannot be edited from UI, but users can copy them to their own collection
 */

export interface SystemWord {
  term: string // base form (dictionary form)
  displayForm: string // form used in sentence (can be different, e.g., "running" for "run")
  definition: string // Polish translation
  sentenceTemplate: string // English sentence with # placeholder
}

export const systemWords: SystemWord[] = [
  {
    term: 'run',
    displayForm: 'running',
    definition: 'biegać',
    sentenceTemplate: 'He is # in the park.',
  },
  {
    term: 'eat',
    displayForm: 'eating',
    definition: 'jeść',
    sentenceTemplate: 'She is # dinner right now.',
  },
  {
    term: 'study',
    displayForm: 'studying',
    definition: 'uczyć się',
    sentenceTemplate: 'I am # for my English exam.',
  },
  {
    term: 'write',
    displayForm: 'writing',
    definition: 'pisać',
    sentenceTemplate: 'They are # a letter to their friend.',
  },
  {
    term: 'read',
    displayForm: 'reading',
    definition: 'czytać',
    sentenceTemplate: 'My brother is # a book about history.',
  },
  {
    term: 'sleep',
    displayForm: 'sleeping',
    definition: 'spać',
    sentenceTemplate: 'The baby is # peacefully.',
  },
  {
    term: 'play',
    displayForm: 'playing',
    definition: 'grać, bawić się',
    sentenceTemplate: 'Children are # in the garden.',
  },
  {
    term: 'work',
    displayForm: 'working',
    definition: 'pracować',
    sentenceTemplate: 'She is # from home today.',
  },
  {
    term: 'watch',
    displayForm: 'watching',
    definition: 'oglądać',
    sentenceTemplate: 'We are # a movie tonight.',
  },
  {
    term: 'listen',
    displayForm: 'listening',
    definition: 'słuchać',
    sentenceTemplate: 'He is # to music on his headphones.',
  },
  {
    term: 'speak',
    displayForm: 'speaking',
    definition: 'mówić',
    sentenceTemplate: 'I am # English with my teacher.',
  },
  {
    term: 'cook',
    displayForm: 'cooking',
    definition: 'gotować',
    sentenceTemplate: 'Mom is # pasta for lunch.',
  },
  {
    term: 'drive',
    displayForm: 'driving',
    definition: 'prowadzić (samochód)',
    sentenceTemplate: 'Dad is # to work every morning.',
  },
  {
    term: 'swim',
    displayForm: 'swimming',
    definition: 'pływać',
    sentenceTemplate: 'They are # in the pool.',
  },
  {
    term: 'dance',
    displayForm: 'dancing',
    definition: 'tańczyć',
    sentenceTemplate: 'She is # at the party.',
  },
  {
    term: 'sing',
    displayForm: 'singing',
    definition: 'śpiewać',
    sentenceTemplate: 'The choir is # a beautiful song.',
  },
  {
    term: 'walk',
    displayForm: 'walking',
    definition: 'chodzić, spacerować',
    sentenceTemplate: 'We are # to school together.',
  },
  {
    term: 'talk',
    displayForm: 'talking',
    definition: 'rozmawiać',
    sentenceTemplate: 'They are # about their weekend plans.',
  },
  {
    term: 'think',
    displayForm: 'thinking',
    definition: 'myśleć',
    sentenceTemplate: 'I am # about my future career.',
  },
  {
    term: 'learn',
    displayForm: 'learning',
    definition: 'uczyć się',
    sentenceTemplate: 'We are # new vocabulary every day.',
  },
  {
    term: 'teach',
    displayForm: 'teaching',
    definition: 'uczyć (kogoś)',
    sentenceTemplate: 'She is # math at the local school.',
  },
  {
    term: 'help',
    displayForm: 'helping',
    definition: 'pomagać',
    sentenceTemplate: 'He is # his sister with homework.',
  },
  {
    term: 'clean',
    displayForm: 'cleaning',
    definition: 'sprzątać',
    sentenceTemplate: 'I am # my room this afternoon.',
  },
  {
    term: 'buy',
    displayForm: 'buying',
    definition: 'kupować',
    sentenceTemplate: 'They are # groceries at the supermarket.',
  },
  {
    term: 'sell',
    displayForm: 'selling',
    definition: 'sprzedawać',
    sentenceTemplate: 'He is # his old bicycle online.',
  },
  {
    term: 'wait',
    displayForm: 'waiting',
    definition: 'czekać',
    sentenceTemplate: 'We are # for the bus at the stop.',
  },
  {
    term: 'try',
    displayForm: 'trying',
    definition: 'próbować',
    sentenceTemplate: 'She is # to solve the puzzle.',
  },
  {
    term: 'fly',
    displayForm: 'flying',
    definition: 'latać',
    sentenceTemplate: 'The birds are # south for winter.',
  },
  {
    term: 'sit',
    displayForm: 'sitting',
    definition: 'siedzieć',
    sentenceTemplate: 'He is # on the bench in the park.',
  },
  {
    term: 'stand',
    displayForm: 'standing',
    definition: 'stać',
    sentenceTemplate: 'She is # by the door waiting.',
  },
]
