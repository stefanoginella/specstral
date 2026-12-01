import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { WS_BRANCH, WS_REPORT, WS_SPEC, clientCommit, commitAll, literal, originHead, read, runClient, sh, tempDir, workspaceUnit, write, wsReport, type RunResult, type WorkspaceUnit } from './helpers.ts';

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

// True when the output lists the key with its file and the command that removes it, the command
// at the end of its line, so that it copies as it is:
// <key> (<file>): git -C '<path>' config --file <file> --unset-all <key>. Git lists the section and
// variable names in lower case.
function lists(output: string, key: string, file = '.git/config'): boolean {
  const [k, f] = [literal(key), literal(file)];
  return new RegExp(`${k}[^\\n]*\\(${f}\\)[^\\n]*git -C '?[^\\s']*workspace/?'? config --file '?${f}'? --unset-all '?${k}'?$`, 'im').test(output);
}

// True when the output lists a refused item that is no key (a remote URL, a remote name, the client
// default branch) on one line with the git command that fixes it, at the end of its line:
// git -C '<path>' <fix>.
function listsItem(output: string, name: string, fix: string): boolean {
  return new RegExp(`${literal(name)}[^\\n]*git -C 'workspace' ${fix}[^\\n]*$`, 'm').test(output);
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

test('M-019.AC-06: check with a client unit branch reports the refused keys and runs no client textconv, diff, filter, or signing program while it reads the unit range', () => {
  const ws = workspaceUnit({ building: true });
  const t = trap();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  clientCommit(ws.client, { 'AGENTS.md': '# Agents\n\nRun the tests.\n', 'src/cart.js': 'export {};\n' }, 'docs: add the agent notes for Q-004');
  sh(ws.client, 'switch', '-q', 'main');
  const keys: Array<[string, string]> = [['diff.marker.textconv', t.script], ['diff.external', t.script], ['filter.marker.clean', t.script], ['filter.marker.smudge', t.script], ['gpg.program', t.script]];
  configure(ws.client, keys);
  sh(ws.client, 'config', 'log.showSignature', 'true');
  const result = check(ws);
  assert.equal(result.status, 1, result.stdout);
  for (const [key] of keys) assert.ok(lists(result.stdout, key), `check does not list ${key}:\n${result.stdout}`);
  assert.equal(result.stdout.split('\n').filter((l) => /^error \S+ workspace-trace: /.test(l)).length, 1, `the unit range was not read:\n${result.stdout}`);
  assert.equal(existsSync(t.marker), false, 'a refused client program ran');
});

test('M-019.AC-06: set building --ac-tests refuses every refused key with its --unset-all command, records nothing, and runs no listed program', () => {
  const ws = workspaceUnit({ building: true });
  const t = trap();
  sh(ws.client, 'switch', '-q', '-c', WS_BRANCH);
  const commit = clientCommit(ws.client, { 'test/cart.test.js': "test('cart shows the total', () => {});\n" }, 'test: add the cart tests');
  write(ws.root, WS_REPORT, wsReport([`${commit}: test: add the cart tests`]));
  configure(ws.client, [['core.sshCommand', t.script], ['filter.marker.clean', t.script]]);
  const set = runClient(['set', 'M-001', 'building', '--ac-tests'], ws.root, ws.client);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}`);
  for (const key of ['core.sshCommand', 'filter.marker.clean']) assert.ok(lists(set.stderr, key), `${key}:\n${set.stderr}`);
  assert.doesNotMatch(read(ws.root, WS_SPEC), /ac_test_commits/);
  assert.equal(existsSync(t.marker), false, 'a refused client program ran');
});

test('M-019.AC-06: a refused key in config.worktree, read when extensions.worktreeConfig is set, is listed with that file and its --unset-all command', () => {
  const ws = workspaceUnit();
  const t = trap();
  sh(ws.client, 'config', 'extensions.worktreeConfig', 'true');
  sh(ws.client, 'config', '--worktree', 'core.sshCommand', t.script);
  const { set, check: result } = refusedBoth(ws, []);
  assert.ok(lists(set.stderr, 'core.sshCommand', '.git/config.worktree'), set.stderr);
  assert.ok(lists(result.stdout, 'core.sshCommand', '.git/config.worktree'), result.stdout);
  assert.equal(existsSync(t.marker), false, 'a refused client program ran');
});

test('M-019.AC-06: set building refuses and check reports each local proxy and TLS key, each with its file and its --unset-all command; another http key is not refused', () => {
  const ws = workspaceUnit();
  const t = trap();
  const keys: Array<[string, string]> = [
    ['http.proxy', 'http://proxy.example.com:3128'],
    ['http.https://example.com.proxy', 'http://proxy.example.com:3128'],
    ['remote.origin.proxy', 'http://proxy.example.com:3128'],
    ['http.sslVerify', 'false'],
    ['http.https://example.com.sslVerify', 'false'],
    ['http.sslCAInfo', join(t.dir, 'ca.pem')],
    ['http.https://example.com.sslCAInfo', join(t.dir, 'ca.pem')],
    ['http.sslCAPath', t.dir],
    ['http.https://example.com.sslCAPath', t.dir],
  ];
  sh(ws.client, 'config', 'remote.origin.url', 'https://example.com/client.git');
  configure(ws.client, keys);
  sh(ws.client, 'config', 'http.postBuffer', '524288000');
  const { set, check: result } = refusedBoth(ws, keys.map(([key]) => key));
  assert.ok(!lists(set.stderr, 'http.postBuffer') && !lists(result.stdout, 'http.postBuffer'), 'http.postBuffer is listed');
  assert.equal(existsSync(t.marker), false, 'a refused client program ran');
});

test('M-019.AC-06: set building refuses and check reports each local-path and file:// remote URL and push URL, each with its file and the remote set-url command; a GitHub URL is not refused', () => {
  const ws = workspaceUnit();
  const t = trap();
  const urls: Array<[string, string]> = [
    ['remote.origin.url', join(t.dir, 'handover.git')],
    ['remote.mirror.url', `file://${join(t.dir, 'mirror.git')}`],
    ['remote.backup.url', '../backup.git'],
    ['remote.github.pushurl', join(t.dir, 'push.git')],
    ['remote.upstream.pushurl', `file://${join(t.dir, 'upstream.git')}`],
  ];
  for (const remote of ['github', 'upstream']) sh(ws.client, 'config', `remote.${remote}.url`, `https://github.com/example/${remote}.git`);
  sh(ws.client, 'config', 'remote.fork.url', 'git@github.com:example/fork.git');
  sh(ws.client, 'config', 'remote.fork.pushurl', 'ssh://git@github.com/example/fork.git');
  for (const [key, value] of urls) sh(ws.client, 'config', key, value);
  const set = setBuilding(ws);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}`);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  const result = check(ws);
  assert.equal(result.status, 1, result.stdout);
  const errors = result.stdout.split('\n').filter((l) => /^error workspace\/\.git\/config workspace-config: /.test(l));
  for (const [key] of urls) {
    const remote = key.split('.')[1]!;
    // The fix: the remote set-url command of the remote, or the --unset-all command of the key.
    const fix = `(?:remote set-url\\b[^\\n]*\\b${remote}\\b|config --file '?\\.git/config'? --unset-all '?${literal(key)}'?$)`;
    assert.ok(new RegExp(`${literal(key)} \\(\\.git/config\\)`, 'i').test(set.stderr) && listsItem(set.stderr, key, fix), `set does not list ${key} with its fix:\n${set.stderr}`);
    assert.ok(errors.some((l) => new RegExp(`${literal(key)} \\(\\.git/config\\)`, 'i').test(l) && listsItem(l, key, fix)), `check does not list ${key} with its fix:\n${result.stdout}`);
  }
  for (const kept of ['remote.github.url', 'remote.upstream.url', 'remote.fork.url', 'remote.fork.pushurl']) {
    assert.ok(!new RegExp(`${literal(kept)} \\(`, 'i').test(set.stderr + result.stdout), `${kept} is listed`);
  }
  assert.equal(existsSync(t.marker), false, 'a client program ran');
});

test('M-019.AC-06: set building refuses and check reports a client remote name and a client default branch with shell syntax, each with the git command that fixes it, and nothing of them runs; names of letters, digits, ., _, /, and - are not refused', () => {
  const ws = workspaceUnit();
  const t = trap();
  const remote = `up$(touch\${IFS}${t.marker})`;
  const branch = `dev$(touch\${IFS}${t.marker})`;
  sh(ws.client, 'config', `remote.${remote}.url`, 'https://github.com/example/up.git');
  sh(ws.client, 'config', 'remote.team/fork_1.x-y.url', 'https://github.com/example/fork.git');
  originHead(ws.client, branch, 'main');
  const set = setBuilding(ws);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}`);
  assert.match(set.stderr, /^workspace-config: /);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  const result = check(ws);
  assert.equal(result.status, 1, result.stdout);
  const errors = result.stdout.split('\n').filter((l) => /^error \S+ workspace-config: /.test(l));
  assert.ok(listsItem(set.stderr, remote, 'remote rename\\b'), `set does not list the remote name with its fix:\n${set.stderr}`);
  assert.ok(errors.some((l) => listsItem(l, remote, 'remote rename\\b')), `check does not list the remote name with its fix:\n${result.stdout}`);
  assert.ok(listsItem(set.stderr, branch, '[a-z][\\w-]* '), `set does not list the default branch with its fix:\n${set.stderr}`);
  assert.ok(errors.some((l) => listsItem(l, branch, '[a-z][\\w-]* ')), `check does not list the default branch with its fix:\n${result.stdout}`);
  assert.doesNotMatch(set.stderr + result.stdout, /team\/fork_1\.x-y/);
  assert.equal(existsSync(t.marker), false, 'a client name ran as a shell command');
});

