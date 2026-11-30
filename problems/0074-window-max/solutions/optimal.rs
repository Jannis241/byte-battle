use std::collections::VecDeque;

impl Solution {
    pub fn window_max(nums: Vec<i32>, k: i32) -> Vec<i32> {
        let k = k as usize;
        let mut window: VecDeque<usize> = VecDeque::with_capacity(k);
        let mut out = Vec::with_capacity(nums.len() + 1 - k);
        for i in 0..nums.len() {
            while let Some(&back) = window.back() {
                if nums[back] > nums[i] {
                    break;
                }
                window.pop_back();
            }
            window.push_back(i);
            if window[0] + k <= i {
                window.pop_front();
            }
            if i + 1 >= k {
                out.push(nums[window[0]]);
            }
        }
        out
    }
}
