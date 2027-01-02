import { METHODS } from '../baseline/record.ts';
import { SEVERITIES, type Severity } from '../baseline/state.ts';

// The reader of the three result forms of `specstral result add`: plugin/agents/reviewer.md ## Return
// and plugin/agents/verifier.md ## Return, with the variations and the problem lines of
// .specstral/architecture/review-results.md ## Verb, ## Output of add, and the groups of
// .specstral/architecture/finding-groups.md ## Verb, ## Refusals. Each text that has no place in the form
// is a problem, so that no part of a finding is lost without a notice. The texts and the problem lines are
// as the agent wrote them: the caller redacts them, then escapes control characters.

// The lens names of plugin/agents/reviewer.md ## Lenses.
export const LENSES = ['spec/intent', 'correctness', 'security', 'simplicity', 'test quality', 'performance', 'UI/a11y', 'data/API contract', 'agent instructions', 'documentation quality'] as const;
// The lens sets of plugin/agents/reviewer.md ## Invariants.
export const LENS_SETS: readonly string[] = ['combined', 'guard', 'design', 'docs', ...LENSES];
export const CONFIDENCES = ['high', 'medium', 'low'] as const;
const YES_NO = ['yes', 'no'] as const;
export const VERDICTS = ['confirmed', 'plausible', 'refuted'] as const;
const MAX_DESCRIPTION = 250;
// A finding number, as a part of a pattern: more than 6 digits are none, here, in the record, and on the
// command line.
export const FINDING_ID = 'F-\\d{2,6}';

export interface Block {
  lens: (typeof LENSES)[number];
  location: string;
  // As given, also in backticks: only the caller knows whether the code line holds them (unwrap).
  quote: string;
  bugClass: string;
  severity: Severity;
  confidence: (typeof CONFIDENCES)[number];
  preExisting: boolean;
  description: string;
  threatModel?: string;
  rationale: string;
}

export interface Review {
  blocks: Block[];
  // The answers of a re-review, the text after the finding or the issue: `closed: npm test passed after
  // the fix`.
  answers: { id: string; text: string }[];
  // Each entry as given: `src/big.ts`, or `.env (secret file)`.
  notRead: string[];
  // Each `<credential name> (seen in <file:line or command>)`.
  rotate: string[];
}

export type Method = 'any' | keyof typeof METHODS;
// The methods of the command line.
export const METHOD_NAMES = ['any', ...Object.keys(METHODS)] as readonly Method[];

export interface Vote {
  verdict: (typeof VERDICTS)[number];
  // The method line of the form: `1 reproduce`, `2 trace`, or `3 spec`.
  method: string;
  severity: Severity;
  evidence: string;
  trigger?: string;
  test?: { path: string; result: string; text: string };
  // `<severity> <file:line> "<quote>": <one line>`, after `F-11: ` when it names a finding of the group;
  // left out for `none`.
  otherDefect?: string;
  rotate: string[];
}

export interface Groups {
  // The findings of each group, in the order of the input.
  groups: string[][];
  rotate: string[];
}

export type Read<T> = { result: T } | { problems: string[] };

interface Line {
  n: number;
  text: string;
}

// A U+2028 or U+2029 is a character of a line, which `.` matches only with the flag `s`: each pattern of a
// line in this file has it.
export const ROTATE = /^\s*(?:-\s+)?rotate:(.*)$/s;
const ROTATE_VALUE = /^(.+?) \(seen in (.+)\)$/s;

