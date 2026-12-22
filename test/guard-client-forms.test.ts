import { test } from 'node:test';
import { join } from 'node:path';
import { guardProject, guardTable } from './helpers.ts';

// The two forms of git in the client repo (.specstral/architecture/tool-guard.md ## Client git), in a
// session of a Specstral command.

const ROOT = guardProject();
const READ = "git -C 'workspace' -c core.fsmonitor=false --no-optional-locks";
const DIFF = "git -C 'workspace' -c core.fsmonitor=false -c log.showSignature=false --no-optional-locks diff --no-textconv --no-ext-diff";
const WRITE = "git -C 'workspace' -c core.hooksPath=/dev/null -c core.fsmonitor=false -c gc.auto=0 -c maintenance.auto=false -c submodule.recurse=false -c push.recurseSubmodules=no --no-pager";
const table = (denied: string[], allowed: string[]) => guardTable(ROOT, { hook: 'guard-client', denied, reason: /git -C 'workspace' -c core\.hooksPath/, allowed });

test('Q-039.AC-04: a client diff is in the read form only with a range or --cached, because another one can read the working tree', () =>
  table(
    ['HEAD', 'main', 'HEAD -- src/app.ts', 'HEAD src/app.ts', 'HEAD src', 'main feat/cart', '..'].map((rest) => `${DIFF} ${rest}`),
    ['--cached HEAD', '--staged', 'main..HEAD', 'main...HEAD -- src/app.ts', 'main..release/shop.v2', '"$BASE..HEAD"'].map((rest) => `${DIFF} ${rest}`),
  ));

test('Q-039.AC-04: an option that undoes the write form is in no form: --recurse-submodules, and -p or --paginate after --no-pager', () =>
  table(
    ['switch --recurse-submodules main', 'fetch --recurse-submodules origin', 'switch -m --recurse-submodules main', 'commit -F --recurse-submodules', 'fetch --no-recurse-submodules --recurse-submodules=yes origin', 'push --recurse-submodules=on-demand origin main', '-p tag -l', '--paginate tag -l'].map((rest) => `${WRITE} ${rest}`),
    ['switch --no-recurse-submodules main', 'push --recurse-submodules=no origin main', 'add -- --recurse-submodules'].map((rest) => `${WRITE} ${rest}`),
  ));

test('Q-039.AC-04: a form holds only for the workspace path itself and for its own commands', () =>
  table(
    [
      `${READ} --git-dir=src/.git rev-parse HEAD`,
      `${READ.replace("'workspace'", "'workspace/src'")} rev-parse HEAD`,
      `${WRITE.replace("'workspace'", "'workspace/src'")} switch main`,
      `${WRITE} worktree prune`,
      `${WRITE} worktree list`,
    ],
    [`${READ} rev-parse HEAD`, `${WRITE} worktree add /tmp/x HEAD`],
  ));

test('Q-039.AC-03: after a cd to an unknown folder, a cd to an absolute path makes the folder known again', () =>
  guardTable(ROOT, { denied: [`cd "$X"; cd ${join(ROOT, 'workspace')}; git remote -v`], reason: /specstral workspace release/, allowed: ['cd "$X"; git remote -v', `cd ${join(ROOT, 'workspace')}; cd "$X"; git remote -v`] }));

const DEFINE = `g() { git -C 'workspace' -c core.fsmonitor=false -c log.showSignature=false --no-optional-locks "$@"; }`;

test('Q-039.AC-04: a call of a shell function with "$@" is judged as the whole git command, and the function alone gives nothing', () =>
  table(
    [
      ...['g status', 'g log --oneline', 'x=$(g status)', 'g status | head -3', 'for f in a b; do g show main:$f; done'].map((call) => `${DEFINE}; ${call}`),
      'function g { git -C workspace "$@"; }; g log',
      'function g() { git "$@"; }; g -C workspace status',
      'g() {\n  # the client\n  git -C workspace "$@"\n}\ng ls-files -m',
      'git() { command git -C workspace "$@"; }; git status',
      'g() { echo "$@"; }; g() { git -C workspace "$@"; }; g status',
      // Another body keeps its meaning: its commands count where they stand.
      'g() { git -C workspace status; }',
      'g() { cd workspace && git "$@"; }',
      'g() { git -C workspace "$@" | head; }',
    ],
    [
      DEFINE,
      `${DEFINE}\ng ls-files -co --exclude-standard; echo "-- head"; g symbolic-ref --short HEAD; g config --get remote.origin.url | sed -nE 's#(\\.git)?/*$##; s#^.*[:/]+([^/:]+/[^/:]+)$#\\1#p'`,
      `${DEFINE}; for f in README.md src/app.ts; do echo "== $f"; g show --no-textconv --no-ext-diff main:$f | head -40; done`,
      `w(){ ${WRITE} "$@"; }\nt(){ out=$(w merge-tree --write-tree "$1" "$2"); echo "$out"; }\nt main feat/cart; c1=$(w commit-tree $tree -p main -m trial)`,
      `cg() {\n  ${WRITE} "$@"\n}\ncg add -- src/app.ts\ncg commit -m 'feat: add a cart'`,
      `function g { ${READ} "$@"; }; g rev-parse HEAD`,
      'g() { git -C workspace "$@"; }; g() { echo "$@"; }; g status',
    ],
  ));

test('Q-039.AC-04: a shell function with "$@" that moves the session into the client folder is denied at its call', () =>
  guardTable(ROOT, { hook: 'guard-client', denied: ['c() { cd "$@"; }; c workspace'], reason: /This cd moves the session/, allowed: ['c() { cd "$@"; }; (c workspace)', 'c() { cd "$@"; }; c .specstral'] }));

test('Q-039.AC-03: a shell function with "$@" that reads the client remote URL is denied at its call', () =>
  guardTable(ROOT, { denied: [`${DEFINE}; g remote -v`, `${DEFINE}; g config --get remote.origin.url`], reason: /specstral workspace release/, allowed: [`${DEFINE}; g remote`] }));

test('Q-039.AC-04: a client diff of two commit hashes is in the read form', () => {
  const [a, b] = ['91367d65a389690547812ddd7c81550d6778ba86', '7f44cc32bd63324b61d128c8022cc4a44dcb2b37'];
  return table(
    [a, `${a} src`, `${a} main`, 'abc123 def456', `${a} -- ${b}`, `${a}0123456789012345678901234 ${b}`].map((rest) => `${DIFF} ${rest}`),
    [`${a} ${b}`, '91367d6 7f44cc3', `--stat ${a} ${b} -- src/app.ts`].map((rest) => `${DIFF} ${rest}`),
  );
});
