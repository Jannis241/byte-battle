impl Solution {
    pub fn swim_time(grid: Vec<Vec<i32>>) -> i32 {
        let n = grid.len();
        // min-heap of (earliest time to stand on the cell, row, col)
        let mut heap = BinaryHeap::new();
        heap.push(Reverse((grid[0][0], 0usize, 0usize)));
        let mut seen = vec![vec![false; n]; n];
        seen[0][0] = true;
        while let Some(Reverse((t, r, c))) = heap.pop() {
            if r == n - 1 && c == n - 1 {
                return t;
            }
            let moves = [(r + 1, c), (r.wrapping_sub(1), c), (r, c + 1), (r, c.wrapping_sub(1))];
            for (nr, nc) in moves {
                if nr < n && nc < n && !seen[nr][nc] {
                    seen[nr][nc] = true;
                    heap.push(Reverse((t.max(grid[nr][nc]), nr, nc))); // max, not +
                }
            }
        }
        -1
    }
}
