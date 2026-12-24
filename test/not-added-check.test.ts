import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WS_QUICK, project, run, write, wsQuick } from './helpers.ts';

// The record section `## Not added` (M-042): the suggestions that got no backlog row, one line each,
// `- <suggestion>: <reason>`, in the report.md of a milestone and in the Q-###.md of a quick.

const DIR = '.specstral/initiatives/I-001-shop';
const REPORT = `${DIR}/milestones/M-001-cart/report.md`;
const FORM = '- <suggestion>: <reason>';

// Runs check on a project whose record holds the section with the lines, and returns its exit code and output.
type Check = (lines: string[]) => { status: number | null; stdout: string };

function reportCheck(): Check {
  const root = project();
  write(root, `${DIR}/plan.md`, '---\nid: I-001\ntitle: shop\nstatus: active\n---\n\n## Milestones\n\n| ID | Slug | Type | Rigor | Goal | Scope sketch |\n|---|---|---|---|---|---|\n| M-001 | cart | | | → spec.md | |\n');
  write(root, `${DIR}/milestones/M-001-cart/spec.md`, '---\nid: M-001\ntitle: cart\ntype: feature\nrigor: lean\nuat: no\nstatus: planned\n---\n\n## Acceptance criteria\n\n- AC-01: The cart shows the total, when an item is added.\n');
  return (lines) => {
    write(root, REPORT, `---\nid: M-001\n---\n\n## Not added\n\n${lines.join('\n')}\n`);
    return run(['check', 'M-001'], root);
  };
}

function quickCheck(): Check {
  const root = project();
  const text = wsQuick(root);
  return (lines) => {
    write(root, WS_QUICK, `${text}\n## Not added\n\n${lines.join('\n')}\n`);
    return run(['check', 'Q-001'], root);
  };
}

const RECORDS = [['report.md', reportCheck], ['Q-###.md', quickCheck]] as const;

const GOOD = [
  '- `cart --json`: a new option, and no problem behind it',
  '- Test for an empty title: no bug behind it: the run printed the right title',
];

const BAD: Array<[string, string]> = [
  ['a line with no reason', '- A JSON option for the cart'],
  ['a line with an empty reason', '- A JSON option for the cart:'],
  ['a line with no suggestion', '- : no problem behind it'],
  ['a line that is no list item', 'A JSON option for the cart: no problem behind it'],
];

for (const [record, checker] of RECORDS) {
  test(`M-042.AC-10: check accepts the lines "${FORM}" in ## Not added of ${record}, and prints an error that names the form for a line of another form`, () => {
    const check = checker();
    const good = check(GOOD);
    assert.equal(good.stdout.trim(), 'check: 0 errors, 0 warnings');
    assert.equal(good.status, 0);
    for (const [what, line] of BAD) {
      const bad = check([GOOD[0]!, line]);
      assert.equal(bad.status, 1, `${what} passes: ${bad.stdout}`);
      const errors = bad.stdout.split('\n').filter((l) => l.startsWith('error '));
      assert.equal(errors.length, 1, `${what}: ${bad.stdout}`);
      assert.ok(errors[0]!.includes('## Not added') && errors[0]!.includes(FORM), `the error for ${what} does not name the section and its form: ${errors[0]}`);
    }
  });
}
