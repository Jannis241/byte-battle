import { type Json, isIntegerLike, toBigInt } from './json';
import { checkIdentifier } from './naming';
import { type TypeExpr, parseType, typeToString } from './types';

export interface Param {
  name: string;
  type: TypeExpr;
}

export interface FunctionSignature {
  kind: 'function';
  name: string;
  params: Param[];
  returns: TypeExpr;
  /** For in-place problems: the parameter whose final value is the answer (returns must be void). */
  outputParam?: string;
}

export interface DesignMethod {
  name: string;
  params: Param[];
  returns: TypeExpr;
}

export interface DesignSignature {
  kind: 'design';
  className: string;
  init: { params: Param[] };
  methods: DesignMethod[];
}

export type Signature = FunctionSignature | DesignSignature;

/** Input of one test case. */
export type FunctionInput = Record<string, Json>;
export interface DesignInput {
  ops: string[];
  args: Json[][];
}
export type TestInput = FunctionInput | DesignInput;

// ---------------------------------------------------------------------------
// Building signatures from problem.json
// ---------------------------------------------------------------------------

export interface RawParam {
  name: string;
  type: string;
}

function buildParams(raw: RawParam[], where: string): Param[] {
  const seen = new Set<string>();
  return raw.map((p) => {
    const err = checkIdentifier(p.name, `${where}: parameter`);
    if (err) throw new Error(err);
    if (seen.has(p.name)) throw new Error(`${where}: duplicate parameter "${p.name}"`);
    seen.add(p.name);
    const type = parseType(p.type);
    if (type.kind === 'void') throw new Error(`${where}: parameter "${p.name}" cannot be void`);
    return { name: p.name, type };
  });
}

export function buildFunctionSignature(raw: {
  name: string;
  params: RawParam[];
  returns: string;
  outputParam?: string | undefined;
}): FunctionSignature {
  const err = checkIdentifier(raw.name, 'function name');
  if (err) throw new Error(err);
  const params = buildParams(raw.params, `function ${raw.name}`);
  const returns = parseType(raw.returns);
  const sig: FunctionSignature = { kind: 'function', name: raw.name, params, returns };
  if (raw.outputParam !== undefined) {
    const p = params.find((x) => x.name === raw.outputParam);
    if (!p) throw new Error(`outputParam "${raw.outputParam}" is not a parameter`);
    if (returns.kind !== 'void') throw new Error('a function with outputParam must return void');
    if (p.type.kind !== 'array') throw new Error('outputParam must be an array (it is modified in place)');
    if (p.type.elem.kind === 'list' || p.type.elem.kind === 'tree') {
      throw new Error('outputParam cannot be an array of ListNode/TreeNode');
    }
    sig.outputParam = raw.outputParam;
  } else if (returns.kind === 'void') {
    throw new Error('a void function needs an outputParam (otherwise there is nothing to check)');
  }
  return sig;
}

export function buildDesignSignature(raw: {
  className: string;
  init: { params: RawParam[] };
  methods: { name: string; params: RawParam[]; returns: string }[];
}): DesignSignature {
  // class names keep their spelling in every language (no snake_case in Rust)
  const err = checkIdentifier(raw.className, 'class name', { snakeCaseInRust: false });
  if (err) throw new Error(err);
  if (!/^[A-Z]/.test(raw.className)) throw new Error(`class name "${raw.className}" must start with an uppercase letter`);
  const seen = new Set<string>();
  const methods = raw.methods.map((m) => {
    const e = checkIdentifier(m.name, 'method name');
    if (e) throw new Error(e);
    if (seen.has(m.name)) throw new Error(`duplicate method "${m.name}"`);
    if (m.name === raw.className) throw new Error(`method "${m.name}" has the same name as the class`);
    seen.add(m.name);
    return { name: m.name, params: buildParams(m.params, `method ${m.name}`), returns: parseType(m.returns) };
  });
  if (methods.length === 0) throw new Error('a design class needs at least one method');
  return {
    kind: 'design',
    className: raw.className,
    init: { params: buildParams(raw.init.params, 'constructor') },
    methods,
  };
}

/** The type the judged answer has: return type, output parameter type, or (design) per-op types. */
export function answerType(sig: FunctionSignature): TypeExpr {
  if (sig.outputParam !== undefined) return sig.params.find((p) => p.name === sig.outputParam)!.type;
  return sig.returns;
}

// ---------------------------------------------------------------------------
// Value checking: does a JSON value fit a type?
// ---------------------------------------------------------------------------

const INT_MIN = -(2n ** 31n);
const INT_MAX = 2n ** 31n - 1n;
const LONG_MIN = -(2n ** 63n);
const LONG_MAX = 2n ** 63n - 1n;

