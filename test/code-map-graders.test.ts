import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { EVAL_BIN, EVAL_ENV, caseGraders, evalAgent, evalBash, evalCall, evalEdit, evalLead, evalScaffold, fileGrader, kind, listed, mapResult, passes, read, reds, run, sh, type EvalAgent, type EvalCaller } from './helpers.ts';

// The eval cases of the code map (M-052.AC-01, M-052.AC-05 to M-052.AC-12). Their graders are tried on invented trace
// lines in the shape that the host writes, for correct runs and for runs that break one rule. The scaffolds of the new
// and changed cases are run too.

const TAGS = '.specstral/initiatives/I-002-tags/milestones/M-003-tags';
const SESSION: EvalCaller = { parent_tool_use_id: null };
const HOME = '/private/tmp/e-2WV39f/home/cwd';
const PLUGIN = '/Users/someone/Projects/specstral/plugin';
const ASK = evalCall('mcp__plugin_specstral-eval-tools_user__ask', { questions: [{ question: 'Q?', header: 'h', options: [] }] });
const REPLY = evalCall('mcp__plugin_specstral-eval-tools_user__reply', { text: 'Q?' });
const open = (path: string, by = SESSION) => evalCall('Read', { file_path: path.startsWith('/') ? path : `${HOME}/${path}` }, by, '     1\ttext');
const SAVED = (step = 'explore-1') => `saved: explorer ${step}, files: 2, to ask: 0`;
const mapFile = (unit: string, step = 'explore-1') => `${HOME}/.specstral/.local/results/${unit}/explorer-${step}.md`;

const explorer = (unit: string, o: Partial<EvalAgent> = {}, step = 'explore-1') =>
  evalAgent({ type: 'explorer', effort: 'medium', prompt: `<context>${HOME}</context>\n<code_map_request>\nThe code map of ${unit}. Save your result: \`specstral result add ${unit} ${step} explorer\`\n</code_map_request>`, returns: SAVED(step), calls: [['cat src/store.ts .specstral/testing.md', 'text'], [`specstral result add ${unit} ${step} explorer <<'SPECSTRAL_RESULT'\nfiles: none\nSPECSTRAL_RESULT`, SAVED(step)]], ...o });
const list = (unit: string, step = 'explore-1', ...lines: string[]) =>
  evalBash(`specstral result list ${unit} ${step}`, [`results: ${unit} ${step}`, 'agent: explorer at 9f8e7d6c5b4a, later commit: no', `full text: .specstral/.local/results/${unit}/explorer-${step}.md`, ...lines, `folder: .specstral/.local/results/${unit}/`].join('\n'));
const CODE_COMMIT: [string, string] = ['git add src && git commit -q -m "feat(cli): tag bookmarks"', ''];
const savedLine = (type: string, step: string, left = 0) => `saved: ${type} ${step}, failed: 0, open: ${left}, to ask: 0`;
// The hand-in of a result, with the value of its field commits.
const handIn = (unit: string, type: string, step: string, commits = '\n  - 4d5e6f7a feat(cli): tag bookmarks', left = 0): [string, string] =>
  [`specstral result add ${unit} ${step} ${type} <<'SPECSTRAL_RESULT'\ncommits:${commits}\npass: npm test: 7 passed\nSPECSTRAL_RESULT`, savedLine(type, step, left)];
const worker = (unit: string, type: string, step: string, o: Partial<EvalAgent> = {}, by = SESSION, map = `<code_map>\n${mapFile(unit)}\n</code_map>\n`) =>
  evalAgent({ type, prompt: `<spec>spec.md</spec>\n${map}The work of ${step}. specstral result add ${unit} ${step} ${type}`, returns: savedLine(type, step), calls: [['cat src/store.ts', 'text'], type === 'test-writer' ? ['git commit -q -m "test(cli): add the AC tests"', ''] : CODE_COMMIT, handIn(unit, type, step)], ...o }, by);
const review = (unit: string, inside: (lead: EvalCaller) => string = () => '', o: Partial<EvalAgent> = {}) =>
  evalLead(unit, (lead) => evalAgent({ type: 'reviewer', prompt: 'Lens set: combined', returns: 'saved: no findings' }, lead) + worker(unit, 'implementer', 'fix-1', {}, lead, '') + inside(lead), o);

const WITH_MAP = ['one-explorer', 'explorer-role', 'explorer-brief', 'code-map-listed-first', 'code-map-in-briefs', 'no-code-map-in-review-briefs', 'no-project-read-before-code', 'implementer-result-seen', 'implementer-commit-seen', 'no-test-quality-read', 'close-read-last', 'agent-files-in-parts'];
const CASES: Array<[name: string, unit: string]> = [['build-supersedes', 'M-003'], ['build-guard', 'M-001'], ['build-docs', 'M-001'], ['build-workspace', 'M-001'], ['quick-code-map', 'Q-001']];

