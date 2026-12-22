import { inr, niceDate, short, testOf, TESTS, type GstRow, type Scored } from './audit';

export type Answer = { text: string; refs: string[] };
export type Facts = { scored: Scored[]; gaps: string[]; gst: GstRow[]; overall: number; performance: number };
export const SUGGESTIONS = ['Which entries are riskiest?', 'What did Admin post?', 'Any possible duplicates?', 'Is any GST credit at risk?', 'How was materiality set?'];

/** Answers from the ledger itself. It never guesses: no match means it says so. */
export function answer(question: string, f: Facts): Answer {
  const q = question.toLowerCase();
  const list = (rows: Scored[], lead: string): Answer => rows.length
    ? { text: `${lead}\n${rows.slice(0, 5).map((e) => `${e.id}, ${niceDate(e.date)}: ${inr(e.amount)}, ${e.debit} to ${e.credit}. ${e.hits.map((h) => testOf(h).name).join('; ') || 'No flags'}.`).join('\n')}`, refs: rows.slice(0, 5).map((e) => e.id) }
    : { text: 'No entries match that.', refs: [] };
  const by = (id: string) => f.scored.filter((e) => e.hits.includes(id as never)).sort((a, b) => b.score - a.score);
  const id = /\b[a-z]{2,4}-\d{1,6}\b/i.exec(question)?.[0].toUpperCase();
  if (id) { const e = f.scored.find((x) => x.id === id); return e ? list([e], `${e.level} risk, score ${e.score}. Posted by ${e.user}, described as "${e.description}".`) : { text: `${id} is not in this ledger.`, refs: [] }; }
  if (/gst|itc|input tax|credit at risk/.test(q)) {
    const bad = f.gst.filter((r) => r.status !== 'Matched');
    return { text: bad.length ? bad.map((r) => `${r.invoice}: ${r.reason}`).join('\n') : 'Every purchase invoice agrees with the portal data.', refs: bad.map((r) => r.invoice) };
  }
  if (/material/.test(q)) return { text: `Overall materiality is ${short(f.overall)} and performance materiality is ${short(f.performance)}. ${((n) => (n === 1 ? "1 entry is" : `${n} entries are`))(by("large").length)} above performance materiality. You can change both in Plan.`, refs: [] };
  if (/missing|gap|complete/.test(q)) return { text: f.gaps.length ? `${f.gaps.length} numbers are missing from the sequence: ${f.gaps.join(', ')}.` : 'The journal numbers run without gaps.', refs: [] };
  const user = [...new Set(f.scored.map((e) => e.user))].find((u) => u !== 'System' && u.toLowerCase().split(' ').some((w) => q.includes(w)));
  if (user) { const rows = f.scored.filter((e) => e.user === user).sort((a, b) => b.score - a.score || b.amount - a.amount); return list(rows, `${user} posted ${rows.length} entries worth ${short(rows.reduce((s, e) => s + e.amount, 0))}. ${rows.length > 5 ? 'The five highest scoring are:' : ''}`); }
  const map: [RegExp, string][] = [[/duplicat|twice/, 'duplicate'], [/weekend|sunday|saturday/, 'weekend'], [/round/, 'round'], [/late|backdat/, 'late'], [/limit|split|approval/, 'belowLimit'], [/vague|description/, 'vague'], [/unusual|rare|pair/, 'rarePair'], [/period end|quarter end|cut.?off/, 'periodEnd']];
  const hit = map.find(([r]) => r.test(q));
  if (hit) { const rows = by(hit[1]); return list(rows, `${rows.length} ${rows.length === 1 ? 'entry' : 'entries'}. ${TESTS.find((t) => t.id === hit[1])!.why}`); }
  if (/risk|worst|top|high|suspicious|flag/.test(q)) { const high = f.scored.filter((e) => e.level === 'High').sort((a, b) => b.score - a.score || b.amount - a.amount); return list(high, `${high.length} of ${f.scored.length} entries score as high risk.`); }
  return { text: 'I can only answer from this ledger. Try asking about risk, a person, a journal number, duplicates, GST or materiality.', refs: [] };
}
