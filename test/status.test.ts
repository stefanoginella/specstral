import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, sh, commitAll, tempDir, ROOT, clientRepo, workspaceKey, ignore, literal, BROKEN_WORKSPACES, INVALID_WORKSPACES } from './helpers.ts';

// Golden files hold the full output. UPDATE_GOLDEN=1 rewrites them; review the diff.
function golden(name: string, root: string, args: string[] = []): void {
  const result = run(['status', ...args], root);
  assert.equal(result.status, 0, result.stderr);
  const path = join(ROOT, 'test/golden/status', `${name}.txt`);
  if (process.env.UPDATE_GOLDEN === '1') writeFileSync(path, result.stdout);
  assert.ok(existsSync(path), `missing golden file ${path}; run with UPDATE_GOLDEN=1 and review it`);
  assert.equal(result.stdout, readFileSync(path, 'utf8'));
}

function next(root: string): string {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n').at(-1) ?? '';
}

const I = '.specstral/initiatives/I-001-shop';
const initiative = (root: string, status = 'active') => write(root, `${I}/plan.md`, `---\nid: I-001\ntitle: shop\nstatus: ${status}\n---\n`);
const milestone = (root: string, n: number, status: string, uat = 'no') =>
  write(root, `${I}/milestones/M-00${n}-m${n}/spec.md`, `---\nid: M-00${n}\ntitle: step ${n}\ntype: feature\nrigor: lean\nuat: ${uat}\nstatus: ${status}\n---\n`);
const report = (root: string, n: number, body: string) => write(root, `${I}/milestones/M-00${n}-m${n}/report.md`, `---\nid: M-00${n}\n---\n\n${body}`);
const quick = (root: string, n: number, status: string) =>
  write(root, `.specstral/quick/Q-00${n}-q${n}.md`, `---\nid: Q-00${n}\ntitle: quick ${n}\ntype: feature\nrigor: lean\nstatus: ${status}\n---\n`);

test('row 0: an unmerged specstral-setup branch comes first', () => {
  const root = project('');
  sh(root, 'switch', '-q', '-c', 'specstral-setup');
  write(root, '.specstral/config.yaml', 'default_branch: main\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  golden('row-0-setup-branch', root);
});

test('row 1: no config.yaml, also in an empty folder without git', () => {
  golden('row-1-no-config', tempDir());
  assert.equal(next(project('')), 'Next: /specstral:setup');
});

// M-024.AC-06 edge: a release commit with one Refs: trailer keeps the single ID.
test('row 2: a release commit without its tag comes before other work, with the ID of its Refs trailer', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'planned');
  quick(root, 2, 'released');
  commitAll(root, 'chore: release v0.2.0\n\nRefs: Q-002');
  golden('row-2-release-untagged', root);
  sh(root, 'tag', '-a', 'v0.2.0', '-m', 'v0.2.0');
  assert.equal(next(root), 'Next: /specstral:define M-001', 'a tagged release is done');
  commitAll(root, 'chore: release 2026-11-10\n\nRefs: Q-002');
  assert.equal(next(root), 'Next: /specstral:define M-001', 'a dated release (version_scheme: none) has no tag');
  commitAll(root, 'docs: note that chore: release v9.9.9 is next\n\nchore: release v9.9.9\nRefs: Q-002');
  assert.equal(next(root), 'Next: /specstral:define M-001', 'only a subject marks a release commit');
  commitAll(root, 'chore: release v0.3.0\n\nRefs: I-001');
  commitAll(root, 'docs: quote chore: release v9.9.9\n\nchore: release v9.9.9');
  assert.equal(next(root), 'Next: /specstral:release I-001', 'a body quote does not hide an older release commit');
});

test('row 3: a quick in progress comes before the initiative', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'planned');
  quick(root, 2, 'building');
  quick(root, 3, 'done');
  golden('row-3-quick', root);
  for (const status of ['planned', 'defined']) {
    quick(root, 2, status);
    assert.equal(next(root), 'Next: /specstral:quick Q-002');
  }
});

