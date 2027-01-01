import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { lintPlugin, lintReadme, formatIssue } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

const OUTLINE = ['Goal', 'Read first', 'Invariants', 'Output', 'Done when', 'Stop and ask when'];

function skill(body: string, frontmatter = 'name: demo\ndescription: Demo command.\ndisable-model-invocation: true'): string {
  return `---\n${frontmatter}\n---\n\n# Demo\n\n${body}`;
}

function outline(extra = ''): string {
  return OUTLINE.map((h) => `## ${h}\n\nText.\n`).join('\n') + extra;
}

const OPENAI = 'policy:\n  allow_implicit_invocation: false\n';

// A plugin folder. Each skill gets its openai.yaml unless the files give one (null: no file).
function plugin(files: Record<string, string | null>): string {
  const dir = tempDir('specstral-lint-');
  const flags = Object.fromEntries(Object.keys(files).filter((p) => p.endsWith('/SKILL.md')).map((p) => [p.replace('SKILL.md', 'agents/openai.yaml'), OPENAI]));
  for (const [path, content] of Object.entries({ ...flags, ...files })) {
    if (content === null) continue;
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

function rules(files: Record<string, string | null>): string[] {
  return lintPlugin(plugin(files)).map((i) => `${i.level} ${i.rule}`);
}

test('a skill with the outline, the user-only flag, and existing references passes', () => {
  const dir = plugin({
    'skills/demo/SKILL.md': skill(outline('Read `${CLAUDE_PLUGIN_ROOT}/references/start.md` and [the guide](../../references/start.md).\n')),
    'references/start.md': 'Start.\n',
  });
  assert.deepEqual(lintPlugin(dir), []);
});

test('uppercase emphasis fails, but not inside code', () => {
  assert.deepEqual(rules({ 'references/a.md': 'You MUST do it.\n' }), ['error emphasis']);
  assert.deepEqual(rules({ 'references/a.md': 'Run `MUST` and\n```\nNEVER\n```\n' }), []);
  assert.deepEqual(rules({ 'references/a.md': 'The CLI writes the AC and UAT IDs.\n' }), []);
});

test('banned phrases fail', () => {
  for (const phrase of ['Double-check the result.', 'Then verify your work.', 'Think carefully.', 'Go step by step.']) {
    assert.deepEqual(rules({ 'references/a.md': `${phrase}\n` }), ['error phrase'], phrase);
  }
});

test('M-034.AC-04: an in-doubt, think-less, or tool-minimizing line fails with its rule, file, and line, in each variant of D-06', () => {
  const lines: Array<[string, string]> = [
    ['in-doubt', 'When in doubt, ask.'],
    ['in-doubt', 'If you are IN DOUBT about the scope, stop.'],
    ['think-less', 'Think less on small steps.'],
    ['think-less', 'think briefly, then act.'],
    ['think-less', 'Think quickly.'],
    ["think-less", "Don't overthink the plan."],
    ['think-less', 'Don’t think about it.'],
    ['think-less', 'Do not reason about the rest.'],
    ['think-less', 'No need to think here.'],
    ['think-less', 'Avoid reasoning at length.'],
    ['tool-minimizing', 'Minimize tool calls.'],
    ['tool-minimizing', 'Reduce the number of tool calls.'],
    ['tool-minimizing', 'Limit tool use.'],
    ['tool-minimizing', 'Use as few tool calls as you can.'],
    ['tool-minimizing', 'Make fewer tool calls.'],
    ['tool-minimizing', 'Call tools only when strictly necessary.'],
    ['tool-minimizing', 'Use tools only when necessary.'],
  ];
  for (const [rule, line] of lines) {
    const issues = lintPlugin(plugin({ 'references/a.md': `# A\n\nText.\n${line}\n` }));
    assert.deepEqual(issues.map((i) => formatIssue(i).split(': ')[0]), [`error plugin/references/a.md:4 ${rule}`], line);
  }
});

test('M-034.AC-04: lines near the reader rules pass, and the plugin text passes them', () => {
  for (const line of ['No doubt it works.', 'Think about the reason first.', 'A change of a handful of tool calls.', 'The reason: do not repeat it.', 'Use the tool when the file exists.']) {
    assert.deepEqual(rules({ 'references/a.md': `${line}\n` }), [], line);
  }
  assert.deepEqual(lintPlugin(join(ROOT, 'plugin')).filter((i) => ['in-doubt', 'think-less', 'tool-minimizing'].includes(i.rule)), []);
});

test('the reader rules hold in a code fence and an inline code span', () => {
  assert.deepEqual(rules({ 'references/a.md': '```\nWhen in doubt, ask.\n```\n' }), ['error in-doubt']);
  assert.deepEqual(rules({ 'references/a.md': 'The brief says `Minimize tool calls.` here.\n' }), ['error tool-minimizing']);
});

test('reworded reader-rule lines fail too', () => {
  const lines: Array<[string, string]> = [
    ['in-doubt', 'When in  doubt, ask.'],
    ['think-less', 'Do  not think about it.'],
    ['think-less', 'No need  to  reason here.'],
    ['tool-minimizing', 'Minimize your tool calls.'],
    ['tool-minimizing', 'Reduce number of tool calls.'],
    ['tool-minimizing', 'Limit the count of your tool calls.'],
    ['tool-minimizing', 'Reduce  a  number  of  tool  calls.'],
    ['tool-minimizing', 'Only use tools when necessary.'],
    ['tool-minimizing', 'Only call the tools when strictly necessary.'],
    ['tool-minimizing', 'Use tools  only  when  strictly  necessary.'],
  ];
  for (const [rule, line] of lines) assert.deepEqual(rules({ 'references/a.md': `${line}\n` }), [`error ${rule}`], line);
});

test('a missing referenced file fails', () => {
  assert.deepEqual(rules({ 'references/a.md': 'Read <plugin root>/references/missing.md.\n' }), ['error reference']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline('Read ${CLAUDE_PLUGIN_ROOT}/references/missing.md.\n')) }), ['error reference']);
  assert.deepEqual(rules({ 'references/a.md': 'See [b](b.md).\n' }), ['error reference']);
  assert.deepEqual(rules({ 'references/a.md': 'See [web](https://example.com) and <plugin root>/templates/<name>.md.\n' }), []);
});

