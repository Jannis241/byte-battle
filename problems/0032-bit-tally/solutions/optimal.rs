impl Solution {
    pub fn bit_tally(n: i32) -> Vec<i32> {
        let n = n as usize;
        let mut tally = vec![0i32; n + 1];
        for x in 1..=n {
            tally[x] = tally[x >> 1] + (x & 1) as i32;
        }
        tally
    }
}
