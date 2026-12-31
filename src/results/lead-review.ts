import { scalar, splitRow } from '../markdown.ts';
import type { Project, Unit } from '../project.ts';
import { splitOther } from './form.ts';
import type { Lead } from './lead.ts';
import { readRecord } from './record.ts';
import { findingRows, idOf, lacksRow, rowAbout } from './rows.ts';
import { groupOf, isReviewer, marksOf, reviewer, type Finding, type State } from './state.ts';

// The result of a review lead against the saved results and the record of its unit
// (.specstral/architecture/review-lead.md ## Checks against the review). The caller redacts the problem lines.

// The lens sets that always run in the first review of a unit, by rigor and type.
const CORE = ['spec/intent', 'correctness', 'security', 'simplicity'];
const ALWAYS: Record<string, readonly string[]> = {
  'lean feature': ['combined'],
  'lean guard': ['guard'],
  'lean docs': ['docs'],
  'strict feature': [...CORE, 'test quality'],
  'strict guard': CORE,
  'strict docs': ['spec/intent', 'documentation quality'],
};

// The index of the result cell of a row.
const RESULT = 7;
// The result of a row, also when a `|` that is not escaped splits the text before it.
function resultOf(row: string): string {
  const cells = splitRow(row);
  return cells.length > RESULT ? cells.at(-1)!.replace(/^[`*_]+/, '') : '';
}
const isFixed = (result: string) => /^fixed in\b/i.test(result);
const isClosing = (result: string) => /^fixed in the close commit\b/i.test(result);
const isRejected = (result: string) => /^rejected\b/i.test(result);

// True when a blocker says that an agent of this kind gave no result for this lens set or finding.
function isBlocked({ entries }: Lead, agent: 'reviewer' | 'verifier', name: string): boolean {
  const whole = new RegExp(`(?<![\\w./-])${name}(?![\\w/-])`, 'i');
  return entries.some(({ kind, text }) => kind === 'blocker' && new RegExp(`^Agent:[^(:]*\\b${agent}\\b`, 'i').test(text) && whole.test(text));
}

// The steps with a saved reviewer, in the order of their first one.
const reviewSteps = ({ results }: Pick<State, 'results'>) => [...new Set(results.filter((r) => isReviewer(r.agent)).map((r) => r.step))];

// The steps whose reviewer gave no result, by the blockers, and in which no other reviewer is saved.
function missingSteps(state: State, { entries }: Lead): string[] {
  const steps = entries.flatMap(({ kind, text }) => (kind === 'blocker' ? [/^Agent:[^(:]*\breviewer\b[^(:]*\(`?([a-z0-9-]+)`?\)/i.exec(text)?.[1] ?? ''] : []));
  return steps.filter((step) => step !== '' && !reviewSteps(state).includes(step));
}

// The results of this review: those after the last complete result of a lead.
function ownResults({ results }: State): State['results'] {
  return results.slice(results.findLastIndex((r) => r.lead?.result === 'complete') + 1);
}

function lensProblems(state: State, lead: Lead, kind: string): string[] {
  const own = reviewSteps({ results: ownResults(state) });
  const first = reviewSteps(state).find((step) => own.includes(step)) ?? missingSteps(state, lead)[0];
  if (first === undefined) return ['review: no saved reviewer'];
  const isLater = state.results.some((r) => r.lead?.result === 'complete');
  const always = first.startsWith('uat-') ? ['combined'] : isLater ? [] : (ALWAYS[kind] ?? []);
  const isOpen = (lens: string) => !isBlocked(lead, 'reviewer', lens);
  const hasReviewer = (lens: string) => state.results.some((r) => r.step === first && r.agent === reviewer(lens));
  return [
    ...[...new Set(lead.lenses)].filter((lens) => !hasReviewer(lens) && isOpen(lens)).map((lens) => `lens ${lens}: no saved reviewer in the step ${first}`),
    ...always.filter((lens) => !lead.lenses.includes(lens) && isOpen(lens)).map((lens) => `lens ${lens}: always runs in this review, and is not in lenses`),
  ];
}

// True when a vote on the main finding of the group named this one as another defect. The first number starts the text,
// and further ones stand after it (plugin/agents/verifier.md ## Invariants).
function leftGroup(state: State, main: Finding, f: Finding): boolean {
  const named = (other: string) => splitOther(other).id !== undefined && new RegExp(`\\b${f.id}\\b`).test(other);
  return state.results.some(({ vote }) => vote?.finding === main.id && named(vote.otherDefect ?? ''));
}

function votesNeeded(state: State, f: Finding, rigor: string): number {
  const { confidence, preExisting } = marksOf(state, f);
  const main = groupOf(state, f)[0]!;
  if (f.severity === 'Low' || f.rejected !== undefined || preExisting || (main !== f && !leftGroup(state, main, f))) return 0;
  if (rigor === 'strict') return f.severity === 'Medium' ? 1 : 3;
  return f.severity === 'Medium' || confidence === 'high' ? 0 : 1;
}

function voteProblems(state: State, lead: Lead, f: Finding, result: string, rigor: string): string[] {
  if (!isFixed(result) && !isRejected(result)) return [];
  const needed = votesNeeded(state, f, rigor);
  const given = new Set(state.results.flatMap(({ vote }) => (vote?.finding === f.id ? [vote.method] : []))).size;
  if (given >= needed || isBlocked(lead, 'verifier', f.id)) return [];
  return [`${f.id}: ${isFixed(result) ? 'fixed' : 'rejected'} with ${given} of ${needed} votes`];
}

// A fix that no reviewer has read: none is saved in a step after the last one that reported the finding.
function laterProblems(state: State, f: Finding, result: string): string[] {
  if (!isFixed(result) || isClosing(result)) return [];
  const steps = reviewSteps(state);
  const last = Math.max(...f.reports.map(({ step }) => steps.indexOf(step)));
  return last < steps.length - 1 ? [] : [`${f.id}: fixed, and no reviewer is saved in a step after ${steps[last] ?? f.reports.at(-1)!.step}`];
}

function fixProblems(state: State): string[] {
  const own = ownResults(state);
  const reviewed = own.findLastIndex((r) => isReviewer(r.agent));
  const open = own.slice(reviewed + 1).filter((r) => r.agent === 'implementer' && r.step.startsWith('fix-') && r.work!.entries.some(({ kind }) => kind === 'commit'));
  return [...new Set(open.map(({ step }) => step))].map((step) => `${step}: a fix with no review after it`);
}

// Each problem of the result as one line; none when it fits the saved results and the record.
export function reviewProblems(project: Project, unit: Unit, state: State, lead: Lead): string[] {
  const rows = findingRows(readRecord(project.recordFile(unit)));
  const doc = project.doc(unit.file)!;
  const rigor = scalar(doc, 'rigor') ?? '';
  const isComplete = lead.result === 'complete';
  const noRow = state.findings.filter((f) => lacksRow(rows, f)).map((f) => `${f.id}: no row in ## Findings`);
  const notFixed = lead.fixed.filter((id) => !rows.some((row) => idOf(row) === id && isFixed(resultOf(row)))).map((id) => `${id}: is in fixed, and its row in ## Findings does not say "fixed in"`);
  if (!isComplete) return [...noRow, ...notFixed];
  const noResult = [...new Set(rows.filter((row) => resultOf(row) === '').map(idOf))].map((id) => `${id}: no result in ## Findings`);
  const isMissing = missingSteps(state, lead).length > 0;
  const results = state.findings.map((f) => {
    // A Low finding needs no row about it, so the row with its number counts.
    const row = rowAbout(rows, f) ?? (f.severity === 'Low' ? rows.find((r) => idOf(r) === f.id) : undefined);
    return { f, result: row === undefined ? '' : resultOf(row) };
  });
  return [
    ...lensProblems(state, lead, `${rigor} ${scalar(doc, 'type') ?? ''}`),
    ...noRow,
    ...noResult,
    ...notFixed,
    ...results.flatMap(({ f, result }) => voteProblems(state, lead, f, result, rigor)),
    ...(isMissing ? [] : [...results.flatMap(({ f, result }) => laterProblems(state, f, result)), ...fixProblems(state)]),
  ];
}
