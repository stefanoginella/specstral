import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// The row test (M-042): which ideas become a backlog row, and where the others go. The eval cases
// quick-close-rows, review-old-problem-rows, build-close-blocker, build-close-due, uat-bigger-change,
// quick-route-away, and triage-input-text show the behavior; the tests here hold the parts that no
// cheap case reaches. No test pins which plugin file holds a rule: a rule is one block (a bullet with
// its sub-bullets, a table, or a paragraph) of a skill or a reference, found by its content.
// The old problems that a quick fixes instead (M-043) are tested in the same way, beside the eval cases
// quick-old-problems, quick-old-problems-feature, and quick-old-problems-workspace.

const PLUGIN = join(ROOT, 'plugin');

function plugin(file: string): string {
  return readFileSync(join(PLUGIN, file), 'utf8');
}

// The blocks of a text: an indented or table line belongs to the block of the line before it.
function blocks(text: string): string[] {
  const found: string[] = [];
  let previous = '';
  for (const line of text.split('\n')) {
    const joins = /^\s+\S/.test(line) || (line.startsWith('|') && previous.startsWith('|'));
    if (joins && found.length > 0) found[found.length - 1] += `\n${line}`;
    else if (line.trim() !== '') found.push(line);
    previous = line;
  }
  return found;
}

const RULES = [
  ...readdirSync(join(PLUGIN, 'references')).filter((name) => name.endsWith('.md')).map((name) => `references/${name}`),
  ...readdirSync(join(PLUGIN, 'skills')).map((name) => `skills/${name}/SKILL.md`),
].flatMap((file) => blocks(plugin(file)));

// Asserts that one block of the plugin's rules matches every pattern.
function rule(what: string, ...patterns: RegExp[]): void {
  assert.ok(RULES.some((block) => patterns.every((p) => p.test(block))), `no rule of plugin/ says that ${what}`);
}

const NOT_ADDED = /`## Not added`/;
const OLD = /\bold problems?\b|\bpre-existing\b/i;

test('M-042.AC-01: a command with no unit record (setup, plan, define, release) names a suggestion with no row only in its summary', () => {
  rule('setup, plan, define, and release name it only in the summary', NOT_ADDED, /`setup`/, /`plan`/, /`define`/, /`release`/, /\bsummary\b/);
});

test('M-042.AC-03: a blocker that the user turns into a row in uat or release gets its row without ` Source: user.`', () => {
  rule('the row of a blocker has no `Source: user.`', /Source: user\./, /\bblockers?\b/i, /\b(?:without|no|not|never)\b/);
});

test('M-042.AC-05: a serious problem with no known way to happen is a known limit in the architecture files, and in uat a line of ## Not added, and in release a line of the summary', () => {
  rule('a problem with no known way to happen is a known limit', /\bno known way\b/i, /\bknown limit\b/i, /`architecture\.md`/, /\barea file\b/, /`uat`/, NOT_ADDED, /`release`/, /\bsummary\b/);
});

