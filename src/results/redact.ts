import { redact } from '../baseline/patterns.ts';
import { escapeControl } from '../issues.ts';
import type { Given } from './work.ts';

// How a text of an agent, of a file, or of the command line becomes safe to store and to print
// (.specstral/architecture/review-results.md ## Files). Each repetition is bounded, or stops at the next
// start of its pattern, so that a crafted text costs linear time.

// A private key block as a whole; without its end line, the lines of base64 text after its first line.
const KEY_HEAD = String.raw`-----BEGIN (?:[A-Z0-9]{1,20} ){0,5}PRIVATE KEY(?: BLOCK)?-----`;
const KEY_BLOCK = new RegExp(String.raw`${KEY_HEAD}(?:(?!-----BEGIN )[\s\S]){0,20000}?-----END (?:[A-Z0-9]{1,20} ){0,5}PRIVATE KEY(?: BLOCK)?-----|${KEY_HEAD}(?:(?:\s|\\[nr]){1,40}[A-Za-z0-9+/=]{20,2000}){0,400}(?:(?:\s|\\[nr]){1,40}[A-Za-z0-9+/]{1,2000}={1,2})?`, 'g');

// The forms of a credential that the baseline scan does not know. The name stays. When it is not clear
// whether a text is a value, it is hidden: a value that stays is worse than a harmless text that is gone.

// `(?-i:…)` keeps the case in a pattern that ignores it.
const NAME = String.raw`(?:(?:api|access|private|auth|app|encryption|signing|master|session)[_-]?key|secret|token|passw(?:or)?d|passphrase|credential|(?<![a-z])(?:pass|pwd)(?![a-z])|(?-i:(?<=[a-z0-9])(?:Pass|Pwd)(?![a-z])))\w{0,40}`;
const UPPER = String.raw`(?:(?:API|ACCESS|PRIVATE|AUTH|APP|ENCRYPTION|SIGNING|MASTER|SESSION)_?KEY|SECRET|TOKEN|PASSW(?:OR)?D|PASSPHRASE|CREDENTIAL|_PASS(?![A-Z]))[A-Z0-9_]{0,40}(?![a-z])`;
// What closes a name: quotes, the bracket of config["password"], the mark of an optional field.
const CLOSE = String.raw`[\\"'\x60\])?!]{0,6}[ \t]{0,10}`;
// A value that is a list item below its name, in the text of an entry whose lines are joined.
const ITEM = String.raw`(?:-[ \t]{1,10})?`;
const ASSIGN = String.raw`(?:[:?+]?=|:|%3[AD])(?![=>])[ \t]{0,10}${ITEM}`;
// Before a quoted value: also an arrow and a comparison. The value can be on the next line.
const IS = String.raw`(?:=>|[!:?+|]{0,2}={1,3}|:)\s{0,20}${ITEM}`;
// The start of a quoted value: a prefix such as b"…", then the quote, which a text can escape.
const OPEN = String.raw`[a-z@$]{0,2}\\{0,3}["'\x60]{1,3}`;

const QUOTED = String.raw`[^\s"'\x60]{8,}`;
// A quote belongs to a value with no quotes when a letter or a digit follows it.
const CHAR = String.raw`(?:[^\s"'\x60]|["'\x60](?=\w))`;
const VALUE = String.raw`(?!["'\x60])${CHAR}{8,}`;
const DIGIT = String.raw`(?=\S{0,1000}\d)`;

// What stays readable after a name: a file:line, a call, a variable, and a read of the environment, each
// one as the whole word. A value can hold the same characters, so digits between letters make it a value.
const END = String.raw`[;,.)\]}|]{0,4}(?:[\s"'\x60\\]|$)`;
const MIXED = String.raw`(?:[^\s\d]{0,80}\d{1,20}[A-Za-z]){2}`;
const PLACE = String.raw`(?!${MIXED})[\w.@/-]{0,300}\.(?-i:[a-z][a-z0-9]{0,4}):\d{1,6}(?:[:-]\d{1,6})?${END}`;
const WORD = String.raw`[A-Za-z_$]{1,60}\d{0,3}`;
const PASSED = String.raw`\([^(),\d\s]{0,100}(?:,[ ]?[^(),\d\s]{0,100}){0,5}\)`;
const CALL = String.raw`${WORD}(?:\.${WORD}){0,5}${PASSED}(?:\.${WORD}(?:${PASSED})?){0,4}${END}`;
const VARIABLE = String.raw`\$(?:\{(?-i:[A-Z_]{1,60}\d{0,2}[A-Z_]{0,60}\d{0,2})\}|(?-i:[A-Z_]{1,60}\d{0,2}[A-Z_]{0,60}\d{0,2}))${END}`;
const ENVIRONMENT = String.raw`\$?\{{0,2}(?:process\.env|import\.meta\.env|os\.environ|secrets|env|vars)(?:\??\.\w{1,80}|\[["'\x60]?\w{1,80}["'\x60]?\])!?${END}`;
const COMMAND = String.raw`\$\([a-z][a-z-]{0,30}(?:\s|\)${END})`;
const PLAIN = String.raw`(?!${PLACE}|${CALL}|${VARIABLE}|${ENVIRONMENT}|${COMMAND})`;

