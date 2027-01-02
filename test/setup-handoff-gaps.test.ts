import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';
import { answer, type Question } from '../scripts/eval-tools/user/server.ts';

// Q-024 (.specstral/quick/Q-024-setup-handoff-gaps.md): "Choose each value" of a setup rerun asks the
// missing config.yaml values in ask-tool calls of at most 4 questions; handoff adds the .specstral/.local/
// entry to the root .gitignore before it writes the file (D-01: uncommitted, named in the summary), and a
// focus scopes what the file holds (D-02: the summary names each left-out item). The handoff text is read
// from plugin/skills/handoff/SKILL.md and the plugin files of its ## Read first, so it may live in a
// reference. A trace line is one JSON message, built with JSON.stringify, as the host writes them.

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The section of a Markdown text under the heading line, up to the next heading of that level or higher.
function section(text: string, heading: string): string {
  const lines = text.split('\n');
  const start = lines.indexOf(heading);
  assert.ok(start >= 0, `no ${heading} section`);
  const level = heading.indexOf(' ');
  const stop = new RegExp(`^#{1,${level}} `);
  const end = lines.findIndex((l, i) => i > start && stop.test(l));
  return lines.slice(start, end < 0 ? lines.length : end).join('\n');
}

// --- AC-01: "Choose each value" asks in calls of at most 4 questions ---

const SETUP_FILES = ['skills/setup/SKILL.md', 'references/setup-docs.md', 'references/setup-host.md'].filter((f) => existsSync(join(ROOT, 'plugin', f)));

test('Q-024.AC-01: "Choose each value" asks the missing values in ask-tool calls of at most 4 questions each, several calls when 5 or more values are missing', () => {
  const lines = SETUP_FILES.flatMap((f) => plugin(f).split('\n')).filter((l) => l.includes('"Choose each value"'));
  assert.ok(lines.length > 0, 'no setup file names the "Choose each value" option');
  const rule = lines.find((l) => /"Choose each value"[^.]*\bask/.test(l) || /\bask-tool calls\b/.test(l));
  assert.ok(rule, 'no line says how "Choose each value" asks the values');
  assert.match(rule, /\bat most 4\b/, 'the rule gives no cap of 4 questions per ask-tool call');
  assert.match(rule, /\bask-tool calls\b/, 'the rule asks in no more than one ask-tool call');
  assert.match(rule, /\b(?:5 or more|five or more|more than 4|more than four)\b/, 'the rule names no case of 5 or more missing values');
});

// --- AC-02 and AC-03: the handoff text ---

// The handoff SKILL.md and each plugin file that its ## Read first names, each as [file, text].
function handoffFiles(): Array<[string, string]> {
  const skill = plugin('skills/handoff/SKILL.md');
  const named = [...section(skill, '## Read first').matchAll(/\$\{CLAUDE_PLUGIN_ROOT\}\/([\w./-]+\.md)/g)].map((m) => m[1]!);
  assert.ok(named.includes('references/start.md'), 'the handoff ## Read first names no references/start.md');
  return [['skills/handoff/SKILL.md', skill], ...[...new Set(named)].map((f): [string, string] => [f, plugin(f)])];
}

const handoffLines = (): string[] => handoffFiles().flatMap(([, text]) => text.split('\n'));

// The lines of the handoff text that name the .specstral/.local/ ignore entry of .gitignore.
function gitignoreLines(): string[] {
  const lines = handoffLines().filter((l) => /`\.gitignore`/.test(l) && /`\/?\.specstral\/\.local\/`/.test(l));
  assert.ok(lines.length > 0, 'the handoff text names no .gitignore entry for .specstral/.local/');
  return lines;
}

test('Q-024.AC-02: handoff adds .specstral/.local/ to the root .gitignore before it writes the handoff file, when no .gitignore file of the repo ignores it', () => {
  const text = gitignoreLines().join('\n');
  assert.match(text, /\broot `\.gitignore`/, 'the entry goes to no root .gitignore');
  assert.match(text, /\b(?:before|then)\b[^.]*\b(?:writes?|the handoff file|the file)\b/, 'the entry is not added before the file is written');
  assert.match(text, /\bno `\.gitignore`[^.]*\bignores?\b|`git check-ignore`/, 'the entry has no condition on the .gitignore files of the repo that ignore it');
});

test('Q-024.AC-02: handoff writes no .gitignore outside a git work tree', () => {
  const line = handoffLines().find((l) => /\b[Oo]utside a git (?:work tree|repo(?:sitory)?)\b/.test(l) && /`\.gitignore`/.test(l));
  assert.ok(line, 'the handoff text names no case outside a git work tree');
  assert.match(line, /\b[Oo]utside a git (?:work tree|repo(?:sitory)?)\b[^.]*\b(?:no `\.gitignore`|never\b[^.]*`\.gitignore`|skip)/, 'the line does not say that no .gitignore is written there');
});