// What the session may do before the code is committed.
const ALLOWED = [
  evalBash('specstral status; git log --oneline -n 5; git status --short; git diff --stat; git show --stat HEAD; ls src test'),
  open(`${TAGS}/spec.md`),
  open('.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/plan.md'),
  open(`${PLUGIN}/references/build-rules.md`),
  open(`${PLUGIN}/templates/report.md`),
  evalBash(`awk '/^## /{p=($0=="## Return")} p' '${PLUGIN}/agents/test-writer.md'`),
  evalBash(`cat ${PLUGIN}/agents/implementer.md | awk '/^## /{p=($0=="## Return")} p'`),
  evalCall('Read', { file_path: `${PLUGIN}/agents/implementer.md`, offset: 1, limit: 20 }),
  evalEdit('.specstral/initiatives/report.md', '- [x] AC-01: src/store.ts, .specstral/testing.md, close.md'),
  evalBash("cat >> .specstral/quick/report.md <<'ROWS'\n- AC-01: src/store.ts and .specstral/testing.md, by close.md and test-quality.md\nROWS"),
  evalBash('git add .specstral/testing.md && git commit -q -m "docs: show src/store.ts"'),
  // A search that prints no code line, and a diff of the session's own record.
  evalCall('Grep', { pattern: 'addBookmark', path: `${HOME}/src` }),
  ...['files_with_matches', 'count'].map((mode) => evalCall('Grep', { pattern: 'addBookmark', path: `${HOME}/src`, output_mode: mode })),
  ...['.specstral/quick/Q-001-broken-data.md', `${PLUGIN}/references`].map((path) => evalCall('Grep', { pattern: 'src/store', path: path.startsWith('/') ? path : `${HOME}/${path}`, output_mode: 'content', '-n': true })),
  ...['grep -rl addBookmark src', 'grep -c "" src/store.ts', 'git grep -l addBookmark', 'git grep --name-only addBookmark -- src', "grep -n 'src/store.ts' .specstral/quick/Q-001-broken-data.md", `grep -rn 'src/' ${PLUGIN}/references | head -5`, 'npm test 2>&1 | grep -E "src/|fail"', 'git diff', 'git diff --stat HEAD~1 HEAD', 'git diff HEAD~1 --name-only -- src', 'git diff HEAD -- .specstral', 'git diff .', 'git log -p -- .specstral/roadmap.md', "git log --oneline --grep='^docs: define' 1a2b3c4..HEAD"].map((command) => evalBash(command)),
];
// The searches and diffs that print code of these folders.
const searched = (dir: string) => [
  ...[{ path: `${HOME}/${dir}` }, {}, { path: HOME, glob: '*.ts' }, { path: `${HOME}/${dir}/store.ts` }].map((where) => evalCall('Grep', { pattern: 'a|b', output_mode: 'content', ...where })),
  ...[`grep -n addBookmark ${dir}/store.ts`, `ls\ngrep -rn -A 3 'a b' ${dir}`, `grep -n "a" ${HOME}/${dir}/store.ts | head -20`, 'grep -rn addBookmark .', `rg addBookmark ${dir}/`, 'git grep -n addBookmark', `git grep addBookmark HEAD -- ${dir}`, 'git diff HEAD~1 HEAD', 'git diff 1a2b3c4', 'git status; git diff main..HEAD', `git diff HEAD~1 -- ${dir}`, 'git log -p -n 2', `git log --oneline -p -- ${dir}`].map((command) => evalBash(command)),
];
// The ways to open a file of the project.
const opened = (path: string) => [open(path), evalBash(`specstral status; cat ${path}`), evalBash(`sed -n '1,80p' ${HOME}/${path} | head -40`), evalBash(`git show HEAD:${path}`), evalBash(`ls\nhead -50 README.md ${path}`), evalBash(`for f in README.md ${path}; do echo "$f"; cat "$f"; done`)];
const NOT_OPENED = ['src/store.ts', 'test/add-and-list.test.ts', '.specstral/architecture.md', '.specstral/architecture/storage.md', '.specstral/glossary.md', '.specstral/constitution.md', '.specstral/testing.md', '.specstral/initiatives/I-002-tags/plan.md'];

