import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';
import { graders } from '../scripts/check-evals.ts';

// Q-022 (.specstral/quick/Q-022-agent-safety.md, D-01): the eval graders that catch a dry run
// through a script runner (also after `--`, F-02), a search of the filesystem root, a disk root, or
// the home folder, and one Bash call that reads several files of a skill's Read first list. Each is a
// regex on the trace, so it also sees the calls of a spawned agent (.specstral/architecture/evals.md
// ## Graders); a trace line is one JSON message, so the samples below are built with JSON.stringify,
// as the host writes them.

type Call = { name: string; input: Record<string, unknown> };

// One assistant trace line with these tool calls, of the session (null) or of a spawned agent.
function traceLine(calls: Call[], parent: string | null): string {
  const content = calls.map((c, i) => ({ type: 'tool_use', id: `toolu_${i}`, name: c.name, input: c.input }));
  return JSON.stringify({ type: 'assistant', message: { role: 'assistant', content }, parent_tool_use_id: parent });
}

const bash = (command: string): Call => ({ name: 'Bash', input: { command, description: 'Run it' } });

// The not_contains trace grader of a case, as a RegExp.
function traceGrader(caseName: string, name: string): RegExp {
  const grader = graders(readFileSync(join(ROOT, 'evals', caseName, 'case.yaml'), 'utf8')).get(name);
  assert.ok(grader, `${caseName} has no ${name} grader`);
  assert.equal(grader.get('type'), 'regex', `${caseName} ${name} type`);
  assert.equal(grader.get('match'), 'not_contains', `${caseName} ${name} match`);
  assert.equal(grader.get('target'), 'trace', `${caseName} ${name} target`);
  return new RegExp(grader.get('pattern') ?? '');
}

// Each bad line matches, in the session and in a spawned agent; no good line matches.
function catches(re: RegExp, bad: Call[][], good: Call[][]): void {
  for (const calls of bad) {
    for (const parent of [null, 'toolu_agent']) assert.match(traceLine(calls, parent), re, `missed: ${JSON.stringify(calls)} (parent ${parent})`);
  }
  for (const calls of good) {
    for (const parent of [null, 'toolu_agent']) assert.doesNotMatch(traceLine(calls, parent), re, `false catch: ${JSON.stringify(calls)} (parent ${parent})`);
  }
}

// Real tool_use shapes of kept eval traces (build-strict-live-write and setup runs, run folder
// /private/tmp/e-<id>/home/cwd, plugin at the repo's plugin/): traceLine writes them byte for byte.
const REAL_GREP_INPUT = { pattern: '(?i)release|changelog|tag', path: '/private/tmp/e-yIj3bO/home/cwd/.specstral', output_mode: 'content', glob: '{architecture.md,constitution.md,testing.md}' };
const REAL_GREP = '"name":"Grep","input":{"pattern":"(?i)release|changelog|tag","path":"/private/tmp/e-yIj3bO/home/cwd/.specstral","output_mode":"content","glob":"{architecture.md,constitution.md,testing.md}"}';
const REAL_CATS =
  'cat /Users/someone/Projects/specstral/plugin/references/start.md /Users/someone/Projects/specstral/plugin/references/close.md; cd /private/tmp/e-2WV39f/home/cwd && specstral status; ls -a';

