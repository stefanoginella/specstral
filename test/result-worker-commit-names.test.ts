import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { BUILD, addResult, buildResult, clientCommit, clientRepo, ignore, refusal, reviewProject, runClient, saved, sh, workCommit, workspaceKey } from './helpers.ts';

// The names that git and the refusal of a commit use: a branch whose name looks like a hash, and a client repo with
// no branch checked out (M-050.AC-03, .specstral/architecture/worker-results.md ## Refusals).

const commits = (hash: string) => buildResult({ commits: `\n  - ${hash} feat(cli): add the cart` });

test('M-050.AC-03: the name of a branch that looks like a hash is no commit of the history', () => {
  const root = reviewProject();
  workCommit(root);
  sh(root, 'branch', 'deadbeef');
  const { head, problems } = refusal(addResult(root, BUILD, commits('deadbeef')));
  assert.equal(head, 'result-commit: 1 commit not in the history of i-001-shop, nothing saved:');
  assert.deepEqual(problems, ['commits: deadbeef']);
});

test('M-050.AC-03: a client repo with no branch checked out counts by its HEAD, and stays unchanged', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  sh(client, 'switch', '-q', '-c', 'other');
  const other = clientCommit(client, { 'src/other.ts': 'export {};\n' }, 'feat: add another part');
  sh(client, 'switch', '-q', '--detach', 'HEAD~1');
  const commit = clientCommit(client, { 'src/list.ts': 'export const list = [];\n' }, 'feat: add the list');
  const { head, problems } = refusal(runClient(['result', 'add', ...BUILD], root, client, {}, commits(other)));
  assert.equal(head, 'result-commit: 1 commit not in the history of i-001-shop or of the client HEAD, nothing saved:');
  assert.deepEqual(problems, [`commits: ${other}`]);
  assert.equal(saved(root, BUILD, commits(commit.slice(0, 8))), 'saved: implementer build-1, failed: 0, open: 0, to ask: 0');
});
