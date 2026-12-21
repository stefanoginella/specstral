import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './helpers.ts';

// Q-035 (.specstral/quick/Q-035-triage-reads-vision.md): the triage reads `.specstral/vision.md` when the
// project has it, and judges each input idea and roadmap row by the vision's lines (D-02): it fits when
// every line stays true and none changes (routed as before); it widens the vision when it needs a new or
// changed line (a problem, a user group, or an outcome) while the other lines stay true (a `## Later`
// initiative row, whose plan makes that change; AC-02, D-01); it goes against the vision when it makes a
// line false (reject recommended, with a reason that names the line; AC-01). With no vision file, the
// triage asks nothing and stops for nothing about it (AC-03). No test pins which file holds a rule: the
// triage text is the triage skill and each reference that it names, followed through the triage
// references (as in test/triage-questions-commit.test.ts), and each rule is found by its content.

const REFS = join(ROOT, 'plugin', 'references');

function plugin(file: string): string {
  return readFileSync(join(ROOT, 'plugin', file), 'utf8');
}

// The plugin files of the triage text, as [file, text].
function triageFiles(): Array<[string, string]> {
  const seen = new Map<string, string>();
  const queue = ['skills/triage/SKILL.md'];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (seen.has(file)) continue;
    const text = plugin(file);
    seen.set(file, text);
    if (file.startsWith('references/') && !/^references\/triage/.test(file)) continue;
    for (const m of text.matchAll(/(?:references\/)?\b([\w-]+\.md)\b/g)) {
      const name = m[1]!;
      if (!existsSync(join(REFS, name))) continue;
      queue.push(`references/${name}`);
    }
  }
  return [...seen];
}

// Each line of the triage text (a bullet or a step is one line), with its file.
function lines(): Array<{ file: string; line: string }> {
  return triageFiles().flatMap(([file, text]) => text.split('\n').map((line) => ({ file, line })));
}

// The first line that matches every pattern, or a failure that names what is missing.
function lineWith(patterns: RegExp[], what: string): string {
  const hit = lines().find(({ line }) => patterns.every((p) => p.test(line)));
  assert.ok(hit, `no line of the triage text (${triageFiles().map(([f]) => f).join(', ')}) ${what}`);
  return hit.line;
}

// A line about the vision.
const VISION = /\bvision\b/i;
// A line that applies to both kinds of item: an input idea and a roadmap row.
const IDEA = /\b(?:input )?ideas?\b/;
const ROW = /\brows?\b/;

// --- AC-01: the vision is read, and an item against a vision line gets the reject recommended ---

test('Q-035.AC-01: the triage reads `.specstral/vision.md` when the project has the file', () => {
  const read = lineWith(
    [/vision\.md\b/, /\b(?:when|if)\b[^.]*\b(?:has|have|exists?|is there|present)\b|\bif any\b|\bwhen one exists\b/],
    'reads `.specstral/vision.md` when the project has it',
  );
  assert.match(read, /\.specstral\/vision\.md\b/, `the read names no project path for the vision file: ${read}`);
});

test('Q-035.AC-01: an idea or row goes against the vision when it would make a line of the vision false (D-02)', () => {
  lineWith([VISION, /\bagainst\b/, /\blines?\b[^.]*\bfalse\b|\bfalse\b[^.]*\blines?\b/], 'defines "against the vision" as an item that makes a line of the vision false');
});

test('Q-035.AC-01: an input idea or a roadmap row against the vision gets the reject recommended, with a reason that names the vision line it would make false', () => {
  const rule = lineWith(
    [VISION, /\bagainst\b|\bfalse\b/, /\breject/, /\brecommend/],
    'recommends the reject of an item that goes against the vision',
  );
  assert.match(rule, IDEA, `the reject rule does not hold for an input idea: ${rule}`);
  assert.match(rule, ROW, `the reject rule does not hold for a roadmap row: ${rule}`);
  assert.match(
    rule,
    /\breason\b[^.]*\bnames?\b[^.]*\blines?\b|\bnames?\b[^.]*\b(?:vision )?lines?\b[^.]*\breason\b|\breason\b[^.]*\b(?:quotes?|cites?)\b[^.]*\blines?\b/,
    `the reject's reason does not name the vision line that the item would make false: ${rule}`,
  );
});

test('Q-035.AC-01: a misfit with the vision is a route signal, not an automatic reject: the reject is only recommended, so the user approves it', () => {
  // D-01: a reject for every misfit is the rejected alternative. No vision line may make the triage reject
  // or remove an item without the proposal and the yes.
  const vision = lines().filter(({ line }) => VISION.test(line));
  assert.ok(vision.length > 0, 'no line of the triage text names the vision');
  for (const { file, line } of vision) {
    assert.doesNotMatch(
      line,
      /\b(?:auto(?:matically)?[- ]reject|reject(?:s|ed)? (?:it )?(?:automatically|at once|without (?:a |the )?(?:question|yes|proposal))|remove[sd]? (?:it )?without (?:a |the )?(?:question|yes|proposal))\b/i,
      `${file} rejects an item against the vision without the user's yes: ${line.slice(0, 200)}`,
    );
  }
});

