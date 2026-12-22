
'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Repeat, Trophy, Drama, TimerIcon, Home } from 'lucide-react';
import { createMasqueradeQuirks, type CreateMasqueradeQuirksOutput } from '@/content';
import { useToast } from '@/hooks/use-toast';
import { GameLoading } from '@/components/game-loading';
import { Progress } from '@/components/ui/progress';
import { WinnerConfetti } from '@/components/winner-confetti';
import Link from 'next/link';
import { GameBackdrop } from '@/components/game-backdrop';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';

type GameState = 'setup' | 'loading' | 'role-reveal' | 'discussion' | 'voting' | 'result' | 'finished';
type Role = 'Performer' | 'Jester';
type Quirk = CreateMasqueradeQuirksOutput['quirks'][0];
type PlayerRole = {
  role: Role;
  quirk?: Quirk;
};

const DISCUSSION_TOPICS = [
    "What makes a perfect vacation?",
    "If you could have any superpower, what would it be and why?",
    "What is the most overrated movie of all time?",
    "Describe your dream dinner party guest list.",
    "What's a small thing that brings you joy?"
];

function MasqueradeTimer({ duration, onTimeUp }: { duration: number, onTimeUp: () => void }) {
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
        <div className="w-full max-w-md mx-auto my-4 p-3 rounded-lg shadow-lg border bg-background/80">
            <div className="flex items-center gap-2 mb-1">
                <TimerIcon className="text-primary"/>
                <p className="font-semibold text-primary">Discussion Time</p>
            </div>
            <p className="text-4xl font-bold font-mono text-center">{minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}</p>
            <Progress value={(timeLeft / duration) * 100} className="h-2 mt-2" />
        </div>
    );
}

