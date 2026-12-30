import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { CORRECTNESS, MERGER, clientCommit, clientRepo, defect, ignore, kind, listed, review, reviewProject, saved, sh, workspaceKey } from './helpers.ts';

const head = (dir: string) => sh(dir, 'rev-parse', 'HEAD').trim().slice(0, 12);

test('M-049.AC-12: in workspace mode, the agent line of the merger names the client commit, and a later one counts', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  assert.equal(saved(root, MERGER, 'group: F-01, F-02\n'), 'saved: F-01 with F-02');
  const at = `agent: merger at ${head(root)} client ${head(client)}`;
  assert.equal(kind(listed(root), 'agent')[1], `${at}, later commit: no`);
  clientCommit(client, { 'src/more.ts': 'export const more = 1;\n' }, 'feat: add more');
  assert.equal(kind(listed(root), 'agent')[1], `${at}, later commit: yes`);
});
