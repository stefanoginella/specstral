import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { run, project, read, write, ROOT, onlyLeftovers } from './helpers.ts';
import { CAPS, type Cap } from '../src/caps.ts';

const TEMPLATES = join(ROOT, 'plugin/templates');

function template(name: string): string {
  return readFileSync(join(TEMPLATES, name), 'utf8');
}

// Writes a milestone row under the ## Milestones table header of the initiative plan.md.
function row(root: string, line: string): void {
  const plan = '.specstral/initiatives/I-001-bookmarks-cli/plan.md';
  write(root, plan, read(root, plan).replace('|---|---|---|---|---|---|\n', `|---|---|---|---|---|---|\n${line}\n`));
}

function ok(root: string, ...args: string[]): string {
  const result = run(args, root);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}

test('check passes on the config, roadmap, project file, design, and milestone plan templates and on new I and new M-### output', () => {
  const root = project(template('config.yaml'));
  for (const name of ['roadmap.md', 'vision.md', 'constitution.md', 'architecture.md', 'testing.md', 'glossary.md', 'design.md']) {
    write(root, `.specstral/${name}`, template(name));
  }
  ok(root, 'new', 'I', 'bookmarks-cli');
  row(root, '| M-001 | add-and-list | feature | lean | Add and list links | `add`, `list` |');
  ok(root, 'new', 'M-001');
  write(root, '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/plan.md', template('milestone-plan.md'));
  onlyLeftovers(ok(root, 'check'));
});

