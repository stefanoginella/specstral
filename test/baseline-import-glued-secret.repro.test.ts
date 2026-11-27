import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// M-018 F-01: a SARIF message that holds the flagged line's secret glued to other text
// (`token=<value>`) kept the value in the description, so it reached state.json and the report.

test('a SARIF message with the secret glued to a name keeps no part of it in the state or the report', () => {
  // An invented value, joined from parts at run time, so no tracked line holds it whole.
  const value = ['Zx9QwErT', 'y7UiOp3A', 'sLk4Jh2G'].join('');
  const root = project();
  write(root, '.gitignore', '.specstral/.local/\n');
  write(root, 'src/settings.ts', `// The API settings.\nconst apiSeal = "${value}";\nexport default apiSeal;\n`);
  commitAll(root, 'feat: add the settings');
  assert.equal(run(['baseline', 'scan'], root).status, 0);
  const sarif = {
    version: '2.1.0',
    runs: [
      {
        tool: { driver: { name: 'TruffleHog', rules: [{ id: 'generic-seal' }] } },
        results: [
          {
            ruleId: 'generic-seal',
            message: { text: `Hardcoded value seal=${value}, found in the settings` },
            locations: [{ physicalLocation: { artifactLocation: { uri: 'src/settings.ts' }, region: { startLine: 2 } } }],
          },
        ],
      },
    ],
  };
  write(root, '.specstral/.local/imports/trufflehog.sarif', JSON.stringify(sarif));
  const imported = run(['baseline', 'import', '--file', '.specstral/.local/imports/trufflehog.sarif'], root);
  assert.equal(imported.status, 0, imported.stdout + imported.stderr);
  write(root, '.specstral/.local/tmp/map.txt', 'area: src - -\n');
  assert.equal(run(['baseline', 'units', '--input', '.specstral/.local/tmp/map.txt'], root).status, 0);
  assert.equal(run(['baseline', 'report'], root).status, 0);
  const texts = [imported.stdout, read(root, '.specstral/.local/reviews/baseline-root/state.json'), read(root, '.specstral/.local/reviews/baseline-root/report.md')];
  for (const text of texts) {
    for (let i = 0; i + 6 <= value.length; i++) assert.equal(text.includes(value.slice(i, i + 6)), false, `"${value.slice(i, i + 6)}", a part of the value, is in:\n${text.slice(0, 4000)}`);
  }
});
