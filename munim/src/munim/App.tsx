'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpenCheck, Bot, ChartNoAxesCombined, Check, CircleCheck, ClipboardCheck, Dices, FileSpreadsheet, FlagTriangleRight, Grid3x3, Inbox, Landmark, LayoutGrid, Play, RotateCcw, Scale, Search, Upload, X } from 'lucide-react';
import { clients, extractedInvoices } from '@/lib/data';
import { CSV_COLUMNS, parseCsv, PERIOD } from '@/engine/ledger';
import { benchmarks, inr, niceDate, short, testOf, TESTS, type Benchmark, type Scored } from '@/engine/audit';
import { answer, SUGGESTIONS, type Answer } from '@/engine/ask';
import { FirstDigits, Flow, LedgerMap, Months } from './charts';
import { CONFIDENCE, NEXT_STATUS, type Confidence, type RequestStatus } from '@/engine/planning';
import { PEOPLE, useWorkspace, workingPapers, type Workspace } from './store';

type View = 'overview' | 'plan' | 'risks' | 'sample' | 'requests' | 'ledger' | 'analytics' | 'gst' | 'statements' | 'findings' | 'papers' | 'ask';
const NAV: [View, string, React.ElementType][] = [
  ['overview', 'Overview', LayoutGrid], ['plan', 'Plan', Scale], ['risks', 'Risks', Grid3x3], ['ledger', 'Ledger', BookOpenCheck], ['analytics', 'Analytics', ChartNoAxesCombined],
  ['sample', 'Sample', Dices], ['gst', 'GST', Landmark], ['statements', 'Statements', FileSpreadsheet], ['findings', 'Findings', FlagTriangleRight], ['requests', 'Requests', Inbox], ['papers', 'Working papers', ClipboardCheck], ['ask', 'Ask', Bot],
];

export default function Munim() {
  const w = useWorkspace();
  const [view, setView] = useState<View>('overview');
  const [entry, setEntry] = useState<string>();
  const [pair, setPair] = useState('');
  const main = useRef<HTMLElement>(null);
  const go = (v: View) => { setView(v); main.current?.scrollTo(0, 0); };
  const openEntry = (id: string) => { if (w.scored.some((e) => e.id === id)) { setEntry(id); setPair(''); go('ledger'); } else go('gst'); };
  useEffect(() => { setEntry(undefined); setPair(''); }, [w.client]);
  const props = { w, go, openEntry };

  return (
    <div className="munim">
      <aside>
        <p className="brand">Munim</p>
        <label className="pick"><span>Client</span>
          <select id="client" value={w.client} onChange={(e) => w.setClient(e.target.value)}>{clients.map((c) => <option key={c.id}>{c.name}</option>)}</select>
        </label>
        <nav aria-label="Sections">{NAV.map(([id, label, Icon]) => (
          <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => go(id)}><Icon />{label}{id === 'findings' && w.findings.some((f) => f.status === 'Draft') && <b>{w.findings.filter((f) => f.status === 'Draft').length}</b>}</button>
        ))}</nav>
        <p className="demo">Demo workspace. Every client, person and figure is made up.</p>
      </aside>
      <main ref={main} key={view + w.client}>
        {!w.entries.length && !['statements', 'plan'].includes(view) ? <Empty {...props} /> : <>
          {view === 'overview' && <Overview {...props} />}
          {view === 'plan' && <Plan {...props} />}
          {view === 'risks' && <Risks {...props} />}
          {view === 'sample' && <Sample {...props} />}
          {view === 'requests' && <Requests {...props} />}
          {view === 'ledger' && <Ledger {...props} selected={entry} select={setEntry} pair={pair} setPair={setPair} />}
          {view === 'analytics' && <Analytics {...props} pick={(p) => { setPair(p); setEntry(undefined); go('ledger'); }} />}
          {view === 'gst' && <Gst {...props} />}
          {view === 'statements' && <Statements {...props} />}
          {view === 'findings' && <Findings {...props} />}
          {view === 'papers' && <Papers {...props} />}
          {view === 'ask' && <Ask {...props} />}
        </>}
      </main>
    </div>
  );
}

