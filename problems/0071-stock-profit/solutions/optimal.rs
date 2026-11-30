impl Solution {
    pub fn max_profit(prices: Vec<i32>) -> i32 {
        let (mut low, mut best) = (prices[0], 0);
        for p in prices {
            best = best.max(p - low);
            low = low.min(p);
        }
        best
    }
}