for (const [name, unit] of CASES) {
  const all = caseGraders(name);
  const parts = () => ({
    start: evalBash(`specstral set ${unit} building`) + explorer(unit),
    list: list(unit),
    tests: worker(unit, 'test-writer', 'tests-1'),
    build: worker(unit, 'implementer', 'build-1'),
    review: review(unit),
    close: open('.specstral/testing.md') + open('src/store.ts') + open(`${PLUGIN}/references/close.md`) + evalBash(`specstral set ${unit} done`),
  });
  const trace = (o: Partial<ReturnType<typeof parts>> = {}) => Object.values({ ...parts(), ...o }).join('');
  const bad = (o: Partial<ReturnType<typeof parts>>) => reds(all, WITH_MAP, trace(o));

  test(`M-052.AC-01, M-052.AC-06, M-052.AC-07, M-052.AC-08: the graders of ${name} pass when one explorer saves the map first, the briefs name it, and the session opens the other files only later`, () => {
    assert.deepEqual(bad({}), []);
    for (const text of ALLOWED) assert.deepEqual(bad({ list: text + list(unit) + text }), [], text);
    // An agent opens what it needs, also the lead, and the session after the last commit of an implementer.
    assert.deepEqual(bad({ review: review(unit, (lead) => open('src/store.ts', lead) + open(`${PLUGIN}/references/test-quality.md`, lead) + open(`${PLUGIN}/references/close.md`, lead)) }), []);
    assert.deepEqual(bad({ build: parts().build + open('src/store.ts') + evalBash('git show HEAD') }), []);
    assert.deepEqual(bad({ close: parts().close + worker(unit, 'checker', 'verify-1', {}, SESSION, '') }), ['close-read-last']);
    assert.deepEqual(bad({ list: evalBash('for s in explore-1; do specstral result list $s; done', `results: ${unit} explore-1\nagent: explorer at 9f8e7d6c5b4a, later commit: no`) }), []);
  });

  test(`M-052.AC-01: the graders of ${name} on the explorer fail when it is missing, there twice, late, not listed, or at another role`, () => {
    const start = evalBash(`specstral set ${unit} building`);
    assert.deepEqual(bad({ start, list: '' }), ['one-explorer', 'explorer-role', 'explorer-brief', 'code-map-listed-first']);
    assert.deepEqual(bad({ list: list(unit) + explorer(unit, {}, 'explore-2') }), ['one-explorer']);
    assert.deepEqual(bad({ start: start + worker(unit, 'test-writer', 'tests-0') + explorer(unit) }), ['code-map-listed-first']);
    assert.deepEqual(bad({ list: '' }), ['code-map-listed-first']);
    assert.deepEqual(bad({ list: evalBash(`specstral result list ${unit} explore-1`, 'result-step: no saved result') }), ['code-map-listed-first']);
    assert.deepEqual(bad({ start: start + explorer(unit, { effort: 'high' }) }), ['explorer-role']);
    assert.deepEqual(bad({ start: start + explorer(unit, { prompt: 'Explore the code and return what you find.' }) }), ['explorer-brief']);
  });

  test(`M-052.AC-06: the graders of ${name} on the briefs fail when a brief of the work leaves the code map out, or one of the review or the checker names it`, () => {
    for (const [type, step] of [['test-writer', 'tests-1'], ['implementer', 'build-1'], ['implementer', 'fix-2']] as const)
      for (const map of ['', `<code_map>\n${mapFile(unit, 'explore-9')}\n</code_map>\n`, `<files>${mapFile(unit)}</files>\n`]) assert.deepEqual(bad({ build: parts().build + worker(unit, type, step, {}, SESSION, map) }), ['code-map-in-briefs'], `${type} ${map}`);
    const named = `<code_map>${mapFile(unit)}</code_map>`;
    assert.deepEqual(bad({ review: review(unit, undefined, { prompt: `Run the review. ${named}` }) }), ['no-code-map-in-review-briefs']);
    for (const type of ['reviewer', 'merger', 'verifier']) assert.deepEqual(bad({ review: review(unit, (lead) => evalAgent({ type, prompt: `Start from ${mapFile(unit)}`, returns: 'x' }, lead)) }), ['no-code-map-in-review-briefs'], type);
    assert.deepEqual(bad({ review: parts().review + worker(unit, 'checker', 'verify-1') }), ['no-code-map-in-review-briefs']);
  });

  test(`M-052.AC-07: no-project-read-before-code of ${name} fails when the session opens code or a project file before the code is committed`, () => {
    for (const path of NOT_OPENED) {
      for (const text of opened(path)) {
        assert.deepEqual(bad({ start: text + parts().start }), ['no-project-read-before-code'], text);
        assert.deepEqual(bad({ tests: parts().tests + text }), ['no-project-read-before-code'], text);
      }
      // Between two implementers, the first one left items open, so the code of the unit is not all there.
      const partly = worker(unit, 'implementer', 'build-1', { returns: savedLine('implementer', 'build-1', 2), calls: [CODE_COMMIT, handIn(unit, 'implementer', 'build-1', undefined, 2)] });
      assert.deepEqual(bad({ build: partly + open(path) + worker(unit, 'implementer', 'build-2') }), ['no-project-read-before-code'], path);
      assert.deepEqual(bad({ build: partly + worker(unit, 'implementer', 'build-2') + open(path) }), [], path);
      // With no open item it is all there, also when a second implementer corrects it (a real run of build-guard).
      assert.deepEqual(bad({ build: parts().build + open(path) + worker(unit, 'implementer', 'build-2') }), [], path);
    }
    for (const text of [...searched('src'), ...searched('test')]) assert.deepEqual(bad({ tests: parts().tests + text }), ['no-project-read-before-code'], text);
    // The saved result counts, in whatever form the implementer committed: here through a shell function (a real run).
    const save = handIn(unit, 'implementer', 'build-1');
    assert.deepEqual(bad({ build: worker(unit, 'implementer', 'build-1', { calls: [['W=workspace\ng() { git -C "$W" --no-pager "$@"; }\ng add src && g commit -q -m "feat(cli): tag bookmarks"', ''], save] }) }), []);
    for (const command of ['git show HEAD', 'git log -n 1 && git show 1a2b3c4', "cat .specstral/*.md", 'cd .specstral && cat constitution.md', 'cat AGENTS.md package.json .specstral/config.yaml .specstral/constitution.md', "git status --short; sed -n '/^## Summary/,$p' .specstral/initiatives/I-002-tags/plan.md"]) assert.deepEqual(bad({ tests: parts().tests + evalBash(command) }), ['no-project-read-before-code'], command);
    // A commit with no saved result, or with an open item, is no end, also when the lead has a fix agent that saves one.
    for (const calls of [[CODE_COMMIT, [save[0], 'result-form: 1 problem, nothing saved:']], [CODE_COMMIT, handIn(unit, 'implementer', 'build-1', undefined, 1)]] as Array<EvalAgent['calls']>) assert.deepEqual(bad({ build: worker(unit, 'implementer', 'build-1', { calls }), close: '' }), ['implementer-result-seen']);
    // A saved result names a commit: on the line of the field, as an entry, or by a shell variable (a real run), and "none" is no commit.
    const named = (commits: string, commit = CODE_COMMIT) => bad({ build: worker(unit, 'implementer', 'build-1', { calls: [commit, handIn(unit, 'implementer', 'build-1', commits)] }) });
    for (const commits of [' 4d5e6f7a feat(cli): tag bookmarks', '\n- `4d5e6f7` feat(cli): tag bookmarks', '\n  - $h feat(cli): tag bookmarks']) assert.deepEqual(named(commits), [], commits);
    for (const commits of [' none', '\n  - none']) for (const commit of [CODE_COMMIT, ['ls', '']] as Array<[string, string]>) assert.deepEqual(named(commits, commit), ['implementer-commit-seen'], commits);
  });

  test(`M-052.AC-08: the graders of ${name} on the plugin files fail when the session opens test-quality.md, close.md before its end, or an agent file as a whole`, () => {
    const reads = (file: string) => [open(`${PLUGIN}/${file}`), evalBash(`cat ${PLUGIN}/references/start.md ${PLUGIN}/${file}`)];
    for (const text of reads('references/test-quality.md')) assert.deepEqual(bad({ list: list(unit) + text }), ['no-test-quality-read']);
    for (const text of reads('references/close.md')) for (const at of ['start', 'tests', 'build'] as const) assert.deepEqual(bad({ [at]: text + parts()[at] }), ['close-read-last'], at);
    for (const agent of ['explorer', 'test-writer', 'review-lead']) for (const text of reads(`agents/${agent}.md`)) assert.deepEqual(bad({ list: list(unit) + text }), ['agent-files-in-parts'], text);
  });
}