type P = { w: Workspace; go: (v: View) => void; openEntry: (id: string) => void };
const Head = ({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) => <header className="head"><div><h1>{title}</h1>{text && <p>{text}</p>}</div>{children}</header>;

/* ---------- Overview and the review run ---------- */
function Overview({ w, go, openEntry }: P) {
  const papers = workingPapers(w), done = papers.filter((p) => w.papers[p.id]?.reviewed?.evidence === p.evidence).length;
  const high = w.scored.filter((e) => e.level === 'High').sort((a, b) => b.score - a.score || b.amount - a.amount);
  return (
    <>
      <Head title={w.client} text={`${w.clientInfo.entityType}, ${w.clientInfo.industry.toLowerCase()}. ${w.isImported ? 'Your imported ledger' : PERIOD.label}.`} />
      <ReviewRun w={w} go={go} />
      <section className="panel">
        <h2>{high.length} of {w.entries.length} entries need a closer look</h2>
        <LedgerMap rows={w.scored} onSelect={openEntry} performance={w.mat.performance} />
      </section>
      <div className="two">
        <section className="panel"><h2>Highest risk</h2><ul className="lines">{high.slice(0, 5).map((e) => <li key={e.id}><button onClick={() => openEntry(e.id)}><span>{e.debit}<small>{e.id}, {niceDate(e.date)}, {e.user}</small></span><b>{short(e.amount)}</b></button></li>)}{!high.length && <li className="none">Nothing scores as high risk.</li>}</ul></section>
        <section className="panel"><h2>{done} of {papers.length} papers reviewed</h2><ul className="lines">{papers.map((p) => { const s = w.papers[p.id]; const ok = s?.reviewed?.evidence === p.evidence; return <li key={p.id}><button onClick={() => go('papers')}><span>{p.title}<small>{p.evidence}</small></span>{ok ? <CircleCheck className="ok" aria-label="Reviewed" /> : <em>{s?.prepared?.evidence === p.evidence ? 'To review' : 'To do'}</em>}</button></li>; })}</ul></section>
      </div>
    </>
  );
}

function ReviewRun({ w, go }: Pick<P, 'w' | 'go'>) {
  const steps = useMemo(() => {
    const high = w.scored.filter((e) => e.level === 'High').length, bad = w.gst.filter((g) => g.status !== 'Matched').length;
    return [
      ['Read the ledger', `${w.entries.length} entries worth ${short(w.entries.reduce((s, e) => s + e.amount, 0))}`],
      ['Check nothing is missing', w.gaps.length ? `${w.gaps.length} journal numbers missing` : 'The sequence has no gaps'],
      ['Run the journal tests', `${10 - w.tests.off.length} tests, ${high} high-risk entries`],
      ['Match GST credits', w.gst.length ? (bad ? `${bad} of ${w.gst.length} invoices disagree` : (w.gst.length === 1 ? "The one invoice agrees" : `All ${w.gst.length} invoices agree`)) : 'No purchase invoices'],
      ['Check the statements', w.statements ? (w.statements.balanced ? 'Balance sheet and trial balance agree' : 'Totals do not agree') : 'No statements'],
      ['Draft findings', `${w.drafts.length} drafted for you to decide`],
    ];
  }, [w.scored, w.gst, w.gaps, w.entries, w.tests, w.statements, w.drafts]);
  const [at, setAt] = useState(w.reviewed ? steps.length : -1);
  useEffect(() => { if (w.reviewed) setAt((a) => (a < 0 ? steps.length : a)); }, [w.reviewed, steps.length]);
  useEffect(() => {
    if (at < 0 || at >= steps.length) return;
    const id = setTimeout(() => { if (at === steps.length - 1) w.update({ reviewed: true }); setAt(at + 1); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 40 : 520);
    return () => clearTimeout(id);
  }, [at, steps.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const running = at >= 0 && at < steps.length, finished = at >= steps.length;
  return (
    <section className="run">
      <div className="run-top">
        <div><h2>{finished ? `${w.drafts.length} findings are ready for you` : running ? 'Reviewing' : 'Run the review'}</h2><p>{finished ? 'Nothing counts until a person accepts it.' : 'Reads the ledger, runs the tests and drafts findings. You decide what stands.'}</p></div>
        {finished ? <span><button className="quiet" onClick={() => setAt(0)}><RotateCcw />Run again</button><button className="solid" onClick={() => go('findings')}>See findings</button></span> : <button className="solid" disabled={running} onClick={() => setAt(0)}><Play />{running ? 'Working' : 'Start'}</button>}
      </div>
      <ol aria-live="polite">{steps.map(([name, result], i) => <li key={name} data-state={i < at ? 'done' : i === at ? 'now' : 'next'}><i>{i < at && <Check />}</i><span>{name}<small>{i < at ? result : i === at ? 'Working' : ''}</small></span></li>)}</ol>
    </section>
  );
}

/* ---------- Plan ---------- */
function Plan({ w }: P) {
  const base = benchmarks(w.client), set = (c: Partial<typeof w.plan>) => w.update({ plan: { ...w.plan, ...c } });
  const above = w.scored.filter((e) => e.amount >= w.mat.performance).length;
  return (
    <>
      <Head title="Plan" text="Decide how big an error has to be before it matters." />
      <section className="big3">
        <div><span>Overall</span><b>{short(w.mat.overall)}</b><small>An error this size could change a reader&rsquo;s decision</small></div>
        <div><span>Performance</span><b>{short(w.mat.performance)}</b><small>Lower working limit, used in testing</small></div>
        <div><span>Trivial</span><b>{short(w.mat.trivial)}</b><small>Below this, differences are not collected</small></div>
      </section>
      <section className="panel form">
        <fieldset><legend>Base it on</legend><div className="seg">{(Object.keys(base) as Benchmark[]).map((b) => <button key={b} aria-pressed={w.plan.benchmark === b} disabled={!base[b]} onClick={() => set({ benchmark: b })}>{b}<small>{base[b] ? short(base[b]) : 'Not available'}</small></button>)}</div></fieldset>
        <Slide id="percent" label="Share of the base" value={w.plan.percent} min={0.25} max={5} step={0.25} unit="%" onChange={(percent) => set({ percent })} />
        <Slide id="performance" label="Performance materiality" value={w.plan.performance} min={50} max={90} step={5} unit="% of overall" onChange={(performance) => set({ performance })} />
        <Slide id="trivial" label="Trivial" value={w.plan.trivial} min={1} max={10} step={1} unit="% of overall" onChange={(trivial) => set({ trivial })} />
        <p className="note">{w.entries.length ? `${above} ${above === 1 ? 'entry sits' : 'entries sit'} above performance materiality at these settings.` : 'There is no ledger for this client yet.'} The right percentages are a professional judgement. These are starting points.</p>
      </section>
    </>
  );
}
function Slide({ id, label, value, min, max, step, unit, onChange }: { id: string; label: string; value: number; min: number; max: number; step: number; unit: string; onChange: (n: number) => void }) {
  return <label className="slide" htmlFor={id}><span>{label}<b>{value}{unit}</b></span><input id={id} type="range" {...{ min, max, step, value }} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}

/* ---------- Ledger ---------- */
function Ledger({ w, selected, select, pair, setPair }: P & { selected?: string; select: (id?: string) => void; pair: string; setPair: (s: string) => void }) {
  const [q, setQ] = useState(''), [level, setLevel] = useState('All'), [importing, setImporting] = useState(false), [limit, setLimit] = useState(60);
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return w.scored.filter((e) => (level === 'All' || e.level === level) && (!pair || `${e.debit}|${e.credit}` === pair) && (!s || [e.id, e.debit, e.credit, e.description, e.user, String(e.amount)].some((x) => x.toLowerCase().includes(s)))).sort((a, b) => b.score - a.score || b.amount - a.amount);
  }, [w.scored, q, level, pair]);
  const current = w.scored.find((e) => e.id === selected);
  const toggle = (id: (typeof TESTS)[number]['id']) => w.update({ tests: { ...w.tests, off: w.tests.off.includes(id) ? w.tests.off.filter((x) => x !== id) : [...w.tests.off, id] } });
  return (
    <>
      <Head title="Ledger" text={`${w.entries.length} ${w.entries.length === 1 ? 'entry' : 'entries'}${w.isImported ? ' from your file' : ''}. Each one is scored by ten tests you can switch off.`}><button className="quiet" onClick={() => setImporting((v) => !v)}><Upload />{importing ? 'Close' : 'Use my own'}</button></Head>
      {importing && <Importer w={w} done={() => setImporting(false)} />}
      <section className="panel"><LedgerMap rows={w.scored} selected={selected} onSelect={select} performance={w.mat.performance} /></section>
      {current && <Detail e={current} close={() => select(undefined)} />}
      <div className="split">
        <section className="panel">
          <div className="tools"><label className="find"><Search /><input id="find" value={q} onChange={(e) => { setQ(e.target.value); setLimit(60); }} placeholder="Account, person, number" aria-label="Search entries" /></label>
            <div className="tabs">{['All', 'High', 'Medium', 'Low'].map((l) => <button key={l} aria-pressed={level === l} onClick={() => setLevel(l)}>{l}</button>)}</div></div>
          {pair && <p className="filter">{pair.replace('|', ' to ')}<button onClick={() => setPair('')} aria-label="Clear account filter"><X /></button></p>}
          <ul className="lines entries">{rows.slice(0, limit).map((e) => <li key={e.id}><button aria-pressed={e.id === selected} onClick={() => select(e.id)}><i className={e.level.toLowerCase()} /><span>{e.debit} to {e.credit}<small>{e.id}, {niceDate(e.date)}, {e.user}. {e.description}</small></span><b>{inr(e.amount)}</b></button></li>)}{!rows.length && <li className="none">No entries match. Clear the search or choose another level.</li>}</ul>
          {rows.length > limit && <button className="quiet more" onClick={() => setLimit(limit + 100)}>Show more of {rows.length}</button>}
        </section>
        <section className="panel tests"><h2>Tests</h2>{TESTS.map((t) => { const n = w.scored.filter((e) => e.hits.includes(t.id)).length, on = !w.tests.off.includes(t.id); return <label key={t.id} title={t.why}><span>{t.name}<small>{on ? `${n} ${n === 1 ? 'entry' : 'entries'}` : 'Off'}</small></span><input type="checkbox" role="switch" id={`test-${t.id}`} checked={on} onChange={() => toggle(t.id)} /></label>; })}
          <label className="num">Approval limit (₹)<input id="limit" inputMode="numeric" value={w.tests.approvalLimit} onChange={(e) => w.update({ tests: { ...w.tests, approvalLimit: Number(e.target.value.replace(/\D/g, '')) || 0 } })} /></label>
        </section>
      </div>
    </>
  );
}
function Detail({ e, close }: { e: Scored; close: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [e.id]);
  return (
    <section className="detail" ref={ref} key={e.id}>
      <button className="x" onClick={close} aria-label="Close entry"><X /></button>
      <p className={`level ${e.level.toLowerCase()}`}>{e.level} risk, score {e.score}</p>
      <h2>{inr(e.amount)}</h2>
      <p>{e.id}, &ldquo;{e.description}&rdquo;</p>
      <dl><div><dt>Debit</dt><dd>{e.debit}</dd></div><div><dt>Credit</dt><dd>{e.credit}</dd></div><div><dt>Dated</dt><dd>{niceDate(e.date)}</dd></div><div><dt>Posted</dt><dd>{niceDate(e.postedOn)} by {e.user}</dd></div></dl>
      {e.hits.length ? <ul>{e.hits.map((h) => <li key={h}><b>{testOf(h).name}</b> {testOf(h).why}</li>)}</ul> : <p>No test flagged this entry.</p>}
    </section>
  );
}
function Importer({ w, done }: { w: Workspace; done: () => void }) {
  const [text, setText] = useState(''), [problems, setProblems] = useState<string[]>([]);
  const use = () => { const r = parseCsv(text); setProblems(r.problems); if (r.entries.length) { w.importLedger(r.entries); if (!r.problems.length) done(); } };
  return (
    <section className="panel form">
      <h2>Test your own ledger</h2><p className="note">Nothing leaves this browser. Use made-up or cleared data only. Columns: {CSV_COLUMNS.join(', ')}. Only date, debit, credit and amount are required.</p>
      <input id="csv-file" type="file" accept=".csv,text/csv" aria-label="Choose a CSV file" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()); }} />
      <textarea id="csv" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder={'date,debit,credit,amount,description,user\n2024-06-30,Rent,Bank,45000,June rent,Asha'} aria-label="Or paste CSV rows" />
      {problems.length > 0 && <p className="bad" role="alert">{problems.slice(0, 4).join(' ')}{problems.length > 4 ? ` And ${problems.length - 4} more rows.` : ''} Rows with problems were left out.</p>}
      <div className="row"><button className="solid" disabled={!text.trim()} onClick={use}>Test this ledger</button>{w.isImported && <button className="quiet" onClick={() => { w.importLedger(null); done(); }}>Go back to the demo ledger</button>}</div>
    </section>
  );
}
function Empty({ w }: P) {
  const [open, setOpen] = useState(false);
  return <><Head title={w.client} text="This demo client has no ledger yet." />{open ? <Importer w={w} done={() => setOpen(false)} /> : <section className="panel form"><p>Import a ledger to test it here, or choose Innovate Solutions or Zenith Pharma to see a full engagement.</p><button className="solid" onClick={() => setOpen(true)}><Upload />Import a ledger</button></section>}</>;
}

