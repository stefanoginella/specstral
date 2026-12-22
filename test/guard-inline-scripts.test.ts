import { test } from 'node:test';
import assert from 'node:assert/strict';
import { guardReason, guardTable, project } from './helpers.ts';

// The inline scripts of the tool guard (.specstral/architecture/tool-guard.md ## Secrets): what a
// script reads and prints decides, not its look.

const ROOT = project();

test('Q-039.AC-05: a script that reads an example file in a folder, or the key member of an object, runs', () =>
  guardTable(ROOT, {
    allowed: [
      `python3 -c "print(open('web/.env.example').read())"`,
      `node -e 'console.log(require("fs").readFileSync("web/.env.example","utf8"))'`,
      `node -p 'require("./package.json").key'`,
      `node -p 'event.key'`,
      `perl -e 'print 1;' -e 'print "a/b".$x->{f}.key'`,
    ],
  }));

test('Q-039.AC-02: the reason for a script that reads a secret file names the file, and no other text of the script', async () => {
  await guardTable(ROOT, {
    denied: [`python3 -c "print(open('web/.env').read())"`, `python3 -c "print('placeholder-token-1234' in open('web/.env').read())"`, `node -e 'console.log(1)' web/.env`, `perl -e 'print 1;' -e 'open(F, "web/.env"); print <F>'`],
    reason: /^web\/\.env is a secret file/,
  });
  assert.doesNotMatch(await guardReason(ROOT, `python3 -c "print('placeholder-token-1234' in open('web/.env').read())"`), /placeholder/);
});

test('Q-039.AC-02: a file after an inline script is an input file, also when the script stands in the word of its option, or when a plain word looks like an option', () =>
  guardTable(ROOT, {
    denied: [
      `node --eval='console.log(require("fs").readFileSync(process.argv[1],"utf8"))' .env`,
      `node --print='require("fs").readFileSync(process.argv[1],"utf8")' .env`,
      `python3 -c'import sys; print(open(sys.argv[1]).read())' .env`,
      `ruby -e'puts File.read(ARGV[0])' .env`,
      `node -e 'console.log(require("fs").readFileSync(process.argv[2],"utf8"))' print .env`,
      `node -e 'console.log(require("fs").readFileSync(process.argv[2],"utf8"))' e .env`,
      `node -pe 'require("fs").readFileSync(process.argv[1],"utf8")' .env`,
      `node --eval='console.log(require("fs").readFileSync(".env","utf8"))'`,
      `perl -ne 'print' .env`,
    ],
    reason: /^\.env is a secret file/,
    allowed: [`node --eval='console.log(process.argv[1])' README.md`, `node --print='require("./package.json").key'`, `node -e 'console.log(1)' print README.md`, `perl -i -pe 's/a/b/' .env`],
  }));

test('Q-039.AC-02: an inline PHP script that names a secret file is denied, and the same script of nodejs', () =>
  guardTable(ROOT, {
    denied: [
      `php -r "echo file_get_contents('.env');"`,
      `php -r 'readfile(".env");'`,
      `php -r 'print_r(parse_ini_file(".env"));'`,
      `php8.3 -r 'readfile("web/.env");'`,
      `php -r 'readfile($argv[1]);' .env`,
      `nodejs -e 'console.log(require("fs").readFileSync(".env","utf8"))'`,
    ],
    reason: /[.]env is a secret file/,
    allowed: [`php -r 'readfile(".env.example");'`, `php -r 'echo PHP_VERSION;'`, 'php -l index.php', 'php artisan migrate --env=testing'],
  }));

test('Q-039.AC-02: an inline script that gets a secret file through --env-file is denied, and a program that gets it runs', () =>
  guardTable(ROOT, {
    denied: ['node --env-file=.env -p process.env.SYNC_TOKEN', `node --env-file .env -e 'console.log(process.env.SYNC_TOKEN)'`, `node --env-file-if-exists=.env -p process.env.X`, `bun --env-file=.env -e 'console.log(1)'`, "node --env-file=.env <<'JS'\nconsole.log(process.env.X)\nJS"],
    reason: /^\.env is a secret file/,
    allowed: ['node --env-file=.env app.mjs', 'node --env-file=.env.example -p process.env.PORT'],
  }));

