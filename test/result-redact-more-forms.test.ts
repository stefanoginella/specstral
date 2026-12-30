import { test } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { cleanLines } from '../src/results/redact.ts';
import { PATH_READ, RESULTS, SECURITY, kind, listed, review, reviewProject, saved, tree } from './helpers.ts';

// More forms of a credential in the text of an agent (M-048.AC-06, M-048 F-124,
// .specstral/architecture/review-results.md ## Files).

// An invented value, joined from parts so that no line holds it whole.
const VALUE = ['CNRYpw7Q', 'x2Vb9Lm4', 'Zt6'].join('');
const FORMS: Record<string, string> = {
  'an env assignment (control)': `DB_PASSWORD=${VALUE}`,
  'a fallback after ||': `const JWT_SECRET = process.env.JWT_SECRET || "${VALUE}";`,
  'a fallback after ??': `const JWT_SECRET = process.env.JWT_SECRET ?? '${VALUE}';`,
  'a PHP or Ruby arrow': `'password' => '${VALUE}'`,
  'a value that starts with a dollar sign': 'DB_PASSWORD=$' + VALUE,
  'a value with a parenthesis': `DB_PASSWORD=aB3(${VALUE}`,
  'a value with a colon and digits': `DB_PASSWORD=${VALUE}:5432/x`,
  'a Basic header': `Authorization: Basic ${VALUE}==`,
};

for (const [name, text] of Object.entries(FORMS)) {
  test(`M-048.AC-06: ${name} is [redacted] in the files and the list`, () => {
    const root = reviewProject();
    saved(root, SECURITY, review([{ ...PATH_READ, description: `the source holds ${text} in clear text` }]));
    const holds = Object.entries(tree(join(root, RESULTS))).filter(([, file]) => file.includes(VALUE)).map(([path]) => path);
    if (kind(listed(root), 'finding').some((line) => line.includes(VALUE))) holds.push('result list');
    assert.deepEqual(holds, []);
  });
}

// The next usual forms, each one as a text of an agent.
const V = VALUE;
const LETTERS = V.replace(/\d/g, 'x');
const MORE = [
  // The six forms in other clothes.
  `process.env.JWT_SECRET || \`${V}\``, `process.env.JWT_SECRET ||\n  "${V}"`, `os.environ.get("SECRET_KEY") or "${V}"`, `$secret = getenv('SECRET') ?: '${V}';`,
  `JWT_SECRET ||= "${V}"`, `jwtSecret ??= "${V}"`, `:password => "${V}"`, `"password" => \\"${V}\\"`, `DB_PASSWORD: \${DB_PASSWORD:-${V}}`, `\${DB_PASSWORD:-${V}}`,
  `password: $${V}`, `password: aB3(x)${V}`, `password: getX(${V})`, `password: (${V}`, `DB_PASSWORD=${V}:5432`, `DB_PASSWORD=${LETTERS}(x`, `DB_PASSWORD=$${LETTERS}`, `password: process.${V}`,
  `Authorization: Basic ${LETTERS}`, `-H "Authorization: Basic ${V}"`, `Authorization: Token ${V}`, `Authorization: ${V}`, `{ Authorization: '${V}' }`,
  // Other assignments and quotes.
  `password := "${V}"`, `password := ${V}`, `TOKEN ?= ${V}`, `token += "${V}"`, `export API_TOKEN=${V}`, `export API_TOKEN='${V}'`, `password: '${V}'`, `{"password":"${V}"}`,
  `config["password"] = "${V}"`, `$config['password'] = '${V}';`, `process.env['JWT_SECRET'] = '${V}`, `SECRET_KEY = b"${V}"`, `DB_PASSWORD=$'${V}'`, `password = """${V}"""`,
  `password = "two words ${V}"`, `password = "ab\\"${V}"`, `password = "ab'${V}"`, `DB_PASSWORD=ab'${V}`, `password = "${LETTERS}"`,
  `const password: string = "${V}"`, `const SECRET: &str = "${V}";`, `var token string = "${V}"`, `password?: '${V}'`, `if (token === "${V}")`, `if (token !== '${V}')`,
  `const secret = live ? key : "${V}"`, `const secret = live ? "${V}" : key`, `password: hash("${V}")`, `SECRET = Buffer.from('${V}', 'hex')`,
  `os.getenv("SECRET_KEY", "${V}")`, `define('DB_PASSWORD', '${V}');`, `ENV.fetch('SECRET', '${V}')`,
  `apiKeys: ["${V}", "${V}"]`, `process.env.TOKEN || "${LETTERS}" || "${V}"`,
  // Pairs of a name and a value, options, and text.
  `- name: DB_PASSWORD\n  value: ${V}`, `- name: DB_PASSWORD\n  value: "${V}"`, `{"name":"DB_PASSWORD","value":"${V}"}`, `<add key="ApiKey" value="${V}"/>`, `<password>${V}</password>`,
  `shop login --password ${V}`, `shop login --api-key "${V}"`, `shop --token=${V}`, `curl -u admin:${V} x`, `ENV DB_PASSWORD ${V}`, `#define API_KEY "${V}"`, `CREATE USER a WITH PASSWORD '${V}'`,
  `-H "X-Api-Key: ${V}"`, `/x?token=${V}&a=1`, `the password "${V}" is in the source`, `the password is \`${V}\``, `the hardcoded password ${V} is here`, `machine a login b password ${V}`, `password => ${V}`, `user.setPassword("${V}")`, `/x?next=password%3D${V}`,
  // More names, and URLs.
  `DB_PASS=${V}`, `dbPass: '${V}'`, `Server=a;Pwd=${V};`, `ENCRYPTION_KEY=${V}`, `passphrase: ${V}`,
  `https://${V}@example.com/x`, `postgres://user:ab/${V}@db/0`, `postgres://user:ab@${V}@db/0`, `redis://:ab/${V}@db/0`,
];

