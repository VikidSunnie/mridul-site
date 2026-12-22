
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Loader, Palette, Repeat, Check, X, Award, Lightbulb, Trophy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { createMysteryPortraitPersonas, type CreateMysteryPortraitPersonasOutput } from '@/content';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';
import { isSamePerson } from '@/content';
import { gameColor } from '@/lib/game-colors';
import { MysteryPortraitIcon } from '@/components/game-icons/mystery-portrait-icon';


type GameState = 'setup' | 'loading' | 'playing' | 'reveal' | 'finished';
type Persona = CreateMysteryPortraitPersonasOutput['personas'][0];

const categories = [
  'Renaissance Artists',
  'Classical Composers',
  'Architectural Masters',
  'Culinary Legends',
  'Fashion Pioneers',
  'Legendary Scientists',
  'Literary Giants'
] as const;
type Category = (typeof categories)[number];

function MysteryPortraitGame() {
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

  // Game State
  const [gameState, setGameState] = useState<GameState>('setup');
  const [scores, setScores] = useState<Record<string, number>>({});
  const [currentRound, setCurrentRound] = useState(0);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  
  // Round State
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [revealedClues, setRevealedClues] = useState<string[]>([]);
  const [guess, setGuess] = useState('');
  const [lastResult, setLastResult] = useState<{ correct: boolean; winner?: string } | null>(null);
  
  // Setup State
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([categories[0]]);

  const currentPersona = personas[currentRound];
  const currentPlayer = players[currentPlayerIndex];

  const handleCategoryChange = (category: Category) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const startGame = useCallback(async () => {
    if (selectedCategories.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No Categories Selected',
        description: 'Please select at least one category to start.',
      });
      return;
    }
    setGameState('loading');
    try {
      const personaOutput = await createMysteryPortraitPersonas({ categories: selectedCategories, count: rounds });
      setPersonas(personaOutput.personas);
      setCurrentRound(0);
      setScores(Object.fromEntries(players.map(p => [p, 0])));
      setCurrentPlayerIndex(0);
      setRevealedClues([]);
      setGameState('playing');
    } catch (error: any) {
      console.error('Failed to fetch Mystery Portrait personas:', error);
      toast({ variant: 'destructive', title: 'Error fetching personas', description: error.message || 'Could not create personas. Please try again.' });
      setGameState('setup');
    }
  }, [selectedCategories, rounds, toast, players]);

  const revealNextClue = () => {
    if (currentPersona && revealedClues.length < currentPersona.clues.length) {
      setRevealedClues(prev => [...prev, currentPersona.clues[revealedClues.length]]);
    }
  };

  const handleGuess = () => {
    if (!guess.trim()) return;
    const isCorrect = isSamePerson(guess, currentPersona.name);
    if (isCorrect) {
      setScores(prev => ({ ...prev, [currentPlayer]: (prev[currentPlayer] || 0) + (currentPersona.clues.length - revealedClues.length + 1) }));
      setLastResult({ correct: true, winner: currentPlayer });
      setGameState('reveal');
    } else {
      toast({ title: "Not quite!", description: `That's not the correct answer. The turn passes to the next player.`, variant: 'destructive' });
      setCurrentPlayerIndex((prev) => (prev + 1) % players.length);
    }
    setGuess('');
  };
  
  const handleSkip = () => {
      setLastResult({ correct: false });
      setGameState('reveal');
  }

  const nextRoundOrFinish = useCallback(() => {
    if (currentRound < rounds - 1) {
      const nextRoundIndex = currentRound + 1;
      setCurrentRound(nextRoundIndex);
      setCurrentPlayerIndex(0);
      setRevealedClues([]);
      setGuess('');
      setLastResult(null);
      setGameState('playing');
    } else {
      setGameState('finished');
    }
  }, [currentRound, rounds]);

  const handlePlaylistEnd = () => {
    if (!playlist) return;
    const games = playlist.split(',');
    
    const finalScores = {...tournamentScores};
    for(const player of players) {
        finalScores[player] = (finalScores[player] || 0) + (scores[player] || 0);
    }

    if (currentGameIndex < games.length - 1) {
      // Go to next game in playlist
      const nextGameSlug = games[currentGameIndex + 1];
      const params = new URLSearchParams();
      params.set('players', JSON.stringify(allPlayersRaw));
      if (gameMaster) params.set('gameMaster', gameMaster);
      params.set('playlist', playlist);
      params.set('gameIndex', (currentGameIndex + 1).toString());
      params.set('scores', JSON.stringify(finalScores));
      params.set('timer', timer);
      router.push(`/play/${nextGameSlug}?${params.toString()}`);
    } else {
      // Last game in playlist, go to tournament end screen
      const params = new URLSearchParams();
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/tournament/end?${params.toString()}`);
    }
  };

  const restartGame = () => {
    setGameState('setup');
  };

  const renderContent = () => {
    switch(gameState) {
      case 'setup':
        return (
          <div className="w-full max-w-md mx-auto space-y-8">
            <h2 className="text-3xl font-headline text-center">Game Setup</h2>
            <div className="space-y-4">
              <Label className="text-lg">Select Categories</Label>
              <div className="grid grid-cols-2 gap-2">
                {categories.map(cat => (
                  <div key={cat} className="flex items-center space-x-2">
                    <Checkbox
                      id={cat}
                      checked={selectedCategories.includes(cat)}
                      onCheckedChange={() => handleCategoryChange(cat)}
                    />
                    <Label htmlFor={cat} className="font-normal cursor-pointer">{cat}</Label>
                  </div>
                ))}
              </div>
            </div>
            <Button size="lg" className="w-full" onClick={startGame} disabled={players.length < 1}>
              Start Game ({rounds} Rounds)
            </Button>
          </div>
        );
      
      case 'loading':
        return <GameLoading />;

      case 'playing':
        if (!currentPersona) return null;
        return (
          <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="space-y-4">
              <Card>
                <CardContent className="p-2 aspect-square relative">
                  <div className="grid h-full w-full place-items-center rounded-2xl" style={{ background: gameColor("mystery-portrait").bg, color: "#fff" }}><MysteryPortraitIcon className="h-1/2 w-1/2" /></div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Clues</CardTitle>
                        <CardDescription>A new clue is revealed each turn. Or reveal one now.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {revealedClues.map((clue, index) => (
                           <div key={index} className="flex items-start gap-3 p-3 bg-secondary/50 rounded-lg animate-fade-in">
                             <Lightbulb className="w-5 h-5 mt-1 text-accent flex-shrink-0" />
                             <p>{clue}</p>
                           </div>
                        ))}
                        {revealedClues.length < currentPersona.clues.length && (
                            <Button onClick={revealNextClue} className="w-full" variant="outline">
                                Reveal Next Clue ({currentPersona.clues.length - revealedClues.length} left)
                            </Button>
                        )}
                         {revealedClues.length === 0 && (
                             <div className="text-center text-muted-foreground p-4">
                                Reveal the first clue to begin!
                            </div>
                        )}
                    </CardContent>
                </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Make a Guess</CardTitle>
                  <CardDescription>{`It's ${currentPlayer}'s turn to guess.`}</CardDescription>
                </CardHeader>
                <CardContent className="flex gap-2">
                  <Input value={guess} onChange={e => setGuess(e.target.value)} placeholder="Enter name..." onKeyDown={e => e.key === 'Enter' && handleGuess()} />
                  <Button onClick={handleGuess}>Submit</Button>
                </CardContent>
              </Card>
                <Button onClick={handleSkip} variant="link" className="w-full">Skip and Reveal Answer</Button>
            </div>
          </div>
        );

      case 'reveal':
          if (!currentPersona) return null;
          return (
            <div className="text-center max-w-lg mx-auto space-y-6">
                {lastResult?.correct ? (
                    <Check className="w-20 h-20 mx-auto text-green-500" />
                ) : (
                    <X className="w-20 h-20 mx-auto text-destructive" />
                )}
                <h2 className="text-4xl font-headline">
                    {lastResult?.correct ? `Correct, ${lastResult.winner}!` : "The identity is revealed!"}
                </h2>
                <p className="text-5xl font-bold text-accent">{currentPersona.name}</p>
                <Card className="text-left">
                    <CardHeader><CardTitle>About {currentPersona.name}</CardTitle></CardHeader>
                    <CardContent><p className="text-muted-foreground">{currentPersona.description}</p></CardContent>
                </Card>
                <Button size="lg" onClick={nextRoundOrFinish} className="w-full">
                    {currentRound < rounds - 1 ? "Next Round" : "Finish Game"}
                </Button>
            </div>
          );

      case 'finished':
        const sortedScores = Object.entries(scores).sort((a, b) => b[1] - a[1]);
        const winners = sortedScores.length > 0 && sortedScores[0][1] > 0 ? sortedScores.filter(s => s[1] === sortedScores[0][1]) : [];
        const isTournament = !!playlist;
        return (
          <div className="text-center max-w-md mx-auto space-y-6">
            <WinnerConfetti />
            <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
            <h2 className="text-5xl font-headline">Game Over!</h2>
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
                            <span className="font-bold text-accent">{score as number} points</span>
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
    }
  };

  return (
    <main className="container mx-auto px-4 lg:px-8 py-12">
      <GameBackdrop slug="mystery-portrait" />
      <Card>
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
            <Palette />
            Mystery Portrait
          </CardTitle>
        </CardHeader>
        <CardContent className="min-h-[40rem] flex items-center justify-center">
          {renderContent()}
        </CardContent>
      </Card>
    </main>
  );
}

export default function MysteryPortraitPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <MysteryPortraitGame />
        </Suspense>
    )
}
