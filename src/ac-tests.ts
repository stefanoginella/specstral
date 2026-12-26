import { readFileSync, statSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { NO_SIGNATURE, git, type GitResult } from './git.ts';
import { escapeControl, type Issue } from './issues.ts';
import { contentLines, findSection, list, scalar, type Doc, type Line } from './markdown.ts';
import type { Project, Unit } from './project.ts';
import { AC_TEST_COMMIT } from './schema.ts';
import { clientBranch, clientDefaultBranch, clientGit, clientWrite, hasClientBranch, quoted, readWorkspace, recordClientCommits, shellWord, workspaceKey, workspacePrefix, type Workspace } from './workspace.ts';

// AC tests (.specstral/architecture/acceptance-and-tests.md ## Acceptance criteria, .specstral/architecture/cli.md ## CLI): the test paths of testing.md, the AC lines of a unit,
// the test files that reference full AC IDs, the AC test files, and the tamper check.
// `check`, `set done`, and the PreToolUse hook share these definitions.

export const FULL_AC_ID = /\b[MQ]-\d{3,}\.AC-\d{2,}\b/g;
const SUPERSEDES = /\(supersedes ([MQ]-\d{3,}\.AC-\d{2,})\)/g;

// The globs of `## Test paths` in testing.md: one "- `<glob>`" line each. Other lines are prose.
export function testGlobs(project: Project): string[] {
  const doc = project.doc(join(project.dir, 'testing.md'));
  const section = doc && findSection(doc, 'Test paths');
  if (!doc || !section) return [];
  return contentLines(doc, section).flatMap(({ text }) => {
    const glob = /^- `([^`]+)`/.exec(text)?.[1];
    return glob ? [glob] : [];
  });
}

export function isTestPath(globs: string[], file: string): boolean {
  return globs.some((glob) => matchesGlob(file, glob));
}

export interface Ac {
  // The full ID, for example M-001.AC-02.
  id: string;
  line: Line;
  // The full AC IDs that this AC supersedes.
  supersedes: string[];
}

// The AC lines of a milestone spec.md or a quick file.
export function acs(unit: Unit, doc: Doc): Ac[] {
  const section = unit.type === 'Q' ? findSection(doc, 'Acceptance criteria', 3, findSection(doc, 'Spec')) : findSection(doc, 'Acceptance criteria');
  if (!section) return [];
  return contentLines(doc, section).flatMap((line) => {
    const local = /^- (AC-\d{2,}):/.exec(line.text)?.[1];
    if (!local) return [];
    return [{ id: `${unit.id}.${local}`, line, supersedes: [...line.text.matchAll(SUPERSEDES)].map((m) => m[1] ?? '') }];
  });
}

// The first 12 characters of the current spec_hash, as `ac_test_commits` items record it.
function hash12(doc: Doc): string {
  return (scalar(doc, 'spec_hash') ?? '').slice(0, 12);
}

// The valid `ac_test_commits` items. A malformed item is a frontmatter error of check, and
// never reaches git: a value such as "--output=<file>" would be read as an option.
function records(doc: Doc): string[] {
  return list(doc, 'ac_test_commits').filter((item) => AC_TEST_COMMIT.test(item));
}

// The recorded AC-test commits (full SHAs), and whether one is recorded under the current approval.
export function acTestCommits(doc: Doc): string[] {
  return records(doc).map((item) => item.split(' ')[0] ?? '');
}

export function hasCurrentRecord(doc: Doc): boolean {
  const current = hash12(doc);
  return current !== '' && records(doc).some((item) => item.endsWith(` ${current}`));
}

export function isFeature(doc: Doc): boolean {
  return scalar(doc, 'type') === 'feature';
}

// Traceability scope (.specstral/architecture/cli.md ## CLI): a feature unit that is done or released, or building
// with an AC-test commit under its current approval.
export function traced(doc: Doc): boolean {
  const status = scalar(doc, 'status');
  return isFeature(doc) && (status === 'done' || status === 'released' || (status === 'building' && hasCurrentRecord(doc)));
}

// The test files of the working tree (tracked or untracked, not ignored) that exist.
export function testFiles(root: string, globs: string[]): string[] {
  return paths(rootRepo(root), ['ls-files', '-z', '-co', '--exclude-standard'])
    .filter((file) => isTestPath(globs, file) && isFile(join(root, file)));
}

// The full AC IDs that the test files reference, in test names or comments.
export function referencedAcs(root: string, files: string[]): Set<string> {
  const ids = new Set<string>();
  for (const file of files) {
    for (const match of readFileSync(join(root, file), 'utf8').matchAll(FULL_AC_ID)) ids.add(match[0]);
  }
  return ids;
}

// The repo that holds the AC tests of a unit: the root, or in workspace mode the client repo
// (.specstral/architecture/workspace-flow.md ## AC tests). Its git calls read only, each with
// log.showSignature=false: a signature check runs gpg.program, and its output breaks a --format line.
export interface TestRepo {
  dir: string;
  // The workspace path without its trailing slash, the prefix of a client path in a root file;
  // empty for the root.
  prefix: string;
  // The ref whose history the checks read: HEAD in the root; in the client repo the unit's client
  // branch, or the client default branch when that branch is gone (M-019 D-22).
  tip: string;
  // The tip as a message names it.
  label: string;
  // True when the work tree is checked out on the tip, so that an uncommitted change counts.
  checkedOut: boolean;
  git(args: string[]): GitResult;
}

export function rootRepo(root: string): TestRepo {
  return { dir: root, prefix: '', tip: 'HEAD', label: 'HEAD', checkedOut: true, git: (args) => git(root, [...NO_SIGNATURE, ...args]) };
}

// The client repo of a unit, read at the unit's client branch, or at the client default branch when
// that branch is gone (M-019 D-22).
export function clientTestRepo(project: Project, unit: Unit, ws: Workspace): TestRepo {
  const run = (args: string[]) => clientGit(ws.dir, [...NO_SIGNATURE, ...args]);
  const branch = clientBranch(project, unit);
  const tip = (branch && hasClientBranch(ws, branch) ? `refs/heads/${branch}` : clientDefaultBranch(ws)) ?? 'HEAD';
  const at = run(['symbolic-ref', '--quiet', 'HEAD']);
  const checkedOut = tip === 'HEAD' || (at.ok && at.stdout.trim() === tip);
  const label = tip === 'HEAD' ? 'the client HEAD' : `the client branch ${tip.replace(/^refs\/(?:heads|remotes)\//, '')}`;
  return { dir: ws.dir, prefix: workspacePrefix(ws), tip, label, checkedOut, git: run };
}

// The recorded AC-test commits of a unit, each with the repo that holds it (M-019 D-16, D-21): in
// workspace mode a commit that the root holds stays a root commit, and the others are client
// commits. client is the client repo in workspace mode, which the map lines of ## AC tests name.
// broken names the workspace and its problem when the unit records a client commit and the
// workspace is broken: its client history is not read, and no group holds those commits.
export interface AcTestRepos {
  groups: Array<{ repo: TestRepo; commits: string[] }>;
  client?: TestRepo;
  broken?: string;
}

// With readClient false, the client repo is not read, and only the root commits are in the groups.
export function acTestRepos(project: Project, unit: Unit, doc: Doc, readClient = true): AcTestRepos {
  const root = rootRepo(project.root);
  const commits = acTestCommits(doc);
  const ws = readClient ? readWorkspace(project) : workspaceKey(project);
  if (!ws) return { groups: commits.length > 0 ? [{ repo: root, commits }] : [] };
  const held = commits.filter((c) => git(project.root, ['cat-file', '-e', `${c}^{commit}`]).ok);
  const others = commits.filter((c) => !held.includes(c));
  const groups = held.length > 0 ? [{ repo: root, commits: held }] : [];
  if (!readClient) return { groups };
  if (ws.problem) return others.length > 0 ? { groups, broken: `the workspace "${ws.path}": ${ws.problem.text}` } : { groups };
  const client = clientTestRepo(project, unit, ws);
  return { groups: others.length > 0 ? [...groups, { repo: client, commits: others }] : groups, client };
}

// The client AC-test commits of a unit that `check` cannot reach (.specstral/architecture/workspace-flow.md
// ## AC tests, M-019 report D-28): with workspace mode off, the recorded commits that the root does
// not hold, when the unit's record has a map line in ## AC tests or a full-SHA line in
// ## Client commits; with it on, the recorded commits that neither the root nor the client repo
// holds, when the unit has map lines and none names the workspace path. off tells the two apart; commits is
// empty for a unit that check reaches, and for a broken workspace (its own error).
export function unreachedCommits(project: Project, unit: Unit, doc: Doc): { commits: string[]; off: boolean } {
  const commits = acTestCommits(doc);
  const none = { commits: [], off: false };
  if (commits.length === 0) return none;
  const ws = workspaceKey(project);
  const notIn = (run: (args: string[]) => GitResult) => (c: string) => !run(['cat-file', '-e', `${c}^{commit}`]).ok;
  const rootless = commits.filter(notIn((args) => git(project.root, args)));
  const record = project.doc(project.recordFile(unit));
  const map = record ? mapLines(record) : [];
  if (!ws) return builtInWorkspace(record, map) ? { commits: rootless, off: true } : none;
  const prefix = `${workspacePrefix(ws)}/`;
  if (rootless.length === 0 || map.length === 0 || map.some((m) => m.file.startsWith(prefix))) return none;
  const client = readWorkspace(project);
  if (!client || client.problem) return none;
  return { commits: rootless.filter(notIn((args) => clientGit(client.dir, args))), off: false };
}

// A record that marks its unit as built in workspace mode: a map line in ## AC tests, or a full-SHA
// line in ## Client commits (M-023 F-108). Without one, mode off gets the root rules.
function builtInWorkspace(record: Doc | undefined, map: MapLine[]): boolean {
  return map.length > 0 || recordClientCommits(record).length > 0;
}

// A path of the repo as a root file names it: with the workspace prefix for a client path.
export function rootPath(repo: TestRepo, file: string): string {
  return repo.prefix === '' ? file : `${repo.prefix}/${file}`;
}

// A test file of the repo. A client path matches only the globs under the workspace path, with its
// prefix (M-019 D-17).
function isRepoTest(repo: TestRepo, globs: string[], file: string): boolean {
  const own = repo.prefix === '' ? globs : globs.filter((g) => g.startsWith(`${repo.prefix}/`));
  return isTestPath(own, rootPath(repo, file));
}

// File paths from a git command with -z: NUL-separated, so that git does not quote them.
function paths(repo: TestRepo, args: string[]): string[] {
  const result = repo.git(args);
  return result.ok ? result.stdout.split('\0').filter((p) => p !== '') : [];
}

// A regular file, or a symlink to one; not a folder or a submodule.
function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

// The files that a commit touches (added, changed, or deleted). Empty for a merge.
function touched(repo: TestRepo, commit: string): string[] {
  return paths(repo, ['diff-tree', '--root', '-r', '--name-only', '--no-commit-id', '-z', commit]);
}

function isMerge(repo: TestRepo, commit: string): boolean {
  return repo.git(['rev-list', '--parents', '-n', '1', commit]).stdout.trim().split(' ').length > 2;
}

// The shape of a commit that the tamper check reads: a merge, or the files that it touches, split
// into the test files of the repo and the files outside the test paths. `set --ac-tests` records
// only one plain commit with a test file and no file outside (Q-021 D-01), and the tamper check
// reports a merge and each file outside, so the two read one rule.
export interface CommitShape {
  merge: boolean;
  tests: string[];
  outside: string[];
}

export function commitShape(repo: TestRepo, globs: string[], commit: string): CommitShape {
  if (isMerge(repo, commit)) return { merge: true, tests: [], outside: [] };
  const files = touched(repo, commit);
  return { merge: false, tests: files.filter((f) => isRepoTest(repo, globs, f)), outside: files.filter((f) => !isRepoTest(repo, globs, f)) };
}

// The AC test files of a unit, from the root of its repo: the test files that its recorded AC-test
// commits touch.
export function acTestFiles(repo: TestRepo, globs: string[], commits: string[]): string[] {
  return [...new Set(commits.flatMap((commit) => touched(repo, commit)))].filter((file) => isRepoTest(repo, globs, file)).sort();
}

// A map line of ## AC tests in workspace mode (.specstral/architecture/workspace-flow.md ## AC tests):
// `- <full AC ID>: <client file with the workspace prefix>: <test name>`. The file ends at the first
// ": " after the ID, and the test name is the rest of the line, so it can hold ":".
export const MAP_LINE = /^- ([MQ]-\d{3,}\.AC-\d{2,}): (.+?): (.+)$/;

export interface MapLine {
  ac: string;
  file: string;
  name: string;
  line: Line;
}

// The map lines of the ## AC tests section of a unit record (report.md, or the Q-###.md of a quick).
export function mapLines(record: Doc): MapLine[] {
  const section = findSection(record, 'AC tests');
  if (!section) return [];
  return contentLines(record, section).flatMap((line) => {
    const match = MAP_LINE.exec(line.text);
    return match ? [{ ac: match[1] ?? '', file: match[2] ?? '', name: match[3] ?? '', line }] : [];
  });
}

// Why a map line does not trace its AC in the client repo, or undefined when it does: its file
// exists at the tip of the repo (tip, the commit; empty when there is none) and holds the test name
// as an exact substring. The read is a blob read of git's object store, with no filter or textconv.
export function mapProblem(repo: TestRepo, tip: string, map: MapLine): string | undefined {
  const prefix = `${repo.prefix}/`;
  if (!map.file.startsWith(prefix)) return `${map.file} is not under the workspace path ${prefix}`;
  if (tip === '') return `${repo.label} has no commit`;
  const blob = repo.git(['cat-file', 'blob', `${tip}:${map.file.slice(prefix.length)}`]);
  if (!blob.ok) return `${map.file} does not exist on ${repo.label}`;
  if (!blob.stdout.includes(map.name)) return `${map.file} does not hold the test name "${map.name}" on ${repo.label}`;
  return undefined;
}

// The rule that says when a change of an AC or its test needs no yes (Q-047).
export const AC_CHANGES = 'references/ac-changes.md of the Specstral plugin';

const FIX = `an AC-test fix follows ${AC_CHANGES}; after the new approval, commit the fix and record it with --ac-tests.`;

// The recorded AC-test commits of the other milestones of the unit's initiative: milestones share
// test files, and the user approved these changes with the ACs of the other milestone (Q-043 D-03).
function siblingCommits(project: Project, unit: Unit): string[] {
  if (unit.type !== 'M' || !unit.parent) return [];
  return project.milestones(unit.parent).flatMap((m) => {
    const doc = m.id === unit.id ? undefined : project.doc(m.file);
    return doc ? acTestCommits(doc) : [];
  });
}

// The newest commit that changed an AC test file after the unit's own AC-test commits that touch it
// (own) and that no milestone of the initiative recorded; undefined when there is none. The newest
// change of all is read too: a merge that takes an older version of the file adds no commit after
// the own ones.
function unrecordedChange(repo: TestRepo, file: string, own: string[], recorded: Set<string>): string | undefined {
  const log = (args: string[], not: string[] = []) => repo.git(['--literal-pathspecs', 'log', ...args, '--format=%H', '--end-of-options', repo.tip, ...not.map((c) => `^${c}`), '--', file]).stdout.split('\n').filter((c) => c !== '');
  const later = log([], own);
  const [last] = log(['-1']);
  return later.find((c) => !recorded.has(c)) ?? (last === undefined || own.includes(last) || later.includes(last) ? undefined : last);
}

// Tamper check (.specstral/architecture/cli.md ## CLI) of a feature unit: its recorded AC-test
// commits that the repo holds (acTestRepos), on the history of the repo's tip. The caller decides
// the scope (building, the set done transition, or the reopen of a done milestone). A finding names
// a client file with the workspace prefix. With reopen, no next step names a new approval or
// --ac-tests, which a done milestone does not take.
export function tamperIssues(project: Project, unit: Unit, doc: Doc, globs: string[], repo: TestRepo, commits: string[], reopen = false): Issue[] {
  const fix = reopen ? 'else change it with a new milestone (/specstral:plan).' : FIX;
  const spec = project.rel(doc.path);
  const line = doc.fields.find((f) => f.key === 'ac_test_commits')?.line;
  const issue = (path: string, message: string, next: string, at?: number): Issue => ({ level: 'error', path, line: at, rule: 'tamper', message, next });
  // The restore command: in the client repo in the fixed write form, with the file quoted.
  const restore = (file: string) => (repo.prefix === '' ? `git restore -- ${shellWord(escapeControl(file))}` : `${clientWrite(repo.prefix)} restore -- ${quoted(escapeControl(file))}`);
  const issues: Issue[] = [];
  for (const commit of commits) {
    const short = commit.slice(0, 12);
    if (!repo.git(['merge-base', '--is-ancestor', commit, repo.tip]).ok) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} is not in the history of ${repo.label}.`, `restore the history that holds it (no rebase or reset past an AC-test commit); ${fix}`, line));
      continue;
    }
    const shape = commitShape(repo, globs, commit);
    if (shape.merge) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} is a merge.`, `the AC-test commit is one plain commit of test files; ${fix}`, line));
      continue;
    }
    for (const file of shape.outside) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} touches ${escapeControl(rootPath(repo, file))}, which is not under the test paths.`, `an AC-test commit holds only test files; add the path to ## Test paths in testing.md when it is a test helper or fixture, ${reopen ? fix : `else ${FIX}`}`, line));
    }
  }
  const recorded = new Set([...commits, ...siblingCommits(project, unit)]);
  for (const file of acTestFiles(repo, globs, commits)) {
    const path = escapeControl(rootPath(repo, file));
    if (repo.checkedOut && repo.git(['--literal-pathspecs', 'status', '--porcelain', '--', file]).stdout.trim() !== '') {
      issues.push(issue(path, `AC test of ${unit.id} has an uncommitted change.`, reopen ? `undo it with ${restore(file)}, then run /specstral:uat ${unit.id}.` : `undo it with ${restore(file)}; ${FIX}`));
      continue;
    }
    const bad = unrecordedChange(repo, file, commits.filter((c) => touched(repo, c).includes(file)), recorded);
    if (bad === undefined) continue;
    const what = repo.git(['cat-file', '-e', `${bad}:${file}`]).ok ? 'changed' : 'deleted';
    // A restore is one more unrecorded commit, so it does not help a done milestone.
    issues.push(issue(path, `AC test of ${unit.id} was ${what} in ${bad.slice(0, 12)}, after its AC-test commit.`, reopen ? `make the change with a new milestone (/specstral:plan): ${unit.id} is done, and its AC tests changed in a commit that no milestone recorded.` : `restore it from the AC-test commit; ${FIX}`));
  }
  return issues;
}