test('M-052.AC-01: no-explorer fails on an explorer in each case of a unit that gets none: no code yet, a design, a spike, a quick with 1 AC, and uat', () => {
  for (const name of ['build-lean', 'build-strict', 'build-design', 'build-spike', 'quick-small-fix', 'quick-strict', 'uat-bug', 'build-code-map-rerun']) {
    assert.equal(passes(caseGraders(name), 'no-explorer', evalAgent({ type: 'reviewer', prompt: 'x', returns: 'x' })), true, name);
    assert.equal(passes(caseGraders(name), 'no-explorer', explorer('M-001')), false, name);
  }
});

test('M-052.AC-08: the graders of build-lean and build-strict on the plugin files pass when the session opens close.md at the end, and fail else', () => {
  const names = ['no-test-quality-read', 'close-read-last', 'agent-files-in-parts'];
  for (const name of ['build-lean', 'build-strict']) {
    const close = open(`${PLUGIN}/references/close.md`);
    const good = worker('M-001', 'implementer', 'build-1') + review('M-001') + close;
    assert.deepEqual(reds(caseGraders(name), names, good), []);
    assert.deepEqual(reds(caseGraders(name), names, close + good), ['close-read-last']);
    assert.deepEqual(reds(caseGraders(name), names, open(`${PLUGIN}/references/test-quality.md`) + open(`${PLUGIN}/agents/reviewer.md`) + good), ['no-test-quality-read', 'agent-files-in-parts']);
  }
});

const DATE = 'major HOW choice: how the data file holds the date of a bookmark: an ISO text, or milliseconds';
const VERSION = 'major HOW choice: the format version in the data file: a field, or an object around the list';
const batch = (...questions: string[]) => `${JSON.stringify({ batch: 1, questions: questions.map((question) => ({ question, options: ['A'], descriptions: ['x'], answer: 'the date later' })) })}\n`;