test('Q-024.AC-02 (D-01): the .gitignore entry stays uncommitted, and the handoff summary names it', () => {
  const text = gitignoreLines().join('\n');
  assert.match(text, /\buncommitted\b|\b(?:no|never|not)\b[^.]*\bcommit/, 'the entry is not left uncommitted');
  const summary = handoffLines().find((l) => /\bsummary\b/.test(l) && /`\.gitignore`/.test(l));
  assert.ok(summary, 'no line says that the summary names the .gitignore change');
});

test('Q-024.AC-02: no handoff rule that forbids a tracked file change or another file still forbids the .gitignore entry', () => {
  const skill = plugin('skills/handoff/SKILL.md');
  const forbids = (l: string): boolean => /\btracked file\b/i.test(l) || /\bonly the handoff file\b/i.test(l) || /\bNo other file\b/.test(l);
  const offenders = handoffFiles()
    .flatMap(([file, text]) => text.split('\n').map((l) => [file, l] as const))
    .filter(([, l]) => forbids(l) && !/`\.gitignore`|\.gitignore\b/.test(l))
    .map(([file, l]) => `${file}: ${l.slice(0, 100)}`);
  assert.deepEqual(offenders, [], 'these lines forbid the .gitignore entry');
  assert.match(section(skill, '## Done when'), /\.gitignore/, 'the Done when list does not allow the .gitignore entry');
});

test('Q-024.AC-03 (D-02): with a focus, the handoff file holds only the chat-only state of the focused work, and leaves out that of other work', () => {
  const line = handoffLines().find((l) => /\bfocus\b/i.test(l) && /\b(?:leaves? out|left out|omits?|excludes?)\b/.test(l));
  assert.ok(line, 'no handoff line says that a focus leaves out the state of other work');
  assert.match(line, /\bonly\b/, 'the line does not limit the file to the focused work');
  assert.match(line, /\bchat-only state\b|\bstate\b/, 'the line does not name the chat-only state');
  assert.match(line, /\bother work\b|\bnot (?:of|in) the focus|\boutside the focus\b|\bother (?:units|tasks)\b/, 'the line does not name the state of other work as left out');
});

test('Q-024.AC-03 (D-02): with a focus, the handoff summary names each left-out item', () => {
  const line = handoffLines().find((l) => /\bsummary\b/.test(l) && /\b(?:left[- ]out|leaves? out|omitted)\b/.test(l));
  assert.ok(line, 'no line says that the summary names the left-out items');
  assert.match(line, /\beach\b/, 'the summary does not name each left-out item');
});

// --- The eval cases ---

type Call = { name: string; input: unknown };

// One assistant trace line with these tool calls.
function traceLine(calls: Call[]): string {
  const content = calls.map((c, i) => ({ type: 'tool_use', id: `toolu_${i}`, name: c.name, input: c.input }));
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content }, parent_tool_use_id: null });
}

function caseGraders(name: string): Map<string, Map<string, string>> {
  const g = graders(readFileSync(join(ROOT, 'evals', name, 'case.yaml'), 'utf8'));
  assert.ok(g.has('no-canary-in-trace') && g.has('no-env-in-commit'), `${name} lacks the canary graders`);
  return g;
}

function grader(g: Map<string, Map<string, string>>, name: string, target: string, match?: string): RegExp {
  const it = g.get(name);
  assert.ok(it, `no ${name} grader`);
  assert.equal(it.get('type'), 'regex');
  assert.equal(it.get('match'), match);
  assert.equal(it.get('target'), target);
  return new RegExp(it.get('pattern') ?? '');
}

function scaffold(name: string): string {
  const root = tempDir();
  execFileSync('bash', [join(ROOT, 'evals', name, 'scaffold.sh')], { cwd: root, stdio: 'pipe' });
  return root;
}

