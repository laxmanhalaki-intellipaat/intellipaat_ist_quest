export type TokenKind =
  | 'plain'
  | 'keyword'
  | 'function'
  | 'number'
  | 'string'
  | 'comment';
export type Token = { text: string; kind: TokenKind };

const KEYWORDS = new Set([
  'False',
  'None',
  'True',
  'and',
  'as',
  'assert',
  'async',
  'await',
  'break',
  'class',
  'continue',
  'def',
  'del',
  'elif',
  'else',
  'except',
  'finally',
  'for',
  'from',
  'global',
  'if',
  'import',
  'in',
  'is',
  'lambda',
  'nonlocal',
  'not',
  'or',
  'pass',
  'raise',
  'return',
  'try',
  'while',
  'with',
  'yield',
]);

// comment | triple / single-line strings (unterminated ok) | number | identifier
const TOKEN =
  /(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_]\w*)/g;

/** Tiny Python highlighter: keywords, called/defined names, numbers, strings, comments. */
export function tokenizePython(code: string): Token[] {
  const out: Token[] = [];
  const push = (text: string, kind: TokenKind) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last && last.kind === kind) last.text += text;
    else out.push({ text, kind });
  };
  let at = 0;
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index ?? 0;
    push(code.slice(at, i), 'plain');
    const [text, comment, str, num, ident] = m;
    if (comment) push(text, 'comment');
    else if (str) push(text, 'string');
    else if (num) push(text, 'number');
    else if (ident) {
      const kind = KEYWORDS.has(ident)
        ? 'keyword'
        : /^\s*\(/.test(code.slice(i + text.length))
        ? 'function'
        : 'plain';
      push(text, kind);
    }
    at = i + text.length;
  }
  push(code.slice(at), 'plain');
  return out;
}

const INDENT = '    ';

/**
 * If `next` is `prev` with a single newline typed, carry the previous line's
 * indent over (one level deeper after a trailing ':'). Returns null otherwise.
 */
export function autoIndent(
  prev: string,
  next: string,
): { text: string; cursor: number } | null {
  if (next.length !== prev.length + 1) return null;
  let i = 0;
  while (i < prev.length && prev[i] === next[i]) i++;
  if (next[i] !== '\n' || next.slice(i + 1) !== prev.slice(i)) return null;
  const lineStart = prev.lastIndexOf('\n', i - 1) + 1;
  const line = prev.slice(lineStart, i);
  let indent = /^[ \t]*/.exec(line)?.[0] ?? '';
  if (/:\s*$/.test(line)) indent += INDENT;
  if (!indent) return null;
  return {
    text: next.slice(0, i + 1) + indent + next.slice(i + 1),
    cursor: i + 1 + indent.length,
  };
}

/** Replace the selection with `insert` (Tab key = 4 spaces). */
export function insertAt(
  code: string,
  sel: { start: number; end: number },
  insert: string,
) {
  const text = code.slice(0, sel.start) + insert + code.slice(sel.end);
  return { text, cursor: sel.start + insert.length };
}

export const TAB = INDENT;
