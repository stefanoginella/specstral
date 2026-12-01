// Sums the amounts of a CSV export: a "date,amount" header, then one row per line, amounts in cents.
export function total(csv: string): number {
  let sum = 0;
  for (const line of csv.split('\n').slice(1)) {
    if (line.trim() === '') continue;
    const amount = Number(line.split(',')[1]);
    if (!Number.isInteger(amount)) throw new Error(`not an amount in cents: ${line}`);
    sum += amount;
  }
  return sum;
}

// The mean amount per row, in cents, rounded down.
export function average(csv: string): number {
  const rows = csv.split('\n').slice(1).filter((line) => line.trim() !== '');
  if (rows.length === 0) return 0;
  return Math.floor(total(csv) / rows.length);
}

// Prints cents as units with two decimals: 1005 is "10.05".
export function format(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
