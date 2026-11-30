use std::collections::HashMap;

impl Solution {
    pub fn count_ranges(nums: Vec<i32>, k: i32) -> i64 {
        let mut count: HashMap<i64, i64> = HashMap::with_capacity(nums.len() + 1);
        count.insert(0, 1);
        let (mut prefix, mut ranges) = (0i64, 0i64);
        for x in nums {
            prefix += x as i64;
            ranges += count.get(&(prefix - k as i64)).copied().unwrap_or(0);
            *count.entry(prefix).or_insert(0) += 1;
        }
        ranges
    }
}
