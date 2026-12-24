import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-041 (.specstral/quick/Q-041-skip-close-ci.md): the close commit of build, quick, and uat has the
// skip marker of GitHub when it is safe (AC-01), and in no other case (AC-02); a release waits for no
// CI run on a head with the marker when the default branch has nothing new (AC-03); and no other text
// that a command writes holds the marker (AC-04). The eval cases quick-close-ci, uat-close-ci,
// uat-close-ci-no-blocker, uat-close-ci-red, build-close-ci, quick-close-other-file,
// release-skipped-head, and release-skipped-head-moved check the behavior.
// No test pins which file holds a rule: each rule is found by its content.

const PLUGIN = join(ROOT, 'plugin');
const MARKER = '[skip ci]';
const CLOSERS = ['build', 'quick', 'uat'];

const plugin = (file: string): string => readFileSync(join(PLUGIN, file), 'utf8');

// The files that a command can read: its skill, and each reference that one of them names.
function filesOf(skill: string): string[] {
  const queue = [`skills/${skill}/SKILL.md`];
  const seen = new Set<string>();
  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const m of plugin(file).matchAll(/\b([\w-]+\.md)\b/g)) {
      if (existsSync(join(PLUGIN, 'references', m[1]!))) queue.push(`references/${m[1]!}`);
    }
  }
  return [...seen];
}

// The blocks of a file: each paragraph, bullet, or numbered step, on one line.
function blocks(file: string): string[] {
  const out: string[] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length > 0) out.push(current.join(' '));
    current = [];
  };
  for (const line of plugin(file).split('\n')) {
    if (line.trim() === '' || /^#/.test(line)) flush();
    else {
      if (/^\s*(?:[-*] |\d+\. )/.test(line)) flush();
      current.push(line.trim());
    }
  }
  flush();
  return out;
}

// The files with the literal marker that a command reads for its close, not the release references.
const markerFiles = (skill: string): string[] => filesOf(skill).filter((f) => !/release/.test(f) && plugin(f).includes(MARKER));

// The rule of the close commit: the blocks on the marker in those files.
function rule(): string {
  const files = [...new Set(CLOSERS.flatMap(markerFiles))];
  assert.ok(files.length > 0, `no plugin file that build, quick, or uat reads holds the marker ${MARKER}`);
  return files.flatMap(blocks).filter((b) => b.includes(MARKER) || /\bmarker\b/.test(b)).join('\n');
}

// --- AC-01 ---

for (const skill of CLOSERS) {
  test(`Q-041.AC-01: ${skill} reads a rule that puts the skip marker in its close commit`, () => {
    const text = markerFiles(skill).flatMap(blocks).filter((b) => b.includes(MARKER)).join('\n');
    assert.match(text, /\bclose commit\b/, `no file that ${skill} reads puts ${MARKER} in the close commit: ${text}`);
  });
}

test('Q-041.AC-01: the rule puts the marker on a line of its own in the message body, not in the subject', () => {
  const text = rule();
  assert.match(text, /\b(?:line|paragraph) of its own\b|\bits own (?:line|paragraph)\b|\bown line\b/, text);
  assert.match(text, /\bbody\b/, text);
  assert.match(text, /\b(?:never|not|no)\b[^.;]*\bsubject\b/, text);
});

test('Q-041.AC-01: the rule asks for a commit of only .specstral/ files, and for a CI pass on the last commit before it that has no marker', () => {
  const text = rule();
  assert.match(text, /\bonly\b[^.;]*\.specstral\//, text);
  assert.match(text, /\bCI\b[^.;]*\b(?:pass(?:ed|es)?|green)\b[^.;]*\b(?:last|newest|latest)\b[^.;]*\bcommit\b[^.;]*\b(?:no|without)\b[^.;]*\bmarker\b/, text);
});

// --- AC-02 ---

test('Q-041.AC-02: the rule names each case with no marker: a file outside .specstral/, CI that is red, has no result, or does not exist, and no remote', () => {
  const text = rule();
  assert.match(text, /\boutside\b[^.;]*\.specstral\//, text);
  assert.match(text, /\bred\b/, text);
  assert.match(text, /\bno (?:CI )?result\b/, text);
  assert.match(text, /\bno CI\b|\bnot exist\b/, text);
  // The rule itself, or a line that names its file as a part for a project with a remote.
  const names = [...new Set(CLOSERS.flatMap(markerFiles))].map((f) => f.replace(/^.*\//, ''));
  const naming = CLOSERS.flatMap(filesOf).flatMap(blocks).filter((b) => names.some((n) => n !== 'SKILL.md' && b.includes(n)));
  assert.match([text, ...naming].join('\n'), /\b(?:no|without a|with a|has a) (?:GitHub )?remote\b/, text);
});

// --- AC-03 ---

test('Q-041.AC-03: with the marker on the head of the unit branch and nothing new on the default branch, the release makes its release commit with no CI wait before it', () => {
  const files = filesOf('release').filter((f) => !/workspace|release-combined/.test(f));
  const text = files.flatMap(blocks).filter((b) => (b.includes(MARKER) || /\bskip marker\b/.test(b)) && /\brelease\b/.test(b) && /\bwait/i.test(b)).join('\n');
  assert.notEqual(text, '', 'no text of the single release names the CI wait of a head with the skip marker');
  assert.match(text, /\bhead\b/, text);
  assert.match(text, /\b(?:no|without|not|never)\b[^.;]*\bwait/i, text);
  assert.match(text, /\bdefault branch\b|<default/, text);
  assert.match(text, /\bno (?:new )?(?:merge )?commits?\b|\bnothing\b|\balready up to date\b/i, text);
});

// --- AC-04 ---

test('Q-041.AC-04: the rule keeps the marker out of every other commit message, and of each PR title and PR body', () => {
  const text = rule();
  assert.match(text, /\b(?:no|never|not)\b[^.;]*\bother commit|\bother commits?\b[^.;]*\b(?:no|never|not)\b/i, text);
  assert.match(text, /\bPR title\b|\btitle\b[^.;]*\bPR\b/, text);
  assert.match(text, /\bbody\b[^.;]*\bPR\b|\bPR\b[^.;]*\bbody\b/, text);
});

test('Q-041.AC-04: the combined release keeps the marker out of the title and the body of its release PR', () => {
  const start = 'references/release-combined.md';
  const named = [...plugin(start).matchAll(/\b([\w-]+\.md)\b/g)].map((m) => `references/${m[1]!}`);
  const files = [...new Set([start, ...named])].filter((f) => !/workspace/.test(f) && existsSync(join(PLUGIN, f)));
  const text = files.flatMap(blocks).filter((b) => b.includes(MARKER) || /\bskip (?:marker|string)/.test(b)).join('\n');
  const ban = /\btitle\b[^.;]*\bbody\b[^.;]*\b(?:never|not|no)\b[^.;]*(?:\bmarker\b|\bskip string|\[skip ci\])|\b(?:never|not|no)\b[^.;]*(?:(?:\bmarker\b|\bskip string|\[skip ci\])[^.;]*\btitle\b[^.;]*\bbody\b|\btitle\b[^.;]*\bbody\b[^.;]*(?:\bmarker\b|\bskip string|\[skip ci\]))/;
  assert.match(text, ban, `no text of the combined release keeps the marker out of the PR title and body: ${text}`);
});