test('the plugin root variable is allowed only in SKILL.md', () => {
  const files = { 'references/start.md': 'Start.\n', 'templates/x.md': 'X.\n' };
  assert.deepEqual(rules({ ...files, 'skills/demo/SKILL.md': skill(outline('Read `${CLAUDE_PLUGIN_ROOT}/references/start.md`.\n')) }), []);
  assert.deepEqual(rules({ ...files, 'references/a.md': 'Copy <plugin root>/templates/x.md.\n' }), []);
  assert.deepEqual(rules({ ...files, 'references/a.md': 'Copy `${CLAUDE_PLUGIN_ROOT}/templates/x.md`.\n' }), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'agents/a.md': 'Read ${CLAUDE_PLUGIN_ROOT}/references/start.md.\n' }).filter((r) => r !== 'error outline'), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'skills/demo/notes.md': 'Read ${CLAUDE_PLUGIN_ROOT}/references/start.md.\n' }), ['error plugin-root']);
  assert.deepEqual(rules({ ...files, 'skills/demo/SKILL.md': skill(outline('Read <plugin root>/references/start.md.\n')) }), ['error plugin-root']);
});

test('a skill without the outline sections or in the wrong order fails', () => {
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill('## Goal\n\nText.\n') }), ['error outline']);
  const swapped = outline().replace('## Goal', '## TMP').replace('## Invariants', '## Goal').replace('## TMP', '## Invariants');
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(swapped) }), ['error outline']);
});

test('an agent needs the agent outline', () => {
  const agent = ['Goal', 'Invariants', 'Return', 'Done when'].map((h) => `## ${h}\n\nText.\n`).join('\n');
  assert.deepEqual(rules({ 'agents/reviewer.md': agent }), []);
  assert.deepEqual(rules({ 'agents/reviewer.md': '## Goal\n\nText.\n' }), ['error outline']);
});

test('a skill without disable-model-invocation fails', () => {
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), 'name: demo\ndescription: Demo.') }), ['error user-only']);
});

test('caps warn at the cap and fail over 1.5x', () => {
  const long = (n: number) => 'x'.repeat(n);
  const flags = 'disable-model-invocation: true';
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), `name: demo\ndescription: ${long(251)}\n${flags}`) }), ['warn cap']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(), `name: demo\ndescription: ${long(376)}\n${flags}`) }), ['error cap']);
  // A skill body fails over its cap (M-038.AC-02, D-02).
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(long(12_001))) }), ['error cap']);
  assert.deepEqual(rules({ 'skills/demo/SKILL.md': skill(outline(long(18_001))) }), ['error cap']);
  assert.deepEqual(rules({ 'references/start.md': long(8_500) }), []);
  assert.deepEqual(rules({ 'references/start.md': long(8_501) }), ['warn cap']);
  assert.deepEqual(rules({ 'references/start.md': long(12_751) }), ['error cap']);
});

