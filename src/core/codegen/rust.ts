import { toSnakeCase } from '../naming';
import { RUST_DEFINITIONS } from '../preludes';
import type { DesignSignature, FunctionSignature, Param, Signature } from '../signature';
import { type TypeExpr, usesType } from '../types';

export function rustType(t: TypeExpr): string {
  switch (t.kind) {
    case 'scalar':
      return { int: 'i32', long: 'i64', double: 'f64', bool: 'bool', char: 'char', string: 'String' }[t.name];
    case 'array':
      return `Vec<${rustType(t.elem)}>`;
    case 'list':
      return 'Option<Box<ListNode>>';
    case 'tree':
      return 'Option<Rc<RefCell<TreeNode>>>';
    case 'void':
      return '()';
  }
}

function sigTypes(sig: Signature): TypeExpr[] {
  return sig.kind === 'function'
    ? [...sig.params.map((p) => p.type), sig.returns]
    : [...sig.init.params.map((p) => p.type), ...sig.methods.flatMap((m) => [...m.params.map((p) => p.type), m.returns])];
}

const LIST_COMMENT = `// Definition for singly-linked list.
// #[derive(PartialEq, Eq, Clone, Debug)]
// pub struct ListNode {
//     pub val: i32,
//     pub next: Option<Box<ListNode>>,
// }
//
// impl ListNode {
//     #[inline]
//     pub fn new(val: i32) -> Self {
//         ListNode { next: None, val }
//     }
// }
`;

const TREE_COMMENT = `// Definition for a binary tree node.
// #[derive(Debug, PartialEq, Eq)]
// pub struct TreeNode {
//     pub val: i32,
//     pub left: Option<Rc<RefCell<TreeNode>>>,
//     pub right: Option<Rc<RefCell<TreeNode>>>,
// }
//
// impl TreeNode {
//     #[inline]
//     pub fn new(val: i32) -> Self {
//         TreeNode { val, left: None, right: None }
//     }
// }
use std::cell::RefCell;
use std::rc::Rc;
`;

function paramDecl(p: Param, mutable: boolean): string {
  return `${toSnakeCase(p.name)}: ${mutable ? '&mut ' : ''}${rustType(p.type)}`;
}

function retSuffix(t: TypeExpr): string {
  return t.kind === 'void' ? '' : ` -> ${rustType(t)}`;
}

function functionStarter(sig: FunctionSignature): string {
  const params = sig.params.map((p) => paramDecl(p, p.name === sig.outputParam)).join(', ');
  return `impl Solution {\n    pub fn ${toSnakeCase(sig.name)}(${params})${retSuffix(sig.returns)} {\n        todo!()\n    }\n}\n`;
}

function designStarter(sig: DesignSignature): string {
  let s = `struct ${sig.className} {\n\n}\n\n`;
  s += `/**\n * Methods take \`&mut self\` so they can change the object.\n * Use \`&self\` for methods that only read it.\n */\n`;
  s += `impl ${sig.className} {\n\n`;
  s += `    fn new(${sig.init.params.map((p) => paramDecl(p, false)).join(', ')}) -> Self {\n        todo!()\n    }\n`;
  for (const m of sig.methods) {
    const params = ['&mut self', ...m.params.map((p) => paramDecl(p, false))].join(', ');
    s += `\n    fn ${toSnakeCase(m.name)}(${params})${retSuffix(m.returns)} {\n        todo!()\n    }\n`;
  }
  // a plain block comment: a doc comment (/**) at the end of a file is a compile error
  s += `}\n\n/*\n * Your ${sig.className} object will be instantiated and called as such:\n`;
  s += ` * let mut obj = ${sig.className}::new(${sig.init.params.map((p) => toSnakeCase(p.name)).join(', ')});\n`;
  sig.methods.forEach((m, i) => {
    const call = `obj.${toSnakeCase(m.name)}(${m.params.map((p) => toSnakeCase(p.name)).join(', ')})`;
    s += m.returns.kind === 'void' ? ` * ${call};\n` : ` * let ret_${i + 1}: ${rustType(m.returns)} = ${call};\n`;
  });
  s += ' */\n';
  return s;
}

