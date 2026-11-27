import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { WS_SPEC, commitAll, literal, read, runClient, sh, tempDir, workspaceUnit, write, type RunResult, type WorkspaceUnit } from './helpers.ts';

// M-019 D-02, D-12 (R-009): `set <ID> building` refuses, and `check <ID>` reports, each key of the
// client's local git config that can run a program, each with its file and the git command that
// removes it. The CLI reads the config file alone and runs nothing. A local hooks path and
// core.fsmonitor are not refused: the fixed form of the flow switches them off.

interface Trap {
  script: string;
  marker: string;
  dir: string;
}

// A script that writes a marker file when any program runs it.
function trap(): Trap {
  const dir = tempDir('specstral-trap-');
  const marker = join(dir, 'ran');
  write(dir, 'run.sh', `#!/bin/sh\ntouch '${marker}'\nexit 1\n`);
  chmodSync(join(dir, 'run.sh'), 0o755);
  return { script: join(dir, 'run.sh'), marker, dir };
}

// Each refused key of the M-019 plan ## Approach, with a value: a program that writes the marker, or
// for a key that names no program, the value that it takes.
function refused(t: Trap): Array<[string, string]> {
  write(t.dir, 'included.config', '[user]\n\tname = Included\n');
  const included = join(t.dir, 'included.config');
  return [
    ['hook.marker.command', t.script],
    ['hook.marker.event', 'pre-commit'],
    ['include.path', included],
    ['includeIf.gitdir:/nowhere/.path', included],
    ['filter.marker.clean', t.script],
    ['filter.marker.smudge', t.script],
    ['filter.marker.process', t.script],
    ['diff.marker.textconv', t.script],
    ['diff.marker.command', t.script],
    ['diff.external', t.script],
    ['merge.marker.driver', t.script],
    ['credential.helper', `!${t.script}`],
    ['credential.https://example.com.helper', `!${t.script}`],
    ['core.sshCommand', t.script],
    ['core.askPass', t.script],
    ['core.gitProxy', t.script],
    ['core.alternateRefsCommand', t.script],
    ['gpg.program', t.script],
    ['gpg.ssh.program', t.script],
    ['gpg.ssh.defaultKeyCommand', t.script],
    ['remote.origin.receivepack', t.script],
    ['remote.origin.uploadpack', t.script],
    ['remote.origin.vcs', 'marker'],
    ['protocol.ext.allow', 'always'],
    ['url.https://mirror.example.com/.insteadOf', 'https://example.com/'],
    ['url.https://push.example.com/.pushInsteadOf', 'https://example.com/'],
    ['submodule.marker.update', `!${t.script}`],
    ['core.pager', t.script],
    ['pager.log', t.script],
    ['core.editor', t.script],
    ['sequence.editor', t.script],
  ];
}

// Sets the keys in the client's local .git/config, and the attributes that make the client's
// filter, diff, and merge drivers apply to every file.
function configure(client: string, keys: Array<[string, string]>): void {
  for (const [key, value] of keys) sh(client, 'config', '--add', key, value);
  write(client, '.git/info/attributes', '* filter=marker diff=marker merge=marker\n');
}

// True when the output lists the key with its file and the command that removes it:
// <key> (<file>): git -C '<path>' config --file <file> --unset-all <key>. Git lists the section and
// variable names in lower case.
function lists(output: string, key: string): boolean {
  const k = literal(key);
  return new RegExp(`${k}[^\\n]*\\.git/config[^\\n]*git -C '?[^\\s']*workspace/?'? config --file '?[^\\s']*\\.git/config'? --unset-all '?${k}'?(?=[\\s.;,)]|$)`, 'im').test(output);
}

function setBuilding(ws: WorkspaceUnit, env: Record<string, string> = {}): RunResult {
  return runClient(['set', 'M-001', 'building'], ws.root, ws.client, env);
}

function check(ws: WorkspaceUnit, env: Record<string, string> = {}): RunResult {
  return runClient(['check', 'M-001'], ws.root, ws.client, env);
}

