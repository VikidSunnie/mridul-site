
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Input } from '@/components/ui/input';
import { LinkIcon, Repeat, Trophy, Check, X, Home } from 'lucide-react';
import { generateLinkUpChain, type GenerateLinkUpChainOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';

type GameState = 'setup' | 'loading' | 'playing' | 'reveal' | 'finished';
type Difficulty = 'easy' | 'medium' | 'hard';
type Puzzle = GenerateLinkUpChainOutput;

function LinkUpGame() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  const playersParam = searchParams.get('players');
  const playlist = searchParams.get('playlist');
  const gameIndexParam = searchParams.get('gameIndex');
  const scoresParam = searchParams.get('scores');

  const allPlayers: string[] = playersParam ? JSON.parse(playersParam) : [];
  const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
  const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam) : 0;

  const [gameState, setGameState] = useState<GameState>('setup');
  const [difficulty, setDifficulty] = useState<Difficulty>('easy');
    const [puzzle, setPuzzle] = useState<Puzzle | null>(null);
  const [rounds, setRounds] = useState(3);
  const [currentRound, setCurrentRound] = useState(0);
  const [puzzleQueue, setPuzzleQueue] = useState<Puzzle[]>([]);
  const [submittedChain, setSubmittedChain] = useState<string[]>([]);
  const [roundScore, setRoundScore] = useState(0);
  const [totalScore, setTotalScore] = useState(0);

  const fetchPuzzles = useCallback(async (count: number) => {
    try {
      const puzzles = await Promise.all(
        Array.from({ length: count }).map(() =>
          generateLinkUpChain({ difficulty })
        )
      );
      setPuzzleQueue(puzzles);
    } catch (error: any) {
      console.error('Failed to generate Link Up puzzles:', error);
      toast({
        variant: 'destructive',
        title: 'Failed to Generate Puzzles',
        description: error.message || 'Could not create word chains. Please try again.',
      });
      setGameState('setup');
    }
  }, [difficulty, toast]);

  const startGame = useCallback(() => {
    setGameState('loading');
    setCurrentRound(1);
    setTotalScore(0);
    fetchPuzzles(rounds);
  }, [rounds, fetchPuzzles]);

  useEffect(() => {
    if (gameState === 'loading' && puzzleQueue.length > 0) {
      const [nextPuzzle, ...rest] = puzzleQueue;
      setPuzzle(nextPuzzle);
      setPuzzleQueue(rest);
      setGameState('playing');
    }
  }, [gameState, puzzleQueue]);

  const handleSubmitChain = (chain: string[]) => {
    if (chain.length < 3) {
      toast({
        variant: 'destructive',
        title: 'Add a word in between',
        description: 'Use at least one word to get from the start to the end.',
      });
      return;
    }
    setSubmittedChain(chain);
    const score = Math.max(0, 10 - chain.length);
    setRoundScore(score);
    setTotalScore(prev => prev + score);
    setGameState('reveal');
  };

  const handleNextRound = () => {
    if (currentRound >= rounds) {
      setGameState('finished');
      return;
    }
    const [nextPuzzle, ...rest] = puzzleQueue;
    if (nextPuzzle) {
      setPuzzle(nextPuzzle);
      setPuzzleQueue(rest);
      setCurrentRound(prev => prev + 1);
      setSubmittedChain([]);
      setGameState('playing');
    } else {
      setGameState('finished');
    }
  };

  const handlePlaylistEnd = () => {
    if (!playlist) return;
    const games = playlist.split(',');
    
    const finalScores = {...tournamentScores};
    // In co-op games like this, all players get the points
    for(const player of allPlayers) {
        finalScores[player] = (finalScores[player] || 0) + totalScore;
    }

    if (currentGameIndex < games.length - 1) {
      const nextGameSlug = games[currentGameIndex + 1];
      const params = new URLSearchParams(searchParams.toString());
      params.set('gameIndex', (currentGameIndex + 1).toString());
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/play/${nextGameSlug}?${params.toString()}`);
    } else {
      const params = new URLSearchParams();
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/tournament/end?${params.toString()}`);
    }
  };

  const renderContent = () => {
    switch (gameState) {
      case 'setup':
        return (
          <div className="w-full max-w-sm mx-auto space-y-8">
            <h2 className="text-3xl font-headline text-center">Game Setup</h2>
            <div className="space-y-4">
              <Label>Difficulty</Label>
              <RadioGroup value={difficulty} onValueChange={(v: Difficulty) => setDifficulty(v)} className="grid grid-cols-3 gap-4">
                {['easy', 'medium', 'hard'].map(level => (
                  <div key={level}>
                    <RadioGroupItem value={level} id={`diff-${level}`} className="sr-only" />
                    <Label htmlFor={`diff-${level}`} className={`flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-colors capitalize ${difficulty === level ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent border-input hover:bg-secondary'}`}>
                      {level}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
            
            <Button size="lg" className="w-full" onClick={startGame}>Start Game</Button>
          </div>
        );

      case 'loading':
        return <GameLoading />;

      case 'playing':
        if (!puzzle) return null;
        return (
            <ChainBuilder
                puzzle={puzzle}
                round={currentRound}
                totalRounds={rounds}
                onChainSubmit={handleSubmitChain}
            />
        );

      case 'reveal':
        return (
          <div className="text-center max-w-lg mx-auto space-y-6">
            <Check className="w-20 h-20 mx-auto text-green-500" />
            <h2 className="text-4xl font-headline">Chain Complete!</h2>
            <p className="text-5xl font-bold text-accent">+{roundScore} Points</p>
            <Card className="text-left">
              <CardHeader><CardTitle>Your Chain ({submittedChain.length} links)</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {submittedChain.map((word, i) => <Badge key={i} variant={i === 0 || i === submittedChain.length -1 ? "default" : "secondary"}>{word}</Badge>)}
              </CardContent>
            </Card>
            <Card className="text-left">
              <CardHeader><CardTitle>An Example Chain ({puzzle?.exampleChain.length} links)</CardTitle></CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                {puzzle?.exampleChain.map((word, i) => <Badge key={i} variant={i === 0 || i === puzzle.exampleChain.length -1 ? "default" : "secondary"}>{word}</Badge>)}
              </CardContent>
            </Card>
            <Button size="lg" onClick={handleNextRound} className="w-full">
              {currentRound >= rounds ? 'Finish Game' : 'Next Round'}
            </Button>
          </div>
        );

      case 'finished':
          const isTournament = !!playlist;
        return (
          <div className="text-center max-w-md mx-auto space-y-6">
            <WinnerConfetti />
            <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
            <h2 className="text-5xl font-headline">Game Over!</h2>
            <div className="bg-amber-400/20 p-6 rounded-lg">
                <CardTitle className="text-xl font-bold">Total Score</CardTitle>
                <p className="text-6xl font-bold font-headline text-accent">{totalScore}</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <Button asChild variant="outline" size="lg" className="flex-1">
                  <Link href="/">New Game</Link>
              </Button>
              <Button onClick={isTournament ? handlePlaylistEnd : startGame} size="lg" className="flex-1">
                  {isTournament ? 'Continue Tournament' : <><Repeat className="mr-2" /> Play Again</>}
              </Button>
            </div>
          </div>
        );
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
      
      <GameBackdrop slug="link-up" />

      <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
        <Card className="w-full max-w-3xl play-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
              <LinkIcon className="w-10 h-10" />
              Link Up
            </CardTitle>
          </CardHeader>
          <CardContent className="min-h-[30rem] flex items-center justify-center">
            {renderContent()}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}

function ChainBuilder({ puzzle, round, totalRounds, onChainSubmit }: { puzzle: Puzzle, round: number, totalRounds: number, onChainSubmit: (chain: string[]) => void }) {
    const [chain, setChain] = useState<string[]>([puzzle.startWord]);
    const [currentWord, setCurrentWord] = useState('');

    const addWord = () => {
        if (currentWord.trim()) {
            setChain(prev => [...prev, currentWord.trim()]);
            setCurrentWord('');
        }
    }

    const removeWord = (index: number) => {
        if (index === 0 || index === chain.length - 1 && chain[chain.length - 1] === puzzle.endWord) return;
        setChain(prev => prev.filter((_, i) => i !== index));
    }
    
    const finishChain = () => {
        const finalChain = [...chain, puzzle.endWord];
        onChainSubmit(finalChain);
    }

    return (
        <div className="w-full max-w-lg mx-auto space-y-6">
            <h2 className="text-2xl font-headline">Round {round} of {totalRounds}</h2>
            <div className="flex justify-between items-center bg-primary text-primary-foreground p-4 rounded-lg">
                <div className="text-center">
                    <p className="text-sm uppercase">Start Word</p>
                    <p className="text-2xl font-bold">{puzzle.startWord}</p>
                </div>
                 <LinkIcon className="w-8 h-8"/>
                 <div className="text-center">
                    <p className="text-sm uppercase">End Word</p>
                    <p className="text-2xl font-bold">{puzzle.endWord}</p>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Your Chain</CardTitle>
                    <CardDescription>Add words to link the start and end words.</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="flex gap-2 mb-4">
                        <Input 
                            value={currentWord} 
                            onChange={e => setCurrentWord(e.target.value)} 
                            placeholder="Next word in chain..."
                            onKeyDown={e => e.key === 'Enter' && addWord()}
                        />
                        <Button onClick={addWord}>Add</Button>
                    </div>
                    <div className="min-h-[8rem] bg-secondary/30 p-3 rounded-lg flex flex-wrap gap-2 items-center">
                        {chain.map((word, i) => (
                           <div key={i} className="flex items-center gap-1 bg-background p-1 px-2 rounded-md">
                             <span>{word}</span>
                             {i !== 0 && (
                                 <button onClick={() => removeWord(i)} className="ml-1 text-muted-foreground hover:text-destructive">
                                     <X className="w-3 h-3"/>
                                </button>
                             )}
                           </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <Button size="lg" className="w-full" onClick={finishChain}>Link to End Word & Finish</Button>
        </div>
    )
}


export default function LinkUpPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <LinkUpGame />
        </Suspense>
    );
}

    