export function rustStarter(sig: Signature): string {
  const types = sigTypes(sig);
  let head = '';
  if (types.some((t) => usesType(t, 'list'))) head += LIST_COMMENT;
  if (types.some((t) => usesType(t, 'tree'))) head += TREE_COMMENT;
  if (head) head += '\n';
  const body = sig.kind === 'function' ? functionStarter(sig) : designStarter(sig);
  return head + body;
}

export const RUST_THREAD_STACK_MB = 512;

const PRELUDE = String.raw`// Byte Battle test harness for Rust. Generated - do not edit.
#![allow(warnings)]

${RUST_DEFINITIONS}
include!("solution.rs");

#[cfg(bb_measure_mem)]
#[global_allocator]
static __BB_ALLOC: __bb::mem::Counting = __bb::mem::Counting;

mod __bb {
    use super::{ListNode, TreeNode};

    /// Memory analysis (built with --cfg bb_measure_mem): counts heap bytes so that a
    /// case can report the extra memory of the call instead of its time.
    #[cfg(bb_measure_mem)]
    pub mod mem {
        use std::alloc::{GlobalAlloc, Layout, System};
        use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

        pub struct Counting;
        static CUR: AtomicUsize = AtomicUsize::new(0);
        static PEAK: AtomicUsize = AtomicUsize::new(0);
        static BASE: AtomicUsize = AtomicUsize::new(0);

        fn grow(n: usize) {
            let c = CUR.fetch_add(n, Relaxed) + n;
            PEAK.fetch_max(c, Relaxed);
        }

        unsafe impl GlobalAlloc for Counting {
            unsafe fn alloc(&self, l: Layout) -> *mut u8 {
                let p = System.alloc(l);
                if !p.is_null() {
                    grow(l.size());
                }
                p
            }
            unsafe fn alloc_zeroed(&self, l: Layout) -> *mut u8 {
                let p = System.alloc_zeroed(l);
                if !p.is_null() {
                    grow(l.size());
                }
                p
            }
            unsafe fn dealloc(&self, p: *mut u8, l: Layout) {
                System.dealloc(p, l);
                CUR.fetch_sub(l.size(), Relaxed);
            }
            unsafe fn realloc(&self, p: *mut u8, l: Layout, n: usize) -> *mut u8 {
                let q = System.realloc(p, l, n);
                if !q.is_null() {
                    if n > l.size() {
                        grow(n - l.size());
                    } else {
                        CUR.fetch_sub(l.size() - n, Relaxed);
                    }
                }
                q
            }
        }

        pub fn begin() {
            let c = CUR.load(Relaxed);
            BASE.store(c, Relaxed);
            PEAK.store(c, Relaxed);
        }

        pub fn result() -> u128 {
            PEAK.load(Relaxed).saturating_sub(BASE.load(Relaxed)) as u128
        }
    }

    #[cfg(not(bb_measure_mem))]
    pub mod mem {
        pub fn begin() {}
        pub fn result() -> u128 {
            0
        }
    }

    use std::cell::RefCell;
    use std::collections::VecDeque;
    use std::rc::Rc;

    const NODE_LIMIT: usize = 2_000_000;

    pub struct Rd {
        b: Vec<u8>,
        p: usize,
    }

    impl Rd {
        pub fn open(path: &str) -> Rd {
            Rd { b: std::fs::read(path).expect("cannot read tests"), p: 0 }
        }
        fn skip(&mut self) {
            while self.p < self.b.len() && self.b[self.p].is_ascii_whitespace() {
                self.p += 1;
            }
        }
        fn tok(&mut self) -> &str {
            self.skip();
            let s = self.p;
            while self.p < self.b.len() && !self.b[self.p].is_ascii_whitespace() {
                self.p += 1;
            }
            std::str::from_utf8(&self.b[s..self.p]).expect("bad token")
        }
        pub fn num<T: std::str::FromStr>(&mut self) -> T {
            let t = self.tok();
            match t.parse::<T>() {
                Ok(v) => v,
                Err(_) => panic!("bad number token {:?}", t),
            }
        }
        pub fn null(&mut self) -> bool {
            self.skip();
            if self.p < self.b.len() && self.b[self.p] == b'#' {
                self.p += 1;
                true
            } else {
                false
            }
        }
        pub fn string(&mut self) -> String {
            self.skip();
            let s = self.p;
            while self.b[self.p] != b':' {
                self.p += 1;
            }
            let n: usize = std::str::from_utf8(&self.b[s..self.p]).unwrap().parse().unwrap();
            self.p += 1;
            let v = self.b[self.p..self.p + n].to_vec();
            self.p += n;
            String::from_utf8(v).expect("bad utf-8 in test input")
        }
    }

    pub trait Input: Sized {
        fn read(r: &mut Rd) -> Self;
    }
    impl Input for i32 {
        fn read(r: &mut Rd) -> Self {
            r.num()
        }
    }
    impl Input for i64 {
        fn read(r: &mut Rd) -> Self {
            r.num()
        }
    }
    impl Input for f64 {
        fn read(r: &mut Rd) -> Self {
            r.num()
        }
    }
    impl Input for bool {
        fn read(r: &mut Rd) -> Self {
            r.num::<u8>() != 0
        }
    }
    impl Input for char {
        fn read(r: &mut Rd) -> Self {
            char::from_u32(r.num::<u32>()).expect("bad char")
        }
    }
    impl Input for String {
        fn read(r: &mut Rd) -> Self {
            r.string()
        }
    }
    impl<T: Input> Input for Vec<T> {
        fn read(r: &mut Rd) -> Self {
            let n: usize = r.num();
            let mut v = Vec::with_capacity(n);
            for _ in 0..n {
                v.push(T::read(r));
            }
            v
        }
    }
    impl Input for Option<Box<ListNode>> {
        fn read(r: &mut Rd) -> Self {
            let vals: Vec<i32> = Input::read(r);
            let mut head: Option<Box<ListNode>> = None;
            for &x in vals.iter().rev() {
                let mut node = Box::new(ListNode::new(x));
                node.next = head;
                head = Some(node);
            }
            head
        }
    }
    impl Input for Option<Rc<RefCell<TreeNode>>> {
        fn read(r: &mut Rd) -> Self {
            let n: usize = r.num();
            let mut nodes: Vec<Option<Rc<RefCell<TreeNode>>>> = Vec::with_capacity(n);
            for _ in 0..n {
                if r.null() {
                    nodes.push(None);
                } else {
                    nodes.push(Some(Rc::new(RefCell::new(TreeNode::new(r.num())))));
                }
            }
            if n == 0 {
                return None;
            }
            let mut queue: VecDeque<Rc<RefCell<TreeNode>>> = VecDeque::new();
            queue.push_back(nodes[0].clone().expect("root must not be null"));
            let mut i = 1;
            while i < n {
                let parent = match queue.pop_front() {
                    Some(p) => p,
                    None => break,
                };
                if let Some(c) = &nodes[i] {
                    queue.push_back(c.clone());
                }
                parent.borrow_mut().left = nodes[i].clone();
                i += 1;
                if i < n {
                    if let Some(c) = &nodes[i] {
                        queue.push_back(c.clone());
                    }
                    parent.borrow_mut().right = nodes[i].clone();
                    i += 1;
                }
            }
            nodes[0].clone()
        }
    }

    pub fn json_str(s: &str, o: &mut String) {
        o.push('"');
        for c in s.chars() {
            match c {
                '"' => o.push_str("\\\""),
                '\\' => o.push_str("\\\\"),
                '\n' => o.push_str("\\n"),
                '\r' => o.push_str("\\r"),
                '\t' => o.push_str("\\t"),
                c if (c as u32) < 0x20 => o.push_str(&format!("\\u{:04x}", c as u32)),
                c => o.push(c),
            }
        }
        o.push('"');
    }

    pub trait Output {
        fn write(&self, o: &mut String);
    }
    impl Output for () {
        fn write(&self, o: &mut String) {
            o.push_str("null");
        }
    }
    impl Output for i32 {
        fn write(&self, o: &mut String) {
            o.push_str(&self.to_string());
        }
    }
    impl Output for i64 {
        fn write(&self, o: &mut String) {
            o.push_str(&self.to_string());
        }
    }
    impl Output for f64 {
        fn write(&self, o: &mut String) {
            if self.is_finite() {
                o.push_str(&format!("{:?}", self));
            } else {
                json_str(&format!("{}", self), o);
            }
        }
    }
    impl Output for bool {
        fn write(&self, o: &mut String) {
            o.push_str(if *self { "true" } else { "false" });
        }
    }
    impl Output for char {
        fn write(&self, o: &mut String) {
            let mut b = [0u8; 4];
            json_str(self.encode_utf8(&mut b), o);
        }
    }
    impl Output for String {
        fn write(&self, o: &mut String) {
            json_str(self, o);
        }
    }
    impl<T: Output> Output for Vec<T> {
        fn write(&self, o: &mut String) {
            o.push('[');
            for (i, x) in self.iter().enumerate() {
                if i > 0 {
                    o.push(',');
                }
                x.write(o);
            }
            o.push(']');
        }
    }
    impl Output for Option<Box<ListNode>> {
        fn write(&self, o: &mut String) {
            o.push('[');
            let mut cur = self.as_ref();
            let mut first = true;
            while let Some(node) = cur {
                if !first {
                    o.push(',');
                }
                first = false;
                o.push_str(&node.val.to_string());
                cur = node.next.as_ref();
            }
            o.push(']');
        }
    }
    impl Output for Option<Rc<RefCell<TreeNode>>> {
        fn write(&self, o: &mut String) {
            let mut items: Vec<Option<i32>> = Vec::new();
            let mut queue: VecDeque<Option<Rc<RefCell<TreeNode>>>> = VecDeque::new();
            queue.push_back(self.clone());
            let mut seen = 0usize;
            while let Some(entry) = queue.pop_front() {
                match entry {
                    None => items.push(None),
                    Some(rc) => {
                        seen += 1;
                        if seen > NODE_LIMIT {
                            panic!("The returned tree contains a cycle (or more than 2,000,000 nodes).");
                        }
                        let node = rc.borrow();
                        items.push(Some(node.val));
                        queue.push_back(node.left.clone());
                        queue.push_back(node.right.clone());
                    }
                }
            }
            while let Some(None) = items.last() {
                items.pop();
            }
            o.push('[');
            for (i, x) in items.iter().enumerate() {
                if i > 0 {
                    o.push(',');
                }
                match x {
                    Some(v) => o.push_str(&v.to_string()),
                    None => o.push_str("null"),
                }
            }
            o.push(']');
        }
    }
}

fn main() {
    let args: Vec<String> = std::env::args().collect();
    let worker = std::thread::Builder::new()
        .name("solution".to_string())
        .stack_size(__STACK__ * 1024 * 1024)
        .spawn(move || __bb_main(args))
        .expect("cannot start solution thread");
    let code = match worker.join() {
        Ok(c) => c,
        Err(_) => 101,
    };
    {
        use std::io::Write;
        let _ = std::io::stdout().flush();
    }
    std::process::exit(code);
}

fn __bb_main(args: Vec<String>) -> i32 {
    use std::io::Write;
    let mut __bb_rd = __bb::Rd::open(&args[1]);
    let mut __bb_out = std::io::BufWriter::new(std::fs::File::create(&args[2]).expect("cannot create result file"));
    let __bb_sep = format!("\x1fBBSEP{}\x1f\n", args[3]);
    let __bb_count: usize = __bb_rd.num();
    for _ in 0..__bb_count {
        let mut __bb_line = String::new();
        let __bb_ns = __bb_case(&mut __bb_rd, &mut __bb_line);
        write!(__bb_out, "{} {}\n", __bb_ns, __bb_line).expect("cannot write result");
        __bb_out.flush().expect("cannot write result");
        print!("{}", __bb_sep);
        std::io::stdout().flush().expect("cannot write stdout");
    }
    0
}
`;

