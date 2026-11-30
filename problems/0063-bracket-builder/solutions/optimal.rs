impl Solution {
    pub fn build_brackets(n: i32) -> Vec<String> {
        fn build(n: usize, open: usize, close: usize, path: &mut String, out: &mut Vec<String>) {
            if path.len() == 2 * n {
                out.push(path.clone());
                return;
            }
            if open < n {
                path.push('(');
                build(n, open + 1, close, path, out);
                path.pop();
            }
            if close < open {
                path.push(')');
                build(n, open, close + 1, path, out);
                path.pop();
            }
        }
        let mut out = Vec::new();
        build(n as usize, 0, 0, &mut String::new(), &mut out);
        out
    }
}
