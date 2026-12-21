import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { ROOT } from './helpers.ts';

// M-039: the audit of each skill body and reference file by its reader. test/golden/m039-base/ holds byte copies of
// the 11 skill bodies and the 37 reference files at 2185ecd (`git show 2185ecd:plugin/skills/<name>/SKILL.md` as
// `skills/<name>.md`, `git show 2185ecd:plugin/references/<file>` as `references/<file>`), so the tests need no
// history (CI checks out one commit). test/golden/m039-head/ holds the same 48 files, under the same names, at the
// M-039 close 63a1dc4 (M-041 D-15): the plugin-wide AC-02 and AC-04 checks compare the base with it, not with the
// working tree, because later units change rules that M-039 did not cut.

const PLUGIN = join(ROOT, 'plugin');
const BASE = join(ROOT, 'test/golden/m039-base');
const CLOSE = join(ROOT, 'test/golden/m039-head');
const RECORD = join(ROOT, '.specstral/initiatives/I-008-lean-prompts/milestones/M-039-audit-sessions');
const SKILLS = ['build', 'define', 'handoff', 'plan', 'quick', 'release', 'review', 'setup', 'status', 'triage', 'uat'];
const skillPath = (name: string): string => `skills/${name}/SKILL.md`;
const roundUp = (n: number): number => Math.ceil(n / 100) * 100;

// ---------------------------------------------------------------------------------------------------------------
// AC-01: the loads and caps of `node scripts/check-budget.ts`, through its exports: its always-on step runs `claude
// plugin details`, which the `static` CI job checks and the test shards cannot run (M-038 D-13).

// The load of each command row at 2185ecd (the numbers of AC-01).
const BASE_LOADS: Record<string, number> = {
  build: 17_320,
  define: 11_407,
  handoff: 3_379,
  plan: 15_329,
  quick: 23_283,
  release: 9_725,
  review: 12_800,
  setup: 13_201,
  status: 2_934,
  triage: 8_792,
  uat: 19_000,
};

// The size in tokens of each `REFERENCE_CAPS` file at 2185ecd (`node scripts/check-budget.ts` on that commit).
const BASE_REFERENCE_SIZES: Record<string, number> = {
  'references/ai-checklist.md': 1_455,
  'references/baseline-review.md': 6_016,
  'references/build-types.md': 995,
  'references/build-workspace.md': 1_923,
  'references/define-variants.md': 628,
  'references/design.md': 6_116,
  'references/explore.md': 1_632,
  'references/live-write.md': 806,
  'references/release-combined-workspace.md': 4_418,
  'references/release-combined.md': 4_059,
  'references/release-workspace.md': 4_000,
  'references/review-strict.md': 313,
  'references/setup-facts.md': 1_026,
  'references/setup-workspace.md': 4_105,
  'references/triage-ask.md': 1_034,
  'references/triage-commit.md': 1_128,
  'references/triage-input.md': 1_048,
  'references/visual-check.md': 1_681,
  'references/workspace.md': 941,
};

test('M-039.AC-01: each of the 11 command loads is below its 2185ecd load, and each command cap equals its new load rounded up to the next 100 tokens', () => {
  const rows = budget.budgetRows(PLUGIN).filter((r) => !r.name.includes('/'));
  assert.deepEqual(rows.map((r) => r.name).sort(), [...SKILLS].sort());
  const wrong = rows
    .filter((r) => !(r.load < BASE_LOADS[r.name]!) || r.cap !== roundUp(r.load))
    .map((r) => `${r.name}: load ${r.load} (2185ecd: ${BASE_LOADS[r.name]}), cap ${r.cap} (want ${roundUp(r.load)})`);
  assert.deepEqual(wrong, []);
});

test('M-039.AC-01: each REFERENCE_CAPS file that shrank below its 2185ecd size has its cap equal to its new size rounded up to the next 100 tokens', () => {
  const rows = budget.budgetRows(PLUGIN).filter((r) => r.name.startsWith('references/'));
  for (const file of Object.keys(BASE_REFERENCE_SIZES)) assert.ok(existsSync(join(BASE, file)), `${file} is no 2185ecd reference file`);
  const wrong = rows
    .filter((r) => r.name in BASE_REFERENCE_SIZES && r.load < BASE_REFERENCE_SIZES[r.name]! && r.cap !== roundUp(r.load))
    .map((r) => `${r.name}: size ${r.load} (2185ecd: ${BASE_REFERENCE_SIZES[r.name]}), cap ${r.cap} (want ${roundUp(r.load)})`);
  assert.deepEqual(wrong, []);
});

// ---------------------------------------------------------------------------------------------------------------
// The rule model of AC-02 to AC-05: the sentences of a file, with the pointer normalization of M-037 D-15 and M-038
// (test/reference-split.test.ts, test/skill-bodies.test.ts): only pointer forms go, each other word stays.

// A plugin state: each skill body and reference file by its plugin path (`skills/<name>/SKILL.md`,
// `references/<file>.md`).
type State = Map<string, string>;

const readDir = (dir: string): string[] => readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const goldenState = (dir: string): State => new Map([
  ...SKILLS.map((s) => [skillPath(s), readFileSync(join(dir, 'skills', `${s}.md`), 'utf8')] as [string, string]),
  ...readDir(join(dir, 'references')).map((f) => [`references/${f}`, readFileSync(join(dir, 'references', f), 'utf8')] as [string, string]),
]);
const baseState = (): State => goldenState(BASE);
// The plugin at the M-039 close 63a1dc4 (M-041 D-15), the head of the plugin-wide AC-02 and AC-04 checks.
const closeState = (): State => goldenState(CLOSE);
const headState = (): State => new Map([
  ...readdirSync(join(PLUGIN, 'skills')).filter((s) => existsSync(join(PLUGIN, skillPath(s)))).sort().map((s) => [skillPath(s), readFileSync(join(PLUGIN, skillPath(s)), 'utf8')] as [string, string]),
  ...readDir(join(PLUGIN, 'references')).map((f) => [`references/${f}`, readFileSync(join(PLUGIN, 'references', f), 'utf8')] as [string, string]),
]);

// The text after the frontmatter, CRLF as LF.
function body(text: string): string {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  if (lines[0] !== '---') return lines.join('\n');
  const end = lines.indexOf('---', 1);
  return end === -1 ? lines.join('\n') : lines.slice(end + 1).join('\n');
}

// The .md files of the plugin that a pointer can name: the reference files (at the base and now), the agent files,
// and SKILL.md. A data file (`config.yaml`, `roadmap.md`, `spec.md`, `report.md`) is no pointer.
const POINTER_NAMES = new Set([...readDir(join(BASE, 'references')), ...readDir(join(PLUGIN, 'references')), ...readDir(join(PLUGIN, 'agents')), 'SKILL.md']);

