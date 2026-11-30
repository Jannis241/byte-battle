impl Solution {
    pub fn can_make_target(triplets: Vec<Vec<i32>>, target: Vec<i32>) -> bool {
        let mut best = vec![0; 3];
        for t in &triplets {
            if (0..3).all(|j| t[j] <= target[j]) {
                // never overshoots: merge it in
                for j in 0..3 {
                    best[j] = best[j].max(t[j]);
                }
            }
        }
        best == target
    }
}
