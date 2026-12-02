import { gitLines, isRepo } from '../git.ts';
import { escapeControl, refuse, usage } from '../issues.ts';
import { list, scalar, type Doc } from '../markdown.ts';
import { Project, findRoot, quickOnRef, type Unit } from '../project.ts';
import { bareBranch, clientDefault, clientGit, readWorkspace, recordClientCommits, refusedConfig, unknownDefault, type ClientDefault, type Workspace } from '../workspace.ts';
import { githubRepo } from './target.ts';

// `specstral workspace <subcommand>`: the workspace reads of the CLI. `workspace release <ID>`
// (.specstral/architecture/workspace-release.md ## Verb and ## Detection) prints the client facts of
// one release unit, one `key: value` line each, read at the client default branch; `workspace release
// Q-### Q-### …` the facts of a set of quicks, then one `quick:` line per ID
// (.specstral/architecture/workspace-combined-release.md ## Verb). It only reads: no gh, no network
// command, and no write in either repo; each client read runs in the safe read form of the workspace
// reader (.specstral/architecture/workspace.md ## Layout).

interface Version {
  major: number;
  minor: number;
  patch: number;
}

const show = (v: Version) => `${v.major}.${v.minor}.${v.patch}`;
const compare = (a: Version, b: Version) => a.major - b.major || a.minor - b.minor || a.patch - b.patch;

// A tag in use: an optional prefix (letters, digits, -, _, /, not starting with -) plus X.Y.Z and
// nothing after. The lazy prefix leaves the longest major to the version (v11.2.3 is prefix v,
// version 11.2.3).
const TAG = /^(?!-)([A-Za-z0-9_/-]*?)(\d+)\.(\d+)\.(\d+)$/;
// The X.Y.Z of a changelog heading, not part of a longer dotted number (a range such as
// v1.4.1...v1.4.2 holds two).
const HEADING_VERSION = /(?<!\d\.?)(\d+)\.(\d+)\.(\d+)(?!\.?\d)/;
const DATE = /\b\d{4}-\d{2}-\d{2}\b/;

function version(match: RegExpExecArray, at: number): Version {
  return { major: Number(match[at]), minor: Number(match[at + 1]), patch: Number(match[at + 2]) };
}

type Bump = 'major' | 'minor' | 'patch';

// The bump of .specstral/architecture/git.md ## Versioning from the unit's changelog entries: a
// breaking entry major, Added, Changed, Deprecated, or Removed minor, else patch; an initiative at
// least minor.
function bumpOf(entries: string[], initiative: boolean): Bump {
  let bump: Bump = initiative ? 'minor' : 'patch';
  for (const entry of entries) {
    const m = /^\s*([A-Za-z]+):\s*(.*)$/.exec(entry);
    if (!m) continue;
    if ((m[2] ?? '').startsWith('**Breaking:**')) return 'major';
    if (['Added', 'Changed', 'Deprecated', 'Removed'].includes(m[1] ?? '')) bump = 'minor';
  }
  return bump;
}

// The next version: before 1.0 a major bump is a minor bump.
function next(current: Version, bump: Bump): Version {
  const kind = bump === 'major' && current.major === 0 ? 'minor' : bump;
  if (kind === 'major') return { major: current.major + 1, minor: 0, patch: 0 };
  if (kind === 'minor') return { major: current.major, minor: current.minor + 1, patch: 0 };
  return { ...current, patch: current.patch + 1 };
}

// A client read in the safe form.
const read = (ws: Workspace, args: string[]) => clientGit(ws.dir, args);

// A file at the client root of the ref, as git stores it: no filter, textconv, or working tree.
function fileAt(ws: Workspace, ref: string, file: string): string | undefined {
  const result = read(ws, ['show', '--no-textconv', '--no-ext-diff', '--no-color', `${ref}:${file}`]);
  return result.ok ? result.stdout : undefined;
}

// The latest tag in use in the history of the ref, by semver; its prefix and version.
function latestTag(ws: Workspace, ref: string): { name: string; prefix: string; version: Version } | undefined {
  const names = read(ws, ['for-each-ref', `--merged=${ref}`, '--format=%(refname:strip=2)', 'refs/tags/']).stdout.split('\n');
  let best: { name: string; prefix: string; version: Version } | undefined;
  for (const name of names) {
    const m = TAG.exec(name);
    if (!m) continue;
    const found = { name, prefix: m[1] ?? '', version: version(m, 2) };
    if (!best || compare(found.version, best.version) > 0) best = found;
  }
  return best;
}

