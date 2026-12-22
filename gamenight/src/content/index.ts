/**
 * Built-in content for the demo. Every game draws from these packs, so the app
 * needs no server, account or AI key. To bring AI generation back, replace a
 * function body here with a call to your own API and keep the return type.
 */

const shuffle = <T,>(list: readonly T[]): T[] => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Hands out every item once before repeating, so replays stay fresh. */
const decks = new Map<string, unknown[]>();
function draw<T>(key: string, source: readonly T[], count: number): T[] {
  const out: T[] = [];
  while (out.length < count && source.length) {
    let deck = decks.get(key) as T[] | undefined;
    if (!deck?.length) deck = shuffle(source);
    out.push(deck.pop() as T);
    decks.set(key, deck);
  }
  return out;
}

/* ---------- Lightning Round ---------- */
export type GenerateLightningRoundQuestionsOutput = { questions: { question: string; answer: string; topic: string }[] };

const QUESTIONS: Record<string, [string, string][]> = {
  'Fine Arts': [
    ['Who painted The Starry Night?', 'Vincent van Gogh'], ['Which museum is home to the Mona Lisa?', 'The Louvre'],
    ['Which movement is Salvador Dalí best known for?', 'Surrealism'], ['Who sculpted the marble David in Florence?', 'Michelangelo'],
    ['Which Mexican painter is famous for her self-portraits?', 'Frida Kahlo'], ['Who painted Girl with a Pearl Earring?', 'Johannes Vermeer'],
  ],
  'Classical Music': [
    ['Who composed the Four Seasons violin concertos?', 'Antonio Vivaldi'], ['How many symphonies did Beethoven complete?', 'Nine'],
    ['Which instrument has 88 keys?', 'The piano'], ['Who wrote the ballet Swan Lake?', 'Tchaikovsky'],
    ['Which composer wrote The Magic Flute?', 'Mozart'], ['What is the highest standard female singing voice?', 'Soprano'],
  ],
  'World Cuisine': [
    ['Which country does paella come from?', 'Spain'], ['What is the main ingredient in hummus?', 'Chickpeas'],
    ['Which spice is made from crocus flowers?', 'Saffron'], ['Which Indian state is dhokla from?', 'Gujarat'],
    ['What is tofu made from?', 'Soybeans'], ['Which nut is used in traditional pesto alla genovese?', 'Pine nuts'],
  ],
  'Architectural Marvels': [
    ['In which city is the Taj Mahal?', 'Agra'], ['Who designed the Sagrada Família?', 'Antoni Gaudí'],
    ['Which is the tallest building in Dubai?', 'Burj Khalifa'], ['In which country is Machu Picchu?', 'Peru'],
    ['Which Italian city has a famous leaning tower?', 'Pisa'], ['Which city has the Sydney Opera House?', 'Sydney'],
  ],
  'Literary Classics': [
    ['Who wrote Pride and Prejudice?', 'Jane Austen'], ['Who wrote War and Peace?', 'Leo Tolstoy'],
    ['Which detective lives at 221B Baker Street?', 'Sherlock Holmes'], ['Who wrote One Hundred Years of Solitude?', 'Gabriel García Márquez'],
    ['In Moby-Dick, what kind of animal is Moby Dick?', 'A whale'], ['Who wrote The Metamorphosis?', 'Franz Kafka'],
  ],
  'Cultural Traditions': [
    ['Which Indian festival is known as the festival of lights?', 'Diwali'], ['Which dance comes from Buenos Aires?', 'Tango'],
    ['What is the Japanese art of paper folding called?', 'Origami'], ['Which nine-night festival is celebrated with garba?', 'Navratri'],
    ['Which country celebrates Día de los Muertos?', 'Mexico'], ['What is a traditional Scottish pleated garment called?', 'A kilt'],
  ],
  'Pop Culture': [
    ['Which band sang Bohemian Rhapsody?', 'Queen'], ['In Friends, what is the name of the coffee shop?', 'Central Perk'],
    ['Which film won the 2020 Best Picture Oscar?', 'Parasite'], ['What colour pill does Neo take in The Matrix?', 'Red'],
    ['Which singer released the album 1989?', 'Taylor Swift'], ['Which film has the song Naatu Naatu?', 'RRR'],
  ],
  Science: [
    ['Which planet is closest to the Sun?', 'Mercury'], ['What is the chemical symbol for gold?', 'Au'],
    ['How many bones does an adult human have?', '206'], ['Which gas do plants take in for photosynthesis?', 'Carbon dioxide'],
    ['What is the largest organ of the human body?', 'The skin'], ['What force keeps the planets in orbit?', 'Gravity'],
  ],
  History: [
    ['In which year did India become independent?', '1947'], ['In which year did humans first land on the Moon?', '1969'],
    ['In which year did the Berlin Wall fall?', '1989'], ['Which empire was ruled by Akbar?', 'The Mughal Empire'],
    ['Which ship sank on its first voyage in 1912?', 'Titanic'], ['Who was the first President of the United States?', 'George Washington'],
  ],
  Geography: [
    ['What is the capital of Australia?', 'Canberra'], ['Which is the largest ocean?', 'The Pacific'],
    ['Which country has the most islands?', 'Sweden'], ['What is the capital of Canada?', 'Ottawa'],
    ['Which is the smallest country in the world?', 'Vatican City'], ['Which river flows through Paris?', 'The Seine'],
  ],
};

