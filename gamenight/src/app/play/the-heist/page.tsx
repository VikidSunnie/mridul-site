
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Diamond, Repeat, Trophy, ShieldCheck, ShieldX, TimerIcon, Home } from 'lucide-react';
import { designTheHeistScenarios, type DesignTheHeistScenariosOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { Progress } from '@/components/ui/progress';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';

type GameState = 'setup' | 'loading' | 'briefing' | 'playing' | 'result' ;
type Difficulty = 'easy' | 'medium' | 'hard';
type Scenario = DesignTheHeistScenariosOutput['scenarios'][0];

function HeistTimer({ duration, onTimeUp }: { duration: number, onTimeUp: () => void }) {
    const [timeLeft, setTimeLeft] = useState(duration);

    useEffect(() => {
        if (timeLeft <= 0) {
            onTimeUp();
            return;
        }

        const timer = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [timeLeft, onTimeUp]);

    const minutes = Math.floor(timeLeft / 60);
    const seconds = timeLeft % 60;

    return (
        <div className="fixed top-4 right-4 bg-background/80 backdrop-blur-sm p-3 rounded-lg shadow-lg border w-48 z-50">
            <div className="flex items-center gap-2 mb-1">
                <TimerIcon className="text-primary"/>
                <p className="font-semibold text-primary">Time Left</p>
            </div>
            <p className="text-3xl font-bold font-mono text-center">{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}</p>
            <Progress value={(timeLeft / duration) * 100} className="h-2 mt-2" />
        </div>
    );
}


function TheHeistGame() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { toast } = useToast();

    const playersParam = searchParams.get('players');
    const gameMaster = searchParams.get('gameMaster');
    const playlist = searchParams.get('playlist');
    const gameIndexParam = searchParams.get('gameIndex');
    const scoresParam = searchParams.get('scores');
    
    // Parsed values
    const allPlayersRaw: string[] = playersParam ? JSON.parse(playersParam) : [];
    const activePlayers = allPlayersRaw.filter((p: string) => p !== gameMaster);
    const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
    const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam) : 0;

    // Setup State
    const [difficulty, setDifficulty] = useState<Difficulty>('medium');
    const [timer, setTimer] = useState(120);
    
    // Game State
    const [gameState, setGameState] = useState<GameState>('setup');
    const [scenario, setScenario] = useState<Scenario | null>(null);
    const [heistResult, setHeistResult] = useState<boolean | null>(null);

    const startGame = useCallback(async () => {
        setGameState('loading');
        try {
            const response = await designTheHeistScenarios({ difficultyLevel: difficulty, numberOfScenarios: 1 });
            setScenario(response.scenarios[0]);
            setHeistResult(null);
            setGameState('briefing');
        } catch (error: any) {
            console.error('Failed to design heist scenario:', error);
            toast({
                variant: 'destructive',
                title: 'Failed to Start Game',
                description: error.message || 'Could not design a scenario. Please try again.',
            });
            setGameState('setup');
        }
    }, [difficulty, toast]);

    const handleHeistOutcome = (success: boolean) => {
        setHeistResult(success);
        setGameState('result');
    };

    const handlePlaylistEnd = () => {
        if (!playlist) return;
        const games = playlist.split(',');
        
        const finalScores = {...tournamentScores};
        if(heistResult) { // If heist was a success, give all players a point
            for(const player of activePlayers) {
                finalScores[player] = (finalScores[player] || 0) + 1;
            }
        }

        if (currentGameIndex < games.length - 1) {
          // Go to next game in playlist
          const nextGameSlug = games[currentGameIndex + 1];
          const params = new URLSearchParams(searchParams.toString());
          params.set('gameIndex', (currentGameIndex + 1).toString());
          params.set('scores', JSON.stringify(finalScores));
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
        switch (gameState) {
            case 'setup':
                return (
                    <div className="w-full max-w-sm mx-auto space-y-8">
                        <h2 className="text-3xl font-headline text-center">Heist Setup</h2>
                        <div className="space-y-4">
                             <Label className="text-lg font-semibold">Select Difficulty</Label>
                            <RadioGroup value={difficulty} onValueChange={(v: Difficulty) => setDifficulty(v)} className="grid grid-cols-3 gap-4">
                                {['easy', 'medium', 'hard'].map((level) => (
                                    <div key={level}>
                                    <RadioGroupItem value={level} id={`diff-${level}`} className="sr-only" />
                                    <Label htmlFor={`diff-${level}`} className={`flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-colors capitalize ${difficulty === level ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent border-input hover:bg-secondary'}`}>
                                        {level}
                                    </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                        <div className="space-y-4">
                            <Label className="text-lg font-semibold">Heist Timer</Label>
                            <RadioGroup value={String(timer)} onValueChange={(v) => setTimer(parseInt(v))} className="grid grid-cols-4 gap-2">
                                {[90, 120, 180, 240].map((time) => (
                                    <div key={time}>
                                        <RadioGroupItem value={String(time)} id={`time-${time}`} className="sr-only" />
                                        <Label htmlFor={`time-${time}`} className={`flex items-center justify-center p-4 rounded-lg border-2 cursor-pointer transition-colors ${timer === time ? 'bg-primary text-primary-foreground border-primary' : 'bg-transparent border-input hover:bg-secondary'}`}>
                                            {time}s
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                        <Button size="lg" className="w-full" onClick={startGame}>Design the Heist</Button>
                    </div>
                );
            case 'loading':
                return <GameLoading />;
            case 'briefing':
                if (!scenario) return null;
                return (
                     <div className="text-center max-w-2xl mx-auto space-y-6 animate-fade-in">
                        <h2 className="text-4xl font-headline text-accent">{scenario.title}</h2>
                        <Card>
                            <CardHeader><CardTitle>Mission Briefing</CardTitle></CardHeader>
                            <CardContent>
                                <p className="text-lg text-muted-foreground">{scenario.description}</p>
                            </CardContent>
                        </Card>
                         <Button size="lg" onClick={() => setGameState('playing')}>Begin Heist ({timer}s)</Button>
                    </div>
                );
             case 'playing':
                if (!scenario) return null;
                return (
                    <>
                     <HeistTimer duration={timer} onTimeUp={() => handleHeistOutcome(false)} />
                     <div className="text-center max-w-2xl mx-auto space-y-6">
                        <h2 className="text-4xl font-headline">{scenario.title}</h2>
                         <Card>
                            <CardHeader><CardTitle>Objective</CardTitle></CardHeader>
                            <CardContent>
                                <p className="text-xl font-semibold">{scenario.completionCriteria}</p>
                                <p className="text-muted-foreground mt-4">As a team, you have {timer} seconds to discuss and perform your heist. The host decides if you succeed.</p>
                            </CardContent>
                        </Card>
                        <div className="flex gap-4 justify-center">
                            <Button size="lg" className="w-48 bg-green-600 hover:bg-green-700" onClick={() => handleHeistOutcome(true)}>
                                <ShieldCheck className="mr-2"/> Mission Accomplished
                            </Button>
                            <Button size="lg" variant="destructive" className="w-48" onClick={() => handleHeistOutcome(false)}>
                                <ShieldX className="mr-2"/> Mission Failed
                            </Button>
                        </div>
                    </div>
                    </>
                );
            case 'result':
                const isTournament = !!playlist;
                return (
                    <div className="space-y-6 text-center w-full max-w-md mx-auto">
                        {heistResult && <WinnerConfetti />}
                        {heistResult ? <Trophy className="w-24 h-24 mx-auto text-amber-400 " /> : <ShieldX className="w-24 h-24 mx-auto text-destructive" />}
                        <h2 className="text-5xl font-headline">{heistResult ? "Heist Successful!" : "Heist Failed!"}</h2>
                        <p className="text-2xl">{heistResult ? "Your team pulled it off! The prize is yours." : "Better luck next time. The vault remains sealed."}</p>
                        {heistResult && (
                            <div className="bg-amber-400/20 p-6 rounded-lg">
                                <CardTitle className="text-2xl font-bold">Winners!</CardTitle>
                                <p className="text-3xl font-bold font-headline text-accent">
                                    {activePlayers.join(' & ')}
                                </p>
                            </div>
                        )}
                        <div className="flex flex-col sm:flex-row gap-4 mt-8">
                            <Button asChild variant="outline" size="lg" className="flex-1">
                                <Link href="/">New Game</Link>
                            </Button>
                            <Button onClick={isTournament ? handlePlaylistEnd : restartGame} size="lg" className="flex-1">
                                {isTournament ? 'Continue Tournament' : <><Repeat className="mr-2" /> Plan Another Heist</>}
                            </Button>
                        </div>
                    </div>
                );
        }
    };
    
    return (
        <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
            
            <GameBackdrop slug="the-heist" />

            <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
                <Card className="w-full max-w-3xl play-card">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
                            <Diamond className="w-10 h-10" />
                            The Heist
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

export default function TheHeistPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <TheHeistGame />
        </Suspense>
    );
}
