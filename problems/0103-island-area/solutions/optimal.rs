impl Solution {
    pub fn max_area_of_island(mut grid: Vec<Vec<i32>>) -> i32 {
        let (rows, cols) = (grid.len(), grid[0].len());
        let mut best = 0;
        let mut stack: Vec<(usize, usize)> = Vec::new();
        for r in 0..rows {
            for c in 0..cols {
                if grid[r][c] != 1 {
                    continue;
                }
                grid[r][c] = 0; // mark when pushing
                stack.push((r, c));
                let mut area = 0;
                while let Some((y, x)) = stack.pop() {
                    area += 1;
                    let mut visit = |ny: usize, nx: usize, stack: &mut Vec<(usize, usize)>| {
                        if grid[ny][nx] == 1 {
                            grid[ny][nx] = 0;
                            stack.push((ny, nx));
                        }
                    };
                    if y > 0 {
                        visit(y - 1, x, &mut stack);
                    }
                    if y + 1 < rows {
                        visit(y + 1, x, &mut stack);
                    }
                    if x > 0 {
                        visit(y, x - 1, &mut stack);
                    }
                    if x + 1 < cols {
                        visit(y, x + 1, &mut stack);
                    }
                }
                best = best.max(area);
            }
        }
        best
    }
}
