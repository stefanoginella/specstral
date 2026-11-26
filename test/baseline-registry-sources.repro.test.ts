import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysAgo, fed, lookupOf, map, ok, repo } from './registry-stub.ts';

// M-017 review findings on the registry lookup (.specstral/architecture/ai-checklist.md ## Registry
// lookup): the names that each manifest and lockfile form sends (M-017.AC-05: a name whose source is
// not the public registry gets no request), the size of an npm request, and the lookup line of a
// later units call.

test('F-10: a PEP 735 include-group of [dependency-groups] is no dependency name', async () => {
  const r = await lookupOf({ 'pyproject.toml': '[project]\nname = "app"\ndependencies = ["requests>=2"]\n\n[dependency-groups]\ndev = ["pytest", {include-group = "lint"}]\nlint = ["ruff"]\n' });
  assert.deepEqual(r.pypi, ['pytest', 'requests', 'ruff'], r.out);
});

test('F-12: the names of a private index go to no public registry: a Pipfile source, a default uv index, a primary Poetry source, an extra index URL', async () => {
  const r = await lookupOf({
    'pipenv/Pipfile': '[[source]]\nname = "corp"\nurl = "https://pypi.corp.example/simple"\nverify_ssl = true\n\n[packages]\ncorp-auth = "*"\n',
    'uv/pyproject.toml': '[project]\nname = "a"\ndependencies = ["corp-lib"]\n\n[[tool.uv.index]]\nname = "corp"\nurl = "https://pypi.corp.example/simple"\ndefault = true\n',
    'poetry/pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.12"\ncorp-core = "^1.0"\n\n[[tool.poetry.source]]\nname = "corp"\nurl = "https://pypi.corp.example/simple"\npriority = "primary"\n',
    'pip/requirements.txt': '--extra-index-url https://pypi.corp.example/simple\ncorp-tool==1.0\n',
    'public/requirements.txt': 'requests==2.32.3\n',
  });
  assert.deepEqual(r.pypi, ['requests'], r.out);
});

test('F-14: a lockfile source other than the public registry sends no request, for each npm and PyPI lockfile form', async () => {
  const pkg = (deps: string[]) => `{\n  "name": "a",\n  "dependencies": {\n${deps.map((d) => `    "${d}": "^1.0.0"`).join(',\n')}\n  }\n}\n`;
  const r = await lookupOf({
    'yarn/package.json': pkg(['y-public', 'y-private']),
    'yarn/yarn.lock': 'y-public@^1.0.0:\n  version "1.0.0"\n  resolved "https://registry.yarnpkg.com/y-public/-/y-public-1.0.0.tgz"\n\ny-private@^1.0.0:\n  version "1.0.0"\n  resolved "https://npm.corp.example/y-private/-/y-private-1.0.0.tgz"\n',
    'pnpm/package.json': pkg(['p-public', 'p-private']),
    'pnpm/pnpm-lock.yaml': "lockfileVersion: '9.0'\n\npackages:\n\n  p-public@1.0.0:\n    resolution: {integrity: sha512-x}\n\n  p-private@1.0.0:\n    resolution: {tarball: https://npm.corp.example/p-private-1.0.0.tgz}\n",
    'bun/package.json': pkg(['b-public', 'b-private']),
    'bun/bun.lock': '{\n  "packages": {\n    "b-public": ["b-public@1.0.0", "", {}, "sha512-x"],\n    "b-private": ["b-private@1.0.0", "https://npm.corp.example/", {}, "sha512-y"],\n  }\n}\n',
    'alias/package.json': '{\n  "name": "a",\n  "dependencies": {\n    "lp": "npm:real-pad@^1.0.0"\n  }\n}\n',
    'uv/pyproject.toml': '[project]\nname = "a"\ndependencies = ["u-public", "u-git"]\n',
    'uv/uv.lock': '[[package]]\nname = "u-public"\nversion = "1.0"\nsource = { registry = "https://pypi.org/simple" }\n\n[[package]]\nname = "u-git"\nversion = "1.0"\nsource = { git = "https://git.corp.example/u-git" }\n',
    'poetry/pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.12"\nq-public = "^1.0"\nq-git = "^1.0"\n',
    'poetry/poetry.lock': '[[package]]\nname = "q-public"\nversion = "1.0"\n\n[[package]]\nname = "q-git"\nversion = "1.0"\n\n[package.source]\ntype = "git"\nurl = "https://git.corp.example/q-git"\n',
    'pipenv/Pipfile': '[[source]]\nname = "pypi"\nurl = "https://pypi.org/simple"\n\n[packages]\ne-public = "*"\ne-path = "*"\n',
    'pipenv/Pipfile.lock': '{\n  "_meta": {"sources": [{"name": "pypi", "url": "https://pypi.org/simple"}]},\n  "default": {\n    "e-public": {"index": "pypi", "version": "==1.0"},\n    "e-path": {"path": "./libs/e-path"}\n  },\n  "develop": {}\n}\n',
  });
  assert.deepEqual(r.npm, ['b-public', 'p-public', 'real-pad', 'y-public'], r.out);
  assert.deepEqual(r.pypi, ['e-public', 'q-public', 'u-public'], r.out);
});