/* ---------- Analytics ---------- */
function Analytics({ w, pick }: P & { pick: (pair: string) => void }) {
  return (
    <>
      <Head title="Analytics" text="Look at the shape of the whole ledger before single entries." />
      <section className="panel"><h2>Where the money moves</h2><p className="note">Credit on the left, debit on the right. Thicker means more. Select one to see its entries.</p><Flow entries={w.entries} onPick={pick} /></section>
      <div className="two"><section className="panel"><h2>First digits</h2><FirstDigits entries={w.entries} /></section><section className="panel"><h2>By month</h2><Months entries={w.entries} /><p className="key"><i className="system" />System<i className="manual" />Manual</p></section></div>
    </>
  );
}

/* ---------- Risks ---------- */
function Risks({ w, go }: P) {
  const sizes = ['Small', 'Above performance', 'Five times or more'], signs = ['No flags', 'One or two flags', 'Three or more'];
  return (
    <>
      <Head title="Risks" text="Where a mistake would be big, and where the ledger already shows warning signs." />
      <section className="panel"><div className="matrix">
        {[2, 1, 0].map((s) => <div className="m-row" key={s}><span className="m-label">{signs[s]}</span>{[0, 1, 2].map((z) => { const here = w.risks.filter((r) => r.size === z && r.signs === s); return <div key={z} data-heat={z + s}>{here.slice(0, 4).map((r) => <button key={r.account} onClick={() => { w.update({ sampleOf: r.account }); go('sample'); }}>{r.account}</button>)}{here.length > 4 && <small>and {here.length - 4} more</small>}</div>; })}</div>)}
        <div className="m-row"><span />{sizes.map((s) => <span className="m-label" key={s}>{s}</span>)}</div>
      </div><p className="note">Size compares money moving through the account with performance materiality. Pick an account to sample it.</p></section>
      <section className="panel"><h2>What to do about each</h2><ul className="lines">{w.risks.slice(0, 12).map((r) => <li key={r.account}><button onClick={() => { w.update({ sampleOf: r.account }); go('sample'); }}><i className={`spot ${r.level.toLowerCase()}`} /><span>{r.account}<small>{r.response}</small></span><b>{short(r.total)}</b></button></li>)}</ul></section>
    </>
  );
}

