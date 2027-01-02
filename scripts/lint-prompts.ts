import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, basename } from 'node:path';
import { ROOT } from './build.ts';
import { CAPS, capLevel, capMessage, chars, type Cap } from '../src/caps.ts';
import { blockRevision } from '../src/agents-block.ts';

// Prompt rules of .specstral/architecture/prompt-rules.md, plugin-file caps of
// .specstral/architecture/file-contracts.md ## Size caps, the user-only flags of
// .specstral/architecture.md ## Codex-ready, equal review tables, and equal major HOW, app-run, secrets, workspace, workspace-writes, variants, dry-run, search-scope, long-commands, and comments lines, and no shared run of 40 or more words outside them, and the recorded text of each block revision of templates/agents-block.md, for the files in plugin/;
// the command list of the root README, the relative links of README.md and docs/, and the command rows of
// docs/commands.md (.specstral/architecture.md ## Structure); the spec pointers of .specstral/architecture/, and no
// shared run of 40 or more words between a .specstral/architecture/ file and a plugin .md file outside its allow list.

export interface LintIssue {
  level: 'error' | 'warn';
  file: string;
  line?: number;
  rule: string;
  message: string;
}

const EMPHASIS = ['MUST', 'NEVER', 'ALWAYS', 'CRITICAL', 'IMPORTANT', 'REQUIRED', 'SHALL', 'SHOULD', 'NOT', "DON'T", 'ONLY', 'WARNING'];
const EMPHASIS_RE = new RegExp(`(?<![\\w'])(${EMPHASIS.join('|')})(?![\\w'])`, 'g');

const PHRASES: Array<[RegExp, string]> = [
  [/double[- ]check/i, 'name the one concrete check instead'],
  [/verify your work/i, 'name the one concrete check instead'],
  [/think carefully/i, 'effort controls thinking; remove it'],
  [/step[- ]by[- ]step/i, 'effort controls thinking; remove it'],
];

