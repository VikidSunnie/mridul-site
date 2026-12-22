import { useCallback, useEffect, useMemo, useState } from 'react';
import { clients } from '@/lib/data';
import { ledgerFor, INNOVATE, PERIOD, type Entry } from '@/engine/ledger';
import { DEFAULT_MATERIALITY, DEFAULT_TESTS, draftFindings, gstPosition, materiality, reconcileGst, scoreLedger, sequenceGaps, statementChecks, type Finding, type MaterialitySettings, type TestSettings } from '@/engine/audit';

import { pickSample, projectDifferences, riskByAccount, type Confidence, type RequestStatus, type Tested } from '@/engine/planning';

export type SignOff = { by: string; at: string; evidence: string };
export type Paper = { prepared?: SignOff; reviewed?: SignOff; note?: string };
type Saved = { plan: MaterialitySettings; tests: TestSettings; tolerance: number; findings: Record<string, Finding['status']>; reviewed: boolean; papers: Record<string, Paper>; confidence: Confidence; sampleOf: string; tested: Record<string, Tested>; requests: Record<string, RequestStatus>; ownRequests: { id: string; text: string }[] };

const fresh = (): Saved => ({ plan: DEFAULT_MATERIALITY, tests: DEFAULT_TESTS, tolerance: 1, findings: {}, reviewed: false, papers: {}, confidence: 80, sampleOf: 'All', tested: {}, requests: {}, ownRequests: [] });
const KEY = 'munim-v1';
function load(): Record<string, Saved> { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}; } catch { return {}; } }

export const PEOPLE = [{ name: 'Ravi Kumar', role: 'Preparer' }, { name: 'Anjali Sharma', role: 'Reviewer' }] as const;

export function useWorkspace() {
  const [client, setClient] = useState(INNOVATE);
  const [person, setPerson] = useState<string>(PEOPLE[0].name);
  const [all, setAll] = useState<Record<string, Saved>>({});
  const [imported, setImported] = useState<Record<string, Entry[]>>({});
  useEffect(() => setAll(load()), []);

  const saved = useMemo(() => ({ ...fresh(), ...all[client] }), [all, client]);
  const update = useCallback((change: Partial<Saved>) => setAll((prev) => {
    const next = { ...prev, [client]: { ...fresh(), ...prev[client], ...change } };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: work lasts for this visit */ }
    return next;
  }), [client]);

  const entries = imported[client] ?? ledgerFor(client);
  const isImported = !!imported[client];
  const mat = useMemo(() => materiality(client, saved.plan), [client, saved.plan]);
  const periodEnd = isImported ? entries.reduce((m, e) => (e.date > m ? e.date : m), '') : PERIOD.end;
  const scored = useMemo(() => scoreLedger(entries, saved.tests, mat.performance, periodEnd || PERIOD.end), [entries, saved.tests, mat.performance, periodEnd]);
  const gaps = useMemo(() => sequenceGaps(entries), [entries]);
  const gst = useMemo(() => reconcileGst(client, saved.tolerance), [client, saved.tolerance]);
  const statements = useMemo(() => statementChecks(client), [client]);
  const drafts = useMemo(() => draftFindings(scored, gaps, gst), [scored, gaps, gst]);
  const findings = useMemo(() => (saved.reviewed ? drafts.map((f) => ({ ...f, status: saved.findings[f.id] ?? f.status })) : []), [drafts, saved.reviewed, saved.findings]);

  const risks = useMemo(() => riskByAccount(scored, mat.performance), [scored, mat.performance]);
  const sample = useMemo(() => pickSample(scored, saved.sampleOf, mat.performance, saved.confidence), [scored, saved.sampleOf, mat.performance, saved.confidence]);
  const differences = useMemo(() => projectDifferences(sample.items, saved.tested, sample.interval), [sample, saved.tested]);

  return {
    risks, sample, differences,
    client, setClient, clientInfo: clients.find((c) => c.name === client)!, person, setPerson,
    ...saved, decisions: saved.findings, update, entries, isImported, mat, scored, gaps, gst, gstTotals: gstPosition(client, gst), statements, drafts, findings,
    importLedger: (e: Entry[] | null) => setImported((p) => { const n = { ...p }; if (e) n[client] = e; else delete n[client]; return n; }),
    reset: () => update(fresh()),
  };
}
export type Workspace = ReturnType<typeof useWorkspace>;

/** The working papers. Evidence is computed, so a later change shows up against the sign-off. */
export function workingPapers(w: Workspace) {
  const high = w.scored.filter((e) => e.level === 'High').length;
  const open = w.findings.filter((f) => f.status === 'Draft').length;
  const s = w.statements;
  return [
    { id: 'P1', phase: 'Plan', title: 'Set materiality', evidence: `${w.plan.percent}% of ${w.plan.benchmark.toLowerCase()}: ${Math.round(w.mat.overall).toLocaleString('en-IN')} overall, ${Math.round(w.mat.performance).toLocaleString('en-IN')} performance`, view: 'plan' },
    { id: 'P2', phase: 'Plan', title: 'Agree the statements add up', evidence: s ? (s.balanced ? 'Balance sheet and trial balance both agree' : 'Totals do not agree') : 'No statements for this client', view: 'statements' },
    { id: 'P3', phase: 'Plan', title: 'Assess risk by account', evidence: w.risks.length ? `${w.risks.filter((r) => r.level === 'High').length} high, ${w.risks.filter((r) => r.level === 'Medium').length} medium, of ${w.risks.length} accounts` : 'No ledger yet', view: 'risks' },
    { id: 'T1', phase: 'Test', title: 'Check the ledger is complete', evidence: `${w.entries.length} entries, ${w.gaps.length} missing numbers`, view: 'ledger' },
    { id: 'T2', phase: 'Test', title: 'Test journal entries', evidence: `${10 - w.tests.off.length} tests run, ${high} high-risk entries`, view: 'ledger' },
    { id: 'T3', phase: 'Test', title: 'Match GST credits', evidence: w.gst.length ? `${w.gst.filter((g) => g.status === 'Matched').length} of ${w.gst.length} invoices matched` : 'No purchase invoices for this client', view: 'gst' },
    { id: 'T4', phase: 'Test', title: 'Test a sample', evidence: w.sample.items.length ? `${w.sample.items.filter((i) => w.tested[i.id]?.seen).length} of ${w.sample.items.length} supported, ${Math.round(w.differences.projected).toLocaleString('en-IN')} projected difference` : 'Nothing to sample', view: 'sample' },
    { id: 'C1', phase: 'Conclude', title: 'Resolve every finding', evidence: w.reviewed ? `${w.findings.length} findings, ${open} still open` : 'Review not run yet', view: 'findings' },
  ] as const;
}