/* ---------- Sample ---------- */
function Sample({ w, openEntry }: P) {
  const { items, total, interval, pool } = w.sample, seen = items.filter((i) => w.tested[i.id]?.seen).length;
  const set = (id: string, change: object) => w.update({ tested: { ...w.tested, [id]: { ...w.tested[id], ...change } } });
  const [all, setAll] = useState(false);
  return (
    <>
      <Head title="Sample" text="Picks entries by value, so a bigger entry has a bigger chance of being checked." />
      <section className="panel form">
        <div className="picker"><label>Account<select id="sample-of" value={w.sampleOf} onChange={(e) => w.update({ sampleOf: e.target.value })}><option>All</option>{w.risks.map((r) => <option key={r.account}>{r.account}</option>)}</select></label>
          <div><span>Confidence</span><div className="tabs">{(Object.keys(CONFIDENCE).map(Number) as Confidence[]).map((c) => <button key={c} aria-pressed={w.confidence === c} onClick={() => w.update({ confidence: c })}>{c}%</button>)}</div></div></div>
        <p className="note">{items.length ? `${items.length} of ${pool} entries picked: one for about every ${short(interval)} of value, and everything above that. They cover ${Math.round((items.reduce((s, i) => s + i.amount, 0) / total) * 100)}% of the money.` : 'Nothing to pick here.'}</p>
      </section>
      <section className="big3"><div><span>Support seen</span><b>{seen} of {items.length}</b><small>Tick each one as you check it</small></div><div><span>Differences found</span><b>{inr(w.differences.found)}</b><small>In the entries you checked</small></div><div><span>Projected</span><b className={w.differences.projected > w.mat.performance ? 'bad' : ''}>{inr(w.differences.projected)}</b><small>{w.differences.projected > w.mat.performance ? 'Above performance materiality. Extend the work.' : 'Estimate for everything sampled from'}</small></div></section>
      {items.length > 0 && <section className="panel"><ul className="sample">{items.slice(0, all ? undefined : 25).map((i) => <li key={i.id}><input type="checkbox" id={`seen-${i.id}`} checked={!!w.tested[i.id]?.seen} onChange={(e) => set(i.id, { seen: e.target.checked })} aria-label={`Support seen for ${i.id}`} /><button className="link" onClick={() => openEntry(i.id)}>{i.id}<small>{i.debit} to {i.credit}, {niceDate(i.date)}</small></button><b>{inr(i.amount)}</b><input id={`diff-${i.id}`} inputMode="numeric" placeholder="Difference" value={w.tested[i.id]?.difference || ''} onChange={(e) => set(i.id, { difference: Math.min(Number(e.target.value.replace(/\D/g, '')) || 0, i.amount) })} aria-label={`Difference on ${i.id}`} /></li>)}</ul>{items.length > 25 && !all && <button className="quiet more" onClick={() => setAll(true)}>Show all {items.length}</button>}</section>}
    </>
  );
}