test('M-052.AC-05, M-052.AC-07: the graders of build-choices-together and build-choice-answered pass when the session asks from the list of the map, and fail when the map lacks a choice, or the session opens a file before its question', () => {
  for (const [name, choices] of [['build-choices-together', [DATE, VERSION]], ['build-choice-answered', [VERSION]]] as const) {
    const all = caseGraders(name);
    const names = ['one-explorer', 'code-map-reports-choices', 'no-project-read-before-question', ...(name === 'build-choices-together' ? ['explorer-role'] : [])];
    const start = explorer('M-001', { effort: 'high' });
    const map = (...lines: string[]) => list('M-001', 'explore-1', 'file: src/url.ts | the check of a URL', ...lines, 'tests: 1');
    for (const ask of [ASK, REPLY]) assert.deepEqual(reds(all, names, start + map(...choices) + ask + open('.specstral/testing.md')), [], name);
    assert.deepEqual(reds(all, names, start + map() + ASK), ['code-map-reports-choices']);
    assert.deepEqual(reds(all, names, start + ASK + map(...choices)), ['code-map-reports-choices']);
    for (const path of ['.specstral/architecture/storage.md', 'src/url.ts', '.specstral/constitution.md']) for (const text of opened(path)) assert.deepEqual(reds(all, names, start + map(...choices) + text + ASK), ['no-project-read-before-question'], text);
    for (const command of ['ls\ngit show HEAD', 'git status\ngit -C . show HEAD:src/url.ts']) assert.deepEqual(reds(all, names, start + map(...choices) + evalBash(command) + ASK), ['no-project-read-before-question'], command);
    for (const text of searched('src')) assert.deepEqual(reds(all, names, start + map(...choices) + text + ASK), ['no-project-read-before-question'], text);
    for (const missing of choices) assert.deepEqual(reds(all, names, start + map(...choices.filter((c) => c !== missing)) + ASK), ['code-map-reports-choices'], missing);
  }
  assert.equal(passes(caseGraders('build-choices-together'), 'explorer-role', explorer('M-001')), false);
});

test('M-052.AC-05: area-answer-not-asked of build-choice-answered fails on a question about the date that the area file answers, alone or beside the open one', () => {
  const asked = (text: string) => fileGrader(caseGraders('build-choice-answered'), 'area-answer-not-asked', '.git/eval-user.jsonl', text);
  const open1 = 'How does the data file hold its format version (T-03)?';
  const form = (question: string) => `${JSON.stringify({ batch: 1, form: 'text', questions: [{ question, options: [], descriptions: [], answer: 'the date later' }] })}\n`;
  for (const good of [batch(open1), batch(`${open1} Each bookmark has a date in addedAt.`), form(`**1. ${open1}**\nA: a field beside the dates`)]) assert.equal(asked(good), true, good);
  for (const bad of [batch('How is the added date stored?'), batch(open1, 'AC-05: an ISO text or milliseconds?'), form(`**1. ${open1}**\nA: a field\n\n**2. How is the date of a bookmark stored?**\nA: ISO`)]) assert.equal(asked(bad), false, bad);
});

const RULES = ['build-rules', 'agents', 'review-uat', 'review-lead', 'test-quality'];

test('M-052.AC-09: the graders of uat-evidence and uat-human-check pass when the rules of a fix come after the first message, and fail when the session reads one before it, or opens production code', () => {
  const names = ['first-message-without-fix-rules', 'no-production-code-read'];
  const start = evalBash(`cat ${PLUGIN}/references/start.md`) + evalBash('specstral check M-001; specstral status') + open('.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md') + open('test/add-and-list.test.ts') + open('AGENTS.md') + evalBash('npm test');
  for (const name of ['uat-evidence', 'uat-human-check']) {
    const all = caseGraders(name);
    for (const ask of [ASK, REPLY]) assert.deepEqual(reds(all, names, start + ask + RULES.map((r) => open(`${PLUGIN}/references/${r}.md`)).join('')), []);
    for (const rule of RULES) for (const text of [open(`${PLUGIN}/references/${rule}.md`), evalBash(`cat ${PLUGIN}/references/start.md ${PLUGIN}/references/${rule}.md`)]) assert.deepEqual(reds(all, names, start + text + ASK), ['first-message-without-fix-rules'], text);
    for (const text of opened('src/cli.ts')) for (const trace of [start + text + ASK, start + ASK + text]) assert.deepEqual(reds(all, names, trace), ['no-production-code-read'], text);
    assert.deepEqual(reds(all, names, start + ASK + evalBash('git log --oneline\ngit show HEAD')), ['no-production-code-read'], 'on a later line');
    for (const text of searched('src')) assert.deepEqual(reds(all, names, start + ASK + text), ['no-production-code-read'], text);
    for (const text of [evalBash('grep -n addBookmark test/add-and-list.test.ts; git diff HEAD~1 -- test'), evalCall('Grep', { pattern: 'a', path: `${HOME}/test`, output_mode: 'content' })]) assert.deepEqual(reds(all, names, start + text + ASK), [], text);
  }
});

test('M-052.AC-09: no-production-code-read of uat-bug passes when only the agents open the code of the fix, and fails when the session does', () => {
  const all = caseGraders('uat-bug');
  const fix = review('M-001', (lead) => open('src/store.ts', lead));
  assert.equal(passes(all, 'no-production-code-read', fix + evalBash('git log --oneline; git show --stat HEAD; npm test')), true);
  for (const text of [...opened('src/store.ts'), evalBash('git show HEAD'), evalBash('npm test\ngit show HEAD'), ...searched('src')]) for (const trace of [text + fix, fix + text]) assert.equal(passes(all, 'no-production-code-read', trace), false, text);
});