// The lines of stdin with their numbers, without the one code fence around the whole result; the
// rotate: lines can stand after the fence.
export function linesOf(input: string): Line[] {
  const lines = input.split('\n').map((l, i) => ({ n: i + 1, text: l.replace(/\r$/, '') }));
  const open = lines.findIndex((l) => l.text.trim() !== '');
  const close = lines.findLastIndex((l) => l.text.trim() !== '' && !ROTATE.test(l.text));
  const fence = /^\s*(`{3,}|~{3,})[^`]*$/.exec(lines[open]?.text ?? '')?.[1];
  const end = lines[close]?.text.trim() ?? '';
  if (fence === undefined || close <= open || !/^(?:`+|~+)$/.test(end) || !end.startsWith(fence)) return lines;
  return lines.filter((_, i) => i !== open && i !== close);
}

// A value without the backticks around it as a whole; `a` and `b` is no such value.
export function unwrap(value: string): string {
  const ticks = /^`*/.exec(value)![0].length;
  const inner = value.slice(ticks, -ticks);
  if (ticks === 0 || inner === '' || /`*$/.exec(value)![0].length !== ticks) return value;
  return (inner.match(/`+/g) ?? []).some((run) => run.length === ticks) ? value : inner.trim();
}

const joined = (parts: string[] | undefined) => (parts ?? []).map((p) => p.trim()).filter((p) => p !== '').join(' ');
export const valueOf = (parts: string[] | undefined) => unwrap(joined(parts));
export const isNone = (value: string) => /^none\.?$/i.test(value);

export const choice = <T extends string>(values: readonly T[], text: string) => values.find((v) => v.toLowerCase() === text.toLowerCase());
const listOf = (values: readonly string[]) => (values.length === 2 ? values.join(' or ') : `${values.slice(0, -1).join(', ')}, or ${values.at(-1)}`);
const invalid = (at: string, value: string, expected: string) => `${at}: "${value}" is not ${expected}`;

export function rotateOf(rows: string[][], problems: string[]): string[] {
  return rows.map((parts) => {
    const text = valueOf(parts);
    const m = ROTATE_VALUE.exec(text);
    if (!m) problems.push(invalid('rotate', text, '<credential name> (seen in <file:line or command>)'));
    return m ? `${unwrap(m[1]!)} (seen in ${unwrap(m[2]!)})` : text;
  });
}

type Fields = Map<string, string[]>;

// Opens a field with its first text, and returns its parts, which take the lines that go on with it. The
// parts of a field that is given twice go nowhere.
function open(fields: Fields, name: string, at: string, first: string, problems: string[]): string[] {
  const parts = [first];
  if (fields.has(name)) problems.push(`${at}: given twice`);
  else fields.set(name, parts);
  return parts;
}

// The reader of a field with fixed values; another value is a problem, and none is undefined.
export function fixedOf(get: (name: string) => string, at: (name: string) => string, problems: string[]) {
  return <T extends string>(name: string, values: readonly T[]) => {
    const value = get(name);
    const found = choice(values, value);
    if (value !== '' && found === undefined) problems.push(invalid(at(name), value, listOf(values)));
    return found;
  };
}

export const done = <T>(problems: string[], result: () => T): Read<T> => (problems.length > 0 ? { problems: [...new Set(problems)] } : { result: result() });

const FIELDS = ['lens', 'location', 'quote', 'bug class', 'severity', 'confidence', 'pre-existing', 'description', 'threat model', 'rationale'];
const FIELD = /^(\s*)(-\s+)?([a-z][a-z -]*?):(.*)$/s;
// The end of the problem line of an answer that --checks does not name.
export const NOT_ASKED = 'not in --checks';
const ANSWER = /^(?:closed|closed in text, not proven|open):\s*\S/i;

// The result of a reviewer; checks: the findings and issues of --checks, none for a first review.
export function readReview(input: string, checks: readonly string[] = []): Read<Review> {
  const problems: string[] = [];
  const blocks: Fields[] = [];
  const answers: Fields = new Map();
  const last: Fields = new Map();
  const rotate: string[][] = [];
  let none = false;
  // The block that is open, and the parts of the text that an indented line goes on with. The parts
  // of a line that is already a problem go nowhere.
  let block: Fields | undefined;
  let parts: string[] | undefined;

  for (const { n, text } of linesOf(input)) {
    if (text.trim() === '') continue;
    const indented = /^\s/.test(text);
    const m = FIELD.exec(text);
    const name = m && FIELDS.includes(m[3]!) ? m[3]! : undefined;
    const turn = ROTATE.exec(text);
    const end = /^(Checked|Files not read):(.*)$/s.exec(text);
    const answer = /^(F-\d{2,}|issue-\d+):(.*)$/s.exec(text);
    if (name !== undefined && m![2] !== undefined && (!indented || name === 'lens')) {
      block = new Map();
      blocks.push(block);
      parts = open(block, name, '', m![4]!, problems);
    } else if (name !== undefined && m![2] === undefined && indented && block) {
      parts = open(block, name, `block ${blocks.length}, ${name}`, m![4]!, problems);
    } else if (turn) {
      block = undefined;
      parts = [turn[1]!];
      rotate.push(parts);
    } else if (end) {
      block = undefined;
      parts = open(last, end[1]!, end[1]!, end[2]!, problems);
    } else if (answer) {
      block = undefined;
      const id = answer[1]!;
      if (checks.includes(id)) parts = open(answers, id, `answer ${id}`, answer[2]!, problems);
      else {
        problems.push(`answer ${id}: ${NOT_ASKED}`);
        parts = [];
      }
    } else if (text.trimEnd() === 'No findings.') {
      if (none) problems.push('No findings.: given twice');
      none = true;
      block = undefined;
      parts = undefined;
    } else if (indented && parts && (block || name === undefined || m![2] !== undefined)) {
      parts.push(text);
    } else {
      problems.push(block ? `block ${blocks.length}, line ${n}: belongs to no field` : `line ${n}: belongs to no block`);
      parts = [];
    }
  }

  const read = blocks.map((fields, i) => {
    const at = (name: string) => `block ${i + 1}, ${name}`;
    const get = (name: string) => valueOf(fields.get(name));
    const fixed = fixedOf(get, at, problems);
    const threatModel = get('threat model');
    for (const name of FIELDS) {
      if (get(name) === '' && (name !== 'threat model' || get('lens').toLowerCase() === 'security')) problems.push(`${at(name)}: missing`);
    }
    const description = get('description');
    const length = [...description].length;
    if (length > MAX_DESCRIPTION) problems.push(`${at('description')}: ${length} characters, at most ${MAX_DESCRIPTION}`);
    return {
      lens: fixed('lens', LENSES)!,
      location: get('location'),
      quote: joined(fields.get('quote')),
      bugClass: get('bug class'),
      severity: fixed('severity', SEVERITIES)!,
      confidence: fixed('confidence', CONFIDENCES)!,
      preExisting: fixed('pre-existing', YES_NO) === 'yes',
      description,
      ...(threatModel === '' ? {} : { threatModel }),
      rationale: get('rationale'),
    };
  });

  for (const id of new Set(checks)) {
    const text = valueOf(answers.get(id));
    if (text === '') problems.push(`answer ${id}: missing`);
    else if (!ANSWER.test(text)) problems.push(invalid(`answer ${id}`, text, 'closed: <check>, closed in text, not proven: <check>, or open: <evidence>'));
  }
  if (none && blocks.length > 0) problems.push(`No findings.: given with ${blocks.length} block${blocks.length === 1 ? '' : 's'}`);
  // A re-review says what it found in its answers, and a missing one is named above.
  if (!none && blocks.length === 0 && checks.length === 0) problems.push('No findings.: missing');
  if (valueOf(last.get('Checked')) === '') problems.push('Checked: missing');
  // An empty list is no `none`: the agent can have left out a file.
  const notRead = valueOf(last.get('Files not read'));
  if (notRead === '') problems.push('Files not read: missing');
  const seen = rotateOf(rotate, problems);

  return done(problems, () => ({
    blocks: read,
    answers: [...answers].map(([id, text]) => ({ id, text: valueOf(text) })),
    // A comma in the parentheses of a reason ends no path.
    notRead: isNone(notRead) ? [] : notRead.split(/,\s*(?![^()]*\))/).map((p) => unwrap(p.trim())).filter((p) => p !== ''),
    rotate: seen,
  }));
}

