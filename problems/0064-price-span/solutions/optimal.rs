struct PriceSpan {
    /// (price, span) with strictly decreasing prices
    stack: Vec<(i32, i32)>,
}

impl PriceSpan {
    fn new() -> Self {
        PriceSpan { stack: Vec::new() }
    }

    fn next(&mut self, price: i32) -> i32 {
        let mut span = 1;
        while let Some(&(p, s)) = self.stack.last() {
            if p > price {
                break;
            }
            span += s;
            self.stack.pop();
        }
        self.stack.push((price, span));
        span
    }
}
