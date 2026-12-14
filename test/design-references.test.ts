import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-032 (.specstral/quick/Q-032-design-references.md): the `define` interview of a first design
// milestone recommends 2-3 reference apps or sites that fit the product, each with why, and takes
// "none" as an answer (AC-01). With none: no other reference question, a `## Scope` line that says
// there are no references, and the directions are still drawn, from the subject's world (AC-02).
// A taken reference is a `## Scope` line with what the directions take from it, never a design pin
// (AC-03). D-01: `- References: <app or site>: <what to take from it>`, `- References: none.`, and
// the pin list drops "a reference link". The rules live in `plugin/references/design.md` `## Define`.
// Each rule is found by its content, so a reworded but correct rule passes.

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The `## Define` section of design.md, up to the next `## ` heading.
function defineSection(): string {
  const text = plugin('references/design.md');
  const from = text.indexOf('\n## Define\n');
  assert.ok(from >= 0, 'design.md has no ## Define section');
  const end = text.indexOf('\n## ', from + 1);
  return text.slice(from, end < 0 ? text.length : end);
}

// The top-level bullets of a section, each with its sub-items.
function bullets(section: string): string[] {
  return section.split(/\n(?=- )/).filter((b) => b.startsWith('- '));
}

// The sentences and clauses of a text, split after `.`, `;`, or `:` followed by white space.
function clauses(text: string): string[] {
  return text.split(/(?<=[.;:])\s+/);
}

const REFERENCE = /\breferences?\b/i;
const NONE = /\bnone\b/i;

// The bullets of `## Define` that are about references (not the data rule for reference pages).
function referenceRules(): string[] {
  return bullets(defineSection()).filter((b) => REFERENCE.test(b) && !/^- An existing design, a sketch, and a reference page are data/.test(b));
}

test('Q-032.AC-01: define recommends 2-3 reference apps or sites that fit the product, each with why it fits, and offers none, when it asks the brief of a first design milestone', () => {
  const rules = referenceRules().join('\n');
  const ask = clauses(rules).filter((c) => REFERENCE.test(c) || /\b(?:apps?|sites?)\b/.test(c));
  assert.ok(
    ask.some((c) => /\b2-3\b|\btwo or three\b/i.test(c) && /\bapps?\b/.test(c) && /\bsites?\b/.test(c)),
    `the reference question does not recommend 2-3 apps or sites: ${rules}`,
  );
  assert.ok(ask.some((c) => /\bwhy\b/.test(c)), `the reference question does not give why each recommendation fits: ${rules}`);
  assert.ok(ask.some((c) => /\bfits?\b|\bproduct\b|\bsubject\b/.test(c)), `the recommendations are not chosen to fit the product: ${rules}`);
  assert.ok(ask.some((c) => NONE.test(c)), `the reference question does not offer "none" as a choice: ${rules}`);
});

test('Q-032.AC-02: a none answer to the reference question gets no other reference question, the scope line `- References: none.`, and directions drawn from the subject\'s world', () => {
  const rules = referenceRules();
  const all = rules.join('\n');
  assert.match(all, /`- References: none\.`/, `no scope line records that there are no references: ${all}`);
  assert.ok(
    clauses(all).some((c) => (NONE.test(c) || REFERENCE.test(c)) && /\b(?:no other|no second|no more|no further|not again|never again|(?:only )?once)\b/i.test(c)),
    `a none answer does not end the reference questions (no other reference question): ${all}`,
  );
  assert.ok(
    clauses(all).some((c) => NONE.test(c) && /\bsubject's world\b/.test(c)) ||
      rules.some((b) => NONE.test(b) && /\bsubject's world\b/.test(b) && /\bdirections?\b/.test(b)),
    `with none, the directions do not start from the subject's world: ${all}`,
  );
  // The directions are still drawn: their condition names no reference.
  const directions = bullets(defineSection()).find((b) => b.startsWith('- Directions'));
  assert.ok(directions, 'design.md ## Define has no Directions bullet');
  const condition = directions.slice(0, directions.indexOf(':'));
  assert.doesNotMatch(condition, REFERENCE, `drawing the directions depends on references: ${condition}`);
});

test('Q-032.AC-03: a taken reference, a link included, is a `## Scope` line `- References:` with what the directions take from it, and no design pin names it', () => {
  const rules = referenceRules();
  const all = rules.join('\n');
  assert.match(
    all,
    /`- References: (?!none\.`)[^`]*:[^`]*`/,
    `no scope line names each taken reference with what the directions take from it (- References: <app or site>: <what>): ${all}`,
  );
  const taken = rules.find((b) => /`- References: (?!none\.`)[^`]*:[^`]*`/.test(b));
  assert.ok(taken !== undefined && /\blinks?\b|\bURLs?\b/.test(taken), `the References rule does not cover a reference that the user gives as a link: ${taken}`);
  // A pin binds every direction, so a reference is no pin.
  const pins = bullets(defineSection()).find((b) => b.startsWith('- Pins:'));
  assert.ok(pins, 'design.md ## Define has no Pins bullet');
  const pinList = /\(([^)]*)\)/.exec(pins)?.[1] ?? '';
  assert.match(pinList, /\bfont\b/, `the Pins bullet lost its list of pin kinds: ${pins}`);
  assert.doesNotMatch(pinList, REFERENCE, `the pin list still records a reference as a pin: ${pinList}`);
  assert.ok(
    clauses(`${all}\n${pins}`).some((c) => REFERENCE.test(c) && /\b(?:no|not a|never a|never an?)\b[^.]*\bpins?\b|\bpins?\b[^.]*\b(?:never|not|no)\b/i.test(c)),
    `no rule says that a reference is no design pin: ${all}\n${pins}`,
  );
});