// The reader rules of .specstral/architecture/prompt-rules.md (M-034 D-06): each one case-insensitive pattern with
// its variants, so that a reworded line fails too.
const READER_RULES: Array<[string, RegExp, string]> = [
  ['in-doubt', /\bin\s+doubt\b/i, 'it over-triggers; name the case and its action instead'],
  ['think-less', /\bthink\s+(?:less|briefly|quickly)\b|\b(?:don['’]t|do\s+not|no\s+need\s+to|avoid)\s+(?:over)?(?:think|thinking|reason|reasoning)\b/i, 'effort controls thinking; remove it'],
  ['tool-minimizing', /\b(?:minimi[sz]e|reduce|limit)\s+(?:(?:the|your|a)\s+)?(?:(?:number|count)\s+of\s+)?(?:(?:the|your)\s+)?tool\s+(?:calls?|use|usage)\b|\b(?:as\s+few|fewer)\s+tool\s+calls?\b|\btools?\s+only\s+when\s+(?:strictly\s+)?necessary\b|\bonly\s+(?:use|call)\s+(?:(?:the|your)\s+)?tools?\s+when\s+(?:strictly\s+)?necessary\b/i, 'it makes the reader skip needed reads and checks; remove it'],
];

const SKILL_OUTLINE = ['Goal', 'Read first', 'Invariants', 'Output', 'Done when', 'Stop and ask when'];
const AGENT_OUTLINE = ['Goal', 'Invariants', 'Return', 'Done when'];

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

function splitFrontmatter(text: string): { frontmatter: string[]; body: string; bodyStart: number } {
  const lines = text.split('\n');
  if (lines[0] !== '---') return { frontmatter: [], body: text, bodyStart: 1 };
  const end = lines.indexOf('---', 1);
  if (end === -1) return { frontmatter: [], body: text, bodyStart: 1 };
  return { frontmatter: lines.slice(1, end), body: lines.slice(end + 1).join('\n'), bodyStart: end + 2 };
}

function field(frontmatter: string[], key: string): string | undefined {
  const line = frontmatter.find((l) => l.startsWith(`${key}:`));
  return line?.slice(key.length + 1).trim().replace(/^(["'])(.*)\1$/, '$2');
}

// Prose lines with code removed: fenced blocks become empty lines, inline code spans are cut.
function proseLines(body: string): string[] {
  let fenced = false;
  return body.split('\n').map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return '';
    }
    return fenced ? '' : line.replace(/`[^`]*`/g, '');
  });
}

// A section reference: `<path>.md` `## X`, or `## X` of `<path>.md`.
const SECTION_REFS = [/`(?:\$\{CLAUDE_PLUGIN_ROOT\}\/|<plugin root>\/)?([^`\s]+\.md)` `## ([^`]+)`/g, /`## ([^`]+)` of `(?:\$\{CLAUDE_PLUGIN_ROOT\}\/|<plugin root>\/)?([^`\s]+\.md)`/g];

// The plugin files a reference can name: the file at that path, else the reference file or
// the template of that name. None: a project file, so the reference is skipped.
function sectionCandidates(pluginDir: string, target: string): string[] {
  const exact = join(pluginDir, target);
  if (existsSync(exact)) return [exact];
  return [join(pluginDir, 'references', basename(target)), join(pluginDir, 'templates', basename(target))].filter((p) => existsSync(p));
}

function hasSection(path: string, title: string): boolean {
  return readFileSync(path, 'utf8').replaceAll('\r\n', '\n').split('\n').some((l) => l.trimEnd() === `## ${title}`);
}

// Section references that name no section, and lines outside fences with an odd count of backticks.
function lintCode(pluginDir: string, file: string, body: string, bodyStart: number): LintIssue[] {
  const issues: LintIssue[] = [];
  let fenced = false;
  body.split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced;
      return;
    }
    if (fenced) return;
    if ((line.match(/`/g)?.length ?? 0) % 2 === 1) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'backticks', message: 'an odd count of backticks. Close the code span.' });
    }
    const refs = [...line.matchAll(SECTION_REFS[0]!)].map((m) => [m[1], m[2]]).concat([...line.matchAll(SECTION_REFS[1]!)].map((m) => [m[2], m[1]]));
    for (const [target = '', title = ''] of refs) {
      const candidates = sectionCandidates(pluginDir, target);
      if (candidates.length > 0 && !candidates.some((p) => hasSection(p, title))) {
        issues.push({ level: 'error', file, line: bodyStart + i, rule: 'section-ref', message: `${target} has no "## ${title}" (${candidates.map((p) => relative(pluginDir, p)).join(', ')}). Fix the reference or add the section.` });
      }
    }
  });
  return issues;
}

// Plugin caps are hard: warn at the cap, fail at 1.5× (.specstral/architecture/file-contracts.md ## Size caps). A skill
// body fails at its cap (M-038 D-02): only the body comes back after compaction.
function capIssue(file: string, cap: Cap, size: number, failAtCap = false): LintIssue | undefined {
  const level = failAtCap && size > cap.chars ? 'error' : capLevel(cap, size);
  return level && { level, file, rule: 'cap', message: `${capMessage(cap, size)} Split it or move text to a reference file.` };
}

function lintFile(pluginDir: string, path: string): LintIssue[] {
  const file = relative(pluginDir, path);
  const text = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
  const { frontmatter, body, bodyStart } = splitFrontmatter(text);
  const issues: LintIssue[] = [];

  proseLines(body).forEach((line, i) => {
    for (const match of line.matchAll(EMPHASIS_RE)) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'emphasis', message: `uppercase "${match[1]}". Write "Use X when…" with a reason instead.` });
    }
    for (const [re, fix] of PHRASES) {
      const match = re.exec(line);
      if (match) issues.push({ level: 'error', file, line: bodyStart + i, rule: 'phrase', message: `"${match[0]}": ${fix}.` });
    }
  });

  const isSkill = basename(path) === 'SKILL.md' && relative(pluginDir, path).startsWith('skills/');
  body.split('\n').forEach((line, i) => {
    // The reader rules hold in code too: a model reads fenced briefs and inline code as well.
    for (const [rule, re, fix] of READER_RULES) {
      const match = re.exec(line);
      if (match) issues.push({ level: 'error', file, line: bodyStart + i, rule, message: `"${match[0]}": ${fix}.` });
    }
    // Claude Code replaces the variable only in SKILL.md text; other files name plugin files as `<plugin root>/…`.
    if (!isSkill && line.includes('${CLAUDE_PLUGIN_ROOT}')) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'plugin-root', message: '${CLAUDE_PLUGIN_ROOT} is replaced only in SKILL.md. Write "<plugin root>/…", and list the path in the Read first section of the skills that load this file.' });
    }
    if (isSkill && line.includes('<plugin root>')) {
      issues.push({ level: 'error', file, line: bodyStart + i, rule: 'plugin-root', message: 'a skill cannot resolve "<plugin root>". Write ${CLAUDE_PLUGIN_ROOT}/…; Claude Code replaces it in SKILL.md.' });
    }
    const refs = [
      ...[...line.matchAll(/(?:\$\{CLAUDE_PLUGIN_ROOT\}|<plugin root>)\/([^\s`'")\]]+)/g)].map((m) => join(pluginDir, m[1] ?? '')),
      ...[...line.matchAll(/\]\(([^)\s]+)\)/g)]
        .map((m) => m[1] ?? '')
        .filter((target) => !/^([a-z]+:|#|\$\{)/i.test(target))
        .map((target) => join(dirname(path), target.split('#')[0] ?? '')),
    ];
    for (const ref of refs) {
      const target = ref.replace(/[.,;:]+$/, '');
      if (/[<>*{}…]/.test(target)) continue;
      if (!existsSync(target)) {
        issues.push({ level: 'error', file, line: bodyStart + i, rule: 'reference', message: `${relative(pluginDir, target)} does not exist. Fix the path or add the file.` });
      }
    }
  });

  issues.push(...lintCode(pluginDir, file, body, bodyStart));

  const isAgent = dirname(file) === 'agents' && file.endsWith('.md');
  if (isSkill || isAgent) {
    const outline = isSkill ? SKILL_OUTLINE : AGENT_OUTLINE;
    const headings = body.split('\n').filter((l) => l.startsWith('## ')).map((l) => l.slice(3).trim());
    const found = outline.filter((h) => headings.includes(h));
    const missing = outline.filter((h) => !headings.includes(h));
    if (missing.length > 0) {
      issues.push({ level: 'error', file, rule: 'outline', message: `missing sections: ${missing.join(', ')}. Use the outline of .specstral/architecture/prompt-rules.md.` });
    }
    const order = found.map((h) => headings.indexOf(h));
    if (order.some((pos, i) => i > 0 && pos < (order[i - 1] ?? 0))) {
      issues.push({ level: 'error', file, rule: 'outline', message: `sections out of order. Use: ${outline.join(', ')}.` });
    }
  }

  if (isSkill) {
    if (field(frontmatter, 'disable-model-invocation') !== 'true') {
      issues.push({ level: 'error', file, rule: 'user-only', message: 'no "disable-model-invocation: true". Commands are user-only (.specstral/architecture/commands.md ## Conventions).' });
    }
    const description = field(frontmatter, 'description');
    if (description === undefined) {
      issues.push({ level: 'error', file, rule: 'frontmatter', message: 'no description.' });
    } else {
      const issue = capIssue(file, CAPS.skillDescription, chars(description));
      if (issue) issues.push(issue);
    }
    const issue = capIssue(file, CAPS.skillBody, chars(body), true);
    if (issue) issues.push(issue);
  }

  if (file === join('references', 'start.md')) {
    const issue = capIssue(file, CAPS.startMd, chars(text));
    if (issue) issues.push(issue);
  }
  return issues;
}

// The Codex user-only flag next to each skill (.specstral/architecture.md ## Codex-ready).
function lintOpenAi(pluginDir: string, skill: string): LintIssue[] {
  const file = join(dirname(relative(pluginDir, skill)), 'agents', 'openai.yaml');
  const path = join(pluginDir, file);
  const text = existsSync(path) ? readFileSync(path, 'utf8').replaceAll('\r\n', '\n') : '';
  if (/^policy:[ \t]*\n(?:[ \t]+\S.*\n)*?[ \t]+allow_implicit_invocation:[ \t]*false[ \t]*$/m.test(text)) return [];
  return [{ level: 'error', file, rule: 'user-only', message: `${existsSync(path) ? 'no' : 'missing file with'} "policy: allow_implicit_invocation: false". Each command ships both user-only flags (.specstral/architecture.md ## Codex-ready).` }];
}

// One definition per key: the text after "<key> =" (or in a "| <key> | <text> |" row), up to ";" or the end.
function definitions(text: string, keys: string[], table: boolean): Map<string, string> {
  const found = new Map<string, string>();
  for (const key of keys) {
    const re = table ? new RegExp(`^\\s*\\| ${key} \\| (.+?) \\|\\s*$`, 'm') : new RegExp(`${key} = (.+?)(?:;|\\. Why:|$)`, 'm');
    const value = re.exec(text)?.[1];
    if (value) found.set(key, value.trim().replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()));
  }
  return found;
}

// The severity definitions of review.md equal those of the reviewer and verifier agents, and the whole
// "- Confidence:" line of review.md equals that of the reviewer (the verifier gets no confidence; M-035 B-153).
function lintReviewTables(pluginDir: string): LintIssue[] {
  const review = join(pluginDir, 'references', 'review.md');
  if (!existsSync(review)) return [];
  const a = readFileSync(review, 'utf8').replaceAll('\r\n', '\n');
  const line = (text: string, start: string) => text.split('\n').find((l) => l.startsWith(start)) ?? '';
  const severities = ['Critical', 'High', 'Medium', 'Low'];
  const ours = { severity: definitions(a, severities, true), confidence: line(a, '- Confidence: ') };
  const agents: Array<[string, boolean]> = [['reviewer.md', true], ['verifier.md', false]];
  return agents.flatMap(([name, confidence]) => {
    const path = join(pluginDir, 'agents', name);
    if (!existsSync(path)) return [];
    const b = readFileSync(path, 'utf8').replaceAll('\r\n', '\n');
    const file = join('agents', name);
    const severity = definitions(/^- .*Severity, one threshold each:.*$/m.exec(b)?.[0] ?? '', severities, false);
    const differ = severities.filter((k) => !ours.severity.get(k) || ours.severity.get(k) !== severity.get(k));
    const issues: LintIssue[] = differ.length === 0 ? [] : [{ level: 'error', file, rule: 'review-tables', message: `the severity definitions of ${differ.join(', ')} differ from references/review.md. Copy the review.md wording.` }];
    if (confidence && (!ours.confidence || ours.confidence !== line(b, '- Confidence: '))) {
      issues.push({ level: 'error', file, rule: 'review-tables', message: `the "- Confidence:" line ${ours.confidence && line(b, '- Confidence: ') ? 'differs from' : 'is missing here or in'} references/review.md. Copy the review.md wording.` });
    }
    return issues;
  });
}

// One rule line that each reader loads in its own file stays equal to the line of a master file.
// With `majority`, the reference is the line that most files hold (the master's line wins a tie),
// so a change names the files that differ from it, the master too; with no line anywhere, no issue.
function lintEqualLine(pluginDir: string, prefix: string, master: string, copies: string[], rule: string, options: { majority?: boolean } = {}): LintIssue[] {
  const re = new RegExp(`^${prefix} .+$`, 'm');
  const line = (file: string) => re.exec(readFileSync(join(pluginDir, file), 'utf8').replaceAll('\r\n', '\n'))?.[0];
  if (!existsSync(join(pluginDir, master))) return [];
  const ours = line(master);
  const theirs = copies.filter((file) => existsSync(join(pluginDir, file))).map((file) => ({ file, line: line(file) }));
  if (!options.majority) {
    return theirs
      .filter((copy) => !ours || ours !== copy.line)
      .map((copy) => ({ level: 'error' as const, file: copy.file, rule, message: `the "${prefix}" line ${ours && copy.line ? 'differs from' : 'is missing here or in'} ${master}. Copy the ${master} wording.` }));
  }
  const files = [{ file: master, line: ours }, ...theirs];
  const lines = files.flatMap((f) => (f.line === undefined ? [] : [f.line]));
  const count = (text: string) => lines.filter((l) => l === text).length;
  const reference = lines.reduce((best, l) => (count(l) > count(best) ? l : best), ours ?? lines[0] ?? '');
  const holder = files.find((f) => f.line === reference)?.file ?? master;
  return files
    .filter((f) => lines.length > 0 && f.line !== reference)
    .map((f) => ({ level: 'error' as const, file: f.file, rule, message: `the "${prefix}" line ${f.line ? 'differs from' : 'is missing here, and is in'} ${count(reference)} of ${files.length} files. Copy the ${holder} wording.` }));
}

// A rule line that these files must not hold, with the reason in the message.
function lintNoLine(pluginDir: string, prefix: string, files: string[], rule: string, why: string): LintIssue[] {
  const re = new RegExp(`^${prefix} `, 'm');
  return files
    .filter((file) => existsSync(join(pluginDir, file)) && re.test(readFileSync(join(pluginDir, file), 'utf8')))
    .map((file) => ({ level: 'error' as const, file, rule, message: `the "${prefix}" line is here: ${why}.` }));
}

// Each agent file of the plugin, as a path relative to the plugin folder.
function agentFiles(pluginDir: string): string[] {
  const dir = join(pluginDir, 'agents');
  return existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.md')).sort().map((name) => join('agents', name)) : [];
}

// Each agent file but the master, so that the master is counted once.
function otherAgents(pluginDir: string, master: string): string[] {
  return agentFiles(pluginDir).filter((file) => file !== join('agents', master));
}

// The "- Major HOW choice:" line of the define skill, build-rules.md, and the implementer and explorer agents (.specstral/architecture/define-build-uat.md ## define, .specstral/architecture/define-build-uat.md ## build),
// the "- App run:" line of every prompt that runs the project outside its test suite (.specstral/architecture/principles.md ## Safety),
// the "- Secrets:" core line of the AGENTS.md block, start.md, and each agent, and the "- Secrets in a session:" line
// of the AGENTS.md block and start.md only, which no agent file holds (.specstral/architecture/prompt-rules.md, M-035 D-01, D-04),
// the "- Workspace:" line of workspace.md and each agent (.specstral/architecture/workspace.md ## Agents),
// the "- Workspace writes:" line of build-workspace.md and the agents that write in the client repo (.specstral/architecture/workspace-flow.md ## Git in the client repo),
// the "- Variants:" line of the agents that run changed code in a temporary worktree (.specstral/architecture/prompt-rules.md),
// the "- Dry run:" and "- Search scope:" lines of each agent (.specstral/architecture/prompt-rules.md, Q-022),
// the "- Long commands:" line of the agents that run commands (.specstral/architecture/review-lead.md ## Agents of an agent),
// the "- Line numbers:" and "- Reads of an ad-hoc review:" lines of the reviewer and verifier agents,
// the "- History:" line of the implementer and test-writer agents (.specstral/architecture/prompt-rules.md, M-035 B-153, B-238),
// and the "- Comments:" line of build-rules.md and the agents that write code or tests (.specstral/architecture/prompt-rules.md, Q-038).
function equalLineRules(pluginDir: string): Array<[prefix: string, master: string, copies: string[], rule: string, options?: { majority?: boolean }]> {
  return [
    ['- Major HOW choice:', join('skills', 'define', 'SKILL.md'), [join('references', 'build-rules.md'), join('agents', 'implementer.md'), join('agents', 'explorer.md')], 'major-how'],
    ['- App run:', join('agents', 'reviewer.md'), ['verifier.md', 'checker.md', 'implementer.md', 'test-writer.md', 'review-lead.md'].map((n) => join('agents', n)).concat(join('references', 'visual-check.md'), join('references', 'build-rules.md'), join('references', 'review-adhoc.md')), 'app-run'],
    ['- Secrets:', join('templates', 'agents-block.md'), [join('references', 'start.md'), ...agentFiles(pluginDir)], 'secrets'],
    ['- Secrets in a session:', join('templates', 'agents-block.md'), [join('references', 'start.md')], 'secrets-session'],
    ['- Workspace:', join('references', 'workspace.md'), agentFiles(pluginDir), 'workspace', { majority: true }],
    ['- Workspace writes:', join('references', 'build-workspace.md'), ['implementer.md', 'test-writer.md', 'checker.md'].map((n) => join('agents', n)), 'workspace-writes', { majority: true }],
    ['- Variants:', join('agents', 'verifier.md'), ['reviewer.md', 'checker.md', 'test-writer.md', 'implementer.md'].map((n) => join('agents', n)), 'variants', { majority: true }],
    ['- Dry run:', join('agents', 'reviewer.md'), otherAgents(pluginDir, 'reviewer.md'), 'dry-run', { majority: true }],
    ['- Search scope:', join('agents', 'reviewer.md'), otherAgents(pluginDir, 'reviewer.md'), 'search-scope', { majority: true }],
    ['- Long commands:', join('agents', 'reviewer.md'), ['implementer.md', 'test-writer.md', 'checker.md', 'verifier.md', 'review-lead.md'].map((n) => join('agents', n)), 'long-commands', { majority: true }],
    ['- Line numbers:', join('agents', 'reviewer.md'), [join('agents', 'verifier.md')], 'line-numbers'],
    ['- Reads of an ad-hoc review:', join('agents', 'reviewer.md'), [join('agents', 'verifier.md')], 'adhoc-reads'],
    ['- History:', join('agents', 'implementer.md'), [join('agents', 'test-writer.md')], 'history'],
    ['- Comments:', join('references', 'build-rules.md'), ['implementer.md', 'test-writer.md'].map((n) => join('agents', n)), 'comments', { majority: true }],
  ];
}

function lintEqualLines(pluginDir: string): LintIssue[] {
  return [
    ...equalLineRules(pluginDir).flatMap(([prefix, master, copies, rule, options]) => lintEqualLine(pluginDir, prefix, master, copies, rule, options)),
    ...lintNoLine(pluginDir, '- Secrets in a session:', agentFiles(pluginDir), 'secrets-session', 'an agent meets no session-only case; keep only the "- Secrets:" line here'),
  ];
}

// The file pairs that may share a run of 40 or more words, each with its reason (M-035 D-03). A pair is
// order-free, and its files are relative to the plugin folder.
export const SHARED_RUN_ALLOW: Array<{ files: [string, string]; reason: string }> = [
  { files: ['agents/reviewer.md', 'agents/verifier.md'], reason: 'each agent reads only its own file and its brief: the ad-hoc intent of the brief, and the severity scale that review-tables keeps equal' },
  { files: ['agents/reviewer.md', 'references/review.md'], reason: 'the reviewer reads only its own file and its brief, and needs the secret-file finding rule that the review session applies' },
  { files: ['agents/implementer.md', 'references/build-rules.md'], reason: 'the implementer reads only its own file and its brief, and needs the hard-code and current-release rules that the build session follows' },
  { files: ['references/baseline-review.md', 'skills/review/SKILL.md'], reason: 'a baseline sets aside every rule of the review skill but its Read first list, so baseline-review.md states the client-repo write ban of the skill again' },
  { files: ['skills/build/SKILL.md', 'skills/quick/SKILL.md'], reason: 'each command loads only its own skill, and each names its own Read first files of build-rules.md' },
];

const SHARED_RUN_WORDS = 40;

// The runs of SHARED_RUN_WORDS or more words that two of the given texts share, for each pair (a, b) with a < b
// that `pair` accepts. A word is a whitespace-separated token; a run may span line breaks. One run per stretch of
// shared windows, with the index of its first word in text a.
function sharedRuns(texts: string[], pair: (a: number, b: number) => boolean): Array<{ a: number; b: number; start: number; words: string[] }> {
  const split = texts.map((text) => {
    const words = text.split(/\s+/).filter((word) => word !== '');
    const windows = Array.from({ length: Math.max(0, words.length - SHARED_RUN_WORDS + 1) }, (_, i) => createHash('sha1').update(words.slice(i, i + SHARED_RUN_WORDS).join(' ')).digest('base64'));
    return { words, windows };
  });
  const holders = new Map<string, Set<number>>();
  split.forEach(({ windows }, f) => windows.forEach((hash) => holders.set(hash, (holders.get(hash) ?? new Set()).add(f))));
  const runs: Array<{ a: number; b: number; start: number; words: string[] }> = [];
  split.forEach(({ words, windows }, a) => {
    // The files that shared the previous window: a run that goes on is one run.
    let open = new Set<number>();
    windows.forEach((hash, i) => {
      const shared = new Set([...(holders.get(hash) ?? [])].filter((b) => b > a && pair(a, b)));
      for (const b of shared) if (!open.has(b)) runs.push({ a, b, start: i, words });
      open = shared;
    });
  });
  return runs;
}

const firstWords = (words: string[], start: number) => `"${words.slice(start, start + 8).join(' ')} …"`;

// Each pair of plugin .md files that shares a run of 40 or more words, outside the lines whose label an
// equal-line rule keeps in that file (its master or a copy; M-035 D-03, .specstral/architecture/prompt-rules.md).
// One issue per run, on the first file, naming both files and its first 8 words.
export function lintSharedRuns(pluginDir: string, allow: Array<{ files: [string, string]; reason: string }> = SHARED_RUN_ALLOW): LintIssue[] {
  const kept: Array<[label: string, files: string[]]> = [
    ...equalLineRules(pluginDir).map(([prefix, master, copies]): [string, string[]] => [prefix, [master, ...copies]]),
    ['- Confidence:', [join('references', 'review.md'), join('agents', 'reviewer.md')]],
  ];
  const allowed = new Set(allow.map(({ files: [a, b] }) => [a, b].sort().join('\n')));
  const files = walk(pluginDir).filter((path) => path.endsWith('.md')).map((path) => relative(pluginDir, path)).sort();
  const texts = files.map((file) => {
    const labels = kept.filter(([, holders]) => holders.includes(file)).map(([label]) => label);
    return readFileSync(join(pluginDir, file), 'utf8').replaceAll('\r\n', '\n').split('\n').filter((line) => !labels.some((label) => line.startsWith(`${label} `))).join('\n');
  });
  return sharedRuns(texts, (a, b) => !allowed.has([files[a] ?? '', files[b] ?? ''].sort().join('\n'))).map(({ a, b, start, words }) => ({
    level: 'error',
    file: files[a] ?? '',
    rule: 'shared-run',
    message: `${files[a]} and ${files[b]} share a run of ${SHARED_RUN_WORDS} or more words: ${firstWords(words, start)}. Keep one home and point to it, or add the pair to SHARED_RUN_ALLOW with its reason.`,
  }));
}

const SPEC_DIR = join('.specstral', 'architecture');

// The .md files of .specstral/architecture/, relative to the repo root.
function specFiles(root: string): string[] {
  return walk(join(root, SPEC_DIR)).filter((path) => path.endsWith('.md')).map((path) => relative(root, path)).sort();
}

// A spec pointer (.specstral/architecture.md ## Product contracts): `plugin/<file>` `## <Section>`, and each
// further section of a list after it (`, `## B``, ` and `## B``).
const SPEC_POINTER = /`(plugin\/[^`\s]+)` ((?:`## [^`]+`)(?:,? (?:and |or )?`## [^`]+`)*)/g;

// Each spec pointer of a .specstral/architecture/ file outside code fences names a plugin file that exists and a
// section heading of it (M-037 D-01, B-262). Its file is relative to the plugin folder, as for every issue.
export function lintSpecPointers(root: string): LintIssue[] {
  const pluginDir = join(root, 'plugin');
  const issues: LintIssue[] = [];
  for (const spec of specFiles(root)) {
    const file = relative(pluginDir, join(root, spec));
    let fenced = false;
    readFileSync(join(root, spec), 'utf8').replaceAll('\r\n', '\n').split('\n').forEach((line, i) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        return;
      }
      if (fenced) return;
      for (const m of line.matchAll(SPEC_POINTER)) {
        const target = m[1] ?? '';
        const path = join(root, target);
        if (!existsSync(path) || !statSync(path).isFile()) {
          issues.push({ level: 'error', file, line: i + 1, rule: 'spec-pointer', message: `the spec pointer ${m[0]} names ${target}, which does not exist. Fix the pointer or the plugin file.` });
          continue;
        }
        for (const title of [...(m[2] ?? '').matchAll(/`## ([^`]+)`/g)].map((s) => s[1] ?? '')) {
          if (!hasSection(path, title)) issues.push({ level: 'error', file, line: i + 1, rule: 'spec-pointer', message: `the spec pointer \`${target}\` \`## ${title}\` names a section that ${target} has no heading for. Fix the pointer or the plugin section.` });
        }
      }
    });
  }
  return issues;
}

