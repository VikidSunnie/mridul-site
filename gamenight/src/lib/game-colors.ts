const COLORS: Record<string, { bg: string; ink: string }> = {
  spotlight: { bg: '#FFC82E', ink: '#2B1D00' },
  'the-impostor': { bg: '#E5383B', ink: '#FFFFFF' },
  'link-up': { bg: '#0A6CFF', ink: '#FFFFFF' },
  'the-masquerade': { bg: '#7A3FF2', ink: '#FFFFFF' },
  'truth-or-connoisseur': { bg: '#0F8F6B', ink: '#FFFFFF' },
  'lightning-round': { bg: '#FF7A1A', ink: '#2B1000' },
  'mystery-portrait': { bg: '#1E2A5A', ink: '#FFFFFF' },
  'against-time': { bg: '#E83E8C', ink: '#FFFFFF' },
  'the-heist': { bg: '#23262B', ink: '#FFFFFF' },
};
export const gameColor = (slug: string) => COLORS[slug] ?? { bg: '#23262B', ink: '#FFFFFF' };
