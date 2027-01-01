import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// M-053 uat, AC-06: in an interactive run, the session described the line of `specstral result progress` in its own
// words, without the agents and the votes. Only an interactive session shows the line, so no eval run can check it,
// and the test reads the rule (.specstral/architecture/review-lead.md ## Flow).
test('M-053 uat, AC-06: the session shows the line of the progress command unchanged, as a line of its own, and not in other words', () => {
  const items = readFileSync(join(ROOT, 'plugin/references/review-lead.md'), 'utf8').split('\n').filter((line) => /`[^`]*\bspecstral result progress <ID>`/.test(line) && /\b30 minutes\b/.test(line));
  assert.equal(items.length, 1, `${items.length} items of the update line`);
  const show = items[0]!.split(/(?<=\.) (?=[A-Z])/).filter((sentence) => /\b(?:show|print|copy)\b[^.]*\bline\b/.test(sentence) && /\bends?\b/.test(sentence));
  assert.equal(show.length, 1, `${show.length} sentences show the line in:\n${items[0]}`);
  assert.match(show[0]!, /\b(?:unchanged|word for word|verbatim|as printed|exactly as)\b/);
  assert.match(show[0]!, /\b(?:line of its own|its own line|separate line)\b/);
  assert.match(show[0]!, /\b(?:not|never)\b[^.;]*\b(?:other|your own|own) words\b/);
});