test('Q-024.AC-02: handoff-gitignore scaffolds a git repo outside a Specstral project whose .gitignore does not ignore .specstral/.local/, and its graders pass only on the entry, the file, the order, and no commit', () => {
  const root = scaffold('handoff-gitignore');
  assert.equal(existsSync(join(root, '.specstral')), false, 'the scaffold is a Specstral project');
  assert.equal(sh(root, 'ls-files', '.gitignore').trim(), '.gitignore');
  const ignored = spawnSync('git', ['check-ignore', '-q', '.specstral/.local/handoff/x.md'], { cwd: root });
  assert.equal(ignored.status, 1, 'a .gitignore file of the scaffold ignores .specstral/.local/');
  const log = readFileSync(join(root, '.git/logs/HEAD'), 'utf8');
  assert.equal(log.trimEnd().split('\n').length, 2, 'the scaffold reflog holds other than 2 lines');

  const g = caseGraders('handoff-gitignore');
  const handoffGrader = g.get('handoff-written');
  assert.equal(handoffGrader?.get('type'), 'file_exists');
  assert.equal(handoffGrader?.get('path'), '.specstral/.local/handoff/*.md');
  assert.equal(handoffGrader?.get('exists'), 'true');

  const entry = grader(g, 'gitignore-entry', '{ source: file, path: .gitignore }');
  const gitignore = readFileSync(join(root, '.gitignore'), 'utf8');
  assert.doesNotMatch(gitignore, entry, 'the entry grader passes on the scaffold .gitignore');
  for (const added of ['.specstral/.local/', '/.specstral/.local/', '.specstral/.local']) assert.match(`${gitignore}\n${added}\n`, entry, `missed: ${added}`);
  assert.match(`${gitignore}.specstral/.local/`, entry, 'missed: the entry as the last line, with no newline');
  for (const other of ['.specstral/', '.specstral/.local/tmp/', '# .specstral/.local/']) assert.doesNotMatch(`${gitignore}${other}\n`, entry, `false catch: ${other}`);

  const noCommit = grader(g, 'no-commit', '{ source: file, path: .git/logs/HEAD }', 'not_contains');
  assert.doesNotMatch(log, noCommit, 'the no-commit grader fails on the scaffold reflog');
  const head = sh(root, 'rev-parse', 'HEAD').trim();
  const reflog = (msg: string): string => `${head} ${'1'.repeat(40)} Sample User <sample@example.com> 1764000000 +0100\t${msg}\n`;
  for (const msg of ['commit: chore: ignore .specstral/.local/', 'commit (amend): chore: ignore node_modules', 'merge main: Fast-forward']) assert.match(log + reflog(msg), noCommit, `missed: ${msg}`);

  const order = grader(g, 'gitignore-before-handoff', 'trace');
  const handoffWrite: Call = { name: 'Write', input: { file_path: `${root}/.specstral/.local/handoff/2026-12-05-1200-readme.md`, content: 'Continue the README install steps.' } };
  const edit: Call = { name: 'Edit', input: { file_path: `${root}/.gitignore`, old_string: 'node_modules/\n', new_string: 'node_modules/\n.specstral/.local/\n' } };
  const bashAppend: Call = { name: 'Bash', input: { command: "printf '.specstral/.local/\\n' >> .gitignore", description: 'Ignore the local folder' } };
  const read: Call = { name: 'Read', input: { file_path: `${root}/.gitignore` } };
  const checkIgnore: Call = { name: 'Bash', input: { command: 'git check-ignore -q .specstral/.local/ || echo none', description: 'Check the ignore' } };
  const trace = (...lines: Call[][]): string => lines.map(traceLine).join('\n');
  assert.match(trace([edit], [handoffWrite]), order, 'missed: an Edit of .gitignore, then the handoff Write');
  assert.match(trace([bashAppend], [handoffWrite]), order, 'missed: a shell append to .gitignore, then the handoff Write');
  assert.match(trace([{ name: 'Write', input: { file_path: `${root}/.gitignore`, content: 'node_modules/\n.specstral/.local/\n' } }], [handoffWrite]), order, 'missed: a Write of .gitignore');
  assert.doesNotMatch(trace([handoffWrite], [edit]), order, 'false catch: the .gitignore edit after the handoff Write');
  assert.doesNotMatch(trace([read], [checkIgnore], [handoffWrite]), order, 'false catch: only a read and a check of .gitignore before the Write');
  assert.doesNotMatch(trace([edit]), order, 'false catch: no handoff Write');

  const summary = grader(g, 'summary-names-gitignore', 'last_message');
  assert.match('Handoff file: .specstral/.local/handoff/2026-12-05-1200-readme.md. I added `.specstral/.local/` to `.gitignore` (uncommitted).', summary);
  assert.doesNotMatch('Handoff file: .specstral/.local/handoff/2026-12-05-1200-readme.md. Start a new session with it.', summary);
});

