impl Solution {
    pub fn zero_lines(grid: &mut Vec<Vec<i32>>) {
        let (m, n) = (grid.len(), grid[0].len());
        let first_row_zero = grid[0].iter().any(|&v| v == 0);
        let first_col_zero = (0..m).any(|r| grid[r][0] == 0);
        for r in 1..m {
            // the first row and column store the flags
            for c in 1..n {
                if grid[r][c] == 0 {
                    grid[r][0] = 0;
                    grid[0][c] = 0;
                }
            }
        }
        for r in 1..m {
            for c in 1..n {
                if grid[r][0] == 0 || grid[0][c] == 0 {
                    grid[r][c] = 0;
                }
            }
        }
        // the flag holders are cleared last
        if first_row_zero {
            grid[0].iter_mut().for_each(|v| *v = 0);
        }
        if first_col_zero {
            (0..m).for_each(|r| grid[r][0] = 0);
        }
    }
}
