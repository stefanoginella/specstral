import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-034 (.specstral/quick/Q-034-tool-class-names.md): the product prompts and their spec name an
// outside tool only by its class ("a design-tool MCP", "a browser MCP"), never by product (AC-01).
// The open-file guard, the frame export, and the save check stay, in class words (AC-02), and
// `architecture/prompt-rules.md` holds the rule with its why (AC-03). The local browser fallbacks
// (Playwright, a Chrome, Chromium, or Edge binary) are commands the session runs, not MCPs, so no
// pattern here matches them. Each rule is found by its content, so a reworded but correct rule passes.

// A design-tool product name, or one of its calls (pen.dev `get_app_state`, `execute`, `Export(`).
const PRODUCTS = /pen\.dev|\bfigma\b/i;
const CALLS = /\bget_app_state\b|\bExport\(|`execute` tool/;

function filesUnder(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => relative(ROOT, join(e.parentPath, e.name)));
}

// The plugin skills, agents, references, and templates, and the plugin spec.
function scannedFiles(): string[] {
  return [
    ...['plugin/skills', 'plugin/agents', 'plugin/references', 'plugin/templates'].flatMap(filesUnder),
    '.specstral/architecture.md',
    ...filesUnder('.specstral/architecture').filter((f) => f.endsWith('.md')),
  ];
}

function read(file: string): string {
  return readFileSync(join(ROOT, file), 'utf8');
}

// A `## <name>` section of a file, up to the next `## ` heading.
function section(file: string, name: string): string {
  const text = read(file);
  const from = text.indexOf(`\n## ${name}\n`);
  assert.ok(from >= 0, `${file} has no ## ${name} section`);
  const end = text.indexOf('\n## ', from + 1);
  return text.slice(from, end < 0 ? text.length : end);
}

// The paragraphs and bullets of a text (a sub-item is its own block).
function blocks(text: string): string[] {
  return text.split(/\n(?=\s*- )|\n\s*\n/).map((b) => b.trim()).filter((b) => b.length > 0);
}

// The sentences and clauses of a text, split after `.`, `;`, or `:` followed by white space.
function clauses(text: string): string[] {
  return text.split(/(?<=[.;:])\s+/);
}

function assertClassWords(block: string, what: string): void {
  assert.doesNotMatch(block, PRODUCTS, `${what} names a design-tool product: ${block}`);
  assert.doesNotMatch(block, CALLS, `${what} names a design-tool call: ${block}`);
}

test('Q-034.AC-01: no plugin skill, agent, reference, or template, and no file of the plugin spec, names pen.dev, Figma, or one of their calls', () => {
  const files = scannedFiles();
  assert.ok(files.includes('plugin/references/visual-check.md'), 'the scan does not reach plugin/references/visual-check.md');
  assert.ok(files.includes('.specstral/architecture/milestone-types.md'), 'the scan does not reach .specstral/architecture/milestone-types.md');
  const hits: string[] = [];
  for (const file of files) {
    read(file)
      .split('\n')
      .forEach((line, i) => {
        if (PRODUCTS.test(line) || CALLS.test(line)) hits.push(`${file}:${i + 1}: ${line}`);
      });
  }
  assert.deepEqual(hits, [], `design-tool product names or calls found:\n${hits.join('\n')}`);
});

test('Q-034.AC-01: the product-name scan does not flag the local browser fallbacks of the browser order', () => {
  const order = section('plugin/references/visual-check.md', 'Browser order');
  assert.match(order, /\bPlaywright\b/, 'the browser order lost its Playwright fallback');
  assert.match(order, /\bChrome, Chromium, or Edge binary\b/, 'the browser order lost its browser binary fallback');
  assert.doesNotMatch(order, PRODUCTS);
  assert.doesNotMatch(order, CALLS);
});

test('Q-034.AC-02: visual-check.md `## Design-tool file` has the session read which file is open before each other design-tool call, in class words', () => {
  const sec = section('plugin/references/visual-check.md', 'Design-tool file');
  const guard = blocks(sec).find((b) =>
    clauses(b).some(
      (c) => /\bbefore (?:each|every|any)\b/i.test(c) && /\bdesign-tool calls?\b/i.test(c) && /\b(?:read|check)\b/i.test(c) && /\bfile\b/i.test(c) && /\bopen\b/i.test(c),
    ),
  );
  assert.ok(guard, `## Design-tool file does not have the session read which file is open before each design-tool call: ${sec}`);
  assertClassWords(guard, 'the open-file guard');
});

test('Q-034.AC-02: visual-check.md exports each compared frame as an image through the design-tool MCP, in class words', () => {
  const text = read('plugin/references/visual-check.md');
  const exportRule = blocks(text).find((b) =>
    clauses(b).some((c) => /\bexports?\b/i.test(c) && /\bframes?\b/i.test(c) && /\bimages?\b/i.test(c) && /\bdesign-tool MCP\b/i.test(c)),
  );
  assert.ok(exportRule, `visual-check.md does not export a frame as an image through the design-tool MCP: ${text}`);
  assertClassWords(exportRule, 'the frame export rule');
});

test('Q-034.AC-02: design.md `## Build` checks that the design-tool file on disk changed after a draw, in class words', () => {
  const sec = section('plugin/references/design.md', 'Build');
  const save = blocks(sec).find((b) =>
    clauses(b).some((c) => /\bafter\b/i.test(c) && /\bdraw(?:s|ing|n)?\b/i.test(c) && /\bfile on disk\b/i.test(c) && /\bchanged?\b/i.test(c)),
  );
  assert.ok(save, `design.md ## Build does not check that the file on disk changed after a draw: ${sec}`);
  assertClassWords(save, 'the save check');
});

test('Q-034.AC-03: prompt-rules.md names an outside tool reached through an MCP only by its class, with no product name, and says why', () => {
  const text = read('.specstral/architecture/prompt-rules.md');
  const rule = blocks(text).find(
    (b) =>
      /\b(?:outside|external)\b/i.test(b) &&
      /\bMCPs?\b/.test(b) &&
      /\bonly\b[^.]*\bclass\b|\bclass\b[^.]*\bonly\b/i.test(b) &&
      /\b(?:no|never a|not a|without a)\b[^.]*\bproduct names?\b|\bproduct names?\b[^.]*\b(?:never|not|no)\b/i.test(b),
  );
  assert.ok(rule, `prompt-rules.md has no rule that names an outside MCP tool only by its class, with no product name: ${text}`);
  assert.match(rule, /\bWhy:\s+\S/, `the tool-class rule has no why: ${rule}`);
  assertClassWords(rule, 'the tool-class rule');
});
