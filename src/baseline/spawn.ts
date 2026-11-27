import { SEVERITIES, type Finding, type Session, type State, type Unit } from './state.ts';
import { riskOrder } from './units.ts';

// The spawns of a baseline review within its budget (.specstral/architecture/baseline-review.md
// ## Verb `next`, baseline-findings.md ## Findings Overflow; M-016 D-07, D-22): `next` hands out
// what the budget allows now and marks it out; `record` clears the mark, and moves only the
// pending lens units that are not out to `deferred`.

const PANEL = ['reproduce', 'trace', 'spec'];

// The verifier methods of a finding by `strict` (review.md ## Pipeline): a panel of 3 per High or
// Critical, 1 `any` per Medium, none per Low or verifier lead.
export function methodsOf(f: Finding): string[] {
  if (f.lead || f.suppressed || f.severity === 'Low') return [];
  return f.severity === 'Medium' ? ['any'] : PANEL;
}

// A verifier that returned with no shape twice: it runs no more (M-016 D-22).
export function ended(f: Finding, method: string): boolean {
  return (f.tries?.[method] ?? 0) >= 2;
}

// F-## by number, so F-100 comes after F-99.
export function byNumber(a: { id: string }, b: { id: string }): number {
  return Number(a.id.slice(2)) - Number(b.id.slice(2));
}

export interface Due {
  finding: Finding;
  method: string;
}

// An imported finding (M-018): its verifiers come after the lens findings' (D-03).
export const isImported = (f: Finding) => f.source !== undefined;

// The verifiers due: Critical first, then High, then Medium, then by F-##; each method with no
// vote, not out, and not ended. `lens` and `imported` keep only the findings of that kind.
export function dueVerifiers(state: State, kind: 'all' | 'lens' | 'imported' = 'all'): Due[] {
  const order = [...state.findings].filter((f) => kind === 'all' || isImported(f) === (kind === 'imported')).sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || byNumber(a, b));
  const due: Due[] = [];
  for (const finding of order) {
    for (const method of methodsOf(finding)) {
      if (finding.votes.some((v) => v.method === method) || finding.out?.includes(method) || ended(finding, method)) continue;
      due.push({ finding, method });
    }
  }
  return due;
}

// The agents of the session left now: its budget with the lens agents moved to the verifiers,
// less the agents spent and the agents out; and the pending lens units not out, in risk order.
interface Room {
  lens: number;
  verifiers: number;
  waiting: Unit[];
  out: number;
}

function roomOf(state: State, session: Session): Room {
  const budget = session.budget!;
  const moved = session.moved ?? 0;
  const lensOut = state.units.filter((u) => u.out).length;
  const verifiersOut = state.findings.reduce((n, f) => n + (f.out?.length ?? 0), 0);
  return {
    lens: budget.lens - moved - session.spent.lens - lensOut,
    verifiers: budget.verifiers + moved - session.spent.verifiers - verifiersOut,
    waiting: riskOrder(
      state,
      state.units.filter((u) => u.status === 'pending' && !u.out),
    ),
    out: lensOut + verifiersOut,
  };
}

// After a record: the waiting lens units past the lens agents left move to deferred; then, while
// the lens findings' verifiers due exceed the reserve and the spare lens agents, the last waiting
// unit moves to deferred and its agent goes to the verifiers. The imported findings' verifiers
// never move a unit (M-018 D-03). Returns the moved unit IDs in order.
export function fit(state: State, session: Session): string[] {
  const room = roomOf(state, session);
  const moved: string[] = [];
  const defer = () => {
    const u = room.waiting.pop()!;
    u.status = 'deferred';
    moved.push(u.id);
  };
  while (room.waiting.length > Math.max(0, room.lens)) defer();
  const due = dueVerifiers(state, 'lens').length;
  let supply = Math.max(0, room.verifiers) + Math.max(0, room.lens - room.waiting.length);
  while (due > supply && room.waiting.length > 0) {
    defer();
    session.moved = (session.moved ?? 0) + 1;
    supply++;
  }
  return moved;
}

// `next`: first the overflow rule of `fit`, so the first `next` of a resume with verifiers due
// defers what a `record` would (each move a `deferred:` line); then the lens findings' verifiers
// due, from the reserve, then from the spare lens agents; then the waiting lens units in risk
// order, each with its files and secret files; then, only when no lens unit is pending and no lens
// finding's verifier is out, the imported findings' verifiers, from what is left of the reserve and
// the imported part of the budget (M-018 D-03); at most max spawns. `wait` when nothing fits and
// agents are out, `done` when nothing fits and none is out.
export function nextSpawns(state: State, session: Session, max: number, path: (p: string) => string): string[] {
  const deferred = fit(state, session).map((id) => `deferred: ${path(id)}`);
  const room = roomOf(state, session);
  const lines: string[] = [];
  let handed = 0;
  for (const { finding, method } of dueVerifiers(state, 'lens')) {
    if (handed >= max) break;
    if (room.verifiers <= 0) {
      if (room.lens - room.waiting.length <= 0) break;
      session.moved = (session.moved ?? 0) + 1;
      room.lens--;
      room.verifiers++;
    }
    (finding.out ??= []).push(method);
    room.verifiers--;
    handed++;
    lines.push(`spawn: verifier ${finding.id} ${method}`);
  }
  for (const u of room.waiting) {
    if (handed >= max || room.lens <= 0) break;
    u.out = true;
    room.lens--;
    handed++;
    lines.push(`spawn: lens ${path(u.id)}`, ...u.files.map((f) => `  file: ${path(f)}`), ...(u.secrets ?? []).map((f) => `  secret: ${path(f)}`));
  }
  const lensBusy = state.units.some((u) => u.status === 'pending') || state.findings.some((f) => !isImported(f) && (f.out?.length ?? 0) > 0);
  if (!lensBusy) {
    let pool = reserveLeft(state, session);
    for (const { finding, method } of dueVerifiers(state, 'imported')) {
      if (handed >= max || pool <= 0) break;
      (finding.out ??= []).push(method);
      pool--;
      handed++;
      lines.push(`spawn: verifier ${finding.id} ${method}`);
    }
  }
  lines.push(...deferred);
  if (handed === 0) lines.push(room.out > 0 ? 'wait' : 'done');
  return lines;
}

// The verifier agents left of the session: the reserve with the lens agents moved to it and the
// imported part, less the verifiers spent and out. The imported findings draw only from it.
function reserveLeft(state: State, session: Session): number {
  const budget = session.budget!;
  const out = state.findings.reduce((n, f) => n + (f.out?.length ?? 0), 0);
  return budget.verifiers + (budget.imported ?? 0) + (session.moved ?? 0) - session.spent.verifiers - out;
}

export function budgetLine(session: Session): string {
  const { budget, spent } = session;
  const moved = session.moved ?? 0;
  const left = (n: number) => Math.max(0, n);
  return `budget: ${spent.lens + spent.verifiers} of ${budget!.set} spent (lens ${left(budget!.lens - moved - spent.lens)} left, verifiers ${left(budget!.verifiers + (budget!.imported ?? 0) + moved - spent.verifiers)} left)`;
}
