#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { average, format, total } from './tally.ts';

const args = process.argv.slice(2);
const file = args.find((arg) => !arg.startsWith('--'));
if (file === undefined) {
  console.error('usage: tally <file.csv> [--average]');
  process.exit(2);
}
const csv = readFileSync(file, 'utf8');
console.log(format(args.includes('--average') ? average(csv) : total(csv)));
