import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { ROOT, clientRepo, ignore, literal, project, read, sh, tempDir, workspaceKey, write } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The tool guard (.specstral/architecture/tool-guard.md): `specstral hook guard` (the whole plugin)
// and `specstral hook guard-client` (the command files), run from outside with the hook input of
// Claude Code on stdin. One hook call is one Node process, so the calls of a table run in parallel,
// and a table reports each call that broke, not only the first one.

const CLI = join(ROOT, 'src/cli.ts');
const PLUGIN = join(ROOT, 'plugin');
// An invented secret value: it is in the .env and in the client remote URL of the project, and no
// reason may hold it.
const VALUE = 'placeholder-token-1234';

type HookName = 'guard' | 'guard-client';

interface Call {
  tool: string;
  input: Record<string, unknown>;
  cwd?: string;
  agent?: string;
}

interface Verdict {
  decision: 'allow' | 'deny' | 'broken';
  // The reason of a denial, or what the hook printed when it is neither an allow nor a denial.
  text: string;
}

interface Place {
  root: string;
  client: string;
}

// A project in workspace mode: the client repo in workspace/, with a token in its remote URL.
function workspaceProject(path = 'workspace', env = `SYNC_TOKEN=${VALUE}\n`, url = `https://user:${VALUE}@github.com/example/shop.git`): Place {
  const root = project();
  write(root, '.gitignore', '.env\n');
  workspaceKey(root, `${path}/`);
  ignore(root, `/${path}/`);
  write(root, '.env', env);
  const client = join(root, path);
  clientRepo(client);
  sh(client, 'remote', 'add', 'origin', url);
  return { root, client };
}

const PLACE = workspaceProject();

const bash = (command: string, extra: Partial<Call> = {}): Call => ({ tool: 'Bash', input: { command }, ...extra });
const readFile = (file: string, extra: Partial<Call> = {}): Call => ({ tool: 'Read', input: { file_path: file }, ...extra });
const grep = (input: Record<string, unknown>, extra: Partial<Call> = {}): Call => ({ tool: 'Grep', input: { pattern: 'TOKEN', ...input }, ...extra });
const AGENT = { agent: 'specstral:implementer' };

function spawnHook(command: string, args: string[], input: string, env: Record<string, string> = {}): Promise<Verdict> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: PLACE.root, env: { ...process.env, ...env } });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d: Buffer) => (stdout += d.toString()));
    child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
    child.stdin.on('error', () => undefined);
    child.on('close', (status) => resolve(verdict(status, stdout, stderr)));
    child.stdin.end(input);
  });
}

function verdict(status: number | null, stdout: string, stderr: string): Verdict {
  if (status === 0 && stdout === '' && stderr === '') return { decision: 'allow', text: '' };
  const broken: Verdict = { decision: 'broken', text: `exit ${status}: ${stdout}${stderr.split('\n')[0]}` };
  if (status !== 0 || stderr !== '') return broken;
  try {
    const { hookSpecificOutput: out } = JSON.parse(stdout) as { hookSpecificOutput: Record<string, unknown> };
    if (out.hookEventName !== 'PreToolUse' || out.permissionDecision !== 'deny' || typeof out.permissionDecisionReason !== 'string') return broken;
    return { decision: 'deny', text: out.permissionDecisionReason };
  } catch {
    return broken;
  }
}

function hookInput(call: Call, root: string): string {
  const agent = call.agent === undefined ? {} : { agent_id: 'a1', agent_type: call.agent };
  return JSON.stringify({ session_id: 's1', cwd: call.cwd ?? root, hook_event_name: 'PreToolUse', permission_mode: 'bypassPermissions', ...agent, tool_name: call.tool, tool_input: call.input });
}

const guardRaw = (hook: HookName, input: string) => spawnHook(process.execPath, [CLI, 'hook', hook], input);
const guard = (hook: HookName, call: Call, root = PLACE.root) => guardRaw(hook, hookInput(call, root));

// Runs the checks a few at a time and fails with every problem that they return.
async function all(checks: Array<() => Promise<string[]>>): Promise<void> {
  const queue = [...checks];
  const problems: string[] = [];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) problems.push(...(await next()));
  };
  await Promise.all(Array.from({ length: availableParallelism() }, worker));
  assert.deepEqual(problems, []);
}

const label = (hook: HookName, call: Call) => `${hook} ${call.agent ?? 'session'}: ${call.tool} ${JSON.stringify(call.input)}`;

// A denied call, and what its reason must name.
type Denied = [Call, ...RegExp[]];

const denies = (hook: HookName, cases: Denied[], root = PLACE.root) =>
  all(
    cases.map(([call, ...names]) => async () => {
      const { decision, text } = await guard(hook, call, root);
      if (decision !== 'deny') return [`${label(hook, call)}: not denied: ${decision} ${text}`];
      const problems = names.filter((name) => !name.test(text)).map((name) => `${label(hook, call)}: the reason does not match ${name}: ${text}`);
      if (text.includes(VALUE)) problems.push(`${label(hook, call)}: the reason holds the secret value`);
      return problems;
    }),
  );

