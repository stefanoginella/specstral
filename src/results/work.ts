import { FULL_AC_ID } from '../ac-tests.ts';
import { ROTATE, done, fixedOf, isNone, linesOf, rotateOf, valueOf, type Read } from './form.ts';

// The reader of the result forms of the agents that do the work: ## Return of plugin/agents/test-writer.md,
// implementer.md, and checker.md, with the rules and the problem lines of
// .specstral/architecture/worker-results.md ## Forms, ## Refusals. As in form.ts, a text that has no place in
// the form is a problem, and the caller redacts the texts and the problem lines. lead.ts and code-map.ts read
// their forms with readFields too.

export const WORK_AGENTS = ['test-writer', 'implementer', 'checker'] as const;
export type WorkAgent = (typeof WORK_AGENTS)[number];

// The kinds of an entry: the names of the lines of `result list`, in the order of that list.
export const KINDS = ['result', 'commit', 'harness commit', 'fail', 'not run', 'skipped', 'open', 'wrong AC test', 'major HOW choice', 'live write', 'later', 'red run', 'not reproduced', 'suggestion', 'pass', 'tests', 'map'] as const;
export type Kind = (typeof KINDS)[number];

export interface Entry<K extends string = Kind> {
  kind: K;
  // What stands before the text in a line of two parts: the name of a check, the AC ID of a `later`, and the
  // command of the red run of a test writer.
  name?: string;
  text: string;
}

export interface Work {
  // In the order of the input, then the red run of a test writer or the result of a checker. A `later` has
  // one entry per AC.
  entries: Entry[];
  // Each hash as given, with the name of its field.
  commits: { field: string; hash: string }[];
  // The full text as given, without the code fence around it.
  texts: Given[];
  rotate: string[];
}

// The lines of one entry or field, with the name of its field; none for a line that is no part of one.
export interface Given {
  field?: string;
  lines: string[];
}

const CHECKS = { pass: 'pass', fail: 'fail', 'not run': 'not run' } as const;
// The fields of each form, with the kind of their entries; none for a field that readWork reads as a whole.
const FORMS: Record<WorkAgent, Record<string, Kind | undefined>> = {
  'test-writer': { commit: 'commit', 'harness commit': 'harness commit', 'red-run command': undefined, 'failure summary': undefined, tests: 'tests', map: 'map', suggested: 'suggestion', open: 'open' },
  implementer: {
    commits: 'commit',
    ...CHECKS,
    later: 'later',
    'wrong AC tests': 'wrong AC test',
    'major HOW choices': 'major HOW choice',
    'live writes': 'live write',
    'red runs': 'red run',
    'not reproduced': 'not reproduced',
    open: 'open',
    extras: 'suggestion',
  },
  checker: { ...CHECKS, skipped: 'skipped', result: undefined },
};
const ONCE = ['commit', 'harness commit', 'red-run command', 'failure summary', 'commits', 'later', 'result'];
const SINGLE = ['commit', 'harness commit'];
export const CHECK_KINDS: readonly (string | undefined)[] = ['pass', 'fail', 'not run', 'skipped'];
// The kinds whose entries always have a name.
export const NAMED_KINDS: readonly (string | undefined)[] = [...CHECK_KINDS, 'later'];
const NO_CHECK: Partial<Record<WorkAgent, string>> = { implementer: 'pass, fail, or not run: missing', checker: 'pass, fail, not run, or skipped: missing' };
const isOptional = (agent: WorkAgent, field: string) => CHECK_KINDS.includes(FORMS[agent][field]) || (agent === 'test-writer' && field === 'open');

// What a form says about its fields.
export interface Form {
  fields: readonly string[];
  // At most once there.
  once: readonly string[];
  // With one value, so that a problem line names no entry.
  single: readonly string[];
  // Read as a whole, so that its text can start with "none".
  whole: readonly string[];
  // Can be left out.
  optional: readonly string[];
  // The form had a `checks:` line before.
  oldChecks?: boolean;
}

const formOf = (agent: WorkAgent): Form => {
  const fields = Object.keys(FORMS[agent]);
  return { fields, once: ONCE, single: SINGLE, whole: fields.filter((f) => FORMS[agent][f] === undefined), optional: fields.filter((f) => isOptional(agent, f)), oldChecks: agent === 'implementer' };
};

// A value that is not `none`, with the start of its problem lines.
export interface Value {
  field: string;
  // Its number among the values of its field, from 1.
  n: number;
  at: string;
  text: string;
  // Its lines after the first one.
  more: string[];
  // True when it is a problem already.
  refused: boolean;
}

