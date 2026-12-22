
'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Trophy, Repeat, Home } from 'lucide-react';
import { CrownIcon } from '@/components/icons/crown-icon';
import { WinnerConfetti } from '@/components/winner-confetti';

function TournamentEndContent() {
  const searchParams = useSearchParams();
  const scoresParam = searchParams.get('scores');
  let scores: Record<string, number> = {};
  try {
    scores = scoresParam ? JSON.parse(scoresParam) : {};
  } catch (error) {
    console.error("Failed to parse scores from URL", error);
  }

  const sortedScores = Object.entries(scores).sort((a: [string, any], b: [string, any]) => b[1] - a[1]);
  
  const winners: string[] = [];
  if (sortedScores.length > 0) {
    const topScore = sortedScores[0][1];
    if (topScore > 0) {
        sortedScores.forEach(([player, score]) => {
          if (score === topScore) {
            winners.push(player);
          }
        });
    }
  }

  return (
    <main className="container mx-auto px-4 py-12 flex flex-col items-center justify-center min-h-screen text-center">
      <WinnerConfetti />
      <div className="max-w-2xl w-full">
        <div className="mb-8">
            <Trophy className="w-24 h-24 mx-auto text-amber-400 drop-shadow-lg" />
            <h1 className="font-headline text-5xl md:text-7xl text-primary tracking-tight mt-4">
                Tournament Complete!
            </h1>
        </div>

        <Card className="bg-background/80 backdrop-blur-sm shadow-2xl">
          <CardHeader>
            <CardTitle className="text-3xl font-bold">
              {winners.length > 0 ? (winners.length > 1 ? 'Champions' : 'The Champion') : 'No Winners'}
            </CardTitle>
            <CardDescription className="text-lg">
              {winners.length > 0 ? 'Congratulations to the winner(s) of the tournament!' : 'Better luck next time!'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {winners.length > 0 && (
                <div className="bg-amber-400/20 p-6 rounded-lg">
                    <p className="text-5xl font-bold text-accent font-headline tracking-wider">
                        {winners.join(' & ')}
                    </p>
                </div>
            )}

            <div>
              <h3 className="text-2xl font-semibold mb-4">Final Leaderboard</h3>
              <div className="space-y-3">
                {sortedScores.map(([player, score], index) => (
                  <div key={player} className={`flex items-center justify-between p-3 rounded-md text-lg ${index < winners.length ? 'bg-amber-400/20' : 'bg-secondary/50'}`}>
                    <div className="flex items-center gap-3">
                       {index < winners.length && <CrownIcon className="w-6 h-6 text-amber-500"/>}
                       <span className={`font-semibold ${index < winners.length ? 'text-amber-600' : ''}`}>{player}</span>
                    </div>
                    <span className={`font-bold ${index < winners.length ? 'text-amber-600' : 'text-muted-foreground'}`}>{score as number} points</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <Button asChild size="lg" className="flex-1">
                <Link href="/">
                    <Repeat className="mr-2"/> New Tournament
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg" className="flex-1">
                 <Link href="/"><Home className="mr-2"/> Return Home</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}


export default function TournamentEndPage() {
    return (
        <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading Tournament Results...</div>}>
            <TournamentEndContent />
        </Suspense>
    )
}
