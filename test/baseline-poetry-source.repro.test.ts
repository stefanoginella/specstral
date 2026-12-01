import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lookupOf } from './registry-stub.ts';

// M-017 re-review F-20 (.specstral/architecture/ai-checklist.md ## Registry lookup): Poetry treats a
// [[tool.poetry.source]] with no priority as primary, which turns PyPI off, so its names go to no
// public registry (M-017.AC-05: a name whose source is not the public registry gets no request).

test('F-20: a Poetry source with no priority is primary: its names go to no public registry', async () => {
  const r = await lookupOf({
    'poetry/pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.12"\ncorp-core = "^1.0"\n\n[[tool.poetry.source]]\nname = "corp"\nurl = "https://pypi.corp.example/simple"\n',
    'supplemental/pyproject.toml': '[tool.poetry.dependencies]\npython = "^3.12"\nrequests = "^2.32"\n\n[[tool.poetry.source]]\nname = "corp"\nurl = "https://pypi.corp.example/simple"\npriority = "supplemental"\n',
  });
  assert.deepEqual(r.pypi, ['requests'], r.out);
});
