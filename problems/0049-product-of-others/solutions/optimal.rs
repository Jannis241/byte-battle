impl Solution {
    pub fn product_of_others(nums: Vec<i32>) -> Vec<i32> {
        let n = nums.len();
        let mut answer = vec![1i32; n];
        let mut left = 1i32;
        for i in 0..n {
            answer[i] = left;
            left = left.wrapping_mul(nums[i]);
        }
        let mut right = 1i32;
        for i in (0..n).rev() {
            answer[i] *= right;
            right = right.wrapping_mul(nums[i]);
        }
        answer
    }
}
