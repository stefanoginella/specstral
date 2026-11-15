// The custom properties of the `:root` blocks of a stylesheet, for the mockup-tokens rule of
// `check` (.specstral/architecture/cli.md ## CLI). Key: the enclosing at-rules and the selector, then the property name,
// so the light and dark blocks keep their own values. Values have their whitespace collapsed.
export interface Token {
  scope: string;
  name: string;
  value: string;
}

export function rootTokens(css: string): Map<string, Token> {
  const tokens = new Map<string, Token>();
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const context: string[] = [];
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '{') {
      const prelude = collapse(text.slice(start, i).split(';').at(-1) ?? '');
      context.push(prelude);
      start = i + 1;
    } else if (char === '}') {
      const selector = context.pop() ?? '';
      if (/^:root\b/.test(selector)) {
        const scope = [...context, selector].join(' ');
        for (const declaration of text.slice(start, i).split(';')) {
          const match = /^\s*(--[\w-]+)\s*:([\s\S]*)$/.exec(declaration);
          if (match) tokens.set(`${scope} ${match[1]}`, { scope, name: match[1] ?? '', value: collapse(match[2] ?? '') });
        }
      }
      start = i + 1;
    } else if (char === ';' && context.length === 0) {
      start = i + 1;
    }
  }
  return tokens;
}

// The `<style>` contents of an HTML file, joined.
export function styleBlocks(html: string): string {
  return [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
}

function collapse(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}
