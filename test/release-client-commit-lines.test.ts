import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, clientCommit, clientRepo, sh, tempDir } from './helpers.ts';

// M-046.AC-12 (F-07, F-49): the commits of a unit's client branch that the root release commit finds for
// the `## Client commits` lines, also when the client's team merged that branch early. The git commands
// of release-workspace.md run, as its text gives them, in a sample client repo with no remote.

const BRANCH = 'feat/shop';
const lines = readFileSync(join(ROOT, 'plugin/references/release-workspace.md'), 'utf8').split('\n');

function line(holds: RegExp): string {
  const found = lines.find((l) => holds.test(l));
  assert.ok(found, `release-workspace.md has no line with ${holds}`);
  return found;
}
const spans = (text: string): string[] => [...text.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]!);
function merge(text: string, ends: string): string {
  const found = spans(text).find((s) => s.startsWith('merge ') && s.endsWith(` ${ends}`));
  assert.ok(found, `no merge of ${ends} in: ${text.slice(0, 200)}`);
  return found;
}

const UPDATE = merge(line(/^\d+\. .*\bclient step 1: /), '<default>');
const SYNC = merge(line(/^\d+\. .*\bthe sync: /).replace(/^.*\bthe sync: /, ''), '<default>');
const TO_DEFAULT = merge(line(/^- The client merge with a GitHub remote\b/), '<client branch>');

// Each range of the root record rule: the text to the end of its code span, from the range before it,
// says whether it takes only the first parents.
const RANGES = line(/^- The root record\b/).split(/(?<=\.\.<client branch>[^`]*`)/).flatMap((part) => {
  const from = /([^\s`]*(?:<[^<>`]*>\^?)?)\.\.<client branch>[^`]*`$/.exec(part)?.[1];
  return from === undefined ? [] : [{ from, firstParent: /--first-parent\b/.test(part) }];
});

function client(): string {
  const dir = tempDir('specstral-client-');
  clientRepo(dir);
  return dir;
}
const play = (dir: string, command: string, branch = BRANCH) => sh(dir, ...command.replace('<default>', 'main').replace('<client branch>', branch).split(' '));

function commit(dir: string, branch: string, name: string): string {
  if (sh(dir, 'branch', '--list', branch) === '') sh(dir, 'branch', branch, 'main');
  sh(dir, 'switch', '-q', branch);
  return clientCommit(dir, { [`${name}.txt`]: `${name}\n` }, name);
}
function toDefault(dir: string, branch = BRANCH): void {
  sh(dir, 'switch', '-q', 'main');
  play(dir, TO_DEFAULT, branch);
}
// A quick release: the merge of its client branch, then the sync of the initiative's client branch.
function quick(dir: string): void {
  commit(dir, 'fix/typo', 'the fix of the quick');
  toDefault(dir, 'fix/typo');
  sh(dir, 'switch', '-q', BRANCH);
  play(dir, SYNC);
}
// The release of the initiative: client step 1, then the commits of the ranges.
function found(dir: string, first: string): string[] {
  sh(dir, 'switch', '-q', BRANCH);
  play(dir, UPDATE);
  assert.ok(RANGES.length > 0, 'the root record rule names no range of the client branch');
  const subjects = RANGES.flatMap(({ firstParent, from }) => {
    const start = from.replace('<base>', 'main').replace('<default>', 'main').replace(/<first [^>]*>/, first);
    assert.doesNotMatch(start, /</, `the test knows no value for ${from}`);
    return sh(dir, 'log', '--no-merges', ...(firstParent ? ['--first-parent'] : []), '--format=%s', `${start}..${BRANCH}`).split('\n');
  });
  return [...new Set(subjects)].filter((s) => s !== '').sort();
}

test('M-046.AC-12 F-07: a client branch that the client team merged early gets a line for each of its own commits, and none for a commit of the client default branch', () => {
  const dir = client();
  const first = commit(dir, BRANCH, 'work 1');
  commit(dir, BRANCH, 'work 2');
  toDefault(dir);
  commit(dir, 'main', 'team 1');
  assert.deepEqual(found(dir, first), ['work 1', 'work 2']);
});

test('M-046.AC-12 F-49: the same, when the sync of a quick release came after that merge', () => {
  const dir = client();
  const first = commit(dir, BRANCH, 'work 1');
  commit(dir, BRANCH, 'work 2');
  toDefault(dir);
  commit(dir, 'main', 'team 1');
  quick(dir);
  commit(dir, BRANCH, 'work 3');
  assert.deepEqual(found(dir, first), ['work 1', 'work 2', 'work 3']);
});

test('M-046.AC-12 F-49: the same, when the client team merged the branch again after the sync', () => {
  const dir = client();
  const first = commit(dir, BRANCH, 'work 1');
  toDefault(dir);
  commit(dir, 'main', 'team 1');
  quick(dir);
  commit(dir, BRANCH, 'work 2');
  toDefault(dir);
  commit(dir, 'main', 'team 2');
  assert.deepEqual(found(dir, first), ['work 1', 'work 2']);
});