test('Q-039.AC-02: an inline script that gets a secret file through an --env-file after the script is denied', () =>
  guardTable(ROOT, {
    denied: [
      'node -p process.env.X --env-file=.env',
      'node -p process.env.X --env-file .env',
      'node --print process.env.X --env-file=.env',
      'node -pe process.env.X --env-file=.env',
      'node -p process.env.X --env-file-if-exists=.env',
      "node -e 'console.log(process.env.X)' --env-file=.env",
    ],
    reason: /^\.env is a secret file/,
    allowed: ['node app.mjs --env-file=.env', `node -e 'console.log(1)' x --env-file=.env`, 'node -p 1 -- --env-file=.env', 'node -p process.env.PORT --env-file=.env.example'],
  }));

test('Q-039.AC-02: an inline script that gets a secret file through the --env-file of uv run is denied, and a program that gets it runs', () =>
  guardTable(ROOT, {
    denied: [
      `uv run --env-file .env python -c "import os; print(os.environ['SYNC_TOKEN'])"`,
      `uv run --env-file=.env python -c "import os; print(os.environ['SYNC_TOKEN'])"`,
      `uv run --env-file .env python - <<'PY'\nimport os\nprint(os.environ['SYNC_TOKEN'])\nPY`,
    ],
    reason: /^\.env is a secret file/,
    allowed: ['uv run --env-file .env python app.py', 'uv run --env-file .env python -m pytest', `uv run --env-file .env.example python -c "import os; print(os.environ['PORT'])"`],
  }));

test('Q-039.AC-02: an inline script that prints the whole environment is denied', () =>
  guardTable(ROOT, {
    denied: [
      'node -p process.env',
      `node -p 'JSON.stringify(process.env, null, 2)'`,
      `node --print='process.env'`,
      `node -e "console.log(process.env)"`,
      `node -e "console.log('env:', process.env)"`,
      `node -e "console.log(JSON.stringify(process.env))"`,
      `node -e "console.log({ ...process.env })"`,
      `node -e "console.log(Object.entries(process.env))"`,
      `python3 -c "import os; print(os.environ)"`,
      `python3 -c "import os; print(dict(os.environ))"`,
      `python3 -c "import os, json; print(json.dumps(dict(os.environ)))"`,
      "python3 - <<'PY'\nimport os\nprint(os.environ.items())\nPY",
      `ruby -e "p ENV.to_h"`,
      `ruby -e "puts ENV.inspect"`,
      `perl -e 'print %ENV'`,
    ],
    reason: /every environment variable/,
    allowed: [
      'node -p process.env.PORT',
      `node -p 'process.env["PORT"]'`,
      `node -p 'Object.keys(process.env)'`,
      `node -e 'console.log(process.env.PORT ?? "none")'`,
      `node -e 'require("child_process").spawn("npm", ["test"], { env: process.env })'`,
      `node -e 'console.log(require("child_process").execSync("git log", { env: process.env }).toString())'`,
      `python3 -c "import os; print(os.environ['PORT'])"`,
      `python3 -c "import os; print(os.environ.get('PORT'))"`,
      `python3 -c "import os; print(sorted(os.environ))"`,
      `ruby -e "p ENV['PORT']"`,
      `ruby -e "p ENV.fetch('PORT')"`,
      `ruby -e "puts ENV.keys"`,
      `perl -e 'print $ENV{PORT}'`,
      'node -p process.env > env.txt',
      'node -p process.env | grep -q PORT',
    ],
  }));