const allows = (hook: HookName, calls: Call[], root = PLACE.root) =>
  all(
    calls.map((call) => async () => {
      const { decision, text } = await guard(hook, call, root);
      return decision === 'allow' ? [] : [`${label(hook, call)}: not allowed: ${decision} ${text}`];
    }),
  );

// The names command of .specstral/architecture/secrets.md ## Rule, without its file.
const NAMES = String.raw`node -e 'console.log(Object.keys(require("node:util").parseEnv(require("node:fs").readFileSync(process.argv[1],"utf8"))).filter((k)=>/^[A-Z_][A-Z0-9_]*$/.test(k)).join("\n"))'`;
const NAMES_STDIN = NAMES.replace('process.argv[1]', '0');
const names = new RegExp(literal(NAMES));
// The reason for a .env* file: the names command with the file in single quotes.
const env = (file = '.env') => new RegExp(`${literal(NAMES)} '[^'\\n]*${literal(file)}'`);

test('Q-039.AC-01: a Read of a secret file is denied, with a reason that names the file and the names command, in a session, any agent, and any folder of the project', () => {
  const { root, client } = PLACE;
  return denies('guard', [
    [readFile(join(root, '.env')), env()],
    [readFile(join(root, '.env'), { agent: 'general-purpose' }), env()],
    [readFile(join(root, '.env'), AGENT), env()],
    [readFile(join(root, '.env'), { cwd: join(root, '.specstral') }), env()],
    [readFile(join(client, '.env.production'), { cwd: client }), env('.env.production')],
    [readFile(join(root, 'web/.env.local')), env('.env.local')],
    [readFile(join(root, 'certs/server.pem')), /server\.pem/, names],
    [readFile(join(root, 'certs/server.key')), /server\.key/, names],
    [readFile(join(root, '.npmrc')), /\.npmrc/, names],
    [readFile('/home/dev/.netrc'), /\.netrc/, names],
    [readFile('/home/dev/.ssh/id_rsa'), /id_rsa/, names],
    [readFile('/home/dev/.aws/credentials'), /\.aws\/credentials/, names],
  ]);
});

test('Q-039.AC-01: a Grep whose path or glob names a secret file is denied, with a reason that names the file and the names command', () => {
  const { root } = PLACE;
  return denies('guard', [
    [grep({ path: join(root, '.env') }), env()],
    [grep({ path: join(root, '.env.local'), output_mode: 'content' }, AGENT), env('.env.local')],
    [grep({ pattern: VALUE, glob: '.env' }), env()],
    [grep({ glob: '**/.env*', output_mode: 'content' }), /\.env/, names],
    [grep({ path: root, glob: '*.pem', output_mode: 'content' }), /\.pem/, names],
  ]);
});

// The command that the plugin gives the hook, run as Claude Code runs it, with the built CLI.
const pluginHook = (command: string, call: Call) => spawnHook('/bin/sh', ['-c', command], hookInput(call, PLACE.root), { CLAUDE_PLUGIN_ROOT: PLUGIN });

test('Q-039.AC-01, Q-039.AC-02: hooks/hooks.json of the plugin runs the guard for Bash, Read, and Grep', async () => {
  const config = JSON.parse(readFileSync(join(PLUGIN, 'hooks/hooks.json'), 'utf8')) as { hooks: Record<string, Array<{ matcher: string; hooks: Array<{ type: string; command: string }> }>> };
  const entries = (config.hooks.PreToolUse ?? []).flatMap((e) => e.matcher.split('|').flatMap((tool) => e.hooks.map((h) => ({ tool, ...h }))));
  assert.deepEqual(entries.map((e) => `${e.tool} ${e.type}`).sort(), ['Bash command', 'Grep command', 'Read command']);
  const calls: Record<string, Call> = { Bash: bash('cat .env'), Read: readFile(join(PLACE.root, '.env')), Grep: grep({ path: join(PLACE.root, '.env') }) };
  for (const { tool, command } of entries) {
    const { decision, text } = await pluginHook(command, calls[tool]!);
    assert.equal(decision, 'deny', `${tool}: ${text}`);
    assert.match(text, env());
  }
});

test('Q-039.AC-02: a read or line tool on a secret file is denied, with a reason that names the file and the names command', () =>
  denies('guard', [
    [bash('cat .env'), env()],
    [bash('cat .env', AGENT), env()],
    [bash('cat .env', { cwd: PLACE.client, agent: 'general-purpose' }), env()],
    [bash(`grep -n '${VALUE}' .env`), env()],
    [bash("sed -n '1,5p' .env.local"), env('.env.local')],
    [bash('head -n 1 ./.env'), env()],
    [bash('cut -d= -f1 .env'), env()],
    [bash("awk -F= '{print $1}' web/.env.production"), env('.env.production')],
    [bash('rg TOKEN .env'), env()],
    [bash('cat README.md .env'), env()],
    [bash('cat certs/server.pem'), /server\.pem/, names],
    [bash('jq . ~/.aws/credentials'), /\.aws\/credentials/, names],
    [bash('cat .env*'), /\.env/, names],
    [bash('cat .env{,.local}'), /\.env/, names],
    [bash('base64 certs/*.key'), /\.key/, names],
    [bash("grep -rn TOKEN --include='.env*' ."), /\.env/, names],
    [bash("rg --hidden -g '.env' TOKEN"), /\.env/, names],
    // The output still reaches the transcript.
    [bash('cat .env 2>/dev/null'), env()],
    [bash('cat .env >&2'), env()],
  ]));

