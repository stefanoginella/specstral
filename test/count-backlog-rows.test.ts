import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';

// scripts/count-backlog-rows.ts (M-042.AC-12, I-009 D-14): the backlog rows that each unit added and
// closed, read from git, and the total of the last 10 quicks that closed a row. The script runs as a
// child process on small git repos. The AC fixes no wording, so the tests read only the unit IDs, the
// numbers in the AC's order (added, the user's own in brackets, closed), and whether the verdict differs.

const SCRIPT = join(ROOT, 'scripts/count-backlog-rows.ts');
const ROADMAP = '.specstral/roadmap.md';
const USER = ' Source: user.';

function count(args: string[], cwd = ROOT) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd, encoding: 'utf8' });
}

// A project whose commits each change the backlog. Commit n is dated 2026-01-01 plus n days.
class Repo {
  readonly root = tempDir();
  private rows = new Map<string, string>();
  private last = 0;
  private day = 0;
  next = '- Tags: group links by topic';

  constructor() {
    sh(this.root, 'init', '-q', '-b', 'main');
    for (const [key, value] of [['user.email', 'test@example.com'], ['user.name', 'Test'], ['commit.gpgsign', 'false']] as const) sh(this.root, 'config', key, value);
  }

  // Adds rows, and returns their IDs.
  add(n: number, mark = ''): string[] {
    return Array.from({ length: n }, () => {
      this.last += 1;
      const id = `B-${String(this.last).padStart(3, '0')}`;
      this.rows.set(id, `The list is wrong.${mark} (added 2026-01-01)`);
      return id;
    });
  }

  close(...ids: string[]): void {
    for (const id of ids) assert.ok(this.rows.delete(id), `the fixture has no row ${id}`);
  }

  // Closes the oldest n rows.
  closeOldest(n: number): void {
    this.close(...[...this.rows.keys()].slice(0, n));
  }

  rewrite(id: string, text: string): void {
    assert.ok(this.rows.has(id));
    this.rows.set(id, text);
  }

  // Commits the roadmap with one Refs: trailer per ref, and returns the commit.
  commit(subject: string, ...refs: string[]): string {
    this.day += 1;
    write(this.root, ROADMAP, `# Roadmap\n\n## Next\n\n${this.next}\n\n## Backlog\n\n${[...this.rows].map(([id, text]) => `- ${id}: ${text}\n`).join('')}\n## Manual actions\n\n- setup: Run the hook\n`);
    sh(this.root, 'add', '-A');
    const date = new Date(Date.UTC(2026, 0, 1 + this.day, 12)).toISOString();
    const message = refs.length > 0 ? `${subject}\n\n${refs.map((r) => `Refs: ${r}`).join('\n')}` : subject;
    execFileSync('git', ['commit', '-q', '--allow-empty', '-m', message], { cwd: this.root, env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date } });
    return sh(this.root, 'rev-parse', 'HEAD').trim();
  }
}

interface Commit {
  hash: string;
  subject: string;
}

function output(repo: Repo, ...args: string[]): string[] {
  const result = count([repo.root, ...args]);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split('\n').filter((line) => line.trim() !== '');
}

// The unit IDs of a line.
const units = (line: string): string[] => line.match(/\b[IMQR]-\d{3}\b/g) ?? [];

// The line of one unit alone, and no other line may name it alone.
function unitLine(lines: string[], id: string): string {
  const found = lines.filter((line) => units(line).length === 1 && units(line)[0] === id);
  assert.equal(found.length, 1, `not one line for ${id}:\n${lines.join('\n')}`);
  return found[0]!;
}

// The line of a commit with several units or none, by its hash or its subject.
function commitLine(lines: string[], { hash, subject }: Commit): string {
  const found = lines.filter((line) => line.includes(hash.slice(0, 7)) || line.includes(subject));
  assert.equal(found.length, 1, `not one line for the commit "${subject}":\n${lines.join('\n')}`);
  return found[0]!;
}

// The counts of a line: added, the user's own of them (a line may leave out a 0), and closed.
function counts(line: string): { added: number; user: number; closed: number } {
  const text = line.replaceAll(/\b[A-Z]-\d{3}\b|\b\d{4}-\d{2}-\d{2}\b|\b(?=[0-9a-f]*[0-9])[0-9a-f]{7,40}\b/g, '');
  const match = /^\D*(\d+)[^\d([]*(?:[([]\D*(\d+)[^\d)\]]*[)\]])?\D*(\d+)\D*$/.exec(text);
  assert.ok(match, `the line does not hold "added (user's own) closed": ${line}`);
  return { added: Number(match[1]), user: Number(match[2] ?? 0), closed: Number(match[3]) };
}