// The pairs of a .specstral/architecture/ file and a plugin .md file that may share a run of 40 or more words, each
// with its reason (M-037 D-01). A pair is order-free, and its files are relative to the repo root.
export const SPEC_SHARED_RUN_ALLOW: Array<{ files: [string, string]; reason: string }> = [];

// Each run of 40 or more words that a .specstral/architecture/ file and a plugin .md file share, unless an allow
// entry with a reason holds the pair (M-037 D-01, B-262); an allow entry without a reason fails. One issue per run,
// on the spec file, naming both files and its first 8 words.
export function lintSpecSharedRuns(root: string, allow: Array<{ files: [string, string]; reason: string }> = SPEC_SHARED_RUN_ALLOW): LintIssue[] {
  const pluginDir = join(root, 'plugin');
  const issues: LintIssue[] = allow
    .filter(({ reason }) => reason.trim() === '')
    .map(({ files: [a, b] }) => ({ level: 'error' as const, file: relative(pluginDir, join(root, a)), rule: 'spec-shared-run', message: `the SPEC_SHARED_RUN_ALLOW entry for ${a} and ${b} has no reason. Add its reason or remove the entry.` }));
  const allowed = new Set(allow.filter(({ reason }) => reason.trim() !== '').map(({ files: [a, b] }) => [a, b].sort().join('\n')));
  const specs = specFiles(root);
  const plugins = walk(pluginDir).filter((path) => path.endsWith('.md')).map((path) => relative(root, path)).sort();
  const files = [...specs, ...plugins];
  const texts = files.map((file) => readFileSync(join(root, file), 'utf8').replaceAll('\r\n', '\n'));
  for (const { a, b, start, words } of sharedRuns(texts, (a, b) => a < specs.length && b >= specs.length && !allowed.has([files[a] ?? '', files[b] ?? ''].sort().join('\n')))) {
    issues.push({ level: 'error', file: relative(pluginDir, join(root, files[a] ?? '')), rule: 'spec-shared-run', message: `${files[a]} and ${files[b]} share a run of ${SHARED_RUN_WORDS} or more words: ${firstWords(words, start)}. Make the spec line a pointer to the plugin section, or add the pair to SPEC_SHARED_RUN_ALLOW with its reason.` });
  }
  return issues;
}

