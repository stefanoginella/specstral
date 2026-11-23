#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { format, total } from './tally.ts';

const [file] = process.argv.slice(2);
if (file === undefined) {
  console.error('usage: tally <file.csv>');
  process.exit(2);
}
console.log(format(total(readFileSync(file, 'utf8'))));
