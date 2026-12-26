import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { formatIssue, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, project, run, tempDir, write } from './helpers.ts';

// M-038: the skill bodies of define, plan, quick, release, review, setup, triage, and uat move step detail to
// reference files (D-01 to D-06). test/golden/m038-base/ holds byte copies of the eight bodies and of every reference
// file at 4c3c1a1 (`git show 4c3c1a1:plugin/skills/<name>/SKILL.md`, `git show 4c3c1a1:plugin/references/<file>`),
// so the tests need no history (CI checks out one commit).

const PLUGIN = join(ROOT, 'plugin');
const BASE = join(ROOT, 'test/golden/m038-base');
const SKILLS = ['define', 'plan', 'quick', 'release', 'review', 'setup', 'triage', 'uat'];
const skillPath = (name: string): string => `skills/${name}/SKILL.md`;

// The skill body as the prompt lint counts it: CRLF as LF, the text after the frontmatter.
function body(text: string): string {
  const lines = text.replaceAll('\r\n', '\n').split('\n');
  if (lines[0] !== '---') return lines.join('\n');
  const end = lines.indexOf('---', 1);
  return end === -1 ? lines.join('\n') : lines.slice(end + 1).join('\n');
}
const size = (text: string): number => [...text].length;

// ---------------------------------------------------------------------------------------------------------------
// AC-01

test('M-038.AC-01: node scripts/lint-prompts.ts reports no cap issue for a skill', () => {
  const lint = spawnSync(process.execPath, [join(ROOT, 'scripts/lint-prompts.ts')], { cwd: ROOT, encoding: 'utf8' });
  const caps = lint.stderr.split('\n').filter((l) => /^(?:warn|error) plugin\/skills\/[^/\s]+\/SKILL\.md(?::\d+)? cap: /.test(l));
  assert.deepEqual(caps, []);
});