function TheMasqueradeGame() {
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
  const [roles, setRoles] = useState<Record<string, PlayerRole>>({});
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [revealIndex, setRevealIndex] = useState(0);
  const [votedOutPlayer, setVotedOutPlayer] = useState<string | null>(null);
  const [jester, setJester] = useState<string | null>(null);
  const [currentTopic, setCurrentTopic] = useState('');
  const [timer, setTimer] = useState(300); // Default to 5 minutes (300 seconds)

  const startGame = useCallback(async () => {
    if (allPlayers.length < 3) {
        toast({
            title: "Not Enough Players",
            description: "The Masquerade requires at least 3 players to begin.",
            variant: "destructive"
        });
        return;
    }
    setGameState('loading');
    try {
        const shuffledPlayers = [...allPlayers].sort(() => Math.random() - 0.5);
        const jesterPlayer = shuffledPlayers[0];
        const performerPlayers = shuffledPlayers.slice(1);

        const quirkResponse = await createMasqueradeQuirks({ count: performerPlayers.length, existingQuirks: [] });
        if (quirkResponse.quirks.length < performerPlayers.length) {
            throw new Error("Not enough unique quirks were generated.");
        }
        
        const newRoles: Record<string, PlayerRole> = {};
        
        newRoles[jesterPlayer] = { role: 'Jester' };
        setJester(jesterPlayer);

        performerPlayers.forEach((player, index) => {
            newRoles[player] = { role: 'Performer', quirk: quirkResponse.quirks[index] };
        });

        setRoles(newRoles);
        setRevealIndex(0);
        setVotes({});
        setVotedOutPlayer(null);
        setCurrentTopic(DISCUSSION_TOPICS[Math.floor(Math.random() * DISCUSSION_TOPICS.length)]);
        setGameState('role-reveal');

    } catch (error: any) {
        console.error('Failed to start The Masquerade game:', error);
        toast({ variant: 'destructive', title: 'Failed to Start Game', description: error.message || 'Could not generate game content. Please try again.' });
        setGameState('setup');
    }
  }, [allPlayers, toast]);

  const acknowledgeRole = () => {
    if (revealIndex < allPlayers.length - 1) {
        setRevealIndex(prev => prev + 1);
    } else {
        setGameState('discussion');
    }
  };

  const handleVoteSubmit = (voter: string, votedFor: string) => {
    const newVotes = {...votes, [voter]: votedFor};
    setVotes(newVotes);

    const nextPlayerIndex = allPlayers.indexOf(voter) + 1;
    if (nextPlayerIndex >= allPlayers.length) {
        const voteCounts: Record<string, number> = {};
        Object.values(newVotes).forEach(v => { voteCounts[v] = (voteCounts[v] || 0) + 1; });

        let maxVotes = 0;
        let playersWithMaxVotes: string[] = [];
        Object.keys(voteCounts).forEach(p => {
            if (voteCounts[p] > maxVotes) {
                maxVotes = voteCounts[p];
                playersWithMaxVotes = [p];
            } else if (voteCounts[p] === maxVotes) {
                playersWithMaxVotes.push(p);
            }
        });
        
        const eliminatedPlayer = playersWithMaxVotes.length > 0 ? playersWithMaxVotes[Math.floor(Math.random() * playersWithMaxVotes.length)] : allPlayers[0];

        setVotedOutPlayer(eliminatedPlayer);
        setGameState('result');
    }
  };
  
  const finishGame = () => {
    setGameState('finished');
  }
  
  const handlePlaylistEnd = () => {
    if (!playlist || !votedOutPlayer) return;
    const games = playlist.split(',');
    
    const finalScores = {...tournamentScores};
    const jesterWon = roles[votedOutPlayer].role === 'Jester';

    if (jesterWon && jester) {
        finalScores[jester] = (finalScores[jester] || 0) + 1;
    } else {
        allPlayers.forEach(p => {
            if (roles[p].role === 'Performer') {
                finalScores[p] = (finalScores[p] || 0) + 1;
            }
        });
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
          <div className="space-y-8 w-full text-center max-w-sm mx-auto">
            <h2 className="text-3xl font-headline">Game Setup</h2>
             <div className="space-y-4 text-left">
                <Label htmlFor="timer-slider" className="text-lg font-semibold">Discussion Timer</Label>
                <div className="flex items-center gap-4">
                  <Slider
                    id="timer-slider"
                    min={240}
                    max={600}
                    step={60}
                    value={[timer]}
                    onValueChange={(value) => setTimer(value[0])}
                  />
                  <span className="font-bold text-lg w-20 text-center">{timer / 60} min</span>
                </div>
                <p className="text-sm text-muted-foreground">Set the time for the main discussion round.</p>
              </div>

            <p className="text-muted-foreground">One player is the Jester with no secret quirk—their goal is to get voted out. The other players are Performers, each with a unique quirk. Can the Performers identify the Jester?</p>
            <Button size="xl" onClick={startGame} className="w-full" disabled={allPlayers.length < 3}>
                {allPlayers.length < 3 ? "Requires 3+ Players" : "Begin the Masquerade"}
            </Button>
          </div>
        );
      case 'loading':
        return <GameLoading />;
      case 'role-reveal':
          const playerToReveal = allPlayers[revealIndex];
          const playerRole = roles[playerToReveal];
          if (!playerRole) return <GameLoading messages={['Assigning roles...']} />;
        return (
            <div className="text-center space-y-6 animate-fade-in">
                <p className="text-2xl">Pass the device to</p>
                <p className="text-6xl font-bold font-headline">{playerToReveal}</p>
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle>Your Secret Role: <span className="text-accent">{playerRole.role}</span></CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         {playerRole.role === 'Performer' && playerRole.quirk && (
                             <div className="bg-secondary/50 p-4 rounded-lg">
                                <p className="font-semibold text-lg text-primary">Your Quirk:</p>
                                <p className="font-bold text-accent text-xl">{playerRole.quirk.quirk}</p>
                                <p className="text-sm text-muted-foreground mt-1">{playerRole.quirk.description}</p>
                                <p className="text-xs text-muted-foreground mt-4 font-bold">Your Goal: Identify the Jester who has no quirk.</p>
                             </div>
                         )}
                         {playerRole.role === 'Jester' && (
                             <div className="bg-secondary/50 p-4 rounded-lg">
                                 <p className="font-semibold text-lg text-primary">You have NO quirk.</p>
                                 <p className="text-muted-foreground mt-1">Blend in with the Performers who all have secret behavioral quirks. Act suspicious, make them think you have a quirk!</p>
                                 <p className="text-xs text-muted-foreground mt-4 font-bold">Your Goal: Get voted out by the group to win.</p>
                             </div>
                         )}
                        <Button size="lg" className="w-full" onClick={acknowledgeRole}>Got It</Button>
                    </CardContent>
                </Card>
            </div>
        );
       case 'discussion':
        return (
             <div className="text-center max-w-2xl mx-auto space-y-6 animate-fade-in">
                <h2 className="text-4xl font-headline">Discussion Round</h2>
                 <MasqueradeTimer duration={timer} onTimeUp={() => setGameState('voting')} />
                <Card>
                    <CardHeader><CardTitle>Topic of Conversation</CardTitle></CardHeader>
                    <CardContent>
                        <p className="text-2xl font-semibold text-accent">{currentTopic}</p>
                        <p className="text-muted-foreground mt-2">Discuss this topic as a group. Performers, remember your quirks! Jester, fake it! Everyone, try to spot who doesn't belong.</p>
                    </CardContent>
                </Card>
                <Button size="lg" onClick={() => setGameState('voting')}>Proceed to Voting</Button>
            </div>
        );
      case 'voting':
        return (
            <div className="text-center max-w-2xl mx-auto space-y-6 animate-fade-in">
                <h2 className="text-4xl font-headline">Vote!</h2>
                <VotingScreen players={allPlayers} onVote={handleVoteSubmit} votes={votes} />
            </div>
        );
      case 'result':
          if(!votedOutPlayer) return null;
          const wasJester = roles[votedOutPlayer].role === 'Jester';
          return (
            <div className="text-center max-w-lg mx-auto space-y-6 animate-fade-in">
                <h2 className="text-4xl font-headline">The Votes Are In!</h2>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">The group has accused...</CardTitle>
                        <p className="text-5xl font-bold font-headline text-primary">{votedOutPlayer}</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-3xl font-bold">Their role was... <span className={wasJester ? "text-green-500" : "text-destructive"}>{roles[votedOutPlayer].role}!</span></p>
                    </CardContent>
                </Card>
                <Button size="lg" onClick={finishGame}>See Winners</Button>
            </div>
          );
      case 'finished':
          const isTournament = !!playlist;
          if(!votedOutPlayer || !jester) return null;
          const jesterWon = roles[votedOutPlayer].role === 'Jester';
          const performers = allPlayers.filter(p => roles[p].role === 'Performer');
          const winners = jesterWon ? [jester] : performers;

          return (
             <div className="space-y-6 text-center w-full max-w-md mx-auto">
                <WinnerConfetti />
                <Trophy className="w-24 h-24 mx-auto text-amber-400 " />
                <h2 className="text-5xl font-headline">{jesterWon ? "The Jester Wins!" : "The Performers Win!"}</h2>
                <div className="bg-amber-400/20 p-6 rounded-lg">
                     <CardTitle className="text-2xl font-bold">
                        {winners.length > 1 ? 'Winners!' : 'Winner!'}
                    </CardTitle>
                    <p className="text-4xl font-bold font-headline text-accent">
                        {winners.join(' & ')}
                    </p>
                </div>
                <Card>
                    <CardHeader>
                        <CardDescription>
                            {jesterWon ? `${jester} successfully tricked the group into voting them out.` : "The Performers correctly identified the Jester."}
                        </CardDescription>
                    </CardHeader>
                </Card>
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

      default:
        return null;
    }
  };

  return (
    <main className="min-h-screen flex flex-col items-center justify-center text-center p-4">
      <GameBackdrop slug="the-masquerade" />
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-900/50 via-purple-900/50 to-pink-900/50 opacity-70"></div>
      <div className="relative z-20 container mx-auto flex flex-col items-center justify-center">
        <Card className="w-full max-w-3xl play-card">
          <CardHeader>
            <CardTitle className="flex items-center justify-center gap-4 text-4xl font-headline text-primary">
              <Drama className="w-10 h-10" />
              The Masquerade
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

function VotingScreen({ players, onVote, votes }: { players: string[], onVote: (voter: string, votedFor: string) => void, votes: Record<string, string>}) {
    const currentVoter = players.find(p => !votes[p]);

    if (!currentVoter) {
        return <GameLoading messages={['Tallying votes...']} />;
    }

    return (
        <div className="space-y-4 text-center">
            <h2 className="text-3xl font-headline">It's <span className="text-accent font-bold">{currentVoter}'s</span> turn to vote.</h2>
            <p className="text-muted-foreground">Whose behavior was the most suspicious?</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4">
                {players.filter(p => p !== currentVoter).map(player => (
                    <Button key={player} variant="outline" size="lg" onClick={() => onVote(currentVoter, player)}>
                        {player}
                    </Button>
                ))}
            </div>
        </div>
    )
}

export default function TheMasqueradePage() {
  return (
    <Suspense fallback={<GameLoading fullScreen={true} />}>
      <TheMasqueradeGame />
    </Suspense>
  );
}