test('row 4: the first not-done milestone is planned', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'done');
  milestone(root, 2, 'planned');
  milestone(root, 3, 'defined');
  golden('row-4-define', root);
});

test('row 5: defined, building with open items, or building with uat: no', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'defined');
  assert.equal(next(root), 'Next: /specstral:build M-001');
  milestone(root, 1, 'building', 'yes');
  report(root, 1, '## Checklist\n\n- [x] AC-01\n- [ ] review\n\n## Blockers\n\n- F-02: needs a decision\n');
  golden('row-5-build', root);
  milestone(root, 1, 'building', 'yes');
  report(root, 1, '');
  assert.equal(next(root), 'Next: /specstral:build M-001', 'no checklist counts as open');
  milestone(root, 1, 'building', 'no');
  report(root, 1, '## Checklist\n\n- [x] AC-01\n');
  assert.equal(next(root), 'Next: /specstral:build M-001');
});

test('row 6: building, checklist closed, uat: yes', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'building', 'yes');
  report(root, 1, '## Checklist\n\n- [x] AC-01\n- [x] review\n');
  golden('row-6-uat', root);
});

test('row 7: all milestones done, or a quick done', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'done');
  milestone(root, 2, 'done');
  golden('row-7-release-initiative', root);
  const q = project();
  quick(q, 1, 'done');
  quick(q, 2, 'released');
  golden('row-7-release-quick', q);
});

test('row 7: a released unit on its current unmerged branch is a release to resume', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  initiative(root, 'released');
  milestone(root, 1, 'done');
  commitAll(root);
  golden('row-7-release-resume', root);
  sh(root, 'switch', '-q', 'main');
  sh(root, 'switch', '-q', '-c', 'q-002-fix');
  quick(root, 2, 'released');
  commitAll(root);
  assert.equal(next(root), 'Next: /specstral:release Q-002');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '-m', 'merge', 'i-001-shop');
  sh(root, 'switch', '-q', 'i-001-shop');
  assert.equal(next(root), 'Next: git switch q-002-fix', 'a merged branch is not a release to resume');
});

test('row 7 needs at least one milestone', () => {
  const root = project();
  initiative(root);
  assert.equal(next(root), 'Next: /specstral:plan, or /specstral:quick for a small change to released work');
});

test('row 8: an unmerged unit branch that is not the current branch', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  initiative(root);
  milestone(root, 1, 'planned');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  golden('row-8-switch', root);
  sh(root, 'switch', '-q', 'i-001-shop');
  assert.equal(next(root), 'Next: /specstral:define M-001');
});

test('row 8: a quick branch comes first, and no switch from one unit branch to another', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'i-001-shop');
  initiative(root);
  milestone(root, 1, 'planned');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  sh(root, 'switch', '-q', '-c', 'q-002-fix');
  quick(root, 2, 'done');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  assert.equal(next(root), 'Next: git switch q-002-fix', 'i-001-shop sorts first');
  sh(root, 'switch', '-q', 'i-001-shop');
  assert.equal(next(root), 'Next: /specstral:define M-001', 'the current branch is a unit branch');
  sh(root, 'switch', '-q', 'q-002-fix');
  assert.equal(next(root), 'Next: /specstral:release Q-002');
});

test('row 9: otherwise plan; also on the current unmerged branch', () => {
  const root = project();
  golden('row-9-plan', root);
  sh(root, 'switch', '-q', '-c', 'r-001-explore-idea');
  write(root, '.specstral/research/R-001-explore-idea.md', '---\nid: R-001\ntitle: explore idea\ndate: 2026-01-01\n---\n');
  commitAll(root);
  assert.equal(next(root), 'Next: /specstral:plan');
});

test('row 8 and 9 for an explore branch: switch to it from the default branch, then plan on it', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'r-001-explore-idea');
  write(root, '.specstral/research/R-001-explore-idea.md', '---\nid: R-001\ntitle: explore idea\ndate: 2026-01-01\n---\n');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  assert.equal(next(root), 'Next: git switch r-001-explore-idea');
  sh(root, 'switch', '-q', 'r-001-explore-idea');
  assert.equal(next(root), 'Next: /specstral:plan');
});

