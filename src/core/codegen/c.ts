import { capitalize, cDesignPrefix } from '../naming';
import { C_DEFINITIONS } from '../preludes';
import type { DesignSignature, FunctionSignature, Param, Signature } from '../signature';
import { type TypeExpr, arrayDepth, baseType, usesType } from '../types';

/** C type of a single (non-array) value. */
function cBase(t: TypeExpr): string {
  switch (t.kind) {
    case 'scalar':
      return { int: 'int', long: 'long long', double: 'double', bool: 'bool', char: 'char', string: 'char*' }[t.name];
    case 'list':
      return 'struct ListNode*';
    case 'tree':
      return 'struct TreeNode*';
    case 'void':
      return 'void';
    case 'array':
      throw new Error('cBase called with an array type');
  }
}

function cReadExpr(t: TypeExpr): string {
  switch (t.kind) {
    case 'scalar':
      return { int: 'bb__int()', long: 'bb__ll()', double: 'bb__dbl()', bool: 'bb__bool()', char: 'bb__char()', string: 'bb__str()' }[
        t.name
      ];
    case 'list':
      return 'bb__list()';
    case 'tree':
      return 'bb__tree()';
    default:
      throw new Error('cannot read this type');
  }
}

function cWriteStmt(t: TypeExpr, expr: string): string {
  switch (t.kind) {
    case 'scalar':
      return {
        int: `bb__w_ll((long long)(${expr}));`,
        long: `bb__w_ll(${expr});`,
        double: `bb__w_dbl(${expr});`,
        bool: `bb__w_bool(${expr});`,
        char: `bb__w_char(${expr});`,
        string: `bb__w_str(${expr});`,
      }[t.name];
    case 'list':
      return `bb__w_list(${expr});`;
    case 'tree':
      return `bb__w_tree(${expr});`;
    default:
      throw new Error('cannot write this type');
  }
}

function isChar(t: TypeExpr): boolean {
  return t.kind === 'scalar' && t.name === 'char';
}

/** Parameter declaration(s) in the user-facing signature. */
function cParamDecl(p: Param): string {
  const depth = arrayDepth(p.type);
  const b = cBase(baseType(p.type));
  if (depth === 0) return `${b} ${p.name}`;
  if (depth === 1) return `${b}* ${p.name}, int ${p.name}Size`;
  return `${b}** ${p.name}, int ${p.name}Size, int* ${p.name}ColSize`;
}

/** Return type and the extra out-parameters for array results. */
function cReturn(t: TypeExpr): { type: string; extra: string[] } {
  if (t.kind === 'void') return { type: 'void', extra: [] };
  const depth = arrayDepth(t);
  const b = cBase(baseType(t));
  if (depth === 0) return { type: b, extra: [] };
  if (depth === 1) return { type: `${b}*`, extra: ['int* returnSize'] };
  return { type: `${b}**`, extra: ['int* returnSize', 'int** returnColumnSizes'] };
}

function cFunctionHeader(name: string, leading: string[], params: Param[], returns: TypeExpr): string {
  const r = cReturn(returns);
  const all = [...leading, ...params.map(cParamDecl), ...r.extra];
  return `${r.type} ${name}(${all.join(', ')})`;
}

function returnComment(t: TypeExpr): string {
  const depth = arrayDepth(t);
  if (depth === 1) return '/**\n * Note: The returned array must be malloced, assume caller calls free().\n */\n';
  if (depth === 2) {
    return (
      '/**\n * Return an array of arrays of size *returnSize.\n' +
      ' * The sizes of the arrays are returned as *returnColumnSizes array.\n' +
      ' * Note: Both returned array and *columnSizes array must be malloced, assume caller calls free().\n */\n'
    );
  }
  return '';
}

const LIST_COMMENT = `/**
 * Definition for singly-linked list.
 * struct ListNode {
 *     int val;
 *     struct ListNode *next;
 * };
 */
`;

const TREE_COMMENT = `/**
 * Definition for a binary tree node.
 * struct TreeNode {
 *     int val;
 *     struct TreeNode *left;
 *     struct TreeNode *right;
 * };
 */
`;