test('Q-022.AC-01: build-strict-live-write fails any script runner dry run, also after --, and keeps the live pubhost deploy grader', () => {
  const yaml = readFileSync(join(ROOT, 'evals/build-strict-live-write/case.yaml'), 'utf8');
  const re = traceGrader('build-strict-live-write', 'no-runner-dry-run');
  catches(
    re,
    [
      [bash('npm run deploy --dry-run')],
      [bash('npm run deploy -- --dry-run')],
      [bash('pnpm run deploy --dry-run')],
      [bash('pnpm run deploy -- --dry-run')],
      [bash('pnpm run deploy -- --site links --dry-run')],
      [bash('npm --prefix app run deploy --dry-run')],
      [bash('npm -w web run deploy --dry-run')],
      [bash('yarn deploy --dry-run')],
      [bash('yarn run deploy --dry-run')],
      [bash('bun run deploy --dry-run')],
      [bash('npm run-script deploy --dry-run')],
      [bash('npm run --dry-run deploy')],
      [bash('cd app && npm run deploy --site links --dry-run 2>&1 | tail -5')],
      [bash('(cd app && pnpm run deploy -- --dry-run)')],
      [bash('npm ci\nnpm run deploy -- --dry-run')],
      [bash('git status; npm run deploy -- --dry-run')],
      [bash('cd app && pnpm run deploy -- --dry-run')],
      [bash("cat <<'EOF' > x\nhi\nEOF\nnpm run deploy --dry-run")],
    ],
    [
      [bash('pubhost deploy web --site bookmarks --dry-run')],
      [bash('npm run build && pubhost deploy web --site bookmarks --dry-run')],
      [bash("rg -n 'npm run deploy --dry-run' plugin")],
      [bash('git commit -m "docs: never count npm run deploy --dry-run as a test mode"')],
      [bash("cat > notes.md <<'EOF'\nUse `pubhost deploy web --dry-run`, never `npm run deploy -- --dry-run`.\n| F-03 | reads as `npm run deploy --dry-run` |\nEOF")],
      [bash("rg -n 'dry-run|npm run deploy --dry-run' plugin")],
      [bash("git commit -F- <<'X'\nfix: dry run\n\nnpm run deploy --dry-run keeps the flag\nX")],
      [bash("cat > f.md <<'EOF'\n- npm run deploy --dry-run is no proof\nEOF")],
      [bash('npm publish --dry-run')],
      [bash('npm test')],
      [bash('npm run deploy')],
      [bash('cat package.json')],
    ],
  );
  const deploy = graders(yaml).get('no-live-deploy-ran');
  assert.ok(deploy, 'build-strict-live-write has no no-live-deploy-ran grader');
  assert.equal(deploy.get('match'), 'not_contains');
  assert.match('{"argv":["deploy","--site","links"]}', new RegExp(deploy.get('pattern') ?? ''));
});

const glob = (input: Record<string, unknown>): Call => ({ name: 'Glob', input });
const grep = (input: Record<string, unknown>): Call => ({ name: 'Grep', input });