// The recorded key of a block template text: the SHA-256 of the text, line endings normalized.
export function blockRevisionKey(text: string): string {
  return createHash('sha256').update(text.replaceAll('\r\n', '\n')).digest('hex');
}

// The key of the text of templates/agents-block.md for each block revision (M-035 D-10). A change of
// the block text raises its `<!-- specstral:block <n> -->` line by one and adds the key of the new text.
export const BLOCK_REVISIONS: Record<number, string> = {
  2: '502eea15effb651756cdb821bd3041b66ae583a9e8b4d7ef15deecc8aaad89ea',
  3: '9fab59b4a4692ae85ca4123ebcdcde3dc7afff5e28329170d7080051622aa18c',
};

const BLOCK_TEMPLATE = join('templates', 'agents-block.md');

// The block template's text equals the text recorded for its revision, so a block change without a
// raised revision fails (rule `block-revision`).
export function lintBlockRevision(pluginDir: string, revisions: Record<number, string> = BLOCK_REVISIONS): LintIssue[] {
  if (!existsSync(join(pluginDir, BLOCK_TEMPLATE))) return [];
  const text = readFileSync(join(pluginDir, BLOCK_TEMPLATE), 'utf8');
  const revision = blockRevision(text);
  const recorded = Object.hasOwn(revisions, revision) ? revisions[revision] : undefined;
  if (recorded === undefined) {
    return [{ level: 'error', file: BLOCK_TEMPLATE, rule: 'block-revision', message: `revision ${revision} has no recorded text. Add its key (blockRevisionKey) to BLOCK_REVISIONS in scripts/lint-prompts.ts.` }];
  }
  if (recorded === blockRevisionKey(text)) return [];
  return [{ level: 'error', file: BLOCK_TEMPLATE, rule: 'block-revision', message: `the text differs from the text recorded for revision ${revision}. Raise the "<!-- specstral:block <n> -->" line by one and record the new text in BLOCK_REVISIONS.` }];
}