test('the first match wins: setup branch over no config, quick over milestone, milestone over branch', () => {
  const root = project();
  sh(root, 'switch', '-q', '-c', 'q-009-other');
  write(root, 'x.txt', 'x');
  commitAll(root);
  sh(root, 'switch', '-q', 'main');
  initiative(root);
  milestone(root, 1, 'planned');
  quick(root, 2, 'defined');
  assert.equal(next(root), 'Next: /specstral:quick Q-002');
  quick(root, 2, 'released');
  assert.equal(next(root), 'Next: /specstral:define M-001');
  milestone(root, 1, 'done');
  initiative(root, 'released');
  assert.equal(next(root), 'Next: git switch q-009-other');
  sh(root, 'branch', 'specstral-setup', 'q-009-other');
  assert.equal(next(root), 'Next: merge the specstral-setup PR (gate 2), then run specstral status');
});

test('status <ID> adds the open checklist items and blockers', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'building');
  report(root, 1, '## Checklist\n\n- [x] AC-01\n- [ ] AC-02\n- [ ] review\n\n## Blockers\n\n- Gate 3: drop AC-02?\n');
  golden('status-id', root, ['M-001']);
  const missing = run(['status', 'M-009'], root);
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /^unknown-unit: M-009 is not in this working tree\. Next: /);
  assert.equal(run(['status', 'B-001'], root).status, 2);
});

// An initiative plan.md with milestone rows in ## Milestones. The projects of the rows tests have no
// AGENTS.md block, so the Setup line of M-035.AC-08 comes right before Next.
const rows = (root: string, ...lines: string[]) =>
  write(root, `${I}/plan.md`, `---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n${lines.join('\n')}\n`);

test('rows: status lists rows and folders by ID, marks a row, and defines the first row', () => {
  const root = project();
  rows(root, '| M-001 | m1 | | | → spec.md | |', '| M-002 | tags \\| labels | feature | lean | Tag links | `--tag` |', '| M-003 | search | feature | strict | Find links \\| fast | `find` |');
  milestone(root, 1, 'done');
  const out = run(['status'], root).stdout;
  assert.match(out, /\nI-001 active "shop"\n {2}M-001 done "step 1" uat: no\n {2}M-002 planned "tags \| labels" row\n {2}M-003 planned "search" row\nSetup: the AGENTS\.md block is out of date → \/specstral:setup\nNext: \/specstral:define M-002\n$/);
  milestone(root, 2, 'done');
  assert.equal(next(root), 'Next: /specstral:define M-003', 'a full row with a folder counts as its folder');
  milestone(root, 3, 'done');
  assert.equal(next(root), 'Next: /specstral:release I-001');
});

test('rows: status lists the milestones in row order, and Next names the first not-done one in that order (M-011.AC-01)', () => {
  const root = project();
  rows(root, '| M-001 | m1 | | | → spec.md | |', '| M-004 | m4 | | | → spec.md | |', '| M-002 | m2 | | | → spec.md | |', '| M-006 | export | feature | lean | Export links | `export` |', '| M-005 | search | feature | lean | Find links | `find` |');
  milestone(root, 1, 'done');
  milestone(root, 4, 'done');
  milestone(root, 2, 'done');
  const out = run(['status'], root).stdout;
  assert.match(out, /\nI-001 active "shop"\n {2}M-001 done "step 1" uat: no\n {2}M-004 done "step 4" uat: no\n {2}M-002 done "step 2" uat: no\n {2}M-006 planned "export" row\n {2}M-005 planned "search" row\nSetup: the AGENTS\.md block is out of date → \/specstral:setup\nNext: \/specstral:define M-006\n$/);
  milestone(root, 2, 'defined');
  assert.equal(next(root), 'Next: /specstral:build M-002', 'a folder row below a higher ID comes after it');
  milestone(root, 2, 'done');
  milestone(root, 4, 'building');
  assert.equal(next(root), 'Next: /specstral:build M-004', 'the first not-done milestone in row order, above a lower ID');
});

