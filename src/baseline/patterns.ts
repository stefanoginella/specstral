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
const SQL = String.raw`(?:SELECT\s[^'"\x60]{0,300}?\sFROM|INSERT\s{1,10}INTO|UPDATE\s{1,10}\S{1,100}\s{1,10}SET|DELETE\s{1,10}FROM)\b`;
// Each repetition is bounded, so a pattern runs in linear time on a long line (M-016 F-51).
const ARGS = String.raw`[^)]{0,500}`;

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
  { class: 'credential-assignment', stack: 'any', regex: /(?:api[_-]?key|secret|token|passw(?:or)?d|access[_-]?key|private[_-]?key)\w{0,40}['"]?\s{0,10}[:=]\s{0,10}['"][^'"\s]{8,500}['"]/i },
  { class: 'connection-string-password', stack: 'any', regex: /\b[a-z][a-z0-9+.-]{0,30}:\/\/[^\s:@/'"]{1,200}:[^\s@/'"]{1,200}@/i },
  // Injection.
  { class: 'sql-concat', stack: 'any', regex: new RegExp(String.raw`(['"\x60])\s{0,20}${SQL}[^'"\x60]{0,500}\1\s{0,20}\+|\x60[^\x60]{0,500}?${SQL}[^\x60]{0,500}\$\{`, 'i') },
  { class: 'sql-format', stack: 'any', regex: new RegExp(String.raw`\bf['"]\s{0,20}${SQL}[^'"]{0,500}\{|['"]\s{0,20}${SQL}[^'"]{0,500}['"]\s{0,20}(?:%\s{0,20}[\w(]|\.format\()`, 'i') },
  { class: 'nosql-injection', stack: 'js', regex: new RegExp(String.raw`\$where\b|\.(?:find|findOne|findOneAndUpdate|updateOne|updateMany|deleteOne|deleteMany|where)\s*\(\s*${INPUT}`) },
  { class: 'shell-interpolation', stack: 'js', regex: /\b(?:exec|execSync)\s*\(\s*(?:`[^`]{0,500}\$\{|['"][^'"]{0,500}['"]\s*\+)|\b(?:spawn|spawnSync|execFile|execFileSync)\s*\([^)]{0,500}\bshell\s*:\s*true/ },
  { class: 'shell-command', stack: 'any', regex: /\bos\.system\s*\(|\bsubprocess\.\w{1,40}\([^)]{0,500}\bshell\s*=\s*True|\b(?:shell_exec|passthru|popen)\s*\(|Runtime\.getRuntime\(\)\.exec\s*\(/ },
  { class: 'dynamic-code', stack: 'any', regex: /(?<![\w.])eval\s*\(|\bnew\s+Function\s*\(/ },
  { class: 'string-timer', stack: 'js', regex: /\bset(?:Timeout|Interval)\s*\(\s*['"`]/ },
  { class: 'regex-from-input', stack: 'js', regex: new RegExp(String.raw`\bnew\s+RegExp\s*\(${ARGS}${INPUT}`) },
  { class: 'unsafe-deserialize', stack: 'any', regex: /\bpickle\.loads?\s*\(|\byaml\.load\s*\((?![^)]{0,500}SafeLoader)|\bunserialize\s*\(|\bnode-serialize\b|\bMarshal\.load\s*\(|\bObjectInputStream\b/ },
  { class: 'prototype-pollution', stack: 'js', regex: new RegExp(String.raw`\[\s*['"]__proto__['"]\s*\]|\b(?:merge|deepmerge|extend|defaultsDeep)\s*\(${ARGS}${INPUT}`) },
  // HTML sinks.
  { class: 'html-sink', stack: 'js', regex: /\.(?:innerHTML|outerHTML)\s*\+?=(?!=)|\binsertAdjacentHTML\s*\(|\bdocument\.write(?:ln)?\s*\(/ },
  { class: 'raw-html-render', stack: 'any', regex: /\bdangerouslySetInnerHTML\b|\bv-html\s*=|\{@html\s|\{\{\{[^}]|<%-|\|\s*safe\b|\bmark_safe\s*\(/ },
  // A request that reaches the network, the file system, or a redirect.
  { class: 'request-url-fetch', stack: 'js', regex: new RegExp(String.raw`\b(?:fetch|axios(?:\.(?:get|post|put|patch|delete|request))?|got|https?\.(?:get|request))\s*\(\s*[^,)]{0,500}${INPUT}`) },
  { class: 'open-redirect', stack: 'js', regex: new RegExp(String.raw`\b(?:res|reply|ctx|response)\.redirect\s*\(${ARGS}${INPUT}|\b(?:window\.)?location(?:\.href)?\s*=\s*[^;]{0,500}\b(?:location\.search|searchParams|URLSearchParams)\b`) },
  { class: 'path-traversal', stack: 'js', regex: new RegExp(String.raw`\b(?:readFile|readFileSync|createReadStream|writeFile|writeFileSync|createWriteStream|unlink|unlinkSync|rm|rmSync|sendFile|download)\s*\(${ARGS}${INPUT}|\bpath\.(?:join|resolve)\s*\(${ARGS}${INPUT}`) },
  { class: 'mass-assignment', stack: 'js', regex: new RegExp(String.raw`\.(?:create|insert|update|save|build|upsert)\w*\s*\(\s*${INPUT}\s*\)`) },
  // Checks that are off.
  { class: 'cors-wildcard', stack: 'any', regex: /Access-Control-Allow-Origin['"]?\s*[,:]\s*['"]\*['"]|\borigin\s*:\s*(?:['"]\*['"]|true\b)|\bcors\(\s*\)/i },
  { class: 'jwt-unverified', stack: 'js', regex: /\bjwt\.decode\s*\(|\bjwtDecode\s*\(|\bignoreExpiration\s*:\s*true/ },
  { class: 'jwt-alg-none', stack: 'any', regex: /\balg(?:orithms?)?['"]?\s*[:=]\s*\[?\s*['"]none['"]/i },
  { class: 'auth-bypass-marker', stack: 'any', regex: /\b(?:skip|bypass|disable|no)[_-]?auth\w{0,40}\b|\bauth(?:entication|orization)?(?:Required|Enabled)?\s{0,10}[:=]\s{0,10}false\b|\b(?:TODO|FIXME|HACK|XXX)\b.{0,200}?\b(?:auth|permission|access check|security)/i },
  { class: 'tls-verify-off', stack: 'any', regex: /\brejectUnauthorized\s*:\s*false|\bNODE_TLS_REJECT_UNAUTHORIZED\b\s*[:=]?\s*['"]?0|\bverify\s*=\s*False\b|\bInsecureSkipVerify\s*:\s*true|\bstrictSSL\s*:\s*false/ },
  { class: 'weak-hash', stack: 'any', regex: /\bcreateHash\s*\(\s*['"](?:md5|sha1)['"]|\bhashlib\.(?:md5|sha1)\s*\(|\bMD5\.Create\s*\(/i },
  { class: 'insecure-random', stack: 'js', regex: /(?:token|secret|password|nonce|salt|otp|session)\w{0,40}\s{0,10}[:=][^;\n]{0,200}\bMath\.random\s*\(/i },
  { class: 'cookie-flags-off', stack: 'js', regex: /\bhttpOnly\s*:\s*false|\bsecure\s*:\s*false|\bsameSite\s*:\s*['"]?none\b/i },
  { class: 'debug-enabled', stack: 'any', regex: /\bDEBUG\s*=\s*True\b|\bapp\.run\([^)]{0,500}\bdebug\s*=\s*True/ },
  // The signals of the AI-built-app checklist (.specstral/architecture/ai-checklist.md ## Scan hit
  // classes): a public env name that holds a credential, an LLM or paid-API call, a BaaS client call.
  { class: 'public-env-secret', stack: 'any', regex: /\b(?:NEXT_PUBLIC_|NUXT_PUBLIC_|VITE_|EXPO_PUBLIC_|PUBLIC_|REACT_APP_|GATSBY_)[A-Z0-9_]{0,80}?(?:KEY|SECRET|TOKEN|SERVICE_ROLE)[A-Z0-9_]{0,80}\b/ },
  {
    class: 'paid-api-call',
    stack: 'any',
    regex: /\bnew\s+(?:OpenAI|AzureOpenAI|Anthropic|GoogleGenerativeAI|GoogleGenAI|Stripe|Resend|Twilio|Mailgun)\s*\(|\b(?:openai|anthropic)\.(?:Async)?(?:OpenAI|Anthropic)\s*\(|\.(?:chat\.completions|completions|responses|messages|embeddings|images)\.(?:create|generate|stream)\s*\(|\b(?:generateContent|generateContentStream|generateText|streamText|generateObject|streamObject)\s*\(|\bgenai\.(?:GenerativeModel|Client)\s*\(|\bstripe\.\w{1,40}\.create\s*\(|\btwilio\s*\(|\bresend\.[Ee]mails\.send\s*\(|\b(?:sgMail|sendgrid)\.send\s*\(|\bmailgun\.\w{1,40}\.create\s*\(|\bpostmark\.\w{1,40}\s*\(/,
  },
  {
    class: 'baas-client',
    stack: 'any',
    regex: /\bcreate(?:Browser|Server)Client\s*\(|\bcreate_?[cC]lient\s*\([^)]{0,500}(?:supabase|SUPABASE)|\bsupabase\s*\.\s*(?:from|rpc|storage|auth)\b|\binitializeApp\s*\(|\bget(?:Firestore|Database)\s*\(|\bfirebase\.(?:firestore|database)\s*\(|\bnew\s+(?:PocketBase|ConvexReactClient|ConvexHttpClient|ConvexClient|Databases)\s*\(|\.setEndpoint\s*\(/,
  },
];

// The credential classes: their matches in stored agent text become `[redacted]` (M-016 D-30).
const CREDENTIALS = ['aws-access-key', 'private-key', 'github-token', 'slack-token', 'stripe-key', 'google-api-key', 'ai-api-key', 'jwt-literal', 'credential-assignment', 'connection-string-password'];
const REDACT = PATTERNS.filter((p) => CREDENTIALS.includes(p.class)).map((p) => new RegExp(p.regex.source, `${p.regex.flags}g`));

export function redact(text: string, by = (_found: string) => '[redacted]'): string {
  return REDACT.reduce((out, regex) => out.replace(regex, (found) => by(found)), text);
}

// The part of a line that a pattern sees at once: a longer line is read in windows that overlap,
// so a minified file costs linear time (M-016 F-51).
const WINDOW = 2000;
const STEP = 1500;

function windows(line: string): string[] {
  if (line.length <= WINDOW) return [line];
  const out: string[] = [];
  for (let at = 0; at < line.length; at += STEP) {
    out.push(line.slice(at, at + WINDOW));
    if (at + WINDOW >= line.length) break;
  }
  return out;
}

// The hits of one text: per class, the line numbers in order. The classes in table order.
export function scanText(path: string, text: string): Map<string, number[]> {
  const js = JS.test(path);
  const patterns = PATTERNS.filter((p) => p.stack === 'any' || js);
  const hits = new Map<string, number[]>();
  text.split('\n').forEach((line, i) => {
    const parts = windows(line);
    for (const p of patterns) {
      if (!parts.some((part) => p.regex.test(part))) continue;
      const lines = hits.get(p.class) ?? [];
      lines.push(i + 1);
      hits.set(p.class, lines);
    }
  });
  return new Map(PATTERNS.filter((p) => hits.has(p.class)).map((p) => [p.class, hits.get(p.class)!]));
}