function readArg(p: Param, i: number, mutable: boolean): string {
  const ty = rustType(p.type);
  return `    let ${mutable ? 'mut ' : ''}__bb_a${i}: ${ty} = <${ty} as __bb::Input>::read(__bb_rd);\n`;
}

function functionCase(sig: FunctionSignature): string {
  let s = 'fn __bb_case(__bb_rd: &mut __bb::Rd, __bb_o: &mut String) -> u128 {\n';
  sig.params.forEach((p, i) => (s += readArg(p, i, p.name === sig.outputParam)));
  const args = sig.params.map((p, i) => (p.name === sig.outputParam ? `&mut __bb_a${i}` : `__bb_a${i}`)).join(', ');
  s += '    __bb::mem::begin();\n';
  s += '    let __bb_t0 = std::time::Instant::now();\n';
  s += `    let __bb_r = Solution::${toSnakeCase(sig.name)}(${args});\n`;
  s += '    let __bb_ns = __bb_t0.elapsed().as_nanos();\n';
  s += '    let __bb_ns = if cfg!(bb_measure_mem) { __bb::mem::result() } else { __bb_ns };\n';
  if (sig.outputParam !== undefined) {
    const idx = sig.params.findIndex((p) => p.name === sig.outputParam);
    s += `    __bb::Output::write(&__bb_a${idx}, __bb_o);\n`;
  } else {
    s += '    __bb::Output::write(&__bb_r, __bb_o);\n';
  }
  s += '    __bb_ns\n}\n';
  return s;
}

