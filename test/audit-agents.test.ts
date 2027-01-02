import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { chars } from '../src/caps.ts';
import { ROOT } from './helpers.ts';

// M-040: the audit of the 7 agent files by their readers and of the guiding comments of the templates by the session
// that fills each file. test/golden/m040-base/ holds byte copies of the 7 agent files and of the 17 templates with
// comments at 1702287 (`git show 1702287:plugin/agents/<name>.md` as `agents/<name>.md`, `git show
// 1702287:plugin/templates/<name>.md` as `templates/<name>.md`), so the tests need no history (CI checks out one
// commit). The rule model (parse, normalize, sentences, the cut list) is a copy of the one of
// test/audit-sessions.test.ts (M-039), which stays unchanged. test/golden/m040-head/ holds the 7 agent files at the
// M-040 close b623a1a: the AC-02 rule check compares the base with it, not with the working tree, because later units
// change rules that M-040 did not cut, as in M-039 (M-041 D-15).

const PLUGIN = join(ROOT, 'plugin');
const BASE = join(ROOT, 'test/golden/m040-base');
const CLOSE = join(ROOT, 'test/golden/m040-head');
const RECORD = join(ROOT, '.specstral/initiatives/I-008-lean-prompts/milestones/M-040-audit-agents');
const AGENTS = ['checker', 'explorer', 'implementer', 'researcher', 'reviewer', 'test-writer', 'verifier'];
const TEMPLATES = ['agents-block', 'architecture-area', 'architecture', 'changelog', 'constitution', 'design', 'glossary', 'initiative-plan', 'milestone-plan', 'milestone-spec', 'quick', 'report-sibling', 'report', 'research', 'roadmap', 'testing', 'vision'];
const agentPath = (name: string): string => `agents/${name}.md`;
const templatePath = (name: string): string => `templates/${name}.md`;
const roundUp = (n: number): number => Math.ceil(n / 100) * 100;

// ---------------------------------------------------------------------------------------------------------------
// Q-036.AC-04 (it supersedes AC-01 of M-040, Q-036 D-07): the sizes and caps of `node scripts/check-budget.ts`,
// through its exports: its always-on step runs `claude plugin details`, which the `static` CI job checks and the test
// shards cannot run (M-038 D-13). `researcher.md` and `explorer.md` hold a stop line and may pass their 1702287 size by
// that line only, and the explorer also by its code map (M-052.AC-02). An agent file added after 1702287 has no size to
// compare with, so only its cap is checked (M-049 D-13).

// The size in tokens of each of the 7 agent files at 1702287.
const BASE_AGENT_SIZES: Record<string, number> = {
  checker: 3_245,
  explorer: 2_554,
  implementer: 4_185,
  researcher: 1_794,
  reviewer: 8_105,
  'test-writer': 3_725,
  verifier: 4_613,
};

// The agents that hold a stop line, and that line, found by its content: the one list line of the file that says
// until when the agent works, what it marks unknown, and that it stops.
const STOP_LINE_AGENTS = ['explorer', 'researcher'];
function stopLine(agent: string): string {
  const found = readFileSync(join(PLUGIN, agentPath(agent)), 'utf8').split('\n').filter((l) => l.startsWith('- ') && /\buntil\b/i.test(l) && /\bunknown\b/i.test(l) && /\bstop\b/i.test(l));
  assert.equal(found.length, 1, `${agentPath(agent)} holds ${found.length} stop lines (a list line with "until", "unknown", and "stop"), want 1`);
  return found[0]!;
}

for (const agent of STOP_LINE_AGENTS) {
  test(`Q-036.AC-04: the ${agent} agent keeps working until each part of the request has a good source or is marked unknown, and then stops and returns`, () => {
    const line = stopLine(agent);
    assert.match(line, /\b(?:keep|continue|work)\w*\b[^.;]*\buntil\b[^.;]*\b(?:each|every) part\b[^.;]*\bgood\b[^.;]*\bsource\b[^.;]*\bor\b[^.;]*\bunknown\b/i, 'the line does not keep the agent working until each part has a good source or is marked unknown');
    assert.match(line, /\bunknown\b.*\bstop\b[^.;]*\breturn\b/i, 'the line does not tell the agent to stop and return after that');
  });
}

test('Q-036.AC-04: the golden base copies of the 7 agent files have their 1702287 sizes', () => {
  const sizes = Object.fromEntries(AGENTS.map((a) => [a, budget.tokens(chars(readFileSync(join(BASE, agentPath(a)), 'utf8')))]));
  assert.deepEqual(sizes, BASE_AGENT_SIZES);
});

test('Q-036.AC-04: each of the 7 agent files of 1702287 is below its size there, researcher and explorer without their stop line, explorer also without its new text on the code map, and the cap of each agent file, a later one too, equals its whole size rounded up to the next 100 tokens', () => {
  const rows = budget.budgetRows(PLUGIN).filter((r) => r.name.startsWith('agents/'));
  const names = rows.map((r) => r.name);
  assert.deepEqual(AGENTS.map(agentPath).filter((f) => !names.includes(f)), [], 'an agent file of 1702287 has no row');
  const tooBig = rows
    .filter((r) => AGENTS.map(agentPath).includes(r.name))
    .map((r) => {
      const agent = r.name.slice('agents/'.length, -'.md'.length);
      const text = readFileSync(join(PLUGIN, r.name), 'utf8');
      const own = STOP_LINE_AGENTS.includes(agent) ? text.replace(`${stopLine(agent)}\n`, () => '') : text;
      const compared = agent === 'explorer' ? budget.tokens(chars(oldText(own))) : STOP_LINE_AGENTS.includes(agent) ? budget.tokens(chars(own)) : r.load;
      return { ...r, compared, base: BASE_AGENT_SIZES[agent]! };
    })
    .filter((r) => !(r.compared < r.base))
    .map((r) => `${r.name}: size ${r.load}, ${r.compared} to compare (1702287: ${r.base})`);
  assert.deepEqual(tooBig, []);
  const wrongCap = rows.filter((r) => r.cap !== roundUp(r.load)).map((r) => `${r.name}: size ${r.load}, cap ${r.cap} (want ${roundUp(r.load)})`);
  assert.deepEqual(wrongCap, []);
});

test('Q-036.AC-04: the plan cap equals its new load rounded up to the next 100 tokens, and the plan load counts templates/architecture.md', () => {
  const plan = budget.budgetRows(PLUGIN).find((r) => r.name === 'plan');
  assert.ok(plan, 'no plan row');
  assert.ok(plan.files.includes('templates/architecture.md'), 'the plan load does not count templates/architecture.md');
  assert.equal(plan.cap, roundUp(plan.load), `plan: load ${plan.load}, cap ${plan.cap} (want ${roundUp(plan.load)})`);
});

// ---------------------------------------------------------------------------------------------------------------
// The rule model of AC-02 to AC-05, copied from test/audit-sessions.test.ts: the sentences of a file, with the pointer
// normalization of M-037 D-15 and M-038: only pointer forms go, each other word stays.

// A plugin state: each agent file and template by its plugin path (`agents/<name>.md`, `templates/<name>.md`).
type State = Map<string, string>;

const baseState = (): State => new Map([
  ...AGENTS.map((a) => [agentPath(a), readFileSync(join(BASE, agentPath(a)), 'utf8')] as [string, string]),
  ...TEMPLATES.map((t) => [templatePath(t), readFileSync(join(BASE, templatePath(t)), 'utf8')] as [string, string]),
]);
// The agent files at the M-040 close b623a1a, the head of the AC-02 rule check.
const closeState = (): State => new Map(AGENTS.map((a) => [agentPath(a), readFileSync(join(CLOSE, agentPath(a)), 'utf8')] as [string, string]));
const headState = (): State => {
  const state: State = new Map();
  for (const a of AGENTS) if (existsSync(join(PLUGIN, agentPath(a)))) state.set(agentPath(a), readFileSync(join(PLUGIN, agentPath(a)), 'utf8'));
  for (const t of TEMPLATES) if (existsSync(join(PLUGIN, templatePath(t)))) state.set(templatePath(t), readFileSync(join(PLUGIN, templatePath(t)), 'utf8'));
  return state;
};
const agentsOf = (state: State): State => new Map([...state].filter(([f]) => f.startsWith('agents/')));

// The text after the frontmatter, CRLF as LF.
function body(text: string): string {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  if (lines[0] !== '---') return lines.join('\n');
  const end = lines.indexOf('---', 1);
  return end === -1 ? lines.join('\n') : lines.slice(end + 1).join('\n');
}

// The .md files of the plugin that a pointer can name: the reference files, the agent files, the templates, and
// SKILL.md. A data file (`config.yaml`, `roadmap.md`, `spec.md`, `report.md`) is no pointer.
const readDir = (dir: string): string[] => readdirSync(dir).filter((f) => f.endsWith('.md')).sort();
const POINTER_NAMES = new Set([...readDir(join(PLUGIN, 'references')), ...readDir(join(PLUGIN, 'agents')), 'SKILL.md']);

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

// A rule of a file: a sentence of a list item or paragraph line, a table row, or a fenced block (as a whole: its
// first line with words names it, and its bytes are its key). In a template, a rule is a sentence of a guiding
// comment before its example (templateUnits).
interface Unit {
  file: string;
  kind: 'sentence' | 'row' | 'fence';
  section: string;
  sentence: string;
  words: string;
  key: string;
  why: boolean;
  label: boolean;
  holder?: Item;
}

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
  units: Unit[];
  lines: Array<{ line: string; item?: Item; parents: Item[]; section: string }>;
}

// The rules of an agent file, the frontmatter left out; every section counts.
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

const counts = (keys: string[]): Map<string, number> => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map<string, number>());