test('M-038.AC-01: each skill body of define, plan, quick, release, review, setup, triage, and uat is at most 11,000 chars, counted as the lint counts it (D-01)', () => {
  const over = SKILLS.map((name) => [name, size(body(readFileSync(join(PLUGIN, skillPath(name)), 'utf8')))] as const).filter(([, n]) => n > 11_000);
  assert.deepEqual(over.map(([name, n]) => `${name}: ${n} chars`), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-02

const OUTLINE = ['Goal', 'Read first', 'Invariants', 'Output', 'Done when', 'Stop and ask when'].map((h) => `## ${h}\n\nText.\n`).join('\n');

// A plugin with one skill `demo` whose body, as the lint counts it, is `chars` long, and a start.md of `start` chars.
function demoPlugin(chars: number, start = 100, description = 'Demo command.'): string {
  const dir = tempDir('specstral-skill-cap-');
  const skillBody = `\n# Demo\n\n${OUTLINE}\n${'x'.repeat(chars - size(`\n# Demo\n\n${OUTLINE}\n`))}`;
  assert.equal(size(skillBody), chars);
  write(dir, 'skills/demo/SKILL.md', `---\nname: demo\ndescription: ${description}\ndisable-model-invocation: true\n---\n${skillBody}`);
  write(dir, 'skills/demo/agents/openai.yaml', 'policy:\n  allow_implicit_invocation: false\n');
  write(dir, 'references/start.md', 's'.repeat(start));
  assert.equal(size(body(readFileSync(join(dir, 'skills/demo/SKILL.md'), 'utf8'))), chars);
  return dir;
}
const caps = (dir: string) => lintPlugin(dir).filter((i) => i.rule === 'cap');

test('M-038.AC-02: the prompt lint fails with an error that names the skill file and its size for a skill body over 12,000 chars, also below 18,000 (D-02)', () => {
  assert.deepEqual(caps(demoPlugin(12_000)), [], 'a body at its cap');
  for (const chars of [12_001, 15_000, 17_999, 18_000, 18_001]) {
    const found = caps(demoPlugin(chars));
    assert.deepEqual(found.map((i) => `${i.level} ${i.file}`), ['error skills/demo/SKILL.md'], `${chars} chars`);
    const line = formatIssue(found[0]!);
    assert.match(line, /^error plugin\/skills\/demo\/SKILL\.md cap: /, line);
    assert.ok(line.includes(chars.toLocaleString('en-US')), `the error names no size ${chars}: ${line}`);
  }
});

test('M-038.AC-02: the error is for skill bodies only: a skill description and start.md over their caps still only warn below 1.5x (D-02)', () => {
  assert.deepEqual(caps(demoPlugin(11_000, 8_501)).map((i) => `${i.level} ${i.file}`), ['warn references/start.md']);
  assert.deepEqual(caps(demoPlugin(11_000, 100, 'd'.repeat(251))).map((i) => `${i.level} ${i.file}`), ['warn skills/demo/SKILL.md']);
});

function sized(n: number): string {
  return `# File\n\n${'a'.repeat(n - 9)}\n`;
}

test('M-038.AC-02: specstral check still only warns on a project file between its cap and 1.5x its cap, and passes', () => {
  for (const [path, n, cap] of [['.specstral/constitution.md', 10_001, 'hard cap of 10,000'], ['.specstral/constitution.md', 15_000, 'hard cap of 10,000'], ['.specstral/architecture.md', 17_999, 'soft cap of 12,000']] as const) {
    const root = project();
    write(root, path, sized(n));
    const out = run(['check'], root);
    const issues = out.stdout.trim().split('\n').slice(0, -1);
    assert.equal(out.status, 0, `${path} at ${n}: ${out.stdout}${out.stderr}`);
    assert.equal(issues.length, 1, issues.join('\n'));
    assert.ok(issues[0]!.startsWith(`warn ${path} cap: `) && issues[0]!.includes(n.toLocaleString('en-US')) && issues[0]!.includes(cap), issues[0]);
    assert.match(out.stdout, /^check: 0 errors, 1 warnings$/m);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// The rule model of AC-03 and AC-04: the sentences of a file, with the pointer normalization of M-037 D-15
// (test/reference-split.test.ts): only pointer forms go, each other word stays.

// The .md files of the plugin that a pointer can name: the reference files (at the base and now), the agent files,
// and SKILL.md. A data file (`config.yaml`, `roadmap.md`, `spec.md`, `report.md`) is no pointer.
const POINTER_NAMES = new Set([
  ...readdirSync(join(BASE, 'references')),
  ...readdirSync(join(PLUGIN, 'references')),
  ...readdirSync(join(PLUGIN, 'agents')),
  'SKILL.md',
].filter((f) => f.endsWith('.md')));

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

interface Sentence {
  file: string;
  section: string;
  sentence: string;
  text: string;
  why: boolean;
  // The label of a list (`Write \`spec.md\`:`): a sentence that ends with a colon right before the item's nested
  // items; it is no rule of its own.
  label: boolean;
}

// A list item (or a paragraph line), with its own sentences and its nested items in their order.
interface Item {
  indent: number;
  numbered: boolean;
  section: string;
  entries: Array<Sentence | Item>;
}

const isItem = (e: Sentence | Item): e is Item => 'entries' in e;
const all = (item: Item): Sentence[] => item.entries.flatMap((e) => (isItem(e) ? all(e) : [e]));
const own = (item: Item): Sentence[] => item.entries.filter((e): e is Sentence => !isItem(e));

// The items of a file's sections but `## Read first` (a skill's list of reads, checked on its own) and the
// frontmatter; no heading, table row, or fenced line. A line indented under an item (a `Why:` line after its
// sub-items) is a line of that item; a line at indent 0 that is no list item is an item of its own.
function items(file: string, text: string): Item[] {
  const roots: Item[] = [];
  let stack: Item[] = [];
  let section = '';
  let fenced = false;
  for (const line of body(text).split('\n')) {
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
    if (section === 'Read first' || trimmed === '' || trimmed.startsWith('|')) continue;
    const indent = line.length - line.trimStart().length;
    const listed = /^([-*]|\d+\.)\s+(.*)$/.exec(trimmed);
    while (stack.length > 0 && stack.at(-1)!.indent >= indent) stack.pop();
    let item = stack.at(-1);
    if (listed || item === undefined) {
      const fresh: Item = { indent, numbered: /^\d/.test(listed?.[1] ?? ''), section, entries: [] };
      if (item) item.entries.push(fresh);
      else roots.push(fresh);
      if (listed) stack.push(fresh);
      item = fresh;
    }
    for (const sentence of sentences(listed ? (listed[2] ?? '') : trimmed)) {
      const normal = normalize(sentence);
      if (normal !== '') item.entries.push({ file, section, sentence, text: normal, why: isWhy(sentence), label: false });
    }
  }
  const mark = (item: Item): void => item.entries.forEach((e, i) => {
    if (isItem(e)) mark(e);
    else e.label = e.sentence.trimEnd().endsWith(':') && isItem(item.entries[i + 1] ?? e);
  });
  roots.forEach(mark);
  return roots;
}

// The fenced blocks of a body, each with its fence lines.
function fences(text: string): string[] {
  const found: string[] = [];
  let open: string[] | undefined;
  for (const line of body(text).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      if (open) {
        found.push([...open, line].join('\n'));
        open = undefined;
      } else open = [line];
    } else open?.push(line);
  }
  return found;
}

// ---------------------------------------------------------------------------------------------------------------
// AC-03: each rule that leaves a skill body is in exactly one reference file with its Why, changed only in its
// pointers, and the skill's `## Read first` names that file, or a core file that it lists names it as a part with
// its condition.
//
// M-039.AC-02 supersedes M-038.AC-03: the M-039 audit cuts rules, so the whole-plugin check of the rules at 4c3c1a1
// moved into the M-039.AC-02 rule check of test/audit-sessions.test.ts, which compares the plugin with 2185ecd (a
// commit that this check passed) and accepts a rule named in the M-039 cut list. The model tests below keep the
// mechanism of the move check; the new-file test checks the Read first lines that the audit keeps.

// A plugin state: the eight skill files and the reference files, by name.
interface State {
  skills: Map<string, string>;
  refs: Map<string, string>;
}

const readDir = (dir: string): Map<string, string> => new Map(readdirSync(dir).filter((f) => f.endsWith('.md')).sort().map((f) => [f, readFileSync(join(dir, f), 'utf8')]));
const baseState = (): State => ({ skills: new Map(SKILLS.map((s) => [s, readFileSync(join(BASE, 'skills', `${s}.md`), 'utf8')])), refs: readDir(join(BASE, 'references')) });
const headState = (): State => ({ skills: new Map(SKILLS.map((s) => [s, readFileSync(join(PLUGIN, skillPath(s)), 'utf8')])), refs: readDir(join(PLUGIN, 'references')) });

// The normalized sentences of each file of a state, by its plugin path, for the counts: every line of a skill body
// but its `## Read first`, and every line of a reference file, but headings, table rows, and fenced lines.
function corpus(state: State): Map<string, string[]> {
  const files = new Map<string, string[]>();
  const add = (file: string, text: string, skill: boolean): void => {
    let fenced = false;
    let section = '';
    const found: string[] = [];
    for (const line of (skill ? body(text) : text.replaceAll('\r\n', '\n')).split('\n')) {
      if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
      else if (fenced) continue;
      else if (/^#{1,6} /.test(line)) section = line.replace(/^#+ /, '').trim();
      else if (!(skill && section === 'Read first') && !line.trim().startsWith('|') && line.trim() !== '') {
        for (const s of sentences(line.trim().replace(/^(?:[-*]|\d+\.)\s+/, ''))) found.push(` ${normalize(s)} `);
      }
    }
    files.set(file, found);
  };
  for (const [name, text] of state.skills) add(skillPath(name), text, true);
  for (const [name, text] of state.refs) add(`references/${name}`, text, false);
  return files;
}

// The times that each file holds a normalized text as a whole sentence (M-038 D-12): a moved rule with words added
// around it, such as a new clause or a new lead-in, is a changed rule, not the same rule in a longer sentence; a
// text of 1 or 2 words (a sentence of pointers and a joiner, such as "`## Scope` and `## Out of scope`.") counts
// the same way.
function homes(text: string, files: Map<string, string[]>): Map<string, number> {
  return whole(text, files);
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
const list = (files: Iterable<string>): string => [...new Set(files)].sort().join(', ');

// The rules that a Why sentence explains: the sentences of its item before it, back to the item's last earlier Why,
// with each nested item before it that holds no Why of its own; no label.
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

function whys(roots: Item[]): Map<Sentence, Sentence[]> {
  const walk = (item: Item): Array<[Sentence, Sentence[]]> => item.entries.flatMap((e) => (isItem(e) ? walk(e) : e.why ? [[e, explained(item, e)] as [Sentence, Sentence[]]] : []));
  return new Map(roots.flatMap(walk));
}

// Whether a Why follows each head sentence that equals a text: a later Why sentence of its item, or of an item that
// holds that item.
function whyAfter(roots: Item[], text: string): boolean[] {
  const found: boolean[] = [];
  const later = (item: Item, at: number): boolean => item.entries.slice(at + 1).some((e) => !isItem(e) && e.why);
  const walk = (item: Item, outer: boolean): void => item.entries.forEach((e, i) => {
    if (isItem(e)) walk(e, outer || later(item, i));
    else if (!e.why && e.text === text) found.push(outer || later(item, i));
  });
  roots.forEach((r) => walk(r, false));
  return found;
}

// A Why that the move split by its rules (M-037 D-15): the base sentence `Why: <c1>, <c2>, and <c3>.` becomes 2 or
// more head sentences `Why: <part>.`, each part a whole run of consecutive words of the base Why after its "Why",
// in order, covering those words with no word left out but one joiner word between two parts; each part is a whole
// sentence of exactly one head file. Returns the files of the parts, or undefined.
const JOINERS = new Set(['and', 'or', 'so', 'but', 'while']);
function split(why: Sentence, head: Map<string, string[]>): string[] | undefined {
  const words = why.text.split(' ').slice(1);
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

// The `## Read first` lines of a skill body.
function readFirst(text: string): string[] {
  const lines: string[] = [];
  let section = '';
  let fenced = false;
  for (const line of body(text).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    else if (!fenced && /^## /.test(line)) section = line.slice(3).trim();
    else if (!fenced && section === 'Read first' && line.trim() !== '') lines.push(line);
  }
  return lines;
}

const namesFile = (line: string, name: string): boolean => new RegExp(`(?:^|[\`/ ])references/${name.replaceAll('.', '\\.')}(?![\\w.-])`).test(line);

// The `## Parts` lines of a core file, each `- \`<plugin root>/references/<part>\`: <condition>`.
function parts(text: string): Map<string, string> {
  const section = /^## Parts\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text.replaceAll('\r\n', '\n'))?.[1] ?? '';
  return new Map([...section.matchAll(/^- `<plugin root>\/references\/([A-Za-z0-9_.-]+\.md)`: (.*)$/gm)].map((m) => [m[1] ?? '', (m[2] ?? '').trim()]));
}

// Whether a skill reads a reference file: its `## Read first` names it, or a core file that its `## Read first`
// names lists it as a part with a condition.
function reads(state: State, skill: string, file: string): boolean {
  const name = file.replace(/^references\//, '');
  const lines = readFirst(state.skills.get(skill) ?? '');
  if (lines.some((l) => namesFile(l, name))) return true;
  return [...state.refs.keys()].some((core) => lines.some((l) => namesFile(l, core)) && (parts(state.refs.get(core) ?? '').get(name) ?? '') !== '');
}

// The issues of the move from one state to another, for the eight skill bodies:
// - `cut`: the files hold a rule fewer times than at the base (a whole Why or its split counts once);
// - `copied`: more times;
// - `not in one reference`: a rule that left its skill body went to a skill body, or to 2 or more files;
// - `not read`: the reference file of a moved rule is not named by the skill's `## Read first`, nor a part with its
//   condition of a core that it names;
// - `why away from its rule` and `why part away from its rules`: a Why that is not in the file of the rule it
//   followed, or a split part in a file with none of its rules;
// - `moved without its Why`: a rule that a Why explained at the base, now in another file with no Why after it;
// - `fence`: a fenced block that left the body and is not byte-equal in exactly one reference file that the skill
//   reads.
function misplaced(base: State, head: State): string[] {
  const [baseText, headText] = [corpus(base), corpus(head)];
  const headItems = new Map([...head.refs].map(([name, text]) => [`references/${name}`, items(`references/${name}`, text)] as [string, Item[]]).concat([...head.skills].map(([name, text]) => [skillPath(name), items(skillPath(name), text)] as [string, Item[]])));
  const issues: string[] = [];
  for (const skill of SKILLS) {
    const file = skillPath(skill);
    const roots = items(file, base.skills.get(skill) ?? '');
    const whyOf = whys(roots);
    const hasWhy = new Set([...whyOf.values()].flat());
    // The head files of a text that are its own: its head homes, less the other homes it had at the base.
    const ownFiles = (s: Sentence): Set<string> => {
      const others = new Set([...homes(s.text, baseText).keys()].filter((f) => f !== file));
      return new Set([...homes(s.text, headText).keys()].filter((f) => !others.has(f)));
    };
    for (const s of roots.flatMap(all).filter((x) => !x.label)) {
      const [baseHomes, headHomes] = [homes(s.text, baseText), homes(s.text, headText)];
      const [want, now] = [total(baseHomes), total(headHomes)];
      const pieces = s.why && now < want ? split(s, headText) : undefined;
      if (now < want && !pieces) {
        issues.push(`cut: ${file}: ${s.sentence}`);
        continue;
      }
      if (now > want) issues.push(`copied to ${list(headHomes.keys())}: ${file}: ${s.sentence}`);
      const left = (headHomes.get(file) ?? 0) < (baseHomes.get(file) ?? 0);
      if (left && !pieces) {
        const gained = [...headHomes.keys()].filter((f) => (headHomes.get(f) ?? 0) > (baseHomes.get(f) ?? 0));
        if (gained.length !== 1 || !gained[0]!.startsWith('references/')) issues.push(`not in one reference: ${file}: ${s.sentence} (in ${list(gained)})`);
        else if (!reads(head, skill, gained[0]!)) issues.push(`not read: ${file}: ${s.sentence} (in ${gained[0]})`);
      }
      if (s.why) {
        const rules = whyOf.get(s) ?? [];
        const followed = rules.length > 0 ? ownFiles(rules.at(-1)!) : new Set<string>();
        const at = pieces ?? [...ownFiles(s)];
        const ruleFiles = new Set(rules.flatMap((r) => [...ownFiles(r)]));
        if (followed.size > 0 && !at.some((f) => followed.has(f))) issues.push(`why away from its rule: ${file}: ${s.sentence} (in ${list(at)}; its rule in ${list(followed)})`);
        else if (pieces && ruleFiles.size > 0 && pieces.some((f) => !ruleFiles.has(f))) issues.push(`why part away from its rules: ${file}: ${s.sentence} (in ${list(pieces)}; its rules in ${list(ruleFiles)})`);
        if (pieces) for (const f of new Set(pieces)) if (f !== file && !(f.startsWith('references/') && reads(head, skill, f))) issues.push(`not read: ${file}: ${s.sentence} (a part in ${f})`);
      } else if (hasWhy.has(s)) {
        const files = ownFiles(s);
        if (files.has(file)) continue;
        for (const f of [...files].sort()) if (whyAfter(headItems.get(f) ?? [], s.text).some((w) => !w)) issues.push(`moved without its Why: ${file}: ${s.sentence} (now in ${f})`);
      }
    }
    const headBody = body(head.skills.get(skill) ?? '');
    for (const block of fences(base.skills.get(skill) ?? '')) {
      if (headBody.includes(block)) continue;
      const holders = [...head.refs].filter(([name, text]) => text.includes(block) && !(base.refs.get(name) ?? '').includes(block)).map(([name]) => `references/${name}`);
      if (holders.length !== 1) issues.push(`fence in ${holders.length} new homes: ${file}: ${block.split('\n')[1] ?? ''}`);
      else if (!reads(head, skill, holders[0]!)) issues.push(`fence not read: ${file}: ${block.split('\n')[1] ?? ''} (in ${holders[0]})`);
    }
  }
  return issues;
}

// One edit of a state file, checked first so that a base change cannot hide a missed edit.
function edit(state: State, kind: 'skills' | 'refs', name: string, from: string, to: string): State {
  const text = state[kind].get(name) ?? '';
  assert.ok(text.includes(from), `the base ${kind} ${name} lacks: ${from}`);
  const next: State = { skills: new Map(state.skills), refs: new Map(state.refs) };
  next[kind].set(name, text.replace(from, to));
  return next;
}
const addRef = (state: State, name: string, text: string): State => ({ skills: state.skills, refs: new Map(state.refs).set(name, text) });

// A triage rule with its Why, and the Read first line of a new reference file.
const ORDER_RULE = '- The order of the proposed rows: dependencies first (a row that another row needs comes before it), then due rows, then size. Why: a row built before what it needs is built twice, and a due row waited for its point.\n';
const ORDER_SENTENCES = ['The order of the proposed rows: dependencies first (a row that another row needs comes before it), then due rows, then size.', 'Why: a row built before what it needs is built twice, and a due row waited for its point.'];
const ASK_LINE = '- `${CLAUDE_PLUGIN_ROOT}/references/triage-merge.md`: the merge of related backlog rows.\n';
const askRead = (state: State): State => edit(state, 'skills', 'triage', ASK_LINE, `${ASK_LINE}- \`\${CLAUDE_PLUGIN_ROOT}/references/triage-ask.md\`, before the first question.\n`);
const ASK_FILE = (lines: string): string => `# Triage: ask\n\nThe questions of a triage.\n\n## Invariants\n\n${lines}`;

test('M-039.AC-02: the M-038 move check passes the base, and finds a rule cut from a skill body, and a rule copied to a reference file', () => {
  const base = baseState();
  assert.equal(base.refs.size, 34, 'test/golden/m038-base/references/ lacks a base reference file');
  assert.deepEqual(misplaced(base, base), []);
  assert.deepEqual(misplaced(base, edit(base, 'skills', 'triage', ' Push nothing, also with a protected default branch.', '')), ['cut: skills/triage/SKILL.md: Push nothing, also with a protected default branch.']);
  assert.deepEqual(misplaced(base, edit(base, 'skills', 'triage', ORDER_RULE, '')), ORDER_SENTENCES.map((s) => `cut: skills/triage/SKILL.md: ${s}`));
  assert.deepEqual(misplaced(base, askRead(addRef(base, 'triage-ask.md', ASK_FILE(ORDER_RULE)))), ORDER_SENTENCES.map((s) => `copied to references/triage-ask.md, skills/triage/SKILL.md: skills/triage/SKILL.md: ${s}`));
});

test('M-039.AC-02: the M-038 move check passes a rule moved with its Why to a new reference file that Read first names, or that a listed core names as a part with its condition; and finds one that neither names', () => {
  const base = baseState();
  const moved = addRef(edit(base, 'skills', 'triage', ORDER_RULE, ''), 'triage-ask.md', ASK_FILE(ORDER_RULE));
  assert.deepEqual(misplaced(base, askRead(moved)), []);
  assert.deepEqual(misplaced(base, moved), ORDER_SENTENCES.map((s) => `not read: skills/triage/SKILL.md: ${s} (in references/triage-ask.md)`));
  const part = edit(moved, 'refs', 'roadmap-match.md', '\n## ', '\n## Parts\n\n- `<plugin root>/references/triage-ask.md`: a triage that asks a question.\n\n## ');
  assert.deepEqual(misplaced(base, part), []);
  const bare = edit(moved, 'refs', 'roadmap-match.md', '\n## ', '\n## Parts\n\n- `<plugin root>/references/triage-ask.md`: \n\n## ');
  assert.deepEqual(misplaced(base, bare), ORDER_SENTENCES.map((s) => `not read: skills/triage/SKILL.md: ${s} (in references/triage-ask.md)`));
});

test('M-039.AC-02: the M-038 move check finds a rule moved without its Why, a Why left away from its rule, and a rule moved to two files', () => {
  const base = baseState();
  const [rule, why] = ORDER_SENTENCES as [string, string];
  const noWhy = askRead(addRef(edit(base, 'skills', 'triage', ORDER_RULE, `- ${why}\n`), 'triage-ask.md', ASK_FILE(`- ${rule}\n`)));
  assert.deepEqual(misplaced(base, noWhy), [`moved without its Why: skills/triage/SKILL.md: ${rule} (now in references/triage-ask.md)`, `why away from its rule: skills/triage/SKILL.md: ${why} (in skills/triage/SKILL.md; its rule in references/triage-ask.md)`]);
  const twice = askRead(addRef(addRef(edit(base, 'skills', 'triage', ORDER_RULE, ''), 'triage-ask.md', ASK_FILE(ORDER_RULE)), 'triage-commit.md', ASK_FILE('- Other text.\n')));
  assert.deepEqual(misplaced(base, twice), []);
  const both = askRead(addRef(addRef(edit(base, 'skills', 'triage', ORDER_RULE, ''), 'triage-ask.md', ASK_FILE(ORDER_RULE)), 'triage-commit.md', ASK_FILE(ORDER_RULE)));
  assert.deepEqual(misplaced(base, both).filter((i) => i.startsWith('copied')).length, 2);
});

test('M-039.AC-02: the M-038 move check passes a pointer-only change, and finds a changed plain word', () => {
  const base = baseState();
  const step1 = 'the triage starts from the default branch (`start.md`).';
  assert.deepEqual(misplaced(base, edit(base, 'skills', 'triage', step1, 'the triage starts from the default branch (`${CLAUDE_PLUGIN_ROOT}/references/start.md` `## Invariants`).')), []);
  const changed = misplaced(base, edit(base, 'skills', 'triage', step1, 'the triage begins from the default branch (`start.md`).'));
  assert.deepEqual(changed, ['cut: skills/triage/SKILL.md: Its `git switch` stop does not apply: the triage starts from the default branch (`start.md`).']);
});

test('M-039.AC-02: the M-038 move check finds a moved rule with words added around it, as a whole sentence counts and a longer one does not (D-12)', () => {
  const base = baseState();
  const [rule, why] = ORDER_SENTENCES as [string, string];
  const wordy = askRead(addRef(edit(base, 'skills', 'triage', ORDER_RULE, ''), 'triage-ask.md', ASK_FILE(`- When the user asks, ${rule.charAt(0).toLowerCase()}${rule.slice(1, -1)}, else none. ${why}\n`)));
  assert.deepEqual(misplaced(base, wordy), [`cut: skills/triage/SKILL.md: ${rule}`]);
  const lead = askRead(addRef(edit(base, 'skills', 'triage', ORDER_RULE, ''), 'triage-ask.md', ASK_FILE(`- A triage that asks, too: ${rule} ${why}\n`)));
  assert.deepEqual(misplaced(base, lead), [`cut: skills/triage/SKILL.md: ${rule}`]);
});

test('M-039.AC-02: the M-038 move check finds a fenced block that left a body for no reference file, or for one that the skill does not read', () => {
  const base = baseState();
  const block = fences(base.skills.get('triage') ?? '')[1]!;
  assert.match(block, /^```\ndocs: put folders before export in the roadmap\n/);
  const gone = edit(base, 'skills', 'triage', `${block}\n`, '');
  assert.deepEqual(misplaced(base, gone), ['fence in 0 new homes: skills/triage/SKILL.md: docs: put folders before export in the roadmap']);
  const moved = addRef(gone, 'triage-commit.md', `# Triage: commit\n\n## Invariants\n\nFor example:\n\n${block}\n`);
  assert.deepEqual(misplaced(base, moved), ['fence not read: skills/triage/SKILL.md: docs: put folders before export in the roadmap (in references/triage-commit.md)']);
  const named = edit(moved, 'skills', 'triage', ASK_LINE, `${ASK_LINE}- \`\${CLAUDE_PLUGIN_ROOT}/references/triage-commit.md\`, after the yes, before the first write.\n`);
  assert.deepEqual(misplaced(base, named), []);
});

// The new conditional reference files of D-05, each named in its own skill's `## Read first` with its condition
// (D-06): the line names the file and holds the condition words.
const NEW_FILES: Array<[skill: string, file: string, condition: RegExp]> = [
  ['triage', 'triage-commit.md', /\byes\b/i],
  ['triage', 'triage-ask.md', /\b(?:question|ask)/i],
  ['define', 'define-variants.md', /`strict`[\s\S]*`feature`|`feature`[\s\S]*`strict`/],
];

test('M-039.AC-02: each new reference file of D-05 exists, and its skill\'s ## Read first names it on a line with its condition (D-06)', () => {
  for (const [skill, file, condition] of NEW_FILES) {
    assert.ok(existsSync(join(PLUGIN, 'references', file)), `plugin/references/${file} does not exist`);
    const line = readFirst(readFileSync(join(PLUGIN, skillPath(skill)), 'utf8')).find((l) => namesFile(l, file));
    assert.ok(line, `${skill}: ## Read first does not name ${file}`);
    assert.match(line.replace(/`[^`]*references\/[^`]*`/g, ''), condition, `${skill}: the Read first line of ${file} lacks its condition: ${line}`);
  }
});

// ---------------------------------------------------------------------------------------------------------------
// AC-04: what each body still holds in its `## Invariants`, compared with 4c3c1a1.

// The line labels of the equal-line rules of scripts/lint-prompts.ts.
const EQUAL_LABELS = ['- Major HOW choice:', '- App run:', '- Secrets:', '- Secrets in a session:', '- Workspace:', '- Workspace writes:', '- Variants:', '- Dry run:', '- Search scope:', '- Line numbers:', '- Reads of an ad-hoc review:', '- History:'];

// The gate, confirmation, push, merge, and live-write sentences that each body keeps, each with the answer it waits
// for, as at the base (a pointer may change). Q-047 changed the approval and the amendment of a quick, and the small
// change of `uat`: `test/ac-changes.test.ts` holds their rules.
const KEPT: Record<string, string[]> = {
  define: [
    'Ask whether the user approves the milestone as written.',
    'Run `specstral set M-### defined --approve` only right after the user\'s yes.',
    'Without a yes (changes, "not yet", or no answer), the draft stays uncommitted for the next `define`, and the state does not change.',
    'Never push.',
  ],
  plan: ['Never run `specstral set`, and never push.'],
  quick: [
    'On yes: `specstral set Q-### defined --approve`, then commit `docs: define <title>` with the trailer `Refs: Q-###`.',
    'Without a yes (a no, or "not yet"): commit the `planned` file on the quick branch (`docs: draft <title>`), and the next command is `/specstral:quick Q-###`.',
    'While gate 1 waits on the user, the session ends in the waiting form of `close.md`.',
    'A deploy that the goal asks for is no question, here or later: it runs only in `release`, after the merge (the deploy rule of `live-write.md`).',
    'Close: the Output items, `specstral set Q-### done`, the close routine, and a push of the close commit when a remote exists.',
    'Never release, merge, or push the default branch, and never tag.',
  ],
  release: [
    'Write nothing and change no state before the user\'s yes: no file, no commit, no merge, no tag.',
    'Gate 2 is one question with one list, and the user confirms it once.',
    'Show the list first, also when the prompt holds a yes, which does not count.',
    'Without a yes (changes declined, "not yet", or no answer): nothing changes, and the summary says what is open.',
    'After the yes, the order of `release-order.md` `## Order` is a contract.',
    'Yes: the write runs once, after the merge, with the deploy (step 5 of `release-order.md`), and is a `D-##` row in the record\'s `## Decisions`: `live write after the merge: \\`<command>\\``.',
    'A live write (a `Gate 3: live write:` command, or a deploy) runs only after the user\'s yes at gate 2, and only once.',
    'Never `--no-verify`, never force push.',
  ],
  review: ['No other file, no `specstral set` or `specstral new`, no commit, branch, switch, checkout, stash, push, or tag, no `gh` write, no backlog or `roadmap.md` row, and no close routine.'],
  setup: ['Gate 2 comes before the commit, and the commit, the push or merge, and the protection come after it, by `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md` `## Gate 2` (a contract).'],
  triage: [
    'Only a yes to the proposal as shown applies it (step 6).',
    'Changes in words, with or without a yes (for example `1A, but keep B-005`): show a new proposal with those changes, and ask again.',
    'A plain no, or an answer with neither a yes nor a change ("not sure yet"): write nothing, commit nothing, and end.',
    'Push nothing, also with a protected default branch.',
    'The triage writes no record, runs no `specstral set`, and runs `specstral new B` only in step 6: its commit is the record.',
  ],
  uat: [
    '`- Gate 3: live write: <command>`: the live-write rule of `live-write.md` decides it.',
    'Live write: the live-write rule of `live-write.md` holds, also when the user asked for the change, and its deploy rule too.',
    'Agents never run one: an agent that reports a live write hands it to this rule.',
    'With a remote: push the initiative branch and wait for CI green.',
    'On acceptance: add `- accepted: <YYYY-MM-DD>` as the last `## UAT log` line, run `specstral set M-### done`, then the close routine, and push the close commit with a remote.',
    'Never merge, and never push the default branch.',
  ],
};

// The lines of a body's section, outside fences.
function sectionLines(text: string, name: string): string[] {
  const lines: string[] = [];
  let section = '';
  let fenced = false;
  for (const line of body(text).split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (!fenced && /^## /.test(line)) section = line.slice(3).trim();
    else if (section === name) lines.push(line);
  }
  return lines;
}
const invariants = (text: string): Item[] => items('', text).filter((i) => i.section === 'Invariants');
const spans = (lines: string[]): string[] => lines.flatMap((l) => [...l.matchAll(/`(specstral set[^`]*)`/g)].map((m) => m[1] ?? ''));
const gates = (lines: string[]): Set<string> => new Set(lines.flatMap((l) => [...l.replace(/`[^`]*`/g, (m) => m.replace(/Gate/g, 'gate')).matchAll(/\bgate ([1-4])\b/gi)].map((m) => `gate ${m[1]}`)));
const firstWords = (item: Item): string => (own(item)[0]?.text ?? '').split(' ').slice(0, 3).join(' ');

// The orders that are a contract: an item whose first sentence says "contract", with numbered nested items.
function orders(roots: Item[]): Array<{ label: string; steps: Item[] }> {
  const found: Array<{ label: string; steps: Item[] }> = [];
  const walk = (item: Item): void => {
    const steps = item.entries.filter((e): e is Item => isItem(e) && e.numbered);
    const label = own(item)[0];
    if (label && /\bcontract\b/.test(label.text) && steps.length > 0) found.push({ label: label.text, steps });
    item.entries.filter(isItem).forEach(walk);
  };
  roots.forEach(walk);
  return found;
}

// The `specstral set` calls of the rule of AC changes, in the ID form of a skill that reads it. Q-047 D-07: that rule
// has one home, so a call that left the skill body for it is not lost.
const AC_CHANGES = join(PLUGIN, 'references/ac-changes.md');
const movedCalls = (skill: string): string[] => {
  const id = ({ quick: 'Q-###', uat: 'M-###' } as Record<string, string>)[skill];
  return id !== undefined && existsSync(AC_CHANGES) ? spans(sectionLines(readFileSync(AC_CHANGES, 'utf8'), 'Invariants')).map((s) => s.replace('<ID>', id)) : [];
};

// What a skill body lost from its `## Invariants` and `## Stop and ask when`, compared with its base body.
function lost(skill: string, base: string, head: string, moved: string[] = []): string[] {
  const issues: string[] = [];
  const [baseLines, headLines] = [sectionLines(base, 'Invariants'), sectionLines(head, 'Invariants')];
  for (const line of baseLines.filter((l) => EQUAL_LABELS.some((label) => l.startsWith(`${label} `)))) if (!headLines.includes(line)) issues.push(`${skill}: lint-equal line: ${line.slice(0, 60)}`);
  const headSpans = [...spans(headLines), ...moved];
  for (const span of new Set(spans(baseLines))) {
    const want = spans(baseLines).filter((s) => s === span).length;
    if (headSpans.filter((s) => s === span).length < want) issues.push(`${skill}: specstral set call: ${span}`);
  }
  const headGates = gates(headLines);
  for (const gate of gates(baseLines)) if (!headGates.has(gate)) issues.push(`${skill}: gate: ${gate}`);
  const headSentences = new Set(invariants(head).flatMap(all).map((s) => s.text));
  for (const sentence of KEPT[skill] ?? []) if (!headSentences.has(normalize(sentence))) issues.push(`${skill}: sentence: ${sentence}`);
  const headOrders = orders(invariants(head));
  for (const order of orders(invariants(base))) {
    const now = headOrders.find((o) => o.label === order.label);
    if (!now) issues.push(`${skill}: order: ${order.label}`);
    else if (now.steps.length !== order.steps.length || now.steps.some((step, i) => firstWords(step) !== firstWords(order.steps[i]!))) issues.push(`${skill}: order steps: ${order.label}: ${now.steps.map(firstWords).join(' | ')}`);
  }
  const stops = (text: string): string[] => sectionLines(text, 'Stop and ask when').filter((l) => l.startsWith('- ')).map((l) => normalize(l.slice(2)));
  const headStops = stops(head);
  for (const stop of stops(base)) if (!headStops.includes(stop)) issues.push(`${skill}: stop: ${stop}`);
  return issues;
}

test('M-038.AC-04: each kept sentence of the list is in its base body\'s ## Invariants, and each order that is a contract is found at the base', () => {
  const base = baseState();
  for (const [skill, kept] of Object.entries(KEPT)) {
    const found = new Set(invariants(base.skills.get(skill) ?? '').flatMap(all).map((s) => s.text));
    for (const sentence of kept) assert.ok(found.has(normalize(sentence)), `the base ${skill} lacks: ${sentence}`);
  }
  const counts = Object.fromEntries(SKILLS.map((s) => [s, orders(invariants(base.skills.get(s) ?? '')).map((o) => o.steps.length)]));
  assert.deepEqual(counts, { define: [], plan: [5], quick: [9], release: [], review: [], setup: [], triage: [7], uat: [] });
});

test('M-038.AC-04: the keep check passes the base and a pointer-only change, and finds a lost lint-equal line, specstral set call, gate, kept sentence, order step, and stop', () => {
  const base = baseState();
  const skill = (name: string) => base.skills.get(name) ?? '';
  const change = (name: string, from: string, to: string) => {
    assert.ok(skill(name).includes(from), `the base ${name} lacks: ${from}`);
    return lost(name, skill(name), skill(name).replace(from, to));
  };
  for (const name of SKILLS) assert.deepEqual(lost(name, skill(name), skill(name)), [], name);
  assert.deepEqual(change('uat', 'the live-write rule of `live-write.md` holds', 'the live-write rule of `${CLAUDE_PLUGIN_ROOT}/references/live-write.md` holds'), []);
  const how = skill('define').split('\n').find((l) => l.startsWith('- Major HOW choice: '))!;
  assert.deepEqual(change('define', `${how}\n`, ''), [`define: lint-equal line: ${how.slice(0, 60)}`]);
  assert.deepEqual(change('uat', 'run `specstral set M-### building` before the first client write', 'before the first client write'), ['uat: specstral set call: specstral set M-### building']);
  assert.deepEqual(change('setup', ' Gate 2 comes before the commit, and the commit, the push or merge, and the protection come after it, by `${CLAUDE_PLUGIN_ROOT}/references/setup-host.md` `## Gate 2` (a contract).', '').filter((i) => !i.startsWith('setup: sentence')), ['setup: gate: gate 2']);
  assert.deepEqual(change('triage', ' Push nothing, also with a protected default branch.', ''), ['triage: sentence: Push nothing, also with a protected default branch.']);
  const step7 = skill('triage').split('\n').find((l) => l.startsWith('  7. '))!;
  assert.deepEqual(change('triage', `\n${step7}`, ''), [`triage: order steps: the order is a contract: the start routine | a clean working | with an input | with an active | the questions of | on the yes`]);
  assert.deepEqual(change('quick', '  3. The input, then', '  3. Then the input,'), [`quick: order steps: a new quick in this order a contract: ${orders(invariants(skill('quick')))[0]!.steps.map((s, i) => (i === 2 ? 'then the input' : firstWords(s))).join(' | ')}`]);
  assert.deepEqual(change('define', '- The spec conflicts with `constitution.md`.\n', ''), ['define: stop: the spec conflicts with constitution md']);
});

test('M-038.AC-04: each of the eight skill bodies still holds, in its ## Invariants, each gate with its answer, each specstral set call, each confirmation rule, each lint-equal line, and one line per step of each contract order; and its ## Stop and ask when list, compared with 4c3c1a1', () => {
  const [base, head] = [baseState(), headState()];
  assert.deepEqual(SKILLS.flatMap((s) => lost(s, base.skills.get(s) ?? '', head.skills.get(s) ?? '', movedCalls(s))), []);
});
