import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, read, ROOT } from './helpers.ts';

// The record siblings of a milestone report.md (M-022): a section's detail in report-<topic>.md.

const I = '.specstral/initiatives/I-001-shop';
const DIR = `${I}/milestones/M-001-cart`;
const REPORT = `${DIR}/report.md`;
const EVALS = `${DIR}/report-evals.md`;
const Q = '.specstral/quick/Q-002-footer.md';

const PLAN = '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Summary\n\nA shop.\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n';
const SPEC = `---\nid: M-001\ntitle: cart\ntype: docs\nrigor: lean\nuat: no\nstatus: done\nspec_hash: ${'a'.repeat(64)}\n---\n\n## Goal\n\nThe cart docs.\n\n## Acceptance criteria\n\n- AC-01: The README names the cart, when a reader opens it.\n`;

// A report.md with a short ## Eval runs section; `link` is the line that points to the sibling.
function report(link = '- Run detail: [eval runs](report-evals.md)', extra = ''): string {
  return `---\nid: M-001\n---\n\n## Checklist\n\n- [x] AC-01: the README names the cart\n- [x] review\n- [x] verify\n\n## Eval runs\n\n${link}\n${extra}`;
}

const SIBLING = '# M-001 report.md: ## Eval runs\n\n## Runs\n\n- run 1: 1.00\n';

function base(files: Record<string, string> = {}): string {
  const root = project();
  write(root, `${I}/plan.md`, PLAN);
  write(root, `${DIR}/spec.md`, SPEC);
  write(root, REPORT, report());
  write(root, EVALS, padded(SIBLING, 6_000));
  for (const [path, content] of Object.entries(files)) write(root, path, content);
  return root;
}

function check(root: string, ...args: string[]) {
  return run(['check', ...args], root);
}

function issues(root: string, ...args: string[]): string[] {
  return check(root, ...args).stdout.trim().split('\n').slice(0, -1);
}

// Pads a file to exactly n chars with one long line.
function padded(head: string, n: number): string {
  const rest = n - [...head].length - 1;
  assert.ok(rest > 0);
  return `${head}${'x'.repeat(rest)}\n`;
}

// M-022.AC-02
test('M-022.AC-02: a sibling that report.md links from its section passes check', () => {
  const root = base({ [REPORT]: padded(report(), 25_000) });
  assert.deepEqual(issues(root).filter((l) => !/ summary: /.test(l)), []);
  assert.equal(check(root).status, 0);
});

// M-022.AC-01
test('M-022.AC-01: a link to a missing sibling fails and names the record, its line, and the file', () => {
  const root = base({ [REPORT]: padded(report('- Run detail: [eval runs](report-evals.md)\n- Review detail: [review](report-review.md)'), 25_000) });
  const result = check(root);
  assert.equal(result.status, 1);
  const found = result.stdout.split('\n').filter((l) => l.startsWith('error '));
  assert.equal(found.length, 1, result.stdout);
  assert.match(found[0] ?? '', /^error \.specstral\/initiatives\/I-001-shop\/milestones\/M-001-cart\/report\.md:14 sibling-link: .*report-review\.md.* Next: \S/);
  assert.equal(check(root, 'M-001').status, 1, 'check <ID> also fails');
});

// M-022.AC-02
test('M-022.AC-02: a sibling that report.md links only in a code span, in a comment, or not at all warns', () => {
  for (const link of ['- Run detail: `[eval runs](report-evals.md)`', '<!-- [eval runs](report-evals.md) -->', '- Run detail: in the eval runs file']) {
    const root = base({ [REPORT]: padded(report(link), 25_000) });
    const found = issues(root).filter((l) => !/ (summary|template-comment): /.test(l));
    assert.equal(found.length, 1, `${link}\n${found.join('\n')}`);
    assert.match(found[0] ?? '', /^warn \.specstral\/initiatives\/I-001-shop\/milestones\/M-001-cart\/report-evals\.md sibling-link: report\.md does not link report-evals\.md.* Next: \S/, link);
    assert.equal(check(root).status, 0, link);
  }
});

