
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { Lightbulb, Repeat, Check, X, Trophy, Home } from 'lucide-react';
import { spotlightWords, type GenerateLightningRoundQuestionsOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { Progress } from '@/components/ui/progress';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';

type GameState = 'setup' | 'loading' | 'get-ready' | 'playing' | 'round-over' | 'finished';
type Question = GenerateLightningRoundQuestionsOutput['questions'][0];

const MAX_QUESTIONS_PER_FETCH = 20;


function SpotlightGame() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { toast } = useToast();

    const playersParam = searchParams.get('players');
    const playlist = searchParams.get('playlist');
    const gameIndexParam = searchParams.get('gameIndex');
    const scoresParam = searchParams.get('scores');
    
    // Parsed values
    const allPlayers: string[] = playersParam ? JSON.parse(playersParam) : [];
    const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
    const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam || '0', 10) : 0;
    
    // Setup State
    const [numberOfRounds, setNumberOfRounds] = useState(3);
    const [roundTimer, setRoundTimer] = useState(60); // in seconds
    
    // Game State
    const [gameState, setGameState] = useState<GameState>('setup');
    const [questionBank, setQuestionBank] = useState<Question[]>([]);
    const [scores, setScores] = useState<Record<string, number>>({});
    const [currentRound, setCurrentRound] = useState(1);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);

    // Round State
    const [roundQuestions, setRoundQuestions] = useState<Question[]>([]);
    const [currentQuestionInRound, setCurrentQuestionInRound] = useState(0);
    const [timeLeft, setTimeLeft] = useState(roundTimer);
    const [roundScore, setRoundScore] = useState(0);
    const [isFetching, setIsFetching] = useState(false);

    const fetchQuestions = useCallback(async () => {
        if (isFetching) return;
        setIsFetching(true);
        try {
            // Fetch a batch of questions, respecting the API limit.
            const response = await spotlightWords({ numberOfQuestions: MAX_QUESTIONS_PER_FETCH });
            setQuestionBank(prev => [...prev, ...response.questions]);
        } catch (error: any) {
            console.error('Failed to fetch Spotlight questions:', error);
            toast({
                variant: 'destructive',
                title: 'Failed to Fetch Questions',
                description: error.message || 'Could not get more questions for this game.',
            });
             setGameState('setup'); // Go back to setup on failure
        } finally {
            setIsFetching(false);
        }
    }, [isFetching, toast]);

    const startGame = useCallback(() => {
        setScores(Object.fromEntries(allPlayers.map((p:string) => [p, 0])));
        setCurrentRound(1);
        setCurrentPlayerIndex(0);
        setQuestionBank([]);
        setGameState('loading');
    }, [allPlayers]);
    
    // Initial question fetch during the loading state
    useEffect(() => {
        if (gameState === 'loading') {
            fetchQuestions().then(() => {
                // Check if we are still in the loading state, in case of quick failure
                if (gameState === 'loading') {
                    setGameState('get-ready');
                }
            });
        }
    }, [gameState, fetchQuestions]);

    // Timer effect
    useEffect(() => {
        if (gameState !== 'playing' || timeLeft <= 0) return;

        const timerId = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timerId);
    }, [gameState, timeLeft]);

    // Time's up effect
    useEffect(() => {
        if (gameState === 'playing' && timeLeft <= 0) {
            setGameState('round-over');
        }
    }, [gameState, timeLeft]);


    const startRound = () => {
        // Take 5 questions from the bank for the current round
        const questionsForRound = questionBank.slice(0, 5);
        setRoundQuestions(questionsForRound);
        // Remove used questions from the bank
        setQuestionBank(prev => prev.slice(5));

        setCurrentQuestionInRound(0);
        setRoundScore(0);
        setTimeLeft(roundTimer);
        setGameState('playing');
        
        // If the bank is getting low, fetch more questions in the background
        if(questionBank.length < 10 && !isFetching) {
            fetchQuestions();
        }
    };

    const handleAnswer = (correct: boolean) => {
        if (correct) {
            setRoundScore(prev => prev + 1);
        }
        
        if (currentQuestionInRound >= roundQuestions.length - 1) {
            setGameState('round-over');
        } else {
            setCurrentQuestionInRound(prev => prev + 1);
        }
    };

    const endRound = () => {
        const currentPlayer = allPlayers[currentPlayerIndex];
        setScores(prev => ({...prev, [currentPlayer]: (prev[currentPlayer] || 0) + roundScore }));
        
        if (currentRound >= numberOfRounds && currentPlayerIndex >= allPlayers.length - 1) {
            setGameState('finished');
        } else {
            const nextPlayerIndex = (currentPlayerIndex + 1) % allPlayers.length;
            setCurrentPlayerIndex(nextPlayerIndex);
            if (nextPlayerIndex === 0) {
                setCurrentRound(prev => prev + 1);
            }
            setGameState('get-ready');
        }
    };

    const handlePlaylistEnd = () => {
        if (!playlist) return;
        const games = playlist.split(',');
        
        const finalScores = {...tournamentScores};
        for(const player of allPlayers) {
            finalScores[player] = (finalScores[player] || 0) + (scores[player] || 0);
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

    const restartGame = () => {
        setGameState('setup');
    }

    const renderContent = () => {
        const currentPlayer = allPlayers[currentPlayerIndex];

        switch (gameState) {
            case 'setup':
                return (
                    <div className="w-full max-w-sm mx-auto space-y-8">
                        <h2 className="text-3xl font-headline text-center">Game Setup</h2>
                        <div className="space-y-4">
                            <Label>Number of Rounds per Player ({numberOfRounds})</Label>
                            <Slider value={[numberOfRounds]} onValueChange={(v) => setNumberOfRounds(v[0])} min={1} max={5} step={1} />
                        </div>
                        <div className="space-y-4">
                            <Label className="text-lg font-semibold">Time per Round</Label>
                            <RadioGroup value={String(roundTimer)} onValueChange={(v) => setRoundTimer(parseInt(v))} className="grid grid-cols-4 gap-2">
                                {[30, 60, 90, 120].map((time) => (
                                    <div key={time}>
                                        <RadioGroupItem value={String(time)} id={`time-${time}`} className="sr-only" />
                                        <Label htmlFor={`time-${time}`} className={`flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-colors ${roundTimer === time ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent border-input hover:bg-secondary'}`}>
                                            {time}s
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                        <Button size="lg" className="w-full" onClick={startGame} disabled={allPlayers.length === 0}>
                          {allPlayers.length === 0 ? "No Players Found" : "Start Game"}
                        </Button>
                    </div>
                );
            case 'loading':
                return <GameLoading messages={['Shuffling the words', 'Finding fun topics...']}/>;
            case 'get-ready':
                 return (
                    <div className="text-center space-y-6 animate-fade-in">
                        <p className="text-xl">Round {currentRound}</p>
                        <p className="text-6xl font-bold font-headline">{currentPlayer}, you're up!</p>
                        <p className="text-lg text-muted-foreground">Place the device on your forehead so you can't see the screen. Your friends will give you clues.</p>
                        <Button size="xl" onClick={startRound} disabled={questionBank.length < 5}>
                          {questionBank.length < 5 ? "Fetching questions..." : "I'm Ready!"}
                        </Button>
                    </div>
                 )
            case 'playing':
                const question = roundQuestions[currentQuestionInRound];
                if (!question) {
                     endRound();
                     return <GameLoading messages={['No more questions in round...']} />;
                }
                return (
                    <div className="text-center space-y-8 w-full max-w-lg">
                        <div className="relative">
                            <Progress value={(timeLeft / roundTimer) * 100} className="h-4" />
                            <p className="absolute -top-1 right-1/2 translate-x-1/2 bg-background px-2 font-mono text-lg">{timeLeft}s</p>
                        </div>
                        <div className="bg-primary text-primary-foreground rounded-xl p-12 min-h-[15rem] flex items-center justify-center">
                            <p className="text-4xl md:text-6xl font-bold">{question.answer}</p>
                        </div>
                        <div className="flex justify-center gap-4">
                            <Button className="h-20 flex-1 text-xl bg-green-600 hover:bg-green-700" onClick={() => handleAnswer(true)}>
                                <Check /> Got it
                            </Button>
                             <Button variant="destructive" className="h-20 flex-1 text-xl" onClick={() => handleAnswer(false)}>
                                <X /> Pass
                            </Button>
                        </div>
                    </div>
                )
            case 'round-over':
                return (
                     <div className="text-center space-y-6 animate-fade-in">
                        <h2 className="text-4xl font-headline">Time's Up!</h2>
                        <p className="text-2xl">{currentPlayer}, you scored</p>
                        <p className="text-8xl font-bold text-accent">{roundScore}</p>
                        <p className="text-2xl">points this round.</p>
                        <Button size="lg" onClick={endRound}>Continue</Button>
                    </div>
                )
            case 'finished':
                const sortedScores = Object.entries(scores).sort((a: [string, any], b: [string, any]) => b[1] - a[1]);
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
        <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
            
            <GameBackdrop slug="spotlight" />

            <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
                <Card className="w-full max-w-3xl play-card">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
                            <Lightbulb className="w-10 h-10" />
                            Spotlight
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

export default function SpotlightPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <SpotlightGame />
        </Suspense>
    );
}
