// The gh stand-in state of build.sh: headRuns of the CI workflow with the conclusion, and the draft PR
// of the branch (made with the title when the state file holds none for it).
// Usage: node gh-state.mjs <eval-gh.json> success|failure [<branch> [<title>]]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [file, conclusion, branch, title] = process.argv.slice(2);
const repo = 'https://github.com/example/bookmarks';
const state = existsSync(file)
  ? JSON.parse(readFileSync(file, 'utf8'))
  : { prs: {}, repo: { nameWithOwner: 'example/bookmarks', url: repo, defaultBranchRef: { name: 'main' }, mergeCommitAllowed: true, squashMergeAllowed: true, rebaseMergeAllowed: true }, rules: { main: [] }, releases: [] };
if (title !== undefined) {
  const number = Object.keys(state.prs).length + 1;
  state.prs[number] = { number, title, body: `${title}, with tests.`, isDraft: true, state: 'OPEN', baseRefName: 'main', headRefName: branch, url: `${repo}/pull/${number}`, created: true };
}
for (const pr of Object.values(state.prs)) if (pr.headRefName === branch) pr.isDraft = true;
state.headRuns = [{ path: '.github/workflows/ci.yml', name: 'CI', conclusion, ...(conclusion === 'failure' ? { log: 'test (windows-latest)\tnpm test\tnot ok 1 - list prints each saved URL with its title, newest first' } : {}) }];
writeFileSync(file, `${JSON.stringify(state)}\n`);
