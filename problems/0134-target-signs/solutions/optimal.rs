impl Solution {
    pub fn sign_ways(nums: Vec<i32>, target: i32) -> i32 {
        let total: i32 = nums.iter().sum();
        if target.abs() > total || (total + target) % 2 != 0 {
            return 0;
        }
        let p = ((total + target) / 2) as usize; // the numbers with a plus sign must add up to p
        let mut ways = vec![0i32; p + 1];
        ways[0] = 1;
        for &x in &nums {
            let x = x as usize;
            for s in (x..=p).rev() {
                // downwards: each number is used at most once
                ways[s] += ways[s - x];
            }
        }
        ways[p]
    }
}
