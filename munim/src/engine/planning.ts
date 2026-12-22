import { type Scored } from './audit';

/* Risk by account, sampling by value and a request list. These follow general audit
   practice (risk assessment, monetary unit sampling, client requests). */

export type AccountRisk = { account: string; total: number; entries: number; flagged: number; manual: number; size: 0 | 1 | 2; signs: 0 | 1 | 2; level: 'High' | 'Medium' | 'Low'; response: string };

export function riskByAccount(scored: Scored[], performance: number): AccountRisk[] {
  const m = new Map<string, { total: number; entries: number; flagged: number; manual: number }>();
  for (const e of scored) for (const account of new Set([e.debit, e.credit])) {
    const a = m.get(account) ?? { total: 0, entries: 0, flagged: 0, manual: 0 };
    a.total += e.amount; a.entries++; if (e.level !== 'Low') a.flagged++; if (e.source === 'Manual') a.manual += e.amount;
    m.set(account, a);
  }
  return [...m].map(([account, a]) => {
    const size: 0 | 1 | 2 = a.total >= performance * 5 ? 2 : a.total >= performance ? 1 : 0;
    const signs: 0 | 1 | 2 = a.flagged >= 3 ? 2 : a.flagged ? 1 : 0;
    const level: AccountRisk['level'] = size + signs >= 3 ? 'High' : size + signs === 2 ? 'Medium' : 'Low';
    const response = level === 'High' ? 'Test flagged entries one by one and sample the rest.' : level === 'Medium' ? 'Check the flagged entries, then sample.' : 'Compare with last period. Look closer only if it moved.';
    return { account, ...a, size, signs, level, response };
  }).sort((a, b) => b.size + b.signs - (a.size + a.signs) || b.total - a.total);
}

/** Expected-zero-error factors for monetary unit sampling. */
export const CONFIDENCE = { 80: 1.61, 90: 2.31, 95: 3 } as const;
export type Confidence = keyof typeof CONFIDENCE;
export type SampleItem = Scored & { certain: boolean };

/** Every rupee has an equal chance of being picked, so large entries are always in. */
export function pickSample(scored: Scored[], account: string, performance: number, confidence: Confidence) {
  const pool = account === 'All' ? scored : scored.filter((e) => e.debit === account || e.credit === account);
  const total = pool.reduce((s, e) => s + e.amount, 0), interval = performance / CONFIDENCE[confidence];
  if (!(interval > 0) || !total) return { items: [] as SampleItem[], total, interval: 0, pool: pool.length };
  const items: SampleItem[] = [];
  let next = interval / 2, run = 0; // fixed start, so the same settings always give the same sample
  for (const e of pool) {
    if (e.amount >= interval) { items.push({ ...e, certain: true }); continue; }
    run += e.amount;
    if (run >= next) { items.push({ ...e, certain: false }); next += interval; }
  }
  return { items, total, interval, pool: pool.length };
}

export type Tested = { seen?: boolean; difference?: number };
/** Differences in sampled items stand for the slice of value they represent. */
export function projectDifferences(items: SampleItem[], tested: Record<string, Tested>, interval: number) {
  let found = 0, projected = 0;
  for (const i of items) {
    const d = Math.min(Math.abs(tested[i.id]?.difference ?? 0), i.amount);
    if (!d) continue;
    found += d; projected += i.certain ? d : (d / i.amount) * interval;
  }
  return { found, projected };
}

export type RequestStatus = 'To send' | 'Waiting' | 'Received';
export const NEXT_STATUS: Record<RequestStatus, RequestStatus> = { 'To send': 'Waiting', Waiting: 'Received', Received: 'To send' };