test('rows: status lists a milestone folder with no row after the rows, in ID order (M-011.AC-02)', () => {
  const root = project();
  rows(root, '| M-003 | m3 | | | → spec.md | |', '| M-001 | m1 | | | → spec.md | |');
  for (const n of [5, 3, 2, 1]) milestone(root, n, 'planned');
  const out = run(['status'], root).stdout;
  assert.match(out, /\nI-001 active "shop"\n {2}M-003 planned "step 3" uat: no\n {2}M-001 planned "step 1" uat: no\n {2}M-002 planned "step 2" uat: no\n {2}M-005 planned "step 5" uat: no\nSetup: the AGENTS\.md block is out of date → \/specstral:setup\nNext: \/specstral:define M-003\n$/);
});

test('rows: no release while a full row is left, and status <row ID> prints its line', () => {
  const root = project();
  rows(root, '| M-001 | m1 | | | → spec.md | |', '| M-004 | later | docs | lean | Docs | README |');
  milestone(root, 1, 'done');
  assert.equal(next(root), 'Next: /specstral:define M-004');
  assert.match(run(['status', 'M-004'], root).stdout, /\n {2}M-004 planned "later" row\nSetup: the AGENTS\.md block is out of date → \/specstral:setup\nNext: /);
  rows(root, '| M-001 | m1 | | | → spec.md | |', '| M-009 | gone | | | → spec.md | |');
  assert.equal(next(root), 'Next: /specstral:release I-001', 'an index row without a folder is not a milestone (check reports it)');
  assert.equal(run(['status', 'M-009'], root).status, 1);
});

test('rows: a row with a raw "|" stays a planned row, and a row without an M-### ID is left out', () => {
  const root = project();
  rows(root, '| M-001 | cart | feature | lean | A cart | add | list |', '| M-1 | bad | feature | lean | g | s |');
  const out = run(['status'], root).stdout;
  assert.match(out, /\n {2}M-001 planned "cart" row\nSetup: the AGENTS\.md block is out of date → \/specstral:setup\nNext: \/specstral:define M-001\n$/);
  assert.doesNotMatch(out, /M-1 /);
  const created = run(['new', 'M-001'], root);
  assert.equal(created.status, 1);
  assert.match(created.stderr, /^milestone-row: M-001 row has 7 cells, not 6; escape a "\|" inside a cell as "\\\|"\. Next: fix the row in /);
  assert.equal(run(['set', 'M-001', 'building'], root).status, 1);
});

// The combined quick release (M-024): a quick branch q-<n>-q<n> off main whose only change is its
// Q-<n>-q<n>.md at the status, committed; ends on main, so the working tree does not hold the quick.
function quickBranch(root: string, n: number, status: string): string {
  const id = String(n).padStart(3, '0');
  const branch = `q-${id}-q${n}`;
  sh(root, 'switch', '-q', '-c', branch, 'main');
  write(root, `.specstral/quick/Q-${id}-q${n}.md`, `---\nid: Q-${id}\ntitle: quick ${n}\ntype: feature\nrigor: lean\nstatus: ${status}\n---\n`);
  commitAll(root, `docs: record Q-${id}`);
  sh(root, 'switch', '-q', 'main');
  return branch;
}

// The git state that a read-only status keeps: HEAD, every ref, and the working tree and index.
function repoState(root: string): { head: string; refs: string; tree: string } {
  return {
    head: sh(root, 'symbolic-ref', '-q', 'HEAD'),
    refs: sh(root, 'for-each-ref', '--format=%(refname) %(objectname)'),
    tree: sh(root, '--no-optional-locks', 'status', '--porcelain=v1', '-uall', '--ignored'),
  };
}

