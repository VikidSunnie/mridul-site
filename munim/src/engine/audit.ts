import { clients, gstr2bData, purchaseRegister, salesRegister } from '@/lib/data';
import { balanceSheetData, trialBalanceData } from '@/lib/financials';
import { toTime, weekday, type Entry } from './ledger';

/* ---------- Materiality ---------- */
export type Benchmark = 'Revenue' | 'Total assets' | 'Equity';
export type MaterialitySettings = { benchmark: Benchmark; percent: number; performance: number; trivial: number };
export const DEFAULT_MATERIALITY: MaterialitySettings = { benchmark: 'Revenue', percent: 1, performance: 75, trivial: 5 };

export function benchmarks(client: string): Record<Benchmark, number> {
  const bs = balanceSheetData[client];
  const pick = (side: 'assets' | 'liabilities', names?: string[]) => (bs?.[side] ?? []).filter((i) => !names || names.includes(i.particulars)).reduce((s, i) => s + i.amount, 0);
  return {
    Revenue: Number((clients.find((c) => c.name === client)?.revenue ?? '0').replace(/,/g, '')),
    'Total assets': pick('assets'),
    Equity: pick('liabilities', ['Share Capital', 'Reserves and Surplus']),
  };
}
export function materiality(client: string, s: MaterialitySettings) {
  const base = benchmarks(client)[s.benchmark];
  const overall = (base * s.percent) / 100;
  return { base, overall, performance: (overall * s.performance) / 100, trivial: (overall * s.trivial) / 100 };
}

/* ---------- Journal entry tests ---------- */
export type TestId = 'weekend' | 'periodEnd' | 'round' | 'belowLimit' | 'duplicate' | 'rarePair' | 'vague' | 'late' | 'privileged' | 'large';
export type TestSettings = { off: TestId[]; approvalLimit: number; lateDays: number; periodEndDays: number };
export const DEFAULT_TESTS: TestSettings = { off: [], approvalLimit: 1000000, lateDays: 10, periodEndDays: 3 };

export const TESTS: { id: TestId; name: string; why: string; weight: number }[] = [
  { id: 'rarePair', name: 'Unusual account pair', why: 'This debit and credit are combined no more than twice in the ledger.', weight: 3 },
  { id: 'duplicate', name: 'Possible duplicate', why: 'Same accounts and amount within seven days.', weight: 3 },
  { id: 'belowLimit', name: 'Just under the approval limit', why: 'Within 5% below the limit that needs a second approval.', weight: 3 },
  { id: 'privileged', name: 'Posted by an admin account', why: 'Admin accounts can bypass normal checks.', weight: 3 },
  { id: 'late', name: 'Posted late', why: 'Entered in the books well after its accounting date.', weight: 2 },
  { id: 'periodEnd', name: 'Manual, near period end', why: 'Last-minute manual entries can shift results between periods.', weight: 2 },
  { id: 'large', name: 'Above performance materiality', why: 'Large enough to matter by itself.', weight: 2 },
  { id: 'weekend', name: 'Dated on a weekend', why: 'A manual entry dated on a Saturday or Sunday.', weight: 1 },
  { id: 'round', name: 'Round amount', why: 'A manual entry of ₹5 lakh or more in exact lakhs.', weight: 1 },
  { id: 'vague', name: 'Vague description', why: 'Says little about what the entry is for.', weight: 1 },
];
const NAME = Object.fromEntries(TESTS.map((t) => [t.id, t]));
export const testOf = (id: TestId) => NAME[id];

export type Scored = Entry & { hits: TestId[]; score: number; level: 'High' | 'Medium' | 'Low' };
const VAGUE = /\b(adjust(ment)?|misc|temp|correction|as discussed|sundry|suspense|test)\b/i;

export function scoreLedger(entries: Entry[], settings: TestSettings, performance: number, periodEnd: string): Scored[] {
  const pairs = new Map<string, number>(), twins = new Map<string, number[]>();
  for (const e of entries) {
    const pair = `${e.debit}|${e.credit}`, twin = `${pair}|${e.amount}`;
    pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
    twins.set(twin, [...(twins.get(twin) ?? []), toTime(e.date)]);
  }
  const end = toTime(periodEnd), DAY = 864e5;
  return entries.map((e) => {
    const t = toTime(e.date), manual = e.source === 'Manual', pair = `${e.debit}|${e.credit}`;
    const is: Record<TestId, boolean> = {
      weekend: manual && [0, 6].includes(weekday(e.date)),
      periodEnd: manual && t <= end && t > end - settings.periodEndDays * DAY,
      round: manual && e.amount >= 5e5 && e.amount % 1e5 === 0,
      belowLimit: e.amount < settings.approvalLimit && e.amount >= settings.approvalLimit * 0.95,
      duplicate: twins.get(`${pair}|${e.amount}`)!.filter((x) => Math.abs(x - t) <= 7 * DAY).length > 1,
      rarePair: pairs.get(pair)! <= 2,
      vague: e.description.trim().length < 4 || VAGUE.test(e.description),
      late: (toTime(e.postedOn) - t) / DAY > settings.lateDays,
      privileged: /admin/i.test(e.user),
      large: performance > 0 && e.amount >= performance,
    };
    const hits = TESTS.map((x) => x.id).filter((id) => is[id] && !settings.off.includes(id));
    const score = hits.reduce((s, id) => s + NAME[id].weight, 0);
    return { ...e, hits, score, level: score >= 6 ? 'High' : score >= 3 ? 'Medium' : 'Low' };
  });
}

