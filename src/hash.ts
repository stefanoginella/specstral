import { createHash } from 'node:crypto';
import { findSection, normalize, parseDoc, sectionText } from './markdown.ts';

// The approval hash (.specstral/architecture/work-units.md ## States): sha256 hex of the frozen part of the unit, as LF text.

export const CLI_FIELDS = ['status', 'spec_hash', 'ac_test_commits'];

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

// Milestone: spec.md without the CLI-owned lines (with their list items).
export function milestoneHash(raw: string): string {
  const doc = parseDoc('spec.md', raw);
  const drop = new Set<number>();
  for (const f of doc.fields) {
    if (CLI_FIELDS.includes(f.key)) for (let n = f.line; n <= f.lastLine; n++) drop.add(n);
  }
  return sha256(doc.lines.filter((_, i) => !drop.has(i + 1)).join('\n'));
}

// Quick: the title and type lines, then the `## Spec` section up to the next `## `.
// Rigor is left out: a rigor change during a quick is a decision, not a new WHAT.
export function quickHash(raw: string): string {
  const doc = parseDoc('quick.md', normalize(raw));
  const lines = doc.fields.filter((f) => ['title', 'type'].includes(f.key)).map((f) => doc.lines.slice(f.line - 1, f.lastLine).join('\n'));
  const spec = findSection(doc, 'Spec');
  return sha256([...lines, ...(spec ? [sectionText(doc, spec)] : [])].join('\n'));
}

export function unitHash(type: 'M' | 'Q', raw: string): string {
  return type === 'M' ? milestoneHash(raw) : quickHash(raw);
}
