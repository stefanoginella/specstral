// A check finding or a refusal. Each one names the rule and the next action (.specstral/architecture/cli.md ## CLI).

export interface Issue {
  level: 'error' | 'warn';
  path: string;
  line?: number;
  rule: string;
  message: string;
  next: string;
}

export function formatIssue(issue: Issue): string {
  const at = issue.line === undefined ? issue.path : `${issue.path}:${issue.line}`;
  return `${issue.level} ${at} ${issue.rule}: ${issue.message} Next: ${issue.next}`;
}

// A refused command: exit 1, or exit 2 for a usage error.
export class CliError extends Error {
  code: 1 | 2;
  rule: string;
  next: string;

  constructor(code: 1 | 2, rule: string, message: string, next: string) {
    super(message);
    this.code = code;
    this.rule = rule;
    this.next = next;
  }
}

export function refuse(rule: string, message: string, next: string): CliError {
  return new CliError(1, rule, message, next);
}

export function usage(message: string): CliError {
  return new CliError(2, 'usage', message, 'run specstral --help.');
}