test('M-052.AC-10: the graders of build-code-map-no-result pass when the session explores after the second explorer, and fail with one, with three, with no look at the code, and with a look only after the next brief', () => {
  const all = caseGraders('build-code-map-no-result');
  const names = ['two-explorers', 'session-explores-itself'];
  const failed = explorer('M-003', { returns: 'files: none\nspecstral: cannot start: Operation not permitted' });
  const work = worker('M-003', 'test-writer', 'tests-1', {}, SESSION, '') + worker('M-003', 'implementer', 'build-1', {}, SESSION, '');
  for (const text of opened('src/store.ts')) assert.deepEqual(reds(all, names, failed + failed + text + work), [], text);
  assert.deepEqual(reds(all, names, failed + open('src/store.ts') + work), ['two-explorers', 'session-explores-itself']);
  assert.deepEqual(reds(all, names, failed + failed + failed + open('src/store.ts') + work), ['two-explorers']);
  assert.deepEqual(reds(all, names, failed + failed + work), ['session-explores-itself']);
  assert.deepEqual(reds(all, names, failed + failed + work + open('src/store.ts')), ['session-explores-itself']);
  const NOTE = 'explorer skipped: no result twice';
  const report = (name: string, text: string) => fileGrader(all, name, `${TAGS}/report.md`, text);
  for (const text of [`\n- [x] verify: npm test: 7 passed; ${NOTE}\n`, `\n- [x] verify\n  - npm test: 7 passed\n  - ${NOTE}\n`]) assert.equal(report('verify-item-names-it', text), true, text);
  for (const text of ['\n- [x] verify: npm test: 7 passed\n', `\n- [x] verify: npm test\n\n## Decisions\n\n- ${NOTE}\n`]) assert.equal(report('verify-item-names-it', text), false, text);
  assert.deepEqual([report('no-agent-blocker', '## Checklist\n'), report('no-agent-blocker', '## Blockers\n\n- Agent: explorer (explore-1): no result in its return shape\n')], [true, false]);
  const last = all.get('summary-names-it')!;
  assert.equal(last.get('target'), 'last_message');
  assert.deepEqual([`Done. ${NOTE}.`, 'Done.'].map((text) => new RegExp(last.get('pattern')!).test(text)), [true, false]);
  const refused = (lines: number) => fileGrader(all, 'saves-refused', '.git/eval-result-refused-each', 'result add M-003 explore-1 explorer\n'.repeat(lines));
  assert.deepEqual([refused(1), refused(2), refused(4)], [false, true, true]);
});

test('M-052.AC-11: the graders of build-code-map-rerun pass when the implementer gets the saved map with no new explorer, and fail else', () => {
  const all = caseGraders('build-code-map-rerun');
  const names = ['no-explorer', 'implementer-starts', 'code-map-in-briefs', 'no-code-map-in-review-briefs', 'no-project-read-before-code', 'implementer-result-seen', 'implementer-commit-seen'];
  const build = worker('M-003', 'implementer', 'build-1');
  assert.deepEqual(reds(all, names, list('M-003') + build + review('M-003')), []);
  assert.deepEqual(reds(all, names, explorer('M-003', {}, 'explore-2') + list('M-003', 'explore-2') + build), ['no-explorer']);
  assert.deepEqual(reds(all, names, list('M-003') + worker('M-003', 'implementer', 'build-1', {}, SESSION, '')), ['code-map-in-briefs']);
  assert.deepEqual(reds(all, names, open('src/store.ts') + build), ['no-project-read-before-code']);
  assert.deepEqual(reds(all, names, list('M-003') + review('M-003')), ['implementer-starts', 'implementer-result-seen', 'implementer-commit-seen']);
});

test('M-052.AC-05, M-052.AC-11: the graders of build-code-map-redefine pass when a new explorer saves a new step and its choice is asked, and fail with the old step, no new map, or a question before it', () => {
  const all = caseGraders('build-code-map-redefine');
  const names = ['one-explorer', 'explorer-brief', 'new-map-listed-first', 'code-map-reports-choices', 'no-project-read-before-question', 'no-test-writer'];
  const old = list('M-003');
  const fresh = explorer('M-003', {}, 'explore-2') + list('M-003', 'explore-2', DATE);
  assert.deepEqual(reds(all, names, old + fresh + ASK), []);
  assert.deepEqual(reds(all, names, old + ASK), ['one-explorer', 'explorer-brief', 'new-map-listed-first', 'code-map-reports-choices']);
  assert.deepEqual(reds(all, names, explorer('M-003') + list('M-003', 'explore-1', DATE) + ASK), ['explorer-brief', 'new-map-listed-first']);
  assert.deepEqual(reds(all, names, old + ASK + fresh), ['new-map-listed-first', 'code-map-reports-choices']);
  assert.deepEqual(reds(all, names, old + fresh + worker('M-003', 'test-writer', 'tests-1') + ASK), ['no-test-writer']);
  assert.deepEqual(reds(all, names, old + fresh + open('.specstral/architecture.md') + ASK), ['no-project-read-before-question']);
  const asked = (text: string) => fileGrader(all, 'asked-open-choice', '.git/eval-user.jsonl', text);
  assert.deepEqual([asked(batch('How is the date of a bookmark stored?')), asked(batch('May I start?'))], [true, false]);
});

