import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILD, RESULTS, buildResult, linkOut, refusal, reviewProject, run, saved, sh } from './helpers.ts';

// The repair of a results folder that git tracks, or that is a symlink, names the open points of the workers too
// (M-050 F-33, F-44), and says that they can be from somebody else, so that the user confirms them (M-050 F-59).
const FOLDER = RESULTS + '/M-001';
const BREAK: Record<string, (root: string) => void> = {
  tracked: (root) => void sh(root, 'add', '-f', FOLDER),
  symlink: (root) => void linkOut(root, FOLDER),
  submodule: (root) => void sh(root, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},${FOLDER}`),
};
for (const [name, damage] of Object.entries(BREAK)) {
  test('F-44: the Next of a ' + name + ' results folder names the results of the implementer, which the user confirms', () => {
    const root = reviewProject();
    saved(root, BUILD, buildResult({ open: 'AC-02: add accepts a URL without a scheme' }));
    damage(root);
    assert.match(refusal(run(['result', 'list', 'M-001', 'build-1'], root)).next, /from somebody else.* implementer.* they confirm/);
  });
}