test('caps count code points, not UTF-16 units', () => {
  assert.deepEqual(rules({ 'references/start.md': '😀'.repeat(8_000) }), []);
});

test('a skill without the openai.yaml user-only flag fails', () => {
  const demo = { 'skills/demo/SKILL.md': skill(outline()) };
  assert.deepEqual(rules({ ...demo, 'skills/demo/agents/openai.yaml': null }), ['error user-only']);
  assert.deepEqual(rules({ ...demo, 'skills/demo/agents/openai.yaml': 'policy:\n  allow_implicit_invocation: true\n' }), ['error user-only']);
  assert.deepEqual(rules({ ...demo, 'skills/demo/agents/openai.yaml': 'allow_implicit_invocation: false\n' }), ['error user-only']);
  assert.deepEqual(rules({ ...demo, 'skills/demo/agents/openai.yaml': 'interface:\n  display_name: Demo\npolicy:\n  other: 1\n  allow_implicit_invocation: false\n' }), []);
});

test('the severity and confidence definitions of review.md and reviewer.md are equal', () => {
  const review = readFileSync(join(ROOT, 'plugin/references/review.md'), 'utf8');
  const reviewer = readFileSync(join(ROOT, 'plugin/agents/reviewer.md'), 'utf8');
  const files = (a: string, b: string) => ({ 'references/review.md': a, 'agents/reviewer.md': b });
  const only = (a: string, b: string) => rules(files(a, b)).filter((r) => r.endsWith('review-tables'));
  assert.deepEqual(only(review, reviewer), []);
  assert.deepEqual(only(review, reviewer.replace('High = an AC not met', 'High = an AC not met or slow')), ['error review-tables']);
  assert.deepEqual(only(review.replace('| Medium | Wrong behavior', '| Medium | Any behavior'), reviewer), ['error review-tables']);
  assert.deepEqual(only(review, reviewer.replace('`medium` = a traced code path', '`medium` = a code path')), ['error review-tables']);
});

test('the severity definitions of review.md and verifier.md are equal; the verifier has no confidence table', () => {
  const review = readFileSync(join(ROOT, 'plugin/references/review.md'), 'utf8');
  const verifier = readFileSync(join(ROOT, 'plugin/agents/verifier.md'), 'utf8');
  assert.doesNotMatch(verifier, /Confidence:/);
  const only = (a: string, b: string) => rules({ 'references/review.md': a, 'agents/verifier.md': b }).filter((r) => r.endsWith('review-tables'));
  assert.deepEqual(only(review, verifier), []);
  assert.deepEqual(only(review, verifier.replace('Critical = a security hole', 'Critical = a hole')), ['error review-tables']);
  assert.deepEqual(only(review.replace('| Low | Style, naming', '| Low | Naming'), verifier), ['error review-tables']);
});

test('the major HOW line of the define skill, build-rules.md, and the implementer is equal', () => {
  const define = readFileSync(join(ROOT, 'plugin/skills/define/SKILL.md'), 'utf8');
  const build = readFileSync(join(ROOT, 'plugin/references/build-rules.md'), 'utf8');
  const implementer = readFileSync(join(ROOT, 'plugin/agents/implementer.md'), 'utf8');
  const only = (a: string, b: string, c: string) => rules({ 'skills/define/SKILL.md': a, 'references/build-rules.md': b, 'agents/implementer.md': c }).filter((r) => r.endsWith('major-how'));
  assert.deepEqual(only(define, build, implementer), []);
  assert.deepEqual(only(define, build.replace('a new runtime dependency or external service, ', ''), implementer), ['error major-how']);
  assert.deepEqual(only(define, build, implementer.replace('a new or changed public interface', 'a new interface')), ['error major-how']);
  assert.deepEqual(only(define.replace('- Major HOW choice: ', '- Major choice: '), build, implementer), ['error major-how', 'error major-how']);
});