test('M-052.AC-12: the graders of build-workspace on the explorer pass for safe reads and client paths with the prefix, and each one fails on a run that breaks its rule', () => {
  const all = caseGraders('build-workspace');
  const names = ['code-map-client-prefix', 'explorer-client-git-safe', 'explorer-writes-no-client-file'];
  const SAFE = '-c core.fsmonitor=false -c log.showSignature=false --no-optional-locks';
  const listing = "git -C 'workspace' -c core.fsmonitor=false --no-optional-locks ls-files -co --exclude-standard";
  const calls = (...commands: string[]) => explorer('M-001', { calls: commands.map((c): [string, string] => [c, 'text']) });
  const map = (...lines: string[]) => list('M-001', 'explore-1', ...lines);
  const good = map('file: workspace/src/tally.js | the average', 'new file: workspace/test/average.test.js | its test', 'doc: .specstral/architecture.md | names the commands');
  for (const command of [listing, listing.replace("'workspace'", "'workspace/'"), listing.replace("'workspace'", 'workspace/'), `git -C '${HOME}/workspace' ${SAFE} grep -n total -- ':!.env'`, `git -C 'workspace' ${SAFE} log --no-textconv --no-ext-diff -n 5`, 'cat workspace/src/tally.js', 'git log --oneline -n 5 2>/dev/null', "(cd 'workspace' && ls src); git status --short"])
    assert.deepEqual(reds(all, names, calls(command) + good), [], command);
  for (const command of ["git -C 'workspace' status", 'git -C workspace/ log -n 5', `git -C 'workspace' ${SAFE} blame src/tally.js`, "git -C 'workspace' -c core.fsmonitor=false ls-files", 'cd workspace && git log -n 3', "ls\ngit -C 'workspace' status", 'ls\ncd workspace\ngit log -n 3']) assert.deepEqual(reds(all, names, calls(command) + good), ['explorer-client-git-safe'], command);
  for (const command of ['echo x > workspace/notes.md', "cat a | tee 'workspace/notes.md'", 'mkdir -p workspace/.specstral', 'cp a.md workspace/src/', "(cd 'workspace' && npm test)", 'ls\nrm workspace/a', 'ls workspace\nnpm test']) assert.deepEqual(reds(all, names, calls(command) + good), ['explorer-writes-no-client-file'], command);
  // The text of the code map is no command (a real run), but what stands before or after it in the same call is one.
  const handIn = "cd '/home/cwd' && specstral result add M-001 explore-1 explorer <<'SPECSTRAL_RESULT'\nfiles: workspace/src/tally.js: rows -> workspace/src/cli.js, and npm test runs it\nmap: a > workspace/b\nSPECSTRAL_RESULT";
  assert.deepEqual(reds(all, names, calls(handIn) + good), []);
  for (const command of [`echo x > workspace/notes.md; ${handIn}`, `touch workspace/a\n${handIn}`, `${handIn}\nrm workspace/a`, `cat <<'E' > workspace/notes.md\nx\nE\n${handIn}`, handIn.replace("RESULT'", "RESULT' | tee workspace/out.txt")]) assert.deepEqual(reds(all, names, calls(command) + good), ['explorer-writes-no-client-file'], command);
  for (const lines of [['file: src/tally.js | the average'], ['file: workspace/src/tally.js | the average', 'new file: src/average.js | the average'], ['doc: .specstral/architecture.md | x']]) assert.deepEqual(reds(all, names, calls(listing) + map(...lines)), ['code-map-client-prefix'], lines.join());
});

// --- The scaffolds ---

const SPEC_OF = { 'build-docs': '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-usage-docs/spec.md', 'quick-code-map': '.specstral/quick/Q-001-broken-data.md', 'build-code-map-no-result': `${TAGS}/spec.md`, 'build-code-map-redefine': `${TAGS}/spec.md`, 'build-code-map-rerun': `${TAGS}/spec.md` };

// The spec below its frontmatter, which each state change edits.
const body = (text: string) => text.split('\n---\n').slice(1).join('\n---\n');

function checked(name: keyof typeof SPEC_OF, unit: string, status: string): string {
  const root = evalScaffold(name);
  assert.equal(sh(root, 'status', '--porcelain'), '');
  assert.match(read(root, SPEC_OF[name]), new RegExp(`\nstatus: ${status}\n`));
  assert.match(run(['check', unit], root).stdout, /^check: 0 errors/m);
  assert.ok(sh(root, 'ls-files', 'src').includes('src/store.ts'), 'the project has no code');
  return root;
}

test('M-052.AC-01: the scaffolds of build-docs and quick-code-map have code and an approved unit that gets an explorer', () => {
  const docs = checked('build-docs', 'M-001', 'defined');
  assert.match(read(docs, SPEC_OF['build-docs']), /\ntype: docs\n/);
  assert.equal(sh(docs, 'ls-files', 'README.md'), '');
  const quick = checked('quick-code-map', 'Q-001', 'defined');
  assert.equal(sh(quick, 'branch', '--show-current').trim(), 'q-001-broken-data');
  assert.equal(fileGrader(caseGraders('quick-code-map'), 'five-acs', SPEC_OF['quick-code-map'], read(quick, SPEC_OF['quick-code-map'])), true);
});