// The text after the unit lines: the total of the last quicks.
function total(lines: string[]): string {
  const last = lines.findLastIndex((line) => units(line).length === 1);
  const text = lines.slice(last + 1).join('\n');
  assert.notEqual(text, '', `no total after the unit lines:\n${lines.join('\n')}`);
  return text;
}

function totalHas(lines: string[], numbers: Record<string, number>): void {
  const found = (total(lines).match(/\d+/g) ?? []).map(Number);
  for (const [what, n] of Object.entries(numbers)) assert.ok(found.includes(n), `the total does not say ${n} ${what}: ${total(lines)}`);
}

test("M-042.AC-12: the script prints one line per unit with its rows added, the user's own in brackets, and closed", () => {
  const repo = new Repo();
  repo.add(5);
  repo.commit('docs: start the backlog', 'I-001');
  repo.add(2);
  repo.add(1, USER);
  repo.close('B-001');
  repo.commit('docs: close the list fix', 'Q-001');
  repo.close('B-002');
  repo.commit('fix(cli): sort the list', 'Q-001.AC-01', 'Q-001.AC-02');
  repo.add(4);
  repo.close('B-003');
  repo.commit('docs: close the cart', 'M-001');
  // A changed text, and another section that names a row, add and close nothing.
  repo.rewrite('B-004', 'The list is wrong. It also happens with one link. (due 2027-01-01) (added 2026-01-01)');
  repo.next = '- Quick: List fixes (B-004, B-005)';
  repo.add(2, USER);
  repo.commit('docs: plan tags', 'I-002');

  const lines = output(repo);
  assert.deepEqual(counts(unitLine(lines, 'Q-001')), { added: 3, user: 1, closed: 2 });
  assert.deepEqual(counts(unitLine(lines, 'M-001')), { added: 4, user: 0, closed: 1 });
  assert.deepEqual(counts(unitLine(lines, 'I-002')), { added: 2, user: 2, closed: 0 });
  // With no path, the script reads the project of the current folder.
  const here = count([], repo.root);
  assert.equal(here.status, 0, here.stderr);
  assert.deepEqual(here.stdout.split('\n').filter((line) => line.trim() !== ''), lines);
});

test('M-042.AC-12: a commit that names several units or none counts on a line of its own, not in the line of a unit', () => {
  const repo = new Repo();
  repo.add(6);
  const subjects = { none: 'docs: add the first ideas', row: 'docs: add a row for a routed idea', several: 'chore: release both fixes' };
  const none = { subject: subjects.none, hash: repo.commit(subjects.none) };
  repo.add(1);
  repo.close('B-001');
  repo.commit('docs: close the first fix', 'Q-001');
  repo.add(2);
  repo.close('B-002');
  repo.commit('docs: close the second fix', 'Q-002');
  repo.add(3, USER);
  repo.close('B-003', 'B-004');
  const several = { subject: subjects.several, hash: repo.commit(subjects.several, 'Q-001', 'Q-002') };
  // A backlog row is no unit.
  repo.add(4);
  const row = { subject: subjects.row, hash: repo.commit(subjects.row, 'B-013') };

  const lines = output(repo);
  assert.deepEqual(counts(unitLine(lines, 'Q-001')), { added: 1, user: 0, closed: 1 });
  assert.deepEqual(counts(unitLine(lines, 'Q-002')), { added: 2, user: 0, closed: 1 });
  assert.deepEqual(counts(commitLine(lines, none).replace(none.subject, '')), { added: 6, user: 0, closed: 0 });
  assert.deepEqual(counts(commitLine(lines, several).replace(several.subject, '')), { added: 3, user: 3, closed: 2 });
  assert.deepEqual(counts(commitLine(lines, row).replace(row.subject, '')), { added: 4, user: 0, closed: 0 });
});

