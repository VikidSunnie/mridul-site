'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { X } from 'lucide-react';
import type { Game } from '@/lib/games';
import { GAME_ICONS } from '@/lib/game-icons';

export type Pick = { title: string; games: Game[]; color: { bg: string; ink: string }; from: DOMRect };

const KEY = 'gamenight-players';
const SPRING = 'cubic-bezier(0.32, 0.72, 0, 1)';
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function savedPlayers(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((n) => typeof n === 'string') : [];
  } catch {
    return [];
  }
}

/** Grows out of the tile that was tapped, holds the rules and the player list. */
export function StartSheet({ pick, onClose }: { pick: Pick; onClose: () => void }) {
  const router = useRouter();
  const sheet = useRef<HTMLDivElement>(null);
  const scrim = useRef<HTMLDivElement>(null);
  const people = useRef<HTMLUListElement>(null);
  const [players, setPlayers] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [host, setHost] = useState('');

  const single = pick.games.length === 1;
  const game = pick.games[0];
  const Icon = GAME_ICONS[game.slug];
  const canHost = single && ['the-heist', 'the-impostor'].includes(game.slug);
  const needed = Math.max(...pick.games.map((g) => g.minPlayers));
  const active = players.filter((p) => p !== host);
  const missing = needed - active.length;

  useEffect(() => { setPlayers(savedPlayers()); }, []);

  const transformFrom = useCallback(() => {
    const to = sheet.current!.getBoundingClientRect();
    const f = pick.from;
    return `translate(${f.left + f.width / 2 - (to.left + to.width / 2)}px, ${f.top + f.height / 2 - (to.top + to.height / 2)}px) scale(${Math.max(0.2, f.width / to.width)})`;
  }, [pick]);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    document.documentElement.style.overflow = 'hidden';
    sheet.current?.focus();
    if (!calm()) {
      sheet.current?.animate([{ transform: transformFrom(), opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: SPRING });
      scrim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
    }
    return () => { document.documentElement.style.overflow = ''; previous?.focus?.(); };
  }, [transformFrom]);

  const close = useCallback(() => {
    if (calm() || !sheet.current) return onClose();
    scrim.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    sheet.current.animate([{ transform: 'none', opacity: 1 }, { transform: transformFrom(), opacity: 0 }], { duration: 260, easing: SPRING, fill: 'forwards' }).onfinish = onClose;
  }, [onClose, transformFrom]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose(); // keyboard closes at once
      if (e.key !== 'Tab' || !sheet.current) return;
      const items = [...sheet.current.querySelectorAll<HTMLElement>('button:not(:disabled), input, select')];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet.current)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = (next: string[]) => {
    setPlayers(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode: names last for this visit */ }
  };
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    if (n && !players.some((p) => p.toLowerCase() === n.toLowerCase())) save([...players, n]);
    setName('');
    requestAnimationFrame(() => people.current?.scrollIntoView({ block: 'nearest' }));
  };

  const start = () => {
    const q = new URLSearchParams({ players: JSON.stringify(players) });
    if (host) q.set('gameMaster', host);
    if (!single) {
      q.set('playlist', pick.games.map((g) => g.slug).join(','));
      q.set('gameIndex', '0');
      q.set('scores', JSON.stringify(Object.fromEntries(active.map((p) => [p, 0]))));
    }
    router.push(`/play/${game.slug}?${q}`);
  };

  return (
    <div className="sheet-wrap">
      <div className="scrim" ref={scrim} onClick={close} />
      <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="sheet-title" tabIndex={-1}>
        <header style={{ background: pick.color.bg, color: pick.color.ink }}>
          {single && <Icon className="sheet-icon" />}
          <h2 id="sheet-title">{pick.title}</h2>
          <p>{single ? game.howToPlay.objective : pick.games.map((g) => g.title).join(', then ')}</p>
          <button className="sheet-close" onClick={close} aria-label="Close"><X /></button>
        </header>
        <div className="sheet-body">
          {single && (
            <>
              <h3>How to play</h3>
              <ol>{game.howToPlay.rules.map((r) => <li key={r}>{r}</li>)}</ol>
            </>
          )}
          <h3>Who is playing?</h3>
          <form onSubmit={add} className="add">
            <input id="player-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a name" aria-label="Player name" maxLength={20} autoComplete="off" />
            <button className="chip" type="submit">Add</button>
          </form>
          <ul className="people" ref={people}>
            {players.map((p) => (
              <li key={p}>{p}<button onClick={() => { save(players.filter((x) => x !== p)); if (host === p) setHost(''); }} aria-label={`Remove ${p}`}><X /></button></li>
            ))}
          </ul>
          {canHost && players.length > 0 && (
            <label className="host">Game master (optional, does not play)
              <select id="game-master" value={host} onChange={(e) => setHost(e.target.value)}>
                <option value="">Nobody</option>
                {players.map((p) => <option key={p}>{p}</option>)}
              </select>
            </label>
          )}
        </div>
        <footer>
          <button className="cta" disabled={missing > 0} onClick={start}>
            {missing > 0 ? `Add ${missing} more ${missing === 1 ? 'player' : 'players'}` : 'Start'}
          </button>
        </footer>
      </div>
    </div>
  );
}
