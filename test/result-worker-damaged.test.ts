import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { BUILD, MERGER, RESULTS, SECURITY, TRACE, CORRECTNESS, addResult, buildResult, defect, read, refusal, review, reviewProject, run, saved, tree, vote, write } from './helpers.ts';

// A state.json whose result of a test writer, an implementer, or a checker does not fit is damaged, because a name
// from it becomes a path (M-050.AC-05, .specstral/architecture/worker-results.md ## Files and state).

const FILE = `${RESULTS}/M-001/state.json`;

interface Crafted {
  results: { agent: string; work?: { entries: { kind: string; name?: string }[] } }[];
}
const of = (state: Crafted, agent: string) => state.results.find((r) => r.agent === agent)!;
const entry = (state: Crafted, kind: string) => of(state, 'implementer').work!.entries.find((e) => e.kind === kind)!;

// Each one gets the text of a good state. The state holds the names of the files and of the kinds as they are.
const texts = (from: string, to: string) => (good: string) => {
  assert.ok(good.includes(JSON.stringify(from)), `the state holds no ${from}`);
  return good.replace(JSON.stringify(from), JSON.stringify(to));
};
const values = (craft: (state: Crafted) => void) => (good: string) => {
  const state = JSON.parse(good) as Crafted;
  craft(state);
  return JSON.stringify(state);
};
const CRAFTED: Record<string, (good: string) => string> = {
  'an unknown kind': texts('live write', 'planted kind'),
  'a path as a file name': texts('implementer-build-1.md', '../../../../planted.md'),
  'a file name of another form': texts('implementer-build-1.md', 'planted.md'),
  'a file name of two results': texts('implementer-build-1-2.md', 'implementer-build-1.md'),
  'a work beside a vote': values((s) => (of(s, 'verifier F-01 trace').work = of(s, 'implementer').work)),
  'a work beside groups': values((s) => (of(s, 'merger').work = of(s, 'implementer').work)),
  'an implementer with no work': values((s) => delete of(s, 'implementer').work),
  // The rule failed-check and the list read these names (M-050 F-17).
  'a failed check with no name': values((s) => delete entry(s, 'fail').name),
  'a later with no name': values((s) => delete entry(s, 'later').name),
};

function refusedAsDamaged(crafted: Record<string, (good: string) => string>): void {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  saved(root, MERGER, 'group: F-01, F-02\n');
  saved(root, TRACE, vote());
  for (const _ of [1, 2]) saved(root, BUILD, buildResult({ fail: 'npm run lint: 2 errors', later: 'M-001.AC-03: the list is T-02', 'live writes': 'pubhost deploy web --site bookmarks' }));
  const good = read(root, FILE);
  assert.equal((JSON.parse(good) as { version: number }).version, 1);
  assert.equal(run(['result', 'list', 'M-001', 'build-1'], root).status, 0);
  for (const [name, craft] of Object.entries(crafted)) {
    write(root, FILE, craft(good));
    const before = tree(join(root, '.specstral'));
    const refused = [run(['result', 'list', 'M-001', 'build-1'], root), addResult(root, SECURITY, review([defect('class-3')])), addResult(root, BUILD, buildResult())];
    for (const result of refused) assert.ok(refusal(result).head.startsWith(`result-files: ${FILE} is damaged: `), `${name}: ${result.stderr}`);
    const check = run(['check', 'M-001'], root);
    assert.equal(check.status, 1, name);
    assert.ok(check.stdout.includes(`error ${FILE} finding-row: the file is damaged: `), `${name}: ${check.stdout}`);
    assert.doesNotMatch([...refused, check].map((r) => r.stdout + r.stderr).join('\n'), /planted/, name);
    assert.deepEqual(tree(join(root, '.specstral')), before, name);
  }
}

test('M-050.AC-05: a state.json with a crafted work is refused as damaged by result add and result list, is an error of check, and no output shows the value', () => refusedAsDamaged(CRAFTED));

// The name of a failed check goes into the `Next:` that an agent follows, and result add takes at most 250
// characters (M-050 F-13).
test('M-050.AC-05: a state.json with a name of a check over 250 characters is damaged, and no output shows the name', () => {
  const named = (length: number) => values((s) => (entry(s, 'fail').name = 'planted text '.repeat(20).slice(0, length)));
  refusedAsDamaged({ 'a name of 251 characters': named(251) });
  const root = reviewProject();
  saved(root, BUILD, buildResult({ fail: 'npm run lint: 2 errors' }));
  write(root, FILE, named(250)(read(root, FILE)));
  assert.equal(run(['result', 'list', 'M-001', 'build-1'], root).status, 0);
});