export async function generateLightningRoundQuestions(input: { topics: string[]; numberOfQuestions: number }): Promise<GenerateLightningRoundQuestionsOutput> {
  const pool = input.topics.flatMap((topic) => (QUESTIONS[topic] ?? []).map(([question, answer]) => ({ question, answer, topic })));
  const source = pool.length ? pool : Object.entries(QUESTIONS).flatMap(([topic, qs]) => qs.map(([question, answer]) => ({ question, answer, topic })));
  return { questions: draw(`q:${[...input.topics].sort().join()}`, source, Math.min(input.numberOfQuestions, source.length)) };
}

/* ---------- Spotlight ---------- */
const SPOTLIGHT: Record<string, string[]> = {
  Animals: ['Penguin', 'Elephant', 'Octopus', 'Peacock', 'Kangaroo', 'Crocodile'],
  Food: ['Samosa', 'Pizza', 'Mango', 'Popcorn', 'Ice cream', 'Noodles'],
  Places: ['Airport', 'Beach', 'Cinema', 'Library', 'Mount Everest', 'Paris'],
  Things: ['Umbrella', 'Headphones', 'Guitar', 'Ladder', 'Passport', 'Toothbrush'],
  Actions: ['Swimming', 'Sneezing', 'Parallel parking', 'Taking a selfie', 'Tying shoelaces', 'Ironing'],
};
export async function spotlightWords(input: { numberOfQuestions: number }): Promise<GenerateLightningRoundQuestionsOutput> {
  const source = Object.entries(SPOTLIGHT).flatMap(([topic, words]) => words.map((w) => ({ question: w, answer: w, topic })));
  return { questions: draw('spotlight', source, input.numberOfQuestions) };
}

/* ---------- The Impostor ---------- */
export type GenerateImpostorWordSetsOutput = { majorityWord: string; impostorWord: string };
const PAIRS: Record<string, [string, string][]> = {
  'Famous landmarks': [['Taj Mahal', 'Red Fort'], ['Eiffel Tower', 'Big Ben'], ['Colosseum', 'Parthenon'], ['Statue of Liberty', 'Christ the Redeemer']],
  'Food and drink': [['Coffee', 'Tea'], ['Samosa', 'Kachori'], ['Pizza', 'Garlic bread'], ['Ice cream', 'Frozen yoghurt']],
  'At the movies': [['Popcorn', 'Nachos'], ['Superhero', 'Villain'], ['Trailer', 'Teaser'], ['Comedy', 'Romance']],
  'On the road': [['Car', 'Taxi'], ['Motorbike', 'Scooter'], ['Airport', 'Railway station'], ['Map', 'Satnav']],
  'Around the house': [['Sofa', 'Armchair'], ['Fridge', 'Freezer'], ['Shower', 'Bathtub'], ['Pillow', 'Cushion']],
};
export const IMPOSTOR_TOPICS = Object.keys(PAIRS);
export async function generateImpostorWordSets(input: { topic: string }): Promise<GenerateImpostorWordSetsOutput> {
  const [pair] = draw(`imp:${input.topic}`, PAIRS[input.topic] ?? Object.values(PAIRS).flat(), 1);
  const [a, b] = shuffle(pair);
  return { majorityWord: a, impostorWord: b };
}

