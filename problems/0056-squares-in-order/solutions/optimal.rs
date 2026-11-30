impl Solution {
    pub fn sorted_squares(nums: Vec<i32>) -> Vec<i32> {
        let n = nums.len();
        let mut out = vec![0; n];
        let (mut left, mut right) = (0usize, n - 1);
        for k in (0..n).rev() {
            if nums[left].abs() > nums[right].abs() {
                out[k] = nums[left] * nums[left];
                left += 1;
            } else {
                out[k] = nums[right] * nums[right];
                right = right.saturating_sub(1);
            }
        }
        out
    }
}
