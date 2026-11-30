impl Solution {
    pub fn max_trading_profit(prices: Vec<i32>) -> i32 {
        // best profit in each situation at the end of the day
        let (mut hold, mut sold, mut rest) = (i32::MIN / 2, 0, 0);
        for &p in &prices {
            let (h, s, r) = (hold, sold, rest); // yesterday's values
            hold = h.max(r - p);
            sold = h + p;
            rest = r.max(s);
        }
        sold.max(rest)
    }
}
