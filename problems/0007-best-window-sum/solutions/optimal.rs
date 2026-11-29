impl Solution {
    pub fn max_window_sum(nums: Vec<i32>, k: i32) -> i64 {
        let k = k as usize;
        let mut window: i64 = nums[..k].iter().map(|&x| x as i64).sum();
        let mut best = window;
        for i in k..nums.len() {
            window += nums[i] as i64 - nums[i - k] as i64;
            best = best.max(window);
        }
        best
    }
}
