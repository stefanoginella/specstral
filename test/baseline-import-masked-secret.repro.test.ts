import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// M-018 F-16: the token rules of describe() missed the shapes of a shown secret that are no token of
// the flagged line: a masked middle (`<first 8>****<last 4>`), and a prefix glued with a char that is
// no separator (`seal/<prefix>`, `#<prefix>`), so 8 or more chars of the secret stayed in the state.

test('a SARIF message with a masked or glued part of the secret keeps no 8-char piece of it in the output, the state, or the report', () => {
  // An invented value, joined from parts at run time, so no tracked line holds it whole.
  const value = ['Zx9QwErT', 'y7UiOp3A', 'sLk4Jh2G'].join('');
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/settings.ts', `// The API settings.\nconst apiSeal = "${value}";\nexport default apiSeal;\n`);
  commitAll(root, 'feat: add the settings');
  assert.equal(run(['baseline', 'scan'], root).status, 0);
  const result = (rule: string, text: string) => ({ ruleId: rule, message: { text }, locations: [{ physicalLocation: { artifactLocation: { uri: 'src/settings.ts' }, region: { startLine: 2 } } }] });
  const sarif = {
    version: '2.1.0',
    runs: [
      {
        tool: { driver: { name: 'TruffleHog', rules: [{ id: 'seal-masked' }, { id: 'seal-slash' }, { id: 'seal-hash' }] } },
        results: [
          result('seal-masked', `Found ${value.slice(0, 8)}****${value.slice(-4)} in the settings`),
          result('seal-slash', `Found seal/${value.slice(0, 12)}... in the settings`),
          result('seal-hash', `Found #${value.slice(0, 12)}... in the settings`),
        ],
      },
    ],
  };
  write(root, '.specstral/.local/imports/trufflehog.sarif', JSON.stringify(sarif));
  const imported = run(['baseline', 'import', '--file', '.specstral/.local/imports/trufflehog.sarif'], root);
  assert.equal(imported.status, 0, imported.stdout + imported.stderr);
  assert.equal(imported.stdout.split('\n').filter((l) => l.startsWith('finding: ')).length, 3, imported.stdout);
  write(root, '.specstral/.local/tmp/map.txt', 'area: src - -\n');
  assert.equal(run(['baseline', 'units', '--input', '.specstral/.local/tmp/map.txt'], root).status, 0);
  assert.equal(run(['baseline', 'report'], root).status, 0);
  for (const text of [imported.stdout, read(root, '.specstral/.local/reviews/baseline-root/state.json'), read(root, '.specstral/.local/reviews/baseline-root/report.md')]) {
    for (let i = 0; i + 8 <= value.length; i++) assert.equal(text.includes(value.slice(i, i + 8)), false, `"${value.slice(i, i + 8)}", a part of the value, is in:\n${text.slice(0, 4000)}`);
  }
});