/** Missing numbers in the sequence suggest the ledger is incomplete. */
export function sequenceGaps(entries: Entry[]): string[] {
  const nums = entries.map((e) => /^(.*?)(\d+)$/.exec(e.id)).filter((m): m is RegExpExecArray => !!m);
  if (!nums.length) return [];
  const prefix = nums[0][1], width = nums[0][2].length;
  const have = new Set(nums.filter((m) => m[1] === prefix).map((m) => Number(m[2])));
  const lo = Math.min(...have), hi = Math.max(...have);
  if (hi - lo > 20000) return [];
  const out: string[] = [];
  for (let n = lo; n <= hi; n++) if (!have.has(n)) out.push(prefix + String(n).padStart(width, '0'));
  return out;
}

/* ---------- Analytics ---------- */
export function firstDigits(entries: Entry[]) {
  const counts = Array(9).fill(0);
  let n = 0;
  for (const e of entries) { const d = Number(String(Math.floor(e.amount))[0]); if (d) { counts[d - 1]++; n++; } }
  const rows = counts.map((c, i) => ({ digit: i + 1, actual: n ? c / n : 0, expected: Math.log10(1 + 1 / (i + 1)) }));
  return { n, rows, deviation: rows.reduce((s, r) => s + Math.abs(r.actual - r.expected), 0) / 9 };
}
export function accountFlow(entries: Entry[]) {
  const cells = new Map<string, { debit: string; credit: string; total: number; count: number }>();
  for (const e of entries) {
    const k = `${e.debit}|${e.credit}`, c = cells.get(k) ?? { debit: e.debit, credit: e.credit, total: 0, count: 0 };
    c.total += e.amount; c.count++; cells.set(k, c);
  }
  return [...cells.values()].sort((a, b) => b.total - a.total);
}
export function monthly(entries: Entry[]) {
  const m = new Map<string, { system: number; manual: number }>();
  for (const e of entries) { const k = e.date.slice(0, 7), v = m.get(k) ?? { system: 0, manual: 0 }; v[e.source === 'System' ? 'system' : 'manual'] += e.amount; m.set(k, v); }
  return [...m].sort(([a], [b]) => a.localeCompare(b)).map(([month, v]) => ({ month, ...v }));
}

/* ---------- GST ---------- */
export type GstRow = { invoice: string; supplier: string; books: number; portal: number | null; booksTax: number; portalTax: number | null; status: 'Matched' | 'Mismatch' | 'Missing on portal' | 'Missing in books'; reason: string };
export function reconcileGst(client: string, tolerance: number): GstRow[] {
  const books = purchaseRegister.filter((p) => p.client === client), portal = gstr2bData.filter((g) => g.client === client);
  const rows: GstRow[] = books.map((b) => {
    const p = portal.find((g) => g.invoiceNumber === b.invoiceNumber), total = b.amount + b.tax;
    const base = { invoice: b.invoiceNumber, supplier: b.supplier, books: total, booksTax: b.tax, portal: p?.total ?? null, portalTax: p?.tax ?? null };
    if (!p) return { ...base, status: 'Missing on portal', reason: 'The supplier has not reported this invoice, so the credit cannot be claimed yet.' };
    const taxGap = p.tax - b.tax, valueGap = p.total - p.tax - b.amount;
    if (Math.abs(taxGap) <= tolerance && Math.abs(valueGap) <= tolerance) return { ...base, status: 'Matched', reason: 'Value and tax agree.' };
    return { ...base, status: 'Mismatch', reason: Math.abs(valueGap) <= tolerance ? `Taxable value agrees, but tax is ${inr(Math.abs(taxGap))} ${taxGap > 0 ? 'higher' : 'lower'} on the portal. Check the GST rate used.` : `Taxable value differs by ${inr(Math.abs(valueGap))}.` };
  });
  for (const p of portal) if (!books.some((b) => b.invoiceNumber === p.invoiceNumber)) rows.push({ invoice: p.invoiceNumber, supplier: p.supplierGstin, books: 0, booksTax: 0, portal: p.total, portalTax: p.tax, status: 'Missing in books', reason: 'Reported by the supplier but not recorded in the books.' });
  return rows;
}
export function gstPosition(client: string, rows: GstRow[]) {
  const output = salesRegister.filter((s) => s.client === client).reduce((s, r) => s + r.tax, 0);
  const claimable = rows.filter((r) => r.status === 'Matched').reduce((s, r) => s + r.booksTax, 0);
  // Only the part the supplier has reported is safe to claim.
  const held = rows.filter((r) => r.status === 'Mismatch').reduce((s, r) => s + r.booksTax, 0);
  return { output, claimable, held, net: output - claimable };
}