test('M-042.AC-12: the total holds the last 10 quicks that closed a row, not an older one, a quick that closed none, or a milestone', () => {
  const repo = new Repo();
  repo.add(100);
  repo.commit('docs: start the backlog', 'I-001');
  let id = 0;
  const quick = (added: number, closed: number) => {
    id += 1;
    repo.add(added);
    repo.closeOldest(closed);
    repo.commit('docs: close a fix', `Q-${String(id).padStart(3, '0')}`);
  };
  quick(7, 5);
  quick(7, 5);
  for (let n = 0; n < 5; n += 1) quick(2, 4);
  quick(9, 0);
  for (let n = 0; n < 5; n += 1) quick(1, 3);
  repo.add(8);
  repo.closeOldest(6);
  repo.commit('docs: close the cart', 'M-001');

  const lines = output(repo);
  assert.deepEqual(counts(unitLine(lines, 'Q-008')), { added: 9, user: 0, closed: 0 });
  totalHas(lines, { added: 15, closed: 35, quicks: 10 });
});

// The output of a project with 3 quicks, each of which adds and closes the given number of rows.
function threeQuicks(added: number, closed: number): string[] {
  const repo = new Repo();
  repo.add(60);
  repo.commit('docs: start the backlog', 'I-001');
  for (const id of ['Q-001', 'Q-002', 'Q-003']) {
    repo.add(added);
    repo.closeOldest(closed);
    repo.commit('docs: close a fix', id);
  }
  return output(repo);
}

test('M-042.AC-12: with fewer than 10 quicks that closed a row, the total says how many it holds, and whether fewer rows were added than closed', () => {
  const fewer = threeQuicks(4, 5);
  const equal = threeQuicks(5, 5);
  const more = threeQuicks(5, 4);
  totalHas(fewer, { added: 12, closed: 15, quicks: 3 });
  totalHas(more, { added: 15, closed: 12, quicks: 3 });
  const verdict = (lines: string[]) => total(lines).replaceAll(/\d+/g, '#');
  assert.notEqual(verdict(fewer), verdict(more), 'the verdict is the same with fewer and with more rows added');
  assert.notEqual(verdict(fewer), verdict(equal), 'as many rows added as closed count as fewer');
  // Only the verdict that fails says no.
  const NO = /\b(?:no|not|never|false)\b/i;
  assert.doesNotMatch(verdict(fewer), NO);
  for (const lines of [equal, more]) assert.match(verdict(lines), NO);
});

test('M-042.AC-12: --since counts only the commits after a tag, or from a date on, also in the total', () => {
  const repo = new Repo();
  repo.add(20);
  repo.commit('docs: start the backlog', 'I-001'); // 2026-01-02
  repo.add(7);
  repo.close('B-001', 'B-002');
  repo.commit('docs: close an old fix', 'Q-001'); // 2026-01-03
  sh(repo.root, 'tag', '-a', 'v0.1.0', '-m', 'v0.1.0');
  repo.add(3);
  repo.close('B-003', 'B-004', 'B-005', 'B-006');
  repo.commit('docs: close a fix', 'Q-002'); // 2026-01-04
  repo.add(2);
  repo.close('B-007', 'B-008', 'B-009', 'B-010', 'B-011');
  repo.commit('docs: close the last fix', 'Q-003'); // 2026-01-05

  const tag = output(repo, '--since', 'v0.1.0');
  assert.ok(!tag.join('\n').includes('Q-001'), tag.join('\n'));
  assert.deepEqual(counts(unitLine(tag, 'Q-002')), { added: 3, user: 0, closed: 4 });
  assert.deepEqual(counts(unitLine(tag, 'Q-003')), { added: 2, user: 0, closed: 5 });
  totalHas(tag, { added: 5, closed: 9, quicks: 2 });

  const date = output(repo, '--since', '2026-01-05');
  assert.doesNotMatch(date.join('\n'), /Q-00[12]/);
  assert.deepEqual(counts(unitLine(date, 'Q-003')), { added: 2, user: 0, closed: 5 });
  totalHas(date, { added: 2, closed: 5, quicks: 1 });
});

test('M-042.AC-12: a path that is no git repo, or has no .specstral/roadmap.md, exits with code 1 and a message that says so', () => {
  const plain = tempDir();
  write(plain, ROADMAP, '# Roadmap\n\n## Backlog\n\n- B-001: The list is wrong (added 2026-01-01)\n');
  const empty = tempDir();
  sh(empty, 'init', '-q', '-b', 'main');
  for (const [path, message] of [[plain, /\bgit\b/i], [empty, /roadmap\.md/]] as const) {
    const result = count([path]);
    assert.equal(result.status, 1, result.stdout + result.stderr);
    // A crash of Node also exits with 1, and prints its stack.
    assert.doesNotMatch(result.stderr, /node:internal|^\s+at /m);
    assert.match(result.stdout + result.stderr, message);
  }
});