const form = (before: string, value: string, flags = 'gi') => new RegExp(`(${before})${value}`, flags);
const FORMS: readonly RegExp[] = [
  // password = "…", with spaces in the value too, then with a cut or escaped quote, then in a list.
  form(String.raw`${NAME}${CLOSE}${IS}[a-z@$]{0,2}"`, String.raw`(?:[^"\\\n]|\\[^\n]){8,2000}(?=")`),
  form(String.raw`${NAME}${CLOSE}${IS}[a-z@$]{0,2}'`, String.raw`(?:[^'\\\n]|\\[^\n]){8,2000}(?=')`),
  form(String.raw`${NAME}${CLOSE}${IS}(?![^"'\x60]{0,5}\x60)${OPEN}`, QUOTED),
  form(String.raw`(?=${OPEN}[^\s"'\x60]{8})(?<=${NAME}${CLOSE}${IS}[\[({][^\])}\n]{0,300})${OPEN}`, QUOTED),
  // password: string = "…"
  form(String.raw`${NAME}[?!]?\s{0,5}:?\s{0,5}[&\w.<>\[\]| ]{1,60}:?=(?![=>])\s{0,10}${OPEN}`, QUOTED),
  // process.env.SECRET || "…" (also the second one of two), and the two sides of a ? : after an assignment
  form(String.raw`(?<=${NAME}[^\n;]{0,200}(?:\|\||\?\?|\?:|\bor\b)\s{0,20})${OPEN}`, QUOTED),
  form(String.raw`${NAME}${CLOSE}[:=][^\n;?]{0,120}\?\s{0,10}${OPEN}`, `${DIGIT}${QUOTED}`),
  form(String.raw`${NAME}${CLOSE}[:=][^\n;?]{0,120}\?[^\n;:]{0,120}:\s{0,10}${OPEN}`, `${DIGIT}${QUOTED}`),
  // getenv("SECRET", "…"), setPassword("…"), and password = hash("…")
  form(String.raw`${NAME}\(\s{0,10}${OPEN}`, `${DIGIT}${QUOTED}`),
  form(String.raw`${NAME}\\{0,3}["'\x60]\s{0,10},\s{0,20}${OPEN}`, QUOTED),
  form(String.raw`${NAME}${CLOSE}${IS}(?:new |await ){0,2}[\w.$]{1,80}\(\s{0,10}${OPEN}`, `${DIGIT}${QUOTED}`),
  // the password "…", PASSWORD '…' in SQL, #define SECRET "…"; with no quotes only a value that mixes letters
  // and digits, because a word of the sentence can follow the name
  form(String.raw`${NAME}\s{1,5}(?:is |was |of |by |value ){0,2}${OPEN}`, `${PLAIN}${DIGIT}${QUOTED}`),
  form(String.raw`${NAME}[\\"'\x60]{0,4}\s{1,5}(?:(?:is|was|of|value|=>|->)\s{1,5}){0,2}`, `${PLAIN}(?=${MIXED})${VALUE}`),
  // name: SECRET, value: … and key="password" value="…"
  form(String.raw`${NAME}\\{0,3}["'\x60]?[\s,]{1,20}\\{0,3}["'\x60]?(?:value|default|content)\\{0,3}["'\x60]?\s{0,5}[:=]\s{0,5}${OPEN}`, QUOTED),
  form(String.raw`${NAME}["'\x60]?[\s,]{1,20}(?:value|default|content)[ \t]{0,5}[:=][ \t]{0,5}`, `${PLAIN}${DIGIT}${VALUE}`),
  // <password>…</password>
  form(String.raw`${NAME}[^<>\n]{0,100}>`, String.raw`[^<>\n]{8,500}(?=</)`),
  // password: …, PASSWORD=…, `password: …`, and an assignment in backticks
  form(String.raw`${NAME}${CLOSE}${ASSIGN}\x60?`, `${PLAIN}${DIGIT}${VALUE}`),
  form(String.raw`${UPPER}${CLOSE}${ASSIGN}\x60?`, `${PLAIN}${VALUE}`, 'g'),
  // --password …, curl -u user:…, ENV PASSWORD …
  form(String.raw`(?<![\w-])--?[\w-]{0,30}?${NAME}[\w-]{0,30}[ \t]{1,5}`, `${PLAIN}${DIGIT}${VALUE}`),
  form(String.raw`(?<![\w-])(?:-u|--user)[ \t=]{1,5}["']?[^\s:"']{1,100}:`, `${PLAIN}${VALUE}`),
  form(String.raw`\b(?:ENV|ARG|setx|setenv|define)[ \t]{1,5}\w{0,60}?${NAME}[ \t]{1,5}`, `${PLAIN}${DIGIT}${VALUE}`),
  // Headers. A Basic value can have no digit.
  form(String.raw`\b(?:Bearer|Basic)[ \t]{1,10}`, String.raw`(?=[\w.~+/=-]{0,1000}(?:\d|=|(?-i:[a-z][A-Z])))[\w.~+/=-]{8,}`),
  form(String.raw`\bAuthorization[\\"'\x60]{0,4}\s{0,5}[:=,]\s{0,5}\\{0,3}["'\x60]?(?:[a-z-]{1,20}[ \t]{1,5})?`, `${PLAIN}${DIGIT}${VALUE}`),
  // A URL with a password that can hold a / or an @, with only a password, or with only a token.
  form(String.raw`\b[a-z][a-z0-9+.-]{0,30}:\/\/[^\s:@/"'\x60]{0,200}:(?!\d{1,5}(?:[/\s]|$))`, String.raw`[^\s"'\x60]{1,200}(?=@)`),
  form(String.raw`\b[a-z][a-z0-9+.-]{0,30}:\/\/`, String.raw`(?=[^\s@]{0,200}\d)[^\s:@/"'\x60]{8,200}(?=@)`),
];

