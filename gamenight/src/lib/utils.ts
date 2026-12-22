
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Game } from "./games";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateRandomPlaylist(
  maxDuration: number,
  allGames: Game[]
): Game[] {
  // Filter out games that don't have a parsable duration
  const validGames = allGames.filter(game => {
    const duration = parseInt(game.duration.split('-')[0], 10);
    return !isNaN(duration);
  });

  // Shuffle the valid games array
  const shuffled = [...validGames].sort(() => 0.5 - Math.random());

  const playlist: Game[] = [];
  let currentDuration = 0;

  for (const game of shuffled) {
    const gameDuration = parseInt(game.duration.split('-')[0], 10);
    if (currentDuration + gameDuration <= maxDuration) {
      playlist.push(game);
      currentDuration += gameDuration;
    }
  }

  // If the playlist is empty (e.g., maxDuration was too low for any single game),
  // add the shortest game available.
  if (playlist.length === 0 && validGames.length > 0) {
    const shortestGame = validGames.reduce((prev, curr) => {
        const prevDuration = parseInt(prev.duration.split('-')[0], 10);
        const currDuration = parseInt(curr.duration.split('-')[0], 10);
        return prevDuration < currDuration ? prev : curr;
    });
    playlist.push(shortestGame);
  }

  return playlist;
}