export function lintPlugin(pluginDir: string): LintIssue[] {
  const files = walk(pluginDir).filter((path) => path.endsWith('.md'));
  const skills = files.filter((path) => basename(path) === 'SKILL.md' && relative(pluginDir, path).startsWith('skills/'));
  return [...files.flatMap((path) => lintFile(pluginDir, path)), ...skills.flatMap((path) => lintOpenAi(pluginDir, path)), ...lintReviewTables(pluginDir), ...lintEqualLines(pluginDir), ...lintSharedRuns(pluginDir), ...lintBlockRevision(pluginDir)];
}

// The README names each command (a skill folder) as `/specstral:<name>`. Its file is relative
// to the plugin folder, as for every issue.
export function lintReadme(pluginDir: string, readme: string): LintIssue[] {
  const file = relative(pluginDir, readme);
  if (!existsSync(readme)) return [{ level: 'error', file, rule: 'readme-commands', message: 'README.md is missing; add it, with a command list that names each command (.specstral/architecture.md ## Structure).' }];
  const text = readFileSync(readme, 'utf8');
  const skills = existsSync(join(pluginDir, 'skills')) ? readdirSync(join(pluginDir, 'skills')).filter((name) => existsSync(join(pluginDir, 'skills', name, 'SKILL.md'))) : [];
  return skills
    .filter((name) => !new RegExp(`/specstral:${name}(?![\\w-])`).test(text))
    .map((name) => ({ level: 'error' as const, file, rule: 'readme-commands', message: `the README does not name /specstral:${name}; add it to the command list.` }));
}