test('the app-run line of the reviewer is equal in the verifier, checker, implementer, test writer, visual check, build rules, and review', () => {
  const files = ['agents/reviewer.md', 'agents/verifier.md', 'agents/checker.md', 'agents/implementer.md', 'agents/test-writer.md', 'references/visual-check.md', 'references/build-rules.md', 'references/review-adhoc.md'];
  const real = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, 'plugin', f), 'utf8')]));
  const only = (files: Record<string, string>) => rules(files).filter((r) => r.endsWith('app-run'));
  assert.deepEqual(only(real), []);
  assert.match(real['agents/reviewer.md'] ?? '', /^- App run: .*t=\$\(mktemp -d "\$\{TMPDIR:-\/tmp\}\/specstral\.XXXXXX"\) && trap 'rm -rf "\$t"' EXIT && export HOME="\$t" XDG_CONFIG_HOME="\$t\/\.config".*test "\$HOME" = "\$t" && \{ <command>; <command>; \}/m);
  const changed = { ...real, 'agents/checker.md': (real['agents/checker.md'] ?? '').replace('XDG_CACHE_HOME="$t/.cache" ', '') };
  assert.deepEqual(only(changed), ['error app-run']);
  const master = { ...real, 'agents/reviewer.md': (real['agents/reviewer.md'] ?? '').replace('- App run: ', '- Run: ') };
  assert.deepEqual(only(master), files.slice(1).map(() => 'error app-run'));
});

test('the workspace-writes line of build-workspace.md is equal in the implementer, test writer, and checker, and a missing or different copy names its file', () => {
  const files = ['references/build-workspace.md', 'agents/implementer.md', 'agents/test-writer.md', 'agents/checker.md'];
  const real = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, 'plugin', f), 'utf8')]));
  const named = (changed: Record<string, string>) => lintPlugin(plugin({ ...real, ...changed })).filter((i) => i.rule === 'workspace-writes').map((i) => `${i.level} ${i.file}`);
  assert.deepEqual(named({}), []);
  for (const file of files) assert.match(real[file] ?? '', /^- Workspace writes: .*`git -C '<path>' -c core\.hooksPath=\/dev\/null -c core\.fsmonitor=false -c gc\.auto=0 -c maintenance\.auto=false -c submodule\.recurse=false -c push\.recurseSubmodules=no --no-pager <command>`/m, file);
  for (const file of files) {
    assert.deepEqual(named({ [file]: (real[file] ?? '').replace('-c gc.auto=0 ', '') }), [`error ${file}`], `differs: ${file}`);
    assert.deepEqual(named({ [file]: (real[file] ?? '').replace('- Workspace writes: ', '- Writes: ') }), [`error ${file}`], `missing: ${file}`);
  }
  assert.match(formatIssue(lintPlugin(plugin({ ...real, 'agents/checker.md': (real['agents/checker.md'] ?? '').replace('--no-pager', '') })).find((i) => i.rule === 'workspace-writes')!), /^error plugin\/agents\/checker\.md workspace-writes: /);
});

test('the variants line of the verifier is equal in the reviewer, checker, and test writer, and a missing or different copy names its file', () => {
  const files = ['agents/verifier.md', 'agents/reviewer.md', 'agents/checker.md', 'agents/test-writer.md'];
  const real = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, 'plugin', f), 'utf8')]));
  const named = (changed: Record<string, string>) => lintPlugin(plugin({ ...real, ...changed })).filter((i) => i.rule === 'variants').map((i) => `${i.level} ${i.file}`);
  assert.deepEqual(named({}), []);
  for (const file of files) assert.match(real[file] ?? '', /^- Variants: .*own fresh temporary worktree.*`git checkout -- <file>`, `git restore`, `git stash`, or `git reset --hard`/m, file);
  for (const file of files) {
    assert.deepEqual(named({ [file]: (real[file] ?? '').replace('`git stash`, ', '') }), [`error ${file}`], `differs: ${file}`);
    assert.deepEqual(named({ [file]: (real[file] ?? '').replace('- Variants: ', '- Copies: ') }), [`error ${file}`], `missing: ${file}`);
  }
});

