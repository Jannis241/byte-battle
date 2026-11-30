/**
 * Static analysis of a solution for the coach. It finds loops and what they iterate over,
 * hidden linear work inside loops (searching a list, copying, sorting), helper calls,
 * recursion and memoization, and estimates the time complexity from that.
 *
 * It works on the source text with a small tokenizer instead of a full parser, so every
 * result is an estimate. The heuristics are calibrated on the reference and brute-force
 * solutions of all problems (tests/coach.test.ts).
 */

import type { Lang } from '../lang';
import { toSnakeCase } from '../naming';
import type { Signature } from '../signature';
import { type Cost, O1, OEXP, OLOG, ON, ONLOGN, compareCost, costLabel, maxCost, mulCost, polyCost } from './cost';

export interface Step {
  /** 1-based line in the solution. */
  line: number;
  text: string;
}

export type RecursionKind = 'none' | 'traversal' | 'memo' | 'linear' | 'halving' | 'divide' | 'unionfind' | 'exponential';

export interface ScanResult {
  /** Estimated time of one call of the entry point (worst method for design problems). */
  cost: Cost | null;
  /** What makes it this expensive, from the outermost loop inwards. */
  path: Step[];
  /** The estimate depends on a number parameter (like k) that may be much smaller than n. */
  uncertain: boolean;
  features: {
    hashing: boolean;
    sorting: boolean;
    heap: boolean;
    binarySearch: boolean;
    twoPointers: boolean;
    stack: boolean;
    recursion: RecursionKind;
    /** A linear search, copy or shift inside a loop (the most common hidden cost). */
    hiddenLinear: Step | null;
    popFront: Step | null;
  };
}

// ---------------------------------------------------------------------------
// Removing comments and string contents (line structure stays intact)
// ---------------------------------------------------------------------------