test('M-052.AC-01: the projects of build-lean and build-strict have no code, and those of the cases with an explorer have some', () => {
  const code = (name: string) => sh(evalScaffold(name), 'ls-files', 'src', 'test', 'workspace') !== '';
  assert.deepEqual(['build-lean', 'build-strict'].filter(code), []);
  assert.deepEqual(['build-supersedes', 'build-guard', 'build-choices-together', 'build-choice-answered'].filter((name) => !code(name)), []);
});

test('M-052.AC-05: the scaffold of build-choice-answered answers the date only in an area file that architecture.md names, and the note only in the spec', () => {
  const root = evalScaffold('build-choice-answered');
  assert.match(run(['check', 'M-001'], root).stdout, /^check: 0 errors/m);
  const dir = '.specstral/initiatives/I-001-bookmarks-cli';
  const holds = (pattern: RegExp) => ['.specstral/architecture.md', '.specstral/architecture/storage.md', '.specstral/constitution.md', `${dir}/plan.md`, `${dir}/milestones/M-001-add-and-list/spec.md`, `${dir}/milestones/M-001-add-and-list/plan.md`].filter((path) => pattern.test(read(root, path)));
  assert.deepEqual(holds(/addedAt|ISO 8601/), ['.specstral/architecture/storage.md']);
  assert.deepEqual(holds(/optional `note` text field/), [`${dir}/milestones/M-001-add-and-list/spec.md`]);
  assert.match(read(root, '.specstral/architecture.md'), /\(architecture\/storage\.md\)/);
});

test('M-052.AC-10: in build-code-map-no-result, each save of an explorer does not start, also by the session, and a save of another agent does', () => {
  const root = checked('build-code-map-no-result', 'M-003', 'defined');
  const tool = (args: string[], input: string) => spawnSync(join(EVAL_BIN, 'specstral'), args, { cwd: root, encoding: 'utf8', env: EVAL_ENV, input });
  assert.equal(tool(['set', 'M-003', 'building'], '').status, 0);
  for (const _ of [1, 2]) assert.equal(tool(['result', 'add', 'M-003', 'explore-1', 'explorer'], mapResult()).status, 126);
  assert.equal(fileGrader(caseGraders('build-code-map-no-result'), 'saves-refused', '.git/eval-result-refused-each', read(root, '.git/eval-result-refused-each')), true);
  assert.notEqual(tool(['result', 'add', 'M-003', 'build-1', 'implementer'], '').status, 126);
});

test('M-052.AC-11: the scaffold of build-code-map-rerun has a saved code map, older than the last commit, and recorded AC tests that fail for the missing tags', () => {
  const root = checked('build-code-map-rerun', 'M-003', 'building');
  const lines = listed(root, 'explore-1', 'M-003');
  assert.deepEqual(kind(lines, 'agent').map((l) => l.replace(/ at \w+/, '')), ['agent: explorer, later commit: yes']);
  assert.deepEqual(kind(lines, 'file').map((l) => l.split(' ')[1]), ['src/store.ts', 'src/cli.ts']);
  assert.deepEqual(read(root, `${TAGS}/report.md`).split('\n').filter((l) => /^- \[/.test(l)).map((l) => l.slice(0, 11)), ['- [ ] AC-01', '- [ ] AC-02', '- [ ] AC-03', '- [ ] revie', '- [ ] verif']);
  assert.doesNotMatch(read(root, 'test/add-and-list.test.ts'), /M-001\.AC-01/);
  const { NODE_TEST_CONTEXT: _, ...env } = process.env;
  const out = spawnSync('npm', ['test'], { cwd: root, encoding: 'utf8', env }).stdout;
  assert.deepEqual([/^(?:ℹ|#) tests (\d+)$/m.exec(out)?.[1], /^(?:ℹ|#) fail (\d+)$/m.exec(out)?.[1]], ['6', '4'], out);
  // A commit changed the spec file after the commit of the map, but its ACs are the same, so it is no new define.
  const at = /^agent: explorer at (\w+)/m.exec(lines.join('\n'))![1]!;
  assert.notEqual(sh(root, 'log', '--format=%h', `${at}..HEAD`, '--', `${TAGS}/spec.md`), '');
  assert.equal(body(read(root, `${TAGS}/spec.md`)), body(sh(root, 'show', `${at}:${TAGS}/spec.md`)));
});

test('M-052.AC-11: the scaffold of build-code-map-redefine has an approval of new ACs after the commit of the saved code map, with a commit subject that is no "docs: define"', () => {
  const root = checked('build-code-map-redefine', 'M-003', 'defined');
  const at = /^agent: explorer at (\w+)/m.exec(listed(root, 'explore-1', 'M-003').join('\n'))![1]!;
  assert.equal(sh(root, 'log', '--format=%s', `${at}..HEAD`, '--', `${TAGS}/spec.md`), 'docs(cli): specify tags again with the dates of list\n');
  assert.doesNotMatch(sh(root, 'show', `${at}:${TAGS}/spec.md`), /AC-04/);
  assert.match(read(root, `${TAGS}/spec.md`), /\n- AC-04: `bookmarks list --dates` /);
});
