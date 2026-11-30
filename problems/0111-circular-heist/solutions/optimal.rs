impl Solution {
    pub fn rob_circle(nums: Vec<i32>) -> i32 {
        let line = |houses: &[i32]| {
            let (mut take, mut skip) = (0, 0); // best with the previous house taken / not taken
            for &x in houses {
                let next_take = skip + x;
                skip = skip.max(take);
                take = next_take;
            }
            take.max(skip)
        };
        let n = nums.len();
        if n == 1 {
            return nums[0];
        }
        line(&nums[1..]).max(line(&nums[..n - 1])) // skip the first house, or skip the last
    }
}