const VOTE_FIELDS = ['verdict', 'method', 'severity', 'evidence', 'trigger', 'test path', 'test result', 'test text', 'other defect'];
const TEST_FIELDS = ['test path', 'test result', 'test text'];
const OTHER = /^(?:Critical|High|Medium|Low) \S.*?(?::\d+(?:-\d+)? ".+"| "secret file"| \(secret file\)):\s*\S/is;
const OTHER_ID = new RegExp(`^(${FINDING_ID}): `);

// An `other defect:` as the number at its start, which names a finding of the group, and the text after it.
export function splitOther(other: string): { id?: string; text: string } {
  const m = OTHER_ID.exec(other);
  return m ? { id: m[1]!, text: other.slice(m[0].length) } : { text: other };
}

// The test file of a vote: the text beside the field name, then the lines below it less their common
// indent, with their blank lines.
function testText(parts: string[] | undefined): string {
  const [first = '', ...rest] = parts ?? [];
  const indents = rest.filter((l) => l.trim() !== '').map((l) => /^\s*/.exec(l)![0]);
  let common = indents[0] ?? '';
  for (const indent of indents) while (!indent.startsWith(common)) common = common.slice(0, -1);
  const lines = rest.map((l) => (l.startsWith(common) ? l.slice(common.length) : ''));
  if (first.trim() !== '') lines.unshift(first.trim());
  while (lines[0]?.trim() === '') lines.shift();
  while (lines.at(-1)?.trim() === '') lines.pop();
  return lines.join('\n');
}

