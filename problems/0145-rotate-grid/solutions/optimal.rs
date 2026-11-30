impl Solution {
    pub fn rotate_grid(grid: &mut Vec<Vec<i32>>) {
        let n = grid.len();
        for r in 0..n {
            // transpose: mirror at the main diagonal
            for c in r + 1..n {
                let tmp = grid[r][c];
                grid[r][c] = grid[c][r];
                grid[c][r] = tmp;
            }
        }
        for row in grid.iter_mut() {
            row.reverse(); // then mirror left-right
        }
    }
}