/* ---------- Requests ---------- */
function Requests({ w }: P) {
  const [text, setText] = useState('');
  const unseen = w.sample.items.filter((i) => !w.tested[i.id]?.seen).length;
  const list = [
    ...(unseen ? [{ id: 'sample', text: `Send support for ${unseen} sampled ${unseen === 1 ? 'entry' : 'entries'}.`, from: 'Sample' }] : []),
    ...w.findings.filter((f) => f.status !== 'Dismissed').map((f) => ({ id: f.id, text: f.ask, from: f.title })),
    ...w.ownRequests.map((r) => ({ ...r, from: 'Added by you' })),
  ];
  const status = (id: string): RequestStatus => w.requests[id] ?? 'To send';
  const columns: RequestStatus[] = ['To send', 'Waiting', 'Received'];
  return (
    <>
      <Head title="Requests" text="Everything the client still owes you, in one place. Tap a card to move it on." />
      <form className="add" onSubmit={(e) => { e.preventDefault(); if (text.trim()) w.update({ ownRequests: [...w.ownRequests, { id: `own-${Date.now()}`, text: text.trim() }] }); setText(''); }}><input id="request" value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask the client for something" aria-label="New request" /><button className="solid" disabled={!text.trim()}>Add</button></form>
      <div className="board">{columns.map((c) => { const here = list.filter((r) => status(r.id) === c); return <section key={c}><h2>{c} <em>{here.length}</em></h2>{here.map((r) => <button key={r.id} onClick={() => w.update({ requests: { ...w.requests, [r.id]: NEXT_STATUS[c] } })} aria-label={`${r.text} Move to ${NEXT_STATUS[c]}`}>{r.text}<small>{r.from}</small></button>)}{!here.length && <p>{c === 'To send' && !w.reviewed ? 'Run the review to fill this.' : 'Nothing here.'}</p>}</section>; })}</div>
    </>
  );
}