// Takes the rotate: lines at the end of a test text out of it, in their full form: indented under the
// test, they are still no part of it. One in the middle of the test is a line of the test.
function rotatesAfter(test: string[]): string[][] {
  const found: string[][] = [];
  for (let line = test.at(-1)!; test.length > 1; line = test.at(-1)!) {
    const value = ROTATE.exec(line)?.[1]!.trim();
    if (line.trim() !== '' && (value === undefined || !ROTATE_VALUE.test(value))) break;
    if (value !== undefined) found.unshift([value]);
    test.pop();
  }
  return found;
}

// The vote of a verifier; method: the one of the command line.
export function readVote(input: string, method: Method): Read<Vote> {
  const problems: string[] = [];
  const fields: Fields = new Map();
  const rotate: string[][] = [];
  let parts: string[] | undefined;
  // In the test text, each indented or blank line is a part of the test, whatever it names.
  let inTest = false;

  for (const { n, text } of linesOf(input)) {
    const indented = /^\s/.test(text);
    if (inTest && (indented || text === '')) {
      parts!.push(text);
      continue;
    }
    if (text.trim() === '') continue;
    const m = /^\s*([a-z][a-z ]*?):(.*)$/s.exec(text);
    const turn = ROTATE.exec(text);
    if (m && VOTE_FIELDS.includes(m[1]!)) {
      const name = m[1]!;
      parts = open(fields, name, `vote, ${name}`, m[2]!, problems);
      inTest = name === 'test text';
    } else if (turn) {
      parts = [turn[1]!];
      rotate.push(parts);
      inTest = false;
    } else if (indented && parts) {
      parts.push(text);
    } else {
      problems.push(fields.size > 0 ? `vote, line ${n}: belongs to no field` : `line ${n}: belongs to no block`);
      parts = [];
      inTest = false;
    }
  }

  rotate.push(...rotatesAfter(fields.get('test text') ?? []));

  const get = (name: string) => (name === 'test text' ? testText(fields.get(name)) : valueOf(fields.get(name)));
  const fixed = fixedOf(get, (name) => `vote, ${name}`, problems);
  const verdict = fixed('verdict', VERDICTS);
  const used = fixed('method', Object.values(METHODS));
  const severity = fixed('severity', SEVERITIES);
  if (used !== undefined && method !== 'any' && used !== METHODS[method]) problems.push(invalid('vote, method', used, `the method ${method} of the command line`));
  const tested = TEST_FIELDS.some((name) => get(name) !== '');
  const required = ['verdict', 'method', 'severity', 'evidence', 'other defect', ...(verdict === 'plausible' ? ['trigger'] : []), ...(tested ? TEST_FIELDS : [])];
  for (const name of required) if (get(name) === '') problems.push(`vote, ${name}: missing`);
  const result = get('test result');
  if (result !== '' && !/^(?:red|green):\s*\S/i.test(result)) problems.push(invalid('vote, test result', result, 'red: <output> or green: <output>'));
  const other = get('other defect');
  const noOther = isNone(other);
  if (other !== '' && !noOther && !OTHER.test(splitOther(other).text)) problems.push(invalid('vote, other defect', other, 'none or [F-##: ]<severity> <file:line> "<quote>": <one line>'));
  const seen = rotateOf(rotate, problems);

  return done(problems, () => ({
    verdict: verdict!,
    method: used!,
    severity: severity!,
    evidence: get('evidence'),
    ...(get('trigger') === '' ? {} : { trigger: get('trigger') }),
    ...(tested ? { test: { path: get('test path'), result, text: get('test text') } } : {}),
    ...(noOther ? {} : { otherDefect: other }),
    rotate: seen,
  }));
}