function designCase(sig: DesignSignature): string {
  const cls = sig.className;
  let s = 'fn __bb_case(__bb_rd: &mut __bb::Rd, __bb_o: &mut String) -> u128 {\n';
  s += '    let __bb_n: usize = __bb_rd.num();\n';
  s += `    let mut __bb_obj: Option<${cls}> = None;\n`;
  s += '    let mut __bb_ns: u128 = 0;\n';
  s += "    __bb_o.push('[');\n";
  s += '    for __bb_k in 0..__bb_n {\n';
  s += "        if __bb_k > 0 {\n            __bb_o.push(',');\n        }\n";
  s += '        let __bb_m: usize = __bb_rd.num();\n';
  s += '        match __bb_m {\n';
  const indent = (code: string) =>
    code
      .split('\n')
      .map((l) => (l ? '        ' + l : l))
      .join('\n');
  // constructor
  {
    let c = '    0 => {\n';
    sig.init.params.forEach((p, i) => (c += '    ' + readArg(p, i, false)));
    const args = sig.init.params.map((_, i) => `__bb_a${i}`).join(', ');
    c += '        let __bb_t0 = std::time::Instant::now();\n';
    c += `        __bb_obj = Some(${cls}::new(${args}));\n`;
    c += '        __bb_ns += __bb_t0.elapsed().as_nanos();\n';
    c += '        __bb_o.push_str("null");\n';
    c += '    }\n';
    s += indent(c);
  }
  sig.methods.forEach((m, mi) => {
    let c = `    ${mi + 1} => {\n`;
    m.params.forEach((p, i) => (c += '    ' + readArg(p, i, false)));
    const args = m.params.map((_, i) => `__bb_a${i}`).join(', ');
    c += '        let __bb_self = __bb_obj.as_mut().expect("the constructor was not called");\n';
    c += '        let __bb_t0 = std::time::Instant::now();\n';
    c += `        let __bb_r = __bb_self.${toSnakeCase(m.name)}(${args});\n`;
    c += '        __bb_ns += __bb_t0.elapsed().as_nanos();\n';
    c += '        __bb::Output::write(&__bb_r, __bb_o);\n';
    c += '    }\n';
    s += indent(c);
  });
  s += '            _ => panic!("invalid operation index"),\n';
  s += '        }\n    }\n';
  s += "    __bb_o.push(']');\n";
  s += '    __bb_ns\n}\n';
  return s;
}

export function rustHarness(sig: Signature): string {
  const prelude = PRELUDE.replaceAll('__STACK__', () => String(RUST_THREAD_STACK_MB));
  const caseFn = sig.kind === 'function' ? functionCase(sig) : designCase(sig);
  return prelude + '\n' + caseFn;
}
