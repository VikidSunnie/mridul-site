'use client';

import { useState } from 'react';
import { Check, Clock, Plus, Users } from 'lucide-react';
import { GAMES, type Game } from '@/lib/games';
import { SELECTIONS } from '@/lib/selections';
import { gameColor } from '@/lib/game-colors';
import { GAME_ICONS } from '@/lib/game-icons';
import { StartSheet, type Pick } from '@/components/start-sheet';

const bySlug = (slug: string) => GAMES.find((g) => g.slug === slug) as Game;

export default function Home() {
  const [pick, setPick] = useState<Pick | null>(null);
  const [mix, setMix] = useState<string[]>([]);

  const open = (e: React.MouseEvent<HTMLElement>, next: Omit<Pick, 'from'>) =>
    setPick({ ...next, from: e.currentTarget.getBoundingClientRect() });
  const toggle = (slug: string) => setMix((m) => (m.includes(slug) ? m.filter((s) => s !== slug) : [...m, slug]));

  return (
    <main className="home">
      <section className="hero">
        <div className="fan" aria-hidden>
          {['the-masquerade', 'link-up', 'spotlight', 'the-impostor', 'against-time'].map((slug, i) => {
            const Icon = GAME_ICONS[slug];
            const c = gameColor(slug);
            return (
              <div key={slug} className="fan-card" style={{ background: c.bg, color: c.ink, '--i': i - 2 } as React.CSSProperties}>
                <Icon />
              </div>
            );
          })}
        </div>
        <h1>Pass the phone. Start the party.</h1>
        <p>Nine games for one screen and a room full of people. No accounts, no downloads.</p>
      </section>

      <section aria-labelledby="games">
        <h2 id="games">Games</h2>
        <div className="tiles">
          {GAMES.map((game) => {
            const Icon = GAME_ICONS[game.slug];
            const c = gameColor(game.slug);
            return (
              <button key={game.id} className="tile" style={{ background: c.bg, color: c.ink }}
                onClick={(e) => open(e, { title: game.title, games: [game], color: c })}>
                <Icon className="tile-icon" />
                <span className="tile-title">{game.title}</span>
                <span className="tile-text">{game.description}</span>
                <span className="tile-meta"><Users /> {game.minPlayers} or more <Clock /> {game.duration}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="sets">
        <h2 id="sets">Play a set</h2>
        <p className="lede">Several games in a row, with one running score.</p>
        <div className="sets">
          {SELECTIONS.map((set) => {
            const games = set.games.map(bySlug);
            return (
              <button key={set.id} className="set" onClick={(e) => open(e, { title: set.title, games, color: gameColor(games[0].slug) })}>
                <span className="set-icons">
                  {games.map((g) => { const Icon = GAME_ICONS[g.slug]; const c = gameColor(g.slug); return <i key={g.slug} style={{ background: c.bg, color: c.ink }}><Icon /></i>; })}
                </span>
                <span className="set-title">{set.title}</span>
                <span className="set-text">{set.description}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="mix">
        <h2 id="mix">Build your own</h2>
        <p className="lede">Pick two or more. They play in the order you tap them.</p>
        <div className="mix">
          {GAMES.map((g) => {
            const at = mix.indexOf(g.slug);
            return (
              <button key={g.id} className="chip" aria-pressed={at >= 0} onClick={() => toggle(g.slug)}>
                {at >= 0 ? <Check /> : <Plus />} {g.title}
              </button>
            );
          })}
        </div>
        <button className="cta" disabled={mix.length < 2} onClick={(e) => open(e, { title: 'Your set', games: mix.map(bySlug), color: gameColor(mix[0]) })}>
          {mix.length < 2 ? 'Pick two games' : `Play ${mix.length} games`}
        </button>
      </section>

      {pick && <StartSheet pick={pick} onClose={() => setPick(null)} />}
    </main>
  );
}