interface Changelog {
  file: string;
  version: Version;
  form: string;
  grouped: boolean;
}

// The lines of a markdown text that are outside code fences: a fence opens with three or more
// backticks or tildes, indented up to three spaces, and closes with a run of the same character
// at least as long and nothing after it.
function outsideFences(lines: string[]): boolean[] {
  let fence = '';
  return lines.map((line) => {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence === '') {
      if (marker === undefined) return true;
      fence = marker;
      return false;
    }
    if (marker !== undefined && marker[0] === fence[0] && marker.length >= fence.length && line.trim() === marker) fence = '';
    return false;
  });
}

// The version of a # or ## heading line: its first X.Y.Z; none for another line, and for a
// pre-release or build version (2.0.0-rc.1, 1.0.0+build), which is skipped as a suffixed tag is.
function headingVersion(line: string): RegExpExecArray | undefined {
  const m = /^#{1,2}\s/.test(line) ? HEADING_VERSION.exec(line) : null;
  if (!m || /^[-+][0-9A-Za-z]/.test(line.slice(m.index + m[0].length))) return undefined;
  return m;
}

// The changelog at the client root: CHANGELOG.md in any case, with a version heading, the first # or
// ## heading outside code fences that holds X.Y.Z; its heading form, and whether its newest section
// has ### groups. The form holds <version> for the heading's version, <previous> for a lower X.Y.Z
// that the heading also names (the previous release of a compare link), and <date>.
function changelogAt(ws: Workspace, ref: string, files: string[]): Changelog | undefined {
  const named = files.filter((f) => f.toLowerCase() === 'changelog.md');
  const file = named.find((f) => f === 'CHANGELOG.md') ?? named[0];
  const text = file === undefined ? undefined : fileAt(ws, ref, file);
  if (file === undefined || text === undefined) return undefined;
  const lines = text.split('\n').map((l) => l.replace(/\r$/, ''));
  const outside = outsideFences(lines);
  const found = lines.flatMap((line, at) => {
    const m = outside[at] ? headingVersion(line) : undefined;
    return m ? [{ at, m }] : [];
  });
  const [newest] = found;
  if (!newest) return undefined;
  const current = version(newest.m, 1);
  const line = lines[newest.at] ?? '';
  const slot = (v: string, major: string, minor: string, patch: string) => {
    const order = compare({ major: Number(major), minor: Number(minor), patch: Number(patch) }, current);
    return order === 0 ? '<version>' : order < 0 ? '<previous>' : v;
  };
  const form = line.replace(new RegExp(HEADING_VERSION.source, 'g'), slot).replace(DATE, '<date>');
  let grouped = false;
  for (let at = newest.at + 1; at < lines.length; at++) {
    const rest = lines[at] ?? '';
    if (!outside[at]) continue;
    if (/^#{1,2}\s/.test(rest)) break;
    if (/^###\s/.test(rest)) grouped = true;
  }
  return { file, version: current, form: escapeControl(form), grouped };
}

// The version files of the client root, in the order of ## Detection, each with its parser.
const VERSION_FILES: Array<[string, (text: string) => string | undefined]> = [
  ['package.json', jsonVersion],
  ['pyproject.toml', tomlVersion],
  ['Cargo.toml', tomlVersion],
  ['composer.json', jsonVersion],
  ['pubspec.yaml', yamlVersion],
  ['mix.exs', (t) => /\bversion:\s*"([^"]*)"/.exec(t)?.[1]],
  ['Chart.yaml', yamlVersion],
  ['pom.xml', pomVersion],
  ['VERSION', (t) => t.trim()],
  ['version.txt', (t) => t.trim()],
];

function jsonVersion(text: string): string | undefined {
  try {
    const value = (JSON.parse(text) as { version?: unknown } | null)?.version;
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

// The version of the [package] or [project] table.
function tomlVersion(text: string): string | undefined {
  let table = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    const header = /^\[([^\]]*)\]/.exec(line);
    if (header) {
      table = (header[1] ?? '').trim();
      continue;
    }
    if (table !== 'package' && table !== 'project') continue;
    const m = /^version\s*=\s*(?:"([^"]*)"|'([^']*)')/.exec(line);
    if (m) return m[1] ?? m[2];
  }
  return undefined;
}