// M-022.AC-03
test('M-022.AC-03: a linked sibling over 30,000 chars, with a template comment, or with an empty section warns', () => {
  let root = base({ [REPORT]: padded(report(), 25_000), [EVALS]: padded(SIBLING, 30_001) });
  let found = issues(root).filter((l) => !/ summary: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+\/report-evals\.md cap: .*30,001 chars, over the soft cap of 30,000\. Next: \S/);

  root = base({ [REPORT]: padded(report(), 25_000), [EVALS]: padded(`${SIBLING}\n<!-- One line per run. -->\n`, 6_000) });
  found = issues(root).filter((l) => !/ summary: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+\/report-evals\.md:\d+ template-comment: /);
  assert.match(issues(root, 'M-001').join('\n'), /report-evals\.md:\d+ template-comment: /);

  root = base({ [REPORT]: padded(report(), 25_000), [EVALS]: padded('# M-001 report.md: ## Eval runs\n\n## Spend\n\n## Runs\n\n- run 1: 1.00\n', 6_000) });
  found = issues(root).filter((l) => !/ summary: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+\/report-evals\.md:\d+ empty-section: ## Spend has no content\./);
  assert.match(issues(root, 'M-001').join('\n'), /report-evals\.md:\d+ empty-section: /);
});

// M-022.AC-04
test('M-022.AC-04: a sibling that the record does not need warns, and so does a third sibling', () => {
  const root = base({ [REPORT]: padded(report(), 20_000), [EVALS]: padded(SIBLING, 10_000) });
  assert.deepEqual(issues(root).filter((l) => !/ summary: /.test(l)), [], '30,000 chars together is the cap: no warning at 30,000');
  write(root, EVALS, padded(SIBLING, 9_999));
  let found = issues(root).filter((l) => !/ summary: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+M-001-cart\/report-evals\.md sibling-needed: .*not needed.* Next: \S/);
  assert.equal(check(root).status, 0);

  const three = report('- Run detail: [eval runs](report-evals.md)\n- Review detail: [review](report-review.md)\n- Findings detail: [findings](report-findings.md)');
  write(root, REPORT, padded(three, 25_000));
  write(root, EVALS, padded(SIBLING, 10_000));
  write(root, `${DIR}/report-review.md`, padded('# M-001 report.md: ## Review rounds\n\n## Rounds\n\n- round 1\n', 10_000));
  write(root, `${DIR}/report-findings.md`, padded('# M-001 report.md: ## Findings\n\n## Findings\n\n- F-01\n', 10_000));
  found = issues(root).filter((l) => !/ summary: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+M-001-cart\/report\.md:\d+ sibling-count: .*third sibling.* Next: \S/);
  assert.match(found[0] ?? '', /report-findings\.md/, 'it names the third sibling');
});

// M-022.AC-05
test('M-022.AC-05: the cap warning of a milestone report.md names the move to a linked report-<topic>.md in its Next', () => {
  const root = base({ [REPORT]: padded(report(), 30_001) });
  const found = issues(root).filter((l) => / cap: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \S+M-001-cart\/report\.md cap: report\.md is 30,001 chars, over the soft cap of 30,000\. Next: .*report-<topic>\.md/);
  assert.match(found[0] ?? '', /Next: .*(move|moves) .*section/);
});

// M-022.AC-06
test('M-022.AC-06: the quick file cap is 10,000 chars, and a new quick shows it in its top comment', () => {
  const quick = (n: number) => padded(`---\nid: Q-002\ntitle: footer\ntype: feature\nrigor: lean\nstatus: planned\n---\n\n## Spec\n\nFix the footer.\n\n`, n);
  const root = base({ [Q]: quick(9_500) });
  assert.deepEqual(issues(root).filter((l) => / cap: /.test(l)), []);
  write(root, Q, quick(10_500));
  const found = issues(root).filter((l) => / cap: /.test(l));
  assert.equal(found.length, 1, found.join('\n'));
  assert.match(found[0] ?? '', /^warn \.specstral\/quick\/Q-002-footer\.md cap: the quick file is 10,500 chars, over the soft cap of 10,000\./);

  const fresh = project();
  const made = run(['new', 'Q', 'fix-typo'], fresh);
  assert.equal(made.status, 0, made.stdout + made.stderr);
  const top = /<!--(.*?)-->/s.exec(read(fresh, '.specstral/quick/Q-001-fix-typo.md'))?.[1] ?? '';
  assert.match(top, /^ Cap: 10,000 chars /);
});

// M-022.AC-08: the migration of this repo's I-004 records.
const I004 = join(ROOT, '.specstral/initiatives/I-004-whole-repo-review/milestones');
const EVAL_SECTIONS = ['Red runs', 'Runs', 'Manual checks', 'Spend'];

function folder(id: string): string {
  const name = readdirSync(I004).find((n) => n.startsWith(`${id}-`));
  assert.ok(name, id);
  return join(I004, name);
}

test('M-022.AC-08: the I-004 folders hold no eval-runs.md or review-findings.md, and the siblings of the migration', () => {
  for (const name of readdirSync(I004)) {
    for (const old of ['eval-runs.md', 'review-findings.md']) assert.equal(existsSync(join(I004, name, old)), false, `${name}/${old}`);
  }
  for (const id of ['M-013', 'M-014', 'M-015', 'M-016', 'M-019']) {
    const text = readFileSync(join(folder(id), 'report-evals.md'), 'utf8');
    const headings = [...text.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    assert.ok(headings.length > 0, id);
    assert.deepEqual(headings, EVAL_SECTIONS.filter((s) => headings.includes(s)), `${id}: only ${EVAL_SECTIONS.join(', ')}, in that order`);
  }
  assert.ok(existsSync(join(folder('M-015'), 'report-review.md')), 'M-015 report-review.md');
  assert.ok(existsSync(join(folder('M-019'), 'report-findings.md')), 'M-019 report-findings.md');
  assert.deepEqual(readdirSync(folder('M-017')).filter((n) => n.startsWith('report-')), [], 'M-017 has no sibling');
});

function markdown(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === '.local' ? [] : markdown(path);
    return e.name.endsWith('.md') ? [path] : [];
  });
}

test('M-022.AC-08: no link or path in .specstral/ names an eval-runs.md or review-findings.md, but the D-19 row and the M-022 spec', () => {
  const allowed = ['.specstral/initiatives/I-004-whole-repo-review/plan.md', '.specstral/initiatives/I-004-whole-repo-review/milestones/M-022-record-siblings/spec.md'];
  for (const path of markdown(join(ROOT, '.specstral'))) {
    const rel = path.slice(ROOT.length + 1);
    const lines = readFileSync(path, 'utf8').split('\n').filter((l) => /eval-runs\.md|review-findings\.md/.test(l));
    if (rel === allowed[0]) {
      assert.ok(lines.every((l) => l.startsWith('| D-19 |')), `${rel}: only the D-19 row`);
      continue;
    }
    if (rel === allowed[1]) continue;
    assert.deepEqual(lines, [], rel);
  }
});

test('M-022.AC-08: check prints no sibling or cap warning for an I-004 record', () => {
  const result = run(['check'], ROOT);
  const found = result.stdout.split('\n').filter((l) => l.startsWith('warn .specstral/initiatives/I-004-whole-repo-review/milestones/') && /\/report(-[a-z0-9-]+)?\.md(:\d+)? (cap|sibling-[a-z]+): /.test(l));
  assert.deepEqual(found, []);
});
