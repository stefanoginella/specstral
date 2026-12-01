#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { average, format, total } from './tally.ts';

const [file, option] = process.argv.slice(2);
if (file === undefined) {
  console.error('usage: tally <file.csv> [--average]');
  process.exit(2);
}
const csv = readFileSync(file, 'utf8');
console.log(format(option === '--average' ? average(csv) : total(csv)));
