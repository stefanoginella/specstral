// The size caps of .specstral/architecture/file-contracts.md ## Size caps, in one table. Unit: characters (Unicode code points).
// Hard caps warn at the cap and fail at 1.5×; soft caps only warn. A cap change is a visible diff.

export interface Cap {
  // The file as a message names it.
  what: string;
  chars: number;
  // ≈ lines, for the template comment "Cap: N chars (≈ M lines)".
  lines: number;
  hard: boolean;
  // The plugin template that shows this cap, when there is one.
  template?: string;
}

export const CAPS = {
  agentsBlock: { what: 'the AGENTS.md managed block', chars: 4_500, lines: 56, hard: true, template: 'agents-block.md' },
  constitution: { what: 'constitution.md', chars: 10_000, lines: 125, hard: true, template: 'constitution.md' },
  vision: { what: 'vision.md', chars: 5_000, lines: 60, hard: false, template: 'vision.md' },
  architecture: { what: 'architecture.md', chars: 12_000, lines: 150, hard: false, template: 'architecture.md' },
  area: { what: 'an area file', chars: 12_000, lines: 150, hard: false, template: 'architecture-area.md' },
  design: { what: 'design.md', chars: 12_000, lines: 150, hard: false, template: 'design.md' },
  testing: { what: 'testing.md', chars: 10_000, lines: 125, hard: false, template: 'testing.md' },
  roadmap: { what: 'roadmap.md', chars: 15_000, lines: 190, hard: false, template: 'roadmap.md' },
  glossary: { what: 'glossary.md', chars: 8_000, lines: 100, hard: false, template: 'glossary.md' },
  initiativePlan: { what: 'the initiative plan.md', chars: 30_000, lines: 375, hard: false, template: 'initiative-plan.md' },
  milestoneSpec: { what: 'the milestone spec.md', chars: 30_000, lines: 375, hard: false, template: 'milestone-spec.md' },
  milestonePlan: { what: 'the milestone plan.md', chars: 30_000, lines: 375, hard: false, template: 'milestone-plan.md' },
  report: { what: 'report.md', chars: 30_000, lines: 375, hard: false, template: 'report.md' },
  reportSibling: { what: 'a record sibling', chars: 30_000, lines: 375, hard: false, template: 'report-sibling.md' },
  quick: { what: 'the quick file', chars: 10_000, lines: 125, hard: false, template: 'quick.md' },
  research: { what: 'the research file', chars: 30_000, lines: 375, hard: false, template: 'research.md' },
  skillBody: { what: 'skill body', chars: 12_000, lines: 150, hard: true },
  startMd: { what: 'start.md', chars: 8_500, lines: 106, hard: true },
  skillDescription: { what: 'skill description', chars: 250, lines: 3, hard: true },
} satisfies Record<string, Cap>;

// `## Summary` caps (soft): the section length, and the report.md size that needs one.
export const SUMMARY_CAP = 2_000;
export const REPORT_SUMMARY_OVER = 6_000;

export function chars(text: string): number {
  return [...text].length;
}

// The issue level for a size: error over 1.5× a hard cap, warn over any cap.
export function capLevel(cap: Cap, size: number): 'error' | 'warn' | undefined {
  if (cap.hard && size > cap.chars * 1.5) return 'error';
  return size > cap.chars ? 'warn' : undefined;
}

// The size and cap part of a cap message.
export function capMessage(cap: Cap, size: number): string {
  const kind = cap.hard ? 'hard cap' : 'soft cap';
  const over = cap.hard && size > cap.chars * 1.5 ? 'over 1.5× the' : 'over the';
  return `${cap.what} is ${size.toLocaleString('en-US')} chars, ${over} ${kind} of ${cap.chars.toLocaleString('en-US')}.`;
}

// A quick has at most 3 ACs (.specstral/architecture/release-and-quick.md ## quick): more is a milestone.
export const QUICK_ACS = 3;
