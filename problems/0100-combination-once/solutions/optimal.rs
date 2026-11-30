impl Solution {
    pub fn combination_sum2(mut candidates: Vec<i32>, target: i32) -> Vec<Vec<i32>> {
        candidates.sort_unstable();
        let mut out = Vec::new();
        Self::build(&candidates, 0, target, &mut Vec::new(), &mut out);
        out
    }

    fn build(c: &[i32], start: usize, remaining: i32, path: &mut Vec<i32>, out: &mut Vec<Vec<i32>>) {
        if remaining == 0 {
            out.push(path.clone());
            return;
        }
        for i in start..c.len() {
            if i > start && c[i] == c[i - 1] {
                continue; // this value was already tried at this level
            }
            if c[i] > remaining {
                break; // sorted: every later candidate is too large as well
            }
            path.push(c[i]);
            Self::build(c, i + 1, remaining - c[i], path, out);
            path.pop();
        }
    }
}