/* ---------- Link Up ---------- */
export type GenerateLinkUpChainOutput = { startWord: string; endWord: string; exampleChain: string[] };
const CHAINS: Record<'easy' | 'medium' | 'hard', string[][]> = {
  easy: [['Apple', 'Tree', 'Forest'], ['Rain', 'Umbrella', 'Beach'], ['Milk', 'Cow', 'Farm'], ['Moon', 'Night', 'Sleep'], ['Bread', 'Butter', 'Knife'], ['Football', 'Goal', 'Net']],
  medium: [['Coffee', 'Morning', 'Alarm', 'Fire'], ['Honey', 'Bee', 'Flower', 'Wedding'], ['Snow', 'Mountain', 'Echo', 'Voice'], ['Clock', 'Time', 'Travel', 'Suitcase'], ['Piano', 'Keys', 'Door', 'House']],
  hard: [['Salt', 'Sea', 'Ship', 'Captain', 'Cricket'], ['Penguin', 'Ice', 'Cube', 'Dice', 'Casino'], ['Pencil', 'Wood', 'Tree', 'Family', 'Photo'], ['Chess', 'Queen', 'Crown', 'Tooth', 'Dentist']],
};
export async function generateLinkUpChain(input: { topic?: string; difficulty: 'easy' | 'medium' | 'hard' }): Promise<GenerateLinkUpChainOutput> {
  const [chain] = draw(`chain:${input.difficulty}`, CHAINS[input.difficulty], 1);
  return { startWord: chain[0], endWord: chain[chain.length - 1], exampleChain: chain };
}

/* ---------- The Masquerade ---------- */
export type CreateMasqueradeQuirksOutput = { quirks: { quirk: string; description: string }[] };
const QUIRKS: [string, string][] = [
  ['Answer with a question', 'Whenever someone speaks to you, reply with a question.'],
  ['Touch your ear', 'Touch your ear each time you start talking.'],
  ['Food comparisons', 'Work a food into every other sentence.'],
  ['Repeat the last word', 'Begin by repeating the last word the previous person said.'],
  ['Secret agent', 'Glance over your shoulder before you share an opinion.'],
  ['Weather reporter', 'Mention the weather whenever you can.'],
  ['Slow nodder', 'Nod slowly for as long as anyone else is talking.'],
  ['Everything is brilliant', 'Call at least one thing brilliant every time you speak.'],
  ['Finger counter', 'Count your points on your fingers, even when there is only one.'],
  ['Storyteller', 'Start your answers with "That reminds me".'],
  ['Never say yes', 'Agree with people, but never use the word yes.'],
  ['Whisperer', 'Say the last word of each sentence in a whisper.'],
];
export async function createMasqueradeQuirks(input: { count: number; existingQuirks: string[] }): Promise<CreateMasqueradeQuirksOutput> {
  const free = QUIRKS.filter(([q]) => !input.existingQuirks.includes(q));
  return { quirks: shuffle(free).slice(0, input.count).map(([quirk, description]) => ({ quirk, description })) };
}

/* ---------- Truth or Connoisseur ---------- */
export type CurateTruthOrConnoisseurFactsOutput = { fact: string; isTrue: boolean; topic: string }[];
const FACTS: Record<string, [string, boolean][]> = {
  'Art History': [['Leonardo da Vinci was left-handed.', true], ['The Mona Lisa was stolen from the Louvre in 1911.', true], ['Claude Monet painted Impression, Sunrise.', true], ['Pablo Picasso was born in France.', false]],
  'World Cinema': [['Satyajit Ray received an honorary Academy Award.', true], ['Seven Samurai was directed by Akira Kurosawa.', true], ['Metropolis (1927) was an Italian film.', false], ['Charlie Chaplin was born in London.', true]],
  'Literary Classics': [['Mary Shelley wrote Frankenstein.', true], ['In the novel, Frankenstein is the name of the monster.', false], ['Rabindranath Tagore won the Nobel Prize in Literature.', true], ['Don Quixote was written by Gabriel García Márquez.', false]],
  'Classical Music': [['Beethoven kept composing after he became deaf.', true], ['Mozart was born in Salzburg.', true], ['Vivaldi was a Catholic priest.', true], ['Bach composed the opera Carmen.', false]],
  'Ancient Civilizations': [['Mohenjo-daro was a city of the Indus Valley Civilisation.', true], ['The Great Pyramid of Giza was built for Tutankhamun.', false], ['The Romans used concrete.', true], ['Machu Picchu was built by the Aztecs.', false]],
  'Scientific Discoveries': [['Alexander Fleming discovered penicillin.', true], ['Marie Curie won Nobel Prizes in two different sciences.', true], ['C. V. Raman won the Nobel Prize in Physics.', true], ['Isaac Newton invented the telescope.', false]],
};
export async function curateTruthOrConnoisseurFacts(input: { topics: string[]; count: number }): Promise<CurateTruthOrConnoisseurFactsOutput> {
  const source = input.topics.flatMap((topic) => (FACTS[topic] ?? []).map(([fact, isTrue]) => ({ fact, isTrue, topic })));
  return draw(`fact:${[...input.topics].sort().join()}`, source, input.count);
}

