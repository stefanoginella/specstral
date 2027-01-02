
// The UTC date of the last save, as 2026-03-01.
export function savedOn(): string {
  return statSync(dataFile()).mtime.toISOString().slice(0, 10);
}