// The longest text in a line of `result list`, and so the longest name of a check: the session copies the name from
// that line, and the rule failed-check compares it as a whole.
const MAX_TEXT = 250;
export const isLong = (text: string) => [...text].length > MAX_TEXT;
export const longName = (at: string, name: string) => (isLong(name) ? [`${at}: the name of the check has ${[...name].length} characters, at most ${MAX_TEXT}`] : []);
export const cut = (text: string) => (isLong(text) ? `${[...text].slice(0, MAX_TEXT - 1).join('')}…` : text);

// The parts of a location cell or of the name of a check, which can hold commas itself, each between commas. Two
// names with the same parts are one check for the rule failed-check.
export const checkParts = (text: string) => `,${text.replaceAll('`', '').split(/[,;]/).map((part) => part.trim()).join(',')},`;

const DASH = /^(\s*)-(?:\s(.*))?$/s;
const OLD_CHECKS = /^\s*(?:-\s+)?checks:/;
export const CHECK = /^(.+?):\s+(.+)$/s;
const LATER = new RegExp(`^(${FULL_AC_ID.source}(?:\\s*,\\s*${FULL_AC_ID.source})*):\\s+(.+)$`, 's');
// At least 7 digits, as git shortens a hash: `added` is a word.
const HASH = /^[0-9a-f]{7,64}(?!\w)/i;
// A second commit: the end of a range, or a hash after a comma or a semicolon. A hash at another place is one that
// the subject names, as a revert does.
const SECOND = /^[0-9a-f]+[\^~\d]*\.{2,3}(?:[0-9a-f]{7,64}|HEAD)(?!\w)|[,;]\s*`?[0-9a-f]{7,64}(?!\w)/i;
const HASH_LINE = /^\s*(?:-\s+)?`?[0-9a-f]{7,64}(?!\w)/i;
const NONE_WITH_TEXT = /^none(?![\w-])/i;

// The texts of the fields in the order of the input, each with the lines that belong to it.
function fieldsOf(lines: ReturnType<typeof linesOf>, { fields, once, oldChecks }: Form, problems: string[]) {
  const field = new RegExp(`^\\s*(?:-\\s+)?(${fields.join('|')}):(.*)$`, 's');
  const given: { field: string; parts: string[] }[] = [];
  const rotate: string[][] = [];
  const whole: Given[] = [];
  // The parts of the text that is open; those of a line that is already a problem go nowhere.
  let parts: string[] | undefined;
  // The field whose `- ` lines are entries, and their indent: a deeper one is a part of its entry.
  let list: { field: string; indent: number } | undefined;

  for (const { n, text } of lines) {
    if (text.trim() === '') {
      whole.at(-1)?.lines.push(text);
      continue;
    }
    const before = parts;
    let own: string | undefined;
    const m = field.exec(text);
    const turn = ROTATE.exec(text);
    const dash = DASH.exec(text);
    if (m) {
      const [, name = '', first = ''] = m;
      own = name;
      parts = [first];
      // Below a text beside the field name, `- ` lines are parts of it, but below `none` they are entries.
      list = first.trim() === '' || isNone(valueOf(parts)) ? { field: name, indent: Infinity } : undefined;
      if (!once.includes(name) || !given.some((g) => g.field === name)) given.push({ field: name, parts });
      else {
        problems.push(`${name}: given twice`);
        list = undefined;
      }
    } else if (oldChecks && OLD_CHECKS.test(text)) {
      problems.push(`line ${n}: "checks:" is no field: write one "pass: <check>: <result>" or "fail: <check>: <result>" line per check`);
      parts = [];
      list = undefined;
    } else if (turn) {
      parts = [turn[1]!];
      rotate.push(parts);
      list = undefined;
    } else if (list && dash && dash[1]!.length <= list.indent) {
      own = list.field;
      list.indent = dash[1]!.length;
      parts = [dash[2] ?? ''];
      given.push({ field: list.field, parts });
    } else if (parts && (dash || /^\s/.test(text))) {
      parts.push(text);
    } else {
      problems.push(`line ${n}: belongs to no field`);
      parts = [];
      list = undefined;
    }
    if (parts === before) whole.at(-1)!.lines.push(text);
    else whole.push({ field: own, lines: [text] });
  }
  return { given, rotate, whole };
}

