import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, lstatSync, openSync, readFileSync, readSync } from 'node:fs';
import { isAbsolute, join, posix, relative, resolve, sep } from 'node:path';
import { parse } from '../args.ts';
import { defaultBranch, git, gitBytes, gitPrefix, isRepo, type GitResult } from '../git.ts';
import { refuse, usage } from '../issues.ts';
import { scalar } from '../markdown.ts';
import { Project, findRoot } from '../project.ts';
import { RIGORS } from '../schema.ts';
import { clientGit, clientGitBytes, clientGitPrefix, clientPath, readWorkspace, type Workspace } from '../workspace.ts';
import type { CheckResult } from './check.ts';

// `specstral target [<arg>]` (.specstral/architecture/adhoc-review.md ## Targets and ## Verb output):
// it resolves the target of an ad-hoc review to one fact per line, or refuses with exit 1. It only
// reads: no fetch, no write in either repo, and each client git read goes through the workspace
// reader (.specstral/architecture/workspace.md ## CLI).

// The text that one lens pass reads at most (M-015 D-09).
export const LIMIT = 200_000;
const SLUG_MAX = 50;
export const REVIEWS = '.specstral/.local/reviews';
// The bytes that git's binary check reads: a NUL byte in them makes a file binary.
export const HEAD_BYTES = 8000;

type Kind = 'unit' | 'pr' | 'path' | 'branch' | 'commit' | 'range';

// The repo that a target resolves in: the root, or the client repo of workspace mode.
export interface Repo {
  // `root`, or the workspace path without its trailing slash.
  label: string;
  dir: string;
  // The path of the repo folder from the project root, with a trailing slash; '' for the root.
  prefix: string;
  client: boolean;
  git(args: string[]): GitResult;
  bytes(args: string[], input: string): Buffer;
  // The first max bytes of a git read's stdout, or fewer.
  first(args: string[], max: number): Buffer;
}

interface File {
  path: string;
  chars: number;
}

interface Resolved {
  kind: Kind;
  name: string;
  repo: Repo;
  base?: string;
  head: string;
  // The repo that gh reads, for a PR only (M-015 D-19).
  github?: string;
  rigor?: string;
  intent: string;
  files: File[];
  // The changed secret files of a diff target, or the secret files under a path, and the changed
  // symlinks of a diff target: no lens reads them, and their size does not count (M-015 D-25).
  secrets: string[];
  links: string[];
  // Set when the text is over the limit before every file was read (M-015 F-19): the chars that
  // the files hold at least.
  atLeast?: number;
  // The slug name: the kind and the name, or the unit ID or PR number alone.
  slug: string;
  // A narrower target for a refusal over the size limit.
  narrower: string;
}

// A refusal: the output lines and exit 1.
export class Refusal {
  lines: string[];
  constructor(lines: string[]) {
    this.lines = lines;
  }
}

export function refused(cause: string, next: string): Refusal {
  return new Refusal([`refused: ${cause}`, `Next: ${next}`]);
}

export function rootRepo(root: string): Repo {
  return {
    label: 'root',
    dir: root,
    prefix: '',
    client: false,
    git: (args) => git(root, ['-c', 'log.showSignature=false', ...args]),
    bytes: (args, input) => gitBytes(root, args, input),
    first: (args, max) => gitPrefix(root, args, max),
  };
}

export function clientRepo(ws: Workspace): Repo {
  const label = posix.normalize(ws.path).replace(/\/+$/, '');
  return {
    label,
    dir: ws.dir,
    prefix: `${label}/`,
    client: true,
    git: (args) => clientGit(ws.dir, ['-c', 'log.showSignature=false', ...args]),
    bytes: (args, input) => clientGitBytes(ws.dir, args, input),
    first: (args, max) => clientGitPrefix(ws.dir, args, max),
  };
}