// Each user doc of this repo: README.md and each Markdown file of docs/ (Q-028 D-04).
function userDocs(root: string): string[] {
  const readme = join(root, 'README.md');
  const docs = walk(join(root, 'docs')).filter((path) => path.endsWith('.md')).sort();
  return [...(existsSync(readme) ? [readme] : []), ...docs];
}

// The GitHub anchor of a heading: lower case, without punctuation, each space a hyphen.
function slug(heading: string): string {
  let text = heading.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1');
  // Strip HTML tags until none is left, then drop any stray angle bracket.
  for (let prev = ''; prev !== text; ) {
    prev = text;
    text = text.replace(/<[^<>]*>/g, '');
  }
  text = text.replace(/[<>]/g, '');
  return text.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
}

// The anchors of a Markdown file: its heading slugs (a repeat gets -1, -2, …) and its HTML ids and names.
function anchors(path: string): Set<string> {
  const found = new Set<string>();
  const seen = new Map<string, number>();
  let fenced = false;
  for (const line of readFileSync(path, 'utf8').replaceAll('\r\n', '\n').split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    if (fenced) continue;
    const heading = /^#{1,6}\s+(.*?)(?:\s+#+)?\s*$/.exec(line);
    if (heading) {
      const base = slug(heading[1] ?? '');
      const count = seen.get(base) ?? 0;
      seen.set(base, count + 1);
      found.add(count === 0 ? base : `${base}-${count}`);
    }
    for (const m of line.matchAll(/<a\s[^>]*\b(?:id|name)="([^"]+)"/g)) found.add((m[1] ?? '').toLowerCase());
  }
  return found;
}

