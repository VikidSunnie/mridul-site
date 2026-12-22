
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Slider } from '@/components/ui/slider';
import { Rocket, Loader, Repeat, Check, X, Trophy } from 'lucide-react';
import { generateLightningRoundQuestions, type GenerateLightningRoundQuestionsOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';

type GameState = 'setup' | 'loading' | 'playing' | 'finished';
type Question = GenerateLightningRoundQuestionsOutput['questions'][0];
type Topic = 'Fine Arts' | 'Classical Music' | 'World Cuisine' | 'Architectural Marvels' | 'Literary Classics' | 'Cultural Traditions' | 'Pop Culture' | 'Science' | 'History' | 'Geography';

const topics: Topic[] = [
    'Fine Arts',
    'Classical Music',
    'World Cuisine',
    'Architectural Marvels',
    'Literary Classics',
    'Cultural Traditions',
    'Pop Culture',
    'Science',
    'History',
    'Geography'
];

function LightningRoundGame() {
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
    const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam || '0', 10) : 0;
    
    // Game State
    const [scores, setScores] = useState<Record<string, number>>({});
    
    // Setup State
    const [selectedTopics, setSelectedTopics] = useState<Topic[]>(['Pop Culture', 'Science']);
    const [numberOfQuestions, setNumberOfQuestions] = useState(10);
    
    // Game State
    const [gameState, setGameState] = useState<GameState>('setup');
    const [questions, setQuestions] = useState<Question[]>([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);

    const handleTopicChange = (topic: Topic) => {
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
                description: 'Please select at least one topic to start the game.',
            });
            return;
        }
        setGameState('loading');
        try {
            // Ensure we don't request more than the schema allows
            const questionsToFetch = Math.min(numberOfQuestions, 20);
            const response = await generateLightningRoundQuestions({ topics: selectedTopics, numberOfQuestions: questionsToFetch });
            
            if (!response.questions || response.questions.length === 0) {
              throw new Error("No questions found for those topics.");
            }
            
            setQuestions(response.questions);
            setScores(Object.fromEntries(activePlayers.map((p: string) => [p, 0])));
            setCurrentQuestionIndex(0);
            setCurrentPlayerIndex(0);
            setGameState('playing');
        } catch (error: any) {
            console.error('Failed to generate Lightning Round questions:', error);
            toast({
                variant: 'destructive',
                title: 'Failed to Start Game',
                description: error.message || 'Could not generate questions. Please try again.',
            });
            setGameState('setup');
        }
    }, [selectedTopics, numberOfQuestions, activePlayers, toast]);

    const handleAnswer = (correct: boolean) => {
        if (correct) {
            const currentPlayer = activePlayers[currentPlayerIndex];
            setScores(prev => ({ ...prev, [currentPlayer]: (prev[currentPlayer] || 0) + 1 }));
        }
        
        // Immediately move to the next question or finish
        if (currentQuestionIndex >= questions.length - 1) {
            setGameState('finished');
        } else {
            setCurrentQuestionIndex(prev => prev + 1);
            setCurrentPlayerIndex(prev => (prev + 1) % activePlayers.length);
        }
    };

    const handlePlaylistEnd = () => {
        if (!playlist) return;
        const games = playlist.split(',');
        
        const finalScores = {...tournamentScores};
        for(const player of activePlayers) {
            finalScores[player] = (finalScores[player] || 0) + (scores[player] || 0);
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
                    <div className="w-full max-w-lg mx-auto space-y-8">
                        <h2 className="text-3xl font-headline text-center">Game Setup</h2>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <Label className="text-lg">Categories (select one or more)</Label>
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
                            <div className="space-y-2">
                                <Label>Number of Questions ({numberOfQuestions})</Label>
                                <Slider value={[numberOfQuestions]} onValueChange={(v) => setNumberOfQuestions(v[0])} min={5} max={20} step={1} />
                            </div>
                        </div>
                        <Button size="lg" className="w-full" onClick={startGame}>Start Lightning Round</Button>
                    </div>
                );
            case 'loading':
                return <GameLoading />;
            case 'playing':
                const currentPlayer = activePlayers[currentPlayerIndex];
                const currentQuestion = questions[currentQuestionIndex];
                if (!currentQuestion) return null;
                return (
                    <div className="space-y-6 text-center w-full max-w-2xl">
                         <div>
                            <p className="text-muted-foreground">Question {currentQuestionIndex + 1} of {questions.length} | Topic: {currentQuestion.topic}</p>
                            <p className="font-headline text-4xl md:text-6xl font-bold">{currentPlayer}'s Turn</p>
                        </div>
                        <div className="bg-secondary/50 p-6 rounded-lg min-h-[12rem] flex items-center justify-center">
                            <p className="text-2xl md:text-3xl font-semibold">{currentQuestion.question}</p>
                        </div>
                        <Card className="bg-muted/40">
                          <CardContent className="p-4">
                            <p className="text-sm text-muted-foreground">Host's View: The Answer Is</p>
                            <p className="text-xl font-bold text-accent">{currentQuestion.answer}</p>
                          </CardContent>
                        </Card>
                        <div className="flex gap-4 justify-center">
                            <Button size="lg" className="w-40 bg-green-600 hover:bg-green-700" onClick={() => handleAnswer(true)}>
                                <Check className="mr-2" /> Correct
                            </Button>
                            <Button size="lg" variant="destructive" className="w-40" onClick={() => handleAnswer(false)}>
                                <X className="mr-2" /> Incorrect
                            </Button>
                        </div>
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
            default: return null;
        }
    };
    
    return (
        <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
            
            <GameBackdrop slug="lightning-round" />

            <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
                <Card className="w-full max-w-3xl play-card">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
                            <Rocket className="w-10 h-10" />
                            Lightning Round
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


export default function LightningRoundPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <LightningRoundGame />
        </Suspense>
    );
}

    