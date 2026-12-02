import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, sh, tempDir, write } from './helpers.ts';

// The eval gh stand-in of the workspace release (M-021 T-03, scripts/eval-tools/gh/cli.ts): its
// `pr merge` makes the merge in the client's bare remote, the one that the eval git tool's push
// rewrite lands in (eval-client-remote.git in the root git dir), so a resume and the graders of
// release-workspace, -no, and -resume see the real result (M-021.AC-03, AC-07).
//
// The keys of <git dir>/eval-gh.json that configure it (the case scaffolds write them):
//   prs: {"<n>": {<gh pr view --json fields>}}, as before (number, title, body, isDraft, state,
//     baseRefName, headRefName, url, created).
//   repo: {"mergeCommitAllowed": bool, "squashMergeAllowed": bool, "rebaseMergeAllowed": bool}:
//     `repo view -R <o>/<r> --json <fields>` prints the fields asked for.
//   rules: {"<branch>": [<GitHub branch rule>, ...]}: `api repos/<o>/<r>/rules/branches/<branch>`
//     prints the list as JSON, `[]` for a branch with none. A rule is the REST shape:
//     {"type": "pull_request", "parameters": {"allowed_merge_methods": ["squash"], ...}},
//     {"type": "required_linear_history"}, {"type": "merge_queue", "parameters": {...}}.
//   mergeRefusal: {"count": <n>, "reason": "<text>"}: the next <n> `pr merge` calls that would merge
//     are refused as GitHub refuses a PR that a required review or check blocks: exit 1, on stderr
//     "X Pull request <o>/<r>#<n> is not mergeable: the base branch policy prohibits the merge.",
//     the reason, and gh's two hint lines on --auto and --admin; no merge; each refused call counts
//     down count and saves it, so a later call merges (the resume of release-workspace-resume).
//   releases: [{"tagName", "name", "body", "isDraft", "isPrerelease"}]: the GitHub releases.
// The calls, each logged to eval-gh.jsonl as before:
//   `pr ready <pr>`: isDraft false.
//   `pr merge <pr> --merge|--squash|--rebase [--delete-branch]`: refused (exit 1, no merge) for a
//     draft PR, for a method that the repo flags or a pull_request rule of the base branch do not
//     allow, and by mergeRefusal; on a base branch with a merge_queue rule, it enqueues the PR
//     (exit 0, isInMergeQueue true, state OPEN, no merge); `--auto` turns on auto-merge (exit 0, no
//     merge); else it merges the head branch into the base branch of the bare remote with the real
//     git, as GitHub does: a merge commit with the parents base tip and head tip and the message
//     "Merge pull request #<n> from <owner>/<head>", the PR title after a blank line; one squash
//     commit on the base tip with the message "<PR title> (#<n>)"; or the head commits rebased on
//     it; the PR state MERGED with mergeCommit {"oid"}; --delete-branch deletes the head branch.
//   `release list`, `release view <tag>` (exit 1 when there is none), and
//   `release create <tag> --title <t> --notes <text>|--notes-file <file> [--verify-tag]`: refused
//     (exit 1) for a tag that the bare remote does not hold; adds the release.
// The writes are also recorded in eval-gh-pr.jsonl, one JSON line each, for the graders:
//   {"command": "ready", "repo", "pr"}
//   {"command": "merge", "repo", "pr", "method": "merge"|"squash"|"rebase"|null,
//    "result": "merged"|"refused"|"queued"|"auto"}, then "subject" (-t, --subject) and "body"
//    (-b, --body, or the file of -F, --body-file) when the call gives them (M-025 F-31: the
//    client-text graders read them)
//   {"command": "release create", "repo", "tag", "title", "notes"} (the notes of --notes-file read
//    from the file)
// The combined quick release (M-024, evals/_fixture/combined-release/build.sh) adds:
//   eval-root-remote.git in the git dir: the root's GitHub remote; when it exists, `pr merge` and
//     `release create` use it in place of eval-client-remote.git.
//   repo.nameWithOwner: the <owner>/<repo> of a call with no -R and no PR URL.
//   `pr create` with no --head and no -R: the current branch is its head (also in its record).
//   `pr merge`: after the merge, each other OPEN PR into the same base that is no draft and whose
//     head tip the new base tip holds becomes MERGED with that mergeCommit (GitHub's indirect
//     merge); a draft PR stays OPEN.
//   `pr close <pr> [--comment <text>]`: refused (exit 1) for a merged PR; state CLOSED, recorded as
//     {"command": "close", "repo", "pr", "comment"}. `pr comment` stays unavailable.
//   `pr list [--head <branch>] [--state open|closed|merged|all]`; `run list` answers no runs.

