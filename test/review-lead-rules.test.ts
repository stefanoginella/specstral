import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, run, write } from './helpers.ts';

// The rules of the review lead that stand in the files of the plugin: the update line of a running lead, the next step
// after a lead with no saved result, its prompt cache, and its role in config.yaml (M-053.AC-06, M-053.AC-10,
// M-053.AC-11, M-053.AC-12, .specstral/architecture/review-lead.md ## Agents of an agent, ## Flow; project-files.md
// ## config.yaml). No eval run shows the behavior of the first three: the interactive check of uat shows the update
// line and the cache, and no eval can end a lead in the middle.

const plugin = (path: string) => readFileSync(join(ROOT, 'plugin', path), 'utf8');
const frontmatter = (path: string) => /^---\n([\s\S]*?)\n---\n/.exec(plugin(path))?.[1] ?? '';

// The top-level items of the part of the session, each with its sub-items.
const items = plugin('references/review-lead.md').split(/\n(?=- |#)/).filter((item) => item.startsWith('- '));
function only(name: string, found: string[]): string {
  assert.equal(found.length, 1, `${found.length} items: ${name}`);
  return found[0]!;
}

test('M-053.AC-06: the item of the update line alone names the 30 minutes, the command, its stop when the lead has ended, and the interactive session', () => {
  const rule = only('the update line', items.filter((item) => /\b30 minutes\b/.test(item)));
  assert.match(rule, /`[^`]*\bsleep (?:1800|30m)\b[^`]*\bspecstral result progress <ID>`/);
  assert.match(rule, /\b[Ss]tops?\b[^.]*\blead\b[^.]*\bend(?:s|ed)\b/);
  assert.match(rule, /\bonly\b[^.:]*\binteractive session\b/i);
});

test('M-053.AC-10: after a lead with no saved result, a new step or more agents, findings, or votes start a new lead, the minutes do not count, and else the session runs the rest itself', () => {
  const lines = only('no saved result', items.filter((item) => item.startsWith('- No saved result'))).split(/\n(?= +- )/).slice(1);
  const starts = lines.flatMap((line, i) => (/\bstart a new lead\b/i.test(line) ? [i] : []));
  assert.equal(starts.length, 1, 'one line starts a new lead');
  const start = lines[starts[0]!]!;
  assert.match(start, /`specstral result progress <ID>`/);
  assert.match(start, /\banother step\b/);
  assert.match(start, /\bmore\b(?=[^.;]*\bagents\b)(?=[^.;]*\bfindings\b)(?=[^.;]*\bvotes\b)/);
  assert.match(start, /\bminutes\b[^.;]*\bnot count\b|\bnot\b[^.;]*\bminutes\b/);
  assert.match(lines[starts[0]! + 1] ?? '', /\brun the rest\b[^.]*\byourself\b/);
});

test('M-053.AC-10: when the user goes on without a reviewer that gave no result, the session does the rest itself', () => {
  const stopped = only('stopped', items.filter((item) => item.startsWith('- Stopped')));
  assert.match(stopped, /\bwithout\b[^.]*\breviewer\b[^.]*\byourself\b/);
});

test('M-053.AC-12: the agent file of the review lead asks for the 1-hour prompt cache, and no other agent file does', () => {
  assert.match(frontmatter('agents/review-lead.md'), /^experimental:\n(?: +[^\n]*\n)*? +cacheTtl: 1h$/m);
  const others = readdirSync(join(ROOT, 'plugin/agents')).filter((file) => file !== 'review-lead.md');
  assert.ok(others.includes('reviewer.md'), 'the folder holds no reviewer.md');
  for (const file of others) {
    const own = frontmatter(`agents/${file}`);
    assert.match(own, /^name: /m, file);
    assert.doesNotMatch(own, /cacheTtl/, file);
  }
});

const CONFIG = 'default_branch: main\ndefault_rigor: lean\nversion_scheme: semver\nagents:\n  lean: opus medium\n  strict: opus medium\n  strict_deep: opus high\n  mechanical: sonnet medium\n';
const checked = (config: string) => run(['check'], project(config));

test('M-053.AC-11: specstral check accepts the review_lead line, and gives no error for a config.yaml without it', () => {
  for (const config of [CONFIG, `${CONFIG}  review_lead: opus high\n`, `${CONFIG}  review_lead: claude-opus-5-6 xhigh\n`]) {
    const result = checked(config);
    assert.equal(result.status, 0, result.stdout);
    assert.doesNotMatch(result.stdout, /review_lead/);
  }
});

test('M-053.AC-11: specstral check names a wrong value of review_lead', () => {
  const result = checked(`${CONFIG}  review_lead: opus turbo\n`);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /agents\.review_lead: "opus turbo" is not "<model> <effort>" with effort one of low, medium, high, xhigh, max\./);
});

test('M-053.AC-11: the config.yaml of a new project has the review_lead line with its start value and says what it is for, and check accepts it', () => {
  const config = plugin('templates/config.yaml');
  assert.match(config, /\nagents:\n(?: {2}[^\n]*\n)*? {2}review_lead: opus high\n/);
  assert.match(config, /\n# +review_lead: +\S/);
  const root = project(config);
  write(root, '.specstral/roadmap.md', plugin('templates/roadmap.md'));
  const result = run(['check'], root);
  assert.doesNotMatch(result.stdout, /^error /m);
});
