import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { formatIssue, lintPlugin } from '../scripts/lint-prompts.ts';
import { ROOT, tempDir } from './helpers.ts';

// M-035 (one home): the secret rule as two lines (D-01, D-04), the agent copies that a lint rule keeps
// equal (B-238, B-153), and close.md pointing to the secret lines of start.md (B-100).

const PLUGIN = join(ROOT, 'plugin');
const real = (file: string) => readFileSync(join(PLUGIN, file), 'utf8');
const AGENTS = readdirSync(join(PLUGIN, 'agents')).filter((name) => name.endsWith('.md')).sort().map((name) => `agents/${name}`);

// The one line of a text that starts with the label and a space.
const labelled = (text: string, label: string) => text.replaceAll('\r\n', '\n').split('\n').find((l) => l.startsWith(`${label} `));

// A plugin folder with these files.
function plugin(files: Record<string, string>): string {
  const dir = tempDir('specstral-one-home-');
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
  return dir;
}

test('M-035.AC-01: each agent file holds the - Secrets: line of templates/agents-block.md word for word', () => {
  const core = labelled(real('templates/agents-block.md'), '- Secrets:');
  assert.ok(core, 'the block template has no "- Secrets:" line');
  assert.ok(AGENTS.length >= 7, AGENTS.join(' '));
  for (const file of AGENTS) assert.equal(labelled(real(file), '- Secrets:'), core, file);
});

// The secret lines of an agent file: each line that names a secret, a credential, or a rotate row, but the
// lint-kept workspace lines, whose text M-035 keeps (their `status` is the git command).
function secretLines(text: string): string[] {
  return text
    .split('\n')
    .filter((l) => /secret|credential|rotate/i.test(l))
    .filter((l) => !l.startsWith('- Workspace:') && !l.startsWith('- Workspace writes:'));
}

test('M-035.AC-01: no agent file names a case that only a session meets: a pasted value, a roadmap.md row outside a command, or status and handoff', () => {
  const markers: Array<[string, RegExp]> = [
    ['a value that the user pastes', /\bpaste[sd]?\b/i],
    ['a row written outside a command', /\boutside a command\b/i],
    ['the handoff that shows the row', /\bhandoff\b/i],
    ['the status that shows the row', /`status`|\bspecstral status\b/],
  ];
  for (const file of AGENTS) {
    const lines = secretLines(real(file));
    assert.ok(lines.some((l) => l.startsWith('- Secrets: ')), `${file} has no secret line`);
    for (const [kind, re] of markers) {
      const hit = lines.find((l) => re.test(l));
      assert.equal(hit, undefined, `${file} names ${kind}: ${hit?.slice(0, 120)}`);
    }
  }
});

test('M-035.AC-02: references/start.md holds the - Secrets: and - Secrets in a session: lines of templates/agents-block.md word for word', () => {
  const block = real('templates/agents-block.md');
  const start = real('references/start.md');
  for (const label of ['- Secrets:', '- Secrets in a session:']) {
    const line = labelled(block, label);
    assert.ok(line, `the block template has no "${label}" line`);
    assert.equal(labelled(start, label), line, label);
  }
});

// A key phrase of each case of the v0.22.0 `- Secrets:` line (the AGENTS.md block of v0.22.0): what a secret
// is, the read ban, the names command, the search rule, the naming rule, the rotate row, and the session cases.
const V0_22_0_CASES: Array<[string, string]> = [
  ['the .env* files', '`.env*`'],
  ['the example files', '`.env.example`, `.env.sample`, `.env.template`'],
  ['the key files', '`*.pem`'],
  ['the ssh key', '`id_rsa`'],
  ['the npmrc', '`.npmrc`'],
  ['the netrc', '`.netrc`'],
  ['a cloud credential folder', 'cloud credential folder'],
  ['a connection string', 'connection string'],
  ['the line tools', '`cat`, `grep`, `cut`, `sed`, `awk`, `head`'],
  ['a multi-line value', 'multi-line value'],
  ['the environment dumps', '`env`, `printenv`, bare `set`, or `export -p`'],
  ['a variable that holds no credential', 'can be read by name'],
  ['the names command', `\`node -e 'console.log(Object.keys(require("node:util").parseEnv(require("node:fs").readFileSync(process.argv[1],"utf8"))).filter((k)=>/^[A-Z_][A-Z0-9_]*$/.test(k)).join("\\n"))' '<file>'\``],
  ['a printed name that is no project variable', 'no project variable'],
  ['the git-ignored search', 'git-ignored'],
  ['the host search tool and git grep', '`git grep`'],
  ['the list of secret files', '`git ls-files -co --exclude-standard`'],
  ['the search exclude', "`-- ':!<path>'`"],
  ['the naming rule', 'never by its value'],
  ['the rotate row format', '`- <unit ID or setup>: rotate <credential name> (seen in <command, or file:line>)`'],
  ['a test-mode key', 'test-mode key'],
  ['the later-sighting rule', 'later sighting adds none'],
  ['the agent return', 'in its return'],
  ['the row outside a command', 'outside a command'],
  ['the roadmap section', '`## Manual actions`'],
  ['the status and handoff', '`handoff`'],
  ['the summary', 'the summary names the row'],
  ['the placeholder rule', '`changeme`, `<your-key>`'],
  ['the local-default rule', 'local default'],
  ['the pasted value', 'pastes'],
  ['the ignore check of a pasted value', '`git check-ignore`'],
  ['the transcript reason', 'transcript'],
];

