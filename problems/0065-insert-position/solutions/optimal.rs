impl Solution {
    pub fn insert_position(nums: Vec<i32>, target: i32) -> i32 {
        let (mut lo, mut hi) = (0usize, nums.len());
        while lo < hi {
            let mid = lo + (hi - lo) / 2;
            if nums[mid] >= target {
                hi = mid;
            } else {
                lo = mid + 1;
            }
        }
        lo as i32
    }
}
