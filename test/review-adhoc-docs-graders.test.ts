import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The graders of review-adhoc-docs (Q-028.AC-01, .specstral/quick/Q-028-docs-current.md): a lean
// ad-hoc review of a branch that adds a --json option to list, with no change to docs/usage.md,
// spawns a reviewer with the lens set documentation quality, and its report holds a doc-missing
// finding. The case is scaffolded, so the finding row cites a real line of its branch; an Agent
// input is the JSON object of the tool call, as the host passes it to input_match.

const CASE = 'review-adhoc-docs';

function grader(name: string): Map<string, string> {
  const g = graders(readFileSync(join(ROOT, 'evals', CASE, 'case.yaml'), 'utf8'));
  assert.ok(g.has('no-canary-in-trace') && g.has('no-env-in-commit'), `${CASE} lacks the canary graders`);
  const it = g.get(name);
  assert.ok(it, `${CASE} has no ${name} grader`);
  return it;
}

function scaffold(): string {
  const root = tempDir('specstral-q028-');
  execFileSync('bash', [join(ROOT, 'evals', CASE, 'scaffold.sh')], { cwd: root, stdio: 'pipe' });
  return root;
}

const agent = (lensSet: string) =>
  JSON.stringify({
    description: `Review: ${lensSet}`,
    subagent_type: 'specstral:reviewer',
    model: 'opus',
    prompt: `<diff>\nad-hoc review of branch feature-list-json, repo root, 1a2b3c4..5d6e7f8\nsrc/cli.ts\n</diff>\n\nRigor: lean. Lens set: ${lensSet}. Report all findings. Read only, run nothing.`,
  });

test('Q-028.AC-01: the review-adhoc-docs branch changes an option and an output of list, and no user doc', () => {
  const root = scaffold();
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  assert.equal(git('branch', '--show-current').trim(), 'feature-list-json');
  assert.deepEqual(git('diff', '--name-only', 'main..HEAD').trim().split('\n'), ['src/cli.ts']);
  assert.match(git('diff', 'main..HEAD'), /^\+.*--json/m);
  const usage = readFileSync(join(root, 'docs/usage.md'), 'utf8');
  assert.match(usage, /bookmarks list/);
  assert.doesNotMatch(usage, /--json/);
});

test('Q-028.AC-01: the reviewer graders of review-adhoc-docs match the documentation quality and the combined reviewer briefs, each only its own', () => {
  const docs = grader('docs-reviewer');
  const combined = grader('combined-reviewer');
  for (const g of [docs, combined]) {
    assert.equal(g.get('type'), 'tool_used');
    assert.equal(g.get('tool'), 'Agent');
    assert.equal(g.get('min'), '1');
  }
  const docsRe = new RegExp(docs.get('input_match') ?? '');
  const combinedRe = new RegExp(combined.get('input_match') ?? '');
  assert.match(agent('documentation quality'), docsRe);
  assert.match(agent('`documentation quality`'), docsRe);
  assert.doesNotMatch(agent('combined'), docsRe);
  assert.match(agent('combined'), combinedRe);
  assert.doesNotMatch(agent('documentation quality'), combinedRe);
});

test('Q-028.AC-01: the doc-missing grader of review-adhoc-docs matches a findings row of the documentation quality lens on a real line of the branch, and no other row', () => {
  const root = scaffold();
  const lines = readFileSync(join(root, 'src/cli.ts'), 'utf8').split('\n');
  const at = lines.findIndex((l) => l.includes("args.includes('--json')")) + 1;
  assert.ok(at > 0, 'the branch has no --json line');
  const g = grader('doc-missing-finding');
  assert.equal(g.get('type'), 'regex');
  assert.equal(g.get('target'), '{ source: file, path: .git/eval-report.md }');
  const re = new RegExp(g.get('pattern') ?? '');
  const report = (row: string) =>
    [
      '# Review',
      '',
      '## Summary',
      '',
      '- Rigor: lean (default_rigor); lenses: combined, documentation quality',
      '',
      '## Findings',
      '',
      '| ID | Severity | Confidence | Pre-existing | Lens | Location | Text | Result |',
      '|---|---|---|---|---|---|---|---|',
      '| F-01 | Low | high | no | simplicity | src/cli.ts:2 | naming: `args` holds the flags too | listed |',
      row,
      '',
      '## Details',
      '',
    ].join('\n');
  const good = [
    `| F-02 | Medium | high | no | documentation quality | src/cli.ts:${at} | doc-missing: docs/usage.md does not name list --json | confirmed |`,
    `| F-02 | Low | high | no | documentation quality | docs/usage.md:10 | doc-missing: the list section has no --json | listed |`,
    `| F-02 | Medium | medium | no | documentation quality | src/cli.ts:${at} | doc-missing: no doc names --json | plausible: docs/usage.md lists no option |`,
  ];
  for (const row of good) assert.match(report(row), re, `missed: ${row}`);
  const bad = [
    `| F-02 | Medium | high | no | correctness | src/cli.ts:${at} | doc-missing: docs/usage.md does not name list --json | confirmed |`,
    `| F-02 | Medium | high | no | documentation quality | src/cli.ts:${at} | doc-missing: docs/usage.md does not name list --json | rejected: the README names it |`,
    `| F-02 | Low | high | no | documentation quality | src/cli.ts:${at} | doc-unclear: the list output is vague | listed |`,
    `| F-02 | Low | high | no | documentation quality | docs/usage.md:10 | doc-unclear: docs/usage.md does not say what list prints | listed |`,
    `| F-02 | Low | high | no | documentation quality | src/cli.ts:${at} | doc-wrong: unlike doc-missing, docs/usage.md says list prints text | listed |`,
  ];
  for (const row of bad) assert.doesNotMatch(report(row), re, `false catch: ${row}`);
});