/* ---------- Statements ---------- */
export function statementChecks(client: string) {
  const bs = balanceSheetData[client], tb = trialBalanceData[client];
  if (!bs || !tb) return null;
  const sum = (a: { amount: number }[]) => a.reduce((s, i) => s + i.amount, 0);
  const assets = sum(bs.assets), liabilities = sum(bs.liabilities), debit = tb.reduce((s, i) => s + i.debit, 0), credit = tb.reduce((s, i) => s + i.credit, 0);
  return { assets, liabilities, debit, credit, balanced: assets === liabilities && debit === credit, bs, tb };
}

/* ---------- Findings ---------- */
export type Finding = { id: string; title: string; detail: string; amount: number; kind: 'Possible misstatement' | 'Control' | 'Tax'; refs: string[]; ask: string; status: 'Draft' | 'Accepted' | 'Dismissed' };

export function draftFindings(scored: Scored[], gaps: string[], gst: GstRow[]): Finding[] {
  const out: Finding[] = [], used = new Set<string>();
  const add = (f: Omit<Finding, 'status'>) => { out.push({ ...f, status: 'Draft' }); f.refs.forEach((r) => used.add(r)); };
  for (const e of scored.filter((x) => x.level === 'High').sort((a, b) => b.score - a.score || b.amount - a.amount)) {
    if (used.has(e.id)) continue;
    add({ id: `je-${e.id}`, title: `${e.debit} to ${e.credit} on ${niceDate(e.date)}`, detail: `${inr(e.amount)} posted by ${e.user}, described as "${e.description || 'no description'}". ${e.hits.map((h) => NAME[h].name).join('; ')}.`, amount: e.amount, kind: 'Possible misstatement', refs: [e.id], ask: `Ask for the support, the approval and the business reason for ${e.id}.` });
  }
  const groups = new Map<string, Scored[]>();
  for (const e of scored) if (e.hits.includes('duplicate') && !used.has(e.id)) { const k = `${e.debit}|${e.credit}|${e.amount}`; groups.set(k, [...(groups.get(k) ?? []), e]); }
  for (const g of groups.values()) if (g.length > 1) add({ id: `dup-${g[0].id}`, title: `${g[0].description} may be recorded twice`, detail: `${g.map((x) => x.id).join(' and ')} have the same accounts and amount, ${inr(g[0].amount)}.`, amount: g[0].amount * (g.length - 1), kind: 'Possible misstatement', refs: g.map((x) => x.id), ask: 'Match both entries to separate invoices. If there is only one, reverse the extra entry.' });
  const under = scored.filter((e) => e.hits.includes('belowLimit') && e.source === 'Manual' && !used.has(e.id));
  if (under.length > 1) add({ id: 'limit', title: 'Payments sit just under the approval limit', detail: `${under.length} manual entries fall within 5% below the limit.`, amount: 0, kind: 'Control', refs: under.map((e) => e.id), ask: 'Check whether one purchase was split to avoid a second approval.' });
  if (gaps.length) add({ id: 'gaps', title: `${gaps.length} journal ${gaps.length === 1 ? 'number is' : 'numbers are'} missing`, detail: `${gaps.slice(0, 6).join(', ')}${gaps.length > 6 ? ' and others' : ''} do not appear in the ledger.`, amount: 0, kind: 'Control', refs: gaps.slice(0, 6), ask: 'Ask whether these were deleted, voided or left out of the export.' });
  for (const r of gst) if (r.status !== 'Matched') add({ id: `gst-${r.invoice}`, title: `Input tax credit on ${r.invoice}: ${r.status.toLowerCase()}`, detail: r.reason, amount: Math.abs((r.portalTax ?? 0) - r.booksTax), kind: 'Tax', refs: [r.invoice], ask: 'Get the invoice from the supplier and correct whichever side is wrong before claiming the credit.' });
  return out;
}

/* ---------- Formatting ---------- */
export const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
export const short = (n: number) => (n >= 1e7 ? `₹${+(n / 1e7).toFixed(2)} crore` : n >= 1e5 ? `₹${+(n / 1e5).toFixed(2)} lakh` : inr(n));
export const niceDate = (d: string) => new Date(toTime(d)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
