/** Identifier conversions and checks shared by all code generators. */

export const IDENTIFIER = /^[A-Za-z][A-Za-z0-9]*$/;

/** "pairSum" -> "pair_sum", "getHTTPCode" -> "get_http_code", "LRUCache" -> "lru_cache". */
export function toSnakeCase(name: string): string {
  let out = '';
  for (let i = 0; i < name.length; i++) {
    const c = name[i]!;
    const prev = name[i - 1];
    const next = name[i + 1];
    const isUpper = c >= 'A' && c <= 'Z';
    if (isUpper && i > 0) {
      const prevLowerOrDigit = prev !== undefined && /[a-z0-9]/.test(prev);
      const prevUpperNextLower = prev !== undefined && /[A-Z]/.test(prev) && next !== undefined && /[a-z]/.test(next);
      if (prevLowerOrDigit || prevUpperNextLower) out += '_';
    }
    out += c.toLowerCase();
  }
  return out;
}

/**
 * Prefix for C functions of a design class:
 * "MinStack" -> "minStack", "LRUCache" -> "lruCache", "Trie" -> "trie".
 */
export function cDesignPrefix(className: string): string {
  const m = /^([A-Z]+)(.*)$/.exec(className);
  if (!m) return className;
  const caps = m[1]!;
  const rest = m[2]!;
  if (caps.length > 1 && /^[a-z]/.test(rest)) {
    // keep the last capital: it starts the next word ("LRUCache" -> "lru" + "Cache")
    return caps.slice(0, -1).toLowerCase() + caps.slice(-1) + rest;
  }
  return caps.toLowerCase() + rest;
}

export function capitalize(s: string): string {
  return s.length === 0 ? s : s[0]!.toUpperCase() + s.slice(1);
}

const PYTHON_KEYWORDS = [
  'False', 'None', 'True', 'and', 'as', 'assert', 'async', 'await', 'break', 'class', 'continue', 'def', 'del',
  'elif', 'else', 'except', 'finally', 'for', 'from', 'global', 'if', 'import', 'in', 'is', 'lambda', 'nonlocal',
  'not', 'or', 'pass', 'raise', 'return', 'try', 'while', 'with', 'yield', 'self', 'match', 'case', 'type',
];
const RUST_KEYWORDS = [
  'as', 'async', 'await', 'break', 'const', 'continue', 'crate', 'dyn', 'else', 'enum', 'extern', 'false', 'fn',
  'for', 'if', 'impl', 'in', 'let', 'loop', 'match', 'mod', 'move', 'mut', 'pub', 'ref', 'return', 'self', 'Self',
  'static', 'struct', 'super', 'trait', 'true', 'type', 'unsafe', 'use', 'where', 'while', 'abstract', 'become',
  'box', 'do', 'final', 'macro', 'override', 'priv', 'typeof', 'unsized', 'virtual', 'yield', 'try', 'gen',
];
const C_KEYWORDS = [
  'auto', 'break', 'case', 'char', 'const', 'continue', 'default', 'do', 'double', 'else', 'enum', 'extern',
  'float', 'for', 'goto', 'if', 'inline', 'int', 'long', 'register', 'restrict', 'return', 'short', 'signed',
  'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'unsigned', 'void', 'volatile', 'while', 'bool',
  'true', 'false', 'alignas', 'alignof', 'nullptr', 'static_assert', 'thread_local', 'typeof', 'NULL', 'main',
];
/** Names the harnesses or preludes already use. */
const RESERVED = ['Solution', 'ListNode', 'TreeNode', 'List', 'Optional', 'obj', 'free', 'malloc', 'new'];

const FORBIDDEN = new Set([...PYTHON_KEYWORDS, ...RUST_KEYWORDS, ...C_KEYWORDS, ...RESERVED]);

/** Returns an error message when `name` can't be used as an identifier in all three languages. */
export function checkIdentifier(name: string, what: string, opts: { snakeCaseInRust?: boolean } = {}): string | null {
  if (!IDENTIFIER.test(name)) return `${what} "${name}" must match ${IDENTIFIER} (letters and digits, starting with a letter)`;
  const snake = opts.snakeCaseInRust ?? true;
  if (FORBIDDEN.has(name) || (snake && FORBIDDEN.has(toSnakeCase(name)))) {
    return `${what} "${name}" is a reserved word in Python, Rust or C`;
  }
  if (/^bb/i.test(name)) return `${what} "${name}" must not start with "bb" (reserved for the test harness)`;
  if (/Size$|ColSize$/.test(name)) return `${what} "${name}" must not end with "Size" (clashes with C size parameters)`;
  return null;
}
