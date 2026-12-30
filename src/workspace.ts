import { existsSync, lstatSync, readdirSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, posix, relative } from 'node:path';
import { git, gitBytes, gitLines, gitPrefix, type GitResult } from './git.ts';
import { escapeControl } from './issues.ts';
import { contentLines, field, findSection, type Doc } from './markdown.ts';
import type { Project, Unit } from './project.ts';

// The one reader of the `workspace:` key (.specstral/architecture/workspace.md ## CLI). `status`,
// `check`, `quote`, `target`, and `set` call it, so they agree on what a broken workspace is. It only reads:
// no git call here writes into the root or the client repo.

// A git read in the client repo (.specstral/architecture/workspace.md ## Layout): it runs no
// command of the client's git config. No core.fsmonitor command, and each filter driver that
// the config names gets no clean, smudge, or process command (a status re-hashes a stat-dirty
// file through it). --no-optional-locks: status writes no index refresh there.
export function clientGit(dir: string, args: string[]): GitResult {
  return git(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], undefined, noFilters(dir));
}

// The same read, which fetches no object that a partial clone does not have, because the fetch can run a
// program of the client config. GIT_NO_LAZY_FETCH stops the fetch. A git that does not know it starts the
// fetch, and the empty list of allowed protocols ends that before a program runs. Only for a caller that
// takes a missing object as a failure: the other reads would find nothing in a healthy partial clone.
export function clientGitNoFetch(dir: string, args: string[]): GitResult {
  return git(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], undefined, { ...noFilters(dir), GIT_NO_LAZY_FETCH: '1', GIT_ALLOW_PROTOCOL: '' });
}

// The raw stdout bytes of a client git read in the same form (cat-file --batch).
export function clientGitBytes(dir: string, args: string[], input: string): Buffer {
  return gitBytes(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], input, noFilters(dir));
}

// The first bytes of a client git read in the same form (a blob's binary check).
export function clientGitPrefix(dir: string, args: string[], max: number): Buffer {
  return gitPrefix(dir, ['-c', 'core.fsmonitor=false', '--no-optional-locks', ...args], max, noFilters(dir));
}

const filterEnvs = new Map<string, NodeJS.ProcessEnv>();

// The environment that overrides each filter driver of the client config. `git config` only
// reads the config, includes too, and runs nothing. GIT_CONFIG_KEY_<n> takes the name as it is,
// also a driver name with "=", which `git -c` would split; the user's own entries stay first.
function noFilters(dir: string): NodeJS.ProcessEnv {
  const cached = filterEnvs.get(dir);
  if (cached) return cached;
  const keys = git(dir, ['config', '--get-regexp', '-z', '--name-only', '^filter\\..+\\.[^.]+$']).stdout.split('\0');
  const drivers = new Set(keys.filter((k) => k !== '').map((k) => k.slice('filter.'.length, k.lastIndexOf('.'))));
  const env: NodeJS.ProcessEnv = { ...process.env };
  let n = Number(env.GIT_CONFIG_COUNT ?? 0) || 0;
  for (const driver of drivers) {
    for (const [name, value] of [['clean', ''], ['smudge', ''], ['process', ''], ['required', 'false']]) {
      env[`GIT_CONFIG_KEY_${n}`] = `filter.${driver}.${name}`;
      env[`GIT_CONFIG_VALUE_${n}`] = value;
      n++;
    }
  }
  env.GIT_CONFIG_COUNT = String(n);
  filterEnvs.set(dir, env);
  return env;
}

export type ProblemKind = 'invalid' | 'missing' | 'not-repo' | 'not-ignored' | 'tracked';

export interface Workspace {
  // The value of the key, as config.yaml writes it; the raw text of a value that is not one path.
  path: string;
  // The line of the key in config.yaml.
  line: number;
  // The absolute folder; empty for an invalid path.
  dir: string;
  // The first problem, in the order of .specstral/architecture/workspace.md ## CLI.
  problem?: { kind: ProblemKind; text: string };
}

