
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Shield, Loader, Repeat, UserCheck, UserX, Trophy, Users, Vote } from 'lucide-react';
import { IMPOSTOR_TOPICS, generateImpostorWordSets, type GenerateImpostorWordSetsOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';


type GameState = 'setup' | 'loading' | 'role-reveal' | 'playing' | 'voting' | 'result' | 'finished';
type PlayerRole = 'Civilian' | 'Impostor';

function TheImpostorGame() {
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const router = useRouter();

    const playersParam = searchParams.get('players');
    const gameMaster = searchParams.get('gameMaster');
    const timer = searchParams.get('timer') || '90';
    const playlist = searchParams.get('playlist');
    const gameIndexParam = searchParams.get('gameIndex');
    const scoresParam = searchParams.get('scores');
    
    const allPlayersRaw: string[] = playersParam ? JSON.parse(playersParam) : [];
    const activePlayers = allPlayersRaw.filter((p: string) => p !== gameMaster);
    const tournamentScores = scoresParam ? JSON.parse(scoresParam) : {};
    const currentGameIndex = gameIndexParam ? parseInt(gameIndexParam) : 0;
    
    // Setup State
    const [topic, setTopic] = useState(IMPOSTOR_TOPICS[0]);
    
    // Game State
    const [gameState, setGameState] = useState<GameState>('setup');
    const [words, setWords] = useState<GenerateImpostorWordSetsOutput | null>(null);
    const [roles, setRoles] = useState<Record<string, { role: PlayerRole, word: string }>>({});
    const [alivePlayers, setAlivePlayers] = useState<string[]>([]);
    const [clues, setClues] = useState<Record<string, string>>({});
    const [votes, setVotes] = useState<Record<string, string>>({});
    const [round, setRound] = useState(1);
    const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
    const [revealIndex, setRevealIndex] = useState(0);
    const [lastEliminated, setLastEliminated] = useState<{player: string, wasImpostor: boolean} | null>(null);

    const startGame = useCallback(async () => {
        if (activePlayers.length < 3) {
            toast({
                title: "Not Enough Players",
                description: "The Impostor requires at least 3 active players.",
                variant: "destructive"
            });
            return;
        }
        setGameState('loading');
        try {
            const wordSet = await generateImpostorWordSets({ topic });
            setWords(wordSet);

            const shuffledPlayers = [...activePlayers].sort(() => Math.random() - 0.5);
            const impostorPlayer = shuffledPlayers[0];
            const newRoles: Record<string, { role: PlayerRole, word: string }> = {};
            for (const player of activePlayers) {
                newRoles[player] = {
                    role: player === impostorPlayer ? 'Impostor' : 'Civilian',
                    word: player === impostorPlayer ? wordSet.impostorWord : wordSet.majorityWord
                };
            }
            setRoles(newRoles);
            
            setAlivePlayers(activePlayers);
            setClues({});
            setVotes({});
            setRound(1);
            setCurrentPlayerIndex(0);
            setRevealIndex(0);
            setLastEliminated(null);
            setGameState('role-reveal');

        } catch (error: any) {
            console.error('Failed to generate Impostor word sets:', error);
            toast({
                variant: 'destructive',
                title: 'Failed to Start Game',
                description: error.message || 'Could not generate word sets. Please try again.',
            });
            setGameState('setup');
        }
    }, [topic, activePlayers, toast]);
    
    const acknowledgeRole = () => {
        if (revealIndex < activePlayers.length - 1) {
            setRevealIndex(prev => prev + 1);
        } else {
            setCurrentPlayerIndex(0);
            setGameState('playing');
        }
    };
    
    const handleClueSubmit = (clue: string) => {
        if (!clue.trim()) return;
        const currentPlayer = alivePlayers[currentPlayerIndex];
        setClues(prev => ({...prev, [currentPlayer]: clue}));

        const nextPlayerIndex = (currentPlayerIndex + 1) % alivePlayers.length;
        setCurrentPlayerIndex(nextPlayerIndex);

        if (Object.keys(clues).length + 1 === alivePlayers.length) {
            setCurrentPlayerIndex(0);
            setGameState('voting');
        }
    };
    
    const handleVoteSubmit = (voter: string, vote: string) => {
        const finalVotes = {...votes, [voter]: vote};
        setVotes(finalVotes);

        const nextPlayerIndex = alivePlayers.indexOf(voter) + 1;
        
        if (nextPlayerIndex >= alivePlayers.length) {
            // All votes are in, process the result
            const voteCounts: Record<string, number> = {};
            Object.values(finalVotes).forEach(v => { voteCounts[v] = (voteCounts[v] || 0) + 1 });
            
            let maxVotes = 0;
            let playersWithMaxVotes: string[] = [];
            for (const player in voteCounts) {
                if (voteCounts[player] > maxVotes) {
                    maxVotes = voteCounts[player];
                    playersWithMaxVotes = [player];
                } else if (voteCounts[player] === maxVotes) {
                    playersWithMaxVotes.push(player);
                }
            }

            const eliminatedPlayer = playersWithMaxVotes.length > 0 
                ? playersWithMaxVotes[Math.floor(Math.random() * playersWithMaxVotes.length)] 
                : alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
            
            const wasImpostor = roles[eliminatedPlayer].role === 'Impostor';
            setLastEliminated({ player: eliminatedPlayer, wasImpostor });

            setGameState('result');
        }
    };

    const nextRound = () => {
        if (!lastEliminated) return;

        if (lastEliminated.wasImpostor) {
            setGameState('finished');
            return;
        }

        const newAlivePlayers = alivePlayers.filter(p => p !== lastEliminated.player);
        setAlivePlayers(newAlivePlayers);
        
        if (newAlivePlayers.length <= 2) {
             setGameState('finished');
             return;
        }

        setRound(prev => prev + 1);
        setClues({});
        setVotes({});
        setCurrentPlayerIndex(0);
        setGameState('playing');
    };

    const handlePlaylistEnd = () => {
        if (!playlist) return;
        const games = playlist.split(',');
        
        const impostor = Object.keys(roles).find(p => roles[p].role === 'Impostor')!;
        const impostorWon = !lastEliminated?.wasImpostor;

        const finalScores = {...tournamentScores};
        if (impostorWon) {
             finalScores[impostor] = (finalScores[impostor] || 0) + 1;
        } else {
            activePlayers.forEach(p => {
                if (roles[p].role === 'Civilian') {
                    finalScores[p] = (finalScores[p] || 0) + 1;
                }
            });
        }


        if (currentGameIndex < games.length - 1) {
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
          const params = new URLSearchParams();
          params.set('scores', JSON.stringify(finalScores));
          router.push(`/tournament/end?${params.toString()}`);
        }
    };

    const restartGame = () => {
        setGameState('setup');
    };

    const renderContent = () => {
        const currentPlayer = alivePlayers[currentPlayerIndex];

        switch (gameState) {
            case 'setup':
                return (
                    <div className="w-full max-w-sm mx-auto space-y-8">
                        <h2 className="text-3xl font-headline text-center">Game Setup</h2>
                        <div className="space-y-2">
                            <Label>Word Pair Topic</Label>
                            <div className="flex flex-wrap justify-center gap-2">{IMPOSTOR_TOPICS.map(t => <button key={t} type="button" aria-pressed={t === topic} onClick={() => setTopic(t)} className="chip">{t}</button>)}</div>
                        </div>
                        <Button size="lg" className="w-full" onClick={startGame} disabled={activePlayers.length < 3}>
                            Start Game (Requires 3+ players)
                        </Button>
                    </div>
                );
            case 'loading':
                return <GameLoading />;
            
            case 'role-reveal':
                const playerToReveal = activePlayers[revealIndex];
                const playerInfo = roles[playerToReveal];
                if (!playerInfo) return null;
                return (
                    <div className="text-center space-y-6 animate-fade-in">
                        <p className="text-2xl">Pass the device to</p>
                        <p className="text-6xl font-bold font-headline">{playerToReveal}</p>
                        <Card className="max-w-md mx-auto">
                            <CardHeader><CardTitle>Your Secret Word</CardTitle></CardHeader>
                            <CardContent className="space-y-4">
                                <p className="text-4xl font-bold text-accent">{playerInfo.word}</p>
                                <p className="text-muted-foreground">Your role is <span className="font-semibold">{playerInfo.role}</span>. Give clues to prove you're a Civilian.</p>
                                <Button size="lg" className="w-full" onClick={acknowledgeRole}>Got It</Button>
                            </CardContent>
                        </Card>
                    </div>
                );
            
            case 'playing':
                 return <PlayerTurn player={currentPlayer} alivePlayers={alivePlayers} title="Give a Clue" description="Give a one-word clue about your secret word." buttonText="Submit Clue" onSubmit={handleClueSubmit} clues={clues} />;
            
            case 'voting':
                 const currentVoter = alivePlayers.find(p => !votes[p]);
                 if (!currentVoter) {
                     return <GameLoading messages={["Tallying votes..."]} />;
                 }
                 return <VotingScreen players={alivePlayers.filter(p => p !== currentVoter)} onVote={(votedFor) => handleVoteSubmit(currentVoter, votedFor)} voter={currentVoter} />;
           
            case 'result':
                return (
                    <div className="text-center space-y-6 animate-fade-in">
                        <h2 className="text-4xl font-headline">Round {round} Over!</h2>
                        {lastEliminated && (
                             <Card className="max-w-md mx-auto">
                                <CardHeader>
                                    <CardTitle>Player Eliminated!</CardTitle>
                                    <p className="text-5xl font-bold font-headline text-primary">{lastEliminated.player}</p>
                                </CardHeader>
                                <CardContent className="flex items-center justify-center gap-4 text-3xl font-bold">
                                    {lastEliminated.wasImpostor ? <UserCheck className="w-10 h-10 text-green-500" /> : <UserX className="w-10 h-10 text-destructive" />}
                                    <p>They were {lastEliminated.wasImpostor ? "The Impostor!" : "a Civilian!"}</p>
                                </CardContent>
                            </Card>
                        )}
                        <Button size="lg" onClick={nextRound}>Continue</Button>
                    </div>
                )

            case 'finished':
                 const impostor = Object.keys(roles).find(p => roles[p].role === 'Impostor')!;
                 const impostorWon = alivePlayers.length <= 2 && !lastEliminated?.wasImpostor;
                 const civilians = activePlayers.filter(p => roles[p].role === 'Civilian');
                 const winners = impostorWon ? [impostor] : civilians;

                 const isTournament = !!playlist;
                 return (
                    <div className="text-center max-w-md mx-auto space-y-6">
                        <WinnerConfetti />
                        <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
                        <h2 className="text-5xl font-headline">{impostorWon ? "Impostor Wins!" : "Civilians Win!"}</h2>
                        
                        <div className="bg-amber-400/20 p-6 rounded-lg">
                            <CardTitle className="text-2xl font-bold">
                                {winners.length > 1 ? 'Winners!' : 'Winner!'}
                            </CardTitle>
                            <p className="text-4xl font-bold font-headline text-accent">
                                {winners.join(' & ')}
                            </p>
                        </div>
                        
                        <Card>
                             <CardHeader><CardTitle>Game Roles</CardTitle></CardHeader>
                             <CardContent className="space-y-3 text-left">
                                <p><span className="font-semibold">The Impostor was:</span> {impostor}</p>
                                <p><span className="font-semibold">Civilian Word:</span> {words?.majorityWord}</p>
                                <p><span className="font-semibold">Impostor Word:</span> {words?.impostorWord}</p>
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
            
            <GameBackdrop slug="the-impostor" />
            <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
                <Card className="w-full max-w-4xl play-card">
                    <CardHeader>
                        <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
                            <Shield className="w-10 h-10" /> The Impostor
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="min-h-[40rem] flex items-center justify-center">
                        {renderContent()}
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}

function PlayerTurn({player, title, description, buttonText, onSubmit, clues}: { player: string; alivePlayers: string[]; title: string; description: string; buttonText: string; onSubmit: (value: string) => void; clues: Record<string, string>; isVoting?: boolean }) {
    const [value, setValue] = useState('');
    
    const handleSubmit = () => {
        if (!value.trim()) return;
        onSubmit(value);
        setValue('');
    }

    return (
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <Card>
                <CardHeader>
                    <CardTitle>Clues</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                    {Object.keys(clues).length > 0 ? Object.entries(clues).map(([p, clue]) => (
                        <div key={p} className="flex justify-between items-center bg-secondary/50 p-3 rounded-md text-lg">
                           <span className="font-semibold">{p}:</span>
                           <span>{clue}</span>
                        </div>
                    )) : <p className="text-muted-foreground text-center">No clues yet. You're first!</p>}
                </CardContent>
            </Card>
            <div className="space-y-4">
                <h2 className="text-3xl font-headline text-center">{player}'s Turn</h2>
                <Card>
                    <CardHeader>
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                       <div className="flex gap-2">
                            <Input value={value} onChange={e => setValue(e.target.value)} placeholder="Your one-word clue..." onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
                            <Button onClick={handleSubmit}>{buttonText}</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}

function VotingScreen({ players, onVote, voter }: { players: string[], onVote: (votedFor: string) => void, voter: string }) {
    return (
        <div className="space-y-4 text-center">
            <h2 className="text-3xl font-headline">It's <span className="text-accent font-bold">{voter}'s</span> turn to vote.</h2>
            <p className="text-muted-foreground">Who do you believe is the Impostor?</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4">
                {players.map(player => (
                    <Button key={player} variant="outline" size="lg" onClick={() => onVote(player)}>
                        {player}
                    </Button>
                ))}
            </div>
        </div>
    )
}

export default function TheImpostorPage() {
    return (
        <Suspense fallback={<GameLoading fullScreen={true} />}>
            <TheImpostorGame />
        </Suspense>
    );
}
