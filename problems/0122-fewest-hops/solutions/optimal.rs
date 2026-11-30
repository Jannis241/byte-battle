impl Solution {
    pub fn fewest_hops(hops: Vec<i32>) -> i32 {
        let (mut used, mut end, mut farthest) = (0, 0usize, 0usize);
        for i in 0..hops.len().saturating_sub(1) {
            farthest = farthest.max(i + hops[i] as usize);
            if i == end {
                // every index of this level is done: one more hop
                used += 1;
                end = farthest;
            }
        }
        used
    }
}
