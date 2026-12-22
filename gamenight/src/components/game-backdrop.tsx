import { gameColor } from '@/lib/game-colors';

/** Flat colour behind each game, matching its tile on the home screen. */
export function GameBackdrop({ slug }: { slug: string }) {
  return <div aria-hidden className="game-backdrop" style={{ background: gameColor(slug).bg }} />;
}