test('M-024.AC-01: on the default branch, status prints a done line for each done quick of an unmerged quick branch and names them in ID order in Next, whatever the branch order; a building or merged quick gets no done line; with one done quick Next stays git switch; status changes nothing', () => {
  const root = project();
  // The branch q-1000-q1000 sorts before q-999-q999 by name; ID order is Q-999, then Q-1000.
  const q1000 = quickBranch(root, 1000, 'done');
  quickBranch(root, 999, 'done');
  const q3 = quickBranch(root, 3, 'building');
  // A quick branch that a release merged: done on its branch, released on main.
  quickBranch(root, 4, 'done');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-004-q4');
  quick(root, 4, 'released');
  commitAll(root, 'docs: mark Q-004 released');
  const before = repoState(root);
  const lines = statusLines(root);
  assert.deepEqual(repoState(root), before, 'status leaves HEAD, the refs, and the working tree as they were');
  assert.ok(lines.includes('Q-999 done "quick 999"'), lines.join('\n'));
  assert.ok(lines.includes('Q-1000 done "quick 1000"'), lines.join('\n'));
  assert.ok(!lines.some((l) => /^Q-003 done\b/.test(l)), 'a building quick on its branch gets no done line');
  assert.ok(!lines.some((l) => /^Q-004 done\b/.test(l)), 'a merged quick branch is not listed');
  assert.equal(lines.at(-1), 'Next: /specstral:release Q-999 Q-1000');
  sh(root, 'branch', '-q', '-D', q1000, q3);
  assert.equal(next(root), 'Next: git switch q-999-q999', 'one done quick: switch to its branch');
});

test('Q-033.AC-01: on a quick branch whose quick is done, Next names that quick and each done quick of the other unmerged quick branches, in ID order, also when the current quick has the higher ID; a building quick branch is left out', () => {
  const root = project();
  const q1000 = quickBranch(root, 1000, 'done');
  const q999 = quickBranch(root, 999, 'done');
  quickBranch(root, 3, 'building');
  sh(root, 'switch', '-q', q999);
  assert.equal(next(root), 'Next: /specstral:release Q-999 Q-1000', 'on the lower-ID quick branch');
  sh(root, 'switch', '-q', q1000);
  assert.equal(next(root), 'Next: /specstral:release Q-999 Q-1000', 'on the higher-ID quick branch');
  quickBranch(root, 5, 'done');
  sh(root, 'switch', '-q', q1000);
  assert.equal(next(root), 'Next: /specstral:release Q-005 Q-999 Q-1000', 'with two other done quick branches');
});

test('Q-033.AC-01 edge: on a quick branch whose quick is done, with no other unmerged quick branch holding a done quick, Next stays /specstral:release <its ID>', () => {
  const root = project();
  const q3 = quickBranch(root, 3, 'done');
  sh(root, 'switch', '-q', q3);
  assert.equal(next(root), 'Next: /specstral:release Q-003', 'no other quick branch');
  quickBranch(root, 2, 'building');
  sh(root, 'switch', '-q', q3);
  assert.equal(next(root), 'Next: /specstral:release Q-003', 'the other quick branch holds a building quick');
  // A quick branch that a release merged: done on its branch, released on main.
  quickBranch(root, 4, 'done');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-004-q4');
  quick(root, 4, 'released');
  commitAll(root, 'docs: mark Q-004 released');
  sh(root, 'switch', '-q', q3);
  assert.equal(next(root), 'Next: /specstral:release Q-003', 'the other done quick branch is merged');
});

test('M-024.AC-06: on an unmerged release-q-… branch, status names each quick of the branch name in its order, before and after the release commit; then on the default branch each Refs: trailer of the untagged release commit, in trailer order', () => {
  const root = project();
  quickBranch(root, 3, 'done');
  quickBranch(root, 2, 'done');
  sh(root, 'switch', '-q', '-c', 'release-q-003-q-002', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-003-q3');
  assert.equal(next(root), 'Next: /specstral:release Q-003 Q-002', 'only Q-003 merged: Q-002 is not in the working tree');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-q2');
  quick(root, 3, 'released');
  quick(root, 2, 'released');
  commitAll(root, 'chore: release v0.2.0\n\nRefs: Q-003\nRefs: Q-002');
  assert.equal(next(root), 'Next: /specstral:release Q-003 Q-002', 'after the release commit');
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'release-q-003-q-002');
  assert.equal(next(root), 'Next: /specstral:release Q-003 Q-002', 'the merged release commit has no tag');
  sh(root, 'tag', '-a', 'v0.2.0', '-m', 'v0.2.0');
  sh(root, 'switch', '-q', 'release-q-003-q-002');
  assert.equal(next(root), 'Next: /specstral:plan, or /specstral:quick for a small change to released work', 'a merged release-q-… branch is no release to resume');
});