// M-023 (M-019 F-110, F-24, F-27): the cookie keys, the legacy remote files, and the <owner>/<repo>
// part of a remote URL and the whole origin/HEAD target are refused items of the same list.

// The lines of the workspace-config errors of a check output.
const configErrors = (stdout: string) => stdout.split('\n').filter((l) => /^error \S+ workspace-config: /.test(l));

// The item lines of a set refusal (after its first line, before its Next).
const setItems = (stderr: string) => stderr.split('\n').slice(1).filter((l) => l !== '' && !/ Next: /.test(l));

// Asserts that set building refuses (the unit stays defined) and check exits 1, and returns both.
function refusedRun(ws: WorkspaceUnit): { set: RunResult; check: RunResult } {
  const set = setBuilding(ws);
  assert.equal(set.status, 1, `expected a refusal: ${set.stdout}${set.stderr}`);
  assert.match(set.stderr, /^workspace-config: /);
  assert.match(read(ws.root, WS_SPEC), /\nstatus: defined\n/);
  const result = check(ws);
  assert.equal(result.status, 1, result.stdout);
  return { set, check: result };
}

// The refused-key item of a key as git lists it, in its file: the exact line of set, and the message
// part and the Next of the check error.
function cookieItem(ws: WorkspaceUnit, key: string, file = '.git/config'): void {
  const fix = `git -C 'workspace' config --file ${file} --unset-all ${key}`;
  const { set, check: result } = refusedRun(ws);
  assert.deepEqual(setItems(set.stderr), [`${key} (${file}): ${fix}`], set.stderr);
  const errors = configErrors(result.stdout);
  assert.equal(errors.length, 1, result.stdout);
  assert.ok(errors[0]!.includes(` ${key} (${file}).`) && errors[0]!.endsWith(` Next: ${fix}`), `check does not list ${key} with its fix:\n${result.stdout}`);
}

