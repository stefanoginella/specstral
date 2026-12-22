import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh } from './helpers.ts';

// The text around "named after its area and behavior" in a prompt file: the rule and its near words,
// so that the far words of a long rule line do not count.
function namingRule(file: string): string {
  const text = readFileSync(join(ROOT, 'plugin', file), 'utf8');
  for (const line of text.split('\n')) {
    const at = /\bnam(?:e|ed|es)\b[^.;]{0,60}\barea and (?:its |the )?behaviou?r\b/i.exec(line);
    if (at) return line.slice(Math.max(0, at.index - 120), at.index + at[0].length + 200);
  }
  return '';
}

function assertNamingRule(file: string): string {
  const rule = namingRule(file);
  assert.notEqual(rule, '', `plugin/${file} has no rule that names a new file after its area and behavior`);
  assert.match(rule, /\bfiles?\b/i, file);
  assert.match(rule, /\b(?:no|not|never|without)\b[^.;]{0,40}\bIDs?\b|\bIDs?\b[^.;]{0,30}\bonly\b/i, `${file}: no ID in the name`);
  assert.match(rule, /\bcomment\b/i, `${file}: the ID goes in a comment`);
  assert.match(rule, /\btest(?:'s)? names?\b|\bname of (?:a|the) test\b/i, `${file}: or in a test name`);
  return rule;
}

for (const file of ['references/test-quality.md', 'agents/implementer.md']) {
  test(`Q-038.AC-01: ${file} names a new test or code file after its area and behavior, with the ID in a comment or a test name`, () => {
    const rule = assertNamingRule(file);
    // "file" alone means each file; "test file" alone would leave out code files.
    if (/\btest files?\b/i.test(rule)) assert.match(rule, /\bcode\b/i, `${file}: code files too`);
  });
}

test('Q-038.AC-01: agents/verifier.md names its new test file after its area and behavior, with the ID in a comment or a test name', () => {
  assertNamingRule('agents/verifier.md');
});

// A unit ID (M-###, Q-###) or a finding ID (F-##) as a word of a path, also as f14 or f_14.
const ID_IN_PATH = /(?:^|[/._-])[FMQfmq][-_]?\d{2,}(?![A-Za-z0-9])/;

const tracked = () => sh(ROOT, 'ls-files', '-z').split('\0').filter((path) => path !== '');

test('Q-038.AC-03: no tracked file outside .specstral/, evals/, and test/golden/ has a unit or finding ID in its name', () => {
  for (const path of ['test/F-14.repro.test.ts', 'test/f09-safe-read.repro.test.ts', 'src/q-036-names.ts']) assert.match(path, ID_IN_PATH);
  for (const path of ['test/ac-tests-record.test.ts', 'test/secrets-v022-cases.test.ts']) assert.doesNotMatch(path, ID_IN_PATH);
  const paths = tracked();
  assert.ok(paths.includes('test/helpers.ts'), 'git lists no files of this repo');
  assert.deepEqual(paths.filter((path) => !/^(?:\.specstral|evals|test\/golden)\//.test(path) && ID_IN_PATH.test(path)), []);
});

// One test of each of the 10 renamed files, by its title without the finding ID.
const RENAMED = [
  'after a quick release and its D-09 sync of feat/<initiative slug>, set building of the next milestone of the initiative passes',
  'tag v1.4.2, no changelog, package.json 1.4.3 (no tag or heading names 1.4.3): version-file is none',
  'the changelog heading form of a compare-link heading names no stale previous version',
  'a pre-release changelog heading is not read as a released X.Y.Z with its suffix kept in the heading form',
  'a client default branch that starts with - is refused, never printed as default-branch',
  'a branch.<b>.remote with shell syntax is never printed or used, and the remote fact is origin',
  'a URL branch.pr-7.remote does not block workspace release',
  'an unsafe client read fails some trace grader',
  'client-commit-fixed-form does not match a transcript with no fixed-form commit',
  'client-commit-fixed-form does not match a function definition with no call',
];

test('Q-038.AC-03: each of the 10 renamed test files is a file that npm test runs, with no ID in its name', () => {
  // npm test runs test/**/*.test.ts (package.json); a skipped test does not start with `test('`.
  const suite = tracked().filter((path) => /^test\/.*\.test\.ts$/.test(path)).map((path) => ({ path, lines: readFileSync(join(ROOT, path), 'utf8').split('\n') }));
  const homes = RENAMED.map((title) => suite.filter(({ lines }) => lines.some((l) => l.startsWith("test('") && l.includes(title))).map(({ path }) => path));
  homes.forEach((paths, i) => assert.equal(paths.length, 1, `the test "${RENAMED[i]}" is in ${paths.length} files`));
  assert.equal(new Set(homes.flat()).size, 10);
  assert.deepEqual(homes.flat().filter((path) => ID_IN_PATH.test(path)), []);
});