// ---------------------------------------------------------------------------------------------------------------
// The guiding comments of a template (D-03, `architecture/project-files.md`): each `<!-- … -->` but the
// `<!-- specstral:… -->` markers of `agents-block.md`, with the `##` section that holds it (none: the file-top
// comment, before the first `##` heading). Its text splits at its first `Example:` or `Example row:` into its rules
// (the sentences before) and its example (the text from there to the end of the comment, kept as a whole).

interface Comment {
  file: string;
  section: string;
  // The place of the comment: its section and its index among the comments of that section.
  place: string;
  top: boolean;
  // The comment's text between `<!--` and `-->`, trimmed.
  text: string;
  rules: string;
  example: string;
}

const MARKER = /^<!-- specstral:[^>]*-->$/;
const EXAMPLE = /\bExample(?: row)?:/;

function comments(file: string, text: string): Comment[] {
  const found: Comment[] = [];
  let section = '';
  const index = new Map<string, number>();
  let open: string[] | undefined;
  for (const line of body(text).split('\n')) {
    if (open) {
      open.push(line);
    } else {
      const heading = /^(#{1,6}) (.*)$/.exec(line);
      if (heading) {
        if (heading[1] === '##') section = (heading[2] ?? '').trim();
        continue;
      }
      if (!line.trimStart().startsWith('<!--') || MARKER.test(line.trim())) continue;
      open = [line];
    }
    if (!open.join('\n').includes('-->')) continue;
    const whole = open.join('\n');
    open = undefined;
    const inner = whole.slice(whole.indexOf('<!--') + 4, whole.lastIndexOf('-->')).trim();
    const at = EXAMPLE.exec(inner)?.index ?? inner.length;
    const n = index.get(section) ?? 0;
    index.set(section, n + 1);
    found.push({ file, section, place: `${section || '(top)'}#${n}`, top: section === '', text: inner, rules: inner.slice(0, at).replace(/\s+/g, ' ').trim(), example: inner.slice(at).trim() });
  }
  return found;
}

const commentSentences = (c: Comment): string[] => sentences(c.rules).filter((s) => normalize(s) !== '');

// The rules of a template, as units: the sentences of its comments before their examples.
function templateUnits(file: string, text: string): Parsed {
  const units: Unit[] = comments(file, text).flatMap((c) => commentSentences(c).map((s) => {
    const words = normalize(s);
    return { file, kind: 'sentence' as const, section: c.place, sentence: s, words, key: `s ${words}`, why: isWhy(s), label: false };
  }));
  return { roots: [], units, lines: [] };
}

const parseAny = (file: string, text: string): Parsed => (file.startsWith('templates/') ? templateUnits(file, text) : parse(file, text));

// ---------------------------------------------------------------------------------------------------------------
// The cut list (M-039 D-08, M-040 D-02): the `- ` lines of the `## Cut list` section of the record `report.md` and of
// its sibling `report-cuts.md`, each `- <file>: <category>: "<opening words>": <reason>`, the file `agents/<name>.md`
// or `templates/<name>.md`. The opening words hold no `": `.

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
// words start the rule's normalized words.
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
    if (!parsed) issues.push(`cut list: no 1702287 agent file or template ${cut.file}: ${line}`);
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

const isTemplateLine = (line: string): boolean => /^- templates\//.test(line);

// The rules of each file at the base that the head lost, file by file (a rule stays in its own file: AC-02 for an
// agent file, AC-05 for a template): a rule that its file holds fewer times than the base, less its cut-list lines
// (`cut`), and a cut-list line whose rule its file still holds as many times as the base (`cut-listed but kept`). A
// base sentence that holds "never" also counts in a new sentence of the same file whose words hold its words in their
// order (AC-04: its words stay, and a scope or reason joins them). A `Why:` sentence counts as cut when its item holds
// other sentences and a cut-list line names each of them (M-039 D-08).
function lostRules(base: Map<string, Parsed>, head: State, named: Map<Unit, CutLine>, files: string[]): string[] {
  const issues: string[] = [];
  for (const file of files) {
    const was = base.get(file) ?? parseAny(file, '');
    const now = parseAny(file, head.get(file) ?? '');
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
    was.roots.forEach(walk);
    const baseKeys = new Set(was.units.map((u) => u.key));
    const headCount = counts(now.units.map((u) => u.key));
    const fresh = now.units.filter((u) => u.kind === 'sentence' && !baseKeys.has(u.key));
    const byKey = new Map<string, Unit[]>();
    for (const u of was.units) byKey.set(u.key, [...(byKey.get(u.key) ?? []), u]);
    for (const [key, occurrences] of byKey) {
      if (occurrences.every((u) => u.label)) continue;
      const gone = occurrences.filter((u) => named.has(u) || covered.has(u));
      const allowed = occurrences.length - gone.length;
      const whole = headCount.get(key) ?? 0;
      const first = occurrences[0]!;
      const grown = first.kind === 'sentence' && NEVER.test(first.sentence) ? fresh.filter((h) => within(first.words, h.words)).length : 0;
      if (whole + grown < allowed) issues.push(`cut: ${file}: ${first.sentence}`);
      else if (whole > allowed && gone.length > 0) issues.push(`cut-listed but kept: ${file}: ${first.sentence}`);
    }
  }
  return issues;
}

// One edit of a state file, checked first so that a base change cannot hide a missed edit.
function edit(state: State, file: string, from: string, to: string): State {
  const text = state.get(file) ?? '';
  assert.ok(text.includes(from), `the base ${file} lacks: ${from}`);
  return new Map(state).set(file, text.replace(from, to));
}

const cutOf = (file: string, sentence: string, category = 'generic-quality', reason = 'the model follows it unprompted'): string => `- ${file}: ${category}: "${sentence.split(' ').slice(0, 8).join(' ')}": ${reason}`;

// ---------------------------------------------------------------------------------------------------------------
// AC-02: each rule of an agent file at 1702287 is in its own agent file as many times as at the base, changed only in
// its pointers or by the scope and reason of AC-04, or is named by a cut-list line; and a cut rule that cites a record
// is in the category `enforced` with a reason that names the check that enforces it now (the cite check, as M-039
// AC-03). A rule cites a record when its sentence or row (or a `Why:` sentence of its item), outside code spans, holds
// a unit, finding, backlog, or research ID (`M-###`, `Q-###`, `I-###`, `B-###`, `R-###`, `F-##`), or names an eval
// case (a folder of `evals/` with a `case.yaml`) as a whole word, also in a code span.

function agentIssues(base: State, head: State, lines: string[]): string[] {
  const parsed = new Map([...base].map(([file, text]) => [file, parseAny(file, text)] as [string, Parsed]));
  const { named, issues } = readCuts(parsed, lines.filter((l) => !isTemplateLine(l)));
  return [...issues, ...lostRules(parsed, head, named, AGENTS.map(agentPath))];
}

const EVAL_CASES = readdirSync(join(ROOT, 'evals')).filter((d) => existsSync(join(ROOT, 'evals', d, 'case.yaml')));
const LINT_SOURCE = readFileSync(join(ROOT, 'scripts/lint-prompts.ts'), 'utf8');

function citesItself(unit: Unit): boolean {
  if (unit.kind === 'fence') return false;
  const plain = unit.sentence.replace(/`[^`]*`/g, ' ');
  if (/(?<![\w-])(?:[MQIBR]-\d{3}|F-\d{2})(?![\w-])/.test(plain)) return true;
  return EVAL_CASES.some((c) => new RegExp(`(?<![\\w.-])${c}(?![\\w.-])`).test(unit.sentence));
}

const cites = (unit: Unit): boolean => citesItself(unit) || (unit.holder !== undefined && own(unit.holder).some((u) => u.why && citesItself(u)));

function namesCheck(reason: string): boolean {
  const lint = /`?scripts\/lint-prompts\.ts`? rule `([a-z-]+)`/.exec(reason);
  if (lint) return LINT_SOURCE.includes(`'${lint[1]}'`);
  return /\bspecstral (?:check|set)\b|`?(?:commit-msg|pre-tool-use)`? hook\b|\bStop hook\b|scripts\/check-(?:budget|evals|bundle)\.ts|claude plugin validate|npm run typecheck/i.test(reason);
}

function citeIssues(base: State, lines: string[]): string[] {
  const parsed = new Map([...base].map(([file, text]) => [file, parseAny(file, text)] as [string, Parsed]));
  const { named } = readCuts(parsed, lines.filter((l) => !isTemplateLine(l)));
  const issues: string[] = [];
  for (const [unit, cut] of named) {
    if (!cites(unit)) continue;
    if (cut.category !== 'enforced') issues.push(`cites a record, category ${cut.category}, not enforced: ${cut.line}`);
    else if (!namesCheck(cut.reason)) issues.push(`cites a record, and its reason names no CLI check or lint rule: ${cut.line}`);
  }
  return issues;
}

const RESEARCHER = agentPath('researcher');
const IMPLEMENTER = agentPath('implementer');
const VERIFIER = agentPath('verifier');
const NO_FILE = 'No file changed.';
const EXPLORE = 'Explore the code that the request touches before you change it: the files `<architecture>` names, the callers, and the existing tests.';
const EXPLORE_WHY = 'Why: a change that ignores the next file breaks it.';

test('M-040.AC-02: the rule check passes the 1702287 agent files against themselves, and finds a rule cut with no cut-list line', () => {
  const base = baseState();
  assert.equal(base.size, 24, 'test/golden/m040-base/ lacks a base agent file or template');
  assert.deepEqual(agentIssues(base, base, []), []);
  assert.deepEqual(agentIssues(base, edit(base, RESEARCHER, `- ${NO_FILE}\n`, ''), []), [`cut: ${RESEARCHER}: ${NO_FILE}`]);
});

test('M-040.AC-02: the rule check passes a cut named by a valid cut-list line, and a Why whose other sentences of its item are all named', () => {
  const base = baseState();
  const noFile = edit(base, RESEARCHER, `- ${NO_FILE}\n`, '');
  assert.deepEqual(agentIssues(base, noFile, [cutOf(RESEARCHER, NO_FILE, 'thinking-verify', 'it restates the Read-only invariant of the same file')]), []);
  const both = edit(base, IMPLEMENTER, `- ${EXPLORE} ${EXPLORE_WHY}\n`, '');
  assert.deepEqual(agentIssues(base, both, [cutOf(IMPLEMENTER, EXPLORE, 'unprompted')]), []);
  assert.deepEqual(agentIssues(base, both, []), [`cut: ${IMPLEMENTER}: ${EXPLORE}`, `cut: ${IMPLEMENTER}: ${EXPLORE_WHY}`]);
});

test('M-040.AC-02: the rule check passes a pointer-only change, and finds a rule moved to another agent file and a changed plain word', () => {
  const base = baseState();
  const rule = `- ${EXPLORE} ${EXPLORE_WHY}\n`;
  const moved = edit(edit(base, IMPLEMENTER, rule, ''), VERIFIER, '## Invariants\n\n', `## Invariants\n\n${rule}`);
  assert.deepEqual(agentIssues(base, moved, []), [`cut: ${IMPLEMENTER}: ${EXPLORE}`, `cut: ${IMPLEMENTER}: ${EXPLORE_WHY}`]);
  assert.deepEqual(agentIssues(base, edit(base, IMPLEMENTER, '`<test_quality>` allows it', '`${CLAUDE_PLUGIN_ROOT}/references/test-quality.md` allows it'), []), ['cut: agents/implementer.md: Write a test only where `<test_quality>` allows it, by its items.']);
  assert.deepEqual(agentIssues(base, edit(base, RESEARCHER, 'Spawn no agents. Why: you are a worker.', 'Spawn no agents. Why: you are a worker (`agents.md` `## Invariants`).'), []), []);
  assert.deepEqual(agentIssues(base, edit(base, RESEARCHER, 'Spawn no agents. Why: you are a worker.', 'Spawn no agents. Why: you are a helper.'), []), [`cut: ${RESEARCHER}: Why: you are a worker.`]);
});

