import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, run } from './helpers.ts';

// Limits of single instructions of the two compaction texts (.specstral/architecture/compaction-hooks.md
// ## Before, ## After) that compaction-hooks.test.ts does not check. The wording is free: a check looks
// for the words of the rule in one sentence.

// The sentences of the one list item of a hook text that matches `about`.
function sentences(name: 'pre-compact' | 'session-start', about: RegExp, trigger: 'auto' | 'manual' = 'auto'): string[] {
  const root = project();
  const event = name === 'pre-compact' ? { hook_event_name: 'PreCompact', trigger } : { hook_event_name: 'SessionStart', source: 'compact' };
  const result = run(['hook', name], root, {}, JSON.stringify({ ...event, cwd: root }));
  assert.deepEqual([result.status, result.stderr], [0, '']);
  const items = result.stdout.split('\n').filter((l) => l.startsWith('- ') && about.test(l));
  assert.equal(items.length, 1, `not one list item for ${about}:\n${result.stdout}`);
  return items[0]!.slice(2).split(/(?<=[.!?])\s+/);
}

const some = (list: string[], ...patterns: RegExp[]) => list.some((s) => patterns.every((p) => p.test(s)));

test('Q-048 F-26: pre-compact asks for each action outside the project that the running command already ran, in any step', () => {
  const item = sentences('pre-compact', /\boutside the project\b/i);
  assert.ok(some(item, /\boutside the project\b/i, /\brunning command\b/i, /\b(?:any|each|every|earlier) steps?\b/i), item.join('\n'));
  assert.ok(!some(item, /\b(?:this|current) step\b|\bbefore the step ends\b/i), item.join('\n'));
});

test('Q-048 F-27: session-start asks to write an unsaved answer or correction to its file only when the running command allows a write, and else to keep it in the chat', () => {
  const item = sentences('session-start', /\bcorrection\b.*\bno file\b/i);
  const writes = item.filter((s) => /\bwrite (?:that|this|it|the)\b.*\bfile\b/i.test(s));
  assert.equal(writes.length, 1, item.join('\n'));
  assert.match(writes[0]!, /\bonly (?:when|if|where)\b.*\bcommand allows\b/i);
  assert.match(writes[0]!, /\b(?:else|otherwise)\b.*\bkeep it in the chat\b/i);
});

test('Q-048 F-29: pre-compact counts an answer through the ask tool as an answer of the user, also when it comes as a tool result', () => {
  const item = sentences('pre-compact', /\bgate or question\b/i);
  assert.ok(some(item, /\bask tool\b/i, /\bis an answer of the user\b/i, /\btool result\b/i), item.join('\n'));
  assert.ok(!some(item, /\btool result\b/i, /\b(?:not|never|no)\b.{0,10}\banswer/i), item.join('\n'));
  assert.ok(some(item, /\bfile\b/i, /\bweb page\b/i, /\boutput of a command\b/i, /\bnot an answer of the user\b/i), item.join('\n'));
});

// "with no running command", "when no Specstral command runs", "whether or not a command runs", and the like.
const COMMAND = String.raw`(?:\s+(?:an?|any|the|running|active|current|\S*specstral\S*)){0,4}\s+commands?\b`;
const NO_COMMAND = new RegExp(String.raw`\b(?:whether or not|with or without|without|no|outside(?: of)?|(?:not|\w+n['’]t) run(?:ning)?)${COMMAND}|\bwhether${COMMAND}[^.,;]{0,20}\bor not\b`, 'gi');
const LEAVES_OUT = /(?<!\bnot )\bonly\b|\bnot\b(?! (?:only|just)\b)|n['’]t\b|\b(?:never|except|excluding|unless|nothing|none|skip|omit|drop|ignore|leave out|empty)\b|\bno (?:action|push|deploy|need)/i;

test('Q-051.AC-01: pre-compact asks for each action outside the project that the session already ran, with its exact command, also when no Specstral command runs, in a manual and an automatic compaction', () => {
  for (const trigger of ['manual', 'auto'] as const) {
    const item = sentences('pre-compact', /\boutside the project\b/i, trigger);
    const text = `${trigger}:\n${item.join('\n')}`;
    assert.ok(some(item, /\b(?:each|every|all|any)\b.{0,30}\bactions?\b.{0,30}\boutside the project\b/i, /\bran\b|\b(?:has|have|was|were|already) (?:run|done|made)\b/i), text);
    for (const kind of [/\bpush/i, /\bdeploy/i, /\blive\b/i]) assert.match(item.join(' '), kind, text);
    assert.ok(some(item, /(?<!\b(?:no|not|without) (?:its |the |their )?)\b(?:exact|verbatim|word for word)\b/i, /\bcommands?\b/i), text);
    // A sentence takes in the session with no running command, and none limits the item to a command.
    const plain = item.filter((s) => s.search(NO_COMMAND) >= 0);
    assert.ok(some(plain, /\b(?:also|even|or|and|too|both|whether|each|every|all|any)\b/i), `no word on a session with no running command, ${text}`);
    assert.ok(!some(plain.map((s) => s.replace(NO_COMMAND, '')), LEAVES_OUT), `leaves out a session with no running command, ${text}`);
    assert.ok(!some(item, /(?<!\bnot )\b(?:only|unless)\b.{0,60}\b(?:running|specstral) command\b/i), `limits the item to a running command, ${text}`);
  }
});