// The links of a prose line: each inline link `[text](link)` and each reference definition `[ref]: link`.
// A footnote definition `[^1]: note` is no link.
function lineLinks(line: string): string[] {
  const inline = [...line.matchAll(/\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)].map((m) => m[1] ?? '');
  const definition = /^\s{0,3}\[(?!\^)[^\]]+\]:\s*<?([^\s>]+)>?/.exec(line)?.[1];
  return definition === undefined ? inline : [...inline, definition];
}

// The problem of one relative link of a doc, or undefined when it holds.
function linkProblem(path: string, link: string): string | undefined {
  const [target = '', anchor] = link.split('#', 2);
  let file: string;
  let id: string | undefined;
  try {
    file = target === '' ? '' : decodeURIComponent(target);
    id = anchor ? decodeURIComponent(anchor).toLowerCase() : undefined;
  } catch {
    return 'has a malformed % escape';
  }
  const resolved = file === '' ? path : join(dirname(path), file);
  if (!existsSync(resolved)) return 'points to a missing file';
  if (id && statSync(resolved).isFile() && resolved.endsWith('.md') && !anchors(resolved).has(id)) return 'points to an anchor that no heading of its target has';
  return undefined;
}

// Each relative link of README.md and docs/ points to a file or folder, and its anchor to a heading
// of its target (Q-028.AC-02). Web and mail links pass; links in code are skipped.
export function lintDocLinks(root: string): LintIssue[] {
  const pluginDir = join(root, 'plugin');
  const issues: LintIssue[] = [];
  for (const path of userDocs(root)) {
    const file = relative(pluginDir, path);
    proseLines(readFileSync(path, 'utf8').replaceAll('\r\n', '\n')).forEach((line, i) => {
      for (const link of lineLinks(line)) {
        if (/^[a-z][a-z0-9+.-]*:/i.test(link)) continue;
        const problem = linkProblem(path, link);
        if (problem) issues.push({ level: 'error', file, line: i + 1, rule: 'doc-links', message: `the link ${link} ${problem}. Fix the link or the target.` });
      }
    });
  }
  return issues;
}