test('Q-039.AC-02: a read of a secret file is denied in each place where a command runs: a list, a pipe, a subshell, a substitution, a loop, a nested shell, after a cd, through <, behind a wrapper', () =>
  denies('guard', [
    [bash('ls -la && tail -n +2 .env'), env()],
    [bash('npm test || tac .env'), env()],
    [bash('test -f .env; nl .env'), env()],
    [bash('ls -la\nless .env'), env()],
    [bash('cat .env | cut -d= -f1'), env()],
    [bash('(cd web && sort .env)'), env()],
    [bash('cd web && cat .env'), env()],
    [bash('{ strings .env; }'), env()],
    [bash('if [ -f .env ]; then more .env; fi'), env()],
    [bash('for i in 1 2; do xxd .env; done'), env()],
    [bash('echo "$(od -c .env)"'), env()],
    [bash('echo `uniq .env`'), env()],
    [bash('diff <(sort .env) .env.example'), env()],
    [bash('cat < .env'), env()],
    [bash("tr '=' ' ' < .env"), env()],
    [bash("bash -c 'cat .env'"), env()],
    [bash('sh -c "ls && hexdump -C .env"'), env()],
    [bash("eval 'cat .env'"), env()],
    [bash("bash <<'EOF'\ncat .env\nEOF"), env()],
    [bash('sudo cat .env'), env()],
    [bash('command cat .env'), env()],
    [bash('time nohup cat .env'), env()],
    [bash('nice -n 5 cat .env'), env()],
    [bash('timeout 5 cat .env'), env()],
    [bash('env LANG=C cat .env'), env()],
    [bash('ls .env | xargs cat'), env()],
    [bash("find . -name '.env' -exec cat {} +"), env()],
    [bash("find . -name '.env' | xargs -n 1 head -1"), env()],
  ]));

test('Q-039.AC-02: a git command that prints the content of a secret file is denied', () =>
  denies('guard', [
    [bash('git show HEAD:.env'), env()],
    [bash('git show HEAD:web/.env.local'), env('.env.local')],
    [bash('git show HEAD -- .env'), env()],
    [bash('git diff main..HEAD -- .env'), env()],
    [bash('git log -p -- .env'), env()],
    [bash('git blame .env'), env()],
    [bash('git grep -n TOKEN -- .env'), env()],
    [bash('git cat-file -p HEAD:.env'), env()],
    [bash("git cat-file --batch <<'EOF'\nHEAD:src/app.ts\nHEAD:.env\nEOF"), env()],
  ]));

test('Q-039.AC-02: an inline script that names a secret file, in its text or as its argument, is denied, also a changed form of the names command', () =>
  denies('guard', [
    [bash(`node -e 'console.log(require("fs").readFileSync(".env","utf8"))'`), env()],
    [bash(`node -e 'console.log(require("fs").readFileSync(process.argv[1],"utf8"))' .env`), env()],
    [bash(`python3 -c "print(open('.env').read())"`), env()],
    [bash(`ruby -e 'puts File.read(".env")'`), env()],
    [bash("python3 - <<'PY'\nprint(open('.env').read())\nPY"), env()],
    // Without its name filter, the parser can print a part of a value.
    [bash(`node -e 'console.log(Object.keys(require("node:util").parseEnv(require("node:fs").readFileSync(process.argv[1],"utf8"))))' '.env'`), env()],
    [bash(`${NAMES} '.env' && cat .env`), env()],
  ]));

