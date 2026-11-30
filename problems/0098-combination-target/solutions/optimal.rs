impl Solution {
    pub fn combination_sum(mut candidates: Vec<i32>, target: i32) -> Vec<Vec<i32>> {
        candidates.sort_unstable();
        let mut out = Vec::new();
        Self::build(&candidates, 0, target, &mut Vec::new(), &mut out);
        out
    }

    fn build(candidates: &[i32], start: usize, remaining: i32, path: &mut Vec<i32>, out: &mut Vec<Vec<i32>>) {
        if remaining == 0 {
            out.push(path.clone());
            return;
        }
        for i in start..candidates.len() {
            let c = candidates[i];
            if c > remaining {
                break; // sorted: every later candidate is too large as well
            }
            path.push(c);
            Self::build(candidates, i, remaining - c, path, out); // i again: reuse allowed
            path.pop();
        }
    }
}