test('M-048.AC-06: each other usual form of a credential is [redacted]', () => {
  const held = [V, LETTERS];
  assert.deepEqual(MORE.filter((text) => held.some((value) => cleanLines(text).includes(value)) || !cleanLines(text).includes('[redacted]')), []);
  // A text is cleaned again when it is printed.
  assert.deepEqual(MORE.filter((text) => cleanLines(cleanLines(text)) !== cleanLines(text)), []);
});

test('M-048.AC-06: a long value is [redacted] to its end', () => {
  assert.equal(cleanLines(`password: ${V.repeat(400)} is long`), 'password: [redacted] is long');
});

test('M-048.AC-06: code, places, and variables beside a credential name stay readable', () => {
  const texts = [
    'password: string', 'const password: string = read()', 'process.env.JWT_SECRET', 'const JWT_SECRET = process.env.JWT_SECRET;', 'const API_KEY = process.env.API_KEY_2 || ""', 'TOKEN=${process.env.API_KEY_2}',
    'API_KEY: ${{ secrets.API_KEY_2 }}', 'API_KEY: ${{secrets.API_KEY_2}}', 'token = getToken()', 'token = getToken();', 'TOKEN = vault.readToken2(config, name)', 'const token = req.headers.get("x-auth-token")',
    'DB_PASSWORD=$TOKEN', 'DB_PASSWORD=$DB_PASSWORD', 'DB_PASSWORD=${DB_PASSWORD}', 'DB_PASSWORD=$DB_PASSWORD_2', 'TOKEN=$(openssl rand -hex 32)',
    'the token: src/token.ts:42 is public', 'the token (src/token.ts:42) is public', 'DB_PASSWORD: src/i-010/config.ts:31-35, then', 'the token: `src/token.ts:42`', 'src/token.ts:42 "verify(token)" takes any user1234',
    'the secret-in-file class: src/config2.ts:3 is tracked', 'if (token === expected2) return', 'if (!token) return "missing"', 'token => verify2(token)', 'a Basic authentication header', 'a Bearer authentication header',
    'the token of the session is read at src/serve.ts:5 "join(root, url2)"', 'http://localhost:3000/a@b', 'the pass: 12 of 14 tests', 'git@example.com:shop/web2.git', 'bypass: src/serve.ts:5', 'the token of 1a2b3c4 is older', 'the token M-048.AC-06 names', 'the token readToken2 returns', 'the token src/token.ts:42 names', 'validateToken("session")',
  ];
  assert.deepEqual(texts.map((text) => cleanLines(text)), texts);
});

test('M-048.AC-06: many starts of each form with no end cost no quadratic time', () => {
  const starts = ['token', 'token ', 'token=', 'token = a ? b : ', 'token: a ', 'token="', "token='a ", 'token || ', 'TOKEN=a(', 'token=$A', 'token=a.', 'token=a/', 'token=a(b,', 'token", ', 'token" value', 'token>', '--token ', '-', '-u a:', 'ENV token ', 'Basic ', 'Authorization: ', 'a://', 'a://a:', 'a', '1a', '"', '\\', ' '];
  // One start, then a long text in which a part of the pattern can end at many places.
  const long = { 'token=a(': 'b,', 'token = a ? ': 'b ', 'token=a': '.a', 'token=$': 'A', 'token=': 'a1b.', 'token="': 'a\\', 'token: ["': '", "', 'token || ': 'or ', '-token': 'token-', 'token: ': '"a ' };
  for (const [start, part] of Object.entries(long)) starts.push(`${start}${part.repeat(300)} \n`);
  for (const start of starts) {
    const text = start.repeat(Math.ceil(400_000 / start.length));
    const at = Date.now();
    cleanLines(text);
    assert.ok(Date.now() - at < 15_000, `${JSON.stringify(start.slice(0, 40))}: ${Date.now() - at} ms`);
  }
});