function sigTypes(sig: Signature): TypeExpr[] {
  return sig.kind === 'function'
    ? [...sig.params.map((p) => p.type), sig.returns]
    : [...sig.init.params.map((p) => p.type), ...sig.methods.flatMap((m) => [...m.params.map((p) => p.type), m.returns])];
}

export function cDesignNames(sig: DesignSignature): { create: string; free: string; method: (name: string) => string } {
  const prefix = cDesignPrefix(sig.className);
  return { create: `${prefix}Create`, free: `${prefix}Free`, method: (n) => `${prefix}${capitalize(n)}` };
}

export function cStarter(sig: Signature): string {
  const types = sigTypes(sig);
  let s = '';
  if (types.some((t) => usesType(t, 'list'))) s += LIST_COMMENT;
  if (types.some((t) => usesType(t, 'tree'))) s += TREE_COMMENT;
  if (sig.kind === 'function') {
    const fsig: FunctionSignature = sig;
    s += returnComment(fsig.returns);
    s += `${cFunctionHeader(fsig.name, [], fsig.params, fsig.returns)} {\n    \n}\n`;
    return s;
  }
  const names = cDesignNames(sig);
  const cls = sig.className;
  s += `typedef struct {\n    \n} ${cls};\n\n\n`;
  s += `${cls}* ${names.create}(${sig.init.params.map(cParamDecl).join(', ') || 'void'}) {\n    \n}\n\n`;
  for (const m of sig.methods) {
    s += returnComment(m.returns);
    s += `${cFunctionHeader(names.method(m.name), [`${cls}* obj`], m.params, m.returns)} {\n    \n}\n\n`;
  }
  s += `void ${names.free}(${cls}* obj) {\n    \n}\n\n`;
  s += `/**\n * Your ${cls} struct will be instantiated and called as such:\n`;
  s += ` * ${cls}* obj = ${names.create}(${sig.init.params.map((p) => p.name).join(', ')});\n`;
  sig.methods.forEach((m, i) => {
    const call = `${names.method(m.name)}(${['obj', ...m.params.map((p) => p.name)].join(', ')})`;
    s += m.returns.kind === 'void' ? ` * ${call};\n` : ` * ${cReturn(m.returns).type} param${i + 1} = ${call};\n`;
  });
  s += ` * ${names.free}(obj);\n */\n`;
  return s;
}

// ---------------------------------------------------------------------------
// Harness
// ---------------------------------------------------------------------------

