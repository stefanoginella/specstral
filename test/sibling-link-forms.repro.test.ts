import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run, project, write } from './helpers.ts';

// M-022 F-09: a link with a title and a reference-style link count as links to a record sibling.

const I = '.specstral/initiatives/I-001-shop';
const DIR = `${I}/milestones/M-001-cart`;

test('a sibling linked with a title or by a reference definition gets no sibling-link warning', () => {
  for (const link of ['- Runs: [eval runs](report-evals.md "Eval runs")', '- Runs: [eval runs][evals]\n\n[evals]: report-evals.md']) {
    const root = project();
    write(root, `${I}/plan.md`, '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Summary\n\nA shop.\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
    write(root, `${DIR}/spec.md`, `---\nid: M-001\ntitle: cart\ntype: docs\nrigor: lean\nuat: no\nstatus: done\nspec_hash: ${'a'.repeat(64)}\n---\n\n## Goal\n\nThe cart docs.\n`);
    write(root, `${DIR}/report.md`, `---\nid: M-001\n---\n\n## Summary\n\nDone.\n\n## Eval runs\n\n${link}\n${'x'.repeat(25_000)}\n`);
    write(root, `${DIR}/report-evals.md`, `# M-001 report.md: ## Eval runs\n\n## Runs\n\n${'y'.repeat(6_000)}\n`);
    const out = run(['check'], root).stdout;
    assert.doesNotMatch(out, /sibling-link/, `${link}\n${out}`);
  }
});
