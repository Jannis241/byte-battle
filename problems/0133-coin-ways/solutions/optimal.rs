impl Solution {
    pub fn coin_ways(amount: i32, coins: Vec<i32>) -> i32 {
        let amount = amount as usize;
        // u64 with wrapping: intermediate counts for smaller amounts may exceed 32 bits
        let mut ways = vec![0u64; amount + 1];
        ways[0] = 1; // one way to pay 0: no coins
        for &c in &coins {
            let c = c as usize;
            for a in c..=amount {
                ways[a] = ways[a].wrapping_add(ways[a - c]);
            }
        }
        ways[amount] as i32
    }
}
