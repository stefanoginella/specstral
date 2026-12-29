// How large the saved Claude Code sessions of `build`, `quick`, and `uat` get on this machine, and what fills them
// (I-010 D-03). It reads only, and it prints no session text, no path, and no project name: each error is a fixed text.
//
//   node scripts/measure-sessions.ts [--since <version>]
//
// A session counts from its first build, quick, or uat up to the next Specstral command. Claude Code can change the
// format of its files at any time, so each value is checked before its use.
import { readFileSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { chars } from '../src/caps.ts';
import { tokens } from './check-budget.ts';

const COMMANDS = ['build', 'quick', 'uat'] as const;
const RIGORS = ['lean', 'strict', 'unknown'];
const PARTS = [
  { key: 'start', name: 'session start', mark: '' },
  { key: 'reading', name: 'reading before the first agent', mark: '' },
  { key: 'returns', name: 'agent returns', mark: '~' },
  { key: 'briefs', name: 'briefs', mark: '~' },
  { key: 'messages', name: 'start and end messages', mark: '~' },
] as const;

const COUNTED_COMMAND = new RegExp(`<command-name>/specstral:(?:${COMMANDS.join('|')})</command-name>`);
const COMMAND = /^\s*(?:<command-message>[^<]*<\/command-message>\s*)?<command-name>\/specstral:([\w-]+)<\/command-name>/;
const COMMAND_ARGS = /<command-args>([\s\S]*)<\/command-args>/;
const SKILL_VERSION = /^Base directory for this skill: [^\n]*[\\/]specstral[\\/]([^\\/\n]+)[\\/]skills[\\/]/;
const STATUS_VERSION = /^specstral (\S+)/;
const VERSION = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?$/;
// The unit of a command, in its arguments or in a `specstral set`. A quick takes free text, which can start with the ID
// of a milestone, so only the kind of unit that the command works on counts.
const MILESTONE = { arg: /^\s*(M-\d{3,})\b/, set: /\bspecstral["']?\s+set\s+(M-\d{3,})\b/ };
const QUICK = { arg: /^\s*(Q-\d{3,})\b/, set: /\bspecstral["']?\s+set\s+(Q-\d{3,})\b/ };
const UNIT = { build: MILESTONE, quick: QUICK, uat: MILESTONE };
const UNIT_FILE = /[\\/](?:(M-\d{3,})-[^\\/]*[\\/]spec\.md|(Q-\d{3,})-[^\\/]*\.md)$/;
// A frontmatter that starts with a unit ID, up to its rigor line.
const UNIT_RIGOR = /^---\nid: ([MQ]-\d{3,})\n(?:(?!---$).*\n)*?rigor: (.*)$/gm;
// The result of a notification whose return comes as a message of its own.
const POINTER = /^\s*This agent's report was delivered to you as a message/;
// The result of a notification of an agent that returns later.
const WAITING = /^\s*This agent has not reported yet: it is waiting on its own background work/;

type Command = (typeof COMMANDS)[number];
type Json = Record<string, unknown>;
type Parts = Record<(typeof PARTS)[number]['key'], number>;

interface Session extends Parts {
  command: Command;
  agents: number;
  largest: number;
  model: string;
  rigor: string;
  unit: string;
  version: string | undefined;
  date: string | undefined;
  compactions: number;
  skipped: number;
}

function fail(message: string): never {
  console.error(`measure sessions: ${message}`);
  process.exit(1);
}

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const object = (value: unknown): Json => (isObject(value) ? value : {});
const string = (value: unknown): string => (typeof value === 'string' ? value : '');
const count = (value: unknown): number => (typeof value === 'number' && Number.isFinite(value) ? value : 0);
const blocksOf = (content: unknown): Json[] => (Array.isArray(content) ? content.filter(isObject) : []);
const textOf = (content: unknown): string => (typeof content === 'string' ? content : blocksOf(content).map((b) => string(b.text)).join(''));

function parseLine(line: string): Json | undefined {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return undefined;
  }
  if (!isObject(value)) return undefined;
  if (value.type === 'attachment') return isObject(value.attachment) ? value : undefined;
  if (value.type !== 'user' && value.type !== 'assistant') return value;
  const message = object(value.message);
  if (typeof message.content !== 'string' && !Array.isArray(message.content)) return undefined;
  return value.type === 'user' || isObject(message.usage) ? value : undefined;
}

// Semver order; a prerelease comes before its release.
function compareVersions(a: string, b: string): number {
  const [x, y] = [VERSION.exec(a) ?? [], VERSION.exec(b) ?? []];
  for (const i of [1, 2, 3]) {
    const order = Number(x[i]) - Number(y[i]);
    if (order !== 0) return order;
  }
  if (x[4] === undefined || y[4] === undefined) return Number(x[4] === undefined) - Number(y[4] === undefined);
  const [p, q] = [x[4].split('.'), y[4].split('.')];
  for (let i = 0; i < Math.min(p.length, q.length); i += 1) {
    const [s, t] = [p[i]!, q[i]!];
    if (s === t) continue;
    const [sNumber, tNumber] = [/^\d+$/.test(s), /^\d+$/.test(t)];
    if (sNumber && tNumber) return Number(s) - Number(t);
    if (sNumber !== tNumber) return sNumber ? -1 : 1;
    return s < t ? -1 : 1;
  }
  return p.length - q.length;
}

function unitOfFile(path: unknown): string | undefined {
  const match = UNIT_FILE.exec(string(path));
  return match?.[1] ?? match?.[2];
}

// Reads one saved session, line by line. The IDs seen before the counted part matter too: a compaction can copy
// earlier lines into it.
class Reader {
  private command: Command | undefined;
  private ended = false;
  private skipped = 0;
  private date: string | undefined;
  private argUnit: string | undefined;
  private setUnit: string | undefined;
  private skillVersion: string | undefined;
  private statusVersion: string | undefined;
  private compactions = 0;
  private agentCalls = 0;
  // Characters; the parts divide the sum by 4.
  private returns = 0;
  private briefs = 0;
  private messages = 0;
  private start: number | undefined;
  private largest = 0;
  private beforeFirstAgent = 0;
  private readonly models = new Map<string, number>();
  private readonly rigors = new Map<string, string>();
  private readonly seen = new Set<string>();
  // The Agent call of each agent, and the number of messages sent to each agent.
  private readonly calls = new Set<string>();
  private readonly agents = new Map<string, number>();
  private readonly readFiles = new Map<string, unknown>();

  private get counting(): boolean {
    return this.command !== undefined && !this.ended;
  }

  // True for the first time of a key; a value without an ID has no copies to find.
  private first(kind: string, id: unknown): boolean {
    if (typeof id !== 'string') return true;
    const key = `${kind} ${id}`;
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    return true;
  }

  read(text: string): Session | undefined {
    for (const raw of text.split('\n')) {
      if (raw.trim() === '') continue;
      const line = parseLine(raw);
      if (line === undefined) this.skipped += 1;
      else if (!this.ended && line.isSidechain !== true && this.first('line', line.uuid)) this.line(line);
    }
    return this.result();
  }

  private line(line: Json): void {
    if (line.type === 'assistant') this.assistant(object(line.message));
    else if (line.type === 'user') this.user(line);
    else if (line.type === 'attachment') this.attachment(line);
    else if (line.type === 'system' && line.subtype === 'compact_boundary' && this.counting) this.compactions += 1;
  }

  private user(line: Json): void {
    const { content } = object(line.message);
    const blocks = blocksOf(content);
    const text = typeof content === 'string' ? content : string(blocks[0]?.text);
    // Claude Code sets isMeta on the lines that it adds, such as the skill text, and also on the messages of agents.
    const meta = line.isMeta === true;
    if (meta && this.counting) this.skillVersion ??= this.version(SKILL_VERSION, text);
    const name = meta ? undefined : COMMAND.exec(text)?.[1];
    if (name !== undefined) {
      this.startCommand(name, text, string(line.timestamp));
      return;
    }
    const origin = object(line.origin);
    if (origin.kind === 'peer') this.peer(origin, textOf(content));
    else if (origin.kind === 'task-notification' || (origin.kind === undefined && text.startsWith('<task-notification>'))) this.notification('end', textOf(content));
    if (meta) return;
    for (const block of blocks) if (block.type === 'tool_result' && this.first('result', block.tool_use_id)) this.toolResult(block, object(line.toolUseResult));
  }

  private startCommand(name: string, text: string, timestamp: string): void {
    if (this.command !== undefined) {
      this.ended = true;
      return;
    }
    this.command = COMMANDS.find((c) => c === name);
    if (this.command === undefined) return;
    this.argUnit = UNIT[this.command].arg.exec(COMMAND_ARGS.exec(text)?.[1] ?? '')?.[1];
    this.date = /^\d{4}-\d{2}-\d{2}(?=T)/.exec(timestamp)?.[0];
  }

  private version(pattern: RegExp, text: string): string | undefined {
    const found = pattern.exec(text)?.[1];
    return found !== undefined && VERSION.test(found) ? found : undefined;
  }

  private assistant(message: Json): void {
    const { model } = message;
    if (model === '<synthetic>') return;
    if (this.first('request', message.id) && this.counting) {
      const usage = object(message.usage);
      const context = count(usage.input_tokens) + count(usage.cache_creation_input_tokens) + count(usage.cache_read_input_tokens);
      this.start ??= context;
      this.largest = Math.max(this.largest, context);
      this.models.set(string(model), (this.models.get(string(model)) ?? 0) + 1);
    }
    for (const block of blocksOf(message.content)) if (block.type === 'tool_use' && this.first('call', block.id)) this.toolCall(block);
  }

  private toolCall(block: Json): void {
    const input = object(block.input);
    const id = string(block.id);
    if (block.name === 'Agent') {
      this.calls.add(id);
      if (!this.counting) return;
      if (this.agentCalls === 0) this.beforeFirstAgent = this.largest;
      this.agentCalls += 1;
      this.briefs += chars(string(input.prompt));
    } else if (block.name === 'SendMessage') {
      const sent = this.agents.get(string(input.to));
      if (sent === undefined) return;
      this.agents.set(string(input.to), sent + 1);
      if (this.counting) this.briefs += chars(string(input.message));
    } else if (block.name === 'Bash') {
      if (this.command !== undefined && !this.ended) this.setUnit ??= UNIT[this.command].set.exec(string(input.command))?.[1];
    } else if (block.name === 'Read') {
      this.readFiles.set(id, input.file_path);
    } else if (block.name === 'Write') {
      this.findRigor(string(input.content), unitOfFile(input.file_path) ?? '');
    } else if (block.name === 'Edit') {
      const unit = unitOfFile(input.file_path);
      const rigor = /^rigor: (.*)$/m.exec(string(input.new_string))?.[1];
      if (unit !== undefined && rigor !== undefined) this.rigors.set(unit, rigor.trim());
    }
  }

  // The rigor of each unit file in a text. With `only`, just the one of this unit.
  private findRigor(text: string, only?: string): void {
    if (!text.includes('rigor: ')) return;
    // The Read tool puts the line number before each line.
    for (const [, unit = '', rigor = ''] of text.replace(/^ *\d+[\t→]/gm, '').matchAll(UNIT_RIGOR)) {
      if (only === undefined || only === unit) this.rigors.set(unit, rigor.trim());
    }
  }

  private toolResult(block: Json, details: Json): void {
    const text = textOf(block.content);
    const call = string(block.tool_use_id);
    if (!this.calls.has(call)) {
      if (this.counting) this.statusVersion ??= this.version(STATUS_VERSION, text);
      this.findRigor(text, this.readFiles.has(call) ? (unitOfFile(this.readFiles.get(call)) ?? '') : undefined);
      return;
    }
    const agent = string(details.agentId);
    if (agent !== '' && !this.agents.has(agent)) this.agents.set(agent, 0);
    if (details.status === 'completed') this.addReturn(agent, text);
    else if (this.counting) this.messages += chars(text);
  }

  private attachment(line: Json): void {
    const attachment = object(line.attachment);
    const origin = object(attachment.origin);
    const rendered = blocksOf(line.rendered).map((item) => textOf(item.content)).join('');
    const text = rendered || textOf(attachment.prompt) || textOf(attachment.content);
    if (attachment.type === 'critical_system_reminder' && attachment.finishedAgents === true) this.notification('reminder', text);
    else if (attachment.type !== 'queued_command') return;
    else if (origin.kind === 'peer') this.peer(origin, text);
    else if (origin.kind === 'task-notification' || attachment.commandMode === 'task-notification') this.notification('end', text);
  }

  private peer(origin: Json, text: string): void {
    const agent = string(origin.from);
    // A message of another session is not from an agent.
    if (origin.handback !== true && !this.agents.has(agent)) return;
    if (!this.first('handback', origin.handbackToolUseId)) return;
    const report = string(origin.handbackReportText);
    if (report !== '' && !this.addReturn(agent, report)) return;
    if (this.counting) this.messages += Math.max(0, chars(text) - chars(report));
  }

  private notification(kind: 'end' | 'reminder', text: string): void {
    const agent = /<task-id>([^<]*)<\/task-id>/.exec(text)?.[1] ?? '';
    const call = /<tool-use-id>([^<]*)<\/tool-use-id>/.exec(text)?.[1] ?? '';
    // A background shell command sends the same tag.
    if (kind === 'end' && !this.agents.has(agent) && !this.calls.has(call)) return;
    const body = /<task-notification>[\s\S]*<\/task-notification>/.exec(text)?.[0] ?? text;
    const result = /<result>([\s\S]*)<\/result>/.exec(text)?.[1] ?? '';
    const waiting = WAITING.test(result);
    // An agent can wait several times, each time with the same text.
    if (!waiting && !this.first(kind, `${agent} ${this.agents.get(agent) ?? 0} ${body}`)) return;
    const report = waiting || POINTER.test(result) ? '' : result;
    if (report !== '') this.addReturn(agent, report);
    if (this.counting) this.messages += chars(text) - chars(report);
  }

  // Adds a return once, and says whether it was new. The same text after a new message to the agent is a new return.
  private addReturn(agent: string, text: string): boolean {
    if (!this.first('return', `${agent} ${this.agents.get(agent) ?? 0} ${text.trim()}`)) return false;
    if (this.counting) this.returns += chars(text);
    return true;
  }

  private result(): Session | undefined {
    if (this.command === undefined) return undefined;
    const start = this.start ?? 0;
    const [model = ''] = [...this.models].sort((a, b) => b[1] - a[1])[0] ?? [];
    const unit = this.argUnit ?? this.setUnit ?? 'unknown';
    const rigor = this.rigors.get(unit) ?? '';
    return {
      command: this.command,
      agents: this.agentCalls,
      largest: this.largest,
      model: /^claude-[A-Za-z0-9.-]+$/.test(model) ? model : 'other',
      rigor: RIGORS.includes(rigor) ? rigor : 'unknown',
      unit,
      version: this.skillVersion ?? this.statusVersion,
      date: this.date,
      compactions: this.compactions,
      skipped: this.skipped,
      start,
      reading: Math.max(0, this.beforeFirstAgent - start),
      returns: tokens(this.returns),
      briefs: tokens(this.briefs),
      messages: tokens(this.messages),
    };
  }
}

interface Saved {
  projects: Session[][];
  unreadable: number;
}

const errorCode = (error: unknown): unknown => object(error).code;

// The names in the root folder, in order; none when there is no such folder.
function projectNames(root: string): string[] {
  try {
    return readdirSync(root).sort();
  } catch (error) {
    if (errorCode(error) === 'ENOENT') return [];
    fail('the folder of the saved sessions cannot be read.');
  }
}

// The sessions of each project folder. Its subfolders hold the work inside the agents, so only its own files count.
function readProjects(): Saved {
  const root = join(process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude'), 'projects');
  let unreadable = 0;
  // `otherKind`: the error code of a file in the place of a folder, or the reverse. It holds no session, so it is no loss.
  const attempt = <T>(read: () => T, otherKind: string): T | undefined => {
    try {
      return read();
    } catch (error) {
      if (errorCode(error) !== otherKind) unreadable += 1;
      return undefined;
    }
  };
  const readSession = (file: string): Session | undefined => {
    const text = attempt(() => readFileSync(file, 'utf8'), 'EISDIR');
    // Most files hold none of the commands, and a file can have 10 MB: search before the parse.
    return text !== undefined && COUNTED_COMMAND.test(text) ? new Reader().read(text) : undefined;
  };
  const projects = projectNames(root).map((project) => {
    const files = attempt(() => readdirSync(join(root, project)).sort(), 'ENOTDIR') ?? [];
    return files.filter((name) => name.endsWith('.jsonl')).map((name) => readSession(join(root, project, name))).filter((s) => s !== undefined);
  });
  return { projects, unreadable };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return Math.round((sorted[Math.ceil(middle) - 1]! + sorted[Math.floor(middle)]!) / 2);
}

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
const sizeText = (group: Session[]): string => `${plural(group.length, 'session')}, median largest context ${median(group.map((s) => s.largest))} tokens`;
const partsText = (group: Session[]): string => PARTS.map(({ key, name, mark }) => `${name} ${mark}${median(group.map((s) => s[key]))}`).join(', ');

function commandLines(command: Command, counted: Session[], leftOut: number): string[] {
  const all = counted.filter((s) => s.command === command);
  const noAgent = `left out with no agent: ${leftOut}`;
  if (all.length === 0) return [`${command}: 0 sessions, ${noAgent}`, ''];
  const out = [`${command}: ${sizeText(all)}, ${noAgent}`, `  ${partsText(all)}`];
  const models = [...new Set(all.map((s) => s.model))].sort();
  for (const rigor of RIGORS) {
    for (const model of models) {
      const group = all.filter((s) => s.rigor === rigor && s.model === model);
      if (group.length > 0) out.push(`  ${rigor}, ${model}: ${sizeText(group)}`, `    ${partsText(group)}`);
    }
  }
  return [...out, ''];
}

function compactionLines(projects: Session[][]): string[] {
  const out: string[] = [];
  projects.forEach((sessions, i) => {
    for (const unit of [...new Set(sessions.map((s) => s.unit))].sort()) {
      const group = sessions.filter((s) => s.unit === unit);
      const compactions = group.reduce((sum, s) => sum + s.compactions, 0);
      if (compactions > 0) out.push(`  project ${i + 1}, ${unit}: ${plural(group.length, 'session')}, ${plural(compactions, 'compaction')}`);
    }
  });
  return out.length === 0 ? ['Compactions: none'] : ['Compactions:', ...out];
}

function report({ projects, unreadable }: Saved, since: string | undefined): string {
  const inVersion = (s: Session): boolean => since === undefined || (s.version !== undefined && compareVersions(s.version, since) >= 0);
  const all = projects.flat();
  const selected = all.filter(inVersion);
  const counted = selected.filter((s) => s.agents > 0);
  const unreadableText = `Unreadable files and folders: ${unreadable}`;
  if (counted.length === 0) fail(`found no session of build, quick, or uat to count.${unreadable > 0 ? ` ${unreadableText}` : ''}`);
  const dates = counted.map((s) => s.date).filter((d) => d !== undefined).sort();
  const versions = counted.map((s) => s.version).filter((v) => v !== undefined).sort(compareVersions);
  const out = [
    `Saved sessions, read on ${new Date().toISOString().slice(0, 10)}: ${counted.length} counted${dates.length === 0 ? '' : `, from ${dates[0]} to ${dates.at(-1)}`}`,
    `Specstral versions: ${versions.length === 0 ? 'unknown' : `${versions[0]} to ${versions.at(-1)}`}`,
  ];
  if (since !== undefined) out.push(`Left out by version: ${all.length - selected.length} (unknown version: ${all.filter((s) => s.version === undefined).length})`);
  out.push('');
  for (const command of COMMANDS) out.push(...commandLines(command, counted, selected.filter((s) => s.command === command && s.agents === 0).length));
  // Only a project with a counted session gets a number.
  out.push(...compactionLines(projects.map((sessions) => sessions.filter((s) => counted.includes(s))).filter((sessions) => sessions.length > 0)));
  out.push('', `Skipped lines: ${counted.reduce((sum, s) => sum + s.skipped, 0)}`, unreadableText, '~: an estimate, the length of the text divided by 4');
  return out.join('\n');
}

function sinceArg(): string | undefined {
  let since: string | undefined;
  try {
    since = parseArgs({ options: { since: { type: 'string' } } }).values.since;
  } catch {
    // The message of the error repeats the argument.
    fail('wrong arguments. Usage: node scripts/measure-sessions.ts [--since <version>]');
  }
  if (since !== undefined && !VERSION.test(since)) fail('the value of --since is no version. Use x.y.z, for example 0.31.0.');
  return since;
}

if (import.meta.main) {
  const since = sinceArg();
  console.log(report(readProjects(), since));
}
