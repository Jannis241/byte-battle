use std::collections::HashSet;

impl Solution {
    pub fn longest_streak(nums: Vec<i32>) -> i32 {
        let values: HashSet<i64> = nums.iter().map(|&x| x as i64).collect();
        let mut best = 0;
        for &x in &values {
            if !values.contains(&(x - 1)) {
                let mut y = x;
                while values.contains(&(y + 1)) {
                    y += 1;
                }
                best = best.max(y - x + 1);
            }
        }
        best as i32
    }
}
