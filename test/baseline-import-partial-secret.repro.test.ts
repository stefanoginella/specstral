import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write, read, commitAll } from './helpers.ts';

// M-018 F-15: the F-01 fix cut only whole tokens of the flagged line, so a SARIF message that shows a
// cut-off part of the line's secret (`<prefix>...`, `seal=<prefix>***`) kept that part in the state.

test('a SARIF message that shows a cut-off part of the secret keeps no 8-char piece of it in the state or the report', () => {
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
    runs: [{ tool: { driver: { name: 'TruffleHog', rules: [{ id: 'seal-prefix' }, { id: 'seal-glued' }] } }, results: [result('seal-prefix', `Secret ${value.slice(0, 14)}... found`), result('seal-glued', `Found seal=${value.slice(0, 12)}*** in the settings`)] }],
  };
  write(root, '.specstral/.local/imports/trufflehog.sarif', JSON.stringify(sarif));
  const imported = run(['baseline', 'import', '--file', '.specstral/.local/imports/trufflehog.sarif'], root);
  assert.equal(imported.status, 0, imported.stdout + imported.stderr);
  write(root, '.specstral/.local/tmp/map.txt', 'area: src - -\n');
  assert.equal(run(['baseline', 'units', '--input', '.specstral/.local/tmp/map.txt'], root).status, 0);
  assert.equal(run(['baseline', 'report'], root).status, 0);
  for (const text of [imported.stdout, read(root, '.specstral/.local/reviews/baseline-root/state.json'), read(root, '.specstral/.local/reviews/baseline-root/report.md')]) {
    for (let i = 0; i + 8 <= value.length; i++) assert.equal(text.includes(value.slice(i, i + 8)), false, `"${value.slice(i, i + 8)}", a part of the value, is in:\n${text.slice(0, 4000)}`);
  }
});