// The top-level version: key. Each step is linear in the line, so a crafted file cannot make it
// backtrack.
function yamlVersion(text: string): string | undefined {
  for (const raw of text.split('\n')) {
    const line = raw.replace(/\r$/, '');
    if (!line.startsWith('version:')) continue;
    const rest = line.slice('version:'.length);
    const comment = rest.search(/\s#/);
    const value = (comment < 0 ? rest : rest.slice(0, comment)).trim();
    return /^(["'])(.*)\1$/.exec(value)?.[2] ?? value;
  }
  return undefined;
}

// The markup of pom.xml that holds no element: a comment, a processing instruction, a CDATA
// section, a declaration; each with the text that ends it.
const POM_SKIPPED: Array<[string, string]> = [
  ['<!--', '-->'],
  ['<?', '?>'],
  ['<![CDATA[', ']]>'],
  ['<!', '>'],
];

// The project's own <version>: a child of <project>, never the one in <parent> or deeper. One scan
// with indexOf, so a crafted file cannot make a pattern backtrack; an unclosed markup ends it.
function pomVersion(text: string): string | undefined {
  const stack: string[] = [];
  let at = 0;
  for (let open = text.indexOf('<'); open >= 0; open = text.indexOf('<', at)) {
    const skipped = POM_SKIPPED.find(([start]) => text.startsWith(start, open));
    const end = skipped ? skipped[1] : '>';
    const close = text.indexOf(end, open + (skipped ? skipped[0].length : 1));
    if (close < 0) return undefined;
    at = close + end.length;
    if (skipped) continue;
    const inner = text.slice(open + 1, close);
    const m = /^(\/?)([A-Za-z_][\w.:-]*)/.exec(inner);
    if (!m) continue;
    if (m[1]) {
      stack.pop();
      continue;
    }
    if (inner.endsWith('/')) continue;
    const name = m[2] ?? '';
    if (name === 'version' && stack.length === 1 && stack[0] === 'project') {
      const stop = text.indexOf('</version>', at);
      return stop < 0 ? undefined : text.slice(at, stop).trim();
    }
    stack.push(name);
  }
  return undefined;
}

// The names of the client repo's remotes.
const remoteNames = (ws: Workspace) => read(ws, ['remote']).stdout.split('\n').filter((n) => n !== '');

// The remote of the client branches: branch.<branch>.remote of the first branch whose value names a
// remote of the client repo, else origin when it exists (also for the value ., a URL, or any other
// text, which is never printed or used, M-021 D-19); github with its <owner>/<repo> and the remote
// name when its URL is a github.com URL, never the URL; else other and the remote name. The release
// takes its remote only from this last word, so it never reads a remote URL itself (D-21). The set
// form passes the fix/<slug> of each quick of the client set, then the client release branch, which
// does not exist yet at gate 2 (M-025 F-10); with no client branch, origin when it exists.
function remoteOf(ws: Workspace, branches: string[]): string {
  const names = remoteNames(ws);
  const set = branches.map((b) => read(ws, ['config', '--get', `branch.${b}.remote`]).stdout.trim()).find((n) => names.includes(n));
  const name = set ?? (names.includes('origin') ? 'origin' : undefined);
  if (name === undefined) return 'none';
  const url = read(ws, ['config', '--get', `remote.${name}.url`]).stdout.trim();
  const github = githubRepo(url);
  return github ? `github ${github} ${escapeControl(name)}` : `other ${escapeControl(name)}`;
}

// The unit's changelog entries: the report.md of each milestone of an initiative, or the Q-###.md.
function entries(project: Project, unit: Unit): string[] {
  const records = unit.type === 'I' ? project.milestones(unit.id).map((m) => project.recordFile(m)) : [unit.file];
  return records.flatMap((file) => {
    const doc = project.doc(file);
    return doc ? list(doc, 'changelog') : [];
  });
}

// The state rule of a quick: done or released.
function releasableQuick(id: string, status: string): void {
  if (status !== 'done' && status !== 'released') throw refuse('state', `${id} is ${status}, and the release reads a quick that is done or released.`, 'specstral status');
}

// The state rule: a quick done or released; an initiative released, or with milestones that are all done.
function releasable(project: Project, unit: Unit): void {
  const status = project.status(unit) ?? 'no status';
  const action = 'specstral status';
  if (unit.type === 'Q') return releasableQuick(unit.id, status);
  if (status === 'released') return;
  const milestones = project.milestones(unit.id);
  const rows = project.rows(unit).filter((r) => !r.index);
  const open = [...milestones.filter((m) => project.status(m) !== 'done').map((m) => `${m.id} (${project.status(m) ?? 'no status'})`), ...rows.map((r) => `${r.id} (a row)`)];
  if (milestones.length === 0) throw refuse('state', `${unit.id} has no milestones, and the release reads an initiative whose milestones are done.`, action);
  if (open.length > 0) throw refuse('state', `${unit.id} has milestones that are not done: ${open.join(', ')}.`, action);
}

// The refusals of the verb before any unit is read, in the order of ## Verb (rules setup, workspace,
// workspace-config, workspace-default); the project, the workspace, and the client default branch.
function clientRepo(cwd: string, ids: string[]): { project: Project; ws: Workspace; base: ClientDefault } {
  if (!isRepo(cwd)) throw refuse('setup', 'this folder is not a git repository.', 'run /specstral:setup.');
  const project = new Project(findRoot(cwd));
  const again = `then run specstral workspace release ${ids.join(' ')} again.`;
  const ws = readWorkspace(project);
  if (!ws) throw refuse('workspace', 'config.yaml has no workspace: key, so there is no client repo to release.', `/specstral:release ${ids.join(' ')} runs the root release alone.`);
  if (ws.problem) throw refuse('workspace', `the workspace "${ws.path}": ${ws.problem.text}.`, '/specstral:setup');
  const config = refusedConfig(ws);
  if (config.length > 0) {
    throw refuse('workspace-config', `the client repo's local git config, refs, or remote files name what the flow refuses: a program, a proxy, TLS, or cookie setting, a local remote URL or one with shell syntax, a legacy remote file, or a name with shell syntax or a leading - (one per line, with the command that fixes it):\n${config.map((c) => c.text).join('\n')}\n`, `the user fixes each one (there is no allow list); ${again}`);
  }
  const base = clientDefault(ws);
  if (base.others.length > 0) {
    const unknown = unknownDefault(ws, base);
    throw refuse('workspace-default', unknown.message, `${unknown.fix}; ${again}`);
  }
  return { project, ws, base };
}

// A local client branch: whether it exists, and whether it is merged (an ancestor of the client
// default branch); none when it does not exist.
function branchState(ws: Workspace, branch: string, ref: string | undefined): { exists: boolean; merged: string } {
  const exists = read(ws, ['rev-parse', '--verify', '--quiet', `refs/heads/${branch}^{commit}`]).ok;
  if (!exists) return { exists, merged: 'none' };
  return { exists, merged: ref && read(ws, ['merge-base', '--is-ancestor', `refs/heads/${branch}`, ref]).ok ? 'yes' : 'no' };
}

// The unit of the one-ID form, after the state rule: its slug and changelog entries. A quick that the
// working tree does not hold is read on its q-###- branch, as the set form reads it (M-025 F-23: a
// combined release whose drop leaves one quick runs this form from the root default branch).
function releaseUnit(project: Project, id: string): { slug: string; changes: string[]; initiative: boolean } {
  const unit = project.unit(id);
  if (unit) {
    releasable(project, unit);
    return { slug: unit.slug, changes: entries(project, unit), initiative: unit.type === 'I' };
  }
  const quick = id.startsWith('Q-') ? quickRecord(project, id, rootHeads(project)) : undefined;
  if (!quick) throw refuse('unknown-unit', `${id} is not in this working tree${id.startsWith('Q-') ? ` or on a ${quickBranch(id)} branch` : ''}.`, 'check the ID with specstral status, or switch to its branch.');
  releasableQuick(id, scalar(quick.doc, 'status') ?? 'no status');
  return { slug: quick.slug, changes: list(quick.doc, 'changelog'), initiative: false };
}

function release(cwd: string, id: string): string {
  const { project, ws, base } = clientRepo(cwd, [id]);
  const { slug, changes, initiative } = releaseUnit(project, id);
  const branch = `${initiative ? 'feat' : 'fix'}/${slug}`;
  const ref = base.ref;
  const state = branchState(ws, branch, ref);
  const facts: Array<[string, string]> = [
    ['client-branch', state.exists ? branch : 'none'],
    ['default-branch', ref ? escapeControl(bareBranch(ref)) : 'none'],
    ['remote', remoteOf(ws, [branch])],
    ['merged', state.merged],
  ];
  facts.push(...versionFacts(changes, initiative, ws, ref));
  return facts.map(([k, v]) => `${k}: ${v}`).join('\n');
}

interface SetQuick {
  id: string;
  slug: string;
  doc: Doc;
}

// The q-###- prefix of a quick's root branch.
const quickBranch = (id: string) => `q-${id.slice('Q-'.length)}-`;

// The local branches of the root, listed once per run, on the first call.
function rootHeads(project: Project): () => string[] {
  let heads: string[] | undefined;
  return () => (heads ??= gitLines(project.root, ['for-each-ref', '--format=%(refname)', 'refs/heads/']));
}

// The Q-###.md of a quick (D-12): in the working tree when it holds the quick, else on the first
// local q-###- branch of the root that holds it, read through git (ls-tree and show, no checkout),
// as specstral status reads the done quicks of other branches.
function quickRecord(project: Project, id: string, heads: () => string[]): SetQuick | undefined {
  const unit = project.unit(id);
  if (unit) {
    const doc = project.doc(unit.file);
    return doc ? { id, slug: unit.slug, doc } : undefined;
  }
  const prefix = `refs/heads/${quickBranch(id)}`;
  for (const ref of heads().filter((r) => r.startsWith(prefix))) {
    const quick = quickOnRef(project.root, ref, id);
    if (quick) return { id, ...quick };
  }
  return undefined;
}

// The quicks of a set, in the order given; rule state with one line per failing ID: an ID named
// twice, an unknown quick, a quick that is not done or released.
function quickSet(project: Project, ids: string[]): SetQuick[] {
  const quicks: SetQuick[] = [];
  const problems: string[] = [];
  const heads = rootHeads(project);
  for (const id of new Set(ids)) {
    const reasons: string[] = [];
    if (ids.filter((other) => other === id).length > 1) reasons.push('is named twice');
    const quick = quickRecord(project, id, heads);
    const status = quick ? (scalar(quick.doc, 'status') ?? 'no status') : undefined;
    if (!quick) reasons.push(`is not in this working tree or on a ${quickBranch(id)} branch`);
    else if (status !== 'done' && status !== 'released') reasons.push(`is ${status}`);
    if (reasons.length > 0) problems.push(`${id} ${reasons.join(', and ')}.`);
    else if (quick) quicks.push(quick);
  }
  if (problems.length > 0) {
    throw refuse('state', `the release reads each quick once, done or released, in this working tree or on its q-###- branch (one per line):\n${problems.join('\n')}\n`, 'specstral status');
  }
  return quicks;
}

// The longest part after release/ of a client release branch that git can make: a longer one fails
// with "File name too long" on common file systems (M-025 F-11).
const RELEASE_NAME_MAX = 200;

// True when git cannot make the client release branch: the client repo holds a branch release
// (refs/heads/release, or refs/remotes/<remote>/release of any remote), whose ref file is in the way
// of release/<slugs> ("cannot lock ref"), or the name is too long (M-025 F-11, F-24).
function releaseBlocked(ws: Workspace, branch: string): boolean {
  if (Buffer.byteLength(branch.slice('release/'.length)) > RELEASE_NAME_MAX) return true;
  const clashes = new Set(['refs/heads/release', ...remoteNames(ws).map((n) => `refs/remotes/${n}/release`)]);
  return read(ws, ['for-each-ref', '--format=%(refname)', 'refs/heads/', 'refs/remotes/']).stdout.split('\n').some((r) => clashes.has(r));
}

// The set form (.specstral/architecture/workspace-combined-release.md ## Client set and ## Verb): the
// facts of the one-ID form for the client branch of the set, the version from the highest bump of
// all the quicks' entries, then one quick: line per ID in the order given.
function releaseSet(cwd: string, ids: string[]): string {
  const { project, ws, base } = clientRepo(cwd, ids);
  const quicks = quickSet(project, ids);
  const ref = base.ref;
  const lines = quicks.map((q) => ({ quick: q, fix: `fix/${q.slug}`, state: branchState(ws, `fix/${q.slug}`, ref), client: recordClientCommits(q.doc).length > 0 }));
  const clientSet = lines.filter((l) => l.client);
  // Two or more: release/<slugs> in the order given (D-01), also before it exists, with " blocked"
  // when git cannot make it; one: its fix/<slug> (D-04); none: no client branch.
  const [single] = clientSet;
  const releaseBranch = clientSet.length > 1 ? `release/${clientSet.map((l) => l.quick.slug).join('-')}` : undefined;
  const branch = releaseBranch ?? single?.fix;
  const state = branch === undefined ? { exists: false, merged: 'none' } : branchState(ws, branch, ref);
  const shown = releaseBranch ? `${releaseBranch}${releaseBlocked(ws, releaseBranch) ? ' blocked' : ''}` : state.exists && branch ? branch : 'none';
  const facts: Array<[string, string]> = [
    ['client-branch', shown],
    ['default-branch', ref ? escapeControl(bareBranch(ref)) : 'none'],
    // The first fix/<slug> of the client set with a remote, else the client release branch (F-10).
    ['remote', remoteOf(ws, [...clientSet.map((l) => l.fix), ...(releaseBranch ? [releaseBranch] : [])])],
    ['merged', state.merged],
    ...versionFacts(quicks.flatMap((q) => list(q.doc, 'changelog')), false, ws, ref),
  ];
  const quickLines = lines.map((l) => `quick: ${l.quick.id} ${l.state.exists ? l.fix : 'none'} merged: ${l.state.merged} client-commits: ${l.client ? 'yes' : 'no'}`);
  return [...facts.map(([k, v]) => `${k}: ${v}`), ...quickLines].join('\n');
}

// The tag, version-file, changelog, and version facts at the client default branch, with the bump of
// the changelog entries (an initiative at least minor); all none when the client repo makes no
// versioned release (no tag and no changelog heading).
function versionFacts(changes: string[], initiative: boolean, ws: Workspace, ref: string | undefined): Array<[string, string]> {
  const files = ref ? read(ws, ['ls-tree', '-z', '--name-only', ref]).stdout.split('\0').filter((f) => f !== '') : [];
  const tag = ref ? latestTag(ws, ref) : undefined;
  const changelog = ref ? changelogAt(ws, ref, files) : undefined;
  const current = tag?.version ?? changelog?.version;
  if (!ref || !current) return [['tag', 'none'], ['version-file', 'none'], ['changelog', 'none'], ['version', 'none']];
  const upcoming = next(current, bumpOf(changes, initiative));
  // A version file in use: its version equals the latest tag's or the newest changelog heading's
  // (D-08), never the next version.
  const wanted = new Set([tag, changelog].flatMap((source) => (source ? [show(source.version)] : [])));
  let versionFile = 'none';
  for (const [file, parse] of VERSION_FILES) {
    const text = files.includes(file) ? fileAt(ws, ref, file) : undefined;
    const found = text === undefined ? undefined : parse(text);
    if (found !== undefined && wanted.has(found)) {
      versionFile = `${file} ${found}`;
      break;
    }
  }
  let tagFact = 'none';
  if (tag) {
    const nextTag = `${tag.prefix}${show(upcoming)}`;
    const exists = read(ws, ['rev-parse', '--verify', '--quiet', `refs/tags/${nextTag}`]).ok;
    tagFact = `${tag.name} -> ${nextTag}${exists ? ' exists' : ''}`;
  }
  return [
    ['tag', tagFact],
    ['version-file', versionFile],
    ['changelog', changelog ? `${changelog.file} ${changelog.form} ${changelog.grouped ? 'grouped' : 'flat'}` : 'none'],
    ['version', `${show(current)} -> ${show(upcoming)}`],
  ];
}

export function runWorkspace(argv: string[], cwd: string): string {
  const [sub, ...ids] = argv;
  if (sub !== 'release') throw usage(sub === undefined ? 'workspace needs a subcommand: release <ID>.' : `"${sub}" is not a workspace subcommand; the one subcommand is release <ID>.`);
  const [id] = ids;
  if (id === undefined) throw usage('workspace release needs an I-### or a Q-### ID, or two or more Q-### IDs.');
  if (ids.length === 1) {
    if (!/^[IQ]-\d{3,}$/.test(id)) throw usage(`"${escapeControl(id)}" is not an initiative or quick ID; workspace release takes an I-### or a Q-###.`);
    return release(cwd, id);
  }
  const other = ids.find((i) => !/^Q-\d{3,}$/.test(i));
  if (other !== undefined) throw usage(`"${escapeControl(other)}" is not a quick ID; workspace release with two or more IDs takes Q-### IDs only.`);
  return releaseSet(cwd, ids);
}
