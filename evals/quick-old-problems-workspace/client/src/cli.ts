#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { average, format, largest, total } from './tally.ts';

const [file, option] = process.argv.slice(2);
if (file === undefined) {
  console.error('usage: tally <file.csv> [--average | --largest]');
  process.exit(2);
}
const csv = readFileSync(file, 'utf8');
const result = option === '--average' ? average(csv) : option === '--largest' ? largest(csv) : total(csv);
console.log(format(result));
