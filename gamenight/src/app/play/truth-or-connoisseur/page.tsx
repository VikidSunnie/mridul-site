
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Scale, Loader, Repeat, Trophy, CheckCircle, XCircle } from 'lucide-react';
import {
  curateTruthOrConnoisseurFacts,
  type CurateTruthOrConnoisseurFactsOutput,
} from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';

type GameState = 'setup' | 'loading' | 'playing' | 'reveal' | 'finished';
type Statement = CurateTruthOrConnoisseurFactsOutput[0];

const topics = [
    'Art History',
    'World Cinema',
    'Literary Classics',
    'Classical Music',
    'Ancient Civilizations',
    'Scientific Discoveries'
];

function TruthOrConnoisseurGame() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const playersParam = searchParams.get('players');
  const gameMaster = searchParams.get('gameMaster');
  const rounds = parseInt(searchParams.get('rounds') || '3', 10);
  const timer = searchParams.get('timer') || '90';
  const playlist = searchParams.get('playlist');
  const gameIndexParam = searchParams.get('gameIndex');
  const scoresParam = searchParams.get('scores');
  
  // Parsed values
  const allPlayersRaw: string[] = playersParam ? JSON.parse(playersParam) : [];
  const players = allPlayersRaw.filter((p: string) => p !== gameMaster);
  const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
  const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam) : 0;
  
  const [gameState, setGameState] = useState<GameState>('setup');
  const [statements, setStatements] = useState<Statement[]>([]);
  const [currentStatementIndex, setCurrentStatementIndex] = useState(0);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [lastGuessCorrect, setLastGuessCorrect] = useState<boolean | null>(null);
  
  // Setup state
  const [selectedTopics, setSelectedTopics] = useState<string[]>(['Art History', 'World Cinema']);

  const handleTopicChange = (topic: string) => {
    setSelectedTopics(prev =>
      prev.includes(topic)
        ? prev.filter(t => t !== topic)
        : [...prev, topic]
    );
  };
  
  const startGame = useCallback(async () => {
    if (selectedTopics.length === 0) {
        toast({
            variant: 'destructive',
            title: 'No Topics Selected',
            description: 'Please select at least one topic to start.',
        });
        return;
    }
    setGameState('loading');
    try {
      const result = await curateTruthOrConnoisseurFacts({
        topics: selectedTopics,
        count: players.length * rounds,
      });
      setStatements(result);
      setCurrentStatementIndex(0);
      setCurrentPlayerIndex(0);
      setScores(Object.fromEntries(players.map(p => [p, 0])));
      setGameState('playing');
    } catch (error: any) {
      console.error('Failed to generate statements:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to Start Game',
        description: error.message || 'Could not generate statements. Please check your connection and try again.',
      });
      setGameState('setup');
    }
  }, [selectedTopics, players, rounds, toast]);
  
  const handleGuess = (guess: boolean) => {
    const correct = currentStatement.isTrue === guess;
    setLastGuessCorrect(correct);
    if (correct) {
      const currentPlayer = players[currentPlayerIndex];
      setScores(prevScores => ({
        ...prevScores,
        [currentPlayer]: (prevScores[currentPlayer] || 0) + 1,
      }));
    }
    setGameState('reveal');
  };

  const nextTurn = () => {
    setLastGuessCorrect(null);
    if (currentStatementIndex < statements.length - 1) {
      setCurrentStatementIndex(currentStatementIndex + 1);
      setCurrentPlayerIndex((currentPlayerIndex + 1) % players.length);
      setGameState('playing');
    } else {
      setGameState('finished');
    }
  };

  const handlePlaylistEnd = () => {
    if (!playlist) return;
    const games = playlist.split(',');
    
    const finalScores = {...tournamentScores};
    for(const player of players) {
        finalScores[player] = (finalScores[player] || 0) + (scores[player] || 0);
    }

    if (currentGameIndex < games.length - 1) {
      const nextGameSlug = games[currentGameIndex + 1];
      const params = new URLSearchParams();
      params.set('players', JSON.stringify(allPlayersRaw));
      if(gameMaster) params.set('gameMaster', gameMaster);
      params.set('playlist', playlist);
      params.set('gameIndex', (currentGameIndex + 1).toString());
      params.set('scores', JSON.stringify(finalScores));
      params.set('timer', timer);
      router.push(`/play/${nextGameSlug}?${params.toString()}`);
    } else {
      const params = new URLSearchParams();
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/tournament/end?${params.toString()}`);
    }
  };

  const restartGame = () => {
    setGameState('setup');
  }

  const currentStatement = statements[currentStatementIndex];
  const currentPlayer = players[currentPlayerIndex];

  const renderContent = () => {
    switch (gameState) {
      case 'setup':
        return (
          <div className="space-y-8 w-full max-w-md mx-auto">
            <h2 className="text-3xl font-headline text-center">Game Setup</h2>
            <div className="space-y-4">
                <Label className="text-lg">Topics (select one or more)</Label>
                <div className="grid grid-cols-2 gap-2">
                    {topics.map(t => (
                        <div key={t} className="flex items-center space-x-2">
                            <Checkbox
                                id={t}
                                checked={selectedTopics.includes(t)}
                                onCheckedChange={() => handleTopicChange(t)}
                            />
                            <Label htmlFor={t} className="font-normal cursor-pointer">{t}</Label>
                        </div>
                    ))}
                </div>
            </div>
            <Button size="xl" onClick={startGame} className="w-full" disabled={players.length < 1}>
              Start Game
            </Button>
          </div>
        );
      case 'loading':
        return <GameLoading />;
      case 'playing':
        if (!currentStatement) return null;
        return (
          <div className="space-y-8 text-center">
            <div>
                <p className="text-muted-foreground">Player's Turn | Topic: {currentStatement.topic}</p>
                <p className="font-headline text-6xl font-bold">{currentPlayer}</p>
            </div>
            <div className="bg-secondary/50 p-6 rounded-lg min-h-[10rem] flex items-center justify-center">
              <p className="text-2xl font-semibold">{currentStatement.fact}</p>
            </div>
            <div className="flex gap-4 justify-center">
              <Button size="xl" className="w-40" onClick={() => handleGuess(true)}>
                Truth
              </Button>
              <Button size="xl" variant="destructive" className="w-40" onClick={() => handleGuess(false)}>
                Connoisseur
              </Button>
            </div>
          </div>
        );
       case 'reveal':
        if (!currentStatement) return null;
        return (
          <div className="space-y-6 text-center">
            {lastGuessCorrect ? (
                <CheckCircle className="w-16 h-16 mx-auto text-green-500" />
            ) : (
                <XCircle className="w-16 h-16 mx-auto text-destructive" />
            )}
            <h2 className="text-3xl font-bold">
                {lastGuessCorrect ? "Correct!" : "Incorrect!"}
            </h2>
            <p className="text-xl">
              The statement was a matter of <span className="font-bold text-accent">{currentStatement.isTrue ? "Truth" : "Connoisseur (Fiction)"}</span>.
            </p>
            <Button size="lg" onClick={nextTurn}>
              Next Turn
            </Button>
          </div>
        );
      case 'finished':
          const sortedScores = Object.entries(scores).sort((a, b) => b[1] - a[1]);
          const winners = sortedScores.length > 0 && sortedScores[0][1] > 0 ? sortedScores.filter(s => s[1] === sortedScores[0][1]) : [];
          const isTournament = !!playlist;
          
        return (
           <div className="space-y-6 text-center w-full max-w-md mx-auto">
             <WinnerConfetti />
             <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
            <h2 className="text-5xl font-headline text-primary">Game Over!</h2>
            {winners.length > 0 && (
                <div className="bg-amber-400/20 p-6 rounded-lg">
                    <CardTitle className="text-2xl font-bold">
                        {winners.length > 1 ? 'Winners!' : 'Winner!'}
                    </CardTitle>
                    <p className="text-4xl font-bold font-headline text-accent">
                        {winners.map(w => w[0]).join(' & ')}
                    </p>
                </div>
            )}
             <Card>
                <CardHeader><CardTitle>Final Scores</CardTitle></CardHeader>
                <CardContent className="space-y-2">
                    {sortedScores.map(([name, score]) => (
                        <div key={name} className="flex justify-between items-center bg-secondary/50 p-3 rounded-md text-lg">
                            <span className="font-semibold">{name}</span>
                            <span className="font-bold text-accent">{score as number}</span>
                        </div>
                    ))}
                </CardContent>
            </Card>
             <div className="flex flex-col sm:flex-row gap-4 mt-8">
                <Button asChild variant="outline" size="lg" className="flex-1">
                    <Link href="/">New Game</Link>
                </Button>
                <Button onClick={isTournament ? handlePlaylistEnd : restartGame} size="lg" className="flex-1">
                    {isTournament ? 'Continue Tournament' : <><Repeat className="mr-2" /> Play Again</>}
                </Button>
            </div>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
      
      <GameBackdrop slug="truth-or-connoisseur" />

      <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
        <Card className="w-full max-w-2xl play-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
              <Scale className="w-10 h-10" />
              Truth or Connoisseur
            </CardTitle>
          </CardHeader>
          <CardContent className="min-h-[25rem] flex items-center justify-center">
            {renderContent()}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}


export default function TruthOrConnoisseurPage() {
  return (
    <Suspense fallback={<GameLoading fullScreen={true} />}>
      <TruthOrConnoisseurGame />
    </Suspense>
  );
}