/* ---------- Mystery Portrait ---------- */
export type CreateMysteryPortraitPersonasOutput = { personas: { name: string; description: string; clues: string[] }[] };
const PERSONAS: Record<string, [string, string, string[]][]> = {
  'Renaissance Artists': [
    ['Leonardo da Vinci', 'Painter, inventor and anatomist from Tuscany.', ['I often wrote my notes from right to left.', 'I sketched flying machines centuries before aeroplanes.', 'I painted The Last Supper.', 'My most famous sitter has a very famous smile.']],
    ['Michelangelo', 'Sculptor and painter who worked in Florence and Rome.', ['I thought of myself as a sculptor first.', 'I spent about four years working on a ceiling.', 'I carved the Pietà.', 'My David stands in Florence.']]],
  'Classical Composers': [
    ['Mozart', 'Austrian composer who began writing music as a small child.', ['I toured Europe as a child.', 'I was born in Salzburg.', 'I left my Requiem unfinished.', 'I wrote The Magic Flute.']],
    ['Beethoven', 'German composer who changed the symphony for good.', ['I was born in Bonn.', 'I moved to Vienna as a young man.', 'I lost my hearing.', 'My Ninth includes the Ode to Joy.']]],
  'Architectural Masters': [
    ['Antoni Gaudí', 'Catalan architect whose buildings look grown, not built.', ['I took my ideas from nature.', 'I loved broken-tile mosaics.', 'I worked mostly in Barcelona.', 'My great basilica took more than a century to build.']],
    ['Zaha Hadid', 'Iraqi-British architect known for sweeping curves.', ['I studied mathematics first.', 'I was born in Baghdad.', 'I was the first woman to win the Pritzker Prize.', 'I designed the London Aquatics Centre.']]],
  'Culinary Legends': [
    ['Julia Child', 'American cook who brought French food to home kitchens.', ['I was very tall.', 'I trained at Le Cordon Bleu in Paris.', 'I had a hit television show in the 1960s.', 'I co-wrote Mastering the Art of French Cooking.']],
    ['Auguste Escoffier', 'French chef who modernised restaurant kitchens.', ['I organised kitchens into brigades.', 'I worked with César Ritz.', 'I ran the kitchen at the Savoy in London.', 'I created Peach Melba.']]],
  'Fashion Pioneers': [
    ['Coco Chanel', 'French designer who made simplicity fashionable.', ['I began by making hats.', 'I made jersey fabric fashionable.', 'I championed the little black dress.', 'My perfume has a number for a name.']],
    ['Christian Dior', 'French designer behind the New Look.', ['I ran an art gallery before I worked in fashion.', 'I was born in Granville, Normandy.', 'My first collection was in 1947.', 'It became known as the New Look.']]],
  'Legendary Scientists': [
    ['Marie Curie', 'Physicist and chemist who studied radioactivity.', ['I was born in Warsaw.', 'I named an element after my home country.', 'I won two Nobel Prizes.', 'I discovered radium.']],
    ['Albert Einstein', 'Physicist who reshaped our idea of space and time.', ['I worked in a patent office.', 'I played the violin.', 'I was offered the presidency of Israel.', 'My best-known equation has an E, an m and a c.']]],
  'Literary Giants': [
    ['William Shakespeare', 'English playwright and poet.', ['I was born in Stratford-upon-Avon.', 'I was also an actor.', 'I wrote 154 sonnets.', 'I wrote Hamlet.']],
    ['Rabindranath Tagore', 'Bengali poet, composer and painter.', ['I started painting late in life.', 'I founded a school at Santiniketan.', 'I won the Nobel Prize in Literature in 1913.', 'I wrote Gitanjali.']]],
};
export async function createMysteryPortraitPersonas(input: { categories: string[]; count: number }): Promise<CreateMysteryPortraitPersonasOutput> {
  const chosen = input.categories.flatMap((c) => PERSONAS[c] ?? []);
  const rest = Object.values(PERSONAS).flat().filter((p) => !chosen.includes(p));
  // One category holds two people, so longer games top up from the others.
  const list = [...shuffle(chosen), ...shuffle(rest)].slice(0, input.count);
  return { personas: list.map(([name, description, clues]) => ({ name, description, clues })) };
}
/** Accepts a surname, and ignores accents and capitals. */
export function isSamePerson(guess: string, name: string): boolean {
  const clean = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z ]/g, '').trim();
  const g = clean(guess), n = clean(name);
  return g === n || (g.length > 3 && g === n.split(' ').pop()) || (g === 'leonardo' && n.startsWith('leonardo'));
}

