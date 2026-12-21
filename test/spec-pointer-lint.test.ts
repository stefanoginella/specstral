import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import * as lint from '../scripts/lint-prompts.ts';
import { ROOT, tempDir, write } from './helpers.ts';

// M-037.AC-08 (D-01, B-262): the prompt lint guards the spec pointers of .specstral/architecture/ (the form
// `plugin/<file>` `## <Section>`) and the runs of 40 or more words that a .specstral/architecture/ file and a plugin
// .md file share. lintSpecPointers(root) and lintSpecSharedRuns(root, allow?) take the repo root; the allow list
// SPEC_SHARED_RUN_ALLOW names its files relative to the repo root.

type Allow = Array<{ files: [string, string]; reason: string }>;
const api = lint as unknown as {
  lintSpecPointers?: (root: string) => lint.LintIssue[];
  lintSpecSharedRuns?: (root: string, allow?: Allow) => lint.LintIssue[];
  SPEC_SHARED_RUN_ALLOW?: Allow;
};

function pointers(root: string): lint.LintIssue[] {
  assert.equal(typeof api.lintSpecPointers, 'function', 'scripts/lint-prompts.ts exports no lintSpecPointers');
  return api.lintSpecPointers!(root);
}

function sharedRuns(root: string, allow?: Allow): lint.LintIssue[] {
  assert.equal(typeof api.lintSpecSharedRuns, 'function', 'scripts/lint-prompts.ts exports no lintSpecSharedRuns');
  return api.lintSpecSharedRuns!(root, allow);
}

// A repo root with one area file and one plugin reference with the section "## Present".
function repo(area: string, files: Record<string, string> = {}): string {
  const root = tempDir('specstral-spec-lint-');
  write(root, '.specstral/architecture/area.md', `# Area\n\n## Rules\n\n${area}\n`);
  write(root, 'plugin/references/rules.md', '# Rules\n\n## Present\n\n- A rule.\n');
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  return root;
}

const text = (issue: lint.LintIssue) => `${lint.formatIssue(issue)} ${issue.file} ${issue.message}`;

test('M-037.AC-08: a spec pointer to a plugin file and a section that exist passes', () => {
  assert.deepEqual(pointers(repo('- The rule lives in `plugin/references/rules.md` `## Present`.')), []);
});

test('M-037.AC-08: a spec pointer to a missing plugin file fails and names the spec file and the pointer', () => {
  const found = pointers(repo('- The rule lives in `plugin/references/gone.md` `## Present`.'));
  assert.equal(found.length, 1, JSON.stringify(found));
  assert.equal(found[0]!.level, 'error');
  assert.ok(text(found[0]!).includes('.specstral/architecture/area.md'), text(found[0]!));
  assert.ok(text(found[0]!).includes('plugin/references/gone.md'), text(found[0]!));
});

test('M-037.AC-08: a spec pointer to a missing section heading fails and names the spec file and the pointer', () => {
  const found = pointers(repo('- The rule lives in `plugin/references/rules.md` `## Absent`.'));
  assert.equal(found.length, 1, JSON.stringify(found));
  assert.equal(found[0]!.level, 'error');
  assert.ok(text(found[0]!).includes('.specstral/architecture/area.md'), text(found[0]!));
  assert.ok(text(found[0]!).includes('plugin/references/rules.md'), text(found[0]!));
  assert.ok(text(found[0]!).includes('## Absent'), text(found[0]!));
});

test('M-037.AC-08: a spec pointer with several sections fails on the missing one and names it, not the present one', () => {
  for (const pointer of ['`plugin/references/rules.md` `## Present` and `## Absent`', '`plugin/references/rules.md` `## Present`, `## Absent`']) {
    const found = pointers(repo(`- The rules live in ${pointer}.`));
    assert.equal(found.length, 1, JSON.stringify(found));
    assert.equal(found[0]!.level, 'error');
    for (const part of ['.specstral/architecture/area.md', 'plugin/references/rules.md', '## Absent']) assert.ok(text(found[0]!).includes(part), `${part}: ${text(found[0]!)}`);
    assert.ok(!text(found[0]!).includes('## Present'), text(found[0]!));
  }
});

test('M-037.AC-08: a spec pointer inside a code fence is skipped', () => {
  assert.deepEqual(pointers(repo('```markdown\n- `plugin/references/gone.md` `## Absent`\n```')), []);
});

// n words that no other text of a fixture holds: w01 w02 …
const words = (n: number) => Array.from({ length: n }, (_, i) => `w${String(i + 1).padStart(2, '0')}`).join(' ');
const AREA = '.specstral/architecture/area.md';
const PLUGIN_FILE = 'plugin/references/copy.md';
const sharing = (n: number) => repo(`- alpha ${words(n)} omega.`, { [PLUGIN_FILE]: `# Copy\n\n## Rules\n\n- beta ${words(n)} zeta.\n` });

test('M-037.AC-08: a run of 40 words that an architecture file and a plugin .md file share fails and names both files and the first words of the run', () => {
  const found = sharedRuns(sharing(40), []);
  assert.ok(found.length > 0, 'no issue for a shared run of 40 words');
  for (const issue of found) {
    assert.equal(issue.level, 'error');
    for (const part of ['architecture/area.md', 'references/copy.md', 'w01 w02 w03 w04 w05']) assert.ok(text(issue).includes(part), `${part}: ${text(issue)}`);
  }
});

test('M-037.AC-08: a shared run of 39 words passes, and so does a run that two architecture files share', () => {
  assert.deepEqual(sharedRuns(sharing(39), []), []);
  assert.deepEqual(sharedRuns(repo(`- alpha ${words(40)} omega.`, { '.specstral/architecture/other.md': `# Other\n\n- beta ${words(40)} zeta.\n` }), []), []);
});

test('M-037.AC-08: an allow entry with a reason lets the pair share the run; an entry with an empty reason fails and names the entry', () => {
  assert.deepEqual(sharedRuns(sharing(40), [{ files: [AREA, PLUGIN_FILE], reason: 'the plugin copy is what a session reads' }]), []);
  const found = sharedRuns(repo('- A rule.', { [PLUGIN_FILE]: '# Copy\n\n## Rules\n\n- Another rule.\n' }), [{ files: [AREA, PLUGIN_FILE], reason: ' ' }]);
  assert.equal(found.length, 1, JSON.stringify(found));
  assert.equal(found[0]!.level, 'error');
  for (const part of [AREA, PLUGIN_FILE]) assert.ok(text(found[0]!).includes(part), `${part}: ${text(found[0]!)}`);
});

test('M-037.AC-08: the files of this milestone pass both rules with the allow list of scripts/lint-prompts.ts, and node scripts/lint-prompts.ts passes', () => {
  assert.deepEqual(pointers(ROOT), []);
  assert.deepEqual(sharedRuns(ROOT), []);
  const run = spawnSync(process.execPath, [join(ROOT, 'scripts/lint-prompts.ts')], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /^prompt lint: 0 errors, /m);
});