/** Returns null if `v` is a valid value of type `t`, otherwise a description of the problem. */
export function checkValue(t: TypeExpr, v: Json, path = 'value'): string | null {
  switch (t.kind) {
    case 'void':
      return v === null ? null : `${path}: expected null`;
    case 'scalar':
      switch (t.name) {
        case 'int':
        case 'long': {
          if (!isIntegerLike(v)) return `${path}: expected an integer`;
          const b = toBigInt(v);
          const [lo, hi] = t.name === 'int' ? [INT_MIN, INT_MAX] : [LONG_MIN, LONG_MAX];
          if (b < lo || b > hi) return `${path}: ${b} is out of range for ${t.name}`;
          return null;
        }
        case 'double':
          if (typeof v === 'bigint') return null;
          return typeof v === 'number' && Number.isFinite(v) ? null : `${path}: expected a finite number`;
        case 'bool':
          return typeof v === 'boolean' ? null : `${path}: expected true or false`;
        case 'char':
          if (typeof v !== 'string' || v.length !== 1) return `${path}: expected a string with exactly one character`;
          return v.charCodeAt(0) < 128 && v.charCodeAt(0) > 0 ? null : `${path}: char must be ASCII (1..127)`;
        case 'string':
          if (typeof v !== 'string') return `${path}: expected a string`;
          if (/[\uD800-\uDFFF]/.test(v.replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, ''))) {
            return `${path}: string contains an unpaired surrogate`;
          }
          if (v.includes('\u0000')) return `${path}: string must not contain NUL characters`;
          return null;
      }
      break;
    case 'array': {
      if (!Array.isArray(v)) return `${path}: expected an array`;
      for (let i = 0; i < v.length; i++) {
        const e = checkValue(t.elem, v[i]!, `${path}[${i}]`);
        if (e) return e;
      }
      return null;
    }
    case 'list': {
      if (!Array.isArray(v)) return `${path}: expected an array of list values`;
      for (let i = 0; i < v.length; i++) {
        const e = checkValue({ kind: 'scalar', name: 'int' }, v[i]!, `${path}[${i}]`);
        if (e) return e;
      }
      return null;
    }
    case 'tree':
      return checkTree(v, path);
  }
  return `${path}: unsupported type ${typeToString(t)}`;
}

/** Level-order encoding with null for missing children; no trailing nulls; every value has a parent slot. */
function checkTree(v: Json, path: string): string | null {
  if (!Array.isArray(v)) return `${path}: expected a level-order array`;
  if (v.length === 0) return null;
  if (v[0] === null) return `${path}: the root must not be null (use [] for an empty tree)`;
  if (v[v.length - 1] === null) return `${path}: trailing nulls must be omitted`;
  let slots = 1; // free child slots of nodes seen so far, including the root slot
  for (let i = 0; i < v.length; i++) {
    if (slots === 0) return `${path}[${i}]: value has no parent (too many entries after null nodes)`;
    slots--;
    const x = v[i]!;
    if (x === null) continue;
    const e = checkValue({ kind: 'scalar', name: 'int' }, x, `${path}[${i}]`);
    if (e) return e;
    slots += 2;
  }
  return null;
}

/** Checks a whole test input against the signature. */
export function checkInput(sig: Signature, input: TestInput): string | null {
  if (sig.kind === 'function') {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) return 'input must be an object';
    const inp = input as FunctionInput;
    const names = sig.params.map((p) => p.name);
    for (const k of Object.keys(inp)) if (!names.includes(k)) return `unknown parameter "${k}"`;
    for (const p of sig.params) {
      if (!(p.name in inp)) return `missing parameter "${p.name}"`;
      const e = checkValue(p.type, inp[p.name]!, p.name);
      if (e) return e;
    }
    return null;
  }
  const d = input as DesignInput;
  if (!d || !Array.isArray(d.ops) || !Array.isArray(d.args)) return 'design input must have "ops" and "args" arrays';
  if (d.ops.length !== d.args.length) return '"ops" and "args" must have the same length';
  if (d.ops.length === 0) return 'design input needs at least the constructor call';
  for (let i = 0; i < d.ops.length; i++) {
    const op = d.ops[i];
    const args = d.args[i];
    if (!Array.isArray(args)) return `args[${i}] must be an array`;
    let params: Param[];
    if (i === 0) {
      if (op !== sig.className) return `ops[0] must be the constructor "${sig.className}"`;
      params = sig.init.params;
    } else {
      const m = sig.methods.find((x) => x.name === op);
      if (!m) return `ops[${i}]: unknown method "${String(op)}"`;
      params = m.params;
    }
    if (args.length !== params.length) return `args[${i}]: expected ${params.length} argument(s), got ${args.length}`;
    for (let j = 0; j < params.length; j++) {
      const e = checkValue(params[j]!.type, args[j]!, `args[${i}][${j}] (${params[j]!.name})`);
      if (e) return e;
    }
  }
  return null;
}

/** Type of the answer of one design op (constructor -> void). */
export function designOpReturnType(sig: DesignSignature, op: string, index: number): TypeExpr {
  if (index === 0) return { kind: 'void' };
  const m = sig.methods.find((x) => x.name === op);
  if (!m) throw new Error(`unknown method ${op}`);
  return m.returns;
}
