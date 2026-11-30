impl Solution {
    pub fn spiral_walk(grid: Vec<Vec<i32>>) -> Vec<i32> {
        let (m, n) = (grid.len() as i64, grid[0].len() as i64);
        let (mut top, mut bottom, mut left, mut right) = (0i64, m - 1, 0i64, n - 1);
        let mut out = Vec::with_capacity((m * n) as usize);
        let at = |r: i64, c: i64| grid[r as usize][c as usize];
        while top <= bottom && left <= right {
            for c in left..=right {
                out.push(at(top, c));
            }
            top += 1;
            for r in top..=bottom {
                out.push(at(r, right));
            }
            right -= 1;
            if top <= bottom {
                for c in (left..=right).rev() {
                    out.push(at(bottom, c));
                }
                bottom -= 1;
            }
            if left <= right {
                for r in (top..=bottom).rev() {
                    out.push(at(r, left));
                }
                left += 1;
            }
        }
        out
    }
}
