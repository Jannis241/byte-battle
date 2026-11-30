struct MinStack {
    /// (value, minimum of this entry and everything below it)
    items: Vec<(i32, i32)>,
}

impl MinStack {
    fn new() -> Self {
        MinStack { items: Vec::new() }
    }

    fn push(&mut self, val: i32) {
        let low = match self.items.last() {
            Some(&(_, m)) if m < val => m,
            _ => val,
        };
        self.items.push((val, low));
    }

    fn pop(&mut self) {
        self.items.pop();
    }

    fn top(&self) -> i32 {
        self.items.last().unwrap().0
    }

    fn get_min(&self) -> i32 {
        self.items.last().unwrap().1
    }
}
