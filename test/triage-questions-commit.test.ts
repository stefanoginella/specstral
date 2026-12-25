import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-046 (.specstral/quick/Q-046-shorter-triage-questions.md): the triage looks facts up first, asks
// before its proposal only what the user alone knows, with no fixed limit (AC-01, D-02), and names each
// assumption in its row's reason (AC-02). The eval cases triage-ask, triage-yes, triage-input-issue,
// triage-input-file, triage-left-open, and triage-open-no-ask test that behavior; the tests here hold
// what no eval run shows. Q-030 (.specstral/quick/Q-030-triage-questions-commit.md): the triage may
// merge related backlog rows (AC-02, D-04); and its commit subject names the main change while its body
// lists each row change (AC-03, D-01). No test pins which file holds a rule: the triage text is the
// triage skill and each reference that it names (`references/<x>.md`, or a bare `<x>.md` that is a
// reference file), followed through the references that a triage reference names. A shared reference
// (start.md, close.md, interview.md) is read, not followed, so each rule is found by its content.

const REFS = join(ROOT, 'plugin', 'references');

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The plugin files of the triage text, as [file, text].
function triageFiles(): Array<[string, string]> {
  const seen = new Map<string, string>();
  const queue = ['skills/triage/SKILL.md'];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    const text = plugin(file);
    seen.set(file, text);
    if (file.startsWith('references/') && !/^references\/triage/.test(file)) continue;
    for (const m of text.matchAll(/(?:references\/)?\b([\w-]+\.md)\b/g)) {
      const name = m[1]!;
      if (!existsSync(join(REFS, name))) continue;
      queue.push(`references/${name}`);
    }
  }
  return [...seen];
}

// A line about the release commit, not the triage commit.
const RELEASE = /CHANGELOG|\brelease commit\b|`chore: release\b/;

// Each line of the triage text (a bullet or a step is one line), with its file.
function lines(): Array<{ file: string; line: string }> {
  return triageFiles().flatMap(([file, text]) => text.split('\n').map((line) => ({ file, line })));
}

// The first line that matches every pattern, or a failure that names what is missing.
// A line about the release commit is left out: it is a rule of another command.
function lineWith(patterns: RegExp[], what: string): string {
  const hit = lines().find(({ line }) => patterns.every((p) => p.test(line)) && !RELEASE.test(line));
  assert.ok(hit, `no line of the triage text (${triageFiles().map(([f]) => f).join(', ')}) ${what}`);
  return hit.line;
}

// The sentences of a line: split at a period, a semicolon, or a colon that ends a clause.
function sentences(line: string): string[] {
  return line.split(/(?<=[.;:])\s+/);
}

// --- Q-046: the question rules ---

// The lines of the files that hold only triage rules: a shared file may limit the questions of another command.
function triageOnlyLines(): Array<{ file: string; line: string }> {
  return lines().filter(({ file }) => /^(?:skills\/triage\/|references\/triage)/.test(file));
}

test('Q-046.AC-01: no triage text sets a fixed number of question batches or web searches, or forbids every question before the proposal', () => {
  const count = String.raw`(?:\d+|one|two|three|four|five)`;
  const limits = [
    new RegExp(String.raw`\b(?:at most|up to|no more than|a maximum of|only)\s+${count}\s+(?:[\w-]+\s+){0,3}(?:batch(?:es)?|search(?:es)?)\b`, 'i'),
    new RegExp(String.raw`\b${count} or ${count}\s+(?:[\w-]+\s+){0,2}(?:batch(?:es)?|search(?:es)?)\b`, 'i'),
    /\b(?:third|fourth|3rd|4th) (?:batch|search)\b/i,
    /\bone question per run\b/i,
  ];
  const hits = triageOnlyLines().flatMap(({ file, line }) => limits.flatMap((p) => p.exec(line)?.[0] ?? []).map((hit) => `${file}: ${hit}`));
  assert.deepEqual(hits, [], 'the triage text still limits how many batches or searches a run may take');
  for (const { file, line } of triageOnlyLines()) {
    for (const s of sentences(line)) {
      if (!/\b(?:no|a) questions? (?:[\w-]+ ){0,3}before (?:the|its) proposal\b/i.test(s)) continue;
      assert.match(s, /\b(?:when|unless|only|else|otherwise|open|depends|needs?|without)\b/, `${file} forbids every question before the proposal, with no condition: ${s.slice(0, 160)}`);
    }
  }
});

test('Q-046.AC-01: a web search of the triage never holds private names or text of the project or the input', () => {
  const rule = triageOnlyLines().find(({ line }) => /\b(?:search(?:es)?|quer(?:y|ies))\b/i.test(line) && /\bprivate\b/i.test(line) && /\b(?:never|no|not)\b/i.test(line));
  assert.ok(rule, 'no triage line keeps private names and text out of a web search');
  assert.match(rule.line, /\bproject\b/, `the rule leaves out the text of the project: ${rule.line}`);
  assert.match(rule.line, /\binput\b/, `the rule leaves out the text of the input: ${rule.line}`);
});

// --- AC-02: a merge of related backlog rows ---

test('Q-030.AC-02: the list of what the triage proposal may change holds a merge of related backlog rows', () => {
  const list = lineWith([/\bmay change\b/, /## Next/, /\breject\b/], 'lists what the proposal may change');
  assert.match(list, /\bmerg\w*\b[^.;]*\bbacklog rows?\b|\bbacklog rows?\b[^.;]*\bmerg/, `the list of what the proposal may change holds no merge of backlog rows: ${list}`);
});

test('Q-030.AC-02: the proposal shows a merge with the merged text; on the yes one backlog row holds the merged text and the other leaves `## Backlog`', () => {
  lineWith([/\bmerg/, /\bproposal\b|\bshows?\b/, /\bmerged\b[^.]*\btext\b|\btext\b[^.]*\bmerged\b/], 'shows a merge of backlog rows with the merged text in the proposal');
  const rule = lineWith(
    [/\bmerg/, /\bbacklog rows?\b|## Backlog/, /\b(?:kept|keeps?|one (?:backlog )?row)\b/, /\b(?:leaves|removed?|gone|drops?|deleted?)\b/],
    'says that one backlog row keeps the merged text and the other row leaves `## Backlog`',
  );
  assert.match(rule, /\bmerged\b[^.]*\btext\b|\btext\b[^.]*\bmerged\b/, `the kept row does not hold the merged text: ${rule}`);
});

