
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, Loader, Repeat, Check, X, ShieldAlert, Trophy, Home } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import {
  curateAgainstTimeChallenge,
  type CurateAgainstTimeChallengeOutput,
} from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';

type GameState = 'setup' | 'loading' | 'round' | 'reveal' | 'round-over' | 'finished';
type Challenge = CurateAgainstTimeChallengeOutput;

const ROUND_TIMER_DECREMENT = 10000; // 10 seconds less each round

function AgainstTimeGame() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { toast } = useToast();

  // Game Settings
  const playersParam = searchParams.get('players');
  const gameMaster = searchParams.get('gameMaster');
  const playlist = searchParams.get('playlist');
  const gameIndexParam = searchParams.get('gameIndex');
  const scoresParam = searchParams.get('scores');

  // Parsed values
  const allPlayersRaw: string[] = playersParam ? JSON.parse(playersParam) : [];
  const activePlayersList = allPlayersRaw.filter((p:string) => p !== gameMaster);
  const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
  const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam || '0') : 0;

  // Game State
  const [gameState, setGameState] = useState<GameState>('setup');
  const [alivePlayers, setAlivePlayers] = useState<string[]>([]);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [challengeQueue, setChallengeQueue] = useState<Challenge[]>([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [round, setRound] = useState(1);
  const [lastEliminated, setLastEliminated] = useState<string | null>(null);
  const [isFetchingChallenge, setIsFetchingChallenge] = useState(false);
  const [lastCorrect, setLastCorrect] = useState<boolean | null>(null);
  const [lastPlayerToAct, setLastPlayerToAct] = useState<string | null>(null);

  // Timer State
  const [initialTimerDuration, setInitialTimerDuration] = useState(90 * 1000); // Default to 90s
  const [roundTimerDuration, setRoundTimerDuration] = useState(initialTimerDuration);
  const [timeLeft, setTimeLeft] = useState(initialTimerDuration);
  
  const populateChallengeQueue = useCallback(async (numToFetch: number) => {
    if (isFetchingChallenge) return;
    setIsFetchingChallenge(true);
    try {
      const newChallenges: Challenge[] = [];
      for(let i=0; i < numToFetch; i++) {
        try {
          const newChallenge = await curateAgainstTimeChallenge({
            topic: 'Household Items',
            difficultyLevel: 'medium',
          });
          newChallenges.push(newChallenge);
        } catch (error) {
          console.error(`Failed to fetch challenge ${i+1}/${numToFetch}:`, error);
        }
      }
      setChallengeQueue(prev => [...prev, ...newChallenges]);
    } catch (error: any) {
      console.error('Failed to populate challenge queue:', error);
       toast({
        variant: 'destructive',
        title: 'Challenge Generation Failed',
        description: error.message || 'Could not get new challenges. Retrying in background.',
      });
    } finally {
      setIsFetchingChallenge(false);
    }
  }, [isFetchingChallenge, toast]);

  const handleRoundEnd = useCallback(() => {
    if (alivePlayers.length <= 1) {
      setGameState('finished');
    } else {
      setGameState('round-over');
    }
  }, [alivePlayers.length]);


  useEffect(() => {
    if (gameState !== 'round') return;

    const timer = setInterval(() => {
      setTimeLeft(prevTime => {
        if (prevTime <= 100) {
          clearInterval(timer);
          handleRoundEnd();
          return 0;
        }
        return prevTime - 100;
      });
    }, 100);

    return () => clearInterval(timer);
  }, [gameState, round, handleRoundEnd]);
  
  const takeNextChallenge = useCallback(() => {
      if (challengeQueue.length > 0) {
        const [nextChallenge, ...rest] = challengeQueue;
        setChallenge(nextChallenge);
        setChallengeQueue(rest);
        return true;
      }
      return false;
  }, [challengeQueue]);
  
  const startGame = useCallback(() => {
    setGameState('loading');
    setAlivePlayers(activePlayersList);
    setRound(1);
    setRoundTimerDuration(initialTimerDuration);
    setTimeLeft(initialTimerDuration);
    setCurrentPlayerIndex(0);
    setLastEliminated(null);
    setLastPlayerToAct(null);
    setChallengeQueue([]);

    // Pre-fetch challenges
    populateChallengeQueue(5).then(() => {
      setGameState(prev => {
        if (prev !== 'loading') return prev; 
        
        if (takeNextChallenge()) {
          return 'round';
        } else {
          toast({
            variant: 'destructive',
            title: 'Failed to Start Game',
            description: 'Could not generate challenges. Please try again.',
          });
          return 'setup';
        }
      });
    });
  }, [activePlayersList, initialTimerDuration, populateChallengeQueue, toast, takeNextChallenge]);


  useEffect(() => {
    if (gameState === 'round' && !challenge) {
        if (!takeNextChallenge()) {
            setGameState('loading');
            populateChallengeQueue(1).then(() => {
                if (takeNextChallenge()) {
                    setGameState('round');
                } else {
                    toast({
                        variant: 'destructive',
                        title: 'Game Over',
                        description: 'Failed to load any more challenges.'
                    })
                    setGameState('finished');
                }
            })
        }
    }
  }, [gameState, challenge, takeNextChallenge, toast, populateChallengeQueue]);


  const handleAnswer = (correct: boolean) => {
    setLastCorrect(correct);
    setLastPlayerToAct(alivePlayers[currentPlayerIndex]);
    setGameState('reveal');
  };
  
  const nextTurn = () => {
     if (lastCorrect) {
       setCurrentPlayerIndex((currentPlayerIndex + 1) % alivePlayers.length);
       setChallenge(null); 
       setGameState('round');
    } else {
       toast({
          variant: 'destructive',
          title: 'Challenge Failed!',
          description: `Try again, ${currentPlayer}! The clock is ticking!`,
      });
      setGameState('round');
    }
  }

  const nextRound = () => {
    // The player who last failed a challenge OR was acting when time ran out is eliminated.
    const eliminatedPlayer = lastPlayerToAct || alivePlayers[currentPlayerIndex];
    const remainingPlayers = alivePlayers.filter(p => p !== eliminatedPlayer);
    
    if (remainingPlayers.length > 1) {
      setLastEliminated(eliminatedPlayer);
      setAlivePlayers(remainingPlayers);
      setRound(round + 1);
      const newTimerDuration = Math.max(20000, roundTimerDuration - ROUND_TIMER_DECREMENT);
      setRoundTimerDuration(newTimerDuration);
      setTimeLeft(newTimerDuration);
      setCurrentPlayerIndex(0);
      setLastPlayerToAct(null);
      setChallenge(null); 
      setGameState('round');
    } else {
      setAlivePlayers(remainingPlayers);
      setGameState('finished');
    }
  };

  const handlePlaylistEnd = () => {
    if (!playlist) return;
    const games = playlist.split(',');
    const winner = alivePlayers.length > 0 ? alivePlayers[0] : null;
    
    const finalScores = {...tournamentScores};
    if (winner) {
      finalScores[winner] = (finalScores[winner] || 0) + 1; // 1 point for winning
    }

    if (currentGameIndex < games.length - 1) {
      const nextGameSlug = games[currentGameIndex + 1];
      const params = new URLSearchParams();
      params.set('players', JSON.stringify(allPlayersRaw));
      if (gameMaster) params.set('gameMaster', gameMaster);
      params.set('playlist', playlist);
      params.set('gameIndex', (currentGameIndex + 1).toString());
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/play/${nextGameSlug}?${params.toString()}`);
    } else {
      const params = new URLSearchParams();
      params.set('scores', JSON.stringify(finalScores));
      router.push(`/tournament/end?${params.toString()}`);
    }
  };

  const restartGame = () => {
    setGameState('setup');
    setChallenge(null);
    setChallengeQueue([]);
    setRound(1);
    setLastEliminated(null);
  }

  const currentPlayer = alivePlayers[currentPlayerIndex];

  const renderContent = () => {
    switch (gameState) {
      case 'loading':
         return <GameLoading />;
      case 'setup':
      default:
        return (
          <div className="space-y-8 w-full max-w-sm mx-auto text-center">
             <h2 className="text-3xl font-headline">Game Setup</h2>
            <div className="space-y-4 text-left">
                <Label className="font-semibold text-lg">Starting Round Timer</Label>
                 <RadioGroup
                    value={String(initialTimerDuration / 1000)}
                    onValueChange={(val) => setInitialTimerDuration(parseInt(val) * 1000)}
                    className="grid grid-cols-3 gap-4"
                >
                    {['60', '90', '120'].map((time) => (
                        <div key={time}>
                            <RadioGroupItem value={time} id={`timer-${time}`} className="sr-only" />
                            <Label
                                htmlFor={`timer-${time}`}
                                className={`flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-colors ${
                                initialTimerDuration / 1000 === parseInt(time)
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-transparent border-input hover:bg-secondary'
                                }`}
                            >
                                {time}s
                            </Label>
                        </div>
                    ))}
                </RadioGroup>
                <p className="text-sm text-muted-foreground">The timer will get shorter each round.</p>
             </div>
            <Button size="xl" onClick={startGame} className="w-full" disabled={activePlayersList.length < 2}>
              {activePlayersList.length < 2 ? "Need at least 2 players" : "Start Game"}
            </Button>
          </div>
        );
      case 'round':
        if (!challenge) {
          return <GameLoading />;
        }
        return (
          <div className="space-y-6 text-center w-full">
            <div className="space-y-2">
                <p className="text-lg font-semibold text-accent">Round {round}</p>
                <Progress value={(timeLeft / roundTimerDuration) * 100} className="w-full h-4" />
                <p className="text-2xl font-mono font-bold">{(timeLeft/1000).toFixed(1)}s</p>
            </div>
            <div className="bg-secondary/50 p-6 rounded-lg min-h-[10rem] flex flex-col items-center justify-center">
              <p className="text-muted-foreground">Player up:</p>
              <p className="font-headline text-6xl font-bold mb-4">{currentPlayer}</p>
              <p className="text-2xl md:text-3xl font-bold">{challenge.challengeText}</p>
            </div>
             <div className="bg-muted/40 p-4 rounded-lg">
                <p className="text-sm font-semibold text-muted-foreground">Completion Example</p>
                <p className="text-lg font-medium">{challenge.expectedAnswer}</p>
            </div>
            <div className="flex gap-4 justify-center">
               <Button size="lg" className="w-40 bg-green-600 hover:bg-green-700" onClick={() => handleAnswer(true)}>
                <Check className="mr-2"/> Success
              </Button>
              <Button size="lg" variant="destructive" className="w-40" onClick={() => handleAnswer(false)}>
                <X className="mr-2"/> Fail
              </Button>
            </div>
          </div>
        );
        case 'reveal':
          return (
            <div className="space-y-6 text-center">
              {lastCorrect ? (
                  <Check className="w-16 h-16 mx-auto text-green-500" />
              ) : (
                  <X className="w-16 h-16 mx-auto text-destructive" />
              )}
              <h2 className="text-4xl font-bold font-headline">
                  {lastCorrect ? "Success!" : "Failed!"}
              </h2>
              <p className="text-2xl">The challenge was: <span className="font-bold">{challenge?.challengeText}</span></p>
              <Button size="lg" onClick={nextTurn}>
                Next Turn
              </Button>
            </div>
          );
      case 'round-over':
        const eliminatedPlayer = lastPlayerToAct || alivePlayers[currentPlayerIndex];
        return (
          <div className="space-y-6 text-center">
            <ShieldAlert className="w-16 h-16 mx-auto text-destructive" />
            <h2 className="text-4xl font-bold font-headline">Time's Up!</h2>
            <p className="text-2xl"><span className="font-bold">{eliminatedPlayer}</span> has been eliminated!</p>
            <Button size="lg" onClick={nextRound}>
              {alivePlayers.length > 2 ? "Next Round" : "Final Round!"}
            </Button>
          </div>
        );
      case 'finished':
          const winner = alivePlayers.length > 0 ? alivePlayers[0] : "N/A";
          const isTournament = !!playlist;

        return (
           <div className="space-y-6 text-center w-full max-w-md mx-auto">
             <WinnerConfetti />
             <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
            <h2 className="text-5xl font-headline text-primary">Last Player Standing!</h2>
            <div className="bg-amber-400/20 p-6 rounded-lg">
                <p className="text-5xl font-bold font-headline text-accent">{winner}</p>
            </div>
             <div className="flex flex-col sm:flex-row gap-4 mt-8">
              <Button asChild size="lg" variant="outline" className="flex-1">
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
    <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
      <GameBackdrop slug="against-time" />
      

      <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
        <Card className="w-full max-w-2xl play-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
              <Clock className="w-10 h-10" />
              Against Time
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

export default function AgainstTimePage() {
  return (
    <Suspense fallback={<GameLoading fullScreen={true} />}>
      <AgainstTimeGame />
    </Suspense>
  );
}
