impl Solution {
    pub fn all_subsets(nums: Vec<i32>) -> Vec<Vec<i32>> {
        let n = nums.len();
        (0u32..(1u32 << n))
            .map(|mask| (0..n).filter(|&i| mask & (1 << i) != 0).map(|i| nums[i]).collect())
            .collect()
    }
}