// A pointer code span: a `## Section`, a `<plugin root>/…` or `${CLAUDE_PLUGIN_ROOT}/…` path, or a plugin .md file
// by its name or its plugin path (`start.md`, `references/start.md`, `skills/triage/SKILL.md`).
function pointerSpan(inner: string): boolean {
  const span = inner.trim();
  if (span.startsWith('## ') || span.includes('<plugin root>') || span.includes('${CLAUDE_PLUGIN_ROOT}')) return true;
  const path = /^(?:(?:references|agents|skills\/[\w-]+)\/)?([\w.-]+\.md)$/.exec(span);
  return path !== null && POINTER_NAMES.has(path[1] ?? '');
}

// The normalization: a pointer code span and a bare `<plugin root>/…` path go; so do the word before a pointer span
// that ties it to the rule ("of", "in", "by", "from", "see", "at"), the pointer words "below" and "above", and the
// phrase "this file". Then case, punctuation, code-span backticks, link targets, and line breaks do not count.
const MARK = '\u0001';
function normalize(text: string): string {
  let plain = text.replace(/`([^`]*)`/g, (_m, inner: string) => (pointerSpan(inner) ? ` ${MARK} ` : ` ${inner} `));
  plain = plain.replace(/(?:<plugin root>|\$\{CLAUDE_PLUGIN_ROOT\})\/\S+/g, ` ${MARK} `).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  plain = plain.replace(new RegExp(`\\b(?:of|in|by|from|see|at)\\s+(?=[^\\p{L}\\p{N}_]*${MARK})`, 'giu'), ' ');
  plain = plain.replace(/\b(?:below|above)\b/gi, ' ').replace(/\bthis file\b/gi, ' ').replaceAll(MARK, ' ');
  return (plain.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? []).join(' ');
}

// The sentences of a line; a period inside a code span ends none.
function sentences(line: string): string[] {
  const spans: string[] = [];
  const masked = line.replace(/`[^`]*`/g, (m) => `\u0000${spans.push(m) - 1}\u0000`);
  return masked.split(/(?<=[.!?][)"*]?)\s+(?=[A-Z\u0000(\[<"*0-9])/).map((s) => s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => spans[Number(i)] ?? ''));
}

const isWhy = (sentence: string): boolean => /^Why\b/.test(sentence);
const FENCE = /^\s*(```|~~~)/;

// A rule of a file: a sentence of a list item or paragraph line, a table row (each row but the `|---|` line), or a
// fenced block (as a whole: its first line with words names it, and its bytes are its key).
interface Unit {
  file: string;
  kind: 'sentence' | 'row' | 'fence';
  section: string;
  // The text as written: the sentence, the row, or the fence's first line with words.
  sentence: string;
  // The normalized words of `sentence`.
  words: string;
  // What a copy of the rule must equal: the normalized words of a sentence or row, the bytes of a fenced block.
  key: string;
  why: boolean;
  // The label of a list (`Write \`spec.md\`:`): a sentence that ends with a colon right before the item's nested
  // items; it is no rule of its own.
  label: boolean;
  // The item that holds a sentence.
  holder?: Item;
}

// A list item (or a paragraph line), with its own sentences and its nested items in their order.
interface Item {
  indent: number;
  numbered: boolean;
  section: string;
  line: string;
  entries: Array<Unit | Item>;
}

const isItem = (e: Unit | Item): e is Item => 'entries' in e;
const all = (item: Item): Unit[] => item.entries.flatMap((e) => (isItem(e) ? all(e) : [e]));
const own = (item: Item): Unit[] => item.entries.filter((e): e is Unit => !isItem(e));

interface Parsed {
  roots: Item[];
  // Every rule of the file in its order: the sentences of the items, the table rows, and the fenced blocks.
  units: Unit[];
  // Each line outside fences with the item that holds it (none for a heading, a blank line, or a table row).
  lines: Array<{ line: string; item?: Item; parents: Item[]; section: string }>;
}

