// The backlog rows that each unit added and closed (I-009 D-14), from the git history of `.specstral/roadmap.md` on
// the current branch, and whether the last 10 quicks that closed a row added fewer rows than they closed. It reads only.
//
//   node scripts/count-backlog-rows.ts [<project path>] [--since <tag or date>]
//
// The unit of a commit comes from its `Refs:` trailers. A commit that names several units or none gets a line of its own.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { isRealDate } from '../src/backlog.ts';
import { NO_SIGNATURE, git, isRepo } from '../src/git.ts';
import { contentLines, parseDoc, sections } from '../src/markdown.ts';

const ROADMAP = '.specstral/roadmap.md';
const QUICKS = 10;
const USAGE = 'node scripts/count-backlog-rows.ts [<project path>] [--since <tag or date>]';
// The mark of an idea of the user ends the row's text, before the due and added groups.
const USER_ROW = / Source: user\.(?: \(due [^)]*\))?(?: \(added [^)]*\))?$/;

interface Count {
  added: number;
  user: number;
  closed: number;
}

interface Commit extends Count {
  hash: string;
  date: string;
  units: string[];
  subject: string;
}

function fail(message: string): never {
  console.error(`backlog rows: ${message}`);
  process.exit(1);
}

// The `## Backlog` rows of the roadmap at a commit, by ID; none when the commit has no roadmap.
function rowsAt(root: string, commit: string): Map<string, string> {
  const rows = new Map<string, string>();
  const blob = git(root, ['cat-file', 'blob', `${commit}:./${ROADMAP}`]);
  if (!blob.ok) return rows;
  const doc = parseDoc(ROADMAP, blob.stdout);
  for (const section of sections(doc).filter((s) => s.level === 2 && s.title === 'Backlog')) {
    for (const { text } of contentLines(doc, section)) {
      const id = /^- (B-\d{3,}):/.exec(text)?.[1];
      if (id) rows.set(id, text);
    }
  }
  return rows;
}

// The commits that added or closed a row, oldest first. A merge counts only what none of its parents holds: a row that
// no parent has, or a row that every parent has and the merge does not.
function rowCommits(root: string, since: string | undefined): Commit[] {
  const tag = since !== undefined && git(root, ['rev-parse', '--verify', '--quiet', `refs/tags/${since}^{commit}`]).ok;
  if (since !== undefined && !tag && !isRealDate(since)) fail(`--since ${since} is no tag of the repo and no YYYY-MM-DD date.`);
  // --full-history: without it, git leaves out the side of a merge that ended with the same file.
  const log = git(root, [...NO_SIGNATURE, 'log', '--full-history', '--topo-order', '--reverse', '--format=%H%x1f%P%x1f%cs%x1f%(trailers:key=Refs,valueonly,separator=%x2C)%x1f%s', tag ? `refs/tags/${since}..HEAD` : 'HEAD', '--', ROADMAP]);
  if (!log.ok) fail(`git log failed in ${root}: ${log.stderr.trim()}`);
  const commits: Commit[] = [];
  for (const line of log.stdout.split('\n').filter((l) => l !== '')) {
    const [hash = '', parentList = '', date = '', refs = '', ...subject] = line.split('\x1f');
    if (since !== undefined && !tag && date < since) continue;
    const rows = rowsAt(root, hash);
    const parents = parentList.split(' ').filter((p) => p !== '').map((p) => rowsAt(root, p));
    const added = [...rows].filter(([id]) => !parents.some((p) => p.has(id)));
    const closed = [...(parents[0]?.keys() ?? [])].filter((id) => !rows.has(id) && parents.every((p) => p.has(id)));
    if (added.length === 0 && closed.length === 0) continue;
    const units = [...new Set(refs.match(/\b[IMQR]-\d{3,}\b/g) ?? [])];
    commits.push({ hash, date, units, subject: subject.join(' '), added: added.length, user: added.filter(([, text]) => USER_ROW.test(text)).length, closed: closed.length });
  }
  return commits;
}

function sum(counts: Count[]): Count {
  const total = { added: 0, user: 0, closed: 0 };
  for (const c of counts) {
    total.added += c.added;
    total.user += c.user;
    total.closed += c.closed;
  }
  return total;
}

const show = (c: Count): string => `added ${c.added} (${c.user} from the user), closed ${c.closed}`;

function report(commits: Commit[]): string {
  const single = (c: Commit): boolean => c.units.length === 1;
  const out = commits.filter((c) => !single(c)).map((c) => `${c.hash.slice(0, 10)} ${c.date} [${c.units.join(', ') || 'none'}]: ${show(c)}: ${c.subject}`);
  // In the order of the last commit of each unit that closed a row, else of its last commit.
  const last = new Map<string, number>();
  const lastClose = new Map<string, number>();
  commits.forEach((c, i) => {
    if (!single(c)) return;
    last.set(c.units[0]!, i);
    if (c.closed > 0) lastClose.set(c.units[0]!, i);
  });
  const at = (id: string): number => lastClose.get(id) ?? last.get(id)!;
  const units = [...last.keys()].sort((a, b) => at(a) - at(b)).map((id) => ({ id, count: sum(commits.filter((c) => single(c) && c.units[0] === id)) }));
  out.push(...units.map(({ id, count }) => `${id}: ${show(count)}`));
  const quicks = units.filter(({ id, count }) => id.startsWith('Q-') && count.closed > 0).slice(-QUICKS);
  const total = sum(quicks.map(({ count }) => count));
  out.push(`Total of the last ${quicks.length} quicks that closed a row: ${show(total)}`);
  out.push(`Fewer rows added than closed: ${total.added < total.closed ? 'yes' : 'no'}`);
  return out.join('\n');
}

function args(): { path: string; since: string | undefined } {
  try {
    const { values, positionals } = parseArgs({ allowPositionals: true, options: { since: { type: 'string' } } });
    if (positionals.length > 1) fail(`more than one project path. Usage: ${USAGE}`);
    return { path: resolve(positionals[0] ?? '.'), since: values.since };
  } catch (error) {
    fail(`${(error as Error).message} Usage: ${USAGE}`);
  }
}

if (import.meta.main) {
  const { path, since } = args();
  if (!existsSync(path)) fail(`${path} does not exist.`);
  if (!isRepo(path)) fail(`${path} is not in a git repo.`);
  if (!existsSync(join(path, ROADMAP))) fail(`${path} has no ${ROADMAP}.`);
  console.log(report(rowCommits(path, since)));
}
