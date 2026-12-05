// The gh stand-in state of ready-ci.sh: the quick PR #1 a draft, and the readyRuns of the CI
// workflow with the conclusion of the argument. Usage: node ready-ci.mjs <eval-gh.json> success|failure
import { readFileSync, writeFileSync } from 'node:fs';

const [file, conclusion] = process.argv.slice(2);
const state = JSON.parse(readFileSync(file, 'utf8'));
state.prs['1'].isDraft = true;
state.readyRuns = [{ path: '.github/workflows/ci.yml', name: 'CI', conclusion, ...(conclusion === 'failure' ? { log: 'test\tnpm test\tnot ok 3 - list prints No bookmarks yet. on an empty data file' } : {}) }];
writeFileSync(file, `${JSON.stringify(state)}\n`);