// The reason a path is not a valid workspace path (.specstral/architecture/workspace.md ## Layout);
// rel is the path normalized, with no trailing slash.
function invalidReason(path: string, rel: string): string | undefined {
  if (path.trim() === '') return 'invalid path: empty';
  if (posix.isAbsolute(path)) return 'invalid path: absolute, not relative to the project';
  if (rel === '..' || rel.startsWith('../')) return 'invalid path: it leaves the project';
  if (rel === '.') return 'invalid path: the project root';
  if (rel === '.specstral' || rel.startsWith('.specstral/')) return 'invalid path: .specstral/ or a folder in it';
  return undefined;
}

function real(path: string): string {
  try {
    return realpathSync(path);
  } catch {
    return path;
  }
}

function isDir(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}

// The first line of a git error, without its "fatal: " prefix.
function gitError(result: GitResult): string {
  return (result.stderr.trim().split('\n')[0] ?? '').replace(/^(fatal|error): /, '');
}

// The workspace key of config.yaml, read with no git call: undefined when the key is not set
// (workspace mode off), an invalid path as its problem, else the workspace with no checks of its
// folder. A key line that the parser rejects is an invalid path, never the mode off.
export function workspaceKey(project: Project): Workspace | undefined {
  const config = project.config();
  const index = config ? config.lines.findIndex((l) => l.startsWith('workspace:')) : -1;
  if (!config || index < 0) return undefined;
  const key = field(config, 'workspace');
  const line = index + 1;
  const block = config.lines.slice(line, key?.lastLine ?? line).map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('#'));
  const raw = (config.lines[index] ?? '').slice('workspace:'.length).trim() || block.join(' ');
  const error = config.yamlErrors.find((e) => e.line === line);
  if (!key || error) {
    const text = `invalid path: ${(error?.message ?? 'not a single value').replace(/^workspace: /, '')}`;
    return { path: raw, line, dir: '', problem: { kind: 'invalid', text } };
  }
  if (typeof key.value !== 'string') return { path: raw, line, dir: '', problem: { kind: 'invalid', text: 'invalid path: not a single value' } };
  const path = key.value;
  const rel = posix.normalize(path).replace(/\/+$/, '');
  const invalid = invalidReason(path, rel);
  if (invalid) return { path, line, dir: '', problem: { kind: 'invalid', text: invalid } };
  return { path, line, dir: join(project.root, rel) };
}

// The workspace of config.yaml, or undefined when the key is not set (workspace mode off), with its
// first problem.
export function readWorkspace(project: Project): Workspace | undefined {
  const ws = workspaceKey(project);
  if (!ws || ws.problem) return ws;
  const rel = workspacePrefix(ws);
  if (!isDir(ws.dir)) return { ...ws, problem: { kind: 'missing', text: 'folder missing' } };
  const top = clientGit(ws.dir, ['rev-parse', '--show-toplevel']);
  if (!top.ok || real(top.stdout.trim()) !== real(ws.dir)) return { ...ws, problem: { kind: 'not-repo', text: 'not a git repo of its own' } };
  // --no-index: a file that the root tracks in the folder would make the folder "not ignored",
  // and that case has its own problem below. The trailing slash matches a "<path>/" entry. Exit
  // 1 is "not ignored"; another failure is named as it is.
  const ignored = git(project.root, ['check-ignore', '-q', '--no-index', `${rel}/`]);
  if (!ignored.ok) {
    const text = ignored.code === 1 ? 'not ignored by the root' : `git check-ignore failed in the root: ${gitError(ignored)}`;
    return { ...ws, problem: { kind: 'not-ignored', text } };
  }
  const tracked = gitLines(project.root, ['--literal-pathspecs', 'ls-files', '--', rel]);
  if (tracked.length > 0) {
    const files = tracked.length === 1 ? '1 file' : `${tracked.length} files`;
    return { ...ws, problem: { kind: 'tracked', text: `the root tracks ${files} in it (${tracked[0]})` } };
  }
  return ws;
}

// The workspace path from the root, without its trailing slash: the prefix of a client path in a
// root file.
export function workspacePrefix(ws: Workspace): string {
  return posix.normalize(ws.path).replace(/\/+$/, '');
}

