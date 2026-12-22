
export type Game = {
  id: string;
  slug: string;
  title: string;
  description: string;
  playerCount: string;
  duration: string;
  image_id: string;
  minPlayers: number;
  howToPlay: {
    title: string;
    description: string;
    rules: string[];
    objective: string;
  };
};

export const GAMES: Game[] = [
  {
    id: '1',
    slug: 'spotlight',
    title: 'Spotlight',
    description: 'Guess the word on your head from your friends\' clues.',
    playerCount: '2-12',
    duration: '5-15 min',
    image_id: 'spotlight',
    minPlayers: 2,
    howToPlay: {
      title: "How to Play Spotlight",
      description: "A fast-paced guessing game where your friends are your only lifeline.",
      objective: "Guess as many words as you can before the timer runs out.",
      rules: [
        "On your turn, hold the device to your forehead without looking at the screen.",
        "A word will appear. Your friends will shout clues to help you guess it.",
        "Guess it and a friend taps Got it. You score a point and get the next word.",
        "Stuck? Tap Pass to skip it. You won't score a point.",
        "The player with the most points at the end of all rounds wins!",
      ],
    }
  },
  {
    id: '9',
    slug: 'the-impostor',
    title: 'The Impostor',
    description: 'Find the player with the different secret word in this voting-based deduction game.',
    playerCount: '3-10',
    duration: '15-25 min',
    image_id: 'the-impostor',
    minPlayers: 3,
     howToPlay: {
      title: "How to Play The Impostor",
      description: "A game of subtle differences and careful words.",
      objective: "Civilians must identify and vote out The Impostor. The Impostor must blend in and survive the vote.",
      rules: [
        "At the start, one player is secretly assigned the role of 'The Impostor' and given a slightly different word than everyone else ('Civilians').",
        "Players take turns giving a one-word clue about their secret word.",
        "After all clues are given, the group discusses who they think The Impostor is based on the clues.",
        "Everyone votes. The player with the most votes is eliminated.",
        "If The Impostor is eliminated, the Civilians win. If a Civilian is eliminated, The Impostor wins!",
      ],
    }
  },
  {
    id: '12',
    slug: 'link-up',
    title: 'Link Up',
    description: 'Connect the words in a chain of creative associations. A race for the wittiest minds.',
    playerCount: '2-8',
    duration: '10-20 min',
    image_id: 'link-up',
    minPlayers: 2,
    howToPlay: {
      title: "How to Play Link Up",
      description: "A creative party game about connecting seemingly unrelated concepts.",
      objective: "As a team, create a logical chain of word associations to connect the starting word to the ending word in as few links as possible.",
      rules: [
        "The game will provide a 'Start Word' and an 'End Word'.",
        "Your team must brainstorm a chain of words to link the two. Each word must logically connect to the next.",
        "Example: Start='Apple', End='Gravity'. Chain: Apple -> Tree -> Newton -> Gravity.",
        "Once your team agrees on a chain, the host enters it. Shorter chains get more points!",
        "The team with the most points after all rounds wins the game.",
      ],
    }
  },
  {
    id: '8',
    slug: 'the-masquerade',
    title: 'The Masquerade',
    description: 'A game of hidden identities and social deception.',
    playerCount: '5-10',
    duration: '25-35 min',
    image_id: 'the-masquerade',
    minPlayers: 5,
     howToPlay: {
      title: "How to Play The Masquerade",
      description: "A social deduction game where behavior is the biggest clue.",
      objective: "As a Performer, identify the Jester. As the Jester, get voted out by the group to win.",
      rules: [
        "One player is secretly the 'Jester' and has no special rules. All other players are 'Performers' and each receives a secret behavioral quirk (e.g., 'must avoid eye contact').",
        "A discussion topic is revealed. Everyone talks, with Performers trying to follow their quirk and the Jester trying to fake having one.",
        "After the timer ends, the group discusses who they think the Jester is (the one without a real quirk).",
        "Everyone votes. The player with the most votes is revealed.",
        "If the Jester is voted out, the Jester wins alone. If a Performer is voted out, all Performers win as a group!",
      ],
    }
  },
  {
    id: '3',
    slug: 'truth-or-connoisseur',
    title: 'Truth or Connoisseur',
    description: 'Can you tell fact from fiction? A game for the culturally astute.',
    playerCount: '2-10',
    duration: '15-20 min',
    image_id: 'truth-or-connoisseur',
    minPlayers: 2,
     howToPlay: {
      title: "How to Play Truth or Connoisseur",
      description: "Test your knowledge against a series of sophisticated facts and elegant-sounding fictions.",
      objective: "Correctly identify whether each statement presented is 'Truth' (a real fact) or 'Connoisseur' (a plausible-sounding fiction).",
      rules: [
        "On your turn, you will be presented with a statement from a selected category.",
        "You must decide if the statement is a real fact or a clever lie.",
        "Choose 'Truth' if you believe it's true, or 'Connoisseur' if you believe it's false.",
        "You get a point for every correct guess.",
        "The player with the most points at the end of the game is the ultimate Connoisseur!",
      ],
    }
  },
  {
    id: '4',
    slug: 'lightning-round',
    title: 'Lightning Round',
    description: 'Fast-paced trivia for quick thinkers.',
    playerCount: '2-10',
    duration: '5-10 min',
    image_id: 'lightning-round',
    minPlayers: 2,
     howToPlay: {
      title: "How to Play Lightning Round",
      description: "A rapid-fire trivia game where speed and knowledge are key.",
      objective: "Answer as many questions correctly as possible.",
      rules: [
        "Players take turns answering a series of trivia questions.",
        "On your turn, the host (or designated question-reader) will read a question aloud.",
        "The host then determines if the answer was correct or incorrect.",
        "Each correct answer scores a point.",
        "The player with the highest score at the end wins the game.",
      ],
    }
  },
  {
    id: '5',
    slug: 'mystery-portrait',
    title: 'Mystery Portrait',
    description: 'Guess the famous figure based on a series of clues.',
    playerCount: '2-8',
    duration: '20-30 min',
    image_id: 'mystery-portrait',
    minPlayers: 2,
     howToPlay: {
      title: "How to Play Mystery Portrait",
      description: "A guessing game of historical figures and notable personalities.",
      objective: "Be the first player to correctly guess the identity of the Mystery Portrait.",
      rules: [
        "A round begins with a hidden famous person. Clues are revealed one by one.",
        "Any player can try to guess the identity at any time.",
        "If you guess correctly, you win the round and score points. The fewer clues revealed, the more points you get!",
        "If you guess incorrectly, the turn passes to the next player.",
        "The player with the most points after all rounds is the master historian!",
      ],
    }
  },
  {
    id: '7',
    slug: 'against-time',
    title: 'Against Time',
    description: 'Beat the clock in this fast-paced challenge game.',
    playerCount: '2-10',
    duration: '10-15 min',
    image_id: 'against-time',
    minPlayers: 2,
     howToPlay: {
      title: "How to Play Against Time",
      description: "A high-pressure elimination game where every second counts.",
      objective: "Be the last player standing by completing challenges before the timer runs out.",
      rules: [
        "Each round, a timer is set. The timer gets shorter each subsequent round!",
        "Players take turns performing a fun, physical challenge (e.g., 'Balance a spoon on your nose for 5 seconds').",
        "If a player succeeds, their turn ends and the next player is up. The timer does not reset.",
        "If a player fails, they must retry. The clock keeps ticking!",
        "When the timer runs out, the player whose turn it is gets eliminated. The last player remaining wins!",
      ],
    }
  },
  {
    id: '11',
    slug: 'the-heist',
    title: 'The Heist',
    description: 'One plan, one shot. Pull off a silly living-room robbery together.',
    playerCount: '3-10',
    duration: '10-15 min',
    image_id: 'the-heist',
    minPlayers: 3,
    howToPlay: {
      title: 'How to Play The Heist',
      description: 'A co-operative challenge acted out around the room.',
      objective: 'Complete the job before the clock runs out.',
      rules: [
        'Pick a difficulty and read the briefing aloud.',
        'Agree on a plan and give everyone a part.',
        'Start the timer and pull off the job.',
        'The group decides whether the job was done.',
      ],
    },
  },
];
