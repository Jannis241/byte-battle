impl Solution {
    pub fn count_paths(grid: Vec<Vec<i32>>) -> i32 {
        const MOD: i64 = 1_000_000_007;
        let n = grid[0].len();
        let mut row = vec![0i64; n];
        row[0] = 1;
        for cells in &grid {
            for c in 0..n {
                if cells[c] == 1 {
                    row[c] = 0;
                } else if c > 0 {
                    row[c] = (row[c] + row[c - 1]) % MOD;
                }
            }
        }
        row[n - 1] as i32
    }
}