test('M-024.AC-06: on the default branch, an unmerged release-q-… branch names its quicks in the order of its name, not the ID order of the done-quick line', () => {
  const root = project();
  quickBranch(root, 2, 'done');
  quickBranch(root, 3, 'done');
  sh(root, 'switch', '-q', '-c', 'release-q-003-q-002', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-003-q3');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-q2');
  sh(root, 'switch', '-q', 'main');
  assert.equal(next(root), 'Next: /specstral:release Q-003 Q-002');
});

test('M-024.AC-06: with version_scheme: none, the unmerged release-q-… branch names its quicks also after the dated release commit', () => {
  const root = project('default_branch: main\ndefault_rigor: lean\nversion_scheme: none\n');
  quickBranch(root, 2, 'done');
  quickBranch(root, 3, 'done');
  sh(root, 'switch', '-q', '-c', 'release-q-002-q-003', 'main');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-002-q2');
  sh(root, 'merge', '-q', '--no-ff', '--no-edit', 'q-003-q3');
  quick(root, 2, 'released');
  quick(root, 3, 'released');
  commitAll(root, 'chore: release 2026-12-02\n\nRefs: Q-002\nRefs: Q-003');
  assert.equal(next(root), 'Next: /specstral:release Q-002 Q-003');
});

// Workspace mode (M-014): a root project whose config.yaml names the workspace, whose .gitignore
// ignores it, with a client repo there (one commit unless commit is false).
function workspaceProject(path = 'workspace/', commit = true): string {
  const root = project();
  workspaceKey(root, path);
  ignore(root, 'workspace/');
  clientRepo(join(root, 'workspace'), commit);
  return root;
}

// The client repo's git state as files: its status, the file list of its .git folder, and the
// bytes of its index. --no-optional-locks: the test's own status writes no index refresh.
function clientState(dir: string): { status: string; files: string[]; index: string } {
  return {
    status: sh(dir, '--no-optional-locks', 'status', '--porcelain', '-uall', '--ignored'),
    files: readdirSync(join(dir, '.git'), { recursive: true }).map(String).sort(),
    index: readFileSync(join(dir, '.git/index')).toString('base64'),
  };
}

function statusLines(root: string): string[] {
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim().split('\n');
}

test('M-014.AC-01: status prints the workspace line after its header, with the branch and clean, and changes nothing in the client repo', () => {
  const root = workspaceProject();
  const client = join(root, 'workspace');
  // Stale stat data: the file keeps its content, but its mtime no longer matches the index, so a
  // git status that may take the index lock would refresh and rewrite .git/index.
  const past = new Date(Date.now() - 3_600_000);
  utimesSync(join(client, 'src/app.ts'), past, past);
  const before = clientState(client);
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  // The project has no AGENTS.md block, so the Setup line of M-035.AC-08 follows.
  assert.equal(result.stdout, 'specstral dev\nWorkspace workspace/: branch main, clean\nSetup: the AGENTS.md block is out of date → /specstral:setup\nNext: /specstral:plan, or /specstral:quick for a small change to released work\n');
  assert.deepEqual(clientState(client), before, 'status leaves the client repo as it was');
  write(root, '.specstral/config.yaml', 'default_branch: main\ndefault_rigor: lean\n');
  assert.equal(run(['status'], root).stdout, 'specstral dev\nSetup: the AGENTS.md block is out of date → /specstral:setup\nNext: /specstral:plan, or /specstral:quick for a small change to released work\n', 'no workspace key: no workspace line');
});

