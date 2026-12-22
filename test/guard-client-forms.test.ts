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
