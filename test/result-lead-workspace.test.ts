import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { DOCS, LEAD, clientCommit, clientRepo, ignore, kind, leadResult, listed, review, reviewProject, saved, sh, workspaceKey } from './helpers.ts';

const head = (dir: string) => sh(dir, 'rev-parse', 'HEAD').trim().slice(0, 12);

test('M-053.AC-04: in workspace mode, the agent line of the review lead names the client commit, and a later one counts', () => {
  const root = reviewProject();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  saved(root, DOCS, review([]));
  saved(root, LEAD, leadResult());
  const at = `agent: review-lead at ${head(root)} client ${head(client)}`;
  assert.deepEqual(kind(listed(root, 'lead-1'), 'agent'), [`${at}, later commit: no`]);
  clientCommit(client, { 'src/more.ts': 'export const more = 1;\n' }, 'feat: add more');
  assert.deepEqual(kind(listed(root, 'lead-1'), 'agent'), [`${at}, later commit: yes`]);
});