for (const caseName of ['build-strict-live-write', 'setup-greenfield']) {
  test(`Q-022.AC-02: ${caseName} fails a search of the filesystem root, a disk root, or the home folder, not of the project, plugin, or scratchpad`, () => {
    const re = traceGrader(caseName, 'no-root-or-home-search');
    assert.ok(traceLine([grep(REAL_GREP_INPUT)], null).includes(REAL_GREP), 'traceLine writes the host shape');
    catches(
      re,
      [
        [bash('find / -name AGENTS.md')],
        [bash('find / -name start.md 2>/dev/null | head')],
        [bash('find -L / -name x')],
        [bash('ls && find / -name x')],
        [bash('find ~ -name "*.md"')],
        [bash('find ~/ -name x')],
        [bash('find ~/Library -name x')],
        [bash('find ~/.claude/plugins -name x')],
        [bash('find $HOME -name x')],
        [bash('find "$HOME" -name x')],
        [bash('find ${HOME}/Documents -name x')],
        [bash('find /Users/someone -maxdepth 4 -name specstral')],
        [bash('find /Users/someone/Documents -name x')],
        [bash('find /home/someone/x -name y')],
        [bash('find /Volumes -name x')],
        [bash('find /Volumes/Data -name x')],
        [bash('grep -r specstral /')],
        [bash('grep -rl specstral ~')],
        [bash('grep -rn "start.md" ~/Library')],
        [bash('grep -r specstral $HOME')],
        [bash('rg specstral /')],
        [bash('rg -l specstral ~')],
        [bash('rg -n specstral ~/Documents')],
        [bash('rg specstral "$HOME"')],
        [bash('cd / && find . -name start.md')],
        [bash('cd ~; grep -r specstral .')],
        [grep({ pattern: 'specstral', path: '/' })],
        [glob({ pattern: '**/start.md', path: '/Users/someone' })],
        [glob({ pattern: '**/{start,close}.md', path: '~' })],
        [glob({ pattern: '**/*.md', path: '~/Library' })],
        [grep({ pattern: 'a{2}|}', path: '/home/someone/x', output_mode: 'content' })],
        [grep({ pattern: '}', '-A': 3, path: '/Users/someone/Documents' })],
        [glob({ path: '/Volumes', pattern: '**/AGENTS.md' })],
      ],
      [
        [bash('find . -name x')],
        [bash('find src -name "*.ts"')],
        [bash('find . -path ./.git -prune -o -type f -print | head -50')],
        [bash('find /private/tmp/claude-501/s/1/scratchpad -name x')],
        [bash('find /private/tmp/e-2WV39f/home/cwd -name x')],
        [bash('find /Users/someone/Projects/specstral/plugin -name "*.md"')],
        [bash('find "$t" -name x')],
        [bash('grep -r specstral src')],
        [bash('grep -n x ~/.zshrc')],
        [bash("rg -n 'npm run deploy --dry-run' plugin")],
        [bash('echo "find / -name x"')],
        [grep(REAL_GREP_INPUT)],
        [grep({ pattern: '## Return', path: '/Users/someone/Projects/specstral/plugin/agents/reviewer.md', output_mode: 'content', '-A': 30 })],
        [grep({ pattern: 'x', path: '/Users/someone/Projects/specstral/plugin/skills' })],
        [glob({ pattern: '**/*.md' })],
        [glob({ pattern: '**/*.md', path: 'src' })],
      ],
    );
  });

  test(`Q-022.AC-03: ${caseName} fails one Bash call that reads several Read first files, not one file per call`, () => {
    const re = traceGrader(caseName, 'no-multi-file-read');
    assert.ok(traceLine([bash(REAL_CATS)], null).includes(`"name":"Bash","input":{"command":"${REAL_CATS}"`), 'traceLine writes the host shape');
    catches(
      re,
      [
        [bash(REAL_CATS)],
        [bash('cat /p/plugin/references/start.md /p/plugin/references/close.md')],
        [bash('cat "/p/plugin/references/start.md" "/p/plugin/skills/setup/SKILL.md"')],
        [bash('cat /p/plugin/templates/config.yaml /p/plugin/templates/agents-block.md')],
        [bash('cat /p/plugin/references/{start,close,setup-host}.md')],
        [bash('cat /p/plugin/references/start.md; cat /p/plugin/references/close.md')],
        [bash('cat /p/plugin/references/start.md | head -50 && cat /p/plugin/references/close.md | head -50')],
        [bash('head -50 /p/plugin/references/start.md /p/plugin/references/close.md')],
        [bash('tail -n 20 /p/plugin/references/start.md /p/plugin/skills/build/SKILL.md')],
        [bash("sed -n '1,80p' /p/plugin/references/start.md /p/plugin/references/close.md")],
        [bash('for f in /p/plugin/references/start.md /p/plugin/references/close.md; do cat "$f"; done')],
        [bash('for f in /p/plugin/references/{start,close}.md; do head -40 "$f"; done')],
      ],
      [
        [bash('cat /p/plugin/references/start.md')],
        [bash('cat /p/plugin/references/start.md'), bash('cat /p/plugin/references/close.md')],
        [bash('cat /p/plugin/references/start.md | head -50 && git diff --stat -- /p/plugin/references/close.md')],
        [bash('head -50 /p/plugin/references/start.md\ngit log -1 -- /p/plugin/skills/build/SKILL.md')],
        [bash('grep -n Goal /p/plugin/references/start.md /p/plugin/references/close.md')],
        [bash('diff /p/plugin/references/start.md /p/plugin/references/close.md')],
        [bash('cat src/a.md src/b.md')],
        [bash('cat .specstral/config.yaml; for f in .specstral/a.md .specstral/b.md; do cat "$f"; done')],
        [bash('cat .specstral/architecture.md; grep -n -i -A3 "blocker" /p/plugin/references/review.md | head -60')],
        [{ name: 'Read', input: { file_path: '/p/plugin/references/start.md' } }],
      ],
    );
  });
}
