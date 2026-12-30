import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, ROOT, TESTS, WS_BRANCH, WS_REPORT, buildResult, clientCommit, kind, listed, read, run, saved, sh, testsResult, workspaceUnit, write, wsReport } from './helpers.ts';

// A rerun of build in workspace mode, after a session that stopped between the save of a result and the record
// (M-050.AC-12, M-050 F-01). It takes the start of the order in plugin/references/build-rules.md, up to the end of step
// 1, in the order in which that text names its two parts: the start command and the `- Rerun:` line, which brings the
// saved commit to `## Client commits`.

const step = /^- The order is a contract.*\n  1\. .*$/m.exec(read(ROOT, 'plugin/references/build-rules.md'))?.[0] ?? '';
const [start, rerun] = [step.indexOf('`specstral set <ID> building`'), step.indexOf('`- Rerun:`')];

for (const [args, file, message, result] of [
  [BUILD, 'src/cart.ts', 'feat: add the cart', (commit: string) => buildResult({ commits: `${commit} feat: add the cart` })],
  [TESTS, 'test/cart.test.js', 'test: add the cart tests', (commit: string) => testsResult(commit)],
] as const) {
  test(`M-050.AC-12: in workspace mode, the start of a rerun brings the saved commit of the ${args[2]} to the record and starts`, () => {
    assert.ok(start >= 0 && rerun >= 0, 'step 1 names both parts');
    const { root, client } = workspaceUnit({ building: true });
    sh(client, 'switch', '-q', '-c', WS_BRANCH);
    write(root, WS_REPORT, wsReport([]));
    const commit = clientCommit(client, { [file]: 'export {};\n' }, message);
    saved(root, [...args], result(commit));

    const record = () => {
      const [line = ''] = kind(listed(root, args[1]), 'commit');
      assert.match(line, new RegExp(`^commit: ${commit} `));
      write(root, WS_REPORT, wsReport([`${commit}: ${message}`]));
    };
    const set = () => {
      const { status, stderr } = run(['set', 'M-001', 'building'], root);
      assert.equal(status, 0, stderr);
    };
    for (const part of start < rerun ? [set, record] : [record, set]) part();
    assert.match(read(root, WS_REPORT), new RegExp(`- ${commit}: `));
  });
}