function stripPython(code: string): string {
  let out = '';
  let i = 0;
  while (i < code.length) {
    const c = code[i]!;
    if (c === '#') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (c === '"' || c === "'") {
      const triple = code.startsWith(c.repeat(3), i);
      const q = triple ? c.repeat(3) : c;
      out += c === '"' ? '"' : "'";
      i += q.length;
      while (i < code.length && !code.startsWith(q, i)) {
        if (code[i] === '\\') i++;
        else if (code[i] === '\n') {
          if (!triple) break;
          out += '\n';
        } else out += 's';
        i++;
      }
      out += c === '"' ? '"' : "'";
      i += q.length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}

function stripCLike(source: string, lang: Lang): string {
  const code = lang === 'c' ? source.replace(/^[ \t]*#.*$/gm, '') : source;
  let out = '';
  let i = 0;
  while (i < code.length) {
    const c = code[i]!;
    if (c === '/' && code[i + 1] === '/') {
      while (i < code.length && code[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && code[i + 1] === '*') {
      i += 2;
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }
    if (c === '"') {
      out += '"';
      i++;
      while (i < code.length && code[i] !== '"') {
        if (code[i] === '\\') i++;
        else if (code[i] === '\n') out += '\n';
        i++;
      }
      out += '"';
      i++;
      continue;
    }
    if (c === "'") {
      // C char literal, Rust char/byte literal – but not a Rust lifetime ('a)
      const close = code[i + 1] === '\\' ? code.indexOf("'", i + 2) : code[i + 2] === "'" ? i + 2 : -1;
      if (close > i && close - i <= 8) {
        out += "'c'";
        i = close + 1;
        continue;
      }
      if (lang === 'rust') {
        i++;
        continue;
      }
    }
    out += c;
    i++;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Blocks: functions, loops and everything else, with line ranges
// ---------------------------------------------------------------------------

type LoopScale = 'linear' | 'log' | 'const' | 'amortized' | 'square' | 'exp';

interface Block {
  kind: 'root' | 'func' | 'loop' | 'other';
  /** 0-based line range, inclusive; `start` is the header line. */
  start: number;
  end: number;
  header: string;
  name?: string;
  params?: string[];
  isWhile?: boolean;
  scale?: LoopScale;
  /** One-line Python loop whose body sits on the header line. */
  inline?: boolean;
  /** The number of rounds is a number parameter (like k), not the size of a collection. */
  paramBound?: boolean;
  children: Block[];
  parent: Block | null;
}

function newBlock(kind: Block['kind'], start: number, end: number, header: string, parent: Block | null): Block {
  return { kind, start, end, header, children: [], parent };
}

/** Python: logical lines joined over open brackets; blocks from indentation. */
function pythonBlocks(lines: string[]): { root: Block; logical: Map<number, string> } {
  const logical = new Map<number, string>();
  for (let i = 0; i < lines.length; i++) {
    let text = lines[i]!;
    const first = i;
    let depth = 0;
    const count = (s: string) => {
      for (const ch of s) {
        if ('([{'.includes(ch)) depth++;
        else if (')]}'.includes(ch)) depth--;
      }
    };
    count(text);
    while ((depth > 0 || /\\\s*$/.test(text)) && i + 1 < lines.length) {
      i++;
      text = text.replace(/\\\s*$/, '') + ' ' + lines[i]!.trim();
      count(lines[i]!);
    }
    logical.set(first, text);
  }

  const root = newBlock('root', 0, Math.max(0, lines.length - 1), '', null);
  const stack: { block: Block; indent: number }[] = [{ block: root, indent: -1 }];
  let lastLine = 0;
  for (const [i, text] of logical) {
    if (text.trim() === '') continue;
    const indent = (/^[ \t]*/.exec(text)?.[0] ?? '').replace(/\t/g, '    ').length;
    while (stack.length > 1 && stack[stack.length - 1]!.indent >= indent) {
      stack.pop()!.block.end = lastLine;
    }
    const t = text.trim();
    const parent = stack[stack.length - 1]!.block;
    const m = /^(async\s+)?(def|for|while|if|elif|else|try|except|finally|with|class)\b/.exec(t);
    if (m && /:\s*$/.test(t)) {
      const kw = m[2]!;
      const kind = kw === 'def' ? 'func' : kw === 'for' || kw === 'while' ? 'loop' : 'other';
      const b = newBlock(kind, i, i, t, parent);
      if (kind === 'func') {
        const d = /def\s+(\w+)\s*\(([^)]*)\)/.exec(t);
        b.name = d?.[1];
        b.params = (d?.[2] ?? '')
          .split(',')
          .map((p) => p.split(/[:=]/)[0]!.replace(/^\s*\*+/, '').trim())
          .filter((p) => p && p !== 'self');
      }
      if (kind === 'loop') b.isWhile = kw === 'while';
      parent.children.push(b);
      stack.push({ block: b, indent });
    } else if (/^(for|while)\b[^:]*:\s*\S/.test(t)) {
      const b = newBlock('loop', i, i, t, parent);
      b.isWhile = t.startsWith('while');
      b.inline = true;
      parent.children.push(b);
    }
    lastLine = i;
  }
  while (stack.length > 1) stack.pop()!.block.end = lastLine;
  return { root, logical };
}

interface Token {
  t: string;
  line: number;
  pos: number;
}

function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  const re = /[A-Za-z_]\w*|\d[\w.]*|::|->|=>|\.\.=?|<<=?|>>=?|&&|\|\||\+\+|--|[+\-*/%&|^!<>=]=?|[{}()[\];,.:?#~@'"]/g;
  let line = 0;
  let last = 0;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    for (let k = last; k < m.index; k++) if (code[k] === '\n') line++;
    last = m.index;
    tokens.push({ t: m[0], line, pos: m.index });
  }
  return tokens;
}

function matchingClose(tokens: Token[], i: number, open: string, close: string): number {
  let depth = 0;
  for (let k = i; k < tokens.length; k++) {
    if (tokens[k]!.t === open) depth++;
    else if (tokens[k]!.t === close && --depth === 0) return k;
  }
  return tokens.length - 1;
}

function splitParams(tokens: Token[], from: number, to: number, lang: Lang): string[] {
  const names: string[] = [];
  let current: string[] = [];
  let depth = 0;
  const flush = () => {
    if (current.length === 0) return;
    if (lang === 'rust') {
      const colon = current.indexOf(':');
      const before = (colon >= 0 ? current.slice(0, colon) : current).filter((t) => t !== 'mut' && t !== '&');
      const name = before[before.length - 1];
      if (name && name !== 'self') names.push(name);
    } else {
      const ids = current.filter((t) => /^[A-Za-z_]\w*$/.test(t) && !['const', 'struct', 'unsigned', 'int', 'char', 'long', 'bool', 'double', 'void'].includes(t));
      const name = ids[ids.length - 1];
      if (name) names.push(name);
    }
    current = [];
  };
  for (let k = from; k < to; k++) {
    const t = tokens[k]!.t;
    if (t === '(' || t === '<' || t === '[') depth++;
    if (t === ')' || t === '>' || t === ']') depth--;
    if (t === ',' && depth === 0) flush();
    else current.push(t);
  }
  flush();
  return names;
}

/** Rust and C: blocks from braces (and C loops without braces). */
function clikeBlocks(code: string, lines: string[], lang: Lang): Block {
  const tokens = tokenize(code);
  const root = newBlock('root', 0, Math.max(0, lines.length - 1), '', null);
  const loopWords = lang === 'rust' ? ['for', 'while', 'loop'] : ['for', 'while', 'do'];

  const headerText = (from: number, to: number) => (from < to ? code.slice(tokens[from]!.pos, tokens[to]!.pos).replace(/\s+/g, ' ').trim() : '');

  /** End of the statement that starts at token i (C bodies without braces). */
  const statementEnd = (i: number): number => {
    const t = tokens[i]?.t;
    if (t === undefined) return tokens.length - 1;
    if (t === '{') return matchingClose(tokens, i, '{', '}');
    if (t === 'for' || t === 'while' || t === 'if' || t === 'switch') {
      const close = matchingClose(tokens, i + 1, '(', ')');
      const end = statementEnd(close + 1);
      if (t === 'if' && tokens[end + 1]?.t === 'else') return statementEnd(end + 2);
      return end;
    }
    let depth = 0;
    for (let k = i; k < tokens.length; k++) {
      const x = tokens[k]!.t;
      if (x === '(' || x === '[') depth++;
      else if (x === ')' || x === ']') depth--;
      else if (x === ';' && depth <= 0) return k;
    }
    return tokens.length - 1;
  };

  const parse = (from: number, to: number, parent: Block) => {
    let stmtStart = from;
    let i = from;
    while (i < to) {
      const t = tokens[i]!.t;
      if (i === stmtStart && lang === 'c' && (t === 'for' || t === 'while' || t === 'if' || t === 'switch')) {
        const close = matchingClose(tokens, i + 1, '(', ')');
        const next = tokens[close + 1]?.t;
        if (next === ';' && t === 'while') {
          // the tail of a do-while loop
          i = close + 2;
          stmtStart = i;
          continue;
        }
        if (next !== '{' && (t === 'for' || t === 'while')) {
          const end = statementEnd(close + 1);
          const b = newBlock('loop', tokens[i]!.line, tokens[end]!.line, headerText(i, close + 1) + ')', parent);
          b.isWhile = t === 'while';
          parent.children.push(b);
          parse(close + 1, end + 1, b);
          i = end + 1;
          stmtStart = i;
          continue;
        }
        i = close + 1;
        continue;
      }
      if (t === '{') {
        const close = matchingClose(tokens, i, '{', '}');
        let h = stmtStart;
        while (h < i && (tokens[h]!.t === "'" || tokens[h + 1]?.t === ':')) h += tokens[h]!.t === "'" ? 1 : 2; // loop labels
        const header = headerText(h, i);
        const first = tokens[h]?.t ?? '';
        let kind: Block['kind'] = 'other';
        let name: string | undefined;
        let params: string[] | undefined;
        if (loopWords.includes(first)) kind = 'loop';
        else if (lang === 'rust') {
          const fn = header.match(/\bfn\s+(\w+)/);
          if (fn) {
            kind = 'func';
            name = fn[1];
            const open = tokens.findIndex((x, k) => k > h && k < i && x.t === '(');
            if (open >= 0) params = splitParams(tokens, open + 1, matchingClose(tokens, open, '(', ')'), lang);
          }
        } else if (parent.kind === 'root' && /\)\s*$/.test(header) && !/^(if|for|while|switch|else|do)\b/.test(header) && !header.includes('=')) {
          const open = tokens.findIndex((x, k) => k >= h && k < i && x.t === '(');
          if (open > h) {
            kind = 'func';
            name = tokens[open - 1]!.t;
            params = splitParams(tokens, open + 1, matchingClose(tokens, open, '(', ')'), lang);
          }
        }
        const b = newBlock(kind, tokens[h < i ? h : i]!.line, tokens[close]!.line, header, parent);
        if (name) b.name = name;
        if (params) b.params = params;
        if (kind === 'loop') b.isWhile = first !== 'for';
        parent.children.push(b);
        parse(i + 1, close, b);
        i = close + 1;
        stmtStart = i;
        continue;
      }
      if (t === ';' || t === '}') stmtStart = i + 1;
      i++;
    }
  };
  parse(0, tokens.length, root);
  return root;
}

// ---------------------------------------------------------------------------
// Variables: which names are lists, hash maps, heaps, strings …
// ---------------------------------------------------------------------------

type VarKind = 'list' | 'hash' | 'heap' | 'tree' | 'deque' | 'str';

function collectTypes(lang: Lang, text: string, sig: Signature): Map<string, VarKind> {
  const types = new Map<string, VarKind>();
  const params = sig.kind === 'function' ? sig.params : [...sig.init.params, ...sig.methods.flatMap((m) => m.params)];
  for (const p of params) {
    const name = lang === 'rust' ? toSnakeCase(p.name) : p.name;
    if (p.type.kind === 'array') types.set(name, 'list');
    else if (p.type.kind === 'scalar' && p.type.name === 'string') types.set(name, 'str');
  }
  const set = (re: RegExp, kind: VarKind) => {
    for (const m of text.matchAll(re)) types.set(m[1]!, kind);
  };
  if (lang === 'python') {
    set(/\b(\w+)\s*(?::\s*[\w[\], ]+)?=\s*(?:\[|list\(|sorted\()/g, 'list');
    set(/\b(\w+)\s*(?::\s*[\w[\], ]+)?=\s*(?:\{|dict\(|set\(|Counter\(|defaultdict\(|OrderedDict\(|frozenset\()/g, 'hash');
    set(/\b(\w+)\s*=\s*deque\(/g, 'deque');
    set(/\b(\w+)\s*:\s*(?:List|list)\[/g, 'list');
  } else if (lang === 'rust') {
    set(/\blet\s+(?:mut\s+)?(\w+)\s*(?::\s*Vec<[^=]*)?=\s*(?:Vec::|vec!|\w+\.to_vec\(\)|\w+\.clone\(\))/g, 'list');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*:\s*Vec</g, 'list');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*(?::\s*Hash\w+<[^=]*)?=\s*Hash(?:Map|Set)::/g, 'hash');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*:\s*Hash(?:Map|Set)</g, 'hash');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*(?::[^=]*)?=\s*BinaryHeap::/g, 'heap');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*(?::[^=]*)?=\s*BTree(?:Map|Set)::/g, 'tree');
    set(/\blet\s+(?:mut\s+)?(\w+)\s*(?::[^=]*)?=\s*VecDeque::/g, 'deque');
    set(/\b(\w+)\s*:\s*(?:&\s*)?(?:mut\s+)?(?:Vec<|\[)/g, 'list');
    set(/\b(\w+)\s*:\s*(?:&\s*)?(?:String|str)\b/g, 'str');
    set(/\b(\w+)\s*:\s*Hash(?:Map|Set)</g, 'hash');
    set(/\b(\w+)\s*:\s*BinaryHeap</g, 'heap');
  }
  return types;
}

// ---------------------------------------------------------------------------
// Loops: what do they iterate over?
// ---------------------------------------------------------------------------

function literalSequenceNames(lang: Lang, text: string): Set<string> {
  const names = new Set<string>();
  const re =
    lang === 'python'
      ? /\b([A-Za-z_]\w*)\s*=\s*[([]\s*[([]?\s*-?\d/g
      : lang === 'rust'
        ? /\b(?:let|const|static)\s+(?:mut\s+)?([A-Za-z_]\w*)\s*(?::[^=]*)?=\s*&?\[\s*\(?\s*-?\d/g
        : /\b([A-Za-z_]\w*)\s*\[\s*\d*\s*\](?:\s*\[\s*\d*\s*\])?\s*=\s*\{/g;
  for (const line of text.split('\n')) {
    if (/\*|\bfor\b|\brange\b|\blen\b|vec!/.test(line.replace(/^\s*\w+\s*\[[^\]]*\]\s*\[?/, ''))) continue;
    for (const m of line.matchAll(re)) names.add(m[1]!);
  }
  return names;
}

function isConstBound(expr: string, constNames: Set<string>): boolean {
  const e = expr.trim();
  if (/^-?\d+$/.test(e)) return Number(e) <= 1000;
  if (/^[A-Z_][A-Z0-9_]*$/.test(e)) return true;
  if (/^b?'.'$/.test(e)) return true;
  if (/^\(?\s*-?\d+\s*[-+*]\s*\d+\s*\)?$/.test(e)) return true;
  const len = /^len\(\s*(\w+)\s*\)$/.exec(e) ?? /^(\w+)\.len\(\)$/.exec(e);
  if (len && constNames.has(len[1]!)) return true;
  return false;
}

const HALVING =
  /\/\/=\s*2\b|>>=\s*1\b|\/=\s*2\b|\/\/\s*2\b|>>\s*1\b|\/\s*2\b|\bmid\b|\*=\s*2\b|<<=?\s*1\b|\/\/=\s*10\b|\/=\s*10\b|\/\/\s*10\b|\/\s*10\b|\*=\s*10\b|\bdivmod\(|\b2\s*\*\s*\w+\s*\+\s*[12]\b|\b\w+\s*\*\s*2\s*\+\s*[12]\b|\(\s*\w+\s*-\s*1\s*\)\s*(\/\/|\/|>>)/;

/** Loops whose number of rounds is not tied to the input: `while True`, `loop`, `for (;;)`. */
function isUnbounded(b: Block, lang: Lang): boolean {
  const h = b.header.trim();
  if (lang === 'python') return /^while\s+(True|1)\s*:/.test(h);
  if (lang === 'rust') return /^loop\b/.test(h);
  return /^for\s*\(\s*;\s*;\s*\)/.test(h) || /^while\s*\(\s*(1|true)\s*\)/.test(h);
}

function classifyLoop(b: Block, lang: Lang, body: string, constNames: Set<string>, scalarInput: string[] | null): LoopScale {
  const h = b.header;
  if (isUnbounded(b, lang)) return 'amortized';
  // union-find: following parent links is amortized constant with path compression
  if (/\b(parent|par|parents|root|roots|leader|uf)\s*\[/.test(h + '\n' + body) && /\bwhile\b/.test(h)) return 'const';
  // open addressing: probing the next slot of a hash table
  if (b.isWhile && /=\s*\(\s*\w+\s*\+\s*1\s*\)\s*(%|&)|\+\s*1\s*\)\s*&\s*\w*mask/.test(body + h)) return 'const';
  const scale = classifyBasic(b, lang, body, constNames);
  // number problems: only loops that depend on a parameter grow with the input
  if (scale !== 'const' && scalarInput && !scalarInput.some((p) => new RegExp(`\\b${p}\\b`).test(h))) return HALVING.test(body + h) ? 'log' : 'const';
  return scale;
}

function classifyBasic(b: Block, lang: Lang, body: string, constNames: Set<string>): LoopScale {
  const h = b.header;
  if (!b.isWhile) {
    if (lang === 'python') {
      const iter = /\bin\s+(.+?):\s*(?:\S.*)?$/.exec(h)?.[1]?.trim() ?? '';
      if (/\b(permutations|combinations|product|combinations_with_replacement)\(|\*\*|<<|\bpow\(/.test(iter)) return 'exp';
      if (/^range\(\s*[A-Za-z_][\w.()]*\s*\*\s*[A-Za-z_][\w.()]*\s*\)$/.test(iter)) return 'square';
      const range = /^(?:reversed\()?range\(([^()]*(?:\([^()]*\)[^()]*)*)\)\)?$/.exec(iter);
      if (range) {
        const args = range[1]!.split(',').map((x) => x.trim());
        const bounds = args.length === 1 ? [args[0]!] : args.slice(0, 2);
        if (bounds.every((a) => isConstBound(a, constNames))) return 'const';
        return 'linear';
      }
      if (/^(\(|\[|"|')/.test(iter) && !/\bfor\b/.test(iter)) return 'const';
      if (/^(string\.)?ascii_(lower|upper)case$|^digits$/.test(iter)) return 'const';
      if (/neighbo|\bdirs\b|\bdirections\b|\bDIRS\b/.test(iter)) return 'const';
      const name = /^(?:enumerate\()?(\w+)\)?$/.exec(iter)?.[1];
      if (name && constNames.has(name)) return 'const';
      return 'linear';
    }
    if (lang === 'rust') {
      const iter = /\bin\s+(.+)$/.exec(h)?.[1]?.trim() ?? '';
      if (/<<|\bpow\(|\.pow\(/.test(iter)) return 'exp';
      const range = /^\(?\s*(.+?)\s*\.\.=?\s*(.+?)\s*\)?(?:\s*\.\s*(?:rev|step_by)\s*\(.*\))?$/.exec(iter);
      if (range && isConstBound(range[1]!, constNames) && isConstBound(range[2]!, constNames)) return 'const';
      if (/^&?\s*\[/.test(iter)) return 'const';
      if (/neighbo|\bdirs\b|\bDIRS\b|\bdirections\b/.test(iter)) return 'const';
      const name = /^&?\s*(\w+)(?:\s*\.\s*(?:iter|into_iter)\s*\(\s*\))?$/.exec(iter)?.[1];
      if (name && constNames.has(name)) return 'const';
      return 'linear';
    }
    // C: for (init; cond; step)
    const parts = /^for\s*\((.*)\)\s*$/.exec(h)?.[1]?.split(';') ?? [];
    const cond = parts[1] ?? '';
    const step = parts[2] ?? '';
    if (/\*=\s*2\b|<<=\s*1\b|\/=\s*2\b|>>=\s*1\b|\/=\s*10\b|=\s*\w+\s*\/\s*2\b|=\s*\w+\s*\*\s*2\b/.test(step)) return 'log';
    if (/<<\s*\w|\bpow\(/.test(cond)) return 'exp';
    const bound = /(?:<=|<|>=|>)\s*([^;]+)$/.exec(cond.trim())?.[1];
    if (bound !== undefined && !/&&|\|\|/.test(cond) && isConstBound(bound, constNames)) {
      const init = /=\s*([^,]+)$/.exec(parts[0] ?? '')?.[1]?.trim() ?? '0';
      if (isConstBound(init, constNames)) return 'const';
    }
    return 'linear';
  }
  // while loops
  if (HALVING.test(body + '\n' + h) && !/\b(queue|stack|heap|q|dq|st|pq)\b/.test(h)) return 'log';
  return 'linear';
}

const CONTAINER = /\b(stack|stk|st|queue|q|dq|deque|heap|pq|window|win|todo|frontier|bfs|mono|minq|maxq|level|layer|current|cur_level|next_level|nodes)\b/;
const QUEUE_INDEX = /\b(head|tail|front|rear|top|sp|size|qh|qt)\b/;

/** Identifiers bound by a for loop's pattern (`for i, x in …`, `for &(r, c) in …`). */
function loopVars(b: Block, lang: Lang): string[] {
  if (b.isWhile || lang === 'c') return [];
  const m = /^for\s+(.+?)\s+in\b/.exec(b.header.trim());
  return m ? [...m[1]!.matchAll(/[A-Za-z_]\w*/g)].map((x) => x[0]).filter((v) => v !== 'mut' && v !== 'ref') : [];
}

/** The collection a for loop walks, if it is a plain name (`for x in row`, `for b in w.bytes()`). */
function iterBase(b: Block): string | null {
  const iter = /\bin\s+(.+?)(?::\s*$|\s*\{?\s*$)/.exec(b.header.trim())?.[1]?.trim() ?? '';
  const m =
    /^(?:&\s*(?:mut\s+)?)?([A-Za-z_]\w*)(?:\s*\.\s*(?:iter|iter_mut|into_iter|chars|bytes|keys|values|items)\s*\(\s*\))*\s*$/.exec(iter) ??
    /^(?:enumerate|reversed|sorted)\(\s*([A-Za-z_]\w*)\s*\)$/.exec(iter) ??
    /^zip\(\s*([A-Za-z_]\w*)\s*,/.exec(iter);
  return m?.[1] ?? null;
}

/** Inner loops that do not multiply the work: monotonic stacks, two pointers, BFS levels and neighbours. */
function isAmortized(b: Block, outer: Block, lines: string[], lang: Lang): boolean {
  const from = lang === 'python' && !b.inline ? b.start + 1 : b.start;
  const body = lines.slice(from, b.end + 1).join('\n');
  const cond = b.header;
  const outerBody = lines.slice(outer.start + 1, outer.end + 1).join('\n');
  // a loop over the element of the outer loop (`for row in grid: for x in row`) walks the input once in total
  const base = iterBase(b);
  for (let p: Block | null = b.parent; p; p = p.parent) {
    if (p.kind === 'func') break;
    if (p.kind === 'loop' && base && loopVars(p, lang).includes(base)) return true;
    // one BFS level at a time: the inner loop walks the container that drives the outer loop
    if (p.kind === 'loop' && p.isWhile && base && new RegExp(`\\b${base}\\b`).test(p.header) && !b.isWhile) return true;
  }
  if (b.isWhile) {
    const vars = [...new Set([...cond.matchAll(/\b([A-Za-z_]\w*)\b/g)].map((m) => m[1]!))];
    // (a) pops from a container its condition watches (monotonic stack / deque)
    const before = lines.slice(outer.start + 1, b.start).join('\n');
    const recreated = (v: string) => new RegExp(`^\\s*(let\\s+(mut\\s+)?)?${v}\\s*(:[^=]*)?=(?!=)`, 'm').test(before);
    const freshVisited = /^\s*(let\s+(mut\s+)?)?(visited|seen|vis|dist)\s*(:[^=]*)?=(?!=)/m.test(before) || /\b(memset|calloc)\s*\(\s*(visited|seen|vis)/.test(before);
    const marksVisited = /\b(visited|seen|vis)\b\s*(\.\s*(add|insert)\b|\[)|\]\s*\[[^\]]+\]\s*=(?!=)/.test(body + '\n' + before);
    for (const v of vars) {
      const pops = new RegExp(`\\b${v}\\s*\\.\\s*(pop|popleft|pop_back|pop_front|pop_last|pop_first)\\b|heappop\\(\\s*${v}\\b`).test(body + '\n' + cond);
      if (pops && !freshVisited && (!recreated(v) || marksVisited)) return true;
    }
    // C: walking one string of the input (`while (a[i] && a[i] == b[i])`)
    if (lang === 'c' && /^while\s*\(\s*\*?\s*\w+\s*(\[\s*\w+\s*\])?\s*(&&|\)|!=\s*'c')/.test(cond.trim())) return true;
    if (/\.pop\(\)|\.pop_back\(\)|\.pop_front\(\)|\.popleft\(\)/.test(cond)) return true;
    if (/\b\w*([Pp]op|Remove|remove_min|extract)\w*\s*\(/.test(body) && /\b\w*(size|Size|heap|Heap|top|count|len)\w*\b/.test(cond)) return true;
    if (vars.some((v) => QUEUE_INDEX.test(v)) && /\b(top|sp|size|len|tail|head|count|rear|front)\b\s*(--|-=|\+\+|\+=)|(--|\+\+)\s*(top|sp|size|len|count|tail|head|rear|front)\b/.test(body)) {
      // a queue or stack inside another loop: fine when every item is visited once
      if (/\b(visited|seen|vis|dist|color)\b|\]\s*\[[^\]]+\]\s*=(?!=)/.test(body) && !freshVisited) return true;
      if (!/\b(head|tail|top|sp|size)\s*=\s*0\b/.test(outerBody)) return true;
    }
    // (b) moves a pointer that lives outside the outer loop (two pointers, sliding window)
    let resetPointer = false;
    for (const v of vars) {
      const moves = new RegExp(`\\b${v}\\s*(\\+=|-=)\\s*1\\b|\\b${v}\\s*(\\+\\+|--)|(\\+\\+|--)\\s*${v}\\b|\\b${v}\\s*=\\s*${v}\\s*[-+]\\s*1\\b`).test(body);
      if (!moves) continue;
      const assign = new RegExp(lang === 'python' ? `^\\s*${v}\\s*=(?!=)|^\\s*${v}\\s*,.*=(?!=)|,\\s*${v}\\s*=(?!=)` : `\\b(let\\s+(mut\\s+)?)?${v}\\s*=(?!=)|\\b(int|long|size_t|usize|i32|i64)\\s+${v}\\b`);
      let resetInside = false;
      for (let k = outer.start + 1; k < b.start; k++) if (assign.test(lines[k] ?? '')) resetInside = true;
      if (lang === 'c' && /^for\b/.test(outer.header.trim()) && new RegExp(`\\b${v}\\b`).test(outer.header.split(';')[0] ?? '')) resetInside = true;
      // group scanning: `j = i; while …: j += 1; … i = j` advances the outer pointer past the group
      const jumps = new RegExp(`\\b\\w+\\s*=\\s*${v}\\s*;?\\s*$`, 'm').test(lines.slice(b.end + 1, outer.end + 1).join('\n'));
      if (!resetInside || jumps) return true;
      resetPointer = true;
    }
    if (resetPointer) {
      // only started from the beginning of a run (`if x - 1 not in seen: while x + 1 in seen`)
      for (let p: Block | null = b.parent; p && p !== outer; p = p.parent) {
        if (p.kind === 'other' && /\bnot\s+in\b|!\s*[\w.]+\s*\.\s*contains\s*\(|!\s*\w+\s*\[/.test(p.header)) return true;
      }
      return false;
    }
    // a nested while without any size bound or container in its condition: no evidence that it repeats per element
    if (!CONTAINER.test(cond) && !/\blen\b|\.len\(\)|\bsize\b|Size\b|\bn\b|\bm\b|\blength\b|\bcount\b|\bempty\b|is_empty/.test(cond)) return true;
    return false;
  }
  // C for loops that continue a pointer (`for (; head < end; head++)`)
  if (lang === 'c') {
    const parts = /^for\s*\((.*)\)\s*$/.exec(cond.trim())?.[1]?.split(';') ?? [];
    const initVars = [...(parts[0] ?? '').matchAll(/\b([A-Za-z_]\w*)\s*=/g)].map((m) => m[1]!);
    const stepVars = [...(parts[2] ?? '').matchAll(/\b([A-Za-z_]\w*)\s*(\+\+|--|\+=|-=)|(\+\+|--)\s*([A-Za-z_]\w*)/g)].map((m) => m[1] ?? m[4]!);
    if (stepVars.some((v) => !initVars.includes(v) && new RegExp(`\\b${v}\\b`).test(parts[1] ?? ''))) return true;
  }
  // neighbours of one node inside a queue/stack-driven loop or a recursive search
  const neighbour =
    lang === 'python'
      ? /\bin\s+(?:\w+\[\s*[\w.]+\s*\]|\w+\.get\(|\w+\.neighbors|\w+\.children)/.test(cond)
      : lang === 'rust'
        ? /\bin\s+&?\s*\w+\s*\[\s*[\w.]+(?:\s+as\s+usize)?\s*\]/.test(cond)
        : /\[\s*[\w.>-]+\s*(?:\+\s*1)?\s*\]/.test(cond.split(';').slice(0, 2).join(';'));
  if (neighbour) {
    for (let p: Block | null = b.parent; p; p = p.parent) {
      if (p.kind === 'loop' && p.isWhile && (CONTAINER.test(p.header) || QUEUE_INDEX.test(p.header) || /\.pop|popleft|let\s+Some/.test(p.header))) return true;
      if (p.kind === 'func') return true; // recursion visits each node once
    }
  }
  // `for _ in range(len(queue))`: one BFS level at a time
  const len = /len\(\s*(\w+)\s*\)|(\w+)\.len\(\)/.exec(cond);
  const lname = len?.[1] ?? len?.[2];
  if (lname && outer.isWhile && new RegExp(`\\b${lname}\\b`).test(outer.header)) return true;
  if (/\bsize\b|\blevel\w*\b|\bcount\b|\bwidth\b/.test(cond) && outer.isWhile && (CONTAINER.test(outer.header) || QUEUE_INDEX.test(outer.header))) return true;
  return false;
}

// ---------------------------------------------------------------------------
// Work hidden in one line
// ---------------------------------------------------------------------------

interface Op {
  cost: Cost;
  text: string;
  kind: 'hidden' | 'sort' | 'log' | 'call' | 'inline' | 'popfront';
  /** Position in the line (Python), to tell work inside a comprehension from work around it. */
  at?: number;
}

function lineOps(lang: Lang, line: string, isLoopHeader: boolean, types: Map<string, VarKind>, constNames: Set<string>, outerNames: Set<string> = new Set()): Op[] {
  const ops: Op[] = [];
  const isList = (n: string) => types.get(n) === 'list' || types.get(n) === 'deque';
  if (lang === 'python') {
    let l = line;
    // a for header's own iterable is the loop, not hidden work
    if (isLoopHeader) l = l.replace(/^\s*for\s+.+?\s+in\s+/, 'for _ in ');
    // inline loops (comprehensions, generators)
    if (!isLoopHeader || /[[({].*\bfor\b/.test(l)) {
      const inlineRe = /\bfor\s+[\w\s,()]+?\s+in\s+([^\]){}]+?)(?=\s+if\b|\s+for\b|[\]){}]|$)/g;
      const body = isLoopHeader ? l.replace(/^\s*for _ in /, '') : l;
      let inlineCost = O1;
      const bound = new Set<string>();
      for (const m of body.matchAll(inlineRe)) {
        const iter = m[1]!.trim();
        const r = /^range\(([^()]*)\)?$/.exec(iter);
        const base = /^(?:enumerate\(|reversed\(|sorted\()?\s*([A-Za-z_]\w*)/.exec(iter)?.[1] ?? '';
        const constant =
          (r && r[1]!.split(',').slice(0, 2).every((a) => isConstBound(a, constNames))) ||
          /^[([]/.test(iter) ||
          constNames.has(iter) ||
          /^(node|child|cur|curr|trie|root|t)\w*\.(items|values|keys)\(\)?|\.children\b/.test(iter) ||
          bound.has(base) ||
          outerNames.has(base);
        for (const v of /^for\s+(.+?)\s+in\b/.exec(m[0])?.[1]?.match(/[A-Za-z_]\w*/g) ?? []) bound.add(v);
        if (!constant) inlineCost = mulCost(inlineCost, ON);
      }
      if (inlineCost.poly > 0) ops.push({ cost: inlineCost, text: 'a comprehension or generator walks a whole collection', kind: 'inline' });
    }
    const neutral = l.replace(/\bfor\s+[\w\s,()]+?\s+in\b/g, (x) => `for ${'_'.repeat(Math.max(0, x.length - 7))} IN`);
    for (const m of neutral.matchAll(/\bin\s+([A-Za-z_]\w*)\b(?!\s*[.([])/g)) {
      if (isList(m[1]!)) ops.push({ cost: ON, text: `\`… in ${m[1]}\` searches the whole list`, kind: 'hidden', at: m.index });
    }
    for (const m of l.matchAll(/\b(\w+)\.(index|count|remove)\(/g)) {
      if (isList(m[1]!) || types.get(m[1]!) === 'str') ops.push({ cost: ON, text: `\`${m[1]}.${m[2]}(…)\` scans the whole list`, kind: 'hidden', at: m.index });
    }
    for (const m of l.matchAll(/\b(\w+)\.(pop\(\s*0\s*\)|insert\(\s*0\s*,)/g)) {
      if (types.get(m[1]!) !== 'deque') ops.push({ cost: ON, text: `\`${m[1]}.${m[2]!.startsWith('pop') ? 'pop(0)' : 'insert(0, …)'}\` shifts every element of the list`, kind: 'popfront' });
    }
    for (const m of l.matchAll(/\b(sum|max|min|list|set|tuple|Counter|dict|frozenset)\(\s*(\w+)\s*\)/g)) {
      if (isList(m[2]!) || types.get(m[2]!) === 'hash') ops.push({ cost: ON, text: `\`${m[1]}(${m[2]})\` walks the whole collection`, kind: 'hidden', at: m.index });
    }
    for (const m of l.matchAll(/\b(\w+)\[([^\][]*):([^\][]*)\]/g)) {
      if ((isList(m[1]!) || types.get(m[1]!) === 'str') && !(m[2]!.trim() === '' && /^-?\d$/.test(m[3]!.trim()))) ops.push({ cost: ON, text: `slicing \`${m[1]}[…:…]\` copies ${types.get(m[1]!) === 'str' ? 'part of the string' : 'the list'}`, kind: 'hidden', at: m.index });
    }
    for (const m of l.matchAll(/\b(\w+)\.copy\(\)/g)) if (isList(m[1]!) || types.get(m[1]!) === 'hash') ops.push({ cost: ON, text: `\`${m[1]}.copy()\` copies everything`, kind: 'hidden' });
    const sortAt = l.search(/\bsorted\(|\.sort\(/);
    if (sortAt >= 0) ops.push({ cost: ONLOGN, text: 'sorting costs O(n log n)', kind: 'sort', at: sortAt });
    if (/\bheap(push|pop|pushpop|replace)\(|\bbisect(_left|_right)?\(/.test(l)) ops.push({ cost: OLOG, text: 'heap or binary-search step', kind: 'log' });
    if (/\bheapify\(|\binsort\w*\(/.test(l)) ops.push({ cost: ON, text: 'heapify / insort touches every element', kind: 'hidden' });
    // work inside a comprehension happens once per element it walks
    const inline = ops.find((o) => o.kind === 'inline');
    // the element part of a comprehension: between its opening bracket and its first `for`
    const forAt = l.search(/[^\w]for\s+[\w\s,()]+?\s+in\b/);
    let open = -1;
    if (forAt > 0) {
      let depth = 0;
      for (let k = forAt; k >= 0; k--) {
        const ch = l[k]!;
        if (')]}'.includes(ch)) depth++;
        else if ('([{'.includes(ch)) {
          if (depth === 0) {
            open = k;
            break;
          }
          depth--;
        }
      }
    }
    const rest = ops.filter((o) => o.kind !== 'inline' && o.at !== undefined && o.at > open && o.at < forAt);
    if (inline && rest.length > 0) {
      let worst = rest[0]!;
      for (const o of rest) if (compareCost(o.cost, worst.cost) > 0) worst = o;
      return [{ cost: mulCost(inline.cost, worst.cost), text: `${worst.text}, once per element of a comprehension`, kind: worst.kind }];
    }
    return ops;
  }
  if (lang === 'rust') {
    const l = isLoopHeader ? '' : line;
    for (const m of l.matchAll(/\b(\w+)\s*\.\s*contains\s*\(/g)) {
      if (types.get(m[1]!) === 'list' || types.get(m[1]!) === 'str' || types.get(m[1]!) === 'deque') ops.push({ cost: ON, text: `\`${m[1]}.contains(…)\` scans the whole Vec`, kind: 'hidden' });
    }
    if (/\.(iter|into_iter|chars|bytes|iter_mut)\s*\(\s*\)[^;{}]*?\.\s*(sum|max|min|count|position|any|all|fold|collect|max_by_key|min_by_key|max_by|min_by|last|product|rposition)\b/.test(l) ||
      /\.\s*(windows|chunks)\s*\(/.test(l)) {
      ops.push({ cost: ON, text: 'an iterator chain walks a whole collection', kind: 'inline' });
    }
    if (/\.\s*chars\s*\(\s*\)\s*\.\s*nth\s*\(/.test(l)) ops.push({ cost: ON, text: '`.chars().nth(i)` walks the string from the start every time', kind: 'hidden' });
    for (const m of l.matchAll(/\b(\w+)\s*\.\s*(remove\s*\(\s*0\s*\)|insert\s*\(\s*0\s*,)/g)) {
      if (types.get(m[1]!) !== 'deque' && types.get(m[1]!) !== 'hash' && types.get(m[1]!) !== 'tree') ops.push({ cost: ON, text: `\`${m[1]}.${m[2]!.startsWith('remove') ? 'remove(0)' : 'insert(0, …)'}\` shifts every element`, kind: 'popfront' });
    }
    for (const m of l.matchAll(/\b(\w+)\s*\.\s*(clone|to_vec|to_owned)\s*\(\s*\)/g)) {
      if (types.get(m[1]!) === 'list' || types.get(m[1]!) === 'str' || types.get(m[1]!) === 'hash') ops.push({ cost: ON, text: `\`${m[1]}.${m[2]}()\` copies everything`, kind: 'hidden' });
    }
    if (/\.\s*sort(_unstable)?(_by(_key)?)?\s*\(/.test(l)) ops.push({ cost: ONLOGN, text: 'sorting costs O(n log n)', kind: 'sort' });
    if (/\.\s*binary_search\w*\s*\(|\.\s*partition_point\s*\(/.test(l)) ops.push({ cost: OLOG, text: 'binary search step', kind: 'log' });
    for (const m of l.matchAll(/\b(\w+)\s*\.\s*(push|pop|insert|remove|range|get|first_key_value|last_key_value)\s*\(/g)) {
      const k = types.get(m[1]!);
      if (k === 'heap' || k === 'tree') {
        ops.push({ cost: OLOG, text: k === 'heap' ? 'heap operation O(log n)' : 'ordered map operation O(log n)', kind: 'log' });
        break;
      }
    }
    return ops;
  }
  // C
  const l = line;
  if (/\bstrlen\s*\(/.test(l)) ops.push({ cost: ON, text: '`strlen` walks the whole string', kind: 'hidden' });
  if (/\b(memcpy|memmove|strcpy|strcat|strstr|strncpy)\s*\(/.test(l)) ops.push({ cost: ON, text: 'copying or comparing a whole array/string', kind: 'hidden' });
  if (/\bqsort\s*\(/.test(l)) ops.push({ cost: ONLOGN, text: 'sorting costs O(n log n)', kind: 'sort' });
  return ops;
}

// ---------------------------------------------------------------------------
// Putting it together
// ---------------------------------------------------------------------------

interface FuncInfo {
  block: Block;
  recursion: RecursionKind;
}

function allBlocks(b: Block, out: Block[] = []): Block[] {
  out.push(b);
  for (const c of b.children) allBlocks(c, out);
  return out;
}

function innermost(root: Block, line: number): Block {
  let b = root;
  for (;;) {
    const c = b.children.find((x) => x.start <= line && line <= x.end);
    if (!c) return b;
    b = c;
  }
}

function enclosingFunc(b: Block): Block | null {
  for (let p: Block | null = b; p; p = p.parent) if (p.kind === 'func') return p;
  return null;
}

function callRegex(lang: Lang, name: string, flags = ''): RegExp {
  const src = lang === 'python' ? `(?<![\\w.])(?:self\\.)?${name}\\s*\\(` : lang === 'rust' ? `(?<![\\w.:])(?:Self::|self\\.)?${name}\\s*\\(` : `(?<![\\w.>])${name}\\s*\\(`;
  return new RegExp(src, flags);
}

function classifyRecursion(f: Block, lang: Lang, lines: string[], entryParams: Set<string>): RecursionKind {
  const name = f.name;
  if (!name) return 'none';
  const re = callRegex(lang, name, 'g');
  const bodyLines = lines.slice(f.start + 1, f.end + 1);
  const sites: { line: number; text: string }[] = [];
  bodyLines.forEach((text, k) => {
    for (const m of text.matchAll(re)) {
      if (lang === 'python' && /^\s*def\s/.test(text)) continue;
      sites.push({ line: f.start + 1 + k, text: text.slice(m.index) });
    }
  });
  if (sites.length === 0) return 'none';
  const body = bodyLines.join('\n');
  const header = lines[f.start] ?? '';
  const decorated = lang === 'python' && /@(functools\.)?(lru_)?cache\b/.test(lines.slice(Math.max(0, f.start - 3), f.start).join('\n'));
  const memo = decorated || /\b(memo|cache|dp|seen_states|computed)\b/.test(body);
  const structural =
    /\.(left|right|next)\b|\bchild(ren)?\b|\bneighbou?rs?\b|\bnei\b/.test(sites.map((s) => s.text).join('\n')) ||
    /TreeNode|ListNode|Node\b/.test(header);
  const marksCells = body.match(/\b\w+\s*\[[^\]]+\]\s*\[[^\]]+\]\s*=(?!=)/g) ?? [];
  const visited = /\b(visited|seen|vis)\b/.test(body);
  if (sites.some((s) => /\b(parent|par|parents|root|roots|leader)\s*\[/.test(s.text.slice(0, 80)))) return 'unionfind';
  if (memo) return 'memo';
  if (structural) return 'traversal';
  const halving = sites.some((s) => /\bmid\b|\/\/\s*2\b|\/\s*2\b|>>\s*1\b|\bhalf\b/.test(s.text.slice(0, 120)));
  if (halving) return sites.length === 1 ? 'halving' : 'divide';
  if (visited && !/\b(visited|seen|vis)\s*(\[[^\]]+\])?\s*\.\s*(remove|discard|pop)\b|\b(visited|seen|vis)\s*\[[^\]]+\]\s*=\s*(False|false|0)\b/.test(body)) return 'traversal';
  if (marksCells.length === 1) return 'traversal';
  const inLoop = sites.some((s) => {
    const b = innermost(f, s.line);
    for (let p: Block | null = b; p && p !== f; p = p.parent) if (p.kind === 'loop') return true;
    return false;
  });
  void entryParams;
  if (sites.length >= 2 || inLoop) return 'exponential';
  return 'linear';
}

/** Parameters that change from call to call (the memo key), at least 1. */
function memoDims(f: Block, entryParams: Set<string>): number {
  const own = (f.params ?? []).filter((p) => !entryParams.has(p) && !/^(memo|cache|dp|seen|path|res|result|out|ans|self)$/.test(p));
  return Math.min(3, Math.max(1, own.length));
}

export function scanSolution(lang: Lang, code: string, sig: Signature): ScanResult {
  const stripped = lang === 'python' ? stripPython(code) : stripCLike(code, lang);
  const rawLines = stripped.split('\n');
  let root: Block;
  let lines = rawLines;
  if (lang === 'python') {
    const p = pythonBlocks(rawLines);
    root = p.root;
    lines = rawLines.map((l, i) => p.logical.get(i) ?? (p.logical.has(i) ? l : ''));
  } else {
    root = clikeBlocks(stripped, rawLines, lang);
  }
  const text = lines.join('\n');
  const types = collectTypes(lang, text, sig);
  const constNames = literalSequenceNames(lang, text);
  const blocks = allBlocks(root);
  const scalarInput =
    sig.kind === 'function' && sig.params.length > 0 && sig.params.every((p) => p.type.kind === 'scalar' && p.type.name !== 'string')
      ? sig.params.map((p) => (lang === 'rust' ? toSnakeCase(p.name) : p.name))
      : null;
  const intParams = (sig.kind === 'function' ? sig.params : sig.methods.flatMap((m) => m.params))
    .filter((p) => p.type.kind === 'scalar' && (p.type.name === 'int' || p.type.name === 'long'))
    .map((p) => (lang === 'rust' ? toSnakeCase(p.name) : p.name));
  // local copies of a number parameter (`let k = run_length as usize;`)
  for (const m of text.matchAll(/\b(?:let\s+(?:mut\s+)?)?(?:int\s+|long\s+)?([A-Za-z_]\w*)\s*(?::[^=;]*)?=\s*\(?\s*([A-Za-z_]\w*)\s*(?:as\s+\w+)?\s*\)?\s*;?\s*$/gm)) {
    if (intParams.includes(m[2]!) && !intParams.includes(m[1]!)) intParams.push(m[1]!);
  }
  for (const b of blocks) {
    if (b.kind !== 'loop') continue;
    const nestedLoops = allBlocks(b).filter((c) => c !== b && c.kind === 'loop');
    const own: string[] = [];
    for (let k = b.start + (lang === 'python' && !b.inline ? 1 : 0); k <= b.end; k++) if (!nestedLoops.some((c) => c.start <= k && k <= c.end)) own.push(lines[k] ?? '');
    b.scale = classifyLoop(b, lang, own.join('\n'), constNames, scalarInput);
    if (b.scale === 'linear' && intParams.some((p) => new RegExp(`\\b${p}\\b`).test(b.header)) && !/\blen\b|\.len\(\)|Size\b|\bn\b/.test(b.header)) b.paramBound = true;
  }
  // amortization needs the scales of the outer loops
  for (const b of blocks) {
    if (b.kind !== 'loop' || b.scale !== 'linear') continue;
    for (let p = b.parent; p && p.kind !== 'func'; p = p.parent) {
      if (p.kind === 'loop' && (p.scale === 'linear' || p.scale === 'amortized') && isAmortized(b, p, lines, lang)) {
        b.scale = 'amortized';
        break;
      }
    }
    if (b.scale === 'linear' && enclosingFunc(b) && isAmortized(b, enclosingFunc(b)!, lines, lang) && !b.isWhile) b.scale = 'amortized';
    // design problems: a method that pops what earlier calls pushed is amortized per call
    if (b.scale === 'linear' && sig.kind === 'design' && b.isWhile) {
      const body = lines.slice(b.start, b.end + 1).join('\n');
      const vars = [...b.header.matchAll(/\b([A-Za-z_]\w*)\b/g)].map((m) => m[1]!);
      if (vars.some((v) => new RegExp(`\\b${v}\\s*\\.\\s*(pop|popleft|pop_back|pop_front)\\b|heappop\\(\\s*(self\\.)?${v}\\b`).test(body)) || /\b(top|size|len|count)\s*--|--\s*[\w>-]*\b(top|size|len|count)\b|->\s*(top|size|len|count)\s*--|\w*[Pp]op\w*\s*\(/.test(body)) b.scale = 'amortized';
    }
  }

  const funcs = blocks.filter((b) => b.kind === 'func' && b.name);
  const entryNames =
    sig.kind === 'function'
      ? [lang === 'rust' ? toSnakeCase(sig.name) : sig.name]
      : lang === 'python'
        ? sig.methods.map((m) => m.name)
        : lang === 'rust'
          ? sig.methods.map((m) => toSnakeCase(m.name))
          : sig.methods.map((m) => `${sig.className[0]!.toLowerCase()}${sig.className.slice(1)}${m.name[0]!.toUpperCase()}${m.name.slice(1)}`);
  let entries = funcs.filter((f) => entryNames.includes(f.name!));
  if (entries.length === 0) entries = funcs.length ? funcs : [root];
  const entryParams = new Set(entries.flatMap((e) => e.params ?? []));

  const info = new Map<Block, FuncInfo>();
  for (const f of funcs) info.set(f, { block: f, recursion: classifyRecursion(f, lang, lines, entryParams) });

  const memoCost = new Map<Block, { cost: Cost; path: Step[]; uncertain: boolean }>();
  const visiting = new Set<Block>();
  const features: ScanResult['features'] = {
    hashing: /\b(dict|set|Counter|defaultdict|HashMap|HashSet|OrderedDict)\b|=\s*\{\s*\}/.test(text),
    sorting: /\bsorted\(|\.sort\w*\s*\(|\bqsort\s*\(/.test(text),
    heap: /\bheap(push|pop|ify)\b|BinaryHeap|\bheap\b/.test(text),
    binarySearch: false,
    twoPointers: false,
    stack: /\bstack\b|\bstk\b/.test(text),
    recursion: 'none',
    hiddenLinear: null,
    popFront: null,
  };

  const costOf = (f: Block): { cost: Cost; path: Step[]; uncertain: boolean } => {
    const known = memoCost.get(f);
    if (known) return known;
    if (visiting.has(f)) return { cost: O1, path: [], uncertain: false };
    visiting.add(f);
    let best: { cost: Cost; path: Step[]; uncertain: boolean } = { cost: O1, path: [], uncertain: false };
    const nested = blocks.filter((b) => b !== f && b.kind === 'func' && b.start > f.start && b.end <= f.end);
    for (let line = f.start; line <= f.end; line++) {
      if (nested.some((n) => n.start <= line && line <= n.end)) continue;
      const t = lines[line] ?? '';
      if (t.trim() === '') continue;
      const inner = innermost(f, line);
      const headerOf = inner.kind === 'loop' && inner.start === line && !inner.inline ? inner : null;
      // a `return` statement runs once; so does everything in a block that ends by returning
      const chain: Block[] = [];
      const isReturn = /^\s*return\b/.test(t);
      if (!isReturn) {
        for (let p: Block | null = headerOf ? inner.parent : inner; p && p !== f.parent; p = p.parent) {
          if (p === f) break;
          if (p.kind === 'other' && line > p.start && /\breturn\b/.test(lines.slice(line, p.end + 1).join('\n'))) break;
          if (p.kind === 'loop') chain.unshift(p);
        }
      }
      // while conditions (and C for conditions) are evaluated in every round
      if (headerOf && (lang === 'c' || headerOf.isWhile)) chain.push(headerOf);
      const runsOnce = false;
      let ctx = O1;
      let uncertain = false;
      const steps: Step[] = [];
      for (const loop of chain) {
        if (loop.scale === 'linear') {
          ctx = mulCost(ctx, ON);
          if (loop.paramBound) uncertain = true;
          steps.push({ line: loop.start + 1, text: describeLoop(loop, steps.length > 0) });
        } else if (loop.scale === 'log') {
          ctx = mulCost(ctx, OLOG);
          steps.push({ line: loop.start + 1, text: 'a halving loop (binary search or digits)' });
          features.binarySearch ||= /\bmid\b/.test(lines.slice(loop.start, loop.end + 1).join('\n'));
        } else if (loop.scale === 'square') {
          ctx = mulCost(ctx, polyCost(2));
          steps.push({ line: loop.start + 1, text: `${describeLoop(loop, steps.length > 0)} (n·n rounds)` });
        } else if (loop.scale === 'exp') {
          ctx = mulCost(ctx, OEXP);
          steps.push({ line: loop.start + 1, text: `${describeLoop(loop, steps.length > 0)} – an exponential number of rounds` });
        } else if (loop.scale === 'amortized') {
          features.twoPointers ||= loop.isWhile === true;
        }
      }
      const inlineLoop = lang === 'python' && inner.kind === 'loop' && inner.inline && inner.start === line;
      // names the enclosing loops already walk: comprehensions over them do not add a factor
      const outerNames = new Set<string>();
      for (const loop of chain) {
        if (loop === headerOf) continue;
        for (const v of loopVars(loop, lang)) outerNames.add(v);
        if (loop.isWhile) for (const m of loop.header.matchAll(/\b([A-Za-z_]\w*)\b/g)) outerNames.add(m[1]!);
      }
      const ops = inlineLoop
        ? lineOps(lang, t.replace(/^\s*(for|while)\b[^:]*:/, ''), false, types, constNames, outerNames)
        : lineOps(lang, t, headerOf !== null, types, constNames, outerNames);
      // sorting the element of a loop (`for adj in graph.values(): adj.sort()`) sorts the input once in total
      for (const o of ops) {
        const recv = /^(?:\s*)([A-Za-z_]\w*)\s*\.\s*sort/.exec(t.trim())?.[1];
        if (o.kind === 'sort' && recv && chain.some((l) => loopVars(l, lang).includes(recv))) o.cost = OLOG;
      }
      // calls of other functions of the solution
      for (const g of funcs) {
        if (g === f || !g.name || (lang === 'python' && /^\s*def\s/.test(t))) continue;
        if (callRegex(lang, g.name).test(t)) {
          // growing a table when it is full happens rarely enough to be amortized
          if (/\b(cap|capacity|grow|resize|rehash)\w*\b/i.test(t) && /\b(grow|resize|rehash|expand)\w*\s*\(/i.test(t)) continue;
          const c = costOf(g);
          if (c.uncertain) uncertain = true;
          if (compareCost(c.cost, O1) > 0) ops.push({ cost: c.cost, text: `the helper \`${g.name}\` costs about ${costLabel(c.cost)}`, kind: 'call' });
        }
      }
      let op: Op | null = null;
      for (const o of ops) if (!op || compareCost(o.cost, op.cost) > 0) op = o;
      const total = op ? (runsOnce ? maxCost(ctx, op.cost) : mulCost(ctx, op.cost)) : ctx;
      if (op && (op.kind === 'hidden' || op.kind === 'popfront') && ctx.poly > 0) {
        if (op.kind === 'popfront') features.popFront ??= { line: line + 1, text: op.text };
        else features.hiddenLinear ??= { line: line + 1, text: op.text };
      }
      if (compareCost(total, best.cost) > 0) best = { cost: total, path: op ? [...steps, { line: line + 1, text: op.text }] : steps, uncertain };
    }
    const rec = info.get(f)?.recursion ?? 'none';
    if (rec !== 'none' && features.recursion !== 'exponential') features.recursion = rec;
    if (rec === 'exponential') {
      best = { cost: OEXP, path: [{ line: f.start + 1, text: `\`${f.name}\` calls itself several times without remembering results` }], uncertain: false };
    } else if (rec === 'traversal' || rec === 'linear') {
      best = { ...best, cost: mulCost(ON, best.cost), path: [{ line: f.start + 1, text: rec === 'traversal' ? `\`${f.name}\` visits every node once` : `\`${f.name}\` recurses once per element` }, ...best.path] };
    } else if (rec === 'unionfind') {
      // path compression: amortized almost constant
    } else if (rec === 'halving') {
      best = { ...best, cost: mulCost(OLOG, best.cost), path: [{ line: f.start + 1, text: `\`${f.name}\` halves the problem with every call` }, ...best.path] };
    } else if (rec === 'divide') {
      best = { ...best, cost: mulCost(ONLOGN, best.cost.poly > 0 ? { ...best.cost, poly: best.cost.poly - 1 } : best.cost), path: [{ line: f.start + 1, text: `\`${f.name}\` splits the problem in halves (divide and conquer)` }, ...best.path] };
    } else if (rec === 'memo') {
      const dims = memoDims(f, entryParams);
      best = { ...best, cost: mulCost(polyCost(dims), best.cost), path: [{ line: f.start + 1, text: `\`${f.name}\` is memoized: one computation per state (${dims} changing parameter${dims > 1 ? 's' : ''})` }, ...best.path] };
    }
    visiting.delete(f);
    memoCost.set(f, best);
    return best;
  };

  let result: { cost: Cost; path: Step[]; uncertain: boolean } | null = null;
  for (const e of entries) {
    const c = costOf(e);
    if (!result || compareCost(c.cost, result.cost) > 0) result = c;
  }
  return { cost: result?.cost ?? null, path: result?.path ?? [], uncertain: result?.uncertain ?? false, features };
}

function describeLoop(loop: Block, nested: boolean): string {
  const header = loop.header.replace(/\s*\{?\s*$/, '').replace(/:\s*$/, '');
  const short = header.length > 48 ? `${header.slice(0, 45)}…` : header;
  return `${nested ? 'nested loop' : 'loop'} \`${short}\``;
}
