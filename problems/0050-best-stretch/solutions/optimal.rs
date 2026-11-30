impl Solution {
    pub fn best_stretch(gains: Vec<i32>) -> i32 {
        let (mut cur, mut best) = (gains[0], gains[0]);
        for &x in &gains[1..] {
            cur = if cur < 0 { x } else { cur + x };
            best = best.max(cur);
        }
        best
    }
}
