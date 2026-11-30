struct SquareCounter {
    /// how often each point was added
    copies: HashMap<(i32, i32), i32>,
    /// distinct points, for iterating
    points: Vec<(i32, i32)>,
}

impl SquareCounter {
    fn new() -> Self {
        SquareCounter { copies: HashMap::new(), points: Vec::new() }
    }

    fn add(&mut self, point: Vec<i32>) {
        let p = (point[0], point[1]);
        let c = self.copies.entry(p).or_insert(0);
        if *c == 0 {
            self.points.push(p);
        }
        *c += 1;
    }

    fn count(&self, point: Vec<i32>) -> i32 {
        let (qx, qy) = (point[0], point[1]);
        let get = |p: (i32, i32)| *self.copies.get(&p).unwrap_or(&0);
        let mut total = 0;
        for &(px, py) in &self.points {
            // p is the corner diagonally opposite q
            if (px - qx).abs() == (py - qy).abs() && px != qx {
                total += get((px, py)) * get((qx, py)) * get((px, qy));
            }
        }
        total
    }
}
