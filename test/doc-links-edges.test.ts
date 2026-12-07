import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lintDocLinks, formatIssue } from '../scripts/lint-prompts.ts';
import { tempDir, write } from './helpers.ts';

// Edge cases of the doc link check (Q-028.AC-02, .specstral/quick/Q-028-docs-current.md): reference
// link definitions are checked like inline links, a malformed % escape is an error and no crash,
// and an HTML anchor id matches whatever its case.

test('Q-028.AC-02 edges: reference definitions, malformed escapes, and HTML anchor ids', () => {
  const root = tempDir('specstral-doclinks-edges-');
  write(root, 'README.md', [
    '# Demo',
    '',
    '<a id="Top-Anchor"></a>',
    'See [the guide][guide], [gone][gone], [here][here], [top](#top-anchor), and [pct](docs/100%.md).',
    '',
    '[guide]: docs/guide.md',
    '[gone]: docs/gone.md',
    '[here]: #no-such-heading',
    '',
  ].join('\n'));
  write(root, 'docs/guide.md', '# Guide\n');
  const lines = lintDocLinks(root).map(formatIssue);
  assert.equal(lines.length, 3, lines.join('\n'));
  assert.match(lines.join('\n'), /README\.md:4 doc-links: the link docs\/100%\.md has a malformed % escape/);
  assert.match(lines.join('\n'), /README\.md:7 doc-links: the link docs\/gone\.md points to a missing file/);
  assert.match(lines.join('\n'), /README\.md:8 doc-links: the link #no-such-heading points to an anchor/);
});

test('Q-028.AC-02 edges: a footnote definition is no reference link', () => {
  const root = tempDir('specstral-doclinks-footnote-');
  write(root, 'README.md', ['# Demo', '', 'A claim.[^1]', '', '[^1]: Some note.', ''].join('\n'));
  assert.deepEqual(lintDocLinks(root).map(formatIssue), []);
});
