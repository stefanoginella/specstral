import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as budget from '../scripts/check-budget.ts';
import { chars } from '../src/caps.ts';
import { ROOT } from './helpers.ts';

const PLUGIN = join(ROOT, 'plugin');

// The triage-only files about another subject. A question rule moved into one of them, or into the
// skill body, counts in the cap of that file or of the triage load, which have little room.
const OTHER_SUBJECTS = ['check', 'commit', 'input', 'merge', 'vision'].map((n) => `references/triage-${n}.md`);

test('Q-046.AC-03: the question rules that only the triage loads take at most 500 tokens, also when they are split over several files', () => {
  const listed = (skill: string): string[] => [...budget.readFirstFiles(readFileSync(join(PLUGIN, 'skills', skill, 'SKILL.md'), 'utf8'))];
  const others = new Set(readdirSync(join(PLUGIN, 'skills')).filter((s) => s !== 'triage' && existsSync(join(PLUGIN, 'skills', s, 'SKILL.md'))).flatMap(listed));
  const named = readdirSync(join(PLUGIN, 'references')).filter((f) => /^triage-.*\.md$/.test(f)).map((f) => `references/${f}`);
  const parts = [...new Set([...listed('triage'), ...named])].filter((f) => !others.has(f) && !OTHER_SUBJECTS.includes(f));
  assert.ok(parts.includes('references/triage-ask.md'), `the triage-only question files lack references/triage-ask.md: ${parts.join(', ')}`);
  const load = budget.tokens(parts.reduce((sum, f) => sum + chars(readFileSync(join(PLUGIN, f), 'utf8')), 0));
  assert.ok(load <= 500, `the triage-only question rules load ~${load} tok, over 500: ${parts.join(', ')}`);
  const cap = budget.REFERENCE_CAPS['references/triage-ask.md'];
  assert.ok(cap !== undefined && cap <= 500, `the budget check lets references/triage-ask.md grow to ${cap} tok, over 500`);
});