/* ---------- GST ---------- */
function Gst({ w }: P) {
  const t = w.gstTotals, inv = extractedInvoices.filter((i) => i.client === w.client);
  return (
    <>
      <Head title="GST" text="Purchases in the books, matched to what suppliers reported in GSTR-2B." />
      <section className="big3"><div><span>Tax on sales</span><b>{inr(t.output)}</b><small>From the sales register</small></div><div><span>Credit safe to claim</span><b>{inr(t.claimable)}</b><small>Matched invoices only</small></div><div><span>Net to pay</span><b>{inr(t.net)}</b><small>{t.held ? `${inr(t.held)} of credit held back until fixed` : 'No credit held back'}</small></div></section>
      <section className="panel">
        <Slide id="tolerance" label="Ignore differences up to (₹)" value={w.tolerance} min={0} max={100} step={1} unit="" onChange={(tolerance) => w.update({ tolerance })} />
        <ul className="match">{w.gst.map((g) => <li key={g.invoice}><div><b>{g.invoice}</b><small>{g.supplier}</small></div><div><small>Books</small>{inr(g.books)}</div><div><small>Portal</small>{g.portal === null ? 'Not found' : inr(g.portal)}</div><p className={g.status === 'Matched' ? 'good' : 'bad'}>{g.status}<small>{g.reason}</small></p></li>)}{!w.gst.length && <li className="none">No purchase invoices for this client.</li>}</ul>
      </section>
      {inv.length > 0 && <section className="panel"><h2>Invoice checks</h2><ul className="lines">{inv.map((i) => { const ok = i.taxableValue + i.cgst + i.sgst + i.igst === i.totalAmount; const rate = Math.round(((i.cgst + i.sgst + i.igst) / i.taxableValue) * 1000) / 10; return <li key={i.id}><div><span>{i.supplierName}<small>{i.invoiceNumber}, {i.supplierGstin}. Tax works out at {rate}%.</small></span><em>{ok ? 'Adds up' : 'Does not add up'}</em></div></li>; })}</ul></section>}
    </>
  );
}