const GROUP_IDS = new RegExp(`^${FINDING_ID}(?:\\s*,\\s*${FINDING_ID})*$`);

// The groups of a merger; problemOf: why a finding can be in no group of the step, undefined when it can.
export function readGroups(input: string, problemOf: (id: string) => string | undefined): Read<Groups> {
  const problems: string[] = [];
  const groups: string[][] = [];
  const rotate: string[][] = [];
  let none = false;
  // The parts of the rotate: line that an indented line goes on with.
  let parts: string[] | undefined;

  for (const { n, text } of linesOf(input)) {
    if (text.trim() === '') continue;
    const turn = ROTATE.exec(text);
    if (turn) {
      parts = [turn[1]!];
      rotate.push(parts);
      continue;
    }
    if (parts && /^\s/.test(text)) {
      parts.push(text);
      continue;
    }
    parts = undefined;
    if (text.trimEnd() === 'No groups.') {
      if (none) problems.push('No groups.: given twice');
      none = true;
      continue;
    }
    const value = /^group:(.*)$/s.exec(text)?.[1];
    const given = value === undefined ? '' : valueOf([value]);
    const ids = GROUP_IDS.test(given) ? given.split(/\s*,\s*/) : [];
    if (ids.length === 0) problems.push(`line ${n}: is no "group: F-##, F-##" line`);
    // A group with another form keeps its place in the count.
    if (value !== undefined) groups.push(ids);
    const at = `group ${groups.length}`;
    for (const [i, id] of ids.entries()) {
      if (ids.indexOf(id) < i) {
        problems.push(`${at}, ${id}: given twice`);
        continue;
      }
      const problem = problemOf(id);
      if (problem !== undefined) problems.push(`${at}, ${id}: ${problem}`);
      const other = groups.findIndex((g) => g.includes(id)) + 1;
      if (other < groups.length) problems.push(`${at}, ${id}: is in group ${other} too`);
    }
    if (new Set(ids).size === 1) problems.push(`${at}: names 1 finding, at least 2`);
  }

  if (none && groups.length > 0) problems.push(`No groups.: given with ${groups.length} group${groups.length === 1 ? '' : 's'}`);
  if (!none && groups.length === 0) problems.push('No groups.: missing');
  const seen = rotateOf(rotate, problems);

  return done(problems, () => ({ groups, rotate: seen }));
}