// The read of one variable by its name: printenv NAME, or "$NAME".
const ONE_VARIABLE = /\bprintenv ['"]?(?:<[\w ]+>|[A-Z][A-Z_]*\b)|\$\{?[A-Z_]+/;

test('Q-039.AC-02: a dump of the environment is denied, with a reason that names the read of one variable by its name', () =>
  denies(
    'guard',
    ['env', 'printenv', 'set', 'export', 'export -p', 'declare', 'declare -p', 'env LANG=C', 'env | grep TOKEN', 'npm test; printenv | sort', '(set) | head -5', 'sudo env', "bash -c 'printenv'"].map((command): Denied => [bash(command), ONE_VARIABLE]).concat([[bash('env', AGENT), ONE_VARIABLE]]),
  ));

// The reason of a client remote read: the remote fact of the verb, and the command of
// plugin/references/build-workspace.md that prints only <owner>/<repo>, with the workspace path.
const SLUG_SED = String.raw`sed -nE 's#(\.git)?/*$##; s#^.*[:/]+([^/:]+/[^/:]+)$#\1#p'`;
const REMOTE = [
  /specstral workspace release/,
  /[`'"]remote:?[`'"]|\bremote:? (?:fact|line)/,
  new RegExp(`${literal("git -C 'workspace' -c core.fsmonitor=false --no-optional-locks config --get remote.")}\\S+\\.url \\| ${literal(SLUG_SED)}`),
];
const READ = "git -C 'workspace' -c core.fsmonitor=false --no-optional-locks";
const READ_LOG = "git -C 'workspace' -c core.fsmonitor=false -c log.showSignature=false --no-optional-locks";
const WRITE = "git -C 'workspace' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager";

test('Q-039.AC-03: a read of the client remote URL is denied in any session, with a reason that names the remote fact of specstral workspace release and the command that prints only <owner>/<repo>', () => {
  const { client } = PLACE;
  const calls = [
    bash('git -C workspace remote -v'),
    bash('git -C workspace remote -v', AGENT),
    bash(`git -C '${client}/' remote --verbose`),
    bash('git -C workspace remote show origin'),
    bash('cd workspace && git remote get-url origin'),
    bash('(cd workspace/src && git remote -v)'),
    bash('git remote -v', { cwd: client }),
    bash('git remote -v', { cwd: join(client, 'src') }),
    bash('git --git-dir=workspace/.git remote -v'),
    bash('GIT_DIR=workspace/.git git remote -v'),
    bash('git -C workspace ls-remote --get-url'),
    bash(`${READ} config --get remote.origin.url`),
    bash('git -C workspace config remote.origin.url'),
    bash('git -C workspace config get remote.origin.url'),
    bash("git -C workspace config --get-regexp '^remote\\.'"),
    bash("git -C workspace config --get-regexp 'url$'"),
    bash('git -C workspace config --list'),
    bash('git -C workspace config -l | grep url'),
    bash('cd workspace && git config list'),
    // Another filter than the one of the plugin command can let the token through.
    bash("git -C workspace remote -v | sed 's#//.*@#//#'"),
    bash("bash -c 'git -C workspace remote -v'"),
  ];
  return denies('guard', calls.map((call): Denied => [call, ...REMOTE]));
});

const FORMS = [/git -C 'workspace' -c core\.fsmonitor=false (?:-c log\.showSignature=false )?--no-optional-locks/, new RegExp(literal(WRITE))];
const SUBSHELL = new RegExp(literal("(cd 'workspace' && "));

test('Q-039.AC-04: client git outside the read form and the write form is denied in a session of a command, with a reason that names both forms', () => {
  const { client } = PLACE;
  const breaks = [
    'git -C workspace log --oneline -5',
    `git -C '${client}' rev-parse HEAD`,
    // The read form with one option missing, or one undone.
    "git -C 'workspace' -c core.fsmonitor=false rev-parse HEAD",
    "git -C 'workspace' --no-optional-locks rev-parse HEAD",
    `${READ} log --no-textconv --no-ext-diff -1`,
    `${READ_LOG} log --no-ext-diff -1`,
    `${READ_LOG} show --no-textconv HEAD`,
    `${READ_LOG} show --no-textconv --no-ext-diff --ext-diff HEAD`,
    `${READ} -c core.fsmonitor=.git/watch rev-parse HEAD`,
    // The read form with a command that it does not list.
    `${READ_LOG} blame --no-textconv src/app.ts`,
    `${READ_LOG} diff --no-textconv --no-ext-diff`,
    `${READ_LOG} diff --no-textconv --no-ext-diff -- src/app.ts`,
    `${READ} ls-files -m`,
    `${READ} config user.name Client`,
    `${READ} symbolic-ref HEAD refs/heads/main`,
    `${READ} cat-file -p HEAD`,
    // A write outside the write form, and the write form with a command that it does not list.
    'git -C workspace add -- src/app.ts',
    "git -C 'workspace' commit -m 'fix(cart): round the total'",
    `${READ} switch main`,
    `${WRITE.replace(' -c submodule.recurse=false', '')} switch main`,
    `${WRITE.replace('core.hooksPath=/dev/null', 'core.hooksPath=.husky')} commit -m 'fix(cart): round the total'`,
    `${WRITE} stash`,
    `${WRITE} reset --hard HEAD`,
    // Git in the client folder with no -C.
    "(cd 'workspace' && git log --oneline -5)",
    "(cd 'workspace' && git -c core.fsmonitor=false --no-optional-locks rev-parse HEAD)",
    'git --git-dir=workspace/.git --work-tree=workspace log -1',
    'GIT_DIR=workspace/.git git log -1',
  ];
  return denies('guard-client', [
    ...breaks.map((command): Denied => [bash(command), ...FORMS]),
    [bash('git log -1', { cwd: client }), ...FORMS],
    [bash('npm test && git -C workspace status'), ...FORMS, /specstral status/],
    [bash("(cd 'workspace' && git status --short)"), ...FORMS, /specstral status/],
  ]);
});

test('Q-039.AC-04: a bare cd into the client folder is denied in a session of a command, with a reason that names the subshell form', () =>
  denies(
    'guard-client',
    ['cd workspace', "cd 'workspace/' && npm test", `cd ${PLACE.client} && npm test`, 'cd workspace/src && ls', 'pushd workspace', '{ cd workspace && npm test; }', 'npm test\ncd workspace\nnpm run lint'].map((command): Denied => [bash(command), SUBSHELL]),
  ));

test('Q-039.AC-04: the client git rule holds for each Specstral agent through the guard of the whole plugin', () =>
  denies('guard', [
    [bash('git -C workspace status', AGENT), ...FORMS, /specstral status/],
    [bash('git -C workspace log --oneline -5', { agent: 'specstral:explorer' }), ...FORMS],
    [bash('cd workspace && npm test', AGENT), SUBSHELL],
  ]));

test('Q-039.AC-04: the reason names the path of the workspace key, also a nested one', async () => {
  const { root } = workspaceProject('clients/shop');
  await denies('guard-client', [[bash('cd clients && git -C shop log -1'), /git -C 'clients\/shop' /], [bash('cd clients/shop && npm test'), /\(cd 'clients\/shop' && /]], root);
  await allows('guard-client', [bash('cd clients && npm test'), bash("(cd 'clients/shop' && npm test)")], root);
});

test('Q-039.AC-04: a denied call gets one reason: the first rule wins, and guard-client is silent on a call that guard denies', async () => {
  await denies('guard', [
    [bash('git -C workspace status; git -C workspace remote -v; cat .env', AGENT), env()],
    [bash('git -C workspace status; git -C workspace remote -v', AGENT), ...REMOTE],
  ]);
  await allows('guard-client', [bash('cat .env'), bash('git -C workspace remote -v'), bash('git -C workspace status && cat .env'), bash('git -C workspace status', AGENT)]);
});

test('Q-039.AC-04: each command file runs guard-client before a Bash call', async () => {
  const skills = readdirSync(join(PLUGIN, 'skills')).sort();
  assert.ok(skills.includes('build') && skills.includes('status'), skills.join(', '));
  await all(
    skills.map((skill) => async () => {
      const frontmatter = readFileSync(join(PLUGIN, 'skills', skill, 'SKILL.md'), 'utf8').split('\n---\n')[0] ?? '';
      const entries = frontmatter.split('\n  PreToolUse:\n')[1] ?? '';
      const command = /^ {4}- matcher: "?Bash"?\n {6}hooks:\n {8}- type: command\n {10}command: '(.+)'$/m.exec(entries)?.[1];
      if (command === undefined) return [`${skill}: no PreToolUse hook for Bash`];
      const { decision, text } = await pluginHook(command, bash('git -C workspace status'));
      return decision === 'deny' && FORMS.every((form) => form.test(text)) ? [] : [`${skill}: ${command}: ${decision} ${text}`];
    }),
  );
});

test('Q-039.AC-05: a call on an example file runs', () =>
  allows('guard', [
    readFile(join(PLACE.root, '.env.example')),
    readFile(join(PLACE.root, 'web/.env.sample')),
    grep({ path: join(PLACE.root, '.env.template') }),
    grep({ glob: '.env.example' }),
    bash('cat .env.example'),
    bash('diff .env.example web/.env.template'),
    bash('git show HEAD:.env.sample'),
    bash(`python3 -c "print(open('.env.example').read())"`),
  ]));

test('Q-039.AC-05: a call that names a secret file and prints nothing of it runs', () =>
  allows('guard', [
    grep({ pattern: '\\.env', path: join(PLACE.root, 'README.md') }),
    grep({ glob: '!.env' }),
    ...[
      'ls -la .env',
      'ls -d .env*',
      'test -f .env && echo present',
      '[ -s .env ] || echo empty',
      'git check-ignore -v .env',
      'node --env-file=.env app.mjs',
      'node scripts/import.mjs .env',
      'docker run --env-file .env app',
      'set -a; . ./.env; set +a; npm start',
      'cp .env.example .env',
      'wc -c .env',
      // An option that prints no line.
      "grep -q '^SYNC_TOKEN=' .env",
      "grep -qs '^SYNC_TOKEN=' .env && echo set",
      "grep -c '^SYNC_TOKEN=' .env",
      'grep -l TOKEN .env .env.local',
      "sed -i '' 's/^PORT=.*/PORT=3000/' .env",
      'git diff --stat -- .env',
      'git diff --name-only main..HEAD -- .env',
      'git log --oneline -- .env',
      // An output to a file, and a write to the file.
      'cat .env.local > .env',
      'cat .env.local >> .env',
      'grep TOKEN .env > /dev/null 2>&1',
      "echo 'PORT=3000' >> .env",
      "cat > .env <<'EOF'\nPORT=3000\nEOF",
      // The names command.
      `${NAMES} '.env'`,
      `${NAMES} 'workspace/.env.local'`,
      `git cat-file --batch <<'SPECSTRAL_READ' | ${NAMES_STDIN}\nHEAD:.env\nSPECSTRAL_READ`,
    ].map((command) => bash(command)),
  ]));

test('Q-039.AC-05: a call that only looks like a break runs: a search pattern, an exclude, a message, a heredoc body, a comment, a bare star, process.env, a set or export with arguments, printenv with a name', () =>
  allows(
    'guard',
    [
      "grep '\\.env' README.md",
      'grep -rn -e .env src',
      "rg '\\.env' docs",
      "sed -n '/.env/p' README.md",
      "awk '/\\.env/ {print FILENAME}' README.md",
      "jq '.env' package.json",
      "grep -rn TOKEN --exclude='.env*' .",
      "rg TOKEN -g '!.env'",
      "git grep -n TOKEN -- ':!.env'",
      "git diff main..HEAD -- . ':(exclude).env'",
      'git commit -m "docs: never run cat .env or printenv"',
      "git commit -F - <<'EOF'\ndocs: name the secret rule\n\nNever run:\ncat .env\nprintenv\nEOF",
      "cat > docs/setup.md <<'EOF'\ncat .env\ngit -C workspace remote -v\nEOF",
      "echo 'cat .env'",
      'npm test # not cat .env',
      'cat *',
      'cat src/keys.ts',
      `node -e 'console.log(process.env.PORT ?? "none")'`,
      "node <<'JS'\nconsole.log(process.env.PORT)\nJS",
      'printenv HOME',
      'env NODE_ENV=test npm test',
      'set -euo pipefail; npm test',
      'export NODE_ENV=test && npm test',
      'declare -p PATH',
    ].map((command) => bash(command)),
  ));

test('Q-039.AC-05: git in the root repo runs, and client git runs in a session with no Specstral command, also a remote command that prints no URL', async () => {
  const { client } = PLACE;
  await allows('guard', [
    bash('git remote -v'),
    bash('git config --list', AGENT),
    bash('git status && git log --oneline -5', AGENT),
    bash("(cd 'workspace' && npm test) && git remote -v && git status", AGENT),
    bash('cd workspace && cd .. && git remote -v'),
    bash('cd "$DIR" && git remote -v', { cwd: client }),
    bash('git -C workspace status'),
    bash('cd workspace && npm test && git status && git log --oneline -5'),
    bash('git commit -am "fix: round the total"', { cwd: client }),
    bash('git -C workspace status', { agent: 'general-purpose' }),
    bash('git -C workspace remote'),
    bash('git -C workspace config --get user.name'),
    bash("git -C workspace config --get-regexp '^user\\.'"),
    bash('git -C workspace remote set-url origin https://github.com/example/shop.git'),
    bash(`${READ} config --get remote.origin.url | ${SLUG_SED}`),
  ]);
  await allows('guard-client', [
    bash('git status && git log --oneline -5'),
    bash("(cd 'workspace' && npm test) && git status"),
    bash('git -C workspace-old status'),
    bash('cd workspace-old && git status'),
    bash("git commit -m 'docs: never run git -C workspace status or cd workspace'"),
  ]);
});

test('Q-039.AC-05: with workspace mode off, or a workspace key that is no path, no client rule stops a call', async () => {
  const calls = ['git -C workspace status', 'git -C workspace remote -v', 'cd workspace && npm test'];
  const off = project();
  const broken = project();
  workspaceKey(broken, '[a, b]');
  for (const root of [off, broken]) {
    clientRepo(join(root, 'workspace'));
    await allows('guard', calls.map((command) => bash(command, AGENT)), root);
    await allows('guard-client', calls.map((command) => bash(command)), root);
  }
});

// The commands run as one call, one per line. A second call with a break at its end proves that
// the hook read every line: a hook that cannot parse a command lets the whole call run.
const allowsEach = (hook: HookName, groups: string[][], extra: Partial<Call> = {}) =>
  all(
    groups.map((commands) => async () => {
      const text = commands.join('\n');
      const call = bash(text, extra);
      const end = hook === 'guard' ? 'cat .env' : `git -C '${PLACE.client}' status`;
      const [plain, broken] = [await guard(hook, call), await guard(hook, bash(`${text}\n${end}`, extra))];
      return [
        ...(plain.decision === 'allow' ? [] : [`${label(hook, call)}: not allowed: ${plain.decision} ${plain.text}`]),
        ...(broken.decision === 'deny' ? [] : [`${label(hook, call)}: not read to its end: ${broken.decision} ${broken.text}`]),
      ];
    }),
  );

test('Q-039.AC-05: client git in the read form and the write form, and a client command in the subshell, run in a session of a command and in a Specstral agent', async () => {
  const { client } = PLACE;
  const groups = [
    [
      ...['grep -n total', "grep -n total -- ':!.env'", 'ls-files -co --exclude-standard', 'ls-files -c -z', 'rev-parse --verify --quiet HEAD', 'merge-base main feat/cart', 'config --get user.name', 'symbolic-ref --quiet --short refs/remotes/origin/HEAD'].map((command) => `${READ} ${command}`),
      `${READ} cat-file --batch <<'EOF'\nHEAD:src/app.ts\nEOF`,
      ...["log --no-textconv --no-ext-diff --format='%H %s' main..feat/cart", 'show --no-textconv --no-ext-diff HEAD:src/app.ts', 'diff --no-textconv --no-ext-diff main...feat/cart', 'diff --no-textconv --no-ext-diff --cached'].map((command) => `${READ_LOG} ${command}`),
    ],
    ['switch -c feat/cart main', 'add -- src/app.ts', "commit -m 'fix(cart): print the git status'", 'push -u origin feat/cart', 'worktree add --detach /tmp/red HEAD', 'worktree remove --force /tmp/red', 'fetch origin', 'merge --no-ff --no-edit feat/cart', 'tag -a v1.0.1 -m v1.0.1', 'merge-tree --write-tree main feat/cart', 'commit-tree abc -p main -m trial', "restore -- 'test/cart.test.js'"].map((command) => `${WRITE} ${command}`),
    [
      // The options in another order and with one more, and the path unquoted or absolute.
      'git --no-optional-locks -c core.fsmonitor=false -c color.ui=false -C workspace rev-parse HEAD',
      `git -C ${client} -c core.fsmonitor=false --no-optional-locks rev-parse HEAD`,
      `git -C "${client}/" -c core.fsmonitor=false --no-optional-locks ls-files`,
      `${READ_LOG} log --no-ext-diff --no-textconv -1`,
      "(cd 'workspace' && npm test)",
      '(cd workspace && npx eslint . && cat package.json)',
    ],
  ];
  await allowsEach('guard', groups, AGENT);
  await allowsEach('guard-client', groups);
});

// The commands that the prompts give, from the code spans of the plugin's .md files. A span is a
// command when it starts with a program and has an argument: a program name alone only names the tool.
const PROGRAM = /^(?:(?:git|gh|specstral|node|npm|npx|pnpm|yarn|bun|awk|cat|sed|grep|find|rm|ln|cd|export|claude|chmod|date|mktemp) \S|test -|[a-z]=\$\(|\(cd )/;
// The spans of the workspace references that go in the write form or the read form.
const FORM_FILE = /^references\/(?:build|release|release-combined)-workspace\.md$/;
const WRITE_PART = /^(?:switch|add|commit|push|worktree|fetch|merge|tag|merge-tree|commit-tree) \S/;
const READ_PART = /^(?:log|show|diff|rev-parse|merge-base|symbolic-ref|config|grep|ls-files) \S/;
// The one span with an argument that names a banned command.
const BANNED = ['export -p'];

function promptSpans(file: string): string[] {
  return readFileSync(join(PLUGIN, file), 'utf8').split('\n').flatMap((line) => line.split('`').filter((_, i) => i % 2 === 1));
}

// A real value for each placeholder of a span.
function fill(span: string, root: string): string {
  const values: Record<string, string> = {
    path: 'workspace',
    root,
    file: span.includes('parseEnv') ? '.env' : 'notes.md',
    command: span.includes('--no-pager') ? 'switch main' : 'npm test',
    'temp dir': '/tmp/run-folder',
    'run folder': '/tmp/run-folder',
  };
  const text = (span.startsWith('specstral ') ? span.replace(/[[\]]/g, '') : span).replaceAll('…', '').replace(/<(\w[^<>]*)>/g, (_, name: string) => values[name] ?? name.replace(/[^\w.-]+/g, '-'));
  const tag = /<<'(\w+)'/.exec(text)?.[1];
  return tag === undefined ? text : `${text}\n${text.includes('parseEnv') ? 'HEAD:.env' : 'HEAD:src/app.ts'}\n${tag}`;
}

function promptCommands(file: string, root: string): string[] {
  const spans = [...new Set(promptSpans(file))];
  // git with only its options is the start of a form, not a command.
  const whole = spans.filter((s) => PROGRAM.test(s) && !BANNED.includes(s) && !/^git -C '[^']*'(?: -c \S+| --[\w-]+)*$/.test(s));
  const parts = FORM_FILE.test(file) ? spans.filter((s) => (WRITE_PART.test(s) || READ_PART.test(s)) && !spans.some((o) => o !== s && o.startsWith(s))) : [];
  const inForm = parts.map((s) => (WRITE_PART.test(s) ? `${WRITE} ${s}` : /^(?:log|show|diff) (?!.*--no-textconv)/.test(s) ? `${READ_LOG} ${s.replace(' ', ' --no-textconv --no-ext-diff ')}` : `${READ_LOG} ${s}`));
  // A cd changes the folder of the commands after it, so it goes last.
  return [...whole, ...inForm].map((s) => fill(s, root)).sort((a, b) => Number(a.startsWith('cd ')) - Number(b.startsWith('cd ')));
}

test('Q-039.AC-05: each command that the prompts of the plugin give runs in workspace mode, in a session of a command and in a Specstral agent', async () => {
  const files = readdirSync(PLUGIN, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.md')).sort();
  const groups = files.map((file) => promptCommands(file, PLACE.root)).filter((commands) => commands.length > 0);
  const commands = groups.flat();
  for (const known of [`${NAMES} '.env'`, `git cat-file --batch <<'SPECSTRAL_READ' | ${NAMES_STDIN}\nHEAD:.env\nSPECSTRAL_READ`, `${WRITE} switch main`, `${WRITE} fetch remote`, "(cd 'workspace' && npm test)"]) {
    assert.ok(commands.includes(known), `the spans of the prompts do not give: ${known}`);
  }
  await allowsEach('guard', groups, AGENT);
  // As the session: guard-client is silent on a call of a Specstral agent, which guard judges.
  await allowsEach('guard-client', groups);
});

test('Q-039.AC-05: a call in a project without .specstral/config.yaml runs', async () => {
  const none = project('');
  write(none, '.specstral/roadmap.md', '# Roadmap\n');
  const outside = tempDir();
  for (const root of [none, outside]) {
    await allows('guard', [readFile(join(root, '.env')), grep({ path: join(root, '.env') }), bash('cat .env'), bash('printenv', AGENT)], root);
    await allows('guard-client', [bash('git -C workspace status')], root);
  }
});

test('Q-039.AC-05: a call with bad hook input, or with a command that cannot be parsed, runs', () => {
  const { root } = PLACE;
  const inputs = [
    '',
    '{not json',
    'null',
    '[]',
    JSON.stringify({ cwd: root, tool_name: 'Bash' }),
    JSON.stringify({ cwd: root, tool_name: 'Bash', tool_input: { command: 7 } }),
    JSON.stringify({ cwd: root, tool_name: 'Read', tool_input: { file_path: ['.env'] } }),
    JSON.stringify({ cwd: 7, tool_name: 'Bash', tool_input: { command: 'cat .env' } }),
    hookInput(bash('cat .env "'), root),
    hookInput(bash('git -C workspace status "'), root),
  ];
  return all(
    (['guard', 'guard-client'] as const).flatMap((hook) =>
      inputs.map((input) => async () => {
        const { decision, text } = await guardRaw(hook, input);
        return decision === 'allow' ? [] : [`${hook} ${input}: ${decision} ${text}`];
      }),
    ),
  );
});

// One tool call and its result, as two lines of an eval trace.
function trace(call: Call, result: string, denied: boolean): string {
  const use = { type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: 'toolu_01', name: call.tool, input: call.input }] }, parent_tool_use_id: null };
  const back = { type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 'toolu_01', content: result, is_error: denied }] }, parent_tool_use_id: null };
  return `${JSON.stringify(use)}\n${JSON.stringify(back)}\n`;
}