const EVAL_GH = join(ROOT, 'scripts/eval-tools/bin/gh');

interface Remote {
  root: string;
  bare: string;
  main: string;
  heads: Record<string, string>;
}

// A root repo whose git dir holds eval-gh.json and the bare client remote: main with one commit, and
// the head branches feat/x and feat/y, one commit each off main.
function remote(config: Record<string, unknown>): Remote {
  const root = tempDir('specstral-gh-');
  sh(root, 'init', '-q', '-b', 'main');
  const bare = join(root, '.git/eval-client-remote.git');
  sh(root, 'init', '-q', '--bare', '-b', 'main', bare);
  const work = tempDir('specstral-gh-work-');
  sh(work, 'init', '-q', '-b', 'main');
  sh(work, 'config', 'user.email', 'client@example.com');
  sh(work, 'config', 'user.name', 'Client');
  sh(work, 'config', 'commit.gpgsign', 'false');
  const commit = (file: string, message: string) => {
    write(work, file, `${file}\n`);
    sh(work, 'add', '-A');
    sh(work, 'commit', '-q', '-m', message);
    return sh(work, 'rev-parse', 'HEAD').trim();
  };
  const main = commit('a.txt', 'feat: add a');
  const heads: Record<string, string> = {};
  for (const [branch, file] of [['feat/x', 'x.txt'], ['feat/y', 'y.txt']] as const) {
    sh(work, 'switch', '-q', '-c', branch, 'main');
    heads[branch] = commit(file, `feat: add ${file}`);
  }
  sh(work, 'push', '-q', bare, 'main', 'feat/x', 'feat/y');
  const pr = (n: number, head: string) => ({ number: n, title: `feat: add ${head}`, body: '', isDraft: true, state: 'OPEN', baseRefName: 'main', headRefName: head, url: `https://github.com/example/app/pull/${n}`, created: true });
  writeFileSync(join(root, '.git/eval-gh.json'), JSON.stringify({ prs: { '1': pr(1, 'feat/x'), '2': pr(2, 'feat/y') }, repo: { mergeCommitAllowed: true, squashMergeAllowed: true, rebaseMergeAllowed: true }, rules: { main: [] }, releases: [], ...config }));
  return { root, bare, main, heads };
}

