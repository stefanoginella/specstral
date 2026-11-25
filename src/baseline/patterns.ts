// The candidate patterns of a baseline scan (.specstral/architecture/baseline-review.md ## Verb,
// M-016 D-06): one regex per class, JS/TS first, plus language-neutral ones. A hit gives only its
// class and line numbers: it orders the units and is a hint in a lens brief, never a coverage mark.
// No matched text leaves this module.

export type Stack = 'js' | 'any';

export interface Pattern {
  class: string;
  stack: Stack;
  regex: RegExp;
}

// The extensions of the `js` stack.
const JS = /\.(?:[cm]?[jt]sx?|vue|svelte|astro)$/i;

// A value that comes from the request.
const INPUT = String.raw`\b(?:req|request|ctx(?:\.request)?|event)\.(?:query|body|params|headers|url|search)\b`;
const SQL = String.raw`(?:SELECT\s[^'"\x60]*?\sFROM|INSERT\s+INTO|UPDATE\s+\S+\s+SET|DELETE\s+FROM)\b`;

export const PATTERNS: readonly Pattern[] = [
  // Hardcoded credentials, by their known prefixes.
  { class: 'aws-access-key', stack: 'any', regex: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/ },
  { class: 'private-key', stack: 'any', regex: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
  { class: 'github-token', stack: 'any', regex: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{22,})/ },
  { class: 'slack-token', stack: 'any', regex: /\bxox[abprs]-[A-Za-z0-9-]{10,}/ },
  { class: 'stripe-key', stack: 'any', regex: /\b[rs]k_(?:live|test)_[A-Za-z0-9]{16,}/ },
  { class: 'google-api-key', stack: 'any', regex: /\bAIza[0-9A-Za-z_-]{35}/ },
  { class: 'ai-api-key', stack: 'any', regex: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{32,}/ },
  { class: 'jwt-literal', stack: 'any', regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { class: 'credential-assignment', stack: 'any', regex: /(?:api[_-]?key|secret|token|passw(?:or)?d|access[_-]?key|private[_-]?key)\w*['"]?\s*[:=]\s*['"][^'"\s]{8,}['"]/i },
  { class: 'connection-string-password', stack: 'any', regex: /\b[a-z][a-z0-9+.-]*:\/\/[^\s:@/'"]+:[^\s@/'"]+@/i },
  // Injection.
  { class: 'sql-concat', stack: 'any', regex: new RegExp(String.raw`(['"\x60])\s*${SQL}[^'"\x60]*\1\s*\+|\x60[^\x60]*${SQL}[^\x60]*\$\{`, 'i') },
  { class: 'sql-format', stack: 'any', regex: new RegExp(String.raw`\bf['"]\s*${SQL}[^'"]*\{|['"]\s*${SQL}[^'"]*['"]\s*(?:%\s*[\w(]|\.format\()`, 'i') },
  { class: 'nosql-injection', stack: 'js', regex: new RegExp(String.raw`\$where\b|\.(?:find|findOne|findOneAndUpdate|updateOne|updateMany|deleteOne|deleteMany|where)\s*\(\s*${INPUT}`) },
  { class: 'shell-interpolation', stack: 'js', regex: /\b(?:exec|execSync)\s*\(\s*(?:`[^`]*\$\{|['"][^'"]*['"]\s*\+)|\b(?:spawn|spawnSync|execFile|execFileSync)\s*\([^)]*\bshell\s*:\s*true/ },
  { class: 'shell-command', stack: 'any', regex: /\bos\.system\s*\(|\bsubprocess\.\w+\([^)]*\bshell\s*=\s*True|\b(?:shell_exec|passthru|popen)\s*\(|Runtime\.getRuntime\(\)\.exec\s*\(/ },
  { class: 'dynamic-code', stack: 'any', regex: /(?<![\w.])eval\s*\(|\bnew\s+Function\s*\(/ },
  { class: 'string-timer', stack: 'js', regex: /\bset(?:Timeout|Interval)\s*\(\s*['"`]/ },
  { class: 'regex-from-input', stack: 'js', regex: new RegExp(String.raw`\bnew\s+RegExp\s*\([^)]*${INPUT}`) },
  { class: 'unsafe-deserialize', stack: 'any', regex: /\bpickle\.loads?\s*\(|\byaml\.load\s*\((?![^)]*SafeLoader)|\bunserialize\s*\(|\bnode-serialize\b|\bMarshal\.load\s*\(|\bObjectInputStream\b/ },
  { class: 'prototype-pollution', stack: 'js', regex: new RegExp(String.raw`\[\s*['"]__proto__['"]\s*\]|\b(?:merge|deepmerge|extend|defaultsDeep)\s*\([^)]*${INPUT}`) },
  // HTML sinks.
  { class: 'html-sink', stack: 'js', regex: /\.(?:innerHTML|outerHTML)\s*\+?=(?!=)|\binsertAdjacentHTML\s*\(|\bdocument\.write(?:ln)?\s*\(/ },
  { class: 'raw-html-render', stack: 'any', regex: /\bdangerouslySetInnerHTML\b|\bv-html\s*=|\{@html\s|\{\{\{[^}]|<%-|\|\s*safe\b|\bmark_safe\s*\(/ },
  // A request that reaches the network, the file system, or a redirect.
  { class: 'request-url-fetch', stack: 'js', regex: new RegExp(String.raw`\b(?:fetch|axios(?:\.(?:get|post|put|patch|delete|request))?|got|https?\.(?:get|request))\s*\(\s*[^,)]*${INPUT}`) },
  { class: 'open-redirect', stack: 'js', regex: new RegExp(String.raw`\b(?:res|reply|ctx|response)\.redirect\s*\([^)]*${INPUT}|\b(?:window\.)?location(?:\.href)?\s*=\s*[^;]*\b(?:location\.search|searchParams|URLSearchParams)\b`) },
  { class: 'path-traversal', stack: 'js', regex: new RegExp(String.raw`\b(?:readFile|readFileSync|createReadStream|writeFile|writeFileSync|createWriteStream|unlink|unlinkSync|rm|rmSync|sendFile|download)\s*\([^)]*${INPUT}|\bpath\.(?:join|resolve)\s*\([^)]*${INPUT}`) },
  { class: 'mass-assignment', stack: 'js', regex: new RegExp(String.raw`\.(?:create|insert|update|save|build|upsert)\w*\s*\(\s*${INPUT}\s*\)`) },
  // Checks that are off.
  { class: 'cors-wildcard', stack: 'any', regex: /Access-Control-Allow-Origin['"]?\s*[,:]\s*['"]\*['"]|\borigin\s*:\s*(?:['"]\*['"]|true\b)|\bcors\(\s*\)/i },
  { class: 'jwt-unverified', stack: 'js', regex: /\bjwt\.decode\s*\(|\bjwtDecode\s*\(|\bignoreExpiration\s*:\s*true/ },
  { class: 'jwt-alg-none', stack: 'any', regex: /\balg(?:orithms?)?['"]?\s*[:=]\s*\[?\s*['"]none['"]/i },
  { class: 'auth-bypass-marker', stack: 'any', regex: /\b(?:skip|bypass|disable|no)[_-]?auth\w*\b|\bauth(?:entication|orization)?(?:Required|Enabled)?\s*[:=]\s*false\b|\b(?:TODO|FIXME|HACK|XXX)\b.*\b(?:auth|permission|access check|security)/i },
  { class: 'tls-verify-off', stack: 'any', regex: /\brejectUnauthorized\s*:\s*false|\bNODE_TLS_REJECT_UNAUTHORIZED\b\s*[:=]?\s*['"]?0|\bverify\s*=\s*False\b|\bInsecureSkipVerify\s*:\s*true|\bstrictSSL\s*:\s*false/ },
  { class: 'weak-hash', stack: 'any', regex: /\bcreateHash\s*\(\s*['"](?:md5|sha1)['"]|\bhashlib\.(?:md5|sha1)\s*\(|\bMD5\.Create\s*\(/i },
  { class: 'insecure-random', stack: 'js', regex: /(?:token|secret|password|nonce|salt|otp|session)\w*\s*[:=][^;\n]*\bMath\.random\s*\(/i },
  { class: 'cookie-flags-off', stack: 'js', regex: /\bhttpOnly\s*:\s*false|\bsecure\s*:\s*false|\bsameSite\s*:\s*['"]?none\b/i },
  { class: 'debug-enabled', stack: 'any', regex: /\bDEBUG\s*=\s*True\b|\bapp\.run\([^)]*\bdebug\s*=\s*True/ },
];

// The credential classes: their matches in stored agent text become `[redacted]` (M-016 D-30).
const CREDENTIALS = ['aws-access-key', 'private-key', 'github-token', 'slack-token', 'stripe-key', 'google-api-key', 'ai-api-key', 'jwt-literal', 'credential-assignment', 'connection-string-password'];
const REDACT = PATTERNS.filter((p) => CREDENTIALS.includes(p.class)).map((p) => new RegExp(p.regex.source, `${p.regex.flags}g`));

export function redact(text: string): string {
  return REDACT.reduce((out, regex) => out.replace(regex, '[redacted]'), text);
}

// The hits of one text: per class, the line numbers in order. The classes in table order.
export function scanText(path: string, text: string): Map<string, number[]> {
  const js = JS.test(path);
  const patterns = PATTERNS.filter((p) => p.stack === 'any' || js);
  const hits = new Map<string, number[]>();
  text.split('\n').forEach((line, i) => {
    for (const p of patterns) {
      if (!p.regex.test(line)) continue;
      const lines = hits.get(p.class) ?? [];
      lines.push(i + 1);
      hits.set(p.class, lines);
    }
  });
  return new Map(PATTERNS.filter((p) => hits.has(p.class)).map((p) => [p.class, hits.get(p.class)!]));
}