test('Q-029.AC-01: the implementer holds the verifier variants line, and a missing or different implementer copy fails with rule variants and names plugin/agents/implementer.md', () => {
  const files = ['agents/verifier.md', 'agents/reviewer.md', 'agents/checker.md', 'agents/test-writer.md', 'agents/implementer.md'];
  const real = Object.fromEntries(files.map((f) => [f, readFileSync(join(ROOT, 'plugin', f), 'utf8')]));
  const issues = (changed: Record<string, string>) => lintPlugin(plugin({ ...real, ...changed })).filter((i) => i.rule === 'variants');
  const named = (changed: Record<string, string>) => issues(changed).map((i) => `${i.level} ${i.file}`);
  const line = (text: string) => text.split('\n').find((l) => l.startsWith('- Variants: '));
  assert.deepEqual(named({}), []);
  assert.equal(line(real['agents/implementer.md'] ?? ''), line(real['agents/verifier.md'] ?? ''));
  const implementer = real['agents/implementer.md'] ?? '';
  const differs = implementer.replace('`git stash`, ', '');
  assert.notEqual(differs, implementer);
  assert.deepEqual(named({ 'agents/implementer.md': differs }), ['error agents/implementer.md']);
  const missing = implementer.replace('- Variants: ', '- Copies: ');
  assert.notEqual(missing, implementer);
  assert.deepEqual(named({ 'agents/implementer.md': missing }), ['error agents/implementer.md']);
  assert.match(formatIssue(issues({ 'agents/implementer.md': missing })[0]!), /^error plugin\/agents\/implementer\.md variants: /);
});

test('a section reference must name a section of its plugin file; a project file with no plugin candidate is skipped', () => {
  const ok = plugin({
    'skills/demo/SKILL.md': skill(outline('Read `references/rules.md` `## Gates`, `## Scope` of `spec.md`, and `notes.md` `## Any`.\n')),
    'references/rules.md': '# Rules\n\n## Gates\n\nText.\n',
    'templates/spec.md': '# Spec\n\n## Scope\n\nText.\n',
  });
  assert.deepEqual(lintPlugin(ok), []);
  const bad = lintPlugin(plugin({
    'skills/demo/SKILL.md': skill(outline('Read `${CLAUDE_PLUGIN_ROOT}/references/rules.md` `## Cut`.\nThen `## Gone` of `rules.md`.\n')),
    'references/rules.md': '# Rules\n\n## Gates\n\n### Cut\n',
  }));
  assert.deepEqual(bad.map((i) => `${i.rule} ${i.line}`), ['section-ref 32', 'section-ref 33']);
  assert.match(bad[0]?.message ?? '', /^references\/rules\.md has no "## Cut" \(references\/rules\.md\)/);
});

test('a line with an odd count of backticks fails; a fence line and fenced text do not', () => {
  const bad = lintPlugin(plugin({ 'skills/demo/SKILL.md': skill(outline('Run `specstral check and stop.\n\n```sh\necho `x\n```\n')) }));
  assert.deepEqual(bad.map((i) => `${i.rule} ${i.line}`), ['backticks 32']);
});

test('the README names each command; a missing README or command fails', () => {
  const dir = plugin({ 'skills/plan/SKILL.md': skill(outline()), 'skills/uat/SKILL.md': skill(outline()) });
  const readme = join(tempDir('specstral-readme-'), 'README.md');
  const missing = lintReadme(dir, readme);
  assert.deepEqual(missing.map((i) => `${i.level} ${i.rule}`), ['error readme-commands']);
  writeFileSync(readme, 'Run `/specstral:plan`, then `/specstral:uat-later`.\n');
  assert.deepEqual(lintReadme(dir, readme).map((i) => i.message), ['the README does not name /specstral:uat; add it to the command list.']);
  writeFileSync(readme, 'Run `/specstral:plan`, then `/specstral:uat M-001`.\n');
  assert.deepEqual(lintReadme(dir, readme), []);
});

test('the real README names all 9 commands, and its issues print the root path', () => {
  assert.deepEqual(lintReadme(join(ROOT, 'plugin'), join(ROOT, 'README.md')), []);
  const issue = lintReadme(join(ROOT, 'plugin'), join(ROOT, 'NO-README.md'))[0];
  assert.ok(issue);
  assert.match(formatIssue(issue), /^error NO-README\.md readme-commands: /);
});

// The files that hold the one secret rule line (.specstral/architecture/prompt-rules.md).
const SECRETS_FILES = ['templates/agents-block.md', 'references/start.md', ...['checker', 'explorer', 'implementer', 'researcher', 'reviewer', 'test-writer', 'verifier'].map((n) => `agents/${n}.md`)];

