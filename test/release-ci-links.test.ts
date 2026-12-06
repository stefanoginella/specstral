import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-027 (.specstral/quick/Q-027-ci-links-idle-next.md): each CI wait of `/specstral:release` with a
// GitHub remote, after a push or after `gh pr ready`, in a single or a combined release, shows the
// link of each CI run that it waits for in the chat before the wait ends (AC-01); and the release
// summary names the link of each CI run that the release waited for, also when it stops on red CI
// or a wait's time limit (AC-02).
// No test pins which file holds a rule: the single release text is the release skill and each
// release reference that it names (as in test/release-hygiene.test.ts), the combined release text is
// release-combined.md and the references that it names; the workspace files are left out. Each rule
// is found by its content.

const REFS = join(ROOT, 'plugin', 'references');

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

function releaseFiles(start: string[], leftOut: (name: string) => boolean): Array<[string, string]> {
  const seen = new Map<string, string>();
  const queue = [...start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    const text = plugin(file);
    seen.set(file, text);
    if (file.startsWith('references/') && !/^references\/release/.test(file)) continue;
    for (const m of text.matchAll(/(?:references\/)?\b([\w-]+\.md)\b/g)) {
      const name = m[1]!;
      if (leftOut(name) || !existsSync(join(REFS, name))) continue;
      queue.push(`references/${name}`);
    }
  }
  return [...seen];
}

const isWorkspace = (name: string) => /workspace/.test(name);
const singleFiles = () => releaseFiles(['skills/release/SKILL.md'], (n) => isWorkspace(n) || /^release-combined/.test(n));
const combinedFiles = () => releaseFiles(['references/release-combined.md'], isWorkspace);

