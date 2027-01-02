import { FINDING_ID, LENS_SETS, choice, done, fixedOf, unwrap, type Read } from './form.ts';
import { CHECK, longName, readFields, type Entry, type Form, type Work } from './work.ts';

// The reader of the result form of a review lead (.specstral/architecture/review-lead.md ## Form, ## Refusals of the
// form). The caller redacts the texts and the problem lines.

export const REVIEW_LEAD = 'review-lead';
export const RESULTS = ['complete', 'stopped'] as const;
// The names of the lines of `result list`, in the order of that list, which leaves out the skipped lenses.
export const LEAD_KINDS = ['skipped lens', 'issue', 'blocker', 'to ask', 'AC change', 'not run', 'suggestion'] as const;
export type LeadKind = (typeof LEAD_KINDS)[number];
// The kinds whose entries always have a name.
export const NAMED_LEAD_KINDS: readonly LeadKind[] = ['skipped lens', 'issue', 'not run'];

export interface Lead extends Pick<Work, 'texts' | 'rotate'> {
  result: (typeof RESULTS)[number];
  // The lens sets of the first review step.
  lenses: string[];
  // The IDs of the fixed findings.
  fixed: string[];
  // In the order of the input.
  entries: Entry<LeadKind>[];
}

// The fields with entries. A form with two groups gives the name and the text of an entry.
const ENTRIES: Record<string, { kind: LeadKind; form?: RegExp; expected?: string }> = {
  'skipped lenses': { kind: 'skipped lens', form: CHECK, expected: '"<lens>: <reason>"' },
  blockers: { kind: 'blocker', form: new RegExp(`^(?:${FINDING_ID}|Agent):\\s+\\S`), expected: '"F-##: <text>" or "Agent: <text>"' },
  'to ask': { kind: 'to ask' },
  'AC changes': { kind: 'AC change', form: /^D-\d{2,}:\s+\S/, expected: '"D-##: <change>"' },
  'not run': { kind: 'not run', form: CHECK, expected: '"<check>: <reason>"' },
  suggestions: { kind: 'suggestion' },
  issues: { kind: 'issue', form: /^(issue-[1-9]\d{0,5}):\s+(.+)$/s, expected: '"issue-<n>: <result>"' },
};
const ONCE = ['result', 'lenses', 'fixed'];
const FORM: Form = { fields: [...ONCE, ...Object.keys(ENTRIES)], once: ONCE, single: ONCE, whole: ['result'], optional: ['issues'] };
const ID = new RegExp(`^${FINDING_ID}$`);

export function readLead(input: string): Read<Lead> {
  const problems: string[] = [];
  const { values, texts, rotate } = readFields(input, FORM, problems);
  const of = (field: string) => values.filter((v) => v.field === field);
  // The items of a field with a comma between them.
  const items = (field: string) => of(field).filter((v) => !v.refused).flatMap(({ text }) => text.split(',')).map((item) => unwrap(item.trim()));
  const lensSet = (at: string, name: string) => {
    const found = choice(LENS_SETS, name);
    if (found === undefined) problems.push(`${at}: "${name}" is no lens set`);
    return found ?? name;
  };

  const lenses = items('lenses').map((name) => lensSet('lenses', name));
  const fixed = items('fixed');
  for (const [i, id] of fixed.entries()) {
    if (!ID.test(id)) problems.push(`fixed: "${id}" is no finding ID`);
    else if (fixed.indexOf(id) < i) problems.push(`fixed: ${id} is given twice`);
  }

  const entries: Entry<LeadKind>[] = [];
  for (const { field, at, text, refused } of values) {
    const { kind, form, expected } = ENTRIES[field] ?? {};
    if (kind === undefined || refused) continue;
    const found = form?.exec(text);
    if (found === null) {
      problems.push(`${at}: is not ${expected}`);
      continue;
    }
    const [, name, rest = ''] = found ?? [];
    if (name === undefined) {
      entries.push({ kind, text });
      continue;
    }
    if (kind === 'not run') problems.push(...longName(at, name));
    entries.push({ kind, name: kind === 'skipped lens' ? lensSet(at, unwrap(name)) : name, text: rest });
  }

  const result = fixedOf((name) => of(name).map(({ text }) => text).join(' '), (name) => name, problems)('result', RESULTS);
  const points = of('to ask').length;
  if (result === 'complete' && points > 0) problems.push(`result: "complete" beside ${points} point${points === 1 ? '' : 's'} to ask`);
  if (result === 'stopped' && points === 0) problems.push('result: "stopped" with no point to ask');

  return done(problems, () => ({ result: result!, lenses, fixed, entries, texts, rotate }));
}