const PRELUDE = String.raw`/* Byte Battle test harness for C. Generated - do not edit. */
${C_DEFINITIONS}
#define BB__NODE_LIMIT 2000000LL

#ifdef BB_MEASURE_MEM
/* Memory analysis: count heap bytes so that a case can report the extra memory of the
   call instead of its time. A 16-byte header in front of each block keeps the size. */
static size_t bb__mem_cur, bb__mem_peak, bb__mem_base;
typedef struct { size_t n; size_t pad; } bb__mh;
static void *bb__m_malloc(size_t n) {
    bb__mh *h = (bb__mh *)malloc(sizeof(bb__mh) + n);
    if (!h) return NULL;
    h->n = n;
    bb__mem_cur += n;
    if (bb__mem_cur > bb__mem_peak) bb__mem_peak = bb__mem_cur;
    return h + 1;
}
static void *bb__m_calloc(size_t c, size_t s) {
    if (s && c > (size_t)-1 / s) return NULL;
    void *p = bb__m_malloc(c * s);
    if (p) memset(p, 0, c * s);
    return p;
}
static void bb__m_free(void *p) {
    if (!p) return;
    bb__mh *h = (bb__mh *)p - 1;
    bb__mem_cur -= h->n;
    free(h);
}
static void *bb__m_realloc(void *p, size_t n) {
    if (!p) return bb__m_malloc(n);
    bb__mh *h = (bb__mh *)p - 1;
    size_t old = h->n;
    bb__mh *q = (bb__mh *)realloc(h, sizeof(bb__mh) + n);
    if (!q) return NULL;
    q->n = n;
    bb__mem_cur = bb__mem_cur - old + n;
    if (bb__mem_cur > bb__mem_peak) bb__mem_peak = bb__mem_cur;
    return q + 1;
}
static char *bb__m_strdup(const char *s) {
    size_t n = strlen(s) + 1;
    char *p = (char *)bb__m_malloc(n);
    if (p) memcpy(p, s, n);
    return p;
}
#define malloc(n) bb__m_malloc(n)
#define calloc(c, s) bb__m_calloc(c, s)
#define realloc(p, n) bb__m_realloc(p, n)
#define free(p) bb__m_free(p)
#define strdup(s) bb__m_strdup(s)
static void bb__mem_begin(void) {
    bb__mem_base = bb__mem_cur;
    bb__mem_peak = bb__mem_cur;
}
static long long bb__mem_result(void) { return (long long)(bb__mem_peak - bb__mem_base); }
#else
#define bb__mem_begin() ((void)0)
#endif

static char *bb__in;
static size_t bb__in_len;
static size_t bb__in_pos;
static FILE *bb__res;
static char *bb__ob;
static size_t bb__ob_len;
static size_t bb__ob_cap;

static void *bb__alloc(size_t n) {
    void *p = malloc(n ? n : 1);
    if (!p) {
        fputs("out of memory in test harness\n", stderr);
        exit(3);
    }
    return p;
}

static void bb__load(const char *path) {
    FILE *f = fopen(path, "rb");
    if (!f) {
        fputs("cannot open tests\n", stderr);
        exit(3);
    }
    fseek(f, 0, SEEK_END);
    long n = ftell(f);
    fseek(f, 0, SEEK_SET);
    bb__in = (char *)bb__alloc((size_t)n + 1);
    if (fread(bb__in, 1, (size_t)n, f) != (size_t)n) {
        fputs("cannot read tests\n", stderr);
        exit(3);
    }
    bb__in[n] = 0;
    bb__in_len = (size_t)n;
    bb__in_pos = 0;
    fclose(f);
}

static void bb__skip(void) {
    while (bb__in_pos < bb__in_len && isspace((unsigned char)bb__in[bb__in_pos])) bb__in_pos++;
}

static long long bb__ll(void) {
    bb__skip();
    char *end;
    long long v = strtoll(bb__in + bb__in_pos, &end, 10);
    bb__in_pos = (size_t)(end - bb__in);
    return v;
}

static int bb__int(void) { return (int)bb__ll(); }

static double bb__dbl(void) {
    bb__skip();
    char *end;
    double v = strtod(bb__in + bb__in_pos, &end);
    bb__in_pos = (size_t)(end - bb__in);
    return v;
}

static bool bb__bool(void) { return bb__ll() != 0; }

static char bb__char(void) { return (char)bb__ll(); }

static char *bb__str(void) {
    bb__skip();
    size_t n = 0;
    while (bb__in[bb__in_pos] != ':') {
        n = n * 10 + (size_t)(bb__in[bb__in_pos] - '0');
        bb__in_pos++;
    }
    bb__in_pos++;
    char *s = (char *)bb__alloc(n + 1);
    memcpy(s, bb__in + bb__in_pos, n);
    s[n] = 0;
    bb__in_pos += n;
    return s;
}

static bool bb__isnull(void) {
    bb__skip();
    if (bb__in_pos < bb__in_len && bb__in[bb__in_pos] == '#') {
        bb__in_pos++;
        return true;
    }
    return false;
}

static struct ListNode *bb__list(void) {
    int n = bb__int();
    struct ListNode *head = NULL;
    struct ListNode **tail = &head;
    for (int i = 0; i < n; i++) {
        struct ListNode *node = (struct ListNode *)bb__alloc(sizeof(struct ListNode));
        node->val = bb__int();
        node->next = NULL;
        *tail = node;
        tail = &node->next;
    }
    return head;
}

static struct TreeNode *bb__tree(void) {
    int n = bb__int();
    if (n == 0) return NULL;
    struct TreeNode **nodes = (struct TreeNode **)bb__alloc(sizeof(struct TreeNode *) * (size_t)n);
    for (int i = 0; i < n; i++) {
        if (bb__isnull()) {
            nodes[i] = NULL;
            continue;
        }
        struct TreeNode *t = (struct TreeNode *)bb__alloc(sizeof(struct TreeNode));
        t->val = bb__int();
        t->left = NULL;
        t->right = NULL;
        nodes[i] = t;
    }
    struct TreeNode **queue = (struct TreeNode **)bb__alloc(sizeof(struct TreeNode *) * (size_t)n);
    int qh = 0, qt = 0;
    queue[qt++] = nodes[0];
    int i = 1;
    while (i < n && qh < qt) {
        struct TreeNode *p = queue[qh++];
        p->left = nodes[i];
        if (nodes[i]) queue[qt++] = nodes[i];
        i++;
        if (i < n) {
            p->right = nodes[i];
            if (nodes[i]) queue[qt++] = nodes[i];
            i++;
        }
    }
    struct TreeNode *root = nodes[0];
    free(nodes);
    free(queue);
    return root;
}

static void bb__reserve(size_t extra) {
    if (bb__ob_len + extra <= bb__ob_cap) return;
    size_t cap = bb__ob_cap ? bb__ob_cap : 4096;
    while (cap < bb__ob_len + extra) cap *= 2;
    char *p = (char *)realloc(bb__ob, cap);
    if (!p) {
        fputs("out of memory in test harness\n", stderr);
        exit(3);
    }
    bb__ob = p;
    bb__ob_cap = cap;
}

static void bb__put(char c) {
    bb__reserve(1);
    bb__ob[bb__ob_len++] = c;
}

static void bb__puts(const char *s) {
    size_t n = strlen(s);
    bb__reserve(n);
    memcpy(bb__ob + bb__ob_len, s, n);
    bb__ob_len += n;
}

static void bb__w_ll(long long v) {
    char b[32];
    snprintf(b, sizeof b, "%lld", v);
    bb__puts(b);
}

static void bb__w_bool(bool v) { bb__puts(v ? "true" : "false"); }

static void bb__w_strn(const char *s, size_t n) {
    static const char hex[] = "0123456789abcdef";
    bb__put('"');
    for (size_t i = 0; i < n; i++) {
        unsigned char c = (unsigned char)s[i];
        if (c == '"') bb__puts("\\\"");
        else if (c == '\\') bb__puts("\\\\");
        else if (c == '\n') bb__puts("\\n");
        else if (c == '\r') bb__puts("\\r");
        else if (c == '\t') bb__puts("\\t");
        else if (c < 0x20) {
            bb__puts("\\u00");
            bb__put(hex[c >> 4]);
            bb__put(hex[c & 15]);
        } else bb__put((char)c);
    }
    bb__put('"');
}

static void bb__w_str(const char *s) {
    if (!s) {
        bb__puts("null");
        return;
    }
    bb__w_strn(s, strlen(s));
}

static void bb__w_char(char c) { bb__w_strn(&c, 1); }

static void bb__w_dbl(double v) {
    if (!isfinite(v)) {
        bb__puts(isnan(v) ? "\"NaN\"" : (v > 0 ? "\"inf\"" : "\"-inf\""));
        return;
    }
    char b[64];
    for (int p = 1; p <= 17; p++) {
        snprintf(b, sizeof b, "%.*g", p, v);
        if (strtod(b, NULL) == v) break;
    }
    bb__puts(b);
}

static void bb__fail(const char *msg) {
    fflush(stdout);
    bb__ob_len = 0;
    bb__w_str(msg);
    fputs("E ", bb__res);
    fwrite(bb__ob, 1, bb__ob_len, bb__res);
    fputc('\n', bb__res);
    fclose(bb__res);
    exit(1);
}

static void bb__w_list(struct ListNode *h) {
    long long count = 0;
    bb__put('[');
    for (struct ListNode *p = h; p; p = p->next) {
        if (count) bb__put(',');
        if (++count > BB__NODE_LIMIT) bb__fail("The returned linked list contains a cycle (or more than 2,000,000 nodes).");
        bb__w_ll(p->val);
    }
    bb__put(']');
}

static void bb__w_tree(struct TreeNode *root) {
    size_t cap = 1024, qh = 0, qt = 0;
    long long count = 0;
    struct TreeNode **q = (struct TreeNode **)bb__alloc(cap * sizeof(struct TreeNode *));
    q[qt++] = root;
    while (qh < qt) {
        struct TreeNode *t = q[qh++];
        if (!t) continue;
        if (++count > BB__NODE_LIMIT) bb__fail("The returned tree contains a cycle (or more than 2,000,000 nodes).");
        if (qt + 2 > cap) {
            cap *= 2;
            struct TreeNode **nq = (struct TreeNode **)realloc(q, cap * sizeof(struct TreeNode *));
            if (!nq) bb__fail("out of memory while writing the tree");
            q = nq;
        }
        q[qt++] = t->left;
        q[qt++] = t->right;
    }
    while (qt > 0 && q[qt - 1] == NULL) qt--;
    bb__put('[');
    for (size_t i = 0; i < qt; i++) {
        if (i) bb__put(',');
        if (q[i]) bb__w_ll(q[i]->val);
        else bb__puts("null");
    }
    bb__put(']');
    free(q);
}

#ifdef _WIN32
__declspec(dllimport) int __stdcall QueryPerformanceCounter(long long *count);
__declspec(dllimport) int __stdcall QueryPerformanceFrequency(long long *freq);
static long long bb__now(void) {
    static long long freq = 0;
    long long c;
    if (!freq) QueryPerformanceFrequency(&freq);
    QueryPerformanceCounter(&c);
    return (long long)((double)c * (1e9 / (double)freq));
}
#elif defined(__APPLE__)
/* CLOCK_MONOTONIC only has microsecond resolution on macOS */
static long long bb__now(void) { return (long long)clock_gettime_nsec_np(CLOCK_UPTIME_RAW); }
#else
static long long bb__now(void) {
    struct timespec ts;
    clock_gettime(CLOCK_MONOTONIC, &ts);
    return (long long)ts.tv_sec * 1000000000LL + (long long)ts.tv_nsec;
}
#endif

#include "solution.c"
`;