// The baseline forms come last: they end a value at the first quote or @, and would leave the rest of it.
const redacted = (text: string, by = (_value: string) => '[redacted]') =>
  redact(FORMS.reduce((out, form) => out.replace(form, (found, before: string) => before + by(found.slice(before.length))), text.replace(KEY_BLOCK, (found) => by(found))), by);

// A text for one line of a file or an output: no credential, no control character.
export function clean(text: string): string {
  return escapeControl(redacted(text));
}

// The same for a text of several lines, which is redacted as a whole first: a key block has several
// lines. A test text also keeps its tabs.
export function cleanLines(text: string, tabs = false): string {
  return redacted(text).replace(tabs ? /[^\n\t]+/g : /[^\n]+/g, escapeControl);
}

// A character that no text holds, in place of each hidden one: the text keeps its length, so the place of each
// line in it stays known.
const MASK = '\uFDD0';
const MASKS = new RegExp(`${MASK}+`, 'g');

// How the name of a check starts after `pass:`: with AC IDs, or in quotes, or with a word that ends with the colon,
// or with a path. A word that mixes letters and digits as a value does is no such start.
const CHECK_NAME = /^(?!\S{0,300}(?<![A-Za-z0-9])(?:[A-Za-z]{0,80}\d{1,20}[A-Za-z]){2})(?:(?:(?:[MQ]-\d{3,6}\.)?AC-\d{2,6}[^\w\s]{0,3}){1,20}|(["'`])[^"'`]{1,250}\1:|\S{1,250}:|[a-z\d_.@-]{0,100}\/[a-z\d_.@/-]{0,250})(?:\s|$)/;

// The field `pass:` before the text of a check, when the text can be the value of a password with that name.
export const passBefore = (text: string) => (CHECK_NAME.test(text) ? '' : 'pass: ');

// The lines of one entry of a result, which keep their tabs. The form joins them, so they are redacted as one
// text: the name of a credential, its value, and blank lines can stand on lines of their own. The field `pass:` can
// stand on a line above the entry.
export function cleanEntry({ field, lines }: Given): string[] {
  const texts = lines.map((line) => line.trim());
  const whole = texts.filter((text) => text !== '').join(' ');
  const start = field === 'pass' ? /^(?:-\s+)?(?:pass:\s*)?/.exec(whole)![0].length : 0;
  const before = field === 'pass' ? passBefore(whole.slice(start)) : '';
  const masked = whole.slice(0, start) + redacted(before + whole.slice(start), (value) => MASK.repeat(value.length)).slice(before.length);
  let at = 0;
  return lines.map((line, i) => {
    const { length } = texts[i]!;
    const text = masked.slice(at, at + length).replace(MASKS, '[redacted]');
    if (length > 0) at += length + 1;
    return line.replace(texts[i]!, () => text).replace(/[^\t]+/g, escapeControl);
  });
}

// The same as `clean` for each text of a value.
export function cleaned<T>(value: T): T {
  if (typeof value === 'string') return clean(value) as T;
  if (Array.isArray(value)) return value.map(cleaned) as T;
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, cleaned(v)])) as T;
}
