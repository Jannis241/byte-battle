use std::cmp::Reverse;
use std::collections::BinaryHeap;

struct RunningMedian {
    low: BinaryHeap<i32>,           // smaller half, max-heap
    high: BinaryHeap<Reverse<i32>>, // larger half, min-heap
}

impl RunningMedian {
    fn new() -> Self {
        RunningMedian { low: BinaryHeap::new(), high: BinaryHeap::new() }
    }

    fn add(&mut self, num: i32) {
        self.low.push(num);
        let top = self.low.pop().unwrap();
        self.high.push(Reverse(top));
        if self.high.len() > self.low.len() {
            let Reverse(x) = self.high.pop().unwrap();
            self.low.push(x);
        }
    }

    fn median(&mut self) -> f64 {
        let lo = *self.low.peek().unwrap() as f64;
        if self.low.len() > self.high.len() {
            lo
        } else {
            (lo + self.high.peek().unwrap().0 as f64) / 2.0
        }
    }
}
