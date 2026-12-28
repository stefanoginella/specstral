import { test } from 'node:test';
import assert from 'node:assert/strict';
import { project, run } from './helpers.ts';

// Limits of single instructions of the two compaction texts (.specstral/architecture/compaction-hooks.md
// ## Before, ## After) that compaction-hooks.test.ts does not check. The wording is free: a check looks
// for the words of the rule in one sentence. Only the test of the actions that the session ran holds a
// whole sentence, because a few added words can turn it into the opposite.

function printed(name: 'pre-compact' | 'session-start', trigger: 'auto' | 'manual' = 'auto'): string {
  const root = project();
  const event = name === 'pre-compact' ? { hook_event_name: 'PreCompact', trigger } : { hook_event_name: 'SessionStart', source: 'compact' };
  const result = run(['hook', name], root, {}, JSON.stringify({ ...event, cwd: root }));
  assert.deepEqual([result.status, result.stderr], [0, '']);
  return result.stdout;
}

// The sentences of the one list item of a hook text that matches `about`.
function sentences(name: 'pre-compact' | 'session-start', about: RegExp, text = printed(name)): string[] {
  const items = text.split('\n').filter((l) => l.startsWith('- ') && about.test(l));
  assert.equal(items.length, 1, `not one list item for ${about}:\n${text}`);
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

test('Q-051.AC-01: pre-compact asks for each action outside the project that the session already ran, with its exact command, also when no Specstral command runs, in a manual and an automatic compaction', () => {
  for (const trigger of ['manual', 'auto'] as const) {
    const text = printed('pre-compact', trigger);
    // The words before the list hold for every session, so they name no condition.
    const intro = text.slice(0, text.indexOf('\n- '));
    assert.match(intro, /\bkeep each of these\b/, trigger);
    assert.doesNotMatch(intro, /\b(?:if|when|while|only|unless|command)\b/i, trigger);
    // One sentence asks, and next to it stands only its reason: another sentence can limit it.
    const item = sentences('pre-compact', /\boutside the project\b/i, text);
    const asks = item.filter((s) => !s.startsWith('Why: '));
    assert.equal(asks.length, 1, `${trigger}:\n${asks.join('\n')}`);
    assert.match(asks[0]!, /^Each action outside the project that the session already ran \(a push, a deploy, a (?:live write|write to a live service)\), with its exact command: in any step of the running command, earlier in the session, and also when no Specstral command runs\.$/, trigger);
    const reason = item.filter((s) => s.startsWith('Why: ')).join(' ');
    assert.doesNotMatch(reason, /\b(?:if|when|while|only|unless|command|session)\b/i, trigger);
  }
});