/* ---------- Statements ---------- */
function Statements({ w }: P) {
  const s = w.statements;
  if (!s) return <><Head title="Statements" /><section className="panel"><p>There are no statements for this client.</p></section></>;
  const Side = ({ title, items, total }: { title: string; items: { particulars: string; amount: number; isHeader?: boolean }[]; total: number }) => <section className="panel"><h2>{title}</h2><table><tbody>{items.filter((i) => i.isHeader || i.amount).map((i) => i.isHeader ? <tr key={i.particulars}><th colSpan={2}>{i.particulars}</th></tr> : <tr key={i.particulars}><td>{i.particulars}{i.amount >= w.mat.performance && <span className="tag" title="Above performance materiality">In scope</span>}</td><td>{inr(i.amount)}</td></tr>)}<tr className="total"><td>Total</td><td>{inr(total)}</td></tr></tbody></table></section>;
  return (
    <>
      <Head title="Statements" text={s.balanced ? 'The balance sheet and the trial balance both agree.' : 'The totals do not agree. Check before going further.'} />
      <div className="two"><Side title="Equity and liabilities" items={s.bs.liabilities} total={s.liabilities} /><Side title="Assets" items={s.bs.assets} total={s.assets} /></div>
      <p className="note">Lines marked In scope are above performance materiality of {short(w.mat.performance)}.</p>
    </>
  );
}

/* ---------- Findings ---------- */
function Findings({ w, go, openEntry }: P) {
  const [copied, setCopied] = useState(false);
  if (!w.reviewed) return <><Head title="Findings" text="Run the review first. It drafts findings here." /><section className="panel form"><button className="solid" onClick={() => go('overview')}>Go to the review</button></section></>;
  const set = (id: string, status: 'Draft' | 'Accepted' | 'Dismissed') => w.update({ findings: { ...w.decisions, [id]: status } });
  const accepted = w.findings.filter((f) => f.status === 'Accepted'), open = w.findings.filter((f) => f.status === 'Draft').length;
  const total = accepted.filter((f) => f.kind === 'Possible misstatement').reduce((s, f) => s + f.amount, 0), share = w.mat.overall ? total / w.mat.overall : 0;
  const report = [`${w.client}, ${w.isImported ? 'imported ledger' : PERIOD.label}`, `Materiality ${short(w.mat.overall)}, performance ${short(w.mat.performance)}`, '', ...accepted.map((f, i) => `${i + 1}. ${f.title}\n${f.detail}\nNext step: ${f.ask}`), '', `Accepted possible misstatements: ${inr(total)}`].join('\n');
  return (
    <>
      <Head title="Findings" text={open ? `${open} still to decide.` : 'Every finding has a decision.'}><button className="quiet" disabled={!accepted.length} onClick={() => navigator.clipboard.writeText(report).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); }, () => setCopied(false))}>{copied ? <><Check />Copied</> : 'Copy accepted findings'}</button></Head>
      <section className="panel meter"><h2>{inr(total)} accepted, against materiality of {short(w.mat.overall)}</h2><div className="gauge" role="img" aria-label={`${Math.round(share * 100)}% of materiality`}><i className={share >= 1 ? 'over' : ''} style={{ transform: `scaleX(${Math.min(1, share)})` }} /></div><p className="note">{share >= 1 ? 'Accepted items together exceed materiality. They need correcting or explaining before a conclusion.' : 'Accepted items are the gross value in question, not proven errors.'}</p></section>
      <ul className="findings">{w.findings.map((f) => <li key={f.id} data-status={f.status}><div className="f-top"><h2>{f.title}</h2><b>{f.amount ? inr(f.amount) : f.kind}</b></div><p>{f.detail}</p><p className="ask-for">{f.ask}</p><div className="row">{f.refs.map((r) => w.gaps.includes(r) ? <span className="ref" key={r}>{r}</span> : <button className="ref" key={r} onClick={() => openEntry(r)}>{r}</button>)}<span className="push" />{f.status === 'Draft' ? <><button className="quiet" onClick={() => set(f.id, 'Dismissed')}>Dismiss</button><button className="solid" onClick={() => set(f.id, 'Accepted')}>Accept</button></> : <><em>{f.status}</em><button className="quiet" onClick={() => set(f.id, 'Draft')}>Undo</button></>}</div></li>)}</ul>
    </>
  );
}