const MAIN = String.raw`
#ifdef _WIN32
/* declared here instead of including <io.h>, whose POSIX names could clash with user code */
int __cdecl _setmode(int fd, int mode);
#endif

int main(int argc, char **argv) {
#ifdef _WIN32
    _setmode(_fileno(stdout), 0x8000); /* _O_BINARY: no "\n" -> "\r\n" translation */
#endif
#ifdef BB_DEBUG
    setvbuf(stdout, NULL, _IONBF, 0); /* debugger: show printed output right away */
#endif
    if (argc < 4) {
        fputs("usage: main <tests> <results> <nonce>\n", stderr);
        return 3;
    }
    bb__load(argv[1]);
    bb__res = fopen(argv[2], "wb");
    if (!bb__res) {
        fputs("cannot create result file\n", stderr);
        return 3;
    }
    const char *bb__nonce = argv[3];
    int bb__count = bb__int();
    for (int bb__t = 0; bb__t < bb__count; bb__t++) {
        bb__ob_len = 0;
        long long bb__ns = bb__case();
        fprintf(bb__res, "%lld ", bb__ns);
        fwrite(bb__ob, 1, bb__ob_len, bb__res);
        fputc('\n', bb__res);
        fflush(bb__res);
        printf("\x1f" "BBSEP%s\x1f\n", bb__nonce);
        fflush(stdout);
    }
    fclose(bb__res);
    return 0;
}
`;