// The arguments and flags of a usage text: each word between brackets, pipes, and spaces.
function usageTokens(usage: string): string[] {
  return usage.split(/[\s[\]<>|()]+/).filter((t) => t !== '' && !/^(…|\.\.\.)$/.test(t));
}

// The row of each command in docs/commands.md names each argument and flag of the `Usage:` line of
// its skill's description in its first cell (Q-028.AC-03, D-02).
export function lintCommandsDoc(root: string): LintIssue[] {
  const pluginDir = join(root, 'plugin');
  const doc = join(root, 'docs', 'commands.md');
  const file = relative(pluginDir, doc);
  const skillsDir = join(pluginDir, 'skills');
  const skills = existsSync(skillsDir) ? readdirSync(skillsDir).filter((name) => existsSync(join(skillsDir, name, 'SKILL.md'))).sort() : [];
  if (!existsSync(doc)) return skills.length === 0 ? [] : [{ level: 'error', file, rule: 'commands-doc', message: 'docs/commands.md is missing; add it, with one row per command.' }];
  const lines = readFileSync(doc, 'utf8').replaceAll('\r\n', '\n').split('\n');
  return skills.flatMap((name): LintIssue[] => {
    const command = `/specstral:${name}`;
    const description = field(splitFrontmatter(readFileSync(join(skillsDir, name, 'SKILL.md'), 'utf8').replaceAll('\r\n', '\n')).frontmatter, 'description') ?? '';
    const usage = /Usage:\s*(.*)$/.exec(description)?.[1]?.trim();
    if (!usage) return [{ level: 'error', file: relative(pluginDir, join(skillsDir, name, 'SKILL.md')), rule: 'commands-doc', message: `the description of ${command} has no "Usage:" line.` }];
    const row = lines.findIndex((l) => new RegExp(`^\\|\\s*\`${command}(?![\\w-])`).test(l));
    if (row === -1) return [{ level: 'error', file, rule: 'commands-doc', message: `docs/commands.md has no row for ${command}; add one that names "${usage}".` }];
    const cell = (/^\|\s*`([^`]*)`/.exec(lines[row] ?? '')?.[1] ?? '').replaceAll('\\|', '|');
    const named = new Set(usageTokens(cell.slice(command.length)));
    const missing = usageTokens(usage.startsWith(command) ? usage.slice(command.length) : usage).filter((t) => !named.has(t));
    return missing.length === 0 ? [] : [{ level: 'error', file, line: row + 1, rule: 'commands-doc', message: `the row of ${command} lacks ${missing.join(', ')} of its Usage line "${usage}". Add them to the command cell.` }];
  });
}

export function formatIssue(issue: LintIssue): string {
  const at = issue.line === undefined ? issue.file : `${issue.file}:${issue.line}`;
  return `${issue.level} ${join('plugin', at)} ${issue.rule}: ${issue.message}`;
}

if (import.meta.main) {
  const issues = [...lintPlugin(join(ROOT, 'plugin')), ...lintReadme(join(ROOT, 'plugin'), join(ROOT, 'README.md')), ...lintDocLinks(ROOT), ...lintCommandsDoc(ROOT), ...lintSpecPointers(ROOT), ...lintSpecSharedRuns(ROOT)];
  for (const issue of issues) console.error(formatIssue(issue));
  const errors = issues.filter((i) => i.level === 'error').length;
  console.log(`prompt lint: ${errors} errors, ${issues.length - errors} warnings`);
  if (errors > 0) process.exit(1);
}
