import { existsSync, readFileSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { gitLines } from './git.ts';
import { contentLines, findSection, list, scalar, type Doc, type Line } from './markdown.ts';
import type { Project, Unit } from './project.ts';

// AC tests (spec §3.7, §8.4): the test paths of testing.md, the AC lines of a unit,
// and the test files that reference full AC IDs. `check`, `set done`, and the
// PreToolUse hook share these definitions.

export const FULL_AC_ID = /\b[MQ]-\d{3,}\.AC-\d{2,}\b/g;
const SUPERSEDES = /\(supersedes ([MQ]-\d{3,}\.AC-\d{2,})\)/g;

// The globs of `## Test paths` in testing.md: one "- `<glob>`" (or "- <glob>") line each.
export function testGlobs(project: Project): string[] {
  const doc = project.doc(join(project.dir, 'testing.md'));
  const section = doc && findSection(doc, 'Test paths');
  if (!doc || !section) return [];
  return contentLines(doc, section).flatMap(({ text }) => {
    const glob = /^- `([^`]+)`/.exec(text)?.[1] ?? /^- (\S+)/.exec(text)?.[1];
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

// The recorded AC-test commits (full SHAs), and whether one is recorded under the current approval.
export function acTestCommits(doc: Doc): string[] {
  return list(doc, 'ac_test_commits').map((item) => item.split(' ')[0] ?? '');
}

export function hasCurrentRecord(doc: Doc): boolean {
  const current = hash12(doc);
  return current !== '' && list(doc, 'ac_test_commits').some((item) => item.endsWith(` ${current}`));
}

export function isFeature(doc: Doc): boolean {
  return scalar(doc, 'type') === 'feature';
}

// Traceability scope (spec §8.4): a feature unit that is done or released, or building
// with an AC-test commit under its current approval.
export function traced(doc: Doc): boolean {
  const status = scalar(doc, 'status');
  return isFeature(doc) && (status === 'done' || status === 'released' || (status === 'building' && hasCurrentRecord(doc)));
}

// The test files of the working tree (tracked or untracked, not ignored) that exist.
export function testFiles(root: string, globs: string[]): string[] {
  return gitLines(root, ['ls-files', '-co', '--exclude-standard'])
    .filter((file) => isTestPath(globs, file) && existsSync(join(root, file)));
}

// The full AC IDs that the test files reference, in test names or comments.
export function referencedAcs(root: string, files: string[]): Set<string> {
  const ids = new Set<string>();
  for (const file of files) {
    for (const match of readFileSync(join(root, file), 'utf8').matchAll(FULL_AC_ID)) ids.add(match[0]);
  }
  return ids;
}