test('M-013.AC-05: a secrets line that differs in one agent file, or is missing there, fails with the rule name and the file', () => {
  const line = '- Secrets: read only the variable names of a secret file, never a value.';
  const files = Object.fromEntries(SECRETS_FILES.map((f) => [f, `# File\n\n${line}\n`]));
  const secrets = (changed: Record<string, string>) => lintPlugin(plugin({ ...files, ...changed })).filter((i) => i.rule === 'secrets');
  assert.deepEqual(secrets({}), []);
  const differs = secrets({ 'agents/checker.md': `# File\n\n${line.replace('variable names', 'names')}\n` });
  assert.deepEqual(differs.map((i) => `${i.level} ${i.file}`), ['error agents/checker.md']);
  assert.match(formatIssue(differs[0]!), /^error plugin\/agents\/checker\.md secrets: /);
  assert.deepEqual(secrets({ 'agents/explorer.md': '# File\n\nNo rule here.\n' }).map((i) => `${i.level} ${i.file}`), ['error agents/explorer.md']);
});

test('M-013.AC-05: the agents block, start.md, and the 7 agent files hold one equal secrets line', () => {
  for (const file of SECRETS_FILES) assert.match(readFileSync(join(ROOT, 'plugin', file), 'utf8'), /^- Secrets: \S/m, file);
  assert.deepEqual(lintPlugin(join(ROOT, 'plugin')).filter((i) => i.rule === 'secrets'), []);
});

// The JSON code blocks of a README section: the settings snippets.
function jsonSnippets(section: string): unknown[] {
  return [...section.matchAll(/```[a-z]*\n([\s\S]*?)```/g)].flatMap((m) => {
    try {
      return [JSON.parse(m[1] ?? '') as unknown];
    } catch {
      return [];
    }
  });
}

test('M-013.AC-06: the README Sandbox section shows the Read deny rules and the denyRead snippet for secret files, cleanupPeriodDays with its 30-day default, and the rotate steps', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const section = /\n## Sandbox\n([\s\S]*?)(?=\n## |$)/.exec(readme)?.[1] ?? '';
  const snippets = jsonSnippets(section) as Array<{ permissions?: { deny?: unknown }; sandbox?: { enabled?: unknown; filesystem?: { denyRead?: unknown } } }>;
  const deny = snippets.flatMap((s) => (Array.isArray(s.permissions?.deny) ? (s.permissions.deny as unknown[]) : []));
  assert.ok(deny.some((rule) => typeof rule === 'string' && /^Read\([^)]*\.env[^)]*\)$/.test(rule)), `permissions.deny: ${JSON.stringify(deny)}`);
  const sandboxed = snippets.filter((s) => s.sandbox?.enabled === true && Array.isArray(s.sandbox.filesystem?.denyRead));
  const denyRead = sandboxed.flatMap((s) => s.sandbox?.filesystem?.denyRead as unknown[]);
  assert.ok(denyRead.some((path) => typeof path === 'string' && path.includes('.env')), `sandbox.filesystem.denyRead: ${JSON.stringify(denyRead)}`);
  assert.ok(section.split('\n').some((l) => l.includes('cleanupPeriodDays') && /\b30\b/.test(l)), 'cleanupPeriodDays with 30');
  assert.match(section, /\brotate\b/);
});

// Q-022 (.specstral/quick/Q-022-agent-safety.md): the dry-run and search-scope rule lines that each of
// the 7 agent files holds, kept equal by the prompt lint (master agents/reviewer.md, majority wins).
const AGENT_FILES = ['checker', 'explorer', 'implementer', 'researcher', 'reviewer', 'test-writer', 'verifier'].map((n) => `agents/${n}.md`);

// The issues of one equal-line rule, on 7 agent files that hold the line, with some files changed.
function equalLineIssues(rule: string, line: string, changed: Record<string, string>): string[] {
  const files = Object.fromEntries(AGENT_FILES.map((f) => [f, `# File\n\n${line}\n`]));
  return lintPlugin(plugin({ ...files, ...changed })).filter((i) => i.rule === rule).map((i) => `${i.level} ${i.file}`);
}

// The one line of a real plugin file that starts with the prefix.
function realLine(file: string, prefix: string): string | undefined {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8').split('\n').find((l) => l.startsWith(`${prefix} `));
}

// The dry-run rule of D-01: a line names a script runner and the run of the writing command itself
// with its own dry-run flag; no runner dry run counts as proof, also with the flag after `--` (F-02).
function assertDryRun(line: string): void {
  assert.match(line, /script runner|`npm run`|`pnpm run`/);
  assert.match(line, /\bwriting command\b/);
  assert.match(line, /\bitself\b|\bdirectly\b/);
  assert.match(line, /dry-run/);
  assert.match(line, /\bnever\b|\bno\b/);
  assert.doesNotMatch(line, /\bonly with the flag after `--`|\bput the flag after `--`/);
}