test('M-023.AC-01: set building refuses and check reports each local cookie key alone (http.cookieFile, http.saveCookies, and their http.<url>. forms) as one item with its file and its --unset-all command, the key as git lists it', () => {
  const target = join(tempDir('specstral-target-'), '.zshrc');
  const keys: Array<[string, string, string]> = [
    ['http.cookieFile', target, 'http.cookiefile'],
    ['http.saveCookies', 'true', 'http.savecookies'],
    ['http.https://example.com/.cookieFile', target, 'http.https://example.com/.cookiefile'],
    ['http.https://example.com/.saveCookies', 'true', 'http.https://example.com/.savecookies'],
  ];
  for (const [key, value, listed] of keys) {
    const ws = workspaceUnit();
    sh(ws.client, 'config', key, value);
    cookieItem(ws, listed);
  }
});

test('M-023.AC-01: a cookie key in config.worktree, read when extensions.worktreeConfig is set, is refused with that file and its --unset-all command; with a remote it is refused too', () => {
  const target = join(tempDir('specstral-target-'), '.zshrc');
  const ws = workspaceUnit();
  sh(ws.client, 'config', 'extensions.worktreeConfig', 'true');
  sh(ws.client, 'config', '--worktree', 'http.cookieFile', target);
  cookieItem(ws, 'http.cookiefile', '.git/config.worktree');
  // The seed of M-019 F-110: a cookie file with saveCookies, and a remote that sets cookies.
  const seed = workspaceUnit();
  sh(seed.client, 'config', 'remote.origin.url', 'https://example.com/client.git');
  sh(seed.client, 'config', 'http.cookieFile', target);
  sh(seed.client, 'config', 'http.https://example.com/.cookieFile', target);
  sh(seed.client, 'config', 'http.saveCookies', 'true');
  const { set, check: result } = refusedRun(seed);
  for (const key of ['http.cookiefile', 'http.https://example.com/.cookiefile', 'http.savecookies']) {
    const fix = `git -C 'workspace' config --file .git/config --unset-all ${key}`;
    assert.ok(setItems(set.stderr).includes(`${key} (.git/config): ${fix}`), `set does not list ${key}:\n${set.stderr}`);
    assert.ok(configErrors(result.stdout).some((l) => l.includes(` ${key} (.git/config).`) && l.endsWith(` Next: ${fix}`)), `check does not list ${key}:\n${result.stdout}`);
  }
});