/* ---------- Against Time ---------- */
export type CurateAgainstTimeChallengeOutput = { challengeText: string; expectedAnswer: string; category: string };
const CHALLENGES: [string, string, string][] = [
  ['Name three things you would find in a fridge.', 'Any three count.', 'Quick thinking'], ['Hum a song until someone guesses it.', 'One correct guess and you are safe.', 'Performance'],
  ['Touch something red.', 'Clothes count.', 'Find it'], ['Say the alphabet backwards from G.', 'G, F, E, D, C, B, A.', 'Quick thinking'],
  ['Name four countries that start with I.', 'India, Italy, Iran, Iraq, Israel, Iceland, Indonesia, Ireland.', 'Quick thinking'], ['Do your best robot walk.', 'Two steps are enough.', 'Performance'],
  ['Hand someone a thing made of paper.', 'A receipt counts.', 'Find it'], ['Name three film sequels.', 'Any three count.', 'Quick thinking'],
  ['Impress the group with an animal noise.', 'The group decides.', 'Performance'], ['Find a coin.', 'Any currency.', 'Find it'],
  ['Name five vegetables.', 'Any five count.', 'Quick thinking'], ['Strike a pose from a famous statue.', 'Hold it for two seconds.', 'Performance'],
  ['Point to north.', 'Check on a phone if there is an argument.', 'Quick thinking'], ['Give someone a sincere compliment.', 'They must agree that it was sincere.', 'Performance'],
];
export async function curateAgainstTimeChallenge(_: { topic: string; difficultyLevel: string }): Promise<CurateAgainstTimeChallengeOutput> {
  const [[challengeText, expectedAnswer, category]] = draw('against-time', CHALLENGES, 1);
  return { challengeText, expectedAnswer, category };
}

/* ---------- The Heist ---------- */
export type DesignTheHeistScenariosOutput = { scenarios: { title: string; description: string; completionCriteria: string }[] };
const HEISTS: Record<string, [string, string, string][]> = {
  easy: [['The Biscuit Job', 'A biscuit sits on a plate in the middle of the room. One guard watches it with their eyes closed.', 'Bring the biscuit back to base without the guard hearing you.'], ['The Remote Control', 'The TV remote is under guard on the sofa.', 'Swap it for another object without being called out.']],
  medium: [['The Silent Vault', 'Three objects must cross the room, hand to hand, in a human chain.', 'All three arrive and nobody speaks.'], ['The Laser Corridor', 'Two players hold their arms out as lasers. The crew must pass through.', 'Everyone gets across without touching an arm.']],
  hard: [['The Double Bluff', 'One of the crew hides a coin while the guard asks each person one question.', 'The guard picks the wrong person.'], ['The Blind Getaway', 'The driver wears a blindfold and must carry a cup of water across the room, guided only by claps.', 'The cup reaches the far side without a spill.']],
};
export async function designTheHeistScenarios(input: { difficultyLevel: 'easy' | 'medium' | 'hard'; numberOfScenarios: number }): Promise<DesignTheHeistScenariosOutput> {
  return { scenarios: draw(`heist:${input.difficultyLevel}`, HEISTS[input.difficultyLevel], input.numberOfScenarios).map(([title, description, completionCriteria]) => ({ title, description, completionCriteria })) };
}
