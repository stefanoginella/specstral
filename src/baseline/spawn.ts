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

// The state of a revalidation round (M-020.AC-03): closed by the one vote of a Medium or 2 refuting
// votes of a panel; open once the refuting votes left cannot close it; else undefined.
export function roundOf(f: Finding, round: number): 'open' | 'closed' | undefined {
  const methods = methodsOf(f);
  if (methods.length === 0) return undefined;
  const votes = f.votes.filter((v) => v.round === round);
  const need = methods.length === 1 ? 1 : 2;
  const refuted = votes.filter((v) => v.verdict === 'refuted').length;
  if (refuted >= need) return 'closed';
  if (votes.length - refuted > methods.length - need) return 'open';
  return undefined;
}

// A verifier that returned with no shape twice: it runs no more (M-016 D-22).
// With first, the verifier of the first verification, not of the revalidation round.
export function ended(f: Finding, method: string, first = false): boolean {
  return (f.tries?.[tryKey(method, first ? undefined : f.recheck)] ?? 0) >= 2;
}

// The key of a verifier's returns with no shape: its method, and the round of a revalidation (M-020 F-03).
export const tryKey = (method: string, round: number | undefined) => (round === undefined ? method : `${method}@${round}`);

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
// vote (of its revalidation round, M-020), not out, and not ended; none for a closed finding.
// `lens` and `imported` keep only the findings of that kind.
export function dueVerifiers(state: State, kind: 'all' | 'lens' | 'imported' = 'all'): Due[] {
  const order = [...state.findings].filter((f) => !f.closed && (kind === 'all' || isImported(f) === (kind === 'imported'))).sort((a, b) => SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) || byNumber(a, b));
  const due: Due[] = [];
  for (const finding of order) {
    for (const method of methodsOf(finding)) {
      if (finding.votes.some((v) => v.method === method && v.round === finding.recheck) || finding.out?.includes(method) || ended(finding, method)) continue;
      due.push({ finding, method });
    }
  }
  return due;
}

// A verifier spawn line; a revalidation (M-020) ends with ` revalidate`.
const spawnLine = (f: Finding, method: string) => `spawn: verifier ${f.id} ${method}${f.recheck !== undefined ? ' revalidate' : ''}`;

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
    lines.push(spawnLine(finding, method));
  }
  // The lens of a unit waits while a revalidation of its findings is out, so that it finds the
  // revalidated finding open on its new line (M-020.AC-04).
  const held = new Set(state.findings.filter((f) => f.recheck !== undefined && (f.out?.length ?? 0) > 0).map((f) => f.unit));
  for (const u of room.waiting) {
    if (held.has(u.id)) continue;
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
      lines.push(spawnLine(finding, method));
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