// A legacy remote file of the client git dir.
function legacy(client: string, path: string, content: string): void {
  write(client, `.git/${path}`, content);
}

// A token and URLs that a legacy remote file holds and no output may show.
const TOKEN = 'tok3n-M023-SECRET';
const LEAKS = [TOKEN, 'x-access-token', 'github.com', 'handover.git', 'acme', '://'];

function noLeak(output: string, extra: string[] = []): void {
  for (const part of [...LEAKS, ...extra]) assert.ok(!output.includes(part), `the output shows ${part}:\n${output}`);
}

// Asserts that set lists the legacy remote file with the workspace prefix and the fix that moves the
// remote into the config, and that check reports it the same way.
function legacyItem(ws: WorkspaceUnit, path: string, name: string): { set: RunResult; check: RunResult } {
  const { set, check: result } = refusedRun(ws);
  const file = `workspace/.git/${path}`;
  const move = `git -C 'workspace' remote add ${name} <url>`;
  const fix = (l: string) => l.includes(file) && l.includes(move) && /\b(rm|remove[sd]?|delete[sd]?)\b/i.test(l);
  assert.equal(setItems(set.stderr).filter(fix).length, 1, `set does not list ${file} with its fix:\n${set.stderr}`);
  assert.equal(configErrors(result.stdout).filter(fix).length, 1, `check does not list ${file} with its fix:\n${result.stdout}`);
  return { set, check: result };
}

test('M-023.AC-02: set building refuses and check reports a legacy .git/remotes/<name> file with URL and Push lines (a network URL with a token, and a local path), naming the file and how to move the remote into the config, with no URL of the file in the output; an empty .git/branches/ folder is not refused', () => {
  const ws = workspaceUnit();
  const local = join(tempDir('specstral-handover-'), 'handover.git');
  legacy(ws.client, 'remotes/origin', `URL: https://x-access-token:${TOKEN}@github.com/acme/shop.git\nURL: ${local}\nPush: refs/heads/main:refs/heads/main\n`);
  mkdirSync(join(ws.client, '.git/branches'), { recursive: true });
  const { set, check: result } = legacyItem(ws, 'remotes/origin', 'origin');
  const output = set.stderr + result.stdout;
  noLeak(output, [local]);
  assert.ok(!output.includes('.git/branches'), `the empty .git/branches/ folder is listed:\n${output}`);
  // Empty legacy folders alone, as older git init templates made them, are not refused.
  const empty = workspaceUnit();
  mkdirSync(join(empty.client, '.git/branches'), { recursive: true });
  mkdirSync(join(empty.client, '.git/remotes'), { recursive: true });
  const allowed = setBuilding(empty);
  assert.equal(allowed.status, 0, allowed.stderr);
});

test('M-023.AC-02: set building refuses and check reports a legacy .git/branches/<name> file with a URL, naming the file and how to move the remote into the config, with no URL in the output', () => {
  const ws = workspaceUnit();
  legacy(ws.client, 'branches/old', `https://x-access-token:${TOKEN}@github.com/acme/old.git#main\n`);
  const { set, check: result } = legacyItem(ws, 'branches/old', 'old');
  noLeak(set.stderr + result.stdout);
});