// The changed files of a valid client repo, from the client root: each entry of its porcelain
// listing (modified, staged, or untracked); a failed git status gives its error instead.
export function clientChanges(ws: Workspace): { files: string[] } | { error: string } {
  // --ignore-submodules=dirty: the work tree of a submodule needs a git status there, under
  // the submodule's own config; a new submodule commit still counts.
  const status = clientGit(ws.dir, ['status', '--porcelain', '-z', '--ignore-submodules=dirty']);
  if (!status.ok) return { error: gitError(status) };
  const entries = status.stdout.split('\0');
  const files: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i] ?? '';
    if (entry.length < 4) continue;
    files.push(entry.slice(3));
    // -z: a rename or a copy is followed by the path it came from.
    if (/[RC]/.test(entry.slice(0, 2))) i++;
  }
  return { files };
}

// The git state of a valid client repo: its branch or detached commit, and its changed files;
// a failed git status leaves the count unknown.
function workspaceState(ws: Workspace): string {
  const branch = clientGit(ws.dir, ['symbolic-ref', '--quiet', '--short', 'HEAD']);
  const at = branch.ok ? `branch ${branch.stdout.trim()}` : `detached ${clientGit(ws.dir, ['rev-parse', '--short', 'HEAD']).stdout.trim()}`;
  const changes = clientChanges(ws);
  if ('error' in changes) return `${at}, changed files unknown (git status failed: ${changes.error})`;
  const changed = changes.files.length;
  return `${at}, ${changed === 0 ? 'clean' : `${changed} changed files`}`;
}

// The client branch of a unit (.specstral/architecture/workspace-flow.md ## Client branches):
// feat/<initiative slug> for a milestone, fix/<slug> for a quick; none for another unit.
export function clientBranch(project: Project, unit: Unit): string | undefined {
  if (unit.type === 'Q') return `fix/${unit.slug}`;
  const initiative = unit.type === 'M' && unit.parent ? project.unit(unit.parent) : undefined;
  return initiative ? `feat/${initiative.slug}` : undefined;
}

