impl Solution {
    pub fn missing_number(nums: Vec<i32>) -> i32 {
        let mut result = nums.len() as i32; // n has no index of its own
        for (i, &x) in nums.iter().enumerate() {
            result ^= i as i32 ^ x; // every present number cancels with its index
        }
        result
    }
}
