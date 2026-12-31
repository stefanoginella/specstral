import { test } from 'node:test';
import { DOCS, LEAD, leadResult, refusedForm, review, reviewProject, saved, seededResults, type WorkFields } from './helpers.ts';

// `specstral result add <ID> <step> review-lead` refuses a result with a wrong form, names each problem, and saves
// nothing (M-053.AC-03, .specstral/architecture/review-lead.md ## Refusals of the form).

const refused = (fields: WorkFields, ...problems: string[]) => (root: string) => refusedForm(root, LEAD, leadResult(fields), problems);
const each = (...cases: Array<(root: string) => void>) => {
  const root = seededResults();
  for (const check of cases) check(root);
};
const ASK = 'F-02: a lock file, or a retry for two writers at once?';

test('M-053.AC-03: a result without one of its fields, or with one that has no value, is refused with the name of the field', () => {
  const fields = ['result', 'lenses', 'skipped lenses', 'fixed', 'blockers', 'to ask', 'AC changes', 'not run', 'suggestions'];
  each(...fields.map((field) => refused({ [field]: undefined }, `${field}: missing`)), ...fields.map((field) => refused({ [field]: '' }, `${field}: missing`)), refused({ issues: '' }, 'issues: missing'));
});

test('M-053.AC-03: a field that stands on one line and is given twice is refused', () => {
  each(refused({ result: ['complete', 'complete'] }, 'result: given twice'), refused({ lenses: ['docs', 'docs'] }, 'lenses: given twice'), refused({ fixed: ['none', 'none'] }, 'fixed: given twice'));
});

test('M-053.AC-03: "none" beside an entry, and "none" with more text, are refused', () => {
  each(
    refused({ blockers: ['none', 'F-04: open after fix round 2'] }, 'blockers: none beside 1 entry'),
    refused({ suggestions: ['none', 'a dark page', 'a `--json` output'] }, 'suggestions: none beside 2 entries'),
    refused({ blockers: 'none are left' }, 'blockers, entry 1: starts with "none": write only none, or the item'),
  );
});

test('M-053.AC-03: a line that belongs to no field is refused with its line number in stdin', () => {
  each((root) => refusedForm(root, LEAD, `The review is done.\n${leadResult()}`, ['line 1: belongs to no field']), (root) => refusedForm(root, LEAD, `${leadResult()}All agents have ended.\n`, ['line 10: belongs to no field']));
});

test('M-053.AC-03: a result: that is not complete or stopped is refused, also "none"', () => {
  each(...['done', 'none'].map((value) => refused({ result: value }, `result: "${value}" is not complete or stopped`)));
});

test('M-053.AC-03: a name that is no lens set is refused, and a skipped lens needs its reason', () => {
  each(
    refused({ lenses: 'correctness, speed' }, 'lenses: "speed" is no lens set'),
    refused({ 'skipped lenses': '\n  - performance: no loop\n  - speed: no loop' }, 'skipped lenses, entry 2: "speed" is no lens set'),
    refused({ 'skipped lenses': 'performance' }, 'skipped lenses, entry 1: is not "<lens>: <reason>"'),
  );
});

test('M-053.AC-03: a value of fixed: that is no finding ID, or a finding given twice, is refused', () => {
  each(refused({ fixed: 'F1' }, 'fixed: "F1" is no finding ID'), refused({ fixed: 'F-01, F-02, F-01' }, 'fixed: F-01 is given twice'));
});

test('M-053.AC-03: a blocker, a change of an AC, a check that did not run, and an issue of another form are refused with the number of the entry', () => {
  each(
    refused({ blockers: 'list prints an unsorted list' }, 'blockers, entry 1: is not "F-##: <text>" or "Agent: <text>"'),
    refused({ blockers: '\n  - F-04: list prints an unsorted list\n  - F-05' }, 'blockers, entry 2: is not "F-##: <text>" or "Agent: <text>"'),
    refused({ 'AC changes': 'AC-02 also refuses an empty title' }, 'AC changes, entry 1: is not "D-##: <change>"'),
    refused({ 'not run': 'npm run e2e' }, 'not run, entry 1: is not "<check>: <reason>"'),
    refused({ issues: 'the empty file: fixed in 3c4d5e6' }, 'issues, entry 1: is not "issue-<n>: <result>"'),
  );
});

test('M-053.AC-03: a complete result beside a point for the user, and a stopped one with none, are refused', () => {
  each(
    refused({ 'to ask': ASK }, 'result: "complete" beside 1 point to ask'),
    refused({ 'to ask': [ASK, 'AC-02: may the limit be 1 second?'] }, 'result: "complete" beside 2 points to ask'),
    refused({ result: 'stopped' }, 'result: "stopped" with no point to ask'),
  );
});

test('M-053.AC-03: the problems of the form are all named in one refusal, before any check against the review', () => {
  each(refused({ lenses: 'speed', fixed: 'F1', blockers: 'open', 'not run': undefined }, 'lenses: "speed" is no lens set', 'fixed: "F1" is no finding ID', 'blockers, entry 1: is not "F-##: <text>" or "Agent: <text>"', 'not run: missing'));
});

test('M-053.AC-03: a refused form saves nothing, so the corrected result is saved under the same step', () => {
  const root = reviewProject();
  saved(root, DOCS, review([]));
  refused({ result: 'done' }, 'result: "done" is not complete or stopped')(root);
  saved(root, LEAD, leadResult({ result: 'stopped', 'to ask': ASK }));
});
