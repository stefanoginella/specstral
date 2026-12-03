import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-016.AC-03: this repo's CHANGELOG.md has a summary above the type lists of each version, entries
// of at most 30 words, and at most 12 entries per type, with the versions, dates, and types that
// the releases from 0.2.1 to 0.13.0 wrote.

interface Section {
  version: string;
  date: string;
  intro: string[];
  types: { name: string; entries: string[] }[];
}

function sections(): Section[] {
  const text = readFileSync(join(ROOT, 'CHANGELOG.md'), 'utf8');
  const parts = text.split(/\n(?=## \[)/).slice(1);
  return parts.map((part) => {
    const lines = part.split('\n');
    const head = /^## \[([^\]]+)\] - (\d{4}-\d{2}-\d{2})$/.exec(lines[0] ?? '');
    assert.ok(head, `version heading: ${lines[0]}`);
    const section: Section = { version: head[1] ?? '', date: head[2] ?? '', intro: [], types: [] };
    for (const line of lines.slice(1)) {
      if (/^\[[^\]]+\]: /.test(line)) break;
      const type = /^### (\S+)$/.exec(line);
      if (type) section.types.push({ name: type[1] ?? '', entries: [] });
      else if (line.startsWith('- ') && section.types.length) section.types.at(-1)!.entries.push(line.slice(2));
      else if (line.trim() && !section.types.length) section.intro.push(line);
    }
    return section;
  });
}

const RELEASED: [string, string, string[]][] = [
  ['0.13.0', '2026-12-03', ['Changed']],
  ['0.12.0', '2026-12-03', ['Changed']],
  ['0.11.0', '2026-12-03', ['Added', 'Changed']],
  ['0.10.0', '2026-12-02', ['Changed']],
  ['0.9.0', '2026-12-02', ['Changed']],
  ['0.8.0', '2026-12-01', ['Added', 'Changed', 'Fixed', 'Security']],
  ['0.7.0', '2026-11-25', ['Changed']],
  ['0.6.0', '2026-11-22', ['Changed']],
  ['0.5.0', '2026-11-21', ['Added']],
  ['0.4.0', '2026-11-20', ['Changed']],
  ['0.3.0', '2026-11-20', ['Added', 'Changed', 'Fixed']],
  ['0.2.1', '2026-11-19', ['Fixed']],
];

test('Q-016.AC-03: CHANGELOG.md keeps the versions, dates, and types of the releases 0.2.1 to 0.13.0', () => {
  const found = sections().filter((s) => RELEASED.some(([v]) => v === s.version));
  assert.deepEqual(
    found.map((s) => [s.version, s.date, s.types.map((t) => t.name)]),
    RELEASED,
  );
});

test('Q-016.AC-03: each version of CHANGELOG.md has a summary paragraph above its type lists', () => {
  for (const s of sections()) {
    const prose = s.intro.filter((l) => !/^[-#|>*\d]/.test(l));
    assert.ok(prose.length > 0 && prose.length === s.intro.length, `${s.version}: summary ${JSON.stringify(s.intro)}`);
    assert.ok(s.types.length > 0, `${s.version}: no type list`);
  }
});

test('Q-016.AC-03: each entry of CHANGELOG.md has at most 30 words, and each type list at most 12 entries', () => {
  for (const s of sections()) {
    for (const t of s.types) {
      assert.ok(t.entries.length > 0 && t.entries.length <= 12, `${s.version} ${t.name}: ${t.entries.length} entries`);
      for (const e of t.entries) {
        const words = e.split(/\s+/).filter(Boolean).length;
        assert.ok(words <= 30, `${s.version} ${t.name}: ${words} words: ${e}`);
      }
    }
  }
});