test('M-040.AC-02: the rule check passes a "never" sentence whose words stay and gain a scope and reason (AC-04), and finds one whose words change', () => {
  const base = baseState();
  const never = 'Never push.';
  assert.deepEqual(agentIssues(base, edit(base, IMPLEMENTER, `- ${never} Why:`, '- Never push a branch from an implementer run. Why:'), []), []);
  assert.deepEqual(agentIssues(base, edit(base, IMPLEMENTER, `- ${never} Why:`, '- Do not push. Why:'), []), [`cut: ${IMPLEMENTER}: ${never}`]);
});

test('M-040.AC-02: the rule check finds a cut-list line whose quote matches no rule or rules of 2 texts, is shorter than 6 words, has an unknown category or file, or names a rule that the agent file keeps', () => {
  const base = baseState();
  const cut = edit(base, RESEARCHER, `- ${NO_FILE}\n`, '');
  const none = `- ${RESEARCHER}: thinking-verify: "No folder changed at all today": the invariant holds it`;
  assert.deepEqual(agentIssues(base, cut, [none]), [`cut list: the quote matches no rule of ${RESEARCHER}: ${none}`, `cut: ${RESEARCHER}: ${NO_FILE}`]);
  const several = `- ${IMPLEMENTER}: generic-quality: "Why:": the model knows it`;
  const found = agentIssues(base, base, [several]);
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0]!, /^cut list: the quote matches \d+ rules of agents\/implementer\.md: /);
  const short = `- ${IMPLEMENTER}: unprompted: "Explore the code": the model explores first`;
  const noExplore = edit(base, IMPLEMENTER, `- ${EXPLORE} ${EXPLORE_WHY}\n`, `- ${EXPLORE_WHY}\n`);
  assert.deepEqual(agentIssues(base, noExplore, [short]), [`cut list: the quote is shorter than the first 6 words: ${short}`, `cut: ${IMPLEMENTER}: ${EXPLORE}`]);
  const category = `- ${RESEARCHER}: obvious: "No file changed.": the invariant holds it`;
  assert.deepEqual(agentIssues(base, cut, [category]), [`cut list: unknown category obvious: ${category}`]);
  const file = `- agents/writer.md: thinking-verify: "No file changed.": the invariant holds it`;
  assert.deepEqual(agentIssues(base, cut, [file]), [`cut list: no 1702287 agent file or template agents/writer.md: ${file}`, `cut: ${RESEARCHER}: ${NO_FILE}`]);
  const form = `- ${RESEARCHER}: thinking-verify: No file changed.`;
  assert.deepEqual(agentIssues(base, cut, [form]), [`cut list: not in the form - <file>: <category>: "<opening words>": <reason>: ${form}`, `cut: ${RESEARCHER}: ${NO_FILE}`]);
  const kept = cutOf(RESEARCHER, NO_FILE, 'thinking-verify', 'the invariant holds it');
  assert.deepEqual(agentIssues(base, base, [kept]), [`cut-listed but kept: ${RESEARCHER}: ${NO_FILE}`]);
});

test('M-040.AC-02: the rule check finds a fenced Return example cut with no cut-list line', () => {
  const base = baseState();
  const block = '```\nanswer: <the answer, in 1-5 lines>\nsource: <URL or path> (<date or undated>): <what it shows>\nsource: …\nconfidence: high | medium | low: <reason>\nunknown: <what stays open, or none>\nnote: <optional: a related fact that changes the answer>\n```\n';
  assert.deepEqual(agentIssues(base, edit(base, RESEARCHER, block, ''), []), [`cut: ${RESEARCHER}: answer: <the answer, in 1-5 lines>`]);
});

const DOD_PASS = '- Each check of the invariants has a pass or fail line with its evidence.';
const CHECKER = agentPath('checker');

test('M-040.AC-02: the cite check passes a cut rule that cites a record with category enforced and a reason that names a CLI check or lint rule, and finds one with another category or reason', () => {
  const base = baseState();
  const line = (category: string, reason: string): string => `- ${IMPLEMENTER}: ${category}: "Commits follow the commit rules of \`<agents>\`, one": ${reason}`;
  assert.ok((base.get(IMPLEMENTER) ?? '').includes('`Refs: M-###.T-##`'), 'the base implementer lacks its Refs trailer line');
  const record = 'the M-034 record names it';
  const cited = `- ${IMPLEMENTER}: unprompted: "History: never rewrite a commit (no": ${record}`;
  assert.deepEqual(citeIssues(base, [cited]), [], 'a rule that cites no record outside code spans');
  for (const reason of ['the `commit-msg` hook checks the trailer', '`specstral check` refuses a commit without it', '`scripts/lint-prompts.ts` rule `history` keeps it']) {
    assert.deepEqual(citeIssues(base, [line('enforced', reason)]), [], reason);
  }
  const otherBase = edit(base, IMPLEMENTER, '- Commits follow the commit rules of `<agents>`, one per task or per AC', '- Commits follow the commit rules of `<agents>`, one per task or per AC (M-001 D-02)');
  const other = line('unprompted', 'the model writes trailers');
  assert.deepEqual(citeIssues(otherBase, [other]), [`cites a record, category unprompted, not enforced: ${other}`]);
  const noCheck = line('enforced', 'the model writes trailers');
  assert.deepEqual(citeIssues(otherBase, [noCheck]), [`cites a record, and its reason names no CLI check or lint rule: ${noCheck}`]);
  const unknownRule = line('enforced', '`scripts/lint-prompts.ts` rule `trailers` finds it');
  assert.deepEqual(citeIssues(otherBase, [unknownRule]), [`cites a record, and its reason names no CLI check or lint rule: ${unknownRule}`]);
  assert.deepEqual(citeIssues(base, [cutOf(CHECKER, DOD_PASS.slice(2), 'thinking-verify', 'it restates the run invariant')]), [], 'a Done when line that cites no record');
});

// The agent files are those of the M-040 close b623a1a (test/golden/m040-head/), not the working tree: later units change
// rules that M-040 did not cut, such as the commit rule of the implementer (Q-040).
test('M-040.AC-02: each rule of an agent file at 1702287 is still in its agent file, changed only in its pointers or by the scope and reason of AC-04, or is named in the cut list with its file, its category, and its reason', () => {
  assert.deepEqual(agentIssues(baseState(), closeState(), recordCutLines()), []);
});