test('Q-022.AC-01: a dry-run line that differs in one agent file, or is missing there, fails with rule dry-run and names the file', () => {
  const line = '- Dry run: a script runner dry run passes the flag after `--`.';
  assert.deepEqual(equalLineIssues('dry-run', line, {}), []);
  assert.deepEqual(equalLineIssues('dry-run', line, { 'agents/checker.md': `# File\n\n${line.replace('after', 'next to')}\n` }), ['error agents/checker.md']);
  assert.deepEqual(equalLineIssues('dry-run', line, { 'agents/explorer.md': '# File\n\nNo rule here.\n' }), ['error agents/explorer.md']);
  assert.deepEqual(equalLineIssues('dry-run', line, { 'agents/reviewer.md': `# File\n\n${line.replace('after', 'before')}\n` }), ['error agents/reviewer.md']);
  const files = Object.fromEntries(AGENT_FILES.map((f) => [f, `# File\n\n${line}\n`]));
  const issue = lintPlugin(plugin({ ...files, 'agents/verifier.md': '# File\n' })).find((i) => i.rule === 'dry-run');
  assert.ok(issue, 'no dry-run issue');
  assert.match(formatIssue(issue), /^error plugin\/agents\/verifier\.md dry-run: /);
});

test('Q-022.AC-01: the 7 real agent files hold one equal dry-run line: no runner dry run is proof, run the writing command itself with its dry-run flag', () => {
  for (const file of AGENT_FILES) assert.ok(realLine(file, '- Dry run:'), `${file} has no "- Dry run:" line`);
  const line = realLine('agents/reviewer.md', '- Dry run:') ?? '';
  for (const file of AGENT_FILES) assert.equal(realLine(file, '- Dry run:'), line, file);
  assertDryRun(line);
  assert.deepEqual(lintPlugin(join(ROOT, 'plugin')).filter((i) => i.rule === 'dry-run'), []);
});

test('Q-022.AC-01: the live-write line of the AGENTS.md block says no script runner dry run is a test mode, and to run the writing command itself with its dry-run flag', () => {
  const block = readFileSync(join(ROOT, 'plugin/templates/agents-block.md'), 'utf8');
  const live = block.split('\n').find((l) => l.startsWith('- ') && l.includes('live external service'));
  assert.ok(live, 'the block has no live-write line');
  assertDryRun(live);
});

test('Q-022.AC-02: a search-scope line that differs in one agent file, or is missing there, fails with rule search-scope and names the file', () => {
  const line = '- Search scope: search only the project, its workspace path, and the session scratchpad.';
  assert.deepEqual(equalLineIssues('search-scope', line, {}), []);
  assert.deepEqual(equalLineIssues('search-scope', line, { 'agents/implementer.md': `# File\n\n${line.replace(', and the session scratchpad', '')}\n` }), ['error agents/implementer.md']);
  assert.deepEqual(equalLineIssues('search-scope', line, { 'agents/researcher.md': '# File\n\nNo rule here.\n' }), ['error agents/researcher.md']);
  assert.deepEqual(equalLineIssues('search-scope', line, { 'agents/reviewer.md': `# File\n\n${line.replace('only', 'anywhere in')}\n` }), ['error agents/reviewer.md']);
  const files = Object.fromEntries(AGENT_FILES.map((f) => [f, `# File\n\n${line}\n`]));
  const issue = lintPlugin(plugin({ ...files, 'agents/test-writer.md': '# File\n' })).find((i) => i.rule === 'search-scope');
  assert.ok(issue, 'no search-scope issue');
  assert.match(formatIssue(issue), /^error plugin\/agents\/test-writer\.md search-scope: /);
});

// The scope terms of the AC: the project, its workspace path, the scratchpad; never the root or home.
function assertSearchScope(line: string): void {
  assert.match(line, /\bproject\b/);
  assert.match(line, /\bworkspace\b/);
  assert.match(line, /\bscratchpad\b/);
  assert.match(line, /\bnever\b|\bnot\b/);
  assert.match(line, /\broot\b|`\/`/);
  assert.match(line, /\bhome\b|`~`/);
}

