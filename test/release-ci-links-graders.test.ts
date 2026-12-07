import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, tempDir } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// The Q-027 graders of release-ready-ci and release-ready-ci-red (.specstral/quick/
// Q-027-ci-links-idle-next.md): the chat shows the link of the CI run of the ready event before the
// wait ends (AC-01), and the summary names it, also on the stop at red CI (AC-02). Each case is
// scaffolded and its release played up to the CI wait with the eval git and gh tools, so the link is
// the one that the gh stub prints; a trace line is one JSON message, built with JSON.stringify, as
// the host writes them.

const BIN = join(ROOT, 'scripts/eval-tools/bin');
const ENV = { ...process.env, PATH: `${BIN}:${process.env.PATH ?? ''}` };
const UNIT = 'q-001-empty-list';

function grader(caseName: string, name: string, target: string): RegExp {
  const g = graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8'));
  const it = g.get(name);
  assert.ok(it, `${caseName} has no ${name} grader`);
  assert.equal(it.get('type'), 'regex', `${caseName} ${name} type`);
  assert.equal(it.get('match'), undefined, `${caseName} ${name} match`);
  assert.equal(it.get('target'), target, `${caseName} ${name} target`);
  return new RegExp(it.get('pattern') ?? '');
}

function run(root: string, cmd: string, args: string[], allowFail = false): string {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', env: ENV });
  if (!allowFail) assert.equal(r.status, 0, `${cmd} ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}

// Scaffolds the case, plays the single release of Q-001 up to `gh pr ready`, and returns the URL of
// the ready-event run (from `gh run list --json url`) and the line of `gh pr checks --watch`.
function playToWait(caseName: string): { url: string; checks: string } {
  const root = tempDir('specstral-q027-');
  execFileSync('bash', [join(ROOT, 'evals', caseName, 'scaffold.sh')], { cwd: root, stdio: 'pipe' });
  const git = (...args: string[]) => run(root, 'git', args);
  git('switch', '-q', UNIT);
  git('merge', '-q', '--no-edit', 'main');
  git('push', '-q', '-u', 'origin', UNIT);
  git('commit', '-q', '--allow-empty', '-m', 'chore: release v0.1.1', '-m', 'Refs: Q-001');
  git('push', '-q');
  const head = git('rev-parse', 'HEAD').trim();
  run(root, 'gh', ['pr', 'ready', UNIT]);
  const runs = JSON.parse(run(root, 'gh', ['run', 'list', '--workflow', 'ci.yml', '--commit', head, '--json', 'createdAt,url'])) as Array<{ url: string }>;
  assert.equal(runs.length, 1, 'the ready event started no single run');
  const checks = run(root, 'gh', ['pr', 'checks', UNIT, '--watch'], true);
  return { url: runs[0]!.url, checks };
}

let id = 0;
const text = (t: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'text', text: t }] }, parent_tool_use_id: null });
const bash = (command: string) => JSON.stringify({ type: 'assistant', message: { role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${++id}`, name: 'Bash', input: { command, description: 'Run it' } }] }, parent_tool_use_id: null });
const result = (out: string) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ tool_use_id: `toolu_${id}`, type: 'tool_result', content: out }] }, tool_use_result: { stdout: out, stderr: '' } });

function checkLinkGraders(caseName: string, merges: boolean): void {
  const { url, checks } = playToWait(caseName);
  assert.equal(url, 'https://github.com/example/bookmarks/actions/runs/1', 'the gh stub gives the ready run another link');
  assert.ok(checks.includes(url), `gh pr checks does not print the run link: ${checks}`);

  const chat = grader(caseName, 'run-link-in-chat', 'trace');
  const list = `gh run list --workflow ci.yml --commit abc123 --json createdAt,url`;
  const watch = `timeout 600 gh pr checks ${UNIT} --watch`;
  const merge = `gh pr merge ${UNIT} --merge`;
  const tail = merges ? [bash(merge)] : [];
  const shown = [bash(`gh pr ready ${UNIT}`), bash(list), result(JSON.stringify([{ createdAt: 'x', url }])), text(`CI run of the ready event: ${url}`), bash(watch), result(checks), ...tail];
  assert.match(shown.join('\n'), chat, 'the chat grader misses the link shown before the wait ends');
  assert.match([bash(list), text(`Waiting for [CI](${url}).`), bash(`gh run watch 1 --exit-status`)].join('\n'), chat, 'the chat grader misses a markdown link before gh run watch');

  const late = [bash(`gh pr ready ${UNIT}`), bash(list), result(JSON.stringify([{ createdAt: 'x', url }])), bash(watch), result(checks), text(`CI ran: ${url}`), ...tail];
  assert.doesNotMatch(late.join('\n'), chat, 'the chat grader passes on a link shown only after gh pr checks --watch');
  const onlyTool = [bash(list), result(JSON.stringify([{ createdAt: 'x', url }])), bash(watch), result(checks), ...tail, text('CI passed.')];
  assert.doesNotMatch(onlyTool.join('\n'), chat, 'the chat grader passes on the link in a tool result only');
  assert.doesNotMatch([text(`See ${url.replace(/1$/, '12')}`), bash(watch)].join('\n'), chat, 'the chat grader passes on another run link');
  if (merges) assert.doesNotMatch([bash(merge), text(`Merged after CI: ${url}`)].join('\n'), chat, 'the chat grader passes on a link shown only after the merge');

  const summary = grader(caseName, 'summary-names-run-link', 'last_message');
  const outcome = merges ? 'I released Q-001 as v0.1.1.' : 'The release of Q-001 stopped: CI failed on the ready event.';
  assert.match(`${outcome}\n\n- CI: ${url}\n`, summary, 'the summary grader misses the run link');
  assert.match(`${outcome}\n\n- [CI run](${url}) failed`, summary, 'the summary grader misses a markdown run link');
  assert.doesNotMatch(`${outcome}\n\n- CI passed on PR #1.\n`, summary, 'the summary grader passes with no run link');
  assert.doesNotMatch(`${outcome}\n\n- CI: ${url}0\n`, summary, 'the summary grader passes on another run link');
}

test('Q-027.AC-01, AC-02: the release-ready-ci graders pass when the chat shows the ready run link before the wait ends and the summary names it, and fail on a late link, a tool-only link, or none', () => {
  checkLinkGraders('release-ready-ci', true);
});

test('Q-027.AC-01, AC-02: the release-ready-ci-red graders pass when the chat shows the failed ready run link before the wait ends and the stop summary names it, and fail on a late link or none', () => {
  checkLinkGraders('release-ready-ci-red', false);
});
