import { journalEntries } from '@/lib/data';

export type Entry = {
  id: string; date: string; postedOn: string; debit: string; credit: string;
  amount: number; description: string; user: string; source: 'System' | 'Manual';
  /** Came from the original demo file, unchanged. */
  original?: boolean;
};

export const INNOVATE = 'Innovate Solutions Pvt. Ltd.';
export const ZENITH = 'Zenith Pharma';
export const PERIOD = { start: '2024-04-01', end: '2024-06-30', label: 'April to June 2024' };

const DAY = 864e5;
export const toTime = (d: string) => Date.parse(`${d}T00:00:00Z`);
const toDate = (t: number) => new Date(t).toISOString().slice(0, 10);
export const weekday = (d: string) => new Date(toTime(d)).getUTCDay();

/** Same seed, same ledger: figures never change between visits. */
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Line = [debit: string, credit: string, text: string, min: number, max: number, source: Entry['source'], weight: number];
type Recipe = { seed: number; prefix: string; count: number; users: string[]; lines: Line[]; planted: Partial<Entry>[]; gaps: number[] };

const L = 1e5;
const RECIPES: Record<string, Recipe> = {
  [INNOVATE]: {
    seed: 11, prefix: 'IS', count: 340, users: ['Ravi Kumar', 'Priya Singh', 'Amit Patel'], gaps: [118, 119, 264],
    lines: [
      ['Trade receivables', 'Software revenue', 'Customer invoice', 40000, 42 * L, 'System', 6],
      ['Bank', 'Trade receivables', 'Customer receipt', 40000, 40 * L, 'System', 6],
      ['Cloud hosting', 'Trade payables', 'Monthly hosting charges', 12000, 9 * L, 'System', 4],
      ['Trade payables', 'Bank', 'Supplier payment', 9000, 9 * L, 'System', 5],
      ['Travel', 'Trade payables', 'Staff travel claim', 1500, 90000, 'Manual', 3],
      ['Software licences', 'Trade payables', 'Licence renewal', 8000, 6 * L, 'System', 3],
      ['Rent', 'Bank', 'Office rent', 2 * L, 8 * L, 'System', 1],
      ['Professional fees', 'Trade payables', 'Consultant invoice', 15000, 5 * L, 'Manual', 2],
    ],
    planted: [
      { date: '2024-06-30', postedOn: '2024-07-12', debit: 'Trade receivables', credit: 'Software revenue', amount: 40 * L, description: 'Revenue adjustment', user: 'Admin', source: 'Manual' },
      { date: '2024-06-29', postedOn: '2024-06-29', debit: 'Trade payables', credit: 'Software revenue', amount: 1850000, description: 'As discussed', user: 'Admin', source: 'Manual' },
      { date: '2024-05-14', postedOn: '2024-05-14', debit: 'Professional fees', credit: 'Trade payables', amount: 985000, description: 'Consultant invoice', user: 'Amit Patel', source: 'Manual' },
      { date: '2024-05-16', postedOn: '2024-05-16', debit: 'Professional fees', credit: 'Trade payables', amount: 992500, description: 'Consultant invoice', user: 'Amit Patel', source: 'Manual' },
      { date: '2024-06-11', postedOn: '2024-06-11', debit: 'Cloud hosting', credit: 'Trade payables', amount: 418650, description: 'Monthly hosting charges', user: 'Priya Singh', source: 'Manual' },
      { date: '2024-06-13', postedOn: '2024-06-13', debit: 'Cloud hosting', credit: 'Trade payables', amount: 418650, description: 'Monthly hosting charges', user: 'Priya Singh', source: 'Manual' },
      { date: '2024-04-28', postedOn: '2024-04-28', debit: 'Travel', credit: 'Bank', amount: 5 * L, description: 'Misc', user: 'Ravi Kumar', source: 'Manual' },
    ],
  },
  [ZENITH]: {
    seed: 29, prefix: 'ZP', count: 420, users: ['Amit Patel', 'Priya Singh', 'Ravi Kumar'], gaps: [77, 301],
    lines: [
      ['Trade receivables', 'Product sales', 'Distributor invoice', 2 * L, 240 * L, 'System', 6],
      ['Bank', 'Trade receivables', 'Distributor receipt', 2 * L, 230 * L, 'System', 6],
      ['Raw material', 'Trade payables', 'Ingredient purchase', 90000, 130 * L, 'System', 5],
      ['Trade payables', 'Bank', 'Supplier payment', 60000, 130 * L, 'System', 5],
      ['Power and fuel', 'Trade payables', 'Plant electricity', 80000, 30 * L, 'System', 2],
      ['Freight', 'Trade payables', 'Outward freight', 9000, 6 * L, 'System', 3],
      ['Laboratory testing', 'Trade payables', 'Batch testing', 12000, 8 * L, 'Manual', 3],
      ['Repairs', 'Bank', 'Plant maintenance', 15000, 7 * L, 'Manual', 2],
    ],
    planted: [
      { date: '2024-06-30', postedOn: '2024-07-15', debit: 'Trade receivables', credit: 'Product sales', amount: 250 * L, description: 'Quarter end adjustment', user: 'Admin', source: 'Manual' },
      { date: '2024-06-28', postedOn: '2024-06-28', debit: 'Property, plant and equipment', credit: 'Repairs', amount: 60 * L, description: 'Correction', user: 'Admin', source: 'Manual' },
      { date: '2024-05-08', postedOn: '2024-05-08', debit: 'Raw material', credit: 'Trade payables', amount: 1275400, description: 'Ingredient purchase', user: 'Priya Singh', source: 'Manual' },
      { date: '2024-05-10', postedOn: '2024-05-10', debit: 'Raw material', credit: 'Trade payables', amount: 1275400, description: 'Ingredient purchase', user: 'Priya Singh', source: 'Manual' },
      { date: '2024-06-03', postedOn: '2024-06-03', debit: 'Repairs', credit: 'Bank', amount: 978000, description: 'Plant maintenance', user: 'Ravi Kumar', source: 'Manual' },
      { date: '2024-06-05', postedOn: '2024-06-05', debit: 'Repairs', credit: 'Bank', amount: 995000, description: 'Plant maintenance', user: 'Ravi Kumar', source: 'Manual' },
      { date: '2024-04-21', postedOn: '2024-04-21', debit: 'Freight', credit: 'Bank', amount: 10 * L, description: 'Temp', user: 'Amit Patel', source: 'Manual' },
    ],
  },
};