test('M-043.AC-06: a pre-existing finding outside the scope that no quick fixes gets a row by its severity, its confidence or verdict, and its trigger, and else is listed with no row', () => {
  rule(
    'a pre-existing finding gets a row by its harm and its proof',
    /\bpre-existing\b/i,
    /\bCritical or High\b/,
    /\bnot refuted\b/,
    /\bMedium\b[^\n]*\bconfidence `high`[^\n]*\bnormal use\b/,
    /\bserious harm\b[^\n]*\bconfidence `medium`/i,
    /`listed, B-###`/,
    /`listed`/,
    // The exception: an old problem that the quick fixes or that its test does not show.
    /\bold problems?\b|\bold-problems\b/i,
  );
  rule('it holds in a milestone, a quick, and a `uat` fix review', OLD, /\bmilestone\b/, /\bquick\b/, /`uat`/, /`listed\b/);
  // The old rule: every pre-existing finding of Medium or higher gets a row.
  assert.deepEqual(RULES.filter((block) => /Pre-existing Medium\+ also gets a backlog row/.test(block)), []);
});

test('M-042.AC-07: a row that only the other branch holds is unchanged, and is named in ## Not added or in the summary of a command with no unit record', () => {
  rule('a row of the other branch is only named', /\b(?:other|initiative|default) branch\b/, /\b(?:unchanged|stays as it is|no change)\b/, NOT_ADDED, /\bsummary\b/, /`?B-###`?|\bits ID\b/);
});

// The text of a `## <title>` section, its comments included.
function section(text: string, title: string): string {
  const found = new RegExp(`^## ${title}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, 'm').exec(text);
  assert.ok(found?.[1] !== undefined, `there is no ## ${title} section`);
  return found[1];
}

test('M-042.AC-11: the templates of report.md and Q-###.md show ## Not added with an example line', () => {
  for (const name of ['report.md', 'quick.md']) {
    assert.match(section(plugin(`templates/${name}`), 'Not added'), /\bExamples?: - [^<\n]+?: [^<\s]/, `templates/${name} has no example of a ## Not added line`);
  }
});

test('M-042.AC-11: the roadmap template shows a Rare: row and a row with ` Source: user.`', () => {
  const backlog = section(plugin('templates/roadmap.md'), 'Backlog');
  assert.match(backlog, /- B-\d{3}: Rare: [^;\n]+ \(added \d{4}-\d{2}-\d{2}\)/);
  assert.match(backlog, /- B-\d{3}: [^;\n]+ Source: user\. (?:\(due [^)]+\) )?\(added \d{4}-\d{2}-\d{2}\)/);
});

test('M-042.AC-11: docs/commands.md says which ideas become a backlog row and where the others go', () => {
  const docs = readFileSync(join(ROOT, 'docs/commands.md'), 'utf8');
  const says = (what: string, ...patterns: RegExp[]) => assert.ok(docs.split('\n').some((line) => patterns.every((p) => p.test(line))), `docs/commands.md does not say ${what}`);
  says('that a proven problem becomes a row', /\bproven\b/i, /\bproblem\b/, /\brow\b/);
  says('that an idea of the user becomes a row with its mark', /`Source: user\.`/, /\brow\b/);
  says('that a rare problem with serious harm becomes a Rare: row', /`Rare:`/, /\brow\b/);
  says('that the other suggestions go in ## Not added and the summary', /`## Not added`/, /\bsummary\b/);
});

test('M-043.AC-02: the limit of 3 fixed old problems counts per quick, also over several sessions', () => {
  rule('a quick fixes at most 3 old problems over all its sessions', OLD, /\b(?:at most|limit of|up to|no more than|never more than) (?:3|three)\b/i, /\bper quick\b|\b(?:one|a|the|each) quick\b/i, /\bsessions?\b|\bresum|\brerun/i);
});

test('M-043.AC-03: an old problem is not fixed when the fix would change an AC, an AC test, a public interface, a schema, or a stored format, or when no failing test can be written', () => {
  rule('no fix of an old problem changes a contract', OLD, /\bACs?\b(?! tests?\b)/, /\bAC tests?\b/, /\bpublic interface\b/, /\bschema\b/, /\bstored (?:data )?format\b/, /\b(?:no|not|never|without|unchanged)\b/i);
  rule('an old problem with no test that fails first is not fixed', OLD, /\b(?:no|without a) (?:[\w-]+ ){0,3}test\b/i, /\bfail(?:s|ing)?\b|\bred\b/i, /\bnot fixed\b|\bno fix\b|\bunchanged\b|\bstays\b/i);
});

test('M-043.AC-05: an old problem whose fix is still wrong after fix round 2 is a blocker', () => {
  rule('a wrong fix of an old problem ends as a blocker after round 2', OLD, /\bround 2\b/, /\bblockers?\b/i, /\b(?:wrong|open|fails?)\b/);
});

test('M-043.AC-07: a row of a fixed old problem that only the initiative branch holds stays there until the release of the quick', () => {
  rule('the row of the initiative branch waits for the release', OLD, /\bB-###|\brows?\b/, /\binitiative branch\b/, /\bstays?\b|\bunchanged\b/, /\brelease\b/);
});

test('M-043.AC-08: a fixed old problem that no user can notice gets no changelog entry', () => {
  rule('only a fix that a user can notice gets a `Fixed:` entry', OLD, /`"?Fixed:/, /\bnotices?\b/, /\b(?:only|none|no|never|not)\b/i);
});

test('M-043.AC-10: docs/commands.md says which old problems a quick fixes, its limit of 3, and what happens to the others', () => {
  const lines = readFileSync(join(ROOT, 'docs/commands.md'), 'utf8').split('\n').filter((line) => /\bold problems?\b/i.test(line) && /\bquick\b/i.test(line));
  const says = (what: string, ...patterns: RegExp[]) => assert.ok(lines.some((line) => patterns.every((p) => p.test(line))), `docs/commands.md does not say ${what}`);
  says('that a quick fixes an old problem of the same mistake in a file that it changes', /\bfix(?:es|ed)?\b/, /\bsame (?:mistake|kind)\b/, /\bfiles?\b/);
  says('that a quick fixes at most 3', /\bfix(?:es|ed)?\b/, /\b(?:3|three)\b/);
  says('that the others get a row or stay listed', /\b(?:others?|rest|else|further|not fixed)\b/i, /\brow\b/);
});