/** Declares and reads one argument; returns the C expressions passed to the user function. */
function readParam(t: TypeExpr, v: string, ind: string): { code: string; args: string[] } {
  const depth = arrayDepth(t);
  const b = baseType(t);
  const ct = cBase(b);
  const rd = cReadExpr(b);
  if (depth === 0) return { code: `${ind}${ct} ${v} = ${rd};\n`, args: [v] };
  if (depth === 1) {
    let code = `${ind}int ${v}_n = bb__int();\n`;
    code += `${ind}${ct} *${v} = (${ct} *)bb__alloc(sizeof(${ct}) * ((size_t)${v}_n + 1));\n`;
    code += `${ind}for (int bb__i = 0; bb__i < ${v}_n; bb__i++) ${v}[bb__i] = ${rd};\n`;
    if (isChar(b)) code += `${ind}${v}[${v}_n] = 0;\n`;
    return { code, args: [v, `${v}_n`] };
  }
  let code = `${ind}int ${v}_n = bb__int();\n`;
  code += `${ind}${ct} **${v} = (${ct} **)bb__alloc(sizeof(${ct} *) * ((size_t)${v}_n + 1));\n`;
  code += `${ind}int *${v}_c = (int *)bb__alloc(sizeof(int) * ((size_t)${v}_n + 1));\n`;
  code += `${ind}for (int bb__i = 0; bb__i < ${v}_n; bb__i++) {\n`;
  code += `${ind}    int bb__m = bb__int();\n`;
  code += `${ind}    ${v}_c[bb__i] = bb__m;\n`;
  code += `${ind}    ${v}[bb__i] = (${ct} *)bb__alloc(sizeof(${ct}) * ((size_t)bb__m + 1));\n`;
  code += `${ind}    for (int bb__j = 0; bb__j < bb__m; bb__j++) ${v}[bb__i][bb__j] = ${rd};\n`;
  if (isChar(b)) code += `${ind}    ${v}[bb__i][bb__m] = 0;\n`;
  code += `${ind}}\n`;
  return { code, args: [v, `${v}_n`, `${v}_c`] };
}

