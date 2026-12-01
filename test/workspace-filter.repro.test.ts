import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { clientRepo, ignore, project, run, sh, tempDir, workspaceKey, write } from './helpers.ts';

// M-014 F-71: `specstral status` runs git status in the client repo, which re-hashes a tracked
// file whose stat data changed and so runs the clean filter that the client's git config and
// attributes name. The CLI's client git reads run no client filter command.

function workspace(): { root: string; client: string; marker: string } {
  const root = project();
  workspaceKey(root, 'workspace/');
  ignore(root, '/workspace/');
  const client = join(root, 'workspace');
  clientRepo(client);
  notes(client);
  return { root, client, marker: join(tempDir(), 'ran') };
}

function notes(repo: string): void {
  write(repo, 'notes.txt', 'notes\n');
  sh(repo, 'add', 'notes.txt');
  sh(repo, 'commit', '-q', '-m', 'docs: add notes');
}

// The client's config names filter commands that write the marker; its attributes map each
// file to one of them. A driver name with "=" cannot be overridden by `git -c`. Each tracked
// file then gets a new mtime at the same size, so git status must re-hash it.
function trap(client: string, marker: string): void {
  write(sh(client, 'rev-parse', '--absolute-git-dir').trim(), 'info/attributes', '* filter=x\nsrc/* filter=a=b.c\n');
  const command = (word: string): string => `sh -c 'echo ${word} >> "${marker}"; cat'`;
  sh(client, 'config', 'filter.x.clean', command('clean'));
  sh(client, 'config', 'filter.x.smudge', command('smudge'));
  sh(client, 'config', 'filter.x.required', 'true');
  sh(client, 'config', 'filter.a=b.c.process', command('process'));
  const past = new Date('2020-01-01T00:00:00Z');
  for (const file of ['notes.txt', 'src/app.ts']) utimesSync(join(client, file), past, past);
}

test('status runs no clean, smudge, or process filter of the client repo', () => {
  const { root, client, marker } = workspace();
  trap(client, marker);
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(marker) ? readFileSync(marker, 'utf8') : '', '', 'a client filter command ran');
  assert.match(result.stdout, /^Workspace workspace\/: branch main, clean$/m);
});

test('status runs no filter of a submodule of the client repo', () => {
  const { root, client, marker } = workspace();
  const lib = tempDir();
  clientRepo(lib);
  notes(lib);
  sh(client, '-c', 'protocol.file.allow=always', 'submodule', 'add', '-q', lib, 'lib');
  sh(client, 'commit', '-q', '-m', 'chore: add the lib');
  const sub = join(client, 'lib');
  trap(sub, marker);
  const result = run(['status'], root);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(marker) ? readFileSync(marker, 'utf8') : '', '', 'a submodule filter command ran');
  assert.match(result.stdout, /^Workspace workspace\/: branch main, clean$/m);
});