test('M-035.AC-02: the - Secrets: and - Secrets in a session: lines together hold each case of the v0.22.0 - Secrets: line', () => {
  const block = real('templates/agents-block.md');
  const core = labelled(block, '- Secrets:');
  const session = labelled(block, '- Secrets in a session:');
  assert.ok(core, 'no "- Secrets:" line');
  assert.ok(session, 'no "- Secrets in a session:" line');
  const both = `${core}\n${session}`;
  const missing = V0_22_0_CASES.filter(([, phrase]) => !both.includes(phrase)).map(([kind, phrase]) => `${kind}: ${phrase}`);
  assert.deepEqual(missing, [], 'cases of v0.22.0 in neither line');
});

// The secret lines of a fixture plugin: the core line in the block template, start.md, and each agent file,
// and the session line in the block template and start.md only.
const CORE = '- Secrets: read only the variable names of a secret file, never a value.';
const SESSION = '- Secrets in a session: a value that the user pastes goes only to an ignored file.';
const FIXTURE_AGENTS = ['checker', 'explorer', 'implementer', 'researcher', 'reviewer', 'test-writer', 'verifier'].map((n) => `agents/${n}.md`);
const SECRET_FILES: Record<string, string> = {
  'templates/agents-block.md': `# Block\n\n${CORE}\n${SESSION}\n`,
  'references/start.md': `# Start\n\n${CORE}\n${SESSION}\n`,
  ...Object.fromEntries(FIXTURE_AGENTS.map((f) => [f, `# Agent\n\n${CORE}\n`])),
};

function secretIssues(changed: Record<string, string>): LintIssueView[] {
  return lintPlugin(plugin({ ...SECRET_FILES, ...changed }))
    .filter((i) => i.rule === 'secrets' || i.rule === 'secrets-session')
    .map((i) => ({ named: `${i.level} ${i.rule} ${i.file}`, printed: formatIssue(i) }));
}

interface LintIssueView {
  named: string;
  printed: string;
}

const named = (changed: Record<string, string>) => secretIssues(changed).map((i) => i.named);

test('M-035.AC-03: equal secret lines pass, also a CRLF copy of start.md that is otherwise equal', () => {
  assert.deepEqual(named({}), []);
  assert.deepEqual(named({ 'references/start.md': SECRET_FILES['references/start.md']!.replaceAll('\n', '\r\n') }), []);
});

test('M-035.AC-03: a - Secrets: line of an agent file or of start.md that differs or is missing fails and names the file and the line label', () => {
  const cases: Array<[string, string, string]> = [
    ['agents/checker.md', `# Agent\n\n${CORE.replace('variable names', 'names')}\n`, 'differs'],
    ['agents/explorer.md', '# Agent\n\nNo rule here.\n', 'missing'],
    ['references/start.md', `# Start\n\n${CORE.replace('never a value', 'no value')}\n${SESSION}\n`, 'differs'],
    ['references/start.md', `# Start\n\n${SESSION}\n`, 'missing'],
  ];
  for (const [file, text, how] of cases) {
    const issues = secretIssues({ [file]: text });
    assert.deepEqual(issues.map((i) => i.named), [`error secrets ${file}`], `${how}: ${file}`);
    assert.match(issues[0]!.printed, new RegExp(`^error plugin/${file.replaceAll('.', '\\.')} secrets: .*"- Secrets:"`), `${how}: ${file}`);
  }
});

test('M-035.AC-03: a - Secrets in a session: line of start.md that differs or is missing fails with rule secrets-session and names start.md and the line label', () => {
  for (const [text, how] of [
    [`# Start\n\n${CORE}\n${SESSION.replace('an ignored file', 'a file')}\n`, 'differs'],
    [`# Start\n\n${CORE}\n`, 'missing'],
  ] as const) {
    const issues = secretIssues({ 'references/start.md': text });
    assert.deepEqual(issues.map((i) => i.named), ['error secrets-session references/start.md'], how);
    assert.match(issues[0]!.printed, /^error plugin\/references\/start\.md secrets-session: .*- Secrets in a session:/, how);
  }
});

