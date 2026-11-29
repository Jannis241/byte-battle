use std::collections::VecDeque;

impl Solution {
    pub fn count_islands(mut grid: Vec<Vec<char>>) -> i32 {
        let rows = grid.len();
        let cols = grid[0].len();
        let mut islands = 0;
        let mut queue: VecDeque<(usize, usize)> = VecDeque::new();
        for r in 0..rows {
            for c in 0..cols {
                if grid[r][c] != '1' {
                    continue;
                }
                islands += 1;
                grid[r][c] = '0';
                queue.push_back((r, c));
                while let Some((y, x)) = queue.pop_front() {
                    let mut visit = |ny: usize, nx: usize, grid: &mut Vec<Vec<char>>| {
                        if grid[ny][nx] == '1' {
                            grid[ny][nx] = '0';
                            queue.push_back((ny, nx));
                        }
                    };
                    if y > 0 {
                        visit(y - 1, x, &mut grid);
                    }
                    if y + 1 < rows {
                        visit(y + 1, x, &mut grid);
                    }
                    if x > 0 {
                        visit(y, x - 1, &mut grid);
                    }
                    if x + 1 < cols {
                        visit(y, x + 1, &mut grid);
                    }
                }
            }
        }
        islands
    }
}
