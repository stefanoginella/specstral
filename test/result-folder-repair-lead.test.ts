import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DOCS, LEAD, RESULTS, leadResult, linkOut, refusal, reviewProject, run, saved, sh } from './helpers.ts';

// The result of a review lead holds blockers, points for the user, and suggestions. The repair of a results folder
// that git tracks, or that is a symlink, starts a new review, which does not bring them back.
const FOLDER = RESULTS + '/M-001';
const BREAK: Record<string, (root: string) => void> = {
  tracked: (root) => void sh(root, 'add', '-f', FOLDER),
  symlink: (root) => void linkOut(root, FOLDER),
  submodule: (root) => void sh(root, 'update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},${FOLDER}`),
};
for (const [name, damage] of Object.entries(BREAK)) {
  test(`the Next of a ${name} results folder names the open points of the review lead, which the user confirms`, () => {
    const root = reviewProject();
    saved(root, DOCS, 'No findings.\nChecked: docs; README.md; no runs\nFiles not read: none\n');
    saved(root, LEAD, leadResult({ suggestions: 'name the data file in the README' }));
    damage(root);
    assert.match(refusal(run(['result', 'list', 'M-001', 'lead-1'], root)).next, /each open point of .*\breview-lead files there.* they confirm/);
  });
}