test('M-014.AC-01: the workspace line follows the header also with an initiative, and names the current branch of the client repo', () => {
  const root = workspaceProject();
  initiative(root);
  milestone(root, 1, 'planned');
  sh(join(root, 'workspace'), 'switch', '-q', '-c', 'feature-x');
  const lines = statusLines(root);
  assert.deepEqual(lines.slice(0, 3), ['specstral dev', 'Workspace workspace/: branch feature-x, clean', 'I-001 active "shop"']);
  assert.equal(lines.at(-1), 'Next: /specstral:define M-001');
});

test('M-014.AC-01: a modified and an untracked file print 2 changed files in place of clean', () => {
  const root = workspaceProject();
  const client = join(root, 'workspace');
  write(client, 'src/app.ts', 'export const total = 0;\n');
  write(client, 'src/new.ts', 'export const added = 1;\n');
  assert.equal(statusLines(root)[1], 'Workspace workspace/: branch main, 2 changed files');
});

test('M-014.AC-01: a detached HEAD in the client repo prints its commit', () => {
  const root = workspaceProject();
  const client = join(root, 'workspace');
  const commit = sh(client, 'rev-parse', 'HEAD').trim();
  sh(client, 'switch', '-q', '--detach');
  const line = statusLines(root)[1] ?? '';
  assert.match(line, new RegExp(`^Workspace workspace/: [^,]*\\b${commit.slice(0, 7)}[0-9a-f]*\\b[^,]*, clean$`));
  assert.doesNotMatch(line, /branch (main|HEAD)\b/);
});

test('M-014.AC-01: a path without the trailing slash, and a new client repo with no commit, print branch main and clean', () => {
  const root = workspaceProject('workspace');
  assert.equal(statusLines(root)[1], 'Workspace workspace: branch main, clean', 'the path as config.yaml writes it');
  const fresh = workspaceProject('workspace/', false);
  assert.equal(statusLines(fresh)[1], 'Workspace workspace/: branch main, clean');
});

for (const broken of BROKEN_WORKSPACES) {
  test(`M-014.AC-02: status names the problem when ${broken.name}, and the next command is setup`, () => {
    const root = project();
    const path = broken.build(root);
    const tracked = sh(root, 'status', '--porcelain');
    const lines = statusLines(root);
    assert.match(lines[1] ?? '', new RegExp(`^Workspace ${literal(path)}: `));
    assert.match(lines[1] ?? '', broken.problem);
    assert.doesNotMatch(lines[1] ?? '', /: branch /);
    assert.equal(lines.at(-1), 'Next: /specstral:setup');
    assert.equal(sh(root, 'status', '--porcelain'), tracked, 'status writes nothing into the root');
  });
}

for (const invalid of INVALID_WORKSPACES) {
  test(`M-014.AC-02: status gives a problem line and setup next: ${invalid.name}`, () => {
    const root = project();
    const path = invalid.build(root);
    const lines = statusLines(root);
    const head = `Workspace ${path}: `;
    assert.ok((lines[1] ?? '').startsWith(head), lines[1]);
    assert.match((lines[1] ?? '').slice(head.length), invalid.problem);
    assert.doesNotMatch(lines[1] ?? '', /: branch /);
    assert.equal(lines.at(-1), 'Next: /specstral:setup');
  });
}

test('M-014.AC-02: a broken workspace makes setup next right after row 1: after an unmerged specstral-setup branch, before an untagged release and a planned milestone', () => {
  const root = project();
  initiative(root);
  milestone(root, 1, 'planned');
  quick(root, 2, 'released');
  commitAll(root, 'chore: release v0.2.0\n\nRefs: Q-002');
  assert.equal(statusLines(root).at(-1), 'Next: /specstral:release Q-002');
  workspaceKey(root, 'workspace/');
  ignore(root, 'workspace/');
  assert.equal(statusLines(root).at(-1), 'Next: /specstral:setup');
  sh(root, 'switch', '-q', '-c', 'specstral-setup');
  commitAll(root, 'chore: set up specstral');
  sh(root, 'switch', '-q', 'main');
  assert.equal(statusLines(root).at(-1), 'Next: merge the specstral-setup PR (gate 2), then run specstral status', 'the specstral-setup branch still comes first');
});