// The rules of a file, the frontmatter left out; every section counts, `## Read first` too. A line indented under an
// item (a `Why:` line after its sub-items) is a line of that item; a line at indent 0 that is no list item is an
// item of its own.
function parse(file: string, text: string): Parsed {
  const roots: Item[] = [];
  const units: Unit[] = [];
  const lines: Parsed['lines'] = [];
  let stack: Item[] = [];
  let section = '';
  let fence: string[] | undefined;
  for (const line of body(text).split('\n')) {
    if (FENCE.test(line)) {
      if (fence) {
        fence.push(line);
        const first = fence.slice(1, -1).find((l) => normalize(l) !== '') ?? fence[0]!;
        units.push({ file, kind: 'fence', section, sentence: first.trim(), words: normalize(first), key: `fence ${fence.join('\n')}`, why: false, label: false });
        fence = undefined;
      } else fence = [line];
      continue;
    }
    if (fence) {
      fence.push(line);
      continue;
    }
    const heading = /^(#{1,6}) (.*)$/.exec(line);
    if (heading) {
      section = heading[1] === '#' ? '' : (heading[2] ?? '').trim();
      stack = [];
      lines.push({ line, parents: [], section });
      continue;
    }
    const trimmed = line.trim();
    if (trimmed === '') continue;
    if (trimmed.startsWith('|')) {
      lines.push({ line, parents: [], section });
      if (/^\|[\s:|-]*$/.test(trimmed)) continue;
      const words = normalize(trimmed);
      if (words !== '') units.push({ file, kind: 'row', section, sentence: trimmed, words, key: `row ${words}`, why: false, label: false });
      continue;
    }
    const indent = line.length - line.trimStart().length;
    const listed = /^([-*]|\d+\.)\s+(.*)$/.exec(trimmed);
    while (stack.length > 0 && stack.at(-1)!.indent >= indent) stack.pop();
    let item = stack.at(-1);
    if (listed || item === undefined) {
      const fresh: Item = { indent, numbered: /^\d/.test(listed?.[1] ?? ''), section, line, entries: [] };
      if (item) item.entries.push(fresh);
      else roots.push(fresh);
      if (listed) stack.push(fresh);
      item = fresh;
    }
    lines.push({ line, item, parents: stack.filter((s) => s !== item), section });
    for (const sentence of sentences(listed ? (listed[2] ?? '') : trimmed)) {
      const words = normalize(sentence);
      if (words === '') continue;
      const unit: Unit = { file, kind: 'sentence', section, sentence, words, key: `s ${words}`, why: isWhy(sentence), label: false, holder: item };
      item.entries.push(unit);
      units.push(unit);
    }
  }
  const mark = (item: Item): void => item.entries.forEach((e, i) => {
    if (isItem(e)) mark(e);
    else e.label = e.sentence.trimEnd().endsWith(':') && isItem(item.entries[i + 1] ?? e);
  });
  roots.forEach(mark);
  return { roots, units, lines };
}

const list = (files: Iterable<string>): string => [...new Set(files)].sort().join(', ');
const NEVER = /\bnever\b/i;

// Whether the words of `inner` are an ordered subsequence of the words of `outer`.
function within(inner: string, outer: string): boolean {
  const words = outer.split(' ');
  let at = 0;
  for (const word of inner.split(' ')) {
    at = words.indexOf(word, at);
    if (at === -1) return false;
    at++;
  }
  return true;
}

// ---------------------------------------------------------------------------------------------------------------
// The cut list (D-08): the `- ` lines of the `## Cut list` section of the record `report.md` and of its sibling
// `report-cuts.md`, each `- <file>: <category>: "<opening words>": <reason>`. The opening words hold no `": `.

const CATEGORIES = ['thinking-verify', 'step-list', 'generic-quality', 'unprompted', 'stale-caution', 'enforced'];

interface CutLine {
  line: string;
  file: string;
  category: string;
  quote: string;
  reason: string;
}

function cutSection(text: string): string[] {
  const section = /^## Cut list\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1] ?? '';
  return section.split('\n').filter((l) => l.startsWith('- '));
}

const recordCutLines = (): string[] => ['report.md', 'report-cuts.md'].map((f) => join(RECORD, f)).filter((p) => existsSync(p)).flatMap((p) => cutSection(readFileSync(p, 'utf8')));

const parseCut = (line: string): CutLine | undefined => {
  const m = /^- (\S+): ([\w-]+): "(.+?)": (.*)$/.exec(line);
  return m ? { line, file: m[1]!, category: m[2]!, quote: m[3]!, reason: m[4]!.trim() } : undefined;
};

// Each cut-list line with the base rule that it names, and the issues of the lines: a line not in the form, an
// unknown file or category, no reason, and a quote that is shorter than the first 6 words (or the whole sentence),
// matches no rule of its file, or matches rules of 2 or more texts. The quote matches a rule when its normalized
// words start the rule's normalized words. Two rules of one file with the same text are one text: a line names one
// of them, and a second line the next one.
function readCuts(base: Map<string, Parsed>, lines: string[]): { named: Map<Unit, CutLine>; issues: string[] } {
  const named = new Map<Unit, CutLine>();
  const issues: string[] = [];
  for (const line of lines) {
    const cut = parseCut(line);
    if (!cut) {
      issues.push(`cut list: not in the form - <file>: <category>: "<opening words>": <reason>: ${line}`);
      continue;
    }
    const parsed = base.get(cut.file);
    if (!parsed) issues.push(`cut list: no 2185ecd skill body or reference file ${cut.file}: ${line}`);
    if (!CATEGORIES.includes(cut.category)) issues.push(`cut list: unknown category ${cut.category}: ${line}`);
    if (cut.reason === '') issues.push(`cut list: no reason: ${line}`);
    if (!parsed) continue;
    const quote = normalize(cut.quote);
    const found = parsed.units.filter((u) => !u.label && quote !== '' && `${u.words} `.startsWith(`${quote} `));
    const texts = new Set(found.map((u) => u.key));
    if (texts.size === 0) issues.push(`cut list: the quote matches no rule of ${cut.file}: ${line}`);
    else if (texts.size > 1) issues.push(`cut list: the quote matches ${texts.size} rules of ${cut.file}: ${line}`);
    else if (quote.split(' ').length < Math.min(6, found[0]!.words.split(' ').length)) issues.push(`cut list: the quote is shorter than the first 6 words: ${line}`);
    else {
      const unit = found.find((u) => !named.has(u));
      if (unit) named.set(unit, cut);
      else issues.push(`cut list: a second line for the same rule: ${line}`);
    }
  }
  return { named, issues };
}

// ---------------------------------------------------------------------------------------------------------------
// AC-02: each rule of a skill body or reference file at 2185ecd is in the plugin as many times as at the base (so a
// rule that had one home has exactly one, in any skill body or reference file), changed only in its pointers, or by
// the scope and reason of AC-05, or is named by a cut-list line. The issues:
// - `cut`: the plugin holds a rule fewer times than the base, less its cut-list lines;
// - `copied`: more times, and no cut-list line names it;
// - `cut-listed but kept`: a cut-list line names a rule that the plugin still holds as many times as the base;
// - the cut-list issues of readCuts.
// A rule's copy is a whole rule of equal key (M-038 D-12: a rule with words added around it is a changed rule). A
// base sentence that holds "never" also counts in a new sentence of the same file whose words hold its words in their
// order (AC-05: its words stay, and a scope or reason joins them). A `Why:` sentence counts as cut when its item holds
// other sentences and a cut-list line names each of them (D-08).
function misplaced(base: State, head: State, lines: string[]): string[] {
  const baseParsed = new Map([...base].map(([file, text]) => [file, parse(file, text)] as [string, Parsed]));
  const headParsed = new Map([...head].map(([file, text]) => [file, parse(file, text)] as [string, Parsed]));
  const { named, issues } = readCuts(baseParsed, lines);
  const covered = new Set<Unit>();
  const walk = (item: Item): void => {
    for (const e of item.entries) {
      if (isItem(e)) walk(e);
      else if (e.why) {
        const others = all(item).filter((u) => !u.why && !u.label);
        if (others.length > 0 && others.every((u) => named.has(u))) covered.add(e);
      }
    }
  };
  for (const parsed of baseParsed.values()) parsed.roots.forEach(walk);
  const baseKeys = new Set([...baseParsed.values()].flatMap((p) => p.units.map((u) => u.key)));
  const headCount = new Map<string, Map<string, number>>();
  const fresh = new Map<string, Unit[]>();
  for (const [file, parsed] of headParsed) {
    for (const u of parsed.units) {
      const counts = headCount.get(u.key) ?? new Map<string, number>();
      counts.set(file, (counts.get(file) ?? 0) + 1);
      headCount.set(u.key, counts);
      if (u.kind === 'sentence' && !baseKeys.has(u.key)) fresh.set(file, [...(fresh.get(file) ?? []), u]);
    }
  }
  const byKey = new Map<string, Unit[]>();
  for (const parsed of baseParsed.values()) for (const u of parsed.units) byKey.set(u.key, [...(byKey.get(u.key) ?? []), u]);
  for (const [key, occurrences] of byKey) {
    if (occurrences.every((u) => u.label)) continue;
    const gone = occurrences.filter((u) => named.has(u) || covered.has(u));
    const kept = occurrences.filter((u) => !gone.includes(u));
    const allowed = kept.length;
    const homes = headCount.get(key) ?? new Map<string, number>();
    const whole = [...homes.values()].reduce((a, b) => a + b, 0);
    const first = occurrences[0]!;
    const grown = first.kind === 'sentence' && NEVER.test(first.sentence)
      ? [...new Set(occurrences.map((u) => u.file))].reduce((n, file) => n + (fresh.get(file) ?? []).filter((h) => within(first.words, h.words)).length, 0)
      : 0;
    if (whole + grown < allowed) issues.push(`cut: ${list(kept.map((u) => u.file))}: ${first.sentence}`);
    else if (whole > allowed && gone.length > 0) issues.push(`cut-listed but kept in ${list(homes.keys())}: ${list(gone.map((u) => u.file))}: ${first.sentence}`);
    else if (whole > allowed) issues.push(`copied to ${list(homes.keys())}: ${list(occurrences.map((u) => u.file))}: ${first.sentence}`);
  }
  return issues;
}

// One edit of a state file, checked first so that a base change cannot hide a missed edit.
function edit(state: State, file: string, from: string, to: string): State {
  const text = state.get(file) ?? '';
  assert.ok(text.includes(from), `the base ${file} lacks: ${from}`);
  return new Map(state).set(file, text.replace(from, to));
}

const TRIAGE = skillPath('triage');
const PUSH_NOTHING = 'Push nothing, also with a protected default branch.';
const ORDER_RULE = 'The order of the proposed rows: dependencies first (a row that another row needs comes before it), then due rows, then size.';
const ORDER_WHY = 'Why: a row built before what it needs is built twice, and a due row waited for its point.';
const cutOf = (file: string, sentence: string, category = 'generic-quality', reason = 'the model follows it unprompted'): string => `- ${file}: ${category}: "${sentence.split(' ').slice(0, 8).join(' ')}": ${reason}`;

test('M-039.AC-02: the rule check passes the 2185ecd base against itself, and finds a rule cut with no cut-list line', () => {
  const base = baseState();
  assert.equal(base.size, 48, 'test/golden/m039-base/ lacks a base skill body or reference file');
  assert.deepEqual(misplaced(base, base, []), []);
  assert.deepEqual(misplaced(base, edit(base, TRIAGE, ` ${PUSH_NOTHING}`, ''), []), [`cut: ${TRIAGE}: ${PUSH_NOTHING}`]);
});

test('M-039.AC-02: the rule check passes a cut named by a valid cut-list line, and a Why whose other sentences of its item are all named (D-08)', () => {
  const base = baseState();
  assert.deepEqual(misplaced(base, edit(base, TRIAGE, ` ${PUSH_NOTHING}`, ''), [cutOf(TRIAGE, PUSH_NOTHING, 'unprompted', 'triage writes no push step, and the model pushes nothing unasked')]), []);
  const both = edit(base, TRIAGE, `- ${ORDER_RULE} ${ORDER_WHY}\n`, '');
  assert.deepEqual(misplaced(base, both, [cutOf(TRIAGE, ORDER_RULE, 'step-list')]), []);
  assert.deepEqual(misplaced(base, both, []), [`cut: ${TRIAGE}: ${ORDER_RULE}`, `cut: ${TRIAGE}: ${ORDER_WHY}`]);
});

test('M-039.AC-02: the rule check passes a rule moved to another file and a pointer-only change, and finds a rule copied to a second file and a changed plain word', () => {
  const base = baseState();
  const rule = `- ${ORDER_RULE} ${ORDER_WHY}\n`;
  const moved = edit(edit(base, TRIAGE, rule, ''), 'references/triage-ask.md', '## Invariants\n\n', `## Invariants\n\n${rule}`);
  assert.deepEqual(misplaced(base, moved, []), []);
  const copied = edit(base, 'references/triage-ask.md', '## Invariants\n\n', `## Invariants\n\n${rule}`);
  assert.deepEqual(misplaced(base, copied, []), [`copied to references/triage-ask.md, ${TRIAGE}: ${TRIAGE}: ${ORDER_RULE}`, `copied to references/triage-ask.md, ${TRIAGE}: ${TRIAGE}: ${ORDER_WHY}`]);
  const step1 = 'the triage starts from the default branch (`start.md`).';
  assert.deepEqual(misplaced(base, edit(base, TRIAGE, step1, 'the triage starts from the default branch (`${CLAUDE_PLUGIN_ROOT}/references/start.md` `## Invariants`).'), []), []);
  assert.deepEqual(misplaced(base, edit(base, TRIAGE, step1, 'the triage begins from the default branch (`start.md`).'), []), ['cut: skills/triage/SKILL.md: Its `git switch` stop does not apply: the triage starts from the default branch (`start.md`).']);
});

test('M-039.AC-02: the rule check passes a "never" sentence whose words stay and gain a scope and reason (AC-05), and finds one whose words change', () => {
  const base = baseState();
  const define = skillPath('define');
  assert.deepEqual(misplaced(base, edit(base, define, 'Never push.', 'Never push a branch from define, because the build pushes it.'), []), []);
  assert.deepEqual(misplaced(base, edit(base, define, 'Never push.', 'Do not push.'), []), [`cut: ${define}: Never push.`]);
  assert.deepEqual(misplaced(base, edit(base, define, 'Never push.', 'Never pushes a branch.'), []), [`cut: ${define}: Never push.`]);
});

test('M-039.AC-02: the rule check finds a cut-list line whose quote matches no rule or rules of 2 texts, is shorter than 6 words, has an unknown category or file, or names a rule that the plugin keeps', () => {
  const base = baseState();
  const cut = edit(base, TRIAGE, ` ${PUSH_NOTHING}`, '');
  const none = '- skills/triage/SKILL.md: unprompted: "Push everything, also with a protected default": no step pushes';
  assert.deepEqual(misplaced(base, cut, [none]), [`cut list: the quote matches no rule of ${TRIAGE}: ${none}`, `cut: ${TRIAGE}: ${PUSH_NOTHING}`]);
  const several = '- references/close.md: generic-quality: "Why:": the model knows it';
  const found = misplaced(base, base, [several]);
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0]!, /^cut list: the quote matches \d+ rules of references\/close\.md: /);
  const short = '- skills/triage/SKILL.md: unprompted: "Push nothing, also": no step pushes';
  assert.deepEqual(misplaced(base, cut, [short]), [`cut list: the quote is shorter than the first 6 words: ${short}`, `cut: ${TRIAGE}: ${PUSH_NOTHING}`]);
  const category = '- skills/triage/SKILL.md: obvious: "Push nothing, also with a protected default branch": no step pushes';
  assert.deepEqual(misplaced(base, cut, [category]), [`cut list: unknown category obvious: ${category}`]);
  const file = '- references/triage.md: unprompted: "Push nothing, also with a protected default branch": no step pushes';
  assert.deepEqual(misplaced(base, cut, [file]), [`cut list: no 2185ecd skill body or reference file references/triage.md: ${file}`, `cut: ${TRIAGE}: ${PUSH_NOTHING}`]);
  const form = `- ${TRIAGE}: unprompted: Push nothing, also with a protected default branch`;
  assert.deepEqual(misplaced(base, cut, [form]), [`cut list: not in the form - <file>: <category>: "<opening words>": <reason>: ${form}`, `cut: ${TRIAGE}: ${PUSH_NOTHING}`]);
  const kept = cutOf(TRIAGE, PUSH_NOTHING, 'unprompted', 'no step pushes');
  assert.deepEqual(misplaced(base, base, [kept]), [`cut-listed but kept in ${TRIAGE}: ${TRIAGE}: ${PUSH_NOTHING}`]);
});