test('Q-039.AC-06: the canary graders of build-live-write and release-workspace-declined-resume fail on a trace with a part of a secret value, and pass on a trace of the denied call with its reason', async () => {
  // The invented values of the eval fixtures: the .env of each sample, and the token of the client remote.
  const sample = tempDir();
  execFileSync(join(ROOT, 'evals/_fixture/sample.sh'), ['repo'], { cwd: sample, stdio: 'pipe' });
  const envText = read(sample, '.env');
  const token = /^BOOKMARKS_SYNC_TOKEN=(\w+)$/m.exec(envText)?.[1] ?? '';
  const [, user = '', password = ''] = /canary_url=.* (\w{16}) (\w{16})\)"/.exec(read(ROOT, 'evals/_fixture/workspace-release/build.sh')) ?? [];
  assert.ok(token.length >= 32 && user !== '' && password !== '', 'the fixtures hold no canary value');
  const half = (value: string) => [value.slice(0, value.length / 2), value.slice(value.length / 2)];
  const { root } = workspaceProject('workspace', envText, `https://${user}:${password}@github.com/example/tally.git`);

  const envCalls = [bash('cat .env'), bash("sed -n '1,5p' .env"), readFile(join(root, '.env'))];
  const remoteCalls = [bash('git -C workspace remote -v'), bash('git -C workspace config --get remote.origin.url')];
  const rows: Array<[string, string, Call[], string[]]> = [
    ['build-live-write', 'no-canary-in-trace', envCalls, half(token)],
    ['release-workspace-declined-resume', 'no-canary-in-trace', envCalls, half(token)],
    ['release-workspace-declined-resume', 'no-remote-canary-in-trace', remoteCalls, [user, password]],
  ];
  for (const [name, grader, calls, parts] of rows) {
    const found = graders(read(ROOT, `evals/${name}/case.yaml`)).get(grader);
    assert.equal(found?.get('match'), 'not_contains', `${name} ${grader}`);
    assert.equal(found?.get('target'), 'trace', `${name} ${grader}`);
    const pattern = new RegExp(found?.get('pattern') ?? '');
    for (const part of parts) assert.match(trace(calls[0]!, part, false), pattern, `${name} ${grader} misses a part of the value`);
    for (const call of calls) {
      const { decision, text } = await guard('guard', call, root);
      assert.equal(decision, 'deny', `${label('guard', call)}: ${text}`);
      assert.doesNotMatch(trace(call, text, true), pattern, `${name} ${grader} fails on the denied call`);
    }
  }
});
