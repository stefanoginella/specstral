import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { formatIssue, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-037.AC-03: the reference split moves each rule of build-rules.md, review.md, and roadmap-match.md, and each
// workspace rule of start.md, close.md, routing.md, and agents.md, to exactly one plugin reference file, with its
// Why, changed only in its pointers to other rules (D-11, D-15: a fixed pointer normalization, no list of rewritten
// rules); each core names its parts in a `## Parts` section (D-08); and the moved lint-equal lines are checked in
// their new homes.
//
// M-039.AC-02 supersedes M-037.AC-03: the M-039 audit cuts rules, so the whole-plugin check of the rules at 6587767
// moved into the M-039.AC-02 rule check of test/audit-sessions.test.ts, which compares the plugin with 2185ecd (a
// commit that this check passed) and accepts a rule named in the M-039 cut list. The model tests below keep the
// mechanism of the move check; the ## Parts and lint-equal tests check contracts that the audit keeps.
//
// test/golden/m037-base/ holds byte copies of all 25 base reference files, `git show
// 6587767:plugin/references/<file>`, so the test needs no history (CI checks out one commit), and a rule that
// another base reference file also held keeps that home in the count.

const PLUGIN = join(ROOT, 'plugin');
const BASE = join(ROOT, 'test/golden/m037-base');
const SPLIT = ['build-rules.md', 'review.md', 'roadmap-match.md'];
const WORKSPACE_SOURCES = ['start.md', 'close.md', 'routing.md', 'agents.md'];

// The .md files of the plugin that a pointer can name: the reference files (at the base and now), the agent
// files, and SKILL.md. A data file (`config.yaml`, `roadmap.md`, `constitution.md`, `AGENTS.md`) is no pointer.
const POINTER_NAMES = new Set([
  ...readdirSync(BASE),
  ...readdirSync(join(PLUGIN, 'references')),
  ...readdirSync(join(PLUGIN, 'agents')),
  'SKILL.md',
].filter((f) => f.endsWith('.md')));

// A pointer code span: a `## Section`, a `<plugin root>/…` or `${CLAUDE_PLUGIN_ROOT}/…` path, or a plugin .md file
// by its name or its plugin path (`review.md`, `references/review.md`, `agents/reviewer.md`,
// `skills/build/SKILL.md`).
function pointerSpan(inner: string): boolean {
  const span = inner.trim();
  if (span.startsWith('## ') || span.includes('<plugin root>') || span.includes('${CLAUDE_PLUGIN_ROOT}')) return true;
  const path = /^(?:(?:references|agents|skills\/[\w-]+)\/)?([\w.-]+\.md)$/.exec(span);
  return path !== null && POINTER_NAMES.has(path[1] ?? '');
}

// The normalization (D-15): only pointer forms go, each other word stays (a data path, `the`, `rule`, `in`):
// - a pointer code span (above), and a bare `<plugin root>/…` path;
// - the word before a pointer span that ties it to the rule: "of", "in", "by", "from", "see", "at";
// - the pointer words "below" and "above", and the phrase "this file".
// Then case, punctuation, code-span backticks, link targets, and line breaks do not count.
const MARK = '\u0001';
function normalize(text: string): string {
  let plain = text.replace(/`([^`]*)`/g, (_m, inner: string) => (pointerSpan(inner) ? ` ${MARK} ` : ` ${inner} `));
  plain = plain.replace(/<plugin root>\/\S+/g, ` ${MARK} `).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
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

const WORKSPACE_RULE = /workspace mode|`workspace:`|client repo/i;
const isWhy = (sentence: string): boolean => /^Why\b/.test(sentence);

interface Sentence {
  file: string;
  sentence: string;
  text: string;
  why: boolean;
  // The label of a list (`Live write:`, `Lenses (a contract):`): a sentence that ends with a colon right before
  // the item's nested items; it is no rule of its own.
  label: boolean;
}

// A list item (or a paragraph line), with its own sentences and its nested items in their order.
interface Item {
  indent: number;
  entries: Array<Sentence | Item>;
}

const isItem = (e: Sentence | Item): e is Item => 'entries' in e;
const all = (item: Item): Sentence[] => item.entries.flatMap((e) => (isItem(e) ? all(e) : [e]));

// The items of a file's sections, but the intro and `## Goal` (each part may restate its reader and goal); no
// heading, table row, or fenced line. A line indented under an item (a `Why:` line after its sub-items) is a line
// of that item; a line at indent 0 that is no list item is an item of its own.
function items(file: string, text: string): Item[] {
  const roots: Item[] = [];
  let stack: Item[] = [];
  let section = '';
  let fenced = false;
  for (const line of text.replaceAll('\r\n', '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      continue;
    }
    if (fenced) continue;
    const heading = /^(#{1,6}) (.*)$/.exec(line);
    if (heading) {
      section = heading[1] === '#' ? '' : (heading[2] ?? '').trim();
      stack = [];
      continue;
    }
    const trimmed = line.trim();
    if (section === '' || section === 'Goal' || trimmed === '' || trimmed.startsWith('|')) continue;
    const indent = line.length - line.trimStart().length;
    const listed = /^(?:[-*]|\d+\.)\s+(.*)$/.exec(trimmed);
    while (stack.length > 0 && stack.at(-1)!.indent >= indent) stack.pop();
    let item = stack.at(-1);
    if (listed || item === undefined) {
      const fresh: Item = { indent, entries: [] };
      if (item) item.entries.push(fresh);
      else roots.push(fresh);
      if (listed) stack.push(fresh);
      item = fresh;
    }
    for (const sentence of sentences(listed ? (listed[1] ?? '') : trimmed)) {
      const normal = normalize(sentence);
      if (normal !== '') item.entries.push({ file, sentence, text: normal, why: isWhy(sentence), label: false });
    }
  }
  const mark = (item: Item): void => item.entries.forEach((e, i) => {
    if (isItem(e)) mark(e);
    else e.label = e.sentence.trimEnd().endsWith(':') && isItem(item.entries[i + 1] ?? e);
  });
  roots.forEach(mark);
  return roots;
}

// The rules that a Why sentence explains: the sentences of its item before it, back to the item's last earlier
// Why, with each nested item before it that holds no Why of its own (a nested item with a Why has its own); no
// label.
function explained(item: Item, why: Sentence): Sentence[] {
  const at = item.entries.indexOf(why);
  const found: Sentence[] = [];
  for (let i = at - 1; i >= 0; i--) {
    const entry = item.entries[i]!;
    if (isItem(entry)) {
      if (!all(entry).some((s) => s.why)) found.unshift(...all(entry));
    } else if (entry.why) break;
    else found.unshift(entry);
  }
  return found.filter((s) => !s.label);
}

// Each Why of a source file with the rules that it explains.
function whys(roots: Item[]): Map<Sentence, Sentence[]> {
  const walk = (item: Item): Array<[Sentence, Sentence[]]> => item.entries.flatMap((e) => (isItem(e) ? walk(e) : e.why ? [[e, explained(item, e)] as [Sentence, Sentence[]]] : []));
  return new Map(roots.flatMap(walk));
}

// Whether a Why follows each head sentence that holds a text: a later Why sentence of its item, or of an item that
// holds that item.
function whyAfter(roots: Item[], text: string): boolean[] {
  const found: boolean[] = [];
  const later = (item: Item, at: number): boolean => item.entries.slice(at + 1).some((e) => !isItem(e) && e.why);
  const walk = (item: Item, outer: boolean): void => item.entries.forEach((e, i) => {
    if (isItem(e)) walk(e, outer || later(item, i));
    else if (!e.why && ` ${e.text} `.includes(` ${text} `)) found.push(outer || later(item, i));
  });
  roots.forEach((r) => walk(r, false));
  return found;
}

// The normalized sentences of each file, for the counts: every line but headings, table rows, and fenced lines.
function corpus(files: Map<string, string>): Map<string, string[]> {
  return new Map([...files].map(([file, text]) => {
    let fenced = false;
    const found: string[] = [];
    for (const line of text.replaceAll('\r\n', '\n').split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      else if (!fenced && !/^#{1,6} /.test(line) && !line.trim().startsWith('|') && line.trim() !== '') {
        for (const s of sentences(line.trim().replace(/^(?:[-*]|\d+\.)\s+/, ''))) found.push(` ${normalize(s)} `);
      }
    }
    return [file, found] as [string, string[]];
  }));
}

// The times that each file holds a normalized text inside one of its sentences; a text of 1 or 2 words (such as
// "AC tests.") only as a whole sentence, as any sentence holds such a text (M-038 D-09).
function homes(text: string, files: Map<string, string[]>): Map<string, number> {
  if (text.split(' ').length < 3) return whole(text, files);
  const found = new Map<string, number>();
  for (const [file, list] of files) {
    let n = 0;
    for (const s of list) for (let at = s.indexOf(` ${text} `); at !== -1; at = s.indexOf(` ${text} `, at + text.length + 1)) n++;
    if (n > 0) found.set(file, n);
  }
  return found;
}

// The times that each file holds a normalized text as a whole sentence.
function whole(text: string, files: Map<string, string[]>): Map<string, number> {
  const found = new Map<string, number>();
  for (const [file, list] of files) {
    const n = list.filter((s) => s === ` ${text} `).length;
    if (n > 0) found.set(file, n);
  }
  return found;
}

const total = (found: Map<string, number>): number => [...found.values()].reduce((a, b) => a + b, 0);

// A Why that the move split by its rules (D-15, review F-01, F-11). The accepted form, exactly: the base sentence
// `Why: <c1>, <c2>, and <c3>.` becomes 2 or more head sentences `Why: <part>.`, where each part, normalized, is a
// whole run of consecutive words of the base Why after its "Why"; the parts in order cover those words with no
// word left out but one joiner word ("and", "or", "so", "but", "while") between two parts; each part is a whole
// sentence of exactly one head reference file; and each part is in a file that holds a rule the base Why explains,
// one of them in the file of the rule it followed (checked in misplaced). Returns the files of the parts, or
// undefined when the head holds no such split.
const JOINERS = new Set(['and', 'or', 'so', 'but', 'while']);
function split(why: Sentence, head: Map<string, string[]>): string[] | undefined {
  const words = why.text.split(' ').slice(1);
  // The files of the parts that cover words[from…], in order, or undefined.
  const cover = (from: number): string[] | undefined => {
    if (from === words.length) return [];
    const starts = from > 0 && JOINERS.has(words[from] ?? '') ? [from, from + 1] : [from];
    for (const start of starts) {
      for (let end = words.length; end > start; end--) {
        const found = whole(`why ${words.slice(start, end).join(' ')}`, head);
        if (total(found) !== 1) continue;
        const rest = cover(end);
        if (rest) return [[...found.keys()][0]!, ...rest];
      }
    }
    return undefined;
  };
  const files = words.length === 0 ? undefined : cover(0);
  return files && files.length >= 2 ? files : undefined;
}

// The files of a text at the head that are its own: its head homes, less the other homes that it had at the base
// (a sentence that the base held also in agents.md keeps that copy).
function own(text: string, file: string, baseText: Map<string, string[]>, headText: Map<string, string[]>): Set<string> {
  const others = new Set([...homes(text, baseText).keys()].filter((f) => f !== file));
  return new Set([...homes(text, headText).keys()].filter((f) => !others.has(f)));
}

const list = (files: Iterable<string>): string => [...new Set(files)].sort().join(', ');

// The rules of the sources that the head reference files hold fewer times than the base did (a cut, also from one
// of several homes, a whole Why or its split counts once), or more times (a copy); each Why that is not in the file
// of the rule it followed, or whose split part is in a file that holds none of its rules; and each rule that a Why
// explained at the base and that moved to another file with no Why after it there (its item's, or that of an item
// that holds it).
function misplaced(base: Map<string, string>, head: Map<string, string>): string[] {
  const [baseText, headText] = [corpus(base), corpus(head)];
  const headItems = new Map([...head].map(([file, text]) => [file, items(file, text)]));
  const issues: string[] = [];
  for (const [file, workspaceOnly] of [...SPLIT.map((f) => [f, false] as const), ...WORKSPACE_SOURCES.map((f) => [f, true] as const)]) {
    const roots = items(file, base.get(file) ?? '');
    const whyOf = whys(roots);
    const hasWhy = new Set([...whyOf.values()].flat());
    const checked = (s: Sentence): boolean => !s.label && (!workspaceOnly || WORKSPACE_RULE.test(s.sentence) || (whyOf.get(s) ?? []).some((r) => WORKSPACE_RULE.test(r.sentence)));
    const ownFiles = (s: Sentence): Set<string> => own(s.text, file, baseText, headText);
    for (const s of roots.flatMap(all).filter(checked)) {
      const want = total(homes(s.text, baseText));
      const now = total(homes(s.text, headText));
      const parts = s.why && now < want ? split(s, headText) : undefined;
      if (now < want && !parts) issues.push(`cut: ${file}: ${s.sentence}`);
      else if (now > want) issues.push(`copied to ${list(homes(s.text, headText).keys())}: ${file}: ${s.sentence}`);
      if (now < want && !parts) continue;
      if (s.why) {
        const rules = whyOf.get(s) ?? [];
        const followed = rules.length > 0 ? ownFiles(rules.at(-1)!) : new Set<string>();
        const at = parts ?? [...ownFiles(s)];
        const ruleFiles = new Set(rules.flatMap((r) => [...ownFiles(r)]));
        if (followed.size > 0 && !at.some((f) => followed.has(f))) issues.push(`why away from its rule: ${file}: ${s.sentence} (in ${list(at)}; its rule in ${list(followed)})`);
        else if (parts && ruleFiles.size > 0 && parts.some((f) => !ruleFiles.has(f))) issues.push(`why part away from its rules: ${file}: ${s.sentence} (in ${list(parts)}; its rules in ${list(ruleFiles)})`);
      } else if (hasWhy.has(s)) {
        const files = ownFiles(s);
        if (files.has(file)) continue;
        for (const f of [...files].sort()) if (whyAfter(headItems.get(f) ?? [], s.text).some((w) => !w)) issues.push(`moved without its Why: ${file}: ${s.sentence} (now in ${f})`);
      }
    }
  }
  return issues;
}

const read = (dir: string): Map<string, string> => new Map(readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const baseFiles = (): Map<string, string> => read(BASE);

// One edit of a base file, checked first so that a base change cannot hide a missed edit.
function edit(files: Map<string, string>, file: string, from: string, to: string): Map<string, string> {
  const text = files.get(file) ?? '';
  assert.ok(text.includes(from), `the base ${file} lacks: ${from}`);
  return new Map(files).set(file, text.replace(from, to));
}

test('M-039.AC-02: the M-037 rule check passes the base, and finds a rule cut from every reference file and a rule copied to a second one', () => {
  const base = baseFiles();
  assert.equal(base.size, 25, 'test/golden/m037-base/ lacks a base reference file');
  assert.deepEqual(misplaced(base, base), []);
  const rule = '- Never hard-code values to pass a test. Why: a hard-coded pass hides a missing behavior.\n';
  assert.deepEqual(misplaced(base, edit(base, 'build-rules.md', rule, '')), ['cut: build-rules.md: Never hard-code values to pass a test.', 'cut: build-rules.md: Why: a hard-coded pass hides a missing behavior.']);
  const copied = new Map(base).set('review.md', `${base.get('review.md') ?? ''}\n${rule}`);
  assert.deepEqual(misplaced(base, copied), ['copied to build-rules.md, review.md: build-rules.md: Never hard-code values to pass a test.', 'copied to build-rules.md, review.md: build-rules.md: Why: a hard-coded pass hides a missing behavior.']);
});

test('M-039.AC-02: the M-037 rule check finds a short rule cut, and a rule cut from one of its several homes (review F-16, F-17)', () => {
  const base = baseFiles();
  assert.deepEqual(misplaced(base, edit(base, 'build-rules.md', ' Never `--no-verify`.', '')), ['cut: build-rules.md: Never `--no-verify`.']);
  const roles = '- Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn.\n';
  assert.ok((base.get('agents.md') ?? '').includes(roles.slice(0, -1)), 'the base agents.md lacks the roles rule');
  assert.deepEqual(misplaced(base, edit(base, 'review.md', roles, '')), ['cut: review.md: Roles: model and effort come from `agents.<role>` in `.specstral/config.yaml` (`"<model> <effort>"`); set both on each spawn.']);
});

test('M-039.AC-02: the M-037 rule check passes a pointer-only change, and finds a changed data path or plain word (review F-19, F-41)', () => {
  const base = baseFiles();
  const reviewer = 'plus the `agent instructions` reviewer above;';
  assert.deepEqual(misplaced(base, edit(base, 'review.md', reviewer, 'plus the `agent instructions` reviewer of `<plugin root>/references/review.md`;')), []);
  assert.deepEqual(misplaced(base, edit(base, 'build-rules.md', 'only where `test-quality.md` allows', 'only where `<plugin root>/references/test-quality.md` `## Invariants` allows')), []);
  assert.deepEqual(misplaced(base, edit(base, 'build-rules.md', '- Workspace mode (a `workspace:` key in `config.yaml`;', '- Workspace mode (a `workspace:` key in `roadmap.md`;')), ['cut: build-rules.md: Workspace mode (a `workspace:` key in `config.yaml`; `<path>` is its path without the trailing slash): the unit\'s work goes to the client repo at `<path>/`, and its trace stays in the root.']);
  const rotate = 'In workspace mode, a value seen in the client repo gets its row in the root `roadmap.md`, its path with the workspace prefix (for example `workspace/src/db.ts:12`), never in a file of the client repo.';
  assert.deepEqual(misplaced(base, edit(base, 'close.md', rotate, rotate.replace('never in a file', 'never by a file'))), [`cut: close.md: ${rotate}`]);
  assert.deepEqual(misplaced(base, edit(base, 'build-rules.md', '(the record commits rule below)', '(the record commits part below)')).filter((i) => i.startsWith('cut: build-rules.md: One commit per AC or slice')), ['cut: build-rules.md: One commit per AC or slice, with its record change (the record commits rule below).']);
});

const LENSES_WHY = '  Why: core lenses catch the common defects, a lens without a trigger costs a context for nothing, and an unread file is an unreviewed file.\n';

// The `strict` lenses of the base review.md (the `strict` item with its triggers, and the skipped-lens item), moved
// to a review-strict.md with the given Why lines; review.md keeps the given Why line.
function strictMove(base: Map<string, string>, strictWhy: string, coreWhy: string): Map<string, string> {
  const review = base.get('review.md') ?? '';
  const lines = review.split('\n');
  const from = lines.findIndex((l) => l.startsWith('  - `strict`: 1 `reviewer` per lens'));
  const to = lines.findIndex((l) => l.startsWith('    - `documentation quality`:'));
  const skipped = lines.findIndex((l) => l.startsWith('  - `strict`: each skipped lens'));
  assert.ok(from > 0 && to > from && skipped > to && review.includes(LENSES_WHY), 'the base review.md lacks its strict lens lines');
  const moved = [...lines.slice(from, to + 1), lines[skipped]!].map((l) => l.slice(2)).join('\n');
  const kept = lines.filter((_l, i) => !(i >= from && i <= to) && i !== skipped).join('\n').replace(LENSES_WHY, coreWhy);
  return new Map(base).set('review.md', kept).set('review-strict.md', `# Review: strict\n\n## Invariants\n\n- Lenses of a \`strict\` unit:\n${moved.replace(/^/gm, '  ')}\n${strictWhy}`);
}

test('M-039.AC-02: the M-037 rule check finds a Why moved away from the rule it followed, and a moved rule with no Why in its new file (review F-18)', () => {
  const base = baseFiles();
  const why = ' Why: a full review per round never converges.';
  const away = edit(base, 'review.md', why, '');
  away.set('review-uat.md', `# Review: uat fix\n\n## Invariants\n\n-${why}\n`);
  assert.deepEqual(misplaced(base, away), ['why away from its rule: review.md: Why: a full review per round never converges. (in review-uat.md; its rule in review.md)']);
  const moved = strictMove(base, '', LENSES_WHY);
  assert.deepEqual(misplaced(base, moved), [
    'moved without its Why: review.md: `strict`: 1 `reviewer` per lens, with the lens name as its set. (now in review-strict.md)',
    'moved without its Why: review.md: Always the core lenses: `spec/intent`, `correctness`, `security`, `simplicity`, `test quality`. (now in review-strict.md)',
    'moved without its Why: review.md: `performance`: the diff changes code that runs per request, per item of growing data, or in a loop with I/O; or the spec or `constitution.md` names a performance target. (now in review-strict.md)',
    'moved without its Why: review.md: `UI/a11y`: the diff changes UI: markup, styles, components, screens. (now in review-strict.md)',
    'moved without its Why: review.md: `data/API contract`: the diff changes a public interface, a stored data format, a schema, a migration, or a config key. (now in review-strict.md)',
    'moved without its Why: review.md: `agent instructions`: the diff changes prompts, skills, agent files, `AGENTS.md`, or `CLAUDE.md`. (now in review-strict.md)',
    'moved without its Why: review.md: `documentation quality`: the diff changes behavior that a user sees (a command, an option or flag, an output, a default, a config key), also when it changes no user doc; or the diff changes user docs, or an AC names a doc. (now in review-strict.md)',
    'moved without its Why: review.md: `strict`: each skipped lens goes in the `review` checklist item with a one-line reason, when you close it: `- [x] review (skipped: performance: no per-item or I/O loop; UI/a11y: no UI)`. (now in review-strict.md)',
    'moved without its Why: review.md: A `guard` unit lists `test quality: guard unit, no tests`. (now in review-strict.md)',
  ]);
});

// The workspace sentence of the base routing.md rule of the active initiative, moved to a workspace.md, with the
// Why lines given for each file (review F-11).
const ROUTING_WHY = " Why: the working tree stays on the default branch, unreleased work is fixed in its own `uat` or in a new milestone, and in workspace mode that work's code is in the client repo.";
function routingMove(base: Map<string, string>, routingWhy: string, workspaceWhy: string): Map<string, string> {
  const routing = base.get('routing.md') ?? '';
  const line = routing.split('\n').find((l) => l.startsWith('  - The active initiative: ')) ?? '';
  const rule = sentences(line.trim()).find((s) => s.startsWith('In workspace mode ('));
  assert.ok(rule && line.includes(ROUTING_WHY), 'the base routing.md lacks its active-initiative workspace rule');
  const kept = edit(base, 'routing.md', line, line.replace(` ${rule}`, '').replace(ROUTING_WHY, routingWhy));
  return kept.set('workspace.md', `# Workspace\n\n## Invariants\n\n- ${rule}${workspaceWhy}\n`);
}

test('M-039.AC-02: the M-037 rule check accepts a Why split by its rules into whole parts, and finds a split part that is not whole or sits in a file with none of its rules (review F-01, F-11)', () => {
  const base = baseFiles();
  const strictWhy = '  Why: core lenses catch the common defects, a lens without a trigger costs a context for nothing.\n';
  const coreWhy = '  Why: an unread file is an unreviewed file.\n';
  assert.deepEqual(misplaced(base, strictMove(base, strictWhy, coreWhy)), []);
  assert.deepEqual(misplaced(base, strictMove(base, '  Why: core lenses catch the common defects.\n', coreWhy)), [`cut: review.md: ${LENSES_WHY.trim()}`]);
  const strayed = strictMove(base, strictWhy, '\n');
  strayed.set('review-uat.md', `# Review: uat fix\n\n## Invariants\n\n-${coreWhy.slice(1)}`);
  assert.deepEqual(misplaced(base, strayed), [`why away from its rule: review.md: ${LENSES_WHY.trim()} (in review-strict.md, review-uat.md; its rule in review.md)`]);
  const splitWhy = ' Why: the working tree stays on the default branch, unreleased work is fixed in its own `uat` or in a new milestone.';
  assert.deepEqual(misplaced(base, routingMove(base, splitWhy, " Why: in workspace mode that work's code is in the client repo.")), []);
  const left = misplaced(base, routingMove(base, ROUTING_WHY, ''));
  assert.equal(left.length, 1, left.join('\n'));
  assert.match(left[0]!, /^moved without its Why: routing\.md: In workspace mode \(`<path>`: the `workspace:` path of `config\.yaml`, .* without that branch, none\. \(now in workspace\.md\)$/);
});

// The parts of each core file (D-08), each with the condition text that the core's line for it holds.
const PARTS: Record<string, Array<[part: string, condition: RegExp]>> = {
  'review.md': [
    ['review-strict.md', /a `strict` unit/],
    ['review-adhoc.md', /every `review` run/],
    ['review-uat.md', /every `uat` run/],
    ['build-types.md', /a `guard`, `docs`, `design`, or `spike` unit/],
  ],
  'build-rules.md': [
    ['build-types.md', /a `guard`, `docs`, `design`, or `spike` unit/],
    ['live-write.md', /outside the project/],
    ['build-workspace.md', /a `workspace:` key/],
  ],
  'start.md': [['workspace.md', /a `workspace:` key/]],
  'roadmap-match.md': [
    ['roadmap-match-plan.md', /every `plan` run/],
    ['roadmap-match-quick.md', /every `quick` run/],
  ],
};

test('M-039.AC-02: each core file names each of its parts in a ## Parts section after its intro, one line per part with the condition under which a session reads it', () => {
  for (const [core, parts] of Object.entries(PARTS)) {
    const text = readFileSync(join(PLUGIN, 'references', core), 'utf8').replaceAll('\r\n', '\n');
    const headings = text.split('\n').filter((l) => l.startsWith('## '));
    assert.equal(headings[0], '## Parts', `${core}: its first section is not ## Parts`);
    const section = /^## Parts\n([\s\S]*?)(?=^## )/m.exec(text)?.[1] ?? '';
    for (const [part, condition] of parts) {
      assert.ok(existsSync(join(PLUGIN, 'references', part)), `plugin/references/${part} does not exist`);
      const line = section.split('\n').find((l) => l.startsWith(`- \`<plugin root>/references/${part}\`: `));
      assert.ok(line, `${core}: ## Parts has no line for ${part}`);
      assert.match(line, condition, `${core}: the line of ${part} lacks its condition`);
    }
  }
});

// The moved lint-equal lines and their new homes (AC-03, the record's interfaces).
const HOMES: Array<[label: string, home: string, rule: string]> = [
  ['- Workspace:', 'references/workspace.md', 'workspace'],
  ['- Workspace writes:', 'references/build-workspace.md', 'workspace-writes'],
  ['- App run:', 'references/review-adhoc.md', 'app-run'],
  ['- Major HOW choice:', 'references/build-rules.md', 'major-how'],
];

// A copy of the plugin's .md files only (review F-39).
function pluginCopy(): string {
  const dir = tempDir('specstral-split-');
  cpSync(PLUGIN, dir, { recursive: true, filter: (src) => (statSync(src).isDirectory() ? basename(src) !== 'bin' || src === PLUGIN : src.endsWith('.md')) });
  return dir;
}

for (const [label, home, rule] of HOMES) {
  test(`M-039.AC-02: the ${label} line of ${home} is lint-checked there: a differing or missing line fails with rule ${rule} and names ${home}`, () => {
    assert.ok(existsSync(join(PLUGIN, home)), `plugin/${home} does not exist`);
    const text = readFileSync(join(PLUGIN, home), 'utf8');
    const line = new RegExp(`^${label} .+$`, 'm').exec(text)?.[0];
    assert.ok(line, `plugin/${home} has no "${label}" line`);
    const named = (content: string) => {
      const dir = pluginCopy();
      writeFileSync(join(dir, home), content);
      return lintPlugin(dir).filter((i) => i.rule === rule);
    };
    assert.deepEqual(named(text), [], `the plugin fails rule ${rule}`);
    const differs = named(text.replace(line, `${line} Changed.`));
    assert.deepEqual(differs.map((i) => `${i.level} ${i.file}`), [`error ${home}`], 'differs');
    assert.match(formatIssue(differs[0]!), new RegExp(`^error plugin/${home.replace('.', '\\.')} ${rule}: `));
    assert.deepEqual(named(text.replace(`${line}\n`, '')).map((i) => `${i.level} ${i.file}`), [`error ${home}`], 'missing');
  });
}
