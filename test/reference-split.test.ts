import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatIssue, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-037.AC-03: the reference split moves each rule of build-rules.md, review.md, and roadmap-match.md, and each
// workspace rule of start.md, close.md, routing.md, and agents.md, to exactly one plugin reference file, with its
// Why, changed only in its pointers to other rules (D-11: a fixed pointer normalization, no list of rewritten
// rules); each core names its parts in a `## Parts` section (D-08); and the moved lint-equal lines are checked in
// their new homes.
//
// test/golden/m037-base/ holds byte copies of the base files, `git show 6587767:plugin/references/<file>`, so the
// test needs no history (CI checks out one commit). It holds the 7 source files and the 3 other base reference
// files that hold a rule of them too (baseline-review.md, design.md, visual-check.md); the other 15 base
// reference files held none of these rules at the AC-test commit.

const PLUGIN = join(ROOT, 'plugin');
const BASE = join(ROOT, 'test/golden/m037-base');
const SPLIT = ['build-rules.md', 'review.md', 'roadmap-match.md'];
const WORKSPACE_SOURCES = ['start.md', 'close.md', 'routing.md', 'agents.md'];

// Pointer tokens: a code span that names a file or a section, a `<plugin root>/…` path, a link target, and the
// words of a pointer phrase ("below", "of this file", "the X rule of `build-rules.md`", "this file and its parts").
// Case, punctuation, and line breaks do not count.
const POINTER_SPAN = /^(?:## .*|\S*\.(?:md|yaml|yml|json|ts|sh)|.*<plugin root>.*|.*\$\{CLAUDE_PLUGIN_ROOT\}.*)$/;
const POINTER_WORDS = new Set(['of', 'in', 'by', 'see', 'from', 'at', 'the', 'this', 'that', 'these', 'those', 'its', 'file', 'files', 'rule', 'rules', 'section', 'part', 'parts', 'core', 'below', 'above', 'here']);

function normalize(text: string): string {
  const spans = text.replace(/`([^`]*)`/g, (_m, inner: string) => (POINTER_SPAN.test(inner.trim()) ? ' ' : ` ${inner} `));
  const plain = spans.replace(/<plugin root>\/\S+/g, ' ').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  return (plain.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? []).filter((w) => !POINTER_WORDS.has(w)).join(' ');
}

// The sentences of a line; a period inside a code span ends none.
function sentences(line: string): string[] {
  const spans: string[] = [];
  const masked = line.replace(/`[^`]*`/g, (m) => `\u0000${spans.push(m) - 1}\u0000`);
  return masked.split(/(?<=[.!?][)"*]?)\s+(?=[A-Z\u0000(\[<"*0-9])/).map((s) => s.replace(/\u0000(\d+)\u0000/g, (_m, i: string) => spans[Number(i)] ?? ''));
}

const WORKSPACE_RULE = /workspace mode|`workspace:`|client repo/i;

interface Rule {
  file: string;
  sentence: string;
  text: string;
}

// The rules of a file: each sentence of each list item and paragraph line of its sections, but the intro and
// `## Goal` (each part may restate its reader and goal); no heading, table row, or fenced line. With
// workspaceOnly, only the sentences that name workspace mode, the `workspace:` key, or the client repo. A
// sentence of fewer than 4 words after the normalization is no rule of its own.
function rules(file: string, text: string, workspaceOnly: boolean): Rule[] {
  const found: Rule[] = [];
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
      continue;
    }
    const trimmed = line.trim();
    if (section === '' || section === 'Goal' || trimmed === '' || trimmed.startsWith('|')) continue;
    for (const sentence of sentences(trimmed.replace(/^(?:[-*]|\d+\.)\s+/, ''))) {
      const normal = normalize(sentence);
      if (normal.split(' ').length < 4 || (workspaceOnly && !WORKSPACE_RULE.test(sentence))) continue;
      found.push({ file, sentence, text: normal });
    }
  }
  return found;
}

// The times that a normalized file text holds a rule, by file.
function count(rule: Rule, files: Map<string, string>): Map<string, number> {
  const found = new Map<string, number>();
  for (const [file, text] of files) {
    let n = 0;
    for (let at = text.indexOf(` ${rule.text} `); at !== -1; at = text.indexOf(` ${rule.text} `, at + rule.text.length + 1)) n++;
    if (n > 0) found.set(file, n);
  }
  return found;
}