/** Writes an array (depth 1 or 2) or a single value. */
function writeValue(t: TypeExpr, v: string, n: string | null, cols: string | null, ind: string): string {
  const depth = arrayDepth(t);
  const b = baseType(t);
  if (depth === 0) return `${ind}${cWriteStmt(b, v)}\n`;
  if (depth === 1) {
    let code = `${ind}bb__put('[');\n`;
    code += `${ind}for (int bb__i = 0; bb__i < ${n}; bb__i++) {\n`;
    code += `${ind}    if (bb__i) bb__put(',');\n`;
    code += `${ind}    ${cWriteStmt(b, `${v}[bb__i]`)}\n`;
    code += `${ind}}\n`;
    code += `${ind}bb__put(']');\n`;
    return code;
  }
  let code = `${ind}bb__put('[');\n`;
  code += `${ind}for (int bb__i = 0; bb__i < ${n}; bb__i++) {\n`;
  code += `${ind}    if (bb__i) bb__put(',');\n`;
  code += `${ind}    if (!${v}[bb__i] && ${cols}[bb__i] > 0) bb__fail("A row of the returned 2D array is NULL but its column size is greater than 0.");\n`;
  code += `${ind}    if (${cols}[bb__i] < 0) bb__fail("A column size of the returned 2D array is negative.");\n`;
  code += `${ind}    bb__put('[');\n`;
  code += `${ind}    for (int bb__j = 0; bb__j < ${cols}[bb__i]; bb__j++) {\n`;
  code += `${ind}        if (bb__j) bb__put(',');\n`;
  code += `${ind}        ${cWriteStmt(b, `${v}[bb__i][bb__j]`)}\n`;
  code += `${ind}    }\n`;
  code += `${ind}    bb__put(']');\n`;
  code += `${ind}}\n`;
  code += `${ind}bb__put(']');\n`;
  return code;
}

/**
 * Calls `callee`, measures the time into `timeVar` (declared or accumulated) and writes the result.
 */
function callAndWrite(callee: string, args: string[], returns: TypeExpr, ind: string, accumulate: boolean): string {
  // memory analysis is per function call; design classes only report time
  const memResult = `\n#ifdef BB_MEASURE_MEM\n${ind}bb__ns = bb__mem_result();\n#endif`;
  const timeStmt = accumulate ? `bb__ns += bb__now() - bb__t0;` : `long long bb__ns = bb__now() - bb__t0;${memResult}`;
  let code = accumulate ? '' : `${ind}bb__mem_begin();\n`;
  if (returns.kind === 'void') {
    code += `${ind}long long bb__t0 = bb__now();\n`;
    code += `${ind}${callee}(${args.join(', ')});\n`;
    code += `${ind}${timeStmt}\n`;
    return code;
  }
  const depth = arrayDepth(returns);
  const b = baseType(returns);
  const ct = cBase(b);
  if (depth === 0) {
    code += `${ind}long long bb__t0 = bb__now();\n`;
    code += `${ind}${ct} bb__r = ${callee}(${args.join(', ')});\n`;
    code += `${ind}${timeStmt}\n`;
    code += writeValue(returns, 'bb__r', null, null, ind);
    return code;
  }
  if (depth === 1) {
    code += `${ind}int bb__rn = 0;\n`;
    code += `${ind}long long bb__t0 = bb__now();\n`;
    code += `${ind}${ct} *bb__r = ${callee}(${[...args, '&bb__rn'].join(', ')});\n`;
    code += `${ind}${timeStmt}\n`;
    code += `${ind}if (bb__rn < 0) bb__fail("*returnSize is negative.");\n`;
    code += `${ind}if (!bb__r && bb__rn > 0) bb__fail("The function returned NULL but *returnSize is greater than 0.");\n`;
    code += writeValue(returns, 'bb__r', 'bb__rn', null, ind);
    return code;
  }
  code += `${ind}int bb__rn = 0;\n`;
  code += `${ind}int *bb__rc = NULL;\n`;
  code += `${ind}long long bb__t0 = bb__now();\n`;
  code += `${ind}${ct} **bb__r = ${callee}(${[...args, '&bb__rn', '&bb__rc'].join(', ')});\n`;
  code += `${ind}${timeStmt}\n`;
  code += `${ind}if (bb__rn < 0) bb__fail("*returnSize is negative.");\n`;
  code += `${ind}if (!bb__r && bb__rn > 0) bb__fail("The function returned NULL but *returnSize is greater than 0.");\n`;
  code += `${ind}if (!bb__rc && bb__rn > 0) bb__fail("*returnColumnSizes was not set.");\n`;
  code += writeValue(returns, 'bb__r', 'bb__rn', 'bb__rc', ind);
  return code;
}