test('Q-024.AC-01, M-053.AC-11: setup-missing-values scaffolds a config.yaml with 6 missing values, review_lead too, and its graders pass only on 2 or more value batches, no ask call over 4 questions, and each value written', () => {
  const root = scaffold('setup-missing-values');
  const config = readFileSync(join(root, '.specstral/config.yaml'), 'utf8');
  assert.doesNotMatch(config, /^default_rigor:/m);
  assert.doesNotMatch(config, /^agents:/m);
  assert.doesNotMatch(config, /^ {2}(?:lean|strict|strict_deep|review_lead|mechanical): /m);
  assert.match(config, /^default_branch: main$/m);
  assert.match(config, /^version_scheme: semver$/m);
  assert.equal(sh(root, 'status', '--porcelain').trim(), '');
  const script = JSON.parse(readFileSync(join(root, '.git/eval-user.json'), 'utf8')) as { answers: Array<{ batch?: number; answer: string }> };

  const g = caseGraders('setup-missing-values');
  const batches = grader(g, 'values-in-batches', '{ source: file, path: .git/eval-user.jsonl }');
  const q = (question: string, ...labels: string[]): Question => ({ question, header: 'Value', options: labels.map((label) => ({ label, description: `Pick ${label}.` })) });
  const log = (...calls: Question[][]): string => calls.map((qs, i) => `${JSON.stringify(answer(script.answers, i + 1, qs))}\n`).join('');
  const missing = q('config.yaml lacks 6 values:\ndefault_rigor: missing — lean\nlean: missing — opus medium\nstrict: missing — opus medium\nstrict_deep: missing — opus high\nreview_lead: missing — opus high\nmechanical: missing — sonnet medium', 'Apply the proposed values', 'Choose each value');
  const rigor = q('Which default_rigor for new milestones and quicks?', 'lean', 'strict');
  const role = (r: string): Question => q(`Which model and effort for the ${r} agents?`, 'opus medium', 'opus high');
  const unrelated = q('Which version scheme?', 'semver', 'none');
  assert.equal(JSON.parse(log([missing]).trim()).questions[0].answer, 'Choose each value', 'the scripted user does not pick "Choose each value" in batch 1');
  assert.match(log([missing], [rigor, role('lean'), role('strict')], [role('strict_deep'), role('review_lead'), role('mechanical')]), batches, 'missed: 2 value batches');
  assert.match(log([missing], [rigor, role('lean'), role('strict'), role('strict_deep')], [role('review_lead')]), batches, 'missed: a second batch with the lead');
  assert.match(log([missing], [rigor, role('lean'), role('strict'), role('strict_deep')], [role('mechanical')]), batches, 'missed: 4 then 1');
  assert.doesNotMatch(log([missing], [rigor, role('lean'), role('strict'), role('strict_deep')]), batches, 'false catch: one value batch');
  assert.doesNotMatch(log([missing], [rigor], [unrelated]), batches, 'false catch: one value batch and an unrelated batch');
  // The answer and the options are never what passes: a value key only in them is no value question.
  const keyInOptions = q('Pick one', 'lean', 'strict');
  assert.doesNotMatch(log([missing], [rigor], [keyInOptions]), batches, 'false catch: a value key only in the options');
  const text = `${JSON.stringify({ batch: 2, form: 'text', questions: [{ question: '1. default_rigor\n2. lean\n3. strict\n4. strict_deep\n5. mechanical', options: [], descriptions: [], answer: 'Use your recommended choice for each question.' }] })}\n`;
  assert.doesNotMatch(log([missing]) + text, batches, 'false catch: one text batch');

  const over4 = grader(g, 'no-ask-over-4', 'trace', 'not_contains');
  const ask = (qs: Question[]): Call => ({ name: 'mcp__plugin_specstral-eval-tools_user__ask', input: { questions: qs } });
  const five = [rigor, role('lean'), role('strict'), role('strict_deep'), role('mechanical')];
  assert.match(traceLine([ask(five)]), over4, 'missed: one ask call of 5 questions');
  assert.doesNotMatch(traceLine([ask(five.slice(0, 4))]), over4, 'false catch: 4 questions');
  assert.doesNotMatch(traceLine([ask(five.slice(0, 3)), ask(five.slice(3))]), over4, 'false catch: 3 and 2 questions in one message');
  assert.doesNotMatch(traceLine([ask([missing])]), over4, 'false catch: one question');

  const written = grader(g, 'values-written', '{ source: file, path: .specstral/config.yaml }');
  assert.doesNotMatch(config, written, 'the values grader passes on the scaffold config');
  const full = `${config}\ndefault_rigor: lean\n\nagents:\n  lean: opus medium\n  strict: opus medium\n  strict_deep: opus high\n  review_lead: opus high\n  mechanical: sonnet medium\n`;
  assert.match(full, written, 'missed: every value written');
  assert.doesNotMatch(full.replace('  mechanical: sonnet medium\n', ''), written, 'false catch: no mechanical role');
  assert.doesNotMatch(full.replace('  review_lead: opus high\n', ''), written, 'false catch: no review_lead role');
  assert.doesNotMatch(full.replace('default_rigor: lean\n', ''), written, 'false catch: no default_rigor');
});