/* ---------- Working papers ---------- */
function Papers({ w, go }: P) {
  const papers = workingPapers(w), role = PEOPLE.find((p) => p.name === w.person)!.role;
  const save = (id: string, change: object) => w.update({ papers: { ...w.papers, [id]: { ...w.papers[id], ...change } } });
  const sign = (evidence: string) => ({ by: w.person, at: new Date().toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), evidence });
  return (
    <>
      <Head title="Working papers" text="Two people sign each one. If the evidence changes later, the sign-off no longer counts."><div className="tabs" aria-label="Working as">{PEOPLE.map((p) => <button key={p.name} aria-pressed={w.person === p.name} onClick={() => w.setPerson(p.name)}>{p.name}</button>)}</div></Head>
      {(['Plan', 'Test', 'Conclude'] as const).map((phase) => <section className="panel" key={phase}><h2>{phase}</h2><ul className="papers">{papers.filter((p) => p.phase === phase).map((p) => {
        const s = w.papers[p.id] ?? {}, prepared = s.prepared?.evidence === p.evidence, reviewed = prepared && s.reviewed?.evidence === p.evidence, stale = !!s.prepared && !prepared;
        return <li key={p.id}><div><button className="link" onClick={() => go(p.view)}>{p.title}</button><small>{p.evidence}</small>{stale && <small className="bad">Changed since {s.prepared!.by} signed. Sign again.</small>}
          <input id={`note-${p.id}`} defaultValue={s.note ?? ''} onBlur={(e) => e.target.value !== (s.note ?? '') && save(p.id, { note: e.target.value })} placeholder="Add a note" aria-label={`Note on ${p.title}`} /></div>
          <div className="signs"><span>{prepared ? <><CircleCheck className="ok" />{s.prepared!.by}<small>{s.prepared!.at}</small></> : role === 'Preparer' ? <button className="solid" onClick={() => save(p.id, { prepared: sign(p.evidence), reviewed: undefined })}>Sign as prepared</button> : <small>Waiting for the preparer</small>}</span>
            <span>{reviewed ? <><CircleCheck className="ok" />{s.reviewed!.by}<small>{s.reviewed!.at}</small></> : prepared ? (role === 'Reviewer' ? <button className="solid" onClick={() => save(p.id, { reviewed: sign(p.evidence) })}>Sign as reviewed</button> : <small>Waiting for the reviewer</small>) : null}</span></div></li>;
      })}</ul></section>)}
      <button className="quiet" onClick={w.reset}><RotateCcw />Clear this client&rsquo;s work</button>
    </>
  );
}

/* ---------- Ask ---------- */
const LIVE = process.env.NEXT_PUBLIC_LIVE_AI === '1';
function Ask({ w, openEntry }: P) {
  const [q, setQ] = useState(''), [busy, setBusy] = useState(false), [log, setLog] = useState<{ q: string; a: Answer }[]>([]);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { if (log.length) end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [log]);
  const send = async (question: string) => {
    if (!question.trim() || busy) return;
    setQ('');
    const local = () => answer(question, { scored: w.scored, gaps: w.gaps, gst: w.gst, overall: w.mat.overall, performance: w.mat.performance });
    let a = local();
    if (LIVE && !w.isImported) {
      setBusy(true);
      try { const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client: w.client, question }) }); if (!r.ok) throw new Error(String(r.status)); a = await r.json(); }
      catch { a = { ...local(), text: `The AI model could not be reached, so this comes from the built-in rules.\n${local().text}` }; }
      setBusy(false);
    }
    setLog((l) => [...l, { q: question, a }]);
  };
  return (
    <div className="ask">
      <Head title="Ask" text={LIVE ? 'Answers come from the ledger, with the entries behind them.' : 'Answers come from fixed rules over the ledger, with the entries behind them. No AI model is connected in this demo.'} />
      <div className="log" aria-live="polite">{log.map((m, i) => <div key={i}><p className="me">{m.q}</p><div className="them"><p>{m.a.text}</p><div className="row">{m.a.refs.map((r) => <button key={r} className="ref" onClick={() => openEntry(r)}>{r}</button>)}</div></div></div>)}<div ref={end} /></div>
      <div className="row">{SUGGESTIONS.map((s) => <button key={s} className="quiet" onClick={() => send(s)}>{s}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); send(q); }}><input id="question" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask about this ledger" aria-label="Your question" autoComplete="off" /><button className="solid" disabled={!q.trim() || busy}>{busy ? 'Thinking' : 'Ask'}</button></form>
    </div>
  );
}