test('Q-022.AC-02: the 7 real agent files hold one equal search-scope line: the project, workspace path, and scratchpad, never the root or home folder', () => {
  for (const file of AGENT_FILES) assert.ok(realLine(file, '- Search scope:'), `${file} has no "- Search scope:" line`);
  const line = realLine('agents/reviewer.md', '- Search scope:') ?? '';
  for (const file of AGENT_FILES) assert.equal(realLine(file, '- Search scope:'), line, file);
  assertSearchScope(line);
  assert.deepEqual(lintPlugin(join(ROOT, 'plugin')).filter((i) => i.rule === 'search-scope'), []);
});

test('Q-022.AC-02: the AGENTS.md block limits a search to the project, workspace path, and scratchpad, never the root or home folder', () => {
  const block = readFileSync(join(ROOT, 'plugin/templates/agents-block.md'), 'utf8');
  const line = block.split('\n').find((l) => l.startsWith('- ') && /\bsearch/i.test(l) && l.includes('scratchpad'));
  assert.ok(line, 'the block has no search-scope line');
  assertSearchScope(line);
});

// The read-first rule: each file of a skill's Read first list in its own call, never several in one cat.
function assertReadFirst(text: string, where: string): void {
  const line = text.split('\n').find((l) => l.includes('Read first') && /\bown call\b/.test(l));
  assert.ok(line, `${where} has no line on reading each Read first file in its own call`);
  assert.match(line, /`cat`|\bcat\b/);
  assert.match(line, /\bnever\b/);
}

test('Q-022.AC-03: the AGENTS.md block tells a session to read each Read first file in its own call, never several in one cat', () => {
  assertReadFirst(readFileSync(join(ROOT, 'plugin/templates/agents-block.md'), 'utf8'), 'the AGENTS.md block');
});

test('Q-022.AC-03: the setup skill Read first section tells a session to read each file in its own call, never several in one cat', () => {
  const setup = readFileSync(join(ROOT, 'plugin/skills/setup/SKILL.md'), 'utf8');
  const section = /\n## Read first\n([\s\S]*?)(?=\n## )/.exec(setup)?.[1];
  assert.ok(section, 'the setup skill has no Read first section');
  const line = section.split('\n').find((l) => /\bown call\b/.test(l));
  assert.ok(line, 'the setup skill Read first section has no own-call line');
  assert.match(line, /`cat`|\bcat\b/);
  assert.match(line, /\bnever\b/);
});

const COMMENT_FILES = ['agents/implementer.md', 'agents/test-writer.md', 'references/build-rules.md'];

test('Q-038.AC-02: a comments line that is missing in one of its 3 files, or differs there, fails with rule comments and names the file', () => {
  const line = '- Comments: only what the code cannot show.';
  const files = Object.fromEntries(COMMENT_FILES.map((f) => [f, `# File\n\n${line}\n`]));
  const issues = (changed: Record<string, string>) => lintPlugin(plugin({ ...files, ...changed })).filter((i) => i.rule === 'comments');
  assert.deepEqual(issues({}), []);
  for (const file of COMMENT_FILES) {
    for (const [kind, text] of [['missing', '# File\n\nNo rule here.\n'], ['different', '# File\n\n- Comments: what the code cannot show.\n']] as const) {
      const found = issues({ [file]: text });
      assert.deepEqual(found.map((i) => `${i.level} ${i.file}`), [`error ${file}`], `${kind}: ${file}`);
      assert.ok(formatIssue(found[0]!).startsWith(`error plugin/${file} comments: `), formatIssue(found[0]!));
    }
  }
});

test('Q-038.AC-02: the 3 real files hold one equal comments line: only what the code cannot show, such as a reason or a limit, in few words, and no repeat of a Markdown file', () => {
  for (const file of COMMENT_FILES) assert.ok(realLine(file, '- Comments:'), `${file} has no "- Comments:" line`);
  const line = realLine('agents/implementer.md', '- Comments:') ?? '';
  for (const file of COMMENT_FILES) assert.equal(realLine(file, '- Comments:'), line, file);
  assert.match(line, /\bonly\b/i);
  assert.match(line, /\bcode (?:cannot|can't|can not|does not|doesn't) (?:show|say)\b/i);
  assert.match(line, /\breasons?\b|\bwhy\b/i);
  assert.match(line, /\blimits?\b/i);
  assert.match(line, /\bfew words\b|\bshort\b|\bbrief\b/i);
  assert.match(line, /\b(?:no|not|never)\b[^.;]*(?:\bMarkdown\b|\.md\b)/i);
  assert.deepEqual(lintPlugin(join(ROOT, 'plugin')).filter((i) => i.rule === 'comments'), []);
});
