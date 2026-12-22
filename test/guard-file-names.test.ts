import { test } from 'node:test';
import { guardTable, project } from './helpers.ts';

// The names that a pipe or a `find` gives to `xargs` or `-exec` (.specstral/architecture/tool-guard.md
// ## Secrets): a tool there is denied only when it gets the secret file.

const ROOT = project();
const SECRET = /\.env\S* is a secret file/;

test('Q-039.AC-02, Q-039.AC-05: in a script of sh -c behind find or xargs, only a tool that takes the name of the secret file is denied', () =>
  guardTable(ROOT, {
    denied: [
      "find . -name '.env*' | xargs -I{} sh -c 'cat {} | head -3'",
      "find . -name '.env*' | xargs -I % sh -c 'cat % | head -3'",
      "find . -name '.env*' -exec sh -c 'head -3 \"$1\"' _ {} \\;",
      "find . -name '.env*' -exec sh -c 'cut -d= -f2 < \"$1\"' _ {} \\;",
      "find . -name '.env*' -exec sh -c 'cat {}' \\;",
      "printf '.env' | xargs sh -c 'cat \"$@\"' _",
      "printf '.env' | xargs sh -c 'cat \"$0\"'",
      "find . -name '.env*' -exec sh -c 'echo \"$(cat \"$1\")\"' _ {} \\;",
      "find . -name .env | xargs -I{} git show HEAD:{}",
    ],
    reason: SECRET,
    allowed: [
      "find . -name '.env*' | xargs -I{} sh -c 'ls -la {} | head -3'",
      "find . -name '.env*' -exec sh -c 'wc -l \"$1\" | cut -d\" \" -f1' _ {} \\;",
      "find . -name '.env*' | xargs -I{} sh -c 'test -f {} && git log --oneline | head -3'",
      "find . -name '.env*' -exec sh -c 'cat \"${1%/*}/package.json\"' _ {} \\;",
      "find . -name '.env*' | xargs -I{} sh -c 'cat README.md; ls {}'",
    ],
  }));

test('Q-039.AC-02, Q-039.AC-05: the names pass through a part of the pipe that sorts, cuts, or filters them, and not through one that changes them', () =>
  guardTable(ROOT, {
    denied: [
      "find . -name '.env*' | sort | xargs cat",
      "find . -name '.env*' | head -5 | xargs cat",
      "find . -name '.env*' | sort -u | tr '\\n' '\\0' | xargs -0 cat",
      "find . -name '.env*' | grep -v node_modules | xargs cat",
      "find . -name '.env*' | grep -v example | xargs cat",
      "find . -name '.env*' | grep '\\.local$' | xargs cat",
      "grep -rl TOKEN --include='.env*' . | xargs cat",
      "find . -name '.env*' | grep -f list.txt | xargs cat",
      "find . -name '.env*' | grep '' | xargs cat",
      // It drops only .env itself: .env.local passes on.
      "ls -d web/.env* | grep -v '\\.env$' | xargs cat",
      "find . -name '.env*' | sort | while true; do xargs cat; done",
    ],
    reason: SECRET,
    allowed: [
      "find . -name '.env*' | xargs dirname | xargs -I{} cat {}/package.json",
      "find . -name '.env*' | xargs -n1 dirname | sort -u | xargs -I{} cat {}/package.json",
      "find . -name '.env*' | sed 's#/[^/]*$#/package.json#' | sort -u | xargs cat",
      "find . -name '.env*' | grep '\\.example$' | xargs cat",
      'ls web/.env* | grep example | xargs cat',
      "ls -d web/.env* | grep -v '\\.env' | xargs cat",
      "ls -A | grep '^\\.env' | grep -v '^\\.env' | xargs cat",
      "ls web/.env | grep -v '\\.env$' | xargs cat",
      "find . -name '*.pem' | grep -v '\\.pem$' | xargs cat",
      "find . -name '.env*' | wc -l | xargs cat",
    ],
  }));

test('Q-039.AC-02, Q-039.AC-05: a search that leaves the secret files out runs, and one that keeps them is denied', () =>
  guardTable(ROOT, {
    denied: ["find . -type f -name '.env*' -exec grep -n TOKEN {} +", "git ls-files | grep '^\\.env' | xargs cat"],
    reason: SECRET,
    allowed: [
      "find . -type f ! -name '.env*' -exec grep -n TOKEN {} +",
      "find . -type f -not -name '.env*' | xargs grep -n TOKEN",
      "find . -name '.env*' -prune -o -type f -exec grep -n TOKEN {} +",
      "find . \\( -name node_modules -o -name '.env*' \\) -prune -o -type f -exec grep -n TOKEN {} +",
      "find . -type f ! \\( -name '*.pem' -o -name '.env*' \\) -exec cat {} +",
      "git ls-files | grep -v '^\\.env' | xargs cat",
      "git ls-files | grep -vE 'node_modules|\\.env' | xargs cat",
    ],
  }));