// Asserts that set building refuses and check reports an error, each listing every key, and that the
// unit stays defined.
function refusedBoth(ws: WorkspaceUnit, keys: string[], env: Record<string, string> = {}): { set: RunResult; check: RunResult } {
  const set = setBuilding(ws, env);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}`);
  assert.match(set.stderr, /^\S+: [\s\S]* Next: /);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  const result = check(ws, env);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /^error \S+ \S+: /m);
  for (const key of keys) {
    assert.ok(lists(set.stderr, key), `set does not list ${key}:\n${set.stderr}`);
    assert.ok(lists(result.stdout, key), `check does not list ${key}:\n${result.stdout}`);
  }
  return { set, check: result };
}

test('M-019.AC-06: set building refuses and check reports every refused key of the client local config, each with its file and its --unset-all command, and no listed program runs', () => {
  const ws = workspaceUnit();
  const t = trap();
  const keys = refused(t);
  sh(ws.client, 'config', 'remote.origin.url', 'https://example.com/client.git');
  configure(ws.client, keys);
  const { set, check: result } = refusedBoth(ws, keys.map(([key]) => key));
  for (const kept of ['remote.origin.url', 'user.name', 'core.bare']) {
    assert.ok(!lists(set.stderr, kept) && !lists(result.stdout, kept), `${kept} is listed`);
  }
  assert.equal(existsSync(t.marker), false, 'a refused client program ran');
});

test('M-019.AC-06: a local hooks path and a core.fsmonitor command alone are not refused and do not run; a refused key next to them is', () => {
  const ws = workspaceUnit();
  const t = trap();
  sh(ws.client, 'config', 'core.hooksPath', '.husky/_');
  sh(ws.client, 'config', 'core.fsmonitor', t.script);
  const set = setBuilding(ws);
  assert.equal(set.status, 0, set.stderr);
  const result = check(ws);
  for (const key of ['core.hooksPath', 'core.fsmonitor']) assert.ok(!lists(set.stderr + result.stdout, key), `${key} is listed`);
  assert.equal(existsSync(t.marker), false, 'the client fsmonitor command ran');
  const other = workspaceUnit();
  sh(other.client, 'config', 'core.hooksPath', '.husky/_');
  sh(other.client, 'config', 'core.fsmonitor', t.script);
  sh(other.client, 'config', 'diff.external', t.script);
  refusedBoth(other, ['diff.external']);
  assert.equal(existsSync(t.marker), false, 'a client program ran');
});

test('M-019.AC-06: a filter in the user global config is not refused and does not run; the same filter in the client local config is refused', () => {
  const t = trap();
  const home = tempDir('specstral-home-');
  write(home, '.gitconfig', `[filter "marker"]\n\tclean = ${t.script}\n\tsmudge = ${t.script}\n`);
  const env = { HOME: home, XDG_CONFIG_HOME: join(home, '.config'), GIT_CONFIG_GLOBAL: join(home, '.gitconfig') };
  const ws = workspaceUnit();
  write(ws.client, '.git/info/attributes', '* filter=marker\n');
  const result = check(ws, env);
  assert.ok(!lists(result.stdout, 'filter.marker.clean'), result.stdout);
  assert.equal(setBuilding(ws, env).status, 0);
  assert.equal(existsSync(t.marker), false, 'the global filter ran');
  const local = workspaceUnit();
  configure(local.client, [['filter.marker.clean', t.script]]);
  refusedBoth(local, ['filter.marker.clean'], env);
  assert.equal(existsSync(t.marker), false, 'the filter ran');
});

test('M-019.AC-06: an include is refused as the include, and the key in its target file is not read', () => {
  const t = trap();
  write(t.dir, 'ssh.config', `[core]\n\tsshCommand = ${t.script}\n`);
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'include.path', join(t.dir, 'ssh.config'));
  const { set, check: result } = refusedBoth(ws, ['include.path']);
  assert.ok(!lists(set.stderr, 'core.sshCommand') && !lists(result.stdout, 'core.sshCommand'), 'the key of the include target is listed');
  assert.equal(existsSync(t.marker), false, 'a client program ran');
});

test('M-019.AC-06: with workspace mode off, the same client config is not refused; with it on, it is', () => {
  const ws = workspaceUnit();
  const t = trap();
  configure(ws.client, [['core.sshCommand', t.script], ['filter.marker.clean', t.script]]);
  const config = read(ws.root, '.specstral/config.yaml');
  write(ws.root, '.specstral/config.yaml', config.replace(/^workspace: .*\n/m, ''));
  commitAll(ws.root, 'chore: turn off workspace mode');
  const off = setBuilding(ws);
  assert.equal(off.status, 0, off.stderr);
  write(ws.root, '.specstral/config.yaml', config);
  commitAll(ws.root, 'chore: turn on workspace mode');
  const on = setBuilding(ws);
  assert.equal(on.status, 1, `expected a refusal: ${on.stdout}`);
  for (const key of ['core.sshCommand', 'filter.marker.clean']) assert.ok(lists(on.stderr, key), `${key}:\n${on.stderr}`);
  assert.equal(existsSync(t.marker), false, 'a client program ran');
});