const total = (found: Map<string, number>): number => [...found.values()].reduce((a, b) => a + b, 0);

// The rules that are in no reference file (a cut), or that the reference files hold more times than at the base
// (a copy). A sentence that the base held more than once (a short generic one inside a longer rule, or an
// `- App run:` copy) may stay as many times; a move keeps the count.
function misplaced(base: Map<string, string>, head: Map<string, string>): string[] {
  const normal = (files: Map<string, string>) => new Map([...files].map(([file, text]) => [file, ` ${normalize(text)} `]));
  const [baseText, headText] = [normal(base), normal(head)];
  const all = [...SPLIT.flatMap((f) => rules(f, base.get(f) ?? '', false)), ...WORKSPACE_SOURCES.flatMap((f) => rules(f, base.get(f) ?? '', true))];
  return all.flatMap((rule) => {
    const now = count(rule, headText);
    const allowed = Math.max(1, total(count(rule, baseText)));
    if (now.size === 0) return [`cut: ${rule.file}: ${rule.sentence}`];
    if (total(now) > allowed) return [`copied to ${[...now.keys()].join(', ')}: ${rule.file}: ${rule.sentence}`];
    return [];
  });
}

const baseFiles = (): Map<string, string> => new Map(readdirSync(BASE).filter((f) => f.endsWith('.md')).sort().map((f) => [f, readFileSync(join(BASE, f), 'utf8')]));
const headFiles = (): Map<string, string> => new Map(readdirSync(join(PLUGIN, 'references')).filter((f) => f.endsWith('.md')).sort().map((f) => [f, readFileSync(join(PLUGIN, 'references', f), 'utf8')]));

test('M-037.AC-03: the rule check finds a rule cut from every reference file and a rule copied to a second one, and passes a pointer-only change', () => {
  const base = baseFiles();
  for (const file of [...SPLIT, ...WORKSPACE_SOURCES]) assert.ok(base.has(file), `test/golden/m037-base/${file} is missing`);
  assert.deepEqual(misplaced(base, base), []);
  const rule = '- Never hard-code values to pass a test. Why: a hard-coded pass hides a missing behavior.\n';
  const buildRules = base.get('build-rules.md') ?? '';
  assert.ok(buildRules.includes(rule), 'the base build-rules.md lacks the hard-code rule');
  const cut = new Map(base).set('build-rules.md', buildRules.replace(rule, ''));
  assert.deepEqual(misplaced(base, cut), ['cut: build-rules.md: Never hard-code values to pass a test.', 'cut: build-rules.md: Why: a hard-coded pass hides a missing behavior.']);
  const copied = new Map(base).set('review.md', `${base.get('review.md') ?? ''}\n${rule}`);
  assert.deepEqual(misplaced(base, copied), ['copied to build-rules.md, review.md: build-rules.md: Never hard-code values to pass a test.', 'copied to build-rules.md, review.md: build-rules.md: Why: a hard-coded pass hides a missing behavior.']);
  const pointer = '- Deliver what the spec asks. An extra is not built: it becomes a backlog row by `<plugin root>/references/close.md`.';
  assert.ok(buildRules.includes(pointer), 'the base build-rules.md lacks the deliver rule');
  const moved = new Map(base).set('build-rules.md', buildRules.replace(pointer, '- Deliver what the spec asks. An extra is not built: it becomes a backlog row by the close rules below.'));
  assert.deepEqual(misplaced(base, moved), []);
});

test('M-037.AC-03: each rule of build-rules.md, review.md, and roadmap-match.md, and each workspace rule of start.md, close.md, routing.md, and agents.md at 6587767, is in exactly one plugin reference file with its Why, changed only in its pointers', () => {
  assert.deepEqual(misplaced(baseFiles(), headFiles()), []);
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

test('M-037.AC-03: each core file names each of its parts in a ## Parts section after its intro, one line per part with the condition under which a session reads it', () => {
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

// A copy of the plugin's .md files.
function pluginCopy(): string {
  const dir = tempDir('specstral-split-');
  cpSync(PLUGIN, dir, { recursive: true, filter: (src) => !src.startsWith(join(PLUGIN, 'bin')) });
  return dir;
}

for (const [label, home, rule] of HOMES) {
  test(`M-037.AC-03: the ${label} line of ${home} is lint-checked there: a differing or missing line fails with rule ${rule} and names ${home}`, () => {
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
