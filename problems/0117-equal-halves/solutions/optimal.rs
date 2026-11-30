impl Solution {
    pub fn can_partition(nums: Vec<i32>) -> bool {
        let total: i32 = nums.iter().sum();
        if total % 2 == 1 {
            return false;
        }
        let target = (total / 2) as usize;
        let mut reachable = vec![false; target + 1]; // reachable[t]: some subset sums to t
        reachable[0] = true;
        for &x in &nums {
            let x = x as usize;
            for t in (x..=target).rev() {
                // downwards: each number used at most once
                if reachable[t - x] {
                    reachable[t] = true;
                }
            }
        }
        reachable[target]
    }
}
