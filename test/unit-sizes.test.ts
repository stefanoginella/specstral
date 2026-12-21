import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './helpers.ts';

// M-041: the size caps of a quick, a milestone, and an initiative that the plugin files state (AC-05, AC-06). The
// tests read the whole plugin text, not one sentence: the ACs name the caps, not their wording or their home file.

const PLUGIN = join(ROOT, 'plugin');

interface Sentence {
  file: string;
  text: string;
}

// Each `.md` file under plugin/, by its path relative to plugin/.
function pluginFiles(): Array<{ file: string; text: string }> {
  const out: Array<{ file: string; text: string }> = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.md')) out.push({ file: relative(PLUGIN, path), text: readFileSync(path, 'utf8').replaceAll('\r\n', '\n') });
    }
  };
  walk(PLUGIN);
  return out;
}

const FILES = pluginFiles();

// The sentences of every plugin file: a line, cut after each period that a space follows.
const SENTENCES: Sentence[] = FILES.flatMap(({ file, text }) =>
  text.split('\n').flatMap((line) => line.split(/(?<=\.)\s+/).map((s) => ({ file, text: s }))),
);

// The plugin files of the quick: its skill, and the references that hold its routing and its spec rules.
const isQuickFile = (file: string): boolean => /quick|routing/.test(file);

// The sentences that match a pattern, as `<file>: <sentence>` for a readable failure.
function hits(pattern: RegExp, where: (s: Sentence) => boolean = () => true): string[] {
  assert.ok(FILES.some((f) => f.file === join('references', 'routing.md')), 'the plugin files are read');
  return SENTENCES.filter((s) => where(s) && pattern.test(s.text)).map((s) => `${s.file}: ${s.text}`);
}

// ---------------------------------------------------------------------------------------------------------------
// AC-05: the quick cap of 6 ACs and the quick interview of at most 6 batches; no cap of 3 ACs, no 4-batch interview.

// A cap of <n> ACs: "≤6 ACs", "at most 6 ACs", "up to 6 ACs", "no more than 6 ACs", "6 ACs at most", "ACs: at most 6".
const acCap = (n: number): RegExp => new RegExp(`(?:≤ ?|at most |up to |no more than )${n} ACs?\\b|\\b${n} ACs? at most\\b|\\bACs?: (?:at most|up to|≤) ?${n}\\b|\\b${n}-AC cap\\b`);
// An interview of at most <n> batches.
const batchCap = (n: number): RegExp => new RegExp(`(?:≤ ?|at most |up to |no more than )${n} batches\\b|\\b${n} batches at most\\b`);

test('M-041.AC-05: a quick plugin file states a quick cap of 6 ACs', () => {
  assert.notDeepEqual(hits(acCap(6), (s) => isQuickFile(s.file) || /\bquick\b/i.test(s.text)), []);
});

test('M-041.AC-05: a quick plugin file states a quick interview of at most 6 batches', () => {
  assert.notDeepEqual(hits(batchCap(6), (s) => isQuickFile(s.file) || /\bquick\b/i.test(s.text)), []);
});

test('M-041.AC-05: no plugin file states a quick cap of 3 ACs', () => {
  assert.deepEqual(hits(acCap(3)), []);
});

test('M-041.AC-05: no plugin file states a quick interview of at most 4 batches', () => {
  assert.deepEqual(hits(batchCap(4)), []);
});

// ---------------------------------------------------------------------------------------------------------------
// AC-06: the milestone warning at about 12 ACs or about 15 tasks (a design milestone included), the thin-slice rule of
// the first feature milestone with no AC number of its own, and the initiative warning at about 12 milestones; no
// plugin file states about 8 ACs, about 10 tasks, about 5 ACs, or about 8 milestones as a cap.

const ABOUT = '(?:about|~|around) ?';

test('M-041.AC-06: a plugin file states the milestone warning at about 12 ACs', () => {
  const twelve = new RegExp(`${ABOUT}12\\b(?! milestones)`);
  assert.notDeepEqual(hits(twelve, (s) => /\bACs?\b/.test(s.text)), []);
});

test('M-041.AC-06: a plugin file states the milestone warning at about 15 tasks', () => {
  assert.notDeepEqual(hits(new RegExp(`${ABOUT}15 tasks\\b`)), []);
});

test('M-041.AC-06: a plugin file states the cap of about 12 ACs for a design milestone', () => {
  assert.notDeepEqual(hits(new RegExp(`${ABOUT}12 ACs\\b`), (s) => /\bdesign\b/.test(s.text)), []);
});

test('M-041.AC-06: a plugin file states the thin-slice rule of the first feature milestone with no AC number of its own', () => {
  const rule = hits(/thin[ -](?:end-to-end )?slice/i, (s) => /\bfirst `?feature`? milestone\b/i.test(s.text) && /\bmain path\b/.test(s.text));
  assert.notDeepEqual(rule, [], 'a sentence states the thin-slice rule of the first feature milestone');
  // The milestone cap (about 12 ACs) may hold for it; any other AC number is a number of its own.
  const ownNumber = new RegExp(`\\b(?!12\\b)\\d+ ACs?\\b|${ABOUT}(?!12\\b)\\d+\\b`);
  const slices = hits(/thin[ -](?:end-to-end )?slice/i, (s) => /\bfirst\b/i.test(s.text) && /\bfeature\b/i.test(s.text));
  assert.deepEqual(slices.filter((s) => ownNumber.test(s)), []);
});

test('M-041.AC-06: a plugin file states the initiative warning at about 12 milestones', () => {
  assert.notDeepEqual(hits(new RegExp(`${ABOUT}12 milestones\\b`)), []);
});

test('M-041.AC-06: no plugin file states about 8 ACs, about 10 tasks, about 5 ACs, or about 8 milestones as a cap', () => {
  const old = [
    new RegExp(`${ABOUT}8 ACs?\\b`),
    // The size line of a milestone spec: "about 8 at most", with the ACs in the same sentence.
    new RegExp(`${ABOUT}8 at most\\b`),
    new RegExp(`${ABOUT}10 tasks\\b`),
    new RegExp(`${ABOUT}5 ACs?\\b`),
    new RegExp(`${ABOUT}8 milestones\\b`),
  ];
  assert.deepEqual(old.flatMap((pattern) => hits(pattern)), []);
});
