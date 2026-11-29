impl Solution {
    pub fn count_paths(broken: Vec<bool>) -> i32 {
        const MOD: i64 = 1_000_000_007;
        let (mut two_back, mut one_back): (i64, i64) = (0, 1);
        for &is_broken in &broken[1..] {
            let current = if is_broken { 0 } else { (one_back + two_back) % MOD };
            two_back = one_back;
            one_back = current;
        }
        one_back as i32
    }
}