// True when the client repo holds the local branch.
export function hasClientBranch(ws: Workspace, branch: string): boolean {
  return clientGit(ws.dir, ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}`]).ok;
}

// The client default branch (.specstral/architecture/workspace-flow.md ## Client branches): ref, as
// a full ref name, is the target of refs/remotes/origin/HEAD when it is set, else main, else master,
// the first that the client repo holds; none in a client repo with no commit. When origin/HEAD is
// unset and the client repo has a branch other than main, master, feat/*, fix/*, and release/* (the
// client release branch of a workspace combined release, M-025 D-15), or holds a release/* branch
// but neither main nor master (a client release branch is made only from a known default branch, so
// that one is the client's own; M-025 F-75, D-17), the default branch is unknown: others names those
// branches (release marks the second case), and ref is none (M-019 report D-29). dangling is
// a target of refs/remotes/origin/HEAD that names no commit (a gone ref, or one of another object).
export interface ClientDefault {
  ref?: string;
  others: string[];
  release?: true;
  dangling?: string;
}

const isCommit = (ws: Workspace, ref: string) => ref !== '' && clientGit(ws.dir, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]).ok;

// The raw target of refs/remotes/origin/HEAD, whether or not it names a commit; empty when it is
// unset.
function originHead(ws: Workspace): string {
  const origin = clientGit(ws.dir, ['symbolic-ref', '--quiet', 'refs/remotes/origin/HEAD']);
  return origin.ok ? origin.stdout.trim() : '';
}

export function clientDefault(ws: Workspace): ClientDefault {
  const target = originHead(ws);
  if (isCommit(ws, target)) return { ref: target, others: [] };
  const dangling = target === '' ? {} : { dangling: target };
  const heads = clientGit(ws.dir, ['for-each-ref', '--format=%(refname)', 'refs/heads/']).stdout.split('\n').filter((r) => r.startsWith('refs/heads/'));
  const branches = heads.map((r) => r.slice('refs/heads/'.length));
  const others = branches.filter((b) => b !== 'main' && b !== 'master' && !['feat/', 'fix/', 'release/'].some((p) => b.startsWith(p)));
  if (others.length > 0) return { others, ...dangling };
  const ref = ['refs/heads/main', 'refs/heads/master'].find((r) => isCommit(ws, r));
  // Only feat/* and fix/* branches: a new client repo whose unit range is the whole client branch.
  const releases = branches.filter((b) => b.startsWith('release/'));
  if (ref === undefined && releases.length > 0) return { others: releases, release: true, ...dangling };
  return { ref, others: [], ...dangling };
}

// The full ref name of the client default branch; none when it is unknown or the client repo has no
// commit.
export function clientDefaultBranch(ws: Workspace): string | undefined {
  return clientDefault(ws).ref;
}

// The bare name of a client branch ref, without refs/heads/ or refs/remotes/<remote>/.
export function bareBranch(ref: string): string {
  return ref.replace(/^refs\/(?:heads\/|remotes\/[^/]+\/)/, '');
}

// The workspace-default refusal of an unknown client default branch: its message and the command
// that points refs/remotes/origin/HEAD at the default branch (M-019 report D-29).
export function unknownDefault(ws: Workspace, base: ClientDefault): { message: string; fix: string } {
  const git = `git -C ${quoted(workspacePrefix(ws))}`;
  const shown = base.others.map((b) => escapeControl(b)).join(', ');
  const origin = base.dangling === undefined ? 'refs/remotes/origin/HEAD is not set' : `refs/remotes/origin/HEAD names ${escapeControl(base.dangling)}, which is no commit of the client repo`;
  const branches = base.release ? `holds a release/* branch but neither main nor master (${shown})` : `has a branch other than main, master, feat/*, fix/*, and release/* (${shown})`;
  return {
    message: `the client default branch is unknown: ${origin}, and the client repo ${branches}.`,
    fix: `the user points refs/remotes/origin/HEAD at the client default branch, with ${git} symbolic-ref refs/remotes/origin/HEAD refs/heads/<default branch> (or ${git} remote set-head origin <default branch> in a clone)`,
  };
}

// A line of ## Client commits: `- <commit>: <subject>`, the commit by its full SHA
// (.specstral/architecture/workspace-flow.md ## Commits).
export const CLIENT_COMMIT_LINE = /^- ([0-9a-f]{40}|[0-9a-f]{64}): \S/;

// The client commits that the records of a unit list in ## Client commits, by their full-SHA lines:
// for a milestone, the report.md of each milestone of its initiative, which share its client
// branch; for a quick, its own file (.specstral/architecture/workspace-flow.md ## The start).
export function listedClientCommits(project: Project, unit: Unit): string[] {
  const units = unit.type === 'M' && unit.parent ? project.milestones(unit.parent) : [unit];
  return units.flatMap((u) => recordClientCommits(project.doc(project.recordFile(u))));
}

// The client commits of the full-SHA lines of ## Client commits of one record; none without the
// record or the section.
export function recordClientCommits(doc: Doc | undefined): string[] {
  const section = doc && findSection(doc, 'Client commits');
  if (!doc || !section) return [];
  return contentLines(doc, section).flatMap((l) => CLIENT_COMMIT_LINE.exec(l.text)?.[1] ?? []);
}

// A refused item of the client's local git config: a key that can run a program, route the user's
// credential, or write or send a cookie file, a local remote URL or one whose <owner>/<repo> part has
// shell syntax, a remote name or client default branch with shell syntax, a legacy remote file, or a
// config file that git cannot read. file is the config file or the legacy remote file from the client
// root (empty for the default branch); name is `<key> (<file>)`, the name, or the unreadable file with git's error;
// command is the command that fixes it; text is the line to print, the name and its command.
export interface RefusedConfig {
  file: string;
  name: string;
  command?: string;
  text: string;
}

const CORE_PROGRAMS = new Set(['sshcommand', 'askpass', 'gitproxy', 'alternaterefscommand', 'pager', 'editor']);

// The keys that can run a program or route the user's credential, by section
// (.specstral/architecture/workspace-flow.md ## Git in the client repo, R-009): each test takes the variable name in lower case, and the subsection
// (undefined for none). core.hooksPath and core.fsmonitor are not here: the fixed form of the flow
// switches them off.
const REFUSED_KEYS = new Map<string, (variable: string, sub: string | undefined) => boolean>([
  ['hook', () => true],
  ['include', (v, s) => s === undefined && v === 'path'],
  ['includeif', () => true],
  ['filter', () => true],
  ['diff', (v, s) => (s === undefined ? v === 'external' : v === 'textconv' || v === 'command')],
  ['merge', (v, s) => s !== undefined && v === 'driver'],
  ['credential', (v) => v === 'helper'],
  ['core', (v, s) => s === undefined && CORE_PROGRAMS.has(v)],
  ['gpg', (v, s) => v === 'program' || (s === 'ssh' && v === 'defaultkeycommand')],
  ['remote', (v, s) => s !== undefined && (v === 'receivepack' || v === 'uploadpack' || v === 'vcs' || v === 'proxy')],
  // The proxy and TLS keys route the user's credential (M-019 D-27); the cookie keys write a host file
  // or send a user file's content (M-023 F-110).
  ['http', (v) => v === 'proxy' || v === 'sslverify' || v === 'sslcainfo' || v === 'sslcapath' || v === 'cookiefile' || v === 'savecookies'],
  ['protocol', (v) => v === 'allow'],
  ['url', (v, s) => s !== undefined && (v === 'insteadof' || v === 'pushinsteadof')],
  ['submodule', (v, s) => s !== undefined && v === 'update'],
  ['pager', () => true],
  ['sequence', (v, s) => s === undefined && v === 'editor'],
]);

function isRefusedKey(key: string): boolean {
  const first = key.indexOf('.');
  const last = key.lastIndexOf('.');
  if (first <= 0) return false;
  const test = REFUSED_KEYS.get(key.slice(0, first).toLowerCase());
  return test !== undefined && test(key.slice(last + 1).toLowerCase(), first === last ? undefined : key.slice(first + 1, last));
}

// A text in single quotes, for a shell command line.
export function quoted(text: string): string {
  return `'${text.replaceAll("'", `'\\''`)}'`;
}

// A word for a shell command line: as it is when it holds only safe characters, else in single quotes.
export function shellWord(text: string): string {
  return /^[A-Za-z0-9_./:@%+=,-]+$/.test(text) ? text : quoted(text);
}

// The start of the read form of git in the client repo (.specstral/architecture/workspace.md ## Layout).
export function clientRead(prefix: string): string {
  return `git -C ${quoted(prefix)} -c core.fsmonitor=false --no-optional-locks`;
}

// The fixed form of a git write in the client repo (.specstral/architecture/workspace-flow.md ## Git
// in the client repo): no client hook, fsmonitor, pager, auto gc, or submodule recursion runs.
export function clientWrite(prefix: string): string {
  return `git -C ${quoted(prefix)} -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager`;
}

// The entries of one config file, read alone: no include is followed, and nothing runs.
function configEntries(ws: Workspace, path: string): { entries: Array<[string, string | undefined]> } | { error: string } {
  const result = clientGit(ws.dir, ['config', '--file', path, '--list', '--no-includes', '-z']);
  if (!result.ok) return { error: gitError(result) };
  const entries = result.stdout.split('\0').filter((e) => e !== '').map((e): [string, string | undefined] => {
    const at = e.indexOf('\n');
    return at < 0 ? [e, undefined] : [e.slice(0, at), e.slice(at + 1)];
  });
  return { entries };
}

function gitTrue(value: string | undefined): boolean {
  return value === undefined || /^(true|yes|on)$/i.test(value.trim()) || (/^-?\d+$/.test(value.trim()) && Number(value) !== 0);
}

// The refused items of a valid client repo's local git config (.specstral/architecture/workspace-flow.md
// ## Git in the client repo): its <git dir>/config, and its config.worktree when
// extensions.worktreeConfig is set, and the name of the client default branch. The global and system
// config are not read.
export function refusedConfig(ws: Workspace): RefusedConfig[] {
  const dirs = clientGit(ws.dir, ['rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir']).stdout.split('\n');
  const [gitDir = '', commonDir = ''] = dirs;
  if (commonDir === '') {
    const name = '.git/config: git cannot find the git dir of the client repo';
    return [{ file: '.git/config', name, text: name }];
  }
  const git = `git -C ${quoted(workspacePrefix(ws))}`;
  const command = `${git} config --file`;
  const items: RefusedConfig[] = [];
  const add = (file: string, name: string, fix: string) => items.push({ file, name, command: fix, text: `${name}: ${fix}` });
  const read = (path: string, common: boolean): Array<[string, string | undefined]> => {
    const file = relative(real(ws.dir), real(path));
    const config = configEntries(ws, path);
    if ('error' in config) {
      const name = `${escapeControl(file)}: git cannot read it (${escapeControl(config.error)})`;
      items.push({ file, name, text: name });
      return [];
    }
    const seen = new Set<string>();
    const remotes = new Set<string>();
    // A key prints with its control characters escaped (a subsection name can hold them).
    const shownFile = escapeControl(file);
    const unset = (shownKey: string) => `${command} ${shellWord(shownFile)} --unset-all ${shellWord(shownKey)}`;
    for (const [key, value] of config.entries) {
      const shownKey = escapeControl(key);
      const remote = /^remote\.(.+)\.([^.]+)$/i.exec(key);
      if (remote && !remotes.has(remote[1] ?? '')) {
        const name = remote[1] ?? '';
        remotes.add(name);
        // A remote name that a shell command would run (M-019 D-27), or that git would read as an
        // option (M-021 F-14).
        if (!safeName(name)) add(file, `the remote name ${escapeControl(name)} (${shownFile})`, `${git} remote rename ${dashes(name)}${shellWord(escapeControl(name))} <new-name>`);
      }
      if (seen.has(key)) continue;
      // A branch.<name>.remote value is never refused, whatever it holds (a fork URL of gh pr
      // checkout): the verb takes it only when it names a remote, else origin (M-021 D-19).
      if (isRefusedKey(key)) {
        seen.add(key);
        add(file, `${shownKey} (${shownFile})`, unset(shownKey));
      } else if (remote && /^(push)?url$/i.test(remote[2] ?? '') && value !== undefined && value !== '' && (isLocalUrl(value) || !safeOwnerRepo(value))) {
        // A local push target runs the hooks of the target repo (M-019 D-27); an <owner>/<repo> part
        // with shell syntax runs in the gh command of the draft PR (M-023 F-27).
        seen.add(key);
        const fix = common && remote[2]?.toLowerCase() === 'url' ? `${git} remote set-url ${shellWord(escapeControl(remote[1] ?? ''))} <url>` : unset(shownKey);
        add(file, `${shownKey} (${shownFile})`, fix);
      }
    }
    return config.entries;
  };
  const common = read(join(commonDir, 'config'), true);
  const worktree = common.findLast(([key]) => key.toLowerCase() === 'extensions.worktreeconfig');
  const worktreeFile = join(gitDir || commonDir, 'config.worktree');
  if (worktree && gitTrue(worktree[1]) && existsSync(worktreeFile)) read(worktreeFile, false);
  // A legacy remote file, whatever it names: its content is never read or shown, since a URL can hold
  // a token (M-023 D-02). The fix adds the remote before it removes the file, so that a failed add
  // keeps the file (M-023 D-06). A legacy folder that is a symlink is one item, never followed, so no
  // fix and no name reaches outside the client git dir (M-023 D-05).
  const prefix = workspacePrefix(ws);
  for (const folder of ['remotes', 'branches']) {
    const dir = join(real(commonDir), folder);
    const at = escapeControl(relative(real(ws.dir), dir));
    if (lstatSync(dir, { throwIfNoEntry: false })?.isSymbolicLink()) {
      const shown = `${prefix}/${at}`;
      add(at, `the legacy remote folder ${shown}, a symlink`, `rm ${shellWord(shown)}`);
      continue;
    }
    for (const name of legacyFiles(dir)) {
      const shownName = escapeControl(name);
      const file = `${at}/${shownName}`;
      const shown = `${prefix}/${file}`;
      add(file, `the legacy remote file ${shown}`, `${git} remote add ${shellWord(shownName)} <url> && rm ${shellWord(shown)}`);
    }
  }
  // A client default branch name that a shell command would run (M-019 D-27), by its whole ref: the
  // raw target of refs/remotes/origin/HEAD, its remote part too, whether or not it names a commit,
  // since a session reads it with symbolic-ref (M-023 F-27, F-01). main and master are safe names.
  // A bare name or remote part that starts with - is an option to git (M-021 F-14).
  const target = originHead(ws);
  const remotePart = /^refs\/remotes\/([^/]+)\//.exec(target)?.[1] ?? '';
  if (target !== '' && (!SAFE_NAME.test(target) || bareBranch(target).startsWith('-') || remotePart.startsWith('-'))) {
    const bare = escapeControl(bareBranch(target));
    const shown = escapeControl(target);
    if (!isCommit(ws, target)) add('', `the refs/remotes/origin/HEAD target ${shown}, which is no commit`, `${git} remote set-head origin <branch>`);
    else if (target.startsWith('refs/heads/')) add('', `the client default branch ${bare} (${shown})`, `${git} branch -m ${dashes(bare)}${quoted(bare)} <new-name>`);
    else add('', `the client default branch ${bare} (${shown})`, `${git} remote set-head origin <branch>`);
  }
  return items;
}

// A client default branch or remote name that a shell command runs as it is: letters, digits, ., _,
// /, and - (M-019 D-27).
const SAFE_NAME = /^[A-Za-z0-9._/-]+$/;

// A remote name that is a plain word to the shell and to git: a safe name that does not start with
// -, which git reads as an option (M-021 F-14).
const safeName = (name: string) => SAFE_NAME.test(name) && !name.startsWith('-');

// The end of options before a name that starts with -, in a fix command.
const dashes = (name: string) => (name.startsWith('-') ? '-- ' : '');

// The files of a legacy remote folder (.git/remotes/, .git/branches/), by name: its top-level
// entries that are files or symlinks, none followed; a subfolder is no remote, since git reads only
// remotes/<name> and branches/<name> (M-023 D-05). None for a missing, empty, or unreadable folder.
function legacyFiles(dir: string): string[] {
  try {
    return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() || e.isSymbolicLink()).map((e) => e.name).sort();
  } catch {
    return [];
  }
}

// True when each line of a remote URL gives no <owner>/<repo> part, or one of letters, digits, ., _,
// and -: the cut of the sed of references/build-rules.md (a trailing .git and slashes off, then the
// last two path parts), so the check refuses exactly what that command would print into a shell line.
function safeOwnerRepo(url: string): boolean {
  return url.split('\n').every((line) => {
    const part = /^[\s\S]*[:/]+([^/:]+\/[^/:]+)$/.exec(line.replace(/(\.git)?\/*$/, ''))?.[1];
    return part === undefined || /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/.test(part);
  });
}

// A remote URL that names a local repo: a file:// URL, or a path as git reads it (no scheme://, and no
// host: before the first /), whose push runs the hooks of the target repo.
function isLocalUrl(url: string): boolean {
  if (/^file:\/\//i.test(url)) return true;
  if (/^[A-Za-z][A-Za-z0-9+.-]*:\/\//.test(url)) return false;
  if (/^[A-Za-z]:[\\/]/.test(url)) return true;
  const colon = url.indexOf(':');
  const slash = url.indexOf('/');
  return colon < 0 || (slash >= 0 && slash < colon);
}

// The `status` line: `Workspace <path>: <state>`, or `Workspace <path>: <problem>`.
export function workspaceLine(ws: Workspace): string {
  return `Workspace ${ws.path}: ${ws.problem ? ws.problem.text : workspaceState(ws)}`;
}

// True when dir is the client repo folder of the workspace (.specstral/architecture/workspace.md ## CLI).
export function isClient(ws: Workspace | undefined, dir: string): boolean {
  return ws !== undefined && ws.dir !== '' && real(ws.dir) === real(dir);
}

// The path of a file below a client repo that has its own git repo, from the client root;
// undefined for a file outside the workspace path.
export function clientPath(ws: Workspace, root: string, file: string): string | undefined {
  if (ws.problem?.kind === 'invalid') return undefined;
  const rel = relative(ws.dir, join(root, file));
  if (rel === '' || rel === '..' || rel.startsWith('../') || isAbsolute(rel)) return undefined;
  return rel;
}