/** The original file holds one side of each entry; this supplies the other. */
const OTHER_SIDE: Record<string, string> = {
  Salaries: 'Bank', Depreciation: 'Accumulated depreciation', 'Raw Material': 'Trade payables', 'Bad Debt Provision': 'Provision for doubtful debts',
};

function build(client: string): Entry[] {
  const recipe = RECIPES[client];
  if (!recipe) return [];
  const next = rng(recipe.seed);
  const pool = recipe.lines.flatMap((l) => Array<Line>(l[6]).fill(l));
  const start = toTime(PERIOD.start);
  const rows: Omit<Entry, 'id'>[] = [];
  while (rows.length < recipe.count) {
    const [debit, credit, description, min, max, source] = pool[Math.floor(next() * pool.length)];
    const t = start + Math.floor(next() * 91) * DAY;
    const day = new Date(t).getUTCDay();
    if (day === 0 || day === 6) continue;
    const amount = Math.round(min * Math.pow(max / min, next()));
    const lag = source === 'Manual' ? Math.floor(next() * 4) : 0;
    rows.push({ date: toDate(t), postedOn: toDate(t + lag * DAY), debit, credit, amount, description, source, user: source === 'System' ? 'System' : recipe.users[Math.floor(next() * recipe.users.length)] });
  }
  for (const p of recipe.planted) rows.push(p as Omit<Entry, 'id'>);
  for (const j of journalEntries.filter((e) => e.client === client))
    rows.push({ date: j.date, postedOn: j.date, debit: j.account, credit: OTHER_SIDE[j.account] ?? 'Bank', amount: j.amount, description: j.description, user: j.postedBy, source: 'Manual', original: true });
  rows.sort((a, b) => a.date.localeCompare(b.date));
  let n = 0;
  return rows.map((r) => {
    do n++; while (recipe.gaps.includes(n));
    return { id: `${recipe.prefix}-${String(n).padStart(4, '0')}`, ...r };
  });
}

const cache = new Map<string, Entry[]>();
export function ledgerFor(client: string): Entry[] {
  if (!cache.has(client)) cache.set(client, build(client));
  return cache.get(client)!;
}

export const CSV_COLUMNS = ['id', 'date', 'debit', 'credit', 'amount', 'description', 'user', 'source', 'postedOn'];

/** Reads a pasted or uploaded ledger. Quoted fields and commas inside them are fine. */
export function parseCsv(text: string): { entries: Entry[]; problems: string[] } {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else quoted = false; } else cell += c; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); if (row.some((x) => x.trim())) rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  row.push(cell); if (row.some((x) => x.trim())) rows.push(row);
  if (rows.length < 2) return { entries: [], problems: ['Add a header row and at least one entry.'] };
  const norm = (s: string) => s.trim().toLowerCase().replace(/[^a-z]/g, '');
  const head = rows[0].map(norm);
  const missing = ['date', 'debit', 'credit', 'amount'].filter((c) => !head.includes(c));
  if (missing.length) return { entries: [], problems: [`Missing column: ${missing.join(', ')}.`] };
  const problems: string[] = [], entries: Entry[] = [];
  rows.slice(1).forEach((r, i) => {
    const get = (c: string) => (r[head.indexOf(norm(c))] ?? '').trim();
    const date = get('date'), amount = Number(get('amount').replace(/[₹,\s]/g, ''));
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(toTime(date))) return void problems.push(`Row ${i + 2}: the date must look like 2024-06-30.`);
    if (!Number.isFinite(amount) || get('amount') === '') return void problems.push(`Row ${i + 2}: the amount is not a number.`);
    const posted = get('postedOn');
    entries.push({
      id: get('id') || `ROW-${i + 2}`, date, postedOn: /^\d{4}-\d{2}-\d{2}$/.test(posted) ? posted : date, debit: get('debit'), credit: get('credit'), amount: Math.abs(amount),
      description: get('description'), user: get('user') || 'Unknown', source: /^s/i.test(get('source')) ? 'System' : 'Manual',
    });
  });
  return { entries, problems };
}