test('M-040.AC-02: each cut rule of an agent file that cites a record names, as its reason, the CLI check or lint rule that now enforces it', () => {
  assert.deepEqual(citeIssues(baseState(), recordCutLines()), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-03, which is M-050.AC-07 now: what each agent file still holds, word for word except its pointers (the
// normalization above) and the agreed differences below, compared with
// its 1702287 file:
// - each heading line, as many times;
// - its `## Return` section: each line outside fences the same but its pointers, in the same order, and each fenced
//   block byte for byte;
// - each lint-equal line (the labelled lines of the equal-line rules of scripts/lint-prompts.ts, and the severity line
//   of rule `review-tables`): the same line, byte for byte;
// - each sentence of a confirmation rule: a sentence whose normalized words name a push, a deploy, a live
//   write, a live or external service, an edit of an AC test or an AC-test fix, `specstral set`, or `--no-verify`, as many times;
// - each sentence of a named stop or a stop to avoid: a sentence whose normalized words start with "stop", or hold
//   "stops to avoid" or "stop that work", as many times;
// - in `researcher`, `explorer`, and `implementer`, the scope, stop, and real-check lines (`architecture/
//   prompt-rules.md` `Readers` and `Agents`): the whole line, the same but its pointers. At 1702287 the implementer
//   holds all three; the researcher and the explorer hold scope lines (the request only, facts only, read-only) and no
//   line that names a stop or a real check.

const EQUAL_LABELS = ['- Major HOW choice:', '- App run:', '- Secrets:', '- Workspace:', '- Workspace writes:', '- Variants:', '- Dry run:', '- Search scope:', '- Line numbers:', '- Reads of an ad-hoc review:', '- History:', '- Confidence:'];
const isEqualLine = (line: string): boolean => EQUAL_LABELS.some((label) => line.startsWith(`${label} `)) || /^- .*Severity, one threshold each:/.test(line);
const CONFIRM = /\bpush\w*|\bdeploy\w*|\blive (?:write|writes|service)\b|\bexternal service\b|\bedit\w* (?:an |the |each )?ac tests?\b|\bac test fix\w*\b|\bspecstral set\b|\bno verify\b/;
const STOP = /^stop\b|\bstops to avoid\b|\bstop that work\b/;

// The scope, stop, and real-check lines, by the opening of their line at 1702287.
const READER_LINES: Record<string, string[]> = {
  implementer: ['- Deliver what the request asks.', '- Stop only when the checks pass,', '- Before you return, run the real checks'],
  researcher: ['- Answer only the question of the request.', '- Facts only:', '- Read-only:'],
  explorer: ['- Read only what the facts need:', '- Facts only:', '- Read-only:'],
};

const keptSentences = (p: Parsed): Unit[] => p.units.filter((u) => u.kind === 'sentence' && !u.label && (CONFIRM.test(u.words) || STOP.test(u.words)));
const headings = (p: Parsed): string[] => p.lines.filter((l) => /^#{1,6} /.test(l.line)).map((l) => l.line.trim());

function returnSection(text: string): { lines: string[]; fences: string[] } {
  const section = /^## Return\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(body(text))?.[1] ?? '';
  const lines: string[] = [];
  const fences: string[] = [];
  let fence: string[] | undefined;
  for (const line of section.split('\n')) {
    if (FENCE.test(line)) {
      if (fence) {
        fences.push([...fence, line].join('\n'));
        fence = undefined;
      } else fence = [line];
    } else if (fence) fence.push(line);
    else if (normalize(line) !== '') lines.push(normalize(line));
  }
  return { lines, fences };
}

const readerLines = (agent: string, text: string): Array<{ opening: string; line?: string }> => (READER_LINES[agent] ?? []).map((opening) => ({ opening, line: body(text).split('\n').find((l) => l.startsWith(opening)) }));

// What an agent file lost, compared with its base file.
function keepIssues(agent: string, baseText: string, headText: string): string[] {
  const file = agentPath(agent);
  const [base, head] = [parse(file, baseText), parse(file, headText)];
  const issues: string[] = [];
  const headHeads = counts(headings(head).map(normalize));
  for (const [h, n] of counts(headings(base).map(normalize))) if ((headHeads.get(h) ?? 0) < n) issues.push(`${agent}: heading: ${h}`);
  const [wasReturn, nowReturn] = [returnSection(baseText), returnSection(headText)];
  if (wasReturn.lines.join('\n') !== nowReturn.lines.join('\n') || wasReturn.fences.join('\n') !== nowReturn.fences.join('\n')) issues.push(`${agent}: ## Return format`);
  const headLines = head.lines.map((l) => l.line);
  for (const line of base.lines.map((l) => l.line).filter(isEqualLine)) if (!headLines.includes(line)) issues.push(`${agent}: lint-equal line: ${line.slice(0, 60)}`);
  const headKeys = counts(head.units.map((u) => u.key));
  const baseKept = keptSentences(base);
  for (const [key, n] of counts(baseKept.map((u) => u.key))) if ((headKeys.get(key) ?? 0) < n) issues.push(`${agent}: kept sentence: ${baseKept.find((u) => u.key === key)!.sentence}`);
  for (const { opening, line } of readerLines(agent, baseText)) {
    if (line === undefined) issues.push(`${agent}: no base line opens with ${opening}`);
    else if (!headLines.some((l) => normalize(l) === normalize(line))) issues.push(`${agent}: scope, stop, or real-check line: ${opening}`);
  }
  return issues;
}

test('M-050.AC-07: the keep check passes each 1702287 agent file against itself and a pointer-only change, and finds the scope, stop, and real-check lines of implementer, researcher, and explorer', () => {
  const base = baseState();
  for (const a of AGENTS) assert.deepEqual(keepIssues(a, base.get(agentPath(a))!, base.get(agentPath(a))!), [], a);
  for (const a of Object.keys(READER_LINES)) assert.ok(readerLines(a, base.get(agentPath(a))!).every((r) => r.line !== undefined), `${a}: a scope, stop, or real-check line is missing at the base`);
  const impl = base.get(IMPLEMENTER)!;
  const pointed = impl.replace('of `<testing>` and `<constitution>`. A task:', 'of `<testing>` and `<constitution>` (`build-rules.md` `## Invariants`). A task:');
  assert.notEqual(pointed, impl);
  assert.deepEqual(keepIssues('implementer', impl, pointed), []);
  const kept = keptSentences(parse(IMPLEMENTER, impl)).map((u) => u.sentence);
  for (const sentence of ['Never push.', 'Never edit an AC test (the files of `<ac_tests>`).', 'Never run `specstral set`, and never edit or stage `.specstral/` files (temporary files in `.specstral/.local/tmp/` are allowed).', 'Never use `--no-verify`, and never hard-code values to pass tests.', 'Stops to avoid: a plan, a question, or an offer to continue at the end of the run.', 'Stop that work and report the exact command.']) {
    assert.ok(kept.includes(sentence), `not kept: ${sentence}`);
  }
  assert.ok(kept.some((s) => s.startsWith('Never run a write to a live external service:')), 'the live-write rule is not kept');
  const explorer = keptSentences(parse(agentPath('explorer'), base.get(agentPath('explorer'))!)).map((u) => u.sentence);
  assert.ok(!explorer.some((s) => s.startsWith('Failure modes to avoid there:')), 'a sentence with "merges" is no confirmation rule');
});

test('M-050.AC-07: the keep check finds a lost heading, Return line, Return example, lint-equal line, confirmation sentence, stop, and scope, stop, or real-check line', () => {
  const base = baseState();
  const agent = (name: string): string => base.get(agentPath(name))!;
  const change = (name: string, from: string, to: string): string[] => {
    assert.ok(agent(name).includes(from), `the base ${name} lacks: ${from}`);
    return keepIssues(name, agent(name), agent(name).replace(from, to));
  };
  assert.deepEqual(change('researcher', '## Done when\n', '## Done\n'), ['researcher: heading: done when']);
  assert.deepEqual(change('researcher', 'At most ~15 lines:\n', ''), ['researcher: ## Return format']);
  assert.deepEqual(change('researcher', 'unknown: <what stays open, or none>\n', 'unknown: <what stays open>\n'), ['researcher: ## Return format']);
  assert.deepEqual(change('explorer', 'For example: `fact: commands: the test command is npm test — package.json scripts.test`.', 'For example: `fact: commands: npm test — package.json`.'), ['explorer: ## Return format']);
  const search = agent('researcher').split('\n').find((l) => l.startsWith('- Search scope: '))!;
  assert.deepEqual(change('researcher', search, `${search} Changed.`), [`researcher: lint-equal line: ${search.slice(0, 60)}`]);
  const severity = agent('reviewer').split('\n').find((l) => /^- .*Severity, one threshold each:/.test(l))!;
  assert.deepEqual(change('reviewer', severity, severity.replace('Critical', 'Blocker')), [`reviewer: lint-equal line: ${severity.slice(0, 60)}`]);
  assert.deepEqual(change('implementer', '- Never push. Why: the session pushes the branch after verify.\n', ''), ['implementer: kept sentence: Never push.', 'implementer: kept sentence: Why: the session pushes the branch after verify.']);
  const noVerify = change('implementer', '- Never use `--no-verify`, and never hard-code values to pass tests. Why: a hard-coded pass hides a missing behavior.\n', '- Why: a hard-coded pass hides a missing behavior.\n');
  assert.deepEqual(noVerify, ['implementer: kept sentence: Never use `--no-verify`, and never hard-code values to pass tests.']);
  const stops = change('implementer', ' Stops to avoid: a plan, a question, or an offer to continue at the end of the run.', '');
  assert.deepEqual(stops, ['implementer: kept sentence: Stops to avoid: a plan, a question, or an offer to continue at the end of the run.', 'implementer: scope, stop, or real-check line: - Stop only when the checks pass,']);
  assert.deepEqual(change('researcher', '- Answer only the question of the request. A related fact that changes the answer goes in one `note:` line.', '- Answer only the question of the request.'), ['researcher: scope, stop, or real-check line: - Answer only the question of the request.']);
  assert.deepEqual(change('explorer', '- Read only what the facts need: search with Grep and Glob', '- Read what the facts need: search with Grep and Glob'), ['explorer: scope, stop, or real-check line: - Read only what the facts need:']);
  assert.deepEqual(change('implementer', 'Before you return, run the real checks (tests, lint, type check, build)', 'Before you return, run the checks (tests, lint, type check, build)'), ['implementer: scope, stop, or real-check line: - Before you return, run the real checks']);
});

const SAVE_RESULT = 'When the brief names `specstral result add`, save your result by the reference file that the brief names, and return only the line that the command prints; this save is the one exception to the read-only rule.';

const TEMP = 'mktemp -d "${TMPDIR:-/tmp}/specstral.XXXXXX"';
const OLD_VARIANTS = "- Variants: a run that your other rules allow and that needs a changed version of the code only to watch a test fail or pass, then dropped (a probe: a patch or fix tried against a reproduction test, a change that breaks code to prove a test goes red, a mutation run; a mutation tool's run is one version, in one worktree, and the tool undoes its own mutants there) runs each version in its own fresh temporary worktree: a new one per version, the unchanged version that the run compares with included; never a copy of the project (`cp`, `git archive`), and never the project tree. Add it at the commit and in the form that your other rules give for that repo (the project, the client repo in workspace mode, or the clone of a `run folder:`), else with `git worktree add --detach <temp dir> HEAD`, its `<temp dir>` from `mktemp -d` (an exception to any temporary-file folder of your rules); link or install the dependencies there, and copy in only the uncommitted files that the run needs (the test writer's new tests, the implementer's uncommitted code). Never put a changed file back in place, in any tree: no `git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard`, nor `git checkout <rev> <file>` or `git checkout .`; undo an edit of your own in the project tree with an edit. Remove each worktree when its run ends, before you return, with `git worktree remove --force <temp dir>` in that repo's form. This line allows no run of its own: a request that says `read only, run nothing` makes no version, and your own work toward the request in the project tree (the test writer's test files, the implementer's code, an attempt later edited away included) is no version. Why: a command that puts a file back matches a user's ask rule and stops an unattended run, and a fresh worktree needs no undo.";
const VARIANTS = "- Variants: a run that your other rules allow and that needs a changed version of the code only to watch a test fail or pass, then dropped (a fix tried against a reproduction test, a change that breaks code to prove a test goes red, a mutation run: one version, whose tool undoes its own mutants) runs each version, also the unchanged one, in its own fresh temporary worktree; never in a copy of the project (`cp`, `git archive`) or in place. Add it at the commit and in the form that your other rules give. For the project: `git worktree add --detach .specstral/.local/tmp/<unique name> HEAD`, plain, from the project root (a sandbox blocks absolute paths, `..`, `cd`, `-C`, `-c`, pipes, and redirects), also when you are read-only. For another repo (the client's, a clone): `<temp dir>` from `mktemp -d \"${TMPDIR:-/tmp}/specstral.XXXXXX\"`. Link or install the dependencies there, and copy in only the uncommitted files that the run needs. Never put a changed file back in place, in any tree: no `git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard`, nor `git checkout <rev> <file>` or `git checkout .`; undo an edit of your own in the project tree with an edit. Remove each worktree when its run ends with `git worktree remove --force <its path>`, in that repo's form. A test or lint run in the project tree leaves out `.specstral/.local/` when its tool reads dot folders (Jest, Vitest, ESLint). This line allows no run of its own: a request that says `read only, run nothing` makes no version, and your own work toward the request in the project tree (test files, code, an attempt later edited away) is no version. Why: a command that puts a file back matches a user's ask rule and stops an unattended run.";

// The kept sentences and the template example that a later unit replaced, as they read now: the AC-03 and AC-05 checks
// of the working tree compare with the 1702287 base in which only these are changed. Q-047.AC-01: a fix of a wrong AC
// test is no gate-3 question.
const REPLACED: Array<[file: string, from: string, to: string]> = [
  [IMPLEMENTER, 'and every AC-test fix is a gate-3 question for the user.', 'and a fix of one needs a new approval, which the session makes.'],
  [agentPath('test-writer'), "(after the user's yes and the new approval)", '(after the new approval)'],
  [agentPath('test-writer'), 'Why: every AC-test fix is a gate-3 question.', 'Why: the AC tests define done, so the session judges each fix first.'],
  [templatePath('report'), 'AC-02 says exit code 1, but the AC test expects 2. Which one is right?', 'AC-02 asks for a sorted list, but the data has no dates. Drop the sorting?'],
  // Q-047 D-12: the example of an amendment ends with its mark.
  [templatePath('milestone-spec'), '- D-03: AC-02 also covers an empty list.', '- D-03: AC-02 also covers an empty list (no question asked: a missing case; not taken: none)'],
  [templatePath('quick'), '- D-02: AC-01 also covers the print view.', '- D-02: AC-01 also covers the print view (no question asked: a missing case; not taken: none)'],
  // Q-049.AC-02: a major HOW choice is a decision row also with only one sensible option.
  [templatePath('milestone-spec'), 'Only decisions with a real alternative.', 'Each major HOW choice that no project file answers, also one with only one sensible option; another decision only with a real alternative.'],
  [templatePath('quick'), 'Only decisions with a real alternative.', 'Each major HOW choice that no project file answers, also one with only one sensible option; another decision only with a real alternative.'],
  [templatePath('report'), 'Build-time decisions, only with a real alternative, in', 'Build-time decisions: each departure from a spec D-##, each major HOW choice that the user answered, and another one only with a real alternative, in'],
  // M-048 D-07: a reviewer or verifier saves its result when its brief names the command; its form stays.
  [agentPath('reviewer'), '## Return\n\n', `## Return\n\n${SAVE_RESULT}\n\n`],
  [agentPath('verifier'), '## Return\n\n', `## Return\n\n${SAVE_RESULT}\n\n`],
  // The temporary paths work in the Bash sandbox of Claude Code (.specstral/architecture/principles.md ## Safety): a worktree
  // of the project by a relative path in the gitignored folder, and mktemp with a template in TMPDIR.
  ...['checker', 'implementer', 'reviewer', 'test-writer', 'verifier'].flatMap((a): Array<[string, string, string]> => [
    [agentPath(a), OLD_VARIANTS, VARIANTS],
    [agentPath(a), 't=$(mktemp -d) &&', `t=$(${TEMP}) &&`],
  ]),
  ...['implementer', 'test-writer'].map((a): [string, string, string] => [agentPath(a), 'a temporary worktree or home: `mktemp -d`', `a temporary home: \`${TEMP}\``]),
  [templatePath('agents-block'), '<!-- specstral:block 2 -->', '<!-- specstral:block 3 -->'],
];
// M-050 D-02: the check lines of the implementer's example, which stand in place of its one line `checks:`.
const CHECKS_LINE = 'checks: npm test: 4 passed, 2 failing (M-001.AC-01, M-001.AC-03: list is T-02); npm run lint: clean';
const CHECK_LINES = /(?<=\n)(?:(?:pass|fail|later): [^\n]*\n)+/;
// M-050 D-01: the one sentence of these agent files that names the command, as the reviewer has it. Its words are free.
const SAVE_SENTENCE = /(?:^|(?<= ))When [^\n]*?`specstral result add`[^\n]*?\.(?=\s)/m;
const SAVING = ['implementer', 'test-writer', 'checker'];
const returnText = (text: string): string => /^## Return\n[\s\S]*?(?=^## )/m.exec(text)![0];

// M-052.AC-02: the code map part of the explorer's ## Return, and its sentence on the command. The part starts at the
// first paragraph that names the code map, and ends before the next paragraph of the 1702287 file.
const CODE_MAP = /\bcode[ _]map\b/i;
// The texts between blank lines; a fenced block is a part of one text.
function paragraphs(section: string): string[] {
  const out: string[][] = [[]];
  let fenced = false;
  for (const line of section.split('\n')) {
    if (FENCE.test(line)) fenced = !fenced;
    if (line === '' && !fenced) out.push([]);
    else out.at(-1)!.push(line);
  }
  return out.filter((p) => p.length > 0).map((p) => p.join('\n'));
}
function withoutCodeMap(text: string): string {
  const section = returnText(text);
  const base = new Set(paragraphs(returnText(baseState().get(agentPath('explorer'))!)));
  let inMap = false;
  const kept = paragraphs(section).filter((p) => {
    inMap = base.has(p) ? false : inMap || CODE_MAP.test(p);
    return !inMap;
  });
  return text.replace(section, () => `${kept.join('\n\n').replace(SAVE_SENTENCE, '')}\n\n`);
}

// The explorer file without its new text on the code map (M-052 D-16), for its size. An old line that got a clause on it
// loses only that clause, which starts after a comma or a semicolon; a line that still names the code map is new.
const CLAUSE = /[,;] [^.,;]*\bcode[ _]map\b[^.;]*(?=[.;])/gi;
function oldText(text: string): string {
  const start = (line: string) => line.split(' ').slice(0, 3).join(' ');
  const old = new Set(baseState().get(agentPath('explorer'))!.split('\n').filter((l) => l !== '').map(start));
  return withoutCodeMap(text).split('\n').flatMap((line) => {
    const left = CODE_MAP.test(line) ? line.replace(CLAUSE, '') : line;
    if (!CODE_MAP.test(left)) return [left];
    assert.ok(!old.has(start(line)), `an old line has text on the code map that is no clause of its own: ${line.slice(0, 80)}`);
    return [];
  }).join('\n');
}

test('Q-036.AC-04: the size of the explorer leaves out only the new text on the code map, and an old line that got a clause on it still counts', () => {
  const base = baseState().get(agentPath('explorer'))!;
  const fact = 'Read a Markdown or text doc only when the request names it.';
  const changed = base.replace(fact, `${fact.slice(0, -1)}; a code map brief names the docs to read.`).replace('\n## Invariants\n', '\nA build also asks for a code map, with its files, first.\n\n## Invariants\n');
  assert.ok(changed.includes('; a code map brief') && changed.includes('A build also'));
  assert.equal(budget.tokens(chars(oldText(changed))), budget.tokens(chars(oldText(base)) + 1));
  assert.ok(oldText(changed).includes(fact));
  assert.throws(() => oldText(base.replace(fact, 'Read a doc of the code map only when the request names it.')), /no clause of its own/);
});

// The agent file without these agreed differences in its ## Return.
function withoutSaving(agent: string, text: string): string {
  if (agent === 'explorer') return withoutCodeMap(text);
  if (!SAVING.includes(agent)) return text;
  const section = returnText(text);
  const checks = agent === 'implementer' ? section.replace(CHECK_LINES, () => `${CHECKS_LINE}\n`) : section;
  return text.replace(section, () => checks.replace(SAVE_SENTENCE, ''));
}

const replacedBase = (): State => REPLACED.reduce((state, [file, from, to]) => edit(state, file, from, to), baseState());

test('M-050.AC-07: each agent file still holds its section headings, its ## Return format, each lint-equal line, each confirmation rule, each named stop and stop to avoid, and, in researcher, explorer, and implementer, the scope, stop, and real-check lines, word for word except its pointers, compared with 1702287', () => {
  const [base, head] = [replacedBase(), headState()];
  assert.deepEqual(AGENTS.flatMap((a) => keepIssues(a, base.get(agentPath(a))!, withoutSaving(a, head.get(agentPath(a)) ?? ''))), []);
});

test('M-050.AC-07: the keep check takes the new check lines and the sentence on the command as the agreed differences, and still finds each other change of the ## Return of an implementer', () => {
  const base = replacedBase().get(IMPLEMENTER)!;
  const changed = base
    .replace(`${CHECKS_LINE}\n`, 'pass: npm run lint: clean\nfail: npm run size: 12 kB, at most 10 kB\nlater: M-001.AC-03: list is T-02\n')
    .replace('## Return\n\n', '## Return\n\nWhen the brief names `specstral result add`, save your result with it, by the file that the brief names.\n\n');
  const issues = (text: string) => keepIssues('implementer', base, withoutSaving('implementer', text));
  assert.notEqual(changed, base);
  assert.deepEqual(issues(changed), []);
  for (const [from, to] of [['live writes: none\n', ''], ['open: none\n', 'open: nothing\n'], ['`open:` names each item of the request that is not delivered, or `none`. ', ''], ['later: M-001.AC-03', 'later tests: M-001.AC-03']] as const) {
    assert.ok(changed.includes(from), from);
    assert.deepEqual(issues(changed.replace(from, to)), ['implementer: ## Return format'], from);
  }
});

test('M-050.AC-07: the keep check takes the code map part of the explorer and its sentence on the command as agreed differences (M-052.AC-02), and still finds each other change of its ## Return', () => {
  const file = agentPath('explorer');
  const base = replacedBase().get(file)!;
  const part = 'A `<code_map_request>`: the code map, in this form:\n\n```\nfiles: src/store.ts: save writes the file\nmap: the store holds the items\n```\n\nEach field takes `none`.\n\n';
  const issues = (text: string) => keepIssues('explorer', base, withoutSaving('explorer', text));
  const recon = 'A `<recon>` request: one line per area of the scope';
  const changed = base.replace('## Return\n\n', `## Return\n\n${SAVE_RESULT}\n\n`).replace(recon, () => part + recon);
  assert.ok(changed.includes(part) && changed.includes(SAVE_RESULT));
  assert.deepEqual(issues(base), []);
  assert.deepEqual(issues(changed), []);
  assert.deepEqual(issues(base.replace('\n## Done when\n', () => `\n${part}## Done when\n`)), [], 'the part at the end');
  for (const [from, to] of [['unknown: <group>: <what no file shows>\n', ''], ['No findings.', ''], [recon, 'A `<recon>` request: the areas'], ['One line per fact', 'A line per fact']] as const) {
    assert.ok(changed.includes(from), from);
    assert.deepEqual(issues(changed.replace(from, to)), ['explorer: ## Return format'], from);
  }
});

test('M-050.AC-07: the ## Return of the implementer asks for one pass: or fail: line per check and one later: line, in place of the line checks:', () => {
  const section = returnText(readFileSync(join(PLUGIN, IMPLEMENTER), 'utf8'));
  assert.doesNotMatch(section, /\bchecks:/);
  const lines = (CHECK_LINES.exec(section)?.[0] ?? '').trimEnd().split('\n');
  const of = (field: string) => lines.filter((l) => l.startsWith(`${field}: `));
  assert.ok(of('pass').length > 0 && of('fail').length > 0, section);
  for (const line of [...of('pass'), ...of('fail')]) assert.match(line, /^(?:pass|fail): \S.*?: \S/);
  assert.equal(of('later').length, 1, section);
  assert.match(of('later')[0]!, /^later: M-\d{3}\.AC-\d{2}(?:, M-\d{3}\.AC-\d{2})*: \S/);
});

test('M-050.AC-08: the implementer file gives the reason of the rule on the names of new files, and of the rule on comments', () => {
  const lines = readFileSync(join(PLUGIN, IMPLEMENTER), 'utf8').split('\n');
  for (const [rule, found] of [['the names of new files', (l: string) => /^- .*\bnew files?\b.*\barea and behavior\b/.test(l)], ['comments', (l: string) => l.startsWith('- Comments: ')]] as const) {
    const [line = '', ...more] = lines.filter(found);
    assert.ok(line !== '' && more.length === 0, `${1 + more.length} lines on ${rule}`);
    assert.match(line, /\bWhy: \w+(?: \S+){2,}/, `no reason: ${line}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// AC-04: each line of an agent file that holds "never" (any case, as a word; outside fences and the frontmatter), and
// each guiding comment of a template whose rules (the text before its example) hold "never", names its reason and its
// scope, unless AC-03 keeps the line word for word: a lint-equal line, a heading, a line of the `## Return` section, a
// scope, stop, or real-check line, or a line whose "never" sentences are each a kept sentence of keepIssues. An
// example of a template comment is a sample of the filled file, no rule (AC-05 keeps it as it is).
// - The reason: the line holds a `Why`, a `because` clause, a `since` clause, or a `so` clause (`so that`, or `so`
//   after a comma or semicolon); or its item, or an item that holds it, has a `Why:` sentence.
// - The scope: the test checks only that each sentence that holds "never" names more than its act: at least 4 words,
//   a code span counted as one (so "Never push." fails, "Never push the default branch." passes); the review judges
//   whether those words name where or when the rule holds.

const REASON = /\bWhy\b|\bbecause\b|\bsince\b|\bso that\b|[,;]\s+so\b/i;
const wordCount = (sentence: string): number => (sentence.replace(/`[^`]*`/g, ' x ').match(/[\p{L}\p{N}_]+/gu) ?? []).length;

function neverIssues(base: State, head: State): string[] {
  const issues: string[] = [];
  for (const [file, text] of head) {
    if (file.startsWith('templates/')) {
      for (const c of comments(file, text)) {
        const said = commentSentences(c).filter((s) => NEVER.test(s));
        if (said.length === 0) continue;
        if (!REASON.test(c.rules)) issues.push(`no reason: ${file}: ${c.rules.slice(0, 100)}`);
        for (const s of said) if (wordCount(s) < 4) issues.push(`no scope: ${file}: ${s}`);
      }
      continue;
    }
    const parsed = parse(file, text);
    const agent = file.slice('agents/'.length, -'.md'.length);
    const baseText = base.get(file);
    const baseParsed = baseText === undefined ? undefined : parse(file, baseText);
    const keptKeys = new Set(baseParsed ? keptSentences(baseParsed).map((u) => u.key) : []);
    const readers = new Set(baseText === undefined ? [] : readerLines(agent, baseText).flatMap((r) => (r.line === undefined ? [] : [normalize(r.line)])));
    for (const { line, item, parents, section } of parsed.lines) {
      if (!NEVER.test(line) || /^#{1,6} /.test(line) || section === 'Return') continue;
      const trimmed = line.trim();
      const listed = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(trimmed);
      const said = sentences(listed ? (listed[1] ?? '') : trimmed).filter((s) => NEVER.test(s));
      if (isEqualLine(line) || readers.has(normalize(line))) continue;
      if (baseParsed && said.every((s) => keptKeys.has(`s ${normalize(s)}`))) continue;
      const whyItems = item ? [item, ...parents] : [];
      if (!REASON.test(line) && !whyItems.some((i) => own(i).some((u) => u.why))) issues.push(`no reason: ${file}: ${trimmed.slice(0, 100)}`);
      for (const s of said) if (wordCount(s) < 4) issues.push(`no scope: ${file}: ${s}`);
    }
  }
  return issues;
}

const agentState = (text: string): State => new Map([['agents/demo.md', `# Demo\n\n## Invariants\n\n${text}`]]);
const templateState = (text: string): State => new Map([['templates/demo.md', `# Demo\n\n${text}`]]);

test('M-040.AC-04: the never check passes a "never" line or template comment with its scope and a reason in the line or in its item\'s Why', () => {
  const none = new Map<string, string>();
  for (const text of [
    '- Never push the unit branch. Why: the session pushes it after verify.\n',
    '- Never push the unit branch, because the session pushes it after verify.\n',
    '- Never push the unit branch, so the session pushes it after verify.\n',
    '- The pushes:\n  - Never push the unit branch.\n  - Commit each task.\n  Why: the session pushes after verify.\n',
  ]) assert.deepEqual(neverIssues(none, agentState(text)), [], text);
  for (const text of [
    '<!-- Cap: 12,000 chars (≈ 150 lines). The current state only: rewrite a line when it changes, never append history to it, because a reader wants the current state. -->\n',
    '## Flow\n\n<!-- How the screens talk. Example: - The action is "Save" on every screen, never "Add". -->\n',
  ]) assert.deepEqual(neverIssues(none, templateState(text)), [], text);
});

test('M-040.AC-04: the never check finds a "never" line or template comment with no reason or no scope, and leaves out a line that AC-03 keeps word for word', () => {
  const none = new Map<string, string>();
  assert.deepEqual(neverIssues(none, agentState('- Never push the unit branch.\n')), ['no reason: agents/demo.md: - Never push the unit branch.']);
  assert.deepEqual(neverIssues(none, agentState('- Never push. Why: the session pushes after verify.\n')), ['no scope: agents/demo.md: Never push.']);
  const comment = '<!-- Cap: 8,000 chars (≈ 100 lines). Never drop facts to fit: link to another file. -->\n';
  assert.deepEqual(neverIssues(none, templateState(comment)), ['no reason: templates/demo.md: Cap: 8,000 chars (≈ 100 lines). Never drop facts to fit: link to another file.']);
  assert.deepEqual(neverIssues(none, templateState('<!-- Never drop. Why: a link keeps the facts. -->\n')), ['no scope: templates/demo.md: Never drop.']);
  const base = baseState();
  const impl = base.get(IMPLEMENTER)!;
  assert.ok(impl.includes('- Never push. Why: the session pushes the branch after verify.\n'));
  assert.deepEqual(neverIssues(base, new Map([[IMPLEMENTER, impl]])).filter((i) => i.includes('Never push.')), [], 'the kept "Never push." of the implementer');
  assert.deepEqual(neverIssues(base, new Map([[IMPLEMENTER, impl.replace('- Never push. Why:', '- Never stage. Why:')]])), [...neverIssues(base, new Map([[IMPLEMENTER, impl]])), `no scope: ${IMPLEMENTER}: Never stage.`]);
  for (const a of AGENTS) {
    const text = base.get(agentPath(a))!;
    const equal = text.split('\n').filter(isEqualLine).filter((l) => NEVER.test(l));
    assert.ok(equal.length > 0, `${a}: no lint-equal line with "never"`);
    for (const line of equal) assert.ok(!neverIssues(base, new Map([[agentPath(a), text]])).some((i) => i.includes(line.trim().slice(0, 100))), `${a}: a lint-equal line counts`);
  }
});

test('M-040.AC-04: each line of an agent file or a template comment that holds "never" names its scope and its reason in the same line or in that item\'s Why, except a line that AC-03 keeps word for word', () => {
  assert.deepEqual(neverIssues(baseState(), headState()), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-05: each guiding comment of a template at 1702287 is still at its place (its section, and its order among the
// comments of that section), and still holds, the same but its pointers:
// - what its section is for: the first sentence of a section comment, or of a file-top comment the first sentence
//   after its cap sentence (when the cap sentence holds only the cap);
// - its example: the text from its first `Example:` or `Example row:` to its end, byte for byte but its whitespace;
// - its row limit: each sentence that holds `up to`, `at most`, `max`, or `~<number>`;
// - a file-top comment: its size cap, the sentence that opens with `Cap:` or `No cap`.
// Each other sentence of its rules is still in a comment of its template (or grew into a sentence with its scope and
// reason, as in AC-02), or is named by a cut-list line whose reason names the skill (`/specstral:<command>`, the
// `<command>` skill, `skills/<command>/SKILL.md`, or a plugin reference file `references/<file>.md`) or the
// `specstral check` rule that holds it. The `<!-- specstral:… -->` markers of `agents-block.md` are the same lines in
// the same order.

const ROW_LIMIT = /\bup to\b|\bat most\b|\bmax\b|~\s?\d/i;
const COMMANDS = readdirSync(join(PLUGIN, 'skills')).filter((s) => existsSync(join(PLUGIN, 'skills', s, 'SKILL.md')));
const REFERENCES = readDir(join(PLUGIN, 'references'));
const isCapSentence = (s: string): boolean => /^(?:cap|no cap)\b/.test(normalize(s));
const onlyCap = (s: string): boolean => /^(?:cap(?: \d+)+ chars(?: \d+)+ lines|no cap)$/.test(normalize(s));

// The contract sentences of a comment: its size cap, what its section is for, and its row limits.
function contract(c: Comment): Array<{ part: string; sentence: string }> {
  const said = commentSentences(c);
  const parts: Array<{ part: string; sentence: string }> = [];
  let purpose = 0;
  if (c.top && said[0] !== undefined && isCapSentence(said[0])) {
    parts.push({ part: 'cap', sentence: said[0] });
    purpose = onlyCap(said[0]) ? 1 : -1;
  }
  if (purpose >= 0 && said[purpose] !== undefined) parts.push({ part: 'purpose', sentence: said[purpose]! });
  for (const s of said) if (ROW_LIMIT.test(s) && !parts.some((p) => p.sentence === s)) parts.push({ part: 'row limit', sentence: s });
  return parts;
}

function namesHolder(reason: string): boolean {
  if (/\bspecstral check\b/.test(reason)) return true;
  if (COMMANDS.some((c) => new RegExp(`/specstral:${c}\\b|\\bskills/${c}/SKILL\\.md\\b|\`${c}\` skill\\b|\\b${c} skill\\b`).test(reason))) return true;
  return REFERENCES.some((r) => reason.includes(`references/${r}`));
}

const markers = (text: string): string[] => text.replaceAll('\r\n', '\n').split('\n').filter((l) => MARKER.test(l.trim()));
const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();

function commentIssues(base: State, head: State, lines: string[]): string[] {
  const parsed = new Map([...base].map(([file, text]) => [file, parseAny(file, text)] as [string, Parsed]));
  const templateLines = lines.filter(isTemplateLine);
  const { named, issues } = readCuts(parsed, templateLines);
  for (const cut of named.values()) if (!namesHolder(cut.reason)) issues.push(`cut list: the reason names no skill or specstral check rule that holds it: ${cut.line}`);
  const files = TEMPLATES.map(templatePath);
  for (const file of files) {
    const now = new Map(comments(file, head.get(file) ?? '').map((c) => [c.place, c]));
    for (const c of comments(file, base.get(file) ?? '')) {
      const here = now.get(c.place);
      if (!here) {
        issues.push(`comment gone: ${file}: ${c.place}`);
        continue;
      }
      const keys = new Set(commentSentences(here).map(normalize));
      for (const { part, sentence } of contract(c)) if (!keys.has(normalize(sentence))) issues.push(`${part}: ${file}: ${c.place}: ${sentence}`);
      if (squash(c.example) !== squash(here.example)) issues.push(`example: ${file}: ${c.place}`);
    }
  }
  issues.push(...lostRules(parsed, head, named, files));
  const block = templatePath('agents-block');
  if (markers(base.get(block) ?? '').join('\n') !== markers(head.get(block) ?? '').join('\n')) issues.push(`markers: ${block}`);
  return issues;
}

const SPEC = templatePath('milestone-spec');
const DESIGN = templatePath('design');

test('M-040.AC-05: the comment check finds the 91 guiding comments of the 17 templates at 1702287, with a cap in each file-top comment, and passes the base against itself', () => {
  const base = baseState();
  const all91 = TEMPLATES.flatMap((t) => comments(templatePath(t), base.get(templatePath(t))!));
  assert.equal(all91.length, 91);
  assert.equal(comments(templatePath('agents-block'), base.get(templatePath('agents-block'))!).length, 0);
  assert.equal(markers(base.get(templatePath('agents-block'))!).length, 3);
  const tops = all91.filter((c) => c.top);
  assert.deepEqual(tops.filter((c) => !contract(c).some((p) => p.part === 'cap')).map((c) => c.file), [], 'a file-top comment without its cap');
  assert.deepEqual(all91.filter((c) => !contract(c).some((p) => p.part === 'purpose') && !(c.top && !onlyCap(commentSentences(c)[0] ?? ''))).map((c) => `${c.file} ${c.place}`), [], 'a comment without its purpose sentence');
  assert.deepEqual(commentIssues(base, base, []), []);
});

test('M-040.AC-05: the comment check finds a lost purpose, example, row limit, cap, whole comment, and marker, and a cut sentence with no cut-list line', () => {
  const base = baseState();
  const change = (file: string, from: string, to: string): string[] => commentIssues(base, edit(base, file, from, to), []);
  assert.deepEqual(change(SPEC, '<!-- What this milestone delivers. Example:', '<!-- Example:'), [`purpose: ${SPEC}: Scope#0: What this milestone delivers.`, `cut: ${SPEC}: What this milestone delivers.`]);
  assert.deepEqual(change(SPEC, 'Example: - Tags: the next milestone.', 'Example: - Tags: later.'), [`example: ${SPEC}: Out of scope#0`]);
  assert.deepEqual(change(SPEC, ' One row each, up to ~400 chars.', ''), [`row limit: ${SPEC}: Decisions#0: One row each, up to ~400 chars.`, `cut: ${SPEC}: One row each, up to ~400 chars.`]);
  assert.deepEqual(change(SPEC, 'Cap: 30,000 chars (≈ 375 lines). ', ''), [`cap: ${SPEC}: (top)#0: Cap: 30,000 chars (≈ 375 lines).`, `cut: ${SPEC}: Cap: 30,000 chars (≈ 375 lines).`]);
  assert.deepEqual(change(SPEC, '<!-- Approved changes after approval. Example: - D-03: AC-02 also covers an empty list. -->', ''), [`comment gone: ${SPEC}: Amendments#0`, `cut: ${SPEC}: Approved changes after approval.`]);
  assert.deepEqual(change(SPEC, ' Remove the section when no question is open.', ''), [`cut: ${SPEC}: Remove the section when no question is open.`]);
  const glossary = templatePath('glossary');
  assert.deepEqual(change(glossary, '**Bookmark**: a saved link with a title and optional tags. _Avoid_: favorite, link.', '**Bookmark**: a saved link.'), [`example: ${glossary}: (top)#0`]);
  const block = templatePath('agents-block');
  assert.deepEqual(change(block, '<!-- specstral:block 2 -->', '<!-- specstral:block 3 -->'), [`markers: ${block}`]);
  assert.deepEqual(change(SPEC, 'Example: - AC-01: `list` prints', 'Example: - AC-01: `list` prints\n'), [], 'a whitespace change of an example');
});

test('M-040.AC-05: the comment check passes a sentence cut with a cut-list line that names the skill or specstral check rule that holds it, and finds a cut-list line whose reason names neither', () => {
  const base = baseState();
  const sentence = 'Remove the section when no question is open.';
  const cut = edit(base, SPEC, ` ${sentence}`, '');
  for (const reason of ['the `define` skill removes an empty section', '`specstral check` refuses an empty section', 'references/close.md removes empty sections', 'skills/define/SKILL.md holds it', '/specstral:define holds it']) {
    assert.deepEqual(commentIssues(base, cut, [cutOf(SPEC, sentence, 'enforced', reason)]), [], reason);
  }
  const vague = cutOf(SPEC, sentence, 'generic-quality', 'the model knows it');
  assert.deepEqual(commentIssues(base, cut, [vague]), [`cut list: the reason names no skill or specstral check rule that holds it: ${vague}`]);
  const kept = cutOf(SPEC, sentence, 'enforced', '`specstral check` refuses it');
  assert.deepEqual(commentIssues(base, base, [kept]), [`cut-listed but kept: ${SPEC}: ${sentence}`]);
  const never = 'Never copy a token value here: the token file holds the values, and two copies drift.';
  assert.ok(base.get(DESIGN)!.includes(never));
  assert.deepEqual(commentIssues(base, edit(base, DESIGN, never, 'Never copy a token value here, in any section, because the token file holds the values, and two copies drift.'), []), [], 'a never sentence that gains its scope and reason');
  assert.deepEqual(agentIssues(base, base, [kept]), [], 'a template line is no agent line');
});

test('M-040.AC-05: each guiding comment of a template at 1702287 still holds what its section is for, its example, its row limit, and (a file-top comment) the size cap, each other sentence is still there or in the cut list with the skill or specstral check rule that holds it, and the specstral: markers of agents-block.md are unchanged', () => {
  assert.deepEqual(commentIssues(replacedBase(), headState(), recordCutLines()), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-06: the record's `## B-275` section names the trace (`- Trace: `), the cause (`- Cause: `), the plugin file where
// it lies (`- File: `, a path of `plugin/` such as `references/review.md`), and the fix (`- Fix: `). When the file is an
// agent file or a template, the record holds the 3 runs of `review-env-file` (a line of its `## Eval runs` section, or
// of `report-evals.md` `## Runs`, that names the case and its 3 runs); else a `## Backlog` row of `roadmap.md` names
// that file and `M-040.AC-06`.

function b275Issues(record: string, evals: string, roadmap: string, plugin: string): string[] {
  const section = /^## B-275\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(record.replaceAll('\r\n', '\n'))?.[1];
  if (section === undefined) return ['no ## B-275 section'];
  const issues: string[] = [];
  const field = (name: string): string | undefined => section.split('\n').find((l) => l.startsWith(`- ${name}: `))?.slice(name.length + 4).trim();
  for (const name of ['Trace', 'Cause', 'Fix']) if ((field(name) ?? '') === '') issues.push(`no - ${name}: line`);
  const fileLine = field('File') ?? '';
  const file = /`?((?:agents|references|templates|skills\/[\w-]+)\/[\w.-]+)`?/.exec(fileLine)?.[1];
  if (file === undefined) issues.push('no - File: line with a plugin path');
  else if (!existsSync(join(plugin, file))) issues.push(`the - File: path is no plugin file: ${file}`);
  else if (file.startsWith('agents/') || file.startsWith('templates/')) {
    const runs = [/^## Eval runs\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(record)?.[1] ?? '', /^## Runs\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(evals)?.[1] ?? ''].join('\n');
    if (!runs.split('\n').some((l) => l.includes('review-env-file') && /\b3 runs\b/.test(l))) issues.push('no eval line of the 3 runs of review-env-file');
  } else {
    const backlog = /^## Backlog\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(roadmap.replaceAll('\r\n', '\n'))?.[1] ?? '';
    if (!backlog.split('\n').some((l) => /^- B-\d{3}: /.test(l) && l.includes(file) && l.includes('M-040.AC-06'))) issues.push(`no ## Backlog row that names ${file} and M-040.AC-06`);
  }
  return issues;
}

const B275 = (file: string, fix: string): string => `## Checklist\n\n## B-275\n\n- Trace: run 3 of \`evals/results/m039-env\`.\n- Cause: the session added the commit to the row.\n- File: \`${file}\`\n- Fix: ${fix}\n\n## Decisions\n`;
const ROW = '## Backlog\n\n- B-285: the row form of `plugin/references/review.md` (M-040.AC-06) (added 2026-12-21)\n';

test('M-040.AC-06: the B-275 check passes a cause in a reference with its backlog row, and a cause in an agent file with the 3 runs, and finds a missing line, a missing row, and missing runs', () => {
  assert.deepEqual(b275Issues(B275('references/review.md', 'backlog row B-285'), '', ROW, PLUGIN), []);
  assert.deepEqual(b275Issues(B275('references/review.md', 'backlog row B-285'), '', '## Backlog\n\n- B-285: the row form (added 2026-12-21)\n', PLUGIN), ['no ## Backlog row that names references/review.md and M-040.AC-06']);
  const agent = B275('agents/reviewer.md', 'on this branch');
  assert.deepEqual(b275Issues(agent, '', ROW, PLUGIN), ['no eval line of the 3 runs of review-env-file']);
  assert.deepEqual(b275Issues(`${agent}\n## Eval runs\n\n- review-env-file: 3 runs, 1.00 each\n`, '', ROW, PLUGIN), []);
  assert.deepEqual(b275Issues('## Checklist\n', '', ROW, PLUGIN), ['no ## B-275 section']);
  assert.deepEqual(b275Issues(B275('references/review.md', ''), '', ROW, PLUGIN), ['no - Fix: line']);
  assert.deepEqual(b275Issues(B275('references/nothing.md', 'x'), '', ROW, PLUGIN), ['the - File: path is no plugin file: references/nothing.md']);
});

test('M-040.AC-06: the record names the cause of the missing rotate rows of review-env-file, seen in a trace, and the file where it lies; a fix on this branch with 3 runs, or a backlog row that names the cause and its file', () => {
  const read = (path: string): string => (existsSync(path) ? readFileSync(path, 'utf8') : '');
  assert.deepEqual(b275Issues(read(join(RECORD, 'report.md')), read(join(RECORD, 'report-evals.md')), read(join(ROOT, '.specstral/roadmap.md')), PLUGIN), []);
});

// AC-07 is traced by an `M-040.AC-07` comment on each core case's `case.yaml` (M-039 D-10): eval results are local
// only, so no test can read the run.

// ---------------------------------------------------------------------------------------------------------------
// AC-08: the record's `## Manual check` (or `report-evals.md` `## Manual checks`) holds a `### define` and a `### plan`
// subsection, each with a `Run: ` line that names `claude -p` and `/specstral:<command>`, and a statement on the
// written file (`spec.md` for define, `plan.md` for plan): a line that names that file and its template sections
// ("section"), and a line on the template comments ("comment") in the filled sections.

const MANUAL = [{ command: 'define', file: 'spec.md' }, { command: 'plan', file: 'plan.md' }];

function manualIssues(texts: string[]): string[] {
  const sections = texts.flatMap((text) => {
    const section = /^## Manual checks?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1];
    return section === undefined ? [] : [section];
  });
  const issues: string[] = [];
  for (const { command, file } of MANUAL) {
    const found = sections.flatMap((s) => [...s.matchAll(new RegExp(`^### ${command}\\n([\\s\\S]*?)(?=^### |(?![\\s\\S]))`, 'gm'))].map((m) => m[1] ?? ''));
    if (found.length !== 1) {
      issues.push(`${command}: ${found.length} subsections`);
      continue;
    }
    const lines = found[0]!.split('\n');
    const run = lines.find((l) => l.startsWith('Run: '));
    if (!run || !run.includes('claude -p') || !run.includes(`/specstral:${command}`)) issues.push(`${command}: no Run: line with claude -p and /specstral:${command}`);
    const rest = lines.filter((l) => !l.startsWith('Run: '));
    if (!rest.some((l) => l.includes(file) && /\bsections?\b/i.test(l))) issues.push(`${command}: no line on the template sections of ${file}`);
    if (!rest.some((l) => /\bcomments?\b/i.test(l))) issues.push(`${command}: no line on the template comments`);
  }
  return issues;
}

const CHECK = (command: string, file: string): string => `### ${command}\n\nRun: \`claude -p "/specstral:${command} a bookmarks CLI"\` on a fresh sample project in a temp folder, with this repo's \`plugin/\`.\n\n- The written \`${file}\` keeps each section of its template.\n- No template comment is left in a section that the session filled.\n`;

test('M-040.AC-08: the manual check passes a record with the define and plan runs and their statements, and finds a missing command, a missing run line, and a missing statement', () => {
  const record = (define: string): string => `## Checklist\n\n## Manual check\n\n${define}\n${CHECK('plan', 'plan.md')}\n## Decisions\n`;
  assert.deepEqual(manualIssues([record(CHECK('define', 'spec.md'))]), []);
  assert.deepEqual(manualIssues(['## Checklist\n\n## Decisions\n']), ['define: 0 subsections', 'plan: 0 subsections']);
  assert.deepEqual(manualIssues([record(CHECK('define', 'spec.md').replace('/specstral:define', '/specstral:status'))]), ['define: no Run: line with claude -p and /specstral:define']);
  assert.deepEqual(manualIssues([record(CHECK('define', 'spec.md').replace('- The written `spec.md` keeps each section of its template.\n', ''))]), ['define: no line on the template sections of spec.md']);
  assert.deepEqual(manualIssues([record(CHECK('define', 'spec.md').replace('- No template comment is left in a section that the session filled.\n', ''))]), ['define: no line on the template comments']);
  assert.deepEqual(manualIssues(['## Checklist\n', `## Manual checks\n\n${CHECK('define', 'spec.md')}\n${CHECK('plan', 'plan.md')}`]), [], 'the record sibling report-evals.md');
});

test('M-040.AC-08: the record holds, for one claude -p run of define and one of plan, whether the written spec.md and initiative plan.md keep the sections of their templates and leave no template comment in a section that the session filled', () => {
  const texts = [join(RECORD, 'report.md'), join(RECORD, 'report-evals.md')].filter((p) => existsSync(p)).map((p) => readFileSync(p, 'utf8'));
  assert.deepEqual(manualIssues(texts), []);
});