// The blocks of a release text: each paragraph, bullet, or numbered step with its deeper lines.
function blocks(files: Array<[string, string]>): Array<{ file: string; block: string }> {
  const out: Array<{ file: string; block: string }> = [];
  for (const [file, text] of files) {
    let current: string[] = [];
    const flush = () => {
      if (current.length > 0) out.push({ file, block: current.join(' ') });
      current = [];
    };
    for (const line of text.split('\n')) {
      if (line.trim() === '' || /^#/.test(line)) flush();
      else if (/^\s*(?:[-*] |\d+\. )/.test(line)) {
        flush();
        current.push(line.trim());
      } else current.push(line.trim());
    }
    flush();
  }
  return out;
}

// The sentences of a block (a period, colon, or semicolon followed by a space ends one).
const sentences = (block: string) => block.split(/(?<=[.;:])\s+/);

const LINK = /\b(?:links?|URLs?)\b/;
const RUN = /\bruns?\b/;

// The CI-wait link rule: a sentence that shows the link of the CI runs in the chat.
const showsLink = (s: string) => LINK.test(s) && RUN.test(s) && /\bCI\b|\bwait/.test(s) && /\bchat\b|\bshows?\b|\bprints?\b|\btells?\b/.test(s) && !/\bsummary\b/.test(s);

function linkRule(files: Array<[string, string]>, what: string): { file: string; block: string; sentence: string } {
  for (const { file, block } of blocks(files)) {
    const sentence = sentences(block).find(showsLink);
    if (sentence) return { file, block, sentence };
  }
  assert.fail(`no ${what} release text shows the link of each CI run that a CI wait waits for in the chat`);
}

// The summary link rule: a sentence that names the links of the CI runs in the summary.
const summaryLink = (s: string) => LINK.test(s) && RUN.test(s) && /\bsummary\b/.test(s);

function summaryRule(files: Array<[string, string]>, what: string): { file: string; block: string; sentence: string } {
  for (const { file, block } of blocks(files)) {
    const sentence = sentences(block).find(summaryLink);
    if (sentence) return { file, block, sentence };
  }
  assert.fail(`no ${what} release text names the links of the CI runs in the release summary`);
}

// --- AC-01: each CI wait shows the link of each run that it waits for, before the wait ends ---

test('Q-027.AC-01: a CI wait of the single release shows the link of each CI run that it waits for in the chat, before the wait ends', () => {
  const { file, sentence } = linkRule(singleFiles(), 'single');
  assert.match(sentence, /\b(?:each|every|all)\b/, `the link rule of ${file} does not show the link of each run that the wait waits for: ${sentence}`);
  assert.match(sentence, /\bbefore\b[^.;]*\b(?:ends?|ending|finish\w*|returns?|done|over)\b|\bwhile\b[^.;]*\bwait|\bas soon as\b|\bat once\b|\bright away\b|\bfirst\b/, `the link rule of ${file} does not show the links before the wait ends: ${sentence}`);
});

// The numbered steps of the single release order that wait for CI after a push (steps 1 and 3).
function pushWaitSteps(): string[] {
  const steps: string[] = [];
  for (const [, text] of singleFiles()) {
    for (const line of text.split('\n')) if (/^\d+\. /.test(line) && /\bpush\b[^.;]*\bwait for CI\b/.test(line) && !/`gh pr ready/.test(line)) steps.push(line);
  }
  return steps;
}

test('Q-027.AC-01: in the single release, the link rule covers the CI waits after a push (steps 1 and 3) and after `gh pr ready`', () => {
  const { file, block } = linkRule(singleFiles(), 'single');
  assert.match(block, /`gh pr ready[^`]*`|\bready\b/, `the link rule of ${file} does not cover the CI wait after \`gh pr ready\`: ${block}`);
  const steps = pushWaitSteps();
  assert.ok(steps.length >= 2, `the single release order has no two push steps that wait for CI: ${steps.join('\n')}`);
  // The single release runs the `## CI wait` steps only after `gh pr ready`, so its push waits
  // show the links only when a step says so, or when the link rule names those waits itself.
  const named = /\bsteps? 1\b[^.;]*\b3\b|\bwait for CI on that head\b|\bsingle\b[^.;]*\bpush|\bpush\w*\b[^.;]*\bsingle\b/.test(block);
  for (const step of steps) {
    assert.ok(LINK.test(step) || named, `the push wait of the single release shows no run links (neither its step nor the link rule of ${file} covers it): ${step.slice(0, 120)}`);
  }
});

test('Q-027.AC-01: a CI wait of the combined release shows the link of each CI run that it waits for in the chat, after each push and after `gh pr ready`', () => {
  const { file, block, sentence } = linkRule(combinedFiles(), 'combined');
  assert.match(sentence, /\b(?:each|every|all)\b/, `the link rule of ${file} does not show the link of each run that the wait waits for: ${sentence}`);
  assert.match(sentence, /\bbefore\b[^.;]*\b(?:ends?|ending|finish\w*|returns?|done|over)\b|\bwhile\b[^.;]*\bwait|\bas soon as\b|\bat once\b|\bright away\b|\bfirst\b/, `the link rule of ${file} does not show the links before the wait ends: ${sentence}`);
  assert.match(block, /\bpush\w*\b/, `the link rule of ${file} does not cover the CI waits after a push: ${block}`);
  assert.match(block, /`gh pr ready[^`]*`|\bready\b/, `the link rule of ${file} does not cover the CI wait after \`gh pr ready\`: ${block}`);
});

// --- AC-02: the release summary names the link of each CI run that the release waited for ---

test('Q-027.AC-02: the single release summary names the link of each CI run that the release waited for, also when it stops on red CI or a wait\'s time limit', () => {
  const { file, block, sentence } = summaryRule(singleFiles(), 'single');
  assert.match(sentence, /\b(?:each|every|all)\b/, `the summary rule of ${file} does not name the link of each run: ${sentence}`);
  assert.match(block, /\bwait\w*\b/, `the summary rule of ${file} does not name the runs that the release waited for: ${block}`);
  const stops = /\b(?:each|every|any|a) stop\b|\bstops?\b[^.;]*\b(?:too|also|as well)\b|\b(?:also|too|even)\b[^.;]*\bstops?\b/;
  assert.ok(
    stops.test(block) || (/\bred\b|\bfail\w*\b/.test(block) && /\btime limit\b|\blimit\b|\btime(?:s|d)? out\b|\btimeout\b/.test(block)),
    `the summary rule of ${file} does not hold also on a stop at red CI or a wait's time limit: ${block}`,
  );
});

test('Q-027.AC-02: the combined release summary names the link of each CI run that the release waited for, also when it stops on red CI or a wait\'s time limit', () => {
  const { file, block, sentence } = summaryRule(combinedFiles(), 'combined');
  assert.match(sentence, /\b(?:each|every|all)\b/, `the summary rule of ${file} does not name the link of each run: ${sentence}`);
  assert.match(block, /\bwait\w*\b/, `the summary rule of ${file} does not name the runs that the release waited for: ${block}`);
  const stops = /\b(?:each|every|any|a) stop\b|\bstops?\b[^.;]*\b(?:too|also|as well)\b|\b(?:also|too|even)\b[^.;]*\bstops?\b/;
  assert.ok(
    stops.test(block) || (/\bred\b|\bfail\w*\b/.test(block) && /\btime limit\b|\blimit\b|\btime(?:s|d)? out\b|\btimeout\b/.test(block)),
    `the summary rule of ${file} does not hold also on a stop at red CI or a wait's time limit: ${block}`,
  );
});
