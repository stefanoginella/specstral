import { redact } from '../baseline/patterns.ts';
import { escapeControl } from '../issues.ts';

// How a text of an agent, of a file, or of the command line becomes safe to store and to print
// (.specstral/architecture/review-results.md ## Files). Each repetition is bounded, or stops at the next
// start of its pattern, so that a crafted text costs linear time.

// A private key block as a whole; without its end line, the lines of base64 text after its first line.
const KEY_HEAD = String.raw`-----BEGIN (?:[A-Z0-9]{1,20} ){0,5}PRIVATE KEY(?: BLOCK)?-----`;
const KEY_BLOCK = new RegExp(String.raw`${KEY_HEAD}(?:(?!-----BEGIN )[\s\S]){0,20000}?-----END (?:[A-Z0-9]{1,20} ){0,5}PRIVATE KEY(?: BLOCK)?-----|${KEY_HEAD}(?:(?:\s|\\[nr]){1,40}[A-Za-z0-9+/=]{20,2000}){0,400}(?:(?:\s|\\[nr]){1,40}[A-Za-z0-9+/]{1,2000}={1,2})?`, 'g');

// The forms of a value after a credential name that the baseline scan does not know. The name stays. A
// value in backticks or with no quotes needs a digit or a name in upper case, so that code such as
// `password: string` stays readable; a file:line, a call, and a read of the environment are no value.
const NAME = String.raw`(?:api[_-]?key|secret|token|passw(?:or)?d|access[_-]?key|private[_-]?key)\w{0,40}`;
const UPPER = String.raw`(?:API_?KEY|SECRET|TOKEN|PASSW(?:OR)?D|ACCESS_?KEY|PRIVATE_?KEY)[A-Z0-9_]{0,40}(?![a-z])`;
const IS = String.raw`[\\"'\x60]{0,4}[ \t]{0,10}[:=](?![=>])[ \t]{0,10}`;
const PLAIN = String.raw`(?![\w./-]{1,300}:\d+(?![\w-]))(?![\w.]{1,80}\()(?!(?:process|import|os)\.|\$)`;
const VALUE = String.raw`[^\s"'\x60]{8,2000}`;
const DIGIT = String.raw`(?=[^\s"'\x60]{0,2000}\d)`;
const FORMS: readonly [RegExp, string][] = [
  [new RegExp(String.raw`(${NAME}${IS}\\{0,2}["'])${VALUE}`, 'gi'), '$1[redacted]'],
  [new RegExp(String.raw`(${NAME}${IS}\x60?)${PLAIN}${DIGIT}${VALUE}`, 'gi'), '$1[redacted]'],
  [new RegExp(String.raw`(${UPPER}${IS}\x60?)${PLAIN}${VALUE}`, 'g'), '$1[redacted]'],
  [/(\bBearer[ \t]{1,10})(?=[\w.~+/=-]{0,2000}\d)[\w.~+/=-]{8,2000}/gi, '$1[redacted]'],
  [/(\b[a-z][a-z0-9+.-]{0,30}:\/\/:)[^\s@/"'`]{1,200}(?=@)/gi, '$1[redacted]'],
];

const redacted = (text: string) => FORMS.reduce((out, [form, by]) => out.replace(form, by), redact(text.replace(KEY_BLOCK, '[redacted]')));

// A text for one line of a file or an output: no credential, no control character.
export function clean(text: string): string {
  return escapeControl(redacted(text));
}

// The same for a text of several lines, which is redacted as a whole first: a key block has several
// lines. A test text also keeps its tabs.
export function cleanLines(text: string, tabs = false): string {
  return redacted(text).replace(tabs ? /[^\n\t]+/g : /[^\n]+/g, escapeControl);
}

// The same as `clean` for each text of a value.
export function cleaned<T>(value: T): T {
  if (typeof value === 'string') return clean(value) as T;
  if (Array.isArray(value)) return value.map(cleaned) as T;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, cleaned(v)])) as T;
}