test('M-035.AC-03: an agent file that holds a - Secrets in a session: line fails with rule secrets-session and names the agent file, also when the line equals the template', () => {
  for (const [file, session] of [
    ['agents/reviewer.md', SESSION],
    ['agents/verifier.md', SESSION.replace('an ignored file', 'a file')],
  ] as const) {
    const issues = secretIssues({ [file]: `# Agent\n\n${CORE}\n${session}\n` });
    assert.deepEqual(issues.map((i) => i.named), [`error secrets-session ${file}`], file);
    assert.match(issues[0]!.printed, new RegExp(`^error plugin/${file.replaceAll('.', '\\.')} secrets-session: .*- Secrets in a session:`), file);
  }
});

// The rules that two agent files each hold in their own file (B-238, B-153): the label, the master, the copy.
const AGENT_COPIES: Array<[string, string, string, string]> = [
  ['line-numbers', '- Line numbers:', 'agents/reviewer.md', 'agents/verifier.md'],
  ['adhoc-reads', '- Reads of an ad-hoc review:', 'agents/reviewer.md', 'agents/verifier.md'],
  ['history', '- History:', 'agents/implementer.md', 'agents/test-writer.md'],
];

test('M-035.AC-04: a - Line numbers:, ad-hoc read, or - History: copy that differs from the other agent file, or is missing, fails and names that file', () => {
  for (const [rule, label, master, copy] of AGENT_COPIES) {
    const line = `${label} cite each line by its number at the head commit, and at the base for a removed line.`;
    const issues = (copyText: string) => lintPlugin(plugin({ [master]: `# Agent\n\n${line}\n`, [copy]: copyText })).filter((i) => i.rule === rule);
    assert.deepEqual(issues(`# Agent\n\n${line}\n`), [], `${rule}: equal`);
    const differs = issues(`# Agent\n\n${line.replace('at the head commit', 'at the base')}\n`);
    assert.deepEqual(differs.map((i) => `${i.level} ${i.file}`), [`error ${copy}`], `${rule}: differs`);
    assert.match(formatIssue(differs[0]!), new RegExp(`^error plugin/${copy.replaceAll('.', '\\.')} ${rule}: `), `${rule}: printed`);
    assert.deepEqual(issues('# Agent\n\nNo rule here.\n').map((i) => `${i.level} ${i.file}`), [`error ${copy}`], `${rule}: missing`);
  }
});

test('M-035.AC-04: the real agent files hold each of these copies, equal, and the lint passes them', () => {
  const issues = lintPlugin(PLUGIN);
  for (const [rule, label, master, copy] of AGENT_COPIES) {
    const line = labelled(real(master), label);
    assert.ok(line, `${master} has no "${label}" line`);
    assert.equal(labelled(real(copy), label), line, `${copy}: ${label}`);
    assert.deepEqual(issues.filter((i) => i.rule === rule), [], rule);
  }
});

test('M-035.AC-04: the whole - Confidence: line of agents/reviewer.md equals that of references/review.md, and a change outside its three definitions fails and names the reviewer', () => {
  const review = real('references/review.md');
  const reviewer = real('agents/reviewer.md');
  assert.ok(labelled(review, '- Confidence:'), 'review.md has no "- Confidence:" line');
  assert.equal(labelled(reviewer, '- Confidence:'), labelled(review, '- Confidence:'));
  const tables = (b: string) => lintPlugin(plugin({ 'references/review.md': review, 'agents/reviewer.md': b })).filter((i) => i.rule === 'review-tables');
  assert.deepEqual(tables(reviewer), []);
  const changed = reviewer.replace('- Confidence: ', '- Confidence: one per finding; ');
  assert.notEqual(changed, reviewer);
  assert.deepEqual(tables(changed).map((i) => `${i.level} ${i.file}`), ['error agents/reviewer.md']);
});

test('M-035.AC-05: references/close.md states no rotate rule of its own and points to the secret lines of references/start.md', () => {
  const close = real('references/close.md');
  for (const own of ['rotate <credential name>', 'later sighting', '`changeme`', 'local default', 'test-mode key']) {
    assert.equal(close.includes(own), false, `close.md states its own rotate rule: ${own}`);
  }
  const pointer = close.split('\n').find((l) => /\brotate\b/.test(l) && l.includes('references/start.md'));
  assert.ok(pointer, 'close.md has no rotate line that names references/start.md');
  assert.match(pointer, /`- Secrets(?: in a session)?:`/);
});
