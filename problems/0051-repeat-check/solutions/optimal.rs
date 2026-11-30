use std::collections::HashSet;

impl Solution {
    pub fn has_repeat(nums: Vec<i32>) -> bool {
        let mut seen = HashSet::with_capacity(nums.len());
        // insert returns false when the value was already there
        nums.iter().any(|x| !seen.insert(*x))
    }
}
