import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-028 (.specstral/quick/Q-028-docs-current.md) AC-01: the review of a `lean` or `strict` unit runs
// the documentation quality lens when its diff changes behavior that a user sees (a command, an
// option, an output, a default, or a config key), also when the diff changes no user doc; the lens
// finds the user docs anywhere in the repo by the doc rule of setup (D-03, references/setup-docs.md).
// `lean` adds one `reviewer` with the lens set `documentation quality`, like the agent instructions
// add-on (D-01). Each rule is found by its content, as in test/release-ci-links.test.ts.

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The section of a Markdown text under the heading line, up to the next heading of that level or higher.
function section(text: string, heading: string): string {
  const lines = text.split('\n');
  const start = lines.indexOf(heading);
  assert.ok(start >= 0, `no ${heading} section`);
  const level = heading.indexOf(' ');
  const stop = new RegExp(`^#{1,${level}} `);
  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    if (stop.test(lines[i]!)) {
      end = i;
      break;
    }
  }
  return lines.slice(start, end).join('\n');
}

// The bullets of the `- Lenses (a contract):` rule of references/review.md, each with its deeper lines.
function lensBullets(): string[] {
  const lines = plugin('references/review.md').split('\n');
  const start = lines.findIndex((l) => l.startsWith('- Lenses'));
  assert.ok(start >= 0, 'references/review.md has no "- Lenses" rule');
  const bullets: string[] = [];
  for (let i = start + 1; i < lines.length && !/^- /.test(lines[i]!); i++) {
    if (/^\s{2}- /.test(lines[i]!)) bullets.push(lines[i]!.trim().slice(2));
    else if (/^\s{4,}/.test(lines[i]!) && bullets.length > 0) bullets[bullets.length - 1] += `\n${lines[i]!.trim()}`;
  }
  return bullets;
}

// The trigger of the documentation quality lens in the strict trigger list.
function strictTrigger(): string {
  const strict = lensBullets().find((b) => b.startsWith('`strict`: 1 `reviewer` per lens'));
  assert.ok(strict, 'references/review.md has no strict lens rule');
  const line = strict.split('\n').find((l) => l.startsWith('- `documentation quality`:'));
  assert.ok(line, 'the strict lens rule has no documentation quality trigger');
  return line;
}

// The user-visible behavior that the trigger names, and that it fires with no doc change.
function assertUserVisibleTrigger(text: string, where: string): void {
  assert.match(text, /\buser\b[^.;]*\bsees?\b|\buser-visible\b|\bvisible to (?:a|the) user\b/, `${where} does not fire on behavior that a user sees: ${text}`);
  assert.match(text, /\bcommands?\b/, `${where} does not name a command: ${text}`);
  assert.match(text, /\boptions?\b|\bflags?\b/, `${where} does not name an option: ${text}`);
  assert.match(text, /\boutputs?\b/, `${where} does not name an output: ${text}`);
  assert.match(text, /\bdefaults?\b/, `${where} does not name a default: ${text}`);
  assert.match(text, /\bconfig keys?\b/, `${where} does not name a config key: ${text}`);
  assert.match(text, /\b(?:no|without (?:a|any)|not)\b[^.;]*\b(?:user )?docs?\b/, `${where} does not fire also when the diff changes no user doc: ${text}`);
}

test('Q-028.AC-01: the strict documentation quality trigger fires when the diff changes behavior that a user sees (a command, an option, an output, a default, or a config key), also with no user doc changed', () => {
  assertUserVisibleTrigger(strictTrigger(), 'the strict documentation quality trigger');
});

test('Q-028.AC-01: a lean review adds 1 reviewer with the lens set documentation quality when the diff changes behavior that a user sees, also with no user doc changed', () => {
  const lean = lensBullets().filter((b) => /^`lean`/.test(b) && /\blens set `documentation quality`/.test(b));
  assert.equal(lean.length, 1, `references/review.md has no single lean rule that adds a reviewer with the lens set \`documentation quality\`:\n${lensBullets().join('\n')}`);
  const rule = lean[0]!;
  assert.match(rule, /\b1 `reviewer` with the lens set `documentation quality`/, rule);
  assert.doesNotMatch(rule, /^`lean`[^.]*\b(?:only|just)\b[^.]*`docs`/, `the lean rule holds only for docs units: ${rule}`);
  // The rule names the trigger itself, or refers to the documentation quality trigger of the strict list.
  if (/\btrigger\b/.test(rule)) assertUserVisibleTrigger(strictTrigger(), 'the documentation quality trigger that the lean rule refers to');
  else assertUserVisibleTrigger(rule, 'the lean documentation quality rule');
});

test('Q-028.AC-01: the documentation quality lens looks for the user docs anywhere in the repo by the doc rule of setup, not only the changed docs', () => {
  const lens = section(plugin('agents/reviewer.md'), '### documentation quality');
  const method = lens.split('\n').find((l) => l.startsWith('- Method:'));
  assert.ok(method, 'the documentation quality lens has no Method line');
  assert.doesNotMatch(method, /\bread the changed user docs, and the docs that an AC names;/, `the method still reads only the changed docs and the AC docs: ${method}`);
  assert.match(method, /\b(?:search|find|look)\w*\b[^.;]*\b(?:user )?docs?\b|\bdocs?\b[^.;]*\b(?:search|find|look)\w*\b/, `the method does not look for the user docs: ${method}`);
  assert.match(lens, /\brepo\b/, `the lens does not look anywhere in the repo: ${lens}`);
  assert.match(lens, /`setup-docs\.md`|references\/setup-docs\.md/, `the lens does not name the doc rule of setup (references/setup-docs.md): ${lens}`);
  assert.match(lens, /`doc-missing`/);
});