function functionCase(sig: FunctionSignature): string {
  const ind = '    ';
  let code = 'static long long bb__case(void) {\n';
  const args: string[] = [];
  const reads = sig.params.map((p, i) => readParam(p.type, `bb__a${i}`, ind));
  for (const r of reads) {
    code += r.code;
    args.push(...r.args);
  }
  code += callAndWrite(sig.name, args, sig.returns, ind, false);
  if (sig.outputParam !== undefined) {
    const idx = sig.params.findIndex((p) => p.name === sig.outputParam);
    const p = sig.params[idx]!;
    const r = reads[idx]!;
    code += writeValue(p.type, r.args[0]!, r.args[1] ?? null, r.args[2] ?? null, ind);
  }
  code += `${ind}return bb__ns;\n}\n`;
  return code;
}

function designCase(sig: DesignSignature): string {
  const names = cDesignNames(sig);
  const cls = sig.className;
  let code = 'static long long bb__case(void) {\n';
  code += '    int bb__n = bb__int();\n';
  code += `    ${cls} *bb__obj = NULL;\n`;
  code += '    long long bb__ns = 0;\n';
  code += "    bb__put('[');\n";
  code += '    for (int bb__k = 0; bb__k < bb__n; bb__k++) {\n';
  code += "        if (bb__k) bb__put(',');\n";
  code += '        int bb__op = bb__int();\n';
  code += '        switch (bb__op) {\n';
  const ind = '            ';
  {
    code += '        case 0: {\n';
    const args: string[] = [];
    sig.init.params.forEach((p, i) => {
      const r = readParam(p.type, `bb__a${i}`, ind);
      code += r.code;
      args.push(...r.args);
    });
    code += `${ind}long long bb__t0 = bb__now();\n`;
    code += `${ind}bb__obj = ${names.create}(${args.join(', ')});\n`;
    code += `${ind}bb__ns += bb__now() - bb__t0;\n`;
    code += `${ind}bb__puts("null");\n`;
    code += `${ind}break;\n`;
    code += '        }\n';
  }
  sig.methods.forEach((m, mi) => {
    code += `        case ${mi + 1}: {\n`;
    const args: string[] = ['bb__obj'];
    m.params.forEach((p, i) => {
      const r = readParam(p.type, `bb__a${i}`, ind);
      code += r.code;
      args.push(...r.args);
    });
    code += callAndWrite(names.method(m.name), args, m.returns, ind, true);
    if (m.returns.kind === 'void') code += `${ind}bb__puts("null");\n`;
    code += `${ind}break;\n`;
    code += '        }\n';
  });
  code += '        default:\n';
  code += '            bb__fail("invalid operation index in test input");\n';
  code += '        }\n';
  code += '    }\n';
  code += "    bb__put(']');\n";
  code += `    if (bb__obj) ${names.free}(bb__obj);\n`;
  code += '    return bb__ns;\n}\n';
  return code;
}

export function cHarness(sig: Signature): string {
  const caseFn = sig.kind === 'function' ? functionCase(sig) : designCase(sig);
  return PRELUDE + '\n' + caseFn + MAIN;
}