// --- AC-02: an item that widens the vision goes to ## Later ---

test('Q-035.AC-02: an idea or row widens the vision when it needs a new or changed vision line (a new problem, user group, or outcome) while the other lines stay true (D-02)', () => {
  const rule = lineWith(
    [VISION, /\bwiden/, /\bnew or changed (?:vision )?lines?\b|\bnew (?:vision )?lines?\b[^.]*\bchanged (?:vision )?lines?\b|\bchanged (?:vision )?lines?\b[^.]*\bnew (?:vision )?lines?\b/],
    'defines "widens the vision" as an item that needs a new or changed vision line',
  );
  for (const [what, p] of [
    ['a problem', /\bproblems?\b/],
    ['a user group', /\busers?\b/],
    ['an outcome', /\boutcomes?\b/],
  ] as const) {
    assert.match(rule, p, `the widen rule does not name ${what} as a vision line that the item may add or change: ${rule}`);
  }
  assert.match(rule, /\bother lines?\b[^.]*\b(?:stays?|still|remains?)\b[^.]*\btrue\b|\bothers?\b[^.]*\btrue\b/, `the widen rule does not keep the other vision lines true: ${rule}`);
});

test('Q-035.AC-02: an idea or row fits the vision when every vision line stays true and none needs to change, and it is routed as before (D-02)', () => {
  const rule = lineWith([VISION, /\bfits?\b/, /\b(?:each|every|all)\b[^.]*\blines?\b[^.]*\btrue\b/], 'defines "fits the vision" as every vision line staying true');
  assert.match(rule, /\bnone\b[^.]*\bchange|\bno (?:vision )?line\b[^.]*\bchange|\bunchanged\b/, `the fit rule does not say that no vision line needs to change: ${rule}`);
});

test('Q-035.AC-02: an input idea that widens the vision is routed to a `## Later` initiative row, with a reason that names the vision change its plan makes', () => {
  const rule = lineWith(
    [VISION, IDEA, /\bwiden|\bnew or changed\b/, /`## Later`/],
    'routes an input idea that widens the vision to `## Later`',
  );
  assert.match(rule, /\binitiative\b/, `the widening idea is not routed as an initiative row: ${rule}`);
  assert.match(rule, /\breason\b/, `the widening idea's route has no reason: ${rule}`);
  assert.match(rule, /\bplan\b/, `the reason does not name the vision change that the plan makes: ${rule}`);
});

test('Q-035.AC-02: a `## Next` row that widens the vision moves to `## Later`, with a reason that names the vision change its plan makes', () => {
  const rule = lineWith(
    [VISION, /`## Next`/, /\bwiden|\bnew or changed\b/, /`## Later`/],
    'moves a `## Next` row that widens the vision to `## Later`',
  );
  assert.match(rule, /\breason\b/, `the move of the widening row has no reason: ${rule}`);
  assert.match(rule, /\bplan\b/, `the reason does not name the vision change that the plan makes: ${rule}`);
});

test('Q-035.AC-02: the input routes hold a `## Later` initiative row next to a backlog row, a `Quick:` row, a reject, and an answer only', () => {
  const routes = lineWith(
    [/\broutes?\b/, /\bbacklog row\b/, /`Quick:` row/, /\breject\b/, /\banswer only\b/],
    'lists the routes of an input idea',
  );
  assert.match(routes, /`## Later`/, `the list of input routes holds no \`## Later\` row: ${routes}`);
});

// --- AC-03: no vision file, no question and no stop about it ---

test('Q-035.AC-03: with no `.specstral/vision.md`, the triage proposal comes with no question and no stop about the vision', () => {
  const rule = lineWith(
    [
      VISION,
      /\b(?:no|without|missing|absent|lacks?)\b[^.]*\bvision\b|\bvision\b[^.]*\b(?:missing|absent|does not exist|is not there)\b|\bno `?\.?(?:specstral\/)?vision\.md`?/i,
      /\b(?:no|not|never|nothing|without)\b[^.]*\b(?:questions?|asks?)\b|\basks? (?:nothing|no)\b/,
      /\b(?:no|not|never|without)\b[^.]*\bstops?\b/,
    ],
    'says that with no vision file the triage asks no question and does not stop about it',
  );
  assert.ok(rule);
  // No stop-and-ask item of the triage names the vision.
  const skill = plugin('skills/triage/SKILL.md');
  const section = /^## Stop and ask when\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(skill);
  assert.ok(section?.[1] !== undefined, 'the triage skill has no `## Stop and ask when` section');
  for (const line of section[1].split('\n')) {
    assert.doesNotMatch(line, VISION, `the triage stops to ask about the vision: ${line}`);
  }
});
