import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, write, ROOT } from './helpers.ts';

// M-035.AC-08 (amended by D-10): the block's revision is its `<!-- specstral:block <n> -->` line, right
// after the start marker (none counts as 1). `status` and `status <ID>` print the Setup: line when the
// block's revision is lower than the template's, or equal with other text; none when it is higher.

const TEMPLATE = readFileSync(join(ROOT, 'plugin/templates/agents-block.md'), 'utf8');
const START = '<!-- specstral:start -->';
const END = '<!-- specstral:end -->';
const REVISION = /^<!-- specstral:block (\d+) -->$/;
const SETUP = 'Setup: the AGENTS.md block is out of date → /specstral:setup';
const OTHERWISE = 'Next: /specstral:plan, or /specstral:quick for a small change to released work';

// The revision of a block text: its second line, else 1.
function revisionOf(block: string): number {
  const match = REVISION.exec(block.split('\n')[1] ?? '');
  return match ? Number(match[1]) : 1;
}

const TEMPLATE_REVISION = revisionOf(TEMPLATE);

// The block with its revision line set to n, or with no revision line (n undefined).
function withRevision(block: string, n: number | undefined): string {
  const lines = block.split('\n');
  assert.equal(lines[0], START);
  const rest = REVISION.test(lines[1] ?? '') ? lines.slice(2) : lines.slice(1);
  return [START, ...(n === undefined ? [] : [`<!-- specstral:block ${n} -->`]), ...rest].join('\n');
}

// The block with one rule line more than the template, right before the end marker.
const withExtraRule = (block: string) => block.replace(END, `- A rule of another plugin version.\n${END}`);

// An AGENTS.md with the block and the user's own lines before and after it.
const agentsMd = (block: string) => `# Agent instructions\n\n- Keep each pull request small.\n\n${block}\n## Notes\n\n- The API runs on port 3000.\n`;

function status(root: string, args: string[] = []): string {
  const result = run(['status', ...args], root);
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

const text = (lines: string[]) => `${lines.join('\n')}\n`;

test('M-035.AC-08: the block template carries its revision line right after the start marker, a revision above 1', () => {
  const lines = TEMPLATE.split('\n');
  assert.equal(lines[0], START);
  assert.match(lines[1] ?? '', REVISION, 'the second line of templates/agents-block.md');
  assert.ok(TEMPLATE_REVISION > 1, `revision ${TEMPLATE_REVISION}: a block with no revision line counts as 1`);
});

test('M-035.AC-08: a block with no revision line and other text prints the Setup line (revision 1 is lower)', () => {
  const root = project();
  write(root, 'AGENTS.md', agentsMd(withExtraRule(withRevision(TEMPLATE, undefined))));
  assert.equal(status(root), text(['specstral dev', SETUP, OTHERWISE]));
});

test('M-035.AC-08: a block of a lower revision prints the Setup line, also when its other text equals the template', () => {
  const root = project();
  const lower = TEMPLATE_REVISION - 1;
  write(root, 'AGENTS.md', agentsMd(withRevision(TEMPLATE, lower)));
  assert.equal(status(root), text(['specstral dev', SETUP, OTHERWISE]), 'equal other text');
  write(root, 'AGENTS.md', agentsMd(withExtraRule(withRevision(TEMPLATE, lower))));
  assert.equal(status(root), text(['specstral dev', SETUP, OTHERWISE]), 'other text');
});

test('M-035.AC-08: a block of the template revision with other text prints the Setup line', () => {
  const root = project();
  write(root, 'AGENTS.md', agentsMd(withExtraRule(withRevision(TEMPLATE, TEMPLATE_REVISION))));
  assert.equal(status(root), text(['specstral dev', SETUP, OTHERWISE]));
});

const I = '.specstral/initiatives/I-001-shop';

// I-001 with M-001 defined, and a backlog row due at M-001.
function shop(): string {
  const root = project();
  write(root, `${I}/plan.md`, '---\nid: I-001\ntitle: shop\nstatus: active\n---\n');
  write(root, `${I}/milestones/M-001-m1/spec.md`, '---\nid: M-001\ntitle: step 1\ntype: feature\nrigor: lean\nuat: no\nstatus: defined\n---\n');
  write(root, '.specstral/roadmap.md', '# Roadmap\n\n## Backlog\n\n- B-001: Round the totals (due M-001) (added 2026-01-02)\n');
  return root;
}

// A higher revision: the next one, and one with more digits, so that a text comparison of the numbers
// ("10" sorts before "2") gets it wrong.
const HIGHER = [TEMPLATE_REVISION + 1, 10 ** String(TEMPLATE_REVISION).length];

for (const args of [[], ['M-001']]) {
  const name = args.length === 0 ? 'specstral status' : 'specstral status <ID>';

  test(`M-035.AC-08: ${name} prints no Setup line for a block of a higher revision with other text`, () => {
    const root = shop();
    const expected = text(['specstral dev', 'I-001 active "shop"', '  M-001 defined "step 1" uat: no', 'Due: B-001 (due M-001) → /specstral:define M-001', 'Next: /specstral:build M-001']);
    for (const higher of HIGHER) {
      write(root, 'AGENTS.md', agentsMd(withExtraRule(withRevision(TEMPLATE, higher))));
      assert.equal(status(root, args), expected, `revision ${higher} over ${TEMPLATE_REVISION}, a rule line more`);
      const less = withRevision(TEMPLATE, higher).replace(/\n- [^\n]*\n(?=<!-- specstral:end -->)/, '\n');
      assert.notEqual(less, withRevision(TEMPLATE, higher));
      write(root, 'AGENTS.md', agentsMd(less));
      assert.equal(status(root, args), expected, `revision ${higher} over ${TEMPLATE_REVISION}, a rule line less`);
    }
  });
}