test('F-14: the hint names the manifest line in a pyproject array, a Poetry table, and a Pipfile, also a new PyPI name', async () => {
  const r = await lookupOf(
    {
      'a/pyproject.toml': '[project]\nname = "a"\ndependencies = [\n  "fresh-py>=1",\n  "steady-py",\n]\n',
      'b/pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.12"\nghost-poetry = "^1.0"\n',
      'c/Pipfile': '[packages]\nsteady-py = "*"\nghost-pipenv = "*"\n',
    },
    {},
    { 'fresh-py': { status: 200, created: daysAgo(2) }, 'ghost-poetry': { status: 404 }, 'ghost-pipenv': { status: 404 } },
  );
  const hints = r.out.split('\n').filter((l) => /^hit: \S+ registry-/.test(l)).sort();
  assert.deepEqual(hints, ['hit: a/pyproject.toml registry-new 4', 'hit: b/pyproject.toml registry-missing 3', 'hit: c/Pipfile registry-missing 3'], r.out);
});

test('F-11: an npm name with many versions needs no full document; a recent one with few versions gets it', async () => {
  const r = await lookupOf(
    { 'package.json': '{\n  "name": "a",\n  "dependencies": {\n    "busy-lib": "^1.0.0",\n    "small-lib": "^1.0.0"\n  }\n}\n' },
    { 'busy-lib': { status: 200, created: daysAgo(3000), modified: daysAgo(1), versions: 400 }, 'small-lib': { status: 200, created: daysAgo(5), versions: 2 } },
  );
  assert.deepEqual(r.npm, ['busy-lib', 'small-lib', 'small-lib full'], r.out);
  assert.ok(r.out.split('\n').includes('hit: package.json registry-new 5'), r.out);
});

test('F-04: a later units call prints no lookup line when the packages unit is covered', async () => {
  const root = repo({ 'package.json': '{\n  "name": "a",\n  "dependencies": {\n    "left-pad": "^1.0.0"\n  }\n}\n', 'app.ts': 'export const a = 1;\n' });
  await ok(root, ['scan']);
  const first = await fed(root, ['units'], map('.'));
  assert.match(first, /^lookup: 1 names \(registry\.npmjs\.org 1\)$/m, first);
  const next = await ok(root, ['next', '--max', '1']);
  assert.match(next, /^spawn: lens \.#packages$/m, next);
  await fed(root, ['record'], 'agent: lens .#packages\nNo findings.\nChecked: security; package.json; no runs\nFiles not read: none\n');
  const later = await ok(root, ['units', '--budget', '4']);
  assert.equal(/^lookup: /m.test(later), false, later);
});
