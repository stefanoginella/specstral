import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, project, sh, write } from './helpers.ts';

// scripts/count-backlog-rows.ts on a history with merge commits (M-042 F-11): a merge commit counts only the rows
// that it adds or removes itself, so the rows of a unit branch count once.

const SCRIPT = join(ROOT, 'scripts/count-backlog-rows.ts');

function writeRows(root: string, ids: number[]): void {
  const rows = ids.map((n) => `- B-${String(n).padStart(3, '0')}: The list is wrong. (added 2026-01-01)\n`);
  write(root, '.specstral/roadmap.md', `# Roadmap\n\n## Backlog\n\n${rows.join('')}`);
  sh(root, 'add', '-A');
}

function commitRows(root: string, unit: string, ids: number[]): void {
  writeRows(root, ids);
  sh(root, 'commit', '-q', '-m', `docs: change the backlog\n\nRefs: ${unit}`);
}

// Merges the unit branch into main with a merge commit whose backlog holds exactly these rows.
function mergeRows(root: string, ids: number[]): void {
  sh(root, 'switch', '-q', 'main');
  sh(root, 'merge', '-q', '-s', 'ours', '--no-ff', '--no-commit', 'unit');
  writeRows(root, ids);
  sh(root, 'commit', '-q', '-m', 'chore: merge the unit');
  assert.equal(sh(root, 'rev-list', '--merges', '--count', 'HEAD').trim(), '1');
}

// The lines before the total, with the hash and the date of a commit line left out, in a fixed order.
function countLines(root: string): string[] {
  const result = spawnSync(process.execPath, [SCRIPT, root], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  const lines = result.stdout.split('\n');
  return lines.slice(0, lines.findIndex((line) => line.startsWith('Total '))).map((line) => line.replace(/^[0-9a-f]{10} \d{4}-\d{2}-\d{2} /, '')).sort();
}

// Main and the unit branch both change the backlog after the branch point.
function twoBranches(): string {
  const root = project();
  commitRows(root, 'I-001', [1, 2, 3, 4]);
  sh(root, 'switch', '-q', '-c', 'unit');
  commitRows(root, 'M-001', [2, 3, 4, 5, 6]);
  sh(root, 'switch', '-q', 'main');
  commitRows(root, 'Q-001', [1, 3, 4, 7]);
  return root;
}

const BRANCHES = [
  'I-001: added 4 (0 from the user), closed 0',
  'M-001: added 2 (0 from the user), closed 1',
  'Q-001: added 1 (0 from the user), closed 1',
];

test('M-042 F-11: rows added and closed on a unit branch count once after its merge commit, for the unit and not for the merge', () => {
  const root = twoBranches();
  mergeRows(root, [3, 4, 5, 6, 7]);
  assert.deepEqual(countLines(root), BRANCHES);
});

test('M-042 F-11: a row that the merge commit itself adds or removes counts on the line of the merge commit', () => {
  const root = twoBranches();
  mergeRows(root, [4, 5, 6, 7, 8, 9]);
  assert.deepEqual(countLines(root), [...BRANCHES, '[none]: added 2 (0 from the user), closed 1: chore: merge the unit'].sort());
});

test('M-042 F-11: a row added and closed on the unit branch counts when the merge leaves the backlog of main as it was', () => {
  const root = project();
  commitRows(root, 'I-001', [1, 2]);
  sh(root, 'switch', '-q', '-c', 'unit');
  commitRows(root, 'M-001', [1, 2, 3]);
  commitRows(root, 'M-001', [1, 2]);
  mergeRows(root, [1, 2]);
  assert.deepEqual(countLines(root), ['I-001: added 2 (0 from the user), closed 0', 'M-001: added 1 (0 from the user), closed 1']);
});