// Reads the fields of a form, and names each problem that needs no more than the form. The values are in the order
// of the input.
export function readFields(input: string, form: Form, problems: string[]): { values: Value[]; texts: Given[]; rotate: string[] } {
  const { given, rotate, whole } = fieldsOf(linesOf(input), form, problems);
  const texts = given.map(({ field, parts }) => ({ field, text: valueOf(parts), more: parts.filter((part) => part.trim() !== '').slice(1) }));
  const filled = texts.filter(({ text }) => text !== '');
  const counts = new Map<string, number>();
  const count = (list: { field: string }[], field: string) => list.filter((t) => t.field === field).length;
  // `none` is no value of `result`, so it stays there as a wrong one.
  const values = filled.filter(({ field, text }) => field === 'result' || !isNone(text)).map(({ field, text, more }): Value => {
    const n = (counts.get(field) ?? 0) + 1;
    counts.set(field, n);
    const at = form.single.includes(field) ? field : `${field}, entry ${n}`;
    const refused = !form.whole.includes(field) && NONE_WITH_TEXT.test(text);
    if (refused) problems.push(`${at}: starts with "none": write only none, or the item`);
    return { field, n, at, text, more, refused };
  });
  for (const field of form.fields) {
    const [all, some] = [count(filled, field), count(values, field)];
    // An optional field that stands there with no value can be one that the agent forgot to fill in.
    if (all === 0 && (!form.optional.includes(field) || count(texts, field) > 0)) problems.push(`${field}: missing`);
    if (some > 0 && some < all) problems.push(`${field}: none beside ${some} ${some === 1 ? 'entry' : 'entries'}`);
  }
  return { values, texts: whole, rotate: rotateOf(rotate, problems) };
}

// The result of a test writer, an implementer, or a checker.
export function readWork(input: string, agent: WorkAgent): Read<Work> {
  const problems: string[] = [];
  const { values, texts, rotate } = readFields(input, formOf(agent), problems);
  const of = (field: string) => values.filter((v) => v.field === field).map(({ text }) => text).join(' ');

  const entries: Entry[] = [];
  const commits: Work['commits'] = [];
  // Each failed check, with the number of its first entry.
  const failures = new Map<string, number>();
  for (const { field, n, at, text, more, refused } of values) {
    const kind = FORMS[agent][field];
    if (kind === undefined || refused) continue;
    if (CHECK_KINDS.includes(kind)) {
      const [, name = '', result = ''] = CHECK.exec(text) ?? [];
      if (name === '') problems.push(`${at}: is not "<check>: <result>"`);
      problems.push(...longName(at, name));
      if (kind === 'fail' && name !== '') {
        const first = failures.get(checkParts(name));
        if (first === undefined) failures.set(checkParts(name), n);
        else problems.push(`${at}: has the same name of the check as entry ${first}`);
      }
      entries.push({ kind, name, text: result });
    } else if (kind === 'later') {
      const [, ids = '', task = ''] = LATER.exec(text) ?? [];
      if (ids === '') problems.push(`${at}: is not "<full AC ID>, <full AC ID>: <the task>"`);
      entries.push(...ids.split(/\s*,\s*/).map((name) => ({ kind, name, text: task })));
    } else {
      if (kind === 'commit' || kind === 'harness commit') {
        const hash = HASH.exec(text)?.[0];
        if (hash === undefined) problems.push(`${at}: does not start with a commit hash`);
        else if (SECOND.test(text) || more.some((l) => HASH_LINE.test(l))) problems.push(`${at}: names more than one commit`);
        else commits.push({ field, hash });
      }
      entries.push({ kind, text });
    }
  }

  const command = of('red-run command');
  const summary = of('failure summary');
  if (command !== '' && summary !== '') entries.push({ kind: 'red run', name: command, text: summary });
  else if (command !== '' || summary !== '') entries.push({ kind: 'red run', text: command || summary });

  const count = (kind: Kind) => entries.filter((e) => e.kind === kind).length;
  const result = fixedOf(of, (name) => name, problems)('result', ['pass', 'fail']);
  if (result !== undefined) entries.push({ kind: 'result', text: result });
  const failed = count('fail');
  if (result === 'pass' && failed > 0) problems.push(`result: "pass" beside ${failed} fail line${failed === 1 ? '' : 's'}`);
  if (result === 'fail' && failed + count('not run') === 0) problems.push('result: "fail" with no fail and no not run line');

  const noCheck = NO_CHECK[agent];
  if (noCheck !== undefined && !values.some(({ field }) => CHECK_KINDS.includes(FORMS[agent][field]))) problems.push(noCheck);

  return done(problems, () => ({ entries, commits, texts, rotate }));
}