test('M-023.AC-02: a legacy remote file whose name holds a control character is refused with the name escaped as \\xNN, and its content is not shown', () => {
  const ws = workspaceUnit();
  legacy(ws.client, 'remotes/up\x07stream', `URL: https://x-access-token:${TOKEN}@github.com/acme/shop.git\n`);
  const { set, check: result } = refusedRun(ws);
  const output = set.stderr + result.stdout;
  assert.ok(!output.includes('\x07'), `the control character is printed raw:\n${JSON.stringify(output)}`);
  assert.equal(setItems(set.stderr).filter((l) => l.includes('workspace/.git/remotes/up\\x07stream')).length, 1, set.stderr);
  assert.equal(configErrors(result.stdout).filter((l) => l.includes('workspace/.git/remotes/up\\x07stream')).length, 1, result.stdout);
  noLeak(output);
});

test('M-023.AC-03: set building refuses and check reports each remote URL and push URL whose <owner>/<repo> part holds a character other than a letter, a digit, ., _, or -, naming the key and its fix, with no URL in the output; GitHub, scp, ssh, and token URLs of safe names are not refused, and nothing of a URL runs', () => {
  const ws = workspaceUnit();
  const refusedUrls: Array<[string, string]> = [
    ['remote.origin.url', `https://x-access-token:${TOKEN}@github.com/o/r$(touch\${IFS}pwned).git`],
    ['remote.up.pushurl', 'https://github.com/acme/shop;touch${IFS}pwned.git'],
    ['remote.team.url', 'https://github.com/my org/shop.git'],
  ];
  const kept: Array<[string, string]> = [
    ['remote.up.url', 'https://github.com/acme/shop.git'],
    ['remote.scp.url', 'git@github.com:o/r.git'],
    ['remote.slash.url', 'https://github.com/o/r.git/'],
    ['remote.port.url', 'ssh://git@host:22/o/r'],
    ['remote.token.url', `https://u:${TOKEN}@github.com/o-1/r_2.x`],
  ];
  for (const [key, value] of [...kept, ...refusedUrls]) sh(ws.client, 'config', key, value);
  const { set, check: result } = refusedRun(ws);
  const errors = configErrors(result.stdout);
  for (const [key] of refusedUrls) {
    const remote = key.split('.')[1]!;
    const fix = new RegExp(`git -C 'workspace' (?:remote set-url (?:--push )?${remote} \\S+|config --file \\.git/config --unset-all ${literal(key)})$`);
    const named = (l: string) => l.includes(`${key} (.git/config)`) && fix.test(l);
    assert.equal(setItems(set.stderr).filter(named).length, 1, `set does not list ${key} with its fix:\n${set.stderr}`);
    assert.equal(errors.filter(named).length, 1, `check does not list ${key} with its fix:\n${result.stdout}`);
  }
  for (const [key] of kept) assert.ok(!(set.stderr + result.stdout).includes(`${key} (`), `${key} is listed:\n${set.stderr}`);
  assert.equal(setItems(set.stderr).length, refusedUrls.length, set.stderr);
  assert.equal(errors.length, refusedUrls.length, result.stdout);
  noLeak(set.stderr + result.stdout);
  for (const dir of [ws.root, ws.client]) assert.equal(existsSync(join(dir, 'pwned')), false, 'a URL part ran as a shell command');
});

test('M-023.AC-03: set building refuses and check reports a refs/remotes/origin/HEAD target whose remote part holds shell syntax, naming the ref and its fix, and nothing of it runs', () => {
  const ws = workspaceUnit();
  const ref = 'refs/remotes/o$(touch${IFS}pwned)/main';
  sh(ws.client, 'update-ref', ref, 'main');
  sh(ws.client, 'symbolic-ref', 'refs/remotes/origin/HEAD', ref);
  const { set, check: result } = refusedRun(ws);
  const fix = /git -C 'workspace' (?:remote set-head origin|symbolic-ref refs\/remotes\/origin\/HEAD) \S/;
  const named = (l: string) => l.includes(ref) && fix.test(l);
  assert.equal(setItems(set.stderr).filter(named).length, 1, `set does not list the origin/HEAD target with its fix:\n${set.stderr}`);
  assert.equal(configErrors(result.stdout).filter(named).length, 1, `check does not list the origin/HEAD target with its fix:\n${result.stdout}`);
  for (const dir of [ws.root, ws.client]) assert.equal(existsSync(join(dir, 'pwned')), false, 'the ref name ran as a shell command');
});
