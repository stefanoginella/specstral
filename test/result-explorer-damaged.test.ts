import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, CORRECTNESS, DOCS, LEAD, MAP, MERGER, RESULTS, TRACE, addResult, buildResult, defect, leadResult, mapResult, read, refusal, review, reviewProject, run, saved, vote, write } from './helpers.ts';

// A state.json whose code map does not fit is damaged, because a name from it becomes a path (M-052.AC-04,
// .specstral/architecture/code-map.md ## Files and state).

const FILE = `${RESULTS}/M-001/state.json`;

interface Crafted {
  version: number;
  results: { agent: string; codeMap?: { file: string; entries: { kind: string; name?: string; text: string }[] } }[];
}
const of = (state: Crafted, agent: string) => state.results.find((r) => r.agent === agent)!;
const entry = (state: Crafted, kind: string) => of(state, 'explorer').codeMap!.entries.find((e) => e.kind === kind)!;
const beside = (agent: string) => (s: Crafted) => {
  of(s, agent).codeMap = { file: `${agent}-explore-1.md`, entries: [] };
};

// Each change of the good state makes it damaged, and no output shows the planted value.
function damagedBy(root: string, crafted: Record<string, (state: Crafted) => void>): void {
  const good = read(root, FILE);
  assert.equal(run(['result', 'list', 'M-001', 'explore-1'], root).status, 0);
  for (const [name, craft] of Object.entries(crafted)) {
    const state = JSON.parse(good) as Crafted;
    craft(state);
    write(root, FILE, JSON.stringify(state));
    const refused = [run(['result', 'list', 'M-001', 'explore-1'], root), addResult(root, MAP, mapResult())];
    for (const result of refused) {
      assert.ok(refusal(result).head.startsWith(`result-files: ${FILE} is damaged: `), `${name}: ${result.stderr}`);
      assert.doesNotMatch(result.stderr, /planted/, name);
    }
    const check = run(['check', 'M-001'], root);
    assert.equal(check.status, 1, name);
    assert.ok(check.stdout.includes(`error ${FILE} finding-row: the file is damaged: `), `${name}: ${check.stdout}`);
  }
}

test('M-052.AC-04: a saved code map has the key codeMap with its file name and entries, and the version stays 1', () => {
  const root = reviewProject();
  saved(root, MAP, mapResult({ 'new files': 'src/lock.ts: the lock', tests: 'src/serve.ts: a helper', docs: '.specstral/config.yaml: a setting', 'major HOW choices': 'a lock or a retry', unknown: 'the drive' }));
  const state = JSON.parse(read(root, FILE)) as Crafted;
  assert.equal(state.version, 1);
  const { file, entries } = of(state, 'explorer').codeMap!;
  assert.equal(file, 'explorer-explore-1.md');
  const byKind = (a: { kind: string }, b: { kind: string }) => a.kind.localeCompare(b.kind);
  assert.deepEqual([...entries].sort(byKind), [
    { kind: 'file', name: 'src/store.ts', text: 'save writes the whole file in place' },
    { kind: 'new file', name: 'src/lock.ts', text: 'the lock' },
    { kind: 'tests', name: 'src/serve.ts', text: 'a helper' },
    { kind: 'doc', name: '.specstral/config.yaml', text: 'a setting' },
    { kind: 'major HOW choice', text: 'a lock or a retry' },
    { kind: 'unknown', text: 'the drive' },
  ].sort(byKind));
});

test('M-052.AC-04: a state.json with a crafted code map is refused as damaged by result add and result list, and is an error of check', () => {
  const root = reviewProject();
  saved(root, CORRECTNESS, review([defect('class-1'), defect('class-2')]));
  saved(root, MERGER, 'group: F-01, F-02\n');
  saved(root, TRACE, vote());
  saved(root, BUILD, buildResult());
  for (const _ of [1, 2]) saved(root, MAP, mapResult({ 'new files': 'src/lock.ts: the lock', unknown: 'the drive' }));
  damagedBy(root, {
    'an unknown kind': (s) => (entry(s, 'unknown').kind = 'planted kind'),
    'a file with no path': (s) => delete entry(s, 'file').name,
    'a new file with no path': (s) => delete entry(s, 'new file').name,
    'a path as a file name': (s) => (of(s, 'explorer').codeMap!.file = '../../../../planted.md'),
    'a file name of another form': (s) => (of(s, 'explorer').codeMap!.file = 'planted.md'),
    'a file name of two results': (s) => s.results.filter((r) => r.codeMap).forEach((r) => (r.codeMap!.file = 'explorer-explore-1.md')),
    'an explorer with no code map': (s) => delete of(s, 'explorer').codeMap,
    'a code map beside a vote': beside('verifier F-01 trace'),
    'a code map beside groups': beside('merger'),
    'a code map beside a work': beside('implementer'),
  });
});

test('M-052.AC-04: a state.json with a code map beside the result of a review lead is damaged', () => {
  const root = reviewProject();
  saved(root, DOCS, review([]));
  saved(root, LEAD, leadResult());
  saved(root, MAP, mapResult());
  damagedBy(root, { 'a code map beside a lead': beside('review-lead') });
});