test('the config template holds the start values of every agent role, and version_files and kept_docs only as comments', () => {
  const config = template('config.yaml');
  for (const line of ['default_rigor: lean', 'version_scheme: semver', 'lean: opus medium', 'strict: opus medium', 'strict_deep: opus high', 'mechanical: sonnet medium']) {
    assert.match(config, new RegExp(`^\\s*${line}$`, 'm'), line);
  }
  assert.doesNotMatch(config, /^version_files:/m);
  assert.doesNotMatch(config, /^kept_docs:/m);
  assert.match(config, /^# kept_docs:$/m);
});

test('the AGENTS.md block has both markers and fits its cap from the caps table', () => {
  const block = template('agents-block.md').trimEnd();
  assert.ok(block.startsWith('<!-- specstral:start -->\n'));
  assert.ok(block.endsWith('\n<!-- specstral:end -->'));
  assert.ok([...block].length <= CAPS.agentsBlock.chars, `${[...block].length} chars`);
});

test('each capped template starts with its cap from the caps table; the AGENTS.md block has no cap comment', () => {
  const exempt = ['agents-block.md'];
  const capped = Object.values(CAPS as Record<string, Cap>).filter((cap) => cap.template !== undefined);
  for (const cap of capped) {
    const name = cap.template ?? '';
    const first = /<!--(.*?)-->/s.exec(template(name))?.[1] ?? '';
    const line = `Cap: ${cap.chars.toLocaleString('en-US')} chars (≈ ${cap.lines} lines)`;
    if (exempt.includes(name)) assert.doesNotMatch(template(name), /Cap:/, name);
    else assert.ok(first.trim().startsWith(line), `${name}: ${first}`);
  }
  const uncapped = ['agents-block.md', 'changelog.md', 'commit-msg', 'config.yaml'];
  const names = new Set(capped.map((cap) => cap.template));
  for (const name of readdirSync(TEMPLATES)) {
    if (!uncapped.includes(name)) assert.ok(names.has(name), `${name} has no row in src/caps.ts`);
  }
});

// A milestone with a report.md from the template, as build creates it.
function withReport(report: string): string {
  const root = project(template('config.yaml'));
  ok(root, 'new', 'I', 'bookmarks-cli');
  row(root, '| M-001 | add-and-list | feature | lean | Add and list links | `add`, `list` |');
  ok(root, 'new', 'M-001');
  write(root, '.specstral/initiatives/I-001-bookmarks-cli/milestones/M-001-add-and-list/report.md', report);
  return root;
}

// Replaces the guiding comment of a section with content; a table row goes after the table header.
function fill(text: string, section: string, content: string): string {
  return text.replace(new RegExp(`(## ${section}\\n\\n)<!--[\\s\\S]*?-->\\n(\\n\\|.*\\n\\|.*\\n)?`), (_, heading: string, table?: string) => (table ? `${heading}${table.slice(1)}${content}\n` : `${heading}${content}\n`));
}

test('check passes on report.md from the template, as created and as filled at close', () => {
  const created = template('report.md').replace('{{id}}', 'M-001');
  assert.equal(ok(withReport(created), 'check', 'M-001').trim(), 'check: 0 errors, 0 warnings');

  let filled = created.replace(/^#(?!#).*\n/gm, '').replace('id: M-001\n', 'id: M-001\nchangelog:\n  - "Added: `bookmarks add <url> [title]` saves a link."\n  - "Changed: **Breaking:** `list` prints newest first."\n');
  filled = fill(filled, 'Summary', 'Add and list work end to end.');
  filled = fill(filled, 'Checklist', '- [x] AC-01: list prints the saved link\n- [x] review\n- [x] verify');
  filled = fill(filled, 'AC tests', '- 1a2b3c4: npm test → 1 failing: add is not implemented');
  // Outside workspace mode, the close removes the ## Client commits section, as its comment says.
  filled = filled.replace(/## Client commits\n\n<!--[\s\S]*?-->\n\n/, '');
  filled = fill(filled, 'Blockers', '- F-01: the fix changes the data format');
  filled = fill(filled, 'Findings', '| F-01 | Medium | high | no | combined | src/store.ts:4 | data-format: the file has no version | blocker |');
  filled = fill(filled, 'Decisions', '| D-01 | Atomic write | A crash keeps the old file | Write in place |');
  filled = fill(filled, 'UAT log', '- bug: list crashes on an empty data file → fixed in 4d5e6f7\n- change: add prints the saved URL → D-01, fixed in 5e6f7a8\n- accepted: 2026-10-26');
  filled = fill(filled, 'Not added', '- A JSON option for list: no problem behind it');
  filled = fill(filled, 'Learnings', '- node --test runs the .ts tests.');
  filled = filled.replace(/<!--[\s\S]*?-->\n\n/, '');
  assert.doesNotMatch(filled, /<!--|\{\{/);
  assert.equal(ok(withReport(filled), 'check', 'M-001').trim(), 'check: 0 errors, 0 warnings');
});

test('check rejects a report.md changelog item without a valid type', () => {
  const report = template('report.md').replace('{{id}}', 'M-001').replace('id: M-001\n', 'id: M-001\nchangelog:\n  - "New: tags"\n');
  const result = run(['check', 'M-001'], withReport(report));
  assert.equal(result.status, 1);
  assert.match(result.stdout, /report\.md:\d+ frontmatter: changelog: "New: tags" is not "<Type>: <one line>"/);
});

test('the changelog template has the Keep a Changelog preamble and no Unreleased section', () => {
  const changelog = template('changelog.md');
  assert.ok(changelog.startsWith('# Changelog\n'));
  assert.match(changelog, /\[Keep a Changelog\]\(https:\/\/keepachangelog\.com\/en\/2\.0\.0\/\)/);
  assert.doesNotMatch(changelog.replace(/<!--[\s\S]*?-->/g, ''), /Unreleased|^## /m);
});

test('check is clean on the area template as a linked area file', () => {
  const root = project(template('config.yaml'));
  write(root, '.specstral/architecture.md', template('architecture.md').replace('## Data storage\n', '## Data storage\n\n- Records: [data model](architecture/data-model.md)\n'));
  write(root, '.specstral/architecture/data-model.md', template('architecture-area.md'));
  onlyLeftovers(ok(root, 'check'));
});
