/**
 * Language-neutral type system for problem signatures.
 *
 * Supported:  int, long, double, bool, char, string   (scalars)
 *             T[] and T[][] of scalars                 (arrays)
 *             ListNode, TreeNode and their 1-D arrays  (linked structures)
 *             void                                     (return type only)
 */

export type ScalarName = 'int' | 'long' | 'double' | 'bool' | 'char' | 'string';

export type TypeExpr =
  | { kind: 'scalar'; name: ScalarName }
  | { kind: 'array'; elem: TypeExpr }
  | { kind: 'list' }
  | { kind: 'tree' }
  | { kind: 'void' };

const SCALARS: ReadonlySet<string> = new Set<ScalarName>(['int', 'long', 'double', 'bool', 'char', 'string']);

export const MAX_ARRAY_DEPTH = 2;

export function parseType(src: string): TypeExpr {
  let s = src.trim();
  let depth = 0;
  while (s.endsWith('[]')) {
    depth++;
    s = s.slice(0, -2).trimEnd();
  }
  let base: TypeExpr;
  if (SCALARS.has(s)) base = { kind: 'scalar', name: s as ScalarName };
  else if (s === 'ListNode') base = { kind: 'list' };
  else if (s === 'TreeNode') base = { kind: 'tree' };
  else if (s === 'void') base = { kind: 'void' };
  else throw new Error(`unknown type "${src}"`);

  if (base.kind === 'void' && depth > 0) throw new Error(`"${src}": arrays of void are not allowed`);
  if ((base.kind === 'list' || base.kind === 'tree') && depth > 1) {
    throw new Error(`"${src}": only one-dimensional arrays of ${s} are supported`);
  }
  if (depth > MAX_ARRAY_DEPTH) throw new Error(`"${src}": at most ${MAX_ARRAY_DEPTH} array dimensions are supported`);

  let t: TypeExpr = base;
  for (let i = 0; i < depth; i++) t = { kind: 'array', elem: t };
  return t;
}

export function typeToString(t: TypeExpr): string {
  switch (t.kind) {
    case 'scalar':
      return t.name;
    case 'array':
      return `${typeToString(t.elem)}[]`;
    case 'list':
      return 'ListNode';
    case 'tree':
      return 'TreeNode';
    case 'void':
      return 'void';
  }
}

export function arrayDepth(t: TypeExpr): number {
  return t.kind === 'array' ? 1 + arrayDepth(t.elem) : 0;
}

/** The innermost non-array type. */
export function baseType(t: TypeExpr): TypeExpr {
  return t.kind === 'array' ? baseType(t.elem) : t;
}

export function usesType(t: TypeExpr, kind: 'list' | 'tree'): boolean {
  return baseType(t).kind === kind;
}

export function containsDouble(t: TypeExpr): boolean {
  const b = baseType(t);
  return b.kind === 'scalar' && b.name === 'double';
}
