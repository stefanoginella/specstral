import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { git } from './git.ts';
import type { Issue } from './issues.ts';
import { contentLines, findSection, list, scalar, type Doc, type Line } from './markdown.ts';
import type { Project, Unit } from './project.ts';
import { AC_TEST_COMMIT } from './schema.ts';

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
  return paths(root, ['ls-files', '-z', '-co', '--exclude-standard'])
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

// File paths from a git command with -z: NUL-separated, so that git does not quote them.
function paths(root: string, args: string[]): string[] {
  const result = git(root, args);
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
function touched(root: string, commit: string): string[] {
  return paths(root, ['diff-tree', '--root', '-r', '--name-only', '--no-commit-id', '-z', commit]);
}

function isMerge(root: string, commit: string): boolean {
  return git(root, ['rev-list', '--parents', '-n', '1', commit]).stdout.trim().split(' ').length > 2;
}

// The AC test files of a unit: the test files that its recorded AC-test commits touch.
export function acTestFiles(root: string, globs: string[], commits: string[]): string[] {
  return [...new Set(commits.flatMap((commit) => touched(root, commit)))].filter((file) => isTestPath(globs, file)).sort();
}

const FIX = 'an AC-test fix is a gate-3 question; after the new approval, commit the fix and record it with --ac-tests.';

// Tamper check (.specstral/architecture/cli.md ## CLI) of a feature unit with recorded AC-test commits. The
// caller decides the scope (building, or the set done transition).
export function tamperIssues(project: Project, unit: Unit, doc: Doc, globs: string[]): Issue[] {
  const { root } = project;
  const commits = acTestCommits(doc);
  const spec = project.rel(doc.path);
  const line = doc.fields.find((f) => f.key === 'ac_test_commits')?.line;
  const issue = (path: string, message: string, next: string, at?: number): Issue => ({ level: 'error', path, line: at, rule: 'tamper', message, next });
  const issues: Issue[] = [];
  for (const commit of commits) {
    const short = commit.slice(0, 12);
    if (!git(root, ['merge-base', '--is-ancestor', commit, 'HEAD']).ok) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} is not in the history of HEAD.`, `restore the history that holds it (no rebase or reset past an AC-test commit); ${FIX}`, line));
      continue;
    }
    if (isMerge(root, commit)) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} is a merge.`, `the AC-test commit is one plain commit of test files; ${FIX}`, line));
      continue;
    }
    for (const file of touched(root, commit).filter((f) => !isTestPath(globs, f))) {
      issues.push(issue(spec, `AC-test commit ${short} of ${unit.id} touches ${file}, which is not under the test paths.`, `an AC-test commit holds only test files; add the path to ## Test paths in testing.md when it is a test helper or fixture, else ${FIX}`, line));
    }
  }
  const recorded = new Set(commits);
  for (const file of acTestFiles(root, globs, commits)) {
    if (git(root, ['--literal-pathspecs', 'status', '--porcelain', '--', file]).stdout.trim() !== '') {
      issues.push(issue(file, `AC test of ${unit.id} has an uncommitted change.`, `undo it with git restore -- ${file}; ${FIX}`));
      continue;
    }
    const last = git(root, ['--literal-pathspecs', 'log', '-1', '--format=%H', '--', file]).stdout.trim();
    if (last === '' || recorded.has(last)) continue;
    const what = existsSync(join(root, file)) ? 'changed' : 'deleted';
    issues.push(issue(file, `AC test of ${unit.id} was ${what} in ${last.slice(0, 12)}, after its AC-test commit.`, `restore it from the AC-test commit; ${FIX}`));
  }
  return issues;
}
