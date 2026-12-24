// The amounts of a CSV export, in cents: a "date,amount" header, then one row per line.
function amounts(csv: string): number[] {
  const rows = csv.split('\n').slice(1).filter((line) => line.trim() !== '');
  return rows.map((line) => {
    const amount = Number(line.split(',')[1]);
    if (!Number.isInteger(amount)) throw new Error(`not an amount in cents: ${line}`);
    return amount;
  });
}

export function total(csv: string): number {
  return amounts(csv).reduce((sum, amount) => sum + amount, 0);
}

// The mean amount per row, rounded down to the cent.
export function average(csv: string): number {
  return Math.floor(total(csv) / amounts(csv).length);
}

export function largest(csv: string): number {
  return Math.max(...amounts(csv));
}

// Prints cents as units with two decimals: 1005 is "10.05".
export function format(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}