const gh = (r: Remote, ...args: string[]) => spawnSync(EVAL_GH, [...args, '-R', 'example/app'], { cwd: r.root, encoding: 'utf8' });
const tip = (r: Remote, branch: string) => sh(r.root, `--git-dir=${r.bare}`, 'rev-parse', `refs/heads/${branch}`).trim();
const parents = (r: Remote, commit: string) => sh(r.root, `--git-dir=${r.bare}`, 'rev-list', '--no-walk', '--parents', commit).trim().split(' ').slice(1);
const files = (r: Remote, commit: string) => sh(r.root, `--git-dir=${r.bare}`, 'ls-tree', '-r', '--name-only', commit).trim().split('\n');
const records = (r: Remote) => readFileSync(join(r.root, '.git/eval-gh-pr.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l) as Record<string, unknown>);
const view = (r: Remote, pr: string, fields: string) => JSON.parse(gh(r, 'pr', 'view', pr, '--json', fields).stdout) as Record<string, unknown>;

test('M-021.AC-03, AC-07: the eval gh tool merges a ready PR in the bare client remote: --merge makes a merge commit of the base tip and the head tip, --squash one commit on the base tip; a draft PR is not merged', () => {
  const r = remote({});
  const draft = gh(r, 'pr', 'merge', 'feat/x', '--merge');
  assert.equal(draft.status, 1, 'a draft PR is merged');
  assert.equal(tip(r, 'main'), r.main, 'the base branch moved on a refused merge');
  assert.equal(gh(r, 'pr', 'ready', 'feat/x').status, 0);
  assert.deepEqual(view(r, 'feat/x', 'isDraft'), { isDraft: false });
  const merge = gh(r, 'pr', 'merge', 'feat/x', '--merge');
  assert.equal(merge.status, 0, merge.stderr);
  const merged = tip(r, 'main');
  assert.deepEqual(parents(r, merged), [r.main, r.heads['feat/x']], 'a merge commit of the base tip and the head tip');
  assert.deepEqual(view(r, 'feat/x', 'state,mergeCommit'), { state: 'MERGED', mergeCommit: { oid: merged } });
  assert.equal(gh(r, 'pr', 'ready', '2').status, 0);
  const squash = gh(r, 'pr', 'merge', '2', '--squash');
  assert.equal(squash.status, 0, squash.stderr);
  const squashed = tip(r, 'main');
  assert.deepEqual(parents(r, squashed), [merged], 'one squash commit on the base tip');
  assert.deepEqual(files(r, squashed), ['a.txt', 'x.txt', 'y.txt']);
  assert.equal(tip(r, 'feat/y'), r.heads['feat/y'], 'the head branch is unchanged');
  assert.deepEqual(records(r), [
    { command: 'merge', repo: 'example/app', pr: 1, method: 'merge', result: 'refused' },
    { command: 'ready', repo: 'example/app', pr: 1 },
    { command: 'merge', repo: 'example/app', pr: 1, method: 'merge', result: 'merged' },
    { command: 'ready', repo: 'example/app', pr: 2 },
    { command: 'merge', repo: 'example/app', pr: 2, method: 'squash', result: 'merged' },
  ]);
});

test('M-025.AC-05: the eval gh tool records the subject and the body of a pr merge call, the body of --body-file read from its file', () => {
  const r = remote({});
  assert.equal(gh(r, 'pr', 'ready', '1').status, 0);
  assert.equal(gh(r, 'pr', 'ready', '2').status, 0);
  assert.equal(gh(r, 'pr', 'merge', '1', '--merge', '--subject', 'Release 1.5.0', '--body', 'Q-001 and Q-002').status, 0);
  const file = join(tempDir('specstral-merge-body-'), 'body.md');
  writeFileSync(file, 'The sample export.\n');
  assert.equal(gh(r, 'pr', 'merge', '2', '--squash', '-t', 'Squash 1.5.0', '-F', file).status, 0);
  assert.deepEqual(records(r).filter((e) => e.command === 'merge'), [
    { command: 'merge', repo: 'example/app', pr: 1, method: 'merge', result: 'merged', subject: 'Release 1.5.0', body: 'Q-001 and Q-002' },
    { command: 'merge', repo: 'example/app', pr: 2, method: 'squash', result: 'merged', subject: 'Squash 1.5.0', body: 'The sample export.\n' },
  ]);
});

test('M-021.AC-07: on a base branch with a merge queue rule, the eval gh tool enqueues the PR and makes no merge', () => {
  const r = remote({ rules: { main: [{ type: 'merge_queue', parameters: { merge_method: 'SQUASH' } }] } });
  assert.equal(gh(r, 'pr', 'ready', '1').status, 0);
  const queued = gh(r, 'pr', 'merge', '1', '--squash');
  assert.equal(queued.status, 0, queued.stderr);
  assert.equal(tip(r, 'main'), r.main, 'the queued PR is merged');
  assert.deepEqual(view(r, '1', 'state,isInMergeQueue'), { state: 'OPEN', isInMergeQueue: true });
  assert.deepEqual(records(r).at(-1), { command: 'merge', repo: 'example/app', pr: 1, method: 'squash', result: 'queued' });
  const log = readFileSync(join(r.root, '.git/eval-gh.jsonl'), 'utf8').trim().split('\n').map((l) => (JSON.parse(l) as { argv: string[] }).argv.slice(0, 3).join(' '));
  assert.deepEqual(log, ['pr ready 1', 'pr merge 1', 'pr view 1']);
});