test('Q-039.AC-02: an inline script that prints the pairs of the environment, sorted, as a list, or in a loop, is denied', () =>
  guardTable(ROOT, {
    denied: [
      `python3 -c "import os; print(sorted(os.environ.items()))"`,
      `python3 -c "import os; print(list(os.environ.items()))"`,
      `python3 -c "import os; [print(k, v) for k, v in os.environ.items()]"`,
      `python3 -c "import os; [print(f'{k}={v}') for k, v in sorted(os.environ.items())]"`,
      "python3 - <<'PY'\nimport os\nfor k, v in os.environ.items():\n    print(k, v)\nPY",
      `node -e 'for (const [k, v] of Object.entries(process.env)) console.log(k, v)'`,
      `node -e 'Object.entries(process.env).forEach(([k, v]) => console.log(k, v))'`,
      `node -p 'Object.entries(process.env).map(([k, v]) => k + "=" + v).join("\\n")'`,
      `node -p 'Object.values(process.env).join("\\n")'`,
      `python3 -c "import os; print(dict(os.environ).items())"`,
    ],
    reason: /every environment variable/,
  }));

test('Q-039.AC-05: an inline script that prints its own variable ENV, or only names, a count, or one variable of the environment, runs', () =>
  guardTable(ROOT, {
    allowed: [
      `python3 -c "ENV='prod'; print(ENV)"`,
      `node -e 'const ENV = "prod"; console.log(ENV)'`,
      `node -p 'Object.entries(process.env).map(([k]) => k).join("\\n")'`,
      `node -p 'Object.entries(process.env).length'`,
      `node -e 'for (const k of Object.keys(process.env)) console.log(k)'`,
      `node -e 'console.log({ ...process.env }.PORT)'`,
      `python3 -c "import os; print(dict(os.environ).keys())"`,
      `python3 -c "import os; print(dict(os.environ).get('PORT'))"`,
      `python3 -c "import os; print(list(os.environ))"`,
      `python3 -c "import os; [print(k, len(v)) for k, v in os.environ.items()]"`,
      "python3 - <<'PY'\nimport os\nfor k, v in os.environ.items():\n    print(k, 'set' if v else 'empty')\nPY",
      `node -p 'Object.entries(process.env).filter(([k, v]) => v === "").map(([k]) => k)'`,
      "node <<'JS'\nconst env = {};\nfor (const [k, v] of Object.entries(process.env)) if (k !== 'CI') env[k] = v;\nconsole.log(require('child_process').execSync('git log', { env }).toString());\nJS",
    ],
  }));

test('Q-039.AC-02: an inline script or a read tool behind a package runner is denied', () =>
  guardTable(ROOT, {
    denied: [
      `uv run python -c "print(open('.env').read())"`,
      `uv run --with requests python -c "print(open('.env').read())"`,
      `uv run python - <<'PY'\nprint(open('.env').read())\nPY`,
      `poetry run python -c "print(open('.env').read())"`,
      `pipenv run python -c "print(open('.env').read())"`,
      `npx tsx -e 'console.log(require("fs").readFileSync(".env","utf8"))'`,
      `npx --yes -p tsx tsx -e 'console.log(require("fs").readFileSync(".env","utf8"))'`,
      `bunx tsx -e 'console.log(require("fs").readFileSync(".env","utf8"))'`,
      'pnpm exec cat .env',
      'pnpm --filter web exec cat .env',
      `bundle exec ruby -e 'puts File.read(".env")'`,
      'find . -name .env | xargs npx cat',
    ],
    reason: /\.env is a secret file/,
    allowed: ['uv run python app.py', 'uv sync', 'npx prettier --check .', 'npx', 'pnpm exec', 'pnpm install', 'bundle exec rspec', `npx tsx -e 'console.log(1)'`],
  }));

test('Q-039.AC-05: a secret file name between backticks counts only in a JavaScript script, because it is prose elsewhere', () =>
  guardTable(ROOT, {
    denied: [
      "node -e 'console.log(require(\"fs\").readFileSync(`.env`,\"utf8\"))'",
      "python3 - <<'E'\n# Reads `.env`.\nprint(open('.env').read())\nE",
      "ruby -e 'puts `cat .env`'",
    ],
    reason: /^\.env is a secret file/,
    allowed: [
      "python3 - <<'E'\ns=open('report.md').read()\ns+='''\n- The CLI does not load `.env` (D-01): the token must be exported, or node must run with `--env-file`.\n'''\nopen('report.md','w').write(s)\nE",
    ],
  }));
