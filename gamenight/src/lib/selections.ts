
export type Selection = {
  id: string;
  slug: string;
  title: string;
  description: string;
  gameCount: number;
  duration: string;
  image_id: string;
  games: string[]; // Array of game slugs
};

export const SELECTIONS: Selection[] = [
  {
    id: '1',
    slug: 'quick-fire',
    title: 'Quick-Fire',
    description: 'A fast-paced collection of our quickest games. Perfect for when you\'re short on time but big on competition.',
    gameCount: 3,
    duration: '20-30 min',
    image_id: 'series-quick-fire',
    games: ['lightning-round', 'the-impostor', 'against-time'],
  },
  {
    id: '2',
    slug: 'master-deducer',
    title: 'Master Deducer',
    description: 'Put your detective skills to the test. A series of games rewarding cleverness, deduction, and deception.',
    gameCount: 4,
    duration: '60-75 min',
    image_id: 'series-deducer',
    games: ['spotlight', 'the-impostor', 'truth-or-connoisseur', 'mystery-portrait'],
  },
  {
    id: '3',
    slug: 'co-op-challenge',
    title: 'Co-Op Challenge',
    description: 'Work together to beat these collaborative games. Communication and teamwork are the keys to victory.',
    gameCount: 2,
    duration: '45-60 min',
    image_id: 'series-co-op',
    games: ['link-up', 'the-masquerade'],
  },
];
