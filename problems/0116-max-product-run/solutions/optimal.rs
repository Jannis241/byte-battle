impl Solution {
    pub fn max_product(nums: Vec<i32>) -> i32 {
        let (mut best, mut hi, mut lo) = (nums[0], nums[0], nums[0]); // extremes of runs ending here
        for &x in &nums[1..] {
            let (a, b) = (x * hi, x * lo);
            hi = x.max(a).max(b);
            lo = x.min(a).min(b);
            best = best.max(hi);
        }
        best
    }
}