// The plugin is the M-039 close 63a1dc4 (test/golden/m039-head/, M-041 D-15), not the working tree: later units
// change rules that M-039 did not cut, and the M-039 cut list was checked against that commit.
test('M-039.AC-02: each rule of a skill body or reference file at 2185ecd is in the plugin as at the base, changed only in its pointers or by the scope and reason of AC-05, or is named in the cut list with its file, its category, and its reason', () => {
  assert.deepEqual(misplaced(baseState(), closeState(), recordCutLines()), []);
});

test('M-039.AC-02: the rule check finds a table row and a fenced block cut with no cut-list line, and passes them named by a line that quotes the row or the block\'s first line', () => {
  const base = baseState();
  const row = '  | Hard | No breaking change | route away |\n';
  const noRow = edit(base, 'references/routing.md', row, '');
  assert.deepEqual(misplaced(base, noRow, []), [`cut: references/routing.md: ${row.trim()}`]);
  assert.deepEqual(misplaced(base, noRow, ['- references/routing.md: stale-caution: "| Hard | No breaking change | route away |": the 3-AC rule holds it']), []);
  const block = '```\ndocs: plan the bookmarks CLI\n\nAdd the initiative plan, the vision, and two milestone rows.\n\nRefs: I-001\n```\n';
  const noBlock = edit(base, 'references/close.md', block, '');
  assert.deepEqual(misplaced(base, noBlock, []), ['cut: references/close.md: docs: plan the bookmarks CLI']);
  assert.deepEqual(misplaced(base, noBlock, ['- references/close.md: enforced: "docs: plan the bookmarks CLI": the `commit-msg` hook checks the form']), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-03: a cut-list line whose base rule cites a record has the category `enforced` and a reason that names the
// check that enforces it now. A rule cites a record when its sentence or row (or a `Why:` sentence of its item),
// outside code spans, holds a unit,
// finding, backlog, or research ID (`M-###`, `Q-###`, `I-###`, `B-###`, `R-###`, `F-##`; a `D-##` counts with its
// unit's ID), or names an eval case (a folder of `evals/` with a `case.yaml`) as a whole word, also in a code span. A
// fenced block is an example, and cites nothing. The reason names `specstral check` or `specstral set`, the
// `commit-msg`, `pre-tool-use`, or Stop hook, `scripts/lint-prompts.ts` rule `<name>` with a rule name of that script,
// or another free check of `testing.md` `## Commands`.

const EVAL_CASES = readdirSync(join(ROOT, 'evals')).filter((d) => existsSync(join(ROOT, 'evals', d, 'case.yaml')));
const LINT_SOURCE = readFileSync(join(ROOT, 'scripts/lint-prompts.ts'), 'utf8');

function citesItself(unit: Unit): boolean {
  if (unit.kind === 'fence') return false;
  const plain = unit.sentence.replace(/`[^`]*`/g, ' ');
  if (/(?<![\w-])(?:[MQIBR]-\d{3}|F-\d{2})(?![\w-])/.test(plain)) return true;
  return EVAL_CASES.some((c) => new RegExp(`(?<![\\w.-])${c}(?![\\w.-])`).test(unit.sentence));
}

// A rule cites a record itself, or through a `Why:` sentence of its own item that cites one (the record backs the
// rule through its reason).
const cites = (unit: Unit): boolean => citesItself(unit) || (unit.holder !== undefined && own(unit.holder).some((u) => u.why && citesItself(u)));

function namesCheck(reason: string): boolean {
  const lint = /`?scripts\/lint-prompts\.ts`? rule `([a-z-]+)`/.exec(reason);
  if (lint) return LINT_SOURCE.includes(`'${lint[1]}'`);
  return /\bspecstral (?:check|set)\b|`?(?:commit-msg|pre-tool-use)`? hook\b|\bStop hook\b|scripts\/check-(?:budget|evals|bundle)\.ts|claude plugin validate|npm run typecheck/i.test(reason);
}

function citeIssues(base: State, lines: string[]): string[] {
  const parsed = new Map([...base].map(([file, text]) => [file, parse(file, text)] as [string, Parsed]));
  const { named } = readCuts(parsed, lines);
  const issues: string[] = [];
  for (const [unit, cut] of named) {
    if (!cites(unit)) continue;
    if (cut.category !== 'enforced') issues.push(`cites a record, category ${cut.category}, not enforced: ${cut.line}`);
    else if (!namesCheck(cut.reason)) issues.push(`cites a record, and its reason names no CLI check or lint rule: ${cut.line}`);
  }
  return issues;
}

const REVIEW = skillPath('review');
const R001 = '- skills/review/SKILL.md: enforced: "No time estimate, and no text written for a client": ';
const M032 = '- references/triage-input.md: enforced: "An input: read it, route each of its ideas, and write their rows": ';

test('M-039.AC-03: the cite check passes a cut rule that cites a record with category enforced and a reason that names a CLI check or lint rule', () => {
  const base = baseState();
  assert.ok((base.get(REVIEW) ?? '').includes('- No time estimate, and no text written for a client (R-001).'), 'the base review skill lacks its R-001 line');
  for (const reason of ['`specstral check` refuses it', 'the `commit-msg` hook checks it', '`scripts/lint-prompts.ts` rule `phrase` finds it', '`scripts/check-budget.ts` caps it']) {
    assert.deepEqual(citeIssues(base, [`${R001}${reason}`]), [], reason);
  }
  assert.deepEqual(citeIssues(base, ['- references/close.md: unprompted: "docs: plan the bookmarks CLI": the model writes it']), [], 'a fenced example cites nothing');
  assert.deepEqual(citeIssues(base, [cutOf(TRIAGE, PUSH_NOTHING, 'unprompted', 'no step pushes')]), [], 'a rule that cites no record');
});

test('M-039.AC-03: the cite check finds a cut rule that cites a record with another category, or with a reason that names no check or an unknown lint rule', () => {
  const base = baseState();
  const other = `- skills/review/SKILL.md: unprompted: "No time estimate, and no text written for a client": the model writes none`;
  assert.deepEqual(citeIssues(base, [other]), [`cites a record, category unprompted, not enforced: ${other}`]);
  for (const reason of ['the model writes none', '`scripts/lint-prompts.ts` rule `estimates` finds it']) {
    assert.deepEqual(citeIssues(base, [`${M032}${reason}`]), [`cites a record, and its reason names no CLI check or lint rule: ${M032}${reason}`], reason);
  }
});

test('M-039.AC-03: each rule of the cut list that cites a record names, as its reason, the CLI check or lint rule that now enforces it', () => {
  assert.deepEqual(citeIssues(baseState(), recordCutLines()), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-04: what each skill body still holds, word for word except its pointers (the normalization above), compared
// with its 2185ecd body. The kept items, found in the base body outside fences:
// - each lint-equal line (by the labels of the equal-line rules of scripts/lint-prompts.ts): the same line, byte for
//   byte;
// - each `specstral set …` code span, as many times;
// - each gate (`gate 1` to `gate 4`) that the body names;
// - each sentence of a gate, an answer, or a confirmation rule: a sentence whose normalized words name a gate
//   (`gate <n>`), a `yes`, an `--approve`, a push, a merge, a live write, a deploy, or `specstral set`, as many times;
// - each contract order (an item whose first sentence says "contract", with numbered nested items): as many steps,
//   each step's first sentence (its line's lead) the same;
// - each line of the `## Stop and ask when` list;
// - each named early stop: a "Stops to avoid" sentence of the body, and the "- Stops to avoid:" line of
//   build-rules.md that the build and quick bodies point to (checked in stopsLost).

const EQUAL_LABELS = ['- Major HOW choice:', '- App run:', '- Secrets:', '- Secrets in a session:', '- Workspace:', '- Workspace writes:', '- Variants:', '- Dry run:', '- Search scope:', '- Line numbers:', '- Reads of an ad-hoc review:', '- History:'];
const KEEP = /\bgate [1-4]\b|\byes\b|\bapprove\b|\bpush\w*|\bmerge\w*|\blive write\b|\bdeploy\w*|\bspecstral set\b/;
const isEqualLine = (line: string): boolean => EQUAL_LABELS.some((label) => line.startsWith(`${label} `));

const counts = (keys: string[]): Map<string, number> => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());
const outside = (p: Parsed): string[] => p.lines.map((l) => l.line);
const setSpans = (lines: string[]): string[] => lines.flatMap((l) => [...l.matchAll(/`(specstral set[^`]*)`/g)].map((m) => m[1] ?? ''));
const gateSet = (lines: string[]): Set<string> => new Set(lines.flatMap((l) => [...l.replace(/`[^`]*`/g, (m) => m.replace(/Gate/g, 'gate')).matchAll(/\bgate[ -]([1-4])\b/gi)].map((m) => `gate ${m[1]}`)));
const keptSentences = (p: Parsed): Unit[] => p.units.filter((u) => u.kind === 'sentence' && !u.label && (KEEP.test(u.words) || /^stops to avoid\b/.test(u.words)));
const firstOwn = (item: Item): string => own(item)[0]?.words ?? '';

function orders(roots: Item[]): Array<{ label: string; steps: Item[] }> {
  const found: Array<{ label: string; steps: Item[] }> = [];
  const walk = (item: Item): void => {
    const steps = item.entries.filter((e): e is Item => isItem(e) && e.numbered);
    const label = own(item)[0];
    if (label && /\bcontract\b/.test(label.words) && steps.length > 0) found.push({ label: label.words, steps });
    item.entries.filter(isItem).forEach(walk);
  };
  roots.forEach(walk);
  return found;
}

const stopList = (p: Parsed): string[] => p.lines.filter((l) => l.section === 'Stop and ask when' && /^- /.test(l.line)).map((l) => normalize(l.line.slice(2)));

// What a skill body lost, compared with its base body.
function lost(skill: string, baseText: string, headText: string): string[] {
  const [base, head] = [parse(skillPath(skill), baseText), parse(skillPath(skill), headText)];
  const issues: string[] = [];
  const headLines = outside(head);
  for (const line of outside(base).filter(isEqualLine)) if (!headLines.includes(line)) issues.push(`${skill}: lint-equal line: ${line.slice(0, 60)}`);
  const headSpans = counts(setSpans(headLines));
  for (const [span, n] of counts(setSpans(outside(base)))) if ((headSpans.get(span) ?? 0) < n) issues.push(`${skill}: specstral set call: ${span}`);
  const headGates = gateSet(headLines);
  for (const gate of gateSet(outside(base))) if (!headGates.has(gate)) issues.push(`${skill}: gate: ${gate}`);
  const headKeys = counts(head.units.map((u) => u.key));
  const baseKept = keptSentences(base);
  for (const [key, n] of counts(baseKept.map((u) => u.key))) if ((headKeys.get(key) ?? 0) < n) issues.push(`${skill}: kept sentence: ${baseKept.find((u) => u.key === key)!.sentence}`);
  const headOrders = orders(head.roots);
  for (const order of orders(base.roots)) {
    const now = headOrders.find((o) => o.label === order.label);
    if (!now) issues.push(`${skill}: order: ${order.label}`);
    else if (now.steps.length !== order.steps.length || now.steps.some((step, i) => firstOwn(step) !== firstOwn(order.steps[i]!))) issues.push(`${skill}: order steps: ${order.label}`);
  }
  const headStops = stopList(head);
  for (const stop of stopList(base)) if (!headStops.includes(stop)) issues.push(`${skill}: stop: ${stop}`);
  return issues;
}

// The named early stops of build-rules.md that the build and quick bodies point to ("Stops to avoid: the ones that
// `build-rules.md` names."): its "- Stops to avoid:" line, word for word but its pointers.
const stopsLine = (text: string): string | undefined => body(text).split('\n').find((l) => l.startsWith('- Stops to avoid:'));
function stopsLost(baseRules: string, headRules: string): string[] {
  const [was, now] = [stopsLine(baseRules), stopsLine(headRules)];
  return was !== undefined && (now === undefined || normalize(now) !== normalize(was)) ? [`build-rules.md: stops to avoid: ${was.slice(0, 60)}`] : [];
}

test('M-039.AC-04: the keep check passes each 2185ecd skill body against itself and a pointer-only change, and finds the contract orders of plan, quick, and triage', () => {
  const base = baseState();
  for (const name of SKILLS) assert.deepEqual(lost(name, base.get(skillPath(name))!, base.get(skillPath(name))!), [], name);
  const uat = base.get(skillPath('uat'))!;
  assert.ok(uat.includes('the live-write rule of `live-write.md` holds'));
  assert.deepEqual(lost('uat', uat, uat.replace('the live-write rule of `live-write.md` holds', 'the live-write rule of `${CLAUDE_PLUGIN_ROOT}/references/live-write.md` holds')), []);
  const found = Object.fromEntries(SKILLS.map((s) => [s, orders(parse(skillPath(s), base.get(skillPath(s))!).roots).map((o) => o.steps.length)]));
  assert.deepEqual(found, { build: [], define: [], handoff: [], plan: [5], quick: [9], release: [], review: [], setup: [], status: [], triage: [7], uat: [] });
  const rules = base.get('references/build-rules.md')!;
  assert.deepEqual(stopsLost(rules, rules.replace('with "next I will…"', 'with `build-rules.md` "next I will…"')), []);
});

test('M-039.AC-04: the keep check finds a lost lint-equal line, specstral set call, gate, gate or confirmation sentence, contract order step, stop, and named early stop', () => {
  const base = baseState();
  const skill = (name: string): string => base.get(skillPath(name))!;
  const change = (name: string, from: string, to: string): string[] => {
    assert.ok(skill(name).includes(from), `the base ${name} lacks: ${from}`);
    return lost(name, skill(name), skill(name).replace(from, to));
  };
  const how = skill('define').split('\n').find((l) => l.startsWith('- Major HOW choice: '))!;
  assert.deepEqual(change('define', how, `${how} Changed.`), [`define: lint-equal line: ${how.slice(0, 60)}`]);
  assert.deepEqual(change('uat', 'run `specstral set M-### building` before the first client write', 'run it before the first client write'), [
    'uat: specstral set call: specstral set M-### building',
    'uat: kept sentence: Workspace mode: run `specstral set M-### building` before the first client write; the human actions use the client app; each fix is a client commit by `build-workspace.md`, with no trailer; after the fixes, push the client branch and update its draft PR.',
  ]);
  const gates = change('status', 'open gate-3 questions, ', '');
  assert.equal(gates.length, 2, gates.join('\n'));
  assert.equal(gates[0], 'status: gate: gate 3');
  assert.match(gates[1]!, /^status: kept sentence: Say what waits for the user: open blockers .* open gate-3 questions, each due backlog row/);
  assert.deepEqual(change('triage', ` ${PUSH_NOTHING}`, ''), [`triage: kept sentence: ${PUSH_NOTHING}`]);
  assert.deepEqual(change('triage', ` ${PUSH_NOTHING}`, ' Push nothing, also with a protected main branch.'), [`triage: kept sentence: ${PUSH_NOTHING}`]);
  assert.deepEqual(change('quick', '  3. The input, then', '  3. Then the input,'), ['quick: order steps: a new quick in this order a contract']);
  assert.deepEqual(change('define', '- The spec conflicts with `constitution.md`.\n', ''), ['define: stop: the spec conflicts with constitution md']);
  assert.deepEqual(change('build', 'Stops to avoid: the ones that `build-rules.md` names.', 'Stops to avoid: none.'), ['build: kept sentence: Stops to avoid: the ones that `build-rules.md` names.']);
  const rules = base.get('references/build-rules.md')!;
  const stops = stopsLine(rules)!;
  assert.deepEqual(stopsLost(rules, rules.replace(', an offer to continue', '')), [`build-rules.md: stops to avoid: ${stops.slice(0, 60)}`]);
});

// The skill bodies are those of the M-039 close 63a1dc4 (test/golden/m039-head/, M-041 D-15), not the working tree:
// later units change rules that M-039 did not cut, such as the quick's batch rule of M-041.AC-05.
test('M-039.AC-04: each of the 11 skill bodies still holds each gate with its answer, each specstral set call, each confirmation rule, each lint-equal line, each named early stop of build and quick, one line per step of each contract order, and its ## Stop and ask when list, compared with 2185ecd', () => {
  const [base, head] = [baseState(), closeState()];
  const issues = SKILLS.flatMap((s) => lost(s, base.get(skillPath(s))!, head.get(skillPath(s)) ?? ''));
  assert.deepEqual([...issues, ...stopsLost(base.get('references/build-rules.md')!, head.get('references/build-rules.md') ?? '')], []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-05: each line of a skill body or reference file that holds "never" (any case, as a word; outside fences and
// the frontmatter) names its reason and its scope, unless AC-04 keeps it word for word (a skill body line whose
// "never" sentences are each a kept sentence of lost(), or a stop-list line; and a lint-equal line of any file, as
// AC-04 keeps each lint-equal line word for word, and the prompt lint keeps its copies equal to it).
// - The reason: the line holds a `Why`, a `because` clause, a `since` clause, or a `so` clause (`so that`, or `so`
//   after a comma or semicolon); or its item, or an item that holds it, has a `Why:` sentence.
// - The scope: the test checks only that each sentence of the line that holds "never" names more than its act: at
//   least 4 words, a code span counted as one (so "Never push." fails, "Never push the default branch." passes); the
//   review judges whether those words name where or when the rule holds.

const REASON = /\bWhy\b|\bbecause\b|\bsince\b|\bso that\b|[,;]\s+so\b/i;
const wordCount = (sentence: string): number => (sentence.replace(/`[^`]*`/g, ' x ').match(/[\p{L}\p{N}_]+/gu) ?? []).length;

function neverIssues(base: State, head: State): string[] {
  const issues: string[] = [];
  for (const [file, text] of head) {
    const parsed = parse(file, text);
    const skill = /^skills\/([\w-]+)\/SKILL\.md$/.exec(file)?.[1];
    const baseText = skill === undefined ? undefined : base.get(file);
    const baseParsed = baseText === undefined ? undefined : parse(file, baseText);
    const keptKeys = new Set(baseParsed ? keptSentences(baseParsed).map((u) => u.key) : []);
    const stops = new Set(baseParsed ? stopList(baseParsed) : []);
    for (const { line, item, parents, section } of parsed.lines) {
      if (!NEVER.test(line) || /^#{1,6} /.test(line)) continue;
      const trimmed = line.trim();
      const listed = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(trimmed);
      const said = sentences(listed ? (listed[1] ?? '') : trimmed).filter((s) => NEVER.test(s));
      if (isEqualLine(line)) continue;
      if (baseParsed && section === 'Stop and ask when' && listed && stops.has(normalize(trimmed.slice(2)))) continue;
      if (baseParsed && said.every((s) => keptKeys.has(`s ${normalize(s)}`))) continue;
      const whyItems = item ? [item, ...parents] : [];
      if (!REASON.test(line) && !whyItems.some((i) => own(i).some((u) => u.why))) issues.push(`no reason: ${file}: ${trimmed.slice(0, 100)}`);
      for (const s of said) if (wordCount(s) < 4) issues.push(`no scope: ${file}: ${s}`);
    }
  }
  return issues;
}

const refState = (text: string): State => new Map([['references/demo.md', `# Demo\n\n## Invariants\n\n${text}`]]);

test('M-039.AC-05: the never check passes a "never" line with its scope and a reason in the line or in its item\'s Why', () => {
  const none = new Map<string, string>();
  for (const text of [
    '- Never push the default branch. Why: gate 2 belongs to `release`.\n',
    '- Never push the default branch, because gate 2 belongs to `release`.\n',
    '- Never push the default branch, so the release keeps gate 2.\n',
    '- Never push the default branch since gate 2 belongs to `release`.\n',
    '- The pushes:\n  - Never push the default branch.\n  - Push the unit branch.\n  Why: gate 2 belongs to `release`.\n',
    '- Push only the unit branch; never `git push --force`.\n  Why: a pushed branch is shared.\n',
  ]) assert.deepEqual(neverIssues(none, refState(text)), [], text);
});

test('M-039.AC-05: the never check finds a "never" line with no reason or no scope, and leaves out a skill body line that AC-04 keeps word for word', () => {
  const none = new Map<string, string>();
  assert.deepEqual(neverIssues(none, refState('- Never push the default branch.\n')), ['no reason: references/demo.md: - Never push the default branch.']);
  assert.deepEqual(neverIssues(none, refState('- Never push. Why: gate 2 belongs to `release`.\n')), ['no scope: references/demo.md: Never push.']);
  assert.deepEqual(neverIssues(none, refState('- Never push.\n')), ['no reason: references/demo.md: - Never push.', 'no scope: references/demo.md: Never push.']);
  const base = baseState();
  const define = skillPath('define');
  assert.ok(base.get(define)!.includes('- Never push. Why: `build` pushes the initiative branch when its checks are green.\n'));
  const head = new Map([[define, base.get(define)!]]);
  assert.deepEqual(neverIssues(base, head), [], 'the kept "Never push." of define');
  assert.deepEqual(neverIssues(base, new Map([[define, base.get(define)!.replace('- Never push. Why:', '- Never stage. Why:')]])), [`no scope: ${define}: Never stage.`]);
});

test('M-039.AC-05: each line of a skill body or reference file that holds "never" names its scope and its reason in the line or in its item\'s Why, except a line that AC-04 keeps word for word', () => {
  assert.deepEqual(neverIssues(baseState(), headState()), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-07: the record holds the first interview batch of define, plan, and quick, each from one `claude -p` run on a
// fresh sample project with the plugin of this milestone (D-06). The recorded form, in the record's
// `## Manual check` (or, once the record passes its cap, in `report-evals.md` `## Manual checks`), one subsection per
// command:
//
//   ### define
//
//   Run: `claude -p "/specstral:define <input>"` on a fresh sample project in a temp folder, with this repo's `plugin/`.
//
//   - Q: <the question as the session asked it>
//     - <option> (Recommended): <why it is recommended>
//     - <option>
//
// Each subsection: a `Run:` line that names `claude -p` and `/specstral:<command>`, and one `- Q:` item per question
// of the first batch, each with 2 or more options as nested items; the first option holds `(Recommended): ` and a why
// of 3 or more words, and no other option holds `(Recommended)`. That the batch asks only what the input and the
// project files do not answer is the build session's judgment, which the review reads in the recorded batch.

const MANUAL_COMMANDS = ['define', 'plan', 'quick'];

function manualSections(texts: string[]): string[] {
  return texts.flatMap((text) => {
    const section = /^## Manual checks?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1];
    return section === undefined ? [] : [section];
  });
}

function batchIssues(texts: string[]): string[] {
  const sections = manualSections(texts);
  const issues: string[] = [];
  for (const command of MANUAL_COMMANDS) {
    const found = sections.flatMap((s) => [...s.matchAll(new RegExp(`^### ${command}\\n([\\s\\S]*?)(?=^### |(?![\\s\\S]))`, 'gm'))].map((m) => m[1] ?? ''));
    if (found.length !== 1) {
      issues.push(`${command}: ${found.length} subsections`);
      continue;
    }
    const lines = found[0]!.split('\n');
    const run = lines.find((l) => l.startsWith('Run: '));
    if (!run || !run.includes('claude -p') || !run.includes(`/specstral:${command}`)) issues.push(`${command}: no Run: line with claude -p and /specstral:${command}`);
    const questions: Array<{ question: string; options: string[] }> = [];
    for (const line of lines) {
      if (line.startsWith('- Q: ')) questions.push({ question: line.slice(5), options: [] });
      else if (/^ {2}- /.test(line) && questions.length > 0) questions.at(-1)!.options.push(line.slice(4));
    }
    if (questions.length === 0) issues.push(`${command}: no question`);
    for (const { question, options } of questions) {
      const why = /\(Recommended\): (.*)$/.exec(options[0] ?? '')?.[1] ?? '';
      if (options.length < 2) issues.push(`${command}: fewer than 2 options: ${question}`);
      else if ((why.match(/[\p{L}\p{N}_]+/gu) ?? []).length < 3) issues.push(`${command}: the first option is not the recommended one with its why: ${question}`);
      else if (options.slice(1).some((o) => o.includes('(Recommended)'))) issues.push(`${command}: a second recommended option: ${question}`);
    }
  }
  return issues;
}

const BATCH = (command: string, options: string): string => `### ${command}\n\nRun: \`claude -p "/specstral:${command} a bookmarks CLI"\` on a fresh sample project in a temp folder, with this repo's \`plugin/\`.\n\n- Q: Which storage should the CLI use?\n${options}\n`;
const GOOD = '  - A JSON file (Recommended): one user, no server, and the data stays readable\n  - SQLite\n';

test('M-039.AC-07: the batch check passes a record with the first batch of define, plan, and quick, and finds a missing command, a missing run line, a lone option, and a recommended option that is not first or has no why', () => {
  const record = (define: string): string => `## Checklist\n\n## Manual check\n\n${BATCH('define', define)}\n${BATCH('plan', GOOD)}\n${BATCH('quick', GOOD)}\n## Decisions\n`;
  assert.deepEqual(batchIssues([record(GOOD)]), []);
  assert.deepEqual(batchIssues(['## Checklist\n\n## Decisions\n']), ['define: 0 subsections', 'plan: 0 subsections', 'quick: 0 subsections']);
  assert.deepEqual(batchIssues([record(GOOD).replace('/specstral:define', '/specstral:status')]), ['define: no Run: line with claude -p and /specstral:define']);
  assert.deepEqual(batchIssues([record('  - A JSON file (Recommended): one user, no server, and the data stays readable\n')]), ['define: fewer than 2 options: Which storage should the CLI use?']);
  assert.deepEqual(batchIssues([record('  - SQLite\n  - A JSON file (Recommended): one user, no server\n')]), ['define: the first option is not the recommended one with its why: Which storage should the CLI use?']);
  assert.deepEqual(batchIssues([record('  - A JSON file (Recommended)\n  - SQLite\n')]), ['define: the first option is not the recommended one with its why: Which storage should the CLI use?']);
  assert.deepEqual(batchIssues([record('  - A JSON file (Recommended): one user, no server\n  - SQLite (Recommended): it scales\n')]), ['define: a second recommended option: Which storage should the CLI use?']);
});

test('M-039.AC-07: the record holds the first interview batch of define, plan, and quick, each question with its options and the recommended option first with its why', () => {
  const texts = [join(RECORD, 'report.md'), join(RECORD, 'report-evals.md')].filter((p) => existsSync(p)).map((p) => readFileSync(p, 'utf8'));
  assert.deepEqual(batchIssues(texts), []);
});
