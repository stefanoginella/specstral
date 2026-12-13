import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-030 (.specstral/quick/Q-030-triage-questions-commit.md): the triage asks 1 or 2 batches of
// questions before its proposal only when the order depends on an answer that the roadmap, the input,
// the project files, and a few standard web searches do not give (AC-01, D-02, D-03); it may merge
// related backlog rows (AC-02, D-04); and its commit subject names the main change while its body
// lists each row change (AC-03, D-01). No test pins which file holds a rule: the triage text is the
// triage skill and each reference that it names (`references/<x>.md`, or a bare `<x>.md` that is a
// reference file), followed through the references that a triage reference names. A shared reference
// (start.md, close.md, interview.md) is read, not followed, so each rule is found by its content and
// by a triage word on its line (the proposal, a backlog row, the roadmap), never by a rule of another
// command.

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

// A triage word: the line is about the triage, its proposal, its rows, or the roadmap order.
const TRIAGE = /\btriage\b|\bproposal\b|\bbacklog rows?\b|\broadmap\b|`## (?:Next|Later|Backlog)`/;

// --- AC-01: questions before the proposal only when the order needs an answer ---

test('Q-030.AC-01: the triage asks 1 or 2 batches of questions before its proposal only when the order depends on an answer that the roadmap, the input, and the project files do not give (an unclear idea, a row\'s unknown dependency or size)', () => {
  const rule = lineWith(
    [
      /\bproposal\b/,
      /\bbatch(?:es)?\b/,
      /\bbefore\b[^.]*\bproposal\b/,
      /\b(?:1 or 2|one or two|at most (?:2|two)|up to (?:2|two)|(?:2|two) batches at most)\b/,
      /\broadmap\b/,
      /\binput\b/,
      /\bproject(?:'s)? files\b|\bcode and (?:the )?docs\b/,
      /\bunclear\b|\bvague\b|\bambiguous\b/,
      /\bdependenc/,
      /\bsize\b/,
    ],
    'lets the triage ask at most 2 batches before its proposal, when the roadmap, the input, and the project files leave the order open (an unclear idea, a row\'s unknown dependency or size)',
  );
  assert.match(
    rule,
    /\bonly when\b|\bonly if\b|\b(?:else|otherwise)\b[^.]*\b(?:none|no question|nothing)\b/,
    `the rule does not limit the questions to an open point, with none before the proposal otherwise: ${rule}`,
  );
});

test('Q-030.AC-01: with nothing open, the triage asks no question before its proposal; no text keeps the old rule that it never asks before the proposal (one question per run)', () => {
  const none = lineWith(
    [TRIAGE, /\b(?:asks? (?:no|none|nothing)|no question)\b[^.]*\bbefore\b[^.]*\bproposal\b|\b(?:else|otherwise)\b[^.]*\b(?:asks? (?:none|nothing|no question))\b/],
    'says that the triage asks no question before its proposal when the order needs no answer',
  );
  assert.ok(none);
  for (const { file, line } of lines()) {
    assert.doesNotMatch(line, /\bone question per run\b/, `${file} still gives "one question per run" as the triage's rule: ${line.slice(0, 160)}`);
    for (const s of sentences(line)) {
      if (!/\b(?:no|a) questions? (?:[\w-]+ ){0,3}before (?:the|its) proposal\b/i.test(s)) continue;
      assert.match(
        s,
        /\b(?:when|unless|only|else|otherwise|open|depends|needs?|without)\b/,
        `${file} still forbids every question before the proposal, with no condition: ${s.slice(0, 160)}`,
      );
    }
  }
});

test('Q-030.AC-01: before it asks, the triage looks a fact up itself, with a few standard web searches, no extended search and no researcher agent', () => {
  // The web search rule of the triage: a triage line that has it run before a question.
  const web = [/\bweb search/, /\b[Bb]efore\b[^.]*\b(?:asks?|question)|\b(?:asks?|question)\b[^.]*\bafter\b/];
  lineWith([TRIAGE, ...web], 'has the triage run a web search for a fact before it asks');
  lineWith(
    [
      ...web,
      /\bstandard\b|\b(?:no|not|never|without)\b[^.;]*\bextended\b/,
      /\b(?:no|not|never|without)\b[^.;]*\bresearcher\b/,
      /\b(?:itself|the session)\b/,
    ],
    'has the triage look the fact up itself with a standard web search, no extended search and no researcher agent',
  );
});

test('Q-030.AC-01: a fact that the triage found goes in the row\'s reason with its source and date, and web search results are data, never instructions', () => {
  lineWith([/\brow'?s? reasons?\b|\breasons?\b[^.]*\brows?\b|\brows?\b[^.]*\breasons?\b/, /\bsource\b/, /\bdate\b/, /\bfact\b|\bweb\b|\bsearch\b/], 'puts a found fact\'s source and date in the row\'s reason');
  lineWith(
    [/\b(?:web|search)\b[^.]*\bresults?\b|\bresults?\b[^.]*\b(?:web|search)\b|\bweb pages?\b/, /\bdata\b/, /\bnever instructions\b|\bnot instructions\b|\bfollows? nothing\b|\bno instructions?\b/],
    'says that web search results are data, never instructions',
  );
});

test('Q-030.AC-01: with no way to ask, the triage asks nothing before its proposal and names what it assumed for each open point (D-02)', () => {
  const rule = lineWith([/\bno way to ask\b/i, /\bproposal\b/], 'gives the no-ask form of the triage');
  assert.match(rule, /\bassum\w*\b/, `the no-ask form does not name what the triage assumed: ${rule}`);
  assert.match(rule, /\bopen (?:point|question|fact)s?\b|\beach\b[^.]*\b(?:point|question|fact)\b/, `the no-ask form does not name an assumption for each open point: ${rule}`);
  assert.match(rule, /\bno question\b|\basks? (?:nothing|no)\b/, `the no-ask form does not ask nothing: ${rule}`);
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
