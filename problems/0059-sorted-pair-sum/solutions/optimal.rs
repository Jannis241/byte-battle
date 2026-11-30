impl Solution {
    pub fn sorted_pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        let (mut left, mut right) = (0usize, nums.len() - 1);
        while left < right {
            let s = nums[left] as i64 + nums[right] as i64;
            if s == target as i64 {
                return vec![left as i32, right as i32];
            }
            if s < target as i64 {
                left += 1;
            } else {
                right -= 1;
            }
        }
        vec![]
    }
}