// The full hash of a commit of the repo, or undefined.
export function commitOf(repo: Repo, rev: string): string | undefined {
  if (rev === '' || rev.startsWith('-')) return undefined;
  const result = repo.git(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`]);
  return result.ok ? result.stdout.trim() : undefined;
}

// The ref of a local or remote-tracking branch of that name, or undefined.
function branchRef(repo: Repo, name: string): string | undefined {
  if (name === '' || name.startsWith('-')) return undefined;
  for (const ref of [`refs/heads/${name}`, `refs/remotes/${name}`]) {
    if (commitOf(repo, ref)) return ref;
  }
  return undefined;
}

// The base of a root commit: the empty tree, in the object format of the repo.
function emptyTree(repo: Repo): string {
  const format = repo.git(['rev-parse', '--show-object-format']).stdout.trim();
  return format === 'sha256' ? '6ef19b41225c5369f1c104d45d8d85efa9b057b53b14b4b9b939dd74decc5321' : '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
}

function parentOf(repo: Repo, commit: string): string {
  return commitOf(repo, `${commit}^1`) ?? emptyTree(repo);
}

function mergeBase(repo: Repo, a: string, b: string): string | undefined {
  const result = repo.git(['merge-base', a, b]);
  return result.ok ? result.stdout.trim().split('\n')[0] : undefined;
}

// A secret file (.specstral/architecture/secrets.md ## Rule): no lens reads it, and its size does not count.
const SECRET_NAMES = new Set(['id_rsa', 'id_dsa', 'id_ecdsa', 'id_ed25519', '.npmrc', '.netrc']);
const CLOUD_FOLDERS = new Set(['.aws', '.azure', '.gcloud']);

export function isSecretFile(path: string): boolean {
  const parts = path.split('/');
  const name = parts.at(-1) ?? '';
  if (name.startsWith('.env') && !/^\.env\.(example|sample|template)$/.test(name)) return true;
  if (/\.(pem|key)$/.test(name) || SECRET_NAMES.has(name)) return true;
  return parts.slice(0, -1).some((p, i) => CLOUD_FOLDERS.has(p) || (p === '.config' && parts[i + 1] === 'gcloud'));
}

// A binary file, by git's own rule: a NUL byte in its first 8000 bytes.
export function isBinary(head: Buffer): boolean {
  return head.subarray(0, HEAD_BYTES).includes(0);
}

// A path with a control character (a newline, a tab; C0, DEL, and C1, M-015 F-48) is refused
// (M-015 D-21): the verb prints one fact per line, and such a path would add lines. The cause
// shows it escaped, on one line.
export const CONTROL = /[\x00-\x1f\x7f-\x9f]/;

export function controlRefusal(path: string, next = 'rename the file, or review a narrower path or range without it.'): Refusal {
  const shown = path.replace(/[\x00-\x1f\x7f-\x9f]/g, (c) => `\\x${c.charCodeAt(0).toString(16).padStart(2, '0')}`);
  return refused(`the file path ${shown} holds a control character (a newline or a tab), and the verb prints one fact per line.`, next);
}

// The fewest chars that a text of this many bytes decodes to: each UTF-8 char, and each invalid
// sequence, of up to 3 bytes is at least 1 UTF-16 unit, and a 4-byte char is 2.
export function minChars(bytes: number): number {
  return Math.floor(bytes / 3);
}

// The files that a lens reads, with their chars; atLeast when the count stopped over the limit.
interface Sized {
  files: File[];
  atLeast?: number;
}

// The files that a lens reads, and the secret files and symlinks that it checks only by name.
interface Listed extends Sized {
  secrets: string[];
  links: string[];
}

// The text blobs of the entries, read in bounded steps (M-015 F-19): the sizes first; a small
// blob whole, in batches; of a large one first the bytes of the binary check, and the whole blob
// only when its size alone keeps the total under the limit. The count stops once it is over.
function blobFiles(repo: Repo, entries: { path: string; blob: string }[]): Sized {
  if (entries.length === 0) return { files: [] };
  const checks = repo.bytes(['cat-file', '--batch-check'], entries.map((e) => `${e.blob}\n`).join('')).toString('utf8').split('\n');
  const small: { at: number; path: string; blob: string }[] = [];
  const large: { at: number; path: string; blob: string; size: number }[] = [];
  entries.forEach((e, at) => {
    const [, type = '', size = ''] = (checks[at] ?? '').split(' ');
    if (type !== 'blob') return;
    if (Number(size) <= HEAD_BYTES) small.push({ at, ...e });
    else large.push({ at, ...e, size: Number(size) });
  });
  const found = new Map<number, File>();
  let total = 0;
  const add = (at: number, path: string, content: Buffer) => {
    if (isBinary(content)) return;
    const chars = content.toString('utf8').length;
    found.set(at, { path, chars });
    total += chars;
  };
  const sized = (atLeast?: number): Sized => ({ files: [...found.entries()].sort((a, b) => a[0] - b[0]).map(([, f]) => f), atLeast });
  for (let i = 0; i < small.length; i += 1000) {
    if (total > LIMIT) return sized(total);
    const chunk = small.slice(i, i + 1000);
    const blobs = batchBlobs(repo.bytes(['cat-file', '--batch'], chunk.map((e) => `${e.blob}\n`).join('')));
    chunk.forEach((e, j) => add(e.at, e.path, blobs[j] ?? Buffer.alloc(0)));
  }
  for (const e of large) {
    if (total > LIMIT) return sized(total);
    if (isBinary(repo.first(['cat-file', 'blob', e.blob], HEAD_BYTES))) continue;
    if (total + minChars(e.size) > LIMIT) return sized(total + minChars(e.size));
    add(e.at, e.path, repo.bytes(['cat-file', 'blob', e.blob], ''));
  }
  return sized();
}

// The blobs of a cat-file --batch output, in input order.
function batchBlobs(out: Buffer): Buffer[] {
  const blobs: Buffer[] = [];
  let at = 0;
  while (at < out.length) {
    const end = out.indexOf(10, at);
    if (end < 0) break;
    const header = out.subarray(at, end).toString('utf8').split(' ');
    if (header[1] === 'missing' || header.length < 3) {
      blobs.push(Buffer.alloc(0));
      at = end + 1;
      continue;
    }
    const size = Number(header[2]);
    blobs.push(out.subarray(end + 1, end + 1 + size));
    at = end + 1 + size + 1;
  }
  return blobs;
}

// The changed files of base..head at head: no deleted file, no submodule commit; a changed secret
// file (also a deleted one) and a symlink at head (a lens read would follow it out of the target,
// M-015 F-11) only by name (M-015 D-25). Paths from the project root.
function changedFiles(repo: Repo, base: string, head: string): Listed | Refusal {
  const diff = repo.git(['diff', '--raw', '-z', '--no-renames', '--no-abbrev', '--no-textconv', '--no-ext-diff', base, head, '--']);
  if (!diff.ok) throw refuse('git', `git diff ${base}..${head} failed: ${diff.stderr.trim().split('\n')[0] ?? ''}.`, 'check that both commits are in the repo.');
  const tokens = diff.stdout.split('\0');
  const entries: { path: string; blob: string }[] = [];
  const secrets: string[] = [];
  const links: string[] = [];
  for (let i = 0; i + 1 < tokens.length; i += 2) {
    const [, mode = '', , blob = '', status = ''] = (tokens[i] ?? '').split(' ');
    if (mode === '160000') continue;
    const path = `${repo.prefix}${tokens[i + 1] ?? ''}`;
    const deleted = status.startsWith('D');
    const secret = mode !== '120000' && isSecretFile(path);
    if (deleted && !secret) continue;
    if (CONTROL.test(path)) return controlRefusal(path);
    if (mode === '120000') links.push(path);
    else if (secret) secrets.push(path);
    else entries.push({ path, blob });
  }
  return { ...blobFiles(repo, entries), secrets, links };
}

// The first bytes of a file, for the binary check.
export function fileHead(abs: string): Buffer {
  const fd = openSync(abs, 'r');
  try {
    const buf = Buffer.alloc(HEAD_BYTES);
    return buf.subarray(0, readSync(fd, buf, 0, HEAD_BYTES, 0));
  } finally {
    closeSync(fd);
  }
}

// The names under a path as they are: tracked or not ignored, from the repo root; the secret
// files among them, from the project root. A name with a control character is refused.
export function pathNames(repo: Repo, rel: string): { names: string[]; secrets: string[] } | Refusal {
  const listed = repo.git(['--literal-pathspecs', 'ls-files', '-co', '--exclude-standard', '-z', '--', ...(rel === '' ? [] : [rel])]);
  const all = [...new Set(listed.stdout.split('\0').filter((f) => f !== ''))];
  const bad = all.find((f) => CONTROL.test(f));
  if (bad !== undefined) return controlRefusal(`${repo.prefix}${bad}`);
  const secret = (f: string) => isSecretFile(`${repo.prefix}${f}`);
  return { names: all.filter((f) => !secret(f)), secrets: all.filter(secret).map((f) => `${repo.prefix}${f}`) };
}

// The files under a path as they are: tracked or not ignored, regular files only, read in the
// bounded steps of blobFiles.
function pathFiles(repo: Repo, rel: string): Listed | Refusal {
  const listed = pathNames(repo, rel);
  if (listed instanceof Refusal) return listed;
  const { names, secrets } = listed;
  const files: File[] = [];
  const links: string[] = [];
  let total = 0;
  for (const f of names) {
    const path = `${repo.prefix}${f}`;
    const abs = join(repo.dir, f);
    try {
      const stat = lstatSync(abs);
      if (!stat.isFile()) continue;
      if (total > LIMIT) return { files, atLeast: total, secrets, links };
      if (stat.size > HEAD_BYTES && isBinary(fileHead(abs))) continue;
      if (total + minChars(stat.size) > LIMIT) return { files, atLeast: total + minChars(stat.size), secrets, links };
      const content = readFileSync(abs);
      if (isBinary(content)) continue;
      const chars = content.toString('utf8').length;
      files.push({ path, chars });
      total += chars;
    } catch {
      // A file gone since ls-files, or one the user cannot read: no lens reads it either.
      continue;
    }
  }
  return { files, secrets, links };
}

// The uncommitted and untracked files of the repo, which a diff target skips (M-015 D-12, D-25),
// one per status entry (a rename by its new path), from the project root; with rel, only those
// under it.
export function uncommitted(repo: Repo, rel = ''): string[] | Refusal {
  const status = repo.git(['--no-optional-locks', '--literal-pathspecs', 'status', '--porcelain', '-z', '-uall', '--ignore-submodules=dirty', '--', ...(rel === '' ? [] : [rel])]);
  if (!status.ok) return [];
  const tokens = status.stdout.split('\0');
  const paths: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const entry = tokens[i] ?? '';
    if (entry.length < 4) continue;
    const path = `${repo.prefix}${entry.slice(3)}`;
    if (CONTROL.test(path)) return controlRefusal(path, 'rename the uncommitted file, or commit or remove it, then run /specstral:review again.');
    paths.push(path);
    // A rename or a copy: the next token is its old path.
    if (/[RC]/.test(entry.slice(0, 2))) i++;
  }
  return paths;
}

function diffTarget(repo: Repo, kind: Kind, name: string, base: string, head: string, slug = `${kind}-${name}`): Resolved | Refusal {
  if (base === head) return refused(`${kind} ${name} has no commits to review: its base and head are ${head}.`, 'name an A..B range or a path with /specstral:review.');
  const sized = changedFiles(repo, base, head);
  if (sized instanceof Refusal) return sized;
  return { kind, name, repo, base, head, intent: 'commits', ...sized, slug, narrower: 'a narrower A..B range of the commits, or a path' };
}

// The default branch that a branch target starts from (.specstral/architecture/adhoc-review.md ## Targets).
function defaultRef(project: Project, repo: Repo): string | undefined {
  if (repo.client) {
    if (commitOf(repo, 'refs/remotes/origin/HEAD')) return 'refs/remotes/origin/HEAD';
    return ['refs/heads/main', 'refs/heads/master'].find((ref) => commitOf(repo, ref));
  }
  const name = defaultBranch(repo.dir, project.configValue('default_branch'));
  return [`refs/heads/${name}`, `refs/remotes/origin/${name}`].find((ref) => commitOf(repo, ref));
}

function branchTarget(project: Project, repo: Repo, name: string, ref: string): Resolved | Refusal {
  const head = commitOf(repo, ref);
  const where = repo.client ? `the client repo ${repo.label}` : 'the root';
  if (!head) return refused(`branch ${name} of ${where} has no commit yet.`, 'commit the work, then run /specstral:review again, or name a path.');
  const from = defaultRef(project, repo);
  if (!from) return refused(`${where} has no default branch to start branch ${name} from (${repo.client ? 'no origin/HEAD, main, or master' : 'default_branch of config.yaml'}).`, `name the commits as an A..B range: /specstral:review <base>..${name}`);
  const base = mergeBase(repo, from, head);
  if (!base) return refused(`branch ${name} has no merge-base with ${from.replace(/^refs\/(heads|remotes)\//, '')}.`, `name the commits as an A..B range: /specstral:review <base>..${name}`);
  return diffTarget(repo, 'branch', name, base, head);
}

function commitTarget(repo: Repo, name: string, head: string): Resolved | Refusal {
  return diffTarget(repo, 'commit', name, parentOf(repo, head), head);
}

// A range A..B (M-015 F-08): the commits of git log A..B, from the merge-base of A and B to B.
function rangeTarget(repo: Repo, name: string, from: string, head: string): Resolved | Refusal {
  const base = mergeBase(repo, from, head);
  if (!base) return refused(`the range ${name} has no merge-base of its two ends.`, 'name a commit, a branch, or another A..B range with /specstral:review.');
  return diffTarget(repo, 'range', name, base, head);
}

function pathTarget(repo: Repo, name: string, rel: string): Resolved | Refusal {
  const head = commitOf(repo, 'HEAD');
  if (!head) return refused(`${repo.client ? `the client repo ${repo.label}` : 'the root'} has no commit yet, so path ${name} has no head.`, 'commit the files, then run /specstral:review again.');
  if (CONTROL.test(name)) return controlRefusal(name);
  const sized = pathFiles(repo, rel);
  if (sized instanceof Refusal) return sized;
  return { kind: 'path', name, repo, head, intent: 'none', ...sized, slug: `path-${name}`, narrower: `a narrower path under ${name}, or the whole-repo mode on ${name}: /specstral:review --baseline ${name}` };
}

// A unit ID (M-015 D-02): the commits in the history of HEAD whose Refs: trailer names it.
function unitTarget(project: Project, id: string): Resolved | Refusal {
  const unit = project.unit(id);
  if (!unit) return refused(`no unit ${id} in .specstral/.`, 'check the ID with specstral status.');
  const doc = project.doc(unit.file);
  const spec = project.rel(unit.file);
  if (!doc || !scalar(doc, 'spec_hash')) return refused(`${id} has no approved spec (no spec_hash: in ${spec}).`, `review a branch, a commit, or a path, or approve ${id} with /specstral:define first.`);
  const rigor = scalar(doc, 'rigor') ?? '';
  if (!RIGORS.includes(rigor)) return refused(`${spec} has no rigor of ${RIGORS.join(' or ')}.`, `fix the rigor of ${id}, then run specstral check.`);
  const repo = rootRepo(project.root);
  const log = repo.git(['log', '-z', '--format=%H%n%(trailers:key=Refs,valueonly)', 'HEAD', '--']);
  const own = new RegExp(`^${id}(?:\\.|$)`);
  const commits = log.stdout
    .split('\0')
    .map((entry) => entry.split('\n'))
    .filter(([sha = '', ...refs]) => sha !== '' && refs.some((r) => r.split(/[,\s]+/).some((v) => own.test(v))))
    .map(([sha = '']) => sha);
  const head = commits[0];
  const oldest = commits.at(-1);
  if (!head || !oldest) return refused(`no commit in the history of HEAD has a Refs: ${id} trailer.`, `review a branch, a commit, or an A..B range instead.`);
  const result = diffTarget(repo, 'unit', id, parentOf(repo, oldest), head, id);
  if (result instanceof Refusal) return result;
  return { ...result, rigor: `${rigor} (spec)`, intent: `spec ${spec}` };
}

// A GitHub remote URL as owner/repo, or undefined. Owner and repo in the chars that GitHub allows,
// so the github: line and a fetch command built from them hold no shell syntax (M-015 F-01).
const GITHUB_URL = /^(?:(?:https?|git|ssh):\/\/(?:[^@/]+@)?|[^@/:]+@)(?:www\.|ssh\.)?github\.com(?::\d+)?[:/]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/i;

function githubRepo(url: string): string | undefined {
  const m = GITHUB_URL.exec(url.trim());
  return m ? `${m[1]}/${m[2]}` : undefined;
}

// The GitHub remotes of the repo, in gh's own order: upstream, github, origin, then the rest.
function githubRemotes(repo: Repo): { name: string; repo: string }[] {
  const remotes: { name: string; repo: string }[] = [];
  for (const line of repo.git(['remote', '-v']).stdout.split('\n')) {
    const m = /^(\S+)\t(\S+) \(fetch\)$/.exec(line);
    const gh = m && githubRepo(m[2] ?? '');
    if (m && gh) remotes.push({ name: m[1] ?? '', repo: gh });
  }
  const score = (name: string) => ['origin', 'github', 'upstream'].indexOf(name);
  return remotes.map((r, i) => ({ r, i })).sort((a, b) => score(b.r.name) - score(a.r.name) || a.i - b.i).map(({ r }) => r);
}

interface PullRequest {
  baseRefOid: string;
  headRefOid: string;
  baseRefName: string;
}

const OID = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/;
// A name that a fetch command may hold as it is (M-015 D-21).
const SAFE_NAME = /^(?!-)[A-Za-z0-9._/-]+$/;

// `gh pr view` of one PR, run in the root with -R, so gh runs no git command in the client repo.
function viewPr(root: string, n: string, ghRepoName: string, branchNext: string): PullRequest | Refusal {
  const args = ['pr', 'view', n, '--json', 'baseRefOid,headRefOid,baseRefName,state,title,url', '-R', ghRepoName];
  const result = spawnSync('gh', args, { cwd: root, encoding: 'utf8', env: { ...process.env, GH_PROMPT_DISABLED: '1', GH_NO_UPDATE_NOTIFIER: '1' } });
  if (result.error) return refused(`gh did not run: ${result.error.message}.`, `install gh and run gh auth login, or ${branchNext}`);
  if (result.status !== 0) return refused(`gh pr view ${n} -R ${ghRepoName} failed: ${(result.stderr ?? '').trim().split('\n')[0] ?? ''}`, `run gh auth status, or ${branchNext}`);
  let pr: Partial<PullRequest>;
  try {
    pr = JSON.parse(result.stdout) as Partial<PullRequest>;
  } catch {
    return refused(`gh pr view ${n} -R ${ghRepoName} printed no JSON.`, `run gh auth status, or ${branchNext}`);
  }
  if (!OID.test(pr.baseRefOid ?? '') || !OID.test(pr.headRefOid ?? '') || typeof pr.baseRefName !== 'string' || pr.baseRefName === '') {
    return refused(`gh pr view ${n} -R ${ghRepoName} gave no base and head commits.`, `run gh auth status, or ${branchNext}`);
  }
  return pr as PullRequest;
}

// A PR (M-015 D-05, D-15, D-16): GitHub only, through gh, from the merge-base of its base and head commits.
function prTarget(root: string, repo: Repo, n: string, fromUrl: string | undefined): Resolved | Refusal {
  const branchNext = 'review the PR branch or its commits: /specstral:review <branch>, or /specstral:review <base>..<head>.';
  const remotes = githubRemotes(repo);
  const ghRepoName = fromUrl ?? remotes[0]?.repo;
  if (!ghRepoName) return refused(`#${n}: ${repo.client ? `the client repo ${repo.label}` : 'the root'} has no GitHub remote, and a PR target is GitHub only.`, branchNext);
  const pr = viewPr(root, n, ghRepoName, branchNext);
  if (pr instanceof Refusal) return pr;
  // A remote of that repo by its name, else its URL (owner and repo already in GitHub's chars).
  const named = remotes.find((r) => r.repo.toLowerCase() === ghRepoName.toLowerCase())?.name;
  const remote = named ?? `https://github.com/${ghRepoName}.git`;
  const missing = [pr.baseRefOid, pr.headRefOid].filter((oid) => !commitOf(repo, oid));
  if (missing.length > 0) {
    const what = missing.length === 2 ? 'base and head commits' : missing[0] === pr.headRefOid ? 'head commit' : 'base commit';
    const where = repo.client ? `the client repo ${repo.label}` : 'the root';
    const cause = `the PR ${what} ${missing.join(' and ')} ${missing.length === 2 ? 'are' : 'is'} not in ${where}`;
    // M-015 D-21: the session or the user runs the command in a shell, so each name in it holds
    // only safe chars; else no command, and the user fetches the commits.
    const unsafe = [
      [pr.baseRefName, 'the PR base branch name'],
      ...(named !== undefined ? [[named, 'the remote name']] : []),
      ...(repo.client ? [[repo.label, 'the workspace path']] : []),
    ].filter(([value = '']) => !SAFE_NAME.test(value)).map(([, what]) => what);
    if (unsafe.length > 0) {
      return refused(`${cause}, and ${unsafe.join(' and ')} ${unsafe.length === 1 ? 'holds' : 'hold'} a char outside A-Z a-z 0-9 . _ / -, so the verb prints no fetch command.`, `fetch the PR ${what} into ${repo.client ? 'the client repo' : 'the root'} yourself, then run /specstral:review again.`);
    }
    // An empty --refmap= moves no remote-tracking branch (M-015 D-23).
    const fetch = `git${repo.client ? ` -C ${repo.label}` : ''} fetch --no-write-fetch-head --no-auto-maintenance --no-recurse-submodules ${remote} pull/${n}/head ${pr.baseRefName} --refmap=`;
    const who = repo.client ? 'the user runs' : 'run';
    return refused(`${cause}.`, `${who} ${fetch} (objects only, no ref), then specstral target again.`);
  }
  const base = mergeBase(repo, pr.baseRefOid, pr.headRefOid);
  if (!base) return refused(`the PR base ${pr.baseRefOid} and head ${pr.headRefOid} have no merge-base.`, branchNext);
  const name = fromUrl ? `${fromUrl}#${n}` : `#${n}`;
  const result = diffTarget(repo, 'pr', name, base, pr.headRefOid, `pr-${n}`);
  return result instanceof Refusal ? result : { ...result, github: ghRepoName, intent: 'pr' };
}

// The slug of the report name: lower case, [a-z0-9-], at most 50 chars; a full hash shortened.
export function slugOf(name: string): string {
  const short = name.replace(/\b([0-9a-f]{12})(?:[0-9a-f]{28}|[0-9a-f]{52})\b/gi, '$1');
  const slug = short.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return slug.slice(0, SLUG_MAX).replace(/-+$/, '') || 'target';
}

// The next free report name (M-015 D-14): <YYYY-MM-DD>-<slug>.md, then -2, -3.
function reportPath(root: string, slug: string, now = new Date()): string {
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  for (let n = 1; ; n++) {
    const path = `${REVIEWS}/${date}-${slug}${n === 1 ? '' : `-${n}`}.md`;
    if (!existsSync(join(root, path))) return path;
  }
}

interface Match {
  kind: Kind;
  name: string;
  resolve(): Resolved | Refusal;
}

// The project path of an existing path argument, from the project root; undefined when it does
// not exist or leaves the project.
export function existingPath(root: string, cwd: string, arg: string): string | undefined {
  if (arg === '') return undefined;
  const abs = resolve(cwd, arg);
  const rel = relative(root, abs);
  if (rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel) || !existsSync(abs)) return undefined;
  return rel.split(sep).join('/');
}

function pathMatch(project: Project, ws: Workspace | undefined, cwd: string, arg: string): Match | undefined {
  const rel = existingPath(project.root, cwd, arg);
  if (rel === undefined) return undefined;
  const name = rel === '' ? '.' : rel;
  const client = ws && clientPath(ws, project.root, rel);
  const inClient = ws !== undefined && (client !== undefined || resolve(project.root, rel) === resolve(ws.dir));
  if (ws && inClient) return { kind: 'path', name, resolve: () => pathTarget(clientRepo(ws), name, client ?? '') };
  return { kind: 'path', name, resolve: () => pathTarget(rootRepo(project.root), name, rel) };
}

function branchMatch(project: Project, repo: Repo, arg: string): Match | undefined {
  const ref = branchRef(repo, arg);
  return ref ? { kind: 'branch', name: arg, resolve: () => branchTarget(project, repo, arg, ref) } : undefined;
}

// A commit, or an A..B range (two dots), that is not a branch name.
function commitMatch(repo: Repo, arg: string): Match | undefined {
  const range = /^(.+?)\.\.(?!\.)(.+)$/.exec(arg);
  if (range) {
    const base = commitOf(repo, range[1] ?? '');
    const head = commitOf(repo, range[2] ?? '');
    return base && head ? { kind: 'range', name: arg, resolve: () => rangeTarget(repo, arg, base, head) } : undefined;
  }
  if (branchRef(repo, arg)) return undefined;
  const head = commitOf(repo, arg);
  return head ? { kind: 'commit', name: arg, resolve: () => commitTarget(repo, arg, head) } : undefined;
}

const PR_URL = /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/pull\/(\d+)(?:[/?#]\S*)?$/i;

function resolveArg(project: Project, ws: Workspace | undefined, cwd: string, arg: string | undefined): Resolved | Refusal {
  const repo = ws ? clientRepo(ws) : rootRepo(project.root);
  if (arg === undefined) {
    const branch = repo.git(['symbolic-ref', '--quiet', '--short', 'HEAD']);
    if (!branch.ok) return refused(`${repo.client ? `the client repo ${repo.label}` : 'the root'} has a detached HEAD, so there is no current branch.`, 'name a branch, a commit, or an A..B range: /specstral:review <target>.');
    const name = branch.stdout.trim();
    return branchTarget(project, repo, name, `refs/heads/${name}`);
  }
  const prefixed = /^(branch|path|commit):(.+)$/.exec(arg);
  if (prefixed) {
    const [, kind = '', name = ''] = prefixed;
    const match = kind === 'branch' ? branchMatch(project, repo, name) : kind === 'path' ? pathMatch(project, ws, cwd, name) : commitMatch(repo, name);
    return match ? match.resolve() : refused(`${name} is no ${kind === 'commit' ? 'commit or A..B range' : kind}${repo.client && kind !== 'path' ? ` of the client repo ${repo.label}` : ''}.`, 'name the target without a kind prefix, or with another one.');
  }
  if (/^[MQ]-\d{3,}$/.test(arg)) return unitTarget(project, arg);
  const pr = /^#(\d+)$/.exec(arg);
  if (pr) return prTarget(project.root, repo, pr[1] ?? '', undefined);
  const url = PR_URL.exec(arg);
  if (url) return prTarget(project.root, repo, url[3] ?? '', `${url[1]}/${(url[2] ?? '').replace(/\.git$/i, '')}`);
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(arg)) return refused(`${arg} is not a GitHub PR URL, and a PR target is GitHub only.`, 'review the PR branch or its commits: /specstral:review <branch>, or /specstral:review <base>..<head>.');
  const matches = [pathMatch(project, ws, cwd, arg), branchMatch(project, repo, arg), commitMatch(repo, arg)].filter((m) => m !== undefined);
  if (matches.length === 1) return matches[0]!.resolve();
  if (matches.length > 1) {
    const prefix = (m: Match) => `${m.kind === 'range' ? 'commit' : m.kind}:${m.name}`;
    return new Refusal([...matches.map((m) => `match: ${m.kind} ${m.name}`), `Next: ask which one, then run specstral target with ${matches.map(prefix).join(' or ')}.`]);
  }
  return refused(`${arg} is no unit ID, PR, existing path, branch, commit, or A..B range${repo.client ? ` (branches and commits of the client repo ${repo.label})` : ''}.`, 'name an M-### or Q-### unit, a PR URL or #<n>, a path, a branch, a commit, or an A..B range.');
}

function output(project: Project, t: Resolved): string[] {
  const chars = t.files.reduce((sum, f) => sum + f.chars, 0);
  if (t.atLeast !== undefined || chars > LIMIT) {
    const size = t.atLeast !== undefined ? `at least ${t.atLeast.toLocaleString('en-US')} chars of text` : `${chars.toLocaleString('en-US')} chars of text in ${t.files.length} files`;
    return refused(`${t.kind} ${t.name} holds ${size}, over the limit of ${LIMIT.toLocaleString('en-US')} for one lens pass.`, `review ${t.narrower}`).lines;
  }
  const lines = [`target: ${t.kind} ${t.name}`, `repo: ${t.repo.label}`];
  if (t.base !== undefined) lines.push(`base: ${t.base}`);
  lines.push(`head: ${t.head}`);
  if (t.github !== undefined) lines.push(`github: ${t.github}`);
  if (t.rigor !== undefined) lines.push(`rigor: ${t.rigor}`);
  lines.push(`intent: ${t.intent}`, `size: ${t.files.length} files, ${chars} chars`);
  if (t.kind !== 'path') {
    const skipped = uncommitted(t.repo);
    if (skipped instanceof Refusal) return skipped.lines;
    if (skipped.length > 0) lines.push(`uncommitted: ${skipped.length} files`);
    for (const path of skipped) lines.push(`skipped: ${path}`);
  }
  for (const path of t.secrets) lines.push(`secret: ${path}`);
  for (const path of t.links) lines.push(`link: ${path}`);
  lines.push(`report: ${reportPath(project.root, slugOf(t.slug))}`);
  for (const f of t.files) lines.push(`file: ${f.path}`);
  return lines;
}

export function runTarget(argv: string[], cwd: string): CheckResult {
  const { positionals } = parse(argv, []);
  if (positionals.length > 1) throw usage('target takes one argument: a unit ID, a PR, a path, a branch, a commit, or an A..B range.');
  if (!isRepo(cwd)) throw refuse('setup', 'this folder is not a git repository.', 'run /specstral:setup.');
  const project = new Project(findRoot(cwd));
  const ws = readWorkspace(project);
  if (ws?.problem) return { text: refused(`the workspace "${ws.path}": ${ws.problem.text}.`, '/specstral:setup').lines.join('\n'), code: 1 };
  const result = resolveArg(project, ws, cwd, positionals[0]);
  const lines = result instanceof Refusal ? result.lines : output(project, result);
  return { text: lines.join('\n'), code: lines[0]?.startsWith('target: ') ? 0 : 1 };
}
