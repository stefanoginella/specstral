import { scalar, splitRow } from '../markdown.ts';
import { SEVERITIES, type Severity } from '../baseline/state.ts';
import type { Project, Unit } from '../project.ts';
import { splitOther } from './form.ts';
import type { Lead } from './lead.ts';
import { readRecord } from './record.ts';
import { findingRows, idOf, lacksRow, rowAbout } from './rows.ts';
import { groupOf, isId, isReviewer, marksOf, reviewer, type Finding, type Saved, type State } from './state.ts';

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

// The indexes of two cells of a row.
const TEXT = 6;
const RESULT = 7;
const isFixed = (result: string) => /^fixed in\b/i.test(result);
const isClosing = (result: string) => /^fixed in the close commit\b/i.test(result);
// Another result, not a longer word such as the bug class `rejected-input`.
const says = (word: string) => (result: string) => new RegExp(`^${word}(?![\\w-])`, 'i').test(result);
const [isRejected, isBlocker, isListed, isAccepted] = [says('rejected'), says('blocker'), says('listed'), says('accepted')];
const isBacklog = (result: string) => /^listed, B-\d{3,}\b/i.test(result);
const RESULTS = [isFixed, isRejected, isBlocker, isListed, isAccepted];

// The text and the result of a row. A `|` that is not escaped splits a cell, so the result starts at the first cell
// that starts as one.
function partsOf(row: string): { text: string; result: string } {
  const cells = splitRow(row).map((cell) => cell.replace(/^[`*_]+/, ''));
  if (cells.length <= RESULT) return { text: cells[TEXT] ?? '', result: '' };
  const found = cells.findIndex((cell, i) => i >= RESULT && RESULTS.some((is) => is(cell)));
  const at = found < 0 ? cells.length - 1 : found;
  return { text: cells.slice(TEXT, at).join(' | '), result: cells.slice(at).join(' | ') };
}
const resultOf = (row: string): string => partsOf(row).result;

// The steps with a saved reviewer, in the order of their first one.
const reviewSteps = (results: Saved[]) => [...new Set(results.filter((r) => isReviewer(r.agent)).map((r) => r.step))];
const answersIn = (results: Saved[], step: string) => results.filter((r) => r.step === step).flatMap((r) => r.answers);
const isComplete = ({ lead }: Saved) => lead?.result === 'complete';
const isFixAgent = ({ agent, step }: Saved) => agent === 'implementer' && step.startsWith('fix-');

interface OwnReview {
  // Its review steps.
  steps: string[];
  // The results after the last complete one of a lead.
  results: Saved[];
  // Those from its first reviewer or fix agent on.
  since: Saved[];
}

// The review of the lead that comes after these results. A build review can end with no complete result, so the
// review of a `uat` fix has only its own steps.
function ownReview(before: Saved[]): OwnReview {
  const results = before.slice(before.findLastIndex(isComplete) + 1);
  const isUat = (step = '') => step.startsWith('uat-');
  const all = reviewSteps(results);
  const steps = isUat(all.at(-1)) ? all.filter(isUat) : all;
  const first = results.findIndex((r) => isReviewer(r.agent) && steps.includes(r.step));
  // The last reviewer of another review before it.
  const other = results.findLastIndex((r, i) => i < first && isReviewer(r.agent));
  const start = results.findIndex((r, i) => i > other && (isReviewer(r.agent) || isFixAgent(r)));
  return { steps, results, since: start < 0 ? [] : results.slice(start) };
}

// What the agents of the review of a saved lead result tell the user, which the lead can have lost.
export function agentTexts({ results }: State, lead: Saved): { suggestions: string[]; rotate: string[] } {
  const { since } = ownReview(results.slice(0, results.indexOf(lead)));
  return {
    suggestions: since.flatMap(({ work, lead: earlier }) => [...(work?.entries ?? []), ...(earlier?.entries ?? [])].flatMap(({ kind, text }) => (kind === 'suggestion' ? [text] : []))),
    rotate: since.flatMap((r) => r.rotate),
  };
}

function lensProblems({ results }: State, { steps }: OwnReview, { lenses }: Lead, rigor: string, type: string): string[] {
  const hasAll = (step: string, sets: readonly string[]) => sets.every((set) => results.some((r) => r.step === step && r.agent === reviewer(set)));
  // A re-review answers for the findings that it checks, and it read only the diff of a fix.
  const isReReview = (step: string) => answersIn(results, step).some(({ id }) => isId(id));
  const first = (lenses.length > 0 ? steps.findLast((step) => hasAll(step, lenses) && !isReReview(step)) : undefined) ?? steps[0];
  if (first === undefined) return ['review: no saved reviewer'];
  const sets = ALWAYS[`${rigor} ${type}`] ?? [];
  const all = reviewSteps(results);
  // Then only late code is reviewed.
  const isLater = results.some(isComplete) || all.slice(0, all.indexOf(first)).some((step) => hasAll(step, sets));
  const always = first.startsWith('uat-') ? [type === 'guard' || type === 'docs' ? type : 'combined'] : isLater ? [] : sets;
  return [
    ...[...new Set(lenses)].filter((lens) => !hasAll(first, [lens])).map((lens) => `lens ${lens}: no saved reviewer in the step ${first}`),
    ...always.filter((lens) => !lenses.includes(lens)).map((lens) => `lens ${lens}: always runs in this review, and is not in lenses`),
  ];
}

// True when a vote on the main finding of the group named this one as another defect. The first number starts the text,
// and further ones stand after it (plugin/agents/verifier.md ## Invariants).
function leftGroup(state: State, main: Finding, f: Finding): boolean {
  const named = (other: string) => splitOther(other).id !== undefined && new RegExp(`\\b${f.id}\\b`).test(other);
  return state.results.some(({ vote }) => vote?.finding === main.id && named(vote.otherDefect ?? ''));
}

// True for a finding that this review has to end: the user can have decided an older one, and the main finding of a
// group stands for the others.
function isOwn(state: State, { steps }: OwnReview, f: Finding): boolean {
  const main = groupOf(state, f)[0]!;
  return f.severity !== 'Low' && f.reports.some(({ step }) => steps.includes(step)) && !marksOf(state, f).preExisting && (main === f || leftGroup(state, main, f));
}

function resultProblems(state: State, { entries }: Lead, { steps, since }: OwnReview, f: Finding, result: string, rigor: string): string[] {
  if (isBlocker(result)) return entries.some(({ kind, text }) => kind === 'blocker' && text.startsWith(`${f.id}:`)) ? [] : [`${f.id}: its row says "blocker", and blockers does not name it`];
  // Only the user accepts a finding or puts it on the backlog: after a stop, or after an earlier review.
  const isAnswer = (isAccepted(result) || isBacklog(result)) && (since.some(({ lead }) => lead?.result === 'stopped') || !steps.includes(f.reports[0]!.step));
  const severity = isListed(result) ? listedSeverity(state, f, rigor) : f.severity;
  if (result === '' || isFixed(result) || isRejected(result) || isAnswer || (isListed(result) && (severity === 'Medium' || severity === 'Low'))) return [];
  return [`${f.id}: its result in ## Findings does not end a ${severity} finding`];
}

const votesOf = ({ results }: State, f: Finding) => results.flatMap(({ vote }) => (vote?.finding === f.id ? [vote] : []));
const highest = (all: { severity: Severity }[]) => SEVERITIES.find((severity) => all.some((one) => one.severity === severity));

// The votes that a finding of this severity needs, and those that it has: each method counts once.
function voteCount(state: State, f: Finding, severity: Severity, rigor: string): { given: number; needed: number } {
  const isHigh = severity === 'High' || severity === 'Critical';
  const inLean = isHigh && marksOf(state, f).confidence !== 'high' ? 1 : 0;
  const inStrict = isHigh ? 3 : severity === 'Medium' ? 1 : 0;
  return { given: new Set(votesOf(state, f).map(({ method }) => method)).size, needed: rigor === 'strict' ? inStrict : inLean };
}

// The severity by which a finding is listed: with all its votes, the highest one of those that did not refute it.
function listedSeverity(state: State, f: Finding, rigor: string): Severity {
  const { given, needed } = voteCount(state, f, f.severity, rigor);
  if (given < needed) return f.severity;
  return highest(votesOf(state, f).filter(({ verdict }) => verdict !== 'refuted')) ?? f.severity;
}

// The severity by which the votes of a finding count. A rejected one that comes back stays rejected and is not checked
// again, so a report after its last vote raises nothing.
function votedSeverity({ results }: State, f: Finding, result: string): Severity {
  if (!isRejected(result)) return f.severity;
  const steps = [...new Set(results.map((r) => r.step))];
  const last = steps.indexOf(results.findLast(({ vote }) => vote?.finding === f.id)?.step ?? f.reports[0]!.step);
  return highest(f.reports.filter(({ step }, i) => i === 0 || steps.indexOf(step) <= last))!;
}

function voteProblems(state: State, f: Finding, result: string, rigor: string): string[] {
  if (f.rejected !== undefined || (!isFixed(result) && !isRejected(result))) return [];
  const { given, needed } = voteCount(state, f, votedSeverity(state, f, result), rigor);
  return given >= needed ? [] : [`${f.id}: ${isFixed(result) ? 'fixed' : 'rejected'} with ${given} of ${needed} votes`];
}

// A fix that no reviewer has read: none is saved in a step after the last one that reported the finding. The report of
// another defect under its number does not count. That one has a row, and the reviewer calls the finding closed, or was
// not asked about it and each report that came back has such a row.
function laterProblems({ results }: State, rows: string[], f: Finding, result: string): string[] {
  if (!isFixed(result) || isClosing(result)) return [];
  const steps = reviewSteps(results);
  const others = rows.filter((row) => idOf(row) !== f.id && partsOf(row).text.endsWith(`(again: ${f.id})`)).length;
  const isOther = (step: string) => {
    const answers = answersIn(results, step).filter(({ id }) => id === f.id);
    return answers.length === 0 ? others >= f.reports.length - 1 : others > 0 && answers.some(({ text }) => /^closed\b/i.test(text));
  };
  const last = Math.max(...f.reports.filter(({ step }, i) => i === 0 || !isOther(step)).map(({ step }) => steps.indexOf(step)));
  return last < steps.length - 1 ? [] : [`${f.id}: fixed, and no reviewer is saved in a step after ${steps[last]}`];
}

// The commits of the agents of the lead that no reviewer has read.
function commitProblems({ results }: OwnReview): string[] {
  const unread = results.slice(results.findLastIndex((r) => isReviewer(r.agent)) + 1).filter(({ work }) => work?.entries.some(({ kind }) => kind === 'commit' || kind === 'harness commit'));
  const steps = (is: (r: Saved) => boolean) => [...new Set(unread.filter(is).map(({ step }) => step))];
  return [
    ...steps(isFixAgent).map((step) => `${step}: a fix with no review after it`),
    ...steps(({ agent }) => agent === 'test-writer').map((step) => `${step}: an AC test with no review after it`),
  ];
}

// Each problem of the result as one line; none when it fits the saved results and the record.
export function reviewProblems(project: Project, unit: Unit, state: State, lead: Lead): string[] {
  const rows = findingRows(readRecord(project.recordFile(unit)));
  const doc = project.doc(unit.file)!;
  const rigor = scalar(doc, 'rigor') ?? '';
  const noRow = state.findings.filter((f) => lacksRow(rows, f)).map((f) => `${f.id}: no row in ## Findings`);
  const notFixed = lead.fixed.filter((id) => !rows.some((row) => idOf(row) === id && isFixed(resultOf(row)))).map((id) => `${id}: is in fixed, and its row in ## Findings does not say "fixed in"`);
  if (lead.result !== 'complete') return [...noRow, ...notFixed];
  const own = ownReview(state.results);
  const noResult = [...new Set(rows.filter((row) => resultOf(row) === '').map(idOf))].map((id) => `${id}: no result in ## Findings`);
  const results = state.findings.map((f) => {
    // A Low finding needs no row about it, so the row with its number counts.
    const row = rowAbout(rows, f) ?? (f.severity === 'Low' ? rows.find((r) => idOf(r) === f.id) : undefined);
    return { f, result: row === undefined ? '' : resultOf(row) };
  });
  const ended = results.filter(({ f }) => isOwn(state, own, f));
  return [
    ...lensProblems(state, own, lead, rigor, scalar(doc, 'type') ?? ''),
    ...noRow,
    ...noResult,
    ...notFixed,
    ...ended.flatMap(({ f, result }) => [...resultProblems(state, lead, own, f, result, rigor), ...voteProblems(state, f, result, rigor)]),
    ...results.flatMap(({ f, result }) => laterProblems(state, rows, f, result)),
    ...commitProblems(own),
  ];
}
