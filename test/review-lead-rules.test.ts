import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, project, run, write } from './helpers.ts';

// The rules of the review lead that stand in the files of the plugin: the update line of a running lead, its prompt
// cache, and its role in config.yaml (M-053.AC-06, M-053.AC-11, M-053.AC-12, .specstral/architecture/review-lead.md
// ## Agents of an agent, ## Flow; project-files.md ## config.yaml). Only a real session shows the behavior of the
// first two: the interactive check of uat.

const plugin = (path: string) => readFileSync(join(ROOT, 'plugin', path), 'utf8');
const frontmatter = (path: string) => /^---\n([\s\S]*?)\n---\n/.exec(plugin(path))?.[1] ?? '';

test('M-053.AC-06: the session part names the 30 minutes, the command of the update line, and its stop when the lead has ended', () => {
  const rule = plugin('references/review-lead.md').split(/\n(?=- |#)/).filter((item) => item.includes('specstral result progress')).join('\n');
  assert.match(rule, /\b30 minutes\b/);
  assert.match(rule, /`[^`]*\bsleep (?:1800|30m)\b[^`]*`/);
  assert.match(rule, /\bstops?\b/i);
});

test('M-053.AC-12: the agent file of the review lead asks for the 1-hour prompt cache, and no other agent file does', () => {
  assert.match(frontmatter('agents/review-lead.md'), /^experimental:\n(?: +[^\n]*\n)*? +cacheTtl: 1h$/m);
  for (const agent of ['reviewer', 'verifier', 'merger', 'implementer', 'test-writer', 'checker']) assert.doesNotMatch(frontmatter(`agents/${agent}.md`), /cacheTtl/, agent);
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