test('Q-030.AC-02: after a merge, each `## Next` or `## Later` row that named the removed `B-###` names the kept one, with no ID twice in a row', () => {
  const rule = lineWith(
    [/\bmerg/, /## Next/, /## Later/, /\bB-###|\bIDs?\b/, /\bkept\b|\bkeeps?\b/],
    'makes each `## Next` and `## Later` row that named the removed row name the kept one',
  );
  assert.match(rule, /\btwice\b|\bonce\b|\bduplicate\b|\bnot? (?:repeat|again)\b/, `the rule lets a row name the kept ID twice: ${rule}`);
});

// --- AC-03: the commit subject names the main change, the body lists each row change ---

test('Q-030.AC-03: no triage text gives `docs: order the roadmap` as the one commit message', () => {
  for (const { file, line } of lines()) {
    assert.doesNotMatch(line, /`docs: order the roadmap`|'docs: order the roadmap'|"docs: order the roadmap"/, `${file} still gives the fixed triage commit message: ${line.slice(0, 160)}`);
  }
});

test('Q-030.AC-03: the triage commit subject names the main change, and its lines fit the 72-character rule of the commit-msg hook', () => {
  const rule = lineWith(
    [/\bcommit\b/, /\bsubject\b/, /\b(?:names?|says?|gives?)\b[^.]*\b(?:main|chief|biggest|largest)\b[^.]*\bchange\b/],
    'says that the triage commit subject names the main change',
  );
  lineWith([/\bcommit\b/, /\b(?:subject|body)\b/, /\b72\b/], 'keeps the triage commit subject and body lines within 72 characters');
  assert.ok(rule);
});

test('Q-030.AC-03: the triage commit body lists each row that the commit moves, adds, changes (its text, named IDs, a `Source:`, a `rotate` row), merges, or rejects', () => {
  const rule = lineWith([/\bcommit\b/, /\bbody\b/, /\b(?:each|every)\b[^.]*\brows?\b/], 'gives the body of the triage commit as a list of the changed rows');
  for (const [verb, p] of [
    ['moves', /\bmov(?:es?|ed)\b/],
    ['adds', /\badd(?:s|ed)?\b/],
    ['changes', /\bchang(?:es?|ed)\b/],
    ['merges', /\bmerg(?:es?|ed)\b/],
    ['rejects', /\breject(?:s|ed)?\b/],
  ] as const) {
    assert.match(rule, p, `the commit body does not list a row that the commit ${verb}: ${rule}`);
  }
  for (const [what, p] of [
    ['its text', /\btext\b/],
    ['its named IDs', /\bIDs?\b|\bB-###/],
    ['a `Source:`', /\bSource:/],
    ['a `rotate` row', /\brotate\b/],
  ] as const) {
    assert.match(rule, p, `the commit body does not list a row changed in ${what} (D-01): ${rule}`);
  }
});

test('Q-030.AC-03: the triage commit still holds `roadmap.md` alone', () => {
  const step = lineWith([/`git (?:add|commit)\b/, /roadmap\.md/], 'commits `roadmap.md` with git');
  assert.match(step, /\balone\b|\bonly\b|`git commit\b[^`]*-- \.specstral\/roadmap\.md`/, `the triage commit does not hold \`roadmap.md\` alone: ${step}`);
});
