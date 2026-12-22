import { useEffect, useRef, useState } from 'react';
import { firstDigits, inr, monthly, accountFlow, niceDate, short, type Scored } from '@/engine/audit';
import { toTime, type Entry } from '@/engine/ledger';

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(720);
  useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth || 720)); ro.observe(el); return () => ro.disconnect(); }, []);
  return [ref, w] as const;
}

/** Every entry in the period: date across, amount up, risk in colour. */
export function LedgerMap({ rows, selected, onSelect, performance }: { rows: Scored[]; selected?: string; onSelect: (id: string) => void; performance: number }) {
  const [ref, w] = useWidth();
  const h = 300, l = 62, r = 14, t = 16, b = 30;
  const times = rows.map((e) => toTime(e.date)), t0 = Math.min(...times), t1 = Math.max(...times, t0 + 864e5);
  const lo = Math.log10(Math.max(1, Math.min(...rows.map((e) => e.amount || 1)))), hi = Math.log10(Math.max(...rows.map((e) => e.amount), performance, 10)) + 0.1;
  const x = (d: string) => l + ((toTime(d) - t0) / (t1 - t0)) * (w - l - r), y = (a: number) => t + (1 - (Math.log10(Math.max(1, a)) - lo) / (hi - lo)) * (h - t - b);
  const ticks = [1e3, 1e4, 1e5, 1e6, 1e7, 1e8].filter((v) => Math.log10(v) >= lo && Math.log10(v) <= hi);
  const months = [...new Set(rows.map((e) => e.date.slice(0, 7)))].sort();
  const label = (v: number) => (v >= 1e7 ? `${v / 1e7} cr` : v >= 1e5 ? `${v / 1e5} lakh` : v.toLocaleString('en-IN'));
  const order = [...rows].sort((a, c) => a.score - c.score);
  return (
    <div ref={ref} className="map">
      <svg width={w} height={h} role="img" aria-label={`${rows.length} ledger entries by date and amount. ${rows.filter((e) => e.level === 'High').length} are high risk.`}>
        {ticks.map((v) => <g key={v}><line x1={l} x2={w - r} y1={y(v)} y2={y(v)} className="grid" /><text x={l - 8} y={y(v) + 4} textAnchor="end">{label(v)}</text></g>)}
        {months.map((m) => { const px = Math.max(l, x(`${m}-01`)); return <text key={m} x={px} y={h - 8}>{new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}</text>; })}
        {performance > 0 && <><line x1={l} x2={w - r} y1={y(performance)} y2={y(performance)} className="limit" /><text x={w - r} y={y(performance) - 6} textAnchor="end" className="limit-text">Performance materiality</text></>}
        {order.map((e) => (
          <circle key={e.id} cx={x(e.date)} cy={y(e.amount)} r={e.id === selected ? 9 : e.level === 'High' ? 6.5 : e.level === 'Medium' ? 5 : 3} className={`dot ${e.level.toLowerCase()}${e.id === selected ? ' on' : ''}`} onClick={() => onSelect(e.id)}>
            <title>{`${e.id}, ${niceDate(e.date)}, ${inr(e.amount)}`}</title>
          </circle>
        ))}
      </svg>
      <p className="key"><i className="high" />High risk<i className="medium" />Medium<i className="low" />Low</p>
    </div>
  );
}

export function FirstDigits({ entries }: { entries: Entry[] }) {
  const { rows, n, deviation } = firstDigits(entries), max = 0.34;
  return (
    <>
      <div className="digits">{rows.map((r) => (
        <div key={r.digit}><div className="col"><span style={{ transform: `scaleY(${r.actual / max})` }} /><b style={{ bottom: `${(r.expected / max) * 100}%` }} /></div><em>{r.digit}</em><small>{Math.round(r.actual * 100)}%</small></div>
      ))}</div>
      <p className="note">Lines mark the pattern natural figures usually follow (Benford&rsquo;s law). {n < 300 ? 'This ledger is small, so treat gaps as a prompt, not proof.' : deviation < 0.015 ? 'This ledger follows it closely.' : 'This ledger drifts from it a little. Look at the tallest gap first.'}</p>
    </>
  );
}

export function Months({ entries }: { entries: Entry[] }) {
  const rows = monthly(entries), max = Math.max(...rows.map((r) => r.system + r.manual), 1);
  return (
    <div className="months">{rows.map((r) => (
      <div key={r.month}><span>{new Date(`${r.month}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}</span>
        <div className="bar"><i style={{ width: `${(r.system / max) * 100}%` }} /><i className="manual" style={{ width: `${(r.manual / max) * 100}%` }} /></div><b>{short(r.system + r.manual)}</b><small>{Math.round((r.manual / (r.system + r.manual || 1)) * 100)}% manual</small></div>
    ))}</div>
  );
}

export function Flow({ entries, onPick }: { entries: Entry[]; onPick: (pair: string) => void }) {
  const rows = accountFlow(entries), top = rows.slice(0, 9), max = Math.sqrt(top[0]?.total ?? 1);
  return (
    <div className="flow">{top.map((f) => (
      <button key={f.debit + f.credit} onClick={() => onPick(`${f.debit}|${f.credit}`)} aria-label={`${f.credit} to ${f.debit}, ${short(f.total)}, show entries`}>
        <span>{f.credit}</span><svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden><path d="M0 12H100" strokeWidth={Math.max(1.5, (Math.sqrt(f.total) / max) * 20)} /></svg><span>{f.debit}</span><b>{short(f.total)}</b>
      </button>
    ))}</div>
  );
}
